// Only trusted video providers are embedded; arbitrary HTTPS URLs stay external links.
export type StoreVideo = { kind: "embed" | "file" | "link"; href: string; src: string };
export function resolveStoreVideo(value?: string | null): StoreVideo | null {
  if (!value?.trim()) return null;
  let url: URL;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);
  let id: string | undefined | null;
  if (host === "youtu.be") id = segments[0];
  if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"].includes(host)) {
    id = ["embed", "shorts", "live"].includes(segments[0]) ? segments[1] : url.searchParams.get("v");
  }
  if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) return {kind:"embed",href:url.href,src:`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`};
  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    const vid = host === "player.vimeo.com" && segments[0] === "video" ? segments[1] : segments[0];
    if (vid && /^\d+$/.test(vid)) {
      const params = new URLSearchParams({autoplay:"1",dnt:"1"});
      const hash = url.searchParams.get("h") || (host !== "player.vimeo.com" ? segments[1] : "");
      if (hash && /^[a-zA-Z0-9]+$/.test(hash)) params.set("h",hash);
      return {kind:"embed",href:url.href,src:`https://player.vimeo.com/video/${vid}?${params}`};
    }
  }
  if (/\.(mp4|webm|ogg|ogv)$/i.test(url.pathname)) return {kind:"file",href:url.href,src:url.href};
  return {kind:"link",href:url.href,src:url.href};
}
