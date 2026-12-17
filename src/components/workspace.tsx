"use client";

import { useCallback, useState } from "react";
import { motion } from "motion/react";
import { Bookmark, BookmarkCheck, Check, Copy } from "lucide-react";
import { useStickToBottom } from "@/hooks/use-stick-to-bottom";
import { useChatContext, type ChatMessage } from "./chat-context";
import { AccountHeader } from "./account-header";
import { AgentRun } from "./agent/agent-run";
import CommandInput from "./command-input";
import { Home } from "./home";
import { IconButton } from "./ui/icon-button";

const EASE = [0.23, 1, 0.32, 1] as const;

function UserBubble({ content }: { content: string }) {
  const { savedPrompts, toggleSavedPrompt } = useChatContext();
  const [copied, setCopied] = useState(false);
  const saved = savedPrompts.includes(content);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, transform: "translateY(8px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)", transitionEnd: { transform: "none" } }}
      transition={{ duration: 0.3, ease: EASE }}
      className="group flex items-end justify-end gap-1.5"
    >
      <div className="flex gap-0.5 pb-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <IconButton label={copied ? "Copied" : "Copy"} onClick={copy}>
          {copied ? <Check className="text-positive" /> : <Copy />}
        </IconButton>
        <IconButton
          label={saved ? "Remove from saved prompts" : "Save prompt"}
          onClick={() => toggleSavedPrompt(content)}
        >
          {saved ? <BookmarkCheck className="text-gold" /> : <Bookmark />}
        </IconButton>
      </div>
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-surface-2 px-4 py-2.5 text-[15px] leading-6 text-fg sm:max-w-[75%]">
        {content}
      </div>
    </motion.div>
  );
}

function Thread({
  messages,
  onSettled,
}: {
  messages: ChatMessage[];
  onSettled: (el: HTMLElement | null) => void;
}) {
  return (
    <div className="flex flex-col gap-8 pb-12 pt-8">
      {messages.map((m) =>
        m.role === "user" ? (
          <UserBubble key={m.id} content={m.content} />
        ) : (
          <AgentRun key={m.id} message={m} onSettled={onSettled} />
        ),
      )}
    </div>
  );
}

export default function Workspace() {
  const { messages, isAgentRunning } = useChatContext();
  const { scrollRef, contentRef } = useStickToBottom(isAgentRunning);

  // When a run finishes, bring its header to the top so the brief reads from the start.
  const onSettled = useCallback((el: HTMLElement | null) => {
    requestAnimationFrame(() => el?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AccountHeader />

      <div ref={scrollRef} className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div ref={contentRef} className="mx-auto w-full max-w-[760px] px-4 sm:px-6">
          {messages.length > 0 ? (
            <Thread messages={messages} onSettled={onSettled} />
          ) : (
            <Home />
          )}
        </div>
      </div>

      <div className="relative shrink-0 px-3 pb-3 sm:px-6 sm:pb-5">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-bg to-transparent"
        />
        <div className="mx-auto w-full max-w-[760px]">
          <CommandInput />
        </div>
      </div>
    </div>
  );
}
