import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth-cookies", () => ({
  getAccessToken: () => "access",
  refreshAuthCookies: vi.fn(),
}));
vi.mock("@/lib/env", () => ({
  getApiUrl: () => "http://core.test/api",
}));

import { forwardCoreRequest } from "@/server/core-bff";

describe("core BFF empty responses", () => {
  it("passes a 204 from a delete through without a body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 })),
    );

    const response = await forwardCoreRequest(
      new Request("http://denn.test/api/core/content/lists/1/", {
        method: "DELETE",
      }),
      "content/lists/1/",
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
