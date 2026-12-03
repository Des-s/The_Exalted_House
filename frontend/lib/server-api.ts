/**
 * Fetches public data while rendering on the server (good for SEO and first paint).
 * Inside Docker the server reaches the backend by its service name (API_INTERNAL_URL),
 * while browsers use NEXT_PUBLIC_API_BASE_URL.
 */
const SERVER_API = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, { cache: "no-store" });
    if (!res.ok || res.status === 204) return null;
    return (await res.json()) as T;
  } catch {
    return null; // backend unreachable: render the page without this data
  }
}
