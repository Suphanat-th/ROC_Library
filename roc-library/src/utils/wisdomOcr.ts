/** Reads a Wisdom page from a pasted picture, in the browser, with PaddleOCR PP-OCRv5 Thai through ppu-paddle-ocr's
    web build on onnxruntime-web (about 12 MB: the module and the ONNX Runtime files from jsDelivr, the models from
    Hugging Face). It is imported as an ES module from the CDN, never bundled, and only when the Wisdom quiz asks for
    it, never with the page. */

const PADDLE_MODULE = "https://cdn.jsdelivr.net/npm/ppu-paddle-ocr@6.12.0/web/+esm";
/** What the player is told while it loads. */
export const OCR_NAME = "PaddleOCR ไทย";
export const OCR_SIZE = "12 MB";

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

let reader: Promise<PaddleService> | undefined;

/** Starts loading the reader once; later calls share it. A failed load can be tried again. */
export function prepareOcr(): Promise<PaddleService> {
  reader ??= (async () => {
    const mod = (await import(/* webpackIgnore: true */ PADDLE_MODULE)) as PaddleModule;
    const service = new mod.PaddleOcrService({ model: mod.V5_THAI_MOBILE_MODEL });
    await service.initialize();
    return service;
  })().catch((error: unknown) => {
    reader = undefined;
    throw error;
  });
  return reader;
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

export async function readPicture(image: Blob): Promise<OcrResult> {
  const start = performance.now();
  const [service, canvas] = await Promise.all([prepareOcr(), prepared(image)]);
  const { text, confidence } = await service.recognize(canvas);
  return { text, confidence: Math.round(confidence * 100), ms: performance.now() - start };
}
