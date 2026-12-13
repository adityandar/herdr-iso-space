#!/usr/bin/env node
/**
 * Minify src/app.js into public/app.js.
 *
 * src/app.js stays readable and unindented, matching the original client
 * style. The shipped file is minified to hold the dashboard byte budget.
 */

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE = path.join(ROOT, "src/app.js");
const TARGET = path.join(ROOT, "public/app.js");

const code = await readFile(SOURCE, "utf8");
const result = await minify(code, {
  compress: {
    passes: 2,
  },
  mangle: true,
  format: {
    comments: false,
  },
});

if (typeof result.code !== "string" || result.code.length === 0) {
  console.error("build-app: terser returned no output");
  process.exit(1);
}

const banner =
  "/* Herdr Space client. Built from src/app.js. WebSocket, HUD, inspector, rename. */\n";
const output = `${banner}${result.code}\n`;
await writeFile(TARGET, output, "utf8");
console.log(
  `build-app: src/app.js -> public/app.js (${Buffer.byteLength(output)} bytes)`,
);
