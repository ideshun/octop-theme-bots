import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const themeRoot = path.resolve(__dirname, "..");
const manifestPath = path.join(themeRoot, "theme.json");

const MAX_ZIP_BYTES = 100 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 5000;
const MAX_UNCOMPRESSED_BYTES = 250 * 1024 * 1024;
const MAX_PREVIEW_BYTES = 8 * 1024 * 1024;
const FORBIDDEN_SW_RE = /(^|\/)(sw\.js|notify-sw\.js|workbox-[^/]+\.js)(\.(br|gz))?$/i;

function walkNoSymlinks(dir, rootDir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === ".DS_Store") continue;
    const full = path.join(dir, name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlink rejected in theme ZIP: ${full}`);
    }
    if (stat.isDirectory()) {
      walkNoSymlinks(full, rootDir, out);
    } else if (stat.isFile()) {
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");
      out.push({ full, rel, size: stat.size });
    }
  }
}

async function main() {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing theme.json at ${manifestPath}`);
  }
  const manifestStat = fs.lstatSync(manifestPath);
  if (manifestStat.isSymbolicLink()) {
    throw new Error("theme.json must not be a symlink");
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const themeId = String(manifest.id || "").trim();
  const version = String(manifest.version || "").trim();
  const entry = String(manifest.entry || "dist").trim();
  const preview = String(manifest.preview || "").trim();

  if (!themeId || themeId === "default") {
    throw new Error(`Invalid theme id: ${themeId}`);
  }
  if (!version) {
    throw new Error("theme.json version is required");
  }
  if (path.isAbsolute(entry) || entry.split(/[\\/]/).includes("..")) {
    throw new Error(`Invalid entry path in theme.json: ${entry}`);
  }

  const distDir = path.resolve(themeRoot, entry);
  const indexHtml = path.join(distDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    throw new Error(`Missing ${indexHtml}. Run "pnpm build" first.`);
  }

  const files = [
    { full: manifestPath, rel: "theme.json", size: manifestStat.size },
  ];

  if (preview) {
    if (path.isAbsolute(preview) || preview.split(/[\\/]/).includes("..")) {
      throw new Error(`Invalid preview path in theme.json: ${preview}`);
    }
    const previewPath = path.resolve(themeRoot, preview);
    if (!fs.existsSync(previewPath)) {
      throw new Error(`Missing preview file: ${previewPath}`);
    }
    const previewStat = fs.lstatSync(previewPath);
    if (previewStat.isSymbolicLink()) {
      throw new Error(`Preview file must not be a symlink: ${previewPath}`);
    }
    if (previewStat.size > MAX_PREVIEW_BYTES) {
      throw new Error(`Preview exceeds 8 MB limit: ${previewStat.size} bytes`);
    }
    files.push({
      full: previewPath,
      rel: preview.replace(/\\/g, "/"),
      size: previewStat.size,
    });
  }

  walkNoSymlinks(distDir, themeRoot, files);

  const forbidden = files.filter((f) => FORBIDDEN_SW_RE.test(f.rel));
  if (forbidden.length > 0) {
    throw new Error(
      `Forbidden Service Worker files found: ${forbidden.map((f) => f.rel).join(", ")}`,
    );
  }

  if (files.length >= MAX_ZIP_ENTRIES) {
    throw new Error(
      `Entry count (${files.length}) must be < ${MAX_ZIP_ENTRIES}`,
    );
  }

  const uncompressedBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (uncompressedBytes >= MAX_UNCOMPRESSED_BYTES) {
    throw new Error(
      `Uncompressed size (${(uncompressedBytes / (1024 * 1024)).toFixed(2)} MB) must be < 250 MB`,
    );
  }

  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.rel, fs.readFileSync(file.full));
  }

  const zipBuffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  if (zipBuffer.length >= MAX_ZIP_BYTES) {
    throw new Error(
      `Compressed ZIP size (${(zipBuffer.length / (1024 * 1024)).toFixed(2)} MB) must be < 100 MB`,
    );
  }

  const outZip = path.join(themeRoot, `${themeId}-${version}.zip`);
  fs.writeFileSync(outZip, zipBuffer);

  // Read back and verify root contains theme.json and zero sw.js entries.
  const verifyZip = await JSZip.loadAsync(zipBuffer);
  const entryNames = Object.keys(verifyZip.files).filter(
    (name) => !verifyZip.files[name].dir,
  );
  if (!entryNames.includes("theme.json")) {
    throw new Error("Verification failed: theme.json missing at ZIP root");
  }
  const verifySw = entryNames.filter((name) => FORBIDDEN_SW_RE.test(name));
  if (verifySw.length > 0) {
    throw new Error(`Verification failed: SW entries found: ${verifySw.join(", ")}`);
  }

  const compressedMb = (zipBuffer.length / (1024 * 1024)).toFixed(2);
  const uncompressedMb = (uncompressedBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `[pack:zip] Created ${outZip}\n` +
      `  entries:      ${entryNames.length} (< ${MAX_ZIP_ENTRIES})\n` +
      `  compressed:   ${compressedMb} MB (< 100 MB)\n` +
      `  uncompressed: ${uncompressedMb} MB (< 250 MB)\n` +
      `  root manifest: theme.json verified\n` +
      `  symlinks:     0\n` +
      `  sw.js files:  0`,
  );
}

main().catch((err) => {
  console.error("[pack:zip] ERROR:", err);
  process.exit(1);
});
