# Section recipes library

Pick sections by what the visitor needs to decide, not by habit. Each recipe lists its purpose, variants, and acceptance criteria. A page rarely needs every section; most convert with 5–8.

## Page skeletons by goal

Start from the skeleton that matches the primary action, then add or remove sections with a reason.

| Goal | Skeleton |
|---|---|
| Self-serve sign-up (SaaS) | Hero → Proof strip → Features (2–4) → How it works → Testimonials → Pricing → FAQ → Final CTA → Footer |
| Waitlist / launch | Hero → Problem → Reveal (product or demo) → Proof or founder note → Final CTA → Footer |
| Lead generation (service, agency) | Hero → Proof strip → Services or outcomes → Case studies → Process → Testimonials → Contact CTA → Footer |
| Product purchase (physical) | Hero → Detail story (pinned or alternating) → Specs → Reviews → Buy block → FAQ → Footer |
| Portfolio / studio | Hero → Selected work → Approach → Clients → Contact → Footer |
| Event | Hero with date and place → Speakers or lineup → Schedule → Venue → Tickets → FAQ → Footer |

## Header

- **Purpose:** orientation and an always-reachable primary action.
- **Variants:** sparse (logo, 3–5 links, CTA); pill nav centered; hidden-on-scroll-down, shown-on-scroll-up.
- **Accept:** primary CTA visible on desktop; mobile menu reachable by keyboard and closes with Escape; no more than one CTA style in the header.

## Hero

- **Purpose:** in one viewport, say what it is, who it is for, and what to do next.
- **Variants:**
  - *Statement:* oversized headline, one line of support, CTA. Best for strong copy and Swiss, Kinetic, or Luxe directions.
  - *Product live:* real product UI that animates as it does in use. Best for Soft Product and Technical Mono.
  - *Cinematic media:* one full-bleed image or video that holds while text sits in negative space. Best for Cinematic Noir and Luxe Minimal. See `media-pipeline.md`.
  - *Split:* copy on one side, media on the other; reverses to stacked on mobile.
  - *Interactive demo:* the visitor tries the core action in the hero (input, slider, toggle).
  - *Ambient field:* calm message over a shader or gradient field. Best for Ambient Field.
- **Accept:** headline is a concrete claim (what changes for the visitor), not a slogan; one primary CTA and at most one secondary; message readable with media disabled; LCP element is text or an optimized poster.

## Proof strip

- **Purpose:** borrow trust immediately after the claim.
- **Variants:** customer logos; one hard metric ("4.8 on 2,300 reviews"); one short attributed quote; press mentions.
- **Accept:** only real customers or sources; logos monochrome and consistent height; numbers have a source.

## Problem

- **Purpose:** name the visitor's pain in their own words so the solution lands.
- **Variants:** before/after split; a short list of frustrations; a single large statement.
- **Accept:** specific to the audience; no fear-mongering; leads directly into the product.

## Features

- **Purpose:** show how the product delivers the claim.
- **Variants:**
  - *Alternating rows:* one feature per row, media alternating sides. Safe default.
  - *Pinned story:* media pinned while short text blocks change around it. See `motion.md`.
  - *Tabs:* one panel, several features; good for dense products.
  - *Bento:* only when cells hold different content types (a stat, a screen, a quote, a diagram).
- **Accept:** each feature names a benefit and shows evidence (real UI, demo, number); no three identical icon cards; 2–4 features, rarely more.

## How it works

- **Purpose:** reduce perceived effort.
- **Variants:** 3 numbered steps; horizontal timeline; a single animated diagram.
- **Accept:** 3–4 steps; each step is an action the visitor takes; the last step is the outcome.

## Case studies or use cases

- **Purpose:** let visitors see themselves in a concrete result.
- **Variants:** large cards with result metric; segmented tabs by audience; editorial rows.
- **Accept:** each one has a named client or a clearly labeled example, a result, and a link.

## Testimonials

- **Purpose:** social proof at the moment of doubt.
- **Variants:** one hero quote; a wall of short quotes; video testimonials with captions.
- **Accept:** full name, role, company, and photo when allowed; specific outcomes over praise.

## Comparison

- **Purpose:** answer "why not the alternative".
- **Variants:** table against named alternatives or "the old way"; two-column before/after.
- **Accept:** fair and verifiable; mobile layout does not need horizontal scrolling to understand it.

## Pricing

- **Purpose:** make the decision easy.
- **Variants:** 2–3 plans with one highlighted; single price with included list; usage slider.
- **Accept:** recommended plan marked; billing period explicit; what happens after the trial stated; CTA label matches the plan action.

## FAQ

- **Purpose:** remove the last objections.
- **Variants:** accordion; two-column list.
- **Accept:** real objections (price, data, cancellation, setup time); accordion uses native `<details>` or correct ARIA; answers are short.

## Final CTA

- **Purpose:** a clear last chance to act.
- **Variants:** full-width statement with CTA; CTA with a final proof point; form inline.
- **Accept:** repeats the primary action with the same label as the hero; one supporting line that adds new information.

## Footer

- **Purpose:** navigation, legal, and trust.
- **Variants:** compact single row; multi-column sitemap; oversized wordmark.
- **Accept:** legal links, contact, and social present; it is a separate landmark from the final CTA even if they share a visual scene.

## CTA patterns

General conversion practice, not taken from any single gallery.

- **Label:** verb plus outcome ("Start free trial", "Get the template", "Book a 20-min call"). Avoid "Submit", "Learn more" as a primary label.
- **Hierarchy:** one filled primary style per page; secondary is outline or text. Never two filled buttons side by side.
- **Friction note:** a short line under the CTA answers the main fear ("No credit card", "Cancel anytime", "Takes 2 minutes").
- **Placement:** hero, after the strongest proof, after pricing, final CTA. Sticky mobile CTA only when the page is long.
- **States:** hover, focus-visible, active, disabled, loading; loading state keeps the button width.
- **Motion:** feedback, not decoration: press, subtle magnetic pull on desktop, arrow nudge. Respect reduced motion.
- **Forms:** fewest fields possible; label every field; inline validation; the button says what happens next.
- **Categories to consider:** button, buy block, download, inline form, modal (only on explicit intent, never on load), navigation CTA, newsletter, pricing CTA.

## Worked example

Brief: "Landing for a note-taking app for researchers that summarizes PDFs. Goal: free sign-up. We have three product screenshots and one photo of a reading room."

```text
Product / audience / primary action: PDF-summarizing notes app · academic researchers · "Start free"
Input mode: images (3 UI screenshots, 1 photo). Observed: warm photo, wood and paper tones.
Shortlist: Warm Editorial (academic tone, photo fits) · Soft Product (UI-first) · Swiss Precision (trust)
Direction: Warm Editorial — the photo and audience favor a scholarly, calm tone; UI shown inside it.
Adjustments: accent from the photo's lamp tone (#b4531f); body in DM Sans for UI-heavy sections.
Sections:
| Hero | Split | claim + CTA | copy | reading-room photo with slow image-motion | masked reveal |
| Proof strip | metric | trust | "Used in 140 labs" (needs source) | none | none |
| Features | Pinned story | show summarize → cite → export | screenshots | UI screens | pinned, text changes |
| How it works | 3 steps | effort | copy | small diagrams | line draw |
| Testimonials | one hero quote | doubt | named professor | portrait | none |
| Pricing | 2 plans | decide | plans | none | none |
| FAQ | accordion | objections | data privacy, citation formats | none | none |
| Final CTA + Footer | statement | act | same label | photo crop | fade |
Hero media plan: image-motion from the photo (subtle parallax layers); poster = original photo.
Motion budget: signature = pinned feature story; supporting = masked reveals; reduced motion = static.
CTA: "Start free" + friction note "No credit card · works with any PDF".
Open: source for "140 labs"; permission to use the professor's name and photo.
Reject: purple gradients, icon-card grid, fake dashboard.
```
