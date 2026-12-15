"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Bounds, Character, drawCharacter, drawSpriteAction, Gear, measureCharacter, measureSprite, SpriteAsset } from "@/utils/spriteComposer";
import { loadBody, loadHead, loadMob } from "@/utils/costumeCharacter";
import { loadCustomCostume } from "@/utils/customCostume";
import { costumeFileUrl } from "@/utils/costumePack";

/* A bare-handed male Novice wearing the Custom Costume Chizendaisu.Mb, hitting a Poring, drawn from the game's own
   sprites (the same packs as the Costume simulator). An ACT holds 8 directions for each motion: action = motion × 8 +
   direction. The costume has only Idle, Walk and Sit, so it plays its Idle while he casts and swings. */
const BODY_NAME = "초보자_남";
const COSTUME = "chizendaisu_mb";
const HAIRSTYLE = 1;
const STAND = 0;
const ATTACK = 5;
const CAST = 12;
/** Facing right, towards the Poring. */
const NOVICE_FACING = 6;
/** The one view of the costume that facing shows. */
const COSTUME_VIEWS = ["side"];
/** The Poring (a monster's ACT: idle 0, walk 1, attack 2, damage 3, die 4) faces left, towards the Novice. */
const PORING_IDLE = 0;
const PORING_HURT = 3;
const PORING_FACING = 2;
const novice = (motion: number) => motion * 8 + NOVICE_FACING;
const poring = (motion: number) => motion * 8 + PORING_FACING;

/** The size the picture is drawn at before the page scales it down, in pixels. */
const WIDTH = 640;
const HEIGHT = 560;
/** How far the Poring stands from the Novice, in sprite pixels. */
const GAP = 58;
/** A Poring's size when its sprite did not come, so the numbers still know where to float. */
const PORING_BOUNDS: Bounds = { minX: -18, minY: -36, maxX: 18, maxY: 0 };
/** How long a damage number floats and fades, in seconds, and how far it rises, in picture pixels. */
const NUMBER_LIFE = 0.9;
const NUMBER_RISE = 80;
const HIT_VOLUME = 0.4;
/** The fastest the hit sound repeats, in milliseconds. */
const SOUND_GAP_MS = 80;
/** The game's skill icons (the Skill simulator's sheet): 24-pixel tiles, 32 to a row. The two are samples, not named skills. */
const ICONS_URL = "/assets/images/skill/icons.png";
const ICON_SIZE = 24;
const ICON_COLUMNS = 32;
/** An icon for a skill other than the one cast (it waits on Global CD only), and one for the skill cast itself. */
const ICON_OTHER = 3;
const ICON_THIS = 1;
const SOUND_KEY = "roc-cast-sound";

interface Loaded {
  character: Character;
  poring: SpriteAsset | undefined;
  scale: number;
  novice: { x: number; y: number };
  mob: { x: number; y: number; top: number };
  /** The middle of his head and the top of it, where the Cast gauge hangs. */
  head: { x: number; top: number };
}

const union = (all: Bounds | null, b: Bounds | null): Bounds | null =>
  !b ? all : !all ? b : { minX: Math.min(all.minX, b.minX), minY: Math.min(all.minY, b.minY), maxX: Math.max(all.maxX, b.maxX), maxY: Math.max(all.maxY, b.maxY) };

/** One size and place for the pair, so nothing jumps from one motion to the next. */
function layout(character: Character, mob: SpriteAsset | undefined): Loaded {
  const nb = measureCharacter(character, [STAND, ATTACK, CAST].map(novice)) ?? { minX: -30, minY: -100, maxX: 30, maxY: 0 };
  const pb =
    (mob && [PORING_IDLE, PORING_HURT].map((motion) => measureSprite(mob, poring(motion))).reduce<Bounds | null>(union, null)) || PORING_BOUNDS;

  const width = GAP + pb.maxX - nb.minX;
  // Room above the Poring for the damage numbers, and a little ground below.
  const scale = Math.min((WIDTH * 0.92) / width, (HEIGHT * 0.92) / (nb.maxY - nb.minY || 1));
  const x = WIDTH / 2 - ((nb.minX + GAP + pb.maxX) / 2) * scale;
  const y = HEIGHT - 16 - nb.maxY * scale;
  // The gauge goes over the head itself, not over what he wears: a costume can stand far higher.
  const hb = measureCharacter({ body: character.body, head: character.head }, [STAND, CAST].map(novice)) ?? nb;
  return {
    character,
    poring: mob,
    scale,
    novice: { x, y },
    mob: { x: x + GAP * scale, y, top: y + pb.minY * scale },
    head: { x: x + ((hb.minX + hb.maxX) / 2) * scale, top: y + hb.minY * scale },
  };
}

/** `value` brought into 0 up to (not including) `cycle`: a time can run a hair below 0 or past the loop. */
/** Seconds the Ready flash lasts. */
const READY_FLASH = 0.3;
const within = (value: number, cycle: number) => (((value % cycle) + cycle) % cycle) || 0;

/**
 * The Novice acts out the Cast bar on a Poring: he casts while Fixed cast and VCT run, swings once the cast is over
 * (the swing takes as long as ASPD allows one attack), and stands for the rest of the wait. Each swing that lands
 * floats `damage` over the Poring, makes it flinch and plays the hit sound. `elapsed` is the second the bar is at
 * (null when nothing runs), `cycle` the seconds one round of the bar takes.
 */
export default function NoviceSwing({
  elapsed,
  fct,
  castEnd,
  globalCd,
  skillCd,
  swing,
  cycle,
  damage,
}: {
  elapsed: number | null;
  /** Seconds of Fixed cast; the rest of the cast, up to `castEnd`, is VCT. */
  fct: number;
  castEnd: number;
  /** Seconds after the cast of the Global CD (after its reductions) and of the Skill CD; all start when the cast ends. */
  globalCd: number;
  skillCd: number;
  /** The ASPD delay: one swing lasts this long, and it holds every skill as long as the Global CD does. */
  swing: number;
  cycle: number;
  damage: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const layers = useRef<{ novice: HTMLCanvasElement; mob: HTMLCanvasElement } | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // The skill icons for the Skill slots; without them a slot is a plain dark disc.
  const [icons, setIcons] = useState<HTMLImageElement | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  const before = useRef<number | null>(null);
  const lastSound = useRef(-Infinity);

  useEffect(() => {
    let cancelled = false;
    // The Poring is a nicety: without it the Novice still swings and the numbers still float.
    Promise.all([
      loadBody("m", BODY_NAME, 0),
      loadHead("m", HAIRSTYLE, 0),
      loadMob("poring").catch(() => undefined),
      loadCustomCostume(COSTUME, undefined, COSTUME_VIEWS).catch(() => undefined),
    ])
      .then(([body, head, mob, costume]) => {
        if (cancelled) return;
        if (!body || !head) return setFailed(true);
        // The Custom Costume is a nicety too: without it he is bare, as before.
        const extras: Gear[] = costume ? [{ kind: "costume", asset: costume }] : [];
        setLoaded(layout({ body, head, extras }, mob));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setIcons(image);
    image.src = ICONS_URL;
  }, []);

  // The sound switch is remembered on this device.
  useEffect(() => {
    setSoundOn(localStorage.getItem(SOUND_KEY) !== "off");
  }, []);
  const switchSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem(SOUND_KEY, next ? "on" : "off");
  };

  // The moment a swing lands, in seconds into the loop.
  const hitAt = cycle > 0 ? within(castEnd + swing, cycle) : 0;

  // The hit sound, when the bar passes the moment a swing lands. A browser keeps a page silent until the player has
  // touched it once (a key, a click); until then the sound is simply skipped.
  useEffect(() => {
    const previous = before.current;
    before.current = elapsed;
    if (!soundOn || elapsed === null || previous === null || cycle <= 0) return;
    const passed = previous <= elapsed ? previous < hitAt && hitAt <= elapsed : hitAt > previous || hitAt <= elapsed;
    if (!passed) return;
    // Swings that come faster than this would only blur into one buzz; the damage numbers still show every one.
    const now = performance.now();
    if (now - lastSound.current < SOUND_GAP_MS) return;
    lastSound.current = now;
    audio.current ??= new Audio(costumeFileUrl("sfx/hit_fist1.wav"));
    const sound = audio.current.cloneNode() as HTMLAudioElement;
    sound.volume = HIT_VOLUME;
    sound.play().catch(() => {});
  }, [elapsed, soundOn, cycle, hitAt]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !loaded) return;
    const { character, scale } = loaded;
    layers.current ??= (() => {
      const make = () => Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
      return { novice: make(), mob: make() };
    })();
    const t = Number.isFinite(elapsed) ? Math.max(elapsed ?? 0, 0) : 0;

    // The Novice
    let motion = STAND;
    if (elapsed !== null && t < castEnd) motion = CAST;
    else if (elapsed !== null && t < castEnd + swing) motion = ATTACK;
    const action = novice(motion);
    const frames = character.body.act.actions[action]?.frames.length ?? 1;
    const delay = character.body.act.actions[action]?.delay ?? 100;
    let bodyFrame = 0;
    if (motion === CAST) bodyFrame = Math.floor((t * 1000) / delay) % frames;
    // One swing is stretched over the time ASPD gives one attack, as the game does.
    else if (motion === ATTACK) bodyFrame = Math.floor(((t - castEnd) / Math.max(swing, 0.001)) * frames);
    // Never a frame the motion does not have, whatever the time says.
    bodyFrame = Math.min(Math.max(bodyFrame, 0), frames - 1);
    // The costume runs on a clock of its own, not the bar's, so it does not jump back when the bar starts a new round.
    drawCharacter(layers.current.novice.getContext("2d")!, character, { action, bodyFrame, elapsed: performance.now() }, loaded.novice.x, loaded.novice.y, scale);

    // How long ago the last swing landed (a swing from the loop before still counts at the start of this one).
    const age = elapsed !== null && cycle > 0 ? within(t - hitAt, cycle) : Infinity;

    // The Poring: idle, and a flinch for as long as its damage motion runs after a hit.
    const mobCtx = layers.current.mob.getContext("2d")!;
    mobCtx.clearRect(0, 0, WIDTH, HEIGHT);
    if (loaded.poring) {
      const hurt = loaded.poring.act.actions[poring(PORING_HURT)];
      const flinching = Boolean(hurt) && age * 1000 < hurt.delay * hurt.frames.length;
      const motionId = flinching ? PORING_HURT : PORING_IDLE;
      const current = loaded.poring.act.actions[poring(motionId)];
      const count = current?.frames.length ?? 1;
      const sinceMs = flinching ? age * 1000 : t * 1000;
      const frame = Math.floor(sinceMs / (current?.delay ?? 100));
      drawSpriteAction(mobCtx, loaded.poring, poring(motionId), Math.min(Math.max(frame, 0), flinching ? count - 1 : Infinity) % count, loaded.mob.x, loaded.mob.y, scale);
    }

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(layers.current.mob, 0, 0);
    ctx.drawImage(layers.current.novice, 0, 0);

    // The Cast gauge over his head while the cast runs, as the game hangs one over a character that casts: the phase
    // (FCT, then VCT) over a bar that fills across the whole cast, each phase in its colour from the Cast bar.
    if (elapsed !== null && castEnd > 0 && t < castEnd) {
      const css = getComputedStyle(document.documentElement);
      const fctColour = css.getPropertyValue("--color-warning").trim() || "#f59e0b";
      const vctColour = css.getPropertyValue("--color-primary").trim() || "#0284c7";
      const width = Math.max(64 * scale, 110);
      const height = Math.max(6 * scale, 10);
      const left = loaded.head.x - width / 2;
      const top = loaded.head.top - 14 - height;
      const split = (Math.min(Math.max(fct, 0), castEnd) / castEnd) * width;
      const filled = (t / castEnd) * width;
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
      ctx.fillRect(left - 2, top - 2, width + 4, height + 4);
      ctx.fillStyle = "#3a3f47";
      ctx.fillRect(left, top, width, height);
      ctx.fillStyle = fctColour;
      ctx.fillRect(left, top, Math.min(filled, split), height);
      if (filled > split) {
        ctx.fillStyle = vctColour;
        ctx.fillRect(left + split, top, filled - split, height);
      }
      ctx.font = `700 ${Math.round(Math.max(18, scale * 9))}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
      ctx.fillStyle = "#ffffff";
      const label = t < fct ? "FCT" : "VCT";
      ctx.strokeText(label, loaded.head.x, top - 6);
      ctx.fillText(label, loaded.head.x, top - 6);
      ctx.restore();
    }

    // Once the cast is over, three Skill slots hang over his head as the game's hotbar shows a skill that waits: an icon
    // with a dark Cooldown sweep that clears clockwise from the top, and the seconds left in the middle. Each counts only
    // its own time: Global CD (a skill other than the one cast), the ASPD delay (his motion, drawn as a clock rather than a
    // skill) and Skill CD (the skill cast). Other skills are usable once the first two are both gone.
    const css = getComputedStyle(document.documentElement);
    const font = getComputedStyle(document.body).fontFamily;
    const size = Math.max(34 * scale, 60);
    const labelSize = Math.round(Math.max(16, scale * 8));
    const centreY = loaded.head.top - 12 - labelSize - 6 - size / 2;
    if (elapsed !== null && t >= castEnd) {
      const since = t - castEnd;
      const slots = [
        { name: "Global CD", seconds: globalCd, icon: ICON_OTHER, colour: css.getPropertyValue("--color-success").trim() || "#16a34a" },
        { name: "ASPD", seconds: swing, icon: null, colour: css.getPropertyValue("--color-info").trim() || "#0ea5e9" },
        { name: "Skill CD", seconds: skillCd, icon: ICON_THIS, colour: css.getPropertyValue("--color-error").trim() || "#dc2626" },
      ].filter((slot) => slot.seconds > 0 && since < slot.seconds);
      const gap = size * 0.45;
      const first = loaded.head.x - (slots.length * size + (slots.length - 1) * gap) / 2 + size / 2;
      slots.forEach((slot, i) => {
        const cx = first + i * (size + gap);
        const lit = Math.min(Math.max(since / slot.seconds, 0), 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, centreY, size / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = "#1c2433";
        ctx.fillRect(cx - size / 2, centreY - size / 2, size, size);
        if (slot.icon === null) {
          // The ASPD slot: a clock face, since it is his motion that holds him, not a skill.
          ctx.strokeStyle = slot.colour;
          ctx.lineCap = "round";
          ctx.lineWidth = Math.max(2, size * 0.06);
          ctx.beginPath();
          ctx.arc(cx, centreY, size * 0.3, 0, Math.PI * 2);
          ctx.moveTo(cx, centreY);
          ctx.lineTo(cx, centreY - size * 0.2);
          ctx.moveTo(cx, centreY);
          ctx.lineTo(cx + size * 0.14, centreY + size * 0.08);
          ctx.stroke();
        } else if (icons) {
          ctx.imageSmoothingEnabled = false;
          const column = slot.icon % ICON_COLUMNS;
          const row = Math.floor(slot.icon / ICON_COLUMNS);
          ctx.drawImage(icons, column * ICON_SIZE, row * ICON_SIZE, ICON_SIZE, ICON_SIZE, cx - size / 2, centreY - size / 2, size, size);
        }
        // The dark part is what is still to wait: it runs from where the lit part ends round to the top again.
        ctx.fillStyle = "rgba(0, 0, 0, 0.66)";
        ctx.beginPath();
        ctx.moveTo(cx, centreY);
        ctx.arc(cx, centreY, size, -Math.PI / 2 + lit * Math.PI * 2, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.lineWidth = Math.max(3, size * 0.07);
        ctx.strokeStyle = slot.colour;
        ctx.beginPath();
        ctx.arc(cx, centreY, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
        ctx.fillStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.textBaseline = "middle";
        ctx.font = `700 ${Math.round(size * 0.36)}px ${font}`;
        const left = (slot.seconds - since).toFixed(1);
        ctx.strokeText(left, cx, centreY);
        ctx.fillText(left, cx, centreY);
        ctx.textBaseline = "alphabetic";
        ctx.font = `700 ${labelSize}px ${font}`;
        ctx.strokeText(slot.name, cx, centreY + size / 2 + labelSize + 4);
        ctx.fillText(slot.name, cx, centreY + size / 2 + labelSize + 4);
        ctx.restore();
      });
    }

    // The Ready flash: "READY" for 0.3 s the moment other skills can be used again (Global CD and ASPD slots both
    // gone). When that moment is the end of the round it shows at the start of the next. Left out when a whole round is
    // so short it would never stop flashing.
    if (elapsed !== null && cycle >= READY_FLASH * 2) {
      const readyAge = within(t - (castEnd + Math.max(globalCd, swing)), cycle);
      if (readyAge < READY_FLASH) {
        const fade = 1 - readyAge / READY_FLASH;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = `800 ${Math.round(size * 0.5 * (1 + 0.15 * (1 - fade)))}px ${font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.lineJoin = "round";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
        ctx.fillStyle = css.getPropertyValue("--color-success").trim() || "#16a34a";
        const y = centreY - size / 2 - 10;
        ctx.strokeText("READY", loaded.head.x, y);
        ctx.fillText("READY", loaded.head.x, y);
        ctx.restore();
      }
    }

    // Damage numbers: one for the last swing, and for earlier ones that still float when swings come faster than they fade.
    if (Number.isFinite(age)) {
      const text = damage.toLocaleString("en-US");
      ctx.save();
      ctx.font = `700 ${Math.round(scale * 15 + 6)}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      ctx.lineWidth = 7;
      // When swings come fast the numbers are shorter lived, so they do not pile into one blot.
      const life = Math.min(NUMBER_LIFE, Math.max(0.35, cycle * 1.8));
      for (let n = 0; n < 8 && age + n * cycle < life; n++) {
        const ageOfN = age + n * cycle;
        const rise = (ageOfN / NUMBER_LIFE) * NUMBER_RISE;
        ctx.globalAlpha = Math.min(1, (life - ageOfN) / (life * 0.4));
        ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillStyle = "#ffffff";
        ctx.strokeText(text, loaded.mob.x, loaded.mob.top - 8 - rise);
        ctx.fillText(text, loaded.mob.x, loaded.mob.top - 8 - rise);
      }
      ctx.restore();
    }
  }, [loaded, icons, elapsed, fct, castEnd, globalCd, skillCd, swing, cycle, hitAt, damage]);

  // The sprites did not come (no Asset host, offline): leave no empty box, the rest of the page works without him.
  if (failed) return null;

  return (
    <figure className="mt-4 flex flex-col items-center border-t border-base-300 pt-3">
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Novice ร่ายแล้วตี Poring ตามหลอด"
        className="h-63 w-72 sm:h-105 sm:w-120"
      />
      <figcaption className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs opacity-80">
        <span>
          Novice ใส่ Chizendaisu.Mb · มือเปล่า · ร่ายระหว่าง FCT/VCT แล้วตี 1 ครั้งใช้เวลา {swing.toFixed(2)} วิ ตาม ASPD · ดาเมจตัวอย่าง{" "}
          {damage.toLocaleString("en-US")}
        </span>
        <button
          type="button"
          onClick={switchSound}
          aria-pressed={soundOn}
          className="btn btn-ghost btn-xs gap-1 border border-base-300"
        >
          {soundOn ? <Volume2 aria-hidden="true" className="size-3.5" /> : <VolumeX aria-hidden="true" className="size-3.5" />}
          เสียงตี {soundOn ? "เปิด" : "ปิด"}
        </button>
      </figcaption>
    </figure>
  );
}
