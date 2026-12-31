import type { ComponentType, ReactNode } from "react";

declare const TiltedCard: ComponentType<{
  children: ReactNode;
  className?: string;
  containerHeight?: string;
  imageWidth?: string;
  imageHeight?: string;
  radius?: number;
  rotateAmplitude?: number;
  scaleOnHover?: number;
  glare?: number;
  shadow?: number;
  gyroscope?: boolean;
}>;

export default TiltedCard;
