/* Robot builder logic. Pure functions, no DOM, so Node tests can run them.

   URL hash, version 1. Short readable keys.
     v   format version, always 1
     d   robot type, aerial | ground | underwater
     j   job preset the build started from (optional)
     p   platform id            c   onboard computer id
     f   robot parts (drone parts on aerial builds)        a   AI accelerators
     s   navigation sensors     m   mission payload        r   communication
     k   power and field kit    w   software and support   (f a s m r k w are comma lists, may be empty)
     h   housing id, t tether id, tl tether length in metres (underwater only)
   Example  #v=1&d=aerial&p=quad-500&c=nx16&s=d435i,gnss&m=&r=sik100&k=&w=slam
   Short forms  #preset=<job id> loads a job, #d=<robot type> loads that type's suggested parts.
   Anything unknown, invalid or from another robot type is dropped, never thrown. */

import {
  DOMAINS, DOMAIN_INFO, STEPS, KINDS, PLATFORMS, ITEMS, HOUSINGS, TETHERS, TETHER_LENGTHS,
  BASE_WETTED, PRESETS, DEFAULTS, UI, RULES, BRAND, CONTACT
} from './builder-data.mjs';

export const LIST_KEYS = ['f', 'a', 's', 'm', 'r', 'k', 'w'];
const ONE_KEYS = ['p', 'c'];
const LEVEL_ORDER = { block: 0, warn: 1, info: 2 };
const HASH_KEYS = new Set(['v', 'd', 'j', 'p', 'c', 'f', 'a', 's', 'm', 'r', 'k', 'w', 'h', 't', 'tl', 'preset']);
export const MAIL_CAP = 1800;
/* Nominal pack voltage at 3.7 V per cell (assumption B6 in ref-gap-3-builder-data). */
const PACK_V = { '4S': 14.8, '6S': 22.2 };
/* Robot parts that change what the reference machine of a ground or underwater platform carries */
const BODY_KINDS = new Set(['frame', 'motor', 'wheel', 'thruster']);

const ITEM = new Map(ITEMS.map((it) => [it.id, it]));
const ORDER = new Map(ITEMS.map((it, i) => [it.id, i]));

/* ---------- Lookups and text helpers ---------- */
export const item = (id) => ITEM.get(id) || null;
export const platform = (id) => PLATFORMS.find((p) => p.id === id) || null;
export const preset = (id) => PRESETS.find((p) => p.id === id) || null;
export const housing = (id) => HOUSINGS.find((h) => h.id === id) || null;
export const tether = (id) => TETHERS.find((x) => x.id === id) || null;
export const langOf = (lang) => (lang === 'vi' ? 'vi' : 'en');
export const nameOf = (x, lang) => (x && x.name ? x.name[langOf(lang)] || x.name.en : '');

/* Replace {key} with vars.key. A missing value becomes an empty string. */
export function fill(str, vars = {}) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? '' : String(vars[k])));
}

/* Interface string by key, in the page language. */
export function t(key, lang, vars) {
  const entry = UI[key];
  return entry ? fill(entry[langOf(lang)] || entry.en, vars) : key;
}

/* Number in the reader's convention. English 1,200.5 and Vietnamese 1.200,5 */
export function fmt(n, lang, maxFrac = 1) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '';
  return new Intl.NumberFormat(langOf(lang) === 'vi' ? 'vi-VN' : 'en-GB', { maximumFractionDigits: maxFrac }).format(n);
}

/* "A, B and C" or "A, B và C" */
export function listText(arr, lang) {
  try {
    return new Intl.ListFormat(langOf(lang) === 'vi' ? 'vi' : 'en-GB', { type: 'conjunction' }).format(arr);
  } catch (e) {
    return arr.join(', ');
  }
}

const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

/* ---------- Options and state ---------- */

/* What a step offers for one robot type. p lists platforms, other keys list items. */
export function optionsFor(domain, key) {
  if (key === 'p') return PLATFORMS.filter((p) => p.domain === domain);
  return ITEMS.filter((it) => it.step === key && !it.hidden && it.domains.includes(domain));
}

/* The steps of one robot type, numbered from 1, with the name and hint of that type. A step
   limited to other types, or with nothing to offer, is left out. */
export function stepsFor(domain) {
  const d = DOMAINS.includes(domain) ? domain : 'aerial';
  return STEPS.filter((s) => (!s.domains || s.domains.includes(d)) && (s.key === 'p' || optionsFor(d, s.key).length))
    .map(({ byDomain, ...s }, i) => ({ ...s, ...((byDomain || {})[d] || {}), n: i + 1 }));
}

/* Groups of a step for one robot type, with that type's group name, each with its options.
   A group with nothing for this type is left out. null for a step without groups. */
export function kindsFor(domain, key) {
  if (!KINDS[key]) return null;
  const list = optionsFor(domain, key);
  return KINDS[key].map(({ byDomain, ...k }) => ({ ...k, ...((byDomain || {})[domain] || {}), options: list.filter((o) => o.kind === k.key) }))
    .filter((k) => k.options.length);
}

function validFor(domain, key, id) {
  if (key === 'p') {
    const p = platform(id);
    return !!p && p.domain === domain;
  }
  const it = item(id);
  return !!it && !it.hidden && it.step === key && it.domains.includes(domain);
}

/* Keep valid ids once each, drop a second member of an exclusive group, sort in catalog order. */
function cleanList(domain, key, ids) {
  const out = [];
  const groups = new Set();
  for (const id of ids) {
    if (typeof id !== 'string' || out.includes(id) || !validFor(domain, key, id)) continue;
    const g = item(id).group;
    if (g) {
      if (groups.has(g)) continue;
      groups.add(g);
    }
    out.push(id);
  }
  return out.sort((a, b) => ORDER.get(a) - ORDER.get(b));
}

/* Drone parts of the platform's reference kit that the catalog can show. */
export function kitFor(domain, p) {
  const plat = platform(p);
  return cleanList(domain, 'f', (plat && plat.kit) || []);
}

export function defaultState(domain = 'aerial') {
  const d = DOMAINS.includes(domain) ? domain : 'aerial';
  const def = DEFAULTS[d];
  const st = { d, j: '', p: def.p, c: def.c };
  for (const k of LIST_KEYS) st[k] = [...def[k]];
  if (!def.f.length) st.f = kitFor(d, def.p);
  if (d === 'underwater') Object.assign(st, { h: def.h, t: def.t, tl: def.tl });
  return st;
}

/* Turn any object into a valid state. Missing parts take the type's suggested parts. */
export function normalize(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const d = DOMAINS.includes(src.d) ? src.d : 'aerial';
  const base = defaultState(d);
  const st = { d, j: preset(src.j) ? src.j : '' };
  for (const k of ONE_KEYS) st[k] = validFor(d, k, src[k]) ? src[k] : base[k];
  for (const k of LIST_KEYS) st[k] = Array.isArray(src[k]) ? cleanList(d, k, src[k]) : base[k];
  if (!Array.isArray(src.f)) st.f = kitFor(d, st.p);
  if (d === 'underwater') {
    st.h = housing(src.h) ? src.h : base.h;
    st.t = tether(src.t) ? src.t : base.t;
    st.tl = TETHER_LENGTHS.includes(Number(src.tl)) ? Number(src.tl) : base.tl;
  }
  return st;
}

export function applyPreset(id) {
  const pr = preset(id);
  return pr ? normalize({ ...pr, j: pr.id }) : defaultState();
}

/* A new robot type resets the parts (they differ per type) but keeps the job. */
export function changeDomain(state, domain) {
  const cur = normalize(state);
  if (!DOMAINS.includes(domain) || domain === cur.d) return cur;
  return { ...defaultState(domain), j: cur.j };
}

/* Single choices. p and c for every type, h, t and tl for underwater builds. */
export function selectOne(state, key, value) {
  const st = normalize(state);
  if (ONE_KEYS.includes(key)) {
    if (validFor(st.d, key, value)) {
      /* a new platform brings its own kit parts */
      if (key === 'p' && value !== st.p) st.f = kitFor(st.d, value);
      st[key] = value;
    }
  } else if (st.d === 'underwater') {
    if (key === 'h' && housing(value)) st.h = value;
    if (key === 't' && tether(value)) st.t = value;
    if (key === 'tl' && TETHER_LENGTHS.includes(Number(value))) st.tl = Number(value);
  }
  return st;
}

/* Multi choices. on = true adds, false removes, undefined flips. Adding a member of an
   exclusive group (one telemetry radio) removes the other member. */
export function toggleItem(state, key, id, on) {
  const st = normalize(state);
  if (!LIST_KEYS.includes(key) || !validFor(st.d, key, id)) return st;
  const want = on === undefined ? !st[key].includes(id) : !!on;
  let list = st[key].filter((x) => x !== id);
  if (want) {
    const g = item(id).group;
    if (g) list = list.filter((x) => item(x).group !== g);
    list.push(id);
  }
  st[key] = cleanList(st.d, key, list);
  return st;
}

export function selectedItems(state) {
  const st = normalize(state);
  return [...st.f, st.c, ...st.a, ...st.s, ...st.m, ...st.r, ...st.k, ...st.w].map(item).filter(Boolean);
}

/* Platform, items, and housing plus tether for underwater builds. */
export function partCount(state) {
  const st = normalize(state);
  return 1 + selectedItems(st).length + (st.d === 'underwater' ? 2 : 0);
}

/* True when the flight pack is above the computer carrier input (6S on the Jetson baseboard). */
export function needsRegulator(state) {
  const st = normalize(state);
  const pack = PACK_V[platform(st.p).pack];
  const vin = (item(st.c) || {}).vin;
  return !!(pack && vin && pack > vin[1]);
}

/* ---------- Totals ---------- */

/* Sums over parts carried on the robot. Null figures are never guessed; their ids go to
   uncounted (mass) or uncountedPower. Underwater sums weight in water and skips parts that
   the reference vehicle already holds inside its guide figure. */
export function totals(state) {
  const st = normalize(state);
  const plat = platform(st.p);
  const water = st.d === 'underwater';
  /* the drone's own frame, motors and flight pack sit inside the platform guide, not on top of it */
  const onboard = selectedItems(st).filter((it) => it.onboard !== false && !it.airframe);
  let mass = 0;
  let power = 0;
  let massParts = 0;
  let powerParts = 0;
  const uncounted = [];
  const uncountedPower = [];
  for (const it of onboard) {
    if (!(water && it.inGuide)) {
      const v = water ? it.mass_water_g : it.mass_g;
      if (v == null) uncounted.push(it.id);
      else {
        mass += v;
        massParts += 1;
      }
    }
    if (it.noLoad) continue;
    if (it.power_w == null) uncountedPower.push(it.id);
    else {
      power += it.power_w;
      powerParts += 1;
    }
  }
  if (needsRegulator(st)) uncounted.push('ubec');
  mass = round(mass, 1);
  power = round(power, 2);
  const guide = plat.guide || null;
  const powerLimit = plat.powerLimit || null;
  return {
    mass_g: water ? null : mass,
    mass_water_g: water ? mass : null,
    power_w: power,
    uncounted,
    uncountedPower,
    guide,
    powerLimit,
    overGuide: !!guide && mass > guide.g,
    overPower: !!powerLimit && power > powerLimit.w,
    /* false when every listed module lacks a figure, so a 0 total is not shown as a result */
    massKnown: massParts > 0 || !uncounted.length,
    powerKnown: powerParts > 0 || !uncountedPower.length
  };
}

/* Lowest rating among wetted parts and the housing (B13). null for non-underwater builds. */
export function depthRating(state) {
  const st = normalize(state);
  if (st.d !== 'underwater') return null;
  const parts = [...BASE_WETTED, housing(st.h), tether(st.t), ...selectedItems(st).filter((it) => it.wetted)];
  const rated = parts.filter((p) => typeof p.depth_m === 'number');
  const min = Math.min(...rated.map((p) => p.depth_m));
  const label = (p) => ({ id: p.id, name: p.short || p.name });
  return {
    depth_m: min,
    limiting: rated.filter((p) => p.depth_m === min).map(label),
    unrated: parts.filter((p) => typeof p.depth_m !== 'number').map(label)
  };
}

/* ---------- Rules ---------- */

function make(id, rule, vars, extra, src) {
  const title = {};
  const text = {};
  for (const lang of ['en', 'vi']) {
    const v = typeof vars === 'function' ? vars(lang) : vars || {};
    title[lang] = fill(rule.title[lang], v);
    text[lang] = fill(rule.text[lang], v) + (extra ? fill(extra[lang], v) : '');
  }
  return { id, level: rule.level, title, text, src: src || rule.src || [] };
}

/* All checks for a build, must-fix first. Each result is
   { level: block | warn | info, id, title: {en, vi}, text: {en, vi}, src: [urls] }.
   opts.totals replaces the computed totals. Tests use it, because no build in today's
   catalog exceeds a payload guide (the heaviest aerial build is about 735 g of 1,000 g). */
export function evaluateRules(state, opts = {}) {
  const st = normalize(state);
  const plat = platform(st.p);
  const sel = selectedItems(st);
  const has = (id) => sel.some((it) => it.id === id);
  const tot = opts.totals || totals(st);
  const water = st.d === 'underwater';
  const out = [];

  if (tot.overGuide) {
    const g = tot.guide;
    const m = water ? tot.mass_water_g : tot.mass_g;
    out.push(make(water ? 'water-guide' : 'mass-guide', water ? RULES.waterGuide : RULES.massGuide,
      (lang) => ({ mass: fmt(m, lang, 0), guide: fmt(g.g, lang, 0), ref: g.ref, note: g.note[lang] }), null, [g.src]));
  }
  if (st.d === 'aerial' && plat.kit) {
    const kit = kitFor(st.d, st.p);
    const pack = sel.some((it) => it.airframe && it.step === 'k');
    if (pack || st.f.length !== kit.length || st.f.some((id) => !kit.includes(id))) out.push(make('kit-changed', RULES.kitChanged));
  }
  if (st.d !== 'aerial' && sel.some((it) => it.airframe && BODY_KINDS.has(it.kind))) out.push(make('parts-changed', RULES.partsChanged));
  if (tot.overPower) {
    const lim = tot.powerLimit;
    out.push(make('power-indoor', RULES.powerIndoor,
      (lang) => ({ power: fmt(tot.power_w, lang, 1), limit: fmt(lim.w, lang, 1), ref: lim.ref }), null, [lim.src]));
  }

  const spray = sel.some((it) => it.spray);
  if (spray && st.d === 'aerial') {
    const key = plat.spray === 'heavy' ? 'sprayHeavy' : plat.spray === 'own' ? 'sprayOwn' : 'sprayBlock';
    out.push(make('R1-spray', RULES[key]));
    out.push(make('R4-pesticide', RULES.pesticide));
  }
  if (spray) {
    const ip = plat.ip;
    out.push(make('R2-washdown', RULES.washdown, { ip }, ip ? RULES.washdown.extraIp : null,
      ip ? [...RULES.washdown.src, plat.guide.src] : null));
  }

  for (const it of sel) if (it.radio) out.push(make('R18-' + it.id, it.radio));
  if (st.d === 'aerial') out.push(make('R21-drone-rules', RULES.droneRules));
  if (RULES.jobPermits.jobs.includes(st.j)) out.push(make('job-permits', RULES.jobPermits));

  if (has('satmsg') && sel.some((it) => it.image) && !sel.some((it) => it.video)) {
    out.push(make('R23-satellite', RULES.satellite));
  }

  if (water) {
    const tx = tether(st.t);
    if (st.tl > tx.range_m) {
      out.push(make('tether-range', RULES.tetherRange,
        (lang) => ({ tether: tx.short[lang], range: fmt(tx.range_m, lang, 0), length: fmt(st.tl, lang, 0) }),
        tx.id === 'slim' ? RULES.tetherRange.extraSlim : null));
    }
    if (has('dvl')) out.push(make('dvl-surge', RULES.dvlSurge));
    out.push(make('uw-pilot', RULES.underwaterPilot));
    out.push(make('R17-seawater', RULES.seawater));
    if (st.tl > 50 && !has('reel')) out.push(make('tether-reel', RULES.reel));
  }

  if (needsRegulator(st)) out.push(make('regulator-6s', RULES.regulator));

  for (const it of sel) {
    if (!it.host || it.host.includes(st.c)) continue;
    const hosts = it.host.filter((id) => validFor(st.d, 'c', id)).map(item);
    out.push(make('accel-host-' + it.id, RULES.accelHost,
      (lang) => ({ part: nameOf(it, lang), hosts: listText(hosts.map((h) => nameOf(h, lang)), lang) }), null, it.src));
  }

  const navSensor = st.s.some((id) => item(id).nav);
  if (!navSensor) out.push(make('X4-nav', water ? RULES.navWater : RULES.navAir));

  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}

export function ruleCounts(rules) {
  const c = { block: 0, warn: 0, info: 0 };
  for (const r of rules) c[r.level] += 1;
  return c;
}

/* ---------- URL hash ---------- */

export function encodeHash(state) {
  const st = normalize(state);
  const parts = ['v=1', 'd=' + st.d];
  if (st.j) parts.push('j=' + st.j);
  parts.push('p=' + st.p, 'c=' + st.c);
  for (const k of LIST_KEYS) parts.push(k + '=' + st[k].join(','));
  if (st.d === 'underwater') parts.push('h=' + st.h, 't=' + st.t, 'tl=' + st.tl);
  return parts.join('&');
}

function parseHash(hash) {
  const out = Object.create(null);
  if (typeof hash !== 'string' || hash.length > 2000) return out;
  for (const pair of hash.replace(/^#/, '').split('&')) {
    const i = pair.indexOf('=');
    if (i < 1) continue;
    const key = pair.slice(0, i);
    if (!HASH_KEYS.has(key)) continue;
    let val;
    try {
      val = decodeURIComponent(pair.slice(i + 1));
    } catch (e) {
      continue;
    }
    val = val.trim().toLowerCase();
    if (/^[a-z0-9,-]*$/.test(val)) out[key] = val;
  }
  return out;
}

/* True when a hash carries builder keys (so #main from the skip link is not a build). */
export function isBuildHash(hash) {
  return Object.keys(parseHash(hash)).length > 0;
}

export function decodeHash(hash) {
  try {
    const q = parseHash(hash);
    if (q.preset !== undefined) return applyPreset(q.preset);
    if (q.v !== undefined && q.v !== '1') return defaultState();
    const raw = { d: q.d, j: q.j, p: q.p, c: q.c, h: q.h, t: q.t, tl: q.tl };
    for (const k of LIST_KEYS) if (q[k] !== undefined) raw[k] = q[k] === '' ? [] : q[k].split(',');
    return normalize(raw);
  } catch (e) {
    return defaultState();
  }
}

/* ---------- Plain-text summary, email and Zalo ---------- */

export function stepName(key, lang) {
  const step = STEPS.find((s) => s.key === key);
  return step ? step.name[langOf(lang)] : '';
}

/* Plain text with label lines over value lines, no colons (house rule). Notes come first
   after the link, because the link does not carry them. opts.url adds the build link. */
export function summaryText(state, lang, notes = '', opts = {}) {
  const L = langOf(lang);
  const st = normalize(state);
  const water = st.d === 'underwater';
  const lines = [t('mailTitle', L, { brand: BRAND })];
  const block = (label, values) => lines.push('', label, ...values);
  if (opts.url) lines.push(t('mailLink', L) + ' ' + opts.url);

  const note = String(notes == null ? '' : notes).trim();
  if (note) block(t('yourNotes', L), [note]);
  if (st.j) block(t('job', L), [nameOf(preset(st.j), L)]);
  block(t('robotType', L), [DOMAIN_INFO[st.d].name[L]]);
  block(stepName('p', L), [nameOf(platform(st.p), L)]);
  if (water) {
    block(t('housing', L), [nameOf(housing(st.h), L)]);
    block(t('tether', L), [nameOf(tether(st.t), L) + ', ' + fmt(st.tl, L, 0) + ' m']);
  }
  for (const step of stepsFor(st.d).slice(1)) {
    const ids = step.key === 'c' ? [st.c] : st[step.key];
    block(step.name[L], ids.length ? ids.map((id) => '- ' + nameOf(item(id), L)) : ['- ' + t('none', L)]);
  }

  const tot = totals(st);
  const names = (ids) => listText(ids.map((id) => nameOf(item(id), L)), L);
  const mass = water ? tot.mass_water_g : tot.mass_g;
  const massLines = [tot.massKnown ? t('about', L, { v: fmt(mass, L, 0) + ' g' }) : t('noFigures', L)];
  if (tot.guide) {
    massLines.push(t('guideLine', L, { g: fmt(tot.guide.g, L, 0), ref: tot.guide.ref, note: tot.guide.note[L] }));
    if (tot.massKnown) massLines.push(t(tot.overGuide ? 'above' : 'within', L));
  } else {
    massLines.push(t('noGuide', L));
  }
  if (tot.uncounted.length) massLines.push(t('notCountedMass', L), names(tot.uncounted));
  block(t(water ? 'waterTitle' : 'massTitle', L), massLines);

  const powerLines = [tot.powerKnown ? t('about', L, { v: fmt(tot.power_w, L, 1) + ' W' }) : t('noFigures', L)];
  if (tot.powerLimit) {
    powerLines.push(t('supplyLine', L, { w: fmt(tot.powerLimit.w, L, 1), ref: tot.powerLimit.ref, note: tot.powerLimit.note[L] }));
    if (tot.powerKnown) powerLines.push(t(tot.overPower ? 'aboveSupply' : 'withinSupply', L));
  }
  if (tot.uncountedPower.length) powerLines.push(t('notCountedPower', L), names(tot.uncountedPower));
  block(t('powerTitle', L), powerLines);

  const dr = depthRating(st);
  if (dr) {
    const depthLines = [fmt(dr.depth_m, L, 0) + ' m',
      t('limitedBy', L, { parts: listText(dr.limiting.map((p) => p.name[L]), L) })];
    if (dr.unrated.length) depthLines.push(t('unrated', L, { parts: listText(dr.unrated.map((p) => p.name[L]), L) }));
    block(t('depthTitle', L), depthLines);
  }

  const rules = evaluateRules(st);
  for (const lvl of ['block', 'warn', 'info']) {
    const rs = rules.filter((r) => r.level === lvl);
    if (rs.length) block(t(lvl, L), rs.map((r) => '- ' + r.title[L]));
  }
  lines.push('', t('disclaimer', L));
  return lines.join('\n');
}

/* Cut long text near the cap, on a line break, and say so. */
export function capText(text, lang, cap = MAIL_CAP) {
  if (text.length <= cap) return text;
  const tail = '\n\n' + t('mailCut', lang);
  let cut = text.slice(0, cap - tail.length);
  const nl = cut.lastIndexOf('\n');
  if (nl > cap / 2) cut = cut.slice(0, nl);
  return cut.trimEnd() + tail;
}

/* mailto link to the placeholder address. The body is capped near MAIL_CAP characters
   so mail apps accept it; the build link sits near the top so it survives the cut. */
export function mailtoUrl(state, lang, notes = '', opts = {}) {
  const L = langOf(lang);
  const st = normalize(state);
  const subject = t('mailSubject', L, { type: DOMAIN_INFO[st.d].name[L], platform: nameOf(platform(st.p), L) });
  const body = capText(summaryText(st, L, notes, opts), L).replace(/\n/g, '\r\n');
  return 'mailto:' + CONTACT.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}
