import type { ComponentType, HTMLAttributes } from "react";

declare const ElasticMesh: ComponentType<
  HTMLAttributes<HTMLDivElement> & {
    paintContent?: (
      ctx: CanvasRenderingContext2D,
      container: HTMLElement,
    ) => void;
    theme?: "light" | "dark";
    material?: "balloon" | "chrome" | "jelly" | "clay";
    inflate?: number;
    stiffness?: number;
    wobble?: number;
  }
>;
export default ElasticMesh;
