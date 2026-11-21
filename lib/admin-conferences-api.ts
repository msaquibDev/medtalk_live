import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE, getApiBaseUrl } from "@/lib/admin-auth";

export async function getConferenceAdminToken() {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

export function conferencesUrl(suffix = "") {
  return `${getApiBaseUrl()}/conferences${suffix}`;
}

export async function conferenceResponse(response: Response) {
  const body = await response.text();
  return new NextResponse(body || null, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export function conferenceError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export function publicConferencesUrl(path = "") {
  return `${getApiBaseUrl()}/conferences/public${path}`;
}
