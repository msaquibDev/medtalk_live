"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { format, isValid, parseISO } from "date-fns";
import {
  CalendarDays,
  Check,
  FileSpreadsheet,
  LoaderCircle,
  Upload,
} from "lucide-react";
import { RowActions } from "@/components/admin/RowActions";
import { TablePagination } from "@/components/admin/TablePagination";
import { ExportButton, TableToolbar } from "@/components/admin/TableToolbar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { downloadCsv } from "@/lib/csv";
import { Badge } from "@/components/ui/badge";

export type Coupon = {
  id: string;
  slug: string;
  conferenceId: string;
  userId?: string;
  fullName: string;
  email: string;
  mobile?: string | null;
  couponCode: string;
  importedAt?: string;
  couponExpiryDate?: string | null;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

const couponPageSize = 10;

type CouponPayload = {
  success?: unknown;
  message?: unknown;
  data?: unknown;
};

type BulkCouponEmailSummary = {
  conferenceId: string;
  conferenceName: string;
  totalCoupons: number;
  eligibleCoupons: number;
  sentCount: number;
  failedCount: number;
  skippedExpiredCount: number;
  failedEmails: Array<{
    couponId: string;
    fullName: string;
    email: string;
    couponCode: string;
    message: string;
  }>;
};

function readCoupon(value: unknown): Coupon | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const conference = item.conferenceId;
  const conferenceId =
    typeof conference === "string"
      ? conference
      : conference &&
          typeof conference === "object" &&
          "_id" in conference &&
          typeof conference._id === "string"
        ? conference._id
        : "";
  if (
    typeof item._id !== "string" ||
    !conferenceId ||
    typeof item.slug !== "string" ||
    typeof item.couponCode !== "string" ||
    typeof item.status !== "string" ||
    (item.mobile !== undefined &&
      item.mobile !== null &&
      typeof item.mobile !== "string") ||
    (item.importedAt !== undefined && typeof item.importedAt !== "string") ||
    (item.couponExpiryDate !== undefined &&
      item.couponExpiryDate !== null &&
      typeof item.couponExpiryDate !== "string") ||
    (item.createdAt !== undefined && typeof item.createdAt !== "string") ||
    (item.updatedAt !== undefined && typeof item.updatedAt !== "string")
  )
    return null;
  return {
    id: item._id,
    slug: item.slug,
    conferenceId,
    ...(typeof item.userId === "string" ? { userId: item.userId } : {}),
    fullName: typeof item.fullName === "string" ? item.fullName : "",
    email: typeof item.email === "string" ? item.email : "",
    ...(typeof item.mobile === "string" || item.mobile === null
      ? { mobile: item.mobile }
      : {}),
    couponCode: item.couponCode,
    ...(typeof item.importedAt === "string"
      ? { importedAt: item.importedAt }
      : {}),
    ...(typeof item.couponExpiryDate === "string" ||
    item.couponExpiryDate === null
      ? { couponExpiryDate: item.couponExpiryDate }
      : {}),
    status: item.status,
    ...(typeof item.createdAt === "string"
      ? { createdAt: item.createdAt }
      : {}),
    ...(typeof item.updatedAt === "string"
      ? { updatedAt: item.updatedAt }
      : {}),
  };
}

function getMessage(payload: CouponPayload | null, fallback: string) {
  return typeof payload?.message === "string" ? payload.message : fallback;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
}

function CouponDatePicker({
  value,
  onChange,
  placeholder,
  ariaLabel,
  disabled = false,
  allowClear = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const parsedDate = value ? parseISO(value) : undefined;
  const selectedDate =
    parsedDate && isValid(parsedDate) ? parsedDate : undefined;

  return (
    <div className="coupon-date-picker">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="coupon-date-trigger"
            aria-label={ariaLabel}
            aria-required={!allowClear}
            disabled={disabled}
          >
            <CalendarDays aria-hidden="true" size={15} />
            {selectedDate ? format(selectedDate, "MMM d, yyyy") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="date-picker-popover w-auto p-0"
        >
          <Calendar
            className="date-picker-calendar"
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (!date) return;
              onChange(format(date, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {allowClear && value && (
        <Button
          type="button"
          variant="ghost"
          className="coupon-date-clear"
          onClick={() => onChange("")}
          aria-label={`Clear ${ariaLabel}`}
          disabled={disabled}
        >
          Clear
        </Button>
      )}
    </div>
  );
}

export function CouponManager({
  conferenceId,
  conferenceName,
}: {
  conferenceId: string;
  conferenceName: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [page, setPage] = useState(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [importExpiryDate, setImportExpiryDate] = useState("");
  const [importing, setImporting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [expiryUpdatingId, setExpiryUpdatingId] = useState("");
  const [expiryDates, setExpiryDates] = useState<Record<string, string>>({});
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkSendError, setBulkSendError] = useState("");
  const [bulkSendSummary, setBulkSendSummary] =
    useState<BulkCouponEmailSummary | null>(null);
  const [sendingCouponId, setSendingCouponId] = useState("");
  const [notice, setNotice] = useState("");
  const [viewCoupon, setViewCoupon] = useState<Coupon | undefined>();
  const [editExpiryCoupon, setEditExpiryCoupon] = useState<
    Coupon | undefined
  >();
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const notify = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(
      () => setNotice((current) => (current === message ? "" : current)),
      3200,
    );
  }, []);

  const refreshCoupons = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons`,
        { cache: "no-store" },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      if (
        !response.ok ||
        payload?.success !== true ||
        !Array.isArray(payload.data)
      ) {
        throw new Error(
          getMessage(payload, "Could not load conference coupons."),
        );
      }
      const rows = payload.data.map(readCoupon);
      if (rows.some((coupon) => coupon === null)) {
        throw new Error(
          "The coupon list did not match the documented response schema.",
        );
      }
      setCoupons(rows as Coupon[]);
    } catch (error) {
      setCoupons([]);
      setListError(
        error instanceof Error
          ? error.message
          : "Could not load conference coupons.",
      );
    } finally {
      setLoading(false);
    }
  }, [conferenceId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshCoupons();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshCoupons]);

  const statuses = useMemo(
    () => Array.from(new Set(coupons.map((coupon) => coupon.status))),
    [coupons],
  );
  const filteredCoupons = useMemo(
    () =>
      coupons.filter(
        (coupon) =>
          `${coupon.couponCode} ${coupon.fullName} ${coupon.email} ${coupon.mobile || ""} ${coupon.status}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()) &&
          (filter === "All statuses" || coupon.status === filter),
      ),
    [coupons, search, filter],
  );
  const pageCount = Math.max(
    1,
    Math.ceil(filteredCoupons.length / couponPageSize),
  );
  const currentPage = Math.min(page, pageCount);
  const visibleCoupons = filteredCoupons.slice(
    (currentPage - 1) * couponPageSize,
    currentPage * couponPageSize,
  );

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] || null;
    setFileError("");
    if (file && !/\.(xlsx|csv)$/i.test(file.name)) {
      setSelectedFile(null);
      setFileError("Choose an Excel (.xlsx) or CSV file.");
      event.currentTarget.value = "";
      return;
    }
    setSelectedFile(file);
  }

  async function importCoupons(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) {
      setFileError("Choose an Excel (.xlsx) or CSV file to import.");
      return;
    }
    if (!importExpiryDate) {
      setFileError("Choose an expiry date for the imported coupons.");
      return;
    }
    setImporting(true);
    setFileError("");
    try {
      const body = new FormData();
      body.append("file", selectedFile, selectedFile.name);
      body.append("couponExpiryDate", importExpiryDate);
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/import`,
        {
          method: "POST",
          body,
        },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      const result = payload?.data as
        | {
            conferenceId?: unknown;
            importedCount?: unknown;
            skippedCount?: unknown;
          }
        | undefined;
      if (
        !response.ok ||
        payload?.success !== true ||
        !result ||
        typeof result.conferenceId !== "string" ||
        result.conferenceId !== conferenceId ||
        typeof result.importedCount !== "number" ||
        typeof result.skippedCount !== "number"
      ) {
        throw new Error(
          getMessage(
            payload,
            "Coupon import failed. Check the file columns and try again.",
          ),
        );
      }
      setSelectedFile(null);
      setImportExpiryDate("");
      if (fileInput.current) fileInput.current.value = "";
      notify(
        `${result.importedCount} coupons imported; ${result.skippedCount} rows skipped.`,
      );
      await refreshCoupons();
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "Coupon import failed. Try again.",
      );
    } finally {
      setImporting(false);
    }
  }

  async function openDetails(couponSlug: string) {
    setViewCoupon(undefined);
    setDetailsError("");
    setDetailsLoading(true);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/slug/${encodeURIComponent(couponSlug)}`,
        { cache: "no-store" },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      const coupon = readCoupon(payload?.data);
      if (!response.ok || payload?.success !== true || !coupon) {
        throw new Error(getMessage(payload, "Could not load coupon details."));
      }
      setViewCoupon(coupon);
    } catch (error) {
      setDetailsError(
        error instanceof Error
          ? error.message
          : "Could not load coupon details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  async function deleteCoupon(coupon: Coupon) {
    setDeletingId(coupon.id);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/slug/${encodeURIComponent(coupon.slug)}`,
        {
          method: "DELETE",
        },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      if (!response.ok || payload?.success !== true) {
        throw new Error(getMessage(payload, "Could not delete coupon."));
      }
      setCoupons((current) => current.filter((item) => item.id !== coupon.id));
      notify("Coupon deleted successfully.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not delete coupon.",
      );
    } finally {
      setDeletingId("");
    }
  }

  async function updateExpiryDate(coupon: Coupon) {
    const expiryDate =
      expiryDates[coupon.id] ?? coupon.couponExpiryDate?.slice(0, 10) ?? "";
    setExpiryUpdatingId(coupon.id);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/${encodeURIComponent(coupon.id)}/expiry-date`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ couponExpiryDate: expiryDate || null }),
        },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      if (!response.ok || payload?.success !== true) {
        throw new Error(
          getMessage(payload, "Could not update coupon expiry date."),
        );
      }
      notify("Coupon expiry date updated.");
      await refreshCoupons();
      setEditExpiryCoupon(undefined);
      setExpiryDates((current) => {
        const next = { ...current };
        delete next[coupon.id];
        return next;
      });
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not update coupon expiry date.",
      );
    } finally {
      setExpiryUpdatingId("");
    }
  }

  function startExpiryEdit(coupon: Coupon) {
    setExpiryDates((current) => ({
      ...current,
      [coupon.id]: coupon.couponExpiryDate?.slice(0, 10) ?? "",
    }));
    setEditExpiryCoupon(coupon);
  }

  function cancelExpiryEdit() {
    if (!editExpiryCoupon) return;
    const couponId = editExpiryCoupon.id;
    setEditExpiryCoupon(undefined);
    setExpiryDates((current) => {
      const next = { ...current };
      delete next[couponId];
      return next;
    });
  }

  async function sendAllCouponEmails() {
    if (bulkSending) return;
    setBulkSending(true);
    setBulkSendError("");
    setBulkSendSummary(null);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/send-emails`,
        { method: "POST" },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      const data =
        payload?.data && typeof payload.data === "object"
          ? (payload.data as Record<string, unknown>)
          : null;
      const numericFields = [
        "totalCoupons",
        "eligibleCoupons",
        "sentCount",
        "failedCount",
        "skippedExpiredCount",
      ];
      if (
        !response.ok ||
        payload?.success !== true ||
        !data ||
        typeof data.conferenceId !== "string" ||
        typeof data.conferenceName !== "string" ||
        numericFields.some((key) => typeof data[key] !== "number") ||
        !Array.isArray(data.failedEmails)
      ) {
        throw new Error(
          getMessage(payload, "Could not send coupon emails."),
        );
      }
      const failedEmails = data.failedEmails.filter(
        (entry): entry is BulkCouponEmailSummary["failedEmails"][number] =>
          !!entry &&
          typeof entry === "object" &&
          ["couponId", "fullName", "email", "couponCode", "message"].every(
            (key) => typeof (entry as Record<string, unknown>)[key] === "string",
          ),
      );
      setBulkSendSummary({
        conferenceId: data.conferenceId,
        conferenceName: data.conferenceName,
        totalCoupons: data.totalCoupons as number,
        eligibleCoupons: data.eligibleCoupons as number,
        sentCount: data.sentCount as number,
        failedCount: data.failedCount as number,
        skippedExpiredCount: data.skippedExpiredCount as number,
        failedEmails,
      });
    } catch (error) {
      setBulkSendError(
        error instanceof Error ? error.message : "Could not send coupon emails.",
      );
    } finally {
      setBulkSending(false);
    }
  }

  async function sendCouponEmail(coupon: Coupon) {
    if (sendingCouponId) return;
    setSendingCouponId(coupon.id);
    try {
      const response = await fetch(
        `/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/${encodeURIComponent(coupon.id)}/send-email`,
        { method: "POST" },
      );
      const payload = (await response
        .json()
        .catch(() => null)) as CouponPayload | null;
      if (!response.ok || payload?.success !== true) {
        throw new Error(getMessage(payload, "Could not send coupon email."));
      }
      const data =
        payload?.data && typeof payload.data === "object"
          ? (payload.data as Record<string, unknown>)
          : null;
      notify(
        data && typeof data.email === "string"
          ? `Coupon email sent to ${data.email}.`
          : `Coupon email sent for ${coupon.couponCode}.`,
      );
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not send coupon email.",
      );
    } finally {
      setSendingCouponId("");
    }
  }

  function exportCoupons() {
    downloadCsv(
      `meditalk-${conferenceName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-coupons.csv`,
      [
        [
          "Coupon code",
          "Full name",
          "Email",
          "Mobile",
          "Status",
          "Expiry date",
          "Imported at",
        ],
        ...filteredCoupons.map((coupon) => [
          coupon.couponCode,
          coupon.fullName,
          coupon.email,
          coupon.mobile || "",
          coupon.status,
          coupon.couponExpiryDate || "",
          coupon.importedAt || "",
        ]),
      ],
    );
  }

  return (
    <div className="coupon-manager">
      <div className="manage-panel-head coupon-manager-head">
        <div>
          <h2>Coupons</h2>
          <p>Generate, assign and update coupon codes.</p>
        </div>
        <div className="coupon-manager-head-actions">
          <div className="coupon-summary">
            <strong>{coupons.length}</strong>
            <span>conference coupons</span>
          </div>
          <button
            className="secondary"
            type="button"
            onClick={() => void sendAllCouponEmails()}
            disabled={bulkSending}
          >
            {bulkSending ? (
              <>
                <LoaderCircle className="spin" size={15} />
                Sending…
              </>
            ) : (
              "Send All Coupon Emails"
            )}
          </button>
          <ExportButton onClick={exportCoupons} />
        </div>
      </div>

      {(bulkSendError || bulkSendSummary) && (
        <section className="coupon-email-summary" aria-live="polite">
          {bulkSendError ? (
            <p className="form-error" role="alert">
              {bulkSendError}
            </p>
          ) : bulkSendSummary ? (
            <>
              <div className="coupon-email-summary-head">
                <div>
                  <strong>Bulk coupon email summary</strong>
                  <span>
                    {bulkSendSummary.conferenceName}
                  </span>
                </div>
              </div>
              <div className="coupon-email-metrics">
                <div><span>Total</span><strong>{bulkSendSummary.totalCoupons}</strong></div>
                <div><span>Eligible</span><strong>{bulkSendSummary.eligibleCoupons}</strong></div>
                <div><span>Sent</span><strong>{bulkSendSummary.sentCount}</strong></div>
                <div><span>Failed</span><strong>{bulkSendSummary.failedCount}</strong></div>
                <div><span>Skipped expired</span><strong>{bulkSendSummary.skippedExpiredCount}</strong></div>
              </div>
              {bulkSendSummary.failedEmails.length > 0 && (
                <div className="table-scroll coupon-email-failures">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Coupon code</th>
                        <th>Failure reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkSendSummary.failedEmails.map((failure) => (
                        <tr key={failure.couponId}>
                          <td>{failure.fullName || "—"}</td>
                          <td>{failure.email || "—"}</td>
                          <td><code className="coupon-code">{failure.couponCode || "—"}</code></td>
                          <td>{failure.message || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </section>
      )}

      <form className="coupon-import-panel" onSubmit={importCoupons}>
        <div className="coupon-import-copy">
          <div className="coupon-import-icon">
            <FileSpreadsheet size={18} />
          </div>
          <div>
            <strong>Import coupons</strong>
            <p>
              Excel (.xlsx) or CSV with name and email columns; mobile is
              optional. Set the expiry date for imported coupons.
            </p>
          </div>
        </div>
        <div className="coupon-import-controls">
          <input
            ref={fileInput}
            className="coupon-file-input"
            type="file"
            name="file"
            accept=".xlsx,.csv"
            onChange={chooseFile}
            aria-label="Choose Excel or CSV coupon file"
          />
          <button
            className="secondary"
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={importing}
          >
            <FileSpreadsheet size={15} /> Choose file
          </button>
          <span className="coupon-file-name" title={selectedFile?.name}>
            {selectedFile?.name || "No file selected"}
          </span>
          <div className="coupon-import-expiry">
            <span>Expiry date</span>
            <CouponDatePicker
              value={importExpiryDate}
              onChange={setImportExpiryDate}
              placeholder="Choose a date"
              ariaLabel="Coupon import expiry date"
              disabled={importing}
            />
          </div>
          <button
            className="primary"
            type="submit"
            disabled={importing || !selectedFile || !importExpiryDate}
          >
            {importing ? (
              <>
                <LoaderCircle className="spin" size={15} /> Importing…
              </>
            ) : (
              <>
                <Upload size={15} /> Import file
              </>
            )}
          </button>
        </div>
        {fileError && (
          <p className="form-error coupon-import-error" role="alert">
            {fileError}
          </p>
        )}
      </form>

      <TableToolbar
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Search coupon code, name or email..."
        filter={filter}
        onFilter={(value) => {
          setFilter(value);
          setPage(1);
        }}
        filterOptions={[
          { label: "All statuses", value: "All statuses" },
          ...statuses.map((status) => ({ label: status, value: status })),
        ]}
      />

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>COUPON CODE</th>
              <th>FULL NAME</th>
              <th>EMAIL</th>
              <th>MOBILE</th>
              <th>STATUS</th>
              <th>EXPIRY DATE</th>
              <th>IMPORTED</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            {!loading &&
              !listError &&
              visibleCoupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td>
                    <code className="coupon-code">{coupon.couponCode}</code>
                  </td>
                  <td>
                    <strong>{coupon.fullName}</strong>
                  </td>
                  <td>{coupon.email || "—"}</td>
                  <td>{coupon.mobile || "—"}</td>
                  <td>
                    <Badge
                      variant={
                        coupon.status === "Expired"
                          ? "destructive"
                          : coupon.status === "Used"
                            ? "secondary"
                            : "default"
                      }
                    >
                      {coupon.status}
                    </Badge>
                  </td>
                  <td>{formatDate(coupon.couponExpiryDate || undefined)}</td>
                  <td>
                    <small className="muted">
                      {formatDate(coupon.importedAt || coupon.createdAt)}
                    </small>
                  </td>
                  <td>
                    <RowActions
                      label={`coupon ${coupon.couponCode}`}
                      onView={() => void openDetails(coupon.slug)}
                      onEdit={() => startExpiryEdit(coupon)}
                      onSendEmail={
                        sendingCouponId === coupon.id
                          ? undefined
                          : () => void sendCouponEmail(coupon)
                      }
                      onDelete={() => void deleteCoupon(coupon)}
                      deleteDescription={`Coupon ${coupon.couponCode} for ${coupon.email} will be permanently removed.`}
                    />
                    {deletingId === coupon.id && (
                      <span className="sr-only" role="status">
                        Deleting coupon
                      </span>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {loading ? (
          <div className="empty-state" role="status">
            Loading coupons…
          </div>
        ) : listError ? (
          <div className="empty-state coupon-list-error" role="alert">
            <span>{listError}</span>
            <button
              className="secondary"
              type="button"
              onClick={() => void refreshCoupons()}
            >
              Retry
            </button>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="empty-state">
            {search || filter !== "All statuses"
              ? "No coupons match your filters."
              : "No coupons have been imported for this conference."}
          </div>
        ) : null}
      </div>
      {!loading && !listError && filteredCoupons.length > 0 && (
        <TablePagination
          totalItems={filteredCoupons.length}
          page={currentPage}
          pageSize={couponPageSize}
          onPageChange={setPage}
          itemLabel="coupons"
        />
      )}

      {notice && (
        <div className="toast" role="status">
          <Check size={15} />
          <span>{notice}</span>
        </div>
      )}
      {editExpiryCoupon && (
        <div
          className="overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              expiryUpdatingId !== editExpiryCoupon.id
            ) {
              cancelExpiryEdit();
            }
          }}
        >
          <section
            className="drawer coupon-details"
            role="dialog"
            aria-modal="true"
            aria-labelledby="coupon-expiry-title"
          >
            <div className="drawer-head">
              <h2 id="coupon-expiry-title">Edit coupon expiry date</h2>
              <button
                type="button"
                className="close-button"
                onClick={cancelExpiryEdit}
                aria-label="Close expiry date editor"
                disabled={expiryUpdatingId === editExpiryCoupon.id}
              >
                ×
              </button>
            </div>
            <dl className="coupon-detail-list">
              <div>
                <dt>Coupon code</dt>
                <dd>
                  <code>{editExpiryCoupon.couponCode}</code>
                </dd>
              </div>
              <div>
                <dt>Member</dt>
                <dd>{editExpiryCoupon.fullName || "—"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{editExpiryCoupon.email || "—"}</dd>
              </div>
            </dl>
            <div className="coupon-expiry-editor">
              <span>Expiry date</span>
              <CouponDatePicker
                value={expiryDates[editExpiryCoupon.id] ?? ""}
                onChange={(value) =>
                  setExpiryDates((current) => ({
                    ...current,
                    [editExpiryCoupon.id]: value,
                  }))
                }
                placeholder="No expiry date"
                ariaLabel={`Expiry date for ${editExpiryCoupon.couponCode}`}
                disabled={expiryUpdatingId === editExpiryCoupon.id}
                allowClear
              />
            </div>
            <div className="drawer-actions">
              <button
                className="primary"
                type="button"
                onClick={() => void updateExpiryDate(editExpiryCoupon)}
                disabled={expiryUpdatingId === editExpiryCoupon.id}
              >
                {expiryUpdatingId === editExpiryCoupon.id ? "Saving…" : "Save"}
              </button>
              <button
                className="secondary"
                type="button"
                onClick={cancelExpiryEdit}
                disabled={expiryUpdatingId === editExpiryCoupon.id}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}
      {(detailsLoading || detailsError || viewCoupon) && (
        <div
          className="overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !detailsLoading) {
              setViewCoupon(undefined);
              setDetailsError("");
            }
          }}
        >
          <section
            className="drawer coupon-details"
            role="dialog"
            aria-modal="true"
            aria-labelledby="coupon-details-title"
          >
            <div className="drawer-head">
              <h2 id="coupon-details-title">Coupon details</h2>
              <button
                type="button"
                className="close-button"
                onClick={() => {
                  setViewCoupon(undefined);
                  setDetailsError("");
                }}
                aria-label="Close coupon details"
                disabled={detailsLoading}
              >
                ×
              </button>
            </div>
            {detailsLoading ? (
              <p className="empty-state" role="status">
                Loading coupon details…
              </p>
            ) : detailsError ? (
              <p className="form-error" role="alert">
                {detailsError}
              </p>
            ) : viewCoupon ? (
              <dl className="coupon-detail-list">
                <div>
                  <dt>Coupon code</dt>
                  <dd>
                    <code>{viewCoupon.couponCode}</code>
                  </dd>
                </div>
                <div>
                  <dt>Full name</dt>
                  <dd>{viewCoupon.fullName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{viewCoupon.email}</dd>
                </div>
                <div>
                  <dt>Mobile</dt>
                  <dd>{viewCoupon.mobile || "—"}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{viewCoupon.status}</dd>
                </div>
                <div>
                  <dt>Expiry date</dt>
                  <dd>
                    {formatDate(viewCoupon.couponExpiryDate || undefined)}
                  </dd>
                </div>
                <div>
                  <dt>Imported at</dt>
                  <dd>
                    {formatDate(viewCoupon.importedAt || viewCoupon.createdAt)}
                  </dd>
                </div>
              </dl>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
