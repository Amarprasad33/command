"use client";

import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useChatContext } from "./chat-context";
import { AccountLogo, ToneDot } from "./account-logo";

const EASE = [0.23, 1, 0.32, 1] as const;

/** The account you're working on, always in view: what Command is scoped to. */
export function AccountHeader() {
  const { account, setPaletteOpen } = useChatContext();
  const { deal, health } = account;

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
      <SidebarTrigger className="-ml-1 text-fg-2 md:hidden" />

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={account.id}
          initial={{ opacity: 0, transform: "translateY(4px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          exit={{ opacity: 0, transform: "translateY(-4px)", transition: { duration: 0.12, ease: EASE } }}
          transition={{ duration: 0.2, ease: EASE }}
          className="flex min-w-0 items-center gap-2.5"
        >
          <AccountLogo account={account} />
          <span className="text-[15px] font-medium text-fg">{account.name}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs text-fg-2">
            <ToneDot tone={health.tone} />
            {health.label}
          </span>
          <span className="ml-1.5 hidden items-center gap-2 truncate text-[13px] text-fg-3 md:flex">
            <span>{deal.stage}</span>
            <span className="text-fg-4">·</span>
            <span className="tabular-nums">{deal.amount}</span>
            <span className="text-fg-4">·</span>
            <span>Closes {deal.close}</span>
          </span>
        </motion.div>
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="ml-auto hidden h-8 items-center gap-2 rounded-lg border border-line bg-surface-1 pl-2.5 pr-1.5 text-[13px] text-fg-3 transition-colors hover:border-line-strong hover:text-fg-2 sm:inline-flex"
      >
        <Search className="size-3.5" />
        Search
        <kbd className="rounded-md bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] text-fg-3">⌘K</kbd>
      </button>
    </header>
  );
}
