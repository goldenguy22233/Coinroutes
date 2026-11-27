/**
 * Build /og-image.png (1200×630) for Open Graph / Twitter previews.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'og-image.png');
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
  <text x="96" y="320" font-family="Segoe UI, system-ui, sans-serif" font-size="52" font-weight="800" fill="#ffffff" letter-spacing="-1">Blockchain &amp; AI Engineering</text>
  <text x="96" y="378" font-family="Segoe UI, system-ui, sans-serif" font-size="26" font-weight="600" fill="#a1a1aa">We design, build, and ship complex products.</text>
  <text x="96" y="548" font-family="Segoe UI, system-ui, sans-serif" font-size="22" font-weight="700" fill="#a78bfa" letter-spacing="4">COINROUTES</text>
</svg>`;

async function main() {
  const lockup = fs.readFileSync(LOCKUP);
  const lockupPng = await sharp(lockup).resize(420).png().toBuffer();

  const base = sharp(Buffer.from(overlay)).png();
  const meta = await sharp(lockupPng).metadata();
  const left = W - 96 - (meta.width || 420);
  const top = Math.round((H - (meta.height || 80)) / 2) - 40;

  await base
    .composite([{ input: lockupPng, left: Math.max(480, left), top: Math.max(120, top) }])
    .png()
    .toFile(OUT);

  console.log('Wrote', OUT);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});