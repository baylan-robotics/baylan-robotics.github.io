/* Robot builder, page behaviour. One view at a time, like a configurator.
   Views  Start (static HTML in en/builder.html and vi/builder.html), steps 1 to 7 and
          Review and send (both drawn here).
   Rail   every view with its current value and its own must-fix items and warnings.
   Sheet  totals, checks and parts of the whole build, with Send, Copy link and Start over.
   The build lives in the URL hash, the open view in history.state (so a reload keeps it but a
   shared link does not). Totals and rules come from builder-core.mjs, text and numbers from
   builder-data.mjs. */

import {
  DOMAIN_INFO, HOUSINGS, TETHERS, TETHER_LENGTHS, BASE_WETTED, BRAND, CONTACT
} from './builder-data.mjs';
import * as core from './builder-core.mjs';

const doc = document;
const L = core.langOf(doc.documentElement.lang);
const tr = (key, vars) => core.t(key, L, vars);
const txt = (pair) => (pair ? pair[L] || pair.en : '');
const num = (n, frac = 1) => core.fmt(n, L, frac);
const MOBILE = '(max-width: 63.99rem)';
const PRESET_RE = /(?:^#|&)preset=/;
/* Steps of the current robot type (numbered per type) and the views around them. Set by renderSteps. */
let steps = core.stepsFor('aerial');
let VIEWS = ['start', ...steps.map((s) => s.key), 'send'];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

/* The step a check belongs to, so that step shows its own must-fix items and warnings.
   Checks not listed here concern the whole build. They show on the sheet and in Review and send. */
const RULE_STEP = {
  'mass-guide': 'p', 'water-guide': 'p', 'power-indoor': 'p', 'uw-pilot': 'p', 'regulator-6s': 'c',
  'X4-nav': 's', 'dvl-surge': 's', 'R1-spray': 'm', 'R2-washdown': 'm', 'R4-pesticide': 'm',
  'R23-satellite': 'r', 'tether-range': 'r', 'tether-reel': 'k', 'kit-changed': 'f', 'parts-changed': 'f'
};
/* A radio check (R18-<part>) shows on the step of its part, a radio link in 5 or the radar in 3,
   and an accelerator check (accel-host-<part>) on the accelerator step. */
const stepOfRule = (id) => RULE_STEP[id] || (id.indexOf('R18-') === 0 ? (core.item(id.slice(4)) || { step: 'r' }).step
  : id.indexOf('accel-host-') === 0 ? 'a' : '');
const stepOf = (key) => steps.find((s) => s.key === key) || null;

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
let view = 'start';
let rules = [];
let counts = { block: 0, warn: 0, info: 0 };
let loadedJob = '';      /* job just loaded, shown in Start until the next change */
let startNote = '';      /* message shown in Start after a type switch or a fresh start */
let hashWritten = false;
let liveTimer = 0;
let notesTimer = 0;
let panelOpen = false;

/* ---------- Elements ---------- */
const root = doc.querySelector('[data-builder]');
const form = doc.getElementById('b-form');
let rail, railList, railItems, viewsBox, loadedBox, sendView, sendChecks, sendStatus, textarea;
let sheet, body, sheetStatus, live, bar, barCounts, openBtn, closeBtn, panel, backdrop;
let actMail, actCopy, actZalo, actPrint;

function init() {
  rail = root.querySelector('[data-rail]');
  viewsBox = root.querySelector('[data-steps]');
  loadedBox = root.querySelector('[data-loaded]');
  sheet = root.querySelector('[data-sheet]');
  doc.getElementById('b-view-start').append(pagerEl('start'));
  buildRail();
  buildSend();
  buildSheet();
  buildBar();
  live = h('div', { class: 'visually-hidden', 'aria-live': 'polite', 'aria-atomic': 'true' });
  root.append(live);

  const hash = location.hash;
  let message = '';
  if (core.isBuildHash(hash)) {
    state = core.decodeHash(hash);
    const pr = PRESET_RE.test(hash) && state.j ? core.preset(state.j) : null;
    if (pr) {
      loadedJob = pr.id;
      message = tr('presetLoaded', { job: txt(pr.name) });
    }
    writeHash();
  }
  const saved = history.state && history.state.bView;
  if (!loadedJob && VIEWS.includes(saved)) view = saved;
  renderSteps();
  syncInputs();
  refresh();
  showView(view);
  root.hidden = false;
  bar.hidden = false;
  centreRail();
  if (message) say(message + ' ' + countsText(counts) + '.');

  form.addEventListener('change', onChange);
  form.addEventListener('submit', (e) => e.preventDefault());
  root.addEventListener('click', (e) => {
    const zoom = e.target.closest('[data-zoom]');
    if (zoom && root.contains(zoom)) { openPhoto(zoom.getAttribute('data-zoom')); return; }
    const el = e.target.closest('[data-preset], [data-go], [data-jump]');
    if (!el || !root.contains(el)) return;
    if (el.hasAttribute('data-preset')) loadPreset(el.getAttribute('data-preset'));
    else if (el.hasAttribute('data-go')) go(el.getAttribute('data-go'));
    else jumpToChecks();
  });
  window.addEventListener('hashchange', onHashChange);
  body.addEventListener('toggle', (e) => {
    const id = e.target.getAttribute && e.target.getAttribute('data-rule');
    if (!id) return;
    if (e.target.open) openNotes.add(id);
    else openNotes.delete(id);
  }, true);
  window.addEventListener('beforeprint', () => {
    redrawSheet();
    for (const d of body.querySelectorAll('details')) d.open = true;
  });
  window.addEventListener('afterprint', () => redrawSheet());
  doc.addEventListener('keydown', onKeydown);
  const mq = window.matchMedia(MOBILE);
  const onMq = (e) => { if (!e.matches) closeSheet(false); };
  if (mq.addEventListener) mq.addEventListener('change', onMq);
  else if (mq.addListener) mq.addListener(onMq);
}

/* ---------- Rail ---------- */
function buildRail() {
  railList = h('ol', { class: 'b-rail__list' });
  railItems = {};
  for (const key of VIEWS) {
    const step = stepOf(key);
    const kind = step ? 'step' : key;
    const value = key === 'send' ? null : h('span', { class: 'b-rail__value' });
    const flag = h('span', { class: 'b-rail__flag', hidden: true });
    const btn = h('button', { class: 'b-rail__btn b-rail__btn--' + kind, type: 'button', 'data-go': key },
      step ? [h('span', { class: 'b-rail__n' }, String(step.n)), ' '] : null,
      h('span', { class: 'b-rail__text' },
        h('span', { class: 'b-rail__name' }, step ? txt(step.name) : tr(key === 'start' ? 'startView' : 'sendView')),
        value ? [' ', value] : null, ' ', flag));
    railItems[key] = { btn, value, flag };
    railList.append(h('li', { class: 'b-rail__item b-rail__item--' + kind }, btn));
  }
  rail.replaceChildren(railList);
}

function railValue(key) {
  const st = state;
  if (key === 'start') return txt(DOMAIN_INFO[st.d].name) + (st.j ? ', ' + txt(core.preset(st.j).name) : '');
  if (key === 'p') return core.nameOf(core.platform(st.p), L) + (st.d === 'underwater' ? ', ' + core.nameOf(core.housing(st.h), L) : '');
  if (key === 'c') return core.nameOf(core.item(st.c), L);
  const names = st[key].map((id) => core.nameOf(core.item(id), L));
  if (st.d === 'underwater' && key === 'r') names.unshift(core.nameOf(core.tether(st.t), L) + ', ' + num(st.tl, 0) + ' m');
  return names.length ? names.join(', ') : tr('none');
}

function stepRules(key) {
  return rules.filter((r) => r.level !== 'info' && stepOfRule(r.id) === key);
}

function renderRail() {
  for (const key of VIEWS) {
    const it = railItems[key];
    if (it.value) it.value.textContent = railValue(key);
    const c = core.ruleCounts(stepOf(key) ? stepRules(key) : []);
    it.flag.hidden = !(c.block || c.warn);
    it.flag.textContent = c.block || c.warn ? countsText(c) : '';
    it.btn.classList.toggle('b-rail__btn--block', c.block > 0);
    it.btn.classList.toggle('b-rail__btn--warn', !c.block && c.warn > 0);
  }
}

/* In the narrow layout the rail scrolls sideways. Keep the open view in the middle of it. */
function centreRail() {
  if (railList.scrollWidth <= railList.clientWidth + 1) return;
  const li = railItems[view].btn.parentElement;
  railList.scrollLeft = li.offsetLeft - (railList.clientWidth - li.offsetWidth) / 2;
}

/* ---------- Views ---------- */
function viewName(key) {
  const step = stepOf(key);
  if (step) return step.n + ' ' + txt(step.name);
  return tr(key === 'start' ? 'startView' : 'sendView');
}

function pagerEl(key) {
  const i = VIEWS.indexOf(key);
  const prev = VIEWS[i - 1];
  const next = VIEWS[i + 1];
  const btn = (to, dir, cls) => h('button', { class: 'btn b-pager__btn ' + cls, type: 'button', 'data-go': to },
    h('span', { class: 'b-pager__dir' }, tr(dir)), ' ', h('span', { class: 'b-pager__name' }, viewName(to)));
  return h('div', { class: 'b-pager' },
    prev ? btn(prev, 'back', 'btn--secondary b-pager__btn--back') : null,
    next ? btn(next, 'next', 'btn--primary b-pager__btn--next') : null);
}

function applyView() {
  for (const sec of viewsBox.children) {
    if (sec.hasAttribute('data-view')) sec.hidden = sec.getAttribute('data-view') !== view;
  }
  for (const key of VIEWS) {
    if (key === view) railItems[key].btn.setAttribute('aria-current', 'step');
    else railItems[key].btn.removeAttribute('aria-current');
  }
}

/* Open a view. With focus, move to its heading and bring the top of the builder into view. */
function showView(key, opts = {}) {
  view = VIEWS.includes(key) ? key : 'start';
  applyView();
  try {
    history.replaceState(Object.assign({}, history.state, { bView: view }), '');
  } catch (e) { /* the view is just not kept on reload */ }
  centreRail();
  if (!opts.focus) return;
  const sec = viewsBox.querySelector('[data-view="' + view + '"]');
  const head = sec && sec.querySelector('.b-view__title');
  const header = doc.querySelector('.site-header');
  const offset = (header ? header.getBoundingClientRect().height : 0) + 16;
  const top = Math.max(0, root.getBoundingClientRect().top + window.scrollY - offset);
  if (window.scrollY > top + 2) window.scrollTo({ top, behavior: REDUCED.matches ? 'auto' : 'smooth' });
  if (head) head.focus({ preventScroll: true });
}

function go(key) {
  if (panelOpen) closeSheet(false);
  showView(key, { focus: true });
}

/* Steps 1 to 7. Drawn again when the robot type changes, because the options differ. */
function renderSteps() {
  steps = core.stepsFor(state.d);
  VIEWS = ['start', ...steps.map((s) => s.key), 'send'];
  if (!VIEWS.includes(view)) view = 'start';
  buildRail();
  for (const old of viewsBox.querySelectorAll('.b-view--step')) old.remove();
  sendView.before(...steps.map(stepEl));
  applyView();
}

function stepEl(step) {
  const id = 'b-step-' + step.key;
  const water = state.d === 'underwater';
  const hint = txt(step.hint) + (water && step.key === 'r' ? ' ' + tr('tetherHint') : '');
  const type = step.multi ? 'checkbox' : 'radio';
  const list = core.optionsFor(state.d, step.key);
  const card = (o) => optionEl(step.key, type, o, step.key === 'p' ? platformInfo(o) : itemInfo(o));
  /* Most steps come in groups (frame, motors, cameras, LiDAR, ...), like the part categories of a
     drone shop. A group with nothing for this robot type is left out. */
  const kinds = core.kindsFor(state.d, step.key);
  const opts = kinds
    ? kinds.map((k) => subGroup([txt(k.name), optionalTag(k)], k.options.map(card)))
    : h('div', { class: 'b-opts' }, list.map(card));
  return h('section', { class: 'b-view b-view--step', id, 'data-view': step.key, 'aria-labelledby': id + '-title' },
    h('fieldset', { class: 'b-step', 'aria-describedby': id + '-hint' },
      h('legend', { class: 'b-step__legend' },
        h('h2', { class: 'b-view__title', id: id + '-title', tabindex: '-1' },
          h('span', { class: 'b-view__n' }, String(step.n)), ' ', txt(step.name), optionalTag(step))),
      h('p', { class: 'b-view__hint', id: id + '-hint' }, hint),
      h('div', { class: 'b-stepchecks', 'data-step-checks': step.key }),
      water && step.key === 'p' ? inDevNotice() : null,
      opts,
      water && step.key === 'p' ? subGroup(tr('housing'), HOUSINGS.map((x) => optionEl('h', 'radio', x, housingInfo(x)))) : null,
      water && step.key === 'm' ? h('div', { class: 'b-step__note' },
        h('p', {}, tr('lightsNote')), sourcesEl([(core.platform(state.p).guide || {}).src])) : null,
      water && step.key === 'r' ? tetherGroup() : null),
    pagerEl(step.key));
}

/* A step or group a working robot can do without carries a quiet (optional) after its name. */
const optionalTag = (x) => (x.optional ? [' ', h('span', { class: 'b-optional' }, tr('optional'))] : null);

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

/* One option card. The label stretches over the whole card, so a click anywhere toggles it.
   A part with img (a path under assets/img, such as parts/d435i.webp) shows its photo on top. */
function optionEl(name, type, o, info) {
  const id = 'b-' + name + '-' + o.id;
  const details = [];
  if (o.desc) details.push(h('p', { class: 'b-opt__desc' }, txt(o.desc)));
  if (info.facts.length) details.push(factsEl(info.facts));
  for (const note of info.notes || []) details.push(h('p', { class: 'b-opt__note' }, note));
  if (o.img) zoomable.set(id, o);
  return h('div', { class: 'b-opt' + (o.img ? ' b-opt--img' : '') },
    o.img ? h('button', { class: 'b-opt__zoom', type: 'button', 'data-zoom': id, 'aria-label': tr('viewPhoto', { name: txt(o.name) }) },
      h('img', { class: 'b-opt__img', src: '../assets/img/' + o.img, alt: '', loading: 'lazy', decoding: 'async' }),
      h('span', { class: 'b-opt__zoom-icon', 'aria-hidden': 'true' })) : null,
    h('input', {
      class: 'b-opt__input', type, name, id, value: String(o.id),
      'aria-describedby': details.length ? id + '-d' : null
    }),
    h('label', { class: 'b-opt__label', for: id }, h('span', {}, txt(o.name)), info.tag ? [' ', info.tag] : null),
    details.length ? h('div', { class: 'b-opt__body', id: id + '-d' }, details) : null,
    sourcesEl(info.src),
    o.credit ? creditEl(o.credit) : null);
}

/* Larger view of a part photo. The thumbnail is a button above the card's label, so a click on the
   photo opens this view and does not tick the option. The 800x600 copy in parts/large has the same
   framing as the card. A native dialog gives Esc, focus inside and focus back to the photo on close;
   a click outside the photo closes it too. */
const zoomable = new Map();   /* option element id -> catalog item, filled as cards are drawn */
let photoView = null;

function photoDialog() {
  if (photoView) return photoView;
  const img = h('img', { class: 'b-photo__img', alt: '', width: '800', height: '600' });
  const title = h('p', { class: 'b-photo__title', id: 'b-photo-title' });
  const credit = h('div', { class: 'b-photo__credit' });
  const close = h('button', { class: 'b-photo__close', type: 'button', 'aria-label': tr('close'), autofocus: true });
  const d = h('dialog', { class: 'b-photo', 'aria-labelledby': 'b-photo-title' },
    h('figure', { class: 'b-photo__fig' }, img, h('figcaption', { class: 'b-photo__cap' }, title, credit)), close);
  close.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { img.removeAttribute('src'); });
  doc.body.append(d);
  photoView = { d, img, title, credit };
  return photoView;
}

function openPhoto(key) {
  const o = zoomable.get(key);
  if (!o) return;
  const v = photoDialog();
  v.img.src = '../assets/img/' + o.img.replace(/^parts\//, 'parts/large/');
  v.img.alt = txt(o.name);
  v.title.textContent = txt(o.name);
  v.credit.replaceChildren(o.credit ? creditEl(o.credit) : '');
  v.d.showModal();
}

/* Credit for a part photo. A maker or shop image links to the page it came from, and says "Example image"
   when it shows a typical item for a generic part. A Wikimedia Commons photo names its author and licence,
   and says "Example photo" unless it shows this very product. */
function creditEl(c) {
  if (!c.license) return h('p', { class: 'b-credit' }, h('a', { href: c.src, rel: 'noopener' },
    tr(c.exact === false ? 'imageExample' : 'imageFrom', { by: c.by })));
  return h('p', { class: 'b-credit' }, tr(c.exact ? 'photoBy' : 'photoExample'), ' ',
    h('a', { href: c.src, rel: 'noopener' }, c.by), ', ',
    c.licenseUrl ? h('a', { href: c.licenseUrl, rel: 'license noopener' }, c.license) : c.license);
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
  else if (it.wetted) facts.push({ label: tr('depth'), value: tr('notPublished') });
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

/* Must-fix items and warnings of one step, at the top of that step. */
function renderStepChecks() {
  for (const box of viewsBox.querySelectorAll('[data-step-checks]')) {
    const list = stepRules(box.getAttribute('data-step-checks'));
    box.replaceChildren(...(list.length ? [h('ul', { class: 'b-checks' }, list.map(checkEl))] : []));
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

/* What Start says after a job, a type switch or a fresh start. */
function renderLoaded() {
  const pr = loadedJob ? core.preset(loadedJob) : null;
  if (pr) {
    loadedBox.replaceChildren(
      h('p', { class: 'b-loaded__text' }, tr('presetLoaded', { job: txt(pr.name) })),
      h('div', { class: 'b-loaded__actions' },
        h('button', { class: 'btn btn--primary', type: 'button', 'data-go': 'p' }, tr('reviewParts')),
        h('button', { class: 'btn btn--secondary', type: 'button', 'data-go': 'send' }, tr('sendBuild'))));
  } else if (startNote) {
    loadedBox.replaceChildren(h('p', { class: 'b-loaded__text' }, startNote));
  } else {
    loadedBox.replaceChildren();
  }
  loadedBox.hidden = !pr && !startNote;
}

/* ---------- Review and send ---------- */
function buildSend() {
  textarea = h('textarea', {
    class: 'b-textarea', id: 'b-notes', name: 'notes', rows: 5, maxlength: 800,
    'aria-describedby': 'b-notes-hint'
  });
  actMail = h('a', { class: 'btn btn--primary', href: 'mailto:' + CONTACT.email }, tr('email'));
  actZalo = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('zalo'));
  actCopy = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('copyLink'));
  actPrint = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('print'));
  sendChecks = h('div', { class: 'b-review' });
  sendStatus = h('p', { class: 'b-status' });
  sendView = h('section', { class: 'b-view b-view--send', id: 'b-view-send', 'data-view': 'send', 'aria-labelledby': 'b-send-title' },
    h('h2', { class: 'b-view__title', id: 'b-send-title', tabindex: '-1' }, tr('sendView')),
    h('p', { class: 'b-view__hint' }, tr('sendHint')),
    sendChecks,
    h('div', { class: 'b-field b-field--notes' },
      h('label', { class: 'b-field__label', for: 'b-notes' }, tr('notesLabel')),
      textarea,
      h('p', { class: 'b-field__hint', id: 'b-notes-hint' }, tr('notesPrivacy'))),
    h('div', { class: 'b-send' }, actMail, actZalo, actCopy, actPrint),
    sendStatus,
    h('p', { class: 'b-disclaimer' }, tr('disclaimer')),
    pagerEl('send'));
  viewsBox.append(sendView);

  textarea.addEventListener('input', () => {
    notes = textarea.value;
    clearTimeout(notesTimer);
    notesTimer = setTimeout(redrawSheet, 250);
  });
  actMail.addEventListener('click', () => {
    actMail.href = core.mailtoUrl(state, L, notes, { url: buildUrl() });
    showStatus(sendStatus, tr('emailOpening'));
    say(tr('emailOpening'));
  });
  actCopy.addEventListener('click', () => copyLink(sendStatus));
  actZalo.addEventListener('click', async () => {
    const text = core.capText(core.summaryText(state, L, notes, { url: buildUrl() }), L);
    const ok = await copyText(text);
    const msg = tr(ok ? 'zaloCopied' : 'zaloFailed');
    showStatus(sendStatus, msg, ok ? h('a', { href: CONTACT.zalo, rel: 'noopener' }, tr('openZalo')) : null);
    say(msg);
  });
  actPrint.addEventListener('click', () => window.print());
}

/* Must-fix items and warnings of the whole build, each with a way back to its step. */
function renderReview() {
  const list = rules.filter((r) => r.level !== 'info');
  sendChecks.replaceChildren(
    h('h3', { class: 'b-sub__title' }, tr('beforeSend')),
    list.length
      ? h('ul', { class: 'b-review__list' }, list.map((r) => {
        const key = stepOfRule(r.id);
        return h('li', { class: 'b-review__item b-review__item--' + r.level },
          h('p', { class: 'b-review__title' }, h('span', { class: 'b-check__level' }, tr(r.level)), ' ', r.title[L]),
          key ? h('button', { class: 'b-review__go', type: 'button', 'data-go': key }, tr('openStep', { step: viewName(key) })) : null);
      }))
      : h('p', { class: 'b-review__none' }, tr('noChecks')),
    /* replaceChildren would print a null as the text "null", so leave the note out instead */
    ...(counts.block ? [h('p', { class: 'b-checks__note' }, tr('blockNote'))] : []));
}

async function copyLink(statusEl) {
  const ok = await copyText(buildUrl());
  const msg = tr(ok ? 'linkCopied' : 'copyFailed');
  showStatus(statusEl, msg);
  say(msg);
}

/* ---------- Build sheet ---------- */
function buildSheet() {
  closeBtn = h('button', { class: 'btn btn--secondary b-sheet__close', type: 'button' }, tr('close'));
  body = h('div', { class: 'b-sheet__body' });
  const send = h('button', { class: 'btn btn--primary b-actions__main', type: 'button', 'data-go': 'send' }, tr('sendBuild'));
  const copy = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('copyLink'));
  const reset = h('button', { class: 'btn btn--secondary', type: 'button' }, tr('startOver'));
  sheetStatus = h('p', { class: 'b-status' });
  panel = h('div', { class: 'b-sheet__panel', id: 'b-sheet-panel' },
    h('div', { class: 'b-sheet__head' },
      h('h2', { class: 'b-sheet__title', id: 'b-sheet-title' }, tr('sheet')),
      closeBtn),
    body,
    h('div', { class: 'b-sheet__foot' },
      h('div', { class: 'b-actions' }, send, copy, reset),
      sheetStatus));
  sheet.append(panel);

  closeBtn.addEventListener('click', () => closeSheet());
  copy.addEventListener('click', () => copyLink(sheetStatus));
  reset.addEventListener('click', startOver);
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

/* Everything that follows from the build. Called after every change. */
function refresh() {
  const tot = core.totals(state);
  rules = core.evaluateRules(state, { totals: tot });
  counts = core.ruleCounts(rules);
  renderSheet(tot);
  renderRail();
  renderStepChecks();
  renderReview();
  renderLoaded();
}

const redrawSheet = () => renderSheet(core.totals(state));

function renderSheet(tot) {
  const st = state;
  const water = st.d === 'underwater';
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

/* Job, robot type and a count of checks that jumps to the full list.
   One pill per level, so "2 must fix" and "1 warning" wrap as whole pills in the narrow column. */
function metaEl(st, c) {
  const pill = (level, text) => h('span', { class: 'b-jump__pill' + (level ? ' b-jump__pill--' + level : '') }, text);
  const pills = [];
  if (c.block) pills.push(pill('block', c.block === 1 ? tr('block1') : tr('blockN', { n: c.block })), ' ');
  if (c.warn) pills.push(pill('warn', c.warn === 1 ? tr('warn1') : tr('warnN', { n: c.warn })));
  if (!pills.length) pills.push(pill('', tr('noWarnings')));
  return h('dl', { class: 'b-meta' },
    st.j ? row(tr('job'), txt(core.preset(st.j).name)) : null,
    row(tr('robotType'), [txt(DOMAIN_INFO[st.d].name), st.d === 'underwater' ? [' ', statusTag()] : null]),
    row(tr('checks'), h('button', { class: 'b-jump', type: 'button', 'data-jump': '', 'aria-label': countsText(c) }, pills)));
}

function jumpToChecks() {
  const target = body.querySelector('#b-checks-title');
  if (!target) return;
  body.scrollTop += target.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  target.focus({ preventScroll: true });
}

/* Parts by step. Each step name opens that step. */
function partsEl(st, water) {
  const groups = [[steps[0], [core.nameOf(core.platform(st.p), L), water ? core.nameOf(core.housing(st.h), L) : null]]];
  for (const step of steps.slice(1)) {
    const ids = step.key === 'c' ? [st.c] : st[step.key];
    const names = ids.map((id) => core.nameOf(core.item(id), L));
    if (water && step.key === 'r') names.unshift(core.nameOf(core.tether(st.t), L) + ', ' + num(st.tl, 0) + ' m');
    groups.push([step, names]);
  }
  return h('div', { class: 'b-block' },
    h('h3', { class: 'b-block__title' }, tr('partsTitle')),
    h('dl', { class: 'b-parts' }, groups.map(([step, names]) => {
      const list = names.filter(Boolean);
      return h('div', {},
        h('dt', {}, h('button', { class: 'b-partlink', type: 'button', 'data-go': step.key },
          step.n + ' ' + txt(step.name), h('span', { class: 'visually-hidden' }, ', ' + tr('change')))),
        h('dd', {}, list.length ? h('ul', {}, list.map((x) => h('li', {}, x))) : h('span', { class: 'b-none' }, tr('none'))));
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
  return h('p', { class: 'b-total__value' }, h('span', {}, text), flag ? [' ', flag] : null);
}

/* Shown instead of a 0 total when no listed module has a published figure. */
const noFiguresEl = () => h('p', { class: 'b-total__value b-total__value--none' }, tr('noFigures'));

function uncountedEl(label, ids) {
  return h('p', { class: 'b-uncounted' },
    h('span', { class: 'b-uncounted__label' }, label), ' ',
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

function checksEl(list, c) {
  return h('div', { class: 'b-block' },
    h('h3', { class: 'b-block__title', id: 'b-checks-title', tabindex: '-1' }, tr('checks')),
    h('p', { class: 'b-checks__count' }, countsText(c)),
    list.length ? h('ul', { class: 'b-checks' }, list.map(checkEl)) : h('p', {}, tr('noChecks')),
    c.block ? h('p', { class: 'b-checks__note' }, tr('blockNote')) : null);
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
  const message = tr(back ? 'domainRestored' : 'domainChanged', { domain: txt(DOMAIN_INFO[d].phrase) });
  update(next, { message, note: message });
}

function loadPreset(id) {
  const pr = core.preset(id);
  if (!pr) return;
  cache = {};
  loadedJob = id;
  update(core.applyPreset(id), { message: tr('presetLoaded', { job: txt(pr.name) }), keepLoaded: true });
  loadedBox.scrollIntoView({ block: 'nearest', behavior: REDUCED.matches ? 'auto' : 'smooth' });
}

function startOver() {
  cache = {};
  notes = '';
  textarea.value = '';
  try {
    history.replaceState(history.state, '', location.pathname + location.search);
  } catch (e) { /* the address bar keeps the old hash */ }
  hashWritten = false;
  showStatus(sendStatus, '');
  showStatus(sheetStatus, '');
  update(core.defaultState('aerial'), { message: tr('startedOver'), note: tr('startedOver'), keepHash: true });
  go('start');
}

function update(next, opts = {}) {
  const prevD = state.d;
  const prev = counts;
  state = next;
  if (!opts.keepLoaded) loadedJob = '';
  startNote = opts.note || '';
  if (state.d !== prevD) renderSteps();
  syncInputs();
  refresh();
  if (!opts.keepHash) writeHash();
  const changed = counts.block !== prev.block || counts.warn !== prev.warn;
  if (opts.message) say(opts.message + ' ' + countsText(counts) + '.');
  else if (changed) say(tr('checksNow', { counts: countsText(counts) }));
}

function onHashChange() {
  const hash = location.hash;
  if (core.isBuildHash(hash)) {
    if (hash.replace(/^#/, '') === core.encodeHash(state)) return;
    const next = core.decodeHash(hash);
    const pr = PRESET_RE.test(hash) && next.j ? core.preset(next.j) : null;
    cache = {};
    loadedJob = pr ? pr.id : '';
    update(next, { message: pr ? tr('presetLoaded', { job: txt(pr.name) }) : '', keepLoaded: true });
    if (pr) go('start');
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
function showStatus(el, text, link) {
  el.replaceChildren(text, link ? ' ' : '', link || '');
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
    rail, form, bar, doc.querySelector('.site-footer')].filter(Boolean);
}

function openSheet() {
  if (panelOpen || !window.matchMedia(MOBILE).matches) return;
  panelOpen = true;
  redrawSheet();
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
