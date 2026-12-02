// Pre-rendered scene frames in public/scene/<theme>/, numbered 01..13.
// The home page uses the first frame; the timeline cross-fades through them all.
import type { ThemeName } from "./layers";

export const TIMELINE_FRAME_COUNT = 13;

const pad = (n: number) => String(n).padStart(2, "0");

export const sceneFrameUrl = (theme: ThemeName, frame: number) =>
  `${import.meta.env.BASE_URL}scene/${theme}/${pad(frame + 1)}.webp`;

export const sceneBackdropUrl = (theme: ThemeName) => sceneFrameUrl(theme, 0);

export const sceneFrameUrls = (theme: ThemeName) =>
  Array.from({ length: TIMELINE_FRAME_COUNT }, (_, i) =>
    sceneFrameUrl(theme, i),
  );
