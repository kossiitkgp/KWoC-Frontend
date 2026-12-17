import type { ShareStats } from "./share";

export interface ShareImageInput extends ShareStats {
  name: string;
  username: string;
}

const WIDTH = 1200;
const HEIGHT = 630;

// Same aspect ratio as the home page .stage element in index.css.
const STAGE_RATIO = 1660 / 928;

// Back to front, matching src/data/layers.ts (night theme).
const NIGHT_LAYERS = [
  "01-sky",
  "02-moon",
  "03-mountains",
  "04-dune-01-back-right",
  "05-dune-02-back-left",
  "06-trees-far-left",
  "07-trees-far-center",
  "08-trees-right-ridge",
  "09-trees-left-forest",
  "10-trees-middle-left",
  "11-trees-middle-right",
  "12-dune-03-middle-right",
  "13-cabin",
  "14-dune-04-middle-left",
  "15-dune-05-front-left",
  "16-dune-06-front-right",
  "17-trees-foreground-left",
  "18-trees-foreground-right",
];

const COLORS = {
  bgStart: "#061c37",
  bgEnd: "#0a2748",
  ink: "#f7fbff",
  accent: "#b8e3ff",
  muted: "#c3d9f1",
  footer: "#78c8ee",
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function drawGradientFallback(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, COLORS.bgStart);
  gradient.addColorStop(1, COLORS.bgEnd);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

async function drawHomeBackground(ctx: CanvasRenderingContext2D): Promise<void> {
  // "Cover" fit, the same as the home page .stage: fill the card, centre vertically.
  const stageWidth = Math.max(WIDTH, HEIGHT * STAGE_RATIO);
  const stageHeight = Math.max(HEIGHT, WIDTH / STAGE_RATIO);
  const x = (WIDTH - stageWidth) / 2;
  const y = (HEIGHT - stageHeight) / 2;

  const base = import.meta.env.BASE_URL;
  const images = await Promise.all(
    NIGHT_LAYERS.map((name) => loadImage(`${base}layers/night/${name}.svg`)),
  );
  images.forEach((img) => ctx.drawImage(img, x, y, stageWidth, stageHeight));

  // Dark veil from index.css (.veil::after) so the text stays readable.
  const vertical = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  vertical.addColorStop(0, "rgba(2, 19, 42, 0.52)");
  vertical.addColorStop(1, "rgba(6, 28, 55, 0.35)");
  ctx.fillStyle = vertical;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const horizontal = ctx.createLinearGradient(0, 0, WIDTH, 0);
  horizontal.addColorStop(0, "rgba(3, 22, 45, 0.25)");
  horizontal.addColorStop(0.7, "rgba(3, 22, 45, 0)");
  ctx.fillStyle = horizontal;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export async function drawShareImage(
  input: ShareImageInput,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported in this browser");
  }

  try {
    await drawHomeBackground(ctx);
  } catch (error) {
    // If a layer fails to load, keep the download working with the plain gradient.
    console.error("Using gradient background for share image:", error);
    drawGradientFallback(ctx);
  }

  ctx.textAlign = "left";

  ctx.fillStyle = COLORS.ink;
  ctx.font = "bold 64px sans-serif";
  ctx.fillText(input.name || input.username, 80, 130, WIDTH - 160);

  ctx.fillStyle = COLORS.muted;
  ctx.font = "32px sans-serif";
  ctx.fillText(`@${input.username}`, 80, 180, WIDTH - 160);

  ctx.fillStyle = COLORS.accent;
  ctx.font = "bold 96px sans-serif";
  ctx.fillText(String(input.pull_count), 80, 330);
  ctx.fillText(String(input.commit_count), 480, 330);

  ctx.fillStyle = COLORS.muted;
  ctx.font = "32px sans-serif";
  ctx.fillText("merged PRs", 80, 385);
  ctx.fillText("commits", 480, 385);

  const projects = input.project_names.slice(0, 3);

  ctx.fillStyle = COLORS.accent;
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("Projects", 80, 450);

  ctx.fillStyle = COLORS.ink;
  ctx.font = "32px sans-serif";
  projects.forEach((project, index) => {
    ctx.fillText(project, 80, 495 + index * 40, WIDTH - 160);
  });

  // Footer sits bottom-right so it never shares a line with the project list.
  ctx.fillStyle = COLORS.footer;
  ctx.font = "28px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Contributing through KWoC", WIDTH - 80, HEIGHT - 50);

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not create image"));
      }
    }, "image/png");
  });
}