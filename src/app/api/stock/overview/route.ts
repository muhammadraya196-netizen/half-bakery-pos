import { forwardAuthHeaders, proxyToGo } from "@/lib/go-api";

export const dynamic = "force-dynamic";

/** Ringkasan stok dari API Go, sama dengan sumber POS. */
export async function GET(request: Request) {
  const { search } = new URL(request.url);
  return proxyToGo(`/api/stock/overview${search}`, {
    method: "GET",
    headers: forwardAuthHeaders(request),
  });
}
