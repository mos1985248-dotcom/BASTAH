// Use Next's optimizer for known site assets and stored catalog photos, without
// widening its allowlist to accommodate older merchant-hosted external images.
export function canOptimizePublicImage(src: string): boolean {
  const local = /^\/(?:demo-stalls|images)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:png|jpe?g|webp|avif)$/i.test(src);
  const storage = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/basita-media\/(?:stores|products)\//i.test(src);
  return local || storage;
}
