import { useCallback, useRef } from "react";

/**
 * A hook that provides onTouchStart/onTouchEnd handlers for swipe-based
 * sub-tab navigation. Swipe left → next tab, swipe right → previous tab.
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

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartX.current === null) return;

      const dx = e.changedTouches[0].clientX - touchStartX.current;
      touchStartX.current = null;

      if (Math.abs(dx) < threshold) return; // not enough movement

      const idx = tabs.indexOf(activeTab);
      if (idx === -1) return;

      if (dx < 0) {
        // Swipe left → go to left (previous) sub-tab
        if (idx > 0) {
          onTabChange(tabs[idx - 1]);
        }
      } else {
        // Swipe right → go to right (next) sub-tab
        if (idx < tabs.length - 1) {
          onTabChange(tabs[idx + 1]);
        }
      }
    },
    [tabs, activeTab, onTabChange, threshold],
  );

  const onTouchCancel = useCallback(() => {
    touchStartX.current = null;
  }, []);

  return { onTouchStart, onTouchEnd, onTouchCancel };
}
