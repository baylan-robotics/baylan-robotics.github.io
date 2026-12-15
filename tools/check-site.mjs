#!/usr/bin/env node
/*
 * Static checks for the bilingual site. Node 18 or newer, no dependencies.
 *
 *   node tools/check-site.mjs [--final] [--json] [--root <dir>]
 *
 * Rules (each finding carries a file and a line)
 *   a links         relative href, src, srcset, og:image and CSS url() targets exist, also full links under SITE_URL
 *   b twins         every en/X.html has vi/X.html and the reverse
 *   c hreflang      rel="alternate" hreflang en and vi, and the EN/VI switch links, point to the twin pair
 *   d h1            exactly one <h1> per page (root index.html and 404.html without one is a warning)
 *   e lang          <html lang> is set and matches the folder (en/ is "en", vi/ is "vi")
 *   f alt           every <img> has an alt attribute
 *   g noopener      target="_blank" links carry rel="noopener"
 *   h placeholders  BRANDNAME and contact placeholders, info by default, errors with --final
 *   i colons        a colon in visible prose, warning only
 *
 * Exit code 1 when there is any error, 0 otherwise, 2 for bad usage.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `Usage  node tools/check-site.mjs [--final] [--json] [--root <dir>]
  --final       treat BRANDNAME and contact placeholders as errors
  --json        print machine-readable JSON
  --root <dir>  site root to check (default is the folder above tools/)`;

const RULES = {
  a: "links",
  b: "twins",
  c: "hreflang",
  d: "h1",
  e: "lang",
  f: "alt",
  g: "noopener",
  h: "placeholders",
  i: "colons",
};
const RULE_ID = Object.fromEntries(Object.entries(RULES).map(([id, name]) => [name, id]));
const RULE_ORDER = Object.values(RULES);

// The published address. Full links under it, such as hreflang and og:image, are checked as files of this site.
const SITE_URL = "https://baylan-robotics.github.io/";

// Google Search Console verification files are served as they are, so the checks skip them.
const VERIFY_FILE = /^google[0-9a-f]+\.html$/;

// Folders never walked. Dot folders (.git, .github, .preview) are skipped too.
const SKIP_DIRS = new Set(["docs", "node_modules", ".git"]);
// Placeholders are searched in served text files, not in the checker or the tests.
const PLACEHOLDER_SKIP_DIRS = new Set(["tools", "tests"]);
const PLACEHOLDER_EXT = new Set([".html", ".htm", ".js", ".mjs", ".css", ".svg", ".json", ".txt", ".xml", ".webmanifest"]);
const PLACEHOLDERS = [
  { name: "BRANDNAME", re: /BRANDNAME/g },
  { name: "hello@example.com", re: /hello@example\.com/g },
  { name: "0000000000", re: /0000000000/g },
  { name: "+84 000 000 000", re: /\+84 ?000 ?000 ?000/g },
  { name: "https://www.facebook.com/ (bare)", re: /https:\/\/www\.facebook\.com\/(?=["'\s<)]|$)/g },
];

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW = new Set(["script", "style", "textarea", "title"]);
const COLON_TAGS = new Set(["h1", "h2", "h3", "h4", "p", "li", "a", "button", "label", "summary", "dt", "dd"]);
const COLON_SKIP_TAGS = new Set(["figcaption", "caption", "script", "style", "code", "pre", "kbd", "samp", "svg", "math"]);
const COLON_SKIP_CLASS = "pub__title";
// Start tags that close an open <p> (HTML optional end tags), and the scopes used for p, li, dt and dd.
const P_CLOSERS = new Set([
  "address", "article", "aside", "blockquote", "details", "dialog", "div", "dl", "fieldset", "figcaption",
  "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "main", "menu",
  "nav", "ol", "p", "pre", "section", "summary", "table", "ul",
]);
const P_SCOPE = new Set(["button", "table", "td", "th", "caption", "template", "object", "html", "body", "svg", "math"]);
const LI_SCOPE = new Set(["ul", "ol", "menu", "table", "td", "th", "template", "html", "body", "svg", "math"]);
const DL_SCOPE = new Set(["dl", "table", "td", "th", "template", "html", "body", "svg", "math"]);

const URL_RE = /\b(?:https?|ftp|file):\/\/[^\s<>"']+|\b(?:mailto|tel|sms|zalo|geo):[^\s<>"']+/gi;
const TIME_RE = /\b\d{1,2}:\d{2}(?::\d{2})?\b/g;
const ID_RE = /\b(?:arxiv|doi|isbn|issn|urn):\S+/gi;
const COLON_RE = /[:：]/;

class UsageError extends Error {}

// ---------- small helpers ----------

function lineIndexer(src) {
  const starts = [0];
  for (let i = src.indexOf("\n"); i !== -1; i = src.indexOf("\n", i + 1)) starts.push(i + 1);
  return (pos) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= pos) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

const NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", colon: ":", sol: "/", num: "#",
  quest: "?", period: ".", comma: ",", lpar: "(", rpar: ")", hellip: "…", ndash: "–",
  mdash: "—", copy: "©", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
};

function decodeEntities(s) {
  if (s.indexOf("&") === -1) return s;
  return s.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g, (m, e) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(cp); } catch { return m; }
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, e) ? NAMED_ENTITIES[e] : m;
  });
}

const isSpace = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
const isLetter = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);

function readText(abs) {
  return fs.readFileSync(abs, "utf8").replace(/^﻿/, "");
}

function listFiles(root) {
  const out = [];
  const walk = (dirAbs, dirRel) => {
    let entries;
    try { entries = fs.readdirSync(dirAbs, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      const rel = dirRel ? `${dirRel}/${ent.name}` : ent.name;
      const abs = path.join(dirAbs, ent.name);
      let isDir = ent.isDirectory();
      let isFile = ent.isFile();
      if (ent.isSymbolicLink()) {
        try { const st = fs.statSync(abs); isFile = st.isFile(); isDir = false; } catch { isFile = false; }
      }
      if (isDir) {
        if (SKIP_DIRS.has(ent.name) || ent.name.startsWith(".")) continue;
        walk(abs, rel);
      } else if (isFile) {
        out.push(rel);
      }
    }
  };
  walk(root, "");
  return out.sort();
}

// ---------- HTML tokenizer (enough for hand-written markup with quoted attributes and inline SVG) ----------

const END_TAG_RE = /<\/([A-Za-z][^\s/>]*)[^>]*>/y;

function parseStartTag(src, lt) {
  const n = src.length;
  let j = lt + 1;
  while (j < n) {
    const c = src.charCodeAt(j);
    if (isSpace(c) || c === 47 || c === 62) break;
    j++;
  }
  const name = src.slice(lt + 1, j).toLowerCase();
  const attrs = [];
  let selfClosing = false;
  while (j < n) {
    let c = src.charCodeAt(j);
    if (isSpace(c)) { j++; continue; }
    if (c === 62) { j++; break; } // ">"
    if (c === 47) { // "/"
      if (src.charCodeAt(j + 1) === 62) { selfClosing = true; j += 2; break; }
      j++;
      continue;
    }
    const nameStart = j;
    j++; // the first character always belongs to the name, even "="
    while (j < n) {
      c = src.charCodeAt(j);
      if (isSpace(c) || c === 47 || c === 62 || c === 61) break;
      j++;
    }
    const attrName = src.slice(nameStart, j).toLowerCase();
    let k = j;
    while (k < n && isSpace(src.charCodeAt(k))) k++;
    let value = null;
    let valuePos = nameStart;
    if (src.charCodeAt(k) === 61) { // "="
      k++;
      while (k < n && isSpace(src.charCodeAt(k))) k++;
      const q = src.charCodeAt(k);
      if (q === 34 || q === 39) {
        const close = src.indexOf(String.fromCharCode(q), k + 1);
        const stop = close === -1 ? n : close;
        value = src.slice(k + 1, stop);
        valuePos = k + 1;
        j = close === -1 ? n : close + 1;
      } else {
        const vs = k;
        while (k < n) {
          const d = src.charCodeAt(k);
          if (isSpace(d) || d === 62) break;
          k++;
        }
        value = src.slice(vs, k);
        valuePos = vs;
        j = k;
      }
    }
    if (!attrs.some((x) => x.name === attrName)) {
      attrs.push({ name: attrName, value: value === null ? "" : decodeEntities(value), pos: valuePos });
    }
  }
  return { type: "start", name, attrs, selfClosing, start: lt, end: j };
}

function tokenize(src) {
  const toks = [];
  const n = src.length;
  let i = 0;
  let textStart = 0;
  const flush = (end) => {
    if (end > textStart) toks.push({ type: "text", start: textStart, raw: src.slice(textStart, end) });
  };
  while (i < n) {
    const lt = src.indexOf("<", i);
    if (lt === -1) break;
    const next = src.charCodeAt(lt + 1);
    if (src.startsWith("<!--", lt)) {
      flush(lt);
      const end = src.indexOf("-->", lt + 4);
      i = textStart = end === -1 ? n : end + 3;
    } else if (next === 33 || next === 63) { // <!DOCTYPE>, <![CDATA[ ]]>, <?pi?>
      flush(lt);
      const cdata = src.startsWith("<![CDATA[", lt);
      const end = cdata ? src.indexOf("]]>", lt) : src.indexOf(">", lt);
      i = textStart = end === -1 ? n : end + (cdata ? 3 : 1);
    } else if (next === 47) { // end tag
      END_TAG_RE.lastIndex = lt;
      const m = END_TAG_RE.exec(src);
      if (m) {
        flush(lt);
        toks.push({ type: "end", name: m[1].toLowerCase(), start: lt });
        i = textStart = lt + m[0].length;
      } else {
        i = lt + 1;
      }
    } else if (isLetter(next)) {
      flush(lt);
      const tag = parseStartTag(src, lt);
      toks.push(tag);
      i = textStart = tag.end;
      if (RAW.has(tag.name) && !tag.selfClosing) {
        const close = new RegExp(`</${tag.name}(?=[\\s/>])[^>]*>`, "gi");
        close.lastIndex = i;
        const m = close.exec(src);
        const end = m ? m.index : n;
        toks.push({ type: "raw", name: tag.name, start: i, raw: src.slice(i, end) });
        if (m) toks.push({ type: "end", name: tag.name, start: m.index });
        i = textStart = m ? m.index + m[0].length : n;
      }
    } else {
      i = lt + 1; // a lone "<" stays in the text
    }
  }
  flush(n);
  return toks;
}

// ---------- URL and CSS helpers ----------

function cssRefs(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi;
  const out = [];
  let m;
  while ((m = re.exec(clean))) {
    out.push({ url: m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? "", offset: m.index });
  }
  return out;
}

function srcsetUrls(value) {
  const urls = [];
  let i = 0;
  const n = value.length;
  while (i < n) {
    while (i < n && (isSpace(value.charCodeAt(i)) || value[i] === ",")) i++;
    if (i >= n) break;
    let j = i;
    while (j < n && !isSpace(value.charCodeAt(j))) j++;
    let url = value.slice(i, j);
    const endsWithComma = url.endsWith(",");
    if (endsWithComma) url = url.replace(/,+$/, "");
    if (url) urls.push(url);
    i = j;
    if (!endsWithComma) while (i < n && value[i] !== ",") i++;
  }
  return urls;
}

// Resolve a URL found in fromRel. Returns null for external URLs, pure #fragments and empty values.
function resolveLocal(fromRel, rawUrl) {
  let u = String(rawUrl).trim();
  if (!u || u.startsWith("#")) return null;
  // A full link to the published site is checked like a root-relative one, without the /<repo>/ warning.
  const lower = u.toLowerCase();
  const onSite = lower.startsWith(SITE_URL.toLowerCase()) || lower === SITE_URL.slice(0, -1).toLowerCase();
  if (onSite) u = "/" + u.slice(SITE_URL.length);
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith("//")) return null;
  u = u.replace(/[?#][\s\S]*$/, "");
  if (!u) return null;
  let decoded = u;
  try { decoded = decodeURI(u); } catch { /* keep the raw path */ }
  const rootRelative = decoded.startsWith("/");
  const joined = rootRelative ? decoded.replace(/^\/+/, "") : path.posix.join(path.posix.dirname(fromRel), decoded);
  let rel = path.posix.normalize(joined || ".");
  const dirHint = decoded.endsWith("/") || rel === "." || rel.endsWith("/");
  if (rel === ".") rel = "";
  rel = rel.replace(/\/+$/, "");
  const outside = rel === ".." || rel.startsWith("../");
  return { rel, dirHint, rootRelative: rootRelative && !onSite, outside };
}

// ---------- page analysis ----------

function attrOf(tag, name) {
  for (const a of tag.attrs) if (a.name === name) return a;
  return null;
}

function relTokens(tag) {
  const rel = attrOf(tag, "rel");
  return rel ? rel.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
}

function hasClass(tag, cls) {
  const c = attrOf(tag, "class");
  return !!c && c.value.split(/\s+/).includes(cls);
}

function blank(s) {
  return "\u0000".repeat(s.length);
}

function findProseColon(chunks, lineOf) {
  const parts = chunks.map((c) => ({ text: decodeEntities(c.raw), pos: c.start }));
  const joined = parts.map((p) => p.text).join("");
  const masked = joined.replace(URL_RE, blank).replace(TIME_RE, blank).replace(ID_RE, blank);
  const idx = masked.search(COLON_RE);
  if (idx === -1) return null;
  let offset = 0;
  let line = lineOf(parts[0].pos);
  for (const p of parts) {
    if (idx < offset + p.text.length) {
      const before = p.text.slice(0, idx - offset);
      line = lineOf(p.pos) + (before.match(/\n/g) || []).length;
      break;
    }
    offset += p.text.length;
  }
  const from = Math.max(0, idx - 40);
  const to = Math.min(joined.length, idx + 40);
  let snippet = joined.slice(from, to).replace(/\s+/g, " ").trim();
  if (from > 0) snippet = `...${snippet}`;
  if (to < joined.length) snippet = `${snippet}...`;
  return { line, snippet };
}

function analyzeHtml(src) {
  const lineOf = lineIndexer(src);
  const toks = tokenize(src);
  const out = {
    htmlLine: 1, headLine: null, bodyLine: null, lang: null,
    h1Lines: [], refs: [], alternates: [], switchLinks: [], imgNoAlt: [], blankNoOpener: [], colons: [],
  };
  let seenHtml = false;
  const stack = [];

  const finalize = (el) => {
    if (!el.target || el.chunks.length === 0) return;
    const hit = findProseColon(el.chunks, lineOf);
    if (hit) out.colons.push({ line: hit.line, tag: el.name, snippet: hit.snippet });
  };
  const popTo = (k) => { while (stack.length > k) finalize(stack.pop()); };
  const closeInScope = (name, scope) => {
    for (let k = stack.length - 1; k >= 0; k--) {
      if (stack[k].name === name) { popTo(k); return; }
      if (scope.has(stack[k].name)) return;
    }
  };

  const inspect = (t) => {
    const line = lineOf(t.start);
    const at = (a) => lineOf(a.pos);
    switch (t.name) {
      case "html":
        if (!seenHtml) {
          seenHtml = true;
          out.htmlLine = line;
          const lang = attrOf(t, "lang");
          out.lang = lang ? lang.value.trim() : null;
        }
        break;
      case "head": if (out.headLine === null) out.headLine = line; break;
      case "body": if (out.bodyLine === null) out.bodyLine = line; break;
      case "h1": out.h1Lines.push(line); break;
      case "img": if (!attrOf(t, "alt")) out.imgNoAlt.push(line); break;
      case "meta": {
        const key = (attrOf(t, "property") || attrOf(t, "name") || { value: "" }).value.trim().toLowerCase();
        const content = attrOf(t, "content");
        if (content && /^(og:image(:url|:secure_url)?|twitter:image)$/.test(key)) {
          out.refs.push({ attr: key, url: content.value, line: at(content) });
        }
        break;
      }
      case "link": {
        const hreflang = attrOf(t, "hreflang");
        if (hreflang && relTokens(t).includes("alternate")) {
          const href = attrOf(t, "href");
          out.alternates.push({ hreflang: hreflang.value.trim().toLowerCase(), href: href ? href.value : "", line });
        }
        break;
      }
      case "a": {
        const dataLang = attrOf(t, "data-lang");
        const href = attrOf(t, "href");
        if (dataLang && href) out.switchLinks.push({ lang: dataLang.value.trim().toLowerCase(), href: href.value, line: at(href) });
        break;
      }
      default: break;
    }
    if (t.name === "a" || t.name === "area") {
      const target = attrOf(t, "target");
      if (target && target.value.trim().toLowerCase() === "_blank" && !relTokens(t).includes("noopener")) {
        out.blankNoOpener.push({ line, href: (attrOf(t, "href") || { value: "" }).value });
      }
    }
    for (const key of ["href", "src", "xlink:href"]) {
      const a = attrOf(t, key);
      if (a) out.refs.push({ attr: key, url: a.value, line: at(a) });
    }
    const srcset = attrOf(t, "srcset");
    if (srcset) for (const url of srcsetUrls(srcset.value)) out.refs.push({ attr: "srcset", url, line: at(srcset) });
    const style = attrOf(t, "style");
    if (style && /url\(/i.test(style.value)) {
      for (const ref of cssRefs(style.value)) out.refs.push({ attr: "style url()", url: ref.url, line: at(style) });
    }
  };

  for (const t of toks) {
    if (t.type === "start") {
      const top = stack[stack.length - 1];
      const inForeign = !!(top && top.foreign);
      if (!inForeign) {
        if (P_CLOSERS.has(t.name)) closeInScope("p", P_SCOPE);
        if (t.name === "li") closeInScope("li", LI_SCOPE);
        if (t.name === "dt" || t.name === "dd") { closeInScope("dt", DL_SCOPE); closeInScope("dd", DL_SCOPE); }
      }
      inspect(t);
      const foreign = inForeign || t.name === "svg" || t.name === "math";
      const isVoid = !foreign && VOID.has(t.name);
      if (isVoid || (foreign && t.selfClosing)) continue;
      const parent = stack[stack.length - 1];
      const skip = !!(parent && parent.skip) || foreign || COLON_SKIP_TAGS.has(t.name) || hasClass(t, COLON_SKIP_CLASS);
      stack.push({ name: t.name, foreign, skip, target: !skip && COLON_TAGS.has(t.name), chunks: [] });
    } else if (t.type === "end") {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].name === t.name) { popTo(k); break; }
      }
    } else if (t.type === "text") {
      const top = stack[stack.length - 1];
      if (!top || top.skip) continue;
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].target) { stack[k].chunks.push(t); break; }
      }
    } else if (t.type === "raw" && t.name === "style") {
      for (const ref of cssRefs(t.raw)) out.refs.push({ attr: "url()", url: ref.url, line: lineOf(t.start + ref.offset) });
    }
  }
  popTo(0);
  if (out.headLine === null) out.headLine = out.htmlLine;
  if (out.bodyLine === null) out.bodyLine = out.htmlLine;
  return out;
}

// ---------- the checks ----------

function checkSite(root, opts) {
  const files = listFiles(root).filter((f) => !VERIFY_FILE.test(f));
  const fileSet = new Set(files);
  const dirSet = new Set([""]);
  for (const f of files) {
    const parts = f.split("/");
    for (let k = 1; k < parts.length; k++) dirSet.add(parts.slice(0, k).join("/"));
  }
  const htmlFiles = files.filter((f) => /\.html?$/i.test(f));
  const cssFiles = files.filter((f) => f.startsWith("assets/css/") && f.toLowerCase().endsWith(".css"));
  const findings = [];
  const add = (level, rule, file, line, message, extra = {}) => {
    findings.push({ level, rule, id: RULE_ID[rule], file, line, message, ...extra });
  };

  const sources = new Map();
  const pages = new Map();
  for (const rel of htmlFiles) {
    const src = readText(path.join(root, rel));
    sources.set(rel, src);
    pages.set(rel, analyzeHtml(src));
  }

  // Normalized target of a local URL, with a folder resolved to its index.html.
  const targetOf = (fromRel, url) => {
    const r = resolveLocal(fromRel, url);
    if (!r || r.outside) return null;
    if (r.dirHint || dirSet.has(r.rel)) return r.rel ? `${r.rel}/index.html` : "index.html";
    return r.rel;
  };

  // a: link targets
  const checkRef = (fromRel, ref, allowRootRelative) => {
    const r = resolveLocal(fromRel, ref.url);
    if (!r) return;
    if (r.rootRelative && !allowRootRelative) {
      add("warning", "links", fromRel, ref.line, `root-relative ${ref.attr} "${ref.url}" breaks when the site is served under /<repo>/`);
    }
    if (r.outside) {
      add("error", "links", fromRel, ref.line, `${ref.attr} "${ref.url}" points outside the site root`, { url: ref.url });
      return;
    }
    const asFile = !r.dirHint && r.rel !== "" && fileSet.has(r.rel);
    const indexRel = r.rel ? `${r.rel}/index.html` : "index.html";
    const asDir = (r.dirHint || dirSet.has(r.rel)) && fileSet.has(indexRel);
    if (asFile || asDir) return;
    const shown = r.dirHint || dirSet.has(r.rel) ? indexRel : r.rel;
    const onDisk = fs.existsSync(path.join(root, shown));
    const why = onDisk ? "is not published (docs/, node_modules/ or a dot folder)" : "is missing";
    add("error", "links", fromRel, ref.line, `${ref.attr} "${ref.url}" target ${shown} ${why}`, { url: ref.url, target: shown });
  };
  for (const [rel, page] of pages) {
    for (const ref of page.refs) checkRef(rel, ref, rel === "404.html");
  }
  for (const rel of cssFiles) {
    const css = readText(path.join(root, rel));
    const lineOf = lineIndexer(css);
    for (const ref of cssRefs(css)) checkRef(rel, { attr: "url()", url: ref.url, line: lineOf(ref.offset) }, false);
  }

  // b: twins
  for (const [rel, page] of pages) {
    const m = /^(en|vi)\/(.+)$/.exec(rel);
    if (!m) continue;
    const other = m[1] === "en" ? "vi" : "en";
    const twin = `${other}/${m[2]}`;
    if (!pages.has(twin)) {
      add("error", "twins", rel, page.htmlLine, `no ${other === "vi" ? "Vietnamese" : "English"} twin, expected ${twin}`, { expected: twin });
    }
  }

  // c: hreflang alternates and language switch links
  for (const [rel, page] of pages) {
    const m = /^(en|vi)\/(.+)$/.exec(rel);
    let expected = null;
    if (m) expected = { en: `en/${m[2]}`, vi: `vi/${m[2]}` };
    else if (rel === "index.html") expected = { en: "en/index.html", vi: "vi/index.html" };
    if (!expected) continue;
    for (const lang of ["en", "vi"]) {
      const alts = page.alternates.filter((x) => x.hreflang === lang || x.hreflang.startsWith(`${lang}-`));
      if (alts.length === 0) {
        add("error", "hreflang", rel, page.headLine, `missing <link rel="alternate" hreflang="${lang}">, expected ${expected[lang]}`);
        continue;
      }
      if (alts.length > 1) add("error", "hreflang", rel, alts[1].line, `duplicate hreflang="${lang}" (first at line ${alts[0].line})`);
      const got = targetOf(rel, alts[0].href);
      if (got !== expected[lang]) {
        add("error", "hreflang", rel, alts[0].line, `hreflang="${lang}" points to ${got ?? `"${alts[0].href}"`}, expected ${expected[lang]}`);
      }
    }
    for (const s of page.switchLinks) {
      if (s.lang !== "en" && s.lang !== "vi") continue;
      const got = targetOf(rel, s.href);
      if (got !== expected[s.lang]) {
        add("error", "hreflang", rel, s.line, `language switch data-lang="${s.lang}" points to ${got ?? `"${s.href}"`}, expected ${expected[s.lang]}`);
      }
    }
  }

  // d, e, f, g, i: per page
  for (const [rel, page] of pages) {
    const special = rel === "index.html" || rel === "404.html";
    const n = page.h1Lines.length;
    if (n === 0) add(special ? "warning" : "error", "h1", rel, page.bodyLine, "no <h1>");
    else if (n > 1) add("error", "h1", rel, page.h1Lines[1], `${n} <h1> elements, expected 1 (others at line ${page.h1Lines.filter((_, k) => k !== 1).join(", ")})`);

    const folder = /^(en|vi)\//.exec(rel);
    if (!page.lang) add("error", "lang", rel, page.htmlLine, "<html> has no lang attribute");
    else if (folder) {
      const lang = page.lang.toLowerCase();
      if (lang !== folder[1] && !lang.startsWith(`${folder[1]}-`)) {
        add("error", "lang", rel, page.htmlLine, `<html lang="${page.lang}"> in ${folder[1]}/, expected "${folder[1]}"`);
      }
    }

    for (const line of page.imgNoAlt) add("error", "alt", rel, line, "<img> has no alt attribute");
    for (const b of page.blankNoOpener) add("error", "noopener", rel, b.line, `target="_blank" without rel="noopener" (href "${b.href}")`);
    for (const c of page.colons) add("warning", "colons", rel, c.line, `colon in <${c.tag}> "${c.snippet}"`);
  }

  // h: placeholders
  const totals = {};
  const perFile = {};
  const phFiles = files.filter((f) => PLACEHOLDER_EXT.has(path.posix.extname(f).toLowerCase()) && !PLACEHOLDER_SKIP_DIRS.has(f.split("/")[0]));
  for (const rel of phFiles) {
    const src = sources.get(rel) ?? readText(path.join(root, rel));
    let lineOf = null;
    for (const ph of PLACEHOLDERS) {
      ph.re.lastIndex = 0;
      const byLine = new Map();
      let m;
      while ((m = ph.re.exec(src))) {
        lineOf = lineOf || lineIndexer(src);
        const line = lineOf(m.index);
        byLine.set(line, (byLine.get(line) || 0) + 1);
      }
      if (byLine.size === 0) continue;
      let count = 0;
      for (const c of byLine.values()) count += c;
      totals[ph.name] = (totals[ph.name] || 0) + count;
      (perFile[rel] = perFile[rel] || {})[ph.name] = count;
      if (opts.final) {
        for (const [line, c] of byLine) add("error", "placeholders", rel, line, `placeholder ${ph.name}${c > 1 ? ` (${c} on this line)` : ""}`);
      }
    }
  }
  const placeholderTotal = Object.values(totals).reduce((s, v) => s + v, 0);
  if (!opts.final && placeholderTotal > 0) {
    const list = Object.entries(totals).map(([k, v]) => `${k} ${v}`).join(", ");
    add("info", "placeholders", null, null, `${list} in ${Object.keys(perFile).length} files. They become errors with --final`, { counts: totals });
  }

  // summary
  const levelRank = { error: 0, warning: 1, info: 2 };
  findings.sort((x, y) =>
    levelRank[x.level] - levelRank[y.level] ||
    RULE_ORDER.indexOf(x.rule) - RULE_ORDER.indexOf(y.rule) ||
    String(x.file).localeCompare(String(y.file)) ||
    (x.line || 0) - (y.line || 0));
  const byRule = {};
  for (const name of RULE_ORDER) byRule[name] = { error: 0, warning: 0, info: 0 };
  for (const f of findings) byRule[f.rule][f.level]++;
  const count = (level) => findings.filter((f) => f.level === level).length;
  const summary = { errors: count("error"), warnings: count("warning"), info: count("info"), byRule };
  return {
    tool: "check-site",
    root,
    final: !!opts.final,
    ok: summary.errors === 0,
    scanned: { html: htmlFiles.length, css: cssFiles.length, placeholderFiles: phFiles.length },
    summary,
    placeholders: { totals, files: perFile },
    findings,
  };
}

// ---------- output ----------

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function formatText(report) {
  const lines = [];
  const { summary } = report;
  lines.push(`check-site  ${report.root}${report.final ? "  (final)" : ""}`);
  lines.push(`Scanned ${plural(report.scanned.html, "HTML file")}, ${plural(report.scanned.css, "CSS file")}, ${plural(report.scanned.placeholderFiles, "file")} for placeholders`);
  const where = (f) => (f.file ? `${f.file}${f.line ? `:${f.line}` : ""}` : "");
  const section = (level, title) => {
    const list = report.findings.filter((f) => f.level === level);
    if (list.length === 0) return;
    lines.push("");
    lines.push(`${title} (${list.length})`);
    for (const f of list) {
      const loc = where(f);
      lines.push(`  ${f.rule.padEnd(12)} ${loc ? `${loc}  ` : ""}${f.message}`);
    }
  };
  section("error", "Errors");
  section("warning", "Warnings");
  section("info", "Info");
  lines.push("");
  const parts = [];
  for (const name of RULE_ORDER) {
    const r = summary.byRule[name];
    const bits = [];
    if (r.error) bits.push(plural(r.error, "error"));
    if (r.warning) bits.push(plural(r.warning, "warning"));
    if (bits.length) parts.push(`${name} ${bits.join(" ")}`);
  }
  lines.push(`Summary  ${plural(summary.errors, "error")}, ${plural(summary.warnings, "warning")}${parts.length ? `  (${parts.join(", ")})` : ""}`);
  const missing = new Map();
  for (const f of report.findings) if (f.target) missing.set(f.target, (missing.get(f.target) || 0) + 1);
  if (missing.size) {
    const list = [...missing].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([t, c]) => `${t} (${c})`);
    lines.push(`Missing  ${list.join(", ")}`);
  }
  lines.push(`Result   ${report.ok ? "PASS" : "FAIL"}`);
  return `${lines.join("\n")}\n`;
}

function parseArgs(argv) {
  const opts = { final: false, json: false, root: null, help: false };
  for (let k = 0; k < argv.length; k++) {
    const arg = argv[k];
    if (arg === "--final") opts.final = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--root") {
      if (k + 1 >= argv.length) throw new UsageError("--root needs a directory");
      opts.root = argv[++k];
    } else if (arg.startsWith("--root=")) opts.root = arg.slice("--root=".length);
    else if (arg === "-h" || arg === "--help") opts.help = true;
    else throw new UsageError(`unknown option ${arg}`);
  }
  return opts;
}

function main() {
  process.stdout.on("error", (err) => {
    if (err && err.code === "EPIPE") process.exit(process.exitCode ?? 0);
    throw err;
  });
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    process.stderr.write(`${err.message}\n${USAGE}\n`);
    process.exitCode = 2;
    return;
  }
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const root = path.resolve(opts.root ?? path.join(here, ".."));
  let isDir = false;
  try { isDir = fs.statSync(root).isDirectory(); } catch { /* reported below */ }
  if (!isDir) {
    process.stderr.write(`not a directory ${root}\n`);
    process.exitCode = 2;
    return;
  }
  const report = checkSite(root, opts);
  process.exitCode = report.ok ? 0 : 1;
  process.stdout.write(opts.json ? `${JSON.stringify(report, null, 2)}\n` : formatText(report));
}

main();
