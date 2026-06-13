import { useCallback, useRef, useState } from "react";

/**
 * A hook that provides onTouchStart/onTouchEnd handlers for swipe-based
 * sub-tab navigation, plus an animKey and animClass for slide animations.
 *
 * Direction logic:
 *   Swipe left  (dx < 0) → previous tab, animates in from left  (slide-in-left)
 *   Swipe right (dx > 0) → next tab,     animates in from right (slide-in-right)
 */
export function useSwipeSubTabs<T extends string>({
  tabs,
  activeTab,
  onTabChange,
  threshold = 50,
}: {
  /** Ordered list of all valid tab IDs */
  tabs: readonly T[];
  /** Currently active tab */
  activeTab: T;
  /** Callback to change the active tab */
  onTabChange: (tab: T) => void;
  /** Minimum swipe distance in px to trigger a change (default 50) */
  threshold?: number;
}) {
  const touchStartX = useRef<number | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const [animClass, setAnimClass] = useState("");

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartX.current === null) return;

      const dx = e.changedTouches[0].clientX - touchStartX.current;
      touchStartX.current = null;

      if (Math.abs(dx) < threshold) return;

      const idx = tabs.indexOf(activeTab);
      if (idx === -1) return;

      if (dx < 0) {
        // Swipe left → previous tab, content slides in from the left
        if (idx > 0) {
          setAnimClass("slide-in-left");
          setAnimKey((k) => k + 1);
          onTabChange(tabs[idx - 1]);
        }
      } else {
        // Swipe right → next tab, content slides in from the right
        if (idx < tabs.length - 1) {
          setAnimClass("slide-in-right");
          setAnimKey((k) => k + 1);
          onTabChange(tabs[idx + 1]);
        }
      }
    },
    [tabs, activeTab, onTabChange, threshold],
  );

  const onTouchCancel = useCallback(() => {
    touchStartX.current = null;
  }, []);

  const clearAnim = useCallback(() => setAnimClass(""), []);

  return { onTouchStart, onTouchEnd, onTouchCancel, animClass, animKey, clearAnim };
}
