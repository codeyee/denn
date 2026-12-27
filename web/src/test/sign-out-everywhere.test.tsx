import { QueryClient } from "@tanstack/react-query";
import {
  type AnyRouter,
  createMemoryHistory,
  createRootRouteWithContext,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/auth/AuthShell", () => ({
  AuthShell: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/layout/Navbar", () => ({ Navbar: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/pages/SettingsPage/AdultContentPreference", () => ({
  AdultContentPreference: () => null,
}));
vi.mock("@/components/pages/SettingsPage/DynamicCollectionsPreference", () => ({
  DynamicCollectionsPreference: () => null,
}));

import { AuthSessionBootstrap } from "@/components/routes/AuthSessionBootstrap";
import { AuthRequestError } from "@/lib/auth/client";
import { Route as LoginRoute } from "@/routes/login";
import { Route as SettingsRoute } from "@/routes/settings";
import type { SessionSnapshot } from "@/server/session";
import { useAuthStore } from "@/stores/auth-store";

const FAILED = "Could not sign out from all sessions. Please try again.";
const NOTICE = /^Your session expired before we could sign out/;
const user = { id: 1, username: "alice", email: "alice@example.test" };
const logoutEverywhere = vi.fn<() => Promise<void>>();
const login = vi.fn<(email: string, password: string) => Promise<void>>();

let signedIn: boolean;
let visited: string[];

// The real routes and guards, under a root that resolves the session on every
// load and shares it with the store, as the app's root route does.
function renderApp(path: string) {
  const root = createRootRouteWithContext()({
    beforeLoad: () => ({
      session: signedIn
        ? { isAuthenticated: true, resolution: "authenticated", user }
        : { isAuthenticated: false, resolution: "anonymous", user: null },
    }),
    component: function Root() {
      const { session } = root.useRouteContext() as {
        session: SessionSnapshot;
      };
      return (
        <>
          <AuthSessionBootstrap session={session} />
          <Outlet />
        </>
      );
    },
  });
  const routes = [
    { route: LoginRoute, path: "/login" },
    { route: SettingsRoute, path: "/settings" },
  ].map(({ route, path }) =>
    route.update({ id: path, path, getParentRoute: () => root } as never),
  );
  const router: AnyRouter = createRouter({
    routeTree: root.addChildren(routes as never),
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  } as never);
  visited = [];
  router.history.subscribe(
    ({ location }: { location: { href: string } }) =>
      visited.push(location.href),
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function clickLogoutEverywhere() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Logout everywhere" }),
  );
}

async function submitLogin() {
  fireEvent.change(await screen.findByLabelText("Email"), {
    target: { value: user.email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
}

describe("sign out everywhere", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("scrollTo", vi.fn());
    vi.spyOn(console, "error").mockImplementation(() => {});
    signedIn = true;
    useAuthStore.setState({
      user,
      isAuthenticated: true,
      isLoading: false,
      error: null,
      sessionResolution: "authenticated",
      login,
      logoutEverywhere,
    });
  });

  it("explains an expired session on login and returns to settings", async () => {
    logoutEverywhere.mockImplementation(async () => {
      signedIn = false;
      throw new AuthRequestError("Your session expired.", 401);
    });
    login.mockImplementation(async () => {
      signedIn = true;
    });
    const router = renderApp("/settings");

    await clickLogoutEverywhere();

    expect(await screen.findByRole("alert")).toHaveTextContent(NOTICE);
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toEqual({
      next: "/settings",
      reason: "sign-out-everywhere",
    });
    // Straight to the notice: never a login page without it.
    expect(visited).toEqual([router.state.location.href]);

    await submitLogin();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/settings"),
    );
  });

  it("keeps the user on settings with any other error", async () => {
    logoutEverywhere.mockRejectedValue(new AuthRequestError(FAILED, 502));
    const router = renderApp("/settings");

    await clickLogoutEverywhere();

    expect(await screen.findByRole("alert")).toHaveTextContent(FAILED);
    expect(router.state.location.pathname).toBe("/settings");
    expect(
      screen.getByRole("button", { name: "Logout everywhere" }),
    ).toBeEnabled();
  });

  it("takes one click at a time", async () => {
    let finish!: () => void;
    logoutEverywhere.mockImplementation(
      () => new Promise((resolve) => (finish = resolve)),
    );
    renderApp("/settings");

    await clickLogoutEverywhere();
    const button = screen.getByRole("button", { name: "Logout everywhere" });
    await waitFor(() => expect(button).toBeDisabled());
    expect(screen.getByRole("button", { name: "Logout" })).toBeDisabled();
    fireEvent.click(button);

    expect(logoutEverywhere).toHaveBeenCalledOnce();
    finish();
    await waitFor(() => expect(button).not.toBeInTheDocument());
  });

  it("ignores an unknown reason", async () => {
    signedIn = false;
    renderApp("/login?reason=other");

    await screen.findByRole("button", { name: "Sign In" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("replaces the notice with a login error, and hides it while signing in", async () => {
    signedIn = false;
    let fail!: () => void;
    login.mockImplementation(
      () =>
        new Promise((_, reject) => {
          fail = () => {
            useAuthStore.setState({ error: "Invalid credentials" });
            reject(new Error("Invalid credentials"));
          };
        }),
    );
    renderApp("/login?reason=sign-out-everywhere");
    expect(await screen.findByRole("alert")).toHaveTextContent(NOTICE);

    await submitLogin();
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );

    fail();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid credentials",
    );
  });
});
