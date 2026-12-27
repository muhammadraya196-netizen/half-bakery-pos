import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { search } = new URL(request.url);
  return proxyToGo(`/api/hr-dashboard${search}`, {
    method: "GET",
    headers: forwardAuthHeaders(request),
  });
}
