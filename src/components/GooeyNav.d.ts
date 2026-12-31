import type { ComponentType, CSSProperties, ReactNode } from "react";

declare const GooeyNav: ComponentType<{
  id?: string;
  items: { label: string; href: string }[];
  activeIndex: number;
  onNavigate?: () => void;
  theme: "dark" | "light";
  color: string;
  activeTextColor: string;
  frame?: boolean;
  spread?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}>;

export default GooeyNav;
