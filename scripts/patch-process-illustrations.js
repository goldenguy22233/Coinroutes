/**
 * Adds right-column process stage illustrations to homepage Our Process steps.
 */
const fs = require('fs');
const path = require('path');

const INDEX = path.join(__dirname, '..', 'index.html');
const LI_OPEN = '<li class="rounded-2xl border-2 border-foreground-10 p-6 md:p-8">';
const OLD_TAIL = '</div></div></div></li>';

const STEPS = [
  {
    title: 'Plan',
    light: 'images/process/01-plan-light6189.png',
    dark: 'images/process/01-plan-dark2248.png',
  },
  {
    title: 'Build',
    light: 'images/process/02-build-lighte576.png',
    dark: 'images/process/02-build-darkea52.png',
  },
  {
    title: 'Assure',
    light: 'images/process/03-assure-light1134.png',
    dark: 'images/process/03-assure-dark7e72.png',
  },
  {
    title: 'Launch',
    light: 'images/process/04-launch-light4c0e.png',
    dark: 'images/process/04-launch-dark5d8a.png',
  },
];

function illustrationMarkup(step) {
  const alt = `${step.title} — process stage illustration`;
  return (
    `<aside class="axiom-process-illustration mt-8 md:mt-0 md:order-2" aria-hidden="true">` +
    `<div class="mx-auto w-full max-w-[420px] md:mx-0 md:max-w-none md:sticky md:top-[calc(var(--header-height,4rem)+1.25rem)]">` +
    `<div class="rounded-2xl border-2 border-foreground-10 bg-background p-3 shadow-xl">` +
    `<div class="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-panel-alt">` +
    `<img alt="${alt}" loading="lazy" decoding="async" width="600" height="400" class="h-full w-full object-cover dark:hidden" src="${step.light}"/>` +
    `<img alt="${alt}" loading="lazy" decoding="async" width="600" height="400" class="hidden h-full w-full object-cover dark:block" src="${step.dark}"/>` +
    `</div></div></div></aside>`
  );
}

const GRID_OPEN =
  LI_OPEN +
  '<div class="md:grid md:grid-cols-[minmax(0,1fr)_minmax(240px,400px)] md:items-start md:gap-10 lg:gap-14">' +
  '<div class="min-w-0">';

function patchLi(liHtml, step) {
  let out = liHtml.replace(LI_OPEN + '<div>', GRID_OPEN);
  if (!out.endsWith(OLD_TAIL)) {
    throw new Error(`Unexpected closing tags for ${step.title}: ${out.slice(-80)}`);
  }
  const newTail = `</div>${illustrationMarkup(step)}</div></li>`;
  return out.slice(0, -OLD_TAIL.length) + newTail;
}

function sliceProcessItems(html) {
  const marker = 'Four phases. Transparent milestones.';
  const sectionStart = html.indexOf(marker);
  if (sectionStart === -1) throw new Error('Process section not found');

  const olStart = html.indexOf('<ol class="flex flex-col gap-12">', sectionStart);
  const olEnd = html.indexOf('</ol>', olStart);
  if (olStart === -1 || olEnd === -1) throw new Error('Process list not found');

  const before = html.slice(0, olStart);
  const after = html.slice(olEnd + 5);
  const olBody = html.slice(olStart, olEnd);

  const indices = [];
  let from = 0;
  while (true) {
    const i = olBody.indexOf(LI_OPEN, from);
    if (i === -1) break;
    indices.push(i);
    from = i + LI_OPEN.length;
  }
  if (indices.length !== STEPS.length) {
    throw new Error(`Expected ${STEPS.length} process items, found ${indices.length}`);
  }

  let rebuilt = olBody.slice(0, indices[0]);
  for (let n = 0; n < STEPS.length; n++) {
    const start = indices[n];
    const end = n + 1 < indices.length ? indices[n + 1] : olBody.length;
    const liHtml = olBody.slice(start, end);
    if (!liHtml.includes(`>${STEPS[n].title}</h3>`)) {
      throw new Error(`Heading mismatch for ${STEPS[n].title}`);
    }
    rebuilt += patchLi(liHtml, STEPS[n]);
  }

  return before + rebuilt + '</ol>' + after;
}

let html = fs.readFileSync(INDEX, 'utf8');
if (html.includes('axiom-process-illustration')) {
  console.log('Process illustrations already present; skipping.');
  process.exit(0);
}

html = sliceProcessItems(html);
fs.writeFileSync(INDEX, html, 'utf8');
console.log('Patched Our Process with', STEPS.length, 'illustrations.');