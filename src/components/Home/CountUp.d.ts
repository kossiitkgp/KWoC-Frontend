import type { ComponentType } from "react";

declare const CountUp: ComponentType<{
  to: number;
  duration?: number;
  formatter?: (value: number) => string;
}>;

export default CountUp;
