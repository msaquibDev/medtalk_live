import { conferenceHallsUrl, getHallAdminToken, hallError, hallResponse } from "@/lib/admin-halls-api";

type Context = { params: Promise<{ id: string; slug: string }> };

async function forward(request: Request, context: Context, method: "GET" | "PUT" | "DELETE") {
  const token = await getHallAdminToken();
  if (!token) return hallError("Please sign in again.", 401);
  const { id: conferenceId, slug } = await context.params;
  try {
    return hallResponse(await fetch(
      conferenceHallsUrl(conferenceId, `/slug/${encodeURIComponent(slug)}`),
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(method === "PUT" ? { "Content-Type": "application/json" } : {}),
        },
        body: method === "PUT" ? await request.text() : undefined,
        cache: "no-store",
      },
    ));
  } catch {
    return hallError("Could not reach the hall service. Try again shortly.", 502);
  }
}

export const GET = (request: Request, context: Context) => forward(request, context, "GET");
export const PUT = (request: Request, context: Context) => forward(request, context, "PUT");
export const DELETE = (request: Request, context: Context) => forward(request, context, "DELETE");
