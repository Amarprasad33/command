import type { ComponentType, SVGProps } from "react";
import { Notion, OpenAI, Polar, Stripe } from "@/components/icons";
import type {
  EmailDraft,
  Finding,
  NextStep,
  Source,
  Tone,
} from "@/components/agent/agent-flow.types";

/*
 * Demo workspace data. People, deals and events are fictional; company
 * names are only used as recognizable accounts in a seller's book.
 */

export type AccountId = "stripe" | "notion" | "openai" | "polar";

export type AccountIntel = {
  champion: { name: string; first: string; role: string };
  dealChanges: Finding[];
  signals: Finding[];
  risks: Finding[];
  nextSteps: NextStep[];
  sources: Source[];
  tldr: { brief: string; scan: string; followUp: string };
  email: EmailDraft;
  /** The one line this account contributes to the home digest. */
  digest: { kind: "Deal" | "Signal" | "Risk"; tone: Tone; text: string; when: string };
  stats: {
    fieldChanges: number;
    threads: number;
    activeThreads: number;
    articles: number;
    roles: number;
  };
};

export type Account = {
  id: AccountId;
  name: string;
  domain: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  deal: { name: string; stage: string; amount: string; close: string };
  health: { label: string; tone: Tone };
  newSignals: number;
  intel: AccountIntel;
};

export const ACCOUNTS: Account[] = [
  {
    id: "stripe",
    name: "Stripe",
    domain: "stripe.com",
    icon: Stripe,
    deal: {
      name: "Revenue intelligence rollout",
      stage: "Negotiation",
      amount: "$480K ARR",
      close: "Jan 31",
    },
    health: { label: "Slipping", tone: "negative" },
    newSignals: 3,
    intel: {
      champion: { name: "Priya Raman", first: "Priya", role: "Head of Revenue Operations" },
      sources: [
        { id: "s-crm", kind: "crm", title: "Opportunity history: close date and stage", publisher: "Salesforce", when: "Tue" },
        { id: "s-dpa", kind: "email", title: "RE: DPA redlines (round 2)", publisher: "Gmail", when: "Tue" },
        { id: "s-opens", kind: "email", title: "Pricing proposal: opens and forwards", publisher: "Email tracking", when: "Mon–Wed" },
        { id: "s-soc2", kind: "email", title: "Security review: SOC 2 Type II request", publisher: "Gmail", when: "Yesterday" },
        { id: "s-call", kind: "call", title: "Pricing call with Priya Raman", publisher: "Gong", when: "Dec 11" },
        { id: "s-jobs", kind: "jobs", title: "Revenue Operations openings", publisher: "LinkedIn Jobs", when: "Last 30 days" },
        { id: "s-jobs2", kind: "jobs", title: "Sales Systems Lead posting", publisher: "Careers page", when: "Dec 9" },
      ],
      dealChanges: [
        {
          id: "s-dc1",
          tone: "negative",
          title: "Close date slipped from Dec 20 to Jan 31",
          detail: "Legal opened a second redline round on the DPA, and procurement moved the date the same day.",
          when: "Tue",
          sources: ["s-crm", "s-dpa"],
        },
        {
          id: "s-dc2",
          tone: "positive",
          title: "Priya pulled in the economic buyer",
          detail: "She opened the pricing proposal 4 times since Monday and forwarded it to Marcus Lee, VP Sales.",
          when: "Wed",
          sources: ["s-opens"],
        },
        {
          id: "s-dc3",
          tone: "neutral",
          title: "Security joined the evaluation",
          detail: "Dana Ortiz from Security Engineering asked for your SOC 2 Type II report.",
          when: "Yesterday",
          sources: ["s-soc2"],
        },
      ],
      signals: [
        {
          id: "s-sg1",
          tone: "positive",
          title: "RevOps is hiring fast",
          detail: "14 Revenue Operations roles posted in 30 days. The team your platform serves is growing roughly 30%.",
          when: "30d",
          sources: ["s-jobs"],
        },
        {
          id: "s-sg2",
          tone: "neutral",
          title: "A new role is chartered to cut sales tools",
          detail: "The Sales Systems Lead posting lists “reduce point solutions” as a first-90-day goal, which lines up with your consolidation pitch.",
          when: "Dec 9",
          sources: ["s-jobs2"],
        },
      ],
      risks: [
        {
          id: "s-r1",
          tone: "negative",
          title: "Holiday procurement freeze",
          detail: "Procurement stops onboarding new vendors Dec 20 – Jan 6. Missing that window likely pushes signature into February.",
          when: "Dec 11",
          sources: ["s-call"],
        },
        {
          id: "s-r2",
          tone: "negative",
          title: "A competitor is in a parallel trial",
          detail: "Priya mentioned it on your last call. Price was the stated differentiator, not product.",
          when: "Dec 11",
          sources: ["s-call"],
        },
      ],
      nextSteps: [
        { id: "s-n1", text: "Send the SOC 2 report and round-two DPA redlines to Dana Ortiz", due: "Today" },
        { id: "s-n2", text: "Book a 20-minute legal sync with Priya before Dec 19", due: "Wed" },
        { id: "s-n3", text: "Send Marcus Lee a one-page total-cost comparison", due: "Fri" },
      ],
      tldr: {
        brief:
          "Close slipped to Jan 31 after legal opened a second redline round, but Priya is more engaged than ever and has pulled in Marcus Lee. Clear security and legal before the Dec 20 procurement freeze or this likely slides to February.",
        scan:
          "Stripe’s RevOps team is growing fast and a new Sales Systems role is chartered to cut point solutions. Both strengthen your consolidation story. The real risk is timing, not intent.",
        followUp:
          "Priya is waiting on two things from you: the SOC 2 report and a path through round-two redlines. This draft sends both and asks for a legal sync before the freeze.",
      },
      email: {
        to: "Priya Raman",
        subject: "SOC 2 + DPA redlines, and a quick legal sync?",
        body: `Hi Priya,

Thanks for looping in Marcus. Glad the proposal is getting traction.

Two things to keep us moving before procurement's Dec 20 freeze:

1. SOC 2 Type II report, attached for Dana's security review.
2. DPA round two. Our counsel has turned the redlines; the only open item is data residency, and we can accept your language.

Could we grab 20 minutes with your legal team before Dec 19 to close it out? Happy to work around their calendar.

Best,
Yuma`,
      },
      digest: {
        kind: "Deal",
        tone: "negative",
        text: "Close date slipped to Jan 31 after a second legal redline round",
        when: "2h ago",
      },
      stats: { fieldChanges: 3, threads: 12, activeThreads: 4, articles: 9, roles: 14 },
    },
  },
  {
    id: "notion",
    name: "Notion",
    domain: "notion.so",
    icon: Notion,
    deal: {
      name: "Pipeline analytics pilot",
      stage: "Discovery",
      amount: "$210K ARR",
      close: "Mar 14",
    },
    health: { label: "At risk", tone: "negative" },
    newSignals: 2,
    intel: {
      champion: { name: "Sam Okafor", first: "Sam", role: "Head of Sales Operations" },
      sources: [
        { id: "n-li", kind: "web", title: "Sam Okafor: role change", publisher: "LinkedIn", when: "Mon" },
        { id: "n-crm", kind: "crm", title: "Opportunity contacts and activity", publisher: "Salesforce", when: "Mon" },
        { id: "n-email", kind: "email", title: "Pilot success criteria", publisher: "Gmail", when: "Dec 4" },
        { id: "n-call", kind: "call", title: "Discovery call with Sam Okafor and Lena Fischer", publisher: "Gong", when: "Nov 28" },
        { id: "n-jobs", kind: "jobs", title: "Head of Sales Operations posting", publisher: "LinkedIn Jobs", when: "This week" },
      ],
      dealChanges: [
        {
          id: "n-dc1",
          tone: "negative",
          title: "Your champion changed roles",
          detail: "Sam Okafor moved from Head of Sales Ops to an advisory role on Monday. He still owns the pilot in Salesforce.",
          when: "Mon",
          sources: ["n-li", "n-crm"],
        },
        {
          id: "n-dc2",
          tone: "neutral",
          title: "No reply on success criteria for 13 days",
          detail: "Your Dec 4 email proposing pilot metrics hasn’t been answered.",
          when: "Dec 4",
          sources: ["n-email"],
        },
      ],
      signals: [
        {
          id: "n-sg1",
          tone: "positive",
          title: "Lena Fischer is the likely new owner",
          detail: "She ran the analytics part of your discovery call and asked the most detailed forecasting questions.",
          when: "Nov 28",
          sources: ["n-call"],
        },
        {
          id: "n-sg2",
          tone: "neutral",
          title: "Sales Ops is backfilling Sam’s seat",
          detail: "A Head of Sales Operations role went up this week, so a new decision-maker arrives in Q1.",
          when: "This week",
          sources: ["n-jobs"],
        },
      ],
      risks: [
        {
          id: "n-r1",
          tone: "negative",
          title: "The pilot has no active owner",
          detail: "Until someone replaces Sam as champion, the pilot can stall without anyone ever saying no.",
          when: "Now",
          sources: ["n-crm", "n-li"],
        },
      ],
      nextSteps: [
        { id: "n-n1", text: "Congratulate Sam and ask who should own the pilot now", due: "Today" },
        { id: "n-n2", text: "Send Lena a two-slide recap of the forecasting demo", due: "Wed" },
        { id: "n-n3", text: "Re-propose success criteria with a Jan 10 kickoff", due: "Fri" },
      ],
      tldr: {
        brief:
          "Your champion Sam Okafor moved into an advisory role on Monday, and the pilot now has no active owner. Lena Fischer is the natural successor. Re-anchor the deal on her before the holidays.",
        scan:
          "Notion is backfilling Sam’s Sales Ops seat, which means a new decision-maker in Q1. Get to Lena now so the pilot isn’t re-litigated by whoever is hired.",
        followUp:
          "Sam’s role change is the moment to ask for a handoff. This draft congratulates him, asks for an intro to Lena, and re-proposes the pilot kickoff.",
      },
      email: {
        to: "Sam Okafor",
        subject: "Congrats on the new role, and a quick handoff question",
        body: `Hi Sam,

Saw the news. Congratulations on the advisory role.

As you transition, who should own the pipeline analytics pilot day to day? Lena seemed closest to the forecasting use case on our last call. If she's the right person, would you mind a quick intro?

I'd still love to kick off on Jan 10 with the success criteria we discussed.

Thanks for championing this,
Yuma`,
      },
      digest: {
        kind: "Risk",
        tone: "negative",
        text: "Champion Sam Okafor moved to an advisory role",
        when: "Mon",
      },
      stats: { fieldChanges: 1, threads: 6, activeThreads: 1, articles: 5, roles: 3 },
    },
  },
  {
    id: "openai",
    name: "OpenAI",
    domain: "openai.com",
    icon: OpenAI,
    deal: {
      name: "Enterprise seats expansion",
      stage: "Proposal",
      amount: "$1.2M ARR",
      close: "Feb 28",
    },
    health: { label: "On track", tone: "positive" },
    newSignals: 4,
    intel: {
      champion: { name: "Jordan Blake", first: "Jordan", role: "Director of Sales Strategy" },
      sources: [
        { id: "o-opens", kind: "email", title: "Proposal v3: views and forwards", publisher: "Email tracking", when: "Mon–Wed" },
        { id: "o-crm", kind: "crm", title: "Opportunity history: amount and scope", publisher: "Salesforce", when: "Tue" },
        { id: "o-email", kind: "email", title: "RE: Seat count for EMEA", publisher: "Gmail", when: "Yesterday" },
        { id: "o-call", kind: "call", title: "Proposal review with Jordan Blake", publisher: "Gong", when: "Dec 12" },
        { id: "o-jobs", kind: "jobs", title: "Account Executive openings", publisher: "LinkedIn Jobs", when: "Last 30 days" },
      ],
      dealChanges: [
        {
          id: "o-dc1",
          tone: "positive",
          title: "Proposal viewed 6 times by 3 people",
          detail: "Jordan forwarded v3 to Finance and Procurement on Tuesday, adding two new viewers.",
          when: "Tue",
          sources: ["o-opens"],
        },
        {
          id: "o-dc2",
          tone: "positive",
          title: "Amount grew from $900K to $1.2M",
          detail: "Seat count went up after EMEA was added to scope.",
          when: "Tue",
          sources: ["o-crm", "o-email"],
        },
      ],
      signals: [
        {
          id: "o-sg1",
          tone: "positive",
          title: "The sales team is scaling in EMEA",
          detail: "38 Account Executive roles opened in 30 days, most in EMEA, matching the new seats in your proposal.",
          when: "30d",
          sources: ["o-jobs"],
        },
      ],
      risks: [
        {
          id: "o-r1",
          tone: "neutral",
          title: "Finance will ask about ramp pricing",
          detail: "Jordan said on the call that Finance prefers a 6-month ramp for anything over 500 seats.",
          when: "Dec 12",
          sources: ["o-call"],
        },
      ],
      nextSteps: [
        { id: "o-n1", text: "Send Finance a ramp-pricing option for 500+ seats", due: "Today" },
        { id: "o-n2", text: "Confirm the EMEA seat count with Jordan in writing", due: "Wed" },
        { id: "o-n3", text: "Schedule the security review for early January", due: "Fri" },
      ],
      tldr: {
        brief:
          "Momentum is strong. The proposal reached Finance and Procurement and the deal grew to $1.2M with EMEA in scope. Get ahead of Finance’s ramp-pricing question this week.",
        scan:
          "OpenAI’s sales hiring is weighted heavily to EMEA, which backs up the expanded seat count. No negative signals this week.",
        followUp:
          "Finance is now reading your proposal. This draft gives Jordan a ramp-pricing option to forward before they ask.",
      },
      email: {
        to: "Jordan Blake",
        subject: "Ramp option for the 500+ seat tier",
        body: `Hi Jordan,

Thanks for sharing v3 with Finance and Procurement.

Ahead of their review, here's the ramp option you mentioned: 50% of seats in months 1–3, 75% in months 4–6, and the full count from month 7. Total contract value stays the same.

Can you confirm the EMEA seat count when you get a chance? I'll update the order form the same day.

Best,
Yuma`,
      },
      digest: {
        kind: "Deal",
        tone: "positive",
        text: "Proposal reached Finance, and the deal grew to $1.2M",
        when: "Yesterday",
      },
      stats: { fieldChanges: 2, threads: 9, activeThreads: 3, articles: 7, roles: 38 },
    },
  },
  {
    id: "polar",
    name: "Polar",
    domain: "polar.sh",
    icon: Polar,
    deal: {
      name: "Starter plan",
      stage: "Prospecting",
      amount: "$36K ARR",
      close: "Apr 30",
    },
    health: { label: "Warming", tone: "positive" },
    newSignals: 1,
    intel: {
      champion: { name: "Alex Moreau", first: "Alex", role: "Co-founder" },
      sources: [
        { id: "p-web", kind: "web", title: "Pricing and integrations page visits", publisher: "Rox web intent", when: "This week" },
        { id: "p-jobs", kind: "jobs", title: "First Account Executive postings", publisher: "Careers page", when: "Last 30 days" },
        { id: "p-email", kind: "email", title: "Sequence: founder-led sales, step 2", publisher: "Outreach", when: "Dec 10" },
        { id: "p-crm", kind: "crm", title: "Lead record and meetings", publisher: "Salesforce", when: "Mon" },
      ],
      dealChanges: [
        {
          id: "p-dc1",
          tone: "positive",
          title: "Pricing page visited 5 times",
          detail: "Three people from Polar viewed pricing and the Salesforce integration page this week.",
          when: "This week",
          sources: ["p-web"],
        },
      ],
      signals: [
        {
          id: "p-sg1",
          tone: "positive",
          title: "Their first sales hires are posted",
          detail: "Polar posted its first two Account Executive roles. Founder-led sales is handing off.",
          when: "30d",
          sources: ["p-jobs"],
        },
        {
          id: "p-sg2",
          tone: "neutral",
          title: "Opened your sequence, no reply",
          detail: "Alex opened step 2 of your founder-led sales sequence twice.",
          when: "Dec 10",
          sources: ["p-email"],
        },
      ],
      risks: [
        {
          id: "p-r1",
          tone: "neutral",
          title: "No meeting booked yet",
          detail: "Intent is clear, but there’s no conversation on the calendar.",
          when: "Now",
          sources: ["p-crm"],
        },
      ],
      nextSteps: [
        { id: "p-n1", text: "Send Alex a note tied to their first AE hires", due: "Today" },
        { id: "p-n2", text: "Offer a 15-minute setup walkthrough", due: "Wed" },
        { id: "p-n3", text: "Add Polar to your Q1 new-logo list", due: "Fri" },
      ],
      tldr: {
        brief:
          "Polar is warming up. Pricing-page visits and their first AE job posts point to a buying window in Q1. Reach out now while founder-led sales is handing off.",
        scan:
          "Polar posted its first sales roles, the classic moment a startup buys its first revenue tooling.",
        followUp:
          "Alex has opened your sequence but hasn’t replied. This draft ties your outreach to the AE hires they just posted.",
      },
      email: {
        to: "Alex Moreau",
        subject: "Your first AEs, and a running start",
        body: `Hi Alex,

Saw Polar just posted its first Account Executive roles. Congrats on moving past founder-led sales.

The teams we work with set up account research and pipeline hygiene before their first AEs start, so reps ramp on clean data from day one.

Worth a 15-minute walkthrough next week?

Best,
Yuma`,
      },
      digest: {
        kind: "Signal",
        tone: "positive",
        text: "Visited pricing 5 times and posted its first AE roles",
        when: "This week",
      },
      stats: { fieldChanges: 1, threads: 3, activeThreads: 1, articles: 4, roles: 2 },
    },
  },
];

export function getAccount(id: AccountId): Account {
  return ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0];
}

/** "Brief me on notion" → Notion. Whole-word, case-insensitive. */
export function findAccountInText(text: string): Account | undefined {
  return ACCOUNTS.find((a) => new RegExp(`\\b${a.name}\\b`, "i").test(text));
}
