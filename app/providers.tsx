// app/providers.tsx
"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { api, ApiError } from "@/lib/api-client";
import { mergeGuestCart } from "@/lib/guest-cart";
import { getSupabaseBrowserClient, isBrowserAuthConfigured } from "@/lib/supabase-browser";

interface CurrentUser {
  id: string;
  name: string;
  email: string | null;
  avatar: string | null;
  role: "BUYER" | "SELLER" | "ADMIN" | "SUPER_ADMIN";
  isVerified: boolean;
  store: { id: string; slug: string; status: string } | null;
}

interface UserContextValue {
  user: CurrentUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  error: string | null;
}

const UserContext = createContext<UserContextValue>({
  user: null,
  loading: true,
  error: null,
  refresh: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const generation = useRef(0);

  const cartMerge = useRef<{ userId: string; task: Promise<void> } | null>(null);
  const refresh = useCallback((): Promise<void> => {
    if (!isBrowserAuthConfigured()) {
      setUser(null);
      setLoading(false);
      return Promise.resolve();
    }
    if (inFlight.current) return inFlight.current;
    const version = generation.current;
    const task = (async () => {
    try {
      const { user } = await api.get<{ user: CurrentUser }>("/api/auth/me");
      if (generation.current !== version) return;
      if (user?.role === "BUYER") {
        if (cartMerge.current?.userId !== user.id) {
          const task = mergeGuestCart(user.id).catch(() => {}).finally(() => {
            if (cartMerge.current?.task === task) cartMerge.current = null;
          });
          cartMerge.current = { userId: user.id, task };
        }
        await cartMerge.current.task;
      }
      if (generation.current === version) { setUser(user); setError(null); }
    } catch (err) {
      if (generation.current !== version) return;
      if (err instanceof ApiError && err.status === 401) { setUser(null); setError(null); }
      else { console.error("[UserProvider]", err); setError("تعذّر التحقق من الجلسة مؤقتًا."); }
    } finally {
      if (generation.current === version) setLoading(false);
    }
    })();
    inFlight.current = task;
    void task.finally(() => { if (inFlight.current === task) inFlight.current = null; });
    return task;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // ⚠️ إصلاح خلل تسجيل خروج معروف: أزرار الخروج (Navbar/AccountSidebar/
  // AdminSidebar) تستدعي supabase.auth.signOut() ثم router.push + refresh()،
  // لكن router.refresh() من Next.js يعيد تحميل بيانات Server Components فقط
  // ولا يُعيد تشغيل حالة هذا الـContext (client state)، فتبقى القائمة
  // الجانبية/اسم المستخدم ظاهرة كأن الدخول لا يزال قائماً حتى يُحدَّث
  // المتصفح يدوياً. الاشتراك هنا في onAuthStateChange نقطة مركزية واحدة
  // تُصلح كل أزرار الدخول/الخروج الحالية والمستقبلية دون تعديل كل واحد منها.
  useEffect(() => {
    if (!isBrowserAuthConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastSessionUser: string | undefined;
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user?.id;
      if (event === "INITIAL_SESSION") { lastSessionUser = sessionUser; return; }
      if (event === "SIGNED_OUT") {
        generation.current++; inFlight.current = null; lastSessionUser = undefined;
        if (timer) clearTimeout(timer);
        setUser(null); setError(null); setLoading(false); return;
      }
      if (event === "TOKEN_REFRESHED" || (event === "SIGNED_IN" && sessionUser === lastSessionUser)) return;
      if (sessionUser !== lastSessionUser) {
        generation.current++; inFlight.current = null; setUser(null); setLoading(true);
      }
      lastSessionUser = sessionUser;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void refresh(); }, 0);
    });
    return () => { if (timer) clearTimeout(timer); subscription.subscription.unsubscribe(); };
  }, [refresh]);

  return <UserContext.Provider value={{ user, loading, refresh, error }}>{children}</UserContext.Provider>;
}

export function useCurrentUser() {
  return useContext(UserContext);
}
