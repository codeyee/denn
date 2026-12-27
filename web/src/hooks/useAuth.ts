import { useAuthStore } from "@/stores/auth-store";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";

import { AuthRequestError } from "@/lib/auth/client";
import { normalizeInternalRedirectTarget } from "@/lib/auth/redirect";
import { resetViewerData } from "@/lib/auth/viewer-data";

export function useAuth() {
  const navigate = useNavigate();
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    sessionResolution,
    login,
    register,
    logout,
    logoutEverywhere,
    clearError,
  } = useAuthStore();

  const handleLogin = useCallback(
    async (email: string, password: string, next?: string) => {
      try {
        await login(email, password);
        resetViewerData(router, signedInUserId());
        await router.invalidate();
        await navigate({ to: normalizeInternalRedirectTarget(next) ?? "/" });
      } catch (error) {
        console.error("Login error:", error);
      }
    },
    [login, navigate, router],
  );

  const handleRegister = useCallback(
    async (
      username: string,
      email: string,
      password: string,
      next?: string,
    ) => {
      try {
        await register(username, email, password);
        resetViewerData(router, signedInUserId());
        await router.invalidate();
        await navigate({
          to: normalizeInternalRedirectTarget(next) ?? "/",
        });
      } catch (error) {
        console.error("Registration error:", error);
      }
    },
    [register, navigate, router],
  );

  const handleLogout = useCallback(async () => {
    await logout();
    resetViewerData(router, null);
    await navigate({ to: "/" });
    // The page just left goes to the route cache only now.
    router.clearCache();
    await router.invalidate();
  }, [logout, navigate, router]);

  const handleLogoutEverywhere = useCallback(async () => {
    const next = router.state.location.href;
    try {
      await logoutEverywhere();
    } catch (error) {
      // The session is gone: the login page has to say that the other sessions
      // are still open.
      if (error instanceof AuthRequestError && error.status === 401) {
        resetViewerData(router, null);
        await navigate({
          to: "/login",
          search: { next, reason: "sign-out-everywhere" },
          replace: true,
        });
        router.clearCache();
        await router.invalidate();
      }
      throw error;
    }
    resetViewerData(router, null);
    await navigate({ to: "/" });
    // The page just left goes to the route cache only now.
    router.clearCache();
    await router.invalidate();
  }, [logoutEverywhere, navigate, router]);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    sessionResolution,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    logoutEverywhere: handleLogoutEverywhere,
    clearError,
  };
}

function signedInUserId() {
  return useAuthStore.getState().user?.id ?? null;
}
