/** public/assets/json/SkillTree.json and SkillDesc.json, made by scripts/extract-skill-tree.mjs. */

export interface SkillInfo {
  /** The skill's name. */
  n: string;
  /** The game's key for the skill (such as KN_BOWLINGBASH). */
  k: string;
  /** Its highest level when the job is not Awakened. */
  max: number;
  /** The highest level it reaches once Awakened, when the game's description gives one. */
  aw?: number;
  /** SP at each level, level 1 first; missing when the skill costs none. */
  sp?: number[];
  /** Skills it needs first: [skill, level] pairs. */
  need?: [number, number][];
  /** A different highest level for one job (job number), as the Awakened jobs have. */
  by?: Record<string, number>;
  /** Different needs for one job (job number). */
  needBy?: Record<string, [number, number][]>;
  /** 1 when the game gives the skill for a quest, not for a skill point. */
  q?: 1;
  /** Where its icon sits in the icon picture. */
  i?: number;
}

export interface SkillJob {
  /** The job it inherits skills from. */
  up?: number;
  /** [grid slot, skill]: seven slots to a row. */
  slots: [number, number][];
}

export interface SkillTreeFile {
  icons: { url: string; size: number; columns: number };
  jobs: Record<string, SkillJob>;
  skills: Record<string, SkillInfo>;
}

export type SkillDescFile = Record<string, string[]>;
