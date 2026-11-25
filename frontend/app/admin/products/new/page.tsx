"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminPageHeader from "../../components/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../../components/AdminStates";
import { adminApi } from "../../lib/adminApi";
import ProductWizard from "../../upload-product/components/ProductWizard";

type ProductLimits = {
  maxProducts: number;
  currentProducts: number;
  limitReached: boolean;
};

export default function NewProductPage() {
  const router = useRouter();
  const [limits, setLimits] = useState<ProductLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLimits = () => {
    setLoading(true);
    setError("");
    adminApi
      .get<{ data: ProductLimits }>("/products/limits")
      .then((response) => setLimits(response.data))
      .catch((requestError) =>
        setError(requestError instanceof Error ? requestError.message : "Product limit failed"),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLimits();
  }, []);

  if (loading) return <AdminLoadingState label="Checking product upload limit..." />;
  if (error) return <AdminErrorState message={error} retry={loadLimits} />;
  if (limits?.limitReached) {
    return (
      <div className="grid gap-6">
        <AdminPageHeader
          title="Add product"
          description={`Maximum product upload limit reached (${limits.currentProducts}/${limits.maxProducts}).`}
        />
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm font-medium text-slate-600 shadow-sm">
          Delete an existing product or increase `MAX_PRODUCT_UPLOAD_LIMIT` in backend `.env` to add more products.
        </section>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        title="Add product"
        description="Create a catalog product through the existing validated step-wise workflow."
      />
      <ProductWizard
        onSaved={() => router.push("/admin/products")}
        onClose={() => router.push("/admin/products")}
      />
    </div>
  );
}
