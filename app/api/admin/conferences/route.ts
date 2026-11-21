import { conferenceError, conferenceResponse, conferencesUrl, getConferenceAdminToken } from "@/lib/admin-conferences-api";

export async function GET(request: Request) {
  const token = await getConferenceAdminToken();
  if (!token) return conferenceError("Please sign in again.", 401);
  try {
    const query = new URL(request.url).search;
    const upstream = await fetch(conferencesUrl(query), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    return conferenceResponse(upstream);
  } catch {
    return conferenceError("Could not reach the conference service. Try again shortly.", 502);
  }
}

export async function POST(request: Request) {
  const token = await getConferenceAdminToken();
  if (!token) return conferenceError("Please sign in again.", 401);
  try {
    const form = await request.formData();
    const upstream = await fetch(conferencesUrl(), { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, cache: "no-store" });
    return conferenceResponse(upstream);
  } catch {
    return conferenceError("Could not reach the conference service. Try again shortly.", 502);
  }
}
