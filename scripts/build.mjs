// Draws every graphic on the profile and refreshes the product list in README.md.
// No dependencies. Needs a GitHub token in GH_TOKEN (the daily workflow passes its own).
// Only public repositories are ever read or shown.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets');
const USER = 'tarun-km';
const read = (p) => JSON.parse(readFileSync(join(ROOT, 'scripts', p), 'utf8'));
const FONT = read('urbanist-outlines.json');
const PRODUCTS = read('products.json');
const STACK = read('stack.json');
mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------ colour
const C = { indigo: '#141B47', loom: '#232C6B', cotton: '#F1EAD9', madder: '#E0453F', sky: '#3E8FE0', turmeric: '#C98A0C', violet: '#8E5BD6', leaf: '#1FA37A' };
const THEME = {
  light: { ink: '#1A2050', soft: '#565C80', line: '#D5D9E8', card: '#FFFFFF', empty: '#E9EBF4', bar: '#3E54B8', ramp: ['#F3B8AF', '#E5766B', '#C93B36', '#8E1B1F'], neutral: '#8A8FA8' },
  dark: { ink: '#F1EAD9', soft: '#A9B0D3', line: '#2C3567', card: '#10163A', empty: '#1C2348', bar: '#7F94F0', ramp: ['#5E2433', '#96323A', '#CF4443', '#FF7A69'], neutral: '#8087A8' },
};
const LANG = { JavaScript: C.turmeric, Kotlin: C.violet, TypeScript: C.sky, Java: C.madder, Python: C.leaf };

// ------------------------------------------------------------------ text as outlines, so it looks the same everywhere
class Svg {
  constructor(w, h, title, css = '') { Object.assign(this, { w, h, title, css, body: [], glyphs: new Set() }); }
  add(...s) { this.body.push(...s); return this; }
  text(str, x, y, size, weight, fill, anchor = 'start') {
    const f = FONT[weight]; let at = 0; const uses = [];
    [...str].forEach((ch, i, all) => {
      const g = f.g[ch]; if (!g) throw new Error(`No outline for "${ch}"`);
      if (g[1]) { const id = `g${weight}-${ch.codePointAt(0)}`; this.glyphs.add(`<path id="${id}" d="${g[1]}"/>`); uses.push(`<use href="#${id}"${at ? ` x="${at}"` : ''}/>`); }
      at += g[0] + (f.k[ch + (all[i + 1] ?? '')] ?? 0);
    });
    const s = size / 1000, dx = anchor === 'end' ? at * s : anchor === 'middle' ? (at * s) / 2 : 0;
    return this.add(`<g transform="translate(${n(x - dx)} ${n(y)}) scale(${s})" fill="${fill}">${uses.join('')}</g>`);
  }
  save(name) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img"><title>${esc(this.title)}</title>${this.css ? `<style>${this.css}</style>` : ''}<defs>${[...this.glyphs].join('')}</defs>${this.body.join('')}</svg>`;
    writeFileSync(join(OUT, name), svg);
  }
}
const n = (v) => +v.toFixed(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const width = (str, size, weight) => [...str].reduce((t, ch, i, a) => t + FONT[weight].g[ch][0] + (FONT[weight].k[ch + (a[i + 1] ?? '')] ?? 0), 0) * size / 1000;
const wrap = (str, size, weight, max) => str.split(' ').reduce((L, w) => { const t = L.at(-1) ? `${L.at(-1)} ${w}` : w; if (width(t, size, weight) <= max) L[L.length - 1] = t; else L.push(w); return L; }, ['']);

// ------------------------------------------------------------------ plain weave: every thread passes over one and under the next
function weave({ x, y, w, h, pitch, warp, weft }) {
  const t = pitch * 0.78, o = [];
  const cols = Math.floor(w / pitch), rows = Math.floor(h / pitch);
  const wefts = Array.from({ length: rows }, (_, i) => ({ y: n(y + i * pitch + pitch / 2), c: weft(i, rows), i }));
  const line = (r, extra) => `<path d="M${x} ${r.y}H${n(x + cols * pitch)}" stroke="${r.c}"${extra}/>`;
  o.push(`<g stroke-width="${n(t)}" fill="none">`);
  o.push(wefts.map((r) => line(r, '')).join(''));
  for (let j = 0; j < cols; j++) o.push(`<path d="M${n(x + j * pitch + pitch / 2)} ${y}V${n(y + rows * pitch)}" stroke="${warp(j, cols)}"/>`);
  o.push(wefts.map((r) => line(r, ` stroke-dasharray="${pitch} ${pitch}" stroke-dashoffset="${r.i % 2 ? pitch : 0}"`)).join(''));
  o.push('</g>');
  return o.join('');
}

// ------------------------------------------------------------------ banner: six disciplines, one cloth
const THREADS = [['Design', C.cotton], ['Web', C.madder], ['Mobile', C.sky], ['Backend', C.turmeric], ['AI', C.violet], ['Hardware', C.leaf]];
const SETT = [[C.loom, 9], [C.madder, 4], [C.loom, 2], [C.turmeric, 2], [C.loom, 2], [C.madder, 4], [C.loom, 9], [C.cotton, 1], [C.leaf, 5], [C.cotton, 1], [C.loom, 6], [C.sky, 6], [C.loom, 3], [C.violet, 3]].flatMap(([c, k]) => Array(k).fill(c));

function banner(name, o) {
  const css = `.t{animation:pull 1.5s cubic-bezier(.5,0,.15,1) both}@keyframes pull{from{clip-path:inset(-20px 100% -20px 0)}to{clip-path:inset(-20px -2px -20px 0)}}@media (prefers-reduced-motion:reduce){.t{animation:none}}`;
  const s = new Svg(o.w, o.h, 'Tarun KM, multidisciplinary engineer from Chennai. Six threads, design, web, mobile, backend, AI and hardware, weave into one Madras check cloth.', css);
  const P = 5, T = 3.9, K = 9, cw = o.w - o.cx, cols = Math.ceil(cw / P), rows = Math.ceil((o.h - o.cy) / P);
  s.add(`<clipPath id="r"><rect width="${o.w}" height="${o.h}" rx="${o.r}"/></clipPath><g clip-path="url(#r)"><rect width="${o.w}" height="${o.h}" fill="${C.indigo}"/>`);
  // which weft row belongs to which discipline
  const band = (rows - 6) / 6, owner = Array(rows).fill(-1);
  THREADS.forEach((_, i) => { const mid = Math.round(3 + band * (i + 0.5)); for (let k = 0; k < K; k++) owner[mid - (K >> 1) + k] = i; });
  const yOf = (r) => o.cy + r * P + P / 2;
  const ground = (r) => (r % 14 === 6 ? C.cotton : r % 14 === 0 ? C.madder : C.loom);
  const fringe = (r) => 5 + ((r * 7919) % 13);
  s.add(`<g fill="none" stroke-width="${T}">`);
  // ground weft, then the warp on the loom, then the ground weft where it passes over
  const gw = []; for (let r = 0; r < rows; r++) if (owner[r] < 0) gw.push(r);
  s.add(gw.map((r) => `<path d="M${o.cx - fringe(r)} ${yOf(r)}H${o.w}" stroke="${ground(r)}"/>`).join(''));
  const under = THREADS.map(([, c], i) => owner.map((v, r) => [v, r]).filter(([v]) => v === i).map(([, r], k) => {
    const ly = o.ly + i * o.ls - o.lsize * 0.34 + (k - (K - 1) / 2) * 1.9, y = yOf(r), a = o.lx + o.lw, b = o.bend ?? a, m = (b + o.cx) / 2;
    return `<path d="M${a} ${n(ly)}H${b}C${m} ${n(ly)} ${m} ${y} ${o.cx} ${y}H${o.w}" stroke="${c}"/>`;
  }).join(''));
  under.forEach((d, i) => s.add(`<g class="t" style="animation-delay:${n(0.15 + i * 0.22)}s"><g stroke-width="${T}">${d}</g></g>`));
  for (let j = 0; j < cols; j++) s.add(`<path d="M${n(o.cx + j * P + P / 2)} ${o.cy}V${o.h}" stroke="${SETT[(j + o.shift) % SETT.length]}"/>`);
  const dash = (r) => `stroke-dasharray="${P} ${P}" stroke-dashoffset="${r % 2 ? P : 0}"`;
  s.add(gw.map((r) => `<path d="M${o.cx} ${yOf(r)}H${o.w}" stroke="${ground(r)}" ${dash(r)}/>`).join(''));
  THREADS.forEach(([, c], i) => s.add(`<g class="t" style="animation-delay:${n(0.75 + i * 0.22)}s">${owner.map((v, r) => (v === i ? `<path d="M${o.cx} ${yOf(r)}H${o.w}" stroke="${c}" ${dash(r)}/>` : '')).join('')}</g>`));
  s.add('</g>');
  s.text('Tarun KM', o.lx - 6, o.name[0], o.name[1], 900, C.cotton);
  o.role.forEach(([t, y]) => s.text(t, o.lx, y, o.rsize, 500, C.cotton));
  THREADS.forEach(([t], i) => s.text(t, o.lx, o.ly + i * o.ls, o.lsize, 700, C.cotton));
  s.add('</g>').save(name);
}

// ------------------------------------------------------------------ the year as a drum loop
function year(name, theme, weeks, total) {
  const t = THEME[theme], P = 17, S = 13, L = 44, top = 26, D = 14;
  const short = weeks.length < 40, W = L + weeks.length * P + 4, H = top + 7 * P + (short ? 64 : 40);
  const css = `.p{animation:go ${D}s linear infinite}.h{transform-box:fill-box;transform-origin:center;animation:hit ${D}s ease-out infinite}@keyframes go{to{transform:translateX(${weeks.length * P}px)}}@keyframes hit{0%{transform:scale(1)}.7%{transform:scale(1.55)}5%,100%{transform:scale(1)}}@media (prefers-reduced-motion:reduce){.p,.h{animation:none}.p{opacity:0}}`;
  const s = new Svg(W, H, `${total.toLocaleString('en-US')} contributions in the past year, drawn as a drum loop: each column is a week, each row a weekday.`, css);
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => s.text(d, 0, top + (1 + i * 2) * P + 11, 13, 500, t.soft));
  const starts = weeks.map((w, c) => [c, new Date(w.contributionDays[0].date + 'T00:00:00Z').getUTCMonth()]).filter(([c, m], i, a) => !i || m !== a[i - 1][1]);
  starts.forEach(([c, m], i) => { if (((starts[i + 1]?.[0] ?? weeks.length) - c) >= 3) s.text('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m], L + c * P, 14, 13, 500, t.soft); });
  const LV = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 }, hits = [];
  weeks.forEach((w, c) => w.contributionDays.forEach((d) => {
    const v = LV[d.contributionLevel], x = L + c * P, y = top + d.weekday * P;
    if (!v) s.add(`<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="3" fill="${t.empty}"/>`);
    else hits.push(`<rect class="h" style="animation-delay:${n(((c + 0.3) / weeks.length) * D)}s" x="${x}" y="${y}" width="${S}" height="${S}" rx="3" fill="${t.ramp[v - 1]}"/>`);
  }));
  s.add(...hits, `<rect class="p" x="${L - 2}" y="${top - 5}" width="2" height="${7 * P + 6}" rx="1" fill="${t.ink}"/>`);
  const by = H - 6;
  s.text(`${total.toLocaleString('en-US')} contributions in the past year`, L, short ? by - 25 : by, 15, 700, t.ink);
  if (short) s.text(`Showing the last ${weeks.length} weeks`, L, by, 13, 500, t.soft);
  const rx = W - 4; s.text('More', rx, by, 13, 500, t.soft, 'end');
  const mw = width('More', 13, 500); [t.empty, ...t.ramp].reverse().forEach((c, i) => s.add(`<rect x="${n(rx - mw - 8 - S - i * 16)}" y="${by - 11}" width="${S}" height="${S}" rx="3" fill="${c}"/>`));
  s.text('Less', rx - mw - 8 - 5 * 16 - 5, by, 13, 500, t.soft, 'end');
  s.save(name);
}

// ------------------------------------------------------------------ product cards, each with a cloth woven from its languages
const mix = (langs) => { const sum = langs.reduce((a, l) => a + l.size, 0); return langs.map((l) => ({ ...l, share: l.size / sum })); };
function sett(langs, neutral, size) {
  const m = mix(langs).filter((l) => l.share > 0.02), out = [];
  m.forEach((l) => { const k = Math.max(1, Math.round(l.share * size)); out.push(...Array(k).fill(LANG[l.name] ?? neutral)); });
  return out.length ? out : [neutral];
}
function card(name, theme, p, W, H) {
  const t = THEME[theme], big = W > 500, sw = big ? 196 : 84, pad = big ? 28 : 18;
  const s = new Svg(W, H, `${p.name}. ${p.what} ${p.proof}`);
  const S = sett(p.langs, t.neutral, big ? 15 : 9), seq = [...S, C.indigo, C.indigo, ...[...S].reverse(), C.indigo, C.indigo, C.indigo];
  s.add(`<clipPath id="c"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" fill="${t.card}"/><g clip-path="url(#c)">`,
    weave({ x: 0, y: 0, w: sw, h: H + 4, pitch: 4, warp: (j) => seq[j % seq.length], weft: (i) => seq[i % seq.length] }), `</g><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${t.line}"/>`);
  const x = sw + pad, max = W - x - 16, ts = big ? 32 : 22, bs = big ? 20 : 16;
  let y = big ? 50 : 36;
  s.text(p.name, x, y, ts, 700, t.ink); y += big ? 34 : 27;
  for (const l of wrap(p.what, bs, 500, max)) { s.text(l, x, y, bs, 500, t.ink); y += bs * 1.32; }
  y += big ? 8 : 6;
  for (const l of wrap(p.proof, bs, 500, max)) { s.text(l, x, y, bs, 500, t.soft); y += bs * 1.32; }
  const langs = mix(p.langs).filter((l) => LANG[l.name] && l.share > 0.02).slice(0, 3); let lx = x; const fy = H - (big ? 24 : 18), fs = big ? 17 : 14;
  for (const l of langs) { s.add(`<rect x="${n(lx)}" y="${n(fy - fs * 0.72)}" width="${n(fs * 0.76)}" height="${n(fs * 0.76)}" rx="2" fill="${LANG[l.name]}"/>`); s.text(l.name, lx + fs, fy, fs, 700, t.soft); lx += fs + width(l.name, fs, 700) + 14; }
  s.text(p.version, W - 16, fy, fs, 700, t.soft, 'end');
  s.save(name);
}

// ------------------------------------------------------------------ horizontal bars, one hue, value at the tip
function bars(name, theme, title, rows, fmt, slots = rows.length) {
  const t = THEME[theme], W = 400, step = 27, top = 46, lab = Math.max(...rows.map(([k]) => width(k, 15, 500))) + 12;
  const s = new Svg(W, top + slots * step + 4, `${title}: ${rows.map(([k, v]) => `${k} ${fmt(v)}`).join(', ')}.`);
  s.text(title, 0, 20, 19, 700, t.ink);
  const max = Math.max(...rows.map((r) => r[1])), room = W - lab - 48;
  rows.forEach(([k, v], i) => {
    const y = top + i * step, w = Math.max(5, (v / max) * room);
    s.text(k, 0, y + 13, 15, 500, t.ink);
    s.add(`<path d="M${n(lab)} ${y}h${n(w - 4)}a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-${n(w - 4)}z" fill="${t.bar}"/>`);
    s.text(fmt(v), lab + w + 7, y + 13, 15, 700, t.soft);
  });
  s.save(name);
}

// ------------------------------------------------------------------ link buttons
const GLYPH = {
  linkedin: '<path d="M3 8h4v12H3zM5 2.4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9.5 8h3.8v1.7c.7-1.2 2-2 3.8-2 3.3 0 4.4 2.1 4.4 5.3v7h-4v-6.300c0-1.500-.4-2.600-1.900-2.600s-2.100 1.100-2.100 2.600V20h-4z"/>',
  instagram: '<rect x="3" y="3" width="17" height="17" rx="5" fill="none" stroke-width="2"/><circle cx="11.500" cy="11.500" r="4" fill="none" stroke-width="2"/><circle cx="16.200" cy="6.800" r="1.300" stroke="none"/>',
  youtube: '<path d="M4 4.500h15a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zm5.300 3.500v7l6-3.500z" fill-rule="evenodd"/>',
  website: '<g fill="none" stroke-width="1.900"><circle cx="11.500" cy="11.500" r="8.800"/><path d="M2.700 11.500h17.600M11.500 2.700c5 5 5 12.600 0 17.600-5-5-5-12.600 0-17.600z"/></g>',
};
function button(key, label, colour) {
  const w = Math.ceil(width(label, 17, 700)) + 62, s = new Svg(w, 44, label);
  s.add(`<rect width="${w}" height="44" rx="8" fill="${C.indigo}"/><path d="M0 36h${w}v0a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" fill="${colour}"/><g transform="translate(14 7)" fill="${C.cotton}" stroke="${C.cotton}" stroke-width="0">${GLYPH[key]}</g>`);
  s.text(label, 46, 25, 17, 700, C.cotton).save(`link-${key}.svg`);
}

// ------------------------------------------------------------------ data
async function github(query) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${process.env.GH_TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-build' }, body: JSON.stringify({ query }) });
  const j = await r.json(); if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors ?? j)); return j.data;
}
const repoQ = PRODUCTS.map((p, i) => `r${i}: repository(owner:"${USER}", name:"${p.repo}") { ...R }`).join('\n');
const data = await github(`query {
  user(login:"${USER}") {
    contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionLevel } } } }
    repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC) { totalCount nodes { languages(first:20) { edges { size node { name } } } } }
  }
  ${repoQ}
}
fragment R on Repository { visibility languages(first:12, orderBy:{field:SIZE,direction:DESC}) { edges { size node { name } } } releases(first:1, orderBy:{field:CREATED_AT,direction:DESC}) { nodes { tagName isDraft } } }`);

const products = PRODUCTS.map((p, i) => ({ ...p, gh: data[`r${i}`] }))
  .filter((p) => p.gh?.visibility === 'PUBLIC' && p.gh.releases.nodes[0]?.isDraft === false)
  .map((p) => ({ ...p, version: p.gh.releases.nodes[0].tagName, langs: p.gh.languages.edges.map((e) => ({ name: e.node.name, size: e.size })) }));
const cal = data.user.contributionsCollection.contributionCalendar;

// ------------------------------------------------------------------ draw
banner('banner.svg', { w: 1280, h: 460, r: 14, cx: 780, cy: 0, lx: 56, ly: 272, ls: 31, lsize: 24, lw: 132, bend: 560, shift: 4, name: [138, 122], role: [['Multidisciplinary engineer from Chennai', 194]], rsize: 28 });
banner('banner-narrow.svg', { w: 720, h: 840, r: 14, cx: 380, cy: 290, lx: 44, ly: 372, ls: 78, lsize: 38, lw: 190, shift: 4, name: [146, 134], role: [['Multidisciplinary engineer', 204], ['from Chennai', 250]], rsize: 40 });
button('linkedin', 'LinkedIn', C.sky); button('instagram', 'Instagram', C.madder); button('youtube', 'YouTube', C.turmeric); button('website', 'Website', C.leaf);

const total = {}; for (const r of data.user.repositories.nodes) for (const e of r.languages.edges) total[e.node.name] = (total[e.node.name] ?? 0) + e.size;
const sum = Object.values(total).reduce((a, b) => a + b, 0), ranked = Object.entries(total).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, (v / sum) * 100]);
const langRows = ranked.slice(0, 6); langRows.push(['Other', 100 - langRows.reduce((a, r) => a + r[1], 0)]);

for (const th of ['light', 'dark']) {
  year(`year-${th}.svg`, th, cal.weeks, cal.totalContributions);
  year(`year-narrow-${th}.svg`, th, cal.weeks.slice(-22), cal.totalContributions);
  bars(`languages-${th}.svg`, th, 'Code in my public repos', langRows, (v) => (v < 1 ? '<1%' : `${Math.round(v)}%`), STACK.projects.length);
  bars(`tools-${th}.svg`, th, 'Projects that use it', STACK.projects, String);
  for (const p of products) { if (p.feature) card(`card-${p.repo}-wide-${th}.svg`, th, p, 816, 236); card(`card-${p.repo}-${th}.svg`, th, p, 400, 212); }
}

// ------------------------------------------------------------------ product list in README.md
const pic = (p) => {
  const alt = esc(`${p.name} ${p.version}. ${p.what} ${p.proof}`).replace(/"/g, '&quot;'), a = (v) => `./assets/card-${p.repo}${v}.svg`;
  const src = p.feature
    ? `<source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="${a('-dark')}"><source media="(max-width: 700px)" srcset="${a('-light')}"><source media="(prefers-color-scheme: dark)" srcset="${a('-wide-dark')}"><img src="${a('-wide-light')}" width="804" alt="${alt}">`
    : `<source media="(prefers-color-scheme: dark)" srcset="${a('-dark')}"><img src="${a('-light')}" width="400" alt="${alt}">`;
  return `<a href="https://github.com/${USER}/${p.repo}"><picture>${src}</picture></a>`;
};
const live = products.filter((p) => p.platforms.includes('Web')), word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const num = (k) => word[k] ?? String(k), on = (x) => products.filter((p) => p.platforms.includes(x)).length;
const list = [
  `${num(products.length).replace(/^./, (c) => c.toUpperCase())} open-source apps, designed, built and released by me. ${on('Android') === products.length ? 'All of them' : num(on('Android')).replace(/^./, (c) => c.toUpperCase())} run on Android, ${num(on('Windows'))} on Windows, and ${num(live.length)} open straight in your browser. The cloth on each card is woven from that repo's own mix of languages.`,
  '', `<p align="center">`, products.filter((p) => p.feature).map(pic).join('\n'), products.filter((p) => !p.feature).map(pic).join('\n'), `</p>`, '',
  `**Try one now:** ${live.map((p) => `[${p.name}](https://${USER}.github.io/${p.repo}/)`).join(', ')}.`, '',
  `These are early releases. So far they have been tested by software; testing with the people they are for comes next.`,
].join('\n');
const file = join(ROOT, 'README.md'), md = readFileSync(file, 'utf8');
if (/<!-- products:start -->/.test(md)) writeFileSync(file, md.replace(/<!-- products:start -->[\s\S]*<!-- products:end -->/, () => `<!-- products:start -->\n${list}\n<!-- products:end -->`));
console.log(`${products.length} products, ${cal.totalContributions} contributions, ${ranked.length} languages`);
