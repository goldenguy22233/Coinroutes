const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, '_next/logo_text_dark24c3.svg'), 'utf8');
const paths = [...src.matchAll(/<path[^>]*\/>/g)].map((m) => m[0]);
const mark = paths.filter((p) => {
  const d = (p.match(/\sd="([^"]*)"/) || [])[1] || '';
  const nums = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((n) => Math.abs(parseFloat(n[0])));
  return nums.length > 0 && Math.max(...nums) < 56;
});

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 55 55">' + mark.join('') + '</svg>';
fs.writeFileSync(path.join(root, 'favicon.svg'), svg);

function ico(pngs) {
  const dir = Buffer.alloc(6);
  dir.writeUInt16LE(0, 0);
  dir.writeUInt16LE(1, 2);
  dir.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map((p) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(p.size >= 256 ? 0 : p.size, 0);
    entry.writeUInt8(p.size >= 256 ? 0 : p.size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(p.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += p.buffer.length;
    return entry;
  });
  return Buffer.concat([dir, ...entries, ...pngs.map((p) => p.buffer)]);
}

(async () => {
  const pngs = [];
  for (const size of [16, 32, 48]) {
    const buffer = await sharp(Buffer.from(svg))
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    pngs.push({ size, buffer });
  }
  fs.writeFileSync(path.join(root, 'favicon.ico'), ico(pngs));
  const preview = await sharp(Buffer.from(svg))
    .resize(128, 128, { fit: 'contain', background: { r: 10, g: 14, b: 22, alpha: 1 } })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(root, 'favicon-preview.png'), preview);
  console.log('mark paths', mark.length, 'ico bytes', fs.statSync(path.join(root, 'favicon.ico')).size);
})();
