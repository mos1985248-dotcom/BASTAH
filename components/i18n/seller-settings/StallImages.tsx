"use client";

import { useState } from "react";
import s from "@/app/en/seller/seller.module.css";
import local from "./settings.module.css";

type ImageField = "logo" | "coverImage";
type Candidate = { field: ImageField; file: File };
type StoreImages = { slug: string; logo: string | null; coverImage: string | null };

export function StallImages({ store, onImageSaved }: { store: StoreImages; onImageSaved: (field: ImageField, url: string) => void }) {
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState<{ message: string; error?: boolean } | null>(null);
  const [inputVersion, setInputVersion] = useState(0);

  async function upload() {
    if (!candidate || uploading) return;
    setUploading(true);
    setNote(null);
    try {
      const form = new FormData();
      form.append("slug", store.slug);
      form.append("field", candidate.field === "logo" ? "logo" : "cover");
      form.append("file", candidate.file);
      const response = await fetch("/api/uploads/store", { method: "POST", body: form });
      if (response.status === 401) { setNote({ message: "Your session expired. Sign in and try again.", error: true }); return; }
      if ([400, 413, 422].includes(response.status)) { setNote({ message: "That image couldn’t be accepted. Try a smaller JPEG, PNG or WebP image.", error: true }); return; }
      if (!response.ok) throw new Error("Upload failed");
      const body: { store?: Partial<Record<ImageField, string | null>> } = await response.json();
      const url = body.store?.[candidate.field];
      if (!url) throw new Error("Upload response missing URL");
      onImageSaved(candidate.field, url);
      setNote({ message: candidate.field === "logo" ? "Logo updated." : "Cover image updated." });
      setCandidate(null);
      setInputVersion(value => value + 1);
    } catch { setNote({ message: "The image couldn’t be uploaded. Try again.", error: true }); }
    finally { setUploading(false); }
  }

  return <div className={s.form}>
    <div className={local.images}>
      {(["logo", "coverImage"] as const).map(field => (
        <div key={field}>
          {store[field] && (
            // Existing merchant media can come from an allowed external storage host.
            // eslint-disable-next-line @next/next/no-img-element
            <img className={field === "logo" ? local.logo : local.cover} src={store[field]} alt={field === "logo" ? "Current stall logo" : "Current cover image"} loading="lazy" />
          )}
          <label key={inputVersion} className={local.file}>
            {field === "logo" ? "Choose a new logo" : "Choose a new cover image"}
            <input type="file" disabled={uploading} accept="image/jpeg,image/png,image/webp" onChange={event => {
              const file = event.target.files?.[0];
              if (file) {
                setCandidate({ field, file });
                setNote(null);
                if (candidate && candidate.field !== field) {
                  // The last file chosen is always the one confirmed by the upload button.
                  setInputVersion(value => value + 1);
                }
              }
            }} />
          </label>
          <small>{field === "logo" ? "Square crop, 500 × 500" : "Wide crop, 1600 × 600"}</small>
        </div>
      ))}
    </div>
    <div className={s.actions}>
      <button type="button" className={s.primary} disabled={!candidate || uploading} onClick={() => void upload()}>
        {uploading ? "Uploading…" : candidate?.field === "coverImage" ? "Upload cover image" : "Upload logo"}
      </button>
      {candidate && <small className={local.filename}>{candidate.file.name}</small>}
    </div>
    {note && <p role={note.error ? "alert" : "status"} className={note.error ? s.alert : local.success}>{note.message}</p>}
  </div>;
}
