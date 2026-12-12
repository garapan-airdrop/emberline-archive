// Emberline Archive — entrypoint (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ beside this file into the
// output directory (/output in the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json with the vendored make.fun library. The copy clears the
// *contents* of the output subdirectories first — never removes the output
// directory itself — so two runs write byte-identical results.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Screenshot scenes live behind ?shot=combat|map|reward|boss (see shots.json).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function refreshCopy(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(dest)) rmSync(join(dest, entry), { recursive: true, force: true });
  if (existsSync(src)) cpSync(src, dest, { recursive: true });
}

mkdirSync(out, { recursive: true });
refreshCopy(join(here, 'game'), join(out, 'game'));
refreshCopy(join(here, 'screenshots'), join(out, 'screenshots'));

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).sort();
  console.log(`Emberline Archive: game/ + ${shots.length} screenshots (${shots.join(', ')}) -> ${out}`);
  console.log(`dossier.json: ${Buffer.byteLength(dossier)} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
