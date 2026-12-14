// Thornwall Rebellion entry program (Node 22, standard library only).
// The game itself is the static site under game/ beside this file; this
// program stages game/ and screenshots/ into the output folder and writes
// the dossier the grader reads, using the vendored make.fun library.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader container the output folder defaults to /output.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's limits; only the text cap shapes the bytes, the
// rest make this program refuse an entry the scorer would refuse anyway.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageFolder(name: string): void {
  const from = path.join(entryRoot, name);
  const to = path.join(destination, name);
  fs.mkdirSync(to, { recursive: true });
  if (fs.existsSync(from)) {
    fs.cpSync(from, to, { recursive: true });
  }
}

fs.mkdirSync(destination, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

try {
  const dossierBytes = buildDossier(destination, limits);
  fs.writeFileSync(path.join(destination, 'dossier.json'), dossierBytes);
  console.log('Thornwall Rebellion staged in ' + destination);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier refused: ' + err.message);
    process.exit(1);
  }
  throw err;
}
