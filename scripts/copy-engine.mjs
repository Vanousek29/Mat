// Zkopíruje Stockfish (lite, single-thread) z node_modules do public/engine.
// Single-thread verze běží na jakémkoli statickém hostingu (GitHub Pages) bez COOP/COEP hlaviček.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const binDir = join(dirname(require.resolve('stockfish/package.json')), 'bin');
const outDir = new URL('../public/engine/', import.meta.url);
mkdirSync(outDir, { recursive: true });
copyFileSync(join(binDir, 'stockfish-19-lite-single.js'), new URL('stockfish.js', outDir));
copyFileSync(join(binDir, 'stockfish-19-lite-single.wasm'), new URL('stockfish.wasm', outDir));
console.log('Stockfish zkopírován do public/engine/');
