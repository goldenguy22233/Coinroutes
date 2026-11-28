/**
 * Build /og-image.png (1200×630) for Open Graph / Twitter previews.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT_PNG = path.join(ROOT, 'og-image.png');
const OUT_JPG = path.join(ROOT, 'og-image.jpg');
const LOCKUP = path.join(ROOT, 'brand', 'logo', 'coinroutes-lockup-light.svg');

const BG = '#0a0b10';
const W = 1200;
const H = 630;

const overlay = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <defs>
  <radialGradient id="glow" cx="78%" cy="42%" r="48%">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <text x="96" y="248" font-family="Segoe UI, system-ui, sans-serif" font-size="78" font-weight="800" fill="#a78bfa" letter-spacing="-2">Blockchain</text>
  <text x="96" y="338" font-family="Segoe UI, system-ui, sans-serif" font-size="78" font-weight="800" fill="#ffffff" letter-spacing="-2">&amp; AI products</text>
  <text x="96" y="410" font-family="Segoe UI, system-ui, sans-serif" font-size="40" font-weight="600" font-style="italic" fill="#86efac">built for real business</text>
  <text x="96" y="488" font-family="Segoe UI, system-ui, sans-serif" font-size="24" font-weight="600" fill="#a1a1aa">Design · Build · Ship · coinroutes.tech</text>
</svg>`;

async function main() {
  const lockup = fs.readFileSync(LOCKUP);
  const lockupPng = await sharp(lockup).resize(300).png().toBuffer();

  const base = sharp(Buffer.from(overlay)).png();

  const composed = await base
    .composite([{ input: lockupPng, left: 96, top: 96 }])
    .png()
    .toBuffer();

  await sharp(composed).png().toFile(OUT_PNG);
  await sharp(composed).flatten({ background: BG }).jpeg({ quality: 86, mozjpeg: true }).toFile(OUT_JPG);

  console.log('Wrote', OUT_PNG, 'and', OUT_JPG);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});