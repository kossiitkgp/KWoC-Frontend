import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import "../styles/penguin-mascot.css";

type MascotState =
  | "idle"
  | "walking"
  | "dragging"
  | "landing"
  | "reacting"
  | "sleeping"
  | "crying";

type ReactionKind = "wave" | "jump" | "spin";

interface BubbleState {
  text: string;
  placement: "above" | "below";
  offsetX: number;
}

const STORAGE_HIDDEN_KEY = "kwoc_mascot_hidden";
const DRAG_THRESHOLD_PX = 6;
const DOUBLE_TAP_MS = 260;
const WALK_SPEED_PX_PER_SEC = 44;
const LANDING_DURATION_MS = 340;
const REACTION_DURATION_MS = 1500;
const CRY_DURATION_MS = 3400;
const BUBBLE_DURATION_MS = 2600;
const SNOWBALL_WINDOW_MS = 6000;
const SNOWBALL_CRY_THRESHOLD = 5;

const CRY_LINES = [
  "Waah! Too many snowballs! 😭",
  "Stop throwing snowballs!! 😢",
  "Brrr... I'm freezing! 😭",
];

const SPEECH_LINES = [
  "Ready to commit!",
  "Winter is coding!",
  "Keep pushing PRs!",
  "Hot cocoa & open source!",
  "Clean code, warm mittens!",
  "Ask a mentor anytime!",
  "Star your favorite repo!",
];

const REACTIONS: ReactionKind[] = ["wave", "jump", "spin"];

function getActorDimensions() {
  if (typeof window !== "undefined" && window.innerWidth <= 768) {
    return { width: 66, height: 74, margin: 12 };
  }
  return { width: 82, height: 90, margin: 16 };
}

function getViewportBounds() {
  const { width: actorW, height: actorH, margin } = getActorDimensions();
  const vw =
    window.visualViewport?.width ??
    document.documentElement.clientWidth ??
    window.innerWidth;
  const vh =
    window.visualViewport?.height ??
    document.documentElement.clientHeight ??
    window.innerHeight;
  const offsetLeft = window.visualViewport?.offsetLeft ?? 0;
  const offsetTop = window.visualViewport?.offsetTop ?? 0;

  return {
    minX: offsetLeft + margin,
    maxX: Math.max(offsetLeft + margin, offsetLeft + vw - actorW - margin),
    minY: offsetTop + margin,
    maxY: Math.max(offsetTop + margin, offsetTop + vh - actorH - margin),
    vw,
    vh,
    offsetLeft,
    offsetTop,
  };
}

function clampPosition(x: number, y: number) {
  const b = getViewportBounds();
  return {
    x: Math.min(b.maxX, Math.max(b.minX, x)),
    y: Math.min(b.maxY, Math.max(b.minY, y)),
  };
}

function getInitialPosition() {
  if (typeof window === "undefined") return { x: 24, y: 24 };
  const b = getViewportBounds();
  return clampPosition(b.maxX - 8, b.maxY - 8);
}

function PenguinSvg({
  state,
  reaction,
}: {
  state: MascotState;
  reaction: ReactionKind;
}) {
  const isSleeping = state === "sleeping";
  const isDragging = state === "dragging";
  const isReacting = state === "reacting";
  const isCrying = state === "crying";

  return (
    <svg
      className="penguin-svg"
      viewBox="0 0 200 212"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="kwoc-laptop-grad"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#d8dce0" />
          <stop offset="50%" stopColor="#cfd3d7" />
          <stop offset="100%" stopColor="#c4c9ce" />
        </linearGradient>
      </defs>
      {/* Webbed feet */}
      <g className="penguin-foot-left">
        <path
          d="M 56 196 C 53 185, 66 178, 79 182 C 88 185, 92 193, 87 199 C 77 203, 62 202, 56 196 Z"
          fill="#162d3d"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 65 186 L 61 197 M 73 184 L 72 199 M 81 185 L 82 197"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      <g className="penguin-foot-right">
        <path
          d="M 144 196 C 147 185, 134 178, 121 182 C 112 185, 108 193, 113 199 C 123 203, 138 202, 144 196 Z"
          fill="#162d3d"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 135 186 L 139 197 M 127 184 L 128 199 M 119 185 L 118 197"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* Main body + white belly */}
      <g className="penguin-body-group">
        <path
          d="M 100 18 C 124 18, 140 34, 140 58 C 140 70, 152 84, 157 108 C 164 142, 155 188, 100 194 C 45 188, 36 142, 43 108 C 48 84, 60 70, 60 58 C 60 34, 76 18, 100 18 Z"
          fill="#162d3d"
        />
        <path
          d="M 55 130 C 55 104, 74 92, 100 92 C 126 92, 145 104, 145 130 C 145 166, 128 188, 100 188 C 72 188, 55 166, 55 130 Z"
          fill="#ffffff"
        />
      </g>

      {/* Left & Right Flippers */}
      <g className="penguin-flipper-left">
        <path
          d="M 48 96 C 32 114, 30 144, 44 152 C 51 155, 56 142, 54 122 Z"
          fill="#162d3d"
        />
      </g>

      <g className="penguin-flipper-right">
        <path
          d="M 152 96 C 168 114, 170 144, 156 152 C 149 155, 144 142, 146 122 Z"
          fill="#162d3d"
        />
      </g>

      {/* Head, Face, Glasses, Beak */}
      <g className="penguin-head-group">
        {/* White cheek/face patch */}
        <path
          d="M 65 55 C 65 40, 135 40, 135 55 C 135 73, 118 82, 100 82 C 82 82, 65 73, 65 55 Z"
          fill="#ffffff"
        />

        {/* Dark beak patch & white diamond beak */}
        <path
          d="M 80 54 Q 100 48 120 54 Q 119 72 100 74 Q 81 72 80 54 Z"
          fill="#162d3d"
        />
        <path
          d="M 100 54 Q 110 58 109 64 Q 104 69 100 71 Q 96 69 91 64 Q 90 58 100 54 Z"
          fill="#ffffff"
        />

        {/* Tiny white eyebrow ticks */}
        <path
          d="M 73 35 Q 78 32 82 35 M 118 35 Q 122 32 127 35"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Glasses frame */}
        <path
          d="M 55 39 H 145 L 143 44 H 137 C 136 58, 128 63, 117 63 C 107 63, 103 55, 102 46 H 98 C 97 55, 93 63, 83 63 C 72 63, 64 58, 63 44 H 57 Z"
          fill="#162d3d"
          stroke="#162d3d"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Left & Right white lenses */}
        <path
          d="M 67 43 Q 81 40 94 43 Q 95 58 83 59 C 71 60, 67 54, 67 43 Z"
          fill="#ffffff"
        />
        <path
          d="M 106 43 Q 119 40 133 43 C 133 54, 129 60, 117 59 Q 105 58, 106 43 Z"
          fill="#ffffff"
        />

        {/* Corner frame rivet highlights */}
        <circle cx="60" cy="41.5" r="1.4" fill="#ffffff" />
        <circle cx="140" cy="41.5" r="1.4" fill="#ffffff" />

        {/* Expressive eyes inside lenses for active states */}
        {isSleeping && (
          <g
            stroke="#162d3d"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M 73 50 Q 81 55 89 50" />
            <path d="M 111 50 Q 119 55 127 50" />
          </g>
        )}

        {isReacting && reaction !== "spin" && (
          <g
            stroke="#162d3d"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M 73 52 Q 81 45 89 52" />
            <path d="M 111 52 Q 119 45 127 52" />
          </g>
        )}

        {isDragging && (
          <g fill="#162d3d">
            <circle cx="81" cy="50" r="3.4" />
            <circle cx="119" cy="50" r="3.4" />
            <circle cx="82.2" cy="48.8" r="1.1" fill="#ffffff" />
            <circle cx="120.2" cy="48.8" r="1.1" fill="#ffffff" />
          </g>
        )}

        {isCrying && (
          <g>
            {/* Squinted > < crying eyes */}
            <g
              stroke="#162d3d"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M 74 47 L 83 50.5 L 74 54" />
              <path d="M 126 47 L 117 50.5 L 126 54" />
            </g>
            {/* Streaming teardrops */}
            <g className="penguin-tears" fill="#7cd4ff">
              <path
                className="penguin-tear-1"
                d="M 77 56 C 74 62, 74 67, 77 67 C 80 67, 80 62, 77 56 Z"
              />
              <path
                className="penguin-tear-2"
                d="M 123 56 C 120 62, 120 67, 123 67 C 126 67, 126 62, 123 56 Z"
              />
              <circle className="penguin-tear-3" cx="73" cy="64" r="2.2" />
              <circle className="penguin-tear-4" cx="127" cy="64" r="2.2" />
            </g>
          </g>
        )}
      </g>

      {/* Silver laptop with snowflake emblem */}
      <g className="penguin-laptop-group">
        <rect
          x="42"
          y="78"
          width="116"
          height="75"
          rx="7"
          fill="url(#kwoc-laptop-grad)"
        />
        <rect x="46" y="150" width="108" height="4" rx="2" fill="#b4b9bf" />
        <circle cx="100" cy="115" r="13.5" fill="#b6bbc0" />
        {/* 6-branch snowflake */}
        <g
          stroke="#eceff2"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
          transform="translate(100 115)"
        >
          {[0, 60, 120].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="-8.5" x2="0" y2="8.5" />
              <path d="M -2.5 -5.8 L 0 -3.5 L 2.5 -5.8" />
              <path d="M -2.5 5.8 L 0 3.5 L 2.5 5.8" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

export default function PenguinMascot() {
  const [hidden, setHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_HIDDEN_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [state, setState] = useState<MascotState>("idle");
  const [reaction, setReaction] = useState<ReactionKind>("wave");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [bubble, setBubble] = useState<BubbleState | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  const actorRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef<MascotState>("idle");
  const posRef = useRef(getInitialPosition());
  const targetRef = useRef(posRef.current);
  const tiltRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const idleTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const lastTapTimeRef = useRef(0);
  const snowballHitsRef = useRef<number[]>([]);

  const dragRef = useRef({
    active: false,
    didDrag: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    lastClientX: 0,
  });

  stateRef.current = state;

  const clearTimer = (ref: React.MutableRefObject<number | null>) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const clearAllTimers = useCallback(() => {
    clearTimer(idleTimerRef);
    clearTimer(actionTimerRef);
    clearTimer(bubbleTimerRef);
    clearTimer(tapTimerRef);
  }, []);

  const applyTransform = useCallback((x: number, y: number, tiltDeg = 0) => {
    const el = actorRef.current;
    if (!el) return;
    el.style.transform =
      tiltDeg !== 0
        ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(1)}deg)`
        : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }, []);

  const showSpeechBubble = useCallback(
    (text: string, durationMs = BUBBLE_DURATION_MS) => {
      clearTimer(bubbleTimerRef);
      const { y } = posRef.current;
      const bounds = getViewportBounds();
      const placement: "above" | "below" =
        y - bounds.offsetTop < 78 ? "below" : "above";
      setBubble({ text, placement, offsetX: 0 });
      bubbleTimerRef.current = window.setTimeout(() => {
        setBubble(null);
        bubbleTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  // Clamp speech bubble horizontally and vertically within viewport edges
  const updateBubbleBounds = useCallback(() => {
    const actorEl = actorRef.current;
    const bubbleEl = bubbleRef.current;
    if (!actorEl || !bubbleEl) return;
    const actorRect = actorEl.getBoundingClientRect();
    const bubbleRect = bubbleEl.getBoundingClientRect();
    const bounds = getViewportBounds();
    const edgePad = 10;

    const actorCenterX = actorRect.left + actorRect.width / 2;
    const halfBubble = bubbleRect.width / 2;
    const minCenter = bounds.offsetLeft + edgePad + halfBubble;
    const maxCenter = bounds.offsetLeft + bounds.vw - edgePad - halfBubble;
    const clampedCenter = Math.min(
      maxCenter,
      Math.max(minCenter, actorCenterX),
    );
    const offsetX = clampedCenter - actorCenterX;

    const placement: "above" | "below" =
      actorRect.top - bounds.offsetTop < bubbleRect.height + 18
        ? "below"
        : "above";

    setBubble((prev) => {
      if (!prev) return null;
      if (
        Math.abs(prev.offsetX - offsetX) < 0.5 &&
        prev.placement === placement
      ) {
        return prev;
      }
      return { ...prev, offsetX, placement };
    });
  }, []);

  const bubbleText = bubble?.text;
  useLayoutEffect(() => {
    if (bubbleText) updateBubbleBounds();
  }, [bubbleText, updateBubbleBounds]);

  const scheduleNextWalk = useCallback(() => {
    clearTimer(idleTimerRef);
    if (reducedMotion || hidden || stateRef.current !== "idle") return;
    const delay = 1700 + Math.random() * 2600;
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (reducedMotion || hidden || stateRef.current !== "idle") return;
      const b = getViewportBounds();
      const destX = b.minX + Math.random() * Math.max(0, b.maxX - b.minX);
      const destY = b.minY + Math.random() * Math.max(0, b.maxY - b.minY);
      targetRef.current = { x: destX, y: destY };
      const dx = destX - posRef.current.x;
      if (Math.abs(dx) > 4) setFacing(dx >= 0 ? 1 : -1);
      setState("walking");
    }, delay);
  }, [hidden, reducedMotion]);

  const triggerReaction = useCallback(
    (customLine?: string) => {
      if (stateRef.current === "crying") return;
      clearTimer(idleTimerRef);
      clearTimer(actionTimerRef);
      const nextReaction =
        REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
      const line =
        customLine ??
        SPEECH_LINES[Math.floor(Math.random() * SPEECH_LINES.length)];
      setReaction(nextReaction);
      setState("reacting");
      showSpeechBubble(line);
      actionTimerRef.current = window.setTimeout(() => {
        actionTimerRef.current = null;
        if (stateRef.current === "reacting") {
          setState("idle");
        }
      }, REACTION_DURATION_MS);
    },
    [showSpeechBubble],
  );

  const startCrying = useCallback(() => {
    clearTimer(idleTimerRef);
    clearTimer(actionTimerRef);
    clearTimer(tapTimerRef);
    lastTapTimeRef.current = 0;
    const line = CRY_LINES[Math.floor(Math.random() * CRY_LINES.length)];
    setState("crying");
    showSpeechBubble(line, CRY_DURATION_MS);
    actionTimerRef.current = window.setTimeout(() => {
      actionTimerRef.current = null;
      if (stateRef.current === "crying") {
        setState("idle");
      }
    }, CRY_DURATION_MS);
  }, [showSpeechBubble]);

  const toggleSleep = useCallback(() => {
    if (stateRef.current === "crying") return;
    clearTimer(idleTimerRef);
    clearTimer(actionTimerRef);
    clearTimer(tapTimerRef);
    if (stateRef.current === "sleeping") {
      setState("idle");
      showSpeechBubble("*yawn* Back to coding!");
    } else {
      setBubble(null);
      clearTimer(bubbleTimerRef);
      setState("sleeping");
    }
  }, [showSpeechBubble]);

  // Listen for snowball impacts from SnowballBurst
  useEffect(() => {
    if (hidden) return;
    const onSnowballImpact = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number }>).detail;
      const actor = actorRef.current;
      if (!detail || !actor || stateRef.current === "dragging") return;

      const rect = actor.getBoundingClientRect();
      const pad = 12;
      const hit =
        detail.x >= rect.left - pad &&
        detail.x <= rect.right + pad &&
        detail.y >= rect.top - pad &&
        detail.y <= rect.bottom + pad;

      if (!hit) return;

      const now = performance.now();
      snowballHitsRef.current = snowballHitsRef.current.filter(
        (ts) => now - ts <= SNOWBALL_WINDOW_MS,
      );
      snowballHitsRef.current.push(now);

      if (snowballHitsRef.current.length > SNOWBALL_CRY_THRESHOLD) {
        snowballHitsRef.current = [];
        startCrying();
      }
    };

    window.addEventListener("kwoc:snowball-impact", onSnowballImpact);
    return () => {
      window.removeEventListener("kwoc:snowball-impact", onSnowballImpact);
    };
  }, [hidden, startCrying]);

  // Listen for prefers-reduced-motion changes
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches && stateRef.current === "walking") {
        setState("idle");
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Schedule walking whenever entering idle
  useEffect(() => {
    if (state === "idle" && !reducedMotion && !hidden) {
      scheduleNextWalk();
    } else if (state !== "idle") {
      clearTimer(idleTimerRef);
    }
  }, [state, reducedMotion, hidden, scheduleNextWalk]);

  // Apply initial transform & clamp on resize / scroll / visualViewport changes
  useEffect(() => {
    if (hidden) return;
    const clamped = clampPosition(posRef.current.x, posRef.current.y);
    posRef.current = clamped;
    applyTransform(clamped.x, clamped.y, tiltRef.current);

    const handleViewportChange = () => {
      const nextPos = clampPosition(posRef.current.x, posRef.current.y);
      posRef.current = nextPos;
      targetRef.current = clampPosition(
        targetRef.current.x,
        targetRef.current.y,
      );
      applyTransform(nextPos.x, nextPos.y, tiltRef.current);
      if (bubbleRef.current) updateBubbleBounds();
    };

    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("scroll", handleViewportChange, { passive: true });
    window.visualViewport?.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("scroll", handleViewportChange);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange);
      window.visualViewport?.removeEventListener(
        "resize",
        handleViewportChange,
      );
      window.visualViewport?.removeEventListener(
        "scroll",
        handleViewportChange,
      );
    };
  }, [hidden, applyTransform, updateBubbleBounds]);

  // Main requestAnimationFrame loop for walking & drag tilt decay
  useEffect(() => {
    if (hidden) return;
    let mounted = true;
    lastFrameRef.current = null;

    const step = (now: number) => {
      if (!mounted) return;
      const last = lastFrameRef.current ?? now;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      lastFrameRef.current = now;

      const curState = stateRef.current;

      if (curState === "walking" && !reducedMotion) {
        const dx = targetRef.current.x - posRef.current.x;
        const dy = targetRef.current.y - posRef.current.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 2) {
          posRef.current = { ...targetRef.current };
          applyTransform(posRef.current.x, posRef.current.y, 0);
          setState("idle");
        } else {
          const stepDist = Math.min(dist, WALK_SPEED_PX_PER_SEC * dt);
          const nx = posRef.current.x + (dx / dist) * stepDist;
          const ny = posRef.current.y + (dy / dist) * stepDist;
          const clamped = clampPosition(nx, ny);
          posRef.current = clamped;
          applyTransform(clamped.x, clamped.y, 0);
        }
      } else if (curState === "dragging") {
        // Decay carry tilt smoothly toward 0 when hand pauses
        tiltRef.current *= Math.exp(-dt * 8);
        applyTransform(posRef.current.x, posRef.current.y, tiltRef.current);
      } else if (Math.abs(tiltRef.current) > 0.1) {
        tiltRef.current = 0;
        applyTransform(posRef.current.x, posRef.current.y, 0);
      }

      if (
        curState === "walking" ||
        curState === "dragging" ||
        Math.abs(tiltRef.current) > 0.1
      ) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        lastFrameRef.current = null;
      }
    };

    if (state === "walking" || state === "dragging") {
      rafRef.current = requestAnimationFrame(step);
    }

    return () => {
      mounted = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
    };
  }, [state, reducedMotion, hidden, applyTransform]);

  // Global drag listeners + full cleanup on unmount
  useEffect(() => {
    const finishPointer = (
      clientX?: number,
      clientY?: number,
      isUp = false,
    ) => {
      const d = dragRef.current;
      if (!d.active) return;

      d.active = false;
      document.body.style.userSelect = "";
      document.body.style.webkitUserSelect = "";

      if (actorRef.current && d.pointerId !== -1) {
        try {
          if (actorRef.current.hasPointerCapture?.(d.pointerId)) {
            actorRef.current.releasePointerCapture(d.pointerId);
          }
        } catch {
          // ignore if capture was already lost
        }
      }
      d.pointerId = -1;

      if (d.didDrag) {
        d.didDrag = false;
        tiltRef.current = 0;
        if (typeof clientX === "number" && typeof clientY === "number") {
          const clamped = clampPosition(
            clientX - d.grabOffsetX,
            clientY - d.grabOffsetY,
          );
          posRef.current = clamped;
        }
        applyTransform(posRef.current.x, posRef.current.y, 0);
        clearTimer(actionTimerRef);
        setState("landing");
        actionTimerRef.current = window.setTimeout(() => {
          actionTimerRef.current = null;
          if (stateRef.current === "landing") {
            setState("idle");
          }
        }, LANDING_DURATION_MS);
        return;
      }

      if (!isUp) return;

      // Clean click / tap (not a drag)
      if (stateRef.current === "sleeping") {
        lastTapTimeRef.current = 0;
        toggleSleep();
        return;
      }

      const now = performance.now();
      if (now - lastTapTimeRef.current <= DOUBLE_TAP_MS) {
        lastTapTimeRef.current = 0;
        clearTimer(tapTimerRef);
        toggleSleep();
      } else {
        lastTapTimeRef.current = now;
        clearTimer(tapTimerRef);
        tapTimerRef.current = window.setTimeout(() => {
          tapTimerRef.current = null;
          triggerReaction();
        }, DOUBLE_TAP_MS);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId) return;

      if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
        finishPointer(e.clientX, e.clientY, true);
        return;
      }

      const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (!d.didDrag && moved > DRAG_THRESHOLD_PX) {
        d.didDrag = true;
        clearTimer(idleTimerRef);
        clearTimer(actionTimerRef);
        clearTimer(tapTimerRef);
        clearTimer(bubbleTimerRef);
        setBubble(null);
        document.body.style.userSelect = "none";
        document.body.style.webkitUserSelect = "none";
        setState("dragging");
      }

      if (d.didDrag) {
        const vx = e.clientX - d.lastClientX;
        d.lastClientX = e.clientX;
        if (Math.abs(vx) > 0.5) {
          tiltRef.current = Math.max(-14, Math.min(14, vx * 0.85));
        }
        const clamped = clampPosition(
          e.clientX - d.grabOffsetX,
          e.clientY - d.grabOffsetY,
        );
        posRef.current = clamped;
        applyTransform(clamped.x, clamped.y, tiltRef.current);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (
        !dragRef.current.active ||
        e.pointerId !== dragRef.current.pointerId
      ) {
        return;
      }
      finishPointer(e.clientX, e.clientY, e.type === "pointerup");
    };

    const onWindowBlur = () => {
      if (dragRef.current.active) {
        finishPointer(undefined, undefined, false);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("blur", onWindowBlur);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("blur", onWindowBlur);
      document.body.style.userSelect = "";
      document.body.style.webkitUserSelect = "";
      clearAllTimers();
    };
  }, [applyTransform, clearAllTimers, toggleSleep, triggerReaction]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const d = dragRef.current;
    d.active = true;
    d.didDrag = false;
    d.pointerId = e.pointerId;
    d.startX = e.clientX;
    d.startY = e.clientY;
    d.lastClientX = e.clientX;
    d.grabOffsetX = e.clientX - posRef.current.x;
    d.grabOffsetY = e.clientY - posRef.current.y;

    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // fallback handled by window listeners
    }
  };

  const handleHide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    clearAllTimers();
    dragRef.current.active = false;
    dragRef.current.didDrag = false;
    setBubble(null);
    setState("idle");
    setHidden(true);
    try {
      localStorage.setItem(STORAGE_HIDDEN_KEY, "true");
    } catch {
      // ignore storage errors
    }
  };

  const handleShow = () => {
    const startPos = getInitialPosition();
    posRef.current = startPos;
    targetRef.current = startPos;
    setState("idle");
    setHidden(false);
    try {
      localStorage.setItem(STORAGE_HIDDEN_KEY, "false");
    } catch {
      // ignore storage errors
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (stateRef.current === "sleeping") {
        toggleSleep();
      } else {
        triggerReaction();
      }
      return;
    }

    if (e.key.toLowerCase() === "s") {
      e.preventDefault();
      toggleSleep();
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      handleHide();
      return;
    }

    const nudge = 24;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -nudge;
    else if (e.key === "ArrowRight") dx = nudge;
    else if (e.key === "ArrowUp") dy = -nudge;
    else if (e.key === "ArrowDown") dy = nudge;

    if (dx !== 0 || dy !== 0) {
      e.preventDefault();
      if (dx !== 0) setFacing(dx > 0 ? 1 : -1);
      const next = clampPosition(posRef.current.x + dx, posRef.current.y + dy);
      posRef.current = next;
      targetRef.current = next;
      applyTransform(next.x, next.y, 0);
      if (bubbleRef.current) updateBubbleBounds();
    }
  };

  return (
    <div className="penguin-overlay">
      {hidden ? (
        <button
          type="button"
          className="penguin-restore-btn"
          onClick={handleShow}
          aria-label="Show KWoC penguin mascot"
        >
          Show mascot
        </button>
      ) : (
        <div
          ref={actorRef}
          className="penguin-actor"
          data-state={state}
          data-reaction={reaction}
          tabIndex={0}
          role="button"
          aria-label={`KWoC penguin mascot (${state}). Press Enter to react, S to sleep or wake, Arrow keys to move, or Escape to hide.`}
          onPointerDown={handlePointerDown}
          onKeyDown={handleKeyDown}
          onLostPointerCapture={() => {
            if (dragRef.current.active && dragRef.current.didDrag) {
              dragRef.current.active = false;
              dragRef.current.didDrag = false;
              document.body.style.userSelect = "";
              document.body.style.webkitUserSelect = "";
              tiltRef.current = 0;
              applyTransform(posRef.current.x, posRef.current.y, 0);
              setState("landing");
              clearTimer(actionTimerRef);
              actionTimerRef.current = window.setTimeout(() => {
                actionTimerRef.current = null;
                if (stateRef.current === "landing") setState("idle");
              }, LANDING_DURATION_MS);
            }
          }}
        >
          <span className="penguin-focus-ring" aria-hidden="true" />
          <span className="penguin-shadow" aria-hidden="true" />

          {bubble && (
            <div
              ref={bubbleRef}
              className="penguin-bubble"
              data-placement={bubble.placement}
              role="status"
              aria-live="polite"
              style={{
                transform: `translateX(calc(-50% + ${bubble.offsetX.toFixed(1)}px))`,
              }}
            >
              {bubble.text}
            </div>
          )}

          {state === "sleeping" && (
            <div className="penguin-zzz" aria-hidden="true">
              <span>Z</span>
              <span>z</span>
              <span>z</span>
            </div>
          )}

          <div className="penguin-stage">
            <div
              className="penguin-flip"
              style={{
                transform: facing === -1 ? "scaleX(-1)" : "scaleX(1)",
              }}
            >
              <PenguinSvg state={state} reaction={reaction} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
