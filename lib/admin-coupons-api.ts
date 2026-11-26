import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE, getApiBaseUrl } from "@/lib/admin-auth";

export async function getCouponAdminToken() {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

export function conferenceCouponsUrl(conferenceId: string, suffix = "") {
  return `${getApiBaseUrl()}/conferences/${encodeURIComponent(conferenceId)}/coupons${suffix}`;
}

export async function couponResponse(response: Response) {
  const body = await response.text();
  return new NextResponse(body || null, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export function couponError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}
