import type { Conference } from "@/components/admin/model";

export type ConferencePagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

export function normalizeConference(value: unknown): Conference | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item._id !== "string" || typeof item.conferenceName !== "string") return null;
  const dateLabel = (date: unknown) => typeof date === "string" && !Number.isNaN(Date.parse(date))
    ? new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "—";
  const speciality = item.specialityId;
  const specialityId = typeof speciality === "string" ? speciality
    : speciality && typeof speciality === "object" && typeof (speciality as Record<string, unknown>)._id === "string"
      ? (speciality as Record<string, string>)._id : undefined;
  const specialityName = speciality && typeof speciality === "object" && typeof (speciality as Record<string, unknown>).specialityName === "string"
    ? (speciality as Record<string, string>).specialityName : undefined;
  const conferenceType = item.conferenceType;
  if (conferenceType !== "Paid" && conferenceType !== "Free" && conferenceType !== "Restricted") return null;
  const status = item.status === "Inactive" ? "Inactive" : item.status === "Active" ? "Active"
    : item.dynamicStatus === "Upcoming" || item.dynamicStatus === "Live" || item.dynamicStatus === "Past"
      ? item.dynamicStatus : "Active";
  const amount = typeof item.amount === "number" ? `INR ${item.amount.toLocaleString("en-IN")}` : "Free";
  return {
    id: item._id,
    name: item.conferenceName,
    start: dateLabel(item.startDateTime),
    end: typeof item.endDateTime === "string" ? dateLabel(item.endDateTime) : undefined,
    venue: typeof item.venue === "string" ? item.venue : "—",
    amount,
    type: conferenceType,
    status,
    attendees: 0,
    speciality: specialityName,
    specialityId,
    ...(typeof item.conferenceDetail === "string" ? { conferenceDetail: item.conferenceDetail } : {}),
    ...(typeof item.startDateTime === "string" ? { startDateTime: item.startDateTime } : {}),
    ...(typeof item.endDateTime === "string" ? { endDateTime: item.endDateTime } : {}),
    ...(typeof item.image === "string" ? { image: item.image } : {}),
    ...(typeof item.banner === "string" ? { banner: item.banner } : {}),
    ...(typeof item.brochureUpload === "string" ? { brochureUpload: item.brochureUpload } : {}),
  };
}

export function getConferenceMessage(payload: unknown, fallback: string) {
  return payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
    ? payload.message : fallback;
}
