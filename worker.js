import * as mupdf from "https://cdn.jsdelivr.net/npm/mupdf@1.28.6/dist/mupdf.js";
import { riduci } from "./riduci.js";

postMessage({ type: "ready" });
// one file in, one result per mode out, in order
onmessage = ({ data: { id, bytes, modes } }) => {
  for (const mode of modes) {
    postMessage({ type: "start", id, mode });
    try {
      const out = riduci(mupdf, bytes, mode, p => postMessage({ type: "progress", id, mode, p }));
      postMessage({ type: "done", id, mode, out }, [out.buffer]);
    } catch (e) {
      postMessage({ type: "error", id, mode, message: e.message || String(e) });
      if (/password|non è un PDF/.test(e.message)) return; // same failure for every mode
    }
  }
};
