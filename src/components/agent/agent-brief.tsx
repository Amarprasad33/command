"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Copy,
  ListChecks,
  LoaderCircle,
  PenLine,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ToneDot } from "../account-logo";
import { IconButton } from "../ui/icon-button";
import type { Account } from "../data/accounts";
import type { AgentBrief as Brief, CitedSource, Finding } from "./agent-flow.types";
import { Citation } from "./citation";
import { SOURCE_ICONS } from "./source-icon";

/* ─────────────────────────────────────────────────────────
 * BRIEF STORYBOARD
 *
 *    0ms   whole brief rises 40px out of a 4px blur (agent-run.tsx)
 *    0ms   summary settles in; each section follows, 60ms apart
 *  click   citation → sources open, row washes gold
 *  click   action → spinner 900ms → confirmed state
 * ───────────────────────────────────────────────────────── */

const EASE = [0.23, 1, 0.32, 1] as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
// The wrapper does the original 40px blur rise (agent-run.tsx); sections settle in behind it.
const item: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE } },
};

// Opening is the user deciding; closing is the system responding, so it's quicker.
const collapse = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0, transition: { duration: 0.2, ease: EASE } },
  transition: { duration: 0.3, ease: EASE },
} as const;

/** "Dec 20" never splits across lines. */
const keepDates = (s: string) =>
  s.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})\b/g, "$1 $2");

function SectionLabel({ children, count, gold }: { children: ReactNode; count?: number; gold?: boolean }) {
  return (
    <h3 className={cn("flex items-center gap-2 text-[13px] font-medium", gold ? "text-gold" : "text-fg-3")}>
      {children}
      {count !== undefined && <span className="tabular-nums text-fg-4">{count}</span>}
    </h3>
  );
}

function FindingRow({
  finding,
  sources,
  first,
  onJump,
}: {
  finding: Finding;
  sources: CitedSource[];
  first: boolean;
  onJump: (id: string) => void;
}) {
  // The last word travels with its citations, so markers never wrap onto a line alone.
  const title = keepDates(finding.title);
  const cut = title.lastIndexOf(" ") + 1;
  return (
    <li className={cn("grid grid-cols-[6px_1fr_auto] items-start gap-x-3 py-3", !first && "border-t border-line")}>
      <ToneDot tone={finding.tone} className="mt-[9px]" />
      <div className="min-w-0">
        <p className="text-[15px] font-medium leading-6 text-fg">
          {title.slice(0, cut)}
          <span className="whitespace-nowrap">
            {title.slice(cut)}
            {sources.map((s) => (
              <Citation key={s.id} source={s} onJump={onJump} />
            ))}
          </span>
        </p>
        <p className="mt-0.5 text-pretty text-sm leading-6 text-fg-2">{keepDates(finding.detail)}</p>
      </div>
      <span className="whitespace-nowrap pt-0.5 text-xs leading-6 text-fg-3">{finding.when}</span>
    </li>
  );
}

type AsyncState = "idle" | "pending" | "done";

function AsyncAction({
  state,
  onRun,
  icon,
  idle,
  done,
}: {
  state: AsyncState;
  onRun: () => void;
  icon: ReactNode;
  idle: string;
  done: string;
}) {
  return (
    <button
      type="button"
      onClick={onRun}
      disabled={state !== "idle"}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.97] [&_svg]:size-3.5",
        state === "done"
          ? "border-line text-fg-2"
          : "border-line-strong bg-surface-1 text-fg hover:bg-surface-2",
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {/* Icon swap: a small scale plus blur reads as one icon morphing, not two swapping. */}
        <motion.span
          key={state}
          initial={{ opacity: 0, transform: "scale(0.8)", filter: "blur(2px)" }}
          animate={{ opacity: 1, transform: "scale(1)", filter: "blur(0px)" }}
          exit={{ opacity: 0, transform: "scale(0.8)", filter: "blur(2px)" }}
          transition={{ duration: 0.18, ease: EASE }}
          className="grid place-items-center"
        >
          {state === "pending" ? (
            <LoaderCircle className="animate-spin" />
          ) : state === "done" ? (
            <Check className="text-positive" strokeWidth={2.5} />
          ) : (
            icon
          )}
        </motion.span>
      </AnimatePresence>
      {state === "done" ? done : idle}
    </button>
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard can be blocked; the button just doesn't confirm */
    }
  };
  return { copied, copy };
}

export function AgentBrief({
  brief,
  account,
  title,
  canRerun,
  onRerun,
}: {
  brief: Brief;
  account: Account;
  title: string;
  canRerun: boolean;
  onRerun: () => void;
}) {
  const [emailOpen, setEmailOpen] = useState(brief.emailOpenByDefault);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [flash, setFlash] = useState<{ id: string; key: number } | null>(null);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [crm, setCrm] = useState<AsyncState>("idle");
  const [tasks, setTasks] = useState<AsyncState>("idle");
  const sourceRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const briefCopy = useCopy();
  const emailCopy = useCopy();

  const byId = useMemo(
    () => Object.fromEntries(brief.sources.map((s) => [s.id, s])) as Record<string, CitedSource>,
    [brief.sources],
  );

  const firstName = brief.email.to.split(" ")[0];

  const run = (set: (s: AsyncState) => void) => {
    set("pending");
    setTimeout(() => set("done"), 900);
  };

  const jumpTo = (id: string) => {
    setSourcesOpen(true);
    setFlash({ id, key: Date.now() });
    setTimeout(
      () => sourceRefs.current[id]?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      320,
    );
  };

  const toggleStep = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const asText = () => {
    const cite = (f: Finding) => f.sources.map((id) => `[${byId[id]?.n}]`).join("");
    return [
      `${title} · ${account.name}`,
      "",
      brief.tldr,
      ...brief.sections.flatMap((s) => [
        "",
        s.title,
        ...s.findings.map((f) => `- ${f.title} ${cite(f)}: ${f.detail}`),
      ]),
      "",
      "Next steps",
      ...brief.nextSteps.map((n) => `- ${n.text} (${n.due})`),
      "",
      "Sources",
      ...brief.sources.map((s) => `[${s.n}] ${s.title}, ${s.publisher}, ${s.when}`),
    ].join("\n");
  };

  const mailto = `mailto:?subject=${encodeURIComponent(brief.email.subject)}&body=${encodeURIComponent(brief.email.body)}`;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-7">
      {/* Summary */}
      <motion.section variants={item}>
        <SectionLabel gold>Summary</SectionLabel>
        <p className="mt-2 text-pretty text-base leading-7 text-fg">{keepDates(brief.tldr)}</p>
      </motion.section>

      {/* Findings */}
      {brief.sections.map((section) => (
        <motion.section key={section.id} variants={item}>
          <SectionLabel count={section.findings.length}>{section.title}</SectionLabel>
          <ul className="mt-1">
            {section.findings.map((f, i) => (
              <FindingRow
                key={f.id}
                finding={f}
                first={i === 0}
                sources={f.sources.map((id) => byId[id]).filter(Boolean)}
                onJump={jumpTo}
              />
            ))}
          </ul>
        </motion.section>
      ))}

      {/* Next steps */}
      <motion.section variants={item}>
        <SectionLabel count={brief.nextSteps.length}>Next steps</SectionLabel>
        <ul className="mt-1">
          {brief.nextSteps.map((step, i) => {
            const isDone = checked.has(step.id);
            return (
              <li key={step.id} className={cn(i > 0 && "border-t border-line")}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  onClick={() => toggleStep(step.id)}
                  className="group flex w-full items-start gap-3 py-2.5 text-left"
                >
                  <span
                    className={cn(
                      "mt-1 grid size-4 shrink-0 place-items-center rounded-[5px] border transition-colors duration-150",
                      isDone ? "border-gold bg-gold" : "border-line-strong group-hover:border-fg-3",
                    )}
                  >
                    <AnimatePresence initial={false}>
                      {isDone && (
                        <motion.svg
                          viewBox="0 0 12 12"
                          className="size-3"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.1 }}
                        >
                          <motion.path
                            d="M2.5 6.2 5 8.6l4.5-5"
                            fill="none"
                            stroke="var(--gold-ink)"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.2, ease: EASE }}
                          />
                        </motion.svg>
                      )}
                    </AnimatePresence>
                  </span>
                  <span
                    className={cn(
                      "flex-1 text-sm leading-6 transition-colors duration-200",
                      isDone ? "text-fg-3 line-through decoration-fg-4" : "text-fg",
                    )}
                  >
                    {keepDates(step.text)}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap text-xs leading-6",
                      step.due === "Today" && !isDone ? "text-gold" : "text-fg-3",
                    )}
                  >
                    {step.due}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </motion.section>

      {/* Actions */}
      <motion.section variants={item}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={emailOpen}
            onClick={() => setEmailOpen((o) => !o)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gold px-3 text-[13px] font-medium text-gold-ink transition-[background-color,scale] duration-150 hover:bg-gold-bright active:scale-[0.97]"
          >
            <PenLine className="size-3.5" />
            Email {firstName}
            <ChevronDown
              className={cn("size-3.5 transition-transform duration-200", emailOpen && "rotate-180")}
            />
          </button>
          <AsyncAction
            state={crm}
            onRun={() => run(setCrm)}
            icon={<Cloud />}
            idle="Log to Salesforce"
            done="Logged to Salesforce"
          />
          <AsyncAction
            state={tasks}
            onRun={() => run(setTasks)}
            icon={<ListChecks />}
            idle={`Create ${brief.nextSteps.length} tasks`}
            done={`${brief.nextSteps.length} tasks created`}
          />
        </div>

        <AnimatePresence initial={false}>
          {emailOpen && (
            <motion.div key="email" {...collapse} className="overflow-hidden">
              <div className="mt-3 rounded-xl border border-line bg-surface-1">
                <dl className="text-[13px]">
                  <div className="flex gap-3 border-b border-line px-4 py-2.5">
                    <dt className="w-14 shrink-0 text-fg-3">To</dt>
                    <dd className="text-fg">{brief.email.to}</dd>
                  </div>
                  <div className="flex gap-3 border-b border-line px-4 py-2.5">
                    <dt className="w-14 shrink-0 text-fg-3">Subject</dt>
                    <dd className="font-medium text-fg">{brief.email.subject}</dd>
                  </div>
                </dl>
                <p className="whitespace-pre-wrap px-4 py-3.5 text-sm leading-6 text-fg-2">
                  {brief.email.body}
                </p>
                <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-2">
                  <button
                    type="button"
                    onClick={() => emailCopy.copy(`Subject: ${brief.email.subject}\n\n${brief.email.body}`)}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg [&_svg]:size-3.5"
                  >
                    {emailCopy.copied ? <Check className="text-positive" /> : <Copy />}
                    {emailCopy.copied ? "Copied" : "Copy"}
                  </button>
                  <a
                    href={mailto}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-gold-line px-2.5 text-[13px] text-gold transition-colors hover:bg-gold-soft [&_svg]:size-3.5"
                  >
                    Open in mail app
                    <ArrowUpRight />
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Sources + footer */}
      <motion.section variants={item} className="border-t border-line pt-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((o) => !o)}
            className="-ml-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[13px] text-fg-3 transition-colors hover:text-fg-2"
          >
            <ChevronRight
              className={cn("size-3.5 transition-transform duration-200", sourcesOpen && "rotate-90")}
            />
            {brief.sources.length} sources
          </button>
          <div className="flex items-center gap-0.5">
            <IconButton
              label={briefCopy.copied ? "Copied" : "Copy brief"}
              onClick={() => briefCopy.copy(asText())}
            >
              {briefCopy.copied ? <Check className="text-positive" /> : <Copy />}
            </IconButton>
            <IconButton label="Run again" onClick={onRerun} disabled={!canRerun}>
              <RotateCcw />
            </IconButton>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {sourcesOpen && (
            <motion.div key="sources" {...collapse} className="overflow-hidden">
              <ol className="pb-1 pt-1">
                {brief.sources.map((s) => {
                  const Icon = SOURCE_ICONS[s.kind];
                  const flashing = flash?.id === s.id;
                  return (
                    <li
                      key={flashing ? `${s.id}-${flash.key}` : s.id}
                      ref={(el) => {
                        sourceRefs.current[s.id] = el;
                      }}
                      className={cn(
                        "-mx-2 flex items-start gap-3 rounded-lg px-2 py-2",
                        flashing && "animate-source-flash",
                      )}
                    >
                      <span className="w-4 pt-px text-right text-xs tabular-nums text-fg-3">{s.n}</span>
                      <Icon className="mt-0.5 size-3.5 shrink-0 text-fg-3" />
                      <div className="min-w-0">
                        <div className="text-[13px] leading-5 text-fg">{s.title}</div>
                        <div className="text-xs leading-5 text-fg-3">
                          {s.publisher} · {s.when}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </motion.div>
  );
}
