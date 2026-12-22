# Photo journey: a walk through photos to a table where things put themselves together (routes H and I)

The visitor scrolls from the street, through the door, to a table seen from above. There each item (a dish, a product) arrives and assembles itself in front of them. No video and no motion model: a handful of photos cut into layers, drawn in the browser.

**One order is enough** ("make the photo journey with these photos"): do the steps below in order, and ask only what neither the photos nor this page answer.

| Piece | File |
|---|---|
| What runs in the page. Copy it as it is | `assets/journey-engine.js` with its license, `assets/photo-walk.js`, `assets/photo-assembly.js` |
| Page to start from | `assets/photo-journey-template.html` |
| Tools; the header of each one explains its file | `scripts/photo-journey/`: `look.mjs`, `walk.mjs`, `items.mjs` |
| Complete example and check, at no cost | `node assets/fixtures/photo-check.mjs` |

## Five rules

1. **Every visible pixel comes from a photo.** Geometry only says how far away each piece of a photo is. Never model or draw an object: it looks like a 3D box at once.
2. **What a photo hides comes from removing things from that same photo**, never from asking for a new picture.
3. **Every movement ends by becoming the untouched photo.**
4. **The scroll brings, time finishes.** The scroll carries an item to its place; its assembly starts when it lands and runs on the clock, once.
5. **The same on every device.** The shape of the screen decides the layout; the device only decides how heavy the pictures are.

## Steps

### 0. Photos

| Photo | What it must be |
|---|---|
| Inside | taken from the door, straight and level, with the whole table in the middle. No door frame in it: crop it off |
| Table | its top from straight above, nothing else in the picture, cropped to the shape of the real table |
| Street, optional | the front, squarely, with the door open and the same room behind. Without it the walk starts inside: leave `street` out |
| Items | one square photo each, from straight above, the whole plate with some plain background |

If only the table from above is missing, order it from the inside photo (below). If the inside photo is missing, this route is not possible: use another one from `media-pipeline.md`.

Put them in a folder that is not published (`assets/source/journey/`) and look at each one. Write down what stands or hangs in front of the walls, and the order in which a person would put each item together.

### 1. Setup

The project needs `sharp` and `playwright` (development only; ask before installing). Copy the four files that run in the page.

### 2. Empty the photos

Ask an image model that edits photos for these pictures, all at the same time. They only take things away:

| Picture | What goes |
|---|---|
| `inside-empty.png` | everything that stands on the floor or hangs from the ceiling, the table too |
| `street-empty.png` | what stands in front of the house (pots, benches). Nothing there: skip it, and give one single step |
| `<item>-1.png`, `-2.png`, … `-empty.png` | one group less each time, starting with what was put last; the last one is the bare plate |

The order that works, word for word; only the brackets change:

```text
Use your image generation tool to edit the attached photo.jpg.
Remove [exact list of what goes]. Show [what was behind or under it, and that it goes on naturally: the same floor joints in the
same perspective, the same wall, the same plate]. Keep [what stays near it].
Strict rules: this is an edit of the attached photo, not a new photo. Whatever is not mentioned above stays exactly where it is:
same camera, same size, same position, same outline, same colours, same light. Do not move, zoom, rotate, re-frame or restyle
anything. Add nothing: no people, no objects, no text, no crumbs. Before you finish, compare the result with the original: if
anything that stays has moved or changed size, do it again. Save it as [name].png in the current directory, [1536x1024 or
1536x1536]. Reply with only the file name.
```

With Codex, about 2 minutes each (it is a paid service: the owner has to agree):

```bash
codex exec -m gpt-6.3-astra -c model_reasoning_effort=high --skip-git-repo-check --sandbox workspace-write -C . -i photo.jpg - < order.md
```

Every photo and every generated picture goes into the asset manifest, and the page says that some images are generated from real photos.

### 3. Measure the walk

`node scripts/photo-journey/look.mjs grid inside.jpg grid.jpg` lays a ruler over the photo; add `x0 y0 x1 y1` to see one part closer. Write `walk.json`:

```json
{ "to": "../../../public/journey/walk",
  "inside": {
    "steps": ["inside.jpg", "inside-empty.png"], "vp": [768, 480],
    "back": [[418, 616], [418, 230], [1118, 230], [1118, 616]],
    "things": [
      { "name": "lamp", "z": 2.6, "at": [[590, 255, 676, 360]], "thread": [[[633, 95], [633, 261]]] },
      { "name": "bench", "at": [[1021, 556, 1371, 739]], "touch": [[1033, 640], [1177, 727], [1359, 727]] }],
    "table": { "top": [[528, 623], [1008, 623], [1104, 680], [432, 680]], "foot": 915, "picture": "table.jpg",
      "at": [[[522, 616], [1009, 622], [1105, 680], [1105, 922], [425, 922], [425, 676]]] } },
  "street": { "steps": ["street.jpg", "street-empty.png"], "vp": [720, 560], "door": [582, 380, 818, 760],
    "things": [{ "name": "planter", "at": [[850, 660, 1210, 870]], "touch": [1030, 850] }] } }
```

| Measure | How to find it |
|---|---|
| `vp` | where the lines that go away from you meet: follow two joints of the floor, or the tops of both side walls, until they cross. In the street photo, the height of the eyes: usually that of the photo inside, seen through the door |
| `back` | the back wall: floor on the left, up and over the ceiling (more points if it slopes), floor on the right |
| `things` | from the farthest to the nearest. `at`: a box with some room around, or an outline where it crosses another thing. A row of chairs or tables along a wall is one thing |
| `touch` | where it touches the floor, a wall or the ceiling: one point if it faces you; two or more along its base if it goes away from you |
| `z` | instead of `touch`, for what hangs from a point that is not seen: 1 is the door, and what stands under it has the same |
| `top`, `foot` | the corners of the table top (far left, far right, near right, near left), and the height at which its near legs touch the floor |
| `door` | the opening in the street photo, exact |

Then `look.mjs measures walk.json measures.jpg`: every line must lie on what it names. The blue lines must follow the edges between walls, floor and ceiling. Correct until they do; the rest depends on it.

### 4. Build the walk

```bash
node scripts/photo-journey/walk.mjs walk.json && node scripts/photo-journey/look.mjs walk <the folder "to">
```

A normal room gives a focal length between 20 and 60 mm and a table with its real proportions. Look at `look-walk.jpg`, frame by frame, and fix the JSON with the table of symptoms. Never retouch by hand what the scripts write.

### 5. Build the items

Write `items.json` (the header of `items.mjs` has every field), check it with `look.mjs measures`, build it and look at it:

```json
{ "to": "../../../public/journey/items", "items": [
  { "id": "cookies", "steps": ["cookies.jpg", "cookies-empty.png"], "plate": [512, 512, 440, 440] },
  { "id": "stew", "steps": ["stew.jpg", "stew-1.png", "stew-empty.png"], "plate": [512, 512, 450, 450], "sauce": "ladle" }] }
```

```bash
node scripts/photo-journey/items.mjs items.json && node scripts/photo-journey/look.mjs items <the folder "to">
```

With more than four or five items, finish one of each kind first (loose pieces, a pile, a stew), show it, and then do the rest. Pieces that touch are told apart where they narrow. Those that must still be separated get a shape each in `split`. Sauces are never dropped: `ladle` (a stew), `spoon` (spread under the food), `lines` (poured on top).

### 6. The page

Start from the template, or take it to the project's framework: its tokens and `#journey` rules to the global stylesheet, and its configuration to a component:

```tsx
'use client';   // React / Next.js, strict TypeScript. The configuration is the template's, with these three lines typed
import { buildWalk } from './photo-walk.js';            // photo-assembly.js, scene.js and items.js in the same way
const walk = (host: HTMLElement, opts: object) => buildWalk(host, { scene, base: '/journey/walk', ...opts });
const assemble = (id: string) => () => buildAssembly(items[id as keyof typeof items], '/journey/items');

useEffect(() => {
  let journey: { destroy(): void } | null = null, gone = false;
  import('./journey-engine.js').then((m) => { if (!gone) journey = (m.mountJourney ?? m.default.mountJourney)(ref.current, config); });
  return () => { gone = true; journey?.destroy(); };
}, []);
return <section ref={ref} id="journey"><div data-lj-fallback>{/* the stills and the texts: crawlers, no JavaScript */}</div></section>;
```

Change the tokens, the texts and the order of the items. Keep the numbers: they are the ones that felt right on a laptop and on a phone. Real content only.

### 7. Check

- In the page, on a desktop, a phone, a tablet and a phone lying down: the walk forward and back, every item half assembled and finished, a scroll that stops between two items (it must land on the next one).
- Without WebGL and with `Save-Data`: photos instead of the walk. With reduced motion: a still page with every item. The template already does all three.
- A machine without a graphics card shows the photos, not the walk: add `force: true` to `buildWalk` only while testing, and start Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- Smoothness and Safari need a real phone. Say so if it was not tried.

## Symptoms

| What is seen | Cause | Fix |
|---|---|---|
| `another view: ask for it again` | the model made a new picture | repeat the order; make the list of what stays longer |
| A thing has holes or loses a leg | it has the colour of what is behind it | an exact outline in `whole` |
| A piece of the table floats next to a chair | two outlines cross (the script says which) | an outline along the edge of the nearer one, instead of a box |
| A thing slides over the floor as the camera moves | its depth is wrong | put `touch` where it really meets the floor |
| The walls bend or the floor does not meet them | `vp` or `back` are off | check them with `look.mjs measures` |
| `the table does not fit` | corners, `foot`, or `table.jpg` not cropped to the real table | measure closer; crop the photo |
| The first view is not the photo | `door` or the `vp` of the street are off | measure closer |
| Two pieces fall as one, or one falls broken | they touch, or it has a neck | a shape for each in `split` |
| A bit of the plate falls with a piece | the empty plate is not quite the same | ask for that step again |

## Without an image model

Ask for the photos as below: the difference between two shots gives the same layers. If only the finished photos exist, use the `chain` mode (`scripts/depth-dolly/README.md`) for the walk, and let the items arrive finished.

## What to ask a photographer for

Tripod, and focus, exposure and light locked. **Each item:** camera straight above, 50 mm or longer, plain matt background that contrasts with the plate; one shot of the empty plate and one after each group is added, sauces last. **The walk:** the front with the door open, the room from the door, and the same two with nothing in front of the walls; the table from above. Nobody in the picture.
