import { beforeEach, describe, expect, it, vi } from "vitest";

const getCookie = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-start/server", () => ({
  deleteCookie: vi.fn(),
  getCookie,
  setCookie: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ getApiUrl: () => "http://core.test/api" }));
vi.mock("@/server/proxy", () => ({ getLogicalRequestId: () => "request-id" }));

import {
  getSettledRefreshToken,
  refreshAuthCookies,
} from "@/server/auth-cookies";

describe("getSettledRefreshToken", () => {
  beforeEach(() => {
    getCookie.mockReturnValue("old-refresh");
  });

  it("returns the cookie when nothing is rotating", async () => {
    expect(await getSettledRefreshToken()).toBe("old-refresh");
  });

  it.each([
    [
      "the new token when the rotation succeeds",
      () =>
        Promise.resolve(
          Response.json({ access: "new-access", refresh: "new-refresh" }),
        ),
      "new-refresh",
    ],
    [
      "the cookie when core rejects the rotation",
      () => Promise.resolve(new Response("{}", { status: 401 })),
      "old-refresh",
    ],
    [
      "the cookie when the rotation fails",
      () => Promise.reject(new TypeError("offline")),
      "old-refresh",
    ],
  ])("returns %s", async (_name, reply, expected) => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(reply));

    const rotation = refreshAuthCookies().catch(() => null);
    const settled = await getSettledRefreshToken();
    await rotation;

    expect(settled).toBe(expected);
  });
});
