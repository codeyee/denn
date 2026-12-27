import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { ProtectedRoute } from "@/components/common/providers/ProtectedRoute";
import { Button } from "@/components/common/ui/Button";
import { Card } from "@/components/common/ui/Card";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AdultContentPreference } from "@/components/pages/SettingsPage/AdultContentPreference";
import { DynamicCollectionsPreference } from "@/components/pages/SettingsPage/DynamicCollectionsPreference";
import { useAuth } from "@/hooks/useAuth";
import { requireAuthenticatedSession } from "@/lib/auth/protected-route";

export const Route = createFileRoute("/settings")({
  beforeLoad: ({ context, location }) => {
    requireAuthenticatedSession(
      context.session,
      location.pathname,
      location.searchStr,
    );
  },
  component: SettingsRoute,
});

function SettingsRoute() {
  const { user, logout, logoutEverywhere } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogoutEverywhere = async () => {
    setSignOutError(null);
    setIsSigningOut(true);
    try {
      await logoutEverywhere();
    } catch (error) {
      setSignOutError(
        error instanceof Error
          ? error.message
          : "Could not sign out from all sessions. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen flex-col bg-background-logged-in">
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 pt-24 sm:p-8 sm:pt-24"
        >
          <Card className="mx-auto max-w-3xl p-6 sm:p-8">
            <h1 className="mb-6 text-3xl font-bold">Account settings</h1>

            <section aria-labelledby="account-heading">
              <h2 id="account-heading" className="text-xl font-bold">
                Account
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-sm text-gray-400">Email</p>
                  <p className="text-lg font-semibold">{user?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">User ID</p>
                  <p className="text-lg font-mono">{user?.id}</p>
                </div>
              </div>
            </section>

            <AdultContentPreference
              enabled={user?.allow_adult_content ?? false}
            />
            <DynamicCollectionsPreference />

            <div className="mt-8 flex flex-wrap gap-3 border-t border-gray-700 pt-6">
              <Button
                onClick={logout}
                variant="destructive"
                disabled={isSigningOut}
              >
                Logout
              </Button>
              <Button
                onClick={handleLogoutEverywhere}
                variant="outline"
                disabled={isSigningOut}
              >
                Logout everywhere
              </Button>
            </div>
            {signOutError && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-red-500/12 p-3 text-sm text-red-200 ring-1 ring-inset ring-red-400/35"
              >
                {signOutError}
              </p>
            )}
          </Card>
        </main>
        <Footer />
        <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-10 h-16 bg-bottom-gradient" />
      </div>
    </ProtectedRoute>
  );
}
