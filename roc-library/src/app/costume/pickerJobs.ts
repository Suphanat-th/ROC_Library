import { SIM_JOBS } from "@/data/simJobs";
import { CostumeIndex } from "@/types/costume";
import { PickerJob } from "./JobPicker";

/** The Costume jobs that two jobs of the Status & Skill list share with different genders (Bard and Dancer, Clown and Gypsy). */
const SPLIT_BY_GENDER = new Set(
  SIM_JOBS.filter((job) => SIM_JOBS.some((other) => other.costume === job.costume && other.tier === job.tier && other.gender !== job.gender)).map((job) => job.costume),
);

/**
 * The jobs the chooser offers in the Costume simulator: the Status & Skill simulator's list (so it can draw the paths a
 * job is reached by), each with the body of the Costume job whose picture stands for it. An Awakened job wears the High
 * Class job's body, so every job of the list can wear every costume.
 */
export function pickerJobsFrom(index: CostumeIndex): PickerJob[] {
  return SIM_JOBS.map((job) => {
    const costumeJob = index.jobs.find((entry) => entry.id === job.costume);
    // Bard and Dancer share one Costume job; each shows its own gender's body, the others show the body of the gender chosen.
    const body = costumeJob ? (SPLIT_BY_GENDER.has(job.costume) ? { [job.gender]: costumeJob.body[job.gender] } : costumeJob.body) : {};
    return { id: job.id, label: job.label, tier: job.tier, family: job.family, genders: costumeJob?.genders ?? ["m", "f"], body };
  });
}
