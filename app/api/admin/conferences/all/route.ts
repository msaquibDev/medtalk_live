import { conferenceError, conferenceResponse, conferencesUrl, getConferenceAdminToken } from "@/lib/admin-conferences-api";

export async function GET(request: Request) {
  const token = await getConferenceAdminToken();
  if (!token) return conferenceError("Please sign in again.", 401);
  try {
    const query = new URL(request.url).search;
    return conferenceResponse(await fetch(conferencesUrl(`/all${query}`), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }));
  } catch {
    return conferenceError("Could not reach the conference service. Try again shortly.", 502);
  }
}
