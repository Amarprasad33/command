"use client";

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, ChevronsUpDown, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatContext } from "./chat-context";
import { ACCOUNTS, type Account } from "./data/accounts";
import { AccountLogo } from "./account-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const EASE = [0.23, 1, 0.32, 1] as const;
const MAX_HEIGHT = 200;

/** `…ask about @no` → { query: "no", start } when the caret-end is inside an @mention. */
function readMention(value: string) {
  const m = value.match(/(?:^|\s)@(\w*)$/);
  if (!m) return null;
  const query = m[1].toLowerCase();
  return {
    start: value.length - m[1].length - 1,
    options: ACCOUNTS.filter((a) => a.name.toLowerCase().includes(query)),
  };
}

function MentionMenu({
  options,
  active,
  onHover,
  onPick,
}: {
  options: Account[];
  active: number;
  onHover: (i: number) => void;
  onPick: (a: Account) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, transform: "translateY(4px) scale(0.97)" }}
      animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
      exit={{ opacity: 0, transform: "translateY(4px) scale(0.97)", transition: { duration: 0.1, ease: EASE } }}
      transition={{ duration: 0.15, ease: EASE }}
      style={{ transformOrigin: "bottom left" }}
      className="absolute bottom-full left-0 z-20 mb-2 w-72 rounded-xl border border-line-strong bg-surface-1 p-1 shadow-[0_16px_40px_rgb(0_0_0/0.5)]"
    >
      <div className="px-2.5 pb-1 pt-1.5 text-xs text-fg-3">Switch account</div>
      <div role="listbox" id="mention-list" aria-label="Accounts">
        {options.map((a, i) => (
          <button
            key={a.id}
            id={`mention-${a.id}`}
            type="button"
            role="option"
            aria-selected={i === active}
            onMouseEnter={() => onHover(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(a)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
              i === active ? "bg-surface-2 text-fg" : "text-fg-2",
            )}
          >
            <AccountLogo account={a} />
            {a.name}
            <span className="ml-auto text-xs text-fg-3">{a.deal.stage}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

export default function CommandInput() {
  const { account, setAccountId, sendMessage, isAgentRunning, stopAgent } = useChatContext();
  const [value, setValue] = useState("");
  const [mentionIdx, setMentionIdx] = useState(0);
  const [mentionDismissed, setMentionDismissed] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);

  const mention = useMemo(() => readMention(value), [value]);
  const mentionOpen = !!mention && !mentionDismissed && mention.options.length > 0;
  const canSend = value.trim().length > 0 && !isAgentRunning;

  // Auto-grow, capped.
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const pick = (a: Account) => {
    if (!mention) return;
    setAccountId(a.id);
    setValue((v) => v.slice(0, mention.start).replace(/\s+$/, (s) => (s ? " " : "")));
    setMentionDismissed(false);
    ta.current?.focus();
  };

  const send = () => {
    if (!canSend) return;
    sendMessage(value);
    setValue("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionOpen && mention) {
      const n = mention.options.length;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIdx((i) => (i + 1) % n);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIdx((i) => (i - 1 + n) % n);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        pick(mention.options[Math.min(mentionIdx, n - 1)]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionDismissed(true);
        return;
      }
    }
    if (e.key === "Escape" && isAgentRunning) {
      e.preventDefault();
      stopAgent();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const activeOption = mentionOpen && mention ? mention.options[mentionIdx] : undefined;

  return (
    <div className="relative">
      <AnimatePresence>
        {mentionOpen && mention && (
          <MentionMenu
            options={mention.options}
            active={Math.min(mentionIdx, mention.options.length - 1)}
            onHover={setMentionIdx}
            onPick={pick}
          />
        )}
      </AnimatePresence>

      <div className="rounded-2xl border border-line bg-surface-1 shadow-[0_1px_0_rgb(255_255_255/0.03)_inset,0_8px_24px_rgb(0_0_0/0.25)] transition-colors duration-150 focus-within:border-line-strong">
        <label htmlFor="command" className="sr-only">
          Ask Command about {account.name}
        </label>
        <textarea
          id="command"
          ref={ta}
          rows={1}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setMentionDismissed(false);
            setMentionIdx(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={`Ask about ${account.name}, or @ to switch`}
          role="combobox"
          aria-expanded={mentionOpen}
          aria-controls="mention-list"
          aria-autocomplete="list"
          aria-activedescendant={activeOption ? `mention-${activeOption.id}` : undefined}
          className="no-scrollbar block min-h-[52px] w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[15px] leading-6 text-fg placeholder:text-fg-3 focus:outline-none focus-visible:outline-none"
        />

        <div className="flex items-center gap-2 px-2.5 pb-2.5 pt-1">
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Account: ${account.name}. Change account`}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-surface-2/60 pl-1.5 pr-1.5 text-[13px] text-fg-2 outline-none transition-colors hover:border-line-strong hover:text-fg data-[popup-open]:border-line-strong data-[popup-open]:text-fg"
            >
              {/* Often switched from the keyboard (@mention), so a quick crossfade, no bounce. */}
              <motion.span
                key={account.id}
                initial={{ opacity: 0, filter: "blur(2px)" }}
                animate={{ opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
                transition={{ duration: 0.15, ease: EASE }}
                className="inline-flex items-center gap-1.5"
              >
                <AccountLogo account={account} className="size-3.5" />
                {account.name}
              </motion.span>
              <ChevronsUpDown className="size-3 text-fg-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
              sideOffset={8}
              className="w-64 rounded-xl border border-line-strong bg-surface-1 p-1 shadow-[0_16px_40px_rgb(0_0_0/0.5)] ring-0"
            >
              <div className="px-2.5 pb-1 pt-1.5 text-xs text-fg-3">Your book</div>
              {ACCOUNTS.map((a) => (
                <DropdownMenuItem
                  key={a.id}
                  onClick={() => setAccountId(a.id)}
                  className="gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg-2 focus:bg-surface-2 focus:text-fg"
                >
                  <AccountLogo account={a} />
                  <span className="flex-1">{a.name}</span>
                  {a.id === account.id ? (
                    <Check className="size-3.5 text-gold" />
                  ) : (
                    <span className="text-xs text-fg-3">{a.deal.stage}</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="ml-auto hidden text-[11px] text-fg-4 sm:block">
            {isAgentRunning ? "Working… Esc to stop" : "↵ to send · ⇧↵ new line"}
          </span>

          {isAgentRunning ? (
            <button
              type="button"
              onClick={stopAgent}
              aria-label="Stop run"
              className="ml-auto grid size-8 shrink-0 place-items-center rounded-full bg-fg text-bg transition-[scale,background-color] duration-150 hover:bg-fg-2 active:scale-[0.92] sm:ml-0"
            >
              <Square className="size-3 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              aria-label="Send"
              className={cn(
                "ml-auto grid size-8 shrink-0 place-items-center rounded-full transition-[scale,background-color,color] duration-150 active:scale-[0.92] sm:ml-0",
                canSend
                  ? "bg-gold text-gold-ink hover:bg-gold-bright"
                  : "cursor-not-allowed bg-surface-3 text-fg-4",
              )}
            >
              <ArrowUp className="size-4" strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
