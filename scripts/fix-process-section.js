/**
 * Our Process: one section, illustrations on the right, CSS-friendly classes.
 */
const fs = require('fs');
const path = require('path');

const INDEX = path.join(__dirname, '..', 'index.html');
const LI_OPEN = '<li class="rounded-2xl border-2 border-foreground-10 p-6 md:p-8">';

const STEPS = [
  { title: 'Plan', light: 'images/process/01-plan-light6189.png', dark: 'images/process/01-plan-dark2248.png' },
  { title: 'Build', light: 'images/process/02-build-lighte576.png', dark: 'images/process/02-build-darkea52.png' },
  { title: 'Assure', light: 'images/process/03-assure-light1134.png', dark: 'images/process/03-assure-dark7e72.png' },
  { title: 'Launch', light: 'images/process/04-launch-light4c0e.png', dark: 'images/process/04-launch-dark5d8a.png' },
];

function illustration(step) {
  const alt = `${step.title} — process stage illustration`;
  return (
    `<aside class="axiom-process-illustration" aria-hidden="true">` +
    `<div class="axiom-process-illustration__frame">` +
    `<div class="axiom-process-illustration__ratio">` +
    `<img alt="${alt}" loading="lazy" decoding="async" width="600" height="400" class="axiom-process-illustration__img axiom-process-illustration__img--light" src="${step.light}"/>` +
    `<img alt="${alt}" loading="lazy" decoding="async" width="600" height="400" class="axiom-process-illustration__img axiom-process-illustration__img--dark" src="${step.dark}"/>` +
    `</div></div></aside>`
  );
}

function extractStepChunk(section, title) {
  const h3 = `>${title}</h3>`;
  const pos = section.indexOf(h3);
  if (pos === -1) throw new Error('Missing step ' + title);
  const liStart = section.lastIndexOf(LI_OPEN, pos);
  const searchFrom = pos + h3.length;
  let depth = 1;
  let i = liStart + LI_OPEN.length;
  while (i < section.length) {
    const nextOpen = section.indexOf('<li', i);
    const nextClose = section.indexOf('</li>', i);
    if (nextClose === -1) throw new Error('Unclosed step ' + title);
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth++;
      i = nextOpen + 3;
      continue;
    }
    depth--;
    if (depth === 0) {
      return { start: liStart, end: nextClose + '</li>'.length };
    }
    i = nextClose + 5;
  }
  throw new Error('Could not close step ' + title);
}

function patchStepLi(liHtml, step) {
  let inner = liHtml.slice(LI_OPEN.length, -'</li>'.length).trim();
  if (inner.startsWith('<div class="md:grid')) {
    inner = inner.replace(/^<div class="[^"]*"><div class="min-w-0">/, '');
    inner = inner.replace(/<\/div>\s*$/, '');
  } else if (inner.startsWith('<div>')) {
    inner = inner.slice(5, -6);
  }
  return (
    LI_OPEN +
    '<div class="axiom-process-step">' +
    '<div class="axiom-process-step__copy">' +
    inner +
    '</div>' +
    illustration(step) +
    '</div></li>'
  );
}

let html = fs.readFileSync(INDEX, 'utf8');
const label = '<p class="section-label">How We Work</p>';
const how = html.indexOf(label);
if (how === -1) throw new Error('Our Process not found');
const sectionStart = html.lastIndexOf('<section', how);
const sectionEnd = html.indexOf('</section>', how) + '</section>'.length;
let section = html.slice(sectionStart, sectionEnd);

const dupStart = section.indexOf('<div class="hidden md:block">');
if (dupStart !== -1) {
  const sectionClose = section.indexOf('</section>', dupStart);
  if (sectionClose === -1) throw new Error('Process section close not found');
  section = section.slice(0, dupStart) + section.slice(sectionClose);
  console.log('Removed desktop duplicate layout.');
}

section = section.replace('container-page md:hidden', 'container-page');
section = section.replace(/<aside class="axiom-process-illustration[^]*?<\/aside>/g, '');

const chunks = [];
let cursor = 0;
for (const step of STEPS) {
  const { start, end } = extractStepChunk(section, step.title);
  if (start < cursor) throw new Error('Step order mismatch');
  chunks.push({ start, end, step });
  cursor = end;
}

let out = section.slice(0, chunks[0].start);
for (const { start, end, step } of chunks) {
  out += patchStepLi(section.slice(start, end), step);
}
out += section.slice(chunks[chunks.length - 1].end);

html = html.slice(0, sectionStart) + out + html.slice(sectionEnd);
fs.writeFileSync(INDEX, html, 'utf8');
console.log('Our Process updated with', STEPS.length, 'illustrations.');