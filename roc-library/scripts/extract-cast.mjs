/**
 * Extracts what the Cast calculator's Novice swing needs besides the Costume simulator's own packs, from the game's
 * archive. Run by hand (it only reads the archive; the Costume packs are not touched):
 *
 *   node scripts/extract-cast.mjs "D:/GAME/RO/GGT-Classic/data.grf"
 *
 * Writes, under public/assets/costume/ (gitignored; scripts/upload-costume.mjs sends it to the Asset host with the rest):
 *   mob.rcp          a pack (the format extract-costume.mjs describes) with the Poring's sprite: poring.spr, poring.act
 *   sfx/hit_fist1.wav  the sound of a bare-handed hit
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { openGrf } from "./lib/grf.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/assets/costume");

/** Archive path -> name inside the pack (or file under the output folder). */
const PACK_FILES = [
  ["data/sprite/몬스터/poring.spr", "poring.spr"],
  ["data/sprite/몬스터/poring.act", "poring.act"],
];
const SOUNDS = [["data/wav/_hit_fist1.wav", "sfx/hit_fist1.wav"]];

function buildPack(files) {
  const index = {};
  const blobs = [];
  let offset = 0;
  for (const [name, data] of files) {
    const packed = zlib.deflateSync(data, { level: 6 });
    index[name] = [offset, packed.length, data.length];
    blobs.push(packed);
    offset += packed.length;
  }
  const head = Buffer.from(JSON.stringify(index), "utf8");
  const prefix = Buffer.alloc(8);
  prefix.write("RCP1", 0, "latin1");
  prefix.writeUInt32LE(head.length, 4);
  return Buffer.concat([prefix, head, ...blobs]);
}

const [grfPath] = process.argv.slice(2);
if (!grfPath) {
  console.error('Usage: node scripts/extract-cast.mjs "<path to data.grf>"');
  process.exit(1);
}

const grf = openGrf(grfPath);
const stored = new Map();
for (const raw of grf.find(/./)) stored.set(grf.nameOf(raw), raw);
const read = (unicodePath) => {
  const raw = stored.get(unicodePath);
  if (!raw) {
    console.error(`Not in the archive: ${unicodePath}`);
    process.exit(1);
  }
  return grf.read(raw);
};

fs.mkdirSync(OUT, { recursive: true });

const pack = buildPack(PACK_FILES.map(([from, name]) => [name, read(from)]));
fs.writeFileSync(path.join(OUT, "mob.rcp"), pack);
console.log(`mob.rcp  ${pack.length} bytes`);

for (const [from, to] of SOUNDS) {
  const data = read(from);
  const target = path.join(OUT, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
  console.log(`${to}  ${data.length} bytes`);
}
