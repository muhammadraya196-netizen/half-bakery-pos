import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyToGo("/api/leave-summary", {
    method: "GET",
    headers: forwardAuthHeaders(request),
    timeoutMs: 30000,
  });
}
