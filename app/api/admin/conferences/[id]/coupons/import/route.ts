import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string }> };
const acceptedFileName = /\.(xlsx|csv)$/i;

export async function POST(request: Request, context: Context) {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId } = await context.params;

  let uploadedFile: FormDataEntryValue | null;
  try {
    uploadedFile = (await request.formData()).get("file");
  } catch {
    return couponError("Choose an Excel (.xlsx) or CSV file to import.", 400);
  }
  if (!(uploadedFile instanceof File) || !uploadedFile.name || !acceptedFileName.test(uploadedFile.name)) {
    return couponError("Choose an Excel (.xlsx) or CSV file to import.", 400);
  }

  const body = new FormData();
  body.append("file", uploadedFile, uploadedFile.name);
  try {
    return couponResponse(await fetch(conferenceCouponsUrl(conferenceId, "/import"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    }));
  } catch {
    return couponError("Could not reach the coupon service. Try again shortly.", 502);
  }
}
