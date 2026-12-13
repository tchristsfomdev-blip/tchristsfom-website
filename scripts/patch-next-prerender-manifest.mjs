// Works around a Next.js 16 dev-server race: when several routes resolve their
// static params at once, each one does read -> modify -> writeFile on
// .next/dev/prerender-manifest.json in parallel. Overlapping writes leave a
// stale tail on the file ("Unexpected non-whitespace character after JSON"),
// and from then on every page returns 500 until the file is deleted.
//
// This patch serializes those updates and writes the file atomically
// (temp file + rename). It is idempotent and runs from "postinstall".
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const MARKER = "/* tchrists: serialized prerender manifest write */";

const require = createRequire(import.meta.url);
let target;
try {
  target = join(
    dirname(require.resolve("next/package.json")),
    "dist/server/dev/next-dev-server.js",
  );
} catch {
  console.warn("[patch-next] next is not installed; skipping");
  process.exit(0);
}
if (!existsSync(target)) {
  console.warn(`[patch-next] ${target} not found; skipping`);
  process.exit(0);
}

const src = readFileSync(target, "utf8");
if (src.includes(MARKER)) process.exit(0);

const start =
  "const rawExistingManifest = await _fs.default.promises.readFile((0, _path.join)(this.distDir, _constants1.PRERENDER_MANIFEST), 'utf8');";
const write =
  "await _fs.default.promises.writeFile((0, _path.join)(this.distDir, _constants1.PRERENDER_MANIFEST), updatedManifest);";
const end = `${write}\n                }`;

const s = src.indexOf(start);
const e = src.indexOf(end, s);
if (s === -1 || e === -1 || src.indexOf(start, s + 1) !== -1) {
  console.warn(
    "[patch-next] Next.js internals changed; prerender-manifest patch not applied. " +
      "If dev pages fail with a JSON.parse error, delete .next/dev/prerender-manifest.json.",
  );
  process.exit(0);
}

const body = src
  .slice(s, e + end.length)
  .replace(
    write,
    "const __manifestPath = (0, _path.join)(this.distDir, _constants1.PRERENDER_MANIFEST);\n" +
      "                    const __tmpPath = `${__manifestPath}.${process.pid}.${Date.now()}.tmp`;\n" +
      "                    await _fs.default.promises.writeFile(__tmpPath, updatedManifest);\n" +
      "                    await _fs.default.promises.rename(__tmpPath, __manifestPath);",
  );

const wrapped =
  `${MARKER}\n` +
  "                const __updateManifest = async ()=>{\n" +
  `                ${body}\n` +
  "                };\n" +
  "                const __manifestTask = (this.__prerenderManifestLock || Promise.resolve()).then(__updateManifest, __updateManifest);\n" +
  "                this.__prerenderManifestLock = __manifestTask.catch(()=>{});\n" +
  "                await __manifestTask;";

writeFileSync(target, src.slice(0, s) + wrapped + src.slice(e + end.length));
console.log("[patch-next] patched prerender-manifest writes in next-dev-server.js");
