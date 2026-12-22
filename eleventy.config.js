import path from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import markdownIt from "markdown-it";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

const TZ = "Europe/Istanbul";

const md = markdownIt({ html: true, linkify: true, typographer: false, breaks: true });
// External links: no referrer leakage, no window.opener.
const defaultLinkOpen =
  md.renderer.rules.link_open || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:\/\//.test(href)) tokens[idx].attrSet("rel", "noopener noreferrer");
  return defaultLinkOpen(tokens, idx, options, env, self);
};

// Headings in Markdown get an id from their text (Turkish letters folded to ASCII), so they can be linked
// to with #anchors, e.g. "## Müzik ve Konsept" → id="muzik-ve-konsept". Duplicates get -2, -3…
const slugId = (s) =>
  String(s).toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
md.core.ruler.push("heading_ids", (state) => {
  const seen = new Map();
  state.tokens.forEach((tok, i) => {
    if (tok.type !== "heading_open" || tok.attrGet("id")) return;
    const base = slugId(state.tokens[i + 1]?.content || "") || "section";
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    tok.attrSet("id", n > 1 ? `${base}-${n}` : base);
  });
});

const toDate = (d) => (d instanceof Date ? d : new Date(d));
const startOfToday = () => {
  const now = new Date();
  // compare in Istanbul local date so an event stays "upcoming" for its whole day
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
  return new Date(`${ymd}T00:00:00Z`);
};

export default function (eleventyConfig) {
  eleventyConfig.setLibrary("md", md);

  // ---- assets ----
  eleventyConfig.addPassthroughCopy({ "src/assets/fonts": "assets/fonts" });
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
  eleventyConfig.addPassthroughCopy({ public: "/" });
  eleventyConfig.addPassthroughCopy({ ".brand": "/" });
  eleventyConfig.addPassthroughCopy({ ".vendor": "/" }); // bundled libraries (scripts/vendor.mjs)
  // CMS: self-hosted Sveltia bundle + lazily loaded backend chunks (no source maps)
  const noMaps = { filter: ["**/*", "!**/*.map"] };
  eleventyConfig.addPassthroughCopy({ "node_modules/@sveltia/cms/dist/sveltia-cms.js": "admin/sveltia-cms.js" });
  eleventyConfig.addPassthroughCopy({ "node_modules/@sveltia/cms/dist/chunks": "admin/chunks" }, noMaps);
  // Pretext (text layout for the glitch scroll effect, src/assets/js/scroll-fx.js): browser ES modules as published
  eleventyConfig.addPassthroughCopy({ "node_modules/@chenglou/pretext/dist": "assets/js/vendor/pretext" }, { filter: ["**/*.js"] });
  // full-size masters stay downloadable next to their page bundle (linked from posters/gallery)
  eleventyConfig.addPassthroughCopy("src/events/**/*.{jpg,jpeg,png,webp}");
  eleventyConfig.addPassthroughCopy("src/releases/**/*.{jpg,jpeg,png,webp}");
  eleventyConfig.addPassthroughCopy("src/posts/**/*.{jpg,jpeg,png,webp}");
  eleventyConfig.addPassthroughCopy("src/artists/**/*.{jpg,jpeg,png,webp}");
  eleventyConfig.addWatchTarget("src/assets/");

  // ---- responsive images: every <img> pointing at a local raster becomes <picture> avif/webp/jpeg ----
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    extensions: "html",
    formats: ["avif", "webp", "jpeg"],
    // capped at 1440: full-size masters are linked separately (poster/gallery click-through)
    widths: [400, 800, 1400],
    urlPath: "/img/",
    outputDir: "_site/img/",
    failOnError: true,
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async" },
      pictureAttributes: {},
    },
    sharpJpegOptions: { quality: 78, mozjpeg: true },
    sharpWebpOptions: { quality: 76 },
    sharpAvifOptions: { quality: 55 },
  });

  // ---- collections ----
  const byDateAsc = (a, b) => toDate(a.data.date) - toDate(b.data.date);
  const published = (items) => items.filter((i) => !i.data.draft); // draft: true hides an entry everywhere
  // visibility: unlisted keeps the page (anyone with the link can open it) but leaves it out of every list,
  // the feed, the sitemap and search engines. The list collections below are listed-only; the all* ones
  // keep unlisted entries for lookups (event numbers, linking a lineup name to its artist page).
  const listed = (items) => items.filter((i) => i.data.visibility !== "unlisted");
  const allEvents = (api) =>
    published(api.getFilteredByGlob("src/events/*/index.md"))
      .sort(byDateAsc)
      .map((item, i) => {
        item.data.seq = i + 1; // numbered among all events, so hiding one doesn't renumber the others
        return item;
      });
  eleventyConfig.addCollection("allEvents", allEvents);
  eleventyConfig.addCollection("events", (api) => listed(allEvents(api)));
  eleventyConfig.addCollection("upcomingEvents", (api) =>
    listed(allEvents(api)).filter((e) => toDate(e.data.date) >= startOfToday())
  );
  eleventyConfig.addCollection("pastEvents", (api) =>
    listed(allEvents(api))
      .filter((e) => toDate(e.data.date) < startOfToday())
      .reverse()
  );
  eleventyConfig.addFilter("isUpcoming", (date) => toDate(date) >= startOfToday());
  const allReleases = (api) =>
    published(api.getFilteredByGlob("src/releases/*/index.md"))
      .sort((a, b) => {
        // released first (newest first), then upcoming/planned in catalog order
        const ra = a.data.status === "released", rb = b.data.status === "released";
        if (ra !== rb) return ra ? -1 : 1;
        return ra ? toDate(b.data.date) - toDate(a.data.date) : (a.data.order || 0) - (b.data.order || 0);
      });
  eleventyConfig.addCollection("allReleases", allReleases);
  eleventyConfig.addCollection("releases", (api) => listed(allReleases(api)));
  const allArtists = (api) => api.getFilteredByGlob("src/artists/*.md").sort((a, b) => a.data.name.localeCompare(b.data.name, "tr"));
  eleventyConfig.addCollection("allArtists", allArtists);
  eleventyConfig.addCollection("artists", (api) => listed(allArtists(api)));
  // Sound: music genres and supergenres (src/sound/), in the order the team sorted them
  const byOrder = (a, b) => (a.data.order ?? 999) - (b.data.order ?? 999) || a.data.name.localeCompare(b.data.name);
  // visibility: hidden keeps a genre in the CMS only (no page, not on the Sound page or under a supergenre)
  eleventyConfig.addCollection("genres", (api) =>
    published(api.getFilteredByGlob("src/sound/genres/*.md")).filter((g) => g.data.visibility !== "hidden").sort(byOrder)
  );
  eleventyConfig.addCollection("supergenres", (api) => published(api.getFilteredByGlob("src/sound/supergenres/*.md")).sort(byOrder));
  eleventyConfig.addCollection("workUnits", (api) => published(api.getFilteredByGlob("src/work-units/*.md")).sort(byOrder));
  // how many entries have text only in the other language (for one "needs translation" note per list)
  eleventyConfig.addFilter("untranslated", (items, lang) => {
    const other = lang === "en" ? "tr" : "en";
    const has = (d, l) => d[`note_${l}`] || d[`text_${l}`];
    return (items || []).filter((i) => !has(i.data, lang) && has(i.data, other)).length;
  });
  eleventyConfig.addCollection("posts", (api) =>
    listed(published(api.getFilteredByGlob("src/posts/**/*.md"))).sort((a, b) => byDateAsc(b, a))
  );

  // ---- filters ----
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? md.renderInline(String(s)) : ""));
  eleventyConfig.addFilter("date", (d, style = "dots") => {
    if (!d) return "";
    const date = toDate(d);
    const p = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...o }).format(date);
    if (style === "iso") return date.toISOString().slice(0, 10);
    if (style === "short") return `${p({ day: "2-digit" })}.${p({ month: "2-digit" })}.${p({ year: "2-digit" })}`;
    if (style === "year") return p({ year: "numeric" });
    if (style === "long-en") return p({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
    if (style === "long-tr")
      return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
    return `${p({ day: "2-digit" })}.${p({ month: "2-digit" })}.${p({ year: "numeric" })}`;
  });
  eleventyConfig.addFilter("hex", (n, pad = 2) => "0x" + Number(n).toString(16).toUpperCase().padStart(pad, "0"));
  // allow line breaks after underscores in codenames (escapes first, so the result is safe to output raw)
  eleventyConfig.addFilter("wbr", (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/_/g, "_<wbr>"));
  eleventyConfig.addFilter("pad", (n, len = 2) => String(n).padStart(len, "0"));
  eleventyConfig.addFilter("codename", (s) => String(s || "").trim().toUpperCase().replace(/[\s-]+/g, "_"));
  // path of a file inside the page bundle, relative to the input dir (for <img src> and links)
  eleventyConfig.addFilter("bundle", (file, inputPath) => {
    if (!file) return "";
    if (/^(https?:)?\//.test(file)) return file;
    const dir = path.posix.dirname(inputPath.replace(/\\/g, "/").replace(/^\.\//, "").replace(/^src\//, ""));
    return "/" + path.posix.join(dir, file);
  });
  // ---- cache-busting: /assets/... URLs carry a content hash, so browsers never run stale CSS/JS ----
  eleventyConfig.addFilter("asset", (url) => {
    // site files can come from src/, public/ or the generated brand assets (.brand/)
    for (const dir of ["src", "public", ".brand", ".vendor"]) {
      try {
        const hash = createHash("md5").update(readFileSync(path.join(dir, url))).digest("hex").slice(0, 10);
        return `${url}?v=${hash}`;
      } catch {}
    }
    return url;
  });

  // ---- media on R2 (media.uncvl.xyz) ----
  // src/_data/media.json (written by scripts/r2-upload.mjs) lists files that live in the R2 bucket.
  // Those are served from R2 and resized by Cloudflare (/cdn-cgi/image); anything not listed
  // falls back to the local file + build-time eleventy-img pipeline (e.g. fresh CMS uploads).
  const MEDIA_BASE = "https://media.uncvl.xyz";
  const MEDIA_WIDTHS = [400, 800, 1400];
  let MEDIA = {};
  const loadMedia = () => {
    try { MEDIA = JSON.parse(readFileSync("src/_data/media.json", "utf8")); } catch { MEDIA = {}; }
  };
  loadMedia();
  eleventyConfig.on("eleventy.before", loadMedia);

  // Pages with <meta name="robots" content="noindex"> (unlisted ones, /chat/) also get it as a header:
  // Cloudflare's Crawler Hints (IndexNow) sends page addresses to search engines and only skips a page
  // that has the header. Added to the built _headers, after the rules from public/_headers.
  eleventyConfig.on("eleventy.after", ({ directories, results, outputMode }) => {
    if (outputMode !== "fs") return;
    const urls = results.filter((r) => r.url && /<meta name="robots" content="noindex">/.test(r.content || "")).map((r) => r.url).sort();
    const rules = urls.map((u) => `${u}\n  X-Robots-Tag: noindex\n`).join("");
    writeFileSync(path.join(directories.output, "_headers"), `${readFileSync("public/_headers", "utf8").trimEnd()}\n\n# noindex pages (added by eleventy.config.js)\n${rules}`);
  });
  eleventyConfig.addWatchTarget("src/_data/media.json");
  // Image fields may hold a full R2 URL (https://media.uncvl.xyz/<key>, what the CMS shows and stores)
  // or a site path (/events/<bundle>/poster.jpg, a file still in git). Both map to the same key.
  const isRemote = (src) => String(src || "").startsWith(MEDIA_BASE + "/");
  const mediaKey = (src) => {
    const s = String(src || "");
    return (isRemote(s) ? s.slice(MEDIA_BASE.length + 1) : s).split(/[?#]/)[0].replace(/^\/+/, "");
  };
  // Manifest entry, or (for files uploaded straight to R2 by the CMS, not yet in the manifest) a stub
  // without dimensions: still resized by Cloudflare, just without width/height attributes.
  const mediaInfo = (src) => MEDIA[mediaKey(src)] || (isRemote(src) ? { v: "0" } : null);
  const cdn = (key, m, width, extra = "") =>
    `${MEDIA_BASE}/cdn-cgi/image/width=${Math.min(width, m.w || width)},quality=80,format=auto,fit=scale-down${extra}/${key}?v=${m.v}`;
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  // {% image src, alt, sizes, eager %}
  eleventyConfig.addShortcode("image", (src, alt = "", sizes = "100vw", eager = false) => {
    const key = mediaKey(src);
    const m = mediaInfo(src);
    const loading = eager ? `loading="eager" fetchpriority="high"` : `loading="lazy"`;
    if (m) {
      const widths = [...new Set(MEDIA_WIDTHS.map((w) => (m.w ? Math.min(w, m.w) : w)))];
      const srcset = widths.map((w) => `${cdn(key, m, w)} ${w}w`).join(", ");
      const dims = m.w ? ` width="${m.w}" height="${m.h}"` : "";
      return `<img src="${cdn(key, m, 800)}" srcset="${srcset}" sizes="${esc(sizes)}"${dims} alt="${esc(alt)}" ${loading} decoding="async" eleventy:ignore>`;
    }
    return `<img src="${esc(src)}" alt="${esc(alt)}" sizes="${esc(sizes)}" ${loading}>`; // local → eleventy-img transform
  });
  // Full-size file (poster/gallery click-through)
  eleventyConfig.addFilter("mediaFull", (src) => {
    const m = mediaInfo(src);
    return m ? `${MEDIA_BASE}/${mediaKey(src)}?v=${m.v}` : src;
  });
  // Social card image: 1200px JPEG from R2 (crawlers don't negotiate AVIF), or the local path
  eleventyConfig.addFilter("mediaOg", (src) => {
    const m = mediaInfo(src);
    return m ? cdn(mediaKey(src), m, 1200).replace("format=auto", "format=jpeg") : src;
  });
  // Video (e.g. promo clips) — only rendered when the file is on R2
  eleventyConfig.addFilter("mediaVideo", (src) => {
    const m = mediaInfo(src);
    return m ? `${MEDIA_BASE}/${mediaKey(src)}?v=${m.v}` : null;
  });

  // Playable embeds for SoundCloud / Bandcamp links (rendered as click-to-load players).
  // Sources: `listen: [{url, title?, bandcamp_id?}]` (events, posts) and a person's `links: [{name, url}]`.
  eleventyConfig.addFilter("players", (data) => {
    const items = [...(data.listen || [])];
    if (Array.isArray(data.links)) for (const l of data.links) items.push({ ...l, title: l.title || data.name });
    const seen = new Set();
    return items.map(toPlayer).filter((p) => p && !seen.has(p.url) && seen.add(p.url));
  });
  // Releases: Mirlo's "strip with tracklist" player. `mirlo_id` is the number in Mirlo's embed code
  // (…/widget/trackGroup/2886…); the whole code or address works too.
  eleventyConfig.addFilter("mirloPlayer", (id, title, url) => {
    const n = (String(id || "").match(/trackGroup\/(\d+)/) || String(id || "").trim().match(/^(\d+)$/) || [])[1];
    if (!n) return [];
    return [{
      type: "mirlo", url: url || "https://mirlo.space/uncivilization/", label: title, height: 230,
      embed: `https://mirlo.space/widget/trackGroup/${n}?variant=strip`,
      sandbox: "allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts",
    }];
  });
  function toPlayer(item) {
    let u;
    try { u = new URL(item.url); } catch { return null; }
    const path = u.pathname.split("/").filter(Boolean);
    const label = item.title || u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "");
    if (/(^|\.)soundcloud\.com$/.test(u.hostname) && path.length) {
      const isTrack = path.length === 2 && !["sets", "tracks", "albums", "likes", "reposts", "popular-tracks"].includes(path[1]);
      const embed = "https://w.soundcloud.com/player/?" + new URLSearchParams({
        url: u.href, color: "#ffcc00", auto_play: "true", hide_related: "true", show_comments: "false",
        show_user: "true", show_reposts: "false", show_teaser: "false", visual: "false",
      });
      return { type: "soundcloud", url: u.href, label, embed, height: isTrack ? 166 : 320 };
    }
    if (/(^|\.)bandcamp\.com$/.test(u.hostname) && item.bandcamp_id) {
      const kind = item.bandcamp_type || (path[0] === "track" ? "track" : "album");
      const embed = `https://bandcamp.com/EmbeddedPlayer/${kind}=${item.bandcamp_id}/size=large/bgcol=151515/linkcol=ffcc00/artwork=small/tracklist=false/transparent=true/`;
      return { type: "bandcamp", url: u.href, label, embed, height: 120 };
    }
    return null; // other links stay plain links
  }

  // PeerTube videos: accepts a watch link (/w/<id>, /videos/watch/<id>) or an embed link (/videos/embed/<id>)
  // from our instance only (it is the one allowed in the CSP frame-src). Anything else → null.
  eleventyConfig.addFilter("peertube", (url, host) => {
    let u;
    try { u = new URL(String(url || "").trim()); } catch { return null; }
    if (u.protocol !== "https:" || u.hostname !== host) return null;
    const m = u.pathname.match(/^\/(?:w|videos\/watch|videos\/embed)\/([A-Za-z0-9-]{6,})\/?$/);
    if (!m) return null;
    const id = m[1];
    return {
      id,
      watch: `https://${host}/w/${id}`,
      embed: `https://${host}/videos/embed/${id}?autoplay=1&title=0&warningTitle=0&peertubeLink=0`,
    };
  });

  // ---- Sound: genre / supergenre lookups. Fields store names ("Drum & Bass", "Core"), matched case-insensitively.
  const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const has = (list, name) => (Array.isArray(list) ? list : []).some((x) => same(x, name));
  // the genre/supergenre page for a name (or undefined)
  eleventyConfig.addFilter("byName", (items, name) => (items || []).find((i) => same(i.data.name, name)));
  // events / people / releases tagged with a genre (music_genres)
  eleventyConfig.addFilter("withGenre", (items, name) => (items || []).filter((i) => has(i.data.music_genres, name)));
  // people tagged with a supergenre by hand (supergenres)
  eleventyConfig.addFilter("taggedSupergenre", (items, sup) => (items || []).filter((i) => has(i.data.supergenres, sup)));
  // events and releases tagged with any genre of a supergenre: they connect to supergenres only through genres
  eleventyConfig.addFilter("withSupergenre", (items, genres, sup) => {
    const names = (genres || []).filter((g) => has(g.data.supergenres, sup)).map((g) => g.data.name);
    return (items || []).filter((i) => names.some((n) => has(i.data.music_genres, n)));
  });
  // free-text flavor ("bass ⤬ breaks ⤬ core", "bass breaks core + punk"): escaped, with ⤬ styled
  eleventyConfig.addFilter("flavorText", (s) => {
    const t = String(Array.isArray(s) ? s.join(" ⤬ ") : s || "").trim();
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/⤬/g, '<span class="x" aria-hidden="true">⤬</span><span class="sr-only">,</span>');
  });
  // genres belonging to a supergenre; with no name: genres without any supergenre
  eleventyConfig.addFilter("genresOf", (genres, sup) =>
    (genres || []).filter((g) => (sup ? has(g.data.supergenres, sup) : !(g.data.supergenres || []).length))
  );

  // Turkish label of a vocabulary value (src/_data/vocab.json lists of {en, tr}); falls back to the value.
  eleventyConfig.addFilter("vocabTr", (value, list) => {
    const hit = (list || []).find((x) => x.en === value);
    return (hit && hit.tr) || value;
  });

  // { index, prev, next } of the current page inside a sorted collection
  eleventyConfig.addFilter("neighbors", (items, url) => {
    const list = items || [];
    const index = list.findIndex((i) => i.url === url);
    return { index, prev: index > 0 ? list[index - 1] : null, next: index >= 0 && index < list.length - 1 ? list[index + 1] : null };
  });
  eleventyConfig.addFilter("findBySlug", (items, slug) => (items || []).find((i) => i.fileSlug === slug || i.data.slug === slug));
  eleventyConfig.addFilter("eventsWithArtist", (events, slug) =>
    (events || []).filter((e) => (e.data.lineup || []).some((l) => l.artist === slug))
  );
  eleventyConfig.addFilter("releasesWithArtist", (releases, slug) =>
    (releases || []).filter((r) => (r.data.artists || []).includes(slug))
  );
  // a value that may be a single item or a list (e.g. event type, act type) → always a list
  const asList = (v) => (v == null || v === "" ? [] : Array.isArray(v) ? v : [v]);
  eleventyConfig.addFilter("asList", asList);
  // events of an event type; an event can have several (e.g. synth + punk)
  eleventyConfig.addFilter("byCategory", (items, cat) => (items || []).filter((i) => asList(i.data.category).includes(cat)));
  eleventyConfig.addFilter("byType", (items, t) => (items || []).filter((i) => i.data.type === t));
  eleventyConfig.addFilter("groupByYear", (items) => {
    const groups = new Map();
    for (const i of items || []) {
      const y = toDate(i.data.date).getUTCFullYear();
      if (!groups.has(y)) groups.set(y, []);
      groups.get(y).push(i);
    }
    return [...groups.entries()];
  });
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("absoluteUrl", (url, base) => new URL(url, base).href);
  eleventyConfig.addFilter("stripHtml", (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());

  // Bilingual inline label: both spans render; CSS/JS shows the active language.
  eleventyConfig.addShortcode("t", (en, tr) =>
    `<span class="i18n"><span lang="en" class="l-en">${en}</span><span lang="tr" class="l-tr">${tr ?? en}</span></span>`
  );

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    // feedItems is sorted newest first; "descending" keeps that, so the 30 newest are the ones in the feed
    collection: { name: "feedItems", limit: 30, sort: "descending" },
    metadata: {
      language: "en",
      title: "Uncivilization",
      subtitle: "Events, releases and news from Uncivilization.",
      base: "https://uncvl.xyz/",
      author: { name: "Uncivilization" },
    },
  });
  eleventyConfig.addCollection("feedItems", (api) =>
    [
      ...published(api.getFilteredByGlob("src/events/*/index.md")),
      ...published(api.getFilteredByGlob("src/releases/*/index.md")).filter((r) => r.data.status === "released"),
      ...api.getFilteredByGlob("src/posts/**/*.md").filter((p) => !p.data.draft),
    ]
      .filter((i) => i.data.visibility !== "unlisted")
      .sort((a, b) => toDate(b.data.date) - toDate(a.data.date))
  );

  return {
    dir: { input: "src", includes: "_includes", layouts: "_includes/layouts", data: "_data", output: "_site" },
    // Markdown written in the CMS is never run through a template engine (no surprises with "{{").
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md"],
  };
}
