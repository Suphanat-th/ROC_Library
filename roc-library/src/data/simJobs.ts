/**
 * The jobs of the Status & Skill simulator, with their Level cap, where their skills come from and which job's
 * sprite stands for them. Keep `jt` in step with SIM_JOBS in scripts/extract-skill-tree.mjs.
 *
 * Level caps are the owner's (see GLOSSARY, Level cap). Two are not: the Novice's Job level 10, and Gunslinger and
 * Ninja at Job level 70, which is what the game's server software has for them; correct them here if ROC differs.
 */

export type SimTier = "class12" | "high" | "extended" | "awakened";

export interface SimJob {
  id: string;
  label: string;
  tier: SimTier;
  /** The main job of the line (the picker's left column). */
  family: string;
  /** The game's job number (JT_*); names the job's own tree in SkillTree.json. */
  jt: number;
  baseCap: number;
  jobCap: number;
  /** The job's name in the Job bonus table (an Awakened job uses the High Class job's). */
  bonus: string;
  /** The Costume simulator job whose picture stands for this one, and which gender's body to draw. */
  costume: string;
  gender: "m" | "f";
  /** The job whose skill points this one starts with (none for a Novice or a Super Novice). */
  carry?: string;
  /** The jobs whose trees this one shows as tabs, first to last (job numbers). */
  tabs: number[];
}

type Row = [id: string, label: string, family: string, jt: number, base: number, job: number, bonus: string, costume: string, gender: "m" | "f", carry: string | undefined, tabs: number[]];

const CLASS12: Row[] = [
  ["novice", "Novice", "Novice", 0, 99, 10, "Novice", "novice", "m", undefined, [0]],
  ["swordman", "Swordman", "Swordman", 1, 99, 50, "Swordman", "swordman", "m", "novice", [0, 1]],
  ["knight", "Knight", "Swordman", 7, 99, 50, "Knight", "knight", "m", "swordman", [0, 1, 7]],
  ["crusader", "Crusader", "Swordman", 14, 99, 50, "Crusader", "crusader", "m", "swordman", [0, 1, 14]],
  ["acolyte", "Acolyte", "Acolyte", 4, 99, 50, "Acolyte", "acolyte", "m", "novice", [0, 4]],
  ["priest", "Priest", "Acolyte", 8, 99, 50, "Priest", "priest", "m", "acolyte", [0, 4, 8]],
  ["monk", "Monk", "Acolyte", 15, 99, 50, "Monk", "monk", "m", "acolyte", [0, 4, 15]],
  ["magician", "Magician", "Magician", 2, 99, 50, "Mage", "magician", "m", "novice", [0, 2]],
  ["wizard", "Wizard", "Magician", 9, 99, 50, "Wizard", "wizard", "m", "magician", [0, 2, 9]],
  ["sage", "Sage", "Magician", 16, 99, 50, "Sage", "sage", "m", "magician", [0, 2, 16]],
  ["merchant", "Merchant", "Merchant", 5, 99, 50, "Merchant", "merchant", "m", "novice", [0, 5]],
  ["blacksmith", "Blacksmith", "Merchant", 10, 99, 50, "Blacksmith", "blacksmith", "m", "merchant", [0, 5, 10]],
  ["alchemist", "Alchemist", "Merchant", 18, 99, 50, "Alchemist", "alchemist", "m", "merchant", [0, 5, 18]],
  ["archer", "Archer", "Archer", 3, 99, 50, "Archer", "archer", "m", "novice", [0, 3]],
  ["hunter", "Hunter", "Archer", 11, 99, 50, "Hunter", "hunter", "m", "archer", [0, 3, 11]],
  ["bard", "Bard", "Archer", 19, 99, 50, "Bard", "bard-dancer", "m", "archer", [0, 3, 19]],
  ["dancer", "Dancer", "Archer", 20, 99, 50, "Dancer", "bard-dancer", "f", "archer", [0, 3, 20]],
  ["thief", "Thief", "Thief", 6, 99, 50, "Thief", "thief", "m", "novice", [0, 6]],
  ["assassin", "Assassin", "Thief", 12, 99, 50, "Assassin", "assassin", "m", "thief", [0, 6, 12]],
  ["rogue", "Rogue", "Thief", 17, 99, 50, "Rogue", "rogue", "m", "thief", [0, 6, 17]],
  ["taekwon", "Taekwon", "Taekwon", 4046, 99, 50, "Taekwon", "taekwon", "m", "novice", [0, 4046]],
  ["star-gladiator", "Star Gladiator", "Taekwon", 4047, 99, 50, "Star_Gladiator", "star-gladiator", "m", "taekwon", [0, 4046, 4047]],
  ["soul-linker", "Soul Linker", "Taekwon", 4049, 99, 50, "Soul_Linker", "soul-linker", "m", "taekwon", [0, 4046, 4049]],
  ["ninja", "Ninja", "Ninja", 25, 99, 70, "Ninja", "ninja", "m", "novice", [0, 25]],
  ["gunslinger", "Gunslinger", "Gunslinger", 24, 99, 70, "Gunslinger", "gunslinger", "m", "novice", [0, 24]],
];

/** A High Class job is a Class 2 job's trans form: it takes the first job's skill points and replaces the Class 2 job's. */
const HIGH: Row[] = [
  ["lord-knight", "Lord Knight", "Swordman", 4008, 99, 70, "Lord_Knight", "lord-knight", "m", "swordman", [0, 1, 7, 4008]],
  ["paladin", "Paladin", "Swordman", 4015, 99, 70, "Paladin", "paladin", "m", "swordman", [0, 1, 14, 4015]],
  ["high-priest", "High Priest", "Acolyte", 4009, 99, 70, "High_Priest", "high-priest", "m", "acolyte", [0, 4, 8, 4009]],
  ["champion", "Champion", "Acolyte", 4016, 99, 70, "Champion", "champion", "m", "acolyte", [0, 4, 15, 4016]],
  ["high-wizard", "High Wizard", "Magician", 4010, 99, 70, "High_Wizard", "high-wizard", "m", "magician", [0, 2, 9, 4010]],
  ["professor", "Professor", "Magician", 4017, 99, 70, "Professor", "professor", "m", "magician", [0, 2, 16, 4017]],
  ["whitesmith", "Whitesmith", "Merchant", 4011, 99, 70, "Whitesmith", "whitesmith", "m", "merchant", [0, 5, 10, 4011]],
  ["creator", "Creator", "Merchant", 4019, 99, 70, "Creator", "creator", "m", "merchant", [0, 5, 18, 4019]],
  ["sniper", "Sniper", "Archer", 4012, 99, 70, "Sniper", "sniper", "m", "archer", [0, 3, 11, 4012]],
  ["clown", "Clown", "Archer", 4020, 99, 70, "Clown", "clown-gypsy", "m", "archer", [0, 3, 19, 4020]],
  ["gypsy", "Gypsy", "Archer", 4021, 99, 70, "Gypsy", "clown-gypsy", "f", "archer", [0, 3, 20, 4021]],
  ["assassin-cross", "Assassin Cross", "Thief", 4013, 99, 70, "Assassin_Cross", "assassin-cross", "m", "thief", [0, 6, 12, 4013]],
  ["stalker", "Stalker", "Thief", 4018, 99, 70, "Stalker", "stalker", "m", "thief", [0, 6, 17, 4018]],
];

const EXTENDED: Row[] = [
  ["super-novice", "Super Novice", "Novice", 23, 99, 99, "Super_Novice", "super-novice", "m", undefined, [0, 23]],
  ["expanded-super-novice", "Expanded Super Novice", "Novice", 4190, 120, 70, "Super_Novice_E", "expanded-super-novice", "m", "super-novice", [0, 23, 4190]],
  ["kagerou", "Kagerou", "Ninja", 4211, 120, 60, "Kagerou", "kagerou", "m", "ninja", [0, 25, 4211]],
  ["oboro", "Oboro", "Ninja", 4212, 120, 60, "Oboro", "oboro", "f", "ninja", [0, 25, 4212]],
  ["rebellion", "Rebellion", "Gunslinger", 4215, 120, 60, "Rebellion", "rebellion", "m", "gunslinger", [0, 24, 4215]],
];

/** An Awakened job is the High Class job it grows from: its tabs are that job's and its own Awakened tab. */
const AWAKENED_OF: [high: string, jt: number][] = [
  ["lord-knight", 8008],
  ["high-priest", 8009],
  ["high-wizard", 8010],
  ["whitesmith", 8011],
  ["sniper", 8012],
  ["assassin-cross", 8013],
  ["paladin", 8014],
  ["champion", 8015],
  ["professor", 8016],
  ["stalker", 8017],
  ["creator", 8018],
  ["clown", 8019],
  ["gypsy", 8020],
];

const make = (tier: SimTier) => (row: Row): SimJob => {
  const [id, label, family, jt, baseCap, jobCap, bonus, costume, gender, carry, tabs] = row;
  return { id: tier === "awakened" ? `awakened:${id}` : id, label, tier, family, jt, baseCap, jobCap, bonus, costume, gender, carry, tabs };
};

const high = HIGH.map(make("high"));

const awakened: SimJob[] = AWAKENED_OF.map(([from, jt]) => {
  const base = high.find((job) => job.id === from)!;
  return { ...base, id: `awakened:${from}`, label: `Awakened ${base.label}`, tier: "awakened", jt, baseCap: 120, jobCap: 75, carry: from, tabs: [...base.tabs, jt] };
});

export const SIM_JOBS: SimJob[] = [...CLASS12.map(make("class12")), ...high, ...EXTENDED.map(make("extended")), ...awakened];

export const SIM_JOB_BY_ID: ReadonlyMap<string, SimJob> = new Map(SIM_JOBS.map((job) => [job.id, job]));

export const SIM_TIER_LABEL: Record<SimTier, string> = {
  class12: "Class 1-2",
  high: "High Class",
  extended: "Extended",
  awakened: "Awakened",
};

/** The tab names of the Skill tree: the job each tab belongs to, by job number. */
export const TAB_LABEL: Record<number, string> = {
  0: "Novice",
  1: "Swordman",
  2: "Magician",
  3: "Archer",
  4: "Acolyte",
  5: "Merchant",
  6: "Thief",
  7: "Knight",
  8: "Priest",
  9: "Wizard",
  10: "Blacksmith",
  11: "Hunter",
  12: "Assassin",
  14: "Crusader",
  15: "Monk",
  16: "Sage",
  17: "Rogue",
  18: "Alchemist",
  19: "Bard",
  20: "Dancer",
  23: "Super Novice",
  24: "Gunslinger",
  25: "Ninja",
  4008: "Lord Knight",
  4009: "High Priest",
  4010: "High Wizard",
  4011: "Whitesmith",
  4012: "Sniper",
  4013: "Assassin Cross",
  4015: "Paladin",
  4016: "Champion",
  4017: "Professor",
  4018: "Stalker",
  4019: "Creator",
  4020: "Clown",
  4021: "Gypsy",
  4046: "Taekwon",
  4047: "Star Gladiator",
  4049: "Soul Linker",
  4190: "Expanded Super Novice",
  4211: "Kagerou",
  4212: "Oboro",
  4215: "Rebellion",
  8008: "Awakened Lord Knight",
  8009: "Awakened High Priest",
  8010: "Awakened High Wizard",
  8011: "Awakened Whitesmith",
  8012: "Awakened Sniper",
  8013: "Awakened Assassin Cross",
  8014: "Awakened Paladin",
  8015: "Awakened Champion",
  8016: "Awakened Professor",
  8017: "Awakened Stalker",
  8018: "Awakened Creator",
  8019: "Awakened Clown",
  8020: "Awakened Gypsy",
};

/** The path that leads to a job, as players say it: "Archer → Hunter", "High Archer → Sniper", "Archer → Sniper → Awakened Sniper". */
export function jobLine(job: SimJob): string {
  const first = job.tabs.find((jt) => jt !== 0);
  const from = first === undefined ? job.label : (TAB_LABEL[first] ?? job.label);
  if (job.tier === "awakened") return `${from} → ${job.label.replace("Awakened ", "")} → ${job.label}`;
  if (from === job.label) return job.label;
  return `${job.tier === "high" ? "High " : ""}${from} → ${job.label}`;
}

/** The job a job grows from, as the picker draws it: a first job has none (it is the start of its tree). */
function parentOf(job: SimJob): string | undefined {
  if (job.tier === "awakened") return job.carry; // the High Class job
  if (job.tier === "high") {
    const classTwo = job.tabs[job.tabs.length - 2];
    return SIM_JOBS.find((entry) => entry.tier === "class12" && entry.jt === classTwo)?.id;
  }
  return job.carry && job.carry !== "novice" ? job.carry : undefined;
}

export interface SimLineage {
  id: string;
  children: SimLineage[];
}

/** The trees of a main job: each starts at a job with no parent and holds every job that grows from it, in list order. */
export function lineageOf(family: string): SimLineage[] {
  const jobs = SIM_JOBS.filter((job) => job.family === family);
  const grow = (job: SimJob): SimLineage => ({ id: job.id, children: jobs.filter((child) => parentOf(child) === job.id).map(grow) });
  return jobs.filter((job) => parentOf(job) === undefined).map(grow);
}

export const SIM_AWAKEN_NOTE = "Awakened ต้องเป็น High Class Lv 99 / Job 70 ก่อน และขยายเป็น Base 120 / Job 75";

/** One class's share of the skill points: the tabs it fills and how many points the class gives. */
export interface SkillStage {
  label: string;
  tabs: number[];
  budget: number;
}

/**
 * The stages of the line that leads to a job, oldest first, as the game hands out skill points: Novice 9, the first
 * job 49, and so on; the current stage has what the Job level gives. A High Class job fills the Class 2 job's tab
 * and its own from one budget, and an Awakened job adds its points to its High Class job's (the Awakened levels
 * raise the High Class skills). A Super Novice's 98 begin with the Novice's 9.
 */
export function stagesOf(job: SimJob, jobLevel: number): SkillStage[] {
  const chain: SimJob[] = [];
  for (let at: SimJob | undefined = job; at; at = at.carry ? SIM_JOB_BY_ID.get(at.carry) : undefined) chain.unshift(at);

  // A stage is named for the job at its end ("Archer", "Hunter", "Sniper", "Awakened Sniper").
  const name = (entry: SimJob) => entry.label;

  const stages: SkillStage[] = [];
  let before: number[] = [];
  chain.forEach((entry, index) => {
    const last = index === chain.length - 1;
    let budget = last ? jobLevel - 1 : entry.jobCap - 1;
    let tabs = entry.tabs.filter((tab) => !before.includes(tab));
    before = entry.tabs;
    if (entry.id !== "novice" && tabs.includes(0)) {
      stages.push({ label: "Novice", tabs: [0], budget: 9 });
      tabs = tabs.filter((tab) => tab !== 0);
      budget -= 9;
    }
    if (entry.tier === "awakened" && stages.length) {
      const high = stages[stages.length - 1];
      high.tabs.push(...tabs);
      high.budget += Math.max(budget, 0);
      high.label = name(entry);
      return;
    }
    stages.push({ label: name(entry), tabs, budget: Math.max(budget, 0) });
  });
  return stages;
}
