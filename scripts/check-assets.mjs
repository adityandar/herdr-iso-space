#!/usr/bin/env node
/**
 * Enforce the dashboard byte budget and the project copy rules.
 *
 * The dashboard must stay small because it is a handheld control surface on a
 * Tailscale link. The features page is a separate static asset set.
 */

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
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
  "README.md",
  "DESIGN.md",
  "AGENTS.md",
  "QA.md",
];

const DASHBOARD_BUDGET = 100_000;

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
for (const file of DASHBOARD) {
  const bytes = await sizeOf(file);
  total += bytes;
  console.log(`${file.padEnd(26)} ${format(bytes)}`);
}
console.log(`${"dashboard total".padEnd(26)} ${format(total)}`);

if (total > DASHBOARD_BUDGET) {
  console.error(
    `check-assets: dashboard is ${format(total)}, over the ${format(DASHBOARD_BUDGET)} budget by ${format(total - DASHBOARD_BUDGET)}`,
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
  `check-assets: PASS, dashboard ${format(total)} of ${format(DASHBOARD_BUDGET)}`,
);
