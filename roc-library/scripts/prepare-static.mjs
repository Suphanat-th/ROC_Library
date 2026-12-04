// Prepares a Cloudflare build: compresses the 3D maps' files, models and .bmp pictures and removes everything that needs a Next.js server (the /api routes,
// the dev-only tools and the unused VIP search) and leaves `.static-export`, which makes
// next.config.ts export the site as static files. The /api routes are served by `worker/` instead.
//
// It deletes source folders, so it refuses to run unless it is on a build machine
// (CI, WORKERS_CI, CF_PAGES or STATIC_BUILD is set) or given --force. After a local --force run,
// restore with: git restore src && git clean -fd src && del .static-export, and delete the .gz files under
// public/assets/map and public/assets/sprite_data.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const onBuildMachine = ["CI", "WORKERS_CI", "CF_PAGES", "STATIC_BUILD"].some((name) => process.env[name]);
if (!onBuildMachine && !process.argv.includes("--force")) {
  console.error("prepare-static: this deletes source folders. Run it only on a build machine, or pass --force.");
  process.exit(1);
}

const root = process.cwd();
const removed = [
  "src/app/api",
  "src/app/dev",
  "src/app/vip-search",
  "src/app/random-scroll/facebook",
];

for (const dir of removed) {
  const target = path.join(root, dir);
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true });
    console.log(`prepare-static: removed ${dir}`);
  }
}

// Cloudflare sends the 3D maps' files, models and .bmp pictures as they are (about 10 MB for one map's files alone), so a
// compressed copy is put beside each; the 3D map viewer asks for that one and opens it in the browser
// (src/utils/mapFile.ts). The originals stay for browsers that cannot.
const compressed = [
  ["public/assets/map", /\.(gnd|gat|rsw)$/i],
  ["public/assets/sprite_data/model", /\.rsm$/i],
  ["public/assets/sprite_data/texture", /\.bmp$/i],
];
for (const [folder, kinds] of compressed) {
  const target = path.join(root, folder);
  let packed = 0;
  for (const name of existsSync(target) ? readdirSync(target, { recursive: true }) : []) {
    if (!kinds.test(name)) continue;
    writeFileSync(path.join(target, `${name}.gz`), gzipSync(readFileSync(path.join(target, name)), { level: 9 }));
    packed++;
  }
  console.log(`prepare-static: compressed ${packed} files in ${folder}`);
}

writeFileSync(path.join(root, ".static-export"), "static export for Cloudflare\n");
console.log("prepare-static: .static-export written");
