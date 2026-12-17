"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeading, Field } from "@/components/admin/PageHeading";
import { useAdminProfile, type AdminProfile } from "@/components/admin/AdminProfileContext";
import { SelectField } from "@/components/admin/SelectField";

type ProfileApiResult = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function specialityIdFrom(value: unknown, fallback: string) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const id = (value as Record<string, unknown>)._id;
    if (typeof id === "string") return id;
  }
  return fallback;
}

export function ProfilePage() {
  const { profile, updateProfile } = useAdminProfile();
  const [form, setForm] = useState(profile);
  const [specialities, setSpecialities] = useState<{ value: string; label: string }[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/specialities", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => ({})) as {
          data?: { id?: string; name?: string }[];
        };
        if (active && response.ok && Array.isArray(result.data)) {
          setSpecialities(result.data.flatMap((item) =>
            item.id && item.name ? [{ value: item.id, label: item.name }] : [],
          ));
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const specialityOptions = specialities.some((item) => item.value === form.specialityId)
    ? specialities
    : [...specialities, ...(form.specialityId ? [{ value: form.specialityId, label: form.specialityId }] : [])];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const body = {
      fullName: form.name.trim(),
      mobile: form.mobile.replace(/\D/g, ""),
      affiliation: form.affiliation.trim(),
      specialityId: form.specialityId,
    };
    try {
      const response = await fetch("/api/auth/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({})) as ProfileApiResult;
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Could not update your profile.");
      }
      const updated = result.data && typeof result.data === "object"
        ? result.data as Record<string, unknown>
        : {};
      const nextProfile: AdminProfile = {
        ...form,
        id: typeof updated._id === "string" ? updated._id : form.id,
        name: typeof updated.fullName === "string" ? updated.fullName : body.fullName,
        email: profile.email,
        mobile: typeof updated.mobile === "string" ? updated.mobile : body.mobile,
        affiliation: typeof updated.affiliation === "string" ? updated.affiliation : body.affiliation,
        specialityId: specialityIdFrom(updated.specialityId, body.specialityId),
        profileImage: profile.profileImage,
        role: "admin",
      };
      setForm(nextProfile);
      updateProfile(nextProfile);
      setNotice(result.message || "Profile updated successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your profile.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadImage() {
    if (!selectedImage) return;
    setBusy(true);
    setError("");
    setNotice("");
    const body = new FormData();
    body.set("profileImage", selectedImage);
    try {
      const response = await fetch("/api/auth/admin/profile-image", { method: "PUT", body });
      const result = await response.json().catch(() => ({})) as ProfileApiResult & {
        data?: { profileImage?: unknown };
      };
      if (!response.ok || result.success !== true || typeof result.data?.profileImage !== "string") {
        throw new Error(result.message || "Could not upload the profile image.");
      }
      const nextProfile = { ...profile, profileImage: result.data.profileImage };
      setForm(nextProfile);
      updateProfile(nextProfile);
      setSelectedImage(null);
      setImagePreview("");
      if (imageInputRef.current) imageInputRef.current.value = "";
      setNotice(result.message || "Profile image updated successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload the profile image.");
    } finally {
      setBusy(false);
    }
  }

  async function removeImage() {
    if (!profile.profileImage || !window.confirm("Remove your profile image?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/admin/profile-image", { method: "DELETE" });
      const result = await response.json().catch(() => ({})) as ProfileApiResult;
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Could not remove the profile image.");
      }
      const nextProfile = { ...profile, profileImage: null };
      setForm(nextProfile);
      updateProfile(nextProfile);
      setSelectedImage(null);
      setImagePreview("");
      if (imageInputRef.current) imageInputRef.current.value = "";
      setNotice(result.message || "Profile image removed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove the profile image.");
    } finally {
      setBusy(false);
    }
  }

  const initials = form.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <>
      <PageHeading
        eyebrow="ACCOUNT SETTINGS"
        title="Admin Profile"
        description="Update the contact details associated with your administrator account."
      />
      <section className="panel profile-settings-panel">
        <div className="profile-settings-heading">
          <span className="avatar profile-settings-avatar">
            {(imagePreview || profile.profileImage) ? (
              <Image src={imagePreview || profile.profileImage || ""} alt="Profile image" width={46} height={46} unoptimized />
            ) : initials}
          </span>
          <div>
            <h2>Profile Details</h2>
            <p>These details are used for your admin profile.</p>
          </div>
        </div>
        <form className="profile-settings-form" onSubmit={(event) => void submit(event)}>
          <div className="admin-profile-image-actions">
            <input
              ref={imageInputRef}
              className="admin-profile-file"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0] || null;
                setSelectedImage(file);
                setImagePreview(file ? URL.createObjectURL(file) : "");
              }}
            />
            <button type="button" className="secondary" onClick={() => imageInputRef.current?.click()} disabled={busy}>Choose image</button>
            {selectedImage && (
              <button type="button" className="primary" onClick={() => void uploadImage()} disabled={busy}>
                {busy ? "Uploading…" : "Upload image"}
              </button>
            )}
            {profile.profileImage && (
              <button type="button" className="admin-profile-remove" onClick={() => void removeImage()} disabled={busy}>Remove image</button>
            )}
          </div>
          <Field label="Full Name" required>
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              autoComplete="name"
              minLength={2}
              maxLength={100}
              required
            />
          </Field>
          <Field label="Email Address" required>
            <input type="email" value={form.email} autoComplete="email" required readOnly disabled />
          </Field>
          <Field label="Mobile Number" required>
            <div className="phone-number-fields">
              <input value={form.phoneCode || "+91"} readOnly disabled aria-label="Country code" />
              <input
                type="tel"
                inputMode="numeric"
                value={form.mobile.replace(/\D/g, "")}
                onChange={(event) => setForm((current) => ({ ...current, mobile: event.target.value.replace(/\D/g, "") }))}
                autoComplete="tel-national"
                pattern="[6-9][0-9]{9}"
                minLength={10}
                maxLength={10}
                required
              />
            </div>
          </Field>
          <Field label="Affiliation" required>
            <input
              value={form.affiliation}
              onChange={(event) => setForm((current) => ({ ...current, affiliation: event.target.value }))}
              minLength={2}
              maxLength={300}
              required
            />
          </Field>
          <Field label="Speciality" required>
            <SelectField
              name="profile-speciality"
              value={form.specialityId}
              onValueChange={(specialityId) => setForm((current) => ({ ...current, specialityId }))}
              options={specialityOptions}
              required
              searchable
              searchPlaceholder="Search specialities"
              noResultsText="No matching specialities."
            />
          </Field>
          <div className="profile-settings-actions">
            {error && <span className="profile-form-error" role="alert">{error}</span>}
            {notice && <span role="status">{notice}</span>}
            <button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save Profile"}</button>
          </div>
        </form>
      </section>
    </>
  );
}
