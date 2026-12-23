// node items.mjs <items.json>: the items of a photo journey (references/photo-journey.md): from the photo of each one, straight
// from above, and the same photo with less and less on it, the pieces that put it together. Writes, in the folder `to`:
//   <id>.webp, <id>-pieces.webp, <id>-empty.webp, <id>-sauce.webp (if it has one)   1024 x 1024, see-through round the plate
//   items.js                                        what buildAssembly takes: export const items = { <id>: { … }, … }
// items.json, every measure in pixels of the photo at 1024 x 1024 (look.mjs grid shows them):
// { "to": "public/journey/items",
//   "items": [{ "id": "soup",
//     "steps": ["soup.jpg", "soup-1.png", …, "soup-empty.png"],   the photo; what lands last, taken away; … ; the bare plate
//     "plate": [cx, cy, rx, ry],   its edge, if it is an ellipse; if not, its outline [[x, y], …]. Up to 8 px off. Not needed if the photo is a cut-out
//     "beside": [shapes],          what sticks out of the plate: the handle of a pan
//   only if the pieces of a step do not come out right ("0": those that go between steps[0] and steps[1]; "1", the next):
//     "split": { "0": [shapes] },  pieces that touch and must fall apart: the exact outline of each one
//     "whole": { "0": [shapes] },  food of the colour of the sauce it lies in: its exact outline
//     "pieces": { "0": [shapes] }, the sauce round the food was drawn again: the outline of every piece, up to 8 px off. Nothing else falls
//     "sauce": "ladle",            the last thing taken away is a sauce under the food: a stew ("ladle") or spread with a "spoon"
//     "lines": [[width, [[x, y], …]], …],   the first thing taken away is a sauce on top: the way each line was poured
//     "seconds": 1.6 }] }
import fs from 'node:fs';
import path from 'node:path';
import { align, apart, clamp, drawn, grow, image, islands, pack, peel, read, sizeOf, soften, written } from './pixels.mjs';

if (!process.argv[2]) { console.error('usage: node items.mjs <items.json>'); process.exit(2); }
const N = 1024, file = path.resolve(process.argv[2]), spec = written(file), here = (f) => path.resolve(path.dirname(file), f), to = here(spec.to), stop = (m) => { console.error('✗ ' + m); process.exit(1); };
fs.mkdirSync(to, { recursive: true });

/** A drawn outline moved to the strongest edge near it: the shortest path round its centre. */
function snap(d, poly, { band = 12, stiff = 30, round = 12 } = {}) {
  const n = 720, q = 0.5, M = 2 * band / q + 1, cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, dir = (k) => [Math.cos(k / n * 2 * Math.PI), Math.sin(k / n * 2 * Math.PI)];
  const reach = ([dx, dy]) => { let r = 0; poly.forEach(([x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length], ex = x2 - x1, ey = y2 - y1, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) return; const t = ((x1 - cx) * ey - (y1 - cy) * ex) / det, s = ((x1 - cx) * dy - (y1 - cy) * dx) / det; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) r = Math.max(r, t); }); return r; };
  const get = (x, y, c) => { x = clamp(x, 0, N - 2); y = clamp(y, 0, N - 2); const i = x | 0, j = y | 0, s = x - i, t = y - j, p = (j * N + i) * 4 + c; return (d[p] * (1 - s) + d[p + 4] * s) * (1 - t) + (d[p + N * 4] * (1 - s) + d[p + N * 4 + 4] * s) * t; };
  const r0 = Array.from({ length: n }, (_, k) => reach(dir(k))), E = new Float32Array(n * M);
  for (let k = 0; k < n; k++) { const [dx, dy] = dir(k); for (let m = 0; m < M; m++) { const r = r0[k] - band + m * q; let e = 0; for (let c = 0; c < 3; c++) { let v = 0; for (let j = 1; j < 4; j++) v += (get(cx + dx * (r - j), cy + dy * (r - j), c) - get(cx + dx * (r + j), cy + dy * (r + j), c)) / 3; e += v * v; } E[k * M + m] = 0.6 * Math.abs(m * q - band) ** 1.5 - Math.min(Math.sqrt(e), 90); } }
  const C = new Float32Array(2 * n * M).fill(1e9), back = new Int16Array(2 * n * M); C.set(E.subarray(0, M));     // two turns: it closes on itself
  for (let k = 1; k < 2 * n; k++) for (let m = 0; m < M; m++) { let best = 1e9; for (let j = Math.max(0, m - 3); j <= Math.min(M - 1, m + 3); j++) { const v = C[(k - 1) * M + j] + stiff * (j - m) ** 2; if (v < best) { best = v; back[k * M + m] = j; } } C[k * M + m] = best + E[(k % n) * M + m]; }
  let m = 0; for (let j = 0; j < M; j++) if (C[(2 * n - 1) * M + j] < C[(2 * n - 1) * M + m]) m = j;
  const R = new Float32Array(n); for (let k = 2 * n - 1; k >= n; k--) { R[k - n] = r0[k - n] - band + m * q; m = back[k * M + m]; }
  return Array.from({ length: n }, (_, k) => { let s = 0, w = 0; for (let j = -round; j <= round; j++) { const g = round + 1 - Math.abs(j); s += R[(k + j + n) % n] * g; w += g; } return [cx + dir(k)[0] * s / w, cy + dir(k)[1] * s / w]; });
}
/** Its edge as a list of points: a plate is an ellipse [cx, cy, rx, ry]; a shape, a box or an outline. */
const ellipse = (p) => (typeof p[0] === 'number' ? Array.from({ length: 72 }, (_, k) => [p[0] + p[2] * Math.cos(k / 36 * Math.PI), p[1] + p[3] * Math.sin(k / 36 * Math.PI)]) : p), outline = (p) => (typeof p[0] === 'number' ? [[p[0], p[1]], [p[2], p[1]], [p[2], p[3]], [p[0], p[3]]] : p);
/** What `m` (0..1) covers, see-through round it, with the same soft shadow under every item. */
function cutout({ d }, m) {
  const near = soften(m, N, N, 3, 3), wide = soften(m, N, N, 8, 3), out = Buffer.alloc(N * N * 4);
  for (let i = 0; i < N * N; i++) { const s = (1 - m[i]) * (1 - (1 - 0.8 * (near[i - 4 * N] || 0)) * (1 - 0.65 * (wide[i - 24 * N] || 0))), a = m[i] + s; if (a > 0) for (let c = 0; c < 3; c++) out[i * 4 + c] = (d[i * 4 + c] * m[i] + [49, 30, 21][c] * s) / a; out[i * 4 + 3] = 255 * a; }
  return { W: N, H: N, d: out };
}
const saves = [], save = (pic, name) => saves.push(image(pic).webp({ quality: 86, alphaQuality: 90, effort: 5 }).toFile(path.join(to, name + '.webp')));
/** The pieces of a mask, from the back of the plate to the front. shapes: the ones drawn where telling them apart needs an eye. */
async function pieces({ mask, alpha, color }, shapes = []) {
  const label = apart(mask, N), first = N * N, cut = new Set(), sizes = []; for (const s of shapes) { const m = await drawn([s], N, N); let n = 0; for (let i = 0; i < N * N; i++) if (mask[i] && m[i]) { if (label[i] < first) cut.add(label[i]); label[i] = first + sizes.length; n++; } sizes.push(n); }
  if (cut.size) {      // a little that is left round the shapes goes with the nearest one
    const rest = islands(label.map((l) => (cut.has(l) ? 1 : 0)), N).filter((q) => q.length < 0.3 * Math.min(...sizes)), free = new Uint8Array(N * N), q = []; for (const r of rest) for (const i of r) free[i] = 1; for (let i = 0; i < N * N; i++) if (label[i] >= first) q.push(i);
    for (const i of q) for (const j of [i - 1, i + 1, i - N, i + N]) if (free[j]) { free[j] = 0; label[j] = label[i]; q.push(j); }
  }
  return cutouts(label, alpha, color);
}
/** One for each number of `label`. */
function cutouts(label, alpha, color) {
  const list = new Map(); for (let i = 0; i < N * N; i++) if (label[i]) { const p = list.get(label[i]) ?? { n: 0, y: 0 }; p.n++; p.y += i / N | 0; list.set(label[i], p); }
  const few = [...list].filter(([, p]) => p.n > 60).sort(([, a], [, b]) => a.y / a.n - b.y / b.n).map(([l]) => l), turn = new Map(few.map((l, j) => [l, j + 1])); for (let i = 0; i < N * N; i++) label[i] = turn.get(label[i]) ?? 0;
  // the soft edge round a piece goes with it
  for (let turn = 0; turn < 3; turn++) { const more = []; for (let i = N; i < N * N - N; i++) if (!label[i] && alpha[i] > 0.02) { const l = label[i - 1] || label[i + 1] || label[i - N] || label[i + N]; if (l) more.push([i, l]); } for (const [i, l] of more) label[i] = l; }
  return few.map((_, j) => { const a = new Float32Array(N * N), box = [N, N, 0, 0]; for (let i = 0; i < N * N; i++) if (label[i] === j + 1) { a[i] = alpha[i]; const x = i % N, y = i / N | 0; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1); } return { color, alpha: a, box }; });
}
// the way of the spoon over a sauce, in shares of its box
const SPOON = [[0.69, 0], [0.47, 0.12], [0, 0.49], [0.09, 0.84], [0.5, 1], [0.94, 0.74], [1, 0.42], [0.83, 0.21], [0.46, 0.36], [0.35, 0.66], [0.65, 0.71], [0.72, 0.61]];

const all = {};
for (const item of spec.items) {
  const { id, steps, seconds = 1.6 } = item, [w, h] = await sizeOf(here(steps[0])); if (Math.abs(w / h - 1) > 0.02) stop(`${steps[0]} must be square`);
  const photo = await read(here(steps[0]), N, N), clear = photo.d.some((v, i) => i % 4 === 3 && v < 10); let now = photo; const groups = [], out = { id, seconds };
  for (let s = 0; s < steps.length - 1; s++) {
    const own = item.pieces?.[s] && await Promise.all(item.pieces[s].map((q) => drawn([snap(now.d, outline(q))], N, N))), where = own && Uint8Array.from(own[0], (_, i) => (own.some((m) => m[i]) ? 1 : 0));
    const { picture, moved } = align(now, await read(here(steps[s + 1]), N, N), where); if (moved > 0.05 * N) stop(`${steps[s + 1]} is another view (${Math.round(moved)} px away): ask for it again`);
    const p = peel(now, picture, { over: 22, crumb: 0.02, where, whole: where || (item.whole?.[s] && await drawn(item.whole[s], N, N)) }), share = p.mask.reduce((a, b) => a + b, 0) / (N * N); if (share < 0.002 || share > 0.7) stop(`${steps[s + 1]} changes ${(100 * share).toFixed(1)}% of ${steps[s]}: ask for it again`);
    if (s) { let n = 0, same = 0; for (let i = 0; i < N * N; i++) if (p.mask[i]) { const q = i * 4; n++; if (Math.abs(picture.d[q] - photo.d[q]) + Math.abs(picture.d[q + 1] - photo.d[q + 1]) + Math.abs(picture.d[q + 2] - photo.d[q + 2]) < 45) same++; } if (same > 0.5 * n) console.log(`  ! ${steps[s + 1]} brings back what had gone in ${steps[s]}: the steps go from the photo to the bare plate`); }
    const last = s === steps.length - 2, how = item.lines && s === 0 ? 'on top' : item.sauce && last ? item.sauce : 'pieces'; let n = '';
    if (how === 'pieces') { const g = own ? cutouts(own.reduce((l, m, j) => l.map((v, i) => (m[i] ? j + 1 : v)), new Int32Array(N * N)), soften(grow(where, N, N, -1), N, N, 1, 1), now) : await pieces(p, item.split?.[s]); groups.unshift(g); n = `${g.length} `; }
    else if (how !== 'on top') { const m = grow(p.mask, N, N, 1), a = soften(m, N, N, 1, 1), xs = [], ys = []; let x = 0, y = 0; for (let i = 0; i < N * N; i++) if (p.mask[i]) { xs.push(i % N); ys.push(i / N | 0); x += i % N; y += i / N | 0; } x /= xs.length; y /= ys.length;
      save({ W: N, H: N, d: Buffer.from(now.d).map((v, i) => (i % 4 === 3 ? 255 * a[i >> 2] : v)) }, `${id}-sauce`); xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const at = (l, t) => l[Math.round(t * (l.length - 1))];
      if (how === 'spoon') out.spoon = SPOON.map(([u, v]) => [Math.round(at(xs, 0.02) + u * (at(xs, 0.98) - at(xs, 0.02))), Math.round(at(ys, 0.02) + v * (at(ys, 0.98) - at(ys, 0.02)))]);
      else { out.ladle = [Math.round(x), Math.round(y)]; out.edge = Array.from({ length: 48 }, (_, k) => { const [c, t] = [Math.cos(k / 24 * Math.PI), Math.sin(k / 24 * Math.PI)]; let r = 0; for (let q = 0; q < N; q++) { const u = Math.round(x + q * c), v = Math.round(y + q * t); if (u < 0 || v < 0 || u >= N || v >= N) break; if (p.mask[v * N + u]) r = q; } return [Math.round(x + (r + 2) * c), Math.round(y + (r + 2) * t)]; }); } }
    console.log(`${id}: ${steps[s + 1]} ${moved.toFixed(1)} px out of place${moved > 0.5 ? ', put back' : ''}; ${n}${how}, ${(100 * share).toFixed(0)}% of the picture`); now = p.below; groups.mask = p.mask;
  }
  const falling = groups.flat(), m = new Float32Array(N * N);      // the plate, and the food that goes over its edge
  if (clear) for (let i = 0; i < N * N; i++) m[i] = photo.d[i * 4 + 3] / 255;
  else { if (!item.plate) stop(`${id}: say where the edge of the plate is`); m.set(soften(await drawn([snap(now.d, ellipse(item.plate)), ...item.beside ?? []], N, N), N, N, 1, 1)); }
  const bare = m.slice(); for (const f of falling) for (let i = 0; i < N * N; i++) m[i] = Math.max(m[i], f.alpha[i]);
  const whole = (pic, a) => (clear ? { W: N, H: N, d: Buffer.from(pic.d).map((v, i) => (i % 4 === 3 ? photo.d[i] : v)) } : cutout(pic, a)); save(whole(photo, m), id); save(whole(now, bare), `${id}-empty`);
  if (falling.length) save(pack(falling, N), `${id}-pieces`); out.at = falling.map((p) => [p.box[0], p.box[1], p.box[2] - p.box[0], p.box[3] - p.box[1], p.u, p.v]);
  if (item.lines) Object.assign(out, { lines: item.lines, pour: item.lines.map((_, i, l) => [+(seconds * (0.6 + 0.12 * i / l.length)).toFixed(2), +(seconds * 0.26).toFixed(2)]) }); all[id] = out;
}
await Promise.all(saves);
fs.writeFileSync(path.join(to, 'items.js'), `// Written by items.mjs from ${path.basename(file)}: change that file and run it again.\nexport const items = {\n${Object.entries(all).map(([id, v]) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
console.log(`written in ${to}`);
