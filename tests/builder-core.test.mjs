/* Tests for the robot builder core. Run with
   cd /home/thanhnc19/spinoff && node --test tests/builder-core.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as core from '../assets/js/builder-core.mjs';
import {
  DOMAINS, PRESETS, ITEMS, PLATFORMS, RULES, UI, STEPS, HOUSINGS, TETHERS, DOMAIN_INFO, KINDS
} from '../assets/js/builder-data.mjs';
import { PARTS } from '../assets/js/builder-parts.mjs';

const ids = (rules) => rules.map((r) => r.id);
const rulesOf = (raw) => core.evaluateRules(core.normalize(raw));
const levelOf = (raw, id) => (rulesOf(raw).find((r) => r.id === id) || {}).level;
const air = (extra) => ({ ...core.defaultState('aerial'), ...extra });
const ground = (extra) => ({ ...core.defaultState('ground'), ...extra });
const water = (extra) => ({ ...core.defaultState('underwater'), ...extra });

/* ---------- Hash ---------- */

test('hash round trip for each domain default and every preset', () => {
  const states = [...DOMAINS.map((d) => core.defaultState(d)), ...PRESETS.map((p) => core.applyPreset(p.id))];
  for (const st of states) {
    const back = core.decodeHash('#' + core.encodeHash(st));
    assert.deepEqual(back, core.normalize(st), core.encodeHash(st));
    assert.equal(core.encodeHash(back), core.encodeHash(st));
  }
});

test('hash keeps empty lists and underwater keys', () => {
  const st = core.normalize(water({ m: [], k: [], h: 'acrylic', t: 'slim', tl: 250 }));
  const h = core.encodeHash(st);
  assert.match(h, /(^|&)m=(&|$)/);
  assert.match(h, /&h=acrylic&t=slim&tl=250$/);
  assert.deepEqual(core.decodeHash(h), st);
});

test('unknown and cross-domain ids are dropped', () => {
  const st = core.decodeHash('#v=1&d=underwater&p=quad-500&c=nx16&s=mid360,dvl,bogus,dvl&r=sik100,fxti&tl=999');
  assert.equal(st.d, 'underwater');
  assert.equal(st.p, 'rov-tether');
  assert.equal(st.c, 'rpi4nav');
  assert.deepEqual(st.s, ['dvl']);
  assert.deepEqual(st.r, ['fxti']);
  assert.equal(st.tl, 100);
  const a = core.decodeHash('#d=aerial&s=dvl,d435i&m=gripper&p=rov-tether');
  assert.deepEqual(a.s, ['d435i']);
  assert.deepEqual(a.m, []);
  assert.equal(a.p, 'quad-500');
  assert.equal(a.h, undefined);
});

test('garbage hash input returns defaults and never throws', () => {
  const def = core.defaultState('aerial');
  const junk = [undefined, null, 42, {}, '', '#', '#&&&', '#===', '#%E0%A4%A', '#%%%', '#v=2&d=ground',
    '#d=space', '#preset=nope', '#' + 'x'.repeat(5000), '#__proto__=1&constructor=2', '#p=<script>', '#d=AERIAL%00'];
  for (const j of junk) assert.deepEqual(core.decodeHash(j), def, String(j).slice(0, 40));
});

test('short hash forms', () => {
  assert.deepEqual(core.decodeHash('#d=ground'), core.defaultState('ground'));
  assert.deepEqual(core.decodeHash('#d=underwater'), core.defaultState('underwater'));
  assert.deepEqual(core.decodeHash('#preset=dam'), core.applyPreset('dam'));
  assert.deepEqual(core.decodeHash('#preset=DEFENSE'), core.applyPreset('defense'));
  assert.equal(core.isBuildHash('#main'), false);
  assert.equal(core.isBuildHash(''), false);
  assert.equal(core.isBuildHash('#d=ground'), true);
  assert.equal(core.isBuildHash('#preset=orchard'), true);
});

/* ---------- Presets and state helpers ---------- */

test('each preset gives a valid state that keeps every listed part', () => {
  assert.equal(PRESETS.length, 12);
  for (const p of PRESETS) {
    const st = core.applyPreset(p.id);
    assert.deepEqual(core.normalize(st), st, p.id);
    assert.equal(st.d, p.d);
    assert.equal(st.j, p.id);
    assert.equal(st.p, p.p);
    assert.equal(st.c, p.c);
    /* a job lists no drone parts of its own, it takes the platform's kit, and no accelerator */
    const want = (k) => (k === 'f' && !p.f ? core.kitFor(p.d, p.p) : k === 'a' && !p.a ? [] : p[k]);
    for (const k of core.LIST_KEYS) assert.deepEqual([...st[k]].sort(), [...want(k)].sort(), p.id + ' ' + k);
  }
});

test('every preset loads with no must-fix item', () => {
  for (const p of PRESETS) {
    const blocks = core.evaluateRules(core.applyPreset(p.id)).filter((r) => r.level === 'block');
    assert.deepEqual(ids(blocks), [], p.id);
  }
});

test('new presets keep to the brief', () => {
  const s = core.applyPreset('structures');
  assert.equal(s.d, 'aerial');
  assert.ok(!s.s.includes('gnss'));
  assert.ok(s.s.includes('mid360') && s.s.includes('d435i'));
  const pt = core.applyPreset('patrol');
  assert.equal(pt.p, 'base-outdoor');
  assert.ok(pt.s.includes('mid360') && pt.m.includes('thermal') && pt.m.includes('rgb') && pt.k.includes('bigbatt'));
  const df = core.applyPreset('defense');
  assert.equal(df.d, 'aerial');
  assert.ok(!df.s.includes('gnss'));
  assert.equal(PRESETS.find((p) => p.id === 'defense').name.en, 'Defence, when GPS is jammed');
});

test('toggle keeps one telemetry radio and ignores invalid ids', () => {
  let st = core.toggleItem(air({ r: ['sik100'] }), 'r', 'sik1w', true);
  assert.deepEqual(st.r, ['sik1w']);
  st = core.toggleItem(st, 'r', 'sik100');
  assert.deepEqual(st.r, ['sik100']);
  st = core.toggleItem(st, 'r', 'sik100');
  assert.deepEqual(st.r, []);
  assert.deepEqual(core.toggleItem(st, 'r', 'fxti', true).r, []);
  assert.deepEqual(core.toggleItem(st, 'p', 'quad-650', true), st);
});

test('selectOne and changeDomain', () => {
  const st = core.selectOne(air(), 'p', 'quad-650');
  assert.equal(st.p, 'quad-650');
  assert.equal(core.selectOne(st, 'p', 'rov-tether').p, 'quad-650');
  assert.equal(core.selectOne(st, 'h', 'acrylic').h, undefined);
  const w = core.selectOne(core.selectOne(water(), 't', 'slim'), 'tl', '250');
  assert.equal(w.t, 'slim');
  assert.equal(w.tl, 250);
  assert.equal(core.selectOne(w, 'tl', 400).tl, 250);
  const moved = core.changeDomain(core.applyPreset('power-line'), 'ground');
  assert.equal(moved.j, 'power-line');
  assert.deepEqual({ ...moved, j: '' }, core.defaultState('ground'));
  assert.equal(core.partCount(core.defaultState('underwater')), 1 + 1 + 2 + 1 + 1 + 0 + 1 + 2);
});

/* ---------- Totals and depth ---------- */

test('totals ignore nulls and list them as uncounted', () => {
  const st = core.normalize(air({ s: ['d435i', 'mid360', 'oakd'], m: ['zoom'], r: ['sik100'], k: ['batt'], w: ['slam'] }));
  const tot = core.totals(st);
  assert.equal(tot.mass_g, 175 + 75 + 265 + 23.5);
  assert.deepEqual(tot.uncounted, ['oakd', 'zoom']);
  assert.equal(tot.power_w, 25 + 3.46 + 6.5 + 6 + 0.5);
  assert.deepEqual(tot.uncountedPower, ['zoom']);
  assert.equal(tot.mass_water_g, null);
  assert.equal(tot.guide.g, 1000);
  assert.equal(tot.overGuide, false);
});

test('underwater totals use weight in water and skip parts inside the guide', () => {
  const tot = core.totals(core.normalize(water({ c: 'nx16u', s: ['dvl', 'ping360'], m: ['lowlight', 'gripper', 'sonde'] })));
  assert.equal(tot.mass_water_g, 105 + 175 + 267);
  assert.equal(tot.mass_g, null);
  assert.deepEqual(tot.uncounted, ['nx16u', 'sonde']);
  assert.equal(tot.power_w, 30.07 + 4 + 5 + 1.1);
  assert.deepEqual(tot.uncountedPower, ['gripper', 'sonde']);
  assert.equal(tot.guide.g, 1200);
});

test('topside kit, software and batteries stay out of the sums', () => {
  const a = core.totals(core.normalize(water({ r: ['fxti'], k: ['uwbatt', 'reel'] })));
  const b = core.totals(core.normalize(water({ r: [], k: [] })));
  assert.equal(a.mass_water_g, b.mass_water_g);
  const g = core.totals(core.normalize(ground({ k: ['bigbatt'] })));
  assert.ok(g.uncounted.includes('bigbatt'));
  assert.ok(!g.uncountedPower.includes('bigbatt'));
});

test('a build with no published mass figure shows no total and no guide verdict', () => {
  const st = core.defaultState('ground');
  const tot = core.totals(st);
  assert.equal(tot.mass_g, 0);
  assert.equal(tot.massKnown, false);
  assert.equal(tot.powerKnown, true);
  const txt = core.summaryText(st, 'en');
  assert.match(txt, /No published figures for these modules yet/);
  assert.doesNotMatch(txt, /about 0 g|Within guide/);
  assert.equal(core.totals(core.defaultState('aerial')).massKnown, true);
  /* Underwater parts inside the guide add nothing, and that is a real 0 */
  assert.equal(core.totals(core.normalize(water({ s: [], m: ['lowlight'] }))).massKnown, true);
});

test('regulator shows as not counted on the 650 class', () => {
  assert.ok(core.totals(core.normalize(air({ p: 'quad-650' }))).uncounted.includes('ubec'));
  assert.ok(!core.totals(core.normalize(air({ p: 'quad-500' }))).uncounted.includes('ubec'));
});

test('depth rating is the lowest wetted part and names it', () => {
  const acr = core.depthRating(core.applyPreset('fish-cage'));
  assert.equal(acr.depth_m, 100);
  assert.deepEqual(acr.limiting.map((p) => p.id), ['acrylic']);
  const al = core.depthRating(core.normalize(water({ h: 'aluminium', s: ['dvl'], m: [] })));
  assert.equal(al.depth_m, 300);
  assert.deepEqual(al.limiting.map((p) => p.id), ['thrusters', 'dvl']);
  const slim = core.depthRating(core.normalize(water({ t: 'slim', m: ['sonde'] })));
  assert.deepEqual(slim.unrated.map((p) => p.id), ['slim', 'sonde']);
  assert.equal(core.depthRating(core.defaultState('aerial')), null);
});

/* ---------- Rules, each with a trigger and a non-trigger ---------- */

test('mass guide rule (A-R1) and water guide rule (B2)', () => {
  const st = core.normalize(air());
  const over = { ...core.totals(st), mass_g: 1250, overGuide: true };
  const r = core.evaluateRules(st, { totals: over }).find((x) => x.id === 'mass-guide');
  assert.equal(r.level, 'warn');
  assert.match(r.text.en, /1,250 g, above the 1,000 g guide/);
  assert.match(r.text.vi, /1\.250 g/);
  assert.deepEqual(r.src, [PLATFORMS.find((p) => p.id === 'quad-500').guide.src]);
  assert.ok(!ids(core.evaluateRules(st)).includes('mass-guide'));
  const w = core.normalize(water());
  const wover = { ...core.totals(w), mass_water_g: 1300, overGuide: true };
  assert.ok(ids(core.evaluateRules(w, { totals: wover })).includes('water-guide'));
  assert.ok(!ids(core.evaluateRules(w)).includes('water-guide'));
});

test('indoor base power rule (B10)', () => {
  assert.equal(levelOf(ground({ c: 'nx16g', s: ['mid360'] }), 'power-indoor'), 'warn');
  assert.equal(levelOf(ground(), 'power-indoor'), undefined);
  assert.equal(levelOf(ground({ p: 'base-outdoor', c: 'nx16g', s: ['mid360'] }), 'power-indoor'), undefined);
});

test('spray rules R1, R2 and R4', () => {
  assert.equal(levelOf(air({ m: ['spray'] }), 'R1-spray'), 'block');
  assert.equal(levelOf(air({ p: 'quad-lab', m: ['spray'] }), 'R1-spray'), 'block');
  assert.equal(levelOf(air({ p: 'quad-650', m: ['spray'] }), 'R1-spray'), 'warn');
  assert.equal(levelOf(air({ p: 'own-air', m: ['spray'] }), 'R1-spray'), 'warn');
  assert.equal(levelOf(air(), 'R1-spray'), undefined);
  assert.equal(levelOf(ground({ m: ['spray'] }), 'R1-spray'), undefined);
  assert.equal(levelOf(air({ m: ['spray'] }), 'R4-pesticide'), 'info');
  assert.equal(levelOf(ground({ m: ['spray'] }), 'R4-pesticide'), undefined);
  const wash = rulesOf(ground({ p: 'base-outdoor', m: ['spray'] })).find((r) => r.id === 'R2-washdown');
  assert.equal(wash.level, 'warn');
  assert.match(wash.text.en, /rated IP62\.$/);
  assert.equal(levelOf(ground(), 'R2-washdown'), undefined);
});

test('radio rules R18 with the exact Vietnam limits', () => {
  const sik = rulesOf(air({ r: ['sik100'] })).find((r) => r.id === 'R18-sik100');
  assert.equal(sik.level, 'warn');
  assert.match(sik.text.en, /10 to 25 mW ERP at 433\.05 to 434\.79 MHz/);
  assert.match(sik.text.en, /25 mW ERP at 918\.4 to 923 MHz/);
  assert.equal(levelOf(air({ r: ['sik1w'] }), 'R18-sik1w'), 'block');
  assert.equal(levelOf(ground({ r: ['ip24'] }), 'R18-ip24'), 'info');
  assert.match(rulesOf(ground({ r: ['ip24'] })).find((r) => r.id === 'R18-ip24').text.en, /200 mW EIRP/);
  assert.equal(levelOf(air({ r: ['mesh'] }), 'R18-mesh'), 'warn');
  assert.deepEqual(ids(rulesOf(air({ r: ['cell'] }))).filter((i) => i.startsWith('R18')), []);
  const radar = rulesOf(air({ s: ['d435i', 'radar'] })).find((r) => r.id === 'R18-radar');
  assert.equal(radar.level, 'info');
  assert.match(radar.text.en, /24 to 24\.25 GHz.*100 mW EIRP/);
});

test('RTK and the standard GNSS receiver replace one another', () => {
  assert.deepEqual(core.toggleItem(air({ s: ['d435i', 'gnss'] }), 's', 'rtk').s, ['d435i', 'rtk']);
  assert.deepEqual(core.normalize(air({ s: ['gnss', 'rtk'] })).s, ['gnss']);
});

test('drone rules R21 for aerial builds only', () => {
  const r = rulesOf(air()).find((x) => x.id === 'R21-drone-rules');
  assert.equal(r.level, 'info');
  assert.match(r.text.en, /registered with the police/);
  assert.doesNotMatch(r.text.en + r.text.vi, /no permit needed/i);
  assert.equal(levelOf(ground(), 'R21-drone-rules'), undefined);
  assert.equal(levelOf(water(), 'R21-drone-rules'), undefined);
});

test('security and defence permit note for the patrol and defense jobs', () => {
  for (const j of ['patrol', 'defense']) {
    const r = core.evaluateRules(core.applyPreset(j)).find((x) => x.id === 'job-permits');
    assert.equal(r.level, 'info', j);
    assert.match(r.text.en, /customer’s own permits and rules/);
    assert.ok(r.src.length >= 2);
  }
  assert.ok(!ids(core.evaluateRules(core.applyPreset('structures'))).includes('job-permits'));
  assert.ok(!ids(rulesOf(air())).includes('job-permits'));
});

test('satellite messaging rule R23', () => {
  assert.equal(levelOf(air({ m: ['rgb'], r: ['sik100', 'satmsg'] }), 'R23-satellite'), 'block');
  assert.equal(levelOf(air({ m: ['rgb'], r: ['satmsg', 'ip24'] }), 'R23-satellite'), undefined);
  assert.equal(levelOf(air({ m: ['cargo'], r: ['satmsg'] }), 'R23-satellite'), undefined);
  assert.equal(levelOf(ground({ m: ['thermal'], r: ['satmsg'] }), 'R23-satellite'), 'block');
});

test('tether range rule, slim tether reaches 200 m', () => {
  const r = rulesOf(water({ t: 'slim', tl: 250 })).find((x) => x.id === 'tether-range');
  assert.equal(r.level, 'block');
  assert.match(r.text.en, /slim tether carries the Fathom-X data link up to 200 m, and 250 m is selected/);
  assert.match(r.text.en, /standard tether reaches 300 m/);
  assert.equal(levelOf(water({ t: 'slim', tl: 200 }), 'tether-range'), undefined);
  assert.equal(levelOf(water({ t: 'std', tl: 300 }), 'tether-range'), undefined);
});

test('DVL surge note (worked example C3)', () => {
  assert.equal(levelOf(water({ s: ['dvl'] }), 'dvl-surge'), 'info');
  assert.equal(levelOf(water({ s: ['ping360'] }), 'dvl-surge'), undefined);
});

test('6S regulator note (worked example C1)', () => {
  assert.equal(levelOf(air({ p: 'quad-650' }), 'regulator-6s'), 'info');
  assert.equal(levelOf(air({ p: 'quad-650', c: 'nx8' }), 'regulator-6s'), 'info');
  assert.equal(levelOf(air({ p: 'quad-500' }), 'regulator-6s'), undefined);
  assert.equal(levelOf(air({ p: 'own-air' }), 'regulator-6s'), undefined);
});

test('underwater notes, pilot program, seawater care and tether reel', () => {
  assert.equal(levelOf(water(), 'uw-pilot'), 'info');
  assert.equal(levelOf(air(), 'uw-pilot'), undefined);
  assert.equal(levelOf(water(), 'R17-seawater'), 'info');
  assert.equal(levelOf(ground(), 'R17-seawater'), undefined);
  assert.equal(levelOf(water({ tl: 100, k: [] }), 'tether-reel'), 'info');
  assert.equal(levelOf(water({ tl: 100, k: ['reel'] }), 'tether-reel'), undefined);
  assert.equal(levelOf(water({ tl: 50, k: [] }), 'tether-reel'), undefined);
});

test('navigation sensor rule X4', () => {
  assert.equal(levelOf(air({ s: ['gnss'] }), 'X4-nav'), 'warn');
  assert.equal(levelOf(air({ s: [] }), 'X4-nav'), 'warn');
  assert.equal(levelOf(air({ s: ['d435i'] }), 'X4-nav'), undefined);
  assert.equal(levelOf(ground({ s: ['rplidar'] }), 'X4-nav'), undefined);
  assert.equal(levelOf(water({ s: ['ping2'] }), 'X4-nav'), 'warn');
  assert.equal(levelOf(water({ s: ['dvl'] }), 'X4-nav'), undefined);
});

test('rules come out must-fix first, then warnings, then notes', () => {
  const r = rulesOf(air({ m: ['spray', 'rgb'], r: ['sik1w', 'satmsg'], s: ['gnss'] }));
  const order = { block: 0, warn: 1, info: 2 };
  for (let i = 1; i < r.length; i += 1) assert.ok(order[r[i - 1].level] <= order[r[i].level]);
  assert.deepEqual(core.ruleCounts(r), { block: 3, warn: 2, info: 2 });
  assert.deepEqual(ids(r), ['R1-spray', 'R18-sik1w', 'R23-satellite', 'R2-washdown', 'X4-nav', 'R4-pesticide', 'R21-drone-rules']);
});

/* ---------- Summary, email, catalog hygiene ---------- */

const allStates = () => [...DOMAINS.map((d) => core.defaultState(d)), ...PRESETS.map((p) => core.applyPreset(p.id)),
  core.normalize(air({ m: ['spray', 'rgb'], r: ['sik1w', 'satmsg'], s: ['gnss'] })),
  core.normalize(water({ t: 'slim', tl: 300, s: ['ping2'], m: ['sonde'], c: 'nx16u' })),
  core.normalize(ground({ f: ['gr-fr-jackal', 'gr-mo-ddsm115', 'gr-es-fort-wireless', 'fc-6c', 'tx-tx16s'], a: ['ai-rpi-hat-26', 'ai-coral-usb'] })),
  core.normalize(water({ f: ['uw-th-t500', 'uw-se-bar02', 'uw-bu-foam-r3318', 'uw-gp-xbox'], a: ['ai-coral-usb'], m: ['uw-li-lumen'] }))];

test('en and vi summary text has no undefined, null, NaN, placeholders or colons', () => {
  for (const st of allStates()) {
    for (const lang of ['en', 'vi']) {
      const txt = core.summaryText(st, lang, 'Site near Lao Cai', { url: 'https://example.com/en/builder.html#' + core.encodeHash(st) });
      assert.doesNotMatch(txt, /undefined|null|NaN|\{|\}/, lang + ' ' + core.encodeHash(st));
      assert.doesNotMatch(txt.replace(/https?:\/\/\S+/g, ''), /:/, 'colon in ' + lang);
      assert.match(txt, lang === 'vi' ? /Thời gian bay, thời gian hoạt động và giá/ : /Flight time, runtime and price depend on the final build/);
    }
  }
  assert.match(core.summaryText(core.defaultState('aerial'), 'en', '  '), /^Robot build from the T-Lyn Robotics website/);
});

test('mailto keeps the body near the 1,800 character cap', () => {
  for (const st of allStates()) {
    for (const lang of ['en', 'vi']) {
      for (const notes of ['', 'n'.repeat(5000)]) {
        const url = core.mailtoUrl(st, lang, notes, { url: 'https://example.com/vi/builder.html#' + core.encodeHash(st) });
        assert.ok(url.startsWith('mailto:hello@example.com?subject='));
        const body = decodeURIComponent(url.split('&body=')[1]).replace(/\r\n/g, '\n');
        assert.ok(body.length <= core.MAIL_CAP, lang + ' ' + body.length);
        if (notes) assert.ok(body.endsWith(core.t('mailCut', lang)));
        assert.ok(body.includes('https://example.com/vi/builder.html#'));
      }
    }
  }
});

test('every number in the catalog has a source and every rule names one', () => {
  const numeric = ['mass_g', 'mass_water_g', 'power_w', 'depth_m', 'energy_wh', 'surge_w'];
  for (const it of ITEMS) {
    if (numeric.some((k) => typeof it[k] === 'number')) assert.ok(it.src && it.src.length, it.id);
    if (it.radio) assert.ok(it.radio.src.length, it.id);
  }
  for (const p of PLATFORMS) {
    if (p.guide) assert.match(p.guide.src, /^https:\/\//, p.id);
    if (p.powerLimit) assert.match(p.powerLimit.src, /^https:\/\//, p.id);
  }
  for (const x of [...HOUSINGS, ...TETHERS]) assert.ok(x.src.length, x.id);
  for (const [k, r] of Object.entries(RULES)) {
    if (k === 'massGuide' || k === 'waterGuide') continue; /* these take the platform guide source */
    if (k === 'accelHost') continue; /* this takes the accelerator's own sources */
    assert.ok(r.src && r.src.length, k);
  }
  for (const st of allStates()) for (const r of core.evaluateRules(st)) assert.ok(r.src.length, r.id);
});

test('all visible catalog text comes in English and Vietnamese, with no colons', () => {
  const pairs = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.en === 'string' && typeof o.vi === 'string') { pairs.push(o); return; }
    for (const v of Object.values(o)) walk(v);
  };
  walk({ ITEMS, PLATFORMS, RULES, UI, STEPS, HOUSINGS, TETHERS, PRESETS, DOMAIN_INFO, KINDS });
  assert.ok(pairs.length > 250);
  for (const p of pairs) {
    assert.ok(p.en.trim() && p.vi.trim(), JSON.stringify(p));
    assert.ok(!p.en.includes(':') && !p.vi.includes(':'), JSON.stringify(p));
  }
  for (const it of ITEMS) if (!it.hidden) assert.ok(it.name.en && it.name.vi, it.id);
});

test('every item of a grouped step sits in one known group, and every group is used', () => {
  for (const [step, kinds] of Object.entries(KINDS)) {
    const keys = kinds.map((k) => k.key);
    assert.equal(new Set(keys).size, keys.length, step);
    for (const it of ITEMS) if (it.step === step) assert.ok(keys.includes(it.kind), it.id + ' has a known kind in step ' + step);
    // Some groups get their first items from the generated parts list, so the check waits for it.
    if (!PARTS.length) continue;
    for (const k of keys) assert.ok(ITEMS.some((it) => it.step === step && it.kind === k), step + ' ' + k + ' is used');
  }
});

test('transmitters and tools stay on the ground, and the drone itself stays out of the module totals', () => {
  for (const it of ITEMS) {
    if (it.kind === 'tx' || it.kind === 'tool') assert.equal(it.onboard, false, it.id);
    if (it.step === 'f' && ['frame', 'motor', 'esc', 'prop', 'fc', 'rx'].includes(it.kind)) assert.equal(it.airframe, true, it.id);
  }
});

test('item ids survive a share link, which lowercases them', () => {
  for (const it of ITEMS) assert.match(it.id, /^[a-z0-9-]+$/, it.id);
  const ids = ITEMS.map((it) => it.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('steps are numbered per robot type and the parts step shows, under its own name, for each type with parts', () => {
  for (const d of DOMAINS) {
    const st = core.stepsFor(d);
    assert.deepEqual(st.map((s) => s.n), st.map((_, i) => i + 1), d);
    assert.equal(st[0].key, 'p');
    const f = st.find((s) => s.key === 'f');
    assert.equal(!!f, core.optionsFor(d, 'f').length > 0, d);
    if (f) assert.equal(f.name.en, d === 'aerial' ? 'Drone parts' : 'Robot parts', d);
    assert.ok(st.every((s) => !s.byDomain), d + ' steps carry only their own names');
    /* every group shown has a name in both languages and at least one option */
    for (const s of st) for (const k of core.kindsFor(d, s.key) || []) {
      assert.ok(k.name.en && k.name.vi && k.options.length, d + ' ' + s.key + ' ' + k.key);
    }
  }
});

test('British spelling in English text', () => {
  const en = JSON.stringify([ITEMS, PLATFORMS, RULES, UI, STEPS, PRESETS].map((x) => x)).match(/"en":"[^"]*"/g).join(' ');
  assert.doesNotMatch(en, /\b(license|defense|color|aluminum|meter|program|center|liter)\b/i);
});

/* ---------- Builder pages (static HTML, read as text) ---------- */

const page = (lang) => readFileSync(new URL('../' + lang + '/builder.html', import.meta.url), 'utf8');
const decode = (x) => x.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

test('both builder pages list every job preset with its name and robot type', () => {
  for (const lang of ['en', 'vi']) {
    const html = page(lang);
    const listed = [...html.matchAll(/data-preset="([^"]+)"><span class="b-job__name">([^<]+)<\/span> <span class="tag tag--(\w+)">([^<]+)<\/span>/g)];
    assert.equal(listed.length, PRESETS.length, lang);
    for (const pr of PRESETS) {
      const row = listed.find((m) => m[1] === pr.id);
      assert.ok(row, lang + ' lists ' + pr.id);
      assert.equal(decode(row[2]), pr.name[lang], lang + ' name of ' + pr.id);
      const info = DOMAIN_INFO[pr.d];
      assert.equal(row[3], info.tag, lang + ' tag of ' + pr.id);
      assert.equal(row[4], info.name[lang], lang + ' type of ' + pr.id);
    }
    for (const d of DOMAINS) assert.match(html, new RegExp('value="' + d + '">'), lang + ' type ' + d);
  }
});

test('builder pages keep the shared chrome, one h1 and no colons in visible text', () => {
  for (const lang of ['en', 'vi']) {
    const html = page(lang);
    const other = lang === 'en' ? 'vi' : 'en';
    assert.match(html, new RegExp('<html lang="' + lang + '">'));
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, lang + ' one h1');
    assert.match(html, new RegExp('hreflang="' + other + '" href="https://t-lyn-robotics\\.github\\.io/' + other + '/builder\\.html"'));
    assert.match(html, new RegExp('<a lang="' + lang + '" hreflang="' + lang + '" data-lang="' + lang + '" href="\\.\\./' + lang + '/builder\\.html" aria-current="page"'));
    const navStart = html.indexOf('<nav class="site-nav"');
    assert.ok(navStart > 0, lang + ' main nav');
    const nav = html.slice(navStart, html.indexOf('</nav>', navStart));
    assert.equal((nav.match(/aria-current|is-current/g) || []).length, 1, lang + ' one current nav item');
    assert.match(nav, /<a class="mobile-contact" href="builder.html" aria-current="page">/, lang + ' phone menu builder item is current');
    assert.match(nav, /<a href="contact.html">/, lang + ' contact is a plain menu item');
    assert.match(html, /<noscript>[\s\S]*href="contact.html"[\s\S]*<\/noscript>/);
    assert.match(html, /<script type="module" src="..\/assets\/js\/builder-ui.mjs"><\/script>/);
    assert.match(html, /class="btn dark desktop-contact" href="builder.html" aria-current="page"/, lang + ' highlighted header button is the builder');
    assert.doesNotMatch(html, /no permit needed|không cần giấy phép/i);
    const body = html.slice(html.indexOf('<body>'));
    const text = body.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /:/, lang + ' colon in visible text');
  }
});

test('every option shows a real photo with a credit, except drone builder parts whose photo has not arrived', () => {
  /* Since 2026-12-16 the user wants every part listed now, as text until its photo arrives. */
  const waiting = new Set(PARTS.filter((p) => !p.img).map((p) => p.id));
  const opts = [...PLATFORMS, ...HOUSINGS, ...TETHERS, ...ITEMS.filter((x) => !x.hidden && !waiting.has(x.id))];
  for (const o of opts) {
    assert.ok(o.img, o.id + ' has a photo');
    assert.ok(existsSync(new URL('../assets/img/' + o.img, import.meta.url)), o.id + ' photo file exists');
    assert.ok(existsSync(new URL('../assets/img/' + o.img.replace(/^parts\//, 'parts/large/'), import.meta.url)),
      o.id + ' larger photo for the click-to-enlarge view exists');
    assert.ok(o.credit && o.credit.by && /^https:\/\//.test(o.credit.src), o.id + ' credit names the source');
    if (o.credit.license) {
      assert.match(o.credit.license, /^(CC0|Public domain|PD|CC BY(-SA)? \d)/i, o.id + ' free licence');
      if (/^CC BY/i.test(o.credit.license)) assert.match(o.credit.licenseUrl || '', /^https?:\/\//, o.id + ' licence link');
    }
  }
  for (const p of PLATFORMS) assert.ok(!p.credit.exact, p.id + ' platform photo is an example, not our robot');
  /* A shop image of a typical item ("Example image from <site>") is only for a generic field tool:
     a named product shows a photo of that very product. */
  for (const p of PARTS.filter((x) => x.img && x.credit && !x.credit.license && x.credit.exact === false)) {
    assert.equal(p.kind, 'tool', p.id + ' example image only for a generic tool');
  }
});

test('an example image from a shop says so in the credit, in both languages', () => {
  assert.equal(UI.imageExample.en, 'Example image from {by}');
  assert.ok(UI.imageExample.vi.includes('{by}'));
  const ui = readFileSync(new URL('../assets/js/builder-ui.mjs', import.meta.url), 'utf8');
  assert.match(ui, /c\.exact === false \? 'imageExample' : 'imageFrom'/);
});

test('every stylesheet uses the home page weights, 400 and 700 only', () => {
  for (const f of ['base', 'home', 'site', 'builder']) {
    const css = readFileSync(new URL('../assets/css/' + f + '.css', import.meta.url), 'utf8').replace(/@font-face\s*\{[^}]*\}/g, '');
    for (const m of css.matchAll(/font-weight:\s*([^;}]+)/g)) {
      assert.match(m[1].trim(), /^(400|700|inherit)$/, f + '.css font-weight ' + m[1]);
    }
  }
});

/* ---------- Robot parts for ground and underwater builds, AI accelerators ---------- */

test('ground and underwater builds offer robot parts and every robot type offers an accelerator', () => {
  for (const d of DOMAINS) {
    assert.ok(core.optionsFor(d, 'f').length >= 10, d + ' parts');
    assert.ok(core.optionsFor(d, 'a').length >= 1, d + ' accelerators');
  }
  const groups = (d) => core.kindsFor(d, 'f').map((k) => k.name.en);
  assert.deepEqual(groups('ground').slice(0, 4), ['Chassis', 'Drive motors', 'Motor drivers', 'Wheels and tracks']);
  assert.ok(groups('ground').includes('Drive controller') && groups('ground').includes('Emergency stop'));
  assert.ok(groups('underwater').includes('Thrusters') && groups('underwater').includes('Buoyancy and ballast'));
  assert.ok(groups('aerial').includes('Flight controller') && !groups('aerial').includes('Chassis'));
  /* body parts and the hand transmitters stay out of the totals, like drone parts */
  for (const d of ['ground', 'underwater']) for (const it of core.optionsFor(d, 'f')) assert.ok(it.airframe || it.onboard === false, it.id);
});

test('an accelerator names only real computers, and warns when the chosen computer has not its port', () => {
  for (const it of core.optionsFor('aerial', 'a').concat(core.optionsFor('ground', 'a'), core.optionsFor('underwater', 'a'))) {
    assert.ok(it.host.length, it.id);
    for (const h of it.host) assert.equal(core.item(h).step, 'c', it.id + ' ' + h);
    /* offered exactly for the robot types where one of its computers is offered */
    for (const d of DOMAINS) assert.equal(it.domains.includes(d), it.host.some((h) => core.item(h).domains.includes(d)), it.id + ' ' + d);
  }
  const warn = (st) => ids(core.evaluateRules(st)).filter((id) => id.startsWith('accel-host'));
  assert.deepEqual(warn(ground({ c: 'rpi4', a: ['ai-rpi-hat-13'] })), ['accel-host-ai-rpi-hat-13']);
  assert.deepEqual(warn(ground({ c: 'cp-rpi5', a: ['ai-rpi-hat-13'] })), []);
  assert.deepEqual(warn(water({ a: ['ai-coral-usb'] })), []);
  const r = core.evaluateRules(ground({ c: 'rpi4', a: ['ai-rpi-hat-13'] })).find((x) => x.id === 'accel-host-ai-rpi-hat-13');
  assert.match(r.text.en, /^It fits Raspberry Pi 5/);
  assert.ok(r.src.length);
});

test('a new chassis or thruster on a ground or underwater build asks for the payload again', () => {
  const has = (st) => ids(core.evaluateRules(st)).includes('parts-changed');
  assert.equal(has(ground({})), false);
  assert.equal(has(ground({ f: ['gr-fr-ugv02'] })), true);
  assert.equal(has(ground({ f: ['gr-es-idec-xw1e'] })), false);
  assert.equal(has(water({ f: ['uw-th-t200'] })), true);
  assert.equal(has(air({ f: ['fr-f450'] })), false);
  /* body parts and the topside gamepad add nothing to the module totals, an extra light does */
  const base = core.totals(water({}));
  const body = core.totals(water({ f: ['uw-th-t500', 'uw-bu-ballast-200g', 'uw-gp-xbox'] }));
  assert.equal(body.mass_water_g, base.mass_water_g);
  assert.equal(body.power_w, base.power_w);
  const light = core.totals(water({ m: ['lowlight', 'uw-li-lumen'] }));
  assert.equal(light.mass_water_g, base.mass_water_g + 50);
  assert.equal(light.power_w, base.power_w + 15);
});

test('a shallow sensor or thruster in the water sets the depth rating', () => {
  assert.equal(core.depthRating(water({})).depth_m, 300);
  const bar02 = core.depthRating(water({ f: ['uw-se-bar02'] }));
  assert.equal(bar02.depth_m, 10);
  assert.deepEqual(bar02.limiting.map((p) => p.id), ['uw-se-bar02']);
  assert.equal(core.depthRating(water({ f: ['uw-th-cubemars-w30'] })).depth_m, 200);
  assert.equal(core.depthRating(water({ f: ['uw-se-celsius', 'uw-sl-wetlink-m10'] })).depth_m, 300);
});

test('accelerators and robot parts survive a share link', () => {
  const st = core.normalize(ground({ f: ['gr-fr-strafer-104', 'gr-wh-gripforce-104'], c: 'cp-rpi5', a: ['ai-rpi-hat2'] }));
  assert.deepEqual(core.decodeHash(core.encodeHash(st)), st);
  assert.match(core.encodeHash(st), /&a=ai-rpi-hat2&/);
  /* an old link without a keeps working */
  assert.deepEqual(core.decodeHash('#v=1&d=ground&p=base-indoor&c=rpi4').a, []);
});
