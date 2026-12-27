import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

/** Dashboard membaca analitik dari API Go, sumber data operasional POS. */
export async function GET(request: Request) {
  const { search } = new URL(request.url);
  return proxyToGo(`/api/analytics${search}`, {
    method: "GET",
    headers: forwardAuthHeaders(request),
  });
}
