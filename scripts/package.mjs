// Usage: node scripts/package.mjs <folder-of-licensed-mp4s> [ffmpeg executable]
import { readdirSync, mkdirSync, existsSync } from "node:fs";
import { resolve, basename } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const [, , input, ffmpeg = "ffmpeg"] = process.argv;
if (!input) throw new Error("Provide the directory containing licensed MP4s.");
const ids = new Set(["sintel","spring","pepper3","pepper4","cam2","cam3","charge","coffee","hero","wing"]);
for (const name of readdirSync(input)) {
  const id = basename(name, ".mp4");
  if (!ids.has(id) || name !== id + ".mp4") continue;
  const cwd = fileURLToPath(new URL("../site/media/" + id + "/", import.meta.url));
  mkdirSync(cwd, {recursive: true});
  if (existsSync(resolve(cwd, "index.m3u8"))) continue;
  const result = spawnSync(ffmpeg, ["-nostdin","-loglevel","error","-xerror","-i",resolve(input,name),
    "-map","0:v:0","-map","0:a:0","-map_metadata","-1","-c","copy","-f","hls","-hls_time","10",
    "-hls_segment_type","fmp4","-hls_flags","independent_segments","-hls_playlist_type","vod",
    "-hls_segment_filename","%03d.m4s","index.m3u8"], {cwd,stdio:"inherit"});
  if (result.status !== 0) throw result.error || new Error("FFmpeg failed for " + name);
  console.log("Packaged", id);
}
