// Floodlight Derby — the hand-in program for the best-soccer-game make.fun entry.
//
// The game itself is the static site in game/ (index.html plus its ES modules, no build
// step, no library, nothing fetched). This program copies game/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored make.fun library, so
// what the judge reads is exactly what a browser would play.
//
// Run it locally the same way the grader does, with MAKEFUN_OUTPUT_DIR standing in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses anything the scorer would refuse:
// at most 4 screenshots of 256 KiB each, a bounded game tree, and a 160 KiB dossier text.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Floodlight Derby handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) are in ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader does not show a run's output, so this local run is where a refusal is read.
  console.error(`main.ts: no dossier.json written — buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
