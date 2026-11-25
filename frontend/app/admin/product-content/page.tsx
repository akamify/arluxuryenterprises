"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { RefreshCw, Save, Upload } from "lucide-react";
import AdminPageHeader from "../components/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../components/AdminStates";
import { AdminApiError, adminApi } from "../lib/adminApi";
import { formatFileSize, uploadAdminMedia } from "../lib/cloudinaryUpload";
import { defaultProductDetailContent, type ProductDetailContent } from "../../utils/public-settings";

type Limits = {
  headingMax: number;
  subtitleMax: number;
  titleMax: number;
  descriptionMax: number;
  imageTitleMax: number;
};

type ScienceCard = {
  title: string;
  description: string;
  imageTitle: string;
  imageUrl: string;
};

type RitualStep = {
  title: string;
  description: string;
};

type FormState = {
  science: {
    heading: string;
    subtitle: string;
    cards: ScienceCard[];
  };
  ritual: {
    heading: string;
    subtitle: string;
    imageUrl: string;
    steps: RitualStep[];
  };
};

const defaultLimits: Limits = {
  headingMax: 80,
  subtitleMax: 220,
  titleMax: 80,
  descriptionMax: 360,
  imageTitleMax: 80,
};

const toFormState = (content?: ProductDetailContent | null): FormState => {
  const source = {
    science: {
      ...defaultProductDetailContent.science,
      ...(content?.science || {}),
    },
    ritual: {
      ...defaultProductDetailContent.ritual,
      ...(content?.ritual || {}),
    },
  };
  const scienceDefaults = defaultProductDetailContent.science?.cards || [];
  const ritualDefaults = defaultProductDetailContent.ritual?.steps || [];

  return {
    science: {
      heading: source.science.heading || "",
      subtitle: source.science.subtitle || "",
      cards: Array.from({ length: 2 }, (_, index) => ({
        title: source.science.cards?.[index]?.title || scienceDefaults[index]?.title || "",
        description: source.science.cards?.[index]?.description || scienceDefaults[index]?.description || "",
        imageTitle: source.science.cards?.[index]?.imageTitle || scienceDefaults[index]?.imageTitle || "",
        imageUrl: source.science.cards?.[index]?.imageUrl || scienceDefaults[index]?.imageUrl || "",
      })),
    },
    ritual: {
      heading: source.ritual.heading || "",
      subtitle: source.ritual.subtitle || "",
      imageUrl: source.ritual.imageUrl || "",
      steps: Array.from({ length: 3 }, (_, index) => ({
        title: source.ritual.steps?.[index]?.title || ritualDefaults[index]?.title || "",
        description: source.ritual.steps?.[index]?.description || ritualDefaults[index]?.description || "",
      })),
    },
  };
};

export default function AdminProductContentPage() {
  const [form, setForm] = useState<FormState>(() => toFormState(defaultProductDetailContent));
  const [limits, setLimits] = useState(defaultLimits);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadFileLabel, setUploadFileLabel] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await adminApi.get<{ data?: ProductDetailContent; limits?: Limits }>("/settings/product-detail-content");
      setForm(toFormState(response.data));
      setLimits({ ...defaultLimits, ...(response.limits || {}) });
    } catch (requestError) {
      setError(requestError instanceof AdminApiError ? requestError.message : "Unable to load product content");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateScienceCard = (index: number, patch: Partial<ScienceCard>) => {
    setForm((current) => ({
      ...current,
      science: {
        ...current.science,
        cards: current.science.cards.map((card, cardIndex) =>
          cardIndex === index ? { ...card, ...patch } : card,
        ),
      },
    }));
  };

  const updateRitualStep = (index: number, patch: Partial<RitualStep>) => {
    setForm((current) => ({
      ...current,
      ritual: {
        ...current.ritual,
        steps: current.ritual.steps.map((step, stepIndex) =>
          stepIndex === index ? { ...step, ...patch } : step,
        ),
      },
    }));
  };

  const uploadImage = async (file: File, target: string, onUploaded: (url: string) => void) => {
    setUploading(target);
    setUploadProgress((current) => ({ ...current, [target]: 0 }));
    setUploadFileLabel((current) => ({ ...current, [target]: `${file.name} - ${formatFileSize(file.size)}` }));
    setMessage("");
    try {
      const uploaded = await uploadAdminMedia(file, "settings", {
        onProgress: (progress) => setUploadProgress((current) => ({ ...current, [target]: progress })),
      });
      onUploaded(uploaded.url);
      setMessage("Image uploaded. Save content to publish changes.");
    } catch (requestError) {
      setMessage(requestError instanceof Error ? requestError.message : "Image upload failed");
    } finally {
      setUploading("");
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await adminApi.put<{ data?: ProductDetailContent }>("/settings/product-detail-content", form);
      setForm(toFormState(response.data));
      setMessage("Product detail content saved.");
    } catch (requestError) {
      setError(requestError instanceof AdminApiError ? requestError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AdminLoadingState label="Loading product content..." />;

  return (
    <form className="grid gap-6" onSubmit={submit}>
      <AdminPageHeader
        title="Product content"
        description="Manage product detail Science of Calm and Ritual Guidance sections."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
              disabled={loading || saving}
              onClick={() => void load()}
              type="button"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
              disabled={saving || Boolean(uploading)}
              type="submit"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save content"}
            </button>
          </div>
        }
      />

      {error ? <AdminErrorState message={error} retry={load} /> : null}
      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </div>
      ) : null}

      <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Science of Calm</h2>
          <p className="mt-1 text-sm text-slate-500">Exactly 2 science blocks are shown on the product page.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="Section heading"
            maxLength={limits.headingMax}
            value={form.science.heading}
            onChange={(value) => setForm({ ...form, science: { ...form.science, heading: value } })}
          />
          <TextInput
            label="Section subtitle"
            maxLength={limits.subtitleMax}
            value={form.science.subtitle}
            onChange={(value) => setForm({ ...form, science: { ...form.science, subtitle: value } })}
          />
        </div>

        <div className="grid gap-4">
          {form.science.cards.map((card, index) => (
            <article key={index} className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-950">Science block {index + 1}</h3>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-500">Fixed slot</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <TextInput label="Text card title" maxLength={limits.titleMax} value={card.title} onChange={(value) => updateScienceCard(index, { title: value })} />
                <TextInput label="Image overlay title" maxLength={limits.imageTitleMax} value={card.imageTitle} onChange={(value) => updateScienceCard(index, { imageTitle: value })} />
              </div>
              <TextArea label="Text card description" maxLength={limits.descriptionMax} value={card.description} onChange={(value) => updateScienceCard(index, { description: value })} />
              <ImageField
                label="Science image"
                fileLabel={uploadFileLabel[`science-${index}`]}
                progress={uploadProgress[`science-${index}`] || 0}
                uploading={uploading === `science-${index}`}
                value={card.imageUrl}
                onChange={(value) => updateScienceCard(index, { imageUrl: value })}
                onFile={(file) => uploadImage(file, `science-${index}`, (url) => updateScienceCard(index, { imageUrl: url }))}
              />
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Ritual Guidance</h2>
          <p className="mt-1 text-sm text-slate-500">Exactly 3 ritual guidance steps are shown on the product page.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            label="Section heading"
            maxLength={limits.headingMax}
            value={form.ritual.heading}
            onChange={(value) => setForm({ ...form, ritual: { ...form.ritual, heading: value } })}
          />
          <TextInput
            label="Section subtitle"
            maxLength={limits.subtitleMax}
            value={form.ritual.subtitle}
            onChange={(value) => setForm({ ...form, ritual: { ...form.ritual, subtitle: value } })}
          />
        </div>

        <ImageField
          label="Ritual section image"
          fileLabel={uploadFileLabel["ritual-image"]}
          progress={uploadProgress["ritual-image"] || 0}
          uploading={uploading === "ritual-image"}
          value={form.ritual.imageUrl}
          onChange={(value) => setForm({ ...form, ritual: { ...form.ritual, imageUrl: value } })}
          onFile={(file) => uploadImage(file, "ritual-image", (url) => setForm((current) => ({ ...current, ritual: { ...current.ritual, imageUrl: url } })))}
        />

        <div className="grid gap-4">
          {form.ritual.steps.map((step, index) => (
            <article key={index} className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-950">Ritual step {index + 1}</h3>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-500">Fixed slot</span>
              </div>
              <TextInput label="Step title" maxLength={limits.titleMax} value={step.title} onChange={(value) => updateRitualStep(index, { title: value })} />
              <TextArea label="Step description" maxLength={limits.descriptionMax} value={step.description} onChange={(value) => updateRitualStep(index, { description: value })} />
            </article>
          ))}
        </div>
      </section>
    </form>
  );
}

function TextInput({
  label,
  maxLength,
  value,
  onChange,
}: {
  label: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      <input
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="text-[11px] font-normal text-slate-500">{value.length}/{maxLength}</span>
    </label>
  );
}

function TextArea({
  label,
  maxLength,
  value,
  onChange,
}: {
  label: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      <textarea
        className="min-h-[110px] rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="text-[11px] font-normal text-slate-500">{value.length}/{maxLength}</span>
    </label>
  );
}

function ImageField({
  label,
  fileLabel,
  progress,
  uploading,
  value,
  onChange,
  onFile,
}: {
  label: string;
  fileLabel?: string;
  progress?: number;
  uploading: boolean;
  value: string;
  onChange: (value: string) => void;
  onFile: (file: File) => void;
}) {
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  };

  return (
    <div className="grid gap-3">
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {label} URL
        <input
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
          <Upload size={15} />
          {uploading ? "Uploading..." : "Upload image"}
          <input accept="image/*" className="hidden" disabled={uploading} onChange={handleFile} type="file" />
        </label>
        {value ? (
          <img
            alt={`${label} preview`}
            className="h-20 w-28 rounded-lg border border-slate-200 bg-white object-cover"
            src={value}
          />
        ) : (
          <span className="text-sm text-slate-400">No image selected</span>
        )}
      </div>
      {fileLabel ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
            <span className="truncate">{fileLabel}</span>
            {progress ? <span>{progress}%</span> : null}
          </div>
          {(progress ?? 0) > 0 ? (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${progress}%` }} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
