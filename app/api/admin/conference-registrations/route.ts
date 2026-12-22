import {
  conferenceRegistrationError,
  conferenceRegistrationResponse,
  conferenceRegistrationsUrl,
  getConferenceRegistrationAdminToken,
} from "@/lib/admin-conference-registrations-api";

export async function GET(request: Request) {
  const token = await getConferenceRegistrationAdminToken();
  if (!token) return conferenceRegistrationError("Please sign in again.", 401);
  try {
    const upstream = await fetch(
      conferenceRegistrationsUrl(new URL(request.url).search),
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
