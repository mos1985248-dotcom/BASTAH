import { createHash } from "node:crypto";
import { readFile, readdir, rename, writeFile } from "node:fs/promises";

// Keep deployment independent of FFmpeg or a remote video host.
const videos = [
  {
    directory: "heritage-hero",
    filename: "bastah-heritage-readex-logo.mp4",
    checksum: "c696a11a153c261e8e3c2b6d0bde53361f398f330ca5281d6d7125c8e2a655fa",
  },
  {
    directory: "heritage-hero-en",
    filename: "bastah-heritage-en.mp4",
    checksum: "5b534d66d3fc37c818bf7292c6563e1f83e4cd6f291c17592894f610c4bd56ce",
  },
  {
    directory: "heritage-hero-ar-webm",
    filename: "bastah-heritage-ar.webm",
    checksum: "d16179cfbb3663180595553aba4906508fbb26ed757694268d29edc4853c6d7e",
  },
  {
    directory: "heritage-hero-en-webm",
    filename: "bastah-heritage-en.webm",
    checksum: "8bf443a2343e270d1330ed5f50e725c6def3b1506dec1f6035816a7a1e2115b3",
  },
];

await Promise.all(videos.map(async ({ directory, filename, checksum }) => {
  const parts = new URL(`../assets/${directory}/`, import.meta.url);
  const target = new URL(`../public/videos/${filename}`, import.meta.url);
  const temporary = new URL(`${target.href}.tmp`);
  const names = (await readdir(parts)).filter((name) => /^part-\d{2}$/.test(name)).sort();
  const video = Buffer.concat(await Promise.all(names.map((name) => readFile(new URL(name, parts)))));
  if (createHash("sha256").update(video).digest("hex") !== checksum) {
    throw new Error(`The heritage hero video parts are missing or damaged: ${filename}`);
  }
  await writeFile(temporary, video);
  await rename(temporary, target);
}));
