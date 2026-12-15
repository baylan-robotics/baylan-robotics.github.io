/* Robot builder, page behaviour. Draws steps 1 to 7 and the build sheet, keeps the build in
   the URL hash and handles copy, print, email and Zalo. Totals and rules come from
   builder-core.mjs, text and numbers from builder-data.mjs. Step 0 (robot type and jobs) is
   static HTML in en/builder.html and vi/builder.html. */

import {
  STEPS, DOMAIN_INFO, HOUSINGS, TETHERS, TETHER_LENGTHS, BASE_WETTED, BRAND, CONTACT
} from './builder-data.mjs';
import * as core from './builder-core.mjs';

const doc = document;
const L = core.langOf(doc.documentElement.lang);
const tr = (key, vars) => core.t(key, L, vars);
const txt = (pair) => (pair ? pair[L] || pair.en : '');
const num = (n, frac = 1) => core.fmt(n, L, frac);
const MOBILE = '(max-width: 63.99rem)';
const PRESET_RE = /(?:^#|&)preset=/;

/* Small element builder. Text children are added as text nodes, never parsed as HTML. */
function h(tag, attrs, ...kids) {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false || kid === '') continue;
    el.append(kid instanceof Node ? kid : String(kid));
  }
  return el;
}

/* ---------- State ---------- */
let state = core.defaultState('aerial');
let notes = '';
let cache = {};          /* last build per robot type, so switching type and back keeps parts */
let hashWritten = false;
let lastCounts = null;
let liveTimer = 0;
let notesTimer = 0;
let panelOpen = false;

/* ---------- Elements ---------- */
const root = doc.querySelector('[data-builder]');
const form = doc.getElementById('b-form');
let stepsBox, sheet, body, status, live, bar, barCounts, openBtn, closeBtn, panel, backdrop, textarea;
let actMail, actCopy, actZalo, actPrint, actReset;

function init() {
  stepsBox = root.querySelector('[data-steps]');
  sheet = root.querySelector('[data-sheet]');
  buildNotes(root.querySelector('[data-notes]'));
  buildSheet();
  buildBar();
  live = h('div', { class: 'visually-hidden', 'aria-live': 'polite', 'aria-atomic': 'true' });
  root.append(live);

  const hash = location.hash;
  let message = '';
  if (core.isBuildHash(hash)) {
    state = core.decodeHash(hash);
    const pr = PRESET_RE.test(hash) && state.j ? core.preset(state.j) : null;
    if (pr) message = tr('presetLoaded', { job: txt(pr.name) });
    writeHash();
  }
  renderSteps();
  syncInputs();
  lastCounts = renderSheet();
  root.hidden = false;
  bar.hidden = false;
  if (message) {
    showStatus(message);
    say(message + ' ' + countsText(lastCounts) + '.');
  }

  form.addEventListener('change', onChange);
  form.addEventListener('submit', (e) => e.preventDefault());
  root.addEventListener('click', (e) => {
    const job = e.target.closest('[data-preset]');
    if (job) loadPreset(job.getAttribute('data-preset'));
  });
  window.addEventListener('hashchange', onHashChange);
  body.addEventListener('click', (e) => {
    if (e.target.closest('[data-jump]')) jumpToChecks();
  });
  body.addEventListener('toggle', (e) => {
    const id = e.target.getAttribute && e.target.getAttribute('data-rule');
    if (!id) return;
    if (e.target.open) openNotes.add(id);
    else openNotes.delete(id);
  }, true);
  window.addEventListener('beforeprint', () => {
    renderSheet();
    for (const d of body.querySelectorAll('details')) d.open = true;
  });
  window.addEventListener('afterprint', () => renderSheet());
  doc.addEventListener('keydown', onKeydown);
  const mq = window.matchMedia(MOBILE);
  const onMq = (e) => { if (!e.matches) closeSheet(false); };
  if (mq.addEventListener) mq.addEventListener('change', onMq);
  else if (mq.addListener) mq.addListener(onMq);
}

/* ---------- Static parts built once ---------- */
function buildNotes(box) {
  textarea = h('textarea', {
    class: 'b-textarea', id: 'b-notes', name: 'notes', rows: 5, maxlength: 800,
    'aria-describedby': 'b-notes-hint'
  });
  box.replaceWith(h('div', { class: 'b-step b-notes' },
    h('h2', { class: 'b-step__title' }, tr('notes')),
    h('label', { class: 'b-field__label', for: 'b-notes' }, tr('notesLabel')),
    textarea,
    h('p', { class: 'b-field__hint', id: 'b-notes-hint' }, tr('notesPrivacy'))));
  textarea.addEventListener('input', () => {
    notes = textarea.value;
    clearTimeout(notesTimer);
    notesTimer = setTimeout(renderSheet, 250);
  });
}

function buildSheet() {
  closeBtn = h('button', { class: 'btn btn--secondary b-sheet__close', type: 'button' }, tr('close'));
  body = h('div', { class: 'b-sheet__body' });
  actMail = h('a', { class: 'btn btn--primary b-actions__main', href: 'mailto:' + CONTACT.email }, tr('email'));
  actZalo = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('zalo'));
  actCopy = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('copyLink'));
  actPrint = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('print'));
  actReset = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('startOver'));
  status = h('p', { class: 'b-status' });
  panel = h('div', { class: 'b-sheet__panel', id: 'b-sheet-panel' },
    h('div', { class: 'b-sheet__head' },
      h('h2', { class: 'b-sheet__title', id: 'b-sheet-title' }, tr('sheet')),
      closeBtn),
    body,
    h('div', { class: 'b-sheet__foot' },
      h('div', { class: 'b-actions' }, actMail, actZalo, actCopy, actPrint, actReset),
      status));
  sheet.append(panel);

  closeBtn.addEventListener('click', () => closeSheet());
  actMail.addEventListener('click', () => {
    actMail.href = core.mailtoUrl(state, L, notes, { url: buildUrl() });
    showStatus(tr('emailOpening'));
    say(tr('emailOpening'));
  });
  actCopy.addEventListener('click', async () => {
    const ok = await copyText(buildUrl());
    const msg = tr(ok ? 'linkCopied' : 'copyFailed');
    showStatus(msg);
    say(msg);
  });
  actZalo.addEventListener('click', async () => {
    const text = core.capText(core.summaryText(state, L, notes, { url: buildUrl() }), L);
    const ok = await copyText(text);
    const msg = tr(ok ? 'zaloCopied' : 'zaloFailed');
    showStatus(msg, ok ? h('a', { href: CONTACT.zalo, rel: 'noopener' }, tr('openZalo')) : null);
    say(msg);
  });
  actPrint.addEventListener('click', () => window.print());
  actReset.addEventListener('click', startOver);
}

function buildBar() {
  barCounts = h('p', { class: 'b-bar__counts' });
  openBtn = h('button', {
    class: 'btn btn--primary b-bar__open', type: 'button',
    'aria-haspopup': 'dialog', 'aria-controls': 'b-sheet-panel'
  }, tr('viewSheet'));
  bar = h('div', { class: 'b-bar', hidden: true },
    h('div', { class: 'b-bar__text' }, h('p', { class: 'b-bar__title' }, tr('sheet')), barCounts),
    openBtn);
  backdrop = h('div', { class: 'b-backdrop', hidden: true });
  root.append(bar, backdrop);
  openBtn.addEventListener('click', openSheet);
  backdrop.addEventListener('click', () => closeSheet());
}

/* ---------- Steps 1 to 7 ---------- */
function renderSteps() {
  stepsBox.replaceChildren(...STEPS.map(stepEl));
}

function stepEl(step) {
  const id = 'b-step-' + step.key;
  const water = state.d === 'underwater';
  const hint = txt(step.hint) + (water && step.key === 'r' ? ' ' + tr('tetherHint') : '');
  const type = step.multi ? 'checkbox' : 'radio';
  const opts = core.optionsFor(state.d, step.key).map((o) =>
    optionEl(step.key, type, o, step.key === 'p' ? platformInfo(o) : itemInfo(o)));
  return h('fieldset', { class: 'b-step', id, 'aria-describedby': id + '-hint' },
    h('legend', { class: 'b-step__legend' },
      h('h2', { class: 'b-step__title' }, h('span', { class: 'b-step__n' }, String(step.n)), ' ', txt(step.name))),
    h('p', { class: 'b-step__hint', id: id + '-hint' }, hint),
    water && step.key === 'p' ? inDevNotice() : null,
    h('div', { class: 'b-opts' }, opts),
    water && step.key === 'p' ? subGroup(tr('housing'), HOUSINGS.map((x) => optionEl('h', 'radio', x, housingInfo(x)))) : null,
    water && step.key === 'm' ? h('div', { class: 'b-step__note' },
      h('p', {}, tr('lightsNote')), sourcesEl([(core.platform(state.p).guide || {}).src])) : null,
    water && step.key === 'r' ? tetherGroup() : null);
}

function subGroup(title, kids, extra) {
  return h('fieldset', { class: 'b-sub' },
    h('legend', { class: 'b-sub__legend' }, h('h3', { class: 'b-sub__title' }, title)),
    h('div', { class: 'b-opts' }, kids),
    extra || null);
}

function tetherGroup() {
  const select = h('select', { class: 'b-select', id: 'b-tl', name: 'tl' },
    TETHER_LENGTHS.map((n) => h('option', { value: String(n) }, num(n, 0) + ' m')));
  return subGroup(tr('tether'), TETHERS.map((x) => optionEl('t', 'radio', x, tetherInfo(x))),
    h('div', { class: 'b-field' }, h('label', { class: 'b-field__label', for: 'b-tl' }, tr('tetherLength')), select));
}

function inDevNotice() {
  return h('div', { class: 'notice b-notice' },
    h('p', {}, h('strong', {}, tr('inDevTitle')), ' ', tr('inDevText')),
    h('p', {}, h('a', { href: 'platforms.html#underwater' }, tr('inDevLink'))));
}

const statusTag = () => h('span', { class: 'tag tag--water' }, txt(DOMAIN_INFO.underwater.status));

/* One option row. The label stretches over the whole row, so a click anywhere toggles it. */
function optionEl(name, type, o, info) {
  const id = 'b-' + name + '-' + o.id;
  const details = [];
  if (o.desc) details.push(h('p', { class: 'b-opt__desc' }, txt(o.desc)));
  if (info.facts.length) details.push(factsEl(info.facts));
  for (const note of info.notes || []) details.push(h('p', { class: 'b-opt__note' }, note));
  return h('div', { class: 'b-opt' },
    h('input', {
      class: 'b-opt__input', type, name, id, value: String(o.id),
      'aria-describedby': details.length ? id + '-d' : null
    }),
    h('label', { class: 'b-opt__label', for: id }, h('span', {}, txt(o.name)), info.tag || null),
    details.length ? h('div', { class: 'b-opt__body', id: id + '-d' }, details) : null,
    sourcesEl(info.src));
}

function factsEl(facts) {
  return h('dl', { class: 'b-facts' }, facts.map((f) => h('div', {},
    h('dt', {}, f.label),
    h('dd', {}, f.value, f.note ? [' ', h('span', { class: 'b-facts__note' }, f.note)] : null))));
}

function platformInfo(p) {
  const facts = [];
  const src = [];
  if (p.guide) {
    facts.push({ label: tr(p.guide.water ? 'waterGuide' : 'payloadGuide'), value: num(p.guide.g, 0) + ' g',
      note: p.guide.ref + ', ' + txt(p.guide.note) });
    src.push(p.guide.src);
  } else {
    facts.push({ label: tr('payloadGuide'), value: tr('confirmed') });
  }
  if (p.powerLimit) {
    facts.push({ label: tr('supply'), value: num(p.powerLimit.w) + ' W',
      note: p.powerLimit.ref + ', ' + txt(p.powerLimit.note) });
    src.push(p.powerLimit.src);
  }
  return { facts, src, tag: p.inDev ? statusTag() : null };
}

function itemInfo(it) {
  const facts = [];
  const notes = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(it, k);
  const isNum = (k) => typeof it[k] === 'number';
  if (it.inGuide) notes.push(tr('partOfVehicle'));
  if (isNum('mass_g')) facts.push({ label: tr('mass'), value: num(it.mass_g) + ' g' });
  else if (has('mass_g')) facts.push({ label: tr('mass'), value: tr('notPublished') });
  if (isNum('mass_water_g')) facts.push({ label: tr('inWater'), value: num(it.mass_water_g) + ' g' });
  else if (has('mass_water_g')) facts.push({ label: tr('inWater'), value: tr('notPublished') });
  if (isNum('power_w')) facts.push({ label: tr('power'), value: num(it.power_w, 2) + ' W', note: txt(it.power_q) });
  else if (has('power_w')) facts.push({ label: tr('power'), value: tr('notPublished') });
  if (isNum('depth_m')) facts.push({ label: tr('depth'), value: num(it.depth_m, 0) + ' m' });
  if (isNum('energy_wh')) facts.push({ label: tr('energy'), value: num(it.energy_wh) + ' Wh' });
  if (it.onboard === false && isNum('mass_g')) notes.push(tr('topside'));
  const specified = tr('specified');
  if (!facts.length && !notes.length && (it.step === 'm' || it.step === 'r') && !txt(it.desc).includes(specified)) {
    notes.push(specified);
  }
  return { facts, notes, src: [...(it.src || []), ...(it.radio ? it.radio.src : [])] };
}

function housingInfo(x) {
  return { facts: [{ label: tr('depth'), value: num(x.depth_m, 0) + ' m' }], src: x.src };
}

function tetherInfo(x) {
  return {
    facts: [
      { label: tr('dataLink'), value: num(x.range_m, 0) + ' m' },
      { label: tr('depth'), value: typeof x.depth_m === 'number' ? num(x.depth_m, 0) + ' m' : tr('notPublished') },
      { label: tr('mass'), value: tr('perMetre', { g: num(x.g_per_m) }) }
    ],
    src: x.src
  };
}

/* Links named by site, numbered when one site appears twice in a list. */
function sourcesEl(urls) {
  const list = [...new Set((urls || []).filter(Boolean))];
  if (!list.length) return null;
  const seen = Object.create(null);
  return h('div', { class: 'b-src' },
    h('span', { class: 'b-src__label' }, tr('sources')),
    h('ul', {}, list.map((u) => {
      const internal = !/^https?:/i.test(u);
      let label = internal ? tr('sitePage') : hostOf(u);
      seen[label] = (seen[label] || 0) + 1;
      if (seen[label] > 1) label += ' (' + seen[label] + ')';
      return h('li', {}, h('a', { href: u, rel: internal ? null : 'noopener' }, label));
    })));
}

function hostOf(u) {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch (e) {
    return u;
  }
}

/* Tick the inputs that match the state. Used after every change, so a radio group or
   the one-telemetry-radio rule never leaves a stale tick. */
function syncInputs() {
  for (const el of form.elements) {
    const n = el.name;
    if (!n) continue;
    if (n === 'd') el.checked = el.value === state.d;
    else if (n === 'p' || n === 'c' || n === 'h' || n === 't') el.checked = state[n] === el.value;
    else if (core.LIST_KEYS.includes(n)) el.checked = state[n].includes(el.value);
    else if (n === 'tl') el.value = String(state.tl);
  }
  for (const b of root.querySelectorAll('[data-preset]')) {
    if (b.getAttribute('data-preset') === state.j) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  }
}

/* ---------- Build sheet ---------- */
function renderSheet() {
  const st = state;
  const water = st.d === 'underwater';
  const tot = core.totals(st);
  const rules = core.evaluateRules(st, { totals: tot });
  const counts = core.ruleCounts(rules);
  const url = buildUrl();
  /* Feedback first (totals, then checks), the parts list after it. */
  body.replaceChildren(...[
    printHead(url),
    metaEl(st, counts),
    massEl(tot, water),
    powerEl(tot),
    water ? depthEl(st) : null,
    h('p', { class: 'b-disclaimer' }, tr('disclaimer')),
    checksEl(rules, counts),
    partsEl(st, water),
    notesEl()
  ].filter(Boolean));
  actMail.href = core.mailtoUrl(st, L, notes, { url });
  const n = core.partCount(st);
  barCounts.replaceChildren(
    h('span', {}, n === 1 ? tr('parts1') : tr('partsN', { n })),
    h('span', {}, countsText(counts)));
  return counts;
}

function printHead(url) {
  const date = new Intl.DateTimeFormat(L === 'vi' ? 'vi-VN' : 'en-GB', { dateStyle: 'long' }).format(new Date());
  return h('div', { class: 'b-print' },
    h('p', { class: 'b-print__title' }, tr('mailTitle', { brand: BRAND })),
    h('dl', { class: 'b-print__meta' },
      h('div', {}, h('dt', {}, tr('date')), h('dd', {}, date)),
      h('div', {}, h('dt', {}, tr('page')), h('dd', {}, url))));
}

function row(label, value) {
  return h('div', {}, h('dt', {}, label), h('dd', {}, value));
}

/* Job, robot type and a count of checks that jumps to the full list. */
function metaEl(st, counts) {
  const level = counts.block ? ' b-jump--block' : counts.warn ? ' b-jump--warn' : '';
  return h('dl', { class: 'b-meta' },
    st.j ? row(tr('job'), txt(core.preset(st.j).name)) : null,
    row(tr('robotType'), [txt(DOMAIN_INFO[st.d].name), st.d === 'underwater' ? [' ', statusTag()] : null]),
    row(tr('checks'), h('button', { class: 'b-jump' + level, type: 'button', 'data-jump': '' }, countsText(counts))));
}

function jumpToChecks() {
  const target = body.querySelector('#b-checks-title');
  if (!target) return;
  body.scrollTop += target.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  target.focus({ preventScroll: true });
}

function partsEl(st, water) {
  const groups = [[STEPS[0], [core.nameOf(core.platform(st.p), L), water ? core.nameOf(core.housing(st.h), L) : null]]];
  for (const step of STEPS.slice(1)) {
    const ids = step.key === 'c' ? [st.c] : st[step.key];
    const names = ids.map((id) => core.nameOf(core.item(id), L));
    if (water && step.key === 'r') names.unshift(core.nameOf(core.tether(st.t), L) + ', ' + num(st.tl, 0) + ' m');
    groups.push([step, names]);
  }
  return h('div', { class: 'b-block' },
    h('h3', { class: 'b-block__title' }, tr('partsTitle')),
    h('dl', { class: 'b-parts' }, groups.map(([step, names]) => {
      const list = names.filter(Boolean);
      return row(step.n + ' ' + txt(step.name),
        list.length ? h('ul', {}, list.map((x) => h('li', {}, x))) : h('span', { class: 'b-none' }, tr('none')));
    })));
}

function meterEl(ratio, over) {
  const fill = h('span', {});
  fill.style.width = Math.max(0, Math.min(1, ratio)) * 100 + '%';
  return h('div', { class: 'b-meter' + (over ? ' b-meter--over' : ''), 'aria-hidden': 'true' }, fill);
}

function flagEl(over, text) {
  return h('span', { class: 'b-flag' + (over ? ' b-flag--over' : '') }, text);
}

function valueEl(text, flag) {
  return h('p', { class: 'b-total__value' }, h('span', {}, text), flag || null);
}

/* Shown instead of a 0 total when no listed module has a published figure. */
const noFiguresEl = () => h('p', { class: 'b-total__value b-total__value--none' }, tr('noFigures'));

function uncountedEl(label, ids) {
  return h('p', { class: 'b-uncounted' },
    h('span', { class: 'b-uncounted__label' }, label),
    h('span', {}, core.listText(ids.map((id) => core.nameOf(core.item(id), L)), L)));
}

function massEl(tot, water) {
  const mass = water ? tot.mass_water_g : tot.mass_g;
  const g = tot.guide;
  return h('div', { class: 'b-block b-total' },
    h('h3', { class: 'b-block__title' }, tr(water ? 'waterTitle' : 'massTitle')),
    tot.massKnown
      ? valueEl(tr('about', { v: num(mass, 0) + ' g' }), g ? flagEl(tot.overGuide, tr(tot.overGuide ? 'above' : 'within')) : null)
      : noFiguresEl(),
    g ? [
      tot.massKnown ? meterEl(mass / g.g, tot.overGuide) : null,
      h('p', { class: 'b-total__line' }, tr('guideLine', { g: num(g.g, 0), ref: g.ref, note: txt(g.note) })),
      sourcesEl([g.src])
    ] : h('p', { class: 'b-total__line' }, tr('noGuide')),
    water ? h('p', { class: 'b-total__note' }, tr('inGuideNote')) : null,
    tot.uncounted.length ? uncountedEl(tr('notCountedMass'), tot.uncounted) : null);
}

function powerEl(tot) {
  const lim = tot.powerLimit;
  return h('div', { class: 'b-block b-total' },
    h('h3', { class: 'b-block__title' }, tr('powerTitle')),
    tot.powerKnown
      ? valueEl(tr('about', { v: num(tot.power_w, 1) + ' W' }),
        lim ? flagEl(tot.overPower, tr(tot.overPower ? 'aboveSupply' : 'withinSupply')) : null)
      : noFiguresEl(),
    lim ? [
      tot.powerKnown ? meterEl(tot.power_w / lim.w, tot.overPower) : null,
      h('p', { class: 'b-total__line' }, tr('supplyLine', { w: num(lim.w), ref: lim.ref, note: txt(lim.note) })),
      sourcesEl([lim.src])
    ] : null,
    h('p', { class: 'b-total__note' }, tr('powerNote')),
    tot.uncountedPower.length ? uncountedEl(tr('notCountedPower'), tot.uncountedPower) : null);
}

const WETTED = [...BASE_WETTED, ...HOUSINGS, ...TETHERS];

function depthEl(st) {
  const dr = core.depthRating(st);
  const names = (parts) => core.listText(parts.map((p) => txt(p.name)), L);
  const src = dr.limiting.flatMap((p) => (WETTED.find((x) => x.id === p.id) || core.item(p.id) || {}).src || []);
  return h('div', { class: 'b-block b-total' },
    h('h3', { class: 'b-block__title' }, tr('depthTitle')),
    valueEl(num(dr.depth_m, 0) + ' m'),
    h('p', { class: 'b-total__line' }, tr('limitedBy', { parts: names(dr.limiting) })),
    dr.unrated.length ? h('p', { class: 'b-total__line' }, tr('unrated', { parts: names(dr.unrated) })) : null,
    sourcesEl(src));
}

/* Must-fix items and warnings show in full. Notes fold to their title; the open ones stay
   open when the sheet redraws, and every note opens for printing. */
const openNotes = new Set();

function checkEl(r) {
  const title = [h('span', { class: 'b-check__level' }, tr(r.level)), ' ', h('span', {}, r.title[L])];
  const content = [h('p', { class: 'b-check__text' }, r.text[L]), sourcesEl(r.src)];
  if (r.level !== 'info') {
    return h('li', { class: 'b-check b-check--' + r.level }, h('h4', { class: 'b-check__title' }, title), content);
  }
  return h('li', { class: 'b-check b-check--info' },
    h('details', { class: 'b-check__fold', 'data-rule': r.id, open: openNotes.has(r.id) },
      h('summary', { class: 'b-check__title' }, title),
      h('div', { class: 'b-check__body' }, content)));
}

function checksEl(rules, counts) {
  return h('div', { class: 'b-block' },
    h('h3', { class: 'b-block__title', id: 'b-checks-title', tabindex: '-1' }, tr('checks')),
    h('p', { class: 'b-checks__count' }, countsText(counts)),
    rules.length ? h('ul', { class: 'b-checks' }, rules.map(checkEl)) : h('p', {}, tr('noChecks')),
    counts.block ? h('p', { class: 'b-checks__note' }, tr('blockNote')) : null);
}

function notesEl() {
  const note = notes.trim();
  if (!note) return null;
  return h('div', { class: 'b-block b-notes-out' },
    h('h3', { class: 'b-block__title' }, tr('yourNotes')),
    h('p', {}, note));
}

function countsText(c) {
  const bits = [];
  if (c.block) bits.push(c.block === 1 ? tr('block1') : tr('blockN', { n: c.block }));
  if (c.warn) bits.push(c.warn === 1 ? tr('warn1') : tr('warnN', { n: c.warn }));
  return bits.length ? core.listText(bits, L) : tr('noWarnings');
}

/* ---------- Changes ---------- */
function onChange(e) {
  const el = e.target;
  const n = el.name;
  if (n === 'd') switchDomain(el.value);
  else if (n === 'p' || n === 'c' || n === 'h' || n === 't' || n === 'tl') update(core.selectOne(state, n, el.value));
  else if (core.LIST_KEYS.includes(n)) update(core.toggleItem(state, n, el.value, el.checked));
}

function switchDomain(d) {
  if (d === state.d) return;
  cache[state.d] = state;
  const back = cache[d];
  const next = back ? core.normalize({ ...back, j: state.j }) : core.changeDomain(state, d);
  update(next, { message: tr(back ? 'domainRestored' : 'domainChanged', { domain: txt(DOMAIN_INFO[d].phrase) }) });
}

function loadPreset(id) {
  const pr = core.preset(id);
  if (!pr) return;
  cache = {};
  update(core.applyPreset(id), { message: tr('presetLoaded', { job: txt(pr.name) }) });
}

function startOver() {
  cache = {};
  notes = '';
  textarea.value = '';
  try {
    history.replaceState(history.state, '', location.pathname + location.search);
  } catch (e) { /* the address bar keeps the old hash */ }
  hashWritten = false;
  update(core.defaultState('aerial'), { message: tr('startedOver'), keepHash: true });
}

function update(next, opts = {}) {
  const prevD = state.d;
  state = next;
  if (state.d !== prevD) renderSteps();
  syncInputs();
  const counts = renderSheet();
  if (!opts.keepHash) writeHash();
  const changed = lastCounts && (counts.block !== lastCounts.block || counts.warn !== lastCounts.warn);
  lastCounts = counts;
  if (opts.message) {
    showStatus(opts.message);
    say(opts.message + ' ' + countsText(counts) + '.');
  } else if (changed) {
    say(tr('checksNow', { counts: countsText(counts) }));
  }
}

function onHashChange() {
  const hash = location.hash;
  if (core.isBuildHash(hash)) {
    if (hash.replace(/^#/, '') === core.encodeHash(state)) return;
    const next = core.decodeHash(hash);
    const pr = PRESET_RE.test(hash) && next.j ? core.preset(next.j) : null;
    cache = {};
    update(next, { message: pr ? tr('presetLoaded', { job: txt(pr.name) }) : '' });
  } else if (hashWritten) {
    /* The skip link or another in-page anchor replaced the build. Put it back quietly. */
    writeHash();
  }
}

function writeHash() {
  try {
    history.replaceState(history.state, '', '#' + core.encodeHash(state));
    hashWritten = true;
  } catch (e) { /* some sandboxed pages refuse; the Copy link button still works */ }
}

function buildUrl() {
  return location.href.split('#')[0] + '#' + core.encodeHash(state);
}

/* ---------- Messages ---------- */
function showStatus(text, link) {
  status.replaceChildren(text, link ? ' ' : '', link || '');
}

/* Polite live region outside the sheet, so messages are read even when the mobile sheet is closed. */
function say(text) {
  clearTimeout(liveTimer);
  live.textContent = '';
  liveTimer = setTimeout(() => { live.textContent = text; }, 150);
}

/* ---------- Clipboard ---------- */
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall back below */ }
  const active = doc.activeElement;
  const buf = h('textarea', { class: 'b-copybuf', readonly: true, tabindex: '-1', 'aria-hidden': 'true' });
  buf.value = text;
  (panelOpen ? panel : doc.body).append(buf);
  buf.select();
  let ok = false;
  try {
    ok = doc.execCommand('copy');
  } catch (e) {
    ok = false;
  }
  buf.remove();
  if (active && active.focus) active.focus();
  return ok;
}

/* ---------- Mobile sheet panel ---------- */
function outside() {
  return [doc.querySelector('.skip-link'), doc.querySelector('.site-header'), doc.querySelector('.page-head'),
    form, bar, doc.querySelector('.site-footer')].filter(Boolean);
}

function openSheet() {
  if (panelOpen || !window.matchMedia(MOBILE).matches) return;
  panelOpen = true;
  renderSheet();
  sheet.classList.add('is-open');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'b-sheet-title');
  backdrop.hidden = false;
  doc.documentElement.classList.add('b-lock');
  for (const el of outside()) el.inert = true;
  closeBtn.focus();
}

function closeSheet(restoreFocus = true) {
  if (!panelOpen) return;
  panelOpen = false;
  sheet.classList.remove('is-open');
  panel.removeAttribute('role');
  panel.removeAttribute('aria-modal');
  panel.removeAttribute('aria-labelledby');
  backdrop.hidden = true;
  doc.documentElement.classList.remove('b-lock');
  for (const el of outside()) el.inert = false;
  if (restoreFocus) openBtn.focus();
}

function onKeydown(e) {
  if (!panelOpen) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeSheet();
  } else if (e.key === 'Tab') {
    const items = [...panel.querySelectorAll('a[href], button:not([disabled]), textarea, select, input')]
      .filter((el) => el.getClientRects().length && el.tabIndex >= 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && doc.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

/* Start last, after every const above is initialised. */
if (root && form) init();
