import { getApiBaseUrl } from "@/lib/admin-auth";
import { adminProfileError, forwardAdminProfile, getAdminProfileToken } from "@/lib/admin-profile-api";

export async function PUT(request: Request) {
  let imageForm: FormData;
  try {
    imageForm = await request.formData();
  } catch {
    return adminProfileError("Select a profile image to upload.", 400);
  }
  const image = imageForm.get("profileImage");
  if (!image || typeof image === "string") {
    return adminProfileError("Select a profile image to upload.", 400);
  }
  const token = await getAdminProfileToken().catch(() => null);
  if (!token) return adminProfileError("Admin authentication is required.", 401);
  const body = new FormData();
  body.set("profileImage", image, image.name);
  try {
    const response = await fetch(`${getApiBaseUrl()}/auth/profile-image`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    });
    return await forwardAdminProfile(response);
  } catch {
    return adminProfileError("Could not reach the profile image service.", 502);
  }
}

export async function DELETE() {
  const token = await getAdminProfileToken().catch(() => null);
  if (!token) return adminProfileError("Admin authentication is required.", 401);
  try {
    const response = await fetch(`${getApiBaseUrl()}/auth/profile-image`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return await forwardAdminProfile(response);
  } catch {
    return adminProfileError("Could not reach the profile image service.", 502);
  }
}
