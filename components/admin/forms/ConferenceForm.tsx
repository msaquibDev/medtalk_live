"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { X } from "lucide-react";
import type { Conference, Speciality } from "@/components/admin/model";
import { Field } from "@/components/admin/PageHeading";
import { SelectField } from "@/components/admin/SelectField";
import { ConferenceDateTimeField } from "@/components/admin/ConferenceDateTimeField";

type Props = {
  initial?: Conference;
  specialities: Speciality[];
  onSave: (value: FormData) => Promise<void>;
  onCancel: () => void;
  saving?: boolean;
  serverError?: string;
};

export function ConferenceForm({
  initial,
  specialities,
  onSave,
  onCancel,
  saving = false,
  serverError = "",
}: Props) {
  const [dateError, setDateError] = useState("");
  const [conferenceType, setConferenceType] = useState<Conference["type"]>(initial?.type || "Paid");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const startDate = String(form.get("startDate") || "");
    const endDate = String(form.get("endDate") || "");
    const startTime = String(form.get("startTime") || "");
    const endTime = String(form.get("endTime") || "");
    if (!startDate || !endDate) {
      setDateError("Choose both a start date and an end date.");
      return;
    }
    setDateError("");
    form.set(
      "startDateTime",
      new Date(`${startDate}T${startTime || "09:00"}:00`).toISOString(),
    );
    form.set(
      "endDateTime",
      new Date(`${endDate}T${endTime || "17:00"}:00`).toISOString(),
    );
    form.delete("startDate");
    form.delete("startTime");
    form.delete("endDate");
    form.delete("endTime");
    await onSave(form);
  }

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel();
      }}
    >
      <form className="drawer" onSubmit={submit}>
        <div className="drawer-head">
          <h2>{initial ? "Edit Conference" : "Add Conference"}</h2>
          <button
            type="button"
            className="close-button"
            onClick={onCancel}
            aria-label="Close"
            disabled={saving}
          >
            <X size={17} />
          </button>
        </div>
        {serverError && (
          <p className="form-error" role="alert">
            {serverError}
          </p>
        )}
        {dateError && (
          <p className="form-error" role="alert">
            {dateError}
          </p>
        )}
        {specialities.length === 0 && (
          <p className="form-error" role="alert">
            No specialities are available. Load specialities before adding a
            conference.
          </p>
        )}
        <Field label="Conference name" required>
          <input
            name="conferenceName"
            defaultValue={initial?.name}
            required
            maxLength={200}
          />
        </Field>
        <Field label="Speciality" required>
          <SelectField
            name="specialityId"
            defaultValue={initial?.specialityId || specialities[0]?.id}
            required
            placeholder="Select speciality"
            searchable
            searchPlaceholder="Search specialities"
            noResultsText="No matching specialities."
            options={specialities.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
          />
        </Field>
        <Field label="Start date and time" required>
          <ConferenceDateTimeField
            dateName="startDate"
            timeName="startTime"
            datePlaceholder="Select start date"
            initialValue={initial?.startDateTime}
            defaultTime="09:00"
            timeLabel="Start time"
          />
        </Field>
        <Field label="End date and time" required>
          <ConferenceDateTimeField
            dateName="endDate"
            timeName="endTime"
            datePlaceholder="Select end date"
            initialValue={initial?.endDateTime}
            defaultTime="17:00"
            timeLabel="End time"
          />
        </Field>
        <Field label="Venue" required>
          <input name="venue" defaultValue={initial?.venue} required />
        </Field>
        <Field label="Conference details" required={!initial}>
          <textarea
            className="conference-detail-textarea"
            name="conferenceDetail"
            defaultValue={initial?.conferenceDetail || ""}
            required={!initial}
          />
        </Field>
        <div className="form-row">
          <Field label="Conference type" required>
            <SelectField
              name="conferenceType"
              value={conferenceType}
              onValueChange={(value) => setConferenceType(value as Conference["type"])}
              required
              options={["Paid", "Free", "Restricted"].map((value) => ({
                value,
                label: value,
              }))}
            />
          </Field>
          <Field label="Amount">
            <input
              name="amount"
              type="number"
              min="0"
              step="0.01"
              disabled={conferenceType !== "Paid"}
              defaultValue={initial?.amount.replace(/[^0-9.]/g, "")}
            />
          </Field>
        </div>
        <Field label="Status" required>
          <SelectField
            name="status"
            defaultValue={
              initial?.status === "Inactive" ? "Inactive" : "Active"
            }
            required
            options={[
              { value: "Active", label: "Active" },
              { value: "Inactive", label: "Inactive" },
            ]}
          />
        </Field>
        <Field
          label={`Conference image${initial ? " (optional replacement)" : ""}`}
        >
          {initial?.image && (
            <a href={initial.image} target="_blank" rel="noreferrer">
              View current image
            </a>
          )}
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={!initial}
          />
          <small className="conference-upload-help">
            Recommended dimensions: 1536 x 1024 px (3:2). Accepted formats:
            JPG, PNG, or WEBP, up to 5 MB. Upload field: image.
          </small>
        </Field>
        <Field
          label={`Conference banner${initial ? " (optional replacement)" : ""}`}
        >
          {initial?.banner && (
            <a href={initial.banner} target="_blank" rel="noreferrer">
              View current banner
            </a>
          )}
          <input
            name="banner"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={!initial}
          />
          <small className="conference-upload-help">
            Recommended dimensions: 1536 x 1024 px (3:2). Accepted formats:
            JPG, PNG, or WEBP, up to 5 MB. Upload field: banner.
          </small>
        </Field>
        <Field
          label={`Brochure PDF${initial ? " (optional replacement)" : ""}`}
        >
          {initial?.brochureUpload && (
            <a href={initial.brochureUpload} target="_blank" rel="noreferrer">
              View current brochure
            </a>
          )}
          <input
            name="brochureUpload"
            type="file"
            accept="application/pdf"
            required={!initial}
          />
        </Field>
        <div className="drawer-actions">
          <button
            type="button"
            className="secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="primary"
            disabled={saving || specialities.length === 0}
          >
            {saving
              ? "Saving…"
              : initial
                ? "Save changes"
                : "Create conference"}
          </button>
        </div>
      </form>
    </div>
  );
}
