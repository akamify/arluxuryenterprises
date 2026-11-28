"use client";
import AdminModal from "../../components/AdminModal";

import { useState } from "react";
import { AlertCircle, GripVertical, ImagePlus, Maximize2, Trash2, UploadCloud, Video, X } from "lucide-react";
import { VariantForm } from "./variant-utils";
import { PRODUCT_IMAGE_MAX_BYTES, PRODUCT_VIDEO_MAX_BYTES, formatBytes } from "./product-validation";

type Props = {
  variants: VariantForm[];
  setVariants: (next: VariantForm[]) => void;
  sku: string;
  setSku: (v: string) => void;
  uploadProgress?: number;
};

export default function StepVariants({ variants, setVariants, sku, setSku, uploadProgress = 0 }: Props) {
  const product = variants[0];
  const [preview, setPreview] = useState<null | { type: "image" | "video"; src: string; label: string }>(null);
  const [mediaError, setMediaError] = useState("");
  const [draggedImage, setDraggedImage] = useState<number | null>(null);

  if (!product) return null;

  const update = (patch: Partial<VariantForm>) => setVariants([{ ...product, ...patch }]);

  const onImagesChange = (files: FileList | null) => {
    const arr = files ? Array.from(files) : [];
    if (!arr.length) return;

    const nextCount = (product.imagePreviews || []).length + arr.length;
    const invalid = arr.find((file) => !file.type.startsWith("image/"));
    const oversized = arr.find((file) => file.size > PRODUCT_IMAGE_MAX_BYTES);

    if (nextCount > 10) return setMediaError("Maximum 10 images are allowed.");
    if (invalid) return setMediaError(`${invalid.name} is not a valid image file.`);
    if (oversized) {
      return setMediaError(`${oversized.name} is ${formatBytes(oversized.size)}. Image limit is ${formatBytes(PRODUCT_IMAGE_MAX_BYTES)}.`);
    }

    setMediaError("");
    update({
      imagesFiles: [...product.imagesFiles, ...arr],
      imagePreviews: [...(product.imagePreviews || []), ...arr.map((file) => URL.createObjectURL(file))],
    });
  };

  const removeImage = (idx: number) => {
    const files = [...product.imagesFiles];
    const previews = [...(product.imagePreviews || [])];
    const target = previews[idx] || "";

    if (target.startsWith("blob:")) {
      const fileIndex = previews.slice(0, idx + 1).filter((url) => url.startsWith("blob:")).length - 1;
      if (fileIndex >= 0) files.splice(fileIndex, 1);
    }

    previews.splice(idx, 1);
    update({ imagesFiles: files, imagePreviews: previews });
  };

  const reorderImages = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;

    const originalPreviews = product.imagePreviews || [];
    const previews = [...originalPreviews];
    const [movedPreview] = previews.splice(fromIndex, 1);
    if (!movedPreview) return;
    previews.splice(toIndex, 0, movedPreview);

    const filesByBlobUrl = new Map<string, File>();
    let fileIndex = 0;
    originalPreviews.forEach((url) => {
      if (!url.startsWith("blob:")) return;
      const file = product.imagesFiles[fileIndex];
      if (file) filesByBlobUrl.set(url, file);
      fileIndex += 1;
    });

    update({
      imagePreviews: previews,
      imagesFiles: previews
        .filter((url) => url.startsWith("blob:"))
        .map((url) => filesByBlobUrl.get(url))
        .filter((file): file is File => Boolean(file)),
    });
  };

  const onVideoChange = (file: File | null) => {
    if (file && !file.type.startsWith("video/")) return setMediaError(`${file.name} is not a valid video file.`);
    if (file && file.size > PRODUCT_VIDEO_MAX_BYTES) {
      return setMediaError(`${file.name} is ${formatBytes(file.size)}. Video limit is ${formatBytes(PRODUCT_VIDEO_MAX_BYTES)}.`);
    }
    setMediaError("");
    update({ videoFile: file, videoPreview: file ? URL.createObjectURL(file) : "" });
  };

  const images = product.imagePreviews || [];
  const selectedImagesSize = product.imagesFiles.reduce((total, file) => total + file.size, 0);
  const selectedUploadSize = selectedImagesSize + (product.videoFile?.size || 0);

  return (
    <section className="grid gap-5">
      <div className="overflow-hidden rounded-[4px] border border-black/10 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
        <div className="border-b border-black/10 bg-slate-50 px-4 py-4 sm:px-5">
          <h2 className="text-xl font-black tracking-[-0.03em] text-slate-950">Media, price and stock</h2>
          <p className="mt-1 max-w-xl text-sm font-medium leading-6 text-slate-500">
            Manage your cleaning combo with 1-10 product images, optional video, SKU, pricing and actual stock.
          </p>
        </div>

        {mediaError ? (
          <div className="border-b border-red-200 bg-red-50 px-4 py-3 sm:px-5">
            <div className="flex items-start gap-3 rounded-[4px] border border-red-200 bg-white px-3 py-3 text-sm font-bold text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{mediaError}</span>
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-4">
            <label className="grid gap-1.5">
              <span className="text-xs font-black text-slate-500">SKU</span>
              <input className="h-11 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-bold text-slate-950 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/5" placeholder="AR-CLEAN-COMBO" value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-black text-slate-500">MRP</span>
              <input className="h-11 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-bold text-slate-950 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/5" type="number" min="0" step="0.01" value={product.price} onChange={(e) => update({ price: e.target.value })} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-black text-slate-500">Selling price</span>
              <input className="h-11 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-bold text-slate-950 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/5" type="number" min="0" step="0.01" value={product.discountedPrice} onChange={(e) => update({ discountedPrice: e.target.value })} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-black text-slate-500">Stock</span>
              <input className="h-11 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-bold text-slate-950 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/5" type="number" min="0" value={product.stock} onChange={(e) => update({ stock: e.target.value })} />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.45fr_0.9fr]">
            <div className="overflow-hidden rounded-[4px] border border-black/10 bg-slate-50/70">
              <div className="border-b border-black/10 bg-white px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] bg-slate-950 text-white shadow-sm">
                      <ImagePlus size={18} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-950">Product images</h3>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">Drag to sort. Min 5, max 10. First image is cover.</p>
                    </div>
                  </div>
                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-black text-slate-800 transition hover:border-slate-950 hover:bg-slate-950 hover:text-white active:scale-[0.98]">
                    <UploadCloud size={16} strokeWidth={2.6} />
                    Add images
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onImagesChange(e.target.files)} />
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-slate-500">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">{images.length} total</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">{product.imagesFiles.length} new</span>
                  {selectedImagesSize ? <span className="rounded-full bg-slate-100 px-2.5 py-1">{formatBytes(selectedImagesSize)} images</span> : null}
                  {product.videoPreview ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-slate-800">Video added</span> : null}
                </div>
                {uploadProgress > 0 ? (
                  <div className="mt-3 rounded-[4px] border border-slate-200 bg-slate-50 p-2">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>Uploading media</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${uploadProgress}%` }} />
                    </div>
                    {selectedUploadSize ? <p className="mt-1 text-[11px] font-semibold text-slate-500">{formatBytes(selectedUploadSize)} selected</p> : null}
                  </div>
                ) : null}
              </div>

              <div className="grid max-h-[430px] grid-cols-2 gap-3 overflow-y-auto p-3 sm:grid-cols-3">
                {images.length === 0 ? (
                  <label className="col-span-full grid min-h-[180px] cursor-pointer place-items-center rounded-[4px] border border-dashed border-black/15 bg-white p-6 text-center transition hover:border-slate-950 hover:bg-slate-50">
                    <span>
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-700">
                        <UploadCloud size={22} strokeWidth={2.4} />
                      </span>
                      <span className="mt-3 block text-sm font-black text-slate-950">Upload product images</span>
                      <span className="mt-1 block text-xs font-semibold text-slate-500">Select 1-10 product images.</span>
                    </span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onImagesChange(e.target.files)} />
                  </label>
                ) : null}

                {images.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    draggable
                    onDragStart={() => setDraggedImage(index)}
                    onDragEnd={() => setDraggedImage(null)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (draggedImage === null) return;
                      reorderImages(draggedImage, index);
                      setDraggedImage(null);
                    }}
                    className="group relative cursor-grab overflow-hidden rounded-[4px] border border-black/10 bg-white shadow-sm transition hover:border-slate-950/40"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="preview" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-[10px] font-black text-white">{index === 0 ? "Cover" : `#${index + 1}`}</span>
                    <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-slate-950 opacity-0 shadow-sm transition group-hover:opacity-100">
                      <GripVertical size={14} strokeWidth={2.5} />
                    </span>
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-black/10 p-2 text-[11px] font-bold text-white opacity-0 transition duration-300 group-hover:opacity-100">
                      <button type="button" className="rounded-full bg-white/15 px-2 py-1" onClick={() => setPreview({ type: "image", src: url, label: `Product image ${index + 1}` })} aria-label="Open image preview">
                        <Maximize2 size={12} />
                      </button>
                      <button type="button" className="rounded-full bg-red-500/20 px-2 py-1 text-red-100" onClick={() => removeImage(index)} aria-label="Remove image">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-[4px] border border-black/10 bg-slate-50/70">
              <div className="border-b border-black/10 bg-white px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] bg-slate-950 text-white shadow-sm">
                      <Video size={18} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-950">Product video</h3>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">Optional. Shows after cover image.</p>
                    </div>
                  </div>
                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-black/10 bg-white px-3 text-sm font-black text-slate-800 transition hover:border-slate-950 hover:bg-slate-950 hover:text-white active:scale-[0.98]">
                    <UploadCloud size={16} strokeWidth={2.6} />
                    {product.videoPreview ? "Replace" : "Add video"}
                    <input type="file" accept="video/*" className="hidden" onChange={(e) => onVideoChange(e.target.files?.[0] || null)} />
                  </label>
                </div>
              </div>

              <div className="p-3">
                {product.videoPreview ? (
                  <div className="relative overflow-hidden rounded-[4px] border border-black/10 bg-black shadow-sm">
                    <video className="aspect-video w-full object-contain" controls src={product.videoPreview}>preview</video>
                    {product.videoFile ? (
                      <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-black text-slate-800 shadow">
                        {formatBytes(product.videoFile.size)}
                      </span>
                    ) : null}
                    <button type="button" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white text-red-600 shadow" onClick={() => update({ videoFile: null, videoPreview: "" })} aria-label="Remove product video">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : (
                  <label className="grid min-h-[190px] cursor-pointer place-items-center rounded-[4px] border border-dashed border-black/15 bg-white p-6 text-center transition hover:border-slate-950 hover:bg-slate-50">
                    <span>
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-700">
                        <Video size={22} strokeWidth={2.4} />
                      </span>
                      <span className="mt-3 block text-sm font-black text-slate-950">Add product video</span>
                      <span className="mt-1 block text-xs font-semibold text-slate-500">Optional video. Max {formatBytes(PRODUCT_VIDEO_MAX_BYTES)}.</span>
                    </span>
                    <input type="file" accept="video/*" className="hidden" onChange={(e) => onVideoChange(e.target.files?.[0] || null)} />
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {preview ? (
        <AdminModal label="Product media preview" onClose={() => setPreview(null)} busy={false} className="fixed inset-0 z-[1000] grid place-items-center bg-black/85 p-4">
          <div className="grid w-full max-w-5xl gap-3" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 text-white">
              <p className="truncate rounded-full bg-white/10 px-3 py-2 text-sm font-bold">{preview.label}</p>
              <button type="button" aria-label="Close full view" className="grid h-10 w-10 place-items-center rounded-full bg-white text-black" onClick={() => setPreview(null)}>
                <X size={18} strokeWidth={2.6} />
              </button>
            </div>
            {preview.type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.src} alt={preview.label} className="max-h-[82vh] w-full rounded-[4px] bg-black object-contain" />
            ) : (
              <video src={preview.src} controls autoPlay className="max-h-[82vh] w-full rounded-[4px] bg-black object-contain" />
            )}
          </div>
        </AdminModal>
      ) : null}
    </section>
  );
}
