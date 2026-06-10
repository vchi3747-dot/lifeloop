import { useEffect, useRef } from "react";

/**
 * Hook to handle Android hardware back button for dialogs/overlays.
 *
 * When a dialog opens, it pushes a history entry so the back button knows
 * something is open. When back is pressed (popstate fires), it calls onClose
 * and pushes a replacement entry to prevent the browser from navigating away.
 */
export function useDialogBackHandler(isOpen: boolean, onClose: () => void) {
  const wasOpen = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Push a history state when the dialog first opens
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      try {
        window.history.pushState(null, "");
      } catch {
        // Silently fail if history API is unavailable
      }
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  // Listen for popstate — fires when hardware back button is pressed
  useEffect(() => {
    if (!isOpen) return;

    const handler = () => {
      onCloseRef.current();
      // Push a replacement so the browser doesn't actually navigate away
      // The next back press will pop this replacement entry and navigate normally
      try {
        window.history.pushState(null, "");
      } catch {
        // Silently fail
      }
    };

    window.addEventListener("popstate", handler);
    return () => {
      window.removeEventListener("popstate", handler);
    };
  }, [isOpen]);
}
