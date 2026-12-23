// journey-qa.mjs — check a built journey page in a real browser, as a visitor sees it.
//
//   node journey-qa.mjs URL [options]          check one page, write OUT/report.{json,html}
//   node journey-qa.mjs compare DIR_A DIR_B    put two reports side by side (DIR_A/compare.html)
//
// Options
//   --journey SEL   element that holds the journey (default: .lj-root, [data-journey], else the whole page)
//   --cta SEL       primary call to action; must be visible on load and at every step
//   --out DIR       output folder (default: ./journey-qa-out)
//   --label NAME    name shown in reports (default: the URL)
//   --step N        sweep step in viewport heights (default 0.1)
//   --settle MS     wait after each scroll before the first screenshot (default 150); then the
//                   script waits until two screenshots 120 ms apart match (2 s at most), so eased
//                   or seeking renderers are measured at rest
//   --only V        desktop | mobile | WIDTHxHEIGHT (a touch screen of that size), or several with commas
//                   (default: desktop,mobile)
//   --mask SELS     comma-separated selectors painted over in every screenshot: parts that change
//                   by design and are not the journey (a header that hides on scroll down, a marquee)
//   --gl software   on a machine without a graphics card: draw WebGL by software and tell the page that it has
//                   one. Without it a photo walk (route H) stays on its photos. Slow, so every screen is
//                   checked at the same time: do not read its pacing
//
// What it measures, per viewport (desktop 1280×720, mobile 390×844 touch):
//   errors      console errors, page errors, failed or 4xx/5xx requests
//   lcp         largest contentful paint and its element (local server: compare runs, not absolute)
//   bytes       transferred bytes by type after the whole page was scrolled
//   pops        sweeps the journey in small steps and diffs consecutive screenshots;
//               a step whose change is far above its neighbours is a visible jump (a seam pop,
//               a cut, a late image), or an item of the stage that arrives, which is right. Each one is
//               saved as a before/after pair to look at, with the words that are on the screen after it.
//   still runs  stretches of scroll where nothing on screen changes (dead scroll)
//   reverse     the same scroll position reached from below must look the same (within one
//               step's change: a video seek may land on the neighbouring frame)
//   pacing      frame intervals and long tasks while wheel-scrolling through the journey
//               (headless timing: use it to compare versions, not as a device number)
//   reduced     prefers-reduced-motion: no horizontal overflow, CTA reachable, journey copy in the DOM,
//               and two pictures of the still page: its top and its stage
//
// Exit code 1 when a FAIL is found (errors, overflow, CTA missing). Pops and pacing are WARN:
// a person looks at the saved pairs before deciding.
// Needs Playwright with Chromium. No other dependency.

import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require('playwright')); }
catch { console.error('Playwright is not installed; install it to run this check.'); process.exit(2); }

const args = process.argv.slice(2);
if (args[0] === 'compare') { compare(args[1], args[2]); process.exit(0); }

const opt = { journey: null, cta: null, out: 'journey-qa-out', label: null, step: 0.1, settle: 150, only: null, mask: null, gl: null };
const url = args.find((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
for (let i = 0; i < args.length; i++) {
  if (!args[i].startsWith('--')) continue;
  const k = args[i].slice(2), v = args[++i];
  if (!(k in opt)) { console.error(`unknown option --${k}`); process.exit(2); }
  opt[k] = ['step', 'settle'].includes(k) ? Number(v) : v;
}
if (!url) { console.error('usage: node journey-qa.mjs URL [--journey SEL] [--cta SEL] [--out DIR] [--label NAME]'); process.exit(2); }
opt.label = opt.label || url;

const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  mobile: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 },
};
const SCREENS = (opt.only || 'desktop,mobile').split(',');
for (const v of SCREENS) {
  const [, width, height] = (v.match(/^(\d+)x(\d+)$/) ?? []).map(Number);
  if (width) VIEWPORTS[v] = { ...VIEWPORTS.mobile, viewport: { width, height } };
  if (!VIEWPORTS[v]) { console.error(`unknown screen ${v}: desktop, mobile or WIDTHxHEIGHT`); process.exit(2); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
const r1 = (n) => Math.round(n * 10) / 10;

const LCP_INIT = () => {
  window.__qa = { lcp: 0, lcpEl: '' };
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__qa.lcp = e.startTime;
        const el = e.element;
        window.__qa.lcpEl = el ? el.tagName.toLowerCase() + (el.currentSrc || el.src ? ' ' + (el.currentSrc || el.src).split('/').pop() : el.id ? '#' + el.id : '') : '';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
};

// The page is told that it has a graphics card (37446: the name of the card)
const CARD_INIT = () => {
  const get = HTMLCanvasElement.prototype.getContext, ask = WebGL2RenderingContext.prototype.getParameter;
  HTMLCanvasElement.prototype.getContext = function (type, o) { return get.call(this, type, o && { ...o, failIfMajorPerformanceCaveat: false }); };
  WebGL2RenderingContext.prototype.getParameter = function (p) { return p === 37446 ? 'a graphics card' : ask.call(this, p); };
};

async function differ(browser) {
  // Image diff in a blank page: decode both JPEGs, downscale to 160 px wide, mean |ΔRGB| in %.
  const page = await browser.newPage();
  await page.setContent('<canvas></canvas>');
  return async (a, b) => page.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = 'data:image/jpeg;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = 160, h = Math.round(160 * ia.height / ia.width);
    const c = document.querySelector('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(ia, 0, 0, w, h); const da = g.getImageData(0, 0, w, h).data;
    g.drawImage(ib, 0, 0, w, h); const db = g.getImageData(0, 0, w, h).data;
    let s = 0; for (let i = 0; i < da.length; i += 4) s += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
    return (s / (w * h * 3 * 255)) * 100;
  }, [a.toString('base64'), b.toString('base64')]);
}

async function bounds(page) {
  return page.evaluate((sel) => {
    const el = (sel && document.querySelector(sel)) || document.querySelector('.lj-root, [data-journey]');
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    if (!el) return { found: false, start: 0, end: max, vh, max };
    const top = el.getBoundingClientRect().top + scrollY;
    // Sweep from the top of the journey to one viewport past its end, to catch the exit.
    return { found: true, start: Math.max(0, top), end: Math.min(max, top + el.offsetHeight), vh, max };
  }, opt.journey);
}

async function stepState(page) {
  return page.evaluate((cta) => {
    const overflow = document.documentElement.scrollWidth > innerWidth + 1;
    let ctaVisible = null;
    if (cta) {
      ctaVisible = [...document.querySelectorAll(cta)].some((el) => {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none') return false;
        let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
        return o > 0.5 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      });
    }
    const words = [...document.querySelectorAll('.lj-copy:not([inert]) .lj-copy__title, .lj-stage.is-active .lj-stage__name')].pop()?.textContent ?? '';
    return { overflow, ctaVisible, words };
  }, opt.cta);
}

// Screenshot once the picture has stopped changing (or after 2 s): easing and video seeks finish.
const shot = (page) => page.screenshot({ type: 'jpeg', quality: 70, mask: opt.mask ? opt.mask.split(',').map((s) => page.locator(s.trim())) : [], maskColor: '#808080' });
async function restShot(page, diff, stats) {
  await sleep(opt.settle);
  let prev = await shot(page);
  const t0 = Date.now();
  while (Date.now() - t0 < 2000) {
    await sleep(120);
    const cur = await shot(page);
    if ((await diff(prev, cur)) < 0.25) return cur;
    prev = cur;
  }
  if (stats) stats.unsettled++;
  return prev;
}

async function runViewport(browser, name, diff, outDir) {
  const res = { name, fails: [], warns: [], notes: [] };
  const dir = path.join(outDir, name); fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext(VIEWPORTS[name]);
  await ctx.addInitScript(LCP_INIT);
  if (opt.gl) await ctx.addInitScript(CARD_INIT);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));
  page.on('requestfailed', (r) => { const f = r.failure()?.errorText || ''; if (!/ERR_ABORTED/.test(f)) errors.push(`requestfailed: ${r.url().slice(-80)} ${f}`); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url().slice(-80)}`); });

  await page.goto(url, { waitUntil: 'load' });
  await sleep(2500);
  if (opt.gl) await page.waitForSelector('.has-chain', { state: 'attached', timeout: 30000 }).catch(() => {});
  const load = await page.evaluate(() => ({ lcp: window.__qa.lcp, lcpEl: window.__qa.lcpEl }));
  res.lcp = Math.round(load.lcp); res.lcpEl = load.lcpEl;
  const s0 = await stepState(page);
  if (opt.cta && !s0.ctaVisible) res.fails.push('CTA not visible in the first viewport');

  // Sweep
  const b = await bounds(page);
  res.journeyFound = b.found;
  if (!b.found) res.notes.push('no journey element found: the whole page was swept');
  const stepPx = Math.max(4, Math.round(opt.step * b.vh));
  const ys = []; for (let y = b.start; y <= b.end; y += stepPx) ys.push(Math.round(y));
  const shots = [], states = [], rest = { unsettled: 0 };
  for (const y of ys) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    shots.push(await restShot(page, diff, rest));
    states.push(await stepState(page));
  }
  const d = [];
  for (let i = 0; i + 1 < shots.length; i++) d.push(await diff(shots[i], shots[i + 1]));
  const pos = (i) => r1((ys[i] - b.start) / b.vh);
  if (rest.unsettled) res.warns.push(`${rest.unsettled} step(s) never stopped moving within 2 s (animation that runs on its own, or a slow seek)`);
  res.sweep = { steps: ys.length, stepVh: opt.step, lengthVh: r1((b.end - b.start) / b.vh), diffs: d.map(r1), medianDiff: r1(median(d)) };

  // Pops: a change far above the local norm (window of 9 steps, excluding itself).
  res.pops = [];
  for (let i = 0; i < d.length; i++) {
    const near = d.slice(Math.max(0, i - 4), i).concat(d.slice(i + 1, i + 5));
    const m = median(near);
    if (d[i] > 6 && d[i] > Math.max(3 * m, m + 8)) {
      const n = res.pops.length + 1;
      fs.writeFileSync(path.join(dir, `pop-${n}-a.jpg`), shots[i]);
      fs.writeFileSync(path.join(dir, `pop-${n}-b.jpg`), shots[i + 1]);
      res.pops.push({ n, atVh: pos(i), diff: r1(d[i]), localMedian: r1(m), words: states[i + 1].words });
    }
  }
  if (res.pops.length) res.warns.push(`${res.pops.length} visible jump(s), at ${res.pops.map((p) => p.atVh + ' vh' + (p.words && ` “${p.words}”`)).join(', ')}: look at ${name}/pop-*.jpg`);

  // Still runs: ≥ 1 vh of scroll with no visible change.
  res.stillRuns = [];
  for (let i = 0, run = -1; i <= d.length; i++) {
    const still = i < d.length && d[i] < 0.3;
    if (still && run < 0) run = i;
    if (!still && run >= 0) { if ((i - run) * opt.step >= 1) res.stillRuns.push({ fromVh: pos(run), toVh: pos(i) }); run = -1; }
  }

  // Overflow and CTA at every step
  const over = states.map((s, i) => (s.overflow ? pos(i) : null)).filter((x) => x !== null);
  if (over.length) res.fails.push(`horizontal overflow at ${over.length} step(s), first at ${over[0]} vh`);
  if (opt.cta) {
    const miss = states.map((s, i) => (s.ctaVisible ? null : pos(i))).filter((x) => x !== null);
    res.ctaMissingSteps = miss.length;
    if (miss.length) res.warns.push(`CTA not visible at ${miss.length}/${states.length} steps (first at ${miss[0]} vh)`);
  }

  // Contact sheet: up to 24 evenly spaced frames
  const every = Math.max(1, Math.ceil(shots.length / 24));
  res.sheet = [];
  for (let i = 0; i < shots.length; i += every) {
    const f = `f-${String(i).padStart(4, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, f), shots[i]);
    res.sheet.push({ file: `${name}/${f}`, atVh: pos(i) });
  }

  // Reverse: reach 5 positions from below and compare with the forward screenshot.
  res.reverse = [];
  // Video seeks stop within a fraction of a frame, so scrolling back can land on the neighbouring
  // frame. Only a difference larger than one sweep step's change is a real mismatch.
  const revMax = Math.max(4, median(d) * 1.2);
  for (const k of [0.15, 0.35, 0.55, 0.75, 0.95]) {
    const i = Math.min(ys.length - 1, Math.floor(k * ys.length));
    await page.evaluate((y) => window.scrollTo(0, y), Math.min(b.max, ys[i] + 2 * b.vh));
    await restShot(page, diff);
    await page.evaluate((y) => window.scrollTo(0, y), ys[i]);
    const back = await restShot(page, diff);
    const dd = await diff(shots[i], back);
    res.reverse.push({ atVh: pos(i), diff: r1(dd) });
    if (dd > revMax) fs.writeFileSync(path.join(dir, `reverse-${pos(i)}.jpg`), back);
  }
  const badRev = res.reverse.filter((r) => r.diff > revMax);
  if (badRev.length) res.warns.push(`scrolling back does not land on the same picture at ${badRev.map((r) => r.atVh + ' vh').join(', ')}`);

  // Pacing: wheel through the journey at a steady speed.
  await page.evaluate((y) => window.scrollTo(0, y), b.start);
  await sleep(800);
  await page.evaluate(() => {
    window.__pace = { t: [], long: 0 };
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__pace.long += e.duration))).observe({ type: 'longtask' }); } catch {}
    const tick = (t) => { window.__pace.t.push(t); if (!window.__pace.stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.mouse.move(VIEWPORTS[name].viewport.width / 2, VIEWPORTS[name].viewport.height / 2);
  const wheelSteps = Math.ceil((b.end - b.start) / (0.05 * b.vh));
  for (let i = 0; i < wheelSteps; i++) { await page.mouse.wheel(0, 0.05 * b.vh); await sleep(16); }
  await sleep(500);
  const pace = await page.evaluate(() => { window.__pace.stop = true; return window.__pace; });
  const iv = pace.t.slice(1).map((t, i) => t - pace.t[i]);
  res.pacing = { frames: iv.length, p50: r1(pct(iv, 0.5)), p95: r1(pct(iv, 0.95)), over50ms: iv.filter((x) => x > 50).length, longTaskMs: Math.round(pace.long) };
  if (res.pacing.p95 > 50) res.warns.push(`slow frames while scrolling: p95 ${res.pacing.p95} ms`);

  // Bytes after the full sweep
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await sleep(1500);
  res.bytes = await page.evaluate(() => {
    const out = { total: 0, video: 0, image: 0, script: 0, css: 0, font: 0, other: 0 };
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
    for (const e of entries) {
      const n = e.transferSize || e.encodedBodySize || 0;
      const u = e.name.split('?')[0];
      const t = /\.(mp4|webm|mov)$/.test(u) ? 'video' : /\.(webp|avif|jpe?g|png|gif|svg)$/.test(u) || e.initiatorType === 'img' ? 'image'
        : /\.m?js$/.test(u) || e.initiatorType === 'script' ? 'script' : /\.css$/.test(u) ? 'css' : /\.(woff2?|ttf|otf)$/.test(u) ? 'font' : 'other';
      out[t] += n; out.total += n;
    }
    return out;
  });
  res.errors = [...new Set(errors)];
  if (res.errors.length) res.fails.push(`${res.errors.length} error(s) in the console or network`);
  await ctx.close();

  // Reduced motion
  const rctx = await browser.newContext({ ...VIEWPORTS[name], reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  const rerr = [];
  rp.on('pageerror', (e) => rerr.push(String(e.message).slice(0, 200)));
  await rp.goto(url, { waitUntil: 'load' });
  await sleep(1500);
  const rs = await stepState(rp);
  const rinfo = await rp.evaluate((sel) => {
    const el = (sel && document.querySelector(sel)) || document.querySelector('.lj-root, [data-journey]');
    return { textLen: el ? el.innerText.trim().length : null, height: document.documentElement.scrollHeight / innerHeight, videos: document.querySelectorAll('video').length };
  }, opt.journey);
  await rp.screenshot({ path: path.join(dir, 'reduced-top.jpg'), type: 'jpeg', quality: 70 });
  const end = rp.locator('.lj-stack__stage'), pictures = ['reduced-top.jpg'];
  if (await end.count()) { await end.scrollIntoViewIfNeeded(); await sleep(800); await end.screenshot({ path: path.join(dir, 'reduced-stage.jpg'), type: 'jpeg', quality: 70 }); pictures.push('reduced-stage.jpg'); }
  res.reduced = { overflow: rs.overflow, ctaVisible: rs.ctaVisible, journeyTextChars: rinfo.textLen, pageHeightVh: r1(rinfo.height), videos: rinfo.videos, errors: rerr, pictures };
  if (rs.overflow) res.fails.push('reduced motion: horizontal overflow');
  if (opt.cta && !rs.ctaVisible) res.fails.push('reduced motion: CTA not visible in the first viewport');
  if (rerr.length) res.fails.push('reduced motion: page errors');
  if (rinfo.textLen === 0) res.warns.push('reduced motion: the journey has no readable text');
  await rctx.close();
  return res;
}

function curveSvg(r, w = 640, h = 120) {
  const d = r.sweep.diffs; if (!d.length) return '';
  const max = Math.max(10, ...d);
  const pts = d.map((v, i) => `${(i / Math.max(1, d.length - 1)) * w},${h - (v / max) * h}`).join(' ');
  const pops = r.pops.map((p) => { const i = Math.round(p.atVh / r.sweep.stepVh); return `<circle cx="${(i / Math.max(1, d.length - 1)) * w}" cy="${h - (p.diff / max) * h}" r="4" fill="#c2410c"/>`; }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Change between steps"><polyline fill="none" stroke="#1f1a14" stroke-width="1.5" points="${pts}"/>${pops}</svg>`;
}

function html(report) {
  const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  const sec = report.viewports.map((r) => `
  <h2>${r.name}</h2>
  <ul>${r.fails.map((f) => `<li class="fail">FAIL ${f}</li>`).join('')}${r.warns.map((f) => `<li class="warn">WARN ${f}</li>`).join('')}${r.notes.map((f) => `<li>${f}</li>`).join('')}</ul>
  <table>${row('LCP', `${r.lcp} ms ${r.lcpEl}`)}${row('Bytes', `${kb(r.bytes.total)} (video ${kb(r.bytes.video)}, images ${kb(r.bytes.image)}, js ${kb(r.bytes.script)})`)}
  ${row('Sweep', `${r.sweep.lengthVh} vh in ${r.sweep.steps} steps, median change ${r.sweep.medianDiff}%`)}
  ${row('Pacing', `p50 ${r.pacing.p50} ms · p95 ${r.pacing.p95} ms · ${r.pacing.over50ms} frames > 50 ms · long tasks ${r.pacing.longTaskMs} ms`)}
  ${row('Reverse', r.reverse.map((x) => `${x.atVh} vh: ${x.diff}%`).join(' · '))}
  ${row('Still runs', r.stillRuns.map((x) => `${x.fromVh}–${x.toVh} vh`).join(' · ') || 'none')}
  ${row('Reduced motion', `height ${r.reduced.pageHeightVh} vh · videos ${r.reduced.videos} · journey text ${r.reduced.journeyTextChars} chars`)}</table>
  <p>Change between consecutive steps (orange = jump):</p>${curveSvg(r)}
  ${r.pops.map((p) => `<figure><div class="pair"><img src="${r.name}/pop-${p.n}-a.jpg" alt=""><img src="${r.name}/pop-${p.n}-b.jpg" alt=""></div><figcaption>Jump ${p.n} at ${p.atVh} vh${p.words && ` “${p.words}”`}: ${p.diff}% (around it ${p.localMedian}%)</figcaption></figure>`).join('')}
  <div class="sheet">${r.sheet.map((s) => `<figure><img src="${s.file}" alt="" loading="lazy"><figcaption>${s.atVh} vh</figcaption></figure>`).join('')}</div>
  <p>The still page (reduced motion):</p><div class="pair">${r.reduced.pictures.map((f) => `<img src="${r.name}/${f}" alt="">`).join('')}</div>
  ${r.errors.length ? `<pre>${r.errors.join('\n')}</pre>` : ''}`).join('');
  return `<!doctype html><meta charset="utf-8"><title>Journey QA · ${report.label}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:32px;color:#1f1a14;background:#f7f4ee}table{border-collapse:collapse;margin:12px 0}th,td{text-align:left;padding:4px 12px 4px 0;vertical-align:top}th{color:#6b6254;font-weight:500}
.fail{color:#b91c1c;font-weight:600}.warn{color:#b45309}.sheet{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}.sheet img,.pair img{width:100%;display:block}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:4px;max-width:900px}figure{margin:8px 0}figcaption{font-size:12px;color:#6b6254}svg{background:#fff;border:1px solid #d6ccb8}</style>
<h1>Journey QA · ${report.label}</h1><p>${report.url} · ${report.date} · step ${report.step} vh · settle ${report.settle} ms${report.mask ? ' · masked: ' + report.mask : ''}</p>${sec}`;
}

function compare(a, b) {
  if (!a || !b) { console.error('usage: node journey-qa.mjs compare DIR_A DIR_B'); process.exit(2); }
  const A = JSON.parse(fs.readFileSync(path.join(a, 'report.json'), 'utf8'));
  const B = JSON.parse(fs.readFileSync(path.join(b, 'report.json'), 'utf8'));
  const rel = path.relative(a, b) || '.';
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  const metrics = [
    ['FAIL', (r) => r.fails.length], ['WARN', (r) => r.warns.length], ['LCP (ms)', (r) => r.lcp], ['Bytes', (r) => kb(r.bytes.total)],
    ['Video', (r) => kb(r.bytes.video)], ['Journey length (vh)', (r) => r.sweep.lengthVh], ['Median change per step (%)', (r) => r.sweep.medianDiff],
    ['Jumps', (r) => r.pops.length], ['Still runs', (r) => r.stillRuns.length], ['Worst reverse diff (%)', (r) => Math.max(0, ...r.reverse.map((x) => x.diff))],
    ['Pacing p95 (ms)', (r) => r.pacing.p95], ['Long tasks (ms)', (r) => r.pacing.longTaskMs],
  ];
  let out = `<!doctype html><meta charset="utf-8"><title>Journey QA · compare</title><style>body{font:15px/1.5 system-ui,sans-serif;margin:32px;color:#1f1a14;background:#f7f4ee}table{border-collapse:collapse}th,td{padding:4px 16px 4px 0;text-align:left}th{color:#6b6254;font-weight:500}svg{background:#fff;border:1px solid #d6ccb8}.g{display:grid;grid-template-columns:1fr 1fr;gap:24px}.g img{width:100%}</style><h1>A: ${A.label}<br>B: ${B.label}</h1>`;
  for (const v of A.viewports) {
    const w = B.viewports.find((x) => x.name === v.name); if (!w) continue;
    out += `<h2>${v.name}</h2><table><tr><th></th><th>A</th><th>B</th></tr>${metrics.map(([k, f]) => `<tr><th>${k}</th><td>${f(v)}</td><td>${f(w)}</td></tr>`).join('')}</table>`;
    out += `<div class="g"><div><p>A</p>${curveSvg(v, 480, 100)}</div><div><p>B</p>${curveSvg(w, 480, 100)}</div></div>`;
    const n = Math.min(v.sheet.length, w.sheet.length);
    out += `<div class="g">${Array.from({ length: n }, (_, i) => `<figure><img src="${v.sheet[i].file}"><figcaption>A ${v.sheet[i].atVh} vh</figcaption></figure><figure><img src="${rel}/${w.sheet[i].file}"><figcaption>B ${w.sheet[i].atVh} vh</figcaption></figure>`).join('')}</div>`;
    console.log(`\n${v.name}`);
    for (const [k, f] of metrics) console.log(`  ${k.padEnd(28)} A ${String(f(v)).padEnd(10)} B ${f(w)}`);
  }
  fs.writeFileSync(path.join(a, 'compare.html'), out);
  console.log(`\nwrote ${path.join(a, 'compare.html')}`);
}

const launch = () => chromium.launch(opt.gl ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
const shared = opt.gl ? null : await launch();      // by software each screen gets its own browser, and none waits for another
async function check(v) {
  const browser = shared ?? await launch();
  const r = await runViewport(browser, v, await differ(browser), opt.out);
  if (!shared) await browser.close();
  return r;
}
fs.mkdirSync(opt.out, { recursive: true });
const report = { label: opt.label, url, date: new Date().toISOString(), step: opt.step, settle: opt.settle, mask: opt.mask, viewports: [] };
const together = opt.gl && SCREENS.map(check);
for (const [i, v] of SCREENS.entries()) {
  process.stdout.write(`${v}… `);
  const r = await (together ? together[i] : check(v));
  report.viewports.push(r);
  console.log(`${r.fails.length} fail, ${r.warns.length} warn, ${r.pops.length} jump(s)`);
  for (const f of r.fails) console.log(`  FAIL ${f}`);
  for (const f of r.warns) console.log(`  WARN ${f}`);
}
await shared?.close();
fs.writeFileSync(path.join(opt.out, 'report.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(opt.out, 'report.html'), html(report));
console.log(`wrote ${path.join(opt.out, 'report.html')}`);
process.exit(report.viewports.some((r) => r.fails.length) ? 1 : 0);
