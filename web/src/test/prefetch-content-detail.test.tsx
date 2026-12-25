import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { contentItemActions } from "@/lib/api";
import { queryKeys } from "@/lib/api/queries";
import { usePrefetchContentDetail } from "@/lib/api/queries/usePrefetchContentDetail";

function Probe() {
  const prefetch = usePrefetchContentDetail();
  return <button onClick={() => prefetch(7)}>prefetch</button>;
}

function mockDetailRequest() {
  return vi.spyOn(contentItemActions, "get").mockReset();
}

async function prefetchFromRouteInMexico(queryClient: QueryClient) {
  const router = createRouter({
    routeTree: createRootRouteWithContext<{ country: string | null }>()({
      component: Probe,
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { country: "MX" },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "prefetch" }));
}

describe("usePrefetchContentDetail", () => {
  const detailKey = queryKeys.contentDetail.byId(7, "anonymous", "MX");

  it("warms the key the detail route reads for the route country", async () => {
    const get = mockDetailRequest().mockResolvedValue({ id: 7 } as Awaited<
      ReturnType<typeof contentItemActions.get>
    >);
    const queryClient = new QueryClient();

    await prefetchFromRouteInMexico(queryClient);

    await waitFor(() =>
      expect(queryClient.getQueryData(detailKey)).toEqual({ id: 7 }),
    );
    expect(get).toHaveBeenCalledWith(7, "MX");
  });

  it("does not retry, because the detail page joins this request", async () => {
    const get = mockDetailRequest().mockRejectedValue(new Error("unavailable"));
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: 1, retryDelay: 0 } },
    });

    await prefetchFromRouteInMexico(queryClient);

    await waitFor(() =>
      expect(queryClient.getQueryState(detailKey)?.status).toBe("error"),
    );
    expect(get).toHaveBeenCalledTimes(1);
  });
});
