# Motion, shader, and 3D recipes library

Motion must earn attention. Each page gets **one signature effect** and a few supporting ones. Every recipe states its cost and its reduced-motion behavior. Prefer the lightest technique that delivers the effect: CSS, then the Web Animations API or a small library, then WebGL.

## Global rules

- Wrap nonessential motion in `@media (prefers-reduced-motion: no-preference)`; the reduced state is static and fully readable.
- Animate `transform` and `opacity` only; never animate layout properties on scroll.
- Durations: micro-interactions 120–200 ms, reveals 300–600 ms, scene transitions 600–1200 ms. Ease-out for entering, ease-in for leaving.
- Stop work off screen: pause loops, shaders, and video with `IntersectionObserver`.
- One smooth-scroll library at most, and only if a pinned or scrubbed scene needs it. Native scroll is the default.
- Prefer CSS scroll-driven animations (`animation-timeline: view()` / `scroll()`) where supported, with a static fallback where not.

## Recipes

| Recipe | Effect | Technique | Cost | Reduced motion |
|---|---|---|---|---|
| Reveal on enter | fade and rise 12–24 px | CSS scroll-driven or `IntersectionObserver` + class | low | content visible, no motion |
| Masked image reveal | image uncovers with clip-path or gradient mask | CSS `clip-path` transition | low | image shown |
| Split-text reveal | words or letters rise in sequence | split into spans with `aria-hidden` copies; real text stays accessible | low–medium | plain text |
| Pinned story | media fixed while text blocks change | `position: sticky` container; text steps by scroll | low | stacked normal flow |
| Scroll scrub | media frame follows scroll | see `media-pipeline.md` route D | medium–high | poster |
| Horizontal scroll gallery | vertical scroll moves a row sideways | sticky section + translateX from progress | medium | native horizontal overflow with snap |
| Velocity marquee | text band speed reacts to scroll speed | rAF loop, translateX, duplicated content | low | static row |
| Counter | numbers count up once | rAF over 800–1200 ms | low | final number |
| Line draw | SVG paths draw in | `stroke-dashoffset` | low | full path |
| Layered parallax | layers move at different speeds | transforms from scroll progress | low–medium | single static layer |
| Magnetic or pressed CTA | button follows pointer or presses into shadow | pointer events + transform | low | standard hover |
| Color-block wipe | section color takes over the viewport | clip-path or scaleY on a fixed layer | medium | hard section change |
| Cursor-reactive UI | hero UI reacts to pointer | pointer events on product mockup | medium | static product UI |
| Gallery dive | pinned bento grid; one cell grows until it fills the viewport, the rest leave the screen | ScrollTrigger `pin` + `scrub` + Flip between two grid states + `expoScale` ease (makes the zoom feel like a constant-speed camera) | low | static grid, then the large image in the next section |
| 3D rotating gallery | images rotate in perspective while passing, with a giant name band | CSS 3D transforms on DOM images, scroll-linked; no WebGL | low | flat images in normal flow |
| Skin change | the same object changes appearance on scroll (photo → wireframe → blueprint) without changing framing | stacked, registered renders cross-faded by progress, or a shader mix | medium | photo only |
| Camera path | a real-time 3D camera travels through a scene as the page scrolls | Three.js or React Three Fiber camera on a spline, progress from scroll | high | poster image per chapter |

Minimal reveal with a fallback:

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal {
      animation: reveal linear both;
      animation-timeline: view();
      animation-range: entry 10% cover 30%;
    }
  }
}
@keyframes reveal { from { opacity: 0; transform: translateY(24px); } }
```

## Shader recipes

Shaders are for one special surface, usually the hero or a final CTA. Write your own fragment shaders or use a library whose license allows reuse; never paste shaders from a paid catalog into reusable templates (see `sources.md`).

| Shader | Look | Key parameters | Fits direction |
|---|---|---|---|
| Gradient mesh | soft moving color fields | 3–5 colors from tokens, speed, warp | Ambient Field, Soft Product |
| Aurora | flowing bands of light | band count, hue range, speed | Ambient Field, Cinematic Noir |
| Grain / noise | film texture over a flat or photographic surface | amount, size, animated or static | Warm Editorial, Luxe Minimal, Cinematic Noir |
| Halftone / dither | dots or ordered dither from an image or gradient | cell size, threshold, palette | Technical Mono, Neo-Brutalist |
| ASCII field | characters as pixels | charset, cell size, contrast | Technical Mono |
| Liquid metal / glass | refractive reflective surface | refraction, roughness, light direction | Cinematic Noir (single object) |
| Depth displacement | still image with pointer-driven depth | depth map, strength, clamp | any; see `media-pipeline.md` route B |

Minimal animated gradient field (WebGL fragment shader, palette from tokens):

```glsl
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uA, uB, uC;
float n(vec2 p){ return sin(p.x)*sin(p.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float t = uTime * 0.05;                       // keep it slow
  float f = n(uv*3.0 + t) + 0.5*n(uv*6.0 - t);
  vec3 col = mix(mix(uA, uB, uv.y + 0.2*f), uC, smoothstep(0.2, 0.9, uv.x + 0.3*f));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453) - 0.5) * 0.03; // grain
  gl_FragColor = vec4(col, 1.0);
}
```

Shader checklist:

- Render at reduced resolution (0.5–0.75 of device pixels) and cap frame rate when the effect is slow.
- Pause off screen and when the tab is hidden.
- Provide a CSS gradient or poster when WebGL is unavailable or the context is lost.
- Reduced motion: render one still frame.
- Text over a shader keeps contrast at every frame; test the brightest and darkest moments.

## Continuous journey: four ways to build it

| Way | Look | Interactivity | Weight | Use when |
|---|---|---|---|---|
| Pre-rendered video scrubbed by scroll (`media-pipeline.md` routes D and F) | photoreal, cinematic | none during the journey | light to medium; mobile-friendly with proper encoding | realistic places and products |
| Photos cut into layers over a hidden relief (`photo-journey.md`) | the real photos, with real perspective | none during the walk; items assemble at the end | light: 2 to 3 MB on a phone | one real place, from the door to a table |
| Real-time 3D camera path | stylized or modeled | full | heavy; needs a loading state and a fallback | the scene must react to the visitor |
| CSS 3D on images | depth through perspective | hover and click | lightest | galleries, menus, portfolios |

Combine them: a video journey that ends on an interactive stage (`media-pipeline.md` route G), or CSS 3D galleries between video chapters. Heavy real-time worlds need a loading screen, an audio opt-in when there is sound, and a light path for low-power devices.

## 3D

Choose one mode per scene and write it in the design spec:

- **Pre-rendered video** (route C or D in `media-pipeline.md`): cinematic, no interaction, cheapest to run.
- **Real-time WebGL** (for example Three.js or React Three Fiber, or an embedded scene from a 3D editor): interaction and camera control; higher GPU cost and engineering time.
- **CSS 3D or layered images:** light depth for cards and mockups.

For real-time scenes: compress models (Draco or Meshopt), compress textures (KTX2 or WebP), lazy-load the scene after the hero text paints, limit pixel ratio, show a poster until ready, and keep all content outside the canvas in the DOM. Interactive 3D is never the only way to get information.
