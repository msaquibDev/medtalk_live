import { conferenceHallsUrl, getHallAdminToken, hallError, hallResponse } from "@/lib/admin-halls-api";

type Context = { params: Promise<{ id: string; hallId: string }> };

async function forward(request: Request, context: Context, method: "GET" | "PUT" | "DELETE") {
  const token = await getHallAdminToken();
  if (!token) return hallError("Please sign in again.", 401);
  const { id: conferenceId, hallId } = await context.params;
  try {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    const init: RequestInit = { method, headers, cache: "no-store" };
    if (method === "PUT") {
      headers["Content-Type"] = "application/json";
      init.body = await request.text();
    }
    return hallResponse(await fetch(conferenceHallsUrl(conferenceId, `/${encodeURIComponent(hallId)}`), init));
  } catch {
    return hallError("Could not reach the hall service. Try again shortly.", 502);
  }
}

export const GET = (request: Request, context: Context) => forward(request, context, "GET");
export const PUT = (request: Request, context: Context) => forward(request, context, "PUT");
export const DELETE = (request: Request, context: Context) => forward(request, context, "DELETE");
