import { conferenceHallsUrl, getHallAdminToken, hallError, hallResponse } from "@/lib/admin-halls-api";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const token = await getHallAdminToken();
  if (!token) return hallError("Please sign in again.", 401);
  const { id: conferenceId } = await context.params;
  try {
    const query = new URL(request.url).search;
    return hallResponse(await fetch(conferenceHallsUrl(conferenceId, `/active/all${query}`), {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    }));
  } catch {
    return hallError("Could not reach the hall service. Try again shortly.", 502);
  }
}
