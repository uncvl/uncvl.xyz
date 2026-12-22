// Post-build sanity checks on _site (no dependencies):
//  - every internal href/src resolves to a file
//  - every <img> has an alt attribute
//  - no inline <script> code or style="" attributes (they would break the strict CSP)
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = "_site";
const errors = [];

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
const exists = async (p) => !!(await stat(p).catch(() => null));

async function resolves(urlPath) {
  const clean = decodeURI(urlPath.split(/[?#]/)[0]);
  if (!clean) return true;
  const p = path.join(ROOT, clean);
  if (clean.endsWith("/")) return exists(path.join(p, "index.html"));
  return (await exists(p)) || exists(path.join(p, "index.html"));
}

let pages = 0;
for await (const file of walk(ROOT)) {
  if (!file.endsWith(".html") || file.includes(`${path.sep}admin${path.sep}`)) continue;
  pages++;
  const html = await readFile(file, "utf8");
  const rel = "/" + path.relative(ROOT, file).split(path.sep).join("/");

  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|data:|#)/.test(url)) continue;
    const abs = url.startsWith("/") ? url : path.posix.join(path.posix.dirname(rel), url);
    if (!(await resolves(abs))) errors.push(`${rel}: broken link ${url}`);
  }
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const part of m[1].split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url.startsWith("/") && !(await resolves(url))) errors.push(`${rel}: broken srcset ${url}`);
    }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) errors.push(`${rel}: <img> without alt`);
  if (/\sstyle="/.test(html)) errors.push(`${rel}: inline style attribute (blocked by CSP)`);
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const [, attrs, body] = m;
    if (body.trim() && !/type="application\/ld\+json"/.test(attrs)) errors.push(`${rel}: inline <script> (blocked by CSP)`);
  }
}

// Event sources: after_videos must be links to our PeerTube instance (the only video host the CSP allows);
// promo is a video file (on R2) or such a PeerTube link. YouTube fields are no longer supported.
const SITE = JSON.parse(await readFile("src/_data/site.json", "utf8"));
const PEERTUBE = SITE.peertube.host;
for await (const file of walk("src/events")) {
  if (!file.endsWith("index.md")) continue;
  const fm = ((await readFile(file, "utf8")).match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || "";
  const rel = file.split(path.sep).join("/");
  if (/^\s*youtube(_playlist)?:/m.test(fm)) errors.push(`${rel}: YouTube video field (use after_videos: with a PeerTube link)`);
  if (/^videos:/m.test(fm)) errors.push(`${rel}: old "videos:" field (promo video → promo:, videos from the night → after_videos:)`);
  const isTube = (url) => {
    try { const u = new URL(url); return u.hostname === PEERTUBE && /^\/(w|videos\/watch|videos\/embed)\/[A-Za-z0-9-]{6,}\/?$/.test(u.pathname); } catch { return false; }
  };
  const block = (fm.match(/^after_videos:\n((?:[ -][^\n]*\n?)*)/m) || [])[1] || "";
  for (const m of block.matchAll(/url:\s*["']?([^"'\s]+)/g)) {
    if (!isTube(m[1])) errors.push(`${rel}: after video link is not a ${PEERTUBE} video: ${m[1]}`);
  }
  const ra = (fm.match(/^resident_advisor:\s*["']?([^"'\s]+)/m) || [])[1];
  if (ra && !/^https:\/\/ra\.co\/events\/\d+$/.test(ra)) errors.push(`${rel}: resident_advisor is not an RA event link: ${ra}`);
  const promo = (fm.match(/^promo:\s*["']?([^"'\s]+)/m) || [])[1];
  if (promo && /^https?:/.test(promo) && !promo.startsWith("https://media.uncvl.xyz/") && !isTube(promo)) {
    errors.push(`${rel}: promo must be an uploaded video or a ${PEERTUBE} link: ${promo}`);
  }
}

// Genre fields (events, people, releases) must name an existing genre (src/sound/genres).
// Names are compared case-insensitively.
const namesIn = async (dir) => {
  const out = new Set();
  for await (const f of walk(dir)) {
    if (!f.endsWith(".md")) continue;
    const m = (await readFile(f, "utf8")).match(/^name:\s*["']?(.+?)["']?\s*$/m);
    if (m) out.add(m[1].toLowerCase());
  }
  return out;
};
const GENRES = await namesIn("src/sound/genres");
const flowList = (fm, key) => {
  const m = fm.match(new RegExp(`^${key}:\\s*(\\[.*\\])\\s*$`, "m"));
  if (m) { try { return JSON.parse(m[1].replace(/'/g, '"')); } catch { return []; } }
  const b = fm.match(new RegExp(`^${key}:\\s*\\n((?:\\s+-\\s+[^\\n]*\\n?)*)`, "m"));
  return b ? [...b[1].matchAll(/-\s+["']?(.+?)["']?\s*$/gm)].map((x) => x[1]) : [];
};
// Event content (activities) and lineup act types must come from the lists in src/_data/vocab.json.
const VOCAB = JSON.parse(await readFile("src/_data/vocab.json", "utf8"));
const inList = (list, v) => (list || []).some((x) => x.en === v);
for await (const file of walk("src/events")) {
  if (!file.endsWith("index.md")) continue;
  const fm = ((await readFile(file, "utf8")).match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || "";
  const rel = file.split(path.sep).join("/");
  for (const a of flowList(fm, "activities")) if (!inList(VOCAB.activities, a)) errors.push(`${rel}: event content "${a}" is not in Site texts → Lists`);
  // act_type is a list (or, in older files, a single value): inline [..], a block list below it, or one value
  const lines = fm.split(/\r?\n/);
  lines.forEach((line, i) => {
    const m = line.match(/^(\s+)act_type:\s*(.*)$/);
    if (!m) return;
    let vals = [];
    const v = m[2].trim();
    if (v.startsWith("[")) vals = v.slice(1, -1).split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    else if (v) vals = [v.replace(/^["']|["']$/g, "")];
    else for (let j = i + 1; j < lines.length && /^\s+-\s/.test(lines[j]) && lines[j].search(/\S/) > m[1].length; j++) vals.push(lines[j].replace(/^\s+-\s+/, "").replace(/^["']|["']$/g, "").trim());
    for (const a of vals) if (!inList(VOCAB.act_types, a)) errors.push(`${rel}: act type "${a}" is not in Site texts → Lists`);
  });
  for (const c of flowList(fm, "category")) if (!(c in SITE.categories)) errors.push(`${rel}: unknown event type "${c}"`);
}
for (const dir of ["src/events", "src/artists", "src/releases"]) {
  for await (const file of walk(dir)) {
    if (!file.endsWith(".md")) continue;
    const fm = ((await readFile(file, "utf8")).match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || "";
    const rel = file.split(path.sep).join("/");
    for (const g of flowList(fm, "music_genres")) if (!GENRES.has(String(g).toLowerCase())) errors.push(`${rel}: unknown music genre "${g}" (add it under Sound → Genres)`);
  }
}
// People: supergenres must exist, and the fixed lists only hold values from src/_data/peopleFields.json.
const SUPERS = await namesIn("src/sound/supergenres");
const PEOPLE = JSON.parse(await readFile("src/_data/peopleFields.json", "utf8"));
for await (const file of walk("src/artists")) {
  if (!file.endsWith(".md")) continue;
  const fm = ((await readFile(file, "utf8")).match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || "";
  const rel = file.split(path.sep).join("/");
  for (const s of flowList(fm, "supergenres")) if (!SUPERS.has(s.toLowerCase())) errors.push(`${rel}: unknown supergenre "${s}"`);
  for (const key of Object.keys(PEOPLE)) for (const v of flowList(fm, key)) if (!inList(PEOPLE[key], v)) errors.push(`${rel}: unknown ${key} "${v}"`);
}
// Links (footer, /links/ pages): every icon must be in the sprite (brand/icons)
const ACCOUNTS = JSON.parse(await readFile("src/_data/accounts.json", "utf8"));
for (const a of [...ACCOUNTS.music, ...ACCOUNTS.fediverse]) {
  if (!(await exists(`brand/icons/${a.icon}.svg`))) errors.push(`src/_data/accounts.json: no icon "${a.icon}" for ${a.name}`);
}
// Every noindex page must also send the header (added in eleventy.config.js), or Crawler Hints would
// send its address to search engines. /admin/* has its own rule. Cloudflare reads at most 100 rules.
const HEADERS = (await readFile("_site/_headers", "utf8")).replace(/\r\n/g, "\n");
for await (const file of walk("_site")) {
  if (!file.endsWith("index.html")) continue;
  const url = `/${path.relative("_site", path.dirname(file)).split(path.sep).join("/")}/`.replace("//", "/");
  if (url.startsWith("/admin/") || !/<meta name="robots" content="noindex">/.test(await readFile(file, "utf8"))) continue;
  if (!HEADERS.includes(`\n${url}\n  X-Robots-Tag: noindex\n`)) errors.push(`${url}: noindex page without an X-Robots-Tag header in _headers`);
}
const RULES = HEADERS.split("\n").filter((l) => /^(\/|https?:)/.test(l)).length;
if (RULES > 100) errors.push(`_headers has ${RULES} rules; Cloudflare reads only the first 100`);

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n[check] ${errors.length} problem(s) in ${pages} pages`);
  process.exit(1);
}
console.log(`[check] ${pages} pages OK`);
