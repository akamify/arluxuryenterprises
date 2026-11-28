"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import AdminPageHeader from "../components/AdminPageHeader";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "../components/AdminStates";
import { AdminApiError, adminApi } from "../lib/adminApi";
import { uploadAdminMedia } from "../lib/cloudinaryUpload";
import { TestimonialCard, TestimonialModal } from "./components";
import type { TestimonialForm, VideoTestimonial } from "./types";

const blankForm: TestimonialForm = {
  name: "",
  designation: "",
  description: "",
  videoUrl: "",
  videoPublicId: "",
  thumbnailUrl: "",
  videoFile: null,
};

export default function VideoTestimonialsPage() {
  const [items, setItems] = useState<VideoTestimonial[]>(()=>adminApi.peek<{testimonials:VideoTestimonial[]}>("/settings/video-testimonials")?.testimonials||[]);
  const [loaded,setLoaded]=useState(()=>!!adminApi.peek("/settings/video-testimonials"));
  const [loading, setLoading] = useState(()=>!adminApi.peek("/settings/video-testimonials"));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VideoTestimonial | null>(null);
  const [deleting, setDeleting] = useState<VideoTestimonial | null>(null);
  const [form, setForm] = useState<TestimonialForm>(blankForm);
  const [formError, setFormError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminApi.get<{ testimonials: VideoTestimonial[] }>("/settings/video-testimonials");
      setItems(response.testimonials || []); setLoaded(true);
    } catch (requestError) {
      setError(requestError instanceof AdminApiError ? requestError.message : "Unable to load video testimonials");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreateModal = () => {
    setMessage("");
    setFormError("");
    setEditing(null);
    setForm(blankForm);
    setModalOpen(true);
    setUploadProgress(0);
  };

  const openEditModal = (item: VideoTestimonial) => {
    setMessage("");
    setFormError("");
    setEditing(item);
    setForm({
      name: item.name || "",
      designation: item.designation || "",
      description: item.description || "",
      videoUrl: item.videoUrl || "",
      videoPublicId: item.videoPublicId || "",
      thumbnailUrl: item.thumbnailUrl || "",
      videoFile: null,
    });
    setModalOpen(true);
    setUploadProgress(0);
  };

  const closeModal = () => {
    if (saving || uploading) return;
    setModalOpen(false);
    setEditing(null);
    setForm(blankForm);
    setFormError("");
    setUploadProgress(0);
  };

  const uploadVideo = async (file: File) => {
    setFormError("");

    if (!file.type.startsWith("video/")) {
      setFormError("Please select a valid video file.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setFormError("Testimonial video should be under 100MB.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setForm((current) => ({ ...current, videoFile: file }));

    try {
      const uploaded = await uploadAdminMedia(file, "testimonials", { onProgress: setUploadProgress });
      const response = await adminApi.post<{ videoUrl: string; videoPublicId?: string; thumbnailUrl?: string }>(
        "/settings/testimonials/video",
        { uploadedVideo: JSON.stringify(uploaded) },
      );

      setForm((current) => ({
        ...current,
        videoFile: file,
        videoUrl: response.videoUrl,
        videoPublicId: response.videoPublicId || "",
        thumbnailUrl: response.thumbnailUrl || "",
      }));
    } catch (requestError) {
      setFormError(requestError instanceof AdminApiError ? requestError.message : "Video upload failed");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setFormError("");

    if (!form.videoUrl.trim()) {
      setFormError("Upload a portrait testimonial video first.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      designation: form.designation.trim(),
      description: form.description.trim(),
      videoUrl: form.videoUrl.trim(),
      videoPublicId: form.videoPublicId.trim(),
      thumbnailUrl: form.thumbnailUrl.trim(),
    };

    try {
      if (editing) {
        await adminApi.patch(`/settings/video-testimonials/${editing._id}`, payload);
        setMessage("Video testimonial updated.");
      } else {
        await adminApi.post("/settings/video-testimonials", payload);
        setMessage("Video testimonial uploaded.");
      }

      closeModal();
      await load();
    } catch (requestError) {
      setFormError(requestError instanceof AdminApiError ? requestError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    setMessage("");

    try {
      await adminApi.delete(`/settings/video-testimonials/${deleting._id}`);
      setDeleting(null);
      setMessage("Video testimonial deleted.");
      await load();
    } catch (requestError) {
      setMessage(requestError instanceof AdminApiError ? requestError.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        title="Video Testimonials"
        description="Manage portrait testimonial videos shown in the homepage reels section."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
              disabled={loading}
              onClick={() => void load()}
              type="button"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
              onClick={openCreateModal}
              type="button"
            >
              <Plus size={16} />
              Upload video
            </button>
          </div>
        }
      />

      {message ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
          {message}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading && !loaded ? (
          <AdminLoadingState label="Loading video testimonials..." />
        ) : error ? (
          <AdminErrorState message={error} retry={load} />
        ) : !items.length ? (
          <AdminEmptyState
            title="No video testimonials"
            description="Upload the first portrait testimonial video from the top-right button."
          />
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <TestimonialCard
                item={item}
                key={item._id}
                onDelete={() => setDeleting(item)}
                onEdit={() => openEditModal(item)}
              />
            ))}
          </div>
        )}
      </section>

      <TestimonialModal
        editing={editing}
        form={form}
        formError={formError}
        open={modalOpen}
        saving={saving}
        uploading={uploading}
        uploadProgress={uploadProgress}
        onChange={setForm}
        onClose={closeModal}
        onFileChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadVideo(file);
          event.target.value = "";
        }}
        onSubmit={submit}
      />

      <AdminConfirmDialog
        open={Boolean(deleting)}
        title="Delete video testimonial?"
        description={`This permanently removes ${deleting?.name || "this testimonial"} from the homepage section.`}
        confirmLabel="Delete testimonial"
        busy={saving}
        onClose={() => !saving && setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  );
}
