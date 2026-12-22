import {
  conferenceRegistrationError,
  conferenceRegistrationResponse,
  conferenceRegistrationsUrl,
  getConferenceRegistrationAdminToken,
} from "@/lib/admin-conference-registrations-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ registrationId: string }> },
) {
  const token = await getConferenceRegistrationAdminToken();
  if (!token) return conferenceRegistrationError("Please sign in again.", 401);
  const { registrationId } = await params;
  try {
    const upstream = await fetch(
      conferenceRegistrationsUrl(`/${encodeURIComponent(registrationId)}`),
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
