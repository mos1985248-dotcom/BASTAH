// hooks/useStoreFollow.ts
// يغلّف POST /api/stores/[slug]/follow (موجود أصلاً) — منطق واحد بدل
// تكراره بكل مكان يعرض زر "متابعة" لمتجر (Hero المتجر، بطاقة المتجر
// بصفحة المنتج).
"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { useCurrentUser } from "@/app/providers";

export function useStoreFollow(slug: string, initialFollowing: boolean, initialFollowers: number, redirectPath: string, english = false) {
  const { user } = useCurrentUser();
  const [following, setFollowing] = useState(initialFollowing);
  const [followers, setFollowers] = useState(initialFollowers);
  const [busy, setBusy] = useState(false);

  const revision = useRef(0);
  const userId = user?.id;
  useEffect(() => {
    if (!english) return;
    let active = true;
    if (!userId) {
      setFollowing(initialFollowing);
      setFollowers(initialFollowers);
      return;
    }
    const version = revision.current;
    api.get<{ store: { isFollowing?: boolean; totalFollowers: number } }>(`/api/stores/${encodeURIComponent(slug)}`)
      .then(({ store }) => {
        if (active && version === revision.current) {
          setFollowing(Boolean(store.isFollowing));
          setFollowers(store.totalFollowers);
        }
      }).catch(() => {});
    return () => { active = false; };
  }, [english, userId, slug, initialFollowing, initialFollowers]);

  const toggle = async () => {
    if (!user) {
      window.location.href = `${english ? "/en" : ""}/login?redirect=${encodeURIComponent(redirectPath)}`;
      return;
    }
    if (busy) return;
    revision.current += 1;
    setBusy(true);
    const prevFollowing = following;
    const prevFollowers = followers;
    setFollowing(!prevFollowing);
    setFollowers(prevFollowing ? Math.max(0, prevFollowers - 1) : prevFollowers + 1);
    try {
      const res = await api.post<{ following: boolean; totalFollowers: number }>(`/api/stores/${encodeURIComponent(slug)}/follow`, {});
      setFollowing(res.following);
      setFollowers(res.totalFollowers);
    } catch {
      setFollowing(prevFollowing);
      setFollowers(prevFollowers);
    } finally {
      setBusy(false);
    }
  };

  return { following, followers, busy, toggle };
}
