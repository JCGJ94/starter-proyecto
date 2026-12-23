// node walk.mjs <walk.json>: the walk of a photo journey (references/photo-journey.md): from the photos and the same photos
// emptied step by step, the layers, where each one stands and the way of the camera. Writes, in the folder `to`:
//   room, cut, board, street, street-cut (.webp, and -m.webp for phones)   the textures of assets/photo-walk.js
//   scene.js                                                              what buildWalk takes as `scene`
//   still-1, still-2, stage (.webp, -m.webp)                              the posters, and the table the walk ends on
// walk.json, every measure in pixels of the photo at 1536 wide (look.mjs grid shows them):
// { "to": "public/journey/walk",
//   "inside": {
//     "steps": ["inside.jpg", "inside-1.png", …, "inside-empty.png"],   the photo, then without the nearest things, … then empty
//     "vp": [x, y],            where the lines that go away meet: the height of the eyes
//     "back": [[x, y], …],     the back wall (or the foot of a bar in front of it): from its corner with the floor on the left, up, over the roof, down to the one on the right
//     "things": [{ "name", "at": [shapes], "touch": [x, y] or [[x, y], …], "step": 0 }],
//     "table": { "top": [far left, far right, near right, near left], "foot": y, "legs": [shapes], "picture": "table.png" } },   legs: exact, the
//                              ones at the back too. Without them (a cloth, one foot) all that is under the near edge goes with the table
//   "street": { "steps": ["street.jpg", "street-empty.png"], "vp": [x, y], "door": [x0, y0, x1, y1], "things": […] } }   (optional)
// The inside photo is taken from the door, with no door frame in it (crop it off). The street photo faces the front squarely.
// shape: a box [x0, y0, x1, y1] or an outline [[x, y], …], drawn with some room around the thing. Things go from the farthest to the
//   nearest: where two cross, the pixels go to the nearer one, whose outline must follow its edge there. A thing can also have "thread"
//   (a line [[x, y], [x, y]] along each cable) and "whole" (exact outlines of what has the colour of what is behind it).
// touch: where it meets the floor, a wall or the roof, which tells how far it is; several points, from left to right, for
//   something that goes away (a row of tables). "z" instead, if that cannot be seen. step: the picture that shows it whole.
import fs from 'node:fs';
import path from 'node:path';
import { align, clamp, drawn, grow, image, pack, peel, read, sharp, sizeOf, written } from './pixels.mjs';

if (!process.argv[2]) { console.error('usage: node walk.mjs <walk.json>'); process.exit(2); }
const file = path.resolve(process.argv[2]), spec = written(file), here = (f) => path.resolve(path.dirname(file), f), UNIT = 1536;
const to = here(spec.to), { inside, street } = spec, round = (x, n = 2) => +x.toFixed(n), stop = (m) => { console.error('✗ ' + m); process.exit(1); };
fs.mkdirSync(to, { recursive: true });

/** The pictures of a place taken apart: the empty one, and each thing with its own pixels. */
async function apart({ steps, things = [] }) {
  const [w, h] = await sizeOf(here(steps[0])), k = clamp(w / UNIT, 1, 5 / 3), W = Math.round(UNIT * k), H = Math.round(W * h / w), size = { W, H, k, w: UNIT, h: H / k }; let now = await read(here(steps[0]), W, H); const photo = now;
  for (const t of things) t.shapes = [...(t.at ?? []), ...(t.thread ?? []), ...(t.whole ?? [])];
  for (let s = 0; s < steps.length - 1; s++) {
    const mine = things.filter((t) => (t.step ?? 0) === s); if (!mine.length) stop(`nothing is said to leave between ${steps[s]} and ${steps[s + 1]}`);
    const of = (list) => drawn(list, W, H, k), slack = Math.round(8 * k), where = grow(await of(mine.flatMap((t) => t.shapes)), W, H, slack),      // nobody draws an outline to the pixel
      { picture, moved } = align(now, await read(here(steps[s + 1]), W, H), where);
    console.log(`${steps[s + 1]}: ${round(moved / k, 1)} px out of place${moved > 0.5 ? ', put back' : ''}`); if (moved > 0.05 * W) stop('that is another view: ask for the picture again');
    const p = peel(now, picture, { where, fine: await of(mine.flatMap((t) => t.thread ?? [])), whole: await of(mine.flatMap((t) => t.whole ?? [])), solid: true, k });
    for (const [x0, y0, x1, y1] of p.missed.slice(0, 6)) console.log(`  ! something else went away at [${[x0, y0, x1, y1].map((v) => Math.round(v / k))}]: it is outside every outline. Widen the nearest one, or add a thing`);
    // the table, seen from the front: under its near edge a board, and under the board, between its legs, whatever is behind
    const { top: [, , pr, pl], foot, legs = [] } = things.find((t) => t.top) ?? { top: [], foot: 0 }, edge = (x) => pl[1] + (x - pl[0]) * (pr[1] - pl[1]) / (pr[0] - pl[0]), front = legs.filter((b) => b[3] > foot - 12).sort((a, b) => a[0] - b[0]);
    const ends = !pl ? [] : Array.from({ length: 60 }, (_, i) => { const x = pl[0] + (0.2 + i / 100) * (pr[0] - pl[0]); let y = Math.round((edge(x) + 6) * k); while (y < H && p.mask[y * W + Math.round(x * k)]) y++; return y; }).sort((a, b) => a - b), board = (ends[30] ?? 0) + 1, open = front.length > 1 && board < 0.4 * pl[1] * k + 0.6 * foot * k ? [front[0][2] + 8, front.at(-1)[0] - 8] : [0, 0];
    // where two outlines cross, a pixel goes to the last one of the list: the nearer thing, which hides the other. Just outside, to the one beside it
    const areas = await Promise.all(mine.map(async (t) => { const m = await of(t.shapes);
      if (t.top) for (let i = 0; i < W * H; i++) { const x = (i % W) / k, y = i / W | 0; if (y < edge(x) * k - 2 || (y > board && x > open[0] && x < open[1])) m[i] = 0; }
      if (t.under) for (let i = 0; i < W * board; i++) m[i] = 0;
      return { t, m, n: m.reduce((a, b) => a + b, 0) }; })), owner = new Int16Array(W * H).fill(-1);
    areas.forEach(({ m }, j) => { const g = grow(m, W, H, slack); for (let i = 0; i < W * H; i++) if (g[i]) owner[i] = j; }); const beside = Int16Array.from(owner); owner.fill(-1);
    areas.forEach(({ t, m }, j) => { const both = new Map(); for (let i = 0; i < W * H; i++) if (m[i]) { if (owner[i] >= 0 && p.alpha[i] > 0.5) both.set(owner[i], (both.get(owner[i]) ?? 0) + 1); owner[i] = j; }
      if (!t.own) for (const [o, n] of both) if (n > 100 * k * k) console.log(`  ! ${areas[o].t.name} and ${t.name} cross: ${n} px go to ${t.name}. If some are not its own, draw its outline along its edge there`); });
    for (let i = 0; i < W * H; i++) if (owner[i] < 0) owner[i] = beside[i];
    areas.forEach(({ t, m, n }, j) => { const alpha = new Float32Array(W * H), all = !t.at && grow(m, W, H, 2);      // with nothing but its exact outline, it is cut along it, whatever lies behind
      let x0 = W, y0 = H, x1 = 0, y1 = 0, seen = 0; for (let i = 0; i < W * H; i++) { const gone = owner[i] === j ? p.alpha[i] : 0, a = all ? all[i] : gone; seen += gone; if (a < 0.02) continue; const x = i % W, y = i / W | 0; alpha[i] = a; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
      console.log(`  ${t.name}: ${Math.round(100 * seen / n)}% of its outline`); if (seen < 0.02 * n) stop(`${t.name}: ${steps[s]} and ${steps[s + 1]} look the same there. Is it still in the second one, or are its shapes wrong? If it has the colour of what is behind it, outline it in "whole"`); Object.assign(t, { alpha, color: all ? now : p.color, box: [x0, y0, x1, y1] }); });
    now = p.below;
  }
  return { ...size, photo, empty: now, things };
}
const saves = [], write = (img, n, q = 84) => saves.push(img.webp({ quality: q, alphaQuality: 92, effort: 5 }).toFile(path.join(to, n + '.webp')));
/** A picture as it is, and at 1536 wide for phones (-m). */
const save = (pic, name, k, q) => { write(image(pic), name, q); write(image(pic).resize(Math.round(pic.W * Math.min(1, 1 / k))), name + '-m', q); };
/** All the things of a place in one picture; each one gets `part`: its box in the photo and its place in the picture. */
const atlas = (place, name) => { const a = pack(place.things, place.W); for (const t of place.things) { const [x0, y0, x1, y1] = t.box; t.part = [x0 / place.k, y0 / place.k, (x1 - x0) / place.k, (y1 - y0) / place.k].map((v) => round(v)).concat([t.u / a.W, t.v / a.H, (x1 - x0) / a.W, (y1 - y0) / a.H].map((v) => round(v, 5))); } save(a, name, place.k); };

// ---- the room: everything comes from the vanishing point and the back wall. Z = 1 is the door: the nearest floor in the photo ----
const { table } = inside, [VX, VY] = inside.vp, [fl, fr, nr, nl] = table.top, front = Math.max(nl[1], nr[1]);
// The table from its measures: its top, what is seen of it from the front, and each leg at the back, at its own distance.
const step = table.step, own = true, legs = (table.legs ?? []).map((s) => ({ s, b: typeof s[0] === 'number' ? s : [Math.min, Math.max].flatMap((f) => [0, 1].map((c) => f(...s.map((p) => p[c])))) })), back = legs.filter(({ b }) => b[3] < table.foot - 12);
inside.things = [...inside.things ?? [], { name: 'table', own, at: table.at ?? [[nl[0] - 12, Math.min(nl[1], nr[1]), nr[0] + 12, table.foot + 10]], whole: legs.filter((l) => !back.includes(l)).map((l) => l.s), step, top: table.top, foot: table.foot, legs: legs.map((l) => l.b) },
  ...back.map(({ s, b }, i) => ({ name: `back leg ${i + 1}`, own, at: [[b[0] - 10, b[1], b[2] + 10, b[3] + 8]], whole: [s], under: true, touch: [(b[0] + b[2]) / 2, b[3]], step })), { name: 'table top', own, whole: [table.top], step }];
const room = await apart(inside), door = street?.door, eye = door && door[3] - street.vp[1];
const FLOOR = room.h - VY, S = street ? FLOOR / eye : 1;
const BACK = FLOOR / (inside.back[0][1] - VY), wall = inside.back.map(([x, y]) => [(x - VX) * BACK, (y - VY) * BACK]);
/** How far the empty room is where the photo shows it at x, y. */
const depth = ([x, y]) => { const dx = x - VX, dy = y - VY; let z = BACK; wall.forEach(([ax, ay], i) => { const [bx, by] = wall[(i + 1) % wall.length], ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) return; const t = (ax * ey - ay * ex) / det, s = (ax * dy - ay * dx) / det; if (t > 0 && s > -0.001 && s < 1.001) z = Math.min(z, t); }); return z; };
const Zn = FLOOR / (table.foot - VY), TOP = (front - VY) * Zn, far = (p) => TOP / (p[1] - VY), space = [fl, fr, nr, nl].map((p) => [(p[0] - VX) * far(p), far(p)]);
const wide = (space[1][0] - space[0][0] + space[2][0] - space[3][0]) / 2, [pw, ph] = await sizeOf(here(table.picture)), F = wide * ph / pw / ((space[0][1] + space[1][1] - space[2][1] - space[3][1]) / 2), deep = wide * ph / pw;
if (!(F > 0.55 * UNIT && F < 2.6 * UNIT)) stop(`the table does not fit: from above it would be ${round(pw / ph)} times as wide as deep. Check its corners, its foot, vp and the shape of ${table.picture}`);
for (const t of room.things) if (t.under) t.z = Math.min(depth(t.touch), 0.995 * Math.min(space[0][1], space[1][1]));      // under the top, never behind it
const X = (space[0][0] + space[1][0] + space[2][0] + space[3][0]) / 4, Z = (space[0][1] + space[2][1]) / 2, half = wide / 2, reach = deep / F / 2;

// ---- the street, in the same units: its door is as wide as the room's, or as high as the eyes say ----
const lines = [], num = (v) => JSON.stringify(v, (_, x) => (typeof x === 'number' ? round(x, Math.abs(x) < 10 ? 4 : 2) : x)).replace(/,/g, ', ');
const thing = (t, z, px = (x) => x, py = (y) => y) => { const [x, y, w, h, ...uv] = t.part, box = [px(x), py(y), px(x + w) - px(x), py(y + h) - py(y), ...uv], touch = t.z ? [] : typeof t.touch[0] === 'number' ? [t.touch] : t.touch, Zs = touch.map((p) => [px(p[0]), z(p)]);
  t.far = t.z ?? Zs.reduce((s, q) => s + q[1], 0) / Zs.length; return `${Zs.length > 1 ? `strips(${num(box)}, ${num(box[1])}, ${num(box[1] + box[3])}, ${num([box[0], Zs[0][1]])}, ${Zs.filter(([v]) => v > box[0] && v < box[0] + box[2]).map(num).concat(num([box[0] + box[2], Zs.at(-1)[1]])).join(', ')})` : `flat(${num(box)}, ${num(t.far)})`};   // ${t.name}`; };
const sorted = (things, ...how) => things.map((t) => [thing(t, ...how), t.far]).sort((a, b) => b[1] - a[1]).map((r) => r[0]);
const nearest = street ? 0.9 : 0.98 * Math.min(1, ...[[0, 0], [UNIT, 0], [0, room.h], [UNIT, room.h], [0, VY], [UNIT, VY], [VX, 0]].map(depth));
atlas(room, 'cut'); save(room.empty, 'room', room.k); for (const n of street ? ['still-2'] : ['still-1', 'still-2']) save(room.photo, n, room.k, 80);
const top = room.things.at(-1), body = room.things.find((t) => t.top), others = room.things.filter((t) => t !== top && t !== body);
lines.push(`layer('room', { goesOn: true }); room(${num([0, 0, UNIT, room.h])}, ${num(inside.back)}, ${num(nearest)}, ${num(BACK)});`, `layer('cut');`, ...sorted(others, depth), thing({ ...body, z: Zn }),
  `layer('cut', { alpha: (v) => 1 - smooth((v.pitch - 0.3) / 0.15) }); piece(${num(top.part)}, ${[fl, fr, nr, nl].map((p) => num([...p, far(p)])).join(', ')});   // table top`,
  `layer('board', { alpha: (v) => smooth((v.pitch - 0.1) / 0.3) });   // the same, sharp from above: it takes its place`,
  `quad(${num([[X - half, Z + reach], [X + half, Z + reach], [X + half, Z - reach], [X - half, Z - reach]].map(([x, z]) => [x, TOP, z * F]))}, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]);`);
let open = { w: UNIT, h: room.h, vp: [VX, VY] }, start = 0;
if (street) {
  const [x0, , x1, y1] = door, mid = (x0 + x1) / 2, px = (x) => VX + (x - mid) * S, py = (y) => VY + FLOOR + (y - y1) * S, z = ([, y]) => FLOOR / (py(y) - VY);
  street.things = [...street.things ?? [], { name: 'door', whole: [door], step: street.steps.length - 1, z: 1 }];
  // what the door shows in the photo goes away as the camera comes near: behind it is the room. The two never match (the photo is taken from
  // farther away): if that inside is dark, it lights up little by little; if it is seen well, it changes at once, or everything is seen twice
  const last = street.steps.at(-1); street.steps.push(last); const out = await apart(street), leaf = out.things.at(-1), hole = grow(await drawn([door], out.W, out.H, out.k), out.W, out.H, -1), wall = { W: out.W, H: out.H, d: Buffer.from(out.empty.d) }; leaf.color = out.empty;
  for (let i = 0; i < out.W * out.H; i++) if (hole[i]) wall.d[i * 4 + 3] = 0; atlas(out, 'street-cut'); save(wall, 'street', out.k); save(out.photo, 'still-1', out.k, 80);
  const bright = (pic, [a, b, c, e], k) => { let t = 0, n = 0; for (let y = Math.max(0, Math.round(b * k)); y < Math.min(pic.H, e * k); y += 2) for (let x = Math.max(0, Math.round(a * k)); x < Math.min(pic.W, c * k); x += 2) { const i = (y * pic.W + x) * 4; t += pic.d[i] + pic.d[i + 1] + pic.d[i + 2]; n += 3; } return t / n; };
  const dark = bright(out.photo, door, out.k) < 0.6 * bright(room.photo, [0, 0, UNIT, room.h], room.k), seen = out.h * 390 / 844; console.log(`the inside is ${dark ? 'dark' : 'seen well'} from the street`);
  if (x1 - x0 > 0.8 * seen) console.log(`  ! on a phone only ${Math.round(seen)} px of the street are seen, and the door is ${Math.round(x1 - x0)}: there the walk starts at the door. A photo from farther away would show the house too`);
  start = px(street.vp[0]) - VX; const whole = num([px(0), py(0), UNIT * S, out.h * S]), until = `until: 0.985${Math.abs(start) > 0.5 ? `, from: ${num(start)}` : ''}`, near = out.things.slice(0, -1);
  lines.push(`layer('street-cut', { ${until}, alpha: (v, u) => 1 - smooth(${dark ? '(u - 0.3) / 1.2' : '(u - 0.05) / 0.4'}) });`, thing(leaf, z, px, py), `layer('street', { ${until} });`,
    `piece(${whole}, ${[[0, 0], [UNIT, 0], [UNIT, y1], [0, y1]].map(([x, y]) => num([px(x), py(y), 1])).join(', ')});   // the front of the house`,
    `piece(${whole}, ${[[0, y1], [UNIT, y1], [UNIT, out.h], [0, out.h]].map(([x, y]) => num([px(x), py(y), z([x, y])])).join(', ')});   // the ground`);
  if (near.length) lines.push(`layer('street-cut', { ${until} });`, ...sorted(near, z, px, py));
  open = { w: UNIT * S, h: out.h * S, vp: [street.vp[0] * S, street.vp[1] * S] };
}

// ---- the camera: straight in at the height of the eyes, then up and over the table. Never wider than what the photo shows ----
const END = TOP - 0.96 * FLOOR, D = Z * F, near = Math.min(1, 0.75 * D / (1.65 * FLOOR)), late = [[6, 1.65, 0.08, 0, 0.18, 0], [7, 1.4, 0.2, 0.09, 0.42, 0.3], [8, 1.075, 0.4, 0.27, 0.77, 0.75], [9, 0.61, 0.72, 0.64, 1, 1]].map(([u, d, y, x, look, low]) => ({ u, z: Z - d * near * FLOOR / F, y: y * END, x: x * X, look, low }));
const lens = (z) => Math.min(1.12, 0.985 * BACK / (BACK - z)), mix = (a, b, t) => a ** (1 - t) * b ** t, eyes = VY / room.h, first = open.vp[1] / open.h, keys = [[0, 0, 0, round(start), 0]];
for (const [u, z, t, low] of [[2, 0.32, 0.42, 0.6], [4, 0.68, 0.86, 1]]) { const c = z * late[0].z; keys.push([u, c, 0, start * (u === 2 ? 0.4 : 0), 0, mix(open.w, UNIT * lens(c), street ? t : 1), mix(open.h, room.h * lens(c), street ? t : 1), first + (eyes - first) * low]); }
for (const { u, z, y, x, look, low } of late) keys.push([u, z, y, x, look * Math.atan2(TOP - y, (Z - z) * F) * 180 / Math.PI, UNIT * lens(z), room.h * lens(z), eyes + (0.5 - eyes) * low]);
keys.push([10, Z, END, X, 90]);
const w = 0.92 * Math.min(wide, deep * 16 / 9), h = 0.92 * Math.min(deep, wide * 16 / 9), close = { y: TOP, wide: [w, w * 9 / 16], tall: [h * 9 / 16, h] };

// ---- the table from above, and the same crop of it as the last view: the walk hands over without a jump ----
const board = await sharp(here(table.picture)).rotate().ensureAlpha().raw().toBuffer(), full = { W: pw, H: ph, d: board }, crop = ([cw, chh], n, max) => { const a = Math.round(cw / wide * pw), b = Math.round(chh / deep * ph); write(image(full).extract({ left: (pw - a) >> 1, top: (ph - b) >> 1, width: a, height: b }).resize({ width: Math.min(a, max) }), n, 86); };
for (const [n, max] of [['board', 2048], ['board-m', 1600]]) write(image(full).resize({ width: Math.min(pw, max) }), n, 86);
crop(close.wide, 'stage', 2560); crop(close.tall, 'stage-m', 1440); await Promise.all(saves);

fs.writeFileSync(path.join(to, 'scene.js'), `// Written by walk.mjs from ${path.basename(file)}: change that file and run it again.
export const scene = {
  f: ${num(F)}, vp: ${num([VX, VY])}, size: ${num([UNIT, room.h])}, textures: ${JSON.stringify(['room', 'cut', 'board', ...(street ? ['street', 'street-cut'] : [])])},
  open: ${num(open)},
  close: ${num(close)},
  keys: [   // how far along, depth, height, side, pitch, width and height of the view, horizon
    ${(spec.keys ?? keys).map(num).join(',\n    ')},
  ],
  layers({ layer, room, flat, strips, piece, quad, smooth }) {
    ${lines.join('\n    ')}
  },
};
`);
console.log(`room: ${round(BACK)} deep, eyes at ${Math.round(FLOOR)}; focal length ${Math.round(F)} (${Math.round(F / UNIT * 36)} mm); table ${Math.round(wide)} x ${Math.round(deep)} at ${round(Z)}\nwritten in ${to}`);
