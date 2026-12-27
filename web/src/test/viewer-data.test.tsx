import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  isRedirect,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/api/api";
import {
  rememberViewer,
  requireSameViewer,
  resetViewerData,
} from "@/lib/auth/viewer-data";
import type { SessionSnapshot } from "@/server/session";
import { useAuthStore } from "@/stores/auth-store";

const alice = { id: 1, username: "alice", email: "alice@example.test" };
const bob = { id: 2, username: "bob", email: "bob@example.test" };
const LISTS = ["lists", "list", null];

function sessionOf(user: typeof alice | null): SessionSnapshot {
  return {
    user: user as SessionSnapshot["user"],
    isAuthenticated: Boolean(user),
    resolution: user ? "authenticated" : "anonymous",
  };
}

function LoginPage() {
  const { login } = useAuth();
  return <button onClick={() => void login("", "")}>Sign in</button>;
}

function HomePage() {
  const { logout } = useAuth();
  return <button onClick={() => void logout()}>Sign out</button>;
}

function renderApp() {
  const queryClient = new QueryClient();
  const seeds: unknown[] = [];
  const root = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: Outlet,
  });
  const home = createRoute({
    getParentRoute: () => root,
    path: "/",
    // As the real home does, hand the cached lists to the page.
    loader: ({ context }) => {
      seeds.push(context.queryClient.getQueryData(LISTS));
      return context.queryClient.getQueryData(LISTS) ?? null;
    },
    component: HomePage,
  });
  const login = createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: LoginPage,
  });
  const lists = createRoute({
    getParentRoute: () => root,
    path: "/about",
    loader: () => `${useAuthStore.getState().user?.username ?? "nobody"}'s page`,
    component: HomePage,
  });
  const router = createRouter({
    routeTree: root.addChildren([home, login, lists]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient },
  });
  queryClient.setQueryData(LISTS, "alice's lists");
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  return { queryClient, router, seeds };
}

describe("data of the signed-in account", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
    useAuthStore.setState({
      user: alice,
      isAuthenticated: true,
      logout: async () => {
        useAuthStore.setState({ user: null, isAuthenticated: false });
      },
      login: async () => {
        useAuthStore.setState({ user: bob, isAuthenticated: true });
      },
    });
  });

  it("is dropped on sign-out", async () => {
    const { queryClient, seeds } = renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(seeds.length).toBeGreaterThan(1));
    expect(queryClient.getQueryData(LISTS)).toBeUndefined();
    expect(seeds.slice(1).every((seed) => seed === undefined)).toBe(true);
  });

  it("leaves no page of the account behind the back button", async () => {
    const { queryClient, router } = renderApp();
    await router.navigate({ to: "/about" });
    queryClient.clear();
    const shown: unknown[] = [];
    router.subscribe("onBeforeRouteMount", () => {
      shown.push(
        router.state.matches.find(({ routeId }) => routeId === "/about")
          ?.loaderData,
      );
    });
    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    await waitFor(() => expect(router.state.status).toBe("idle"));

    await router.navigate({ to: "/about" });
    expect(shown).not.toContain("alice's page");
  });

  it("does not reach the next account that signs in", async () => {
    const { queryClient, router } = renderApp();
    await screen.findByRole("button", { name: "Sign out" });
    await router.navigate({ to: "/login" });

    const shown: unknown[] = [];
    const stop = router.subscribe("onBeforeRouteMount", () => {
      shown.push(
        router.state.matches.find(({ routeId }) => routeId === "/")?.loaderData,
      );
    });
    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    await screen.findByRole("button", { name: "Sign out" });
    stop();

    expect(shown).not.toContain("alice's lists");
    expect(queryClient.getQueryData(LISTS)).toBeUndefined();
  });
});

describe("a core request that ends after the account changed", () => {
  const settled = vi.fn();
  let answer!: (response: Response) => void;

  beforeEach(() => {
    settled.mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))),
    );
    useAuthStore.setState({ user: bob, isAuthenticated: true });
  });

  async function finish(status: number, changeAccount: boolean) {
    void apiRequest("/auth/user/").then(settled, settled);
    if (changeAccount) {
      const context = { queryClient: new QueryClient() };
      resetViewerData({ options: { context }, clearCache: vi.fn() }, bob.id);
    }
    answer(
      new Response(JSON.stringify(alice), {
        status,
        headers: { "content-type": "application/json" },
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  it.each([200, 401, 500])("is ignored with status %i", async (status) => {
    await finish(status, true);
    expect(settled).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toEqual(bob);
  });

  it("is used when the account is the same", async () => {
    await finish(200, false);
    expect(settled).toHaveBeenCalledWith(alice);
  });

  it("still ends the session with a 401 of the same account", async () => {
    await finish(401, false);
    expect(useAuthStore.getState().sessionResolution).toBe("expired");
  });
});

describe("requireSameViewer", () => {
  async function check(before: SessionSnapshot, now: SessionSnapshot) {
    const queryClient = new QueryClient();
    rememberViewer(queryClient, before);
    try {
      await requireSameViewer(queryClient, now, "/lists/1");
    } catch (error) {
      if (isRedirect(error)) return error.options;
      throw error;
    }
    return null;
  }

  it.each([
    ["another account", sessionOf(alice), sessionOf(bob)],
    ["a sign-out", sessionOf(alice), sessionOf(null)],
    ["a sign-in", sessionOf(null), sessionOf(alice)],
    [
      "an expired session",
      sessionOf(alice),
      { ...sessionOf(null), resolution: "expired" as const },
    ],
  ])("reloads the page after %s", async (_name, before, now) => {
    expect(await check(before, now)).toMatchObject({
      href: "/lists/1",
      reloadDocument: true,
    });
  });

  it.each(["unavailable", "timeout"] as const)(
    "keeps the page when the check is %s",
    async (resolution) => {
      expect(
        await check(sessionOf(alice), { ...sessionOf(null), resolution }),
      ).toBeNull();
    },
  );

  it("keeps the page for the same account", async () => {
    expect(await check(sessionOf(alice), sessionOf({ ...alice }))).toBeNull();
  });
});
