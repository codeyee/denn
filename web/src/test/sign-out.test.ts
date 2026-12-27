import { beforeEach, describe, expect, it, vi } from "vitest";

const cookies = vi.hoisted(() => ({
  clearAuthCookies: vi.fn(),
  extractUpstreamCookie: vi.fn(),
  getAccessToken: vi.fn<() => string | null>(),
  getSettledRefreshToken: vi.fn<() => Promise<string | null>>(),
  refreshAuthCookies: vi.fn<() => Promise<string | null>>(),
  setAuthCookies: vi.fn(),
}));

vi.mock("@/server/auth-cookies", () => cookies);
vi.mock("@/server/proxy", () => ({ getLogicalRequestId: () => "request-id" }));
vi.mock("@/lib/env", () => ({ getApiUrl: () => "http://core.test/api" }));

import { destroyAuthenticatedSession } from "@/server/auth-routes";

const fetchMock = vi.fn<typeof fetch>();
const reply = (status: number) => new Response("{}", { status });

describe("sign out", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetchMock);
  });

  it("revokes the refresh token after the access token expired", async () => {
    cookies.getAccessToken.mockReturnValue(null);
    cookies.getSettledRefreshToken.mockResolvedValue("refresh");
    fetchMock.mockResolvedValue(reply(200));

    const response = await destroyAuthenticatedSession(false);

    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://core.test/api/auth/logout/");
    expect(init?.body).toBe(JSON.stringify({ refresh: "refresh" }));
    expect(cookies.clearAuthCookies).toHaveBeenCalledOnce();
  });

  it("clears the cookies when core cannot be reached", async () => {
    cookies.getAccessToken.mockReturnValue("access");
    cookies.getSettledRefreshToken.mockResolvedValue("refresh");
    fetchMock.mockRejectedValue(new TypeError("offline"));

    const response = await destroyAuthenticatedSession(false);

    expect(response.status).toBe(200);
    expect(cookies.clearAuthCookies).toHaveBeenCalledOnce();
  });

  it("renews an expired access token to sign out everywhere", async () => {
    cookies.getAccessToken.mockReturnValue(null);
    cookies.refreshAuthCookies.mockResolvedValue("new-access");
    fetchMock.mockResolvedValue(reply(200));

    const response = await destroyAuthenticatedSession(true);

    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://core.test/api/auth/logout-all/");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer new-access",
    );
    expect(cookies.clearAuthCookies).toHaveBeenCalledOnce();
  });

  it("retries once when core rejects the access token", async () => {
    cookies.getAccessToken.mockReturnValue("old-access");
    cookies.refreshAuthCookies.mockResolvedValue("new-access");
    fetchMock.mockResolvedValueOnce(reply(401)).mockResolvedValueOnce(reply(200));

    const response = await destroyAuthenticatedSession(true);

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports a failed sign out everywhere and keeps the session", async () => {
    cookies.getAccessToken.mockReturnValue("access");
    fetchMock.mockResolvedValue(reply(500));

    const response = await destroyAuthenticatedSession(true);

    expect(response.status).toBe(502);
    expect(cookies.clearAuthCookies).not.toHaveBeenCalled();
  });

  it("asks for a new login when the session is gone", async () => {
    cookies.getAccessToken.mockReturnValue(null);
    cookies.refreshAuthCookies.mockResolvedValue(null);

    const response = await destroyAuthenticatedSession(true);

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
