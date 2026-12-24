import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken, isCouponDate } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string }> };
const acceptedFileName = /\.(xlsx|csv)$/i;

export async function POST(request: Request, context: Context) {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId } = await context.params;

  let uploadedFile: FormDataEntryValue | null;
  let couponExpiryDate: FormDataEntryValue | null;
  try {
    const formData = await request.formData();
    uploadedFile = formData.get("file");
    couponExpiryDate = formData.get("couponExpiryDate");
  } catch {
    return couponError("Choose an Excel/CSV file and expiry date to import coupons.", 400);
  }
  if (!(uploadedFile instanceof File) || !uploadedFile.name || !acceptedFileName.test(uploadedFile.name)) {
    return couponError("Choose an Excel (.xlsx) or CSV file to import.", 400);
  }
  if (!isCouponDate(couponExpiryDate)) {
    return couponError("Choose a valid coupon expiry date (YYYY-MM-DD).", 400);
  }

  const body = new FormData();
  body.append("file", uploadedFile, uploadedFile.name);
  body.append("couponExpiryDate", couponExpiryDate);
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
