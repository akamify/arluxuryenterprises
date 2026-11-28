"use client";
import AdminModal from "../components/AdminModal";

import type { ChangeEvent, FormEvent } from "react";
import { Pencil, Trash2, Upload, Video, X } from "lucide-react";
import { formatFileSize } from "../lib/cloudinaryUpload";
import type { TestimonialForm, VideoTestimonial } from "./types";

function getVideoPoster(videoUrl?: string, thumbnailUrl?: string) {
  const poster = String(thumbnailUrl || "").trim();
  if (poster) return poster;
  const url = String(videoUrl || "").trim();
  if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/upload/")) return "";
  return url
    .replace("/upload/", "/upload/so_0,f_jpg,q_auto/")
    .replace(/\.(mp4|mov|webm|m4v)(\?.*)?$/i, ".jpg$2");
}

export function TestimonialCard({
  item,
  onDelete,
  onEdit,
}: {
  item: VideoTestimonial;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const poster = getVideoPoster(item.videoUrl, item.thumbnailUrl);

  return (
    <article className="grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="relative aspect-[9/16] max-h-[420px] bg-black">
        {item.videoUrl ? (
          <video src={item.videoUrl} poster={poster || undefined} className="h-full w-full object-cover" controls preload="none" />
        ) : (
          <div className="grid h-full place-items-center text-white/70">
            <Video size={30} />
          </div>
        )}
      </div>

      <div className="grid gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-950">{item.name || "Unnamed testimonial"}</h3>
          <p className="mt-1 truncate text-sm font-medium text-slate-500">{item.designation || "No designation"}</p>
          <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-600">
            {item.description || "No short description added."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={onEdit}
            type="button"
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600 hover:bg-red-50"
            onClick={onDelete}
            type="button"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

function Field({
  label,
  onChange,
  placeholder,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      <input
        className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function VideoUploadPanel({
  form,
  saving,
  uploadProgress,
  uploading,
  onFileChange,
}: {
  form: TestimonialForm;
  saving: boolean;
  uploadProgress: number;
  uploading: boolean;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const poster = getVideoPoster(form.videoUrl, form.thumbnailUrl);

  return (
    <div className="grid h-fit gap-3">
      <div className="aspect-[9/16] overflow-hidden rounded-xl border border-slate-200 bg-black">
        {form.videoUrl ? (
          <video src={form.videoUrl} poster={poster || undefined} className="h-full w-full object-cover" controls preload="none" />
        ) : (
          <div className="grid h-full place-items-center px-5 text-center text-sm font-semibold text-white/70">
            Upload portrait video
          </div>
        )}
      </div>

      <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-950">
        <Upload size={15} />
        {uploading ? "Uploading..." : "Choose video"}
        <input accept="video/*" className="sr-only" disabled={uploading || saving} onChange={onFileChange} type="file" />
      </label>

      {form.videoFile ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-semibold text-slate-600">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">{form.videoFile.name}</span>
            <span className="shrink-0">{formatFileSize(form.videoFile.size)}</span>
          </div>
          {uploadProgress > 0 ? (
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                <span>Uploading</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-xs font-medium text-slate-500">Max video size: 100MB.</p>
      )}
    </div>
  );
}

export function TestimonialModal({
  editing,
  form,
  formError,
  open,
  saving,
  uploading,
  uploadProgress,
  onChange,
  onClose,
  onFileChange,
  onSubmit,
}: {
  editing: VideoTestimonial | null;
  form: TestimonialForm;
  formError: string;
  open: boolean;
  saving: boolean;
  uploading: boolean;
  uploadProgress: number;
  onChange: (form: TestimonialForm) => void;
  onClose: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  if (!open) return null;

  return (
    <AdminModal label="Video testimonial editor" onClose={onClose} busy={saving || uploading} className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4">
      <button aria-label="Close modal" className="absolute inset-0 cursor-default" onClick={onClose} type="button" />

      <form className="relative z-10 grid max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onSubmit={onSubmit}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">
              {editing ? "Edit video testimonial" : "Upload video testimonial"}
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">Use portrait video with name, designation, and a short description.</p>
          </div>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
            disabled={saving || uploading}
            onClick={onClose}
            type="button"
          >
            <X size={17} />
          </button>
        </div>

        <div className="grid max-h-[calc(92vh-140px)] gap-5 overflow-y-auto p-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          <VideoUploadPanel
            form={form}
            saving={saving}
            uploadProgress={uploadProgress}
            uploading={uploading}
            onFileChange={onFileChange}
          />

          <div className="grid content-start gap-4">
            {formError ? <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div> : null}
            <Field label="Name" placeholder="Customer name" value={form.name} onChange={(value) => onChange({ ...form, name: value })} />
            <Field
              label="Designation"
              placeholder="Doctor / Customer / Wellness coach"
              value={form.designation}
              onChange={(value) => onChange({ ...form, designation: value })}
            />
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Short description
              <textarea
                className="min-h-32 rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                placeholder="Short testimonial summary"
                value={form.description}
                onChange={(event) => onChange({ ...form, description: event.target.value })}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            disabled={saving || uploading}
            onClick={onClose}
            type="button"
          >
            Close
          </button>
          <button
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            disabled={saving || uploading}
            type="submit"
          >
            {saving ? "Saving..." : editing ? "Update testimonial" : "Save testimonial"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
