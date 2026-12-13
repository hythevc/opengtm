// Rasterises the SourceContacts mark into PNG favicons. Run: bun run favicons
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mark = readFileSync(join(here, '../src/assets/sourcecontacts-mark.svg'));
const out = (name, buf) => writeFileSync(join(here, '../public', name), buf);

// Transparent around the rounded tile.
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['favicon-32.png', 32]]) {
  out(name, await sharp(mark, { density: 384 }).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer());
}
// iOS ignores transparency and rounds the corners itself: use the tile colour edge to edge.
const touch = await sharp(mark, { density: 384 }).resize(180, 180).png().toBuffer();
out('apple-touch-icon.png', await sharp({ create: { width: 180, height: 180, channels: 4, background: '#171717' } })
  .composite([{ input: touch, gravity: 'centre' }]).png().toBuffer());
console.log('favicons written');
