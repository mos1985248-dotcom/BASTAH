// These exact bundled assets contain an embedded C2PA creation assertion:
// "Created by Google Generative AI" and "trainedAlgorithmicMedia".
// An unknown image is intentionally left unlabelled.
const GENERATED_STORY_IMAGES = new Set(
  [
    "closing", "experience", "global-reach", "heritage", "hero", "intro",
    "part-1", "part-2", "people", "store-life", "tech",
  ].map(asset => `/images/story/story-${asset}.jpg.jpg`),
);

GENERATED_STORY_IMAGES.add("/images/story/story-more-than-product.jpg");

export function isGeneratedStoryImage(src: string) {
  return GENERATED_STORY_IMAGES.has(src);
}
