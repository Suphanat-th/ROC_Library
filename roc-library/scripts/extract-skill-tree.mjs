/**
 * Reads the skills of the jobs the Status & Skill simulator offers out of the game's data.grf (read only) and writes
 *   public/assets/json/SkillTree.json   the trees: which skills a job has and where, each skill's levels, SP and needs
 *                                       (q: 1 on a skill learned by a quest, which costs no skill point)
 *   public/assets/json/SkillDesc.json   each skill's description lines (Thai, as the game words them)
 *   public/assets/images/skill/icons.png  every skill's icon in one picture
 *
 * Usage: node scripts/extract-skill-tree.mjs "<path to data.grf>"
 *
 * Where it reads: lua files/skillinfoz/ skillid, skillinfolist and skillinfo_awaken (the tables the game's client
 * builds its Skill window from: SKILL_INFO_LIST, SKILL_TREEVIEW_FOR_JOB, JOB_INHERIT_LIST, SKILL_INFO_AWAKEN) and
 * skilldescript (descriptions, TIS-620). A skill's icon is texture/유저인터페이스/item/<skill key>.bmp.
 *
 * Rerun after a patch. Not every table row is kept: only the jobs listed in SIM_JOBS and the jobs they inherit.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bmpToRgba } from "./lib/bmp.mjs";
import { openGrf } from "./lib/grf.mjs";
import { readLuaGlobals } from "./lib/lua51.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const TREE_OUT = path.join(ROOT, "public/assets/json/SkillTree.json");
const DESC_OUT = path.join(ROOT, "public/assets/json/SkillDesc.json");
const ICON_OUT = path.join(ROOT, "public/assets/images/skill/icons.png");
const ICON_URL = "/assets/images/skill/icons.png";
const ICON_SIZE = 24;
const ICON_COLUMNS = 32;

/** The game's job numbers (JT_*) of every job the simulator offers; keep in step with src/data/simJobs.ts. */
const SIM_JOBS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 24, 25, 4046, 4047, 4049, // Class 1-2
  4008, 4009, 4010, 4011, 4012, 4013, 4015, 4016, 4017, 4018, 4019, 4020, 4021, // High Class
  23, 4190, 4211, 4212, 4215, // Extended
  8008, 8009, 8010, 8011, 8012, 8013, 8014, 8015, 8016, 8017, 8018, 8019, 8020, // Awakened
];

const dir = "data/luafiles514/lua files/skillinfoz/";

const [grfPath] = process.argv.slice(2);
if (!grfPath) {
  console.error('Usage: node scripts/extract-skill-tree.mjs "<path to data.grf>"');
  process.exit(1);
}
const grf = openGrf(grfPath);
const stored = new Map();
for (const raw of grf.find(/./)) stored.set(grf.nameOf(raw), raw);
const read = (unicodePath) => {
  const raw = stored.get(unicodePath.toLowerCase());
  return raw ? grf.read(raw) : undefined;
};

const g = {};
// skillid.lub gives SKID. jobinheritlist.lub gives JOBID (the JT_* numbers) before it stops at a call only the
// client has, and jobname.lub and skilltreeview.lub stop the same way; the combined skillinfolist.lub that follows
// carries every table this script uses, so those three may fail without harm.
for (const file of ["skillid", "jobinheritlist", "jobname", "skilltreeview", "skillinfolist", "skillinfo_awaken"]) {
  const buf = read(`${file === "jobname" ? "data/luafiles514/lua files/datainfo/" : dir}${file}.lub`);
  if (!buf) throw new Error(`${file}.lub is not in the archive`);
  try {
    readLuaGlobals(buf, "euc-kr", undefined, g);
  } catch (error) {
    if (!["jobinheritlist", "jobname", "skilltreeview"].includes(file)) throw error;
  }
}
const LIST = g.SKILL_INFO_LIST;
const TREE = g.SKILL_TREEVIEW_FOR_JOB;
const INHERIT = g.JOB_INHERIT_LIST;
const AWAKEN = g.SKILL_INFO_AWAKEN;
const SKID = g.SKID;
const keyOf = Object.fromEntries(Object.entries(SKID).map(([key, id]) => [id, key]));

// The jobs to keep: the offered ones and every job they inherit from.
const kept = new Set();
for (const job of SIM_JOBS) {
  for (let at = job; at !== undefined && !kept.has(at); at = INHERIT[at]) {
    kept.add(at);
    if (at === 0) break;
  }
}

const jobs = {};
const used = new Set();
for (const job of [...kept].sort((a, b) => a - b)) {
  const slots = Object.entries(TREE[job] ?? {}).map(([slot, skill]) => [Number(slot), skill]).sort((a, b) => a[0] - b[0]);
  jobs[job] = { up: job === 0 ? undefined : INHERIT[job], slots };
  for (const [, skill] of slots) used.add(skill);
}

const pairs = (table) =>
  Object.values(table ?? {})
    .map((row) => [row[1], row[2]])
    .sort((a, b) => a[0] - b[0]);

const skills = {};
const missing = [];
for (const id of [...used].sort((a, b) => a - b)) {
  const info = LIST[id];
  if (!info || !info.MaxLv) {
    missing.push(id);
    continue;
  }
  const entry = { n: info.SkillName, k: keyOf[id] ?? info[1], max: info.MaxLv };
  const sp = Array.from({ length: info.MaxLv }, (_, i) => info.SpAmount?.[i + 1] ?? 0);
  if (sp.some((value) => value)) entry.sp = sp;
  const need = pairs(info._NeedSkillList);
  if (need.length) entry.need = need;
  // What the game says for one job apart from the rest: different needs (the highest level is set after the descriptions are read).
  const needBy = {};
  for (const job of SIM_JOBS) {
    const own = info.NeedSkillList?.[job];
    if (own) needBy[job] = pairs(own);
  }
  if (Object.keys(needBy).length) entry.needBy = needBy;
  skills[id] = entry;
}

// Descriptions: Thai text in TIS-620, with the game's ^RRGGBB colour marks.
const descBuf = read(`${dir}skilldescript.lub`);
const desc = {};
if (descBuf) {
  const table = readLuaGlobals(descBuf, "windows-874", undefined, { SKID, JOBID: g.JOBID }).SKILL_DESCRIPT ?? {};
  for (const id of Object.keys(skills)) {
    const rows = table[id];
    if (!rows) continue;
    const lines = Object.keys(rows)
      .map(Number)
      .sort((a, b) => a - b)
      .slice(1) // the first line is the skill's name again
      .map((i) => String(rows[i]).replace(/\^[0-9a-fA-F]{6}/g, "").trim())
      .filter((line) => line && line !== "_");
    if (lines.length) desc[id] = lines;
    // A skill the game gives for a quest, not for a skill point ("Requirement : Complete quest").
    if (lines.some((line) => /^Requirements?\s*:\s*Complete quest/i.test(line))) skills[id].q = 1;
  }
} else {
  console.warn("skilldescript.lub is not in the archive: no descriptions written");
}

// Highest level. The table's MaxLv is the most the skill ever reaches (Bowling Bash 15), but the game's own
// description gives both numbers ("MAX Lv : 10/ MAX Lv Awakening : 15"): a job that is not Awakened stops at the first,
// and SKILL_INFO_AWAKEN says where an Awakened job (and each of its stages) stops.
for (const [id, entry] of Object.entries(skills)) {
  const line = desc[id]?.find((text) => /^MAX Lv/i.test(text)) ?? "";
  const both = /MAX Lv\s*:\s*(\d+)\s*\/\s*MAX Lv Awakening\s*:\s*(\d+)/i.exec(line);
  if (both) {
    entry.max = Number(both[1]);
    entry.aw = Number(both[2]);
  }
  const by = {};
  for (const job of SIM_JOBS) {
    const level = AWAKEN[id]?.[job]?.MaxLv;
    if (level && level !== entry.max) by[job] = level;
  }
  if (Object.keys(by).length) entry.by = by;
}

// Icons, one picture.
const tiles = [];
let iconCount = 0;
for (const entry of Object.values(skills)) {
  const bmp = read(`data/texture/유저인터페이스/item/${String(entry.k).toLowerCase()}.bmp`);
  if (!bmp) continue;
  try {
    const { rgba, width, height } = bmpToRgba(bmp);
    const picture = await sharp(rgba, { raw: { width, height, channels: 4 } })
      .resize(ICON_SIZE, ICON_SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "nearest" })
      .png()
      .toBuffer();
    entry.i = iconCount;
    tiles.push({ input: picture, left: (iconCount % ICON_COLUMNS) * ICON_SIZE, top: Math.floor(iconCount / ICON_COLUMNS) * ICON_SIZE });
    iconCount++;
  } catch (error) {
    console.warn(`icon of ${entry.k}: ${error.message}`);
  }
}
fs.mkdirSync(path.dirname(ICON_OUT), { recursive: true });
await sharp({
  create: { width: ICON_COLUMNS * ICON_SIZE, height: Math.max(Math.ceil(iconCount / ICON_COLUMNS), 1) * ICON_SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite(tiles)
  .png({ compressionLevel: 9 })
  .toFile(ICON_OUT);

fs.writeFileSync(TREE_OUT, JSON.stringify({ icons: { url: ICON_URL, size: ICON_SIZE, columns: ICON_COLUMNS }, jobs, skills }));
fs.writeFileSync(DESC_OUT, JSON.stringify(desc));

const noIcon = Object.values(skills).filter((entry) => entry.i === undefined).length;
console.log(`${Object.keys(jobs).length} jobs, ${Object.keys(skills).length} skills, ${Object.keys(desc).length} descriptions, ${iconCount} icons (${noIcon} skills without one)`);
if (missing.length) console.log(`skills in a tree but not in the skill list (left out): ${missing.map((id) => keyOf[id] ?? id).join(", ")}`);
