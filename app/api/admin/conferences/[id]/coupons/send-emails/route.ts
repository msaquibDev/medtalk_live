import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: Context) {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId } = await context.params;
  try {
    return couponResponse(await fetch(conferenceCouponsUrl(conferenceId, "/send-emails"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }));
  } catch {
    return couponError("Could not reach the coupon email service. Try again shortly.", 502);
  }
}
