// Haunted Midnight GP — entry program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json from vendor/makefun-game.ts.
//
// Rules this program follows:
//  - every path is resolved from import.meta.url (never the working dir),
//  - the output directory comes from MAKEFUN_OUTPUT_DIR, default /output,
//  - it only creates directories and copies files (it never deletes the
//    output directory or anything in it),
//  - Node 22 standard library only, deterministic, no network.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

function outDir(): string {
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  if (env && env.trim().length > 0) return resolve(env);
  return '/output';
}

function fail(message: string): never {
  throw new Error('haunted-midnight-gp main.ts: ' + message);
}

// Copy one directory tree (files only, sorted for determinism). The
// destination is created as needed; nothing already there is removed.
function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const names = readdirSync(src).sort();
  for (const name of names) {
    const from = join(src, name);
    const to = join(dest, name);
    if (statSync(from).isDirectory()) {
      copyTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

function main(): void {
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    fail('game/ is missing from the repository at ' + gameDir);
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    fail('screenshots/ is missing from the repository at ' + shotsDir);
  }

  const out = outDir();
  mkdirSync(out, { recursive: true });
  copyTree(gameDir, join(out, 'game'));
  copyTree(shotsDir, join(out, 'screenshots'));

  // The dossier is built from what was just copied, so it always matches
  // the handed-in files. Caps are the ones the scorer's gate uses.
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('haunted-midnight-gp: wrote ' + out + '/dossier.json');
}

main();
