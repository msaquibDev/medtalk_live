import { NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE, getApiBaseUrl } from "@/lib/admin-auth";
import { cookies } from "next/headers";

export async function getHallAdminToken() {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

export function conferenceHallsUrl(conferenceId: string, suffix = "") {
  return `${getApiBaseUrl()}/conferences/${encodeURIComponent(conferenceId)}/halls${suffix}`;
}

export async function hallResponse(response: Response) {
  const body = await response.text();
  return new NextResponse(body || null, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export function hallError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}
