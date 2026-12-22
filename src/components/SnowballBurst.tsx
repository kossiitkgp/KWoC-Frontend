import { useEffect, useRef } from "react";

interface Mark {
  x: number;
  y: number;
  born: number;
  scrollY: number;
  image: HTMLCanvasElement;
  width: number;
  angle: number;
  impactDispatched: boolean;
}

interface Particle {
  x: number;
  y: number;
  born: number;
  scrollY: number;
  vx: number;
  vy: number;
  drift: number;
  radius: number;
  duration: number;
  color: string;
}

const CONFIG = {
  particleCount: [14, 24] as const,
  colors: ["#ffffff", "#e1f6ff", "#bdedff"],
  size: [2, 8] as const,
  gravity: 220,
  burstSpeed: [45, 215] as const,
  flightDuration: 380,
  impactScale: 0.38,
  markSize: [30, 50] as const,
  modifiedMarkScale: 5,
  markFadeDuration: 2000,
  maxParticles: 300,
};

const CIRCLE = Math.PI * 2;
const DRAG_IGNORE_PX = 6;

const random = ([min, max]: readonly [number, number]) =>
  min + Math.random() * (max - min);
const integer = ([min, max]: readonly [number, number]) =>
  Math.floor(random([min, max + 1]));

export default function SnowballBurst() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const particles: Particle[] = [];
    const marks: Mark[] = [];
    let next = 0;
    let frame = 0;
    let previous = 0;
    let ratio = 0;
    let handledControlPress = false;
    let downX = 0;
    let downY = 0;
    let pointerMovedTooFar = false;

    const resize = () => {
      ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const disk = (
      x: number,
      y: number,
      radius: number,
      color: string | CanvasGradient,
    ) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, CIRCLE);
      ctx.fillStyle = color;
      ctx.fill();
    };

    const stamp = (width: number) => {
      const image = document.createElement("canvas");
      image.width = image.height = Math.max(
        1,
        Math.ceil(width * (window.devicePixelRatio || 1)),
      );
      const brush = image.getContext("2d");
      if (!brush) return image;

      const resolution = image.width / 144;
      brush.scale(resolution, resolution);
      brush.translate(72, 72);
      brush.fillStyle = "#edfaff";
      for (let i = 0, n = integer([4, 6]); i < n; i++) {
        const angle = random([0, CIRCLE]);
        const distance = random([49, 63]);
        brush.beginPath();
        brush.arc(
          Math.cos(angle) * distance,
          Math.sin(angle) * distance,
          random([2, 5]),
          0,
          CIRCLE,
        );
        brush.fill();
      }
      const frost = brush.createRadialGradient(-10, -12, 3, 0, 0, 45);
      frost.addColorStop(0, "#fff");
      frost.addColorStop(0.68, "#f0f9ff");
      frost.addColorStop(1, "#aac5d9");
      brush.fillStyle = frost;
      brush.shadowColor = "#afc9db";
      brush.shadowBlur = 3 * resolution;
      const points = Array.from({ length: 12 }, (_, i) => {
        const angle = (i * CIRCLE) / 12;
        const radius = random([38, 45]);
        return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
      });
      brush.beginPath();
      points.forEach(([x, y], i) => {
        const [nx, ny] = points[(i + 1) % points.length];
        if (!i) brush.moveTo((x + nx) / 2, (y + ny) / 2);
        const [ax, ay] = points[(i + 2) % points.length];
        brush.quadraticCurveTo(nx, ny, (nx + ax) / 2, (ny + ay) / 2);
      });
      brush.closePath();
      brush.fill();
      return image;
    };

    const draw = (now: number) => {
      frame = 0;
      if (ratio !== (window.devicePixelRatio || 1)) resize();
      const dt = Math.min(0.05, Math.max(0.001, (now - previous) / 1000));
      previous = now;
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

      for (let i = marks.length - 1; i >= 0; i--) {
        const mark = marks[i];
        const age = now - mark.born;
        if (age >= CONFIG.markFadeDuration) {
          marks.splice(i, 1);
          continue;
        }
        const hold = Math.min(620, CONFIG.markFadeDuration / 2);
        const t = Math.max(0, (age - hold) / (CONFIG.markFadeDuration - hold));
        const flight = motion.matches
          ? 1
          : Math.min(1, Math.max(0, age / CONFIG.flightDuration));
        const remaining = 1 - flight;
        const width =
          mark.width *
          (CONFIG.impactScale + (1 - CONFIG.impactScale) * remaining);
        const targetY = mark.y - (window.scrollY - mark.scrollY);

        if (flight < 1) {
          const x = mark.x + (canvas.clientWidth / 2 - mark.x) * remaining;
          const y =
            targetY +
            (canvas.clientHeight - targetY) * remaining -
            64 * Math.sin(Math.PI * flight);
          const radius = width * 0.29;
          const ice = ctx.createRadialGradient(
            x - radius / 3,
            y - radius / 3,
            0,
            x,
            y,
            radius,
          );
          ice.addColorStop(0, "#fff");
          ice.addColorStop(0.65, "#dfedf3");
          ice.addColorStop(1, "#86a9be");
          disk(x, y, radius, ice);
          continue;
        }

        if (!mark.impactDispatched) {
          mark.impactDispatched = true;
          window.dispatchEvent(
            new CustomEvent("kwoc:snowball-impact", {
              detail: { x: mark.x, y: targetY },
            }),
          );
        }

        ctx.save();
        ctx.translate(mark.x, targetY);
        ctx.scale(1, 0.62);
        ctx.rotate(mark.angle);
        ctx.globalAlpha = 1 - t * t * (3 - 2 * t);
        ctx.drawImage(mark.image, -width / 2, -width / 2, width, width);
        ctx.restore();
      }

      let moving = false;
      for (const p of particles) {
        if (now < p.born) continue;
        const life = 1 - (now - p.born) / p.duration;
        if (life <= 0 || motion.matches) continue;
        moving = true;
        p.vx *= Math.exp(-1.5 * dt);
        p.vy = p.vy * Math.exp(-dt) + CONFIG.gravity * dt;
        p.x += (p.vx + p.drift) * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = life;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 3;
        disk(
          p.x,
          p.y - (window.scrollY - p.scrollY),
          p.radius * (0.3 + 0.7 * life),
          p.color,
        );
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      if (moving || marks.length) {
        frame = requestAnimationFrame(draw);
      } else {
        particles.length = 0;
        next = 0;
      }
    };

    const burst = (event: MouseEvent | PointerEvent) => {
      if (!event.detail && !("pointerType" in event && event.pointerType))
        return;
      const x = event.clientX;
      const y = event.clientY;
      const born = performance.now();
      if (marks.length >= 32) marks.shift();
      const size =
        random(CONFIG.markSize) *
        (event.metaKey || event.ctrlKey ? CONFIG.modifiedMarkScale : 1);
      const width = (size * 144) / 84;
      marks.push({
        x,
        y,
        born,
        scrollY: window.scrollY,
        image: stamp(width * CONFIG.impactScale),
        width,
        angle: random([0, CIRCLE]),
        impactDispatched: false,
      });

      if (!motion.matches) {
        for (let i = 0, count = integer(CONFIG.particleCount); i < count; i++) {
          const angle = random([0, CIRCLE]);
          const speed = random(CONFIG.burstSpeed);
          const p = particles[next] || (particles[next] = {} as Particle);
          Object.assign(p, {
            x,
            y,
            born: born + CONFIG.flightDuration,
            scrollY: window.scrollY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            drift: random([-12, 12]),
            radius: random(CONFIG.size) / 2,
            duration: random([600, 1200]),
            color: CONFIG.colors[integer([0, CONFIG.colors.length - 1])],
          });
          next = (next + 1) % CONFIG.maxParticles;
        }
      }

      if (!frame) {
        previous = born;
        frame = requestAnimationFrame(draw);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      downX = event.clientX;
      downY = event.clientY;
      pointerMovedTooFar = false;
      handledControlPress =
        event.pointerType === "mouse" && event.ctrlKey && event.button === 0;
      if (handledControlPress) burst(event);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (
        !pointerMovedTooFar &&
        Math.hypot(event.clientX - downX, event.clientY - downY) >
          DRAG_IGNORE_PX
      ) {
        pointerMovedTooFar = true;
      }
    };

    const onClick = (event: MouseEvent) => {
      if (!handledControlPress && !pointerMovedTooFar) {
        burst(event);
      }
      handledControlPress = false;
      pointerMovedTooFar = false;
    };

    resize();
    document.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });
    document.addEventListener("pointermove", onPointerMove, {
      capture: true,
      passive: true,
    });
    document.addEventListener("click", onClick, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", resize);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-snowball-burst
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 40,
      }}
    />
  );
}
