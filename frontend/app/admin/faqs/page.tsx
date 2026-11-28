"use client";
import AdminModal from "../components/AdminModal";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import AdminPageHeader from "../components/AdminPageHeader";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "../components/AdminStates";
import { AdminApiError, adminApi } from "../lib/adminApi";

type Faq = {
  _id: string;
  question: string;
  answer: string;
  order?: number;
  isActive?: boolean;
};

type FaqForm = {
  question: string;
  answer: string;
  order: string;
  isActive: boolean;
};

type FaqLimits = {
  questionMin: number;
  answerMin: number;
  questionMax: number;
  answerMax: number;
};

const defaultLimits: FaqLimits = {
  questionMin: 8,
  answerMin: 20,
  questionMax: 140,
  answerMax: 800,
};

const blankForm: FaqForm = {
  question: "",
  answer: "",
  order: "0",
  isActive: true,
};

const withQuestionMark = (value: string, maxLength: number) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.endsWith("?")) return trimmed.slice(0, maxLength);
  return `${trimmed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}?`;
};

const withAnswerPunctuation = (value: string, maxLength: number) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/[.?!]$/.test(trimmed)) return trimmed.slice(0, maxLength);
  return `${trimmed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}.`;
};

export default function AdminFaqsPage() {
  const [faqs, setFaqs] = useState<Faq[]>(()=>adminApi.peek<{data:Faq[]}>("/settings/faqs")?.data||[]);
  const [limits, setLimits] = useState(()=>adminApi.peek<{limits:FaqLimits}>("/settings/faqs")?.limits||defaultLimits);
  const [loaded,setLoaded]=useState(()=>!!adminApi.peek("/settings/faqs"));
  const [loading, setLoading] = useState(()=>!adminApi.peek("/settings/faqs"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [deleting, setDeleting] = useState<Faq | null>(null);
  const [form, setForm] = useState<FaqForm>(blankForm);
  const [formError, setFormError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await adminApi.get<{ data?: Faq[]; limits?: FaqLimits }>("/settings/faqs");
      setFaqs(response.data || []); setLoaded(true);
      setLimits(response.limits || defaultLimits);
    } catch (requestError) {
      setError(requestError instanceof AdminApiError ? requestError.message : "Unable to load FAQs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredFaqs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return faqs
      .filter((faq) => {
        if (!normalizedQuery) return true;
        return [faq.question, faq.answer].some((value) => value.toLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  }, [faqs, query]);

  const openCreate = () => {
    setMessage("");
    setFormError("");
    setEditing(null);
    setForm({ ...blankForm, order: String(faqs.length) });
    setModalOpen(true);
  };

  const openEdit = (faq: Faq) => {
    setMessage("");
    setFormError("");
    setEditing(faq);
    setForm({
      question: faq.question || "",
      answer: faq.answer || "",
      order: String(faq.order ?? 0),
      isActive: faq.isActive !== false,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setForm(blankForm);
    setFormError("");
  };

  const validateForm = () => {
    if (form.question.trim().length < limits.questionMin) {
      return `Question must be at least ${limits.questionMin} characters.`;
    }
    if (form.answer.trim().length < limits.answerMin) {
      return `Answer must be at least ${limits.answerMin} characters.`;
    }
    return "";
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    setMessage("");

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    const payload = {
      question: withQuestionMark(form.question, limits.questionMax),
      answer: withAnswerPunctuation(form.answer, limits.answerMax),
      order: Number(form.order) || 0,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await adminApi.patch(`/settings/faqs/${editing._id}`, payload);
        setMessage("FAQ updated.");
      } else {
        await adminApi.post("/settings/faqs", payload);
        setMessage("FAQ added.");
      }
      closeModal();
      await load();
    } catch (requestError) {
      setFormError(requestError instanceof AdminApiError ? requestError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (faq: Faq) => {
    setMessage("");
    try {
      await adminApi.patch(`/settings/faqs/${faq._id}`, { ...faq, isActive: faq.isActive === false });
      setMessage(faq.isActive === false ? "FAQ activated." : "FAQ hidden.");
      await load();
    } catch (requestError) {
      setMessage(requestError instanceof AdminApiError ? requestError.message : "Status update failed");
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    setMessage("");
    try {
      await adminApi.delete(`/settings/faqs/${deleting._id}`);
      setDeleting(null);
      setMessage("FAQ deleted.");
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
        title="FAQs"
        description="Manage homepage frequently asked questions."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
              disabled={loading}
              onClick={() => void load()}
              type="button"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
              onClick={openCreate}
              type="button"
            >
              <Plus size={16} />
              Add FAQ
            </button>
          </div>
        }
      />

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <div className="relative min-w-0">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-slate-900"
              placeholder="Search question or answer"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>

        {message && (
          <div className="border-b border-slate-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {message}
          </div>
        )}

        {loading && !loaded ? (
          <AdminLoadingState />
        ) : error ? (
          <AdminErrorState message={error} retry={load} />
        ) : !filteredFaqs.length ? (
          <AdminEmptyState title="No FAQs found" description={faqs.length ? "Change your search query." : "Add your first homepage FAQ."} />
        ) : (
          <div className="grid gap-3 p-4">
            {filteredFaqs.map((faq) => (
              <article key={faq._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-950">{faq.question}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${faq.isActive === false ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
                        {faq.isActive === false ? "Hidden" : "Active"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
                    <p className="mt-2 text-xs text-slate-400">Order {faq.order ?? 0}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50" onClick={() => openEdit(faq)} type="button">
                      <Pencil size={14} />
                      Edit
                    </button>
                    <button className="inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50" onClick={() => void toggleActive(faq)} type="button">
                      {faq.isActive === false ? "Activate" : "Hide"}
                    </button>
                    <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600 transition hover:bg-red-50" onClick={() => setDeleting(faq)} type="button">
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <FaqModal
        editing={editing}
        form={form}
        formError={formError}
        limits={limits}
        open={modalOpen}
        saving={saving}
        onChange={setForm}
        onClose={closeModal}
        onSubmit={submit}
      />

      <AdminConfirmDialog
        open={Boolean(deleting)}
        title="Delete FAQ?"
        description={`This will permanently delete "${deleting?.question || "this FAQ"}".`}
        confirmLabel="Delete FAQ"
        busy={saving}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  );
}

function FaqModal({
  editing,
  form,
  formError,
  limits,
  open,
  saving,
  onChange,
  onClose,
  onSubmit,
}: {
  editing: Faq | null;
  form: FaqForm;
  formError: string;
  limits: FaqLimits;
  open: boolean;
  saving: boolean;
  onChange: (form: FaqForm) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}) {
  if (!open) return null;

  return (
    <AdminModal label="FAQ editor" onClose={onClose} busy={saving} className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <button aria-label="Close modal background" className="absolute inset-0 cursor-default" onClick={onClose} type="button" />
      <form className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onSubmit={onSubmit}>
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-950">{editing ? "Edit FAQ" : "Add FAQ"}</h3>
            <p className="mt-0.5 text-sm text-slate-500">Question minimum {limits.questionMin} characters, answer minimum {limits.answerMin} characters.</p>
          </div>
          <button className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50" disabled={saving} onClick={onClose} type="button">
            <X size={17} />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5">
          {formError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}

          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Question
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
              maxLength={limits.questionMax}
              minLength={limits.questionMin}
              placeholder="What is included in the combo?"
              value={form.question}
              onChange={(event) => onChange({ ...form, question: event.target.value })}
            />
            <span className="text-[11px] font-normal text-slate-500">{form.question.length}/{limits.questionMax}</span>
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Answer
            <textarea
              className="min-h-[150px] rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
              maxLength={limits.answerMax}
              minLength={limits.answerMin}
              placeholder="Enter a clear answer using verified product or store information."
              value={form.answer}
              onChange={(event) => onChange({ ...form, answer: event.target.value })}
            />
            <span className="text-[11px] font-normal text-slate-500">{form.answer.length}/{limits.answerMax}</span>
          </label>

          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Display order
              <input
                className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                inputMode="numeric"
                placeholder="0"
                value={form.order}
                onChange={(event) => onChange({ ...form, order: event.target.value })}
              />
            </label>
            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
              <input
                checked={form.isActive}
                className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-900"
                onChange={(event) => onChange({ ...form, isActive: event.target.checked })}
                type="checkbox"
              />
              Active FAQ
            </label>
          </div>
        </div>

        <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:justify-end">
          <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60" disabled={saving} onClick={onClose} type="button">
            Cancel
          </button>
          <button className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60" disabled={saving} type="submit">
            {saving ? "Saving..." : editing ? "Update FAQ" : "Save FAQ"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
