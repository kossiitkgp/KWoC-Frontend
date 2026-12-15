import type { ShareStats } from "./share";

export interface ShareImageInput extends ShareStats {
  name: string;
  username: string;
}

const WIDTH = 1200;
const HEIGHT = 630;

export function drawShareImage(input: ShareImageInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported in this browser");
  }

  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, "#0b1d3a");
  gradient.addColorStop(1, "#1f4e79");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#a5d8ff";

  ctx.font = "bold 64px sans-serif";
  ctx.fillText(input.name || input.username, 80, 130, WIDTH - 160);

  ctx.font = "32px sans-serif";
  ctx.fillText(`@${input.username}`, 80, 180, WIDTH - 160);

  ctx.font = "bold 96px sans-serif";
  ctx.fillText(String(input.pull_count), 80, 330);
  ctx.fillText(String(input.commit_count), 480, 330);

  ctx.font = "32px sans-serif";
  ctx.fillText("merged PRs", 80, 385);
  ctx.fillText("commits", 480, 385);

  const projects = input.project_names.slice(0, 3);
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("Projects", 80, 450);

  ctx.font = "32px sans-serif";
  projects.forEach((project, index) => {
    ctx.fillText(project, 80, 495 + index * 40, WIDTH - 160);
  });

  // Footer sits bottom-right so it never shares a line with the project list.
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