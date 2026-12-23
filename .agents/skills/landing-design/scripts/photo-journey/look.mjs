// Seeing what the other scripts need and what they made (references/photo-journey.md). walk and items need playwright.
//   node look.mjs grid <picture> <out.jpg> [wide] [x0 y0 x1 y1]   the picture with a ruler over it, or one part of it closer. In the
//                                        units of items.json (1024 wide) if it is square, and if not in those of walk.json: a square
//                                        photo of a place needs 1536 as [wide]
//   node look.mjs measures <walk.json | items.json> <out.jpg>     the measures drawn over the photos: every line must lie on what it says;
//                                        the green ones run along the joints of the floor, never across them
//   node look.mjs walk <walk.json>       look-walk.jpg and look-walk-phone.jpg: the walk from the first view to the last;
//                                        and look-walk-cut.jpg: everything that was cut out, on a loud colour
//   node look.mjs items <items.json>     look-items.jpg: every item from its empty plate to its photo; and look-items-cut.jpg
// walk and items leave their pictures beside the .json, which is not published. They also measure what must be true: the first view is the photo, and what is drawn last is what the page shows next.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharp, sizeOf, written } from './pixels.mjs';
const [, , what, target, ...rest] = process.argv, usage = () => { console.error('usage: node look.mjs grid <picture> <out.jpg> [wide] [x0 y0 x1 y1] | measures <file.json> <out.jpg> | walk <walk.json> | items <items.json>'); process.exit(2); };
if (!['grid', 'measures', 'walk', 'items'].includes(what) || !target || (/^[gm]/.test(what) && !rest[0])) usage();
const assets = fileURLToPath(new URL('../../assets/', import.meta.url));
/** Numbers drawn with strokes: a machine without fonts shows them too. x, y: the top left corner. */
const number = (n, x, y, size, color) => { const on = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd'], bar = { a: 'M0 0H1', b: 'M1 0V1', c: 'M1 1V2', d: 'M0 2H1', e: 'M0 1V2', f: 'M0 0V1', g: 'M0 1H1' }, k = size / 2;
  const path = [...String(n)].map((c, i) => `<path transform="translate(${x + i * k * 1.6} ${y}) scale(${k})" d="${[...on[c]].map((b) => bar[b]).join('')}"/>`).join(''); return `<g fill="none" stroke-linecap="round"><g stroke="#000" stroke-width=".55">${path}</g><g stroke="${color}" stroke-width=".22">${path}</g></g>`; };

if (what === 'grid') {
  const [out, ...n] = [rest[0], ...rest.slice(1).map(Number)], own = n.length % 4; if (own > 1 || n.length > 5 || n.some(Number.isNaN)) usage();
  const [w, h] = await sizeOf(target), wide = own ? n[0] : Math.abs(w / h - 1) > 0.02 ? 1536 : 1024, H = Math.round(wide * h / w), [x0, y0, x1, y1] = n.length > 3 ? n.slice(own) : [0, 0, wide, H], k = 1500 / Math.max(x1 - x0, y1 - y0), gap = [5, 10, 20, 50, 100].find((g) => (x1 - x0) / g <= 32), W = Math.round((x1 - x0) * k), T = Math.round((y1 - y0) * k), s = w / wide, marks = [];
  for (let x = Math.ceil(x0 / gap) * gap; x < x1; x += gap) marks.push(`<path d="M${(x - x0) * k} 0V${T}" stroke="#0ff" stroke-opacity=".45"/>`, number(x, (x - x0) * k + 4, 4, 11, '#ff0')); for (let y = Math.ceil(y0 / gap) * gap; y < y1; y += gap) marks.push(`<path d="M0 ${(y - y0) * k}H${W}" stroke="#0ff" stroke-opacity=".45"/>`, number(y, 4, (y - y0) * k + 4, 11, '#ff0'));
  const part = await sharp(target).rotate().extract({ left: Math.round(x0 * s), top: Math.round(y0 * s), width: Math.min(w - Math.round(x0 * s), Math.round((x1 - x0) * s)), height: Math.min(h - Math.round(y0 * s), Math.round((y1 - y0) * s)) }).resize(W, T, { fit: 'fill' }).flatten({ background: '#c4c4c4' }).toBuffer();
  await sharp(part).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${T}">${marks.join('')}</svg>`) }]).jpeg({ quality: 85 }).toFile(out); console.log(`${out}: a line every ${gap}, for ${{ 1024: 'items.json, ', 1536: 'walk.json, ' }[wide] ?? ''}${wide} wide`); process.exit(0);
}

if (what === 'measures') {
  const spec = written(target), here = (f) => path.resolve(path.dirname(target), f), pictures = [], line = (pts, c, w = 3) => `<path d="M${pts.map((q) => q.join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}"/>`, closed = (pts, c, w) => line([...pts, pts[0]], c, w), names = [], label = ([x, y], t, c) => number(names.push(t), x + 8, y + 8, 22, c);
  const outline = (q) => (typeof q[0] === 'number' ? [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] : q), dots = (list) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#f22" stroke="#fff" stroke-width="2"/>`).join(''), pair = (t) => (!t ? [] : typeof t[0] === 'number' ? [t] : t);
  const thing = (t) => [...t.at ?? [], ...t.whole ?? []].map((q) => closed(outline(q), '#fd0')).join('') + (t.thread ?? []).map((q) => line(q, '#fd0')).join('') + label(outline((t.at ?? t.whole)[0])[0], t.name, '#fd0') + dots(pair(t.touch));
  const add = async (file, wide, draw) => { const [w, h] = await sizeOf(here(file)), H = Math.round(wide * h / w), size = 900, tall = Math.round(size * H / wide); pictures.push({ tall, input: await sharp(await sharp(here(file)).rotate().resize(size, tall, { fit: 'fill' }).flatten({ background: '#c4c4c4' }).toBuffer()).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${tall}" viewBox="0 0 ${wide} ${H}">${draw(H)}</svg>`) }]).toBuffer() }); };
  if (spec.inside) { const { inside: r, street: o } = spec, away = (vp, q, c, from = vp) => line([from, [vp[0] + (q[0] - vp[0]) * 20, vp[1] + (q[1] - vp[1]) * 20]], c, 1.5), [a, b] = [r.back[0], r.back.at(-1)];
    await add(r.steps[0], 1536, () => [1, 2, 3, 4, 5, 6, 7].map((i) => [0, 1].map((c) => a[c] + (b[c] - a[c]) * i / 8)).map((q) => away(r.vp, q, '#0f8', q)).join('') + r.back.map((q) => away(r.vp, q, '#0ff')).join('') + closed(r.back, '#0ff') + dots([r.vp]) + label(r.vp, 'vp', '#f66') + (r.things ?? []).map(thing).join('') + closed(r.table.top, '#f0f') + line([[r.table.top[3][0], r.table.foot], [r.table.top[2][0], r.table.foot]], '#f0f') + label([r.table.top[3][0], r.table.foot], 'foot', '#f0f') + (r.table.at || r.table.legs ? thing({ name: 'table legs', at: [...r.table.at ?? [], ...r.table.legs ?? []] }) : ''));
    if (o) await add(o.steps[0], 1536, () => line([[0, o.vp[1]], [1536, o.vp[1]]], '#0ff', 1.5) + dots([o.vp]) + label(o.vp, 'vp: eyes', '#f66') + closed(outline(o.door), '#f0f') + label([o.door[0], o.door[1]], 'door', '#f0f') + (o.things ?? []).map(thing).join('')); }
  for (const t of spec.items ?? []) await add(t.steps[0], 1024, () => (t.plate ? (typeof t.plate[0] === 'number' ? `<ellipse cx="${t.plate[0]}" cy="${t.plate[1]}" rx="${t.plate[2]}" ry="${t.plate[3]}" fill="none" stroke="#0ff" stroke-width="3"/>` : closed(t.plate, '#0ff')) : '') + (t.beside ?? []).map((q) => closed(outline(q), '#0ff')).join('') + [t.split, t.whole, t.pieces].flatMap((q) => Object.values(q ?? {}).flat()).map((q) => closed(outline(q), '#fd0')).join('') + (t.lines ?? []).map(([w, q]) => line(q, '#f0f8', w)).join('') + label([10, 10], t.id, '#fd0'));
  const tall = Math.max(...pictures.map((q) => q.tall)), cols = Math.min(3, pictures.length); await sharp({ create: { width: 900 * cols, height: tall * Math.ceil(pictures.length / cols), channels: 3, background: '#000' } }).composite(pictures.map(({ input }, i) => ({ input, left: 900 * (i % cols), top: tall * Math.floor(i / cols) }))).jpeg({ quality: 85 }).toFile(rest[0]); console.log(`look at ${path.resolve(rest[0])}\n${names.map((n, i) => `${i + 1} ${n}`).join(' · ')}`); process.exit(0);
}

const home = path.dirname(path.resolve(target)), root = path.resolve(home, written(target).to), types = { '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/assets/') ? path.join(assets, path.normalize(u.slice(8))) : path.join(root, path.normalize(u)); if (u === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><style>body{margin:0}#a{position:fixed;inset:0}canvas{width:100%;height:100%}</style><div id=a></div>'); return; } if (!fs.existsSync(f)) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', types[path.extname(f)] ?? 'text/plain'); r.end(fs.readFileSync(f)); });
await new Promise((k) => server.listen(0, '127.0.0.1', k));
const { chromium } = await import('playwright').catch(() => import('@playwright/test')), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function run(width, height, f, arg) { const p = await browser.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('✗ ' + e.message)); p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) console.log('✗ missing', r.url()); }); await p.goto(`http://127.0.0.1:${server.address().port}/`); const r = await p.evaluate(f, arg); await p.close(); return { ...r, picture: Buffer.from(r.picture.split(',')[1], 'base64') }; }

const walk = async ({ small }) => {
  const { buildWalk } = await import('/assets/photo-walk.js'), { scene } = await import('/scene.js'), host = document.getElementById('a'), W = innerWidth, H = innerHeight;
  const api = await new Promise((ok, no) => { const a = buildWalk(host, { scene, base: '', isMobile: () => small, isTall: () => small, force: true, onReady: () => ok(a), onFail: () => no(new Error('the walk cannot be drawn')) }); a?.layout(); }), cv = host.firstChild;
  const at = [0, 0.7, 1.4, 2.2, 3, 4, 5, 6, 7, 8, 9, 10], cols = small ? 6 : 3, k = small ? 0.66 : 0.5, sheet = Object.assign(document.createElement('canvas'), { width: cols * W * k, height: Math.ceil(at.length / cols) * H * k }), g = sheet.getContext('2d'), bytes = (c) => { const s = blank().getContext('2d'); s.filter = 'blur(2px)'; s.drawImage(c, 0, 0); return s.getImageData(0, 0, W, H).data; }, blank = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
  const shot = (u) => { api.draw(u); const c = blank(); c.getContext('2d').drawImage(cv, 0, 0, W, H); return c; }, cover = async (n) => { const i = new Image(); i.src = `/${n}${small ? '-m' : ''}.webp`; await i.decode(); const s = Math.max(W / i.width, H / i.height), c = blank(), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); return c; };
  const far = (a, b) => { const p = bytes(a), q = bytes(b), D = 30, X = Math.floor(W / D), Y = Math.floor(H / D), part = new Float64Array(X * Y); let s = 0;
    for (let i = 0; i < p.length; i++) if (i % 4 < 3) { const d = Math.abs(p[i] - q[i]), x = Math.floor((i >> 2) % W / D), y = Math.floor((i >> 2) / W / D); s += d; if (x < X && y < Y) part[y * X + x] += d / (D * D * 3); }
    const worst = part.indexOf(Math.max(...part)); return { mean: s / (p.length * 0.75), worst: part[worst], at: [(worst % X + 0.5) * D, (Math.floor(worst / X) + 0.5) * D] }; };
  g.imageSmoothingQuality = 'high'; at.forEach((u, i) => { const x = (i % cols) * W * k, y = Math.floor(i / cols) * H * k; g.drawImage(shot(u), x, y, W * k, H * k); g.fillStyle = '#ff0'; g.font = '16px monospace'; g.fillText(String(u), x + 6, y + 18); });
  return { first: far(shot(0), await cover('still-1')), last: far(shot(10), await cover('stage')), picture: sheet.toDataURL('image/jpeg', 0.86) };
};
const items = async () => {
  const { buildAssembly } = await import('/assets/photo-assembly.js'), { items: all } = await import('/items.js'), ids = Object.keys(all), D = 220, at = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.995], sheet = Object.assign(document.createElement('canvas'), { width: D * at.length, height: D * ids.length }), g = sheet.getContext('2d'), ends = [];
  g.fillStyle = '#6b4a2f'; g.fillRect(0, 0, sheet.width, sheet.height); g.imageSmoothingQuality = 'high';
  for (const [row, id] of ids.entries()) { const a = buildAssembly(all[id], ''); await a.load(); a.layout(600, 600); const N = a.el, M = 900, blank = () => Object.assign(document.createElement('canvas'), { width: M, height: M }), i = new Image(); i.src = `/${id}.webp`; await i.decode();
    const frame = (t) => { a.draw(t); const c = blank(), x = c.getContext('2d'); x.fillStyle = '#6b4a2f'; x.fillRect(0, 0, M, M); x.drawImage(N, 0, 0, M, M); return c; }; at.forEach((t, n) => { g.drawImage(frame(t), M / 6, M / 6, M * 2 / 3, M * 2 / 3, n * D, row * D, D, D); }); g.fillStyle = '#ff0'; g.font = '14px monospace'; g.fillText(id, 6, row * D + 16); g.fillStyle = '#6b4a2f';
    const c = blank(), x = c.getContext('2d'); x.fillStyle = '#6b4a2f'; x.fillRect(0, 0, M, M); x.imageSmoothingQuality = 'high'; x.drawImage(i, M / 6, M / 6, M * 2 / 3, M * 2 / 3);
    // before the last dissolve: what the pieces make on their own, against the photo
    const p = frame(1 - 0.19 / a.seconds).getContext('2d').getImageData(0, 0, M, M).data, q = x.getImageData(0, 0, M, M).data; let s = 0; for (let k = 0; k < p.length; k++) if (k % 4 < 3) s += Math.abs(p[k] - q[k]); ends.push([id, s / (p.length * 0.75)]); a.free(); }
  return { ends, picture: sheet.toDataURL('image/jpeg', 0.88) };
};
const cuts = fs.readdirSync(root).filter((f) => /^(street-)?cut\.webp$|-pieces\.webp$/.test(f)), loud = await Promise.all(cuts.map((f) => sharp(path.join(root, f)).flatten({ background: '#f0f' }).resize({ width: 1600 }).toBuffer({ resolveWithObject: true })));
if (cuts.length) await sharp({ create: { width: 1600, height: loud.reduce((s, c) => s + c.info.height, 0), channels: 3, background: '#000' } }).composite(loud.map((c, i) => ({ input: c.data, left: 0, top: loud.slice(0, i).reduce((s, b) => s + b.info.height, 0) }))).jpeg({ quality: 85 }).toFile(path.join(home, `look-${what}-cut.jpg`));
let bad = 0; const say = (ok, m) => { console.log((ok ? '✓ ' : '✗ ') + m); if (!ok) bad++; };
if (what === 'walk') {
  const [a, b] = await Promise.all([run(1120, 630, walk, { small: false }), run(390, 844, walk, { small: true })]);
  fs.writeFileSync(path.join(home, 'look-walk.jpg'), a.picture); fs.writeFileSync(path.join(home, 'look-walk-phone.jpg'), b.picture);
  for (const [n, r] of [['wide', a], ['phone', b]]) for (const [d, what] of [[r.first, 'the first view is the photo'], [r.last, 'the last view is the stage']]) say(d.mean < 4 && d.worst < 25, `${n}: ${what} (${d.mean.toFixed(1)} of 255 apart; at worst ${d.worst.toFixed(0)}, at ${d.at.join(', ')})`);
} else { const r = await run(900, 900, items); fs.writeFileSync(path.join(home, 'look-items.jpg'), r.picture); for (const [id, v] of r.ends) say(v < 3, `${id}: the pieces make the photo (${v.toFixed(1)} of 255 apart)`); }
await browser.close(); server.close(); console.log(`look at ${path.join(home, `look-${what}-cut.jpg`)}: a hole, a missing leg or something that is not the thing shows there first\nlook at ${path.join(home, `look-${what}.jpg`)}${what === 'walk' ? ` and ${path.join(home, 'look-walk-phone.jpg')}: the walk at 0, 0.7, 1.4, 2.2, 3, 4, 5, 6, 7, 8, 9 and 10` : ': one item in each row, from empty to finished'}`); process.exit(bad ? 1 : 0);
