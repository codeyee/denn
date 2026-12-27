import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import type { SessionSnapshot } from "@/server/session";

// The account whose data each client cache holds: a user id, or null for an
// anonymous visitor.
const viewers = new WeakMap<QueryClient, number | null>();

let generation = 0;

interface ViewerRouter {
  options: { context: { queryClient: QueryClient } };
  clearCache: () => void;
}

/** Records who the page was first rendered for. */
export function rememberViewer(
  queryClient: QueryClient,
  session: SessionSnapshot,
) {
  const viewer = confirmedViewer(session);
  if (viewer !== undefined && !viewers.has(queryClient)) {
    viewers.set(queryClient, viewer);
  }
}

/** Drops everything loaded so far, after a sign-in or a sign-out in this tab. */
export function resetViewerData(router: ViewerRouter, viewer: number | null) {
  const { queryClient } = router.options.context;
  generation += 1;
  queryClient.clear();
  // Routes keep their loader data too, and use it to seed the queries.
  router.clearCache();
  viewers.set(queryClient, viewer);
}

/**
 * Waits for a request of the current account. If the account changes first, it
 * never settles: neither its answer nor a rollback may reach the new account.
 */
export async function whileSameViewer<T>(request: Promise<T>): Promise<T> {
  const started = generation;
  try {
    return await request;
  } finally {
    if (started !== generation) await new Promise<never>(() => {});
  }
}

/**
 * Reloads the document when the session belongs to someone else than the data
 * in memory: another tab changed the account, or the session expired.
 */
export async function requireSameViewer(
  queryClient: QueryClient,
  session: SessionSnapshot,
  href: string,
) {
  const viewer = confirmedViewer(session);
  if (viewer === undefined || !viewers.has(queryClient)) return;
  if (viewers.get(queryClient) === viewer) return;
  if (href.includes("#")) {
    // Going to the current URL with a hash only scrolls. The router has already
    // put the new URL in the address bar, so a reload opens it.
    window.location.reload();
    await new Promise<never>(() => {});
  }
  throw redirect({ href, reloadDocument: true });
}

// A failed or slow check says nothing about who is signed in.
function confirmedViewer(session: SessionSnapshot) {
  if (session.isAuthenticated && session.user) return session.user.id;
  return session.resolution === "anonymous" || session.resolution === "expired"
    ? null
    : undefined;
}
