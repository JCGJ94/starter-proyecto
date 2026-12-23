// Behaviour check of the photo journey (routes H and I) at no cost, and its working example.
// Usage:  node photo-check.mjs        needs sharp and playwright in the project. About a minute
// It draws a street, a room and three items whose measures are known, runs walk.mjs, items.mjs and look.mjs on them as a project
// would (out/photo/walk.json and items.json are complete examples), and opens ../photo-journey-template.html with the result:
// desktop, phone, no WebGL, reduced motion. Prints PASS/FAIL per check; exit code 1 on failure.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url)), assets = path.resolve(here, '..'), tools = path.resolve(here, '../../scripts/photo-journey'), out = path.join(here, 'out/photo');
fs.mkdirSync(out, { recursive: true });
const results = [], check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// ---- the drawn photos. Grain makes them behave like photos; a "generated" step comes back a few pixels off, as they do ----
const grain = await sharp({ create: { width: 1600, height: 1600, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 14 } } }).png().toBuffer();
async function photo(name, w, h, body, moved = [0, 0]) {
  const noise = await sharp(grain).extract({ left: 0, top: 0, width: w, height: h }).toBuffer();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
  const flat = await sharp(await sharp(Buffer.from(svg)).flatten({ background: '#c9c9c6' }).composite([{ input: noise, blend: 'soft-light' }]).png().toBuffer());
  await flat.affine([1, 0, 0, 1], { odx: moved[0], ody: moved[1], background: '#c9c9c6' }).extract({ left: 0, top: 0, width: w - Math.abs(moved[0]), height: h - Math.abs(moved[1]) }).resize(w, h, { fit: 'fill' }).toFile(path.join(out, name));
}
const shape = (points, fill, more = '') => `<path d="M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z" fill="${fill}" ${more}/>`;
const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// The room in units: X to the right, Y down from the eyes, Z = 1 at the door. Focal length 1400, floor 544 under the eyes, 4 deep;
// a table 840 x 700 whose top is 250 under the eyes, between Z = 1.25 and 1.75
const W = 1536, H = 1024, F = 1400, FLOOR = 544, T = { x: 420, y: 250, near: 1.25, far: 1.75 }, boards = 5;
const inside = ([x, y, z]) => [768 + x / z, 480 + y / z];
const face = (see, points, fill, more) => shape(points.map(see), fill, more);
const wall = (see, side) => face(see, [[side, FLOOR, 1], [side, FLOOR, 4], [side, -1000, 4], [side, -1000, 1]], side < 0 ? '#e6dac6' : '#dccfb8') + face(see, [[side, FLOOR, 1], [side, FLOOR, 4], [side, 250, 4], [side, 250, 1]], '#8fa089')
  + rows(5, (i) => face(see, [[side, -500, 1.3 + i * 0.55], [side, -500, 1.55 + i * 0.55], [side, -150, 1.55 + i * 0.55], [side, -150, 1.3 + i * 0.55]], '#5d7c8a'));
const room = (see) => face(see, [[-1400, FLOOR, 1], [1400, FLOOR, 1], [1400, FLOOR, 4], [-1400, FLOOR, 4]], '#a9a294')
  + rows(13, (i) => face(see, [[-1400, FLOOR, 1 + i * 0.25], [1400, FLOOR, 1 + i * 0.25], [1400, FLOOR, 1.012 + i * 0.25], [-1400, FLOOR, 1.012 + i * 0.25]], '#6f695e')) + rows(9, (i) => face(see, [[-1404 + i * 351, FLOOR, 1], [-1396 + i * 351, FLOOR, 1], [-1396 + i * 351, FLOOR, 4], [-1404 + i * 351, FLOOR, 4]], '#6f695e'))
  + face(see, [[-1400, -1000, 1], [1400, -1000, 1], [1400, -1000, 4], [-1400, -1000, 4]], '#cfc6b6') + rows(6, (i) => face(see, [[-1400, -1000, 1.2 + i * 0.5], [1400, -1000, 1.2 + i * 0.5], [1400, -1000, 1.3 + i * 0.5], [-1400, -1000, 1.3 + i * 0.5]], '#7d5b3c'))
  + face(see, [[100, FLOOR, 3.3], [420, FLOOR, 3.3], [420, FLOOR, 3.98], [100, FLOOR, 3.98]], '#c98d4f')      // a mat of the colour of the table, right behind its far edge; in the emptied photo, with a line that was not there
  + wall(see, -1400) + wall(see, 1400) + face(see, [[-1400, FLOOR, 4], [1400, FLOOR, 4], [1400, -1000, 4], [-1400, -1000, 4]], '#c9b48e') + face(see, [[-500, 100, 4], [500, 100, 4], [500, -500, 4], [-500, -500, 4]], '#3f5b4c') + face(see, [[-900, FLOOR, 4], [900, FLOOR, 4], [900, 200, 4], [-900, 200, 4]], '#7a4f2e');
const bench = (see) => face(see, [[900, 300, 2.2], [900, 300, 3.4], [900, FLOOR, 3.4], [900, FLOOR, 2.2]], '#4a3a5e') + face(see, [[900, 300, 2.2], [1300, 300, 2.2], [1300, 300, 3.4], [900, 300, 3.4]], '#8a78a8') + face(see, [[900, 300, 2.2], [1300, 300, 2.2], [1300, FLOOR, 2.2], [900, FLOOR, 2.2]], '#6a588a');
const lamp = (see) => { const [x, y] = see([-350, -450, 2.6]), [, top] = see([-350, -1000, 2.6]), r = see([-230, 0, 2.6])[0] - x; return `<path d="M${x} ${top}V${y - r}" stroke="#1c1c1c" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffb84a"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#fff0c0"/>`; };
const plank = (i) => ['#c98d4f', '#b97c3f', '#d29a5c', '#c08447', '#cb9254'][i % 5];
const leg = (s, z, lean = z === T.far ? 50 : 0) => [[s * (T.x - lean), T.y, z], [s * (T.x - 60 - lean), T.y, z], [s * (T.x - 60), FLOOR, z], [s * T.x, FLOOR, z]], legs = (see, z) => [-1, 1].map((s) => face(see, leg(s, z), '#a56c35')).join('');      // the ones at the back slant
const table = (see) => legs(see, T.far) + legs(see, T.near) + face(see, [[-T.x, T.y, T.near], [T.x, T.y, T.near], [T.x, T.y + 50, T.near], [-T.x, T.y + 50, T.near]], '#8f5a2a')
  + rows(boards, (i) => { const a = T.far - i / boards * 0.5, b = T.far - (i + 1) / boards * 0.5; return face(see, [[-T.x, T.y, a], [T.x, T.y, a], [T.x, T.y, b], [-T.x, T.y, b]], plank(i), 'stroke="#6d431d" stroke-width="1"'); });

// the street: its door is 236 x 380, its eyes 200 over the ground. Seen a little from the right of the door
const S = FLOOR / 200, door = [582, 380, 818, 760], eyeX = (720 - 700) * S, front = (x, y) => [700 + x / S, 760 + (y - FLOOR) / S];
const outside = ([x, y, z]) => front(eyeX + (x - eyeX) / z, y / z);
const street = `<rect width="${W}" height="${H}" fill="#9fc0d8"/>` + shape([[60, 120], [1480, 120], [1480, 760], [60, 760]], '#f1ece2') + shape([[540, 250], [860, 250], [860, 330], [540, 330]], '#2f6b4f') + shape([[180, 420], [440, 420], [440, 640], [180, 640]], '#4d6a78') + shape([[960, 420], [1300, 420], [1300, 640], [960, 640]], '#4d6a78') + shape([[566, 364], [834, 364], [834, 760], [566, 760]], '#6b4526')
  + `<clipPath id="d"><rect x="${door[0]}" y="${door[1]}" width="${door[2] - door[0]}" height="${door[3] - door[1]}"/></clipPath><g clip-path="url(#d)">${room(outside) + bench(outside) + lamp(outside) + table(outside)}</g>`
  + shape([[0, 760], [W, 760], [W, H], [0, H]], '#8d9a8b') + rows(6, (i) => shape([[0, 790 + i * i * 9], [W, 790 + i * i * 9], [W, 794 + i * i * 9], [0, 794 + i * i * 9]], '#6f7b6e'));
const box4 = (x0, y0, x1, y1, fill) => shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill), wood = '#a2653a';      // with an opening, and a panel that is almost the ground behind it but of another colour
const planter = box4(880, 740, 1180, 775, wood) + box4(880, 835, 1180, 850, wood) + box4(880, 770, 905, 840, wood) + box4(945, 770, 1180, 840, wood) + box4(960, 775, 1100, 835, '#87765a') + rows(7, (i) => `<circle cx="${905 + i * 42}" cy="${725 - (i % 2) * 16}" r="30" fill="${i % 3 ? '#3f7a45' : '#c0392b'}"/>`);

// the items, 1024 x 1024
const ring = (c, r, fill) => `<circle cx="512" cy="512" r="${r}" fill="${c}"/><circle cx="512" cy="512" r="${r - 34}" fill="${fill}"/>`, disc = (x, y, r, a, b) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>` + rows(6, (i) => `<circle cx="${x + r * 0.55 * Math.cos(i * 1.05)}" cy="${y + r * 0.55 * Math.sin(i * 1.05)}" r="${r * 0.13}" fill="${b}"/>`);
const leaf = (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="66" ry="30" fill="#3f9a4c" transform="rotate(${a} ${x} ${y})"/>`;
// a soft shadow under each thing, as in any photo: it must stay out of the pieces and out of the empty plate
const shade = (things) => `<filter id="soft"><feGaussianBlur stdDeviation="9"/></filter><g filter="url(#soft)" opacity=".5" transform="translate(12 18)">${things.replace(/fill="[^"]*"/g, 'fill="#000"')}</g>${things}`;
const plate = ring('#dfe6ee', 440, '#f7f4ee'), navy = ring('#1f2c47', 440, '#2b3c5e'), cookies = disc(360, 340, 96, '#c98436', '#4a2a14') + disc(548, 330, 96, '#b9742c', '#4a2a14') + disc(700, 520, 96, '#c98436', '#4a2a14') + disc(340, 640, 96, '#b9742c', '#4a2a14') + disc(560, 720, 96, '#c98436', '#4a2a14') + leaf(505, 520, 20) + leaf(200, 480, 70);
const bowl = ring('#3b4a63', 450, '#51627f'), broth = '<circle cx="512" cy="512" r="330" fill="#e08a2e"/>' + rows(9, (i) => `<circle cx="${512 + 230 * Math.cos(i * 0.7)}" cy="${512 + 230 * Math.sin(i * 0.7)}" r="16" fill="#f3b25a"/>`), dumplings = disc(420, 420, 84, '#f3e3c3', '#cdb488') + disc(640, 470, 84, '#f3e3c3', '#cdb488') + disc(500, 660, 84, '#f3e3c3', '#cdb488') + leaf(690, 660, -30);
// a sauce in strokes, that comes back drawn in another way once the food is gone, as image models do
const smear = (d) => `<clipPath id="s"><path d="M250 420C330 260 620 250 760 360S800 700 600 760S200 640 250 420Z"/></clipPath><g clip-path="url(#s)">${rows(16, (i) => `<path d="M${190 + i * 44} 240l-15 140l${(i % 2 ? d : -d) - 15} 140l${(i % 2 ? -d : d) - 15} 140l-15 140" fill="none" stroke="#a3254a" stroke-width="26"/>`)}</g>`, slice = (x, y, a) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 120}" y="${y - 105}" width="240" height="210" rx="34" fill="#8a5a2b"/><rect x="${x - 98}" y="${y - 84}" width="196" height="168" rx="24" fill="#e2b877"/></g>`, toast = slice(390, 480, -12) + slice(660, 560, 14);
const crust = (x, y, a) => [[-124, -76], [-90, -109], [90, -109], [124, -76], [124, 76], [90, 109], [-90, 109], [-124, 76]].map(([u, v]) => { const [c, s] = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]; return [x + u * c - v * s, y + u * s + v * c].map(Math.round); });      // measured by eye: a few pixels too big
const pour = [[300, 450], [420, 520], [540, 470], [660, 590], [760, 540]], honey = `<path d="M${pour.map((p) => p.join(' ')).join('L')}" fill="none" stroke="#f2a900" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/>`;
await Promise.all([
  photo('street.jpg', W, H, street + planter), photo('street-empty.png', W, H, street + `<rect width="${W}" height="${H}" fill="#ff8a00" opacity=".12"/>`, [2, 1]), photo('inside.jpg', W, H, room(inside) + bench(inside) + lamp(inside) + table(inside)), photo('inside-empty.png', W, H, room(inside) + '<path d="M800 620H890" stroke="#4a2c16" stroke-width="3"/>', [-2, 3]),
  photo('table.jpg', 1200, 1000, rows(boards, (i) => `<rect y="${i * 200}" width="1200" height="200" fill="${plank(i)}" stroke="#6d431d" stroke-width="2"/>`)),
  photo('cookies.jpg', 1024, 1024, navy + shade(cookies)), photo('cookies-empty.png', 1024, 1024, navy, [3, -2]), photo('cookies-bare.png', 1024, 1024, navy),
  photo('stew.jpg', 1024, 1024, bowl + broth + shade(dumplings)), photo('stew-1.png', 1024, 1024, bowl + broth, [2, 2]), photo('stew-empty.png', 1024, 1024, bowl, [-3, 1]),
  photo('toast.jpg', 1024, 1024, plate + smear(0) + shade(toast) + honey), photo('toast-1.png', 1024, 1024, plate + smear(0) + shade(toast)), photo('toast-2.png', 1024, 1024, plate + smear(20), [1, 2]), photo('toast-empty.png', 1024, 1024, plate),
]);

const box = (points, m = 12) => { const x = points.map((p) => p[0]), y = points.map((p) => p[1]); return [Math.min(...x) - m, Math.max(0, Math.min(...y) - m), Math.max(...x) + m, Math.max(...y) + m].map(Math.round); }, corner = (x, y, z) => inside([x, y, z]).map((v) => +v.toFixed(1)), bulb = inside([-350, -450, 2.6]);
fs.writeFileSync(path.join(out, 'walk.json'), JSON.stringify({ to: 'walk',
  inside: { steps: ['inside.jpg', 'inside-empty.png'], vp: [768, 480], back: [corner(-1400, FLOOR, 4), corner(-1400, -1000, 4), corner(1400, -1000, 4), corner(1400, FLOOR, 4)],
    things: [{ name: 'bench', at: [box([inside([900, 300, 3.4]), inside([1300, FLOOR, 2.2])])], touch: [corner(900, FLOOR, 3.4), corner(900, FLOOR, 2.2), corner(1300, FLOOR, 2.2)] },
      { name: 'lamp', at: [box([[bulb[0] - 50, bulb[1] - 50], [bulb[0] + 50, bulb[1] + 50]], 6)], thread: [[inside([-350, -1000, 2.6]), [bulb[0], bulb[1] - 40]]], z: 2.6 }],
    table: { top: [corner(-T.x, T.y, T.far), corner(T.x, T.y, T.far), corner(T.x, T.y, T.near), corner(-T.x, T.y, T.near)], foot: corner(0, FLOOR, T.near)[1], picture: 'table.jpg',
      legs: [-1, 1].flatMap((s) => [box([[s * T.x, T.y + 50, T.near], [s * (T.x - 60), FLOOR, T.near]].map(inside), 0), leg(s, T.far).map(inside)]) } },
  street: { steps: ['street.jpg', 'street-empty.png'], vp: [720, 560], door, things: [{ name: 'table', at: [[850, 660, 1210, 870]], touch: [1030, 850] }] } }, null, 2));      // a table on a terrace is not the table of the walk
fs.writeFileSync(path.join(out, 'items.json'), JSON.stringify({ to: 'items', items: [
  { id: 'cookies', steps: ['cookies.jpg', 'cookies-empty.png'], plate: [508, 516, 436, 444], split: { 0: [[285, 265, 435, 415], [473, 255, 623, 405]] } },
  { id: 'stew', steps: ['stew.jpg', 'stew-1.png', 'stew-empty.png'], plate: [512, 512, 450, 450], sauce: 'ladle' },
  { id: 'toast', steps: ['toast.jpg', 'toast-1.png', 'toast-2.png', 'toast-empty.png'], plate: [512, 512, 440, 440], sauce: 'spoon', lines: [[44, pour]], pieces: { 1: [crust(390, 480, -12), crust(660, 560, 14)] } }] }, null, 2));

// ---- the scripts ----
const run = (script, ...args) => new Promise((ok) => { let text = ''; const p = spawn(process.execPath, [...process.execArgv, path.join(tools, script), ...args]); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { text += d; }); p.on('close', (code) => ok({ code, text })); });
const walkFile = path.join(out, 'walk.json'), alone = path.join(out, 'inside-only.json'), [seen, part, square] = ['inside.jpg', 'look-part.jpg', 'look-square.jpg'].map((f) => path.join(out, f));
fs.writeFileSync(alone, JSON.stringify({ ...JSON.parse(fs.readFileSync(walkFile, 'utf8')), to: 'inside-only', street: undefined }));
const [w, i, o, ...rulers] = await Promise.all([run('walk.mjs', walkFile), run('items.mjs', path.join(out, 'items.json')), run('walk.mjs', alone),
  run('look.mjs', 'grid', seen, part, 400, 200, 900, 600), run('look.mjs', 'grid', path.join(out, 'stew.jpg'), square), run('look.mjs', 'grid', seen, square, 400, 200)]);
const [, deep, eyes, focal, tw, td, tz] = (w.text.match(/room: ([\d.]+) deep, eyes at ([\d.]+); focal length ([\d.]+).*table ([\d.]+) x ([\d.]+) at ([\d.]+)/) ?? []).map(Number);
check('walk.mjs finds the camera and the room', w.code === 0 && near(deep, 4, 0.03) && near(eyes, FLOOR, 3) && near(focal, F, 25), w.code ? w.text.slice(-300) : `${deep} deep, eyes at ${eyes}, focal length ${focal}`);
check('walk.mjs finds the table', near(tw, 840, 5) && near(td, 700, 8) && near(tz, 1.5, 0.02), `${tw} x ${td} at ${tz}`);
if (!w.code) {      // the table hides a corner of the bench: that corner is the table's
  const { scene } = await import(path.join(out, 'walk/scene.js')), none = () => {}; let part, board, now; const flats = []; scene.layers({ layer: (_, o) => { now = o; }, room: none, flat: (_, z) => flats.push(z), piece: (p) => { board ??= { p, ...now }; }, quad: none, smooth: (x) => Math.min(1, Math.max(0, x)), strips: (p) => { part = p; } });
  const size = await sharp(path.join(out, 'walk/cut.webp')).metadata(), own = ([, , , , ...q]) => { const [left, top, width, height] = q.map((v, n) => Math.round(v * [size.width, size.height][n % 2])); return sharp(path.join(out, 'walk/cut.webp')).extract({ left, top, width, height }).raw().toBuffer(); }, d = await own(part); let wood = 0; for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 128 && d[j] > 1.5 * d[j + 2]) wood++;
  const whole = +w.text.match(/bench: (\d+)%/)?.[1]; check('a thing almost the colour of the wall stays whole', near(whole, 63, 3), `${whole}% of its outline`);
  check('the legs at the back stand at their own distance', flats.filter((z) => near(z, T.far, 0.03)).length === 2, `flat at ${flats.join(', ')}`);
  const pot = +w.text.match(/table: (\d+)%[^]*table: (\d+)%/)?.[2]; check('a part of a thing almost what is behind it is no hole, and its opening stays open, even if the emptied photo comes back warmer', near(pot, 61, 1), `${pot}% of its outline`);
  const [bx, by, bw] = board.p, e = await own(board.p); const solid = (y) => Array.from({ length: 460 }, (_, x) => (y < by ? 0 : e[(Math.round(y - by) * Math.round(bw) + Math.round(538 + x - bx)) * 4 + 3])), behind = Math.max(...[617, 618, 619].flatMap(solid)), thin = Math.min(...[623, 624, 625].flatMap(solid));
  check('the table is cut along its corners, and gives way to the photo from above', thin > 250 && behind < 5 && board.alpha?.({ pitch: 1.5 }) === 0, `its far edge is at least ${thin} of 255 solid, and what is behind it ${behind}`);
  check('a thing never takes what is in front of it', wood < 200, `${wood} px of the table in the bench`);
}
const { items } = i.code ? { items: {} } : await import(path.join(out, 'items/items.js'));
check('items.mjs cuts every piece on its own', items.cookies?.at.length === 7 && items.stew?.at.length === 4 && items.toast?.at.length === 2, i.code ? i.text.slice(-300) : `${items.cookies.at.length}, ${items.stew.at.length} and ${items.toast.at.length} pieces`);
if (!i.code) {
  const cut = (f) => sharp(path.join(out, f)).extract({ left: 212, top: 212, width: 600, height: 600 }).removeAlpha().resize(20, 20, { kernel: 'cubic', fit: 'fill' }).raw().toBuffer(), [a, b] = await Promise.all([cut('items/cookies-empty.webp'), cut('cookies-bare.png')]), worst = Math.max(...a.map((v, n) => Math.abs(v - b[n])));
  check('a piece with its outline falls alone, without the sauce round it', items.toast.at.every(([, , w, h]) => w < 296 && h < 276), JSON.stringify(items.toast.at.map((p) => p.slice(2, 4))));
  check('shadows go away with what cast them', worst < 8 && items.cookies.at.every(([, , w, h]) => w < 204 && h < 204), `the empty plate is at worst ${worst} of 255 from the drawn one; the widest piece ${Math.max(...items.cookies.at.map((p) => p[2]))} px`);
}
check('items.mjs prepares the three sauces', near(items.stew?.ladle?.[0], 512, 12) && near(items.stew?.ladle?.[1], 512, 12) && items.stew.edge.every(([x, y]) => near(Math.hypot(x - 512, y - 512), 332, 12)) && items.toast?.spoon?.length === 12 && items.toast.pour.length === 1);
if (w.code || i.code) { console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`); process.exit(1); }

// slips of the pen, one at a time
const slip = (script, name, change) => { const j = JSON.parse(fs.readFileSync(path.join(out, script === 'walk.mjs' ? 'walk.json' : 'items.json'), 'utf8')), f = path.join(out, `slip-${name}.json`); j.to = 'slip'; if (j.items) j.items = [j.items[1]]; change(j.items?.[0] ?? j); fs.writeFileSync(f, JSON.stringify(j)); return run(script, f); };
const slips = await Promise.all([
  slip('items.mjs', 'units', (t) => { t.plate = [768, 768, 675, 675]; }), slip('items.mjs', 'outline', (t) => { t.plate = [[93, 93], [1443, 93], [1443, 1443], [93, 1443]]; }), slip('items.mjs', 'sauce', (t) => { t.sauce = 'laddle'; }), slip('items.mjs', 'id', (t) => { t.id = '../stew'; }), slip('items.mjs', 'steps', (t) => { delete t.steps; }),
  slip('walk.mjs', 'field', (j) => { j.Street = j.street; delete j.street; }), slip('walk.mjs', 'far', (j) => { delete j.inside.things[1].z; }), slip('walk.mjs', 'text', (j) => { j.inside.things[1].z = '2.6'; }), slip('walk.mjs', 'none', (j) => { j.inside.things[0].touch = []; }), slip('items.mjs', 'order', (t) => { t.steps = [t.steps[0], t.steps[2], t.steps[1]]; })]);
const named = [/plate.*1024/, /plate.*1024/, /laddle/, /\.\.\/stew/, /"steps" is missing/, /Street/, /lamp.*touch/, /lamp: "z"/, /bench.*touch/, /! .*brings back/].map((r, n) => r.test(slips[n].text)); check('a slip in a .json is named by the script', named.every(Boolean) && slips.slice(0, -1).every((r) => r.code === 1), slips.map((r) => `${r.code}: ${r.text.trim().split('\n').findLast((l) => /[✗!]|Error/.test(l)) ?? 'nothing'}`.slice(0, 90)).join(' | '));
check('without a street photo the page has the same stills to show', !o.code && ['still-1', 'still-2'].every((n) => ['', '-m'].every((m) => fs.existsSync(path.join(out, `inside-only/${n}${m}.webp`)))), o.code ? o.text.slice(-300) : '');
const cropped = await sharp(part).metadata(); check('the ruler shows the part that was asked for, in the units of each file', near(cropped.width / cropped.height, 500 / 400, 0.01) && /1536/.test(rulers[0].text) && /1024/.test(rulers[1].text) && rulers[2].code > 0, `${cropped.width} x ${cropped.height}; ${rulers.map((r) => `${r.code}: ${r.text.trim().split('/').at(-1)}`).join(' | ')}`);

// ---- the page ----
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { const f = path.join(assets, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', types[path.extname(f)] ?? 'text/plain'); r.end(fs.readFileSync(f)); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = await import('playwright').catch(() => import('@playwright/test')), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// a browser without a graphics card draws the walk too: only for this check, the page is told that it has one
const card = () => { const get = HTMLCanvasElement.prototype.getContext, ask = WebGL2RenderingContext.prototype.getParameter; HTMLCanvasElement.prototype.getContext = function (type, o) { return get.call(this, type, o && { ...o, failIfMajorPerformanceCaveat: false }); }; WebGL2RenderingContext.prototype.getParameter = function (p) { return p === 37446 ? 'a graphics card' : ask.call(this, p); }; };
async function open(options, before) {
  const context = await browser.newContext(options), page = await context.newPage(), errors = [], asked = []; page.setDefaultTimeout(25000);
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.message)); page.on('request', (r) => asked.push(r.url().split('/out/photo/')[1] ?? ''));
  if (before) await page.addInitScript(before); await page.goto(`http://127.0.0.1:${server.address().port}/photo-journey-template.html`); await page.waitForSelector('.lj-stage__item', { state: 'attached' });
  // the page at rest on item k, plus a share of the way to the next one
  const to = (k) => page.evaluate((k) => { const c = document.getElementById('journey'), end = parseFloat(c.querySelector('.lj-spacer').style.height); scrollTo({ top: c.getBoundingClientRect().top + scrollY + end - (0.6 + (2 - k) * 0.9) * innerHeight, behavior: 'instant' }); }, k);
  const state = (k, s) => page.waitForFunction(([k, s]) => document.querySelectorAll('.lj-stage__fx')[k]?.dataset.assembly === s, [k, s]).then(() => true, () => false);
  return { page, errors, asked, to, state, drawn: () => page.waitForSelector('.lj-scenes.has-chain', { state: 'attached' }).then(() => true, () => false), close: () => context.close() };
}
async function whole(tag, options) {
  const p = await open(options, card); check(`[${tag}] the walk is drawn`, await p.drawn());
  const [asked, used] = await p.page.evaluate(() => [document.documentElement, document.getElementById('journey')].map((e) => getComputedStyle(e).getPropertyValue('--lj-canvas').trim())); check(`[${tag}] the journey has the colours of the page`, asked === used, `${used}, and the page asks for ${asked}`);
  await p.to(-0.6); await p.page.waitForFunction(() => !document.querySelector('.lj-copy:last-child').inert); const [page, table, words] = await p.page.evaluate(() => [':root', '.lj-stage', '.lj-copy:last-child'].map((s) => getComputedStyle(document.querySelector(s)).getPropertyValue('--lj-canvas').trim()));
  check(`[${tag}] the words on the table have its colours, not those of the walk`, words === table && table !== page, `${words}, the table ${table}, the walk ${page}`);
  await p.to(-0.4); await p.page.waitForTimeout(600); await p.to(0);
  check(`[${tag}] the first item assembles when it lands`, await p.state(0, 'playing') && await p.state(0, 'done'));
  const name = await p.page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.lj-stage__name')); return { right: r.getBoundingClientRect().right, item: document.querySelector('.lj-stage__area').getBoundingClientRect().left }; }), room = options.hasTouch ? options.viewport.width : name.item;
  check(`[${tag}] a long name stays clear of the item`, name.right <= room, `it ends at ${Math.round(name.right)} of ${Math.round(room)}`);
  // two fingers on the same spot, which leave one after the other; then the scroll stops on the way to the second one
  if (options.hasTouch) { const cdp = await p.page.context().newCDPSession(p.page), one = { x: 180, y: 250, id: 1 }, two = { x: 210, y: 262, id: 2 }; for (const [type, touchPoints] of [['touchStart', [one]], ['touchStart', [one, two]], ['touchEnd', [two]], ['touchEnd', []]]) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); }
  await p.to(0.5); await p.state(1, 'done'); await p.page.waitForTimeout(900);
  const at = await p.page.evaluate(() => { const c = document.getElementById('journey'), end = parseFloat(c.querySelector('.lj-spacer').style.height); return { name: document.querySelector('.lj-stage__name').textContent, k: 2 - ((c.getBoundingClientRect().top + end) / innerHeight - 0.6) / 0.9 }; });
  check(`[${tag}] a scroll that stops half way lands on the next item`, at.name === 'Squash stew' && near(at.k, 1, 0.02), `${at.name}, at ${at.k.toFixed(2)}`);
  const area = await p.page.locator('.lj-stage__area').boundingBox(), view = options.viewport; check(`[${tag}] the item is whole on the screen`, area.x >= 0 && area.y >= 0 && area.x + area.width <= view.width && area.y + area.height <= view.height && Math.min(area.width, area.height) > 0.35 * Math.min(view.width, view.height), JSON.stringify(area));
  if (options.hasTouch) check(`[${tag}] only the small pictures are fetched`, p.asked.filter((u) => /^walk\/.*webp$/.test(u)).every((u) => u.endsWith('-m.webp')));
  check(`[${tag}] no errors`, !p.errors.length, p.errors.join(' | ')); await p.close();
}
async function noWebGL() {
  const p = await open({ viewport: { width: 1280, height: 720 } }, () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...o) { return type === 'webgl2' ? null : get.call(this, type, ...o); }; });
  await p.page.evaluate(() => scrollTo(0, innerHeight * 1.8)); await p.page.waitForTimeout(500);
  const seen = await p.page.evaluate(() => [...document.querySelectorAll('.lj-scene')].findIndex((s) => +s.style.opacity > 0.9 && s.querySelector('img').naturalWidth)); check('[no WebGL] the photos take the place of the walk', seen === 1, `scene ${seen + 1}`);
  await p.to(-0.4); await p.page.waitForTimeout(600); await p.to(0); check('[no WebGL] the items still assemble', await p.state(0, 'done')); check('[no WebGL] no errors', !p.errors.length, p.errors.join(' | ')); await p.close();
}
async function noScript() {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })).newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/photo-journey-template.html`);
  const [bar, title] = await Promise.all(['.site-header', 'h1'].map((s) => page.locator(s).first().boundingBox())); check('[no JavaScript] the header does not cover the words', title.y >= bar.y + bar.height, `they start at ${Math.round(title.y)}, the header ends at ${Math.round(bar.y + bar.height)}`); await page.context().close();
}
async function calm() {
  const p = await open({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }); await p.page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.page.waitForTimeout(500);
  const s = await p.page.evaluate(() => ({ stacked: document.getElementById('journey').classList.contains('lj-root--stacked'), items: document.querySelectorAll('.lj-stage__item').length, buttons: document.querySelector('.lj-stage__controls').offsetHeight > 0,
    colours: ['.lj-stage', ':root'].map((q) => getComputedStyle(document.querySelector(q)).getPropertyValue('--lj-canvas').trim()), room: innerWidth - document.querySelector('.lj-stage__name').getBoundingClientRect().left - document.querySelector('.lj-stage__name').scrollWidth }));
  check('[reduced motion] its words are read: they lie on the page, not on the table, and none is cut', s.colours[0] === s.colours[1] && s.room >= 0, `${s.colours.join(' on ')}, ${Math.round(s.room)} px to spare`);
  check('[reduced motion] a page of photos, with every item at hand', s.stacked && s.items === 3 && s.buttons); check('[reduced motion] neither the walk nor the pieces are fetched', !p.asked.some((u) => /room|cut|board|pieces|sauce|empty/.test(u))); await p.close();
}
const looks = Promise.all([run('look.mjs', 'walk', path.join(out, 'walk.json')), run('look.mjs', 'items', path.join(out, 'items.json'))]);
try {
  await Promise.all([whole('desktop', { viewport: { width: 1280, height: 720 } }), whole('phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), noWebGL(), noScript(), calm()]);
  for (const r of await looks) for (const line of r.text.split('\n').filter((l) => /^[✓✗]/.test(l))) check(line.slice(2), line[0] === '✓');
  const loud = await Promise.all(['walk/cut.webp', 'walk/street-cut.webp', 'look-walk-cut.jpg'].map((f) => sharp(path.join(out, f)).metadata())), tall = loud.map((m) => m.height * 1600 / m.width); check('the sheet of what was cut out has the things of the street too', near(tall[2], tall[0] + tall[1], 2), `${Math.round(tall[2])} px tall, for ${Math.round(tall[0])} and ${Math.round(tall[1])}`);
  check('the sheets to look at stay out of what is published', ['walk', 'walk-phone', 'items'].every((f) => fs.existsSync(path.join(out, `look-${f}.jpg`))) && !['walk', 'items'].some((f) => fs.readdirSync(path.join(out, f)).some((n) => /^look/.test(n))));
} catch (e) { check('run', false, e.message); }
await browser.close(); server.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed\nsheets: ${path.join(out, 'look-walk.jpg')} and ${path.join(out, 'look-items.jpg')}`);
process.exit(results.every(Boolean) ? 0 : 1);
