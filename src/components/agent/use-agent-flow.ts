import { useCallback, useEffect, useState } from "react";
import type { AgentFlowConfig } from "./agent-flow.types";

/* ─────────────────────────────────────────────────────────
 * RUN ENGINE
 *
 * One index drives the whole run:
 *   step < active   → done
 *   step = active   → running (or stopped, if the user hit stop)
 *   step > active   → not shown yet
 * Each step has its own duration so the run doesn't tick
 * like a metronome. Elapsed time is real wall-clock time.
 * ───────────────────────────────────────────────────────── */

type Phase = "idle" | "running" | "done" | "stopped";

export type StepState = "done" | "active" | "stopped";

export function useAgentFlow(config: AgentFlowConfig) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [active, setActive] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [stepStartedAt, setStepStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const total = config.steps.length;

  const start = useCallback(() => {
    const t = Date.now();
    setPhase("running");
    setActive(0);
    setStartedAt(t);
    setStepStartedAt(t);
    setEndedAt(null);
    setNow(t);
  }, []);

  const stop = useCallback(() => {
    setPhase((p) => (p === "running" ? "stopped" : p));
    setEndedAt((e) => e ?? Date.now());
  }, []);

  // Advance through steps
  useEffect(() => {
    if (phase !== "running") return;
    const id = setTimeout(() => {
      if (active + 1 >= total) {
        setPhase("done");
        setEndedAt(Date.now());
      } else {
        setActive(active + 1);
        setStepStartedAt(Date.now());
      }
    }, config.steps[active]?.durationMs ?? 2500);
    return () => clearTimeout(id);
  }, [phase, active, total, config.steps]);

  // Tick the clock while running
  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);

  const elapsedMs = startedAt ? (endedAt ?? now) - startedAt : 0;

  /** How far the live step got, 0–1. Used to freeze its bar segment on stop. */
  const activeFraction = stepStartedAt
    ? Math.min(1, ((endedAt ?? now) - stepStartedAt) / (config.steps[active]?.durationMs ?? 1))
    : 0;

  const stateOf = (i: number): StepState | null => {
    if (phase === "done") return "done";
    if (i < active) return "done";
    if (i === active) return phase === "stopped" ? "stopped" : "active";
    return null;
  };

  return {
    phase,
    active,
    total,
    elapsedMs,
    activeFraction,
    completedSteps: phase === "done" ? total : active,
    start,
    stop,
    stateOf,
  };
}

export function formatElapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
