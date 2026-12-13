// Renders public/og.png (1200×630) from an inline SVG using sharp.
// Run: bun run og   (re-run only when the wordmark or tagline changes)
// The lockup is outlined paths, so the image does not depend on installed fonts;
// the tagline falls back to a system sans-serif face.
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const lockup = readFileSync(join(here, '../src/assets/sourcecontacts-lockup-dark.svg'), 'utf8');
const lockupB64 = Buffer.from(lockup).toString('base64');
const sans = 'Geist, Inter, Helvetica, Arial, sans-serif';

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0a0a0a"/>
  <image href="data:image/svg+xml;base64,${lockupB64}" x="90" y="150" width="712" height="80" preserveAspectRatio="xMinYMid meet"/>
  <line x1="90" y1="300" x2="1110" y2="300" stroke="#2e2e2e" stroke-width="2"/>
  <text x="90" y="380" font-family="${sans}" font-size="44" font-weight="600" fill="#fafafa">The SourceContacts research workbench.</text>
  <text x="90" y="440" font-family="${sans}" font-size="26" fill="#a1a1a1">Source companies and people, fill missing fields and keep cited research.</text>
  <text x="90" y="550" font-family="${sans}" font-size="22" fill="#a1a1a1">Based on OpenGTM, licensed under AGPL-3.0.</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(here, '../public/og.png'), png);
console.log(`wrote public/og.png (${png.length} bytes)`);
