import {
  createFileRoute,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { Navbar } from "@/components/layout/Navbar";
import { ContentDetailPage } from "@/components/pages/ContentDetailPage";
import { ContentDetailSkeleton } from "@/components/pages/ContentDetailPage/ContentDetailSkeleton";
import { prefetchContentDetailQueries } from "@/lib/api/queries/server";
import { ContentType, type ContentItem } from "@/lib/types";
import { formatSeasonTitle } from "@/lib/utils/titleUtils";

export const Route = createFileRoute("/content/$id")({
  loader: async ({ context, params, preload }) => {
    const contentId = Number.parseInt(params.id, 10);
    if (!Number.isFinite(contentId) || contentId <= 0) {
      throw redirect({ to: "/" });
    }

    const { moderationVisibilityEnabled } = context;
    // The router preloads a link 50 ms after the pointer enters it. Cards wait
    // 200 ms in `useHoverPrefetch`, so crossing a grid downloads nothing.
    const initialContentItem = preload
      ? undefined
      : await prefetchContentDetailQueries(
          context.queryClient,
          context.session,
          contentId,
          context.country,
        );

    return {
      contentId,
      country: context.country,
      moderationVisibilityEnabled,
      isAuthenticated: context.session.isAuthenticated,
      viewerId: context.session.user?.id,
      allowAdultContent: context.session.user?.allow_adult_content === true,
      initialContentItem,
    };
  },
  head: ({ loaderData }) => {
    const title = contentTitle(loaderData?.initialContentItem);
    return {
      meta: [
        { title: title ? `${title} | Denn` : "Content | Denn" },
        {
          name: "description",
          content: title
            ? `Explore details for ${title} in Denn's public catalog.`
            : "Explore this title in Denn's public catalog.",
        },
      ],
      links: loaderData?.contentId
        ? [{ rel: "canonical", href: `/content/${loaderData.contentId}` }]
        : [],
    };
  },
  pendingComponent: () => (
    <div className="relative w-full overflow-x-hidden">
      <Navbar />
      <ContentDetailSkeleton />
    </div>
  ),
  errorComponent: ContentDetailError,
  component: ContentDetailRoute,
});

function ContentDetailError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center bg-background-logged-in px-6"
    >
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">Could not open this content</h1>
        <p className="mt-3 text-sm text-gray-300">
          {(error instanceof Error ? error.message : "") || "The detail request did not complete."}
        </p>
        <button
          type="button"
          className="mt-6 min-h-11 rounded-md bg-primary px-5 py-2 text-primary-foreground focus-visible:ring-4 focus-visible:ring-white/80"
          onClick={() => {
            void router.invalidate();
          }}
        >
          Retry
        </button>
      </div>
    </main>
  );
}

function contentTitle(item?: ContentItem) {
  if (!item?.source_data) return null;

  const sourceData =
    typeof item.source_data === "string"
      ? safeJsonObject(item.source_data)
      : item.source_data;

  if (item.content_type === ContentType.SEASON && sourceData) {
    const seasonTitle =
      "title" in sourceData && typeof sourceData.title === "string"
        ? sourceData.title
        : null;
    const tvShowName =
      "tv_show_name" in sourceData &&
      typeof sourceData.tv_show_name === "string"
        ? sourceData.tv_show_name
        : null;
    const seasonNumber =
      "season_number" in sourceData &&
      typeof sourceData.season_number === "number"
        ? sourceData.season_number
        : undefined;
    return formatSeasonTitle(tvShowName, seasonTitle, seasonNumber);
  }

  if (
    sourceData &&
    "title" in sourceData &&
    typeof sourceData.title === "string"
  ) {
    return sourceData.title;
  }
  return null;
}

function safeJsonObject(value: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function ContentDetailRoute() {
  const {
    contentId,
    country,
    isAuthenticated,
    viewerId,
    allowAdultContent,
    moderationVisibilityEnabled,
    initialContentItem,
  } = Route.useLoaderData();
  return (
    <div className="relative w-full overflow-x-hidden">
      <Navbar />
      <ContentDetailPage
        contentId={contentId}
        country={country}
        isAuthenticated={isAuthenticated}
        viewerId={viewerId}
        allowAdultContent={allowAdultContent}
        moderationVisibilityEnabled={moderationVisibilityEnabled}
        initialContentItem={initialContentItem}
      />
    </div>
  );
}
