import {
  conferenceRegistrationError,
  conferenceRegistrationResponse,
  conferenceRegistrationsUrl,
  getConferenceRegistrationAdminToken,
} from "@/lib/admin-conference-registrations-api";

type Context = { params: Promise<{ conferenceSlug: string }> };

export async function GET(request: Request, context: Context) {
  const token = await getConferenceRegistrationAdminToken();
  if (!token) return conferenceRegistrationError("Please sign in again.", 401);

  const { conferenceSlug } = await context.params;
  const search = new URL(request.url).search;
  try {
    const upstream = await fetch(
      conferenceRegistrationsUrl(
        `/conference/slug/${encodeURIComponent(conferenceSlug)}/users${search}`,
      ),
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );
    return conferenceRegistrationResponse(upstream);
  } catch {
    return conferenceRegistrationError(
      "Could not reach the conference registration service. Try again shortly.",
      502,
    );
  }
}
