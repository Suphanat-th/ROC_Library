/** Reads a Wisdom page from a pasted picture, in the browser, with Tesseract.js (Thai and English). Its script, its
    engine and its Thai model (about 5 MB in all, from the jsDelivr CDN) load only when the Wisdom quiz asks for them,
    never with the page. The script is loaded from the CDN rather than bundled: bundled by webpack, its worker never
    starts. The npm package is kept for its types only. */
import type Tesseract from "tesseract.js";
import type { Worker } from "tesseract.js";

const VERSION = "6.0.1";
const SCRIPT = `https://cdn.jsdelivr.net/npm/tesseract.js@${VERSION}/dist/tesseract.min.js`;

declare global {
  interface Window {
    Tesseract?: typeof Tesseract;
  }
}

function loadScript(): Promise<typeof Tesseract> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = SCRIPT;
    tag.async = true;
    tag.crossOrigin = "anonymous";
    tag.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("no Tesseract")));
    tag.onerror = () => {
      tag.remove();
      reject(new Error("Tesseract script failed"));
    };
    document.head.appendChild(tag);
  });
}

let worker: Promise<Worker> | undefined;

/** Starts loading the reader once; later calls share it. */
export function prepareOcr(): Promise<Worker> {
  worker ??= loadScript()
    .then((t) => t.createWorker(["tha", "eng"]))
    .catch((error: unknown) => {
      worker = undefined;
      throw error;
    });
  return worker;
}

/** The game's dialog font is small: a crop narrower than this is drawn larger first, which OCR reads better. */
const MIN_WIDTH = 800;

/** The picture as a canvas, grey and enlarged where it is small. */
async function prepared(image: Blob) {
  const bitmap = await createImageBitmap(image);
  const scale = bitmap.width < MIN_WIDTH ? Math.min(3, MIN_WIDTH / bitmap.width) : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.filter = "grayscale(1)";
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export interface OcrResult {
  text: string;
  /** 0 to 100, as Tesseract gives it */
  confidence: number;
  /** how long the reading took, in milliseconds */
  ms: number;
}

export async function readPicture(image: Blob): Promise<OcrResult> {
  const start = performance.now();
  const [reader, canvas] = await Promise.all([prepareOcr(), prepared(image)]);
  const { data } = await reader.recognize(canvas);
  return { text: data.text, confidence: data.confidence, ms: performance.now() - start };
}
