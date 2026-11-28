"use client";
import AdminModal from "../components/AdminModal";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ExternalLink,
  ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminConfirmDialog from "../components/AdminConfirmDialog";
import AdminPageHeader from "../components/AdminPageHeader";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "../components/AdminStates";
import { AdminApiError, adminApi } from "../lib/adminApi";
import { formatFileSize, uploadAdminMedia } from "../lib/cloudinaryUpload";
import { buildProductHref } from "../../utils/productUrl";

type Banner = {
  _id: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  productId?: number;
  imageUrl: string;
  mobileImageUrl?: string;
  targetUrl: string;
  width?: number;
  height?: number;
  mobileWidth?: number;
  mobileHeight?: number;
  order?: number;
  isActive?: boolean;
};

type ProductOption = {
  product_id: number | string;
  name?: string;
  title?: string;
  slug?: string;
  price?: number;
  selling_price?: number;
  status?: string;
};

type BannerForm = {
  title: string;
  subtitle: string;
  badgeText: string;
  productId: string;
  imageUrl: string;
  mobileImageUrl: string;
  imageFile: File | null;
  mobileImageFile: File | null;
  targetUrl: string;
  order: string;
  isActive: boolean;
};

const DESKTOP_BANNER = { width: 1600, height: 560 };
const MOBILE_BANNER = { width: 800, height: 450 };

const MAX_TITLE_CHARS = 20;
const MAX_SUBTITLE_CHARS = 55;
const MAX_BADGE_CHARS = 30;

const blankForm: BannerForm = {
  title: "",
  subtitle: "",
  badgeText: "",
  productId: "",
  imageUrl: "",
  mobileImageUrl: "",
  imageFile: null,
  mobileImageFile: null,
  targetUrl: "",
  order: "0",
  isActive: true,
};

const isValidUrl = (value: string) => /^https?:\/\/.+/i.test(value.trim());

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>(()=>adminApi.peek<{banners:Banner[]}>("/banners")?.banners||[]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loaded,setLoaded]=useState(()=>!!adminApi.peek("/banners"));
  const [loading, setLoading] = useState(()=>!adminApi.peek("/banners"));
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [deleting, setDeleting] = useState<Banner | null>(null);

  const [form, setForm] = useState<BannerForm>(blankForm);
  const [formError, setFormError] = useState("");

  const [previewUrl, setPreviewUrl] = useState("");
  const [mobilePreviewUrl, setMobilePreviewUrl] = useState("");
  const [uploadProgress, setUploadProgress] = useState<{ desktop: number; mobile: number }>({ desktop: 0, mobile: 0 });

  const fetchBanners = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await adminApi.get<{ banners: Banner[] }>("/banners");
      setBanners(data.banners || []); setLoaded(true);
    } catch (requestError) {
      setError(requestError instanceof AdminApiError ? requestError.message : "Unable to load banners");
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const data = await adminApi.get<{ data?: ProductOption[] }>("/banners/product-options");
      setProducts(data.data || []);
    } catch {
      setProducts([]);
    }
  };

  useEffect(() => {
    void fetchBanners();
    void fetchProducts();
  }, []);

  useEffect(() => {
    if (!form.imageFile) {
      setPreviewUrl(form.imageUrl || editing?.imageUrl || "");
    } else {
      const url = URL.createObjectURL(form.imageFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [form.imageFile, form.imageUrl, editing?.imageUrl]);

  useEffect(() => {
    if (!form.mobileImageFile) {
      setMobilePreviewUrl(form.mobileImageUrl || editing?.mobileImageUrl || "");
      return;
    }
    const url = URL.createObjectURL(form.mobileImageFile);
    setMobilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.mobileImageFile, form.mobileImageUrl, editing?.mobileImageUrl]);

  const filteredBanners = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return banners
      .filter((banner) => {
        if (statusFilter === "active") return Boolean(banner.isActive);
        if (statusFilter === "inactive") return !banner.isActive;
        return true;
      })
      .filter((banner) => {
        if (!normalizedQuery) return true;

        return [banner.title, banner.targetUrl, banner.imageUrl]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  }, [banners, query, statusFilter]);

  const activeCount = banners.filter((banner) => banner.isActive).length;
  const inactiveCount = banners.length - activeCount;

  const openCreateModal = () => {
    setMessage("");
    setFormError("");
    setEditing(null);
    setForm(blankForm);
    setPreviewUrl("");
    setMobilePreviewUrl("");
    setUploadProgress({ desktop: 0, mobile: 0 });
    setModalOpen(true);
  };

  const openEditModal = (banner: Banner) => {
    setMessage("");
    setFormError("");
    setEditing(banner);
    setForm({
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      badgeText: banner.badgeText || "",
      productId: banner.productId ? String(banner.productId) : "",
      imageUrl: banner.imageUrl || "",
      mobileImageUrl: banner.mobileImageUrl || "",
      imageFile: null,
      mobileImageFile: null,
      targetUrl: banner.targetUrl || "",
      order: String(banner.order ?? 0),
      isActive: Boolean(banner.isActive),
    });
    setPreviewUrl(banner.imageUrl || "");
    setMobilePreviewUrl(banner.mobileImageUrl || "");
    setUploadProgress({ desktop: 0, mobile: 0 });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditing(null);
    setForm(blankForm);
    setFormError("");
    setPreviewUrl("");
    setMobilePreviewUrl("");
    setUploadProgress({ desktop: 0, mobile: 0 });
  };

  const onFileChange = (kind: "desktop" | "mobile", file: File | null) => {
    setForm((current) => ({
      ...current,
      ...(kind === "desktop" ? { imageFile: file } : { mobileImageFile: file }),
    }));
    setUploadProgress((current) => ({ ...current, [kind]: 0 }));
  };

  const validateForm = () => {
    const imageUrl = form.imageUrl.trim();
    const mobileImageUrl = form.mobileImageUrl?.trim() || "";
    const selectedProduct = products.find((product) => String(product.product_id) === form.productId);

    if (!selectedProduct) {
      return "Select a published product for this banner.";
    }

    if (!editing && !form.imageFile && !imageUrl) {
      return "Upload an image or provide a valid image URL.";
    }

    if (imageUrl && !isValidUrl(imageUrl)) {
      return "Desktop Image URL must be a valid http/https URL.";
    }
    if (mobileImageUrl && !isValidUrl(mobileImageUrl)) {
      return "Mobile image URL must be a valid http/https URL.";
    }

    return "";
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    setMessage("");
    setFormError("");

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);

    try {
      const selectedProduct = products.find((product) => String(product.product_id) === form.productId);
      const productHref = selectedProduct
        ? buildProductHref({
          id: selectedProduct.product_id,
          name: selectedProduct.name || selectedProduct.title,
          slug: selectedProduct.slug,
        })
        : form.targetUrl.trim();
      const payload: Record<string, unknown> = {
        title: form.title.trim().slice(0, MAX_TITLE_CHARS),
        subtitle: form.subtitle.trim().slice(0, MAX_SUBTITLE_CHARS),
        badgeText: form.badgeText.trim().slice(0, MAX_BADGE_CHARS),
        productId: Number(form.productId),
        targetUrl: productHref,
        order: Number(form.order) || 0,
        isActive: form.isActive,
        imageUrl: form.imageUrl.trim(),
        mobileImageUrl: form.mobileImageUrl.trim(),
        width: DESKTOP_BANNER.width,
        height: DESKTOP_BANNER.height,
        mobileWidth: MOBILE_BANNER.width,
        mobileHeight: MOBILE_BANNER.height,
      };
      if (form.imageFile) {
        payload.uploadedImage = JSON.stringify(await uploadAdminMedia(form.imageFile, "banners", {
          onProgress: (progress) => setUploadProgress((current) => ({ ...current, desktop: progress })),
        }));
      }
      if (form.mobileImageFile) {
        payload.uploadedMobileImage = JSON.stringify(await uploadAdminMedia(form.mobileImageFile, "banners", {
          onProgress: (progress) => setUploadProgress((current) => ({ ...current, mobile: progress })),
        }));
      }

      if (editing) {
        await adminApi.patch(`/banners/${editing._id}`, payload);
        setMessage("Banner updated successfully.");
      } else {
        await adminApi.post("/banners", payload);
        setMessage("Banner created successfully.");
      }

      closeModal();
      await fetchBanners();
    } catch (requestError) {
      setFormError(requestError instanceof AdminApiError ? requestError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (banner: Banner) => {
    setMessage("");

    try {
      await adminApi.patch(`/banners/${banner._id}`, { isActive: !banner.isActive });
      setMessage(banner.isActive ? "Banner deactivated." : "Banner activated.");
      await fetchBanners();
    } catch (requestError) {
      setMessage(requestError instanceof AdminApiError ? requestError.message : "Status update failed");
    }
  };

  const remove = async () => {
    if (!deleting) return;

    setSaving(true);
    setMessage("");

    try {
      await adminApi.delete(`/banners/${deleting._id}`);
      setDeleting(null);
      setMessage("Banner deleted successfully.");
      await fetchBanners();
    } catch (requestError) {
      setMessage(requestError instanceof AdminApiError ? requestError.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-6">
      <AdminPageHeader
        title="Banner Carousel"
        description="Manage storefront banner slides, target links, display order, and active status."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
              disabled={loading}
              onClick={() => void fetchBanners()}
              type="button"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
              onClick={openCreateModal}
              type="button"
            >
              <Plus size={16} />
              Add banner
            </button>
          </div>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total Banners" value={banners.length} />
        <SummaryCard label="Active" value={activeCount} />
        <SummaryCard label="Inactive" value={inactiveCount} />
      </section>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 lg:grid-cols-[minmax(0,1fr)_180px]">
          <div className="relative min-w-0">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-slate-900"
              placeholder="Search title, target URL, or image URL"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>
        </div>

        {message && (
          <div className="border-b border-slate-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {message}
          </div>
        )}

        {loading && !loaded ? (
          <AdminLoadingState />
        ) : error ? (
          <AdminErrorState message={error} retry={fetchBanners} />
        ) : !filteredBanners.length ? (
          <AdminEmptyState
            title="No banners found"
            description={banners.length ? "Change your filters or search query." : "Create your first storefront banner."}
          />
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredBanners.map((banner) => (
              <BannerCard
                banner={banner}
                key={banner._id}
                onDelete={() => setDeleting(banner)}
                onEdit={() => openEditModal(banner)}
                onToggle={() => void toggleActive(banner)}
              />
            ))}
          </div>
        )}
      </section>

      <BannerModal
        editing={editing}
        form={form}
        formError={formError}
        open={modalOpen}
        previewUrl={previewUrl}
        mobilePreviewUrl={mobilePreviewUrl}
        products={products}
        saving={saving}
        uploadProgress={uploadProgress}
        onChange={setForm}
        onClose={closeModal}
        onFileChange={onFileChange}
        onSubmit={submit}
      />

      <AdminConfirmDialog
        open={Boolean(deleting)}
        title="Delete banner?"
        description={`This will permanently delete ${deleting?.title || "this banner"}.`}
        confirmLabel="Delete banner"
        busy={saving}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-950">{value}</p>
    </div>
  );
}

function BannerCard({
  banner,
  onDelete,
  onEdit,
  onToggle,
}: {
  banner: Banner;
  onDelete: () => void;
  onEdit: () => void;
  onToggle: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[1600/560] overflow-hidden bg-slate-100">
        {banner.imageUrl ? (
          <Image
            src={banner.imageUrl}
            alt={banner.title || "Banner"}
            fill
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
            unoptimized
          />
        ) : (
          <div className="grid h-full place-items-center text-slate-400">
            <ImageIcon size={28} />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${banner.isActive ? "bg-emerald-600 text-white" : "bg-slate-800 text-white"
              }`}
          >
            {banner.isActive ? "Active" : "Inactive"}
          </span>

          <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-sm">
            Order {banner.order ?? 0}
          </span>
        </div>
      </div>

      <div className="grid gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-950" title={banner.title || "Untitled banner"}>
            {banner.title || "Untitled banner"}
          </h3>

          {banner.subtitle && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-500" title={banner.subtitle}>
              {banner.subtitle}
            </p>
          )}

          {banner.badgeText && (
            <p className="mt-1 truncate text-xs font-medium text-emerald-700" title={banner.badgeText}>
              Badge: {banner.badgeText}
            </p>
          )}

          <p className="mt-1 text-xs text-slate-500">
            Product: {banner.productId || "Not selected"}
          </p>

          <a
            className="mt-1 flex min-w-0 items-center gap-1 text-sm text-slate-500 hover:text-slate-950"
            href={banner.targetUrl}
            rel="noreferrer"
            target="_blank"
            title={banner.targetUrl}
          >
            <span className="truncate">{banner.targetUrl}</span>
            <ExternalLink size={13} className="shrink-0" />
          </a>

          <p className="mt-2 text-xs text-slate-500">
            Desktop: {banner.width || "?"}×{banner.height || "?"}
            {banner.mobileImageUrl ? ` · Mobile: ${banner.mobileWidth || "?"}×${banner.mobileHeight || "?"}` : " · Mobile uses desktop"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={onEdit}
            type="button"
          >
            <Pencil size={14} />
            Edit
          </button>

          <button
            className="inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={onToggle}
            type="button"
          >
            {banner.isActive ? "Deactivate" : "Activate"}
          </button>

          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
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

function FileDropzone({
  label,
  recommendation,
  selectedFile,
  progress = 0,
  onFileSelect,
}: {
  label: string;
  recommendation: string;
  selectedFile?: File | null;
  progress?: number;
  onFileSelect: (file: File | null) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="grid gap-1.5 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <div
        className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 text-center transition cursor-pointer ${isDragging ? "border-slate-900 bg-slate-50" : "border-slate-300 hover:border-slate-400"
          }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0] || null;
          if (file) onFileSelect(file);
        }}
      >
        <Upload size={20} className="mb-2 text-slate-400" />
        <span className="text-xs text-slate-600">Drag & drop or click to upload</span>
        <span className="mt-1 text-[11px] font-normal text-slate-400">{recommendation}</span>
        {selectedFile ? (
          <span className="mt-2 max-w-full truncate rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            {selectedFile.name} - {formatFileSize(selectedFile.size)}
          </span>
        ) : null}
        {progress > 0 ? (
          <div className="mt-3 w-full max-w-xs">
            <div className="mb-1 flex justify-between text-[11px] font-semibold text-slate-500">
              <span>Uploading</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : null}
        <input
          accept="image/*"
          className="absolute inset-0 opacity-0 cursor-pointer"
          onChange={(e) => onFileSelect(e.target.files?.[0] || null)}
          type="file"
        />
      </div>
    </div>
  );
}

function BannerModal({
  editing,
  form,
  formError,
  open,
  previewUrl,
  mobilePreviewUrl,
  products,
  saving,
  uploadProgress,
  onChange,
  onClose,
  onFileChange,
  onSubmit,
}: {
  editing: Banner | null;
  form: BannerForm;
  formError: string;
  open: boolean;
  previewUrl: string;
  mobilePreviewUrl: string;
  products: ProductOption[];
  saving: boolean;
  uploadProgress: { desktop: number; mobile: number };
  onChange: (form: BannerForm) => void;
  onClose: () => void;
  onFileChange: (kind: "desktop" | "mobile", file: File | null) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  if (!open) return null;

  const selectedProduct = products.find((product) => String(product.product_id) === form.productId);
  const selectedProductHref = selectedProduct
    ? buildProductHref({
      id: selectedProduct.product_id,
      name: selectedProduct.name || selectedProduct.title,
      slug: selectedProduct.slug,
    })
    : "";

  return (
    <AdminModal label="Banner editor" onClose={onClose} busy={saving} className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <button
        aria-label="Close modal background"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        type="button"
      />

      <form
        className="relative z-10 grid max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onSubmit={onSubmit}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-950">
              {editing ? "Edit banner" : "Create banner"}
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              Upload desktop and mobile banners for optimal responsive view.
            </p>
          </div>

          <button
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50"
            disabled={saving}
            onClick={onClose}
            type="button"
          >
            <X size={17} />
          </button>
        </div>

        <div className="grid max-h-[calc(92vh-140px)] gap-5 overflow-y-auto p-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid gap-4">
            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Title
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                placeholder="Summer sale banner"
                value={form.title}
                maxLength={MAX_TITLE_CHARS}
                onChange={(event) => onChange({ ...form, title: event.target.value })}
              />
              <span className="text-[11px] font-normal text-slate-500">{form.title.length}/{MAX_TITLE_CHARS}</span>
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Badge text
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                placeholder="Home Cleaning Combo"
                value={form.badgeText}
                maxLength={MAX_BADGE_CHARS}
                onChange={(event) => onChange({ ...form, badgeText: event.target.value })}
              />
              <span className="text-[11px] font-normal text-slate-500">{form.badgeText.length}/{MAX_BADGE_CHARS}</span>
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Subtitle (optional)
              <textarea
                className="min-h-[82px] rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                placeholder="Four everyday cleaning essentials in one pack"
                value={form.subtitle}
                maxLength={MAX_SUBTITLE_CHARS}
                onChange={(event) => onChange({ ...form, subtitle: event.target.value })}
              />
              <span className="text-[11px] font-normal text-slate-500">{form.subtitle.length}/{MAX_SUBTITLE_CHARS}</span>
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Published product *
              <select
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                value={form.productId}
                onChange={(event) => {
                  const product = products.find((item) => String(item.product_id) === event.target.value);
                  onChange({
                    ...form,
                    productId: event.target.value,
                    targetUrl: product
                      ? buildProductHref({
                        id: product.product_id,
                        name: product.name || product.title,
                        slug: product.slug,
                      })
                      : "",
                  });
                }}
              >
                <option value="">Select published product</option>
                {products.map((product) => (
                  <option key={product.product_id} value={product.product_id}>
                    {product.name || product.title || `Product ${product.product_id}`}
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-normal text-slate-500">
                Banner price, Buy Now, and View Details use this product.
              </span>
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Product detail redirect
              <input
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 outline-none"
                readOnly
                value={selectedProductHref || form.targetUrl}
                placeholder="Select a product to generate redirect URL"
              />
            </label>

            <FileDropzone
              label="Upload desktop banner"
              recommendation={`Recommended: ${DESKTOP_BANNER.width}x${DESKTOP_BANNER.height}`}
              selectedFile={form.imageFile}
              progress={uploadProgress.desktop}
              onFileSelect={(file) => onFileChange("desktop", file)}
            />

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Or Desktop Image URL
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                placeholder="https://example.com/banner.jpg"
                value={form.imageUrl}
                onChange={(event) =>
                  onChange({
                    ...form,
                    imageUrl: event.target.value,
                    imageFile: null,
                  })
                }
              />
            </label>

            <FileDropzone
              label="Upload mobile banner (optional)"
              recommendation={`Recommended: ${MOBILE_BANNER.width}x${MOBILE_BANNER.height}`}
              selectedFile={form.mobileImageFile}
              progress={uploadProgress.mobile}
              onFileSelect={(file) => onFileChange("mobile", file)}
            />

            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Or Mobile Image URL (optional)
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-slate-900"
                placeholder="https://example.com/mobile-banner.jpg"
                value={form.mobileImageUrl || ""}
                onChange={(event) =>
                  onChange({ ...form, mobileImageUrl: event.target.value, mobileImageFile: null })
                }
              />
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

              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  checked={form.isActive}
                  className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-900"
                  onChange={(event) => onChange({ ...form, isActive: event.target.checked })}
                  type="checkbox"
                />
                Active banner
              </label>
            </div>
          </div>

          <div className="lg:sticky top-4 grid h-fit gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-semibold text-slate-700">Responsive Previews</p>

            <div className="relative aspect-[1600/560] w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
              {previewUrl ? (
                <Image src={previewUrl} alt="Desktop preview" fill className="object-cover" unoptimized />
              ) : (
                <div className="grid h-full place-items-center text-slate-400 text-xs">
                  No desktop image
                </div>
              )}
            </div>

            <div className="relative mx-auto aspect-[800/450] w-36 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {mobilePreviewUrl ? (
                <Image src={mobilePreviewUrl} alt="Mobile preview" fill className="object-cover" unoptimized />
              ) : (
                <div className="grid h-full place-items-center p-2 text-center text-[10px] text-slate-400">
                  Desktop fallback
                </div>
              )}
            </div>

            <div className="grid gap-1 text-xs text-slate-500 border-t border-slate-200 pt-2">
              <p className="truncate" title={form.title || "Untitled banner"}>
                <strong>Title:</strong> {form.title || "Untitled banner"}
              </p>
              {form.subtitle && (
                <p className="line-clamp-2" title={form.subtitle}>
                  <strong>Subtitle:</strong> {form.subtitle}
                </p>
              )}
              {form.badgeText && (
                <p className="truncate" title={form.badgeText}>
                  <strong>Badge:</strong> {form.badgeText}
                </p>
              )}
              <p className="truncate" title={selectedProduct?.name || selectedProduct?.title || "No product selected"}>
                <strong>Product:</strong> {selectedProduct?.name || selectedProduct?.title || "No product selected"}
              </p>
              <p className="truncate" title={form.targetUrl || "No target URL"}>
                <strong>Target:</strong> {selectedProductHref || form.targetUrl || "No target URL"}
              </p>
              <p>
                <strong>Status:</strong> {form.isActive ? "Active" : "Inactive"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            disabled={saving}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>

          <button
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {saving ? "Saving..." : editing ? "Update banner" : "Save banner"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
