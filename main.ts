// Tide Ledger — hand-in program.
// Copies game/ and screenshots/ from this repository to the output
// directory and writes dossier.json with the kit's buildDossier,
// byte-for-byte deterministic across runs.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Caps mirror the competition gate: dossier text 160 KiB,
// 3-4 screenshots of at most 256 KiB each.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`tide-ledger: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
