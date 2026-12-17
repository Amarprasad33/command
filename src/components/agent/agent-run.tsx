"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { RoxLogo } from "../icons";
import { useChatContext, type ChatMessage } from "../chat-context";
import { getAccount, type Account } from "../data/accounts";
import type { AgentStep, FlowKind } from "./agent-flow.types";
import { AgentBrief } from "./agent-brief";
import { StepRow } from "./agent-step";
import { FLOW_ORDER, WORKFLOWS, buildFlow } from "./flows";
import { formatElapsed, useAgentFlow } from "./use-agent-flow";

/* ─────────────────────────────────────────────────────────
 * RUN STORYBOARD — motion carried over from the original flow
 *
 *    0ms   header shows "Step 1 of N"; segment 1 fills 0 → 1,
 *          linear over that step's duration
 *  each    segment snaps full (0.4s easeOut), next one starts filling;
 *          the next step blurs in (see agent-step.tsx)
 *  done    label turns gold "Completed", all segments full,
 *          trace blurs out, result rises 40px out of a 4px blur (0.5s)
 *  +700ms  the full bar recedes to 40% so the summary is the focal point
 *  +500ms  "Keep going" suggests the next command (latest run only)
 *  stop    the live segment freezes where it was
 * ───────────────────────────────────────────────────────── */

const EASE = [0.23, 1, 0.32, 1] as const;

const TIMING = {
  barRecedeDelay: 0.7, // let "Completed" + the full bar land as the reward first
  barRecede: 0.6,
  nextDelay: 0.5, // after the brief's sections have settled in
};

/** Focus pull for anything that enters below the run: blur → opacity → position. */
function enter(rise: number, delay = 0) {
  return {
    initial: { opacity: 0, transform: `translateY(${rise}px)`, filter: "blur(4px)" },
    animate: {
      opacity: 1,
      transform: "translateY(0px)",
      filter: "blur(0px)",
      transitionEnd: { filter: "none", transform: "none" },
    },
    transition: {
      filter: { duration: 0.22, ease: EASE, delay },
      opacity: { duration: 0.26, ease: EASE, delay },
      transform: { duration: 0.34, ease: EASE, delay },
    },
  } as const;
}

// Same focus-pull ordering as a step: blur lands first, then fade, then the 40px rise settles.
const RESULT_ENTER = {
  initial: { opacity: 0, transform: "translateY(40px)", filter: "blur(4px)" },
  animate: {
    opacity: 1,
    transform: "translateY(0px)",
    filter: "blur(0px)",
    transitionEnd: { filter: "none", transform: "none" },
  },
  transition: {
    filter: { duration: 0.3, ease: EASE },
    opacity: { duration: 0.36, ease: EASE },
    transform: { duration: 0.5, ease: EASE },
  },
} as const;

type AgentMessage = Extract<ChatMessage, { role: "agent" }>;

/**
 * The ring is centered with translate on a borderless wrapper. Absolute children
 * are placed against the padding box, so offsetting from a bordered circle
 * lands the ring 1px off-center.
 */
function RunAvatar({ live }: { live: boolean }) {
  return (
    <span className="relative grid size-8 shrink-0 place-items-center">
      <span className="grid size-8 place-items-center rounded-full border border-line-strong bg-bg">
        <RoxLogo className="size-[18px]" aria-hidden />
      </span>
      <AnimatePresence>
        {live && (
          <motion.svg
            key="ring"
            viewBox="0 0 40 40"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="animate-spin-slow pointer-events-none absolute left-1/2 top-1/2 size-[42px] -translate-x-1/2 -translate-y-1/2"
          >
            <circle cx="20" cy="20" r="19" fill="none" stroke="var(--gold-line)" strokeWidth="1.25" strokeDasharray="3 3.5" />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  );
}

/** The original segmented bar: one segment per step, the live one fills linearly. */
function SegmentedProgress({
  steps,
  active,
  phase,
  frozenAt,
}: {
  steps: AgentStep[];
  active: number;
  phase: string;
  frozenAt: number;
}) {
  const completed = phase === "done" ? steps.length : active;
  const done = phase === "done";
  return (
    <motion.div
      role="progressbar"
      aria-label="Run progress"
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={completed}
      initial={false}
      animate={{ opacity: done ? 0.4 : 1 }}
      transition={{ duration: TIMING.barRecede, ease: EASE, delay: done ? TIMING.barRecedeDelay : 0 }}
      className="mt-2.5 flex w-full gap-2"
    >
      {steps.map((step, i) => {
        const isDone = phase === "done" || i < active;
        const isLive = !isDone && i === active && (phase === "running" || phase === "stopped");
        return (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-gold-soft">
            {(isDone || isLive) && (
              <motion.div
                className="h-full origin-left rounded-full bg-gold"
                // Transform strings (not scaleX) so Motion hands this to WAAPI, off the main thread.
                initial={{ transform: `scaleX(${isDone ? 1 : 0})` }}
                animate={{ transform: `scaleX(${isLive && phase === "stopped" ? frozenAt : 1})` }}
                transition={
                  isLive && phase === "running"
                    ? { duration: step.durationMs / 1000, ease: "linear" }
                    : { duration: phase === "stopped" ? 0 : 0.3, ease: EASE }
                }
              />
            )}
          </div>
        );
      })}
    </motion.div>
  );
}

/** The other workflows, phrased for this account: the agent proposes the next command. */
function KeepGoing({
  current,
  account,
  disabled,
  onRun,
}: {
  current: FlowKind;
  account: Account;
  disabled: boolean;
  onRun: (kind: FlowKind) => void;
}) {
  return (
    <motion.nav aria-label="Suggested next commands" className="mt-6" {...enter(8, TIMING.nextDelay)}>
      <div className="text-[13px] font-medium text-fg-3">Keep going</div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {FLOW_ORDER.filter((k) => k !== current).map((kind) => {
          const w = WORKFLOWS[kind];
          const Icon = w.icon;
          return (
            <button
              key={kind}
              type="button"
              disabled={disabled}
              onClick={() => onRun(kind)}
              className="inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-line bg-surface-1 pl-2.5 pr-3.5 text-[13px] text-fg-2 transition-[color,background-color,border-color,scale] duration-150 hover:border-line-strong hover:bg-surface-2 hover:text-fg active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40"
            >
              <Icon className="size-3.5 shrink-0 text-gold" />
              <span className="truncate">{w.prompt(account)}</span>
            </button>
          );
        })}
      </div>
    </motion.nav>
  );
}

export function AgentRun({
  message,
  onSettled,
}: {
  message: AgentMessage;
  onSettled?: (el: HTMLElement | null) => void;
}) {
  const { settleRun, rerun, isAgentRunning, messages, sendMessage } = useChatContext();
  const isLatest = messages[messages.length - 1]?.id === message.id;
  const account = getAccount(message.accountId);
  const config = useMemo(() => buildFlow(message.flow, account), [message.flow, account]);
  const flow = useAgentFlow(config);
  const rootRef = useRef<HTMLElement>(null);
  const stoppedRef = useRef<HTMLDivElement>(null);
  const [traceOpen, setTraceOpen] = useState(false);

  const { phase, start, stop } = flow;

  // Start once, on mount, if this run is live.
  useEffect(() => {
    if (message.status === "running" && phase === "idle") start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The stop button lives in the composer; it flips status in context.
  useEffect(() => {
    if (message.status === "stopped" && phase === "running") stop();
  }, [message.status, phase, stop]);

  // Following stops when the run stops, so bring the "stopped" notice into view once.
  useEffect(() => {
    if (phase !== "stopped") return;
    const id = setTimeout(
      () => stoppedRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      80,
    );
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "done" && message.status === "running") {
      settleRun(message.id, "done");
      onSettled?.(rootRef.current);
    }
  }, [phase, message.status, message.id, settleRun, onSettled]);

  const live = phase === "running" || phase === "idle";
  const showTrace = phase !== "done" || traceOpen;
  const seconds = Math.max(1, Math.round(flow.elapsedMs / 1000));

  const label =
    phase === "done"
      ? "Completed"
      : phase === "stopped"
        ? `Stopped at step ${flow.active + 1} of ${flow.total}`
        : `Step ${flow.active + 1} of ${flow.total}`;

  return (
    <article ref={rootRef} className="scroll-mt-6" aria-busy={live}>
      <header className="flex items-start gap-3">
        <span className="mt-1.5">
          <RunAvatar live={live} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] leading-5 text-fg-3">
            <span className="text-fg-2">{config.title}</span> · {account.name}
          </div>
          <div className="flex items-center justify-between gap-3">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={label}
                initial={{ opacity: 0, transform: "translateY(4px)", filter: "blur(2px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" }}
                exit={{
                  opacity: 0,
                  transform: "translateY(-4px)",
                  filter: "blur(2px)",
                  transition: { duration: 0.15, ease: EASE },
                }}
                transition={{ duration: 0.25, ease: EASE }}
                aria-live="polite"
                className={cn(
                  "text-base font-medium leading-6",
                  phase === "done" ? "text-gold" : phase === "stopped" ? "text-fg-2" : "text-fg",
                )}
              >
                {label}
              </motion.span>
            </AnimatePresence>

            {phase === "done" ? (
              <button
                type="button"
                aria-expanded={traceOpen}
                onClick={() => setTraceOpen((o) => !o)}
                className="-mr-1 inline-flex shrink-0 items-center gap-1 rounded px-1 text-xs tabular-nums text-fg-3 transition-colors hover:text-fg-2"
              >
                {flow.total} steps · {seconds}s · {config.brief.sources.length} sources
                <ChevronDown
                  className={cn("size-3.5 transition-transform duration-200", traceOpen && "rotate-180")}
                />
              </button>
            ) : (
              <span className="shrink-0 text-xs tabular-nums text-fg-3">
                {formatElapsed(flow.elapsedMs)}
              </span>
            )}
          </div>

          <SegmentedProgress
            steps={config.steps}
            active={flow.active}
            phase={phase}
            frozenAt={flow.activeFraction}
          />
        </div>
      </header>

      <div className="sm:pl-11">
        {/*
          No `initial={false}` here: Motion keeps it in context for the child's
          whole life, which silently blocks every step/chip entrance mounted later.
        */}
        <AnimatePresence>
          {showTrace && (
            <motion.div
              key="trace"
              initial={{ height: 0, opacity: 0, filter: "blur(4px)" }}
              animate={{
                height: "auto",
                opacity: 1,
                filter: "blur(0px)",
                transitionEnd: { filter: "none" },
              }}
              exit={{ height: 0, opacity: 0, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: EASE }}
              className="overflow-hidden"
            >
              <ol className="pt-6">
                {config.steps.map((step, i) => {
                  const state = flow.stateOf(i);
                  if (!state) return null;
                  const lastVisible =
                    i === config.steps.length - 1 || flow.stateOf(i + 1) === null;
                  return (
                    <StepRow key={i} step={step} state={state} index={i} isLast={lastVisible} />
                  );
                })}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>

        {phase === "stopped" && (
          <motion.div
            ref={stoppedRef}
            {...enter(10)}
            className="flex scroll-mb-12 items-center gap-3 rounded-lg border border-line bg-surface-1 py-2 pl-3.5 pr-2 text-[13px] text-fg-2"
          >
            You stopped this run. Nothing was saved.
            <button
              type="button"
              onClick={() => rerun(message.id)}
              disabled={isAgentRunning}
              className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-fg transition-colors hover:bg-surface-2 disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" />
              Run again
            </button>
          </motion.div>
        )}

        {phase === "done" && (
          <motion.div className="mt-7" {...RESULT_ENTER}>
            <AgentBrief
              brief={config.brief}
              account={account}
              title={config.title}
              canRerun={!isAgentRunning}
              onRerun={() => rerun(message.id)}
            />
          </motion.div>
        )}

        {phase === "done" && isLatest && (
          <KeepGoing
            current={message.flow}
            account={account}
            disabled={isAgentRunning}
            onRun={(kind) =>
              sendMessage(WORKFLOWS[kind].prompt(account), { accountId: account.id, flow: kind })
            }
          />
        )}
      </div>
    </article>
  );
}
