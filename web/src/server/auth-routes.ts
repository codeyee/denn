import {
  AUTH_ACCESS_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_UPSTREAM_TIMEOUT_MS,
} from "@/lib/auth/constants";
import { getApiUrl } from "@/lib/env";
import type { Profile } from "@/lib/types";
import {
  clearAuthCookies,
  extractUpstreamCookie,
  getAccessToken,
  getSettledRefreshToken,
  refreshAuthCookies,
  setAuthCookies,
} from "@/server/auth-cookies";
import { getLogicalRequestId } from "@/server/proxy";
import {
  readLimitedJson,
  RequestBodyTooLargeError,
} from "@/server/request-security";

interface AuthSuccessPayload {
  user: Profile;
  access: string;
  refresh: string;
}

export function jsonResponse(
  data: unknown,
  status: number,
  headers: HeadersInit = {},
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "cache-control": "no-store",
      "content-type": "application/json",
      ...headers,
    },
  });
}

export function csrfFailure() {
  return jsonResponse(
    { error: "CSRF_FAILED", detail: "Invalid or missing CSRF token." },
    403,
  );
}

export async function createAuthenticatedSession(
  request: Request,
  endpoint: "login" | "register",
) {
  let body: unknown;
  try {
    body = await readLimitedJson(request, 16_384);
  } catch (error) {
    return jsonResponse(
      {
        error:
          error instanceof RequestBodyTooLargeError
            ? "REQUEST_TOO_LARGE"
            : "INVALID_JSON",
        detail:
          error instanceof RequestBodyTooLargeError
            ? "Request body is too large."
            : "Request body must be valid JSON.",
      },
      error instanceof RequestBodyTooLargeError ? 413 : 400,
    );
  }

  const requestId = getLogicalRequestId();
  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}/auth/${endpoint}/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-Id": requestId,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(AUTH_UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: "auth_upstream_unavailable",
        request_id: requestId,
        endpoint,
        error:
          error instanceof Error ? error.name : "UnknownError",
      }),
    );
    return jsonResponse(
      {
        error: "AUTH_UPSTREAM_UNAVAILABLE",
        detail: "Authentication service is temporarily unavailable.",
      },
      502,
      { "x-request-id": requestId },
    );
  }
  const payload = (await response.json().catch(() => ({}))) as Partial<
    AuthSuccessPayload
  >;

  if (!response.ok) {
    return jsonResponse(payload, response.status, {
      "x-request-id": requestId,
    });
  }

  const access =
    extractUpstreamCookie(response, AUTH_ACCESS_COOKIE) ?? payload.access;
  const refresh =
    extractUpstreamCookie(response, AUTH_REFRESH_COOKIE) ?? payload.refresh;
  if (!payload.user || !access || !refresh) {
    clearAuthCookies();
    return jsonResponse(
      {
        error: "INVALID_AUTH_RESPONSE",
        detail: "Authentication service returned an incomplete session.",
      },
      502,
      { "x-request-id": requestId },
    );
  }

  setAuthCookies({ access, refresh });
  return jsonResponse({ user: payload.user }, response.status, {
    "x-request-id": requestId,
  });
}

export async function destroyAuthenticatedSession(everywhere: boolean) {
  return everywhere ? signOutEverywhere() : signOut();
}

async function signOut() {
  try {
    const refresh = await getSettledRefreshToken();
    if (refresh) {
      // The refresh token is the credential here: the access token expires
      // after an hour, and logout has to work after that too.
      const response = await postToCore("logout", { refresh });
      if (!response.ok) logSignOutFailure("logout", response.status);
    }
  } catch (error) {
    logSignOutFailure("logout", error);
  } finally {
    clearAuthCookies();
  }
  return jsonResponse({ detail: "Successfully signed out." }, 200);
}

// Unlike signOut, this reports a failure and keeps the cookies: the user has to
// know that the other sessions are still open, and be able to try again.
async function signOutEverywhere() {
  try {
    const current = getAccessToken();
    let response = current
      ? await postToCore("logout-all", {}, current)
      : null;
    if (!response || response.status === 401) {
      const renewed = await refreshAuthCookies();
      response = renewed ? await postToCore("logout-all", {}, renewed) : null;
    }
    if (!response) {
      return jsonResponse(
        {
          error: "SESSION_EXPIRED",
          detail:
            "Your session expired. Log in again to sign out everywhere.",
        },
        401,
      );
    }
    if (response.ok) {
      clearAuthCookies();
      return jsonResponse({ detail: "Signed out from all sessions." }, 200);
    }
    logSignOutFailure("logout-all", response.status);
  } catch (error) {
    logSignOutFailure("logout-all", error);
  }
  return jsonResponse(
    {
      error: "LOGOUT_ALL_FAILED",
      detail: "Could not sign out from all sessions. Please try again.",
    },
    502,
  );
}

function postToCore(
  endpoint: "logout" | "logout-all",
  body: Record<string, string>,
  access?: string,
) {
  return fetch(`${getApiUrl()}/auth/${endpoint}/`, {
    method: "POST",
    headers: {
      ...(access ? { Authorization: `Bearer ${access}` } : {}),
      "Content-Type": "application/json",
      "X-Request-Id": getLogicalRequestId(),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(3_000),
  });
}

function logSignOutFailure(endpoint: string, cause: unknown) {
  console.error(
    JSON.stringify({
      level: "error",
      msg: "sign_out_failed",
      request_id: getLogicalRequestId(),
      endpoint,
      error: cause instanceof Error ? cause.name : String(cause),
    }),
  );
}
