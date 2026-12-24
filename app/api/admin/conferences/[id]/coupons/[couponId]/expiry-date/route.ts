import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken, isCouponDate } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string; couponId: string }> };

export async function PATCH(request: Request, context: Context) {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId, couponId } = await context.params;

  let body: { couponExpiryDate?: unknown };
  try {
    body = await request.json() as { couponExpiryDate?: unknown };
  } catch {
    return couponError("Provide a valid coupon expiry date.", 400);
  }
  const { couponExpiryDate } = body;
  if (
    couponExpiryDate !== null &&
    !isCouponDate(couponExpiryDate)
  ) {
    return couponError("Provide a valid coupon expiry date (YYYY-MM-DD) or null to clear it.", 400);
  }

  try {
    return couponResponse(await fetch(conferenceCouponsUrl(
      conferenceId,
      `/${encodeURIComponent(couponId)}/expiry-date`,
    ), {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ couponExpiryDate }),
      cache: "no-store",
    }));
  } catch {
    return couponError("Could not reach the coupon service. Try again shortly.", 502);
  }
}
