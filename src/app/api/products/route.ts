import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

async function proxyProducts(request: Request) {
  const { search } = new URL(request.url);
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  return proxyToGo(`/api/products${search}`, {
    method,
    headers: forwardAuthHeaders(request),
    body: hasBody ? await request.arrayBuffer() : undefined,
  });
}

export const GET = proxyProducts;
export const POST = proxyProducts;
