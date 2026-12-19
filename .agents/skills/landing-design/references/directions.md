# Visual directions library

A direction is a complete, coherent visual system. Pick one per page and commit to it; do not blend two. The tokens are starting points: adapt them to the brief and references, and record each adjustment with its reason.

Every font below is published under the SIL Open Font License on Google Fonts at the time of writing. Still check the license file of the copy you download (see `sources.md`).

Each entry answers: fits · tokens · type · layout grammar · motion personality · signature move · reject.

---

## 1. Cinematic Noir

- **Fits:** launches, creative studios, premium tech, film/music, portfolios with one strong visual asset.
- **Tokens:** canvas `#050506`, surface `#111114`, text `#f4f2ee`, muted `#a4a1a8`, border `rgb(255 255 255 / 12%)`, accent `#6c35ff` (CTA/active only), radius pill `999px` for CTAs and `0–8px` elsewhere, section spacing `clamp(7.5rem, 15vw, 13.75rem)`.
- **Type:** display *Instrument Serif* or *Fraunces* (large, tight leading 0.95–1.05); body *Inter* or *Geist*. Scale ratio ~1.333, hero up to `clamp(3.5rem, 9vw, 9rem)`.
- **Layout grammar:** sparse header (logo left, compact pill nav, separate sign-up CTA), one central media object, thin editorial rules, generous negative space, text blocks and timelines instead of card grids.
- **Motion personality:** slow, weighted, cinematic: pinned media with text that changes around it, scroll-scrubbed hero, long fades into the solid canvas.
- **Signature move:** one hero media object that stays fixed in scale and position while the story scrolls past.
- **Reject:** generic purple gradients, repeated bordered cards, heavy glass, decorative strokes, more than one accent color.

## 2. Swiss Precision

- **Fits:** B2B SaaS, infrastructure, finance, consultancies, anything that sells trust and clarity.
- **Tokens:** canvas `#ffffff`, surface `#f4f4f2`, text `#111111`, muted `#5c5c5c`, border `#e2e2df`, accent `#e5322d` or `#0047ff` (one only), radius `0–4px`, 12-column grid with visible alignment.
- **Type:** *Inter Tight* or *Archivo* for everything; weight contrast instead of font contrast. Numbers in tabular figures.
- **Layout grammar:** strict grid, flush-left text, oversized section numbers or labels, asymmetric two-column splits, data and diagrams as hero content.
- **Motion personality:** minimal and exact: short opacity/translate reveals (≤300 ms), counters, line-drawing diagrams.
- **Signature move:** a large, precisely aligned typographic hero with one hard-edged color field.
- **Reject:** rounded blobs, gradients, playful illustration, centered everything.

## 3. Warm Editorial

- **Fits:** consumer brands, food, wellness, publishing, education, newsletters, founders with a story.
- **Tokens:** canvas `#f5f0e6`, surface `#ebe3d3`, text `#1f1a14`, muted `#6b6254`, border `#d6ccb8`, accent `#c2410c` or deep green `#1f4d3a`, radius `2–6px`.
- **Type:** display *Fraunces* (use its optical size and softness axes) or *Newsreader*; body *Source Serif 4* or *DM Sans*. Drop caps and pull quotes allowed.
- **Layout grammar:** magazine columns, mixed image sizes, captions, pull quotes, photography with real people and places.
- **Motion personality:** gentle: image reveals with masks, slow parallax on photography, no flashy effects.
- **Signature move:** a pull-quote section set huge in the display serif with a single photograph.
- **Reject:** neon, glassmorphism, dark mode by default, stock-photo handshakes.

## 4. Technical Mono

- **Fits:** developer tools, APIs, CLIs, security, data infrastructure.
- **Tokens:** canvas `#0b0d0c`, surface `#141816`, text `#e6ede9`, muted `#7d8a84`, border `#24302b`, accent `#39d98a` or amber `#ffb224`, radius `4–6px`.
- **Type:** *JetBrains Mono* or *IBM Plex Mono* for labels, code, and numbers; *IBM Plex Sans* or *Geist* for body. Headlines may be mono at large size.
- **Layout grammar:** real code and real terminal output as hero content, side-by-side "before/after" code, dense but ordered information, keyboard hints.
- **Motion personality:** functional: typed output, diff highlighting, ASCII or dither shaders at low opacity.
- **Signature move:** a working-looking command or API call whose output animates in the hero.
- **Reject:** fake code that would not run, glowing gradients behind code, illustrations of robots.

## 5. Soft Product

- **Fits:** consumer SaaS, productivity, mobile apps, onboarding-heavy products.
- **Tokens:** canvas `#fbfbfd`, surface `#ffffff` with subtle shadow, text `#16161a`, muted `#6e6e78`, border `#ececf1`, accent one saturated hue (for example `#5b5bd6`) plus one tint of it, radius `12–20px`.
- **Type:** *Manrope*, *Plus Jakarta Sans*, or *Geist*; one family, generous line height.
- **Layout grammar:** real product UI as the hero, feature sections that each show one real screen with one sentence, bento grids only when cells differ in content type.
- **Motion personality:** friendly and quick: UI elements that animate as they would in the product, hover lift, scroll-linked screenshots.
- **Signature move:** the product UI reacting live (cursor, typing, state change) in the hero.
- **Reject:** fake dashboards with lorem ipsum numbers, floating 3D blobs, more than one accent hue.

## 6. Neo-Brutalist

- **Fits:** indie products, creative tools, events, communities, campaigns that want to be remembered.
- **Tokens:** canvas `#fffdf5`, text `#000000`, borders `2–3px solid #000`, hard shadow `4px 4px 0 #000`, flat bright fills (`#ffde59`, `#ff6b6b`, `#4dabf7`), radius `0` or `8px` used consistently.
- **Type:** *Space Grotesk*, *Bricolage Grotesque*, or *Archivo Black* for display; body in the same family.
- **Layout grammar:** visible boxes, stickers, rotated labels, unapologetic color blocks, deliberate imbalance.
- **Motion personality:** snappy: buttons that press down onto their shadow, quick shakes, marquees.
- **Signature move:** CTA buttons that physically press into their hard shadow.
- **Reject:** soft shadows, gradients, thin hairline borders, muted pastels.

## 7. Luxe Minimal

- **Fits:** premium goods, fashion, architecture, real estate, hospitality, high-ticket services.
- **Tokens:** canvas `#f7f5f2` or `#0e0e0e`, text `#1a1a1a` or `#f2efe9`, muted `#8a857d`, border hairline `1px` at low contrast, accent none or a metallic tone used on one detail, radius `0`.
- **Type:** display *Cormorant Garamond* or *Italiana* at light weight with wide tracking for labels; body *Jost* or *Inter* at small size.
- **Layout grammar:** extreme whitespace, full-bleed photography, few words, slow vertical rhythm, centered or strict single column.
- **Motion personality:** slow and quiet: long cross-fades, masked image reveals, subtle scale-free parallax.
- **Signature move:** a full-bleed image sequence that reveals with a slow mask while one line of text holds.
- **Reject:** badges, discount banners, emoji, busy grids, bright CTA colors.

## 8. Kinetic Maximal

- **Fits:** agencies, music, festivals, sports, youth brands, campaign microsites.
- **Tokens:** canvas a bold color (for example `#ff4d00` or `#0021ff`) alternating with `#0a0a0a`, text in maximum contrast, accent is the next section's color, radius `0`.
- **Type:** *Anton*, *Bebas Neue*, or *Syne* for display at viewport-filling sizes; body *Inter*.
- **Layout grammar:** type as image, full-bleed color blocks that change per section, marquees, oversized numbers, cut-out photography.
- **Motion personality:** energetic: split-letter reveals, scroll-velocity marquees, color-block wipes between sections.
- **Signature move:** a headline that fills the viewport and reacts to scroll speed.
- **Reject:** small type, timid color, card grids, stock illustration.

## 9. Ambient Field

- **Fits:** AI products, wellness and meditation, climate, research labs, anything selling calm or intelligence.
- **Tokens:** canvas a deep or pale base (`#0a0f1a` or `#f3f6f8`), text high contrast against it, muted at 60–70% opacity, accent drawn from the shader palette, radius `16–24px`, glass only on one floating element.
- **Type:** *Geist* or *Inter* for body; display *Instrument Serif* italic or *Fraunces* for warmth.
- **Layout grammar:** one living background field (gradient, aurora, grain, soft noise) behind a calm centered message; content sections on solid surfaces so the field stays special.
- **Motion personality:** slow, continuous, organic; reacts softly to pointer or scroll.
- **Signature move:** a shader field whose motion speed or color responds to scroll position.
- **Reject:** the shader behind every section, glass on everything, rainbow palettes, text directly over busy noise.

## 10. Continuous Camera

- **Fits:** places people visit and products with a physical world: restaurants, hotels, venues, wineries, real estate, museums, retail spaces, travel. Needs a journey (`journey.md`); without footage, pick another direction.
- **Tokens:** sampled from the keyframes, not chosen from a palette. Canvas = the darkest large area of scene 1 (it shows between clips and behind the stage, so it must not flash); surface = the stage's dominant mid-tone; text = near-white over film, near-black on the canvas after the journey; accent = one hue that exists in every scene (a lamp, a sign, a uniform), used for CTA and active states only; per-scene `accent` only tints the chapter rail. Radius `2–6px`. Record each sample with its scene and pixel area.
- **Type:** one display face with character (*Fraunces*, *Instrument Serif*, *Bricolage Grotesque*), set large and short (≤ 8 words per title); body *DM Sans* or *Inter*. Over film, weight ≥ 500 and size ≥ 18 px.
- **Layout grammar:** the film is the page until the stage. Copy sits in one fixed zone across all scenes (lower third or one side column), never centered over the subject. Chrome is a progress line, a chapter rail and the header CTA, nothing else. After the journey, solid sections in the sampled canvas, editorial rhythm, and photography from the same places.
- **Motion personality:** the camera is the only motion while it runs: no parallax, no reveals, no particles on top of the film. Copy fades in place. After the journey, motion drops to short reveals so the contrast is felt.
- **Signature move:** the camera never cuts, and its last frame becomes the interface (route G): the visitor acts on the place they just walked into.
- **Reject:** cuts or fades to black between scenes, a second accent colour, cards or boxes over the film, copy that moves with the camera, a stage whose still is not the real last frame, a journey longer than about 6 scenes, booking hidden until the end of the journey.

---

## Generic tells (reject in every direction)

These mark a page as AI-generic. The reviewer checks for each one.

- Purple-to-blue gradient as the default background or headline fill.
- Three identical feature cards with an icon, a title, and two lines of text.
- Centered hero with a pill badge, gradient headline, two buttons, and a fake dashboard screenshot.
- Every section the same height, alignment, and card style.
- Glassmorphism on many surfaces at once.
- Vague headlines ("Unlock your potential", "The future of X") instead of a concrete claim.
- Testimonials without names, roles, or photos; logo walls of companies that are not customers.
- Emoji used as icons; icon set mixing styles.
- Decorative motion on everything; nothing that earns attention.
- Lorem ipsum, placeholder numbers, or made-up statistics.

## Adding a direction

Add one when a finished page used a coherent system not covered above and the learnings log shows it worked. Use the same fields. Keep each direction clearly different from the others in at least canvas, type, and motion personality.
