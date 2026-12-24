/* ============================================================================
   journey-engine.js — scroll-scrubbed camera journey + interactive stage
   Part of the landing-design skill (routes F to I in references/media-pipeline.md).

   Derived from scrub-engine.js in scroll-world (https://github.com/oso95/scroll-world),
   MIT License, Copyright (c) 2026 cyw. The original notice is in
   LICENSE-scroll-world.txt next to this file; keep both when you copy this file.

   Kept from the original (do not remove when adapting):
     - each clip is fetched as a Blob, so it is always seekable even when the host
       does not serve byte ranges;
     - seeks are coalesced (never a new currentTime while the decoder is seeking);
     - the still stays as a poster until the clip paints, and videos are primed on
       the first touch (iOS shows a blank frame otherwise);
     - height-only resizes are ignored on touch devices (URL bar), so the page
       does not jump;
     - seam crossfades, optional connectors, per-section `scroll` and `linger`,
       lazy loading of nearby clips, mobile variants.

   Changed for landing-design:
     - the journey is a CHAPTER of the page: its layers are sticky inside the
       container, and the page continues after it (pricing, FAQ, footer...);
     - accessibility: hidden copy is `inert`, a skip link is expected before the
       container, and under prefers-reduced-motion the journey renders as stacked
       sections in normal flow (still + copy), with no pinning and no video;
     - theming uses the design-spec tokens (--lj-*), no hard-coded colours or fonts;
     - no header, nav, or particles: the page owns its header; atmosphere is opt-in;
     - data saver / 2G: stills only;
     - lifecycle API: mountJourney() returns { destroy, jumpTo, on, mode };
     - `stage` option: the journey ends on an interactive stage (route G).

   USAGE
     const journey = mountJourney(document.getElementById('journey'), {
       diveScroll: 1.3,          // viewport-heights of scroll per scene clip
       connScroll: 0.9,          // ...per connector clip
       crossfade: 0.08,          // seam dissolve width (viewport-heights)
       tail: 0.35,               // scroll (vh) holding the last frame when there is no stage
       keepLastCopy: false,      // no stage: the last scene's copy fades out with the clip's end
       maxClipMB: 10,            // console warning when a fetched clip is larger
       mode: 'auto',             // 'auto' | 'video' | 'stills' (only photos: items arrive finished) | 'stacked'
       headingLevel: 2,          // heading level of each scene title
       focus: { x: 50, y: 42 },  // object-position (%) shared by stills, clips and stage
       focusMobile: { x: 50, y: 46 },
       atmosphere: false,        // soft accent gradient behind the clips
       chrome: { route: true, progress: true, hint: true, counter: true },
       labels: { hint: 'Scroll', route: 'Journey chapters', goTo: 'Go to',
                 prev: 'Previous', next: 'Next', of: 'of' },
       sections: [
         { id, label, accent, still, stillMobile, clip, clipMobile, alt,
           stillSet, stillSetMobile, // optional srcset of the still ('a-1920.webp 1920w, …'). On the
                                 // first section it stays on top of the clip while the page is at
                                 // rest, so the hero is as sharp as the screen (4K stills, 1080p clips)
           scroll: 1.6,          // optional: more scroll = longer dwell in this scene
           linger: 0.45,         // optional 0..0.6: camera settles mid-scene, seams untouched
           eyebrow, title, body, tags: [],
           heading: 1,           // optional: heading level of this title (1 for the hero scene)
                                 // no eyebrow, title or body = a silent scene (camera only, no copy)
           cta: { primary: { label, href }, secondary: { label, href } } },
       ],
       chain: {                              // optional: the camera zooms through a chain of stills drawn on a
                                             // canvas, instead of clips: as sharp as the stills at any screen
                                             // size, exact in both directions, nothing warped. Each frame is a
                                             // restoration of a crop of the previous one (scripts/depth-dolly/
                                             // chain-*.py); keep every scale <= 1.4 for sharp 1440p screens.
         size: [1536, 1024],                 // pixel size the crop boxes are measured in (same for all frames)
         frames: [{ src, srcMobile,          // 3840-wide desktop, about 2560-wide mobile. Frames after the
                    at: [x0, y0, scale] }],  // first carry a feathered alpha border. at = this frame's crop
                                             // box in the previous frame (top-left, scale); none on frame 0
         sway: 0.004,                        // optional drift of the camera (share of the view)
       },                                    // with chain, give each section frames: [from, to] (stations,
                                             // fractions allowed); clips and connectors are not used
       walk: (host, opts) => buildWalk(host, { scene, base: '/journey/walk', ...opts }),
                                             // optional: the same camera through photos laid on a hidden relief
                                             // (photo-walk.js, references/photo-journey.md). Sections take frames:
                                             // [from, to] of its 0..10. Without WebGL the chain takes over, or the
                                             // sections' stills if there is no chain
       connectors: [url | null, ...],        // length = sections.length - 1; null = direct crossfade
       connectorsMobile: [url | null, ...],  // optional, same length
       stage: {                              // optional, route G
         still, stillMobile,                 // = the ACTUAL last frame of the last clip
         alt,                                // alt text of the stage image
         scroll: 1,                          // scroll (vh) the stage stays pinned
         area: { x, y, w, h },               // free area in % of the IMAGE (not the viewport)
         areaMobile: { x, y, w, h },         // optional, for stillMobile
         transition: 'drop',                 // 'drop' | 'fade'
         fade: 0.3,                          // viewport heights of scroll over which the stage fades in
         title,                              // optional heading of the stage
         wordReveal: false,                  // track mode: name and description arrive word by word
         items: [{ id, name, description, price, image, alt, cta: { label, href },
                   enter }],                 // track mode: how this item arrives, scrubbed by the scroll:
                                             // 'spin' 'drop' 'slam' 'rise' 'flip' 'bloom' 'swirl' 'glide' 'skid'
                                             // 'settle' (default 'glide'); give each item its own.
                                             // Items get no CSS filter in track mode: bake the shadow
                                             // into the image (scripts/depth-dolly/plate-shadow.py)
                                             // moment: what happens while it rests, scrubbed: 'sheen'
                                             // (a light sweep), 'steam' (soft puffs), 'bounce' (lands
                                             // with a hop), 'tilt', 'turn'. Or 'parts' with parts: [url]
                                             // (layers, same square canvas as image, dropped one by one
                                             // onto it when it lands, by themselves: going back up it is
                                             // already finished. image is the dish without those parts)
                                             // assemble: () => assembly, instead of parts: it draws the item
                                             // piece by piece until it is its image (photo-assembly.js)
         track: {                            // optional: items advance with the scroll (no clicks needed)
           per: 0.8,                         // viewport heights of scroll per item
           hold: 0.5,                        // scroll held on the last item before the page goes on
           rest: 0.55,                       // optional 0..0.8: share of each item's scroll it rests, still and
                                             // centred (0 = only at one point). Same going up as going down
           snap: false,                      // optional: when the scroll stops between two items, glide to the
                                             // one it was going to
           strip, stripMobile,               // optional long table that pans with the items. Leave it out
                                             // to keep the table still and move only the items (reads as
                                             // one surface; a panning strip reads as a sheet over it)
         },                                  // with track, `scroll` is computed and ignored
       },
     });
     journey.on('section', ({ index, id }) => {});
     journey.on('stage', ({ active }) => {});
     journey.on('item', ({ index, item }) => {});
     journey.jumpTo(2);   // scroll to a scene
     journey.destroy();   // remove listeners, revoke blobs, empty the container

   THEME (CSS custom properties; set them on :root or on the container)
     --lj-canvas  --lj-surface  --lj-text  --lj-muted  --lj-accent  --lj-on-accent
     --lj-border  --lj-radius   --lj-font-display  --lj-font-body
   All but --lj-border have a default, which never wins over the page. Without --lj-border the engine's lines are a faint
   --lj-text; a rule of the page that reads it must set it.
   Set by the engine on .lj-stage__name: --lj-longest, the letters of the longest word of all the names, to size them with.
   Set by the engine on .lj-viewport: the class at-stage, while the scene before the stage is on. Its words already lie on the
   stage: give .lj-stage and .at-stage .lj-copylayer the same colours.
   The styles live in `@layer lj`, so any unlayered page rule wins.

   PAGE REQUIREMENTS
     - Serve over http(s); clips are fetched, so file:// does not work.
     - Do not put `overflow: hidden` on an ancestor of the container (it breaks
       position: sticky). Use `overflow-x: clip` on html/body if you need it.
     - Put a skip link before the container that targets the content after it.
     - Server-rendered pages: put the journey's copy and first still inside the container
       in an element with data-lj-fallback. It is what crawlers and no-JS visitors get;
       the engine hides it while it runs. Give the first scene `heading: 1` when the
       journey opens the page, so the page keeps one h1.
   ========================================================================== */

(function (root) {
  'use strict';

  function mountJourney(container, config) {
    config = config || {};
    const SECTIONS = (config.sections || []).map((s) => Object.assign({}, s));
    const N = SECTIONS.length;
    if (!container || !N) return null;

    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const smallMQ = window.matchMedia('(max-width: 860px)');
    const isMobile = () => coarse || smallMQ.matches;
    // isMobile: how heavy the pictures can be. isTall: which way the screen stands. The stage takes the shape of what comes
    // before it: the walk follows the screen, clips and chains come in two sizes
    const isTall = () => window.innerHeight > window.innerWidth;
    const tallStage = () => (config.walk ? isTall() : isMobile());

    const conn = navigator.connection || {};
    const saveData = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    let MODE = config.mode || 'auto';
    if (MODE === 'auto') MODE = mqReduce.matches ? 'stacked' : (saveData ? 'stills' : 'video');

    const LABELS = Object.assign({ hint: 'Scroll', route: 'Journey chapters', goTo: 'Go to',
      prev: 'Previous', next: 'Next', of: 'of' }, config.labels || {});
    const CHROME = Object.assign({ route: true, progress: true, hint: true, counter: true }, config.chrome || {});
    const HL = Math.min(6, Math.max(2, config.headingLevel || 2));
    const FOCUS = config.focus || { x: 50, y: 42 };
    const FOCUS_M = config.focusMobile || { x: 50, y: 46 };
    const STAGE = config.stage && config.stage.still ? config.stage : null;
    const TRACK = STAGE && STAGE.track && (STAGE.items || []).length ? STAGE.track : null;
    const TRACK_PER = TRACK ? (TRACK.per || 0.8) : 0;
    const STAGE_FADE = STAGE ? (STAGE.fade ?? 0.3) : 0;

    injectCSS();
    container.classList.add('lj-root');
    // Server-rendered fallback (no JS, crawlers): children marked data-lj-fallback stay in the
    // DOM but are hidden while the engine runs, and shown again by destroy().
    const FALLBACK = Array.prototype.filter.call(container.children, (n) => n.hasAttribute('data-lj-fallback'));
    const PAGE_NODES = Array.prototype.slice.call(container.children);   // the page's own children: never removed
    FALLBACK.forEach((n) => { n.hidden = true; });

    // ---- tiny event bus ----
    const handlers = {};
    function on(name, fn) {
      (handlers[name] = handlers[name] || []).push(fn);
      return () => { handlers[name] = (handlers[name] || []).filter((f) => f !== fn); };
    }
    // async, so listeners registered right after mountJourney() still get the first events
    function emit(name, data) { queueMicrotask(() => (handlers[name] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } })); }

    // ---- cleanup registry ----
    const cleanups = [];
    function listen(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    }

    if (MODE === 'stacked') return mountStacked();
    return mountPinned();

    // ========================================================================
    // STACKED MODE — reduced motion (or explicit): normal document flow
    // ========================================================================
    function mountStacked() {
      container.classList.add('lj-root--stacked');
      const list = el('div', 'lj-stack');
      const sceneEls = [];
      SECTIONS.forEach((s, i) => {
        const scene = el('section', 'lj-stack__scene');
        scene.id = s.id ? 'lj-' + s.id : '';
        if (s.accent) scene.style.setProperty('--lj-accent', s.accent);
        const src = (isMobile() && s.stillMobile) ? s.stillMobile : s.still;
        if (src) {
          const fig = el('figure', 'lj-stack__media');
          const img = el('img');
          img.src = src; img.alt = s.alt || ''; img.loading = i === 0 ? 'eager' : 'lazy'; img.decoding = 'async';
          fig.appendChild(img); scene.appendChild(fig);
        }
        scene.appendChild(buildCopy(s, i, 'lj-stack__copy'));
        list.appendChild(scene); sceneEls.push(scene);
      });
      container.appendChild(list);
      let stageApi = null;
      if (STAGE) {
        const wrap = el('section', 'lj-stack__stage');
        list.appendChild(wrap);
        stageApi = buildStage(wrap, { stacked: true });
        stageApi.setActive(true);
      }
      return {
        mode: 'stacked', on,
        jumpTo(i) { const t = sceneEls[i]; if (t) t.scrollIntoView({ block: 'start' }); },
        destroy() { cleanups.forEach((f) => f()); if (stageApi) stageApi.destroy(); teardown(); },
      };
    }

    // ========================================================================
    // PINNED MODE — 'video' (scrubbed clips) or 'stills' (dissolving posters)
    // ========================================================================
    function mountPinned() {
      const CHAIN = MODE === 'video' && config.chain && (config.chain.frames || []).length > 1 ? config.chain : null;
      const WALK = MODE === 'video' && config.walk;
      const useVideo = MODE === 'video' && !CHAIN && !WALK;
      const DIVE_W = config.diveScroll || 1.3;
      const CONN_W = config.connScroll || 0.9;
      const CROSSFADE = (config.crossfade != null) ? config.crossfade : 0.08;
      const MAX_BYTES = (config.maxClipMB || 0) * 1048576;
      const CONNECTORS = config.connectors || [];
      const CONNECTORS_M = config.connectorsMobile || [];
      const TAIL = STAGE
        ? (TRACK ? STAGE_FADE + (STAGE.items.length - 1) * TRACK_PER + (TRACK.hold ?? 0.5) : (STAGE.scroll != null ? STAGE.scroll : 1))
        : (config.tail != null ? config.tail : 0.35);

      // segment chain: dive0, conn0, dive1, ... diveN-1
      const SEGMENTS = [];
      SECTIONS.forEach((s, i) => {
        const dive = { kind: 'dive', si: i, clip: s.clip, clipM: s.clipMobile, still: s.still, stillM: s.stillMobile,
          set: s.stillSet, setM: s.stillSetMobile,
          accent: s.accent, w: s.scroll || DIVE_W, linger: Math.min(0.6, s.linger || 0) };
        SEGMENTS.push(dive); s._seg = dive;
        if (i < N - 1 && CONNECTORS[i]) {
          SEGMENTS.push({ kind: 'conn', si: i, clip: CONNECTORS[i], clipM: CONNECTORS_M[i],
            still: SECTIONS[i + 1].still, stillM: SECTIONS[i + 1].stillMobile, accent: SECTIONS[i + 1].accent, w: CONN_W });
        }
      });
      const NSEG = SEGMENTS.length;

      // ---- DOM ----
      const viewport = el('div', 'lj-viewport');
      const spacer = el('div', 'lj-spacer'); spacer.setAttribute('aria-hidden', 'true');
      if (config.atmosphere) viewport.appendChild(el('div', 'lj-atmos'));
      const stageEl = el('div', 'lj-scenes'); stageEl.setAttribute('aria-hidden', 'true');
      const copyLayer = el('div', 'lj-copylayer');
      viewport.appendChild(stageEl); viewport.appendChild(copyLayer);

      let progressFill = null, hint = null, route = null;
      if (CHROME.progress) {
        const bar = el('div', 'lj-progress'); bar.setAttribute('aria-hidden', 'true');
        progressFill = el('span'); bar.appendChild(progressFill); viewport.appendChild(bar);
      }
      if (CHROME.hint) {
        hint = el('div', 'lj-hint'); hint.setAttribute('aria-hidden', 'true');
        hint.appendChild(el('span', null, LABELS.hint)); hint.appendChild(el('i'));
        viewport.appendChild(hint);
      }
      if (CHROME.route) {
        route = el('nav', 'lj-route'); route.setAttribute('aria-label', LABELS.route);
        viewport.appendChild(route);
      }
      container.appendChild(viewport); container.appendChild(spacer);

      const posFor = () => (isMobile() ? FOCUS_M : FOCUS);
      const objPos = () => posFor().x + '% ' + posFor().y + '%';

      function poster(s) {
        const src = (isMobile() && s.stillM) ? s.stillM : s.still;
        const set = (isMobile() && s.setM) ? s.setM : s.set;
        if (set) { s.img.srcset = set; s.img.sizes = '100vw'; }
        if (src) s.img.src = src;
        s.poster = true;
      }
      SEGMENTS.forEach((s) => {
        const scene = el('div', 'lj-scene');
        const img = el('img', 'lj-scene__still'); img.alt = ''; img.decoding = 'async';
        scene.appendChild(img); stageEl.appendChild(scene);
        Object.assign(s, { el: scene, img, video: null, url: null, hasClip: false, loading: false,
          ready: false, cur: 0, target: 0, visible: false });
        // a chain only needs the first poster; the others wait for a visitor who gets there before it is drawn
        if (!CHAIN || WALK || s === SEGMENTS[0]) poster(s);
      });

      const walkApi = WALK ? WALK(stageEl, {
        isMobile, isTall,
        onReady: () => { stageEl.classList.add('has-chain'); },
        onFail: () => { stageEl.classList.remove('has-chain'); chainApi = CHAIN ? buildChain(stageEl) : null; if (chainApi) chainApi.layout(); read(); },
      }) : null;
      let chainApi = walkApi || (CHAIN ? buildChain(stageEl) : null);

      const copies = [], dots = [];
      SECTIONS.forEach((s, i) => {
        const c = buildCopy(s, i, 'lj-copy');
        c.inert = true; c.setAttribute('aria-hidden', 'true'); c._shown = false;
        copyLayer.appendChild(c); copies.push(c);
        if (route && !s.title && !s.label) { dots.push(null); return; }  // silent, unnamed scene: no dot
        if (route) {
          const dot = el('button', 'lj-route__dot'); dot.type = 'button';
          if (s.accent) dot.style.setProperty('--lj-accent', s.accent);
          dot.setAttribute('aria-label', LABELS.goTo + ': ' + (s.label || s.title || String(i + 1)));
          dot.appendChild(el('span', 'lj-route__label', s.label || ''));
          dot.appendChild(el('i'));
          listen(dot, 'click', () => jumpTo(i));
          route.appendChild(dot); dots.push(dot);
        }
      });

      let stageApi = null, stageWasActive = false;
      if (STAGE) {
        const layer = el('div', 'lj-stagelayer');
        viewport.appendChild(layer);
        stageApi = buildStage(layer, { stacked: false, objPos, posFor,
          // track mode: the buttons scroll the page to an item instead of switching it in place
          scrollToItem: (k) => {
            const top = containerTop() + SEGMENTS[NSEG - 1].end + (STAGE_FADE + k * TRACK_PER) * vh;
            window.scrollTo({ top, behavior: mqReduce.matches ? 'auto' : 'smooth' });
          } });
        stageApi.setActive(false);   // hidden stage must not take focus before it appears
      }

      // ---- math ----
      const lingerEase = (x, L) => { const c = x - 0.5; return (1 - L) * x + L * (4 * c * c * c + 0.5); };
      let vh = window.innerHeight, maxY = 0, activeIndex = -1, ticking = false, running = false, readAt = 0, awake = false;
      let laidOutW = window.innerWidth, userReady = false, destroyed = false, seenY = 0;

      function layout() {
        const was = vh, inside = seenY > 0 && seenY < maxY;
        vh = window.innerHeight;
        laidOutW = window.innerWidth;
        viewport.style.height = vh + 'px';
        let off = 0;
        SEGMENTS.forEach((s) => { s.start = off * vh; off += s.w; s.end = off * vh; });
        maxY = (off + TAIL) * vh;
        spacer.style.height = maxY + 'px';
        const op = objPos();
        SEGMENTS.forEach((s) => { s.img.style.objectPosition = op; if (s.video) s.video.style.objectPosition = op; });
        if (stageApi) stageApi.layout();
        if (chainApi) chainApi.layout();
        // all of it is measured in screen heights: turning the phone leaves the visitor at the same point
        if (vh !== was && inside) window.scrollTo({ top: containerTop() + seenY * vh / was, behavior: 'instant' });
        read();
      }

      function containerTop() { return container.getBoundingClientRect().top + window.scrollY; }
      function jumpTo(i) {
        const seg = SECTIONS[i] && SECTIONS[i]._seg; if (!seg) return;
        const smoothOk = !mqReduce.matches;
        window.scrollTo({ top: containerTop() + seg.start + (seg.end - seg.start) * 0.5, behavior: smoothOk ? 'smooth' : 'auto' });
      }

      function loadClip(s) {
        if (!useVideo || s.loading || !s.clip || destroyed) return;
        s.loading = true;
        const url = (isMobile() && s.clipM) ? s.clipM : s.clip;
        fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status + ' ' + url))))
          .then((blob) => {
            if (destroyed) return;
            if (MAX_BYTES && blob.size > MAX_BYTES) {
              console.warn('[journey] ' + url + ' is ' + (blob.size / 1048576).toFixed(1) + ' MB (budget ' + config.maxClipMB + ' MB)');
            }
            const v = document.createElement('video');
            v.className = 'lj-scene__video';
            v.muted = true; v.playsInline = true; v.preload = 'auto';
            v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
            v.style.objectPosition = objPos();
            s.url = URL.createObjectURL(blob);
            v.src = s.url;
            v.addEventListener('loadedmetadata', () => { s.ready = true; read(); });
            // Hide the poster only once a real frame has painted (iOS paints nothing
            // for a seeked-but-never-played muted video).
            v.addEventListener('seeked', () => { s.el.classList.add('has-clip'); }, { once: true });
            v.addEventListener('loadeddata', () => { try { v.pause(); } catch { /* ignore */ } if (userReady) primeVideo(v); });
            s.el.appendChild(v); s.video = v; s.hasClip = true;
          })
          .catch((err) => { s.loading = false; console.warn('[journey] clip failed, keeping still:', err.message); });
      }

      function wake() { if (!ticking) { ticking = true; requestAnimationFrame(read); } }
      function read() {
        ticking = false;
        if (destroyed) return;
        const now = performance.now(), dt = awake ? (now - readAt) / 1000 : 1 / 60;   // the first frame after a pause is a normal one
        readAt = now; awake = false;
        const yRaw = seenY = -container.getBoundingClientRect().top;
        const y = clamp(yRaw, 0, maxY);
        // at rest on the hero, the full-resolution still covers the clip's first frame
        if (!CHAIN && !WALK && SEGMENTS[0].el && (SEGMENTS[0].set || SEGMENTS[0].setM)) SEGMENTS[0].el.classList.toggle('is-rest', y < 2);
        const fade = Math.max(1, CROSSFADE * vh);
        const lastEnd = SEGMENTS[NSEG - 1].end;
        let ci = 0;
        for (let i = 0; i < NSEG; i++) if (y >= SEGMENTS[i].start) ci = i;

        if (chainApi) {
          // one camera through all the stations: the section under the scroll sets where it is
          const s = SEGMENTS[ci], sec = SECTIONS[s.si];
          const fr = sec.frames || [s.si, s.si + 1];
          const local = clamp((y - s.start) / (s.end - s.start));
          const e = s.linger ? lingerEase(local, s.linger) : local;
          chainApi.setTarget(y < s.start ? fr[0] : fr[0] + (fr[1] - fr[0]) * e);
        }
        const drawn = chainApi && stageEl.classList.contains('has-chain');     // until then the stills show, scene by scene
        for (let i = 0; i < NSEG; i++) {
          const s = SEGMENTS[i];
          if (drawn) { s.visible = false; continue; }
          if (yRaw > s.start - 1.6 * vh && yRaw < s.end + 1.6 * vh) loadClip(s);
          const local = clamp((y - s.start) / (s.end - s.start));
          s.target = s.linger ? lingerEase(local, s.linger) : local;
          let outside = 0;
          if (y < s.start) outside = s.start - y; else if (y > s.end) outside = y - s.end;
          // the last segment holds its final frame through the tail / stage
          if (i === NSEG - 1 && y > s.end) outside = 0;
          const op = smooth(1 - outside / fade);
          s.el.style.opacity = op; s.visible = op > 0.001;
          if (s.visible && !s.poster) poster(s);
          s.el.style.zIndex = (i === ci) ? '20' : String(10 + Math.round(op * 5));
          if (!s.hasClip || !s.ready) {
            const sc = 1 + local * 0.05;   // subtle; Ken Burns is not a default
            s.img.style.transform = 'scale(' + sc.toFixed(3) + ')';
          }
        }

        const at = TRACK ? follow(y - lastEnd, dt) : 0;      // during the fade the first item slides in from off screen (-1 → 0)
        const stageOp = STAGE ? smooth(TRACK ? at + 1 : (y - lastEnd) / Math.max(1, STAGE_FADE * vh)) : 0;

        let veil = 0;
        for (let i = 0; i < N; i++) {
          const seg = SECTIONS[i]._seg;
          const pr = clamp((y - seg.start) / (seg.end - seg.start));
          const before = y < seg.start, after = y > seg.end;
          let cop;
          if (i === 0 && N > 1) cop = after ? 0 : smooth(1 - pr / 0.62);
          else if (i === N - 1) {
            cop = before ? 0 : smooth(pr / 0.4);
            // No stage: the page continues after the journey, so the last copy leaves with the
            // clip's last quarter instead of sitting over the next section (keepLastCopy: true to keep it).
            if (!STAGE && !config.keepLastCopy) cop *= smooth((1 - pr) / 0.25);
          }
          else cop = (before || after) ? 0 : smooth(1 - Math.abs(pr - 0.5) / 0.5);
          if (i === N - 1) cop *= (1 - stageOp);
          const c = copies[i];
          if (!c.classList.contains('lj-copy--silent')) veil = Math.max(veil, cop);
          c.style.opacity = cop;
          c.style.transform = 'translateY(' + ((0.5 - pr) * 3).toFixed(2) + 'vh)';
          const shown = cop > 0.5;
          if (shown !== c._shown) {
            c._shown = shown; c.inert = !shown;
            if (shown) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
          }
        }

        copyLayer.style.setProperty('--lj-veil', veil.toFixed(3));  // the readability gradient follows the copy

        const cur = SEGMENTS[ci];
        const near = clamp(cur.kind === 'dive' ? cur.si
          : (((y - cur.start) / (cur.end - cur.start)) > 0.5 ? cur.si + 1 : cur.si), 0, N - 1);
        if (near !== activeIndex) {
          activeIndex = near;
          viewport.classList.toggle('at-stage', !!STAGE && near === N - 1);
          dots.forEach((d, k) => { if (!d) return; d.classList.toggle('is-active', k === near); if (k === near) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
          const acc = SECTIONS[near].accent;
          if (acc) container.style.setProperty('--lj-accent', acc); else container.style.removeProperty('--lj-accent');
          emit('section', { index: near, id: SECTIONS[near].id });
        }

        if (stageApi) {
          stageApi.setOpacity(stageOp);
          const active = stageOp > 0.5;
          if (active !== stageWasActive) {
            stageWasActive = active; stageApi.setActive(active);
            if (route) route.classList.toggle('is-hidden', active);
            emit('stage', { active });
          }
          if (stageOp > 0 || yRaw > lastEnd - 2 * vh) stageApi.preload();
          if (TRACK) { stageApi.setProgress(at); if (stageApi.play(dt)) { awake = true; wake(); } }
        }

        if (progressFill) progressFill.style.transform = 'scaleX(' + clamp(y / (lastEnd || 1)).toFixed(4) + ')';
        if (hint) hint.style.opacity = clamp(1 - y / (0.5 * vh));
      }

      // track rests: each item holds still around its own point, then a short, eased change
      const REST = clamp(TRACK && TRACK.rest != null ? TRACK.rest : 0, 0, 0.8);
      function restMap(p) {
        if (!REST || p <= 0) return p;
        const n = Math.floor(p), fr = p - n, h = REST / 2;
        return n + (fr < h ? 0 : fr > 1 - h ? 1 : smooth((fr - h) / (1 - REST)));
      }
      // where the stage is `px` after the walk: -1 the bare table, then a whole number for each item at rest
      const stageAt = (px) => (px < STAGE_FADE * vh ? clamp(px / (STAGE_FADE * vh)) - 1
        : restMap(Math.min(STAGE.items.length - 1, (px - STAGE_FADE * vh) / (TRACK_PER * vh))));
      const restPx = (k) => (k < 0 ? -1 : (STAGE_FADE + Math.max(k, 0.1) * TRACK_PER) * vh);

      // track.snap: landing. The stage follows the scroll through a spring. When the scroll slows down between two rests, the
      // stage goes on by itself to the next one, the way the visitor was going. The page is moved there only once everything is
      // still, which changes nothing on screen: the scroll is never taken from the visitor's hands. And it is only moved
      // onwards: a change hardly begun is undone on the stage alone, so that small steps (arrow keys) add up.
      let at = null, speed = 0, lastPx = 0, dir = 1, back = 0, slow = 0, still = 0, land = null, finger = false;
      function follow(px, dt) {
        const to = stageAt(px), d = px - lastPx, n = Math.floor(to), t = to - n;       // t: share of the change already done
        lastPx = px;
        if (!TRACK.snap || at === null) { at = to; return at; }
        if (d * dir > 0) back = 0;
        else if ((back += Math.abs(d)) > 4) { dir = -dir; back = 0; land = null; }      // turned round, not just a tremble
        slow = !finger && Math.abs(d) < 0.3 * vh * dt ? slow + dt : 0;
        still = !finger && !d ? still + dt : 0;
        if (slow > 0.1 && (t || land !== null)) land = (dir > 0 ? t > 0.12 : t > 0.88) ? n + 1 : n;
        else if (!slow && land !== null && (land - to) * dir <= 0) land = null;         // on the move again, and past it
        const goal = land === null ? to : land, w = land === null ? 22 : 8;             // close to the hand, or gliding
        if (Math.abs(goal - at) > 1.5) at = goal - Math.sign(goal - at);                // a jump: only the last item is seen arriving
        const a = at - goal, b = speed + w * a, e = Math.exp(-w * dt);                  // critically damped: no overshoot
        at = goal + (a + b * dt) * e; speed = (b - w * (a + b * dt)) * e;
        const there = Math.abs(at - goal) < 5e-4 && Math.abs(speed) < 5e-3;
        if (there) { at = goal; speed = 0; }
        const ahead = land !== null && (restPx(land) - px) * dir > 0;
        if (there && ahead && still > 0.15) {
          lastPx = restPx(land); land = null;
          window.scrollTo({ top: containerTop() + SEGMENTS[NSEG - 1].end + lastPx, behavior: 'instant' });
        } else if (!there || ahead || (t && land === null && !finger)) { awake = true; wake(); }
        return at;
      }
      if (TRACK && TRACK.snap) {
        // listened to on the element touched: if it is a word of a title that changes meanwhile, it is no longer in the page
        // when the finger leaves, and window never hears about it. Not `once`: with two fingers on it, the first to leave would
        // take the listener away
        const leave = (e) => { finger = e.touches.length > 0; wake(); };
        listen(window, 'touchstart', (e) => {
          finger = true;
          ['touchend', 'touchcancel'].forEach((type) => e.target.addEventListener(type, leave, { passive: true }));
        }, { passive: true });
      }

      // ---- chain: a camera through a chain of stills, drawn on a canvas ----
      function buildChain(host) {
        const FW = CHAIN.size[0], FH = CHAIN.size[1];
        const SWAY = CHAIN.sway != null ? CHAIN.sway : 0.004;
        const mobile = isMobile();
        // frame k covers world (frame 0 pixels) [O, O + size / S]
        const F = CHAIN.frames.map((f) => ({ src: (mobile && f.srcMobile) ? f.srcMobile : f.src, at: f.at,
          ox: 0, oy: 0, S: 1, img: null, bmp: null, loading: false }));
        for (let k = 1; k < F.length; k++) {
          const a = F[k].at || [0, 0, 1], p = F[k - 1];
          F[k].ox = p.ox + a[0] / p.S; F[k].oy = p.oy + a[1] / p.S; F[k].S = p.S * a[2];
        }
        const LAST = F.length - 1;
        const MAXZ = Math.max(1.05, ...F.slice(1).map((f) => (f.at || [0, 0, 1])[2]));
        const canvas = el('canvas', 'lj-chain'); canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);
        const ctx = canvas.getContext('2d', { alpha: false });
        let cur = 0, target = 0, cw = 0, ch = 0, live = false, drawnOnce = false, loop = false;

        function fetchFrame(k) {
          const f = F[k]; if (!f || f.bmp || f.loading) return;
          f.loading = true;
          const done = () => { f.loading = false; draw(true); };
          // fetch + createImageBitmap decodes off the main thread (an <img> decode can stall a frame)
          const viaImg = () => { const im = new Image(); im.decoding = 'async'; im.src = f.src; return im.decode().then(() => im); };
          (window.createImageBitmap
            ? fetch(f.src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).then((bl) => createImageBitmap(bl).then((b) => {
              // no bigger than the screen needs: the camera magnifies a frame up to its step's scale
              const need = Math.round((canvas.width || window.innerWidth) * MAXZ);
              if (b.width <= need * 1.1) return b;
              return createImageBitmap(b, { resizeWidth: need, resizeHeight: Math.round(b.height * need / b.width), resizeQuality: 'high' })
                .then((r) => { b.close(); return r; }, () => b);
            })).catch(viaImg)
            : viaImg())
            .then((b) => { if (destroyed) { if (b.close) b.close(); return; } f.bmp = b; done(); })
            .catch(() => { f.loading = false; });
        }
        // decode a window around the camera; release the rest (big bitmaps cost memory)
        function windowAround(k) {
          for (let j = 0; j <= LAST; j++) {
            if (j >= k - 1 && j <= k + 2) fetchFrame(j);
            else if (F[j].bmp && F[j].bmp.close) { F[j].bmp.close(); F[j].bmp = null; }
          }
        }
        // the view at station k: like object-fit: cover with the focus, inside frame k
        function station(k) {
          const a = cw / ch, f = F[k], fo = posFor();
          let w = FW, h = FW / a; if (h > FH) { h = FH; w = FH * a; }
          return { x: f.ox + (FW - w) * fo.x / 100 / f.S, y: f.oy + (FH - h) * fo.y / 100 / f.S, w: w / f.S, h: h / f.S };
        }
        function view(u) {
          const k = Math.min(Math.floor(u), LAST - 1), t = u - k;
          const A = station(k), B = station(k + 1);
          if (u >= LAST) return { r: B, k: LAST, t: 0 };
          const q = A.w / B.w, g = Math.pow(q, -t);
          let x, y;
          if (Math.abs(q - 1) < 1e-3) { x = A.x + (B.x - A.x) * t; y = A.y + (B.y - A.y) * t; }
          else {   // zoom about the fixed point the two views share: a straight walk, no drift
            const fx = (B.x - A.x / q) / (1 - 1 / q), fy = (B.y - A.y / q) / (1 - 1 / q);
            x = fx + (A.x - fx) * g; y = fy + (A.y - fy) * g;
          }
          const r = { x, y, w: A.w * g, h: A.h * g };
          if (SWAY && u > 0) {     // a slow drift, kept inside frame k
            const amp = SWAY * Math.min(1, u);
            const f = F[k];
            r.x = clamp(r.x + amp * r.w * Math.sin(u * 2.1), f.ox, f.ox + FW / f.S - r.w);
            r.y = clamp(r.y + amp * 0.6 * r.h * Math.sin(u * 1.7 + 1), f.oy, f.oy + FH / f.S - r.h);
          }
          return { r, k, t };
        }
        function paint(f, r, s, alpha) {
          if (!f.bmp) return false;
          ctx.globalAlpha = alpha;
          ctx.drawImage(f.bmp, (f.ox - r.x) * s, (f.oy - r.y) * s, FW / f.S * s, FH / f.S * s);
          return true;
        }
        function draw(force) {
          if (!cw) return;
          const v = view(clamp(cur, 0, LAST));
          windowAround(v.k);
          const s = canvas.width / v.r.w;
          // the deepest decoded frame that covers the view, then the next one dissolving in
          let base = v.k; while (base > 0 && !F[base].bmp) base--;
          if (!F[base].bmp) return;
          ctx.globalAlpha = 1;
          paint(F[base], v.r, s, 1);
          if (base === v.k && v.k < LAST) {
            const a = smooth(clamp((v.t - 0.05) / 0.55));
            if (a > 0.001) paint(F[v.k + 1], v.r, s, a);
          }
          ctx.globalAlpha = 1;
          if (!drawnOnce) { drawnOnce = true; host.classList.add('has-chain'); }
          if (force && !loop) kick();
        }
        function tick() {
          if (destroyed || !live) { loop = false; return; }
          const d = target - cur;
          cur = Math.abs(d) < 1e-4 ? target : cur + d * 0.22;
          draw(false);
          if (cur !== target) requestAnimationFrame(tick); else loop = false;
        }
        function kick() { if (!loop) { loop = true; requestAnimationFrame(tick); } }
        function resize() {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          cw = host.clientWidth || window.innerWidth; ch = host.clientHeight || window.innerHeight;
          canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          draw(false);
        }
        fetchFrame(0);
        return {
          setTarget(u) { target = clamp(u, 0, LAST); live = true; kick(); },
          layout: resize,
          destroy() { live = false; F.forEach((f) => { if (f.bmp && f.bmp.close) f.bmp.close(); }); },
        };
      }

      function raf() {
        if (!running || destroyed) return;
        const eps = isMobile() ? 0.02 : 0.008;   // coarser seek step on phones = fewer decodes
        for (let i = 0; i < NSEG; i++) {
          const s = SEGMENTS[i];
          if (!s.hasClip || !s.ready || !s.video) continue;
          if (s.video.seeking) continue;                  // coalesce seeks
          if (!s.visible && Math.abs(s.cur - s.target) < 0.002) continue;
          s.cur += (s.target - s.cur) * 0.18;
          const dur = s.video.duration || 1;
          const t = clamp(s.cur, 0, 0.999) * dur;
          if (Math.abs(s.video.currentTime - t) > eps) { try { s.video.currentTime = t; } catch { /* ignore */ } }
        }
        requestAnimationFrame(raf);
      }
      function start() { if (!running && useVideo) { running = true; requestAnimationFrame(raf); } }
      function stop() { running = false; }

      function primeVideo(v) {
        if (!isMobile() || !v) return;
        try { const p = v.play(); if (p && p.then) p.then(() => { try { v.pause(); } catch { /* ignore */ } }).catch(() => {}); } catch { /* ignore */ }
      }
      function onFirstGesture() {
        if (userReady) return;
        userReady = true;
        SEGMENTS.forEach((s) => primeVideo(s.video));
      }
      listen(window, 'pointerdown', onFirstGesture, { once: true, passive: true });
      listen(window, 'touchstart', onFirstGesture, { once: true, passive: true });

      listen(window, 'scroll', wake, { passive: true });
      // URL bar show/hide fires resize on phones: relayout only when the width changes.
      listen(window, 'resize', () => { if (coarse && window.innerWidth === laidOutW) return; layout(); });
      listen(window, 'orientationchange', layout);
      listen(window, 'load', layout);

      // Work only while the chapter is near the viewport.
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { start(); read(); } else stop(); });
      }, { rootMargin: '100% 0px 100% 0px' });
      io.observe(container);
      cleanups.push(() => io.disconnect());

      // Switching reduced motion on at runtime: remount in stacked mode.
      const onReduce = () => {
        if (!mqReduce.matches || config.mode === 'video') return;
        api.destroy();
        const next = mountJourney(container, Object.assign({}, config, { mode: 'stacked' }));
        Object.keys(handlers).forEach((name) => handlers[name].forEach((fn) => next.on(name, fn)));
        Object.assign(api, next);
      };
      listen(mqReduce, 'change', onReduce);

      layout();

      const api = {
        mode: MODE, on, jumpTo,
        destroy() {
          if (destroyed) return;
          destroyed = true; stop();
          cleanups.forEach((f) => f());
          SEGMENTS.forEach((s) => { if (s.url) URL.revokeObjectURL(s.url); });
          if (stageApi) stageApi.destroy();
          if (chainApi) chainApi.destroy();
          teardown();
        },
      };
      return api;
    }

    // ========================================================================
    // COPY
    // ========================================================================
    function buildCopy(s, i, cls) {
      // A scene with no eyebrow, title or body is silent: the camera moves, no copy (and no h tag).
      if (!s.title && !s.eyebrow && !s.body) return el('div', cls + ' lj-copy--silent');
      const c = el('article', cls);
      if (s.accent) c.style.setProperty('--lj-accent', s.accent);
      const hid = 'lj-h-' + (s.id || i) + '-' + uid();
      c.setAttribute('aria-labelledby', hid);
      if (CHROME.counter) {
        const num = el('span', 'lj-copy__num', pad(i + 1) + ' / ' + pad(N));
        num.setAttribute('aria-hidden', 'true'); c.appendChild(num);
      }
      if (s.eyebrow) c.appendChild(el('p', 'lj-copy__eyebrow', s.eyebrow));
      const lvl = s.heading ? Math.min(6, Math.max(1, s.heading)) : HL;
      const h = el('h' + lvl, 'lj-copy__title', s.title || s.label || '');
      h.id = hid; c.appendChild(h);
      if (s.body) c.appendChild(el('p', 'lj-copy__body', s.body));
      if (s.tags && s.tags.length) {
        const ul = el('ul', 'lj-copy__tags');
        s.tags.forEach((t) => ul.appendChild(el('li', null, t)));
        c.appendChild(ul);
      }
      if (s.cta) c.appendChild(buildCta(s.cta));
      return c;
    }
    function buildCta(cta) {
      const wrap = el('div', 'lj-cta');
      if (cta.primary) { const a = el('a', 'lj-btn lj-btn--primary', cta.primary.label); a.href = cta.primary.href || '#'; wrap.appendChild(a); }
      if (cta.secondary) { const a = el('a', 'lj-btn lj-btn--ghost', cta.secondary.label); a.href = cta.secondary.href || '#'; wrap.appendChild(a); }
      return wrap;
    }

    // ========================================================================
    // STAGE — route G: the journey ends on an interactive stage
    // ========================================================================
    function buildStage(host, opts) {
      const items = STAGE.items || [];
      const transition = STAGE.transition === 'fade' ? 'fade' : 'drop';
      const box = el('div', 'lj-stage');
      box.setAttribute('role', 'region');
      box.setAttribute('aria-roledescription', 'carousel');
      box.setAttribute('aria-label', STAGE.title || 'Stage');
      box.dataset.transition = transition;
      const track = TRACK && !opts.stacked;
      const axis = () => (tallStage() ? 'y' : 'x');
      if (track) box.dataset.track = axis();

      const media = el('div', 'lj-stage__media');
      const img = el('img', 'lj-stage__still');
      const still = () => (tallStage() && STAGE.stillMobile) || STAGE.still;
      img.src = still();
      img.alt = STAGE.alt || ''; img.decoding = 'async';
      if (!opts.stacked) img.style.objectPosition = opts.objPos();
      media.appendChild(img);
      let strip = null;
      if (track && (TRACK.strip || TRACK.stripMobile)) {
        strip = el('img', 'lj-stage__strip');
        strip.alt = ''; strip.decoding = 'async'; strip.setAttribute('aria-hidden', 'true');
        strip.dataset.src = (isMobile() && TRACK.stripMobile) ? TRACK.stripMobile : (TRACK.strip || TRACK.stripMobile);
        media.appendChild(strip);
      }
      const area = el('div', 'lj-stage__area');
      media.appendChild(area);
      box.appendChild(media);

      const itemEls = items.map((it) => {
        const im = el('img', 'lj-stage__item');
        im.alt = ''; im.decoding = it.assemble ? 'sync' : 'async'; im.dataset.src = it.image || '';   // sync: it takes over from a canvas, without a blank frame
        im.setAttribute('aria-hidden', 'true');
        area.appendChild(im); return im;
      });
      // Track mode: each item's moment layer moves with it (parts, sheen, steam). No CSS filters:
      // iOS Safari can paint a transformed, filtered layer as a blank box.
      const assembly = (it) => {
        if (!it.assemble || MODE === 'stills') return it.parts ? dropParts(it.parts) : null;
        try { return it.assemble(); } catch (e) { console.error('[journey] ' + it.id + ' cannot be assembled: only its image is shown.', e); return null; }
      };
      const fxEls = items.map((it) => {
        if (!track || !(it.moment || it.assemble || (it.parts && it.parts.length))) return null;
        const fx = el('div', 'lj-stage__fx'); fx.setAttribute('aria-hidden', 'true');
        fx.assembly = assembly(it);
        if (fx.assembly) { fx.appendChild(fx.assembly.el); fx.g = 1; }
        if (it.moment === 'sheen') {
          fx.sheen = el('div', 'lj-stage__sheen');
          const m = 'url("' + it.image + '")';
          fx.sheen.style.webkitMaskImage = m; fx.sheen.style.maskImage = m;
          fx.appendChild(fx.sheen);
        }
        if (it.moment === 'steam') {
          fx.steam = el('div', 'lj-stage__steam');
          for (let j = 0; j < 4; j++) fx.steam.appendChild(el('span'));
          fx.appendChild(fx.steam);
        }
        area.appendChild(fx); return fx;
      });

      const panel = el('div', 'lj-stage__panel');
      if (STAGE.title) panel.appendChild(el('h' + HL, 'lj-stage__title', STAGE.title));
      const info = el('div', 'lj-stage__info'); info.setAttribute('aria-live', 'polite');
      const name = el('h' + Math.min(6, HL + 1), 'lj-stage__name');
      name.style.setProperty('--lj-longest', Math.max(1, ...items.flatMap((it) => (it.name || '').split(/\s+/)).map((w) => w.length)));
      const desc = el('p', 'lj-stage__desc');
      const price = el('p', 'lj-stage__price');
      const itemCta = el('div', 'lj-cta');
      info.appendChild(name); info.appendChild(desc); info.appendChild(price); info.appendChild(itemCta);
      panel.appendChild(info);

      const controls = el('div', 'lj-stage__controls');
      const prev = el('button', 'lj-stage__btn', '←'); prev.type = 'button'; prev.setAttribute('aria-label', LABELS.prev);
      const count = el('span', 'lj-stage__count'); count.setAttribute('aria-hidden', 'true');
      const next = el('button', 'lj-stage__btn', '→'); next.type = 'button'; next.setAttribute('aria-label', LABELS.next);
      controls.appendChild(prev); controls.appendChild(count); controls.appendChild(next);
      if (items.length > 1) panel.appendChild(controls);
      if (STAGE.cta) panel.appendChild(buildCta(STAGE.cta));
      box.appendChild(panel);
      host.appendChild(box);

      let index = -1, preloaded = false, active = false, progress = 0, pan = 0, cover = null, fadeOp = 1, words = [];
      function preload() {
        if (preloaded) return; preloaded = true;
        itemEls.forEach((im) => { if (im.dataset.src) im.src = im.dataset.src; });
        if (strip) strip.src = strip.dataset.src;
      }
      // Entrance of an arriving item; a = 1 one item away, 0 at rest. Scrubbed, so reversible.
      const ENTER = {
        glide: (a) => 'rotate(' + (a * 10) + 'deg)',
        spin: (a) => 'rotate(' + (-a * 150) + 'deg) scale(' + (1 - 0.35 * a) + ')',
        swirl: (a) => 'rotate(' + (a * 220) + 'deg) scale(' + (1 - 0.55 * a) + ')',
        drop: (a) => 'translateY(' + (-a * 70) + '%) scale(' + (1 + 0.25 * a) + ')',
        slam: (a) => 'scale(' + (1 + 0.6 * a) + ')',
        rise: (a) => 'translateY(' + (a * 45) + '%) scale(' + (0.8 + 0.2 * (1 - a)) + ')',
        flip: (a) => 'perspective(1000px) rotateY(' + (a * 85) + 'deg)',
        bloom: (a) => 'scale(' + (0.5 + 0.5 * (1 - a)) + ')',
        settle: (a) => 'scale(' + (1 + 0.3 * a) + ') rotate(' + (-a * 14) + 'deg)',
        skid: (a, ax) => 'translate' + ax + '(' + (a * 35) + '%) rotate(' + (-a * 24) + 'deg)',
      };
      // Moment of an item around its rest position (dk = 0), scrubbed by the scroll.
      function moment(kind, dk) {
        if (kind === 'bounce') {                   // lands with a small hop and squash
          const h = dk > 0 && dk < 0.3 ? Math.sin(Math.PI * dk / 0.3) : 0;
          return ' translateY(' + (-h * 7).toFixed(2) + '%) scale(' + (1 + h * 0.05).toFixed(4) + ',' + (1 - h * 0.03).toFixed(4) + ')';
        }
        if (kind === 'tilt' && Math.abs(dk) < 0.8) // the plate tips towards you as you pass it
          return ' perspective(1100px) rotateX(' + (dk * 22).toFixed(2) + 'deg) rotateY(' + (-dk * 14).toFixed(2) + 'deg)';
        if (kind === 'turn') return ' rotate(' + (-dk * 32).toFixed(2) + 'deg)';
        return '';
      }
      function applyFx(fx, dk) {
        const rest = 1 - smooth(Math.abs(dk) / 0.4);          // 1 at rest, 0 from 0.4 away
        if (fx.sheen) {
          const sw = clamp((0.4 - dk) / 0.8);                // the light crosses once, left to right
          fx.sheen.style.backgroundPosition = (120 - sw * 140).toFixed(1) + '% 0';
          fx.sheen.style.opacity = String(rest);
        }
        if (fx.steam) fx.steam.style.opacity = String(rest * 0.9 * (fx.assembly ? smooth(fx.g * 5 - 4) : 1));
      }
      // Assembly of an item: { el, seconds, ready, alone, load(), free(), layout(w, h), draw(g) }, g from 0 (empty) to 1 (finished).
      // alone: it draws the whole item, so the photo hides meanwhile. This one drops layers that cover the whole box: seen from
      // above, what falls starts nearer the camera, so it is bigger and further from the centre.
      function dropParts(urls) {
        const holder = el('div'), n = urls.length;
        const parts = urls.map(() => { const pi = el('img', 'lj-stage__part'); pi.alt = ''; pi.decoding = 'async'; holder.appendChild(pi); return pi; });
        return { el: holder, seconds: 1.3, get ready() { return parts.every((pi) => pi.naturalWidth); },
          load() { return Promise.all(parts.map((pi, j) => { pi.src ||= urls[j]; return pi.decode(); })); },
          free() {}, layout() {},
          draw(g) {
            parts.forEach((pi, j) => {
              const l = clamp(g * (1 + 0.55 * (n - 1)) - 0.55 * j);
              pi.style.transform = 'scale(' + (1 / (1 - 0.36 * (1 - l * l))).toFixed(4) + ')';
              pi.style.opacity = String(clamp(l * 4));
            });
          } };
      }
      // An item assembles by itself when it lands. Coming back up it is already finished, and it only starts again after
      // leaving the screen the way it came. Its parts are fetched two items before and let go when it is left behind (if one is
      // missing, the item is simply shown finished), and only the next item holds a canvas while it waits. After a hiccup it goes
      // on from where it was. Returns whether something is still moving.
      function play(dt) {
        let busy = false;
        fxEls.forEach((fx, k) => {
          if (!fx || !fx.assembly) return;
          const dk = k - clamp(progress, -1, items.length - 1), far = dk > 1.7; let g = fx.g;
          const near = dk > -0.9 && dk < 3;
          if (near !== !!fx.near) { fx.near = near; if (near) fx.assembly.load().then(() => play(0), () => {}); else fx.assembly.free(); }
          if (dk >= 1) fx.on = fx.assembly.ready && MODE !== 'stills'; // decided out of sight, so it never empties before their eyes
          if (!fx.on || dk <= -0.9 || far) g = 1;
          else if (dk >= 1 || fx.far) g = 0;
          else if (g < 1 && (g || dk < 0.06)) { g = Math.min(1, g + Math.min(dt, 0.2) / fx.assembly.seconds * (dk < -0.05 ? 4 : 1)); busy = busy || g < 1; }
          fx.far = far;
          const state = g <= 0 ? 'empty' : g < 1 ? 'playing' : 'done';
          if (g === fx.g && fx.dataset.assembly) return;
          fx.g = g; if (fx.dataset.assembly !== state) fx.dataset.assembly = state;
          fx.assembly.draw(g); applyFx(fx, dk);
          if (fx.assembly.alone) itemEls[k].style.visibility = g < 1 ? 'hidden' : '';
        });
        return busy;
      }
      // Track mode: the camera pans along the table; items sit on it, `pan` px apart.
      function applyTrack() {
        if (!track) return;
        const p = clamp(progress, -1, items.length - 1);
        const d = axis() === 'x' ? 'X' : 'Y';
        if (strip && strip.naturalWidth) strip.style.transform = 'translate' + d + '(' + (-p * pan).toFixed(1) + 'px)';
        itemEls.forEach((im, k) => {
          const dk = k - p;
          let t = 'translate' + d + '(' + (dk * pan).toFixed(1) + 'px)';
          if (dk > 0.001) {                          // arriving: its own entrance
            const a = smooth(dk);
            const kind = ENTER[items[k].enter] ? items[k].enter : 'glide';
            t += ' ' + ENTER[kind](+a.toFixed(4), d);
          } else if (dk < -0.001) {                  // leaving: recede along the table
            t += ' scale(' + (1 - 0.12 * clamp(-dk)).toFixed(4) + ')';
          }
          t += moment(items[k].moment, dk);
          im.style.transform = t;
          // solid while on screen: a see-through dish reads as a ghost. Only the far ones are hidden.
          const op = String(clamp((1.6 - Math.abs(dk)) / 0.3));
          im.style.opacity = op;
          const fx = fxEls[k];
          if (fx) { fx.style.transform = t; fx.style.opacity = op; applyFx(fx, dk); }
        });
        const i = Math.max(0, Math.round(p));
        if (i !== index) show(i);
        const r = 1 - smooth(Math.abs(p - i) * 2);     // the words leave over the first half of the change
        if (words.length) {
          // the words arrive one after another with the dish, and leave with it
          panel.style.opacity = String(fadeOp);
          const W = words.length;
          words.forEach((w, j) => {
            const o = smooth(clamp(r * (1 + W * 0.12) - j * 0.12));
            w.style.opacity = o.toFixed(3);
            w.style.transform = 'translateY(' + ((1 - o) * 0.6).toFixed(3) + 'em)';
          });
        } else {
          // the panel steps back while a dish arrives, so the entrance is not hidden behind it
          panel.style.opacity = (fadeOp * (0.2 + 0.8 * r)).toFixed(3);
        }
      }
      function layoutStrip() {
        if (!track || !cover) return;
        const n = items.length, W = media.clientWidth, H = media.clientHeight;
        const x = axis() === 'x';
        box.dataset.track = axis();
        if (strip && strip.naturalWidth) {
          // the strip starts exactly where the still is drawn, at the still's scale
          const sh = x ? cover.dh : strip.naturalHeight * (cover.dw / strip.naturalWidth);
          const sw = x ? strip.naturalWidth * (cover.dh / strip.naturalHeight) : cover.dw;
          Object.assign(strip.style, { left: cover.ox + 'px', top: cover.oy + 'px', width: sw + 'px', height: sh + 'px' });
          const room = x ? (sw + cover.ox - W) : (sh + cover.oy - H);
          pan = Math.max(0, room) / Math.max(1, n - 1);
          img.style.opacity = '0';
        } else {
          // no strip: items glide over a fixed table, one in view at rest: the previous one has just left the screen, and the
          // next one, even turned, has not come in yet
          const size = Math.min(area.offsetWidth, area.offsetHeight);
          pan = x ? area.offsetLeft + (area.offsetWidth + size) / 2 : Math.max(H, H - area.offsetTop - area.offsetHeight / 2 + 0.6 * size);
        }
        applyTrack();
      }
      function show(i) {
        if (!items.length) return;
        i = (i + items.length) % items.length;
        if (i === index) return;
        preload();
        itemEls.forEach((im, k) => im.classList.toggle('is-current', k === i));
        const it = items[i];
        name.textContent = it.name || '';
        desc.textContent = it.description || '';
        words = [];
        if (track && STAGE.wordReveal) {
          [name, desc].forEach((node) => {
            const txt = node.textContent; node.textContent = '';
            txt.split(/(\s+)/).forEach((part) => {
              if (/^\s+$/.test(part)) { node.appendChild(document.createTextNode(part)); return; }
              if (!part) return;
              const w = el('span', 'lj-word', part); node.appendChild(w); words.push(w);
            });
          });
        }
        price.textContent = it.price || '';
        price.hidden = !it.price;
        itemCta.textContent = '';
        if (it.cta) { const a = el('a', 'lj-btn lj-btn--primary', it.cta.label); a.href = it.cta.href || '#'; itemCta.appendChild(a); }
        count.textContent = (i + 1) + ' ' + LABELS.of + ' ' + items.length;
        index = i;
        emit('item', { index: i, item: it });
      }
      const go = (d) => {
        if (track && opts.scrollToItem) { opts.scrollToItem(clamp(index + d, 0, items.length - 1)); return; }
        show(index + d);
      };
      prev.addEventListener('click', () => go(-1));
      next.addEventListener('click', () => go(1));
      box.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      });
      let px = null;
      area.addEventListener('pointerdown', (e) => { px = e.clientX; });
      area.addEventListener('pointerup', (e) => {
        if (px == null || track) return; const dx = e.clientX - px; px = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      });

      // Place the free area in px over the image box that object-fit: cover draws.
      function layoutArea() {
        if (img.getAttribute('src') !== still()) { img.src = still(); return; }      // turned round: laid out when it loads
        const a = (tallStage() && STAGE.areaMobile) || STAGE.area || { x: 30, y: 35, w: 40, h: 35 };
        if (opts.stacked) {
          Object.assign(area.style, { left: a.x + '%', top: a.y + '%', width: a.w + '%', height: a.h + '%' });
          return;
        }
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const W = media.clientWidth, H = media.clientHeight;
        if (!iw || !ih || !W || !H) return;
        img.style.objectPosition = opts.objPos();
        const sc = Math.max(W / iw, H / ih);
        const dw = iw * sc, dh = ih * sc;
        const f = opts.posFor();
        const ox = (W - dw) * (f.x / 100), oy = (H - dh) * (f.y / 100);
        // the part of the area that this screen shows: the item is whole on any of them
        const m = 0.02 * Math.min(W, H), x0 = Math.max(m, ox + dw * a.x / 100), y0 = Math.max(m, oy + dh * a.y / 100);
        const x1 = Math.min(W - m, ox + dw * (a.x + a.w) / 100), y1 = Math.min(H - m, oy + dh * (a.y + a.h) / 100);
        Object.assign(area.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
        cover = { ox, oy, dw, dh };
        fxEls.forEach((fx) => { if (fx && fx.assembly) { fx.assembly.layout(area.clientWidth, area.clientHeight); if (fx.g < 1) fx.assembly.draw(fx.g); } });
        layoutStrip();
        play(0);                                  // an assembly is only ready once it knows its size
      }
      img.addEventListener('load', layoutArea);
      if (strip) strip.addEventListener('load', layoutStrip);

      show(0);
      return {
        preload,
        layout: layoutArea,
        play,
        setProgress(p) { if (p !== progress) { progress = p; applyTrack(); } },
        setOpacity(op) {
          box.classList.toggle('is-visible', op > 0.999);
          if (!track) { box.style.opacity = op; return; }
          // track: the table and the panel fade in; the items never do (they slide in solid)
          box.style.opacity = op > 0 ? '1' : '0';
          // the items live inside media: fade only the table images under them
          img.style.opacity = (strip && strip.naturalWidth) ? 0 : op; if (strip) strip.style.opacity = op;
          fadeOp = op; applyTrack();
        },
        setActive(on) {
          active = on;
          box.classList.toggle('is-active', on);
          box.inert = !on;
          if (on) { box.removeAttribute('aria-hidden'); preload(); layoutArea(); } else box.setAttribute('aria-hidden', 'true');
        },
        get active() { return active; },
        destroy() { fxEls.forEach((fx) => { if (fx && fx.assembly) fx.assembly.free(); }); },
      };
    }

    // ---- helpers ----
    function teardown() {
      Array.prototype.slice.call(container.children).forEach((n) => { if (PAGE_NODES.indexOf(n) < 0) n.remove(); });
      FALLBACK.forEach((n) => { n.hidden = false; });
      container.classList.remove('lj-root', 'lj-root--stacked');
      container.style.removeProperty('--lj-accent');
    }
  }

  let _uid = 0;
  function uid() { return (++_uid).toString(36); }
  function clamp(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function injectCSS() {
    if (document.getElementById('lj-css')) return;
    const css = `
.lj-root{--lj-line:var(--lj-border,color-mix(in srgb,var(--lj-text) 16%,transparent));position:relative;color:var(--lj-text);font-family:var(--lj-font-body);background:var(--lj-canvas);}
.lj-viewport{position:sticky;top:0;height:100vh;overflow:hidden;z-index:1;}
.lj-spacer{pointer-events:none;}
.lj-atmos{position:absolute;inset:0;background:radial-gradient(70% 50% at 70% 15%,color-mix(in srgb,var(--lj-accent) 18%,transparent),transparent 70%);}
.lj-scenes{position:absolute;inset:0;}
.lj-chain{position:absolute;inset:0;width:100%;height:100%;z-index:25;display:block;opacity:0;transition:opacity .25s;}
.lj-scenes.has-chain .lj-chain{opacity:1;}
.lj-scene{position:absolute;inset:0;opacity:0;overflow:hidden;will-change:opacity;}
/* covered by the canvas once it has faded in: no memory for them */
.lj-scenes.has-chain .lj-scene{visibility:hidden;transition:visibility 0s .3s;}
.lj-scene__still,.lj-scene__video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.lj-scene__still{will-change:transform;} .lj-scene.has-clip .lj-scene__still{opacity:0;} .lj-scene__video{z-index:1;}
.lj-scene.is-rest .lj-scene__still{opacity:1;z-index:2;}
.lj-copylayer{position:absolute;inset:0;z-index:30;pointer-events:none;}
.lj-copylayer::before{content:"";position:absolute;inset:0;width:min(58vw,780px);opacity:var(--lj-veil,1);
  background:linear-gradient(90deg,var(--lj-canvas) 0%,color-mix(in srgb,var(--lj-canvas) 70%,transparent) 45%,transparent 100%);}
.lj-copy{position:absolute;left:clamp(20px,5vw,72px);top:50%;translate:0 -50%;width:min(42vw,480px);opacity:0;will-change:opacity,transform;}
.lj-copy:not([inert]){pointer-events:auto;}
.lj-copy__num{font-family:ui-monospace,Menlo,monospace;font-size:.74rem;letter-spacing:.12em;color:var(--lj-muted);}
.lj-copy__eyebrow{margin:16px 0 0;font-weight:600;font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:var(--lj-accent);}
.lj-copy__title{font-family:var(--lj-font-display);font-weight:600;font-size:clamp(2rem,4.4vw,3.6rem);line-height:1.02;margin:10px 0 0;letter-spacing:-.01em;color:var(--lj-text);}
.lj-copy__body{margin:16px 0 0;font-size:clamp(1rem,1.25vw,1.15rem);line-height:1.55;color:var(--lj-text);max-width:42ch;}
.lj-copy__tags{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0;padding:0;}
.lj-copy__tags li{font-size:.82rem;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid var(--lj-line);background:color-mix(in srgb,var(--lj-canvas) 80%,transparent);}
.lj-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px;}
.lj-btn{display:inline-flex;align-items:center;min-height:44px;text-decoration:none;font-weight:600;font-size:.95rem;padding:0 22px;border-radius:var(--lj-radius);transition:transform .2s;}
.lj-btn--primary{color:var(--lj-on-accent);background:var(--lj-accent);}
.lj-btn--ghost{color:var(--lj-text);border:1.5px solid var(--lj-line);}
.lj-btn:hover{transform:translateY(-2px);}
.lj-btn:focus-visible,.lj-route__dot:focus-visible,.lj-stage__btn:focus-visible{outline:3px solid var(--lj-accent);outline-offset:3px;}
.lj-progress{position:absolute;top:0;left:0;right:0;height:3px;z-index:40;background:color-mix(in srgb,var(--lj-accent) 14%,transparent);}
.lj-progress span{display:block;height:100%;transform-origin:0 50%;transform:scaleX(0);background:var(--lj-accent);}
.lj-route{position:absolute;right:clamp(12px,2.4vw,30px);top:50%;z-index:40;transform:translateY(-50%);display:flex;flex-direction:column;gap:18px;transition:opacity .3s;}
.lj-route.is-hidden{opacity:0;pointer-events:none;}
.lj-route__dot{position:relative;border:0;background:transparent;cursor:pointer;width:24px;height:24px;display:grid;place-items:center;padding:0;}
.lj-route__dot i{width:9px;height:9px;border-radius:50%;background:color-mix(in srgb,var(--lj-accent) 35%,transparent);transition:transform .3s,background .3s;}
.lj-route__dot.is-active i,.lj-route__dot:hover i{background:var(--lj-accent);transform:scale(1.4);}
.lj-route__label{position:absolute;right:30px;top:50%;transform:translateY(-50%);white-space:nowrap;font-size:.78rem;font-weight:600;color:var(--lj-text);opacity:0;transition:opacity .3s;}
.lj-route__dot:hover .lj-route__label,.lj-route__dot:focus-visible .lj-route__label,.lj-route__dot.is-active .lj-route__label{opacity:1;}
.lj-hint{position:absolute;left:50%;bottom:24px;z-index:40;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--lj-muted);}
.lj-hint i{width:20px;height:32px;border-radius:11px;border:2px solid var(--lj-line);position:relative;}
.lj-hint i::after{content:"";position:absolute;left:50%;top:6px;width:4px;height:7px;border-radius:2px;background:var(--lj-accent);transform:translateX(-50%);animation:lj-wheel 1.8s infinite;}
@keyframes lj-wheel{0%{opacity:0;top:6px}40%{opacity:1}100%{opacity:0;top:16px}}
.lj-stagelayer{position:absolute;inset:0;z-index:35;pointer-events:none;}
.lj-stagelayer .lj-stage{position:absolute;inset:0;opacity:0;}
.lj-stage.is-active{pointer-events:auto;}
.lj-stage__media{position:absolute;inset:0;overflow:hidden;}
.lj-stage__still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.lj-stage__area{position:absolute;touch-action:pan-y;}
.lj-stage__item{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .35s ease,transform .45s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 18px 18px rgb(0 0 0 / .28));}
.lj-stage[data-transition="drop"] .lj-stage__item{transform:translateY(-6%) scale(1.03);}
.lj-stage:not([data-track]) .lj-stage__item.is-current{opacity:1;transform:none !important;}
.lj-stage__strip{position:absolute;max-width:none;will-change:transform;}
.lj-stage[data-track] .lj-stage__area{overflow:visible;}
.lj-stage[data-track] .lj-stage__item{transition:none;will-change:transform;filter:none;}
.lj-stage:not(.is-active) .lj-stage__item{opacity:0;}
.lj-stage__fx{position:absolute;inset:0;pointer-events:none;will-change:transform;}
.lj-stage__part{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;}
.lj-stage__sheen{position:absolute;inset:0;mix-blend-mode:screen;background:linear-gradient(105deg,transparent 42%,rgb(255 238 205 / .55) 50%,transparent 58%) 120% 0 / 300% 100% no-repeat;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;}
.lj-stage__steam{position:absolute;left:30%;right:30%;top:-6%;height:46%;}
.lj-stage__steam span{position:absolute;bottom:0;width:38%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,rgb(255 255 255 / .32),transparent);animation:lj-steam 4.2s linear infinite;opacity:0;}
.lj-stage__steam span:nth-child(1){left:6%;}.lj-stage__steam span:nth-child(2){left:34%;animation-delay:-1.05s;}.lj-stage__steam span:nth-child(3){left:58%;animation-delay:-2.1s;}.lj-stage__steam span:nth-child(4){left:22%;animation-delay:-3.15s;}
@keyframes lj-steam{0%{transform:translateY(0) scale(.6);opacity:0;}25%{opacity:1;}100%{transform:translateY(-120%) scale(1.6);opacity:0;}}
.lj-word{display:inline-block;will-change:transform,opacity;}
.lj-stage__panel{position:absolute;left:clamp(20px,5vw,72px);bottom:clamp(24px,8vh,72px);width:min(40vw,420px);padding:22px 24px;border-radius:var(--lj-radius);background:color-mix(in srgb,var(--lj-canvas) 92%,transparent);border:1px solid var(--lj-line);}
.lj-stage__title{font-family:var(--lj-font-display);font-size:clamp(1.4rem,2.4vw,2rem);margin:0 0 12px;}
.lj-stage__name{font-family:var(--lj-font-display);font-size:1.35rem;margin:0;}
.lj-stage__desc{margin:8px 0 0;line-height:1.5;}
.lj-stage__price{margin:10px 0 0;font-weight:700;color:var(--lj-accent);}
.lj-stage__controls{display:flex;align-items:center;gap:14px;margin-top:18px;}
.lj-stage__btn{min-width:44px;min-height:44px;border-radius:999px;border:1.5px solid var(--lj-line);background:var(--lj-canvas);color:var(--lj-text);font-size:1.1rem;cursor:pointer;}
.lj-stage__count{font-family:ui-monospace,Menlo,monospace;font-size:.8rem;color:var(--lj-muted);}
/* stacked mode (reduced motion) */
.lj-stack{display:flex;flex-direction:column;gap:clamp(48px,10vh,120px);padding:clamp(24px,6vh,72px) clamp(20px,5vw,72px);}
.lj-stack__scene{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center;}
.lj-stack__media{margin:0;} .lj-stack__media img{display:block;width:100%;height:auto;border-radius:var(--lj-radius);}
.lj-stack__copy .lj-copy__title{font-size:clamp(1.8rem,3.4vw,2.8rem);}
.lj-stack__stage .lj-stage{position:relative;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:end;}
.lj-stack__stage .lj-stage__media{position:relative;inset:auto;}
.lj-stack__stage .lj-stage__still{position:static;display:block;width:100%;height:auto;object-fit:initial;border-radius:var(--lj-radius);}
.lj-stack__stage .lj-stage__panel{position:static;width:auto;}
.lj-stack__stage .lj-stage__item{transition:none;}
@media (max-width:860px){
  .lj-copylayer::before{width:100%;height:62%;top:auto;bottom:0;background:linear-gradient(0deg,var(--lj-canvas) 10%,color-mix(in srgb,var(--lj-canvas) 70%,transparent) 55%,transparent);}
  .lj-copy{left:20px;right:20px;top:auto;translate:none;bottom:calc(clamp(56px,12vh,110px) + env(safe-area-inset-bottom));width:auto;max-width:560px;}
  .lj-copy__title{font-size:clamp(1.9rem,7.5vw,2.7rem);}
  .lj-copy__body{max-width:none;}
  .lj-route{gap:10px;right:4px;} .lj-route__label{display:none;}
  .lj-hint{bottom:calc(18px + env(safe-area-inset-bottom));}
  .lj-stage__panel{left:16px;right:16px;width:auto;bottom:calc(12px + env(safe-area-inset-bottom));padding:14px 16px;
    display:grid;grid-template-columns:1fr auto;column-gap:12px;align-items:end;}
  .lj-stage__title{grid-column:1 / -1;font-size:1.05rem;margin:0 0 6px;}
  .lj-stage__name{font-size:1.15rem;} .lj-stage__desc{margin-top:4px;font-size:.92rem;} .lj-stage__price{margin-top:4px;}
  .lj-stage__controls{margin-top:0;gap:8px;} .lj-stage__panel > .lj-cta{grid-column:1 / -1;margin-top:12px;}
  .lj-stack__stage .lj-stage__panel{display:block;}
  .lj-stack__scene,.lj-stack__stage .lj-stage{grid-template-columns:1fr;}
}
@media (prefers-reduced-motion:reduce){.lj-hint i::after,.lj-stage__steam span{animation:none;}.lj-btn,.lj-stage__item{transition:none;}}
`;
    const style = document.createElement('style');
    style.id = 'lj-css';
    const defaults = Object.entries({ canvas: '#f5f0e6', surface: '#ebe3d3', text: '#1f1a14', muted: '#6b6254', accent: '#c2410c', 'on-accent': '#ffffff', radius: '6px',
      'font-display': 'Georgia,"Times New Roman",serif', 'font-body': 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' });
    // what a page that sets no token gets: an initial value never wins over the page, wherever it sets its own. A browser older than
    // @property (Firefox 127, Safari 16.3) gets a rule instead, which does win over a page that sets them in another @layer
    const theme = root.CSSPropertyRule ? defaults.map(([name, value]) => `@property --lj-${name}{syntax:"*";inherits:true;initial-value:${value}}`).join('\n')
      : `@layer lj{:root{${defaults.map(([name, value]) => `--lj-${name}:${value}`).join(';')}}}`;
    style.textContent = theme + '\n@layer lj {\n' + css + '\n}';
    document.head.appendChild(style);
  }

  root.mountJourney = mountJourney;
  if (typeof module !== 'undefined' && module.exports) module.exports = { mountJourney };
})(typeof window !== 'undefined' ? window : globalThis);
