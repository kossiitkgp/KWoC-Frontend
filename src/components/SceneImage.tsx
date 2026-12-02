// Home backdrop: one pre-rendered scene per theme.
import { sceneBackdropUrl } from "../data/sceneImages";
import type { ThemeName } from "../data/layers";
import { useTheme } from "./ThemeContext";

const themes: ThemeName[] = ["night", "day"];

export default function SceneImage() {
  const { theme } = useTheme();

  return (
    <div className="scene" aria-hidden="true">
      <div className="stage">
        {themes.map((t) => (
          <div key={t} className={"theme" + (t === theme ? " active" : "")}>
            <div className="scene-placeholder">
              <span>{t} backdrop</span>
              <code>public/scene/{t}/01.webp</code>
            </div>
            <img
              className="scene-photo"
              src={sceneBackdropUrl(t)}
              alt=""
              draggable={false}
              decoding="async"
              fetchPriority={t === theme ? "high" : "low"}
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
