export function shareImageSource(value: string | null | undefined, storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL):
  { path: string } | { url: URL } | null {
  if (!value || value.length > 2048 || /[\\\x00-\x20\x7f]/.test(value)) return null;
  if (/^\/(?:images\/blog|demo-stalls)\/(?:[a-z0-9_-]+\/)*[a-z0-9_\-.]+\.(?:jpe?g|webp|png)$/i.test(value)) {
    return { path: value.slice(1) };
  }
  try {
    const url = new URL(value);
    const storage = new URL(storageOrigin ?? "");
    if (url.protocol === "https:" && storage.hostname.endsWith(".supabase.co") &&
        url.origin === storage.origin && !url.username && !url.password && !url.search && !url.hash &&
        /^\/storage\/v1\/object\/public\/basita-media\/(?:products|stores)\//.test(url.pathname) &&
        /\.(jpe?g|webp|png)$/i.test(url.pathname)) return { url };
  } catch { /* Only local image files and this project's public bucket are supported. */ }
  return null;
}

export function qualifiedShareImage(kind: "stall" | "product" | "article", id: string, images: (string | undefined | null)[]): string | undefined {
  return images.some((image) => !!shareImageSource(image))
    ? `/api/share-image/${kind}/${encodeURIComponent(id)}` : undefined;
}
