// The assembly of a photo journey (route I, references/photo-journey.md): an item (a dish, a product seen from above) that puts
// itself together in front of the visitor, drawn on a canvas with parts cut out of its own photo (scripts/photo-journey/items.mjs).
// It is seen from above: what falls starts nearer the camera, so it is bigger and further from the centre, and it meets its
// shadow when it lands. The last frames dissolve into the photo itself.
// Copy this file as it is; what changes from one item to another is `item`. Working example: fixtures/photo-check.mjs.
//
// stage.items: [{ image: '/journey/items/soup.webp', assemble: () => buildAssembly(item, '/journey/items'), … }]
//
// item = {
//   id,                          pictures, all 1024 x 1024 but the second one: <id>.webp (finished, see-through background),
//                                <id>-pieces.webp (the pieces, packed), <id>-empty.webp, and <id>-sauce.webp if spoon or ladle
//   at: [[x, y, w, h, u, v], …], where each piece goes in the photo and is in <id>-pieces.webp, in the order they land.
//                                Two more numbers, angle and size, for a piece drawn with another one's picture
//   seconds: 1.6,                the whole of it: 1.5 to 1.75, never over 2
//   drop: (i, n) => [start, fall, turn],   when piece i of n is let go and how long it falls (seconds), and how much it turns
//                                on the way (radians). By default, one after another, once the sauce is under them
//   spoon: [[x, y], …],          a sauce under the food: it appears along the way of the spoon
//   ladle: [x, y], edge: [[x, y], …],      or a stew: one ladleful falls here and spreads to its edge
//   lines: [[width, [[x, y], …]], …], pour: [[start, seconds], …],         sauces on top: the way each one is poured
// }
const N = 1024, C = N / 2, VIEW = 1.5;     // px of the photo, its centre, and how much room the canvas has around it
const LIFT = 0.36, HOP = 0.012;            // heights, in distances from the camera to the plate
const SOFT = 10, PAD = 3, BLEND = 0.18;    // shadows are drawn this many times smaller; seconds of the last dissolve
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const chance = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // 0..1, always the same for a piece
const bitmap = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
// decoded away from the main thread, and kept: an <img> may be decoded again when it is drawn, just as the item lands
const picture = async (url) => { try { return await createImageBitmap(await (await fetch(url)).blob()); } catch { const i = new Image(); i.src = url; await i.decode(); return i; } };

/** A smooth line through the points, from the second to the last but one. */
const smooth = (p) => p.slice(1, -2).flatMap((b, i) => { const [a, , c, d] = p.slice(i, i + 4); return Array.from({ length: 10 }, (_, k) => { const t = k / 10; return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)); }); });
/** The way of a spoon, each point with the direction across it. */
const across = (way) => smooth(way).map(([x, y], i, p) => { const [u, v] = p[Math.max(0, i - 1)], [m, n] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(m - u, n - v); return [x, y, (v - n) / l, (m - u) / l]; });
/** One after another, all of them down 0.45 s before the end, each one with its own turn. */
const inTurn = (seconds, from) => (i, n) => [from + i * Math.min(0.12, (seconds - 0.75 - from) / Math.max(1, n - 1)), 0.3, (chance(i) - 0.5) * 0.8];

const height = (s, T) => { if (s < T) return LIFT * (1 - (s / T) ** 2); const b = (s - T) / (2 * T * Math.sqrt(HOP / LIFT)); return b < 1 ? 4 * HOP * b * (1 - b) : 0; };

/** g: 0 = empty plate, 1 = the finished item: nothing is drawn, its photo is on the page.
 * @param {any} item one of items.js @param {string} base its folder */
export function buildAssembly({ id, at, seconds = 1.6, spoon, ladle, drop = inTurn(seconds, spoon || ladle ? 0.45 : 0), edge, lines = [], pour: pours = [] }, base) {
  const way = spoon && across(spoon), [bx, by] = ladle ?? [], el = document.createElement('canvas'), ctx = el.getContext('2d');
  const ways = lines.map(([width, p]) => { const q = smooth([p[0], ...p, p.at(-1), p.at(-1)]), path = new Path2D(); q.forEach(([x, y]) => path.lineTo(x, y)); return { width, path, length: q.reduce((s, [x, y], i) => s + Math.hypot(x - q[Math.max(0, i - 1)][0], y - q[Math.max(0, i - 1)][1]), 0) }; });
  let img = null, shade = null, sheet = null, size = 0, turn = 0;

  function shadows() {                     // the silhouettes in a row, small and black
    const cells = []; let x = 0; for (const [, , w, h] of at) { cells.push([x, w / SOFT + 2 * PAD, h / SOFT + 2 * PAD]); x += Math.ceil(w / SOFT) + 2 * PAD; }
    const c = bitmap(x, Math.max(...cells.map((q) => q[2]))), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    at.forEach(([, , w, h, u, v], i) => g.drawImage(img.pieces, u, v, w, h, cells[i][0] + PAD, PAD, w / SOFT, h / SOFT));
    g.globalCompositeOperation = 'source-in'; g.fillRect(0, 0, c.width, c.height);
    return { c, cells };
  }
  function through(picture, line) {         // the picture, only where `line` draws
    sheet ??= { mask: bitmap(N / 4, N / 4), full: bitmap(size / VIEW, size / VIEW) };
    const m = sheet.mask.getContext('2d'), f = sheet.full.getContext('2d'), W = sheet.full.width;
    m.setTransform(0.25, 0, 0, 0.25, 0, 0); m.clearRect(0, 0, N, N); m.lineCap = m.lineJoin = 'round'; line(m);
    f.globalCompositeOperation = 'copy'; f.drawImage(sheet.mask, 0, 0, W, W); f.globalCompositeOperation = 'source-in'; f.drawImage(picture, 0, 0, W, W);
    ctx.drawImage(sheet.full, 0, 0, N, N);
  }
  function spread(t) {                     // the sauce appears under the spoon, which leaves a ragged edge
    const n = ease(t / 0.52) * (way.length + 10); if (n <= 1) return;
    if (n >= way.length + 10) { ctx.drawImage(img.sauce, 0, 0, N, N); return; }
    through(img.sauce, (m) => { for (let k = -5; k <= 5; k++) { m.lineWidth = 20 + 24 * chance(k + 20); m.beginPath(); for (const [x, y, u, v] of way.slice(0, Math.max(0, n - 10 * chance(k)))) m.lineTo(x + 22 * k * u, y + 22 * k * v); m.stroke(); } });
  }
  function trace(t) {                      // what goes on top at the end follows the way it was poured: the photo shows along it
    if (ways.length && t > Math.min(...pours.map((p) => p[0]))) through(img.photo, (m) => ways.forEach(({ width, path, length }, i) => { const p = clamp((t - pours[i][0]) / pours[i][1]); if (!p) return; m.lineWidth = width; m.setLineDash([length * p, length]); m.stroke(path); }));
  }
  function pour(t) {                       // the stew falls in as one ladleful, then fills the bowl up, still turning
    if (t <= 0) return;
    const T = 0.22, H = t < T ? LIFT * (1 - (t / T) ** 2) : 0, p = 1 - (1 - clamp((t - T) / 0.65)) ** 3, z = 1 / (1 - H), R = (0.42 + 0.59 * p) * z, k = (0.82 + 0.18 * p) * z;
    const line = (dx, dy, more) => {        // its edge, rounded: from the middle of each side to the next one
      const q = edge.map(([x, y], i) => { const a = i / edge.length * 2 * Math.PI, r = R * (1 + 0.09 * (1 - p) * (Math.sin(3 * a + 7 * t) + 0.6 * Math.sin(5 * a - 9 * t))) + more; return [bx + dx + (x - bx) * r, by + dy + (y - by) * r]; });
      ctx.beginPath(); q.forEach(([x, y], i) => { const [u, v] = q[(i + 1) % q.length]; ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); }); ctx.closePath();
    };
    ctx.save(); ctx.globalAlpha = clamp(t / 0.06); ctx.fillStyle = `rgb(70 40 20 / ${0.04 * (1 - p)})`;
    for (let m = 9; m > 0; m--) { line(140 * H, 10 + 460 * H, 0.01 * m * (1 + 4 * H)); ctx.fill(); }
    line(0, 0, 0); ctx.clip(); ctx.translate(bx, by); ctx.rotate(-0.5 * (1 - p)); ctx.scale(k, k); ctx.drawImage(img.sauce, -bx, -by, N, N); ctx.restore();
  }
  function piece([x, y, w, h, u, v, lie = 0, size = 1], i, t) {
    const [from, T, turn] = drop(i, at.length), s = t - from; if (s <= 0) return;
    const H = height(s, T), z = 1 / (1 - H), cx = x + w / 2, cy = y + h / 2, seen = clamp(s / (T * 0.25)), a = lie + turn * H / LIFT, m = Math.abs(size), [sx, sw, sh] = shade.cells[i];
    ctx.save(); ctx.globalAlpha = seen * 0.4 * (1 - 1.8 * H); ctx.translate(cx + 2 + 140 * H, cy + 7 + 460 * H); ctx.rotate(a);
    ctx.scale(SOFT * (1 + H) * size, SOFT * (1 + H) * m); ctx.drawImage(shade.c, sx, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); ctx.restore();
    ctx.save(); ctx.globalAlpha = seen; ctx.translate(C + (cx - C) * z, C + (cy - C) * z); ctx.rotate(a); ctx.scale(z * size, z * m);
    ctx.drawImage(img.pieces, u, v, w, h, -w / 2, -h / 2, w, h); ctx.restore();
  }
  function draw(g) {
    const t = g * seconds, k = size / (N * VIEW), last = ease((t - seconds + BLEND) / BLEND);
    if (el.width !== size) { el.width = el.height = size; sheet = null; ctx.imageSmoothingQuality = 'high'; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, size, size); ctx.setTransform(k, 0, 0, k, size / 2 - C * k, size / 2 - C * k);
    ctx.drawImage(img.empty, 0, 0, N, N);
    if (way) spread(t); else if (ladle) pour(t);
    at.forEach((p, i) => piece(p, i, t));
    trace(t);
    if (last > 0) { ctx.globalAlpha = last; ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(-N, -N, 3 * N, 3 * N); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img.photo, 0, 0, N, N); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  }
  return {
    el, seconds, alone: true,
    get ready() { return !!img && size > 0; },
    async load() {
      const mine = ++turn, names = ['empty', 'pieces', ...(way || ladle ? ['sauce'] : [])].map((n) => [n, `${id}-${n}`]);
      const all = await Promise.all([['photo', id], ...names].map(async ([n, file]) => [n, await picture(`${base}/${file}.webp`)]));
      if (mine !== turn) { all.forEach(([, p]) => p.close?.()); return; }      // freed meanwhile
      img = Object.fromEntries(all); shade = shadows();
    },
    free() { turn++; if (img) Object.values(img).forEach((p) => p.close?.()); img = shade = null; },
    layout(w, h) {                         // w x h: the box where the photo is shown, whole and centred
      const s = Math.min(w, h) * VIEW; size = Math.round(Math.min(N * VIEW, s * Math.min(window.devicePixelRatio || 1, 2)));
      Object.assign(el.style, { position: 'absolute', width: s + 'px', height: s + 'px', left: (w - s) / 2 + 'px', top: (h - s) / 2 + 'px' });
    },
    draw(g) { if (g < 1) draw(g); else { el.width = el.height = 0; sheet = null; } },   // whole: the photo takes over, and the canvas gives its memory back
  };
}
