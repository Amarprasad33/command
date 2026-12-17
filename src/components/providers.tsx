"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { ChatProvider } from "./chat-context";
import { TooltipProvider } from "./ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={300}>
        <ChatProvider>{children}</ChatProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
