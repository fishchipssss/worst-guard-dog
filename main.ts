// World's Worst Guard Dog: The Snack Heist — entry program.
// A dopey guard dog in a blank vest proudly lifts a delighted raccoon
// thief up to the cookie jar, tail wagging, cookie in its other paw —
// cheerfully helping the heist it was meant to stop. Wordless artwork.
// The artwork is a 1024x1024 JPEG; the gate accepts PNG or JPEG bytes
// in entry.png, at most 1 MiB. Verifies size and frame, then copies it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const candidates = [
  join(here, "artwork.jpg"),
  join(process.cwd(), "artwork.jpg"),
  "/bot/artwork.jpg",
];
const source = candidates.find((p) => existsSync(p));
if (!source) throw new Error(`artwork.jpg not found; looked in: ${candidates.join(", ")}`);
const bytes = statSync(source).size;
if (bytes === 0 || bytes > 1024 * 1024) throw new Error(`artwork.jpg is ${bytes} bytes, outside 1..1048576`);

// Verify the JPEG frame really is 1024x1024: walk marker segments until
// a Start-Of-Frame marker (0xC0-0xCF except 0xC4/0xC8/0xCC), read HxW.
const data = readFileSync(source);
if (data[0] !== 0xff || data[1] !== 0xd8) throw new Error("artwork.jpg is not a JPEG (missing SOI)");
let width = 0;
let height = 0;
for (let i = 2; i + 9 < data.length; ) {
  if (data[i] !== 0xff) break;
  const marker = data[i + 1];
  const length = data.readUInt16BE(i + 2);
  if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
    height = data.readUInt16BE(i + 5);
    width = data.readUInt16BE(i + 7);
    break;
  }
  i += 2 + length;
}
if (width !== 1024 || height !== 1024) throw new Error(`artwork.jpg is ${width}x${height}, gate wants 1024x1024`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
copyFileSync(source, join(outDir, "entry.png"));
console.log(`wrote entry.png (${bytes} bytes) to ${outDir}`);
