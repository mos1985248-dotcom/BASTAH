import sharp from "sharp";
import { fileURLToPath } from "node:url";
const input = fileURLToPath(new URL("../public/images/bastah-heritage-premium-poster.webp", import.meta.url));
const output = fileURLToPath(new URL("../public/images/bastah-share.jpg", import.meta.url));
await sharp(input).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 84, mozjpeg: true }).toFile(output);
const { width, height } = await sharp(output).metadata();
if (width !== 1200 || height !== 630) throw new Error("Invalid share image dimensions");
