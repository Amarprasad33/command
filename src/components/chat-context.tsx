"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { FlowKind, RunStatus } from "./agent/agent-flow.types";
import { pickFlow } from "./agent/flows";
import {
  findAccountInText,
  getAccount,
  type Account,
  type AccountId,
} from "./data/accounts";

export type ChatMessage =
  | { id: string; role: "user"; content: string; accountId: AccountId }
  | {
      id: string;
      role: "agent";
      prompt: string;
      accountId: AccountId;
      flow: FlowKind;
      status: RunStatus;
    };

export type Recent = { id: string; prompt: string; accountId: AccountId; when: string };

type SendOptions = { accountId?: AccountId; flow?: FlowKind; fresh?: boolean };

interface ChatContextValue {
  account: Account;
  setAccountId: (id: AccountId) => void;

  messages: ChatMessage[];
  isAgentRunning: boolean;
  sendMessage: (content: string, opts?: SendOptions) => void;
  rerun: (agentMessageId: string) => void;
  stopAgent: () => void;
  settleRun: (id: string, status: Exclude<RunStatus, "running">) => void;
  resetChat: () => void;

  savedPrompts: string[];
  toggleSavedPrompt: (text: string) => void;
  recents: Recent[];

  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}

const INITIAL_SAVED = [
  "What changed on this deal since Monday?",
  "Is anything putting this deal at risk?",
  "Draft a follow-up from my last call",
  "Scan public signals for this account",
];

const INITIAL_RECENTS: Recent[] = [
  { id: "r1", prompt: "Weekly brief on OpenAI", accountId: "openai", when: "Yesterday" },
  { id: "r2", prompt: "Draft a follow-up to Sam at Notion", accountId: "notion", when: "Mon" },
  { id: "r3", prompt: "Scan public signals for Stripe", accountId: "stripe", when: "Last week" },
];

export function ChatProvider({ children }: { children: ReactNode }) {
  const [accountId, setAccountId] = useState<AccountId>("stripe");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<string[]>(INITIAL_SAVED);
  const [recents, setRecents] = useState<Recent[]>(INITIAL_RECENTS);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const seq = useRef(0);

  const nextId = (prefix: string) => `${prefix}-${Date.now()}-${seq.current++}`;

  const isAgentRunning = messages.some(
    (m) => m.role === "agent" && m.status === "running",
  );

  const sendMessage = useCallback(
    (content: string, opts: SendOptions = {}) => {
      const text = content.trim();
      if (!text || isAgentRunning) return;

      // An account named in the prompt wins over the selected one.
      const mentioned = findAccountInText(text);
      const target = opts.accountId ?? mentioned?.id ?? accountId;
      if (target !== accountId) setAccountId(target);

      const user: ChatMessage = { id: nextId("user"), role: "user", content: text, accountId: target };
      const agent: ChatMessage = {
        id: nextId("agent"),
        role: "agent",
        prompt: text,
        accountId: target,
        flow: opts.flow ?? pickFlow(text),
        status: "running",
      };

      setMessages((prev) => (opts.fresh ? [user, agent] : [...prev, user, agent]));
      setRecents((prev) =>
        [
          { id: nextId("recent"), prompt: text, accountId: target, when: "Just now" },
          ...prev.filter((r) => !(r.prompt === text && r.accountId === target)),
        ].slice(0, 6),
      );
    },
    [accountId, isAgentRunning],
  );

  const rerun = useCallback(
    (agentMessageId: string) => {
      if (isAgentRunning) return;
      setMessages((prev) => {
        const src = prev.find((m) => m.id === agentMessageId);
        if (!src || src.role !== "agent") return prev;
        return [...prev, { ...src, id: nextId("agent"), status: "running" }];
      });
    },
    [isAgentRunning],
  );

  const stopAgent = useCallback(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.role === "agent" && m.status === "running" ? { ...m, status: "stopped" } : m,
      ),
    );
  }, []);

  const settleRun = useCallback((id: string, status: Exclude<RunStatus, "running">) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id && m.role === "agent" ? { ...m, status } : m)),
    );
  }, []);

  const resetChat = useCallback(() => setMessages([]), []);

  const toggleSavedPrompt = useCallback((text: string) => {
    setSavedPrompts((prev) =>
      prev.includes(text) ? prev.filter((p) => p !== text) : [text, ...prev],
    );
  }, []);

  const account = useMemo(() => getAccount(accountId), [accountId]);

  return (
    <ChatContext.Provider
      value={{
        account,
        setAccountId,
        messages,
        isAgentRunning,
        sendMessage,
        rerun,
        stopAgent,
        settleRun,
        resetChat,
        savedPrompts,
        toggleSavedPrompt,
        recents,
        paletteOpen,
        setPaletteOpen,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
