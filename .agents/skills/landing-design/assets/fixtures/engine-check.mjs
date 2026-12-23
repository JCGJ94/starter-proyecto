// Behaviour check for journey-engine.js against the fixtures (no generation cost).
// Usage:  bash make-fixtures.sh && node engine-check.mjs
// Needs:  python3 (static server without byte ranges, on purpose) and Playwright
//         with a Chromium browser. Prints PASS/FAIL per check; exit code 1 on failure.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require('playwright')); }
catch { console.error('Playwright is not installed; install it to run this check.'); process.exit(2); }

const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.resolve(here, '..');
const PORT = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: assets, stdio: 'ignore' });
const URL_ = `http://127.0.0.1:${PORT}/journey-template.html`;

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitServer() {
  for (let i = 0; i < 50; i++) { try { await fetch(URL_); return; } catch { await sleep(100); } }
  throw new Error('server did not start');
}

// Geometry of the journey in page coordinates, read from the engine's own layout.
async function geometry(page) {
  return page.evaluate(() => {
    const c = document.getElementById('journey');
    const top = c.getBoundingClientRect().top + scrollY;
    const vh = innerHeight;
    const spacer = c.querySelector('.lj-spacer');
    return { top, vh, maxY: spacer ? parseFloat(spacer.style.height) : 0 };
  });
}
async function scrollToY(page, y, settle = 700) {
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await sleep(settle);
}
// The most visible scene's video once it has arrived at `at` (0 to 1 of the clip): without a graphics card that takes seconds, with pauses on the way
async function visibleVideo(page, at) {
  const read = () => page.evaluate(() => {
    const scenes = [...document.querySelectorAll('.lj-scene')];
    let best = null, op = -1;
    scenes.forEach((s, i) => { const o = parseFloat(s.style.opacity || 0); if (o > op) { op = o; best = { i, s }; } });
    const v = best && best.s.querySelector('video');
    return v ? { seg: best.i, t: v.currentTime, seeking: v.seeking, dur: v.duration, seekEnd: v.seekable.length ? v.seekable.end(0) : 0, src: v.src } : { seg: best ? best.i : -1, t: null };
  });
  let v = await read();
  for (let i = 0; i < 100 && (v.seeking || !(Math.abs(v.t - at * v.dur) < 0.02)); i++) { await sleep(150); v = await read(); }
  return v;
}
// Mean absolute RGB difference between two PNG screenshots, computed in the page.
async function imageDiff(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d');
    cx.drawImage(ia, 0, 0); const da = cx.getImageData(0, 0, w, h).data;
    cx.clearRect(0, 0, w, h); cx.drawImage(ib, 0, 0); const db = cx.getImageData(0, 0, w, h).data;
    let sum = 0; for (let k = 0; k < da.length; k += 4) sum += Math.abs(da[k] - db[k]) + Math.abs(da[k + 1] - db[k + 1]) + Math.abs(da[k + 2] - db[k + 2]);
    return sum / (w * h * 3);
  }, [a.toString('base64'), b.toString('base64')]);
}

async function desktopChecks(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL_);
  await sleep(1200);
  const tag = `[${vp.width}x${vp.height}]`;

  const mode = await page.evaluate(() => journey.mode);
  check(`${tag} mode is video`, mode === 'video', mode);

  const g = await geometry(page);
  // Segment boundaries (vh units): scene1 1.6, conn 0.9, scene2 1.3, conn 0.9, scene3 1.5, stage 1
  const segs = [1.6, 0.9, 1.3, 0.9, 1.5];
  const starts = []; let acc = 0; segs.forEach((w) => { starts.push(acc); acc += w; });
  const lastEnd = acc * g.vh;
  check(`${tag} spacer = segments + stage tail`, Math.abs(g.maxY - (acc + 1) * g.vh) < 2, `${g.maxY} vs ${(acc + 1) * g.vh}`);

  // Scrub forward then backward through scene 2 (segment index 2).
  const s2 = starts[2] * g.vh, w2 = segs[2] * g.vh;
  const fwd = [];
  for (const f of [0.15, 0.45, 0.8]) { await scrollToY(page, g.top + s2 + w2 * f); fwd.push(await visibleVideo(page, f)); }
  const back = [];
  for (const f of [0.6, 0.2]) { await scrollToY(page, g.top + s2 + w2 * f); back.push(await visibleVideo(page, f)); }
  const fwdOk = fwd.every((v) => v.seg === 2 && v.t != null) && fwd[0].t < fwd[1].t && fwd[1].t < fwd[2].t;
  const backOk = back[0].t < fwd[2].t && back[1].t < back[0].t;
  check(`${tag} currentTime follows scroll forward`, fwdOk, fwd.map((v) => v.t && v.t.toFixed(2)).join(' → '));
  check(`${tag} currentTime follows scroll backward`, backOk, back.map((v) => v.t && v.t.toFixed(2)).join(' → '));
  check(`${tag} blob clip is seekable without byte ranges`, fwd[2].seekEnd > 1 && fwd[2].src.startsWith('blob:'), `seekable.end=${fwd[2].seekEnd}`);

  // Copy: only the current scene's article is exposed.
  // Scene 1 greets on landing and fades by ~60% of its segment, so sample it early.
  for (const [si, segIdx, f] of [[0, 0, 0.1], [1, 2, 0.5], [2, 4, 0.5]]) {
    await scrollToY(page, g.top + starts[segIdx] * g.vh + segs[segIdx] * g.vh * f, 500);
    const st = await page.evaluate(() => [...document.querySelectorAll('.lj-copy')].map((c) => ({ inert: c.inert, op: parseFloat(c.style.opacity) })));
    const ok = st.every((c, k) => (k === si ? !c.inert && c.op > 0.5 : c.inert));
    check(`${tag} scene ${si + 1}: only its copy is visible and focusable`, ok, JSON.stringify(st.map((c) => (c.inert ? 'inert' : c.op.toFixed(2)))));
  }

  // Focus never lands on something invisible while tabbing at mid-journey.
  await scrollToY(page, g.top + starts[2] * g.vh + segs[2] * g.vh * 0.5, 500);
  let badFocus = 0;
  for (let k = 0; k < 14; k++) {
    await page.keyboard.press('Tab');
    const vis = await page.evaluate(() => {
      let n = document.activeElement; if (!n || n === document.body) return true;
      for (; n && n !== document.documentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.1) return false;
      }
      return true;
    });
    if (!vis) badFocus++;
  }
  check(`${tag} keyboard focus never reaches invisible elements`, badFocus === 0, `${badFocus} bad stops`);

  // Stage handoff: last video frame vs stage still, with UI layers hidden.
  await page.addStyleTag({ content: '.lj-copylayer,.lj-stage__panel,.lj-stage__area,.lj-route,.lj-progress,.lj-hint,.site-header{visibility:hidden !important}' });
  await scrollToY(page, g.top + lastEnd - 2);
  await visibleVideo(page, 0.999);
  const before = await page.screenshot();
  await scrollToY(page, g.top + lastEnd + g.vh * 0.5, 900);
  const after = await page.screenshot();
  const diff = await imageDiff(page, before, after);
  const stageVisible = await page.evaluate(() => parseFloat(document.querySelector('.lj-stagelayer .lj-stage').style.opacity) > 0.99);
  check(`${tag} stage handoff has no visible jump`, stageVisible && diff < 6, `mean RGB diff ${diff.toFixed(2)} (0–255)`);
  await page.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (s.textContent.includes('.lj-stage__panel,.lj-stage__area')) s.remove(); }));

  // Stage items: area lies on the image, controls and keyboard swap items.
  const areaBox = await page.locator('.lj-stagelayer .lj-stage__area').boundingBox();
  check(`${tag} stage area has size inside the viewport`, areaBox && areaBox.width > 20 && areaBox.height > 20 && areaBox.x >= -1 && areaBox.x + areaBox.width <= vp.width + 1, JSON.stringify(areaBox && { x: Math.round(areaBox.x), y: Math.round(areaBox.y), w: Math.round(areaBox.width), h: Math.round(areaBox.height) }));
  const name0 = await page.locator('.lj-stage__name').textContent();
  await page.locator('.lj-stage__btn').nth(1).click();
  const name1 = await page.locator('.lj-stage__name').textContent();
  await page.locator('.lj-stage__btn').nth(1).focus();
  await page.keyboard.press('ArrowRight');
  const name2 = await page.locator('.lj-stage__name').textContent();
  check(`${tag} next button and arrow keys swap the item`, name0 !== name1 && name1 !== name2, `${name0} → ${name1} → ${name2}`);
  const live = await page.locator('.lj-stage__info').getAttribute('aria-live');
  check(`${tag} item text is real text in an aria-live region`, live === 'polite');

  // Scrolling back up hides the stage and resumes the clip.
  await scrollToY(page, g.top + lastEnd - g.vh * 0.6, 900);
  const backState = await page.evaluate(() => ({ inert: document.querySelector('.lj-stagelayer .lj-stage').inert, op: parseFloat(document.querySelector('.lj-stagelayer .lj-stage').style.opacity) }));
  check(`${tag} scrolling back up leaves the stage`, backState.inert && backState.op < 0.01, JSON.stringify(backState));

  // The page continues after the journey and is not covered by it.
  await page.evaluate(() => document.getElementById('after-journey').scrollIntoView({ block: 'center' }));
  await sleep(400);
  const covered = await page.evaluate(() => {
    const r = document.querySelector('#after-journey > *').getBoundingClientRect();
    const n = document.elementFromPoint(r.left + 10, r.top + r.height / 2);
    return !(n && n.closest('#after-journey'));
  });
  check(`${tag} content after the journey is visible, not covered`, !covered);

  check(`${tag} no console errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

async function reducedMotionCheck(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const videoReqs = [];
  page.on('request', (r) => { if (r.url().endsWith('.mp4')) videoReqs.push(r.url()); });
  await page.goto(URL_);
  await sleep(800);
  const st = await page.evaluate(() => ({
    mode: journey.mode,
    scenes: document.querySelectorAll('.lj-stack__scene').length,
    headings: [...document.querySelectorAll('#journey h2')].map((h) => h.textContent),
    sticky: !!document.querySelector('.lj-viewport'),
    stageItems: document.querySelectorAll('.lj-stack__stage .lj-stage__item').length,
  }));
  check('[reduced motion] journey renders stacked in normal flow', st.mode === 'stacked' && st.scenes === 3 && !st.sticky, JSON.stringify(st));
  check('[reduced motion] no clip is downloaded', videoReqs.length === 0, `${videoReqs.length} requests`);
  check('[reduced motion] stage still usable with items', st.stageItems === 3);
  await ctx.close();
}

// What a page that asks for a mode itself, or uses the chain, can count on. Its picture is drawn here: no fixtures needed.
async function modesCheck(browser) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  await page.goto(URL_);
  await page.evaluate(() => {
    const still = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#864"/></svg>');
    window.mount = (extra, more, count = 2, long = false) => {
      (window.forced || journey).destroy();
      const sections = ['a', 'b', 'c'].map((id, i) => ({ id, still, alt: '', title: id, scroll: 1, frames: [i / 3, (i + 1) / 3] }));
      const items = ['x', 'y'].slice(0, count).map((id) => ({ id, name: id, image: still, alt: '', moment: 'steam', ...more }));
      if (extra.chain) extra.chain = { size: [300, 200], frames: [{ src: extra.chain === 'broken' ? 'missing.webp' : still }, { src: still, at: [50, 30, 2] }] };
      window.forced = mountJourney(document.getElementById('journey'), { sections, stage: { still, alt: '', title: 's', area: { x: 40, y: 20, w: 30, h: 50 }, items, track: { per: 1, strip: long && still } }, ...extra });
    };
  });
  const mount = (extra) => page.evaluate((extra) => window.mount(extra), extra);
  await mount({ chain: true });
  const posters = await page.evaluate(() => [...document.querySelectorAll('.lj-scene__still')].filter((i) => i.hasAttribute('src')).length);
  check('[chain] only the first poster is fetched besides the frames', posters === 1, `${posters} posters`);
  await mount({ chain: 'broken' });
  const seen = await page.evaluate(async () => { scrollTo(0, document.getElementById('journey').getBoundingClientRect().top + scrollY + 1.5 * innerHeight); await new Promise((r) => setTimeout(r, 600)); return [...document.querySelectorAll('.lj-scene')].map((s) => +s.style.opacity > 0.5 && s.querySelector('img').naturalWidth > 0); });
  check('[chain] without its first frame, the scenes show their photos', seen[1] && !seen[0], seen.join(' '));
  await page.evaluate(() => scrollTo(0, 0));
  await mount({ mode: 'stills' });
  const moving = () => page.evaluate(() => [['.lj-hint i', '::after'], ['.lj-stage__steam span', null]].map(([s, part]) => getComputedStyle(document.querySelector(s), part).animationName).join(' '));
  const before = await moving();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sleep(300);
  check('[stills] reduced motion, switched on while the page is open, brings the still page', await page.evaluate(() => document.getElementById('journey').classList.contains('lj-root--stacked')));
  await mount({ mode: 'video', chain: true });
  const after = await moving();
  check('[forced journey] nothing repeats on its own with reduced motion', before === 'lj-wheel lj-steam' && after === 'none none', `${before} → ${after}`);
  const items = await page.evaluate(() => {
    let freed = 0, shown = 0;
    try { mount({ mode: 'video' }, { assemble() { throw new Error('its pieces are not there'); } }); shown = document.querySelectorAll('.lj-stage__item').length; } catch { /* counted below */ }
    mount({ mode: 'video' }, { assemble: () => ({ el: document.createElement('div'), seconds: 1, ready: false, load: async () => {}, free() { freed++; }, layout() {}, draw() {} }) });
    forced.destroy(); return { shown, freed };
  });
  const alone = await page.evaluate(async () => {
    const drawn = [], c = document.getElementById('journey');
    mount({ mode: 'video' }, { assemble: () => ({ el: document.createElement('div'), seconds: 0.4, ready: true, load: async () => {}, free() {}, layout() {}, draw(g) { drawn.push(g); } }) }, 1, true);
    for (const back of [1.5, 0.5]) { scrollTo(0, c.getBoundingClientRect().top + scrollY + parseFloat(c.querySelector('.lj-spacer').style.height) - back * innerHeight); await new Promise((r) => setTimeout(r, 400)); }
    for (let i = 0; i < 30 && drawn.at(-1) !== 1; i++) await new Promise((r) => setTimeout(r, 100));
    return { from: Math.min(...drawn), to: drawn.at(-1), frames: drawn.length, strip: !!document.querySelector('.lj-stage__strip'), straight: new DOMMatrix(getComputedStyle(document.querySelector('.lj-stage__item')).transform).isIdentity };
  });
  check('[items] a single one lands and assembles like any other, on a long table too', alone.from === 0 && alone.to === 1 && alone.frames > 3 && alone.strip && alone.straight, JSON.stringify(alone));
  check('[items] one that cannot be assembled arrives finished, and the page goes on', items.shown === 2, `${items.shown} of 2 on the stage`);
  check('[items] the memory of every assembly comes back when the journey is destroyed', items.freed === 2, `${items.freed} of 2`);
  await page.close();
  // Firefox 127, Safari 16.3: no @property
  const old = await browser.newPage();
  await old.addInitScript(() => { delete window.CSSPropertyRule; });
  await old.goto(URL_);
  const radius = () => old.evaluate(() => getComputedStyle(document.getElementById('journey')).getPropertyValue('--lj-radius').trim());
  const own = await radius();
  await old.evaluate(() => { for (const s of document.querySelectorAll('style:not(#lj-css)')) s.disabled = true; });
  const none = await radius();
  check('[old browser] the tokens of the page win, and without them there are the defaults', own === '4px' && none === '6px' && await old.evaluate(() => !/@property/.test(document.getElementById('lj-css').textContent)), `${own}, ${none}`);
  await old.close();
}

async function mobileCheck(browser) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const vids = [];
  page.on('request', (r) => { if (r.url().endsWith('.mp4')) vids.push(r.url().split('/').pop()); });
  await page.goto(URL_);
  await sleep(1500);
  const g = await geometry(page);
  await scrollToY(page, g.top + 1.6 * g.vh * 0.5, 1200);
  const portrait = await page.evaluate(() => { const v = document.querySelector('.lj-scene video'); return v ? { w: v.videoWidth, h: v.videoHeight } : null; });
  check('[mobile] only -m.mp4 variants are requested', vids.length > 0 && vids.every((v) => v.endsWith('-m.mp4')), vids.join(', '));
  check('[mobile] served clip is natively portrait', portrait && portrait.w < portrait.h, JSON.stringify(portrait));
  await scrollToY(page, g.top + (1.6 + 0.9 + 1.3 + 0.9 + 1.5) * g.vh + g.vh * 0.5, 1500);
  const box = await page.locator('.lj-stagelayer .lj-stage__area').boundingBox();
  const vp = page.viewportSize();
  check('[mobile] stage area fits the portrait viewport', box && box.x >= -1 && box.x + box.width <= vp.width + 1 && box.width > 20, JSON.stringify(box && { x: Math.round(box.x), w: Math.round(box.width) }));
  await ctx.close();
}

try {
  await waitServer();
  const browser = await chromium.launch();
  for (const vp of [{ width: 1280, height: 800 }, { width: 1600, height: 900 }, { width: 900, height: 1100 }]) await desktopChecks(browser, vp);
  await reducedMotionCheck(browser);
  await modesCheck(browser);
  await mobileCheck(browser);
  await browser.close();
} catch (e) {
  console.error(e); results.push({ name: 'run', ok: false });
} finally {
  server.kill();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
