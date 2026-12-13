#!/usr/bin/env node
/**
 * Minify src/iso-engine.js into public/iso-engine.js.
 *
 * The source is readable on purpose. The shipped file is minified to hold the
 * dashboard byte budget. Never edit public/iso-engine.js by hand.
 */

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE = path.join(ROOT, "src/iso-engine.js");
const TARGET = path.join(ROOT, "public/iso-engine.js");

const code = await readFile(SOURCE, "utf8");
const result = await minify(code, {
  compress: {
    passes: 2,
    unsafe_arrows: true,
  },
  mangle: true,
  format: {
    comments: false,
  },
});

if (typeof result.code !== "string" || result.code.length === 0) {
  console.error("build-engine: terser returned no output");
  process.exit(1);
}

const banner =
  "/* Herdr isometric office engine. Built from src/iso-engine.js. Global API: window.IsoSpace = { create(canvas, options) }. */\n";
const output = `${banner}${result.code}\n`;
await writeFile(TARGET, output, "utf8");
console.log(
  `build-engine: src/iso-engine.js -> public/iso-engine.js (${Buffer.byteLength(output)} bytes)`,
);
