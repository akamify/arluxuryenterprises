"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import AdminConfirmDialog from "../../components/AdminConfirmDialog";
import FooterControls from "./FooterControls";
import StepDetails from "./StepDetails";
import StepVariants from "./StepVariants";
import { VariantForm, blankVariant } from "./variant-utils";
import type {
  EditProduct,
  ProductFormState,
} from "./product-editor-types";
import { submitProduct } from "./product-submit";
import {
  validateProductDetails,
  validateProductUploadSize,
  validateProductVariants,
} from "./product-validation";
import { X } from "lucide-react";

type Props = { product?: EditProduct | null; onSaved?: () => void; onClose?: () => void };
const steps = [{ id: 1, label: "Details" }, { id: 2, label: "Media & pricing" }];
const minHighlights = 0, maxHighlights = 10;
const defaultComboHighlights = [
  { key: "Floor Cleaner Concentrate", value: "100 ml" },
  { key: "Glass Cleaner", value: "250 ml" },
  { key: "Dish Wash Liquid", value: "250 ml" },
  { key: "Toilet Cleaner", value: "250 ml" },
];
export default function ProductWizard({ product, onSaved, onClose }: Props) {
  const initializedProductKeyRef = useRef<string>("");
  const lastAutosavedKeyRef = useRef<string>("");
  const [active, setActive] = useState(1);
  const [message, setMessage] = useState("");
  const [busyAction, setBusyAction] = useState<null | "draft" | "published">(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [autosavedDraftId, setAutosavedDraftId] = useState<number | null>(product?.draft_id || null);
  const [form, setForm] = useState<ProductFormState>({ name: "", sku: "", price: "", selling_price: "", quantity: "", weight: "", expiryDate: "" });
  const [descriptionHtml, setDescriptionHtml] = useState("");
  const [keyHighlights, setKeyHighlights] = useState<{ key: string; value: string }[]>(defaultComboHighlights);
  const [variants, setVariants] = useState<VariantForm[]>([blankVariant(true)]);

  useEffect(() => {
    if (!product) return;
    const productKey = product.product_id ? `product-${product.product_id}` : product.draft_id ? `draft-${product.draft_id}` : "edit";
    if (initializedProductKeyRef.current === productKey) return;
    initializedProductKeyRef.current = productKey;

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      price: product.price?.toString() || "",
      selling_price: product.selling_price?.toString() || "",
      quantity: product.quantity?.toString() || "",
      weight: product.weight || "",
      expiryDate: product.expiryDate || "",
    });
    setDescriptionHtml(product.description || "");
    const highlights = (product.key_highlights || []).map((highlight) => ({ key: highlight.key || "", value: highlight.value || "" }));
    const padded =
      highlights.length >= minHighlights
        ? highlights.slice(0, maxHighlights)
        : [...highlights, ...Array.from({ length: minHighlights - highlights.length }, () => ({ key: "", value: "" }))];
    setKeyHighlights(padded);

    setVariants([
      {
        ...blankVariant(true),
        price: product.price?.toString() || "",
        discountedPrice: product.selling_price?.toString() || "",
        stock: product.quantity?.toString() || "",
        imagePreviews: product.product_image || [],
        videoPreview: product.video_url || "",
      },
    ]);
    const stage = (product.draft_stage || "").toLowerCase();
    if (stage === "media" || stage === "variants" || stage === "pricing" || stage === "complete") setActive(2);
  }, [product]);

  useEffect(() => {
    setAutosavedDraftId(product?.draft_id || null);
    lastAutosavedKeyRef.current = "";
  }, [product?.draft_id, product?.product_id]);

  useEffect(() => {
    if (!variants.length) return;
    const primary = variants[0];
    setForm((prev) => ({
      ...prev,
      price: primary.price || prev.price,
      selling_price: primary.discountedPrice || primary.price || prev.selling_price,
      quantity: primary.stock || prev.quantity,
    }));
  }, [variants]);

  const autosaveKey = useMemo(() => {
    const variantPayload = variants.map((variant) => ({
      color: variant.color,
      price: variant.price,
      discountedPrice: variant.discountedPrice,
      sizes: variant.sizes,
      primary: variant.primary,
      images: (variant.imagePreviews || []).filter((url) => /^https?:\/\//i.test(url)),
      video: variant.videoPreview && /^https?:\/\//i.test(variant.videoPreview) ? variant.videoPreview : "",
    }));

    return JSON.stringify({
      active,
      form,
      descriptionHtml,
      keyHighlights,
      variants: variantPayload,
    });
  }, [active, descriptionHtml, form, keyHighlights, variants]);

  const hasAutosaveContent = useMemo(
    () =>
      Boolean(
        form.name.trim() ||
          form.sku.trim() ||
          descriptionHtml.replace(/<[^>]+>/g, "").trim() ||
          keyHighlights.some((item) => item.key.trim() || item.value.trim()) ||
          variants.some(
            (variant) =>
              variant.price.trim() ||
              variant.discountedPrice.trim() ||
              variant.stock.trim() ||
              variant.imagesFiles.length ||
              variant.videoFile
          )
      ),
    [descriptionHtml, form.name, form.sku, keyHighlights, variants]
  );

  useEffect(() => {
    const autosaveEnabled = !product?.product_id || Boolean(product?.draft_id || autosavedDraftId);
    if (!autosaveEnabled || !hasAutosaveContent || busyAction) return undefined;
    if (autosaveKey === lastAutosavedKeyRef.current) return undefined;

    const timer = window.setTimeout(async () => {
      setAutosaveStatus("saving");
      try {
        const response = await submitProduct({
          product,
          draftIdOverride: autosavedDraftId,
          form,
          categoryId: "",
          status: "draft",
          activeStep: active,
          description: descriptionHtml,
          highlights: keyHighlights,
          variants,
          omitNewFiles: true,
        });
        const nextDraftId = response.draft?.draft_id || response.product?.draft_id || autosavedDraftId;
        if (nextDraftId) setAutosavedDraftId(nextDraftId);
        lastAutosavedKeyRef.current = autosaveKey;
        setAutosaveStatus("saved");
      } catch {
        setAutosaveStatus("error");
      }
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [
    active,
    autosaveKey,
    autosavedDraftId,
    busyAction,
    descriptionHtml,
    form,
    hasAutosaveContent,
    keyHighlights,
    product,
    variants,
  ]);

  const handleInput = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const renderInput = (key: keyof typeof form, label: string, placeholder: string, asTextArea = false) => (
    <label className="grid gap-2"><span className="label">{label}</span>{asTextArea ? (
      <textarea className="input h-28 resize-none" value={form[key]} onChange={(e) => handleInput(key, e.target.value)} placeholder={placeholder} />
    ) : (
      <input className="input" value={form[key]} onChange={(e) => handleInput(key, e.target.value)} placeholder={placeholder} />
    )}</label>
  );

  const validateDetails = () =>
    validateProductDetails(form, descriptionHtml, keyHighlights, minHighlights, maxHighlights);
  const validateVariants = () => validateProductVariants(variants);
  const submit = async (status: "draft" | "published") => {
    setMessage("");
    const requiredBasics = ["sku", "price", "selling_price"];
    const missingBasics = requiredBasics.filter((key) => !form[key as keyof ProductFormState].trim());
    if (missingBasics.length) {
      return setMessage(`Missing required: ${missingBasics.join(", ")}`);
    }
    if (Number(form.price) < Number(form.selling_price)) {
      return setMessage("Selling price cannot exceed the listed price.");
    }
    const skuValue = (form.sku || "").trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{2,63}$/.test(skuValue)) {
      return setMessage("Use a 3-64 character SKU with letters, numbers, hyphens or underscores.");
    }
    const detailErr = validateDetails();
    if (detailErr) return setMessage(detailErr);

    const vErr = validateVariants();
    if (vErr) return setMessage(vErr);
    const uploadErr = validateProductUploadSize(variants);
    if (uploadErr) return setMessage(uploadErr);

    if (status === "published" && !form.name.trim()) return setMessage("Missing: name");

    setBusyAction(status);
    setUploadProgress(0);
    try {
      const response = await submitProduct({
        product,
        draftIdOverride: autosavedDraftId,
        form,
        categoryId: "",
        status,
        activeStep: active,
        description: descriptionHtml,
        highlights: keyHighlights,
        variants,
        onUploadProgress: setUploadProgress,
      });
      const nextDraftId = response.draft?.draft_id || response.product?.draft_id || null;
      if (status === "draft" && nextDraftId) setAutosavedDraftId(nextDraftId);
      setMessage(status === "published" ? "Published successfully." : "Draft saved.");
      onSaved?.();
      onClose?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Server error. Check backend.";
      const canAutoSaveDraft = status === "published" && (!product || product.draft_id);
      if (canAutoSaveDraft) {
        try {
          await submitProduct({
            product,
            draftIdOverride: autosavedDraftId,
            form,
            categoryId: "",
            status: "draft",
            activeStep: active,
            description: descriptionHtml,
            highlights: keyHighlights,
            variants,
            omitNewFiles: true,
          });
          setMessage(`Publish failed: ${message}. Saved as draft.`);
          onSaved?.();
          return;
        } catch (draftError) {
          const draftMessage = draftError instanceof Error ? draftError.message : "Draft save failed.";
          setMessage(`Publish failed: ${message}. Auto draft save failed: ${draftMessage}`);
          return;
        }
      }
      setMessage(message);
    } finally {
      setBusyAction(null);
      setUploadProgress(0);
    }
  };
  const [confirmClose,setConfirmClose]=useState(false);
  const hasUnsavedChanges=!!product?.product_id && (
    form.name!==(product.name||'') || form.sku!==(product.sku||'') || descriptionHtml!==(product.description||'') ||
    Number(form.price)!==Number(product.price||0) || Number(form.selling_price)!==Number(product.selling_price||0) || Number(form.quantity)!==Number(product.quantity||0) ||
    JSON.stringify(keyHighlights.filter(item=>item.key&&item.value))!==JSON.stringify(product.key_highlights||[]) ||
    variants.some(item=>item.imagesFiles.length>0 || !!item.videoFile) || (variants[0]?.imagePreviews?.length||0)!==(product.product_image?.length||0)
  );
  useEffect(()=>{if(!hasUnsavedChanges)return;const warn=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[hasUnsavedChanges]);
  const requestClose=()=>{if(hasUnsavedChanges)setConfirmClose(true);else onClose?.();};
  const skuOk = /^[A-Z0-9][A-Z0-9_-]{2,63}$/.test((form.sku || "").trim().toUpperCase());
  const basicsOk = !!(form.name.trim() && form.sku.trim() && form.price.trim() && form.selling_price.trim());
  const detailErr = validateDetails();
  const variantErr = validateVariants();
  const publishReady = !detailErr && !variantErr && basicsOk && skuOk;
  const publishBlockReason =
    !basicsOk
        ? "Missing: name, SKU, price, discounted price."
        : !skuOk
          ? "SKU format invalid."
          : detailErr
            ? detailErr
            : variantErr
              ? variantErr
              : "";
  return (
    <div className="card p-6"><AdminConfirmDialog open={confirmClose} title="Discard product changes?" description="Your unsaved edits will be lost. The saved product stays as it is." confirmLabel="Discard changes" onClose={()=>setConfirmClose(false)} onConfirm={()=>{setConfirmClose(false);onClose?.();}}/>
      <header className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">Multi-step flow</p>
          <h2 className="text-xl font-semibold">Upload product</h2>
        </div>
        <button className="btn btn-ghost" onClick={requestClose}>
          <X size={20} />
          Close
        </button>
      </header>
      <div className="flex flex-wrap gap-2 mb-6">
        {steps.map((s) => (
          <button
            key={s.id}
            className={`pill ${active === s.id ? "bg-[var(--accent)] text-white" : active > s.id ? "bg-green-100 text-green-900 border border-green-300" : ""} cursor-pointer`}
            onClick={() => setActive(s.id)}
          >
            {s.id}. {s.label}
          </button>
        ))}
      </div>
      {active === 1 && (
        <StepDetails
          renderInput={renderInput}
          keyHighlights={keyHighlights}
          setKeyHighlights={setKeyHighlights}
          min={minHighlights}
          max={maxHighlights}
          description={descriptionHtml}
          setDescription={setDescriptionHtml}
        />
      )}
      {active === 2 && <StepVariants variants={variants} setVariants={setVariants} sku={form.sku} setSku={(v) => setForm((p) => ({ ...p, sku: v }))} uploadProgress={busyAction ? uploadProgress : 0} />}
      <FooterControls
        active={active}
        canNext={
          active === 1
              ? !validateDetails()
              : !validateVariants()
        }
        canPublish={publishReady}
        canDraft={!product}
        busyAction={busyAction}
        onBack={() => setActive(Math.max(1, active - 1))}
        onNext={() => setActive(Math.min(2, active + 1))}
        onDraft={() => submit("draft")}
        onPublish={() => submit("published")}
        onRequireCategory={() => undefined}
      />
      {(!product?.product_id || autosavedDraftId) && autosaveStatus !== "idle" ? (
        <p className="mt-3 text-xs font-semibold text-[var(--muted)]">
          {autosaveStatus === "saving"
            ? "Autosaving draft..."
            : autosaveStatus === "saved"
              ? "Draft autosaved."
              : "Autosave failed. Use Save Draft before leaving."}
        </p>
      ) : null}
      {message && <p className="mt-3 text-sm text-[var(--muted)]">{message}</p>}
      {!publishReady && !message && (
        <p className="mt-3 text-sm text-[var(--muted)]">{publishBlockReason}</p>
      )}
    </div>
  );
}
