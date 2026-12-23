// The walk of a photo journey (route H, references/photo-journey.md): photos cut into layers, each one set at the depth of
// what it shows, drawn with WebGL2. One camera goes through them. Nothing visible is modelled: the planes only say how far
// each piece of a photo is, so from the first position the picture is the photo itself.
// Copy this file as it is; what changes from one place to another is `scene`. Working example: fixtures/photo-check.mjs.
//
// mountJourney(el, { walk: (host, opts) => buildWalk(host, { scene, base: '/journey/walk', ...opts }), … })
// It returns { setTarget(u), layout(), draw(u), destroy() }: u goes from the first key to the last one with the scroll.
//
// Units: pixels of the reference photo. A point is given by where that photo shows it (x, y) and its depth Z: 0 = where the
// photo was taken from; 1 = any plane chosen as the measure (the door). In space: X = (x - vp.x) Z, Y = (y - vp.y) Z (down).
//
// scene = {
//   f, vp: [x, y], size: [w, h],   focal length, vanishing point and size of the reference photo
//   textures: ['room', …],         <base>/<name>.webp, and <name>-m.webp for phones
//   open: { w, h, vp: [x, y] },    the photo of the first view: its size and its vanishing point, in units
//   keys: [[u, Z, Y, X, pitch],    first view: the whole photo, cropped like object-fit: cover
//     [u, Z, Y, X, pitch, w, h, horizon], …,    pitch in degrees; w x h: the box to cover at distance f; horizon: 0 = top of the screen
//     [u, Z, Y, X, 90]],           last view: straight down on the table
//   close: { y, wide: [w, h], tall: [w, h] },   height of the table, and what the last view covers of it: 16:9 and 9:16
//   layers({ layer, room, flat, strips, piece, quad, at, smooth }) {}     from the farthest to the nearest
// }                                scripts/photo-journey/walk.mjs writes one from the photos
// layer(texture, { alpha: (view, u) => 0..1, until: Z, from: X, goesOn: true })    what comes next is drawn with it. until: not
//                                        drawn once the camera is past Z. from: where its photo was taken, if not at X = 0. goesOn: nearer than the photo reaches, walls, floor and roof repeat
//                                        what they have farther in (only for a texture that is the whole photo)
// flat(part, Z)                          a thing that faces the camera
// strips(part, y0, y1, [x, Z], [x, Z]…)  an upright surface that goes away, between two heights
// piece(part, [x, y, Z] x 4)             any surface with four corners
// room(part, outline, front, back)       an empty room, from one depth to another. outline: its back wall in the photo, from the
//                                        floor on the left, over the roof, to the floor on the right
// part = [x, y, w, h] of the photo that the texture holds, plus [u, v, w, h] (0..1) when it is one of several in it.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// Monotone cubic through the keys (rows of numbers, the first one is u): no overshoot, no stops at the keys.
function between(keys, u) {
  const n = keys.length;
  let i = 0; while (i < n - 2 && u > keys[i + 1][0]) i++;
  const h = keys[i + 1][0] - keys[i][0], t = clamp((u - keys[i][0]) / h), t2 = t * t, t3 = t2 * t;
  const slope = (k, c) => (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0]);
  const tangent = (k, c) => {
    if (k === 0) return slope(0, c);
    if (k === n - 1) return 0;
    const a = slope(k - 1, c), b = slope(k, c);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  return keys[0].map((_, c) => (2 * t3 - 3 * t2 + 1) * keys[i][c] + (t3 - 2 * t2 + t) * h * tangent(i, c)
    + (3 * t2 - 2 * t3) * keys[i + 1][c] + (t3 - t2) * h * tangent(i + 1, c));
}

function buildLayers({ f: F, vp: [VX, VY], layers: describe }) {
  const data = [], layers = [];
  const layer = (tex, { alpha, until = Infinity, from = 0, goesOn } = {}) => layers.push({ tex, alpha, until, from, goesOn, first: data.length / 6, count: 0 });
  // corners in space, and where each one is in the picture (u Z, v Z, Z)
  const quad = (P, T) => {
    for (const i of [0, 1, 2, 0, 2, 3]) data.push(...P[i], ...T[i]);
    layers.at(-1).count += 6;
  };
  const piece = ([bx, by, bw, bh, u = 0, v = 0, du = 1, dv = 1], ...C) => quad(C.map(([x, y, z]) => [layers.at(-1).from * (1 - z) + (x - VX) * z, (y - VY) * z, z * F]),
    C.map(([x, y, z]) => [(u + (x - bx) / bw * du) * z, (v + (y - by) / bh * dv) * z, z]));
  const strips = (part, y0, y1, ...S) => { for (let i = 0; i < S.length - 1; i++) piece(part, [S[i][0], y0, S[i][1]], [S[i + 1][0], y0, S[i + 1][1]], [S[i + 1][0], y1, S[i + 1][1]], [S[i][0], y1, S[i][1]]); };
  const flat = (part, z) => strips(part, part[1], part[1] + part[3], [part[0], z], [part[0] + part[2], z]);
  const at = (X, Y, Z) => [VX + X / Z, VY + Y / Z, Z];
  const room = (part, outline, front, back) => {
    const P = outline.map(([x, y]) => [(x - VX) * back, (y - VY) * back]), [xs, ys] = [0, 1].map((n) => P.map((p) => p[n]));
    const [l, t, r, b] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    piece(part, at(l, t, back), at(r, t, back), at(r, b, back), at(l, b, back));
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; piece(part, at(...p, front), at(...p, back), at(...q, back), at(...q, front)); });
  };
  describe({ layer, room, flat, strips, piece, quad, at, smooth });
  return { data: new Float32Array(data), layers };
}

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 t; uniform mat4 m; out vec3 vt;
void main(){ gl_Position=m*vec4(p,1.); vt=t; }`;
const FS = `#version 300 es
precision highp float; in vec3 vt; uniform sampler2D s; uniform float a; uniform vec2 e; out vec4 f;
void main(){ float z=vt.z;
  if(e.x>0.){ vec2 d=vt.xy-e*z, o=max(d/(1.-e),-d/e); float n=max(o.x,o.y); if(z<n) z=2.*n-z; f=texture(s,d/z+e,-.5)*a; }
  else f=texture(s,vt.xy/z,-.5)*a; }`;

/** @param {HTMLElement} host @param {any} options scene, base and what the engine gives */
export function buildWalk(host, { scene, base, isMobile, isTall, onReady, onFail, force = false }) {
  const { f: F, vp, size, open, close, keys: KEYS, textures, clear = [0.1, 0.07, 0.05] } = scene, FIRST = KEYS[0][0], LAST = KEYS.at(-1)[0];
  const canvas = document.createElement('canvas');
  canvas.className = 'lj-chain'; canvas.dataset.walk = '3d'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: !force });      // no graphics card: null, and the stills stay. force: for tests
  if (!gl) return null;
  // some browsers draw by software without saying so
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!force && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card)) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  host.appendChild(canvas);
  gl.useProgram(prog);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const [uM, uA, uE] = ['m', 'a', 'e'].map((n) => gl.getUniformLocation(prog, n));
  const { data, layers } = buildLayers(scene);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }

  const tex = {};
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  let destroyed = false, ready = false, loop = false, cur = FIRST, target = FIRST, live = false, cw = 0, ch = 0, scale = 1, slow = 0, last = 0, keys = null;
  const abort = new AbortController(), small = isMobile() ? '-m' : '';
  const load = async (name) => {
    const r = await fetch(`${base}/${name}${small}.webp`, { signal: abort.signal });
    if (!r.ok) throw new Error(`${r.status} ${name}`);
    const bmp = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' });
    if (destroyed) { bmp.close(); return; }
    gl.bindTexture(gl.TEXTURE_2D, tex[name] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); bmp.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  const fail = () => { if (destroyed) return; destroy(); onFail(); };
  // the stills stay until everything can be drawn: never half a room
  Promise.all(textures.map(load)).then(() => { if (destroyed) return; ready = true; draw(); onReady(); }).catch((e) => { if (!destroyed) console.warn('[walk] the stills stay:', e.message); fail(); });
  const lost = (e) => { e.preventDefault(); fail(); };
  canvas.addEventListener('webglcontextlost', lost);

  // the camera's keys for this screen: [u, Z, Y, X, pitch, log of half the width seen at distance f, principal point]
  function frame() {
    const a = cw / ch, half = (w, h) => Math.log(Math.min(w, h * a) / 2);
    keys = KEYS.map(([u, z, y, x, pitch, w, h, horizon], i) => {
      const cam = [u, z, y, x, pitch * Math.PI / 180];
      if (i === 0) { const c = Math.min(open.w, open.h * a); return [...cam, Math.log(c / 2), 0.5 + (open.vp[0] - open.w / 2) / c, 0.5 + (open.vp[1] - open.h / 2) / (c / a)]; }
      // the same crop as the stage's picture, so the walk hands over without a jump
      if (i === KEYS.length - 1) return [...cam, half(...(isTall() ? close.tall : close.wide)) + Math.log(F / (close.y - y)), 0.5, 0.5];
      return [...cam, half(w, h), 0.5, horizon];
    });
  }
  function matrix([, z, y, x, pitch, lens, hx, hy]) {
    const sx = F / Math.exp(lens), sy = sx * cw / ch, ox = 2 * hx - 1, oy = 1 - 2 * hy, c = Math.cos(pitch), s = Math.sin(pitch), near = 8;
    const t = -(y * s + z * F * c), d = -(y * c - z * F * s);
    return new Float32Array([
      sx, 0, 0, 0,
      ox * s, -sy * c + oy * s, s, s,
      ox * c, sy * s + oy * c, c, c,
      -sx * x + ox * t, -sy * d + oy * t, t - 2 * near, t]);
  }
  function draw() {
    if (!ready || !cw || destroyed) return;
    const view = between(keys, cur), v = { z: view[1], pitch: view[4] };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...clear, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(uM, false, matrix(view));
    for (const l of layers) {
      if (v.z > l.until) continue;
      const a = l.alpha ? l.alpha(v, cur) : 1;
      if (a <= 0) continue;
      if (l.goesOn) gl.uniform2f(uE, vp[0] / size[0], vp[1] / size[1]); else gl.uniform2f(uE, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, tex[l.tex]); gl.uniform1f(uA, a); gl.drawArrays(gl.TRIANGLES, l.first, l.count);
    }
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function tick(now) {
    if (destroyed || !live) { loop = false; return; }
    const dt = last ? now - last : 16.7; last = now;
    // a graphics card that cannot keep up gets fewer pixels, not fewer frames. 30 a second is not that: it is a phone saving battery
    slow = dt > 40 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 8 && scale > 0.5) { scale *= 0.8; slow = 0; resize(); }
    const d = target - cur;
    cur = Math.abs(d) < 1e-4 ? target : cur + d * (1 - Math.exp(-Math.min(dt, 50) / 95));
    draw();
    if (cur !== target) requestAnimationFrame(tick); else { loop = false; last = 0; }
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true; live = false; abort.abort();
    canvas.removeEventListener('webglcontextlost', lost);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  }
  return {
    setTarget(u) { target = clamp(u, FIRST, LAST); live = true; if (!ready) cur = target; if (!loop && cur !== target) { loop = true; requestAnimationFrame(tick); } },
    layout() {
      cw = host.clientWidth || window.innerWidth; ch = host.clientHeight || window.innerHeight;
      frame(); resize(); draw();
    },
    draw(u) { cur = target = clamp(u, FIRST, LAST); draw(); },     // at once, for contact sheets and tests
    destroy,
  };
}
