import { LOGO_SRC } from "@/app/patch-convert/inlineImages";
import { loadBody, loadHead } from "@/utils/costumeCharacter";
import { drawCharacter, measureCharacter } from "@/utils/spriteComposer";
import type { CostumeGender } from "@/types/costume";

/** One skill with points (or a quest skill switched on) in the Build image. */
export interface BuildImageSkill {
  name: string;
  level: number;
  max: number;
  /** Where its icon sits in the icon picture. */
  icon?: number;
  /** Its place in the game's skill window (seven cells to a row). */
  slot: number;
  quest: boolean;
}

/** One class of the line, with the skills that have points. */
export interface BuildImageStage {
  label: string;
  used: number;
  budget: number;
  skills: BuildImageSkill[];
}

export interface BuildImageData {
  jobName: string;
  /** The path to the job, such as "Archer → Sniper". */
  jobLine: string;
  baseLevel: number;
  jobLevel: number;
  /** The six stats as the player gave them (no Job bonus), with the colour of each and the most it can be. */
  stats: { name: string; value: number; colour: string }[];
  statCap: number;
  statusUsed: number;
  statusTotal: number;
  skillUsed: number;
  skillTotal: number;
  stages: BuildImageStage[];
  icons: { url: string; size: number; columns: number };
  /** The body of the job to draw as its picture, when the sprites are there. */
  portrait?: { gender: CostumeGender; bodyName: string };
}

const WIDTH = 1080;
const PAD = 48;
const SITE = "www.roc-library.com/status";

/* The picture is always the dark HUD look of the site, whichever Theme mode the player has, so every picture looks the same. */
const BG = "#06121f";
const PANEL = "#0c1b2c";
const PANEL_DEEP = "#0a1626";
const LINE = "rgba(56,189,248,0.38)";
const TEXT = "#e6f6ff";
const MUTED = "rgba(186,230,253,0.68)";
const PRIMARY = "#38bdf8";
const SUCCESS = "#4ade80";

const loadImage = (url: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });

/** Breaks text into at most `maxLines` lines no wider than `maxWidth`, breaking inside a word only when one word is wider than a line. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  const push = (word: string) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      return;
    }
    if (line) lines.push(line);
    line = "";
    if (ctx.measureText(word).width <= maxWidth) {
      line = word;
      return;
    }
    for (const char of word) {
      if (ctx.measureText(line + char).width > maxWidth && line) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  };
  text.split(" ").forEach(push);
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/**
 * Draws the Build image: one dark card with the logo, the job and its levels, the six stats, and the skills with points by
 * class, and the site's address with the dog logo at the foot. It is painted straight onto a canvas (not copied from the page),
 * so it looks the same on every device and in both Theme modes. Resolves to a PNG.
 */
export async function renderBuildImage(data: BuildImageData): Promise<Blob> {
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const mono = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
  await document.fonts.ready;

  const [logo, sheet] = await Promise.all([loadImage(LOGO_SRC), loadImage(data.icons.url)]);

  // The job's picture: a body and the first hairstyle, standing, drawn as the chooser draws it.
  let portrait: { character: Parameters<typeof drawCharacter>[1]; bounds: NonNullable<ReturnType<typeof measureCharacter>> } | null = null;
  if (data.portrait) {
    try {
      const [body, head] = await Promise.all([loadBody(data.portrait.gender, data.portrait.bodyName, 0, 0), loadHead(data.portrait.gender, 1, 0)]);
      if (body && head) {
        const character = { body, head };
        const bounds = measureCharacter(character, [0]);
        if (bounds) portrait = { character, bounds };
      }
    } catch {
      portrait = null;
    }
  }

  /** Paints everything; returns the height it took. With `height` unknown (the first pass) the background is not drawn. */
  const paint = (ctx: CanvasRenderingContext2D, height: number | null) => {
    ctx.textBaseline = "alphabetic";
    const text = (value: string, x: number, y: number, size: number, colour: string, options: { bold?: boolean; align?: CanvasTextAlign; font?: string } = {}) => {
      ctx.font = `${options.bold ? "700 " : ""}${size}px ${options.font ?? family}`;
      ctx.fillStyle = colour;
      ctx.textAlign = options.align ?? "left";
      ctx.fillText(value, x, y);
    };
    const panel = (x: number, y: number, w: number, h: number, radius: number, fill: string, stroke?: string) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    if (height !== null) {
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, WIDTH, height);
      // The faint grid and the frame of the site's HUD.
      ctx.strokeStyle = "rgba(56,189,248,0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= WIDTH; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(WIDTH, y + 0.5);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.roundRect(8, 8, WIDTH - 16, height - 16, 28);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = PRIMARY;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(8, 56);
      ctx.lineTo(8, 36);
      ctx.arcTo(8, 8, 36, 8, 28);
      ctx.lineTo(56, 8);
      ctx.moveTo(WIDTH - 8, height - 56);
      ctx.lineTo(WIDTH - 8, height - 36);
      ctx.arcTo(WIDTH - 8, height - 8, WIDTH - 36, height - 8, 28);
      ctx.lineTo(WIDTH - 56, height - 8);
      ctx.stroke();
    }

    // Head: the logo and the name of the tool.
    const circleLogo = (x: number, y: number, size: number) => {
      if (!logo) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logo, x, y, size, size);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    circleLogo(PAD, 30, 56);
    text("ROC Library", PAD + 70, 68, 32, TEXT, { bold: true });
    text("Simulator Status & Skill ROC", WIDTH - PAD, 66, 24, MUTED, { align: "right", font: mono });

    // The job.
    let y = 116;
    const heroH = 208;
    panel(PAD, y, WIDTH - PAD * 2, heroH, 26, PANEL, LINE);
    panel(PAD + 24, y + 24, 160, 160, 18, PANEL_DEEP, "rgba(56,189,248,0.25)");
    if (portrait) {
      const { bounds, character } = portrait;
      const w = bounds.maxX - bounds.minX || 1;
      const h = bounds.maxY - bounds.minY || 1;
      const scale = Math.min(140 / w, 140 / h, 3);
      const px = PAD + 24 + 80 - (scale * (bounds.minX + bounds.maxX)) / 2;
      const py = y + 24 + 80 - (scale * (bounds.minY + bounds.maxY)) / 2;
      ctx.imageSmoothingEnabled = false;
      drawCharacter(ctx, character, { action: 0, bodyFrame: 0, elapsed: 0 }, px, py, scale);
      ctx.imageSmoothingEnabled = true;
    } else {
      text(data.jobName.slice(0, 1), PAD + 24 + 80, y + 24 + 105, 80, PRIMARY, { bold: true, align: "center" });
    }
    const tx = PAD + 24 + 160 + 32;
    const tw = WIDTH - PAD - 24 - tx;
    ctx.font = `700 60px ${family}`;
    let nameSize = 60;
    while (ctx.measureText(data.jobName).width > tw && nameSize > 30) {
      nameSize -= 2;
      ctx.font = `700 ${nameSize}px ${family}`;
    }
    text(data.jobName, tx, y + 84, nameSize, TEXT, { bold: true });
    ctx.font = `26px ${family}`;
    const lineText = wrap(ctx, data.jobLine, tw, 1)[0] ?? "";
    text(lineText, tx, y + 124, 26, MUTED);
    // Levels as two chips.
    let cx = tx;
    for (const chip of [`BASE LV  ${data.baseLevel}`, `JOB LV  ${data.jobLevel}`]) {
      ctx.font = `700 24px ${mono}`;
      const w = ctx.measureText(chip).width + 36;
      panel(cx, y + 144, w, 44, 22, "rgba(56,189,248,0.16)", "rgba(56,189,248,0.5)");
      text(chip, cx + 18, y + 175, 24, PRIMARY, { bold: true, font: mono });
      cx += w + 14;
    }
    y += heroH + 36;

    // Status.
    text("STATUS", PAD, y + 22, 24, PRIMARY, { bold: true, font: mono });
    text(`แต้มสเตตัส ใช้ ${data.statusUsed.toLocaleString()} / ${data.statusTotal.toLocaleString()} · เหลือ ${(data.statusTotal - data.statusUsed).toLocaleString()}`, WIDTH - PAD, y + 22, 24, MUTED, { align: "right" });
    y += 44;
    const gap = 16;
    const tileW = (WIDTH - PAD * 2 - gap * 2) / 3;
    const tileH = 108;
    data.stats.forEach((stat, index) => {
      const x = PAD + (index % 3) * (tileW + gap);
      const ty = y + Math.floor(index / 3) * (tileH + gap);
      panel(x, ty, tileW, tileH, 18, PANEL, "rgba(56,189,248,0.2)");
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, ty, tileW, tileH, 18);
      ctx.clip();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = stat.colour;
      ctx.fillRect(x, ty, tileW, tileH);
      ctx.globalAlpha = 1;
      // The bar: how far the stat is toward its most.
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(x, ty + tileH - 10, tileW, 10);
      ctx.fillStyle = stat.colour;
      ctx.fillRect(x, ty + tileH - 10, tileW * Math.min(stat.value / data.statCap, 1), 10);
      ctx.restore();
      ctx.beginPath();
      ctx.roundRect(x, ty, tileW, tileH, 18);
      ctx.strokeStyle = stat.colour;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
      text(stat.name, x + 24, ty + 62, 34, stat.colour, { bold: true, font: mono });
      text(String(stat.value), x + tileW - 24, ty + 70, 56, TEXT, { bold: true, align: "right", font: mono });
    });
    y += tileH * 2 + gap + 40;

    // Skills.
    text("SKILL TREE", PAD, y + 22, 24, PRIMARY, { bold: true, font: mono });
    text(`แต้มสกิล ใช้ ${data.skillUsed} / ${data.skillTotal} · เหลือ ${data.skillTotal - data.skillUsed}`, WIDTH - PAD, y + 22, 24, MUTED, { align: "right" });
    y += 48;
    const shown = data.stages.filter((stage) => stage.skills.length > 0);
    if (shown.length === 0) {
      panel(PAD, y, WIDTH - PAD * 2, 84, 18, PANEL, "rgba(56,189,248,0.2)");
      text("ยังไม่ได้ใส่แต้มสกิล", WIDTH / 2, y + 52, 26, MUTED, { align: "center" });
      y += 84 + 24;
    }
    const sGap = 12;
    const sH = 104;
    for (const stage of shown) {
      text(stage.label, PAD, y + 28, 28, TEXT, { bold: true });
      text(`${stage.used} / ${stage.budget} แต้ม`, WIDTH - PAD, y + 28, 22, stage.used >= stage.budget ? SUCCESS : MUTED, { align: "right", font: mono });
      ctx.fillStyle = "rgba(56,189,248,0.25)";
      ctx.fillRect(PAD, y + 40, WIDTH - PAD * 2, 2);
      y += 58;

      // The skills are set out as the game's skill window sets them (seven cells to a row), only those with points, with the
      // rows and the columns nobody uses left out so the board stays close together.
      const columnsUsed = [...new Set(stage.skills.map((skill) => skill.slot % 7))].sort((a, b) => a - b);
      const rowsUsed = [...new Set(stage.skills.map((skill) => Math.floor(skill.slot / 7)))].sort((a, b) => a - b);
      const sW = Math.min(160, (WIDTH - PAD * 2 - sGap * (columnsUsed.length - 1)) / columnsUsed.length);
      const boardW = columnsUsed.length * sW + (columnsUsed.length - 1) * sGap;
      const left = PAD + (WIDTH - PAD * 2 - boardW) / 2;
      stage.skills.forEach((skill) => {
        const x = left + columnsUsed.indexOf(skill.slot % 7) * (sW + sGap);
        const ty = y + rowsUsed.indexOf(Math.floor(skill.slot / 7)) * (sH + sGap);
        const full = !skill.quest && skill.level >= skill.max;
        panel(x, ty, sW, sH, 14, PANEL, full ? "rgba(74,222,128,0.6)" : "rgba(56,189,248,0.3)");
        panel(x + 10, ty + 10, 44, 44, 10, PANEL_DEEP);
        if (sheet && skill.icon !== undefined) {
          const { size, columns } = data.icons;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sheet, (skill.icon % columns) * size, Math.floor(skill.icon / columns) * size, size, size, x + 12, ty + 12, 40, 40);
          ctx.imageSmoothingEnabled = true;
        }
        if (skill.quest) {
          text("เควส", x + sW - 12, ty + 40, 20, SUCCESS, { bold: true, align: "right" });
        } else {
          ctx.font = `18px ${mono}`;
          const maxWidth = ctx.measureText(`/${skill.max}`).width;
          text(String(skill.level), x + sW - 12 - maxWidth, ty + 42, 30, full ? SUCCESS : PRIMARY, { bold: true, align: "right", font: mono });
          text(`/${skill.max}`, x + sW - 12, ty + 42, 18, MUTED, { align: "right", font: mono });
        }
        ctx.font = `15px ${family}`;
        const lines = wrap(ctx, skill.name, sW - 20, 2);
        lines.forEach((line, row) => text(line, x + 10, ty + 76 + row * 18, 15, TEXT));
      });
      y += rowsUsed.length * (sH + sGap) + 10;
    }

    // Foot: the dog logo and the address.
    y += 8;
    ctx.fillStyle = "rgba(56,189,248,0.25)";
    ctx.fillRect(PAD, y, WIDTH - PAD * 2, 2);
    circleLogo(PAD, y + 24, 52);
    text(SITE, PAD + 68, y + 60, 26, PRIMARY, { bold: true, font: mono });
    text("ROC Library", WIDTH - PAD, y + 60, 22, MUTED, { align: "right" });
    return y + 24 + 52 + 36;
  };

  // First pass on a throw-away canvas to learn the height, second pass on the real one.
  const scratch = document.createElement("canvas");
  scratch.width = 8;
  scratch.height = 8;
  const height = Math.ceil(paint(scratch.getContext("2d")!, null));

  const ratio = Math.min(2, Math.sqrt(14_000_000 / (WIDTH * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(WIDTH * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(ratio, ratio);
  paint(ctx, height);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png failed"))), "image/png"));
}
