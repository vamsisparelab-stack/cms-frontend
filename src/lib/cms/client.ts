import type {
  Draft,
  DraftContent,
  Publication,
  Issue,
  Health,
  PublicSnapshot,
} from "./types";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details: Issue[] = [],
    public requestId?: string,
    public authEndpoint = false,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export function cmsOrigin() {
  if (process.env.NODE_ENV === "development") return "http://localhost:4000";
  const value = process.env.NEXT_PUBLIC_CMS_URL?.trim();
  if (!value && process.env.NODE_ENV === "production")
    throw new ApiError(
      0,
      "Set NEXT_PUBLIC_CMS_URL to your backend origin and rebuild the frontend.",
    );
  const origin = value || "https://cms-backend-89u2.onrender.com";
  const parsed = new URL(origin);
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    parsed.pathname !== "/"
  )
    throw new ApiError(
      0,
      "NEXT_PUBLIC_CMS_URL must be an HTTP(S) origin, without /api/v1 or a path.",
    );
  return parsed.origin;
}
async function request<T>(
  path: string,
  options: {
    token?: string;
    method?: string;
    body?: unknown;
    etag?: string;
    ifNoneMatch?: string;
    signal?: AbortSignal;
  } = {},
) {
  const auth = path.startsWith("/auth/");
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.etag) headers["If-Match"] = options.etag;
  if (options.ifNoneMatch) headers["If-None-Match"] = options.ifNoneMatch;
  let response: Response;
  try {
    response = await fetch(`${auth ? "" : cmsOrigin()}/api/v1${path}`, {
      method: options.method || "GET",
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: auth ? "same-origin" : "omit",
      cache: "no-store",
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(60000)])
        : AbortSignal.timeout(60000),
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      0,
      "Cannot reach the CMS. Check the backend, network, and SITE_ORIGIN CORS setting. Your local edits are safe.",
    );
  }
  if (response.status === 204) return { data: undefined as T, etag: null };
  if (response.status === 304)
    return { data: undefined as T, etag: response.headers.get("ETag") };
  const raw = await response.text();
  let json;
  try {
    json = JSON.parse(raw);
  } catch {
    json = null;
  }
  if (!response.ok) {
    if (auth && response.status === 404) {
      throw new ApiError(
        404,
        "The CMS authentication endpoint is unavailable. Check the API version and frontend proxy.",
        [],
        json?.requestId,
        true,
      );
    }
    const message =
      response.status === 429
        ? "Too many sign-in attempts. Wait 15 minutes before trying again."
        : json?.error?.message || `CMS request failed (${response.status}).`;
    throw new ApiError(
      response.status,
      message,
      json?.error?.details || [],
      json?.requestId,
    );
  }
  if (!json)
    throw new ApiError(
      response.status,
      "The CMS returned an unexpected response.",
    );
  return { data: json as T, etag: response.headers.get("ETag") };
}
async function authenticate(path: string, body?: unknown) {
  const result = (
    await request<{
      data: { accessToken: string; expiresIn: number; tokenType: string };
    }>(path, {
      method: "POST",
      body,
    })
  ).data.data;
  if (
    !result?.accessToken ||
    result.tokenType !== "Bearer" ||
    !Number.isFinite(result.expiresIn) ||
    result.expiresIn <= 0
  ) {
    throw new ApiError(
      0,
      "The backend returned an invalid login session. Please try signing in again.",
    );
  }
  return result;
}

export const cms = {
  async vehicles(signal?: AbortSignal) {
    return (await request<{ data: string[] }>("/public/vehicles", { signal })).data.data;
  },
  async health(signal?: AbortSignal) {
    return (await request<Health>("/health", { signal })).data;
  },
  async publicHome(previous?: {
    snapshot: PublicSnapshot;
    etag: string | null;
  }) {
    const result = await request<PublicSnapshot>("/public/pages/home", {
      ifNoneMatch: previous?.etag || undefined,
    });
    if (!result.data) {
      if (previous) return previous;
      throw new ApiError(
        304,
        "No cached publication is available. Retry without a cache validator.",
      );
    }
    return { snapshot: result.data, etag: result.etag };
  },
  async login(email: string, password: string) {
    return authenticate("/auth/login", { email: email.trim().toLowerCase(), password });
  },
  async refresh() {
    return authenticate("/auth/refresh");
  },
  async logout(token: string) {
    await request("/auth/logout", { token, method: "POST" });
  },
  async home(token: string, signal?: AbortSignal) {
    return (await request<{ data: { id: string } }>("/content/home", { token, signal }))
      .data.data.id;
  },
  async draft(token: string, id: string, signal?: AbortSignal) {
    const result = await request<{ data: Draft }>(
      `/content/pages/${encodeURIComponent(id)}/draft`,
      { token, signal },
    );
    if (!result.etag || !/^"draft-[1-9]\d*"$/.test(result.etag))
      throw new ApiError(
        0,
        "Draft ETag is missing or invalid. Ensure the backend exposes the ETag header through CORS.",
      );
    return { draft: result.data.data, etag: result.etag };
  },
  async save(token: string, id: string, content: DraftContent, etag: string) {
    const result = await request<{ data: Draft }>(
      `/content/pages/${encodeURIComponent(id)}/draft`,
      { token, method: "PUT", body: content, etag },
    );
    if (!result.etag || !/^"draft-[1-9]\d*"$/.test(result.etag))
      throw new ApiError(
        0,
        "Save response has no ETag. Reload the saved draft before retrying.",
      );
    return { draft: result.data.data, etag: result.etag };
  },
  async publish(token: string, id: string, expectedRevision: number) {
    return (
      await request<{ data: Publication }>(
        `/content/pages/${encodeURIComponent(id)}/publish`,
        { token, method: "POST", body: { expectedRevision } },
      )
    ).data.data;
  },
};
