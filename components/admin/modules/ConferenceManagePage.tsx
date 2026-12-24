"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import type { Conference } from "@/components/admin/model";
import { getConferenceMessage, normalizeConference } from "@/lib/conferences";
import { CouponManager } from "@/components/admin/CouponManager";
import {
  HallForm,
  type Hall,
  type HallSaveValue,
} from "@/components/admin/forms/HallForm";
import { HallDetailsDialog } from "@/components/admin/forms/HallDetailsDialog";
import { RowActions } from "@/components/admin/RowActions";
import { SearchField } from "@/components/admin/PageHeading";
import { SelectField } from "@/components/admin/SelectField";
import { TableToolbar } from "@/components/admin/TableToolbar";
import { TablePagination } from "@/components/admin/TablePagination";
import { downloadCsv } from "@/lib/csv";
import { Badge } from "@/components/ui/badge";

const tabs = ["Halls & video link", "Live Q&A", "Registered users", "Coupons"];
type HallView = "all" | "active" | "active-all";
type HallPagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

type PublicQuestion = {
  _id: string;
  userId?: { fullName?: string } | null;
  hallId?: { hallName?: string; slug?: string } | null;
  question?: string;
  createdAt?: string;
};

type QuestionPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  from?: number;
  to?: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
};

const emptyQuestionPagination: QuestionPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};
const emptyHallPagination: HallPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

type ConferenceRegistration = {
  _id: string;
  registrationNumber?: string;
  conferenceId?: {
    _id?: string;
    conferenceName?: string;
    startDateTime?: string;
    endDateTime?: string;
    venue?: string;
  };
  userId?: {
    fullName?: string;
    email?: string;
    mobile?: string;
    affiliation?: string;
  };
  conferenceType?: string;
  registrationStatus?: string;
  paymentStatus?: string;
  couponId?: { couponCode?: string } | null;
  couponCode?: string | null;
  amount?: number;
  currency?: string;
  paymentGateway?: string | null;
  cashfreeOrderId?: string | null;
  cashfreePaymentId?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  confirmedAt?: string | null;
  cancelledAt?: string | null;
  adminRemarks?: string | null;
  createdAt?: string;
};

type ConferenceRegisteredUser = {
  userId: string;
  fullName: string;
  email: string;
  mobile?: string | null;
  registrationNumber: string;
  conferenceType: string;
  registrationStatus: string;
  paymentStatus: string;
  registeredAt: string;
  paymentGateway?: string | null;
  paymentMethod?: string | null;
  cashfreeOrderId?: string | null;
  cashfreePaymentId?: string | null;
  amount: number;
  currency: string;
  paidAt?: string | null;
};

type RegistrationPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  from?: number;
  to?: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
};

const emptyRegistrationPagination: RegistrationPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

function displayDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

function normalizeHall(value: unknown): Hall | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item._id !== "string" ||
    typeof item.hallName !== "string" ||
    typeof item.streamLink !== "string" ||
    (item.status !== "Active" && item.status !== "Inactive")
  )
    return null;
  return {
    id: item._id,
    ...(typeof item.slug === "string" ? { slug: item.slug } : {}),
    ...(typeof item.videoThumbnail === "string"
      ? { videoThumbnail: item.videoThumbnail }
      : {}),
    name: item.hallName,
    link: item.streamLink,
    status: item.status,
  };
}

async function readHallPayload(response: Response) {
  const payload = (await response.json().catch(() => null)) as {
    message?: unknown;
  } | null;
  if (!response.ok) {
    throw new Error(
      typeof payload?.message === "string"
        ? payload.message
        : "The hall request could not be completed.",
    );
  }
  return payload;
}

export function ConferenceManagePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [conference, setConference] = useState<Conference | null>(null);
  const [loadingConference, setLoadingConference] = useState(true);
  const [conferenceError, setConferenceError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/conferences/slug/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          data?: unknown;
          message?: unknown;
        } | null;
        if (!response.ok || !payload || !payload.data)
          throw new Error(
            getConferenceMessage(payload, "Could not load this conference."),
          );
        const normalized = normalizeConference(payload.data);
        if (!normalized)
          throw new Error(
            "The conference did not match the documented response schema.",
          );
        if (active) setConference(normalized);
      })
      .catch((error: unknown) => {
        if (active)
          setConferenceError(
            error instanceof Error
              ? error.message
              : "Could not load this conference.",
          );
      })
      .finally(() => {
        if (active) setLoadingConference(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  const [tab, setTab] = useState(
    searchParams.get("tab") === "Registered users"
      ? "Registered users"
      : tabs[0],
  );
  const [hallRows, setHallRows] = useState<Hall[]>([]);
  const [hallPagination, setHallPagination] = useState(emptyHallPagination);
  const [hallPage, setHallPage] = useState(1);
  const [hallView, setHallView] = useState<HallView>("all");
  const [hallLoading, setHallLoading] = useState(true);
  const [hallError, setHallError] = useState("");
  const [hallNotice, setHallNotice] = useState("");
  const [hallSaving, setHallSaving] = useState(false);
  const [hallFormError, setHallFormError] = useState("");
  const [hallFormOpen, setHallFormOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<Hall | undefined>();
  const [hallSearch, setHallSearch] = useState("");
  const [hallFilter, setHallFilter] = useState("All statuses");
  const [hallDetails, setHallDetails] = useState<Hall | undefined>();
  const [hallDetailsOpen, setHallDetailsOpen] = useState(false);
  const [hallDetailsLoading, setHallDetailsLoading] = useState(false);
  const [hallDetailsError, setHallDetailsError] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState("All statuses");
  const [registrationRows, setRegistrationRows] = useState<
    ConferenceRegisteredUser[]
  >([]);
  const [registrationPagination, setRegistrationPagination] = useState(
    emptyRegistrationPagination,
  );
  const [registrationPage, setRegistrationPage] = useState(1);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationDetails, setRegistrationDetails] =
    useState<ConferenceRegistration | null>(null);
  const [registrationDetailsLoading, setRegistrationDetailsLoading] =
    useState(false);
  const [registrationDetailsError, setRegistrationDetailsError] = useState("");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [questionPagination, setQuestionPagination] = useState(
    emptyQuestionPagination,
  );
  const [questionPage, setQuestionPage] = useState(1);
  const [questionSearch, setQuestionSearch] = useState("");
  const [questionHall, setQuestionHall] = useState("All halls");
  const [questionSortBy, setQuestionSortBy] = useState("createdAt");
  const [questionOrder, setQuestionOrder] = useState("desc");
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");
  const hallList = hallRows;

  const refreshRegistrations = useCallback(async () => {
    setRegistrationLoading(true);
    setRegistrationError("");
    const params = new URLSearchParams({
      page: String(registrationPage),
      limit: String(emptyRegistrationPagination.limit),
    });
    if (userSearch.trim()) params.set("search", userSearch.trim());
    if (userFilter !== "All statuses")
      params.set("registrationStatus", userFilter);
    try {
      const response = await fetch(
        `/api/admin/conference-registrations/conference/slug/${encodeURIComponent(slug)}/users?${params.toString()}`,
        { cache: "no-store" },
      );
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: unknown;
        pagination?: RegistrationPagination;
      } | null;
      if (
        !response.ok ||
        payload?.success !== true ||
        !Array.isArray(payload.data) ||
        !payload.pagination
      ) {
        throw new Error(payload?.message || "Could not load registered users.");
      }
      setRegistrationRows(payload.data as ConferenceRegisteredUser[]);
      setRegistrationPagination(payload.pagination);
    } catch (error) {
      setRegistrationRows([]);
      setRegistrationPagination(emptyRegistrationPagination);
      setRegistrationError(
        error instanceof Error
          ? error.message
          : "Could not load registered users.",
      );
    } finally {
      setRegistrationLoading(false);
    }
  }, [registrationPage, slug, userFilter, userSearch]);

  useEffect(() => {
    if (tab !== "Registered users") return;
    const timer = window.setTimeout(() => {
      void refreshRegistrations();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshRegistrations, tab]);

  async function openRegistrationDetails(registrationId: string) {
    setRegistrationDetailsLoading(true);
    setRegistrationDetailsError("");
    setRegistrationDetails(null);
    try {
      const response = await fetch(
        `/api/admin/conference-registrations/${encodeURIComponent(registrationId)}`,
        { cache: "no-store" },
      );
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: ConferenceRegistration;
      } | null;
      if (!response.ok || payload?.success !== true || !payload.data) {
        throw new Error(
          payload?.message || "Could not load registration details.",
        );
      }
      setRegistrationDetails(payload.data);
    } catch (error) {
      setRegistrationDetailsError(
        error instanceof Error
          ? error.message
          : "Could not load registration details.",
      );
    } finally {
      setRegistrationDetailsLoading(false);
    }
  }

  const refreshHalls = useCallback(async () => {
    const conferenceId = String(conference?.id || "");
    if (!conferenceId) {
      setHallLoading(false);
      return;
    }
    startTransition(() => {
      setHallLoading(true);
      setHallError("");
    });
    const path =
      hallView === "active-all"
        ? "/active/all"
        : hallView === "active"
          ? "/active"
          : "";
    const params = new URLSearchParams({ sortBy: "createdAt", order: "desc" });
    if (hallView !== "active-all") {
      params.set("page", String(hallPage));
      params.set("limit", String(emptyHallPagination.limit));
    }
    if (hallSearch.trim()) params.set("search", hallSearch.trim());
    if (hallView === "all" && hallFilter !== "All statuses")
      params.set("status", hallFilter);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/halls${path}?${params}`,
        { cache: "no-store" },
      );
      const payload = (await readHallPayload(response)) as {
        data?: unknown;
        pagination?: HallPagination;
      } | null;
      if (!payload || !Array.isArray(payload.data))
        throw new Error(
          "The hall list did not match the documented response schema.",
        );
      const rows = payload.data.map(normalizeHall);
      if (rows.some((hall) => hall === null))
        throw new Error("A hall did not match the documented response schema.");
      if (
        hallView !== "active-all" &&
        (!payload.pagination ||
          typeof payload.pagination.total !== "number" ||
          typeof payload.pagination.limit !== "number")
      ) {
        throw new Error(
          "The hall pagination response did not match the documented schema.",
        );
      }
      setHallRows(rows as Hall[]);
      setHallPagination(
        payload.pagination || {
          ...emptyHallPagination,
          total: rows.length,
          limit: Math.max(rows.length, 1),
        },
      );
    } catch (error) {
      setHallRows([]);
      setHallError(
        error instanceof Error ? error.message : "Could not load halls.",
      );
    } finally {
      setHallLoading(false);
    }
  }, [conference, hallPage, hallSearch, hallFilter, hallView]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshHalls();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshHalls]);
  useEffect(() => {
    if (!hallNotice) return;
    const timer = window.setTimeout(() => setHallNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [hallNotice]);

  const refreshQuestions = useCallback(async () => {
    if (!slug) return;
    setQuestionsLoading(true);
    setQuestionsError("");
    const params = new URLSearchParams({
      page: String(questionPage),
      limit: String(emptyQuestionPagination.limit),
      sortBy: questionSortBy,
      order: questionOrder,
    });
    if (questionSearch.trim()) params.set("search", questionSearch.trim());
    const hall = hallRows.find((item) => item.slug === questionHall);
    const path =
      questionHall !== "All halls" && hall?.slug
        ? `/halls/slug/${encodeURIComponent(hall.slug)}`
        : "";
    try {
      const response = await fetch(
        `/api/admin/questions/conferences/slug/${encodeURIComponent(slug)}${path}?${params.toString()}`,
        { cache: "no-store" },
      );
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: unknown;
        pagination?: QuestionPagination;
      } | null;
      if (
        !response.ok ||
        payload?.success !== true ||
        !Array.isArray(payload.data) ||
        !payload.pagination
      ) {
        throw new Error(payload?.message || "Could not load live questions.");
      }
      setQuestions(payload.data as PublicQuestion[]);
      setQuestionPagination(payload.pagination);
    } catch (error) {
      setQuestions([]);
      setQuestionPagination(emptyQuestionPagination);
      setQuestionsError(
        error instanceof Error
          ? error.message
          : "Could not load live questions.",
      );
    } finally {
      setQuestionsLoading(false);
    }
  }, [
    slug,
    questionPage,
    questionSearch,
    questionHall,
    questionSortBy,
    questionOrder,
    hallRows,
  ]);

  useEffect(() => {
    if (tab !== "Live Q&A") return;
    const timer = window.setTimeout(() => {
      void refreshQuestions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshQuestions, tab]);

  async function saveHall(value: HallSaveValue) {
    const conferenceId = String(conference?.id || "");
    if (!conferenceId) {
      setHallFormError(
        "Conference details are still loading. Close this form and try again.",
      );
      return;
    }
    setHallSaving(true);
    setHallFormError("");
    try {
      const form = new FormData();
      form.set("hallName", value.name);
      form.set("streamLink", value.link);
      form.set("status", value.status);
      if (value.videoThumbnailFile) {
        form.set(
          "videoThumbnail",
          value.videoThumbnailFile,
          value.videoThumbnailFile.name,
        );
      }
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/halls${editingHall ? `/slug/${encodeURIComponent(editingHall.slug || editingHall.id)}` : ""}`,
        {
          method: editingHall ? "PUT" : "POST",
          body: form,
        },
      );
      await readHallPayload(response);
      setHallFormOpen(false);
      setEditingHall(undefined);
      setHallNotice(
        editingHall
          ? "Hall updated successfully."
          : "Hall created successfully.",
      );
      await refreshHalls();
    } catch (error) {
      setHallFormError(
        error instanceof Error ? error.message : "Could not save the hall.",
      );
    } finally {
      setHallSaving(false);
    }
  }

  async function deleteHall(hallId: string) {
    const conferenceId = String(conference?.id || "");
    if (!conferenceId) {
      setHallError("Conference details are still loading.");
      return;
    }
    setHallError("");
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/halls/slug/${encodeURIComponent(hallId)}`,
        { method: "DELETE" },
      );
      await readHallPayload(response);
      setHallNotice("Hall deleted successfully.");
      if (hallRows.length === 1 && hallPage > 1 && hallView !== "active-all")
        setHallPage((current) => current - 1);
      else await refreshHalls();
    } catch (error) {
      setHallError(
        error instanceof Error ? error.message : "Could not delete the hall.",
      );
    }
  }

  async function openHallDetails(hallId: string) {
    const conferenceId = String(conference?.id || "");
    if (!conferenceId) {
      setHallDetailsOpen(true);
      setHallDetailsError("Conference details are still loading.");
      return;
    }
    setHallDetailsOpen(true);
    setHallDetails(undefined);
    setHallDetailsLoading(true);
    setHallDetailsError("");
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/halls/slug/${encodeURIComponent(hallId)}`,
        { cache: "no-store" },
      );
      const payload = (await readHallPayload(response)) as {
        data?: unknown;
      } | null;
      const hall = normalizeHall(payload?.data);
      if (!hall)
        throw new Error(
          "The hall details did not match the documented response schema.",
        );
      setHallDetails(hall);
    } catch (error) {
      setHallDetailsError(
        error instanceof Error ? error.message : "Could not load hall details.",
      );
    } finally {
      setHallDetailsLoading(false);
    }
  }
  function exportUsers() {
    downloadCsv(
      `meditalk-${conference?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-registrations.csv`,
      [
        [
          "Registration number",
          "Full name",
          "Email",
          "Mobile",
          "Conference type",
          "Registration status",
          "Payment status",
          "Amount",
          "Currency",
          "Payment method",
          "Payment gateway",
          "Cashfree order ID",
          "Cashfree payment ID",
          "Registered at",
          "Paid at",
        ],
        ...registrationRows.map((registration) => [
          registration.registrationNumber,
          registration.fullName,
          registration.email,
          registration.mobile || "",
          registration.conferenceType,
          registration.registrationStatus,
          registration.paymentStatus,
          registration.amount,
          registration.currency,
          registration.paymentMethod || "",
          registration.paymentGateway || "",
          registration.cashfreeOrderId || "",
          registration.cashfreePaymentId || "",
          registration.registeredAt,
          registration.paidAt || "",
        ]),
      ],
    );
  }
  if (loadingConference)
    return (
      <div className="empty-route" role="status">
        Loading conference…
      </div>
    );
  if (!conference)
    return (
      <div className="empty-route">
        <h1>{conferenceError || "Conference not found"}</h1>
        <button
          className="secondary"
          onClick={() => router.push("/conferences")}
        >
          Back to conferences
        </button>
      </div>
    );
  return (
    <>
      <button className="back-link" onClick={() => router.push("/conferences")}>
        Back to conferences
      </button>
      <div className="manage-heading">
        <div>
          <h1>{conference.name}</h1>
          <p>
            {conference.start} | {conference.venue}
          </p>
        </div>
        <Badge variant={conference.status === "Active" || conference.status === "Live" ? "default" : "outline"}>
          {conference.status}
        </Badge>
      </div>
      <div className="manage-tabs">
        {tabs.map((item) => (
          <button
            type="button"
            key={item}
            className={tab === item ? "selected" : ""}
            onClick={() => setTab(item)}
          >
            {item}
            {item === "Live Q&A" && (
              <Badge variant="secondary" className="tab-count">
                {questionPagination.total}
              </Badge>
            )}
          </button>
        ))}
      </div>
      <section className="panel manage-panel">
        {tab !== "Coupons" && (
          <div className="manage-panel-head">
            <div>
              <h2>{tab}</h2>
              <p>
                {tab === "Halls & video link"
                  ? "Set up rooms and streaming links for this conference."
                  : tab === "Live Q&A"
                    ? "Review questions submitted by your attendees."
                    : "Attendees registered for this event."}
              </p>
            </div>
            {tab === "Halls & video link" && (
              <button
                className="primary"
                type="button"
                onClick={() => {
                  setEditingHall(undefined);
                  setHallFormError("");
                  setHallFormOpen(true);
                }}
              >
                + Add hall
              </button>
            )}
          </div>
        )}
        {tab === "Halls & video link" && (
          <>
            <div className="table-toolbar hall-toolbar">
              <SearchField
                value={hallSearch}
                onChange={(value) => {
                  setHallSearch(value);
                  setHallPage(1);
                }}
                placeholder="Search halls..."
              />
              <div className="table-toolbar-actions">
                <SelectField
                  name="hall-view"
                  ariaLabel="Hall view"
                  className="table-filter-select"
                  value={hallView}
                  onValueChange={(value) => {
                    setHallView(value as HallView);
                    setHallPage(1);
                  }}
                  options={[
                    { value: "all", label: "All halls" },
                    { value: "active", label: "Active halls" },
                    { value: "active-all", label: "All active halls" },
                  ]}
                />
                {hallView === "all" && (
                  <SelectField
                    name="hall-status"
                    ariaLabel="Hall status filter"
                    className="table-filter-select"
                    value={hallFilter}
                    onValueChange={(value) => {
                      setHallFilter(value);
                      setHallPage(1);
                    }}
                    options={["All statuses", "Active", "Inactive"].map(
                      (value) => ({ value, label: value }),
                    )}
                  />
                )}
              </div>
            </div>
            {hallError && (
              <p className="form-error hall-error" role="alert">
                {hallError}
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>HALL NAME</th>
                    <th>STREAMING LINK</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {hallList.map((hall) => (
                    <tr key={hall.id}>
                      <td>
                        <div className="hall-name-with-thumbnail">
                          {hall.videoThumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={hall.videoThumbnail}
                              alt={`${hall.name} thumbnail`}
                              className="hall-thumbnail-table"
                            />
                          ) : (
                            <span className="hall-thumbnail-missing" />
                          )}
                          <strong>{hall.name}</strong>
                        </div>
                      </td>
                      <td>
                        <a
                          className="table-link"
                          href={hall.link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {hall.link}
                        </a>
                      </td>
                      <td>
                        <Badge variant={hall.status === "Active" ? "default" : "secondary"}>
                          {hall.status}
                        </Badge>
                      </td>
                      <td className="action-cell">
                        <RowActions
                          label={hall.name}
                          onView={() =>
                            void openHallDetails(hall.slug || hall.id)
                          }
                          onEdit={() => {
                            setEditingHall(hall);
                            setHallFormError("");
                            setHallFormOpen(true);
                          }}
                          onDelete={() => void deleteHall(hall.slug || hall.id)}
                          deleteDescription="This hall and its streaming link will be removed from this conference."
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hallLoading && (
                <div className="empty-state" role="status">
                  Loading halls…
                </div>
              )}
              {!hallLoading && !hallError && hallList.length === 0 && (
                <div className="empty-state">No halls match your search.</div>
              )}
            </div>
            {!hallLoading &&
              !hallError &&
              hallView !== "active-all" &&
              hallPagination.total > 0 && (
                <TablePagination
                  totalItems={hallPagination.total}
                  page={hallPage}
                  pageSize={hallPagination.limit}
                  onPageChange={setHallPage}
                  itemLabel="halls"
                />
              )}
          </>
        )}
        {tab === "Live Q&A" && (
          <>
            <div className="table-toolbar hall-toolbar">
              <SearchField
                value={questionSearch}
                onChange={(value) => {
                  setQuestionSearch(value);
                  setQuestionPage(1);
                }}
                placeholder="Search questions..."
              />
              <div className="table-toolbar-actions">
                <SelectField
                  name="question-hall-filter"
                  ariaLabel="Question hall"
                  value={questionHall}
                  onValueChange={(value) => {
                    setQuestionHall(value);
                    setQuestionPage(1);
                  }}
                  options={[
                    { label: "All halls", value: "All halls" },
                    ...hallRows
                      .filter((hall) => Boolean(hall.slug))
                      .map((hall) => ({
                        label: hall.name,
                        value: hall.slug as string,
                      })),
                  ]}
                />
                <SelectField
                  name="question-sort"
                  ariaLabel="Question sort"
                  value={questionSortBy}
                  onValueChange={setQuestionSortBy}
                  options={[
                    { label: "Created date", value: "createdAt" },
                    { label: "Updated date", value: "updatedAt" },
                  ]}
                />
                <SelectField
                  name="question-order"
                  ariaLabel="Question order"
                  value={questionOrder}
                  onValueChange={setQuestionOrder}
                  options={[
                    { label: "Newest/descending", value: "desc" },
                    { label: "Oldest/ascending", value: "asc" },
                  ]}
                />
              </div>
            </div>
            {questionsError && (
              <p className="form-error" role="alert">
                {questionsError}{" "}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => void refreshQuestions()}
                >
                  Retry
                </button>
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>MEMBER</th>
                    <th>QUESTION</th>
                    <th>HALL</th>
                    <th>SUBMITTED</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => (
                    <tr key={question._id}>
                      <td>
                        <strong>{question.userId?.fullName || "—"}</strong>
                      </td>
                      <td>{question.question || "—"}</td>
                      <td>{question.hallId?.hallName || "—"}</td>
                      <td>{displayDate(question.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {questionsLoading && (
                <div className="empty-state" role="status">
                  Loading questions…
                </div>
              )}
              {!questionsLoading &&
                !questionsError &&
                questions.length === 0 && (
                  <div className="empty-state">No public questions found.</div>
                )}
            </div>
            {!questionsLoading &&
              !questionsError &&
              questionPagination.total > 0 && (
                <TablePagination
                  totalItems={questionPagination.total}
                  page={questionPage}
                  pageSize={questionPagination.limit}
                  onPageChange={setQuestionPage}
                  itemLabel="questions"
                />
              )}
          </>
        )}
        {tab === "Registered users" && (
          <>
            <TableToolbar
              search={userSearch}
              onSearch={(value) => {
                setUserSearch(value);
                setRegistrationPage(1);
              }}
              placeholder="Search registered users..."
              filter={userFilter}
              onFilter={(value) => {
                setUserFilter(value);
                setRegistrationPage(1);
              }}
              filterOptions={[
                "All statuses",
                "PendingPayment",
                "Confirmed",
                "PaymentFailed",
                "Cancelled",
              ].map((value) => ({
                label: value,
                value,
              }))}
              onExport={exportUsers}
            />
            {(registrationDetailsLoading ||
              registrationDetailsError ||
              registrationDetails) && (
              <div className="panel" style={{ marginBottom: 16 }}>
                <div className="manage-panel-head">
                  <div>
                    <h2>Registration details</h2>
                  </div>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => setRegistrationDetails(null)}
                  >
                    Close
                  </button>
                </div>
                {registrationDetailsLoading && (
                  <div className="empty-state">
                    Loading registration details…
                  </div>
                )}
                {registrationDetailsError && (
                  <p className="form-error" role="alert">
                    {registrationDetailsError}
                  </p>
                )}
                {registrationDetails && (
                  <div className="detail-grid">
                    <p>
                      <strong>Registration number</strong>
                      <br />
                      {registrationDetails.registrationNumber || "—"}
                    </p>
                    <p>
                      <strong>Member</strong>
                      <br />
                      {registrationDetails.userId?.fullName || "—"}
                    </p>
                    <p>
                      <strong>Email</strong>
                      <br />
                      {registrationDetails.userId?.email || "—"}
                    </p>
                    <p>
                      <strong>Mobile</strong>
                      <br />
                      {registrationDetails.userId?.mobile || "—"}
                    </p>
                    <p>
                      <strong>Affiliation</strong>
                      <br />
                      {registrationDetails.userId?.affiliation || "—"}
                    </p>
                    <p>
                      <strong>Conference</strong>
                      <br />
                      {registrationDetails.conferenceId?.conferenceName ||
                        conference?.name ||
                        "—"}
                    </p>
                    <p>
                      <strong>Registration status</strong>
                      <br />
                      {registrationDetails.registrationStatus || "—"}
                    </p>
                    <p>
                      <strong>Payment status</strong>
                      <br />
                      {registrationDetails.paymentStatus || "—"}
                    </p>
                    <p>
                      <strong>Amount</strong>
                      <br />
                      {registrationDetails.amount ?? "—"}{" "}
                      {registrationDetails.currency || ""}
                    </p>
                    <p>
                      <strong>Payment gateway</strong>
                      <br />
                      {registrationDetails.paymentGateway || "—"}
                    </p>
                    <p>
                      <strong>Cashfree order ID</strong>
                      <br />
                      {registrationDetails.cashfreeOrderId || "—"}
                    </p>
                    <p>
                      <strong>Cashfree payment ID</strong>
                      <br />
                      {registrationDetails.cashfreePaymentId || "—"}
                    </p>
                    <p>
                      <strong>Payment method</strong>
                      <br />
                      {registrationDetails.paymentMethod || "—"}
                    </p>
                    <p>
                      <strong>Registered</strong>
                      <br />
                      {displayDate(registrationDetails.createdAt)}
                    </p>
                    <p>
                      <strong>Paid</strong>
                      <br />
                      {displayDate(registrationDetails.paidAt)}
                    </p>
                    <p>
                      <strong>Confirmed</strong>
                      <br />
                      {displayDate(registrationDetails.confirmedAt)}
                    </p>
                    <p>
                      <strong>Cancelled</strong>
                      <br />
                      {displayDate(registrationDetails.cancelledAt)}
                    </p>
                    <p>
                      <strong>Admin remarks</strong>
                      <br />
                      {registrationDetails.adminRemarks || "—"}
                    </p>
                  </div>
                )}
              </div>
            )}
            {registrationError && (
              <p className="form-error" role="alert">
                {registrationError}{" "}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => void refreshRegistrations()}
                >
                  Retry
                </button>
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {/* <th>REGISTRATION NUMBER</th> */}
                    <th>FULL NAME</th>
                    <th>EMAIL ADDRESS</th>
                    <th>MOBILE</th>
                    {/* <th>CONFERENCE TYPE</th> */}
                    <th>REGISTERED AT</th>
                    <th>REGISTRATION STATUS</th>
                    <th>PAYMENT STATUS</th>
                    <th>AMOUNT</th>
                    <th>PAYMENT METHOD</th>
                    <th>PAYMENT ID</th>
                    <th>PAID AT</th>
                  </tr>
                </thead>
                <tbody>
                  {registrationRows.map((registration) => (
                    <tr key={registration.registrationNumber}>
                      {/* <td>{registration.registrationNumber || "—"}</td> */}
                      <td>
                        <strong>{registration.fullName || "—"}</strong>
                      </td>
                      <td>{registration.email || "—"}</td>
                      <td>{registration.mobile || "—"}</td>
                      {/* <td>{registration.conferenceType || "—"}</td> */}
                      <td>{displayDate(registration.registeredAt)}</td>
                      <td>
                        <Badge variant={
                          registration.registrationStatus === "Cancelled" || registration.registrationStatus === "PaymentFailed"
                            ? "destructive"
                            : registration.registrationStatus === "Confirmed"
                              ? "default"
                              : "secondary"
                        }>
                          {registration.registrationStatus || "—"}
                        </Badge>
                      </td>
                      <td>{registration.paymentStatus || "—"}</td>
                      <td>
                        {registration.amount ?? "—"}{" "}
                        {registration.currency || ""}
                      </td>
                      <td>
                        {registration.paymentMethod ? (
                          <Badge variant="outline" className="payment-method">
                            {registration.paymentMethod}
                          </Badge>
                        ) : "—"}
                      </td>
                      <td className="payment-id" title={registration.cashfreePaymentId || undefined}>
                        {registration.cashfreePaymentId || "—"}
                      </td>
                      <td>{displayDate(registration.paidAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {registrationLoading && (
                <div className="empty-state" role="status">
                  Loading registered users…
                </div>
              )}
              {!registrationLoading &&
                !registrationError &&
                registrationRows.length === 0 && (
                  <div className="empty-state">
                    No registered users match your filters.
                  </div>
                )}
            </div>
            {!registrationLoading &&
              !registrationError &&
              registrationPagination.total > 0 && (
                <TablePagination
                  totalItems={registrationPagination.total}
                  page={registrationPage}
                  pageSize={registrationPagination.limit}
                  onPageChange={setRegistrationPage}
                  itemLabel="registrations"
                />
              )}
          </>
        )}
        {tab === "Coupons" && (
          <CouponManager
            conferenceId={String(conference.id)}
            conferenceName={conference.name}
          />
        )}
      </section>
      {hallFormOpen && (
        <HallForm
          initial={editingHall}
          onSave={saveHall}
          saving={hallSaving}
          error={hallFormError}
          onCancel={() => {
            setHallFormOpen(false);
            setEditingHall(undefined);
          }}
        />
      )}
      {hallDetailsOpen && (
        <HallDetailsDialog
          hall={hallDetails}
          loading={hallDetailsLoading}
          error={hallDetailsError}
          onClose={() => setHallDetailsOpen(false)}
        />
      )}
      {hallNotice && (
        <div className="toast" role="status">
          <Check size={15} />
          <span>{hallNotice}</span>
        </div>
      )}
    </>
  );
}
