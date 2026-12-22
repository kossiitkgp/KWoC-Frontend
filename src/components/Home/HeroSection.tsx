import { useEffect, useState } from "react";
import { useTheme } from "../ThemeContext";
import Button from "../Button";
import TechText from "./TechText";
import "../../styles/Home/hero.css";
import { useAuthContext } from "../../util/auth";
import {
  DISCORD_INVITE,
  GITHUB_OAUTH_URL,
  MENTOR_MANUAL_DARK,
  MENTOR_MANUAL_LIGHT,
  STUDENT_MANUAL_DARK,
  STUDENT_MANUAL_LIGHT,
} from "../../util/constants";
import { UserType } from "../../util/types";

const REGISTRATIONS_OPEN = import.meta.env.VITE_REGISTRATIONS_OPEN === "true";
const MENTOR_REG_OPEN = import.meta.env.VITE_MENTOR_REG_OPEN === "true";

const MANUALS = {
  student: {
    title: "Student's Manual",
    dark: STUDENT_MANUAL_DARK,
    light: STUDENT_MANUAL_LIGHT,
  },
  mentor: {
    title: "Mentor's Manual",
    dark: MENTOR_MANUAL_DARK,
    light: MENTOR_MANUAL_LIGHT,
  },
} as const;

const getHeroFontSize = () => {
  if (typeof window === "undefined") return 72;
  if (window.innerWidth <= 768) return 36;
  return Math.min(72, Math.max(42, Math.round(window.innerWidth * 0.052)));
};

function HeroSection() {
  const auth = useAuthContext();
  const { theme } = useTheme();
  const [titleFontSize, setTitleFontSize] = useState(getHeroFontSize);

  useEffect(() => {
    const onResize = () => setTitleFontSize(getHeroFontSize());
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const titleHeightPx = Math.round(titleFontSize * 2.85);
  const accentHex = theme === "day" ? "#144659" : "#b8e3ff";

  const handleLogin = (userType: string) => {
    auth.setUserType(userType as UserType);
    window.location.href = GITHUB_OAUTH_URL;
  };

  return (
    <div className="hero">
      <div className="quote">"A winter worth committing to."</div>
      <h1 className="title" aria-label="Kharagpur Winter of Code 2026">
        <TechText
          text={"Kharagpur Winter\nof Code 2026"}
          fontWeight={900}
          fontSize={titleFontSize}
          letterSpacing={0}
          color="currentColor"
          accentColor={accentHex}
          highlights={["Winter", "of", "Code"]}
          iceGradient
          reveal="letter"
          dashLength={4}
          dashGap={4}
          specks={12}
          intro="none"
          introDuration={2}
          clickKick
          guides={false}
          lineStyle="solid"
          speed={0.22}
          bounce={0.65}
          selection={false}
          style={{ height: `${titleHeightPx}px` }}
        />
      </h1>

      <div className="actions">
        {auth.isAuthenticated ? (
          <Button to={auth.isRegistered ? auth.dashboardLink : auth.formLink}>
            Go to Dashboard
          </Button>
        ) : (
          <>
            {REGISTRATIONS_OPEN && (
              <Button
                onClick={() => {
                  handleLogin("student");
                }}
              >
                Student Sign-up
              </Button>
            )}
            {(REGISTRATIONS_OPEN || MENTOR_REG_OPEN) && (
              <Button
                onClick={() => {
                  handleLogin("mentor");
                }}
              >
                Mentor Sign-up
              </Button>
            )}
          </>
        )}
      </div>

      {/* manual links */}
      <div className="manual-links">
        {Object.values(MANUALS).map((manual) => (
          <a
            key={manual.title}
            className="manual-link"
            href={theme === "day" ? manual.light : manual.dark}
            target="_blank"
            rel="noreferrer"
          >
            {manual.title}
          </a>
        ))}
      </div>

      {/* discord */}
      <div className="discord">
        <a href={DISCORD_INVITE} target="_blank" rel="noreferrer">
          <img
            src="https://avatars.githubusercontent.com/u/1965106?v=4"
            alt="discord"
          />
          Join our Discord server
        </a>
      </div>
    </div>
  );
}

export default HeroSection;
