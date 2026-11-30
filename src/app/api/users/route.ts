import { proxyToGo, forwardAuthHeaders } from "@/lib/go-api";

export const dynamic = "force-dynamic";

/** Proxy daftar / buat user → API Go (sumber akun login). */
export async function GET(request: Request) {
  const { search } = new URL(request.url);
  return proxyToGo(`/api/users${search}`, {
    method: "GET",
    headers: forwardAuthHeaders(request),
  });
}

export async function POST(request: Request) {
  const body = await request.text();
  return proxyToGo("/api/users", {
    method: "POST",
    headers: {
      ...forwardAuthHeaders(request),
      "Content-Type": "application/json",
    },
    body,
  });
}
