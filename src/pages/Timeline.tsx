import { useLayoutEffect, useRef, type CSSProperties } from "react";
import Button from "../components/Button";
import { ThemeButton } from "../components/Header";
import TimelineScene from "../components/TimelineScene";
import Snow from "../components/Snow";
import { cardVisibility, clamp, STAGES } from "../data/journey";
import { TIMELINE_FRAME_COUNT } from "../data/sceneImages";
import { milestones } from "../data/timeline";
import {
  cameraDistance,
  currentMilestoneIndex,
  FOLLOW_RATE,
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
  const hintRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const frames: HTMLElement[] = Array.from(
      stageRef.current!.querySelectorAll<HTMLElement>(".tl-frame"),
    );
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = 0,
      cur = 0,
      raf = 0,
      last = performance.now(),
      displayedMilestoneIndex = -1,
      displayedFrame = -1,
      displayedFrameMix = -1;

    const readScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      target = max > 0 ? clamp(scrollY / max) : 0;
    };

    const render = (p: number) => {
      const c = cameraDistance(p);

      const framePos = clamp(
        ((c - 0.35) / Math.max(1, STAGES - 1)) * (TIMELINE_FRAME_COUNT - 1),
        0,
        TIMELINE_FRAME_COUNT - 1,
      );
      const frameBase = Math.min(
        TIMELINE_FRAME_COUNT - 1,
        Math.floor(framePos),
      );
      const frameMix = framePos - frameBase;

      if (
        frameBase !== displayedFrame ||
        Math.abs(frameMix - displayedFrameMix) > 0.002
      ) {
        for (const el of frames) {
          const idx = Number(el.dataset.frame);
          const opacity =
            idx === frameBase ? 1 : idx === frameBase + 1 ? frameMix : 0;
          el.style.opacity = String(opacity);
          el.style.visibility = opacity > 0.001 ? "visible" : "hidden";
        }
        displayedFrame = frameBase;
        displayedFrameMix = frameMix;
      }

      milestones.forEach((_, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        const k = cardVisibility(i, c) * clamp(p / 0.015);
        el.inert = k <= 0.6;
        el.style.opacity = String(k);
        el.style.transform = `translate3d(0,${(1 - k) * 24}px,0)`;
        el.style.pointerEvents = k > 0.6 ? "auto" : "none";
      });

      const activeIndex = currentMilestoneIndex(p);
      if (activeIndex !== displayedMilestoneIndex) {
        eventRefs.current.forEach((item, i) => {
          if (!item) return;
          const isCurrent = i === activeIndex;
          item.classList.toggle("is-current", isCurrent);
          item.classList.toggle("is-complete", i < activeIndex);
          if (isCurrent) item.setAttribute("aria-current", "step");
          else item.removeAttribute("aria-current");
        });

        if (overviewProgressRef.current) {
          const progress =
            milestones.length > 1 ? activeIndex / (milestones.length - 1) : 1;
          overviewProgressRef.current.style.transform = `scaleX(${progress})`;
        }
        displayedMilestoneIndex = activeIndex;
      }

      if (hintRef.current)
        hintRef.current.style.opacity = String(1 - clamp(p / 0.015));
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      cur = reduce
        ? target
        : cur + (target - cur) * (1 - Math.exp(-dt * FOLLOW_RATE));
      if (Math.abs(target - cur) < 0.00005) cur = target;
      render(cur);
      raf = requestAnimationFrame(loop);
    };

    target = cur = 0;
    window.scrollTo({ top: 0, behavior: "instant" });
    render(cur);
    addEventListener("scroll", readScroll, { passive: true });
    addEventListener("resize", readScroll);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", readScroll);
      removeEventListener("resize", readScroll);
    };
  }, []);

  return (
    <div className="tl">
      <div className="tl-fixed">
        <TimelineScene stageRef={stageRef} />
        <div className="veil" />
        <Snow paused={matchMedia("(prefers-reduced-motion: reduce)").matches} />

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
      </div>
      <div className="tl-spacer" aria-hidden="true" />
      <div className="tl-curtain" aria-hidden="true" />
    </div>
  );
}
