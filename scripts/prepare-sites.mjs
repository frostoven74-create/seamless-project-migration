// Package the Cloudflare Workers build for Freebuff Sites.
//
// `vite build` (via @cloudflare/vite-plugin) already produces a deployable Worker plus client
// assets, but it writes them to dist/ with source maps and a generated wrangler config that only
// Wrangler itself understands. Freebuff Sites takes a deployment manifest instead, so this script
// copies just the deployable files into sites-out/ and writes sites-out/manifest.json.
//
//   npm run sites:build     # vite build, then this script
//
// Then publish sites-out/manifest.json with the Sites tool. Keep this output out of version
// control: it is build output, not source.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
const out = join(root, "sites-out");
const workerSource = join(dist, "server");
const assetsSource = join(dist, "client");

const slash = (path) => path.split(sep).join("/");

/** Files Sites should never receive: maps, dotfiles, Wrangler configs. */
const excluded = (name) =>
  name.endsWith(".map") || name.startsWith(".") || name === "wrangler.json";

async function collect(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (excluded(entry.name)) continue;
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(path, name)));
    else if (entry.isFile()) files.push({ path, name });
  }
  return files;
}

await rm(out, { recursive: true, force: true });

const workerFiles = await collect(workerSource);
if (!workerFiles.some((file) => file.name === "index.js")) {
  throw new Error("dist/server/index.js is missing — run `npm run build` first.");
}

for (const file of workerFiles) {
  const target = join(out, "worker", file.name);
  await mkdir(dirname(target), { recursive: true });
  // The trailing sourceMappingURL comment would point at a file we deliberately do not upload.
  const source = await readFile(file.path, "utf8");
  await writeFile(target, source.replace(/\n\/\/# sourceMappingURL=.*\s*$/, "\n"));
}

await cp(assetsSource, join(out, "assets"), {
  recursive: true,
  filter: (source) => !excluded(source.slice(source.lastIndexOf(sep) + 1)),
});

const manifest = {
  entrypoint: "index.js",
  compatibilityDate: "2026-11-24",
  compatibilityFlags: ["nodejs_compat"],
  modules: workerFiles
    .map((file) => ({ name: file.name, type: "esm", path: `worker/${file.name}` }))
    .sort((a, b) => (a.name === "index.js" ? -1 : b.name === "index.js" ? 1 : a.name.localeCompare(b.name))),
  assetsDirectory: "assets",
};

await writeFile(join(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const files = await collect(out);
let bytes = 0;
for (const file of files) bytes += (await readFile(file.path)).byteLength;
console.log(
  `sites-out/manifest.json: ${manifest.modules.length} Worker modules, ${files.length} files, ${(bytes / 1024 / 1024).toFixed(2)} MiB`,
);
console.log(slash(relative(root, join(out, "manifest.json"))));
