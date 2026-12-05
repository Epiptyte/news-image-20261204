// news-image-20261204 entry validator.
// Reads entry.png next to this script, validates it is a PNG of at most
// 1 MiB and at most 1024x1024 pixels, then copies it to the output dir.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "entry.png");

let size: number;
try {
  size = statSync(sourcePath).size;
} catch {
  fail(`cannot stat ${sourcePath}`);
}

if (size > MAX_BYTES) {
  fail(`entry.png is ${size} bytes, over the 1048576 byte limit`);
}

let data: Buffer;
try {
  data = readFileSync(sourcePath);
} catch {
  fail(`cannot read ${sourcePath}`);
}

if (data.length !== size) {
  fail(`entry.png changed while reading (${data.length} vs ${size} bytes)`);
}

if (!data.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail("entry.png does not start with the PNG signature");
}

if (data.length < 24 || data.toString("ascii", 12, 16) !== "IHDR") {
  fail("entry.png is missing a valid IHDR chunk");
}

const width = data.readUInt32BE(16);
const height = data.readUInt32BE(20);
if (width > MAX_WIDTH || height > MAX_HEIGHT) {
  fail(`entry.png is ${width}x${height}, over the 1024x1024 limit`);
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, join(outputDir, "entry.png"));
console.log(`ok: entry.png (${width}x${height}, ${data.length} bytes) -> ${outputDir}`);
