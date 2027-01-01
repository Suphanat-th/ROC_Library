// The Spawn alarm: an 8-bit chime played twice when a timed boss reaches its Respawn window.
// Web Audio rather than <audio>, because iPhones ignore an <audio> element's volume. The chime is earshot's
// alarm/chip, the same as the Central Lab's Stage alarm (copied, so each Tool keeps its own files).

const CHIME = "/assets/sound/mvp/spawn.mp3";
const ROUNDS = 2;
const GAP_S = 0.35;
const GAIN = 0.8;

let context: AudioContext | null = null;
let chime: Promise<AudioBuffer | null> | null = null;

/** Browsers start sound only after the player has pressed something: call this from any press on the page. It also
    fetches the chime once, so the alarm never waits for the network. Returns whether sound can play now. */
export function prepareSpawnAlarm(): boolean {
  if (typeof window === "undefined") return false;
  if (!context) {
    context = new AudioContext();
    chime = fetch(CHIME)
      .then((res) => res.arrayBuffer())
      .then((data) => context!.decodeAudioData(data))
      .catch(() => null);
  }
  if (context.state === "suspended") void context.resume();
  return context.state === "running";
}

/** Whether a press has already unlocked the sound. */
export const spawnAlarmReady = () => context?.state === "running";

export async function playSpawnAlarm(rounds = ROUNDS) {
  prepareSpawnAlarm();
  if (!context || !chime) return;
  const buffer = await chime;
  if (!buffer) return;
  if (context.state === "suspended") await context.resume().catch(() => {});
  const gain = context.createGain();
  gain.gain.value = GAIN;
  gain.connect(context.destination);
  let at = context.currentTime + 0.05;
  for (let i = 0; i < rounds; i++) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start(at);
    at += buffer.duration + GAP_S;
  }
}
