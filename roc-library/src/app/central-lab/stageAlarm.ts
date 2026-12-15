// The Stage alarm (see GLOSSARY): an 8-bit chime, then Ad Chi saying which Stage is ready, played twice.
// Web Audio rather than <audio>, because iPhones ignore an <audio> element's volume.
// The voice lines are VoiceStudio (VoxCPM2, voice AdChi-Lock, seed 7) and the chime is earshot's alarm/chip.

const BASE = "/assets/sound/central-lab";
const CHIME = `${BASE}/alarm.mp3`;
const voiceFile = (stage: number) => `${BASE}/stage-${stage}.mp3`;
const STAGE_COUNT = 3;
const GAP_S = 0.15;
const ROUNDS = 2;
const ROUND_GAP_S = 0.5;

let context: AudioContext | null = null;
let output: GainNode | null = null;
let buffers: Promise<Map<string, AudioBuffer>> | null = null;
let playing: AudioBufferSourceNode[] = [];

/** Slider 0-100 to gain: squared, so the lower half of the slider is not all nearly as loud. */
const gainFor = (volume: number) => (Math.max(0, Math.min(100, volume)) / 100) ** 2;

async function loadAll(ctx: AudioContext) {
  const files = [CHIME, ...Array.from({ length: STAGE_COUNT }, (_, i) => voiceFile(i + 1))];
  const entries = await Promise.all(
    files.map(async (file) => {
      try {
        const response = await fetch(file);
        return [file, await ctx.decodeAudioData(await response.arrayBuffer())] as const;
      } catch {
        return null;
      }
    }),
  );
  return new Map(entries.filter((entry) => entry !== null));
}

/**
 * Call from a click (Start, the test button): browsers only let sound start after the player has pressed something,
 * and the files are fetched here once so the alarm itself never waits for the network.
 */
export function prepareStageAlarm() {
  if (typeof window === "undefined") return;
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.connect(context.destination);
    buffers = loadAll(context);
  }
  if (context.state === "suspended") void context.resume();
}

export function setStageAlarmVolume(volume: number) {
  if (output) output.gain.value = gainFor(volume);
}

export function stopStageAlarm() {
  for (const source of playing) {
    try {
      source.stop();
    } catch {
      // already ended
    }
  }
  playing = [];
}

/** Plays the alarm for Stage `stage` (1-3); `rounds` is 1 for the test button. */
export async function playStageAlarm(stage: number, volume: number, rounds = ROUNDS) {
  prepareStageAlarm();
  if (!context || !output || !buffers || volume <= 0) return;
  const loaded = await buffers;
  if (context.state === "suspended") await context.resume().catch(() => {});

  stopStageAlarm();
  output.gain.value = gainFor(volume);
  const parts = [loaded.get(CHIME), loaded.get(voiceFile(stage))].filter(
    (buffer): buffer is AudioBuffer => buffer !== undefined,
  );
  let at = context.currentTime + 0.05;
  for (let round = 0; round < rounds; round++) {
    for (const buffer of parts) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(output);
      source.start(at);
      source.onended = () => {
        playing = playing.filter((s) => s !== source);
      };
      playing.push(source);
      at += buffer.duration + GAP_S;
    }
    at += ROUND_GAP_S;
  }
}
