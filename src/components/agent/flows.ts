import { Newspaper, PenLine, Radar, type LucideIcon } from "lucide-react";
import type { Account } from "@/components/data/accounts";
import type {
  AgentBrief,
  AgentFlowConfig,
  AgentStep,
  BriefSection,
  CitedSource,
  FlowKind,
} from "./agent-flow.types";

/* ─────────────────────────────────────────────────────────
 * WORKFLOWS
 *
 * Three flows, each assembled from the selected account's
 * intel. Steps narrate what the agent reads; the brief is
 * built from the same findings so every claim has a source.
 * ───────────────────────────────────────────────────────── */

export const WORKFLOWS: Record<
  FlowKind,
  {
    title: string;
    description: string;
    icon: LucideIcon;
    prompt: (a: Account) => string;
  }
> = {
  "weekly-brief": {
    title: "Weekly brief",
    description: "Deal changes, signals and risks since Monday",
    icon: Newspaper,
    prompt: (a) => `Weekly brief on ${a.name}`,
  },
  "signal-scan": {
    title: "Signal scan",
    description: "News, hiring and people moves mapped to your deal",
    icon: Radar,
    prompt: (a) => `Scan public signals for ${a.name}`,
  },
  "follow-up": {
    title: "Draft follow-up",
    description: "An email that closes the open items from your last touch",
    icon: PenLine,
    prompt: (a) => `Draft a follow-up to ${a.intel.champion.first} at ${a.name}`,
  },
};

export const FLOW_ORDER: FlowKind[] = ["weekly-brief", "signal-scan", "follow-up"];

/** Route free text to the closest workflow. Brief is the safe default. */
export function pickFlow(prompt: string): FlowKind {
  const p = prompt.toLowerCase();
  if (/\b(draft|email|follow[- ]?up|outreach|reply|write)\b/.test(p)) return "follow-up";
  if (/\b(signal|signals|news|scan|hiring|public|press)\b/.test(p)) return "signal-scan";
  return "weekly-brief";
}

/** 1 risk, 2 risks. */
function count(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

function steps(kind: FlowKind, a: Account): AgentStep[] {
  const { stats, champion, risks, signals, dealChanges } = a.intel;

  if (kind === "signal-scan") {
    return [
      {
        title: `Scanning news and posts about ${a.name}`,
        doneTitle: "Scanned news and posts",
        durationMs: 2600,
        tools: [{ kind: "news", label: "Reading recent coverage", doneLabel: count(stats.articles, "source") + " checked" }],
      },
      {
        title: `Checking hiring and people moves at ${a.name}`,
        doneTitle: "Checked hiring and people moves",
        durationMs: 3000,
        tools: [
          { kind: "jobs", label: "Reading job postings", doneLabel: count(stats.roles, "open role") },
          { kind: "web", label: "Watching LinkedIn for role changes", doneLabel: "Contacts checked" },
        ],
      },
      {
        title: "Mapping signals to your open opportunity",
        doneTitle: "Mapped signals to your opportunity",
        durationMs: 2400,
        tools: [{ kind: "rox", label: `Matching against ${a.deal.name}`, doneLabel: count(signals.length, "relevant signal") }],
      },
    ];
  }

  if (kind === "follow-up") {
    return [
      {
        title: `Reading your last conversations with ${champion.name}`,
        doneTitle: `Read your last conversations with ${champion.first}`,
        durationMs: 2600,
        tools: [
          { kind: "call", label: "Reviewing the last Gong call", doneLabel: "1 call reviewed" },
          { kind: "email", label: `Reading ${stats.threads} threads`, doneLabel: count(stats.activeThreads, "thread") + " with open items" },
        ],
      },
      {
        title: "Checking open objections and promised follow-ups",
        doneTitle: "Checked open objections and promises",
        durationMs: 2600,
        tools: [{ kind: "crm", label: "Reading next steps in Salesforce", doneLabel: count(dealChanges.length, "open item") }],
      },
      {
        title: "Drafting a reply in your voice",
        doneTitle: "Drafted a reply in your voice",
        durationMs: 2800,
        tools: [{ kind: "rox", label: "Matching tone to your sent mail", doneLabel: "Draft ready" }],
      },
    ];
  }

  return [
    {
      title: `Reading the ${a.name} opportunity in Salesforce`,
      doneTitle: "Read the Salesforce opportunity",
      durationMs: 2600,
      tools: [{ kind: "crm", label: "Diffing fields since Monday", doneLabel: count(stats.fieldChanges, "field change") }],
    },
    {
      title: `Scanning email and calls with ${a.name}`,
      doneTitle: "Scanned email and call activity",
      durationMs: 3200,
      tools: [
        { kind: "email", label: `Reading ${stats.threads} threads`, doneLabel: `${stats.activeThreads} with new activity` },
        { kind: "call", label: "Reviewing Gong calls", doneLabel: "1 call reviewed" },
      ],
    },
    {
      title: `Searching the web for public signals on ${a.name}`,
      doneTitle: "Searched public signals",
      durationMs: 2800,
      tools: [
        { kind: "news", label: "Scanning news and posts", doneLabel: count(stats.articles, "source") + " checked" },
        { kind: "jobs", label: "Checking job postings", doneLabel: count(stats.roles, "open role") },
      ],
    },
    {
      title: "Weighing what changed against your close plan",
      doneTitle: "Weighed changes against your close plan",
      durationMs: 2400,
      tools: [{ kind: "rox", label: "Comparing to similar won deals", doneLabel: count(risks.length, "risk") + " flagged" }],
    },
  ];
}

function sections(kind: FlowKind, a: Account): BriefSection[] {
  const { dealChanges, signals, risks } = a.intel;
  if (kind === "signal-scan") {
    return [
      { id: "signals", title: "Signals", findings: signals },
      { id: "impact", title: "What it means for the deal", findings: risks },
    ];
  }
  if (kind === "follow-up") {
    return [{ id: "open", title: "Open items the draft addresses", findings: dealChanges }];
  }
  return [
    { id: "deal", title: "Deal changes", findings: dealChanges },
    { id: "signals", title: "Signals", findings: signals },
    { id: "risks", title: "Risks", findings: risks },
  ];
}

function brief(kind: FlowKind, a: Account): AgentBrief {
  const secs = sections(kind, a);

  // Number sources in the order they're first cited, like footnotes.
  const order: string[] = [];
  for (const s of secs)
    for (const f of s.findings)
      for (const id of f.sources) if (!order.includes(id)) order.push(id);

  const cited: CitedSource[] = order.flatMap((id, i) => {
    const src = a.intel.sources.find((s) => s.id === id);
    return src ? [{ ...src, n: i + 1 }] : [];
  });

  const tldr =
    kind === "signal-scan"
      ? a.intel.tldr.scan
      : kind === "follow-up"
        ? a.intel.tldr.followUp
        : a.intel.tldr.brief;

  return {
    tldr,
    sections: secs,
    nextSteps: a.intel.nextSteps,
    sources: cited,
    email: a.intel.email,
    emailOpenByDefault: kind === "follow-up",
  };
}

export function buildFlow(kind: FlowKind, account: Account): AgentFlowConfig {
  return {
    kind,
    title: WORKFLOWS[kind].title,
    steps: steps(kind, account),
    brief: brief(kind, account),
  };
}

export function estimateSeconds(kind: FlowKind, account: Account) {
  const ms = steps(kind, account).reduce((t, s) => t + s.durationMs, 0);
  return Math.round(ms / 1000);
}
