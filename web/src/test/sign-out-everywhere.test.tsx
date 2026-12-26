import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  navigate: vi.fn(),
  invalidate: vi.fn(),
  search: {} as Record<string, unknown>,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({
    options,
    useSearch: () => router.search,
  }),
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  redirect: vi.fn(),
  useNavigate: () => router.navigate,
  useRouter: () => ({
    invalidate: router.invalidate,
    state: { location: { href: "/settings" } },
  }),
}));

const passthrough = vi.hoisted(
  () =>
    ({ children }: { children: ReactNode }) =>
      children,
);
vi.mock("@/components/common/providers/ProtectedRoute", () => ({
  ProtectedRoute: passthrough,
}));
vi.mock("@/components/auth/AuthShell", () => ({ AuthShell: passthrough }));
vi.mock("@/components/layout/Navbar", () => ({ Navbar: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/pages/SettingsPage/AdultContentPreference", () => ({
  AdultContentPreference: () => null,
}));
vi.mock("@/components/pages/SettingsPage/DynamicCollectionsPreference", () => ({
  DynamicCollectionsPreference: () => null,
}));

import { useAuth } from "@/hooks/useAuth";
import { AuthRequestError } from "@/lib/auth/client";
import { Route as LoginRoute } from "@/routes/login";
import { Route as SettingsRoute } from "@/routes/settings";
import { useAuthStore } from "@/stores/auth-store";

const FAILED = "Could not sign out from all sessions. Please try again.";
const logoutEverywhere = vi.fn<() => Promise<void>>();

function renderRoute(route: { options: { component?: unknown } }) {
  const Component = route.options.component as ComponentType;
  return render(<Component />);
}

describe("sign out everywhere", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    router.search = {};
    useAuthStore.setState({ logoutEverywhere, error: null, isLoading: false });
  });

  it("reloads the session, then explains on the login page, on a 401", async () => {
    const failure = new AuthRequestError("Your session expired.", 401);
    logoutEverywhere.mockRejectedValue(failure);
    const { result } = renderHook(() => useAuth());

    await act(() =>
      expect(result.current.logoutEverywhere()).rejects.toBe(failure),
    );

    expect(router.navigate).toHaveBeenCalledExactlyOnceWith({
      to: "/login",
      search: { next: "/settings", reason: "sign-out-everywhere" },
      replace: true,
    });
    expect(router.invalidate.mock.invocationCallOrder[0]).toBeLessThan(
      router.navigate.mock.invocationCallOrder[0]!,
    );
  });

  it("keeps the user on settings with the error on a 502", async () => {
    logoutEverywhere.mockRejectedValue(new AuthRequestError(FAILED, 502));
    renderRoute(SettingsRoute);

    fireEvent.click(screen.getByRole("button", { name: "Logout everywhere" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(FAILED);
    expect(router.invalidate).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("shows the notice on the login page only for that reason", () => {
    const { unmount } = renderRoute(LoginRoute);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    unmount();

    router.search = { reason: "sign-out-everywhere" };
    renderRoute(LoginRoute);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Your session expired before we could sign out your other sessions.",
    );
  });

  it("shows a login error instead of the notice", () => {
    router.search = { reason: "sign-out-everywhere" };
    useAuthStore.setState({ error: "Invalid credentials" });
    renderRoute(LoginRoute);

    expect(screen.getByRole("alert")).toHaveTextContent("Invalid credentials");
  });
});
