/**
 * Copies the Refine simulator's sounds and item pictures out of the game's files. Run by hand (it only reads them):
 *
 *   node scripts/extract-refine.mjs "D:/GAME/RO/GGT-Classic/data.grf" ["<path to iteminfo_new.lub>"]
 *
 * (iteminfo defaults to System/iteminfo_new.lub beside the archive.) Writes, committed (the files are small):
 *   public/assets/audio/refine/strike.wav, success.wav, fail.wav   the hammer, and the game's refine success / fail sounds
 *   public/assets/images/refine/items/<id>.webp                    each item's collection picture (75 x 100)
 *   public/assets/images/refine/items/<id>-icon.png                each item's inventory icon (24 x 24)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bmpToRgba } from "./lib/bmp.mjs";
import { openGrf } from "./lib/grf.mjs";
import { readLuaGlobals } from "./lib/lua51.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/assets/audio/refine");
const ITEMS_OUT = path.join(ROOT, "public/assets/images/refine/items");

/** The Refine materials and the Blacksmith Blessing (keep in step with ITEM_IDS in src/data/refineRates.ts). */
// Refine materials, the Blacksmith Blessing, then BP: Mysterious Medal and one picture per BP type.
// Then God Furnace and God Hammer (Battle Pass ones, used at Berlin Blacksmith).
const ITEMS = [984, 985, 6240, 6241, 7619, 7620, 6225, 6226, 6635, 805, 24019, 24026, 480892, 470483, 470356, 1003307, 6672, 6905, 1002796, 1002797];
/** Items only the icon is taken from: the BP options (keep in step with OPTION_ICON_IDS in src/data/bpOptions.ts). */
const ICONS_ONLY = [
  4832, 4811, 311389, 4815, 4869, 4807, 4863, 4750, 4948, 4949, 4950, 4810, 4809, 4808, 4820, 4835, 4836, 4837, 4838, 4827,
  4828, 4829, 4830, 4867, 4868, 4900, 4873, 4881, 4842, 4864, 4865, 4866, 4875, 4876, 4877, 4878, 4879, 4880, 312438,
];

const SOUNDS = [
  ["data/wav/effect/refine/bs_refine_1.wav", "strike.wav"],
  ["data/wav/effect/refine/bs_refine_success.wav", "success.wav"],
  ["data/wav/effect/refine/bs_refine_failed.wav", "fail.wav"],
];

const [grfPath, infoArg] = process.argv.slice(2);
if (!grfPath) {
  console.error('Usage: node scripts/extract-refine.mjs "<path to data.grf>" ["<path to iteminfo_new.lub>"]');
  process.exit(1);
}

const grf = openGrf(grfPath);
const stored = new Map();
for (const raw of grf.find(/./)) stored.set(grf.nameOf(raw), raw);
const lowerStored = new Map([...stored].map(([name, raw]) => [name.toLowerCase(), raw]));

fs.mkdirSync(OUT, { recursive: true });
for (const [from, to] of SOUNDS) {
  const raw = stored.get(from);
  if (!raw) {
    console.error(`Not in the archive: ${from}`);
    process.exit(1);
  }
  const data = grf.read(raw);
  fs.writeFileSync(path.join(OUT, to), data);
  console.log(`${to}  ${data.length} bytes`);
}

// Item pictures: the resource name from iteminfo, then the game's collection picture and inventory icon (names in the
// archive differ in case from iteminfo's).
const infoPath = infoArg ?? path.join(path.dirname(grfPath), "System/iteminfo_new.lub");
const table = readLuaGlobals(fs.readFileSync(infoPath), "utf-8").tbl;
fs.mkdirSync(ITEMS_OUT, { recursive: true });
const picture = (folder, resource) => {
  const raw = lowerStored.get(`data/texture/유저인터페이스/${folder}/${resource}.bmp`.toLowerCase());
  if (!raw) throw new Error(`No ${folder} picture for ${resource}`);
  const { rgba, width, height } = bmpToRgba(grf.read(raw));
  return sharp(rgba, { raw: { width, height, channels: 4 } });
};
for (const id of ITEMS) {
  const resource = table[id]?.identifiedResourceName;
  if (!resource) throw new Error(`Item ${id} is not in iteminfo`);
  await picture("collection", resource).webp({ lossless: true }).toFile(path.join(ITEMS_OUT, `${id}.webp`));
  await picture("item", resource).png().toFile(path.join(ITEMS_OUT, `${id}-icon.png`));
  console.log(`${id}  ${table[id].identifiedDisplayName}`);
}
for (const id of ICONS_ONLY) {
  const resource = table[id]?.identifiedResourceName;
  if (!resource) throw new Error(`Item ${id} is not in iteminfo`);
  await picture("item", resource).png().toFile(path.join(ITEMS_OUT, `${id}-icon.png`));
  console.log(`${id}  ${table[id].identifiedDisplayName} (icon)`);
}
