import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/admin-auth";

type Context = { params: Promise<{ conferenceSlug: string }> };

export async function GET(request: Request, context: Context) {
  const { conferenceSlug } = await context.params;
  try {
    const upstream = await fetch(
      `${getApiBaseUrl()}/questions/public/conferences/slug/${encodeURIComponent(conferenceSlug)}${new URL(request.url).search}`,
      { cache: "no-store" },
    );
    const body = await upstream.text();
    return new NextResponse(body || null, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Could not reach the questions service." },
      { status: 502 },
    );
  }
}
