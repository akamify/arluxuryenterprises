"use client";

import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import AdminPageHeader from "../components/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../components/AdminStates";
import { AdminApiError, adminApi } from "../lib/adminApi";
import { formatFileSize, uploadAdminMedia } from "../lib/cloudinaryUpload";
import { buildProductHref } from "../../utils/productUrl";

type Settings = {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  gstin?: string;
  gstNumber?: string;
  gstPercentage?: number | string | null;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    twitter?: string;
  };
  seo: {
    title?: string;
    description?: string;
    logoUrl?: string;
    faviconUrl?: string;
  };
  shipping: {
    defaultCourier?: string;
    freeShippingThreshold?: number;
    returnWindowDays?: number | string;
  };
  homepage?: {
    lovedCustomerCount?: number | string;
    ctaProductId?: number | string | null;
  };
  instagramReels?: {
    enabled?: boolean;
    handle?: string;
    igUserId?: string;
    pageId?: string;
    accessToken?: string;
    tokenExpiresAt?: string;
    metaAppId?: string;
    metaAppSecret?: string;
    lastSyncedAt?: string | null;
    lastSyncStatus?: string;
    lastSyncError?: string;
  };
  googleSheets?: {
    enabled?: boolean;
    appScriptUrl?: string;
    secret?: string;
    spreadsheetId?: string;
    productsTabName?: string;
    ordersTabName?: string;
    lastSyncedAt?: string | null;
    lastSyncStatus?: string;
    lastSyncError?: string;
    lastSyncStats?: {
      products?: number;
      orders?: number;
    };
    lastConnectedAt?: string | null;
  };
  videoTestimonials?: Array<{
    name?: string;
    designation?: string;
    description?: string;
    videoUrl?: string;
    videoPublicId?: string;
  }>;
};

type ProductOption = {
  product_id: number | string;
  name?: string;
  title?: string;
  slug?: string;
  price?: number;
  selling_price?: number;
};

const empty: Settings = {
  storeName: "",
  supportEmail: "",
  supportPhone: "",
  address: "",
  gstin: "",
  gstNumber: "",
  gstPercentage: "",
  socialLinks: {},
  seo: {},
  shipping: {},
  homepage: {
    lovedCustomerCount: 0,
    ctaProductId: "",
  },
  instagramReels: {},
  googleSheets: {},
  videoTestimonials: [],
};

function normalizeSettings(settings?: Partial<Settings> | null): Settings {
  return {
    ...empty,
    ...(settings || {}),
    socialLinks: {
      ...(settings?.socialLinks || {}),
    },
    seo: {
      ...(settings?.seo || {}),
    },
    shipping: {
      ...(settings?.shipping || {}),
      returnWindowDays: settings?.shipping?.returnWindowDays ?? 0,
    },
    homepage: {
      lovedCustomerCount: settings?.homepage?.lovedCustomerCount ?? 0,
      ctaProductId: settings?.homepage?.ctaProductId ?? "",
    },
    instagramReels: {
      ...(settings?.instagramReels || {}),
    },
    googleSheets: {
      ...(settings?.googleSheets || {}),
    },
    videoTestimonials: Array.isArray(settings?.videoTestimonials)
      ? settings.videoTestimonials
      : [],
  };
}

export default function SettingsPage() {
  const [form, setForm] = useState<Settings>(empty);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [logoFileName, setLogoFileName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUploadProgress, setLogoUploadProgress] = useState(0);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const logoObjectUrlRef = useRef("");
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconFileName, setFaviconFileName] = useState("");
  const [faviconPreviewUrl, setFaviconPreviewUrl] = useState("");
  const faviconObjectUrlRef = useRef("");
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const savedSnapshot = useRef(JSON.stringify(empty));
  const hasChanges=JSON.stringify(form)!==savedSnapshot.current || !!logoFile || !!faviconFile;
  useEffect(()=>{if(!hasChanges)return;const warn=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[hasChanges]);
  const currentLogoUrl = logoPreviewUrl || form.seo?.logoUrl || "/images/ar-clean-logo-192.webp";
  const currentFaviconUrl = faviconPreviewUrl || form.seo?.faviconUrl || "/images/ar-clean-icon.png";
  const selectedCtaProduct = products.find(
    (product) => String(product.product_id) === String(form.homepage?.ctaProductId || ""),
  );

  const clearLogoObjectUrl = () => {
    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = "";
    }
  };

  const clearFaviconObjectUrl = () => {
    if (faviconObjectUrlRef.current) {
      URL.revokeObjectURL(faviconObjectUrlRef.current);
      faviconObjectUrlRef.current = "";
    }
  };

  const load = () => {
    setLoading(true);
    setError("");

    adminApi
      .get<{ data: Settings }>("/settings")
      .then((response) => { const normalized=normalizeSettings(response.data); savedSnapshot.current=JSON.stringify(normalized); setForm(normalized); })
      .catch((requestError) =>
        setError(
          requestError instanceof AdminApiError
            ? requestError.message
            : "Settings failed",
        ),
      )
      .finally(() => setLoading(false));

    adminApi
      .get<{ data?: ProductOption[] }>("/settings/product-options")
      .then((response) => setProducts(response.data || []))
      .catch(() => setProducts([]));
  };

  useEffect(() => {
    load();

    return () => {
      clearLogoObjectUrl();
      clearFaviconObjectUrl();
    };
  }, []);

  const handleLogoFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    setMessage("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage("Logo image should be under 2MB.");
      event.target.value = "";
      return;
    }

    clearLogoObjectUrl();

    const nextUrl = URL.createObjectURL(file);
    logoObjectUrlRef.current = nextUrl;

    setLogoFileName(file.name);
    setLogoFile(file);
    setLogoUploadProgress(0);
    setLogoPreviewUrl(nextUrl);
  };

  const handleFaviconFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setMessage("");
    if (!file) return;
    const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"]);
    if (!allowedTypes.has(file.type)) {
      setMessage("Please select a PNG, JPEG, WEBP, SVG, or ICO favicon.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage("Favicon image should be under 2MB.");
      event.target.value = "";
      return;
    }
    clearFaviconObjectUrl();
    const nextUrl = URL.createObjectURL(file);
    faviconObjectUrlRef.current = nextUrl;
    setFaviconFile(file);
    setFaviconFileName(file.name);
    setFaviconPreviewUrl(nextUrl);
  };

  const removeFaviconPreview = () => {
    clearFaviconObjectUrl();
    setFaviconFile(null);
    setFaviconFileName("");
    setFaviconPreviewUrl("");
    if (faviconInputRef.current) faviconInputRef.current.value = "";
  };

  const removeLogoPreview = () => {
    clearLogoObjectUrl();
    setLogoPreviewUrl("");
    setLogoFileName("");
    setLogoFile(null);
    setLogoUploadProgress(0);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setSaving(true);

    try {
      let payload = form;
      let uploadedLogo = false;
      let uploadedFavicon = false;

      if (logoFile) {
        setLogoUploadProgress(0);
        const uploaded = await uploadAdminMedia(logoFile, "settings", {
          onProgress: setLogoUploadProgress,
        });
        const uploadResponse = await adminApi.post<{ logoUrl: string }>("/settings/logo", {
          uploadedLogo: JSON.stringify(uploaded),
        });
        payload = {
          ...form,
          seo: {
            ...form.seo,
            logoUrl: uploadResponse.logoUrl,
          },
        };
        uploadedLogo = true;
      }

      if (faviconFile) {
        const body = new FormData();
        body.append("favicon", faviconFile);
        const uploaded = await adminApi.post<{ faviconUrl: string }>("/settings/favicon", body);
        payload = { ...payload, seo: { ...payload.seo, faviconUrl: uploaded.faviconUrl } };
        uploadedFavicon = true;
      }

      const response = await adminApi.put<{ data: Settings }>("/settings", payload);

      const normalized=normalizeSettings(response.data); savedSnapshot.current=JSON.stringify(normalized);
      setForm(normalized);
      removeLogoPreview();
      removeFaviconPreview();
      setMessage(uploadedFavicon ? "Favicon uploaded and settings saved." : uploadedLogo ? "Logo uploaded and settings saved." : "Store settings updated.");
    } catch (requestError) {
      setMessage(
        requestError instanceof AdminApiError
          ? requestError.message
          : "Update failed",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AdminLoadingState label="Loading settings..." />;
  if (error) return <AdminErrorState message={error} retry={load} />;

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        title="Store settings"
        description="Manage your business details, invoice information and connected services."
        action={<div className="ar-admin-row-actions">{hasChanges&&<span role="status" className="ar-admin-muted">Unsaved changes</span>}<button className="ar-admin-btn" type="submit" form="store-settings-form" disabled={saving||!hasChanges}>{saving?"Saving?":"Save settings"}</button></div>}
      />

      <form id="store-settings-form" className="grid gap-6" onSubmit={submit}><fieldset disabled={saving} className="grid min-w-0 gap-6">

        <SettingsCard
          title="Brand logo"
          description="Upload and preview your storefront logo."
        >
          <div className="md:col-span-2 grid gap-4 lg:grid-cols-[260px_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-4">
                {currentLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentLogoUrl}
                    alt="Logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <div className="grid gap-2 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-lg font-bold text-white">
                      {form.storeName?.[0]?.toUpperCase() || "S"}
                    </div>
                    <p className="text-xs font-medium text-slate-500">
                      Logo preview
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 grid gap-1 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  {logoFileName || "Current logo"}
                </p>
                {logoFile ? (
                  <p className="text-xs font-medium text-slate-500">
                    {formatFileSize(logoFile.size)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid content-start gap-4">
              <label className="group cursor-pointer rounded-2xl border border-dashed border-slate-300 bg-white p-5 transition hover:border-slate-950 hover:bg-slate-50">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="sr-only"
                  onChange={handleLogoFile}
                />

                <div className="grid gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        Upload logo
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        PNG, JPG, WEBP or SVG. Max 2MB. Recommended square or horizontal logo.
                      </p>
                    </div>

                    <span className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition group-hover:bg-black">
                      Choose file
                    </span>
                  </div>
                </div>
              </label>

              {logoPreviewUrl && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-medium text-amber-800">
                      Preview selected{logoFile ? ` (${formatFileSize(logoFile.size)})` : ""}. It will upload when you save settings.
                    </p>

                    <button
                      type="button"
                      onClick={removeLogoPreview}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                    >
                      Remove preview
                    </button>
                  </div>
                  {logoUploadProgress > 0 ? (
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px] font-semibold text-amber-800">
                        <span>Uploading logo</span>
                        <span>{logoUploadProgress}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-amber-200">
                        <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${logoUploadProgress}%` }} />
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </SettingsCard>

        <SettingsCard title="Browser favicon" description="Choose the icon shown in browser tabs and bookmarks.">
          <div className="grid gap-4 md:grid-cols-[140px_1fr] md:col-span-2">
            <div className="grid content-start justify-items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white p-3">
                {currentFaviconUrl ? <img src={currentFaviconUrl} alt="Favicon preview" className="h-full w-full object-contain" /> : <span className="text-xs text-slate-500">No favicon</span>}
              </div>
              <p className="max-w-full truncate text-xs font-medium text-slate-600">{faviconFileName || "Current favicon"}</p>
            </div>
            <div className="grid content-start gap-3">
              <label className="group cursor-pointer rounded-2xl border border-dashed border-slate-300 bg-white p-5 transition hover:border-slate-950 hover:bg-slate-50">
                <input ref={faviconInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon" className="sr-only" onChange={handleFaviconFile} />
                <p className="text-sm font-semibold text-slate-950">Upload favicon</p>
                <p className="mt-1 text-xs text-slate-500">PNG, JPEG, WEBP, SVG, or ICO. Max 2MB.</p>
              </label>
              {faviconPreviewUrl ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-medium text-amber-800">{faviconFileName} will upload when you save settings.</p>
                <button type="button" onClick={removeFaviconPreview} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100">Remove preview</button>
              </div> : null}
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Store identity"
          description="Basic store information shown across the storefront and customer communications."
        >
          <Field
            label="Store name"
            value={form.storeName}
            placeholder="My Store"
            onChange={(value) => setForm({ ...form, storeName: value })}
          />

          <Field
            label="Support email"
            type="email"
            value={form.supportEmail}
            placeholder="storename@example.com"
            onChange={(value) => setForm({ ...form, supportEmail: value })}
          />

          <Field
            label="Support phone"
            value={form.supportPhone}
            placeholder="+91 1234 5678 90"
            onChange={(value) => setForm({ ...form, supportPhone: value })}
          />

          <Field
            label="Address"
            value={form.address}
            placeholder="123, Smart City, Country"
            onChange={(value) => setForm({ ...form, address: value })}
          />

          <Field
            label="GSTIN"
            value={form.gstin || form.gstNumber || ""}
            placeholder="27ABCDE1234F2Z5"
            onChange={(value) =>
              setForm({ ...form, gstin: value, gstNumber: value })
            }
          />

          <Field
            label="GST percentage"
            type="number"
            value={String(form.gstPercentage ?? "")}
            placeholder="18"
            onChange={(value) => setForm({ ...form, gstPercentage: value })}
          />
        </SettingsCard>

        <SettingsCard
          title="Operations"
          description="Social links and customer-facing channel defaults."
        >
          {["instagram", "facebook", "youtube", "twitter"].map((network) => (
            <Field
              key={network}
              label={`${network[0].toUpperCase()}${network.slice(1)} URL`}
              placeholder={`https://www.${network}.com/store-name`}
              value={
                form.socialLinks?.[
                network as keyof Settings["socialLinks"]
                ] || ""
              }
              onChange={(value) =>
                setForm({
                  ...form,
                  socialLinks: {
                    ...form.socialLinks,
                    [network]: value,
                  },
                })
              }
            />
          ))}
        </SettingsCard>

        <SettingsCard
          title="Cancellation policy"
          description="Products are non-returnable, non-exchangeable, and non-refundable after processing."
        >
          <Field
            label="Return window days"
            type="number"
            value={String(form.shipping?.returnWindowDays ?? 0)}
            placeholder="0"
            onChange={(value) =>
              setForm({
                ...form,
                shipping: {
                  ...(form.shipping || {}),
                  returnWindowDays: value,
                },
              })
            }
          />
        </SettingsCard>

        <SettingsCard
          title="Homepage content"
          description="Control homepage trust copy and final CTA product without changing the storefront layout."
        >
          <Field
            label="Loved customer count"
            type="number"
            value={String(form.homepage?.lovedCustomerCount ?? 0)}
            placeholder="0"
            onChange={(value) =>
              setForm({
                ...form,
                homepage: {
                  ...(form.homepage || {}),
                  lovedCustomerCount: value,
                },
              })
            }
          />

          <label className="grid gap-1.5 text-sm font-medium text-slate-800">
            Final CTA product
            <select
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
              value={String(form.homepage?.ctaProductId || "")}
              onChange={(event) =>
                setForm({
                  ...form,
                  homepage: {
                    ...(form.homepage || {}),
                    ctaProductId: event.target.value,
                  },
                })
              }
            >
              <option value="">Use first published product</option>
              {products.map((product) => (
                <option key={product.product_id} value={product.product_id}>
                  {product.name || product.title || `Product ${product.product_id}`}
                </option>
              ))}
            </select>
            <span className="text-xs font-normal text-slate-500">
              {selectedCtaProduct
                ? buildProductHref({
                  id: selectedCtaProduct.product_id,
                  name: selectedCtaProduct.name || selectedCtaProduct.title,
                  slug: selectedCtaProduct.slug,
                })
                : "Final CTA price, Buy Now, and details link will fall back to the first product."}
            </span>
          </label>
        </SettingsCard>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>

          {message && <p className="text-sm text-slate-600">{message}</p>}
        </div>
      </fieldset></form>
    </div>
  );
}

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="font-semibold text-slate-950">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-800">
      {label}

      <input
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        required={label === "Store name"}
        type={type}
        placeholder={placeholder}
        className="rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
