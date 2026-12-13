#!/usr/bin/env node
/**
 * Enforce the dashboard byte budget and the project copy rules.
 *
 * The dashboard must stay small because it is a handheld control surface on a
 * Tailscale link. The features page is a separate static asset set.
 */

import { readFile, stat } from "node:fs/promises";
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
];

const DASHBOARD_BUDGET = 125_000;
const DASHBOARD_GZIP_BUDGET = 40_000;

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
