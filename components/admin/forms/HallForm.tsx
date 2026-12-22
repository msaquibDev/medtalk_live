"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { X } from "lucide-react";
import { Field } from "@/components/admin/PageHeading";
import { SelectField } from "@/components/admin/SelectField";

export type Hall = {
  id: string;
  slug?: string;
  name: string;
  link: string;
  videoThumbnail?: string | null;
  status: "Active" | "Inactive";
};

export type HallSaveValue = Omit<Hall, "id" | "videoThumbnail"> & {
  videoThumbnail?: string | null;
  videoThumbnailFile?: File;
};

export function HallForm({
  initial,
  onSave,
  onCancel,
  saving = false,
  error = "",
}: {
  initial?: Hall;
  onSave: (hall: HallSaveValue) => Promise<void>;
  onCancel: () => void;
  saving?: boolean;
  error?: string;
}) {
  const [thumbnailPreview, setThumbnailPreview] = useState(
    initial?.videoThumbnail || "",
  );
  const [thumbnailError, setThumbnailError] = useState("");

  useEffect(() => {
    return () => {
      if (thumbnailPreview.startsWith("blob:"))
        URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  async function validateThumbnail(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setThumbnailError("");
      setThumbnailPreview(initial?.videoThumbnail || "");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setThumbnailError("Use a JPG, PNG, or WEBP thumbnail.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setThumbnailError("The thumbnail must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    if (!initial) {
      if (thumbnailPreview.startsWith("blob:"))
        URL.revokeObjectURL(thumbnailPreview);
      setThumbnailPreview(objectUrl);
      setThumbnailError("");
      return;
    }
    const dimensions = await new Promise<{ width: number; height: number }>(
      (resolve, reject) => {
        const image = new Image();
        image.onload = () =>
          resolve({ width: image.width, height: image.height });
        image.onerror = () =>
          reject(new Error("Could not read the thumbnail image."));
        image.src = objectUrl;
      },
    ).catch((loadError: unknown) => {
      URL.revokeObjectURL(objectUrl);
      setThumbnailError(
        loadError instanceof Error
          ? loadError.message
          : "Could not read the thumbnail image.",
      );
      event.target.value = "";
      return null;
    });
    if (!dimensions) return;
    if (dimensions.width !== 1280 || dimensions.height !== 720) {
      URL.revokeObjectURL(objectUrl);
      setThumbnailError(
        `Thumbnail dimensions are ${dimensions.width} × ${dimensions.height}px. Recommended dimensions are 1280 × 720px (16:9).`,
      );
      event.target.value = "";
      return;
    }
    if (thumbnailPreview.startsWith("blob:"))
      URL.revokeObjectURL(thumbnailPreview);
    setThumbnailPreview(objectUrl);
    setThumbnailError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const thumbnail = data.get("videoThumbnail");
    const thumbnailFile =
      thumbnail instanceof File && thumbnail.size > 0 ? thumbnail : undefined;
    if (!initial && !thumbnailFile) {
      setThumbnailError("Select a video thumbnail image.");
      return;
    }
    await onSave({
      name: String(data.get("hallName")),
      link: String(data.get("streamLink")),
      videoThumbnail: initial?.videoThumbnail,
      videoThumbnailFile: thumbnailFile,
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
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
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
        <Field
          label={initial ? "Video thumbnail (existing)" : "Video thumbnail"}
        >
          {thumbnailPreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailPreview}
              alt="Hall thumbnail preview"
              className="hall-thumbnail-preview"
            />
          )}
          <input
            name="videoThumbnail"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => void validateThumbnail(event)}
            required={!initial}
            disabled={saving}
          />
          <small className="conference-upload-help">
            {initial
              ? "Recommended and enforced dimensions: 1280 × 720 px (16:9). "
              : "Recommended dimensions: 1280 × 720 px (16:9). "}
            JPG, PNG, or WEBP, up to 5 MB.
          </small>
          {thumbnailError && (
            <p className="form-error" role="alert">
              {thumbnailError}
            </p>
          )}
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
          <button className="primary" disabled={saving}>
            {saving ? "Saving…" : initial ? "Save changes" : "Add hall"}
          </button>
        </div>
      </form>
    </div>
  );
}
