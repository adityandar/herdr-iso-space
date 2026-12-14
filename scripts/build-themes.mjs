#!/usr/bin/env node
/**
 * Minify src/themes/*.js into public/themes/*.js.
 *
 * Theme packs are lazy-loaded by the client. Only the selected pack is
 * fetched; this script builds each one separately so the core never contains
 * all palettes.
 */

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE_DIR = path.join(ROOT, "src/themes");
const TARGET_DIR = path.join(ROOT, "public/themes");

let files;
try {
  files = (await readdir(SOURCE_DIR)).filter((file) => file.endsWith(".js")).sort();
} catch {
  console.log("build-themes: no src/themes directory yet");
  process.exit(0);
}

if (files.length === 0) {
  console.log("build-themes: no theme sources");
  process.exit(0);
}

await mkdir(TARGET_DIR, { recursive: true });

for (const file of files) {
  const key = path.basename(file, ".js");
  const source = path.join(SOURCE_DIR, file);
  const target = path.join(TARGET_DIR, file);
  const code = await readFile(source, "utf8");
  const result = await minify(code, {
    compress: { passes: 2 },
    mangle: true,
    format: { comments: false },
  });
  if (typeof result.code !== "string" || result.code.length === 0) {
    console.error(`build-themes: terser returned no output for ${file}`);
    process.exit(1);
  }
  const banner = `/* Herdr theme: ${key}. Built from src/themes/${file}. */\n`;
  const output = `${banner}${result.code}\n`;
  await writeFile(target, output, "utf8");
  console.log(
    `build-themes: ${file} -> public/themes/${file} (${Buffer.byteLength(output)} bytes)`,
  );
}
