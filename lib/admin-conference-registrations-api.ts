import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE, getApiBaseUrl } from "@/lib/admin-auth";

export async function getConferenceRegistrationAdminToken() {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

export function conferenceRegistrationsUrl(suffix = "") {
  return `${getApiBaseUrl()}/conference-registrations${suffix}`;
}

export async function conferenceRegistrationResponse(response: Response) {
  const body = await response.text();
  return new NextResponse(body || null, {
    status: response.status,
    headers: {
      "Content-Type":
        response.headers.get("content-type") || "application/json",
    },
  });
}

export function conferenceRegistrationError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}
