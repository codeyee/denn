import { useAuthStore } from "@/stores/auth-store";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";

import { AuthRequestError } from "@/lib/auth/client";
import { normalizeInternalRedirectTarget } from "@/lib/auth/redirect";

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
    await navigate({ to: "/" });
    await router.invalidate();
  }, [logout, navigate, router]);

  const handleLogoutEverywhere = useCallback(async () => {
    try {
      await logoutEverywhere();
    } catch (error) {
      // The session is gone: reloading it sends the user to the login page.
      if (error instanceof AuthRequestError && error.status === 401) {
        await router.invalidate();
      }
      throw error;
    }
    await navigate({ to: "/" });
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
