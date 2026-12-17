import { cn } from "@/lib/utils";
import type { Account } from "./data/accounts";

/**
 * `plate` sits the mark on a small tile so mixed logo styles (Stripe's filled
 * square, monochrome glyphs) read as one family in lists.
 */
export function AccountLogo({
  account,
  plate = false,
  className,
}: {
  account: Account;
  plate?: boolean;
  className?: string;
}) {
  const Icon = account.icon;
  if (!plate) return <Icon aria-hidden className={cn("size-4 shrink-0", className)} />;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 ring-1 ring-line",
        className,
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

const TONE_DOT = {
  positive: "bg-positive",
  negative: "bg-negative",
  neutral: "bg-fg-3",
} as const;

export function ToneDot({
  tone,
  className,
}: {
  tone: keyof typeof TONE_DOT;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-1.5 shrink-0 rounded-full", TONE_DOT[tone], className)}
    />
  );
}
