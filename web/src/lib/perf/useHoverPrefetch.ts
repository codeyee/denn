
import { useCallback, useEffect, useRef } from "react";

const HOVER_INTENT_DELAY_MS = 200;

interface HoverPrefetchHandlers {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onTouchStart: () => void;
}

/**
 * Debounced hover-intent hook.
 *
 * Returns spread-ready handlers (`{...handlers}`) that fire `prefetch`
 * once the pointer dwells 200 ms on the element. Also
 * triggers on focus/touchstart so keyboard and touch users benefit.
 *
 * The hook owns its timer cleanup so unmounting mid-hover is safe.
 */
export function useHoverPrefetch(
  prefetch: () => void,
): HoverPrefetchHandlers {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedRef = useRef(false);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (firedRef.current || timerRef.current !== null) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      firedRef.current = true;
      prefetch();
    }, HOVER_INTENT_DELAY_MS);
  }, [prefetch]);

  // immediate trigger for keyboard / touch users where 200 ms hover
  // doesn't really apply
  const startImmediate = useCallback(() => {
    if (firedRef.current) return;
    clear();
    firedRef.current = true;
    prefetch();
  }, [clear, prefetch]);

  useEffect(() => clear, [clear]);

  return {
    onMouseEnter: start,
    onMouseLeave: clear,
    onFocus: startImmediate,
    onBlur: clear,
    onTouchStart: startImmediate,
  };
}
