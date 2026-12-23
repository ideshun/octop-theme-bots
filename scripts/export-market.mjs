#!/usr/bin/env node
/**
 * Export a marketplace-ready snapshot of this theme.
 *
 * Upstream (OctopMarketplace) requires themes/<id>/ to be self-contained and
 * buildable with plain npm: no pnpm catalogs, no workspace:* protocols, and no
 * build output committed. This script copies the source (minus tests, dist,
 * node_modules) into a target directory, rewrites the package manifests into
 * npm-workspaces form with catalog ranges resolved to the exact versions
 * recorded in pnpm-lock.yaml, and validates the result against the upstream
 * README rules.
 *
 * Usage:
 *   node scripts/export-market.mjs [--out <dir>]
 * Defaults to ./market-export (git-ignored). Run `npm install && npm run
 * build` inside the export to verify it builds end-to-end.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const themeRoot = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const outIdx = args.indexOf("--out");
const outRoot = path.resolve(
  themeRoot,
  outIdx !== -1 && args[outIdx + 1] ? args[outIdx + 1] : "market-export",
);

// ---------------------------------------------------------------------------
// Version resolution from pnpm-lock.yaml (catalog: / workspace:* replacement)
// ---------------------------------------------------------------------------

/** Extract importer dependency maps: {"packages/app": {dep: resolvedVersion}} */
function readResolvedVersions() {
  const lockPath = path.join(themeRoot, "pnpm-lock.yaml");
  if (!fs.existsSync(lockPath)) {
    throw new Error(
      "pnpm-lock.yaml not found; cannot resolve catalog versions",
    );
  }
  const lock = fs.readFileSync(lockPath, "utf8");
  const versions = new Map();
  // Importer entries sit at 6-space indent: name / specifier / version.
  const entry =
    /^ {6}'?([@A-Za-z0-9_./-]+)'?:\n {8}specifier: [^\n]+\n {8}version: ([^\s(]+)/gm;
  for (const match of lock.matchAll(entry)) {
    if (!versions.has(match[1])) versions.set(match[1], match[2]);
  }
  return versions;
}

// ---------------------------------------------------------------------------
// Manifest rewriting
// ---------------------------------------------------------------------------

const THEME_ID = "octop-bots-pro"; // must equal directory name + theme.json id

function resolveDeps(deps, versions, importerName) {
  const resolved = {};
  for (const [name, spec] of Object.entries(deps)) {
    if (spec === "catalog:") {
      const actual = versions.get(name);
      if (!actual) {
        throw new Error(
          `Cannot resolve catalog version for ${name} (importer ${importerName}); is pnpm-lock.yaml up to date?`,
        );
      }
      resolved[name] = actual;
    } else if (spec === "workspace:*") {
      // Intra-workspace link: keep as "*"; npm workspaces resolves it locally.
      resolved[name] = "*";
    } else {
      resolved[name] = spec;
    }
  }
  return resolved;
}

function appPackageJson(versions) {
  const src = JSON.parse(
    fs.readFileSync(path.join(themeRoot, "packages/app/package.json"), "utf8"),
  );
  // Keep the package name as-is: src imports `@octop/ui` 273 times, so the ui
  // package must keep that exact name for npm workspaces to resolve it.
  return {
    name: src.name,
    private: true,
    version: src.version,
    type: "module",
    scripts: src.scripts,
    dependencies: resolveDeps(src.dependencies, versions, "packages/app"),
    devDependencies: resolveDeps(src.devDependencies, versions, "packages/app"),
  };
}

function uiPackageJson(versions) {
  const src = JSON.parse(
    fs.readFileSync(path.join(themeRoot, "packages/ui/package.json"), "utf8"),
  );
  // Package name MUST stay `@octop/ui`: the app imports it everywhere and
  // npm workspaces resolves the intra-workspace dependency by name.
  return {
    name: src.name,
    private: true,
    version: src.version,
    type: "module",
    exports: src.exports,
    scripts: src.scripts,
    dependencies: resolveDeps(src.dependencies, versions, "packages/ui"),
    peerDependencies: resolveDeps(
      src.peerDependencies,
      versions,
      "packages/ui",
    ),
    devDependencies: resolveDeps(src.devDependencies, versions, "packages/ui"),
  };
}

function rootPackageJson(themeManifest, versions) {
  // Keep tooling the workspace root declares so lint/format/typecheck still
  // work in the snapshot; everything else lives in the packages.
  const wsRoot = JSON.parse(
    fs.readFileSync(path.join(themeRoot, "package.json"), "utf8"),
  );
  const devDeps = resolveDeps(wsRoot.devDependencies ?? {}, versions, "root");
  delete devDeps.jszip; // only needed by scripts/pack-zip.mjs (not exported)
  return {
    name: THEME_ID,
    version: themeManifest.version,
    private: true,
    description: themeManifest.description,
    engines: { node: ">=20" },
    scripts: {
      dev: "npm run dev --workspace octop-bots-app",
      build: "npm run build --workspace octop-bots-app",
      typecheck:
        "npm run typecheck --workspace octop-bots-app --if-present && npm run typecheck --workspace @octop/ui --if-present",
      lint: "npm run lint --workspace octop-bots-app --if-present",
      format: "prettier --write .",
      "format:check": "prettier --check .",
      test: "npm run test --workspace octop-bots-app --if-present",
    },
    devDependencies: devDeps,
    workspaces: ["packages/*"],
  };
}

// ---------------------------------------------------------------------------
// Copy helpers
// ---------------------------------------------------------------------------

const SKIP_DIR_NAMES = new Set([
  "node_modules",
  "dist",
  "__tests__",
  "__mocks__",
  ".vite",
  "coverage",
]);
const SKIP_FILE_RE = [
  /\.test\.(ts|tsx|js|jsx|mjs)$/,
  /\.spec\.(ts|tsx|js|jsx|mjs)$/,
  /\.tsbuildinfo$/,
  /^\.DS_Store$/,
];

/** Recursively copy dir, skipping tests/build output/symlinks. */
function copyTree(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const full = path.join(srcDir, name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlink not allowed in export: ${full}`);
    }
    if (stat.isDirectory()) {
      if (SKIP_DIR_NAMES.has(name)) continue;
      copyTree(full, path.join(destDir, name));
    } else if (stat.isFile()) {
      if (SKIP_FILE_RE.some((re) => re.test(name))) continue;
      fs.copyFileSync(full, path.join(destDir, name));
    }
  }
}

// ---------------------------------------------------------------------------
// Upstream validation
// ---------------------------------------------------------------------------

function validate(outRoot, themeManifest) {
  const problems = [];
  const rootPkg = JSON.parse(
    fs.readFileSync(path.join(outRoot, "package.json"), "utf8"),
  );

  if (rootPkg.name !== THEME_ID)
    problems.push(`package.json name must be "${THEME_ID}"`);
  if (rootPkg.version !== themeManifest.version) {
    problems.push("package.json version must equal theme.json version");
  }
  if (themeManifest.id !== THEME_ID)
    problems.push('theme.json id must be "octop-bots-pro"');
  if (rootPkg.name !== themeManifest.id) {
    problems.push("package.json name must equal theme.json id");
  }

  // Upstream: build must write index.html into theme.json entry dir; sources
  // must be listed. We emulate the README rule by checking entry dir and that
  // no dist/node_modules files were copied.
  if (themeManifest.entry !== "dist") {
    problems.push("theme.json entry expected to be dist");
  }
  const distDir = path.join(outRoot, "dist");
  if (fs.existsSync(distDir)) {
    problems.push("dist/ must not be present in the export");
  }

  const hasViteConfig = fs.existsSync(
    path.join(outRoot, "packages/app/vite.config.ts"),
  );
  if (!hasViteConfig) problems.push("vite.config.ts missing from packages/app");
  if (!fs.existsSync(path.join(outRoot, "packages/app/index.html"))) {
    problems.push("packages/app/index.html missing (build must emit it)");
  }
  if (!fs.existsSync(path.join(outRoot, "theme.json")))
    problems.push("theme.json missing");
  if (
    !fs.existsSync(path.join(outRoot, themeManifest.preview ?? "preview.svg"))
  ) {
    problems.push(`preview file missing: ${themeManifest.preview}`);
  }

  const testLeftovers = [];
  const scan = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const stat = fs.lstatSync(full);
      if (stat.isDirectory()) {
        if (name === "node_modules" || name === "dist") {
          problems.push(`forbidden directory in export: ${full}`);
          continue;
        }
        scan(full);
      } else if (/\.test\.|\.spec\.|__tests__/.test(name)) {
        testLeftovers.push(full);
      }
    }
  };
  scan(path.join(outRoot, "packages"));
  if (testLeftovers.length) {
    problems.push(`${testLeftovers.length} test file(s) leaked into export`);
  }

  return problems;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const themeManifest = JSON.parse(
  fs.readFileSync(path.join(themeRoot, "theme.json"), "utf8"),
);
const versions = readResolvedVersions();

if (fs.existsSync(outRoot)) {
  fs.rmSync(outRoot, { recursive: true, force: true });
}
fs.mkdirSync(outRoot, { recursive: true });

// Theme-root files the upstream directory needs.
fs.copyFileSync(
  path.join(themeRoot, "theme.json"),
  path.join(outRoot, "theme.json"),
);
fs.copyFileSync(
  path.join(themeRoot, themeManifest.preview ?? "preview.svg"),
  path.join(outRoot, themeManifest.preview ?? "preview.svg"),
);
if (fs.existsSync(path.join(themeRoot, "README.md"))) {
  fs.copyFileSync(
    path.join(themeRoot, "README.md"),
    path.join(outRoot, "README.md"),
  );
}
// Chinese readme ships alongside the English one (Octop docs convention).
for (const doc of ["README_CN.md", "LICENSE", "CHANGELOG.md"]) {
  const srcDoc = path.join(themeRoot, doc);
  if (fs.existsSync(srcDoc)) {
    fs.copyFileSync(srcDoc, path.join(outRoot, doc));
  }
}

// Packages (source only).
copyTree(path.join(themeRoot, "packages"), path.join(outRoot, "packages"));

// Manifests (rewritten for npm workspaces).
fs.writeFileSync(
  path.join(outRoot, "package.json"),
  JSON.stringify(rootPackageJson(themeManifest, versions), null, 2) + "\n",
);
fs.writeFileSync(
  path.join(outRoot, "packages/app/package.json"),
  JSON.stringify(appPackageJson(versions), null, 2) + "\n",
);
fs.writeFileSync(
  path.join(outRoot, "packages/ui/package.json"),
  JSON.stringify(uiPackageJson(versions), null, 2) + "\n",
);

const problems = validate(outRoot, themeManifest);
if (problems.length) {
  for (const p of problems) console.error(`FAIL: ${p}`);
  process.exit(1);
}

const fileCount = (function count(dir) {
  let n = 0;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.lstatSync(full).isDirectory()) n += count(full);
    else n += 1;
  }
  return n;
})(outRoot);

console.log(`Exported ${fileCount} files to ${outRoot}`);
console.log("Next: cd market-export && npm install && npm run build");
