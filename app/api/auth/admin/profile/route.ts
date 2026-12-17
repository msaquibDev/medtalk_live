import { getApiBaseUrl } from "@/lib/admin-auth";
import { adminProfileError, forwardAdminProfile, getAdminProfileToken } from "@/lib/admin-profile-api";

const allowedFields = new Set(["fullName", "mobile", "affiliation", "specialityId"]);

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return adminProfileError("Please provide a valid profile request.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return adminProfileError("Please provide a valid profile request.", 400);
  }
  const record = body as Record<string, unknown>;
  const keys = Object.keys(record);
  if (!keys.length || keys.some((key) => !allowedFields.has(key))) {
    return adminProfileError("Only name, mobile, affiliation, and speciality can be updated.", 400);
  }
  const token = await getAdminProfileToken().catch(() => null);
  if (!token) return adminProfileError("Admin authentication is required.", 401);
  try {
    const response = await fetch(`${getApiBaseUrl()}/auth/profile`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(record),
      cache: "no-store",
    });
    return await forwardAdminProfile(response);
  } catch {
    return adminProfileError("Could not reach the profile service.", 502);
  }
}
