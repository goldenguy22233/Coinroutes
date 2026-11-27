/**
 * Fix Open Graph / Twitter meta tags: absolute image & page URLs, default share image.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://coinroutes.tech').replace(/\/$/, '');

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
  if (!href) return href;
  if (href.startsWith('http://') || href.startsWith('https://')) {
    if (/\/og-image\.png$/i.test(href)) return 'og-image.png';
    try {
      const u = new URL(href);
      if (u.hostname.replace(/^www\./, '') === new URL(SITE_ORIGIN).hostname.replace(/^www\./, '')) {
        return href;
      }
      let onSitePath = u.pathname.replace(/^\//, '');
      onSitePath = onSitePath.replace(/^Coinroutes\//i, '');
      if (onSitePath) return onSitePath;
    } catch (err) {
      return href;
    }
    return href;
  }
  const pageDir = path.dirname(path.relative(ROOT, htmlFile));
  const dirPosix = pageDir.split(path.sep).filter(Boolean).join('/');
  const joined = path.posix.normalize(path.posix.join(dirPosix || '.', href));
  return joined.replace(/^\.\//, '');
}

function toAbsoluteImage(htmlFile, src) {
  const resolved = resolveAssetPath(htmlFile, src);
  if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
    try {
      const u = new URL(resolved);
      let pathname = u.pathname.replace(/\/Coinroutes\//gi, '/').replace(/\/+/g, '/');
      if (pathname !== u.pathname || u.origin !== SITE_ORIGIN) {
        return `${SITE_ORIGIN}${pathname}`;
      }
    } catch (err) {
      /* keep resolved */
    }
    return resolved;
  }
  const clean = resolved.replace(/^Coinroutes\//i, '');
  if (clean === 'og-image.png' || clean.endsWith('/og-image.png')) {
    return DEFAULT_OG;
  }
  return `${SITE_ORIGIN}/${clean.split('/').map(encodeURIComponent).join('/')}`;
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

  if (!out.includes('property="og:site_name"')) {
    const tag = `<meta property="og:site_name" content="Coinroutes"/>`;
  const ogTitle = out.match(/<meta property="og:title" content="[^"]*"\s*\/?>/i);
    if (ogTitle) {
      out = out.replace(ogTitle[0], ogTitle[0] + tag);
      changed = true;
    }
  } else {
    setMeta(
      /<meta property="og:site_name" content="[^"]*"\s*\/?>/i,
      `<meta property="og:site_name" content="Coinroutes"/>`
    );
  }

  setMeta(
    /<meta name="twitter:card" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:card" content="summary_large_image"/>`
  );

  out = out.replace(/<meta property="og:image" content="([^"]*)"\s*\/?>/gi, (full, src) => {
    const absolute = toAbsoluteImage(htmlFile, src);
    const tag = `<meta property="og:image" content="${absolute}"/>`;
    if (tag !== full) changed = true;
    return tag;
  });

  out = out.replace(/<meta name="twitter:image" content="([^"]*)"\s*\/?>/gi, (full, src) => {
    const absolute = toAbsoluteImage(htmlFile, src);
    const tag = `<meta name="twitter:image" content="${absolute}"/>`;
    if (tag !== full) changed = true;
    return tag;
  });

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