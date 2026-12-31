/** Reads a Wisdom page from a pasted picture, in the browser, with one of two readers the player picks:
    - Tesseract.js (Thai and English): its script, engine and Thai model (about 5 MB) come from the jsDelivr CDN. The
      script is loaded from the CDN rather than bundled: bundled by webpack, its worker never starts. The npm package
      is kept for its types only.
    - PaddleOCR PP-OCRv5 Thai, through ppu-paddle-ocr's web build on onnxruntime-web (about 12 MB: the module and the
      ONNX Runtime files from jsDelivr, the models from Hugging Face). Loaded as an ES module from the CDN, never
      bundled, for the same reason.
    Each loads only when the Wisdom quiz asks for it, never with the page. */
import type Tesseract from "tesseract.js";
import type { Worker } from "tesseract.js";

export type OcrEngine = "tesseract" | "paddle";
export const OCR_ENGINES: OcrEngine[] = ["tesseract", "paddle"];

/** What the player is told about each reader. */
export const OCR_ENGINE_INFO: Record<OcrEngine, { name: string; size: string; note: string }> = {
  tesseract: { name: "Tesseract", size: "5 MB", note: "เร็ว ราว 0.4 วิต่อภาพ" },
  paddle: { name: "PaddleOCR ไทย", size: "12 MB", note: "แม่นกว่า ราว 1 วิต่อภาพ" },
};

const TESSERACT_VERSION = "6.0.1";
const TESSERACT_SCRIPT = `https://cdn.jsdelivr.net/npm/tesseract.js@${TESSERACT_VERSION}/dist/tesseract.min.js`;
const PADDLE_MODULE = "https://cdn.jsdelivr.net/npm/ppu-paddle-ocr@6.12.0/web/+esm";

declare global {
  interface Window {
    Tesseract?: typeof Tesseract;
  }
}

/** The part of ppu-paddle-ocr's web build this file uses. */
interface PaddleResult {
  text: string;
  /** 0 to 1 */
  confidence: number;
}
interface PaddleService {
  initialize(): Promise<void>;
  recognize(image: HTMLCanvasElement): Promise<PaddleResult>;
}
interface PaddleModule {
  PaddleOcrService: new (options: { model: unknown }) => PaddleService;
  V5_THAI_MOBILE_MODEL: unknown;
}

function loadScript(): Promise<typeof Tesseract> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = TESSERACT_SCRIPT;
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

/** One reader of each kind, loading or ready, shared by every call. */
interface Reader {
  read(canvas: HTMLCanvasElement): Promise<{ text: string; confidence: number }>;
}
const readers: Partial<Record<OcrEngine, Promise<Reader>>> = {};

function startTesseract(): Promise<Reader> {
  return loadScript()
    .then((t) => t.createWorker(["tha", "eng"]))
    .then((worker: Worker) => ({
      read: async (canvas) => {
        const { data } = await worker.recognize(canvas);
        return { text: data.text, confidence: data.confidence };
      },
    }));
}

async function startPaddle(): Promise<Reader> {
  const mod = (await import(/* webpackIgnore: true */ PADDLE_MODULE)) as PaddleModule;
  const service = new mod.PaddleOcrService({ model: mod.V5_THAI_MOBILE_MODEL });
  await service.initialize();
  return {
    read: async (canvas) => {
      const result = await service.recognize(canvas);
      return { text: result.text, confidence: Math.round(result.confidence * 100) };
    },
  };
}

/** Starts loading a reader once; later calls share it. A failed load can be tried again. */
export function prepareOcr(engine: OcrEngine): Promise<Reader> {
  readers[engine] ??= (engine === "paddle" ? startPaddle() : startTesseract()).catch((error: unknown) => {
    delete readers[engine];
    throw error;
  });
  return readers[engine];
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
  /** 0 to 100 */
  confidence: number;
  /** how long the reading took, in milliseconds */
  ms: number;
}

export async function readPicture(image: Blob, engine: OcrEngine): Promise<OcrResult> {
  const start = performance.now();
  const [reader, canvas] = await Promise.all([prepareOcr(engine), prepared(image)]);
  const { text, confidence } = await reader.read(canvas);
  return { text, confidence, ms: performance.now() - start };
}
