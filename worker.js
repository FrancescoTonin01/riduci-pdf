import * as mupdf from "https://cdn.jsdelivr.net/npm/mupdf@1.28.6/dist/mupdf.js";
import { riduci } from "./riduci.js";

postMessage({ type: "ready" });
onmessage = ({ data: { bytes, mode } }) => {
  try {
    const out = riduci(mupdf, bytes, mode, p => postMessage({ type: "progress", p }));
    postMessage({ type: "done", out }, [out.buffer]);
  } catch (e) {
    postMessage({ type: "error", message: e.message || String(e) });
  }
};
