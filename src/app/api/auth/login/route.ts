import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations/auth";
import { GO_API_BASE } from "@/lib/go-api";
import { defaultMenuAccess } from "@/lib/menu-access";
import type { UserRole } from "@/types";

/**
 * Proxy login ke API Go (Railway Postgres).
 * Menghindari autentikasi ke DB lokal Next yang tidak berisi akun staff.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || "Validasi gagal" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const loginId = email.trim();

    let upstream: Response;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        upstream = await fetch(`${GO_API_BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            login: loginId,
            email: loginId,
            password,
          }),
          cache: "no-store",
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return NextResponse.json(
        {
          message:
            "Tidak dapat terhubung ke server login. Pastikan API Go (:8080) berjalan.",
        },
        { status: 502 }
      );
    }

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message =
        payload && typeof payload === "object" && "message" in payload
          ? String((payload as { message?: unknown }).message || "")
          : "";
      return NextResponse.json(
        {
          message:
            message ||
            (upstream.status === 401
              ? "Username atau password salah"
              : "Terjadi gangguan pada server"),
        },
        { status: upstream.status }
      );
    }

    const userRaw =
      payload && typeof payload === "object" && "user" in payload
        ? (payload as { user: Record<string, unknown> }).user
        : null;
    const token =
      payload && typeof payload === "object" && "token" in payload
        ? String((payload as { token?: unknown }).token || "")
        : "";

    if (!userRaw || typeof userRaw !== "object") {
      return NextResponse.json(
        { message: "Terjadi gangguan pada server" },
        { status: 502 }
      );
    }

    const role = String(userRaw.role || "") as UserRole;
    let menuAccess = Array.isArray(userRaw.menuAccess)
      ? userRaw.menuAccess.map(String)
      : [];
    // API lama mungkin belum mengirim menuAccess — isi default berdasarkan role.
    if (menuAccess.length === 0 && role) {
      menuAccess = defaultMenuAccess(role);
    }

    if (menuAccess.length === 0) {
      return NextResponse.json(
        { message: "Akun belum memiliki akses" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      token,
      user: {
        id: String(userRaw.id || ""),
        name: String(userRaw.name || ""),
        email: String(userRaw.email || ""),
        username: userRaw.username ? String(userRaw.username) : undefined,
        role,
        menuAccess,
        token,
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Terjadi gangguan pada server" },
      { status: 500 }
    );
  }
}
