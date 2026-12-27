/**
 * Base URL API backend.
 * - Kosong / tidak di-set → request relatif ke Next.js (`/api/...`) → proxy API Go.
 * - Diisi (mis. http://localhost:8080) → API eksternal.
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? ""
).replace(/\/$/, "");

function resolveUrl(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Client HTTP ke API Go.
 * Tidak mengirim header Authorization — API tidak memakai token.
 */
export const api = {
  get: <T>(url: string) =>
    fetch(resolveUrl(url)).then((res) => handleResponse<T>(res)),

  post: <T>(url: string, data: unknown) =>
    fetch(resolveUrl(url), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<T>(res)),

  put: <T>(url: string, data: unknown) =>
    fetch(resolveUrl(url), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<T>(res)),

  patch: <T>(url: string, data: unknown) =>
    fetch(resolveUrl(url), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<T>(res)),

  delete: <T>(url: string) =>
    fetch(resolveUrl(url), { method: "DELETE" }).then((res) =>
      handleResponse<T>(res)
    ),
};
