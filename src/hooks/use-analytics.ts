import { useQuery } from "@tanstack/react-query";
import { getAuthHeaders } from "@/lib/auth-headers";
import type { AnalyticsData } from "@/types";

export function useAnalytics() {
  return useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const response = await fetch("/api/analytics", {
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: "Request failed" }));
        throw new Error(error.message || `HTTP ${response.status}`);
      }
      return response.json() as Promise<AnalyticsData>;
    },
    refetchInterval: 30000,
  });
}
