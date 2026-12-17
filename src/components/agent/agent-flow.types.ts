/** Where a piece of evidence came from. Drives the icon on chips and sources. */
export type SourceKind = "crm" | "email" | "call" | "news" | "web" | "jobs" | "rox";

export type Tone = "positive" | "negative" | "neutral";

export type FlowKind = "weekly-brief" | "signal-scan" | "follow-up";

export type Source = {
  id: string;
  kind: SourceKind;
  title: string;
  publisher: string;
  when: string;
};

/** A source as it appears in a finished brief: numbered in order of first citation. */
export type CitedSource = Source & { n: number };

export type Finding = {
  id: string;
  title: string;
  detail: string;
  tone: Tone;
  when: string;
  /** Source ids */
  sources: string[];
};

export type NextStep = { id: string; text: string; due: string };

export type EmailDraft = { to: string; subject: string; body: string };

export type BriefSection = { id: string; title: string; findings: Finding[] };

export type AgentBrief = {
  tldr: string;
  sections: BriefSection[];
  nextSteps: NextStep[];
  sources: CitedSource[];
  email: EmailDraft;
  /** The follow-up flow leads with the draft, so it starts open. */
  emailOpenByDefault: boolean;
};

/** A tool call inside a step. Present tense while running, a result once done. */
export type StepTool = { kind: SourceKind; label: string; doneLabel: string };

export type AgentStep = {
  title: string;
  doneTitle: string;
  tools: StepTool[];
  durationMs: number;
};

export type AgentFlowConfig = {
  kind: FlowKind;
  title: string;
  steps: AgentStep[];
  brief: AgentBrief;
};

export type RunStatus = "running" | "done" | "stopped";
