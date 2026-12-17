"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Bookmark, CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatContext } from "./chat-context";
import { ACCOUNTS } from "./data/accounts";
import { AccountLogo } from "./account-logo";
import { FLOW_ORDER, WORKFLOWS } from "./agent/flows";

type Item = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  /** Sends a message, so it can't run while an agent is working. */
  sends?: boolean;
  run: () => void;
};

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    account,
    setAccountId,
    sendMessage,
    savedPrompts,
    isAgentRunning,
  } = useChatContext();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  const items = useMemo(() => {
    const all: Item[] = [
      ...ACCOUNTS.map<Item>((a) => ({
        id: `account-${a.id}`,
        group: "Accounts",
        label: a.name,
        hint: `${a.deal.stage} · ${a.deal.amount}`,
        icon: <AccountLogo account={a} />,
        run: () => setAccountId(a.id),
      })),
      ...FLOW_ORDER.map<Item>((kind) => {
        const Icon = WORKFLOWS[kind].icon;
        return {
          id: `flow-${kind}`,
          group: `Workflows on ${account.name}`,
          label: WORKFLOWS[kind].title,
          hint: WORKFLOWS[kind].description,
          icon: <Icon className="size-4 text-gold" />,
          sends: true,
          run: () => sendMessage(WORKFLOWS[kind].prompt(account), { accountId: account.id, flow: kind }),
        };
      }),
      ...savedPrompts.map<Item>((p, i) => ({
        id: `saved-${i}`,
        group: "Saved prompts",
        label: p,
        icon: <Bookmark className="size-4 text-fg-3" />,
        sends: true,
        run: () => sendMessage(p),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return all;
    const matches = all.filter((it) => `${it.label} ${it.hint ?? ""}`.toLowerCase().includes(q));
    matches.push({
      id: "ask",
      group: "Ask Command",
      label: query.trim(),
      hint: `on ${account.name}`,
      icon: <CornerDownLeft className="size-4 text-fg-3" />,
      sends: true,
      run: () => sendMessage(query.trim()),
    });
    return matches;
  }, [query, account, savedPrompts, sendMessage, setAccountId]);

  const enabled = (it: Item) => !(it.sends && isAgentRunning);

  useEffect(() => {
    itemRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => setPaletteOpen(false);

  const runItem = (it: Item | undefined) => {
    if (!it || !enabled(it)) return;
    it.run();
    close();
  };

  const move = (dir: 1 | -1) => {
    if (!items.length) return;
    let i = active;
    for (let n = 0; n < items.length; n++) {
      i = (i + dir + items.length) % items.length;
      if (enabled(items[i])) break;
    }
    setActive(i);
  };

  let lastGroup = "";

  return (
    <Dialog.Root
      open={paletteOpen}
      onOpenChange={(open) => {
        setPaletteOpen(open);
        if (!open) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <Dialog.Portal>
        {/* No open/close animation: ⌘K is pressed many times a day, so it should feel instant (like Raycast). */}
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="fixed left-1/2 top-[12vh] z-50 w-[min(580px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-2xl border border-line-strong bg-surface-1 shadow-[0_24px_64px_rgb(0_0_0/0.6)] outline-none"
        >
          <Dialog.Title className="sr-only">Search Command</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-4 shrink-0 text-fg-3" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  move(1);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  move(-1);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  runItem(items[active]);
                }
              }}
              placeholder="Search accounts, workflows and saved prompts"
              aria-label="Search"
              role="combobox"
              aria-expanded
              aria-controls="palette-list"
              aria-activedescendant={items[active] ? `palette-${items[active].id}` : undefined}
              className="h-12 flex-1 bg-transparent text-[15px] text-fg placeholder:text-fg-3 focus:outline-none focus-visible:outline-none"
            />
            <kbd className="rounded-md bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] text-fg-3">Esc</kbd>
          </div>

          <div id="palette-list" role="listbox" className="thin-scrollbar max-h-[min(380px,60vh)] overflow-y-auto p-1.5">
            {items.map((it, i) => {
              const header = it.group !== lastGroup ? it.group : null;
              lastGroup = it.group;
              const isOn = enabled(it);
              return (
                <div key={it.id}>
                  {header && (
                    <div className="px-2.5 pb-1 pt-2.5 text-xs text-fg-3 first:pt-1">{header}</div>
                  )}
                  <button
                    ref={(el) => {
                      itemRefs.current[i] = el;
                    }}
                    id={`palette-${it.id}`}
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    aria-disabled={!isOn}
                    onMouseMove={() => isOn && setActive(i)}
                    onClick={() => runItem(it)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm",
                      i === active && isOn ? "bg-surface-2 text-fg" : "text-fg-2",
                      !isOn && "cursor-not-allowed opacity-40",
                    )}
                  >
                    <span className="grid size-5 shrink-0 place-items-center">{it.icon}</span>
                    <span className="truncate">{it.label}</span>
                    {it.hint && (
                      <span className="ml-auto hidden truncate pl-3 text-xs text-fg-3 sm:block">
                        {it.hint}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11px] text-fg-4">
            <span>{isAgentRunning ? "A run is in progress. Workflows unlock when it finishes." : "↑↓ to move · ↵ to run"}</span>
            <span>Scoped to {account.name}</span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
