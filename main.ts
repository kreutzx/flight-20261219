// Wingline Courier — entrypoint: hand game/ + screenshots/ to the grader.
// Copies both trees into the output directory and writes dossier.json with
// the kit library, so the dossier matches what the gate rebuilds.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const tree of ['game', 'screenshots']) {
  const src = join(here, tree);
  if (!existsSync(src)) throw new Error(`missing ${tree}/ beside main.ts`);
  cpSync(src, join(out, tree), { recursive: true });
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
console.log('wingline-courier: game + screenshots + dossier written to', out);
