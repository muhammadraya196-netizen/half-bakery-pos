/**
 * Base URL API Go (server-side).
 * Digunakan oleh route Next.js sebagai proxy agar browser tidak memanggil :8080 langsung.
 */
export const GO_API_BASE = (
  process.env.GO_API_URL ||
  process.env.NEXT_PUBLIC_GO_API_URL ||
  "http://localhost:8080"
).replace(/\/$/, "");

/** Header yang diteruskan dari browser ke API Go. */
export function forwardAuthHeaders(request: Request): HeadersInit {
  const headers: Record<string, string> = {};
  const authorization =
    request.headers.get("authorization") ||
    request.headers.get("Authorization");
  const userId =
    request.headers.get("x-user-id") || request.headers.get("X-User-Id");
  const userRole =
    request.headers.get("x-user-role") || request.headers.get("X-User-Role");
  if (authorization) headers.Authorization = authorization;
  if (userId) headers["X-User-Id"] = userId;
  if (userRole) headers["X-User-Role"] = userRole;
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  return headers;
}

/**
 * Proxy request ke API Go. Mengembalikan Response siap dikirim ke client.
 * Timeout mencegah UI loading menggantung.
 */
export async function proxyToGo(
  pathWithQuery: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 15000, ...rest } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const upstream = await fetch(`${GO_API_BASE}${pathWithQuery}`, {
      ...rest,
      signal: controller.signal,
      cache: "no-store",
    });
    const body = await upstream.arrayBuffer();
    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    return new Response(body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    const aborted =
      error instanceof Error &&
      (error.name === "AbortError" || error.message.includes("aborted"));
    return Response.json(
      {
        message: aborted
          ? "Koneksi ke server stok timeout. Pastikan API Go (:8080) berjalan."
          : "Tidak dapat terhubung ke server stok. Pastikan API Go (:8080) berjalan.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}
