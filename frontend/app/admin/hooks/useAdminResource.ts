"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminApi, AdminApiError } from "../lib/adminApi";

// Display a recent snapshot immediately; always revalidate with the server.
export function useAdminResource<T>(path: string, { keepPreviousData = false }: { keepPreviousData?: boolean } = {}) {
  const [resource, setResource] = useState<{ path: string; data?: T }>(() => ({ path, data: adminApi.peek<T>(path) }));
  const [refreshing, setRefreshing] = useState(false), [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const data = resource.path === path ? resource.data : (adminApi.peek<T>(path) ?? (keepPreviousData ? resource.data : undefined));
  const load = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController(); active.current = controller;
    setRefreshing(true); setError("");
    try {
      const response = await adminApi.get<T>(path, { signal: controller.signal });
      if (!controller.signal.aborted) setResource({ path, data: response });
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof AdminApiError && [401, 403].includes(error.status)) setResource({ path });
        setError(error instanceof Error ? error.message : "Unable to load this page.");
      }
    } finally { if (!controller.signal.aborted) setRefreshing(false); }
  }, [path]);
  useEffect(() => { void load(); return () => active.current?.abort(); }, [load]);
  return { data, refreshing, loading: !data, error, refresh: load };
}
