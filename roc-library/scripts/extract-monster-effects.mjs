/**
 * Extracts the Monster effects (see GLOSSARY) the Monster database can draw from the game's archive. Run by hand (it only
 * reads the archive):
 *
 *   node scripts/extract-monster-effects.mjs "D:/GAME/RO/GGT-Classic/data.grf"
 *
 * Writes
 *   public/assets/monster/fx/<key>/   the effect's .str and its pictures, all lower case (gitignored, like the monsters'
 *                                      sprites; they go to the Asset host later)
 *   public/assets/json/MonsterEffects.json   effect code -> { key, file } (committed; the page reads it)
 *
 * The game's table that ties an effect code to its file is inside the protected client, so the files below are matched by
 * their names (EF_RED_WAVE1 -> red_wave/ef_mon_explodngwave.str) and are a best reading, not the game's own table. The codes
 * the client draws itself (EF_GREEN99_3, EF_BLUELIGHTBODY, EF_LEVEL150_SUB, EF_BOTTOM_SUITON ...) have no file and are not
 * here; neither are MAGIC_CIRCLE_* (the archive holds one generic mc.str, not one per race) or EF_BOTTOM_EVILLAND (only
 * loose .tga pictures, no .str).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openGrf } from "./lib/grf.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FX_DIR = path.join(ROOT, "public/assets/monster/fx");
const TABLE = path.join(ROOT, "public/assets/json/MonsterEffects.json");

/** Effect code -> the .str of data/texture/effect that the code names. */
const EFFECTS = {
  EF_RED_WAVE1: "red_wave/ef_mon_explodngwave.str",
  EF_RED_WAVE2: "red_wave/ef_mon_explodngwave2.str",
  EF_RED_WAVE3: "red_wave/ef_mon_explodngwave3.str",
  EF_STRANGELIGHTS: "strangelights.str",
  EF_WL_TELEKINESIS_INTENSE: "wl_telekinesis_intense.str",
};

const [grfPath] = process.argv.slice(2);
if (!grfPath) {
  console.error('Usage: node scripts/extract-monster-effects.mjs "<path to data.grf>"');
  process.exit(1);
}

const grf = openGrf(grfPath);
const stored = new Map();
for (const raw of grf.find(/./)) stored.set(grf.nameOf(raw).toLowerCase(), raw);

const table = {};
const copied = new Set();

for (const [code, relative] of Object.entries(EFFECTS)) {
  const strPath = `data/texture/effect/${relative}`;
  if (!stored.has(strPath)) {
    console.error(`${code}: not in the archive: ${strPath}`);
    continue;
  }
  const slash = relative.lastIndexOf("/");
  const folder = slash < 0 ? "data/texture/effect/" : `data/texture/effect/${relative.slice(0, slash + 1)}`;
  const file = relative.slice(slash + 1);
  // an effect with a folder of its own is named after it; a loose one after its own file
  const key = slash < 0 ? file.replace(/\.str$/, "") : relative.slice(0, slash);

  if (!copied.has(`${key}|${folder}`)) {
    copied.add(`${key}|${folder}`);
    // A loose effect shares data/texture/effect with the pictures of thousands of others: take only the file and the
    // pictures whose names it holds.
    const shared = slash < 0;
    const names = shared ? grf.read(stored.get(strPath)).toString("latin1").toLowerCase() : "";
    for (const [unicodePath, raw] of stored) {
      if (!unicodePath.startsWith(folder) || unicodePath.slice(folder.length).includes("/")) continue;
      if (!/\.(str|tga|bmp|png|jpg)$/.test(unicodePath)) continue;
      if (shared && unicodePath !== strPath && !names.includes(unicodePath.slice(folder.length))) continue;
      const target = path.join(FX_DIR, key, unicodePath.slice(folder.length));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, grf.read(raw));
    }
  }
  table[code] = { key, file };
  console.log(`${code}  ->  fx/${key}/${file}`);
}

fs.writeFileSync(TABLE, `${JSON.stringify(table, null, 1)}\n`);
console.log(`${Object.keys(table).length} effects  ->  ${path.relative(ROOT, TABLE)}`);
