import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/admin-auth";
import { getAdminToken } from "@/lib/admin-specialities-api";

export async function getAdminProfileToken() {
  const token = await getAdminToken();
  if (!token) return null;
  const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as {
    success?: boolean;
    data?: { user?: { role?: unknown } };
  } | null;
  return response.ok && payload?.success === true && payload.data?.user?.role === "admin"
    ? token
    : null;
}

export function adminProfileError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function forwardAdminProfile(response: Response) {
  const payload = await response.json().catch(() => null);
  return NextResponse.json(payload ?? { success: response.ok }, { status: response.status });
}
