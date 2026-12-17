"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { ShimmeringText } from "../ui/simmering-text";
import type { AgentStep, StepTool } from "./agent-flow.types";
import { SOURCE_ICONS } from "./source-icon";
import type { StepState } from "./use-agent-flow";

/* ─────────────────────────────────────────────────────────
 * STEP STORYBOARD
 *
 *    0ms   previous step completes: check pops, title crossfades
 *          to past tense through a 2px blur
 *   90ms   next step enters (the first step skips this beat)
 *            blur      4px → 0     220ms  ← lands first: a focus pull
 *            opacity   0 → 1       260ms
 *            translate 10px → 0    340ms  ← settles last
 *          title shimmers (#474747 base, #C6B59D sweep)
 *          connector draws toward the next step, linear, over the step
 *  230ms   chips enter: blur 4px, 4px down, .97 → sharp, 50ms apart
 *
 * Everything is opacity/filter/transform strings, so Motion runs it on
 * WAAPI (compositor) instead of the main-thread clock the timer, bars
 * and shimmer also use. Filters are cleared once they land.
 * ───────────────────────────────────────────────────────── */

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const TIMING = {
  enterDelay: 0.09, // let the previous step's check land first
  blur: 0.22,
  fade: 0.26,
  rise: 0.34,
  chipLead: 0.14, // after the row starts
  chipStagger: 0.05,
  chip: 0.26,
};

const ROW = {
  from: { opacity: 0, transform: "translateY(10px)", filter: "blur(4px)" },
  to: {
    opacity: 1,
    transform: "translateY(0px)",
    filter: "blur(0px)",
    transitionEnd: { filter: "none", transform: "none" },
  },
};

const CHIP = {
  from: { opacity: 0, transform: "translateY(4px) scale(0.97)", filter: "blur(4px)" },
  to: {
    opacity: 1,
    transform: "translateY(0px) scale(1)",
    filter: "blur(0px)",
    transitionEnd: { filter: "none", transform: "none" },
  },
};

/** Blur resolves before opacity, opacity before position. */
function enterTransition(delay: number, scale = 1) {
  return {
    filter: { duration: TIMING.blur * scale, ease: EASE_OUT, delay },
    opacity: { duration: TIMING.fade * scale, ease: EASE_OUT, delay },
    transform: { duration: TIMING.rise * scale, ease: EASE_OUT, delay },
  };
}

function StepMarker({ state }: { state: StepState }) {
  if (state === "active") {
    return (
      <span className="relative grid size-5 shrink-0 place-items-center">
        <svg viewBox="0 0 20 20" className="animate-spin-slow absolute inset-0 size-5" aria-hidden>
          <circle cx="10" cy="10" r="9.25" fill="none" stroke="var(--gold-line)" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
        </svg>
        <span className="size-1.5 rounded-full bg-gold" />
      </span>
    );
  }
  if (state === "stopped") {
    return (
      <span className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong">
        <span className="size-1.5 rounded-[2px] bg-fg-3" />
      </span>
    );
  }
  return (
    <motion.span
      initial={{ opacity: 0, transform: "scale(0.85)" }}
      animate={{ opacity: 1, transform: "scale(1)" }}
      transition={{ type: "spring", duration: 0.3, bounce: 0.2 }}
      className="grid size-5 shrink-0 place-items-center rounded-full border border-line bg-surface-2"
    >
      <Check className="size-3 text-fg-2" strokeWidth={2.5} />
    </motion.span>
  );
}

function ToolChip({
  tool,
  state,
  delay,
}: {
  tool: StepTool;
  state: StepState;
  delay: number;
}) {
  const Icon = SOURCE_ICONS[tool.kind];
  const done = state === "done";
  return (
    <motion.li
      initial={state === "active" ? CHIP.from : false}
      animate={CHIP.to}
      transition={{
        filter: { duration: TIMING.chip * 0.85, ease: EASE_OUT, delay },
        opacity: { duration: TIMING.chip, ease: EASE_OUT, delay },
        transform: { duration: TIMING.chip, ease: EASE_OUT, delay },
      }}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors duration-300",
        state === "active" ? "border-line bg-surface-1 text-fg-2" : "border-line bg-transparent text-fg-3",
      )}
    >
      <Icon className="size-3 shrink-0" strokeWidth={2} />
      {/* Result label replaces the live one in place: no overlapping exit, so the chip never spills. */}
      <motion.span
        key={done ? "done" : "live"}
        initial={done ? { opacity: 0, filter: "blur(2px)" } : false}
        animate={{ opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        className="truncate"
      >
        {done ? tool.doneLabel : tool.label}
      </motion.span>
      {state === "active" && (
        <span aria-hidden className="animate-breathe ml-0.5 size-1 rounded-full bg-gold" />
      )}
    </motion.li>
  );
}

export function StepRow({
  step,
  state,
  index,
  isLast,
}: {
  step: AgentStep;
  state: StepState;
  index: number;
  isLast: boolean;
}) {
  // Captured once: steps that mount live get entrances; steps that mount
  // already done (re-opening the trace) just appear.
  const [mountedLive] = useState(state === "active");
  const delay = index === 0 ? 0 : TIMING.enterDelay;

  // The live step draws its connector toward where the next step will land.
  const showConnector = !isLast || state === "active";

  return (
    <motion.li
      initial={mountedLive ? ROW.from : false}
      animate={ROW.to}
      transition={enterTransition(delay)}
      className="relative flex gap-3 pb-6"
    >
      {showConnector && (
        <motion.span
          aria-hidden
          initial={state === "active" ? { transform: "scaleY(0)" } : false}
          animate={{ transform: "scaleY(1)" }}
          transition={{ duration: step.durationMs / 1000, ease: "linear", delay }}
          className="absolute bottom-0.5 left-[9.5px] top-[28px] w-px origin-top bg-line"
        />
      )}
      <span className="pt-px">
        <StepMarker state={state} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base leading-snug tracking-wide">
          {state === "active" ? (
            <ShimmeringText text={step.title} className="shimmer-live" fadeIn={false} />
          ) : (
            <motion.span
              key={state}
              initial={mountedLive ? { opacity: 0, filter: "blur(2px)" } : false}
              animate={{ opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="text-fg-4"
            >
              {state === "done" ? (
                step.doneTitle
              ) : (
                <>
                  {step.title} <span className="text-fg-4/70">· stopped</span>
                </>
              )}
            </motion.span>
          )}
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {step.tools.map((tool, i) => (
            <ToolChip
              key={i}
              tool={tool}
              state={state}
              delay={delay + TIMING.chipLead + i * TIMING.chipStagger}
            />
          ))}
        </ul>
      </div>
    </motion.li>
  );
}
