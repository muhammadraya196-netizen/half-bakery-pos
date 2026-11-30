import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

type Ctx = { params: { path: string[] } };

async function handle(request: Request, ctx: Ctx) {
  const path = ctx.params.path?.join("/") ?? "";
  const url = new URL(request.url);
  const target = `/api/warehouse/${path}${url.search}`;
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  return proxyToGo(target, {
    method,
    headers: forwardAuthHeaders(request),
    body: hasBody ? await request.arrayBuffer() : undefined,
  });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
