// What the three scripts share: reading their .json, pictures as { W, H, d: RGBA bytes }, and telling what one has that another has not.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
export { sharp };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Width and height of a file as it is seen (phones store photos turned). */
export const sizeOf = async (file) => { const { width: w, height: h, orientation = 1 } = await sharp(file).metadata(); return orientation > 4 ? [h, w] : [w, h]; };
export const read = async (file, W, H) => ({ W, H, d: await sharp(file).rotate().resize(W, H, { fit: 'fill' }).ensureAlpha().raw().toBuffer() });
export const image = ({ d, W, H }) => sharp(d, { raw: { width: W, height: H, channels: 4 } });

/** A walk.json or an items.json, read. A slip in it stops the script here: it would be noticed much later, if at all. */
export function written(file) {
  const spec = JSON.parse(fs.readFileSync(file, 'utf8')), stop = (m) => { console.error(`✗ ${path.basename(file)}: ${m}`); process.exit(1); };
  const leaves = (v) => (typeof v === 'object' && v ? Object.values(v).flatMap(leaves) : [v]), measures = ['vp', 'back', 'door', 'top', 'foot', 'legs', 'at', 'thread', 'whole', 'touch', 'z', 'step', 'plate', 'beside', 'split', 'pieces', 'lines', 'seconds'];
  const fields = (where, o, needs, may = []) => { const all = [...needs, ...may], names = Object.keys(o), none = needs.find((n) => o[n] == null), odd = names.find((n) => !all.includes(n)), text = names.find((n) => measures.includes(n) && !leaves(o[n]).every(Number.isFinite));
    if (none) stop(`${where}: "${none}" is missing`); if (odd) stop(`${where}: nothing reads "${odd}". It takes ${all.join(', ')}`); if (text) stop(`${where}: "${text}" must be made of numbers`); };
  if (spec.items) {
    fields('the file', spec, ['to', 'items']);
    for (const t of spec.items) {
      fields(t.id ?? 'an item', t, ['id', 'steps'], ['plate', 'beside', 'split', 'whole', 'pieces', 'sauce', 'lines', 'seconds']); const [x, y, rx, ry] = t.plate ?? [], round = typeof x === 'number';
      if (!/^[\w-]+$/.test(t.id) || spec.items.some((o) => o !== t && o.id === t.id)) stop(`"${t.id}" names its files: only a to z, numbers, - and _, and no two alike`);
      if (t.sauce && !['ladle', 'spoon'].includes(t.sauce)) stop(`${t.id}: a sauce is "ladle" or "spoon", not "${t.sauce}"`);
      if (t.plate && (round ? [x - rx, y - ry, x + rx, y + ry] : t.plate.flat()).some((v) => v < -40 || v > 1064)) stop(`${t.id}: the plate goes out of the picture. Measure it as if the photo were 1024 wide`);
    }
    return spec;
  }
  const { inside, street } = spec; fields('the file', spec, ['to', 'inside'], ['street', 'keys']); fields('inside', inside, ['steps', 'vp', 'back', 'table'], ['things']); fields('table', inside.table, ['top', 'foot', 'picture'], ['legs', 'at', 'step']); if (street) fields('street', street, ['steps', 'vp', 'door'], ['things']);
  for (const t of [...inside.things ?? [], ...street?.things ?? []]) { fields(t.name ?? 'a thing', t, ['name'], ['at', 'thread', 'whole', 'touch', 'z', 'step']); if (!(t.at ?? t.whole)) stop(`${t.name}: "at" is missing`); if (!t.touch?.length && !t.z) stop(`${t.name}: how far is it? "touch" is missing (or "z", for what hangs)`); }
  return spec;
}

/** Box blur, repeated. */
export function soften(m, W, H, r, times = 2) {
  let a = Float32Array.from(m); const b = new Float32Array(W * H), k = 1 / (2 * r + 1);
  for (let t = 0; t < times; t++) {
    for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * W + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { b[y * W + x] = s * k; s += a[y * W + Math.min(W - 1, x + r + 1)] - a[y * W + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { a[y * W + x] = s * k; s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } }
  }
  return a;
}
/** The same for three channels together. */
const soften3 = (v, W, H, r) => { const out = new Float32Array(v.length); for (let c = 0; c < 3; c++) { const one = soften(Float32Array.from({ length: W * H }, (_, i) => v[i * 3 + c]), W, H, r); for (let i = 0; i < W * H; i++) out[i * 3 + c] = one[i]; } return out; };
/** A mask made wider (r > 0) or narrower (r < 0). */
export function grow(m, W, H, r) {
  const v = r > 0 ? 1 : 0; let a = Uint8Array.from(m); r = Math.abs(r);
  for (const [n, len, stepIn, stepOut] of [[H, W, 1, W], [W, H, W, 1]]) { const b = new Uint8Array(a.length).fill(1 - v);
    for (let j = 0; j < n; j++) { let far = -1e9; const o = j * stepOut; for (let i = 0; i < len; i++) { if (a[o + i * stepIn] === v) far = i; if (i - far <= r) b[o + i * stepIn] = v; } far = 1e9; for (let i = len - 1; i >= 0; i--) { if (a[o + i * stepIn] === v) far = i; if (far - i <= r) b[o + i * stepIn] = v; } } a = b; }
  return a;
}
/** The islands of a mask, each one as the list of its pixels. */
export function islands(m, W) {
  const seen = new Uint8Array(m.length), q = new Int32Array(m.length), all = [];
  for (let s = 0; s < m.length; s++) { if (!m[s] || seen[s]) continue; let n = 0, k = 0; q[n++] = s; seen[s] = 1;
    while (k < n) { const i = q[k++], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < m.length && m[j] && !seen[j]) { seen[j] = 1; q[n++] = j; } } all.push(q.slice(0, n)); }
  return all;
}
/** A number for each piece of a mask (0 outside): two that touch are told apart where the way from one to the other narrows. */
export function apart(m, W, neck = 0.7, least = 0.1) {
  const n = m.length, D = new Float32Array(n), label = new Int32Array(n), up = [0], peak = [0], near = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1], root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  const edge = (i, js) => { if (m[i]) D[i] = Math.min(D[i] || 1e9, ...js.map((j) => (i + j >= 0 && i + j < n ? D[i + j] : 0) + (Math.abs(j) === 1 || Math.abs(j) === W ? 1 : 1.41))); };
  for (let i = 0; i < n; i++) edge(i, [-1, -W, -W - 1, -W + 1]); for (let i = n - 1; i >= 0; i--) edge(i, [1, W, W + 1, W - 1]);
  // from the middle of the pieces outwards: when two meet, they are one unless it is much narrower there than inside them
  for (const i of Int32Array.from({ length: n }, (_, i) => i).filter((i) => m[i]).sort((a, b) => D[b] - D[a])) { let own = 0;
    for (const j of near) { const l = label[i + j] ? root(label[i + j]) : 0; if (!l || l === own) continue; if (!own) { own = l; continue; } const [a, b] = peak[own] >= peak[l] ? [own, l] : [l, own]; if (D[i] > neck * peak[b]) up[b] = own = a; }
    if (!own) { own = up.length; up.push(own); peak.push(D[i]); } label[i] = own; }
  const size = new Map(); for (let i = 0; i < n; i++) if (label[i]) { label[i] = root(label[i]); size.set(label[i], (size.get(label[i]) ?? 0) + 1); }
  // a bit that hangs from a piece goes with the one it touches most
  const few = least * Math.max(0, ...size.values()); for (;;) { const [l, s] = [...size].reduce((a, b) => (b[1] < a[1] ? b : a), [0, 1e9]); if (s >= few) break; const by = new Map(); size.delete(l);
    for (let i = 0; i < n; i++) if (label[i] === l) for (const j of near) { const o = label[i + j]; if (o && o !== l) by.set(o, (by.get(o) ?? 0) + 1); } if (!by.size) continue;
    const to = [...by].reduce((a, b) => (b[1] > a[1] ? b : a))[0]; size.set(to, size.get(to) + s); for (let i = 0; i < n; i++) if (label[i] === l) label[i] = to; }
  return label;
}
/** Values v (n channels) known where w > 0, spread smoothly over the rest. */
export function spread(v, w, W, H, n, start = 3) {
  const L = [{ v, w, W, H }];
  while (L.at(-1).W > 1 || L.at(-1).H > 1) { const a = L.at(-1), W2 = Math.max(1, (a.W + 1) >> 1), H2 = Math.max(1, (a.H + 1) >> 1), b = { W: W2, H: H2, v: new Float32Array(W2 * H2 * n), w: new Float32Array(W2 * H2) };
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const i = y * a.W + x, k = (y >> 1) * W2 + (x >> 1), t = a.w[i]; if (!t) continue; b.w[k] += t; for (let c = 0; c < n; c++) b.v[k * n + c] += t * a.v[i * n + c]; }
    for (let k = 0; k < W2 * H2; k++) if (b.w[k]) { for (let c = 0; c < n; c++) b.v[k * n + c] /= b.w[k]; b.w[k] = Math.min(1, b.w[k]); } L.push(b); }
  let up = L.at(-1).v, uW = 1, uH = 1;
  const sample = (g, gW, gH, x, y, c) => { const u = clamp((x + 0.5) / 2 - 0.5, 0, gW - 1), t = clamp((y + 0.5) / 2 - 0.5, 0, gH - 1), i = u | 0, j = t | 0, i1 = Math.min(gW - 1, i + 1), j1 = Math.min(gH - 1, j + 1), s = u - i, q = t - j; return (g[(j * gW + i) * n + c] * (1 - s) + g[(j * gW + i1) * n + c] * s) * (1 - q) + (g[(j1 * gW + i) * n + c] * (1 - s) + g[(j1 * gW + i1) * n + c] * s) * q; };
  for (let l = L.length - 2; l >= 0; l--) { const a = L[l], out = new Float32Array(a.W * a.H * n), own = l >= start;     // finer than `start`: only the smooth part
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const o = y * a.W + x, q = own ? Math.min(1, a.w[o]) : 0; for (let c = 0; c < n; c++) out[o * n + c] = q * (q ? a.v[o * n + c] : 0) + (1 - q) * sample(up, uW, uH, x, y, c); }
    up = out; uW = a.W; uH = a.H; }
  return up;
}

/** 1 inside the shapes: a shape is a box [x0, y0, x1, y1], an outline [[x, y], …] or, with two points, a line 6 wide. */
export async function drawn(shapes, W, H, k = 1) {
  const svg = shapes.map((s) => (typeof s[0] === 'number' ? [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]] : s)).map((p) => `<path d="M${p.map(([x, y]) => `${(x * k).toFixed(1)} ${(y * k).toFixed(1)}`).join('L')}${p.length > 2 ? 'Z" fill="#fff"' : `" stroke="#fff" stroke-width="${6 * k}"`}/>`).join('');
  const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`)).extractChannel(3).raw().toBuffer(); for (let i = 0; i < m.length; i++) m[i] = m[i] > 127 ? 1 : 0; return new Uint8Array(m);
}

/**
 * Lays b over a: an image model moves or resizes what it was told to keep by a few pixels. Returns b in a's place and how far
 * it was (pixels, at the corners). skip: where they are known to differ.
 */
export function align(a, b, skip = null) {
  const { W, H } = a, s = Math.max(1, Math.round(W / 800)), w = W / s | 0, h = H / s | 0, cx = w / 2, cy = h / 2;
  const gray = ({ d }) => { const g = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const p = ((y * s + j) * W + x * s + i) * 4; v += 0.3 * d[p] + 0.6 * d[p + 1] + 0.1 * d[p + 2]; } g[y * w + x] = v / (s * s); } return g; };
  const solve = (M, v) => { const n = v.length, m = M.map((r, i) => [...r, v[i]]); for (let i = 0; i < n; i++) { let k = i; for (let j = i; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j; [m[i], m[k]] = [m[k], m[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let q = i; q <= n; q++) m[j][q] -= f * m[i][q]; } } return m.map((r, i) => r[n] / r[i]); };
  const A = gray(a), B = gray(b); let p = [1, 0, 0, 0, 1, 0];      // from the centre: x' = p0 x + p1 y + p2, y' = p3 x + p4 y + p5
  for (const [blur, tol] of [[9, 40], [4, 25], [2, 14], [1, 8]]) { const f = soften(A, w, h, blur), g = soften(B, w, h, blur);
    for (let turn = 0; turn < 20; turn++) { const M = Array.from({ length: 8 }, () => new Array(8).fill(0)), v = new Array(8).fill(0);
      for (let y = 6; y < h - 6; y += 3) for (let x = 6; x < w - 6; x += 3) { if (skip?.[y * s * W + x * s]) continue;
        const u = x - cx, t = y - cy, X = p[0] * u + p[1] * t + p[2] + cx, Y = p[3] * u + p[4] * t + p[5] + cy; if (X < 2 || Y < 2 || X > w - 3 || Y > h - 3) continue;
        const i = X | 0, j = Y | 0, q = X - i, r = Y - j, k = j * w + i, at = (o) => (g[k + o] * (1 - q) + g[k + o + 1] * q) * (1 - r) + (g[k + o + w] * (1 - q) + g[k + o + w + 1] * q) * r;
        const gx = (at(1) - at(-1)) / 2, gy = (at(w) - at(-w)) / 2; if (Math.abs(gx) + Math.abs(gy) < 0.15) continue;
        const e = f[y * w + x] - at(0), z = 1 / (1 + (e / tol) ** 2) ** 2, J = [gx * u, gx * t, gx, gy * u, gy * t, gy, 1, at(0) / 128]; for (let m = 0; m < 8; m++) { v[m] += z * J[m] * e; for (let n = 0; n < 8; n++) M[m][n] += z * J[m] * J[n]; } }
      for (let m = 0; m < 8; m++) M[m][m] = M[m][m] * 1.0001 + 1e-6; const d = solve(M, v); p = p.map((q, m) => q + d[m]); if (Math.max(...d.slice(0, 6).map((q, m) => Math.abs(q) * (m % 3 < 2 ? cx : 1))) < 0.02) break; } }
  const moved = Math.max(...[[-cx, -cy], [cx, -cy], [cx, cy], [-cx, cy]].map(([u, t]) => Math.hypot(p[0] * u + p[1] * t + p[2] - u, p[3] * u + p[4] * t + p[5] - t))) * s;
  if (moved < 0.5) return { picture: b, moved };
  const d = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x - W / 2, t = y - H / 2, X = clamp(p[0] * u + p[1] * t + p[2] * s + W / 2, 0, W - 1.001), Y = clamp(p[3] * u + p[4] * t + p[5] * s + H / 2, 0, H - 1.001), i = X | 0, j = Y | 0, q = X - i, r = Y - j, k = (j * W + i) * 4; for (let c = 0; c < 4; c++) d[(y * W + x) * 4 + c] = (b.d[k + c] * (1 - q) + b.d[k + 4 + c] * q) * (1 - r) + (b.d[k + W * 4 + c] * (1 - q) + b.d[k + W * 4 + 4 + c] * q) * r; }
  return { picture: { W, H, d }, moved };
}

/**
 * What a has and b, the same picture without some things, has not. where: the only place to look; fine: the part of it where
 * even a thread counts (a lamp's cable); whole: the part that is a thing anyway, even if it looks like what is behind;
 * crumb: what is smaller than this share of the biggest thing stays where it is; solid: furniture, whose side may be almost the
 * colour of the wall behind. Without it that side is taken for a change of light, as the shadow round a piece of food. Returns
 *   mask, alpha   the things
 *   color         their own colour, without what showed through their edges
 *   missed        boxes of what went away outside `where`, the biggest first
 *   below         b made good: a's own pixels wherever nothing was taken away. color over below is a again
 */
export function peel(a, b, { where = null, fine = null, whole = null, over = 26, k = 1, small = 90, crumb = 0, solid = false } = {}) {
  const { W, H } = a, n = W * H, r = Math.max(1, Math.round(k)), known = new Float32Array(n), gap = new Float32Array(n * 3), diff = new Float32Array(n); let shift = null, light = null, D, m;
  // what is left once b, seen in that tone, is darkened as much as it takes: 0 in a shadow
  const hues = (tone) => { const v = new Float32Array(n), q = [0, 0, 0]; for (let i = 0; i < n; i++) { let ab = 0, bb = 1; for (let c = 0; c < 3; c++) { q[c] = b.d[i * 4 + c] * tone[c]; ab += a.d[i * 4 + c] * q[c]; bb += q[c] ** 2; }
    for (let c = 0; c < 3; c++) v[i] = Math.max(v[i], Math.abs(a.d[i * 4 + c] - Math.min(1, ab / bb) * q[c])); } return soften(v, W, H, r, 1); }, hue = hues([1, 1, 1]);
  // food: another colour than what is behind it, or rough where that is smooth (a crust on a soup). What is only darker is its shadow
  const rough = ({ d }) => { const g = Float32Array.from({ length: n }, (_, i) => 0.3 * d[i * 4] + 0.6 * d[i * 4 + 1] + 0.1 * d[i * 4 + 2]), s = soften(g, W, H, 2 * r, 1); return soften(g.map((v, i) => Math.abs(v - s[i])), W, H, 2 * r, 1); }, A = rough(a), B = rough(b);
  const food = () => { const crust = grow(grow(Uint8Array.from(D, (v, i) => (v > over && A[i] > B[i] + 4 ? 1 : 0)), W, H, -3 * r), W, H, 3 * r); return Uint8Array.from(hue, (v, i) => ((v > over && D[i] > over) || crust[i] ? 1 : 0)); };
  for (const limit of [2 * over, over]) {     // the light of b may not be quite the same: it is measured where nothing changes
    for (let i = 0; i < n; i++) { let v = 0; for (let c = 0; c < 3; c++) v = Math.max(v, Math.abs(a.d[i * 4 + c] - b.d[i * 4 + c] - (shift ? shift[i * 3 + c] : 0))); diff[i] = v; }
    D = soften(diff, W, H, r, 1); m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = whole?.[i] || (D[i] > limit && (!where || !solid || where[i])) ? 1 : 0;
    if (solid) { const all = Uint8Array.from(D, (v, i) => (m[i] || (v > over && hue[i] > over && (!where || where[i])) ? 1 : 0)); for (const q of islands(all, W)) if (q.some((i) => m[i])) for (const i of q) m[i] = 1; }
    else if (limit === over) { light = shift; const plain = food(); for (let i = 0; i < n; i++) m[i] = whole?.[i] || plain[i]; }
    const near = grow(m, W, H, solid || limit === over ? 4 * r : 48 * r);
    for (let i = 0; i < n; i++) { known[i] = near[i] || a.d[i * 4 + 3] < 250 ? 0 : 1; for (let c = 0; c < 3; c++) gap[i * 3 + c] = known[i] ? clamp(a.d[i * 4 + c] - b.d[i * 4 + c], -60, 60) : 0; }
    shift = spread(gap, known, W, H, 3);
  }
  const missed = !solid || !where ? [] : islands(Uint8Array.from(D, (v, i) => (v > 2 * over && !where[i] ? 1 : 0)), W).filter((q) => q.length > small * k * k).sort((p, q) => q.length - p.length).map((q) => q.reduce(([x0, y0, x1, y1], i) => [Math.min(x0, i % W), Math.min(y0, i / W | 0), Math.max(x1, i % W + 1), Math.max(y1, (i / W | 0) + 1)], [W, H, 0, 0]));
  // what b drew again a little differently (a joint, a beam) is a thread, not a thing; a shine that both have is no hole
  const thick = Math.round(2.5 * k), open = grow(grow(m, W, H, -thick), W, H, 2 * thick), area = small * k * k;
  if (solid) { const slim = Uint8Array.from(D, (v, i) => ((m[i] && open[i]) || (v > 0.6 * over && A[i] > B[i] + 3 && (!where || where[i])) ? 1 : 0)); for (const q of islands(slim, W)) if (q.some((i) => m[i] && open[i])) for (const i of q) open[i] = m[i] = 1; }      // the thin leg of a chair is the chair's
  for (let i = 0; i < n; i++) if (!open[i] && !fine?.[i] && !whole?.[i]) m[i] = 0;
  m = grow(grow(m, W, H, thick), W, H, -thick); if (where) for (let i = 0; i < n; i++) if (!where[i]) m[i] = 0;
  const lands = islands(m, W), least = Math.max(area, crumb * lands.reduce((v, q) => Math.max(v, q.length), 0)); for (const q of lands) if (q.length < least && !fine?.[q[0]]) for (const i of q) m[i] = 0;
  // through a gap one sees the same wall, or its shadow: an enclosed hole of another hue is a part of the thing, however little it differs.
  // b may come back warmer or cooler as a whole: that is measured where nothing was taken away
  // shortcut: one tone for the whole photo. If one side comes back much warmer, cooler or darker than the other, good gaps are filled: then, measure it around each thing
  const tone = (c) => { const v = []; for (let i = 0; i < n; i += 5) if (!where[i]) v.push((a.d[i * 4 + c] + 1) / (b.d[i * 4 + c] + 1)); return Float32Array.from(v).sort()[v.length >> 1] ?? 1; }, own = solid && where && hues([0, 1, 2].map(tone));
  const lost = (q) => own && q.every((i) => where[i]) && q.reduce((s, i) => s + (own[i] > over / 2), 0) > q.length / 2;
  for (const q of islands(m.map((v) => 1 - v), W)) if (q.length < 3 * area || lost(q)) for (const i of q) m[i] = 1;
  if (!solid) for (let i = 0; i < n; i++) { let v = 0; for (let c = 0; c < 3; c++) v = Math.max(v, Math.abs(a.d[i * 4 + c] - b.d[i * 4 + c] - shift[i * 3 + c])); diff[i] = v; }
  const inner = grow(m, W, H, -2 * r), outer = grow(m, W, H, 2 * r), alpha = new Float32Array(n), below = Buffer.from(a.d), color = Buffer.from(a.d), R = 3 * r;
  const top = new Float32Array(n), row = new Float32Array(n);      // the strongest difference near each pixel: that of the thing itself
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = Math.max(0, x - R); j <= Math.min(W - 1, x + R); j++) v = Math.max(v, diff[y * W + j]); row[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!outer[i] || inner[i]) continue; let v = 0; for (let j = Math.max(0, y - R); j <= Math.min(H - 1, y + R); j++) v = Math.max(v, row[j * W + x]); top[i] = v; }
  // in a room, what the cut leaves behind inside an outline must not stay painted on the floor: there the empty picture is seen
  // on a plate, a shadow goes away with what cast it
  let bare = solid && where ? soften(grow(where, W, H, -4 * r), W, H, 2 * r) : null; if (solid) light = bare ? soften3(shift, W, H, 12 * r) : shift;
  else { const close = soften(grow(m, W, H, 48 * r), W, H, 16 * r), off = soften(Float32Array.from({ length: n }, (_, i) => Math.max(...[0, 1, 2].map((c) => Math.abs(b.d[i * 4 + c] + light[i * 3 + c] - a.d[i * 4 + c])))), W, H, 3 * r); bare = off.map((v, i) => close[i] * step(2, 8, v)); }
  for (let i = 0; i < n; i++) {
    alpha[i] = inner[i] ? 1 : outer[i] && (!where || where[i]) ? step(0.1, 0.85, diff[i] / (top[i] + 1)) : 0;
    const under = Math.max(Math.min(1, 4 * alpha[i]), bare?.[i] ?? 0); if (!under) continue;
    for (let c = 0; c < 3; c++) below[i * 4 + c] = clamp(Math.round(a.d[i * 4 + c] * (1 - under) + (b.d[i * 4 + c] + light[i * 3 + c]) * under), 0, 255);
    if (alpha[i]) for (let c = 0; c < 3; c++) color[i * 4 + c] = clamp(Math.round((a.d[i * 4 + c] - (1 - alpha[i]) * below[i * 4 + c]) / alpha[i]), 0, 255);
  }
  return { mask: m, missed, alpha, color: { W, H, d: color }, below: { W, H, d: below } };
}

/** Cut-outs { color, alpha, box: [x0, y0, x1, y1] } packed in one picture; each one gets its place in it: u, v. */
export function pack(pieces, width, pad = 3) {
  const order = pieces.map((p) => ({ p, w: p.box[2] - p.box[0], h: p.box[3] - p.box[1] })).sort((a, b) => b.h - a.h); let x = pad, y = pad, row = 0;
  width = Math.max(width, ...order.map((o) => o.w + 2 * pad)); for (const o of order) { if (x + o.w + pad > width) { x = pad; y += row + pad; row = 0; } o.p.u = x; o.p.v = y; x += o.w + pad; row = Math.max(row, o.h); }
  const H = y + row + pad, d = Buffer.alloc(width * H * 4);
  for (const { p, w, h } of order) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = (p.box[1] + j) * p.color.W + p.box[0] + i, t = ((p.v + j) * width + p.u + i) * 4; for (let c = 0; c < 3; c++) d[t + c] = p.color.d[s * 4 + c]; d[t + 3] = clamp(p.alpha[s]) * 255; }
  return { W: width, H, d };
}
