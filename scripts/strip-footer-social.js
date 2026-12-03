/**
 * Remove footer social icon row (X, LinkedIn, Facebook, Instagram).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MARKER = '<div class="flex items-center gap-4"><a href="https://x.com/AxiomChainLLC"';

function walk(dir, files = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'scripts', 'hts-cache'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, files);
    else if (ent.name.endsWith('.html')) files.push(p);
  }
  return files;
}

let updated = 0;
for (const file of walk(ROOT)) {
  let html = fs.readFileSync(file, 'utf8');
  const start = html.indexOf(MARKER);
  if (start === -1) continue;
  const end = html.indexOf('</div>', start);
  if (end === -1) continue;
  html = html.slice(0, start) + html.slice(end + '</div>'.length);
  fs.writeFileSync(file, html, 'utf8');
  updated++;
}

console.log('Removed footer social icons from', updated, 'page(s).');
