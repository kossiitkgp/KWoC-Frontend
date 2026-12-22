import type { ComponentType, ReactNode } from "react";

declare const FadeContent: ComponentType<{
  children: ReactNode;
  effect?: "fade" | "focus" | "develop" | "dissolve" | "mist" | "pixel";
  duration?: number;
  ease?: string;
  stagger?: number;
  threshold?: number;
}>;

export default FadeContent;
