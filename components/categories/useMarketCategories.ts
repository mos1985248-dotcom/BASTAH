"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";

export type MarketCategory = { id: string; slug: string; nameAr: string; nameEn?: string | null; image: string | null };
export function useMarketCategories() {
  const [categories, setCategories] = useState<MarketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    void api.get<{ categories: MarketCategory[] }>("/api/categories")
      .then(data => setCategories(data.categories))
      .catch(() => setError("تعذّر تحميل فئات السوق"))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { categories, loading, error, reload };
}
