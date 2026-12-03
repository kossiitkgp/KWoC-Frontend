import { useLayoutEffect, useRef, type CSSProperties } from "react";
import Button from "../components/Button";
import { ThemeButton } from "../components/Header";
import Scene from "../components/Scene";
import Snow from "../components/Snow";
import {
  cardVisibility,
  clamp,
  layerPose,
  thanksVisibility,
} from "../data/journey";
import { milestones } from "../data/timeline";
import {
  cameraDistance,
  currentMilestoneIndex,
  eventProgress,
  FOLLOW_RATE,
  VOID_RANGE,
  VOID_START,
} from "../data/timelineConfig";
import "../styles/timeline-page.css";

type TimelineCardStyle = CSSProperties & { "--tl-marker-y": string };
type TimelineOverviewStyle = CSSProperties & {
  "--tl-event-count": number;
  "--tl-event-inset": string;
};

const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));

export default function Timeline() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const eventRefs = useRef<(HTMLLIElement | null)[]>([]);
  const overviewProgressRef = useRef<HTMLSpanElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const voidRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const layers: HTMLElement[] = Array.from(
      stageRef.current!.querySelectorAll<HTMLElement>(".layer"),
    );
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = 0;
    let cur = 0;
    let raf = 0;
    let running = false;
    let last = performance.now();
    let displayedMilestoneIndex = -1;

    // Cache previous styles to avoid unnecessary DOM updates.
    const layerCache = new WeakMap<HTMLElement, string>();
    const cardCache = new WeakMap<HTMLElement, string>();

    const readScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      target = max > 0 ? clamp(scrollY / max) : 0;
      if (reduce) {
        cur = target;
        render(cur);
      } else {
        startLoop();
      }
    };

    const render = (p: number) => {
      const c = cameraDistance(p);
      const voidK = clamp((c - VOID_START) / VOID_RANGE);

      // Update SVG layers only when their actual styles change.
      for (const el of layers) {
        const idx = Number(el.dataset.index);
        const pose = layerPose(idx, c);

        const fade = idx === 2 ? 1 - clamp((pose.q - 0.3) / 0.7) : 1;
        const opacity = idx <= 2 ? (1 - voidK) * fade : 1;
        const visibility = pose.hidden ? "hidden" : "visible";
        const state = `${pose.transform}|${visibility}|${opacity}`;

        if (layerCache.get(el) !== state) {
          el.style.transform = pose.transform;
          el.style.visibility = visibility;
          el.style.opacity = String(opacity);
          layerCache.set(el, state);
        }
      }

      // Update void only when its opacity changes.
      if (voidRef.current) {
        const opacity = String(voidK);
        if (voidRef.current.style.opacity !== opacity) {
          voidRef.current.style.opacity = opacity;
        }
      }

      // Update milestone cards only when their styles change.
      milestones.forEach((_, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        const k = cardVisibility(i, c) * clamp(p / 0.015);
        const opacity = String(k);
        const transform = `translate3d(0,${(1 - k) * 24}px,0)`;
        const pointerEvents = k > 0.6 ? "auto" : "none";
        const inert = k <= 0.6;
        const state = `${opacity}|${transform}|${pointerEvents}|${inert}`;

        if (cardCache.get(el) !== state) {
          el.inert = inert;
          el.style.opacity = opacity;
          el.style.transform = transform;
          el.style.pointerEvents = pointerEvents;
          cardCache.set(el, state);
        }
      });

      // Update overview only when the active milestone changes.
      const activeIndex = currentMilestoneIndex(p);
      if (activeIndex !== displayedMilestoneIndex) {
        eventRefs.current.forEach((item, i) => {
          if (!item) return;
          const isCurrent = i === activeIndex;
          item.classList.toggle("is-current", isCurrent);
          item.classList.toggle("is-complete", i < activeIndex);
          if (isCurrent) {
            item.setAttribute("aria-current", "step");
          } else {
            item.removeAttribute("aria-current");
          }
        });

        if (overviewProgressRef.current) {
          const progress =
            milestones.length > 1 ? activeIndex / (milestones.length - 1) : 1;
          overviewProgressRef.current.style.transform = `scaleX(${progress})`;
        }
        displayedMilestoneIndex = activeIndex;
      }

      // Initial scroll hint.
      if (hintRef.current) {
        const opacity = String(1 - clamp(p / 0.015));
        if (hintRef.current.style.opacity !== opacity) {
          hintRef.current.style.opacity = opacity;
        }
      }

      // Final Thank You message.
      if (thanksRef.current) {
        const tk = thanksVisibility(c);
        const opacity = String(tk);
        const transform = `translate3d(-50%, calc(-50% + ${(1 - tk) * 24}px), 0)`;
        const pointerEvents = tk > 0.6 ? "auto" : "none";
        const inert = tk <= 0.6;
        const state = `${opacity}|${transform}|${pointerEvents}|${inert}`;

        if (cardCache.get(thanksRef.current) !== state) {
          thanksRef.current.inert = inert;
          thanksRef.current.style.opacity = opacity;
          thanksRef.current.style.transform = transform;
          thanksRef.current.style.pointerEvents = pointerEvents;
          cardCache.set(thanksRef.current, state);
        }
      }
    };

    // Start animation only when necessary.
    const startLoop = () => {
      if (running || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    // Smooth scrolling animation.
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      cur = cur + (target - cur) * (1 - Math.exp(-dt * FOLLOW_RATE));
      const settled = Math.abs(target - cur) < 0.00005;
      if (settled) {
        cur = target;
      }

      render(cur);

      if (settled) {
        // Stop requesting frames when scrolling has settled.
        running = false;
        raf = 0;
      } else {
        raf = requestAnimationFrame(loop);
      }
    };

    // Restore the current timeline position.
    const scrollRange = Math.max(
      0,
      document.documentElement.scrollHeight - innerHeight,
    );
    target = cur = eventProgress();
    window.scrollTo({ top: target * scrollRange, behavior: "instant" });

    // Render initial state once.
    render(cur);

    // Start animation only in response to user interaction.
    addEventListener("scroll", readScroll, {
      passive: true,
    });

    addEventListener("resize", readScroll);

    return () => {
      if (raf) cancelAnimationFrame(raf);

      running = false;

      removeEventListener("scroll", readScroll);
      removeEventListener("resize", readScroll);
    };
  }, []);

  return (
    <div className="tl">
      <div className="tl-fixed">
        <Scene ref={stageRef} />
        <div className="veil" />
        <Snow paused={matchMedia("(prefers-reduced-motion: reduce)").matches} />
        <div className="tl-void" ref={voidRef} aria-hidden="true" />

        <header className="tl-top">
          <Button variant="secondary" to="/">
            ← Back
          </Button>
          <ThemeButton />
        </header>

        <nav className="tl-overview" aria-label="KWoC event timeline">
          <div
            className="tl-overview-inner"
            style={
              {
                "--tl-event-count": milestones.length,
                "--tl-event-inset": `${50 / milestones.length}%`,
              } as TimelineOverviewStyle
            }
          >
            <div className="tl-overview-track" aria-hidden="true">
              <span ref={overviewProgressRef} />
            </div>
            <ol className="tl-overview-list">
              {milestones.map((m, i) => (
                <li
                  className={`tl-overview-item${i === 0 ? " is-current" : ""}`}
                  key={m.title}
                  aria-current={i === 0 ? "step" : undefined}
                  ref={(el) => {
                    eventRefs.current[i] = el;
                  }}
                >
                  <span className="tl-overview-dot" aria-hidden="true" />
                  <span className="tl-overview-title">{m.title}</span>
                  <time dateTime={m.date}>{dateLabel(m.date)}</time>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="tl-hint" ref={hintRef}>
          <span className="tl-kicker">
            <span className="tl-kicker-line" aria-hidden="true" />
            Timeline
          </span>
          <h1>
            Scroll to travel
            <br />
            <span>over the winter.</span>
          </h1>
          <p>Cross the dunes from the first listing to the final results.</p>
        </div>

        {milestones.map((m, i) => (
          <article
            className="tl-card"
            key={m.title}
            style={
              {
                "--tl-marker-y": `${22 + (i / Math.max(1, milestones.length - 1)) * 56}%`,
              } as TimelineCardStyle
            }
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
          >
            <div className="tl-card-rail" aria-hidden="true">
              <span className="tl-card-marker" />
            </div>
            <div className="tl-card-content">
              <span className="tl-stage">{m.stage}</span>
              <h2>{m.title}</h2>
              <div className="tl-body">
                <div className="tl-date">{dateLabel(m.date)}</div>
                <p>{m.text}</p>
              </div>
            </div>
          </article>
        ))}

        <div className="tl-thanks" ref={thanksRef}>
          <h2>
            Thank <span>you.</span>
          </h2>
          <p>
            See you this winter — keep learning, building, and contributing to
            open source.
          </p>
          <Button variant="secondary" to="/">
            ← Back to Home
          </Button>
        </div>
      </div>
      <div className="tl-spacer" aria-hidden="true" />
      <div className="tl-curtain" aria-hidden="true" />
    </div>
  );
}
