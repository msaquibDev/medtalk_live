"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Check, FileSpreadsheet, LoaderCircle, Upload } from "lucide-react";
import { RowActions } from "@/components/admin/RowActions";
import { TablePagination } from "@/components/admin/TablePagination";
import { ExportButton, TableToolbar } from "@/components/admin/TableToolbar";
import { downloadCsv } from "@/lib/csv";

export type Coupon = {
  id: string;
  conferenceId: string;
  userId?: string;
  fullName: string;
  email: string;
  mobile?: string | null;
  couponCode: string;
  importedAt?: string;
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

function readCoupon(value: unknown): Coupon | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item._id !== "string" ||
    typeof item.conferenceId !== "string" ||
    typeof item.fullName !== "string" ||
    typeof item.email !== "string" ||
    typeof item.couponCode !== "string" ||
    typeof item.status !== "string" ||
    (item.mobile !== undefined && item.mobile !== null && typeof item.mobile !== "string") ||
    (item.importedAt !== undefined && typeof item.importedAt !== "string") ||
    (item.createdAt !== undefined && typeof item.createdAt !== "string") ||
    (item.updatedAt !== undefined && typeof item.updatedAt !== "string")
  ) return null;
  return {
    id: item._id,
    conferenceId: item.conferenceId,
    ...(typeof item.userId === "string" ? { userId: item.userId } : {}),
    fullName: item.fullName,
    email: item.email,
    ...(typeof item.mobile === "string" || item.mobile === null ? { mobile: item.mobile } : {}),
    couponCode: item.couponCode,
    ...(typeof item.importedAt === "string" ? { importedAt: item.importedAt } : {}),
    status: item.status,
    ...(typeof item.createdAt === "string" ? { createdAt: item.createdAt } : {}),
    ...(typeof item.updatedAt === "string" ? { updatedAt: item.updatedAt } : {}),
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
    : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function CouponManager({ conferenceId, conferenceName }: { conferenceId: string; conferenceName: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [page, setPage] = useState(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [importing, setImporting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [notice, setNotice] = useState("");
  const [viewCoupon, setViewCoupon] = useState<Coupon | undefined>();
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const notify = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => current === message ? "" : current), 3200);
  }, []);

  const refreshCoupons = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const response = await fetch(`/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons`, { cache: "no-store" });
      const payload = await response.json().catch(() => null) as CouponPayload | null;
      if (!response.ok || payload?.success !== true || !Array.isArray(payload.data)) {
        throw new Error(getMessage(payload, "Could not load conference coupons."));
      }
      const rows = payload.data.map(readCoupon);
      if (rows.some((coupon) => coupon === null)) {
        throw new Error("The coupon list did not match the documented response schema.");
      }
      setCoupons(rows as Coupon[]);
    } catch (error) {
      setCoupons([]);
      setListError(error instanceof Error ? error.message : "Could not load conference coupons.");
    } finally {
      setLoading(false);
    }
  }, [conferenceId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refreshCoupons(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshCoupons]);

  const statuses = useMemo(() => Array.from(new Set(coupons.map((coupon) => coupon.status))), [coupons]);
  const filteredCoupons = useMemo(() => coupons.filter((coupon) =>
    `${coupon.couponCode} ${coupon.fullName} ${coupon.email} ${coupon.mobile || ""} ${coupon.status}`
      .toLowerCase().includes(search.trim().toLowerCase()) &&
    (filter === "All statuses" || coupon.status === filter),
  ), [coupons, search, filter]);
  const pageCount = Math.max(1, Math.ceil(filteredCoupons.length / couponPageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleCoupons = filteredCoupons.slice((currentPage - 1) * couponPageSize, currentPage * couponPageSize);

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
    setImporting(true);
    setFileError("");
    try {
      const body = new FormData();
      body.append("file", selectedFile, selectedFile.name);
      const response = await fetch(`/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/import`, {
        method: "POST",
        body,
      });
      const payload = await response.json().catch(() => null) as CouponPayload | null;
      const result = payload?.data as { conferenceId?: unknown; importedCount?: unknown; skippedCount?: unknown } | undefined;
      if (
        !response.ok || payload?.success !== true || !result ||
        typeof result.conferenceId !== "string" ||
        result.conferenceId !== conferenceId ||
        typeof result.importedCount !== "number" ||
        typeof result.skippedCount !== "number"
      ) {
        throw new Error(getMessage(payload, "Coupon import failed. Check the file columns and try again."));
      }
      setSelectedFile(null);
      if (fileInput.current) fileInput.current.value = "";
      notify(`${result.importedCount} coupons imported; ${result.skippedCount} rows skipped.`);
      await refreshCoupons();
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Coupon import failed. Try again.");
    } finally {
      setImporting(false);
    }
  }

  async function openDetails(couponId: string) {
    setViewCoupon(undefined);
    setDetailsError("");
    setDetailsLoading(true);
    try {
      const response = await fetch(`/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/${encodeURIComponent(couponId)}`, { cache: "no-store" });
      const payload = await response.json().catch(() => null) as CouponPayload | null;
      const coupon = readCoupon(payload?.data);
      if (!response.ok || payload?.success !== true || !coupon) {
        throw new Error(getMessage(payload, "Could not load coupon details."));
      }
      setViewCoupon(coupon);
    } catch (error) {
      setDetailsError(error instanceof Error ? error.message : "Could not load coupon details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function deleteCoupon(coupon: Coupon) {
    setDeletingId(coupon.id);
    try {
      const response = await fetch(`/api/admin/conferences/${encodeURIComponent(conferenceId)}/coupons/${encodeURIComponent(coupon.id)}`, {
        method: "DELETE",
      });
      const payload = await response.json().catch(() => null) as CouponPayload | null;
      if (!response.ok || payload?.success !== true) {
        throw new Error(getMessage(payload, "Could not delete coupon."));
      }
      setCoupons((current) => current.filter((item) => item.id !== coupon.id));
      notify("Coupon deleted successfully.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete coupon.");
    } finally {
      setDeletingId("");
    }
  }

  function exportCoupons() {
    downloadCsv(`meditalk-${conferenceName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-coupons.csv`, [
      ["Coupon code", "Full name", "Email", "Mobile", "Status", "Imported at"],
      ...filteredCoupons.map((coupon) => [coupon.couponCode, coupon.fullName, coupon.email, coupon.mobile || "", coupon.status, coupon.importedAt || ""]),
    ]);
  }

  return (
    <div className="coupon-manager">
      <div className="coupon-toolbar">
        <div className="coupon-summary">
          <strong>{coupons.length}</strong>
          <span>conference coupons</span>
        </div>
        <ExportButton onClick={exportCoupons} />
      </div>

      <form className="coupon-import-panel" onSubmit={importCoupons}>
        <div className="coupon-import-copy">
          <div className="coupon-import-icon"><FileSpreadsheet size={18} /></div>
          <div>
            <strong>Import coupons</strong>
            <p>Excel (.xlsx) or CSV with name and email columns; mobile is optional.</p>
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
          <button className="secondary" type="button" onClick={() => fileInput.current?.click()} disabled={importing}>
            <FileSpreadsheet size={15} /> Choose file
          </button>
          <span className="coupon-file-name" title={selectedFile?.name}>{selectedFile?.name || "No file selected"}</span>
          <button className="primary" type="submit" disabled={importing || !selectedFile}>
            {importing ? <><LoaderCircle className="spin" size={15} /> Importing…</> : <><Upload size={15} /> Import file</>}
          </button>
        </div>
        {fileError && <p className="form-error coupon-import-error" role="alert">{fileError}</p>}
      </form>

      <TableToolbar
        search={search}
        onSearch={(value) => { setSearch(value); setPage(1); }}
        placeholder="Search coupon code, name or email..."
        filter={filter}
        onFilter={(value) => { setFilter(value); setPage(1); }}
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
              <th>IMPORTED</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            {!loading && !listError && visibleCoupons.map((coupon) => (
              <tr key={coupon.id}>
                <td><code className="coupon-code">{coupon.couponCode}</code></td>
                <td><strong>{coupon.fullName}</strong></td>
                <td>{coupon.email}</td>
                <td>{coupon.mobile || "—"}</td>
                <td><span className="status-pill"><i />{coupon.status}</span></td>
                <td><small className="muted">{formatDate(coupon.importedAt || coupon.createdAt)}</small></td>
                <td>
                  <RowActions
                    label={`coupon ${coupon.couponCode}`}
                    onView={() => void openDetails(coupon.id)}
                    onDelete={() => void deleteCoupon(coupon)}
                    deleteDescription={`Coupon ${coupon.couponCode} for ${coupon.email} will be permanently removed.`}
                  />
                  {deletingId === coupon.id && <span className="sr-only" role="status">Deleting coupon</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading ? <div className="empty-state" role="status">Loading coupons…</div> : listError ? (
          <div className="empty-state coupon-list-error" role="alert">
            <span>{listError}</span>
            <button className="secondary" type="button" onClick={() => void refreshCoupons()}>Retry</button>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="empty-state">{search || filter !== "All statuses" ? "No coupons match your filters." : "No coupons have been imported for this conference."}</div>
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

      {notice && <div className="toast" role="status"><Check size={15} /><span>{notice}</span></div>}
      {(detailsLoading || detailsError || viewCoupon) && (
        <div className="overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !detailsLoading) {
            setViewCoupon(undefined);
            setDetailsError("");
          }
        }}>
          <section className="drawer coupon-details" role="dialog" aria-modal="true" aria-labelledby="coupon-details-title">
            <div className="drawer-head">
              <h2 id="coupon-details-title">Coupon details</h2>
              <button type="button" className="close-button" onClick={() => { setViewCoupon(undefined); setDetailsError(""); }} aria-label="Close coupon details" disabled={detailsLoading}>×</button>
            </div>
            {detailsLoading ? <p className="empty-state" role="status">Loading coupon details…</p> : detailsError ? <p className="form-error" role="alert">{detailsError}</p> : viewCoupon ? (
              <dl className="coupon-detail-list">
                <div><dt>Coupon code</dt><dd><code>{viewCoupon.couponCode}</code></dd></div>
                <div><dt>Full name</dt><dd>{viewCoupon.fullName}</dd></div>
                <div><dt>Email</dt><dd>{viewCoupon.email}</dd></div>
                <div><dt>Mobile</dt><dd>{viewCoupon.mobile || "—"}</dd></div>
                <div><dt>Status</dt><dd>{viewCoupon.status}</dd></div>
                <div><dt>Imported at</dt><dd>{formatDate(viewCoupon.importedAt || viewCoupon.createdAt)}</dd></div>
                <div><dt>Coupon ID</dt><dd>{viewCoupon.id}</dd></div>
              </dl>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
