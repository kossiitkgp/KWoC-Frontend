// Timeline backdrop: pre-rendered zoom frames stacked for a cheap cross-fade.
import type { RefObject } from "react";
import { sceneFrameUrls } from "../data/sceneImages";
import type { ThemeName } from "../data/layers";
import { useTheme } from "./ThemeContext";

const themes: ThemeName[] = ["night", "day"];

type Props = { stageRef: RefObject<HTMLDivElement> };

export default function TimelineScene({ stageRef }: Props) {
  const { theme } = useTheme();

  return (
    <div className="scene" aria-hidden="true">
      <div className="stage" ref={stageRef}>
        {themes.map((t) => (
          <div key={t} className={"theme" + (t === theme ? " active" : "")}>
            {sceneFrameUrls(t).map((src, i) => (
              <div className="tl-frame" data-frame={i} key={src}>
                <div className="scene-placeholder">
                  <span>
                    {t} frame {i + 1}
                  </span>
                  <code>
                    public/scene/{t}/{String(i + 1).padStart(2, "0")}.webp
                  </code>
                </div>
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  fetchPriority={i === 0 ? "high" : "low"}
                  onError={(e) => {
                    e.currentTarget.style.visibility = "hidden";
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
