const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  profileImage?: string | null;
  roles: string[];
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Storage can throw (private browsing, blocked storage), so keep an in-memory copy too.
let memAccess: string | null = null;
let memRefresh: string | null = null;

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export const tokens = {
  get access() {
    return memAccess ?? readStorage("eh_access");
  },
  get refresh() {
    return memRefresh ?? readStorage("eh_refresh");
  },
  set(access: string, refresh: string) {
    memAccess = access;
    memRefresh = refresh;
    writeStorage("eh_access", access);
    writeStorage("eh_refresh", refresh);
  },
  clear() {
    memAccess = null;
    memRefresh = null;
    writeStorage("eh_access", null);
    writeStorage("eh_refresh", null);
  },
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403) return "You don't have permission to do that.";
    return err.message;
  }
  return "Can't reach the server. Check your connection and try again.";
}

async function toError(res: Response): Promise<ApiError> {
  let body: { message?: string; errors?: Record<string, string> } | null = null;
  try {
    body = await res.json();
  } catch {
    /* empty body */
  }
  const fallback =
    res.status === 401 ? "Please log in to continue." : "Something went wrong. Please try again.";
  return new ApiError(res.status, body?.message || fallback, body?.errors);
}

// Refresh tokens are single-use on the backend, so two refreshes at once would
// look like token theft and end the session. Share one in-flight request.
let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: refresh }),
        });
        if (!res.ok) {
          tokens.clear();
          return false;
        }
        const data = (await res.json()) as AuthResponse;
        tokens.set(data.accessToken, data.refreshToken);
        return true;
      } catch {
        return false; // offline: keep the tokens and try again later
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

type Options = { method?: string; body?: unknown; auth?: boolean };

/** Sends a request; with auth, retries once after refreshing an expired access token. */
async function send(path: string, method: string, auth: boolean, body?: BodyInit, contentType?: string) {
  const go = () => {
    const headers: Record<string, string> = {};
    if (contentType) headers["Content-Type"] = contentType;
    const token = tokens.access;
    if (auth && token) headers["Authorization"] = `Bearer ${token}`;
    return fetch(`${API_BASE}${path}`, { method, headers, body });
  };
  let res = await go();
  if (res.status === 401 && auth && (await refreshTokens())) res = await go();
  if (!res.ok) throw await toError(res);
  return res;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, auth = false } = options;
  const res = await send(
    path,
    method,
    auth,
    body !== undefined ? JSON.stringify(body) : undefined,
    body !== undefined ? "application/json" : undefined
  );
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Multipart upload (photos, images). Always authenticated. */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const res = await send(path, "POST", true, form);
  return (await res.json()) as T;
}

/** Downloads an authenticated file (e.g. a PDF receipt) and saves it in the browser. */
export async function apiDownload(path: string, filename: string): Promise<void> {
  const res = await send(path, "GET", true);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Uploads one image for staff forms and returns its URL. */
export async function uploadImage(file: File, folder = "general"): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  const res = await apiUpload<{ url: string }>("/uploads/image", form);
  return res.url;
}
