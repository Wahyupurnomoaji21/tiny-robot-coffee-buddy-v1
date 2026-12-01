// tiny-robot-coffee-buddy-v1: hand the shipped picture to the judge.
//
// The entry picture (entry.png) lives in this repository next to this
// program. All this program does is copy those exact bytes into the
// output directory as entry.png, so the judge sees the picture we
// made — nothing is drawn, fetched, or changed at run time, and two
// runs always produce the same file.
//
// The picture itself is a photorealistic 3D render: a tiny cream-and-
// copper robot with big glowing amber eyes, holding a warm ceramic cup
// of coffee with both hands while heart-shaped steam curls up from it,
// in a cozy sunlit cafe. It was generated once, stored here, and is
// copied byte for byte.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const IMAGE_FILE = "entry.png";

// A real PNG always opens with these eight bytes. If the shipped file
// does not, something is corrupt, so fail instead of handing the judge
// a broken picture.
const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function main(): void {
  // Wherever the grader runs this from, the picture sits beside it.
  const repoDir = dirname(fileURLToPath(import.meta.url));
  const shipped = join(repoDir, IMAGE_FILE);
  if (!existsSync(shipped)) {
    throw new Error(`shipped picture not found: ${shipped}`);
  }

  const head = readFileSync(shipped).subarray(0, PNG_MAGIC.length);
  if (!head.equals(PNG_MAGIC)) {
    throw new Error(`shipped file is not a whole PNG: ${shipped}`);
  }

  // The competition caps the picture at 1024 by 1024 pixels. Read the
  // size straight from the PNG header (IHDR) and refuse an oversize
  // picture instead of letting it fail the gate silently.
  const header = readFileSync(shipped);
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  if (width > 1024 || height > 1024) {
    throw new Error(
      `shipped picture is ${width}x${height}, over the 1024x1024 cap`,
    );
  }

  // The grader points here with MAKEFUN_OUTPUT_DIR; /output is the
  // fallback when it is not set.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });

  // Byte-for-byte copy: the judge gets exactly the shipped picture,
  // headers, pixels, and end marker untouched.
  const target = join(outDir, IMAGE_FILE);
  copyFileSync(shipped, target);

  // A short copy would be a silent failure, so check the sizes match.
  const shippedSize = statSync(shipped).size;
  const writtenSize = statSync(target).size;
  if (writtenSize !== shippedSize) {
    throw new Error(
      `copy is incomplete: ${target} holds ${writtenSize} bytes, expected ${shippedSize}`,
    );
  }

  console.log(`wrote ${target} (${writtenSize} bytes)`);
}

main();
