"use client";

import type { FormEvent } from "react";
import { X } from "lucide-react";
import { Field } from "@/components/admin/PageHeading";
import { SelectField } from "@/components/admin/SelectField";

export type Hall = {
  id: string;
  slug?: string;
  name: string;
  link: string;
  status: "Active" | "Inactive";
};

export function HallForm({
  initial,
  onSave,
  onCancel,
  saving = false,
  error = "",
}: {
  initial?: Hall;
  onSave: (hall: Omit<Hall, "id">) => Promise<void>;
  onCancel: () => void;
  saving?: boolean;
  error?: string;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await onSave({
      name: String(data.get("hallName")),
      link: String(data.get("streamLink")),
      status: String(data.get("status")) as Hall["status"],
    });
  }
  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <form className="drawer" onSubmit={submit}>
        <div className="drawer-head">
          <div>
            {/* <div className="eyebrow">CONFERENCE SETUP</div> */}
            <h2>{initial ? "Edit Hall" : "Add Hall"}</h2>
            {/* <p>Set the hall name and the attendee streaming link.</p> */}
          </div>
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
        {error && <p className="form-error" role="alert">{error}</p>}
        <Field label="Hall name" required>
          <input
            name="hallName"
            defaultValue={initial?.name}
            placeholder="Main auditorium"
            minLength={2}
            maxLength={100}
            required
            disabled={saving}
          />
        </Field>
        <Field label="Video or streaming link" required>
          <input
            name="streamLink"
            type="url"
            defaultValue={initial?.link}
            placeholder="https://"
            required
          />
        </Field>
        <Field label="Status">
          <SelectField
            name="status"
            defaultValue={initial?.status || "Active"}
            required
            options={["Active", "Inactive"].map((value) => ({
              label: value,
              value,
            }))}
          />
        </Field>
        <div className="drawer-actions">
          <button type="button" className="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button className="primary" disabled={saving}>
            {saving ? "Saving…" : initial ? "Save changes" : "Add hall"}
          </button>
        </div>
      </form>
    </div>
  );
}
