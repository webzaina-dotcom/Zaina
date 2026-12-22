const BASE = "/api"; // same origin: Vercel rewrite in production, Vite proxy locally

export type User = { id: string; name: string; email?: string };

export async function api<T>(path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new Error("Server is not reachable. Is the backend running?"); });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Too many attempts or a server error. Try later.");
  return data as T;
}
