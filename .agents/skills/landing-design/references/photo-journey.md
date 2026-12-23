# Photo journey: a walk through photos to a table where things put themselves together (routes H and I)

The visitor scrolls from the street, through the door, to a table seen from above. There each item (a dish, a product) arrives and assembles itself in front of them. No video and no motion model: a handful of photos cut into layers, drawn in the browser.

You must be able to see pictures: every measure is read off a photo and every result is judged by eye. If you cannot, say so and stop.

**One order is enough** ("make the photo journey with these photos"). Ask once, before you start, for what only the owner can give: the texts that are missing, leave to use an image model (paid: say how many pictures) and to install `sharp` and `playwright` if the project does not have them. If the project wants an approved spec first, write a short one from these steps and ask for its approval in that same message. After the answer, do the steps in order, to the end. They take the place of the workflow in `SKILL.md`; from there use only the tokens, what comes after the journey and the QA checklist.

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
| Table | its top from straight above, nothing else in the picture, cropped to the shape of the real table (not known: leave it; step 4 says if it does not fit) |
| Street, optional | the front, squarely, with the door open, the same room behind and wall on both sides of the door: a phone shows only the middle, as wide as 0.46 of the height. Without this photo the walk starts inside: leave `street` out |
| Items | one square photo each, from straight above, the whole plate with some plain background |

Without any photo of the inside this route is not possible: use another one from `media-pipeline.md`.

**A client's photos are rarely like that**: they are taken at an angle, with hands, people and captions. Order the one you need from the real one, attached (the command is in step 2). Its sentence:

| Photo | Sentence |
|---|---|
| Inside | Show this same room from its open doorway, looking straight in: camera level, at the height of the eyes, the vanishing point in the middle of the picture; floor, both side walls, ceiling and back wall in sight. In the middle, close to the camera and whole, [a table like those in the photo], bare, its long side towards the camera, 40% of the picture wide, nothing round it. No door frame. |
| Table | (attach the inside) Show the top of the table in the middle from straight above, so close that it fills the picture up to its four edges: the same material and colour, and its boards, if it has any, running from left to right. Nothing on it, no reflections, no shadows. |
| Street | (attach the inside too) Show the house of the first photo from across the street, squarely in front of its open door: camera level, at the height of the eyes. The doorway is in the middle, a quarter of the picture wide, with the house on both sides, and nothing covers it. Through it the room of the second photo is seen, exactly that room, well lit. |
| Item | Show this same dish from straight above, the camera pointing exactly down. The whole plate is seen, centred, with 5% of plain light-grey background round it. |

```text
Use your image generation tool to create one photograph from the attached one, and save it as [name].png in the current directory, [1536x1024; an item, 1536x1536].
[The sentence.]
It must be the same [room]: [what is seen in the real photo, thing by thing: material, colour, place, and how many]. Nothing is added and nothing is missing. Soft natural light, sharp everywhere, no people, no hands, no text except the signs of the place, letter by letter.
When it is done, compare it with the attached photo, thing by thing; if something is different, make it again. Reply with only the file name.
```

Look at each result next to the real photo: the same food and the same amount, the same furniture, the signs letter by letter. They show what the client sells: the owner approves them before they are published, and must know what no photo showed (a side wall, a ceiling), because it is made up.

Put them in a folder that is not published (`assets/source/journey/`) and look at each one. Write down what stands or hangs in front of the walls, and the order in which a person would put each item together.

### 1. Setup

The project needs `sharp` and `playwright` (development only) and its browser: `npx playwright install chromium`. If installing fails with `EROFS`, only the project and `/tmp` can be written (Codex): put `npm_config_cache=/tmp/npm PLAYWRIGHT_BROWSERS_PATH=0` before every command that installs or opens the browser. Open a page with the browser now. If it fails, that is the one reason to ask again: `EAI_AGAIN` when installing, or `listen EPERM`, is a sandbox without network; missing libraries need `npx playwright install-deps chromium` and the administrator password. Copy the four files that run in the page next to it (with React, next to the component of step 6). In the commands, `scripts/` and `assets/` are folders of this skill: write their whole path. The paths inside a `.json` start from its own folder.

### 2. Empty the photos

Ask an image model that edits photos for these pictures, all at the same time. They only take things away:

| Picture | What goes |
|---|---|
| `inside-empty.png` | everything that stands on the floor or hangs from the ceiling, the table too. What stands against the back wall (a bar, a fridge) stays |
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

With Codex, about 2 minutes each. If it answers `You've hit your usage limit`, no picture was made; it says when to try again:

```bash
codex exec -m gpt-6.3-astra -c model_reasoning_effort=high --skip-git-repo-check --sandbox workspace-write -C . -i photo.jpg - < order.md
```

Every photo and every generated picture goes into the asset manifest, and the page says that some images are generated from real photos.

### 3. Measure the walk

`node scripts/photo-journey/look.mjs grid inside.jpg grid.jpg` lays a ruler over the photo, as if it were 1536 wide: every number of `walk.json` is in that unit. Add `x0 y0 x1 y1` to see one part closer. Write `walk.json`:

```json
{ "to": "../../../public/journey/walk",
  "inside": {
    "steps": ["inside.jpg", "inside-empty.png"], "vp": [768, 480],
    "back": [[418, 616], [418, 230], [1118, 230], [1118, 616]],
    "things": [
      { "name": "lamp", "z": 2.6, "at": [[590, 255, 676, 360]], "thread": [[[633, 95], [633, 261]]] },
      { "name": "bench", "at": [[1021, 556, 1371, 739]], "touch": [[1033, 640], [1177, 727], [1359, 727]] }],
    "table": { "top": [[528, 623], [1008, 623], [1104, 680], [432, 680]], "foot": 915, "picture": "table.jpg",
      "legs": [[432, 720, 480, 915], [1056, 720, 1104, 915], [[557, 623], [591, 623], [562, 791], [528, 791]], [[979, 623], [945, 623], [974, 791], [1008, 791]]] } },
  "street": { "steps": ["street.jpg", "street-empty.png"], "vp": [720, 560], "door": [582, 380, 818, 760],
    "things": [{ "name": "planter", "at": [[850, 660, 1210, 870]], "touch": [1030, 850] }] } }
```

| Measure | How to find it |
|---|---|
| `vp` | where the lines that go away from you meet: follow two joints of the floor until they cross (if the ceiling gives another point, the floor is right). In the street photo, the height of the eyes: usually that of the photo inside, seen through the door |
| `back` | the back wall: floor on the left, up and over the ceiling (more points if it slopes), floor on the right. A bar in front of it counts as the wall: move every corner away from `vp` by the same factor, (y where the foot of the bar meets the floor − y of `vp`) / (y of the floor corner − y of `vp`); `inside-empty.png` shows that foot |
| `things` | from the farthest to the nearest. `at`: a box with some room around, or an outline where it crosses another thing. A row of chairs or tables along a wall is one thing |
| `touch` | where it touches the floor, a wall or the ceiling: one point if it faces you; two or more along its base if it goes away from you |
| `z` | instead of `touch`, for what hangs from a point that is not seen: (height of the photo − y of `vp`) / (y of the floor right under it − y of `vp`) |
| `thread` | the cable of a lamp: a line along it |
| `whole` | only if a thing comes out with holes: the exact outline of what has the colour of what is behind it |
| `top`, `foot` | the corners of the table top (far left, far right, near right, near left), and the height at which its near legs touch the floor |
| `legs` | a box exactly round each leg of the table, the ones at the back too; an outline if it slants. A cloth, or a single foot: leave it out |
| `door` | the opening in the street photo, exact |

Then `look.mjs measures walk.json measures.jpg`: every line must lie on what it names. The blue lines follow the edges between walls, floor and ceiling (with a bar, the frame of `back` goes through its foot); the green ones run along the joints of the floor and never cross them. Correct until they do; the rest depends on it.

### 4. Build the walk

```bash
node scripts/photo-journey/walk.mjs walk.json && node scripts/photo-journey/look.mjs walk walk.json
```

A normal room gives a focal length between 20 and 60 mm and a table with its real proportions. Look at `look-walk.jpg` and `look-walk-phone.jpg`, frame by frame, and at `look-walk-cut.jpg`, all that was cut out on a loud colour: a broken chair shows there first (scraps of wall or floor round a thing do no harm: they lie on that same wall or floor). Fix the JSON with the table of symptoms. Never retouch by hand what the scripts write.

### 5. Build the items

Write `items.json` (the header of `items.mjs` has every field), check it with `look.mjs measures`, build it and look at it. Its unit is the photo at 1024 wide; the ruler of step 3 already uses it for a square photo:

```json
{ "to": "../../../public/journey/items", "items": [
  { "id": "cookies", "steps": ["cookies.jpg", "cookies-empty.png"], "plate": [512, 512, 440, 440] },
  { "id": "stew", "steps": ["stew.jpg", "stew-1.png", "stew-empty.png"], "plate": [512, 512, 450, 450], "sauce": "ladle" }] }
```

```bash
node scripts/photo-journey/items.mjs items.json && node scripts/photo-journey/look.mjs items items.json
```

With more than four or five items, finish one of each kind first (loose pieces, a pile, a stew), show it, and then do the rest. A plate that is not an ellipse gets its outline. Pieces that touch are told apart where they narrow; a pile (chickpeas, rice) falls in handfuls, and that is right. Look at `look-items.jpg` and `look-items-cut.jpg`: as many pieces as in the photo, and nothing but food. Sauces are never dropped: `ladle` (a stew), `spoon` (spread under the food), `lines` (poured on top).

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

Change the tokens (two groups: the walk, always dark, because its canvas is the veil over the photos; and the table, dark or light as it is), the texts and the order of the items. Keep the numbers: they are the ones that felt right on a laptop and on a phone. Real content only.

### 7. Check

- `node scripts/journey-qa.mjs <url> --cta <selector> --only desktop,mobile,820x1180,844x390`, and look at its pictures one by one (`journey-qa-out/report.html`): every text can be read, on the still page too, no name lies over its item, the walk never jumps. A jump that it reports with the name of an item is that item arriving: it is right. A machine without a graphics card shows the photos, not the walk: add `--gl software` (about 5 minutes).
- By hand: a scroll that stops between two items lands on the next one.
- Without WebGL and with `Save-Data`: photos instead of the walk. With reduced motion: a still page with every item. The template already does all three. If the owner sees the still page on their own phone, that setting is on in it; the template has a commented line (`mode`) for an owner who wants the walk for everybody.
- Smoothness and Safari need a real phone. Say so if it was not tried.

## Symptoms

| What is seen | Cause | Fix |
|---|---|---|
| `another view: ask for it again` | the model made a new picture | repeat the order; make the list of what stays longer |
| A thing of the walk has holes or loses a part | it has the colour of what is behind it | the exact outline of that part in `whole` |
| `something else went away` | no outline holds it: a cable, a plant, a wide `at` that is not wide enough | widen the nearest outline or add a thing. A strip of the floor can stay |
| On a phone the house is not seen at the start | the door is wider than what a phone shows (the script says so) | a street photo from farther away |
| A piece of the table floats next to a chair | two outlines cross (the script says which) | an outline along the edge of the nearer one, instead of a box |
| A thing slides over the floor as the camera moves | its depth is wrong | put `touch` where it really meets the floor |
| The foot of the bar spreads over the floor like a skirt | `back` is at the wall, and the bar stands in front of it | `back` at the foot of the bar |
| The walls bend or the floor does not meet them | `vp` or `back` are off | check them with `look.mjs measures` |
| `the table does not fit` | corners, `foot`, or `table.jpg` not cropped to the real table | measure closer; crop the photo |
| The first view is not the photo | `door` or the `vp` of the street are off | measure closer |
| Two pieces fall as one, or one falls broken | they touch, or it has a neck | the exact outline of each in `split`: what is left out becomes a piece |
| Pieces with holes or in rings, or that drag sauce or plate with them; more pieces than in the photo | the model drew again what lies round them, or they have its colour | the outline of every piece in `pieces` |

## Without an image model

Ask for the photos as below: the difference between two shots gives the same layers. If only the finished photos exist, use the `chain` mode (`scripts/depth-dolly/README.md`) for the walk, and let the items arrive finished.

## What to ask a photographer for

Tripod, and focus, exposure and light locked. **Each item:** camera straight above, 50 mm or longer, plain matt background that contrasts with the plate; one shot of the empty plate and one after each group is added, sauces last. **The walk:** the front with the door open, the room from the door, and the same two with nothing in front of the walls; the table from above. Nobody in the picture.
