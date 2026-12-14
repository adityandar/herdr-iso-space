#!/usr/bin/env node
/**
 * Enforce the dashboard byte budget and the project copy rules.
 *
 * The dashboard must stay small because it is a handheld control surface on a
 * Tailscale link. The features page is a separate static asset set.
 */

import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

const DASHBOARD = [
  "public/index.html",
  "public/styles.css",
  "public/iso-engine.js",
  "public/app.js",
];

const COPY_FILES = [
  "public/index.html",
  "public/styles.css",
  "public/iso-engine.js",
  "public/app.js",
  "public/features/index.html",
  "public/features/features.css",
  "src/iso-engine.js",
  "src/app.js",
  "README.md",
  "DESIGN.md",
  "AGENTS.md",
  "QA.md",
  "CHANGELOG.md",
  "USAGE.md",
  "docs/feature-contract.md",
  "docs/design-subagent-rooms.md",
  "docs/copy-subagent-rooms.md",
  "docs/scene-art-direction.md",
  "docs/design-review.md",
  "docs/qa-features.md",
  "docs/theme-contract.md",
  "docs/theme-ui-spec.md",
  "docs/theme-art-direction.md",
  "docs/theme-art-direction-detail.md",
  "docs/qa-themes.md",
];

const DASHBOARD_BUDGET = 150_000;
const DASHBOARD_GZIP_BUDGET = 47_000;
const THEME_BUDGET = 8_000;
const THEME_GZIP_BUDGET = 4_000;

async function optionalDirFiles(directory, suffix) {
  try {
    return (await readdir(path.join(ROOT, directory)))
      .filter((file) => file.endsWith(suffix))
      .sort()
      .map((file) => `${directory}/${file}`);
  } catch {
    return [];
  }
}

async function sizeOf(file) {
  const info = await stat(path.join(ROOT, file));
  if (!info.isFile()) throw new Error(`${file} is not a file`);
  return info.size;
}

function format(bytes) {
  return `${bytes.toLocaleString("en-US")} bytes`;
}

let failed = false;
let total = 0;
const dashboardText = [];
for (const file of DASHBOARD) {
  const bytes = await sizeOf(file);
  total += bytes;
  dashboardText.push(await readFile(path.join(ROOT, file), "utf8"));
  console.log(`${file.padEnd(26)} ${format(bytes)}`);
}
const totalGzip = gzipSync(dashboardText.join("\n")).byteLength;
console.log(`${"dashboard total".padEnd(26)} ${format(total)}`);
console.log(`${"dashboard gzip".padEnd(26)} ${format(totalGzip)}`);

if (total > DASHBOARD_BUDGET) {
  console.error(
    `check-assets: dashboard is ${format(total)}, over the ${format(DASHBOARD_BUDGET)} budget by ${format(total - DASHBOARD_BUDGET)}`,
  );
  failed = true;
}
if (totalGzip > DASHBOARD_GZIP_BUDGET) {
  console.error(
    `check-assets: dashboard gzip is ${format(totalGzip)}, over the ${format(DASHBOARD_GZIP_BUDGET)} budget by ${format(totalGzip - DASHBOARD_GZIP_BUDGET)}`,
  );
  failed = true;
}

const themeFiles = await optionalDirFiles("public/themes", ".js");
COPY_FILES.push(...(await optionalDirFiles("src/themes", ".js")));
COPY_FILES.push(...themeFiles);

for (const file of COPY_FILES) {
  const text = await readFile(path.join(ROOT, file), "utf8");
  const lines = text.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].includes("\u2014")) {
      console.error(`check-assets: em dash in ${file}:${index + 1}`);
      failed = true;
    }
  }
}

let themeGzipTotal = 0;
for (const file of themeFiles) {
  const bytes = await sizeOf(file);
  const gzip = gzipSync(await readFile(path.join(ROOT, file))).byteLength;
  themeGzipTotal += gzip;
  console.log(`${file.padEnd(26)} ${format(bytes)} raw, ${format(gzip)} gzip, lazy`);
  if (bytes > THEME_BUDGET) {
    console.error(
      `check-assets: ${file} is ${format(bytes)}, over the ${format(THEME_BUDGET)} theme budget`,
    );
    failed = true;
  }
  if (gzip > THEME_GZIP_BUDGET) {
    console.error(
      `check-assets: ${file} gzip is ${format(gzip)}, over the ${format(THEME_GZIP_BUDGET)} theme gzip budget`,
    );
    failed = true;
  }
}
if (themeFiles.length > 0) {
  console.log(
    `${"themes selected total".padEnd(26)} one pack at a time, ${format(themeGzipTotal)} if all four were loaded`,
  );
}

const expectedThemes = ["night", "blueprint", "ember", "paper"];
const presentThemes = new Set(
  themeFiles.map((file) => path.basename(file, ".js")),
);
for (const key of expectedThemes) {
  if (!presentThemes.has(key)) {
    console.error(`check-assets: missing theme pack ${key}`);
    failed = true;
  }
}
const sourceThemes = new Set(
  (await optionalDirFiles("src/themes", ".js")).map((file) =>
    path.basename(file, ".js"),
  ),
);
for (const key of expectedThemes) {
  if (!sourceThemes.has(key)) {
    console.error(`check-assets: missing theme source ${key}`);
    failed = true;
  }
}

const dashboardHtml = await readFile(path.join(ROOT, "public/index.html"), "utf8");
if (/<script[^>]+src=["'][^"']*themes\//i.test(dashboardHtml)) {
  console.error(
    "check-assets: public/index.html must not load theme packs statically",
  );
  failed = true;
}

const featuresHtml = await readFile(
  path.join(ROOT, "public/features/index.html"),
  "utf8",
);
if (/<script\b/i.test(featuresHtml)) {
  console.error("check-assets: the features page must not load JavaScript");
  failed = true;
}

if (failed) process.exit(1);
console.log(
  `check-assets: PASS, dashboard ${format(total)} of ${format(DASHBOARD_BUDGET)} raw, ${format(totalGzip)} of ${format(DASHBOARD_GZIP_BUDGET)} gzip`,
);
