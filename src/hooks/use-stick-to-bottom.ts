import { useEffect, useRef } from "react";

/**
 * Follow new content while `active` (an agent is running), unless the user
 * scrolls up to read, in which case we stop following until they come back
 * to the bottom. Watches content size, so steps appended mid-run are covered,
 * not just new messages.
 */
export function useStickToBottom(active: boolean) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const activeRef = useRef(active);
  const lastTop = useRef(0);

  useEffect(() => {
    activeRef.current = active;
    const el = scrollRef.current;
    if (active && el) {
      stick.current = true;
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [active]);

  useEffect(() => {
    const el = scrollRef.current;
    const content = contentRef.current;
    if (!el || !content) return;

    const onScroll = () => {
      const top = el.scrollTop;
      const fromBottom = el.scrollHeight - top - el.clientHeight;
      if (top < lastTop.current - 4) stick.current = false;
      else if (fromBottom < 32) stick.current = true;
      lastTop.current = top;
    };

    const ro = new ResizeObserver(() => {
      if (activeRef.current && stick.current) {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      }
    });

    el.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(content);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  return { scrollRef, contentRef };
}
