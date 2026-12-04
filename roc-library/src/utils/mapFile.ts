/**
 * Reads the game files behind a 3D map. The Cloudflare build leaves a compressed copy beside each map file,
 * model and .bmp picture (scripts/prepare-static.mjs), since Cloudflare sends those as they are; while
 * developing, or in a browser that cannot open the copy, the file itself is read.
 */
const canUnpack = () => process.env.NODE_ENV === "production" && typeof DecompressionStream !== "undefined";

/** The kinds of model and picture that have a compressed copy; keep in step with scripts/prepare-static.mjs. */
const hasCopy = (url: string) => /\.(rsm|bmp)$/i.test(url);

/** One file of a map (.gnd, .gat or .rsw). */
export async function fetchMapFile(url: string): Promise<ArrayBuffer> {
  if (canUnpack()) {
    const copy = await fetchCopy(url);
    if (copy) return copy;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`โหลดไฟล์ไม่สำเร็จ (${response.status})`);
  return response.arrayBuffer();
}

/** A model: the first of these addresses that holds one. The compressed copies are all tried first. */
export async function fetchModelFile(urls: string[]): Promise<ArrayBuffer | null> {
  if (canUnpack()) {
    for (const url of urls.filter(hasCopy)) {
      const copy = await fetchCopy(url).catch(() => null);
      if (copy) return copy;
    }
  }
  for (const url of urls) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return response.arrayBuffer();
  }
  return null;
}

/** A picture on a model or on the ground: the first of these addresses that holds one. */
export async function loadMapPicture(urls: string[]): Promise<HTMLImageElement | null> {
  if (canUnpack()) {
    for (const url of urls.filter(hasCopy)) {
      const copy = await fetchCopy(url).catch(() => null);
      if (!copy) continue;
      const address = URL.createObjectURL(new Blob([copy], { type: "image/bmp" }));
      const image = await loadImage(address);
      URL.revokeObjectURL(address);
      if (image) return image;
    }
  }
  for (const url of urls) {
    const image = await loadImage(url);
    if (image) return image;
  }
  return null;
}

/** The compressed copy of a file, opened; null when there is none. */
async function fetchCopy(url: string): Promise<ArrayBuffer | null> {
  const packed = await fetch(`${url}.gz`);
  return packed.ok ? unpack(await packed.arrayBuffer()) : null;
}

async function unpack(data: ArrayBuffer): Promise<ArrayBuffer> {
  const [first, second] = new Uint8Array(data, 0, 2);
  // A server that labels the copy as gzip has the browser open it on the way in.
  if (first !== 0x1f || second !== 0x8b) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}
