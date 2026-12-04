// Nusantara Drift — hand-in program. Copies game/ and screenshots/ from
// this repository to the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts, the kit's copy, unchanged.
//
// Run with Node 22+: `node main.ts` (MAKEFUN_OUTPUT_DIR stands in for
// /output outside the grader).
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from an empty output directory so stale files never ship.
// Never remove outDir itself: in the grader /output is a root-owned
// mount the program may not delete or recreate — only clear its contents.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);

console.log(`Nusantara Drift handed in to ${outDir}`);
