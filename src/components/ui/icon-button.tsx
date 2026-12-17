"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/** Quiet icon-only button. The label doubles as aria-label and tooltip. */
export function IconButton({
  label,
  className,
  children,
  side = "top",
  ...props
}: ComponentProps<"button"> & { label: string; side?: "top" | "bottom" }) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label}
        className={cn(
          "grid size-7 place-items-center rounded-md text-fg-3 transition-[color,background-color,scale] duration-150 hover:bg-surface-2 hover:text-fg active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4",
          className,
        )}
        {...props}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}
