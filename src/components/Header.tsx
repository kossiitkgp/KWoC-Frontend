import { useLocation } from "react-router-dom";
import sunIcon from "../assets/sun.svg";
import moonIcon from "../assets/moon.svg";
import "../styles/header.css";
import Button from "./Button";
import GooeyNav from "./GooeyNav";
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

const navigationItems = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Timeline", href: "/timeline" },
  { label: "FAQs", href: "/faq" },
];

function Header() {
  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });
  const auth = useAuthContext();
  const headerRef = useRef<HTMLDivElement>(null);

  const { theme } = useTheme();
  const isDay = theme === "day";
  const path = useLocation().pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const activeIndex = navigationItems.findIndex((item) => item.href === path);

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
      <div className="header-logo" aria-hidden="true" />

      {(!isMobile || menuOpen) && (
        <GooeyNav
          id="primary-navigation"
          className="nav"
          items={navigationItems}
          activeIndex={activeIndex}
          onNavigate={() => setMenuOpen(false)}
          theme={isDay ? "light" : "dark"}
          color={isDay ? "#144659" : "#b8e3ff"}
          activeTextColor={isDay ? "#f7fbff" : "#09294a"}
          frame={false}
          spread={24}
        >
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
        </GooeyNav>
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
