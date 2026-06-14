import { useCallback, useRef, useState } from "react";

/**
 * A hook that provides touch handlers for swipe-based sub-tab navigation
 * with real-time visual drag feedback and velocity detection.
 *
 * Features:
 *  - Real-time `translateX` during drag (visual feedback)
 *  - Velocity-based detection — fast flicks switch tabs even under threshold
 *  - Dampened resistance when dragging beyond the max limit
 *  - Smooth snap-back animation on release if threshold isn't met
 *  - Slide-in animations when tabs change
 *
 * Standard pager convention:
 *   Swipe left  (dx < 0) → next (right) tab,  animates in from right
 *   Swipe right (dx > 0) → prev (left)  tab,  animates in from left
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
  const touchStartY = useRef<number | null>(null);
  const velocityHistory = useRef<{ x: number; t: number }[]>([]);

  const [isDragging, setIsDragging] = useState(false);
  const [translateX, setTranslateX] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [animClass, setAnimClass] = useState("");

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    velocityHistory.current = [{ x: e.touches[0].clientX, t: performance.now() }];
    setIsDragging(true);
    setTranslateX(0);
  }, []);

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartX.current === null) return;

      const dx = e.touches[0].clientX - touchStartX.current;
      const dy = e.touches[0].clientY - (touchStartY.current ?? 0);

      // If vertical scroll is dominant, don't show horizontal drag
      if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dy) > 10) {
        setTranslateX(0);
        return;
      }

      // Track velocity (keep last ~5 points)
      const hist = velocityHistory.current;
      hist.push({ x: e.touches[0].clientX, t: performance.now() });
      if (hist.length > 5) hist.shift();

      // Apply dampened resistance beyond max drag
      const maxDrag = window.innerWidth * 0.35;
      const absDx = Math.abs(dx);
      let dampedDx = dx;
      if (absDx > maxDrag) {
        dampedDx = Math.sign(dx) * (maxDrag + (absDx - maxDrag) * 0.25);
      }

      setTranslateX(dampedDx);
    },
    [],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartX.current === null) return;

      setIsDragging(false);

      const dx = e.changedTouches[0].clientX - touchStartX.current;

      // Calculate velocity from the tracking history (px/ms)
      const hist = velocityHistory.current;
      let velocity = 0;
      if (hist.length >= 2) {
        const first = hist[0];
        const last = hist[hist.length - 1];
        const dt = last.t - first.t;
        if (dt > 0) {
          velocity = (last.x - first.x) / dt; // positive = rightward swipe
        }
      }

      touchStartX.current = null;
      touchStartY.current = null;
      velocityHistory.current = [];

      const absDx = Math.abs(dx);
      const fastSwipe = Math.abs(velocity) > 0.4; // >400 px/s
      const meetsThreshold = absDx >= threshold;

      // Decide: change tab or snap back
      if (!fastSwipe && !meetsThreshold) {
        // Snap back — the CSS transition on translateX will animate this smoothly
        setTranslateX(0);
        return;
      }

      const idx = tabs.indexOf(activeTab);
      if (idx === -1) {
        setTranslateX(0);
        return;
      }

      const goingNext = dx < 0 || (fastSwipe && velocity < 0);
      const goingPrev = dx > 0 || (fastSwipe && velocity > 0);

      if (goingNext && idx < tabs.length - 1) {
        setAnimClass("slide-in-right");
        setAnimKey((k) => k + 1);
        onTabChange(tabs[idx + 1]);
        setTranslateX(0);
      } else if (goingPrev && idx > 0) {
        setAnimClass("slide-in-left");
        setAnimKey((k) => k + 1);
        onTabChange(tabs[idx - 1]);
        setTranslateX(0);
      } else {
        // At boundary — snap back
        setTranslateX(0);
      }
    },
    [tabs, activeTab, onTabChange, threshold],
  );

  const onTouchCancel = useCallback(() => {
    touchStartX.current = null;
    touchStartY.current = null;
    velocityHistory.current = [];
    setIsDragging(false);
    setTranslateX(0);
  }, []);

  const clearAnim = useCallback(() => setAnimClass(""), []);

  return {
    /** Spread these onto the scroll container to capture touch events */
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel },
    /** A key that changes on each tab switch — use as React key to remount content */
    animKey,
    /** CSS animation class for slide-in on tab change */
    animClass,
    /** Call onAnimationEnd to clear the animation class */
    clearAnim,
    /** Current horizontal drag offset in px (0 when not dragging) */
    translateX,
    /** Whether the user is currently dragging */
    isDragging,
  };
}
