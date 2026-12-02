// Taman Musim — entrypoint (Node 22, standard library only).
//
// What this program does, in one sentence: it takes the static garden game
// in game/ and the screenshots in screenshots/ from beside this file, copies
// them into the output directory the grader gives it, and writes the dossier
// the judge reads (dossier.json) with the vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes, so it
// copies files in a fixed order and never stamps a time into the output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in — never the
// process working directory, which the grader may set to anything.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listTree(dir: string, rel = ''): { rel: string; bytes: number; dir: boolean }[] {
  const found: { rel: string; bytes: number; dir: boolean }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push({ rel: childRel, bytes: 0, dir: true });
      found.push(...listTree(full, childRel));
    } else if (entry.isFile()) {
      found.push({ rel: childRel, bytes: lstatSync(full).size, dir: false });
    } else {
      found.push({ rel: childRel, bytes: 0, dir: false });
    }
  }
  return found;
}

// Every cap the scorer would refuse, checked up front so a local run prints
// all of them at once instead of stopping at the first one.
function checkEntry(out: string): string[] {
  const problems: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');
  const gameDir = join(out, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing from the output');
  } else {
    const entries = listTree(gameDir);
    if (entries.length > caps.game_max_files) {
      problems.push(`game/ has ${fmt(entries.length)} files and directories (max ${fmt(caps.game_max_files)})`);
    }
    const bytes = entries.filter((e) => !e.dir).reduce((sum, e) => sum + e.bytes, 0);
    if (bytes > caps.game_max_bytes) {
      problems.push(`game/ files total ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
    const longPaths = entries.filter((e) => Buffer.byteLength(e.rel) > caps.game_path_max_bytes);
    for (const e of longPaths.slice(0, 5)) {
      problems.push(`game/${e.rel} is a path of ${fmt(Buffer.byteLength(e.rel))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
    }
    if (longPaths.length > 5) {
      problems.push(`... and ${longPaths.length - 5} more paths under game/ over ${fmt(caps.game_path_max_bytes)} bytes`);
    }
    const index = entries.find((e) => e.rel === 'index.html');
    if (!index) problems.push('game/index.html is missing');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing from the output');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) {
      problems.push(`screenshots/ has ${shots.length} files (max ${Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: bad name (letters, digits and . _ -, 1 to 128 characters)`);
      }
      if (lstatSync(full).size > Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES)) {
        problems.push(`screenshots/${name} is over ${fmt(Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES))} bytes`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const early = checkEntry(outDir);
if (early.length > 0) {
  console.error(`main.ts: entry refused before the dossier (${early.length} problem${early.length === 1 ? '' : 's'}):`);
  for (const line of early) console.error(`  - ${line}`);
  process.exit(1);
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written — buildDossier refused the entry:');
  console.error(`  ${err.message}`);
  const extra = checkEntry(outDir);
  for (const line of extra) console.error(`  - ${line}`);
  process.exitCode = 1;
}
