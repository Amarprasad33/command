"use client";

import { useSyncExternalStore } from "react";
import { motion, type Variants } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatContext } from "./chat-context";
import { ACCOUNTS } from "./data/accounts";
import { AccountLogo, ToneDot } from "./account-logo";
import { FLOW_ORDER, WORKFLOWS, estimateSeconds } from "./agent/flows";

/* ─────────────────────────────────────────────────────────
 * HOME STORYBOARD
 *
 *    0ms   greeting + headline fade up
 *   80ms   digest rows follow, 50ms apart
 *  ~350ms  workflow cards
 * ───────────────────────────────────────────────────────── */

const EASE = [0.23, 1, 0.32, 1] as const;
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
// Transform strings (not `y`) so the page entrance runs on WAAPI, off the main thread.
const item: Variants = {
  hidden: { opacity: 0, transform: "translateY(8px)" },
  show: { opacity: 1, transform: "translateY(0px)", transition: { duration: 0.4, ease: EASE } },
};

const noopSubscribe = () => () => {};

/** Local-time greeting on the client; neutral on the server so hydration matches. */
/** The original card arrow: the stroke draws itself in on hover/focus. */
function DrawnArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden>
      <motion.path
        d="M4.63 14.18 L13.77 3.66 M6.35 3.66 L13.77 3.66 L13.77 11.64"
        stroke="var(--gold)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={{
          rest: { pathLength: 0, opacity: 0 },
          hover: { pathLength: 1, opacity: 1 },
        }}
        transition={{ duration: 0.3, ease: EASE }}
      />
    </svg>
  );
}

function useGreeting() {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const h = new Date().getHours();
      return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    },
    () => "Welcome back",
  );
}

export function Home() {
  const { account, sendMessage } = useChatContext();
  const greeting = useGreeting();
  const totalChanges = ACCOUNTS.reduce((n, a) => n + a.newSignals, 0);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="pb-10 pt-10 sm:pt-16"
    >
      <motion.div variants={item}>
        <p className="text-sm text-fg-3">{greeting}, Yuma</p>
        <h1 className="mt-1.5 text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-fg sm:text-[30px]">
          Here’s what moved in your book since Monday.
        </h1>
        <p className="mt-2 text-[15px] text-fg-2">
          {totalChanges} changes across {ACCOUNTS.length} accounts, read from Salesforce, Gmail and Gong.
        </p>
      </motion.div>

      <motion.ul
        variants={container}
        className="mt-7 overflow-hidden rounded-xl border border-line bg-surface-1/40"
      >
        {ACCOUNTS.map((a, i) => {
          const d = a.intel.digest;
          return (
            <motion.li key={a.id} variants={item} className={cn(i > 0 && "border-t border-line")}>
              <button
                type="button"
                onClick={() =>
                  sendMessage(WORKFLOWS["weekly-brief"].prompt(a), {
                    accountId: a.id,
                    flow: "weekly-brief",
                  })
                }
                className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-surface-1"
              >
                <AccountLogo account={a} plate />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[13px]">
                    <span className="font-medium text-fg">{a.name}</span>
                    <span className="inline-flex items-center gap-1.5 text-fg-3">
                      <ToneDot tone={d.tone} />
                      {d.kind}
                    </span>
                    <span className="text-fg-4">·</span>
                    <span className="text-fg-3">{d.when}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-fg-2 sm:truncate sm:text-[15px] sm:leading-6">
                    {d.text}
                  </p>
                </div>
                {/* The whole row is the button; the label only appears on the row you're pointing at. */}
                <span className="hidden shrink-0 items-center gap-1 text-[13px] text-fg-4 transition-colors duration-150 group-hover:text-gold group-focus-visible:text-gold sm:inline-flex">
                  <span className="translate-x-1 opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                    Brief me
                  </span>
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </button>
            </motion.li>
          );
        })}
      </motion.ul>

      <motion.section variants={item} className="mt-10">
        <h2 className="text-[13px] font-medium text-fg-3">
          Run a workflow on <span className="text-fg-2">{account.name}</span>
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {FLOW_ORDER.map((kind) => {
            const w = WORKFLOWS[kind];
            const Icon = w.icon;
            return (
              <motion.button
                key={kind}
                type="button"
                initial="rest"
                animate="rest"
                whileHover="hover"
                whileFocus="hover"
                onClick={() => sendMessage(w.prompt(account), { accountId: account.id, flow: kind })}
                className="group flex flex-col rounded-xl border border-line bg-surface-1 p-4 text-left transition-[background-color,border-color,scale] duration-150 hover:border-line-strong hover:bg-surface-2 active:scale-[0.98]"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-gold-soft text-gold">
                  <Icon className="size-4" />
                </span>
                <span className="mt-4 text-[15px] font-medium text-fg">{w.title}</span>
                <span className="mt-1 text-[13px] leading-5 text-fg-3">{w.description}</span>
                <span className="mt-4 flex items-center justify-between text-xs text-fg-4">
                  <span className="tabular-nums">About {estimateSeconds(kind, account)}s</span>
                  <DrawnArrow />
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
}
