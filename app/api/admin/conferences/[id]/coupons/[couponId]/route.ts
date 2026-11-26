import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string; couponId: string }> };

async function forward(request: Request, context: Context, method: "GET" | "DELETE") {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId, couponId } = await context.params;
  try {
    return couponResponse(await fetch(conferenceCouponsUrl(conferenceId, `/${encodeURIComponent(couponId)}`), {
      method,
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }));
  } catch {
    return couponError("Could not reach the coupon service. Try again shortly.", 502);
  }
}

export const GET = (request: Request, context: Context) => forward(request, context, "GET");
export const DELETE = (request: Request, context: Context) => forward(request, context, "DELETE");
