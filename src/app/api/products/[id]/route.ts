import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

async function proxyProduct(request: Request, context: Ctx) {
  const { search } = new URL(request.url);
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  return proxyToGo(`/api/products/${encodeURIComponent(context.params.id)}${search}`, {
    method,
    headers: forwardAuthHeaders(request),
    body: hasBody ? await request.arrayBuffer() : undefined,
  });
}

export const GET = proxyProduct;
export const PUT = proxyProduct;
export const DELETE = proxyProduct;
