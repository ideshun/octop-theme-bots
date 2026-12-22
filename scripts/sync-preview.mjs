import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const themeRoot = path.resolve(__dirname, "..");
const manifestPath = path.join(themeRoot, "theme.json");

const FORBIDDEN_SW_RE = /(^|\/)(sw\.js|notify-sw\.js|workbox-[^/]+\.js)(\.(br|gz))?$/i;

function walkNoSymlinks(dir, rootDir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlink not allowed in theme artifacts: ${full}`);
    }
    if (stat.isDirectory()) {
      walkNoSymlinks(full, rootDir, out);
    } else if (stat.isFile()) {
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");
      out.push({ full, rel, size: stat.size });
    }
  }
}

function main() {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing theme.json at ${manifestPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const themeId = String(manifest.id || "").trim();
  const entry = String(manifest.entry || "dist").trim();
  const preview = String(manifest.preview || "").trim();

  if (!themeId || themeId === "default") {
    throw new Error(`Invalid theme id in theme.json: ${themeId}`);
  }

  const distDir = path.resolve(themeRoot, entry);
  const indexHtml = path.join(distDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    throw new Error(`Missing build output: ${indexHtml}. Run "pnpm build" first.`);
  }

  const distFiles = [];
  walkNoSymlinks(distDir, distDir, distFiles);
  const forbidden = distFiles.filter((f) => FORBIDDEN_SW_RE.test(f.rel));
  if (forbidden.length > 0) {
    throw new Error(
      `Forbidden Service Worker files found in ${entry}/: ${forbidden.map((f) => f.rel).join(", ")}`,
    );
  }

  const previewHome = path.resolve(
    process.env.OCTOP_PREVIEW_HOME ||
      path.join(os.homedir(), ".octop-preview-shadcn"),
  );
  const prodHome = path.resolve(path.join(os.homedir(), ".octop"));
  if (previewHome === prodHome) {
    throw new Error(
      `Refusing to sync preview theme into production OCTOP_HOME (${prodHome}).`,
    );
  }

  const targetDir = path.join(previewHome, "themes", themeId);
  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  fs.copyFileSync(manifestPath, path.join(targetDir, "theme.json"));
  let totalFiles = 1;
  let totalBytes = fs.statSync(manifestPath).size;

  if (preview) {
    const srcPreview = path.resolve(themeRoot, preview);
    if (!fs.existsSync(srcPreview)) {
      throw new Error(`Declared preview file not found: ${srcPreview}`);
    }
    const dstPreview = path.join(targetDir, preview);
    fs.mkdirSync(path.dirname(dstPreview), { recursive: true });
    fs.copyFileSync(srcPreview, dstPreview);
    totalFiles += 1;
    totalBytes += fs.statSync(srcPreview).size;
  }

  const targetDist = path.join(targetDir, entry);
  fs.cpSync(distDir, targetDist, { recursive: true, dereference: false });
  totalFiles += distFiles.length;
  totalBytes += distFiles.reduce((sum, f) => sum + f.size, 0);

  const mb = (totalBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `[sync:preview] Synced "${themeId}" v${manifest.version} -> ${targetDir} (${totalFiles} files, ${mb} MB, 0 SW files)`,
  );
}

main();
