import { join } from "node:path";
import sharp from "sharp";

export const generatedImageLabelAr = "صورة مولّدة";

// Stamp generated pixels, not just browser UI or metadata. The disclosure
// stays visible when the image is downloaded or re-encoded for a product.
export async function labelGeneratedImage(buffer: Buffer) {
  const source = sharp(buffer, { limitInputPixels: 4_194_304, failOn: "error" });
  const { width, height } = await source.metadata();
  if (!width || !height || width < 80 || height < 80) throw new Error("INVALID_IMAGE");
  const padding = Math.max(4, Math.round(width * 0.009));
  const fontSize = Math.max(8, Math.round(width * 0.021));
  const fontfile = join(process.cwd(), "public/fonts/IBMPlexSansArabic-Bold.ttf");
  const { data, info } = await sharp({ text: {
    text: `<span foreground="white">AI-generated · ${generatedImageLabelAr}</span>`,
    font: `IBM Plex Sans Arabic Bold ${fontSize}`,
    fontfile, rgba: true, dpi: 72,
    width: width - padding * 4, align: "center",
  } }).png().toBuffer({ resolveWithObject: true });
  const badgeWidth = info.width + padding * 2;
  const badgeHeight = info.height + padding * 2;
  const badge = await sharp({ create: {
    width: badgeWidth, height: badgeHeight, channels: 4,
    background: { r: 20, g: 20, b: 20, alpha: 0.92 },
  } }).composite([{ input: data, top: padding, left: padding }]).png().toBuffer();
  for (const quality of [88, 78, 62]) {
    const output = await source.clone().composite([{
      input: badge, left: width - badgeWidth - padding, top: height - badgeHeight - padding,
    }]).webp({ quality }).toBuffer();
    if (output.length <= 2_097_152) return output;
  }
  throw new Error("LARGE_IMAGE");
}
