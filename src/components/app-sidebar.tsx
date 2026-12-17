"use client";

import { Bookmark, Search, SquarePen } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { RoxLockup_sm } from "./icons";
import { useChatContext } from "./chat-context";
import { ACCOUNTS, getAccount } from "./data/accounts";
import { AccountLogo } from "./account-logo";

const ITEM =
  "h-8 gap-2.5 px-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg data-active:bg-surface-2 data-active:font-normal data-active:text-fg [&_svg]:size-4";

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pb-1 pt-1 text-xs font-medium text-fg-3 group-data-[collapsible=icon]:hidden">
      {children}
    </div>
  );
}

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const {
    account,
    setAccountId,
    resetChat,
    sendMessage,
    savedPrompts,
    recents,
    setPaletteOpen,
    isAgentRunning,
  } = useChatContext();

  const collapsed = state === "collapsed" && !isMobile;
  const closeOnMobile = () => isMobile && setOpenMobile(false);

  return (
    <Sidebar collapsible="icon" className="border-r border-line">
      <SidebarHeader className="px-2 pb-1 pt-3">
        <div
          className={cn(
            "flex items-center",
            collapsed ? "flex-col gap-3" : "justify-between pl-2",
          )}
        >
          <button
            type="button"
            onClick={() => {
              resetChat();
              closeOnMobile();
            }}
            aria-label="Command home"
            className="rounded-md"
          >
            <RoxLockup_sm className={cn("h-5 w-9", collapsed && "h-4 w-7")} />
          </button>
          <SidebarTrigger className="text-fg-3 hover:text-fg" />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        <SidebarGroup className="px-2 py-2">
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="New command"
                  className={ITEM}
                  onClick={() => {
                    resetChat();
                    closeOnMobile();
                  }}
                >
                  <SquarePen />
                  <span>New command</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Search  ⌘K"
                  className={ITEM}
                  onClick={() => {
                    closeOnMobile();
                    setPaletteOpen(true);
                  }}
                >
                  <Search />
                  <span className="flex-1">Search</span>
                  <kbd className="font-sans text-[11px] text-fg-4 group-data-[collapsible=icon]:hidden">
                    ⌘K
                  </kbd>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<SidebarMenuButton tooltip="Saved prompts" className={ITEM} />}
                  >
                    <Bookmark />
                    <span>Saved prompts</span>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    side={isMobile ? "bottom" : "right"}
                    align="start"
                    sideOffset={10}
                    className="w-72 rounded-xl border border-line-strong bg-surface-1 p-1 shadow-[0_16px_40px_rgb(0_0_0/0.5)] ring-0"
                  >
                    <div className="px-2.5 pb-1 pt-1.5 text-xs text-fg-3">
                      Runs on {account.name}
                    </div>
                    {savedPrompts.length === 0 && (
                      <div className="px-2.5 py-2 text-sm text-fg-3">
                        Bookmark a prompt in the thread to keep it here.
                      </div>
                    )}
                    {savedPrompts.map((p) => (
                      <DropdownMenuItem
                        key={p}
                        disabled={isAgentRunning}
                        onClick={() => {
                          sendMessage(p);
                          closeOnMobile();
                        }}
                        className="rounded-lg px-2.5 py-2 text-sm text-fg-2 focus:bg-surface-2 focus:text-fg"
                      >
                        <span className="truncate">{p}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="px-2 py-2">
          <GroupLabel>Your book</GroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {ACCOUNTS.map((a) => (
                <SidebarMenuItem key={a.id}>
                  <SidebarMenuButton
                    tooltip={a.name}
                    isActive={a.id === account.id}
                    className={ITEM}
                    onClick={() => {
                      setAccountId(a.id);
                      closeOnMobile();
                    }}
                  >
                    <AccountLogo account={a} />
                    <span className="flex-1">{a.name}</span>
                    {a.newSignals > 0 && (
                      // Quiet: gold is kept for the live run and the next action, not four static counts.
                      <span className="text-[11px] tabular-nums text-fg-3 group-data-[collapsible=icon]:hidden">
                        {a.newSignals} new
                      </span>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && (
          <SidebarGroup className="px-2 py-2">
            <GroupLabel>Recent</GroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {recents.map((r) => {
                  const a = getAccount(r.accountId);
                  return (
                    <SidebarMenuItem key={r.id}>
                      <SidebarMenuButton
                        className={cn(ITEM, "group/recent")}
                        disabled={isAgentRunning}
                        onClick={() => {
                          sendMessage(r.prompt, { accountId: r.accountId, fresh: true });
                          closeOnMobile();
                        }}
                      >
                        <AccountLogo account={a} className="opacity-70" />
                        <span className="flex-1 truncate">{r.prompt}</span>
                        <span className="hidden shrink-0 text-[11px] text-fg-4 group-hover/recent:inline">
                          {r.when}
                        </span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-2">
        <div className={cn("flex items-center gap-2.5 px-1 py-1.5", collapsed && "justify-center px-0")}>
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold-soft text-xs font-medium text-gold">
            Y
          </span>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, transform: "translateX(-15px)", filter: "blur(4px)" }}
                animate={{ opacity: 1, transform: "translateX(0px)", filter: "blur(0px)" }}
                exit={{ opacity: 0, transform: "translateX(-15px)", filter: "blur(4px)" }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                className="min-w-0 leading-tight"
              >
                <div className="text-sm text-fg">Yuma</div>
                <div className="text-xs text-fg-3">Demo workspace</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
