// Encodes the SkyHaze trailer for the web using ffmpeg-static (ffmpeg is not on PATH).
// usage: npm run encode:trailer -- [path/to/source.mp4]
// Outputs to public/media/: trailer.mp4 (H.264 + AAC, faststart), trailer.webm (VP9 + Opus),
// trailer-preview.mp4 (muted 12 s loop for the section) and trailer-poster.jpg.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import ffmpeg from "ffmpeg-static";

const src = resolve(process.argv[2] ?? "../EUTOPIA trailer v4.mp4");
const out = resolve("public/media");
if (!existsSync(src)) {
  console.error(`Source not found: ${src}`);
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const PREVIEW_FROM = "24"; // seconds: laptop + dashboards
const PREVIEW_LEN = "12";
const POSTER_AT = "54"; // laptop + phone, "...and your mood"

const jobs = [
  ["trailer-poster.jpg", ["-ss", POSTER_AT, "-i", src, "-frames:v", "1", "-vf", "scale=1920:-2", "-q:v", "3"]],
  [
    "trailer-preview.mp4",
    ["-ss", PREVIEW_FROM, "-t", PREVIEW_LEN, "-i", src, "-an", "-vf", "scale=1280:-2", "-c:v", "libx264", "-preset", "slow", "-crf", "27",
      "-pix_fmt", "yuv420p", "-movflags", "+faststart"],
  ],
  [
    "trailer.mp4",
    ["-i", src, "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  ],
  [
    "trailer.webm",
    ["-i", src, "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "4",
      "-c:a", "libopus", "-b:a", "112k"],
  ],
];

for (const [name, args] of jobs) {
  const dest = resolve(out, name);
  console.log(`→ ${name}`);
  const r = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args, dest], { stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`ffmpeg failed for ${name}`);
    process.exit(r.status ?? 1);
  }
  console.log(`  ${(statSync(dest).size / 1e6).toFixed(1)} MB`);
}
