# Command — a concept for Rox

Command is an account-aware agent for sellers. It reads your CRM, inbox and calls, tells you what moved in your book, and hands you a sourced brief with the next move ready to send.

It started as a frontend take-home for Rox and has been reworked into a product concept. All people, deals and events in the demo workspace are fictional.

## What it does

- **Proactive home** — opens on what changed across your book since Monday, not an empty prompt. One tap briefs you on any account.
- **Account-first context** — the account you're working on is always in the header (stage, amount, close date, health). Switch it from the sidebar, the composer, `@` in the prompt, or ⌘K.
- **Three workflows** — Weekly brief, Signal scan and Draft follow-up, each built from the selected account's data. Free-text prompts are routed to the closest one, and naming an account in the prompt ("brief me on Notion") switches to it.
- **An honest run trace** — steps narrate what the agent reads, tool chips turn into results ("4 threads with new activity"), and elapsed time is real. Stop works (button or Esc). When the run finishes, the trace collapses into "Ran 4 steps · 11s · 7 sources" instead of disappearing.
- **A brief you can act on** — summary first, then findings grouped as deal changes, signals and risks. Every finding is cited; hover a number to preview the source, click to jump to it. Next steps are a working checklist, and the draft email copies or opens in your mail app.
- **Command palette** — ⌘K searches accounts, workflows and saved prompts, or asks Command directly.

## Design system

One gold accent, four surface levels, four text levels, and two semantic tones (positive / negative) used only on findings. All tokens live in `src/app/globals.css` and the shadcn / Base UI primitives map onto the same scale. Motion respects `prefers-reduced-motion`.

## Tech stack

| Layer     | Tech                             |
| --------- | -------------------------------- |
| Framework | Next.js 16 (App Router)          |
| Language  | TypeScript                       |
| Styling   | Tailwind CSS v4                  |
| Animation | Motion                           |
| UI        | Base UI primitives               |
| Icons     | Lucide React + brand SVGs        |

## Project structure

```
src/
├── app/                     # Layout, page, design tokens (globals.css)
├── components/
│   ├── agent/
│   │   ├── flows.ts         # Workflows: steps + brief assembled per account
│   │   ├── use-agent-flow.ts# Run engine: step timing, stop, elapsed time
│   │   ├── agent-run.tsx    # One run: header, trace, stopped state, brief
│   │   ├── agent-step.tsx   # Timeline step (active / done / stopped)
│   │   ├── agent-brief.tsx  # Summary, cited findings, next steps, actions, sources
│   │   └── citation.tsx     # Footnote marker with source preview
│   ├── data/accounts.ts     # Demo workspace: accounts, deals, intel, sources
│   ├── ui/                  # Primitives (sidebar, dropdown, tooltip, …)
│   ├── account-header.tsx   # Always-visible account context
│   ├── app-sidebar.tsx      # Nav, your book, recents
│   ├── chat-context.tsx     # Selected account, runs, saved prompts, recents
│   ├── command-input.tsx    # Composer with @ account switching and stop
│   ├── command-palette.tsx  # ⌘K
│   ├── home.tsx             # Proactive digest + workflows
│   └── workspace.tsx        # Header, thread / home, composer
└── hooks/                   # use-mobile, use-stick-to-bottom
```

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
