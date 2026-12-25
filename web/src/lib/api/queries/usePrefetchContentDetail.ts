import { useQueryClient } from "@tanstack/react-query";
import { rootRouteId, useRouteContext } from "@tanstack/react-router";
import { useCallback } from "react";

import { contentItemActions } from "@/lib/api";
import { queryKeys } from "./keys";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Sprint 08 / T8 — prefetch helper for ContentDetail.
 *
 * Returns a stable callback that warms the React Query cache for
 * `useContentDetailQuery(id, country)`. The fetch is a no-op if the
 * cache already has fresh data thanks to TanStack's built-in
 * `prefetchQuery` deduplication.
 *
 * The country must be the one the detail route reads from its context.
 * Any other source gives a different query key, and the click downloads
 * the same detail again.
 *
 * Intended to be wired to a `useHoverPrefetch` (200 ms intent) on
 * `ContentCard`/`ListItemCard`, so the network round-trip starts
 * before the user actually clicks.
 */
export function usePrefetchContentDetail() {
  const qc = useQueryClient();
  const viewerId = useAuthStore((state) =>
    state.sessionResolution === "authenticated" && state.user?.id
      ? state.user.id
      : "anonymous",
  );

  const country = useRouteContext({
    from: rootRouteId,
    select: (context) => context.country ?? undefined,
  });

  return useCallback(
    (id: number) => {
      if (!Number.isFinite(id) || id <= 0) return;
      void qc.prefetchQuery({
        queryKey: queryKeys.contentDetail.byId(id, viewerId, country),
        queryFn: () => contentItemActions.get(id, country),
        // The page joins this request, so its own `retry: false` does not apply.
        retry: false,
        staleTime: 5 * 60_000,
      });
    },
    [country, qc, viewerId],
  );
}
