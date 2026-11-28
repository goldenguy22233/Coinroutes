/**
 * Fix Open Graph / Twitter meta tags: absolute image & page URLs, early <head> placement.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://coinroutes.tech').replace(/\/$/, '');

const DEFAULT_OG = `${SITE_ORIGIN}/og-image.jpg`;
const FALLBACK_OG = `${SITE_ORIGIN}/og-image.png`;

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

function stripMirrorArtifacts(html) {
  return html
    .replace(/<!-- Mirrored from[\s\S]*?-->\n?/g, '')
    .replace(/<!-- Added by HTTrack -->[\s\S]*?<!-- \/Added by HTTrack -->\s*/g, '');
}

function resolveAssetPath(htmlFile, href) {
  if (!href) return href;
  if (href.startsWith('http://') || href.startsWith('https://')) {
    if (/\/og-image\.(png|jpg)$/i.test(href)) return 'og-image.jpg';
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
  if (
    clean === 'og-image.png' ||
    clean === 'og-image.jpg' ||
    clean.endsWith('/og-image.png') ||
    clean.endsWith('/og-image.jpg')
  ) {
    return DEFAULT_OG;
  }
  return `${SITE_ORIGIN}/${clean.split('/').map(encodeURIComponent).join('/')}`;
}

function pageUrl(htmlFile) {
  const rel = path.relative(ROOT, htmlFile).replace(/\\/g, '/');
  if (rel === 'index.html') return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}/${rel}`;
}

function pickMeta(html, name) {
  const prop = html.match(new RegExp(`property="${name}" content="([^"]*)"`, 'i'));
  if (prop) return prop[1];
  const meta = html.match(new RegExp(`name="${name}" content="([^"]*)"`, 'i'));
  return meta ? meta[1] : '';
}

function pickTitle(html) {
  const t = pickMeta(html, 'og:title') || pickMeta(html, 'twitter:title');
  if (t) return t;
  const title = html.match(/<title>([^<]*)<\/title>/i);
  return title ? title[1].trim() : 'Coinroutes';
}

function pickDescription(html) {
  const d = pickMeta(html, 'og:description') || pickMeta(html, 'twitter:description');
  if (d) return d;
  return pickMeta(html, 'description');
}

function pickImage(htmlFile, html) {
  const fromOg = html.match(/property="og:image" content="([^"]*)"/i);
  const fromTw = html.match(/name="twitter:image" content="([^"]*)"/i);
  const raw = fromOg ? fromOg[1] : fromTw ? fromTw[1] : 'og-image.jpg';
  return toAbsoluteImage(htmlFile, raw);
}

function removeSocialMetas(html) {
  let out = html;
  out = out.replace(/<meta property="og:[^"]*" content="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(
    /<meta name="twitter:(?:card|title|description|image(?:\:alt)?|site|creator)" content="[^"]*"\s*\/?>\s*/gi,
    ''
  );
  out = out.replace(/<!-- coinroutes social preview -->\s*/g, '');
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>\s*/gi, '');
  return out;
}

function socialBlock(htmlFile, html) {
  const url = pageUrl(htmlFile);
  const title = pickTitle(html);
  const desc = pickDescription(html);
  const image = pickImage(htmlFile, html);
  const alt = pickMeta(html, 'og:image:alt') || title;

  let block = `<!-- coinroutes social preview --><link rel="canonical" href="${url}"/>`;
  block += `<meta property="og:type" content="website"/>`;
  block += `<meta property="og:url" content="${url}"/>`;
  block += `<meta property="og:site_name" content="Coinroutes"/>`;
  block += `<meta property="og:title" content="${title}"/>`;
  block += `<meta property="og:description" content="${desc}"/>`;
  const isJpg = /\.jpe?g(\?|$)/i.test(image);
  block += `<meta property="og:image" content="${image}"/>`;
  block += `<meta property="og:image:secure_url" content="${image}"/>`;
  block += `<meta property="og:image:type" content="${isJpg ? 'image/jpeg' : 'image/png'}"/>`;
  block += `<meta property="og:image:width" content="1200"/>`;
  block += `<meta property="og:image:height" content="630"/>`;
  block += `<meta property="og:image:alt" content="${alt}"/>`;
  block += `<meta name="twitter:card" content="summary_large_image"/>`;
  block += `<meta name="twitter:title" content="${title}"/>`;
  block += `<meta name="twitter:description" content="${desc}"/>`;
  block += `<meta name="twitter:image" content="${image}"/>`;
  if (TWITTER_SITE) {
    block += `<meta name="twitter:site" content="${TWITTER_SITE}"/>`;
    block += `<meta name="twitter:creator" content="${TWITTER_SITE}"/>`;
  }
  return block;
}

function patchMeta(html, htmlFile) {
  const before = html;
  let out = stripMirrorArtifacts(html);
  out = removeSocialMetas(out);
  out = out.replace(/<meta charSet="utf-8"\s*\/?>/gi, '');
  out = out.replace(/<meta charset="utf-8"\s*\/?>/gi, '');
  out = out.replace(/<meta name="viewport"[^>]*>/gi, '');
  const block = socialBlock(htmlFile, out);
  const headLead =
    `<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>${block}`;
  out = out.replace(/<head>/i, headLead);
  const changed = out !== before;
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