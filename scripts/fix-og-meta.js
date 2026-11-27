/**
 * Fix Open Graph / Twitter meta tags: absolute image & page URLs, default share image.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://goldenguy22233.github.io/Coinroutes').replace(
  /\/$/,
  ''
);

const DEFAULT_OG = `${SITE_ORIGIN}/og-image.png`;

const TWITTER_SITE = process.env.TWITTER_SITE || '';

function walk(dir, files = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'hts-cache', 'scripts', 'assets'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, files);
    else if (ent.name.endsWith('.html')) files.push(p);
  }
  return files;
}

function resolveAssetPath(htmlFile, href) {
  if (!href || href.startsWith('http://') || href.startsWith('https://')) return href;
  const pageDir = path.dirname(path.relative(ROOT, htmlFile));
  const dirPosix = pageDir.split(path.sep).filter(Boolean).join('/');
  const joined = path.posix.normalize(path.posix.join(dirPosix || '.', href));
  return joined.replace(/^\.\//, '');
}

function pageUrl(htmlFile) {
  const rel = path.relative(ROOT, htmlFile).replace(/\\/g, '/');
  if (rel === 'index.html') return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}/${rel}`;
}

function patchMeta(html, htmlFile) {
  let out = html;
  let changed = false;

  const setMeta = (pattern, replacement) => {
    const next = out.replace(pattern, replacement);
    if (next !== out) {
      out = next;
      changed = true;
    }
  };

  setMeta(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${pageUrl(htmlFile)}"/>`);

  out = out.replace(
    /<meta property="og:image" content="([^"]*)"\s*\/?>/gi,
    (full, src) => {
      let absolute = resolveAssetPath(htmlFile, src);
      if (!absolute.startsWith('http')) {
        if (absolute === 'og-image.png' || absolute.endsWith('/og-image.png')) {
          absolute = DEFAULT_OG;
        } else {
          absolute = `${SITE_ORIGIN}/${absolute.split('/').map(encodeURIComponent).join('/')}`;
        }
      }
      const tag = `<meta property="og:image" content="${absolute}"/>`;
      if (tag !== full) changed = true;
      return tag;
    }
  );

  out = out.replace(
    /<meta name="twitter:image" content="([^"]*)"\s*\/?>/gi,
    (full, src) => {
      let absolute = resolveAssetPath(htmlFile, src);
      if (!absolute.startsWith('http')) {
        if (absolute === 'og-image.png' || absolute.endsWith('/og-image.png')) {
          absolute = DEFAULT_OG;
        } else {
          absolute = `${SITE_ORIGIN}/${absolute.split('/').map(encodeURIComponent).join('/')}`;
        }
      }
      const tag = `<meta name="twitter:image" content="${absolute}"/>`;
      if (tag !== full) changed = true;
      return tag;
    }
  );

  if (TWITTER_SITE) {
    setMeta(/<meta name="twitter:site" content="[^"]*"\s*\/?>/i, `<meta name="twitter:site" content="${TWITTER_SITE}"/>`);
    setMeta(/<meta name="twitter:creator" content="[^"]*"\s*\/?>/i, `<meta name="twitter:creator" content="${TWITTER_SITE}"/>`);
  } else {
    out = out.replace(/\s*<meta name="twitter:site" content="[^"]*"\s*\/?>/gi, '');
    out = out.replace(/\s*<meta name="twitter:creator" content="[^"]*"\s*\/?>/gi, '');
    if (out !== html) changed = true;
  }

  if (!out.includes('property="og:image"')) {
    const insert = `<meta property="og:image" content="${DEFAULT_OG}"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/>`;
    const viewport = out.match(/<meta name="viewport"[^>]*>/i);
    if (viewport) {
      out = out.replace(viewport[0], viewport[0] + insert);
      changed = true;
    }
  }

  return { out, changed };
}

let count = 0;
for (const file of walk(ROOT)) {
  let html = fs.readFileSync(file, 'utf8');
  const { out, changed } = patchMeta(html, file);
  if (changed) {
    fs.writeFileSync(file, out, 'utf8');
    count++;
  }
}

console.log(`OG meta: updated ${count} HTML file(s). SITE_ORIGIN=${SITE_ORIGIN}`);