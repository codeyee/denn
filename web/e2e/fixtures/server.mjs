import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { URL } from "node:url";

const corePort = Number.parseInt(process.env.E2E_FIXTURE_CORE_PORT ?? "18000", 10);
const proxyPort = Number.parseInt(process.env.E2E_FIXTURE_PROXY_PORT ?? "18080", 10);
const appPort = Number.parseInt(process.env.E2E_APP_PORT ?? "4173", 10);
const user = {
  id: 1,
  username: "phase0-fixture",
  email: "phase0@example.test",
  first_name: "Phase",
  last_name: "Zero",
  allow_adult_content: false,
  bio: "Stories across every medium.",
  avatar_url: "",
};
const secondUser = {
  ...user,
  id: 2,
  username: "second-fixture",
  email: "second@example.test",
};
const now = "2026-07-23T12:00:00Z";
const movie = {
  id: "101",
  type: "movie",
  title: "Phase Zero Movie",
  original_title: "Phase Zero Movie",
  description:
    "Deterministic metadata for browser guardrails. Additional copy verifies that the featured description remains concise and never covers the full artwork on narrow mobile screens.",
  image_url: `${fixtureOrigin()}/__fixture__/images/poster-1.svg`,
  tagline: null,
  imdb_id: null,
  release_date: "2024-01-01",
  duration_minutes: 120,
  status: "Released",
  authors: [
    { name: "Fixture Studio One", type: "STUDIO" },
    { name: "Fixture Studio Two", type: "STUDIO" },
    { name: "Fixture Studio Three", type: "STUDIO" },
  ],
  images: [
    {
      type: "GALLERY",
      size: "ORIGINAL",
      image_url: `${fixtureOrigin()}/__fixture__/images/banner-1.svg`,
    },
    {
      type: "POSTER",
      size: "STANDARD",
      image_url: `${fixtureOrigin()}/__fixture__/images/poster-1.svg`,
    },
  ],
  platforms: null,
};
const movieTwo = {
  ...movie,
  id: "102",
  title: "Phase Two Movie",
  original_title: "Phase Two Movie",
  image_url: `${fixtureOrigin()}/__fixture__/images/poster-2.svg`,
  images: [
    {
      type: "GALLERY",
      size: "ORIGINAL",
      image_url: `${fixtureOrigin()}/__fixture__/images/banner-2.svg`,
    },
    {
      type: "POSTER",
      size: "STANDARD",
      image_url: `${fixtureOrigin()}/__fixture__/images/poster-2.svg`,
    },
  ],
};
const movieThree = {
  ...movie,
  id: "103",
  title: "Phase Three Movie",
  original_title: "Phase Three Movie",
  image_url: `${fixtureOrigin()}/__fixture__/images/poster-3.svg`,
  images: [
    {
      type: "GALLERY",
      size: "ORIGINAL",
      image_url: `${fixtureOrigin()}/__fixture__/images/banner-3.svg`,
    },
    {
      type: "POSTER",
      size: "STANDARD",
      image_url: `${fixtureOrigin()}/__fixture__/images/poster-3.svg`,
    },
  ],
};
const book = {
  id: "301",
  type: "book",
  title: "Phase Zero Book",
  description: "A deterministic OpenLibrary homepage result.",
  image_url: `${fixtureOrigin()}/__fixture__/images/poster-3.svg`,
  release_date: "2023-03-01",
  authors: [{ name: "Fixture Author", type: "PERSON" }],
  images: [],
  pages: 320,
};
const contentItem = {
  id: 1,
  source_api: "tmdb",
  external_id: "101",
  content_type: "MOVIE",
  rating_count: 0,
  average_rating: null,
  current_user_rating: null,
  current_user_tracking: null,
  progress_policy: {
    content_type: "MOVIE",
    final_status: "completed",
    states: [
      { value: "backlog", label: "Plan to watch", is_final: false },
      { value: "completed", label: "Watched", is_final: true },
    ],
  },
  created_at: now,
  source_data: movie,
};
const noArtworkContentItem = {
  ...contentItem,
  id: 2,
  external_id: "104",
  source_data: {
    ...movie,
    id: "104",
    title: "No Artwork Movie",
    original_title: "No Artwork Movie",
    image_url: null,
    images: [],
  },
};
const list = {
  id: 1,
  name: "Phase 0 Fixture List",
  description: "Stable list data for browser smoke tests.",
  list_type: "PERSONAL",
  visibility: "PRIVATE",
  owner: user,
  members: [],
  item_count: "0",
  created_at: now,
  updated_at: now,
};
const listTwo = {
  ...list,
  id: 2,
  name: "Phase 0 Shared List",
  list_type: "SHARED",
};
const proxyMetadata = { page: 1, total_results: 3, total_pages: 1 };
const emptyProxyCategory = {
  metadata: { page: 1, total_results: 0, total_pages: 0 },
  results: [],
  error: "",
};
const homepage = {
  movies: {
    metadata: { page: 1, total_results: 3, total_pages: 1 },
    results: [movie, movieTwo, movieThree],
    error: "",
  },
  "tv-shows": emptyProxyCategory,
  games: emptyProxyCategory,
  albums: emptyProxyCategory,
  books: {
    metadata: { page: 1, total_results: 1, total_pages: 1 },
    results: [book],
    error: "",
  },
};
const search = {
  movies: {
    metadata: proxyMetadata,
    results: [movie, movieTwo, movieThree].map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        original_title: item.original_title,
        description: item.description,
        image_url: null,
        release_date: item.release_date,
        authors: item.authors,
      })),
    error: null,
  },
  "tv-shows": { ...emptyProxyCategory, error: null },
  games: { ...emptyProxyCategory, error: null },
  albums: { ...emptyProxyCategory, error: null },
  books: { ...emptyProxyCategory, error: null },
};
const adultSearch = {
  ...search,
  movies: {
    metadata: { page: 1, total_results: 2, total_pages: 1 },
    results: [
      ...search.movies.results,
      {
        ...search.movies.results[0],
        id: "199",
        title: "Explicit Opt-In Result",
        original_title: "Explicit Opt-In Result",
      },
    ],
    error: null,
  },
};

const browseFamilies = {
  movies: Array.from({ length: 25 }, (_, index) => ({
    ...movie,
    id: String(101 + index),
    title: index === 0 ? movie.title : `Browse Movie ${index + 1}`,
    original_title: index === 0 ? movie.original_title : `Browse Movie ${index + 1}`,
  })),
  "tv-shows": [
    {
      ...movie,
      id: "201",
      type: "tv_show",
      title: "Phase Zero TV Show",
      original_title: "Phase Zero TV Show",
    },
  ],
  games: [
    {
      ...movie,
      id: "301",
      type: "game",
      title: "Phase Zero Game",
      original_title: "Phase Zero Game",
    },
  ],
  albums: [
    {
      ...movie,
      id: "401",
      type: "album",
      title: "Phase Zero Album",
      original_title: "Phase Zero Album",
    },
  ],
  books: [book],
};

function browseResponse(url) {
  const type = url.searchParams.get("type") ?? "movies";
  const page = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get("page") ?? 1)),
  );
  const query = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const source = browseFamilies[type] ?? [];
  const filtered = query
    ? source.filter((item) => item.title.toLowerCase().includes(query))
    : source;
  const pageSize = 24;
  const totalPages = Math.ceil(filtered.length / pageSize);
  const results = filtered.slice((page - 1) * pageSize, page * pageSize);
  return {
    type,
    mode: query ? "search" : url.searchParams.get("sort") === "recent" ? "recent" : "popular",
    status: results.length > 0 ? "complete" : "empty",
    results,
    metadata: {
      page,
      total_results: filtered.length,
      total_pages: totalPages,
    },
    error: null,
  };
}

const pagination = {
  count: 0,
  page_size: 20,
  current_page: 1,
  total_pages: 1,
  next: null,
  previous: null,
};
const profilePagination = {
  count: 1,
  page_size: 24,
  current_page: 1,
  total_pages: 1,
  next: null,
  previous: null,
};

function profilePageMetadata(url) {
  const currentPage = Math.min(
    2,
    Math.max(1, Number(url.searchParams.get("page") ?? 1)),
  );
  return {
    ...profilePagination,
    count: 48,
    current_page: currentPage,
    total_pages: 2,
    next: currentPage === 1 ? "?page=2" : null,
    previous: currentPage === 2 ? "?page=1" : null,
  };
}
const localContent = {
  id: 1,
  type: "MOVIE",
  title: "Phase Zero Movie",
  subtitle: null,
  date: "2024-01-01",
  poster: `${fixtureOrigin()}/__fixture__/images/poster-1.svg`,
  backdrop: `${fixtureOrigin()}/__fixture__/images/banner-1.svg`,
};
const localGame = {
  ...localContent,
  id: 2,
  type: "GAME",
  title: "Phase Zero Game",
  date: "2025-02-01",
  poster: `${fixtureOrigin()}/__fixture__/images/poster-2.svg`,
  backdrop: null,
};
const localBook = {
  ...localContent,
  id: 3,
  type: "BOOK",
  title: "Phase Zero Book",
  date: "2023-03-01",
  poster: `${fixtureOrigin()}/__fixture__/images/poster-3.svg`,
  backdrop: null,
};
const publicProfile = {
  username: user.username,
  bio: user.bio,
  avatar_url: user.avatar_url,
  joined_at: "2025-01-15T12:00:00Z",
  banner_content_id: null,
  banner_image_id: null,
};
const bannerOptions = [
  {
    content_id: localContent.id,
    type: localContent.type,
    image_id: null,
    image_url: localContent.backdrop,
    treatment: "cover",
    title: localContent.title,
    authors: ["Fixture Studio One", "Fixture Studio Two"],
  },
  {
    content_id: localGame.id,
    type: localGame.type,
    image_id: null,
    image_url: localGame.poster,
    treatment: "contained-poster",
    title: localGame.title,
    authors: ["Fixture Game Studio"],
  },
  {
    content_id: localBook.id,
    type: localBook.type,
    image_id: null,
    image_url: localBook.poster,
    treatment: "contained-poster",
    title: localBook.title,
    authors: ["Fixture Author"],
  },
];
const publicRating = {
  id: 1,
  content: localContent,
  score: "9.0",
  review: "A deterministic review with a fixture spoiler.",
  spoiler: true,
  is_favorite: true,
  created_at: now,
  updated_at: now,
};
const publicProgress = {
  id: 1,
  content: localContent,
  status: "completed",
  completed_at: now,
  is_favorite: true,
  rating: {
    id: 1,
    score: "9.0",
    review: "A deterministic review with a fixture spoiler.",
    spoiler: true,
    created_at: now,
    updated_at: now,
  },
  created_at: now,
  updated_at: now,
};
const publicListSummary = {
  id: 3,
  name: "Public Fixture Picks",
  description: "A public list that is safe for anonymous readers.",
  list_type: "PERSONAL",
  visibility: "PUBLIC",
  role: "owner",
  owner: { username: user.username },
  collaborators: [],
  item_count: 1,
  member_count: 1,
  created_at: now,
  updated_at: now,
};
const publicList = {
  ...publicListSummary,
  items: [
    {
      id: 1,
      list_order: 1,
      status: "COMPLETED",
      added_at: now,
      completed_at: now,
      content: localContent,
    },
  ],
};

const state = {
  requests: [],
  coreMode: "normal",
  cacheStatus: "MISS",
  detailDelayMs: 0,
  detailStatus: 200,
  tracking: null,
  rating: null,
  favoriteLimit: false,
  brokenAvatar: false,
};

function corsHeaders(requestId) {
  return {
    "Access-Control-Allow-Origin": `http://127.0.0.1:${appPort}`,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers":
      "authorization,content-type,x-request-id,x-user-country",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-request-id,x-cache,server-timing",
    "Content-Type": "application/json",
    "X-Request-Id": requestId,
  };
}

function json(response, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Length": Buffer.byteLength(payload),
    ...headers,
  });
  response.end(payload);
}

function fixtureOrigin() {
  return `http://127.0.0.1:${corePort}`;
}

function svg(response, name) {
  const hue = [...name].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 360;
  const payload = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 800 1200"><rect width="800" height="1200" fill="hsl(${hue} 45% 24%)"/><circle cx="400" cy="440" r="220" fill="hsl(${hue} 60% 45%)"/><text x="400" y="900" text-anchor="middle" fill="white" font-size="64" font-family="sans-serif">${name}</text></svg>`;
  response.writeHead(200, {
    "Cache-Control": "public, max-age=3600",
    "Content-Length": Buffer.byteLength(payload),
    "Content-Type": "image/svg+xml",
  });
  response.end(payload);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function record(service, request, url, requestId) {
  state.requests.push({
    service,
    method: request.method,
    path: url.pathname,
    query: url.search,
    request_id: requestId,
    consumer: request.headers["x-api-consumer"] ?? null,
    catalog_visitor: request.headers["x-catalog-visitor"] ?? null,
  });
}

function isTrustedCatalogService(request) {
  return (
    request.headers["x-api-key"] === "fixture-key" &&
    request.headers["x-api-consumer"] === "web"
  );
}

function canReadCatalogDetail(request) {
  if (request.headers.authorization === "Bearer fixture-access") return true;
  const visitor = request.headers["x-catalog-visitor"] ?? "";
  return isTrustedCatalogService(request) && /^[0-9a-f]{64}$/.test(visitor);
}

const core = createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${corePort}`);
  const requestId = request.headers["x-request-id"]?.trim() || randomUUID();

  if (url.pathname === "/__fixture__/health") {
    return json(response, 200, { ok: true }, corsHeaders(requestId));
  }
  if (url.pathname === "/__fixture__/reset" && request.method === "POST") {
    state.requests = [];
    state.coreMode = "normal";
    state.cacheStatus = "MISS";
    state.detailDelayMs = 0;
    state.detailStatus = 200;
    user.allow_adult_content = false;
    user.bio = "Stories across every medium.";
    user.avatar_url = "";
    publicProfile.bio = user.bio;
    publicProfile.avatar_url = user.avatar_url;
    state.tracking = null;
    state.rating = null;
    state.favoriteLimit = false;
    state.brokenAvatar = false;
    return json(response, 200, { ok: true }, corsHeaders(requestId));
  }
  if (url.pathname === "/__fixture__/scenario" && request.method === "POST") {
    Object.assign(state, await readJson(request));
    return json(response, 200, { ok: true }, corsHeaders(requestId));
  }
  if (url.pathname === "/__fixture__/requests") {
    return json(response, 200, state.requests, corsHeaders(requestId));
  }
  if (url.pathname.startsWith("/__fixture__/images/")) {
    if (url.pathname.endsWith("/missing-avatar.svg")) {
      return json(
        response,
        404,
        { detail: "missing fixture avatar" },
        corsHeaders(requestId),
      );
    }
    return svg(response, url.pathname.split("/").at(-1) ?? "fixture");
  }

  record("core", request, url, requestId);
  const headers = {
    ...corsHeaders(requestId),
    "Server-Timing": "app;dur=8, db;dur=2, proxy;dur=0",
  };

  if (request.method === "OPTIONS") {
    response.writeHead(204, headers);
    return response.end();
  }

  if (
    state.coreMode === "unavailable" &&
    url.pathname !== "/api/auth/login/"
  ) {
    return json(response, 503, { detail: "fixture unavailable" }, headers);
  }
  if (state.coreMode === "slow") {
    await delay(6_000);
  }

  if (url.pathname === "/api/auth/login/" && request.method === "POST") {
    const body = await readJson(request);
    if (
      body.email === secondUser.email &&
      body.password === "fixture-password"
    ) {
      return json(
        response,
        200,
        {
          user: secondUser,
          access: "second-access",
          refresh: "second-refresh",
        },
        headers,
      );
    }
    if (
      body.email !== "phase0@example.test" ||
      body.password !== "fixture-password"
    ) {
      return json(response, 401, { detail: "Invalid fixture credentials" }, headers);
    }
    return json(
      response,
      200,
      { user, access: "fixture-access", refresh: "fixture-refresh" },
      headers,
    );
  }
  if (url.pathname === "/api/auth/user/") {
    const authorization = request.headers.authorization ?? "";
    if (authorization === "Bearer expired-access") {
      return json(response, 401, { detail: "expired" }, headers);
    }
    if (authorization === "Bearer second-access") {
      return json(response, 200, secondUser, headers);
    }
    if (request.method === "PATCH") {
      const body = await readJson(request);
      user.allow_adult_content = body.allow_adult_content === true;
    }
    return json(response, 200, user, headers);
  }
  if (url.pathname === "/api/profiles/me/" && request.method === "PATCH") {
    const body = await readJson(request);
    if (typeof body.bio === "string") {
      user.bio = body.bio;
      publicProfile.bio = body.bio;
    }
    if (typeof body.avatar_url === "string") {
      user.avatar_url = body.avatar_url;
      publicProfile.avatar_url = body.avatar_url;
    }
    if ("banner_content_id" in body) {
      publicProfile.banner_content_id = body.banner_content_id;
    }
    if ("banner_image_id" in body) {
      publicProfile.banner_image_id = body.banner_image_id;
    }
    return json(response, 200, publicProfile, headers);
  }
  if (url.pathname === "/api/auth/token/refresh/") {
    return json(
      response,
      200,
      { access: "fixture-access", refresh: "fixture-refresh" },
      headers,
    );
  }
  if (
    url.pathname === "/api/auth/logout/" ||
    url.pathname === "/api/auth/logout-all/"
  ) {
    return json(response, 200, { detail: "ok" }, headers);
  }
  const profileMatch = /^\/api\/profiles\/([^/]+)\/(?:(completed|ratings|progress|lists)\/)?$/.exec(
    url.pathname,
  );
  if (profileMatch && request.method === "GET") {
    const username = decodeURIComponent(profileMatch[1]);
    const tab = profileMatch[2];
    if (username === "missing-user") {
      return json(response, 404, { detail: "Not found" }, headers);
    }
    if (username === "empty-user") {
      if (tab) {
        return json(
          response,
          200,
          { metadata: { ...profilePagination, count: 0 }, results: [] },
          headers,
        );
      }
      return json(
        response,
        200,
        {
          profile: {
            username: "empty-user",
            bio: "",
            avatar_url: "",
            joined_at: now,
            banner_content_id: null,
            banner_image_id: null,
          },
          counters: {
            completed: 0,
            ratings: 0,
            reviews: 0,
            public_lists: 0,
            completed_by_type: {},
          },
          favorites: {},
          recent_reviews: [],
          recent_completed: [],
          public_lists: [],
          banner_media: [],
          selected_banner: null,
          banner_options: [],
        },
        headers,
      );
    }
    if (username !== user.username) {
      return json(response, 404, { detail: "Not found" }, headers);
    }
    if (tab === "completed") {
      return json(
        response,
        200,
        {
          metadata: profilePageMetadata(url),
          results: [
            {
              content: localContent,
              completed_at: now,
              is_favorite: true,
              score: "9.0",
            },
          ],
        },
        headers,
      );
    }
    if (tab === "ratings") {
      return json(
        response,
        200,
        { metadata: profilePageMetadata(url), results: [publicRating] },
        headers,
      );
    }
    if (tab === "progress") {
      return json(
        response,
        200,
        { metadata: profilePageMetadata(url), results: [publicProgress] },
        headers,
      );
    }
    if (tab === "lists") {
      return json(
        response,
        200,
        { metadata: profilePageMetadata(url), results: [publicListSummary] },
        headers,
      );
    }
    return json(
      response,
      200,
      {
        profile: {
          ...publicProfile,
          avatar_url: state.brokenAvatar
            ? `${fixtureOrigin()}/__fixture__/images/missing-avatar.svg`
            : publicProfile.avatar_url,
        },
        counters: {
          completed: 1,
          ratings: 1,
          reviews: 1,
          public_lists: 1,
          completed_by_type: { MOVIE: 1 },
        },
        favorites: {
          MOVIE: [
            {
              content: localContent,
              favorited_at: "2026-07-22T12:00:00Z",
              score: "9.0",
            },
          ],
          GAME: [
            {
              content: localGame,
              favorited_at: "2026-07-23T12:00:00Z",
              score: "9.5",
            },
          ],
          BOOK: [
            {
              content: localBook,
              favorited_at: "2026-07-24T12:00:00Z",
              score: null,
            },
          ],
        },
        recent_reviews: [publicRating],
        recent_completed: [
          {
            content: localContent,
            completed_at: now,
            is_favorite: true,
            score: "9.0",
          },
        ],
        public_lists: [publicListSummary],
        banner_media: [
          {
            content_id: 1,
            type: "MOVIE",
            image_url: localContent.backdrop,
          },
        ],
        selected_banner: null,
        banner_options: bannerOptions,
      },
      headers,
    );
  }
  if (url.pathname === "/api/content/lists/") {
    if (request.headers.authorization === "Bearer second-access") {
      return json(
        response,
        200,
        {
          metadata: { ...pagination, count: 1 },
          results: [
            { ...list, id: 9, name: "Second Account List", owner: secondUser },
          ],
        },
        headers,
      );
    }
    return json(
      response,
      200,
      { metadata: { ...pagination, count: 2 }, results: [list, listTwo] },
      headers,
    );
  }
  if (url.pathname === "/api/content/lists/1/") {
    return json(response, 200, list, headers);
  }
  if (url.pathname === "/api/content/lists/3/") {
    return json(response, 200, publicList, headers);
  }
  if (url.pathname === "/api/content/lists/4/") {
    return json(response, 404, { detail: "Not found" }, headers);
  }
  if (url.pathname === "/api/content/lists/1/stats/") {
    return json(
      response,
      200,
      {
        total_items: 0,
        pending_items: 0,
        completed_items: 0,
        member_count: 1,
        content_types: {},
      },
      headers,
    );
  }
  if (url.pathname === "/api/content/lists/1/items/") {
    return json(response, 200, { metadata: pagination, results: [] }, headers);
  }
  if (
    url.pathname === "/api/content/ratings/" &&
    request.method === "POST"
  ) {
    const body = await readJson(request);
    state.rating = {
      id: 7,
      user,
      content_item: contentItem,
      score: String(body.score),
      comment: body.comment ?? "",
      spoiler: body.spoiler === true,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    state.tracking = {
      content_id: 1,
      status: "completed",
      last_completed_at: now,
      is_favorite: false,
      favorited_at: null,
      created_at: now,
      updated_at: now,
    };
    return json(response, 201, state.rating, headers);
  }
  if (url.pathname === "/api/content/ratings/") {
    return json(
      response,
      200,
      {
        metadata: {
          ...pagination,
          count: state.rating && state.rating.is_active ? 1 : 0,
        },
        results:
          state.rating && state.rating.is_active ? [state.rating] : [],
      },
      headers,
    );
  }
  if (
    url.pathname === "/api/content/tracking/1/" &&
    request.method === "PUT"
  ) {
    const body = await readJson(request);
    const shouldPromptRating =
      body.status === "completed" && state.rating === null;
    state.tracking = {
      content_id: 1,
      status: body.status,
      last_completed_at: body.status === "completed" ? now : null,
      is_favorite: state.tracking?.is_favorite ?? false,
      favorited_at: state.tracking?.favorited_at ?? null,
      created_at: now,
      updated_at: now,
      should_prompt_rating: shouldPromptRating,
    };
    return json(response, 200, state.tracking, headers);
  }
  if (
    url.pathname === "/api/content/tracking/1/" &&
    request.method === "DELETE"
  ) {
    state.tracking = null;
    if (state.rating) state.rating.is_active = false;
    response.writeHead(204, headers);
    return response.end();
  }
  if (
    url.pathname === "/api/content/tracking/1/favorite/" &&
    request.method === "PATCH"
  ) {
    if (state.favoriteLimit) {
      return json(
        response,
        409,
        { error: "FAVORITE_LIMIT_REACHED", message: "Favorite limit reached" },
        headers,
      );
    }
    const body = await readJson(request);
    state.tracking = {
      ...state.tracking,
      is_favorite: body.is_favorite === true,
      favorited_at: body.is_favorite === true ? now : null,
      updated_at: now,
    };
    return json(response, 200, state.tracking, headers);
  }
  if (url.pathname === "/api/content/1/") {
    if (!canReadCatalogDetail(request)) {
      return json(response, 403, { detail: "fixture catalog visitor required" }, headers);
    }
    if (state.detailDelayMs > 0) {
      await delay(state.detailDelayMs);
    }
    if (state.detailStatus !== 200) {
      return json(
        response,
        state.detailStatus,
        { detail: "fixture detail failure" },
        headers,
      );
    }
    const authenticated = Boolean(request.headers.authorization);
    return json(
      response,
      200,
      {
        ...contentItem,
        current_user_rating: authenticated ? state.rating : null,
        current_user_tracking: authenticated ? state.tracking : null,
      },
      headers,
    );
  }
  if (url.pathname === "/api/content/2/") {
    if (!canReadCatalogDetail(request)) {
      return json(response, 403, { detail: "fixture catalog visitor required" }, headers);
    }
    return json(response, 200, noArtworkContentItem, headers);
  }
  if (
    url.pathname === "/api/content/resolve-ids/" &&
    request.method === "POST"
  ) {
    const isAuthenticated =
      request.headers.authorization === "Bearer fixture-access";
    if (!isTrustedCatalogService(request) && !isAuthenticated) {
      return json(response, 403, { detail: "fixture catalog access denied" }, headers);
    }
    const body = await readJson(request);
    return json(
      response,
      200,
      {
        results: (body.items ?? []).map((item) => ({
          id: 1,
          source_api: item.source_api,
          external_id: item.external_id,
          content_type: item.content_type,
        })),
      },
      headers,
    );
  }
  if (
    url.pathname === "/api/content/items/get_or_create/" &&
    request.method === "POST"
  ) {
    return json(response, 200, contentItem, headers);
  }

  return json(response, 404, { detail: "fixture route not found" }, headers);
});

const proxy = createServer((request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${proxyPort}`);
  const requestId = request.headers["x-request-id"]?.trim() || randomUUID();
  record("proxy", request, url, requestId);
  const headers = {
    ...corsHeaders(requestId),
    "X-Cache": state.cacheStatus,
    "Server-Timing": "provider;dur=12",
  };

  if (url.pathname === "/v1/proxy/homepage") {
    const current = state.cacheStatus;
    state.cacheStatus = "HIT";
    return json(response, 200, homepage, { ...headers, "X-Cache": current });
  }
  if (url.pathname === "/v1/proxy/search") {
    const allowAdult = url.searchParams.get("adult") === "include";
    return json(response, 200, allowAdult ? adultSearch : search, {
      ...headers,
      "X-Cache": "BYPASS",
      "X-Content-Policy": allowAdult ? "adult-include" : "adult-exclude",
    });
  }
  if (url.pathname === "/v1/proxy/browse") {
    return json(response, 200, browseResponse(url), {
      ...headers,
      "X-Cache": "MISS",
      "X-Content-Policy": "adult-exclude",
    });
  }
  return json(response, 404, { error: "fixture route not found" }, headers);
});

core.listen(corePort, "127.0.0.1");
proxy.listen(proxyPort, "127.0.0.1");

function shutdown() {
  core.close();
  proxy.close();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
