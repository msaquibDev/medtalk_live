import { conferenceCouponsUrl, couponError, couponResponse, getCouponAdminToken } from "@/lib/admin-coupons-api";

type Context = { params: Promise<{ id: string; slug: string }> };

async function forward(context: Context, method: "GET" | "DELETE") {
  const token = await getCouponAdminToken();
  if (!token) return couponError("Please sign in again.", 401);
  const { id: conferenceId, slug } = await context.params;
  try {
    return couponResponse(await fetch(conferenceCouponsUrl(conferenceId, `/slug/${encodeURIComponent(slug)}`), {
      method,
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }));
  } catch {
    return couponError("Could not reach the coupon service. Try again shortly.", 502);
  }
}

export const GET = (_request: Request, context: Context) => forward(context, "GET");
export const DELETE = (_request: Request, context: Context) => forward(context, "DELETE");
