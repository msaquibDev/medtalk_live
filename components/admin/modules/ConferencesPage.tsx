"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { ConferenceForm } from "@/components/admin/forms/ConferenceForm";
import { ConferenceTable } from "@/components/admin/tables/ConferenceTable";
import { PageHeading, SearchField } from "@/components/admin/PageHeading";
import { SelectField } from "@/components/admin/SelectField";
import { TablePagination } from "@/components/admin/TablePagination";
import type { Conference } from "@/components/admin/model";
import {
  getConferenceMessage,
  normalizeConference,
  type ConferencePagination,
} from "@/lib/conferences";

const initialPagination: ConferencePagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export function ConferencesPage() {
  const { specialities } = useAdminData();
  const [conferences, setConferences] = useState<Conference[]>([]);
  const [pagination, setPagination] = useState(initialPagination);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [dynamicStatus, setDynamicStatus] = useState("All dynamic statuses");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Conference | undefined>();

  const refresh = useCallback(async () => {
    startTransition(() => {
      setLoading(true);
      setError("");
    });
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(initialPagination.limit),
        sortBy: "startDateTime",
        order: "desc",
      });
      if (search.trim()) params.set("search", search.trim());
      if (status !== "All statuses") params.set("status", status);
      if (dynamicStatus !== "All dynamic statuses") {
        const response = await fetch("/api/admin/conferences/all", { cache: "no-store" });
        const payload = (await response.json().catch(() => null)) as {
          message?: unknown;
          data?: unknown;
        } | null;
        if (!response.ok || !payload || !Array.isArray(payload.data))
          throw new Error(getConferenceMessage(payload, "Could not load conferences."));
        const rows = payload.data.map(normalizeConference);
        if (rows.some((row) => row === null))
          throw new Error("The conference list did not match the documented response schema.");
        const query = search.trim().toLowerCase();
        const filtered = (rows as Conference[]).filter((row) => {
          const matchesStatus = status === "All statuses" || row.status === status;
          const matchesDynamicStatus = row.dynamicStatus === dynamicStatus;
          const matchesSearch = !query || (row.name + " " + row.venue).toLowerCase().includes(query);
          return matchesStatus && matchesDynamicStatus && matchesSearch;
        });
        const totalPages = Math.max(1, Math.ceil(filtered.length / initialPagination.limit));
        const currentPage = Math.min(page, totalPages);
        const startIndex = (currentPage - 1) * initialPagination.limit;
        startTransition(() => {
          setConferences(filtered.slice(startIndex, startIndex + initialPagination.limit));
          setPagination({
            total: filtered.length,
            page: currentPage,
            limit: initialPagination.limit,
            totalPages,
            hasNextPage: currentPage < totalPages,
            hasPrevPage: currentPage > 1,
          });
        });
        if (currentPage !== page) setPage(currentPage);
        return;
      }
      const response = await fetch(`/api/admin/conferences?${params}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        message?: unknown;
        data?: unknown;
        pagination?: ConferencePagination;
      } | null;
      if (
        !response.ok ||
        !payload ||
        !Array.isArray(payload.data) ||
        !payload.pagination
      )
        throw new Error(
          getConferenceMessage(payload, "Could not load conferences."),
        );
      const rows = payload.data.map(normalizeConference);
      if (rows.some((row) => row === null))
        throw new Error(
          "The conference list did not match the documented response schema.",
        );
      startTransition(() => {
        setConferences(rows as Conference[]);
        setPagination(payload.pagination as ConferencePagination);
      });
    } catch (caught) {
      startTransition(() => {
        setConferences([]);
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load conferences.",
        );
      });
    } finally {
      startTransition(() => setLoading(false));
    }
  }, [page, search, status, dynamicStatus]);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function openCreate() {
    setEditing(undefined);
    setFormError("");
    setFormOpen(true);
  }
  function closeForm() {
    if (!saving) {
      setFormOpen(false);
      setEditing(undefined);
      setFormError("");
    }
  }

  async function saveConference(form: FormData) {
    const type = String(form.get("conferenceType") || "");
    const amount = String(form.get("amount") || "").trim();
    if (type === "Paid" && !amount) {
      setFormError("Enter an amount for a paid conference.");
      return;
    }
    if (type !== "Paid" || !amount) form.delete("amount");
    const image = form.get("image");
    const banner = form.get("banner");
    const brochure = form.get("brochureUpload");
    for (const file of [image, banner]) {
      if (file instanceof File && file.size > 5 * 1024 * 1024) {
        setFormError(
          "Conference image and banner files must be 5 MB or smaller.",
        );
        return;
      }
      if (
        file instanceof File &&
        file.size > 0 &&
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      ) {
        setFormError("Use a JPG, PNG, or WEBP image.");
        return;
      }
    }
    if (brochure instanceof File && brochure.size > 10 * 1024 * 1024) {
      setFormError("The brochure PDF must be 10 MB or smaller.");
      return;
    }
    if (
      brochure instanceof File &&
      brochure.size > 0 &&
      brochure.type !== "application/pdf"
    ) {
      setFormError("The brochure must be a PDF.");
      return;
    }
    const start = new Date(String(form.get("startDateTime")));
    const end = new Date(String(form.get("endDateTime")));
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setFormError("Enter valid start and end dates.");
      return;
    }
    if (end < start) {
      setFormError("The end date must be after the start date.");
      return;
    }
    form.set("startDateTime", start.toISOString());
    form.set("endDateTime", end.toISOString());
    setSaving(true);
    setFormError("");
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        editing
          ? `/api/admin/conferences/slug/${encodeURIComponent(String(editing.slug || editing.id))}`
          : "/api/admin/conferences",
        { method: editing ? "PUT" : "POST", body: form },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          getConferenceMessage(payload, "Could not save the conference."),
        );
      setFormOpen(false);
      setEditing(undefined);
      setNotice(
        editing
          ? "Conference updated successfully."
          : "Conference created successfully.",
      );
      await refresh();
    } catch (caught) {
      setFormError(
        caught instanceof Error
          ? caught.message
          : "Could not save the conference.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteConference(id: string | number) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/conferences/slug/${encodeURIComponent(String(conferences.find((conference) => String(conference.id) === String(id))?.slug || id))}`,
        { method: "DELETE" },
      );
      const payload = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          getConferenceMessage(payload, "Could not delete the conference."),
        );
      setNotice("Conference deleted successfully.");
      if (conferences.length === 1 && page > 1)
        setPage((current) => current - 1);
      else await refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not delete the conference.",
      );
    }
  }

  return (
    <>
      <PageHeading
        title="Conferences"
        action={
          <button className="primary" type="button" onClick={openCreate}>
            + Add conference
          </button>
        }
      />
      {notice && (
        <div className="toast" role="status">
          <Check size={15} />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}{" "}
          <button
            className="text-button"
            type="button"
            onClick={() => void refresh()}
          >
            Retry
          </button>
        </p>
      )}
      <div className="metric-strip">
        <strong>
          {pagination.total} <small>all conferences</small>
        </strong>
        <SearchField
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search conferences..."
        />
        <SelectField
          name="conference-status-filter"
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={["All statuses", "Active", "Inactive"].map((value) => ({
            label: value,
            value,
          }))}
          className="conference-filter-select"
        />
        <SelectField
          name="conference-dynamic-status-filter"
          value={dynamicStatus}
          onValueChange={(value) => {
            setDynamicStatus(value);
            setPage(1);
          }}
          options={["All dynamic statuses", "Upcoming", "Live", "Past"].map((value) => ({
            label: value,
            value,
          }))}
          className="conference-filter-select"
        />
      </div>
      <section className="panel table-panel">
        {loading ? (
          <div className="empty-state" role="status">
            Loading conferences…
          </div>
        ) : (
          <>
            <ConferenceTable
              rows={conferences}
              specialities={specialities}
              onEdit={(item) => {
                setEditing(item);
                setFormError("");
                setFormOpen(true);
              }}
              onDelete={(id) => void deleteConference(id)}
            />
            {pagination.total > 0 && (
              <TablePagination
                totalItems={pagination.total}
                page={pagination.page}
                pageSize={pagination.limit}
                onPageChange={setPage}
                itemLabel="conferences"
              />
            )}
          </>
        )}
      </section>
      {formOpen && (
        <ConferenceForm
          initial={editing}
          specialities={specialities}
          onSave={saveConference}
          onCancel={closeForm}
          saving={saving}
          serverError={formError}
        />
      )}
    </>
  );
}
