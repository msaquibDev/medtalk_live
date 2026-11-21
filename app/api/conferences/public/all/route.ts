import { NextResponse } from "next/server";
import { publicConferencesUrl } from "@/lib/admin-conferences-api";

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).search;
    const response = await fetch(publicConferencesUrl(`/all${query}`), { cache: "no-store" });
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") || "application/json" } });
  } catch {
    return NextResponse.json({ success: false, message: "Could not reach the conference service." }, { status: 502 });
  }
}
