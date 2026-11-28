"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminApi } from "../lib/adminApi";
import type { PaginatedResponse, Pagination } from "../types/admin";
type Filters = Record<string, string | number | undefined>;
export function useAdminList<T>(endpoint: string, initialFilters: Filters = {}) {
  const [initial] = useState(() => { const params=new URLSearchParams(); Object.entries({...initialFilters,page:1,limit:20}).forEach(([key,value])=>{if(value!==undefined&&String(value)!=="")params.set(key,String(value));});return adminApi.peek<PaginatedResponse<T>>(endpoint+"?"+params.toString()); });
  const [items, setItems] = useState<T[]>(initial?.data || []);
  const [pagination, setPagination] = useState<Pagination>(initial?.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [search, setSearch] = useState(String(initialFilters.q || ""));
  const [loading, setLoading] = useState(!initial), [refreshing, setRefreshing] = useState(false), [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const initialized = useRef(!!initial);
  useEffect(() => { const timeout = setTimeout(() => setSearch(String(filters.q || "")), 250); return () => clearTimeout(timeout); }, [filters.q]);
  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries({ ...filters, q: search, page: pagination.page, limit: pagination.limit }).forEach(([key, value]) => { if (value !== undefined && String(value) !== "") params.set(key, String(value)); });
    return params.toString();
  }, [filters, search, pagination.page, pagination.limit]);
  const load = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController(); active.current = controller;
    setLoading(!initialized.current); setRefreshing(true); setError("");
    try {
      const response = await adminApi.get<PaginatedResponse<T>>(endpoint + "?" + query, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const lastPage = Math.max(1, response.pagination.totalPages);
      if (response.pagination.page > lastPage) { setPagination(current => ({ ...current, page: lastPage })); return; }
      setItems(response.data); setPagination(response.pagination); initialized.current = true;
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError instanceof Error ? requestError.message : "Unable to load data");
    } finally { if (!controller.signal.aborted) { setLoading(false); setRefreshing(false); } }
  }, [endpoint, query]);
  useEffect(() => { void load(); return () => active.current?.abort(); }, [load]);
  const updateFilters = (next: Filters) => { setFilters(current => ({ ...current, ...next })); setPagination(current => ({ ...current, page: 1 })); };
  return { items, setItems, pagination, filters, loading, refreshing, error, refresh: load, updateFilters,
    resetFilters: () => { setFilters(initialFilters); setSearch(String(initialFilters.q || "")); setPagination(current => ({ ...current, page: 1 })); },
    setPage: (page: number) => setPagination(current => ({ ...current, page: Math.max(1, Math.min(page, Math.max(1, current.totalPages))) })),
    setLimit: (limit: number) => setPagination(current => ({ ...current, page: 1, limit })) };
}
