import { conferenceError, conferenceResponse, conferencesUrl, getConferenceAdminToken } from "@/lib/admin-conferences-api";

type Context = { params: Promise<{ slug: string }> };

async function forward(request: Request, context: Context, method: "GET" | "PUT" | "DELETE") {
  const token = await getConferenceAdminToken();
  if (!token) return conferenceError("Please sign in again.", 401);
  const { slug } = await context.params;
  try {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    const init: RequestInit = { method, headers, cache: "no-store" };
    if (method === "PUT") init.body = await request.formData();
    return conferenceResponse(await fetch(conferencesUrl(`/slug/${encodeURIComponent(slug)}`), init));
  } catch {
    return conferenceError("Could not reach the conference service. Try again shortly.", 502);
  }
}

export const GET = (request: Request, context: Context) => forward(request, context, "GET");
export const PUT = (request: Request, context: Context) => forward(request, context, "PUT");
export const DELETE = (request: Request, context: Context) => forward(request, context, "DELETE");
