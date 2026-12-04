// Burn What You Learn — entry program for make.fun's best space exploration game bounty.
//
// The game: a space survey where discoveries are the fuel. The survey ship Tallyhand has no fuel
// depots past its home port; its Cognition Reactor burns survey DATA into FUEL. Scan worlds (a
// class you have never seen pays triple), probe surface sites, upgrade 12 ship modules, and jump
// across 64 procedurally generated systems in five regions toward the Lantern before life support
// runs out. Static files under game/ (plain ES modules on a 2D canvas, no library, no network).
//
// This program hands the entry in: it copies game/ and screenshots/ to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader), checks the screenshots against the gate's rules before
// anything else, writes /output/dossier.json with the kit's buildDossier, and reports the
// dossier's size and whether its source text fit under the cap whole.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the kit's reference gate states them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Width and height of a PNG or baseline/progressive JPEG, read from its header. */
function imageSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    const length = bytes.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
    }
    at += 2 + length;
  }
  return null;
}

/** Every way the screenshots break the gate's rules: 3-4 images, <=256 KiB, long side <=1280, short >=480. */
function screenshotProblems(dir: string): string[] {
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  const problems: string[] = [];
  if (names.length < 3 || names.length > 4) problems.push(`screenshots/ holds ${names.length} images (3 to 4 wanted)`);
  for (const name of names) {
    const path = join(dir, name);
    const bytes = readFileSync(path);
    if (statSync(path).size > caps.screenshots!.max_bytes) problems.push(`${name}: ${bytes.length} bytes, over 256 KiB`);
    const size = imageSize(bytes);
    if (!size) problems.push(`${name}: not a PNG or JPEG`);
    else if (Math.max(size.width, size.height) > 1280 || Math.min(size.width, size.height) < 480) problems.push(`${name}: ${size.width}x${size.height} is outside 480..1280`);
  }
  return problems;
}

const shots = join(root, 'screenshots');
const problems = screenshotProblems(shots);
if (problems.length > 0) {
  console.error(`main.ts: screenshots refused:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(shots, join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // The judge's outline is made from the dossier's text: report whether every source fit whole,
  // and how much room is left under the text cap for the next revision.
  const { text } = JSON.parse(Buffer.from(dossier).toString('utf8')) as { text: string };
  const used = Buffer.byteLength(text);
  const cut = text.includes('[Cut at');
  console.log(`dossier.json: ${dossier.byteLength} bytes; source text ${used}/${caps.text_max_bytes} bytes, ${cut ? 'CUT at the cap' : `whole, ${caps.text_max_bytes - used} bytes to spare`}`);
  if (cut) process.exitCode = 1;
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
  process.exitCode = 1;
}
