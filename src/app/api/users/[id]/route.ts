import { proxyToGo, forwardAuthHeaders } from "@/lib/go-api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Proxy detail / ubah / hapus / reset-password user → API Go. */
export async function GET(request: Request, context: Ctx) {
  const { id } = await context.params;
  const { search } = new URL(request.url);
  return proxyToGo(`/api/users/${encodeURIComponent(id)}${search}`, {
    method: "GET",
    headers: forwardAuthHeaders(request),
  });
}

export async function PUT(request: Request, context: Ctx) {
  const { id } = await context.params;
  const body = await request.text();
  return proxyToGo(`/api/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      ...forwardAuthHeaders(request),
      "Content-Type": "application/json",
    },
    body,
  });
}

export async function PATCH(request: Request, context: Ctx) {
  const { id } = await context.params;
  const body = await request.text();
  return proxyToGo(`/api/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      ...forwardAuthHeaders(request),
      "Content-Type": "application/json",
    },
    body,
  });
}

export async function DELETE(request: Request, context: Ctx) {
  const { id } = await context.params;
  return proxyToGo(`/api/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: forwardAuthHeaders(request),
  });
}
