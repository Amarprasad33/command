"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { CitedSource } from "./agent-flow.types";
import { SOURCE_ICONS } from "./source-icon";

/** Footnote-style source marker. Hover to preview, click to jump to the source list. */
export function Citation({
  source,
  onJump,
}: {
  source: CitedSource;
  onJump: (id: string) => void;
}) {
  const Icon = SOURCE_ICONS[source.kind];
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={120}
        onClick={() => onJump(source.id)}
        aria-label={`Source ${source.n}: ${source.title}, ${source.publisher}`}
        className="ml-1 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-[5px] bg-surface-2 px-1 align-middle text-[11px] font-medium tabular-nums text-fg-2 transition-colors duration-150 hover:bg-gold-soft hover:text-gold"
      >
        {source.n}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={6} className="z-50">
          <Tooltip.Popup className="w-64 origin-[var(--transform-origin)] rounded-lg border border-line-strong bg-surface-2 px-3 py-2.5 shadow-[0_12px_32px_rgb(0_0_0/0.45)] transition-[opacity,scale] duration-150 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-instant:duration-0">
            <div className="flex items-center gap-1.5 text-[11px] text-fg-3">
              <Icon className="size-3" />
              {source.publisher} · {source.when}
            </div>
            <div className="mt-1 text-[13px] leading-snug text-fg">{source.title}</div>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
