"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

export interface AppNotification {
  id: string;
  type: string;
  titleAr: string;
  titleEn?: string | null;
  bodyAr: string;
  bodyEn?: string | null;
  action?: { href: string; label: string } | null;
  isRead: boolean;
  createdAt: string;
}

export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [writeError, setWriteError] = useState(false);
  const request = useRef<AbortController | null>(null);

  const refetch = useCallback(async () => {
    if (!userId) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const res = await fetch("/api/notifications?limit=30", { signal: controller.signal, cache: "no-store" });
      if (!res.ok) throw new Error("Notifications unavailable");
      const data = await res.json();
      if (!controller.signal.aborted) {
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
        setError(false);
      }
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refetch();
    return () => request.current?.abort();
  }, [refetch]);

  useEffect(() => {
    if (!userId || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    const supabase = getSupabaseBrowserClient();
    // Use the authenticated API for canonical payloads and counts rather than trusting realtime row casing.
    const channel = supabase.channel(`notifications:${userId}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `userId=eq.${userId}` }, () => { void refetch(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [refetch, userId]);

  const markRead = useCallback(async (ids?: string[]) => {
    try {
      setWriteError(false);
      const res = await fetch("/api/notifications/mark-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : {}),
      });
      if (!res.ok) throw new Error("Notification read state not saved");
      await refetch();
    } catch {
      setWriteError(true);
    }
  }, [refetch]);

  return { notifications, unreadCount, loading, error, writeError, markRead, refetch };
}
