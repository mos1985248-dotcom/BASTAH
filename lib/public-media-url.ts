// Public media links must not use executable, local-file or opaque URL schemes.
export function isPublicMediaUrl(value: string): boolean {
  if (value.length > 4096 || /[\x00-\x20\x7f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}
