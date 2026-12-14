import { Link, useLocation } from "react-router-dom";
import KWoCLogo from "../assets/kwoc_logo.webp";
import sunIcon from "../assets/sun.svg";
import moonIcon from "../assets/moon.svg";
import "../styles/header.css";
import Button from "./Button";
import { FaArrowRight } from "react-icons/fa";
import { useMediaQuery } from "react-responsive";
import { FiMenu, FiX } from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import { useAuthContext } from "../util/auth";
import { useTheme } from "./ThemeContext";

export function ThemeButton() {
  const { theme, toggle } = useTheme();
  const icon = theme === "day" ? moonIcon : sunIcon;
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${theme === "night" ? "day" : "night"} theme`}
      title="Switch day/night"
    >
      <img src={icon} className="theme-toggle-icon" alt="" aria-hidden="true" />
    </button>
  );
}

function Header() {
  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });
  const auth = useAuthContext();
  const headerRef = useRef<HTMLDivElement>(null);

  const path = useLocation().pathname;

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [path, isMobile]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <div className="header" ref={headerRef}>
      <Link to="/" className="header-logo">
        <img src={KWoCLogo} width={50} alt="KWoC" />
      </Link>

      {(!isMobile || menuOpen) && (
        <div className="nav" id="primary-navigation">
          <Link
            to="/"
            className={`nav-link ${path === "/" ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            Home
          </Link>
          <Link
            to="/projects"
            className={`nav-link ${path === "/projects" ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            Projects
          </Link>
          <Link
            to="/students"
            className={`nav-link ${path.startsWith("/students") ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            Students
          </Link>
          <Link
            to="/timeline"
            className={`nav-link ${path === "/timeline" ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            Timeline
          </Link>
          <Link
            to="/faq"
            className={`nav-link ${path === "/faq" ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            FAQs
          </Link>
          {auth.isRegistered ? (
            <Button icon={<FaArrowRight size={12} />} to={auth.dashboardLink}>
              Dashboard
            </Button>
          ) : auth.isAuthenticated ? (
            <Button icon={<FaArrowRight size={12} />} to={auth.formLink}>
              Complete Registration
            </Button>
          ) : (
            <></>
          )}
        </div>
      )}

      <div className="header-actions">
        <ThemeButton />

        {isMobile && (
          <button
            type="button"
            className="hamburger-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
          >
            {menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default Header;
