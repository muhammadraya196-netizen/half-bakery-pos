import { STOCK_API_BASE } from "@/lib/api/stock-api";
import { getAuthHeaders } from "@/lib/auth-headers";
import type {
  ManagedUser,
  UserActivity,
  UserQuery,
  UserResult,
  CreateUserPayload,
  UpdateUserPayload,
} from "@/types";

function buildUserQueryString(query: UserQuery): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.role && query.role !== "all") params.set("role", query.role);
  if (query.status && query.status !== "all") params.set("status", query.status);
  if (query.startDate) params.set("startDate", query.startDate);
  if (query.endDate) params.set("endDate", query.endDate);
  if (typeof query.limit === "number") params.set("limit", String(query.limit));
  if (typeof query.offset === "number") params.set("offset", String(query.offset));
  return params.toString();
}

async function userRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: HeadersInit = {
    ...(init?.headers ?? {}),
    ...getAuthHeaders(),
  };
  const response = await fetch(`${STOCK_API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    const message =
      error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : "";
    throw new Error(message || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** User API layer → API Go (Bearer / X-User dari sesi). */
export const userApi = {
  list(query: UserQuery): Promise<UserResult> {
    const qs = buildUserQueryString(query);
    return userRequest<UserResult>(`/api/users${qs ? `?${qs}` : ""}`);
  },

  detail(id: string): Promise<{ user: ManagedUser; activities: UserActivity[] }> {
    return userRequest<{ user: ManagedUser; activities: UserActivity[] }>(
      `/api/users/${id}`
    );
  },

  create(payload: CreateUserPayload & { confirmPassword: string }): Promise<ManagedUser> {
    return userRequest<ManagedUser>("/api/users", jsonInit("POST", payload));
  },

  update(
    id: string,
    payload: UpdateUserPayload & { password?: string; confirmPassword?: string }
  ): Promise<ManagedUser> {
    const body = { ...payload };
    if (!body.password) {
      delete body.password;
      delete body.confirmPassword;
    }
    return userRequest<ManagedUser>(`/api/users/${id}`, jsonInit("PUT", body));
  },

  remove(id: string): Promise<{ success: boolean }> {
    return userRequest<{ success: boolean }>(`/api/users/${id}`, { method: "DELETE" });
  },

  resetPassword(id: string, password: string): Promise<ManagedUser> {
    return userRequest<ManagedUser>(
      `/api/users/${id}`,
      jsonInit("PATCH", { action: "reset-password", password })
    );
  },

  toggleStatus(id: string): Promise<ManagedUser> {
    return userRequest<ManagedUser>(
      `/api/users/${id}`,
      jsonInit("PATCH", { action: "toggle-status" })
    );
  },
};
