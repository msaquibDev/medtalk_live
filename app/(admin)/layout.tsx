import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import type { AdminProfile } from "@/components/admin/AdminProfileContext";
import { ACCESS_TOKEN_COOKIE, getApiBaseUrl } from "@/lib/admin-auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) redirect("/");

  let initialProfile: AdminProfile;
  try {
    const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null) as {
      success?: boolean;
      data?: { user?: Record<string, unknown> };
    } | null;
    const user = payload?.data?.user;
    if (!response.ok || payload?.success !== true || user?.role !== "admin") redirect("/");
    const id = typeof user._id === "string" ? user._id : typeof user.id === "string" ? user.id : "";
    const rawSpeciality = user.specialityId;
    const specialityId = typeof rawSpeciality === "string"
      ? rawSpeciality
      : rawSpeciality && typeof rawSpeciality === "object" && typeof (rawSpeciality as Record<string, unknown>)._id === "string"
        ? (rawSpeciality as Record<string, string>)._id
        : "";
    if (!id || typeof user.fullName !== "string" || typeof user.email !== "string") redirect("/");
    initialProfile = {
      id,
      name: user.fullName,
      email: user.email,
      phoneCode: "+91",
      mobile: typeof user.mobile === "string" ? user.mobile : "",
      affiliation: typeof user.affiliation === "string" ? user.affiliation : "",
      specialityId,
      profileImage: typeof user.profileImage === "string" ? user.profileImage : null,
      role: "admin",
    };
  } catch {
    redirect("/");
  }

  return <AdminShell initialProfile={initialProfile}>{children}</AdminShell>;
}
