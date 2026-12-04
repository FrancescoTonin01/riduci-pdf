// Three PDF reductions, shared by the browser worker and the Node test.
// mode: "lossless" | "screen" | "email"
export function riduci(mupdf, bytes, mode, onProgress = () => {}) {
  const doc0 = mupdf.PDFDocument.openDocument(bytes, "application/pdf");
  try { return run(mupdf, doc0, mode, onProgress); }
  finally { doc0.destroy(); mupdf.emptyStore(); } // WASM memory is not garbage collected: a leaked 50 MB doc made the next run 100x slower
}

function run(mupdf, doc0, mode, onProgress) {
  const doc = doc0.asPDF();
  if (!doc) throw new Error("Il file non è un PDF valido");
  if (doc.needsPassword()) throw new Error("Il PDF è protetto da password");
  const SAVE = "garbage=4,compress,compress-fonts,compress-images,clean,objstms";

  if (mode === "lossless") return doc.saveToBuffer(SAVE).asUint8Array().slice();

  if (mode === "screen") {
    doc.getTrailer().get("Root").delete("OutputIntents"); // print colour profile, often 1-2 MB
    const n = doc.countObjects();
    for (let i = 1; i < n; i++) {
      const ref = doc.newIndirect(i);
      if (!ref.isStream() || ref.get("Subtype").toString() !== "/Image") continue;
      if (ref.get("ImageMask").valueOf() === true || ref.get("Width").valueOf() * ref.get("Height").valueOf() < 40000) continue;
      try {
        const before = ref.readRawStream().getLength();
        const img = doc.loadImage(ref), pix = img.toPixmap();
        const rgb = pix.getColorSpace()?.isRGB() ? pix : pix.convertToColorSpace(mupdf.ColorSpace.DeviceRGB);
        const jpg = rgb.asJPEG(80);
        for (const o of new Set([img, pix, rgb])) o.destroy(); // free WASM memory now, not at GC
        if (jpg.length > before * 0.8) continue; // ponytail: re-encode only, no downsampling; add a resample step if big scans stay heavy
        ref.writeRawStream(jpg);
        for (const k of ["DecodeParms", "Decode", "Intent"]) ref.delete(k);
        ref.put("Filter", doc.newName("DCTDecode"));
        ref.put("ColorSpace", doc.newName("DeviceRGB"));
        ref.put("BitsPerComponent", 8);
      } catch { /* leave images we cannot decode as they are */ }
      onProgress(i / n);
    }
    return doc.saveToBuffer(SAVE).asUint8Array().slice();
  }

  // email: every page becomes a 150 dpi JPEG
  const out = new mupdf.PDFDocument();
  try {
  const pages = doc.countPages(), scale = 150 / 72;
  for (let i = 0; i < pages; i++) {
    const page = doc.loadPage(i);
    const [x0, y0, x1, y1] = page.getBounds();
    const pix = page.toPixmap([scale, 0, 0, scale, 0, 0], mupdf.ColorSpace.DeviceRGB, false, true);
    const im = new mupdf.Image(pix.asJPEG(75)), img = out.addImage(im);
    im.destroy(); pix.destroy(); page.destroy();
    const w = x1 - x0, h = y1 - y0;
    const res = out.addObject({ XObject: { I: img } });
    out.insertPage(-1, out.addPage([0, 0, w, h], 0, res, `q ${w} 0 0 ${h} 0 0 cm /I Do Q`));
    onProgress((i + 1) / pages);
  }
  return out.saveToBuffer("compress").asUint8Array().slice(); // pages are already JPEG, nothing to deduplicate
  } finally { out.destroy(); }
}
