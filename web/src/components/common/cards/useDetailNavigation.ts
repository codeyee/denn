import { useCallback, useState, type MouseEvent } from "react";

export function useDetailNavigation() {
  const [isNavigating, setIsNavigating] = useState(false);
  const handleNavigation = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (isNavigating) {
        event.preventDefault();
        return;
      }
      setIsNavigating(true);
    },
    [isNavigating],
  );

  return { isNavigating, handleNavigation };
}
