# Project Memory — Sarom

Knowledge base for this project: decisions, constraints, and answers to things
that will come up again. `BUILD_LOG.md` is the chronological history of what
was built and fixed; this file is the reference for *why* and *how it works*.

**Scope has grown past the homepage.** Five routes now: `/` (homepage),
`/ecatalogue` (all 204 catalogues, filterable), `/about` (7-section editorial
page), `/store-locator` and `/contact`. `PRODUCT.md` holds the positioning brief. Nav no longer carries "Brands".

---

## Stack & structure

- Next.js 16.3.1, React 19.1.1, TypeScript strict, GSAP 3.13 (ScrollTrigger).
- All copy/links/product data: `lib/content.ts`, `lib/replicas.ts`. Edit there, not in components.
- CSS split by concern: `tokens.css` (design system) → `components.css` (chrome) →
  `sections.css` / `compositions.css` / `collections.css` / `replicas.css` / `editorial.css`
  (per-section) → `responsive.css` (breakpoints last, wins the cascade).
- Motion engine: `lib/motion.ts` + `components/Motion.tsx` (`Reveal`, `LineReveal`,
  `ImageReveal`, `Marquee`). ScrollTrigger only toggles `data-inview`; CSS owns transitions.
- Real photography: extracted from `reference/Brand Book.pdf` via `pdfimages` (152 images,
  886–3277px). Live-site scrapes topped out at 541px and were the original blur cause.
  Pipeline: `reference/build-assets.py` → `public/media/product/`.
- **Per-page files.** `/ecatalogue`: `components/CatalogueWall.tsx` + `lib/catalogues.ts` +
  `app/catalogue.css`. `/about`: `components/AboutPage.tsx` + `lib/about.ts` +
  `app/about.css`. Shared: `components/Threadline.tsx` (draw-on-scroll SVG line),
  `components/useTileWipe.ts` (the Slider-Revolution-style clip-path wipe, now used by
  Showroom, Collections and The Edit alike).
- **Motion idiom, used everywhere now:** GSAP writes exactly ONE custom property per frame
  (`--p`, `--pos`, `--x`, `--ap`); CSS computes every consequence from it. A five-item
  carousel costs one style write per frame regardless of item count. CSS trig
  (`sin()`, `cos()`, `atan2()`, `hypot()`) does the geometry — see the Why Sarom orbit.

## Brand constraints

- **Palette**: Dusty Peach `#E5C8B9`, Soft Sage `#B9C8B3`, Powder Blue `#B8D5DE`, Warm Ivory
  `#F5F0E8`, Muted Lavender `#C9C3D1`, Light Blue `#D2E8FF`. Foundation is warm ivory/linen/
  charcoal `#14110F` — pastels are accents, never the ground.
- **Accent rotation**: each section sets `--accent` once (in `tokens.css`, bottom block);
  hovers/rings/fills read from it. One-line change to re-theme a section. Current assignment:
  Collections→Powder Blue, Showroom→Light Blue, The Edit→Dusty Peach, In the Room→Soft Sage,
  Our Story→Muted Lavender, House Brands→Powder Blue, CTA→Dusty Peach, Footer→Lavender.
- **Two-tone headings**: `.tt em` — NOT raw Dusty Peach as text (1.39:1 on ivory, fails AA).
  `--ink-2: #7E5F4D` is the same hue darkened — 5.10:1 on ivory, 4.66:1 on linen. On dark
  grounds `--ink-2-dark` uses Dusty Peach directly (11.9:1, fine there).
- **Typography — SUPERSEDED, read this not the older notes.** The typeface is now
  **AvantGarde BT** for both display and body (`--font-display` / `--font-body`,
  `tokens.css:116`), fallback chain Century Gothic → Questrial → Futura. Albra is no longer
  used anywhere. The same `local()`-first pattern applies: three `@font-face` blocks list
  many `local()` aliases (`AvantGarde Bk BT`, `ITC Avant Garde Gothic Book`, …) so the real
  face renders if installed on the *viewer's* machine.
  **`public/fonts/` does not exist**, so `AvantGardeBkBT-Book.woff2`,
  `AvantGardeBkBT-BookOblique.woff2` and `AvantGardeMdBT-Medium.woff2` 404 on every page
  including the live homepage. Harmless (the fallback chain covers it) but it means every
  console check shows 3 pre-existing 404s — don't chase them as a new bug. Resolves the
  moment the client supplies those three `.woff2` files.

## Known gotchas (don't rediscover these)

- **Next image optimizer serves stale bytes keyed by path, not content.** Survives cache
  clears and server restarts. Fix: pre-cropped/pre-sized product assets carry `unoptimized`
  on the `<Image>` tag (13 tags in Compositions.tsx/Sections.tsx). If a "fixed" image still
  looks wrong after a rebuild, check for a missing `unoptimized` flag before anything else.
- **CSS cascade order bugs are easy to introduce when inserting a block mid-file** — a
  `@media` override placed *before* the base rule it's meant to override gets silently beaten
  by the base rule later in the file. Always insert overrides after their base declaration.
- **Radii must derive, not be hand-picked.** `--r-outer → --r-panel → --r-img` chain on `.comp`
  in `compositions.css`. This is what makes nesting read as one carved object instead of
  stacked boxes — the detail that was missing before the "replica parity" pass.
- **Concave/inverted corners**: live implementation is `.belong__previews::after` — two
  corner-anchored radial gradients filleting the join where the thumb-row cradle meets the
  panel's straight edge. Two traps: (1) `circle closest-side at <corner>` resolves to
  **radius 0** (the centre sits ON two sides), flooding the tile with the end colour and
  rendering a blocky step — use `farthest-side`. (2) Stop order decides which side gets
  rounded: ivory must take *tile MINUS disc* (`transparent 99%, ivory 100%`) so the DARK
  corner is rounded off; inverting it leaves a dark spur stabbing into the corner.
- **Don't put a decorative `clip-path` on anything carrying `.reveal-img`** — `ImageReveal`
  animates `clip-path` and `html[data-js] .reveal-img[data-inview="true"]` wins on
  specificity, silently erasing it once the reveal completes. Use `mask-image` instead.
- **Measure the reference, don't eyeball it.** The 01-Collections mockup *looks* like it has
  a curved/organic seam; tracing it (PIL, ivory-luminance test) showed the panel's left edge
  at x=311 for every row 300–492 and its top at y=122 — dead straight. A whole pass was
  built on the wrong premise before measuring. Also: a brown/photographic panel defeats
  naive `r>g>b` colour classing (washed highlights read as neither brown nor ivory) — test
  for the ivory *ground* instead, it's far more separable.
- **A negative-`z-index` pseudo-element still paints ABOVE its own parent's background.**
  Painting order inside a stacking context puts negative-z children after the context
  element's own background. So `.pill::before { z-index: -1 }` cannot be used to ring a
  pill — it covers it. Use a spread `box-shadow`, or a wrapper element that *is* the ring.
- **A `box-shadow` ring follows the element's own `border-radius`.** Ringing a pill-shaped
  button therefore produces a pill-shaped channel that curves away near its rounded ends,
  leaving dark slivers where it should meet a straight panel edge. When the channel must be
  a rounded *rect* (as in the reference), wrap the element and style the wrapper instead —
  `.belong__shopwrap` is that pattern: `padding` on the two inset sides only, background =
  ground colour, radius on the single exposed corner.
- **Keep `--fillet` smaller than the corner radius it sits next to.** The panel-edge strip
  above the thumb cradle is only ~70px; a fillet larger than `--panel-r` leaves no straight
  edge between the two arcs and the corner reads as a floating lozenge.

- **`.sect` padding-block is declared in `globals.css`'s own body, AFTER every `@import`.**
  So a single-class override in an imported partial (`.house`, `.journey`) ties on
  specificity and loses on source order. Fix is two classes: `.sect.house`,
  `.sect.wall__body`, `.sect.journey`. This has bitten three separate sections.
- **The reveal engine owns `transform` AND the whole `transition` shorthand** on any
  `[data-reveal]` element. `html[data-js] [data-reveal][data-inview="true"]` is (0,3,1), and
  `[data-reveal]` re-declares `transition` wholesale. So hover motion on a reveal element is
  silently dead — put it on a non-reveal child, or use the independent `scale` property.
- **One writer per custom property.** Two ScrollTriggers writing the same `--var` on the same
  element do not average or cleanly last-write-win — they *alternate*, and the value goes
  non-monotonic. On the journey rail the pin (7956→8983) and `Threadline`'s own trigger
  (7370→8219) both wrote `--p`; it measured `0 → 0.93 → 0.58 → 0.86 → 1` and the line drew,
  retracted, drew again. Grep for other writers before adding a scroll-driven component.
- **A self-driven ScrollTrigger is meaningless inside a pin.** Once the section pins, the
  element is frozen in the viewport, so its own start/end progress stops measuring anything.
  The outer pin must own the progress and the inner component accept it — that is what
  `Threadline`'s `externalDrive` prop (a media query) exists for.
- **`offsetWidth` is the wrong measure for a horizontally overflowing rail.** The journey
  track's padding box is 1440 while its content spans 2092; sizing the SVG to `offsetWidth`
  built a path that stopped 650px short, in mid-air. Use `scrollWidth`.
- **Inline custom properties beat stylesheet ones — watch for name collisions.** `--ang` was
  used for the Why Sarom orbit angle in CSS while the component already set `--ang` inline
  per item for its thread direction, so every item stayed pinned to a fixed arc and the ring
  never turned. Renamed to `--orbit`. Symptom of the class: motion that looks static.
- **A local default shadows an inherited value.** `--p: 0` on `.thread` froze every node at
  scale 0 while the line drew fine, because `--p` is published on the *parent* so anchored
  content can read it too. Don't re-declare a variable you intend to inherit.
- **Measure reveal targets with `offsetTop`/`offsetLeft`, not `getBoundingClientRect()`.** The
  reveal engine holds `dir="up"` elements translated 70px down until they enter view, so a
  rect-based measurement threads geometry through where cards *start*, not where they settle
  (measured 158 pre-reveal vs 88 after). `Threadline.layoutBox()` walks `offsetParent` for
  exactly this reason.
- **Pin length should track the travel distance, near 1:1.** Stretching a pin to "smooth"
  horizontal motion does the opposite: it decouples the rail from the wheel, so the page holds
  still while content crawls. The journey rail ran at a 0.46 ratio and read as broken. If a
  settle at the end is wanted, add dead scroll and *clamp* the mapping (`progress /
  travelShare`) so it becomes a genuine hold, not a slower ramp. Keep `scrub` ≤ ~0.8; 1.2
  reads as mush.
- **Vertical padding in `vh` shrinks exactly where more is needed.** The journey heading slid
  under the fixed nav on short (700–760px) windows because its padding was `vh`-based. Raise
  the clamp *minimum*, don't scale the whole thing.
- **A JSX comment cannot sit directly inside an arrow-function return** before the element
  (`WHY.map((w,i) => ( {/* … */} <div/> ))`) — it is a parse error. Put it above the `.map`.
- **`text-wrap: nowrap` must be scoped to a breakpoint.** Unscoped, a 27-char hero line pushed
  a 390px screen into horizontal overflow.
- **Equal-height cards in a row need `margin-top: auto` on the trailing element**, not fixed
  padding — journey bodies run 2–4 lines and the images were 51px out of register. Make the
  card a flex column and push the image down.

- **A decorative overlay above the content will strike through text, and you may not be able
  to reproduce it.** `.thread` sits at `z-index: 2` on `.journey__track` while `.journey__stop`
  had no z-index, so the timeline line painted OVER the year headings. `.journey__year` uses
  `line-height: 1`, and on a display face the ink routinely overflows its line box — so on a
  machine with the real AvantGarde installed the digits rose into the line and were struck
  through, while every measurement here came back clear (21–32px) because `public/fonts/` is
  missing and headless Chrome fell back to a substitute with different ascent. **A clean
  measurement on the fallback font does not prove the client sees the same thing.** Fixed on
  both axes: `.journey__stop { z-index: 3 }` so text wins on paint order regardless of
  metrics, and the padding band widened so the line is not near the ink at all (32px → 44px).
- **`box-sizing: border-box` is global, so padding is subtracted from a fixed `height`.**
  `.journey__shot` declared `height: 189px; padding-top: 20.8px` and rendered a 168px picture.
  Use `box-sizing: content-box` where `height` is meant to be the picture itself.
- **Size a pinned section's flexible element from the space left over, not a bare `vh`
  fraction.** Everything other than the photograph in the journey section is ~535px tall at
  every width, so `height: clamp(150px, calc(100svh - 545px), 330px)` fits at every viewport
  height. A flat `29svh` grew the section to 741px on a 720-tall window and broke the pin's
  fit. **A pinned section that exceeds the viewport silently clips its own bottom.**
- **Check `object-fit: cover` against the SOURCE aspect ratio, not just the box.** The journey
  photographs are portrait (267x388, AR 0.69) and were being poured into a 350x168 box
  (AR 2.08) — `cover` was discarding two thirds of every image. Now 350x330 at 1440x900, 65%
  visible. A horizontal rail always crops portrait sources; the job is to make it gentle.
  Known limit: at viewport heights ≤650px the section still cannot fit (689px) — it could not
  before either, this is not a regression, and the copy alone sets that floor.

- **The global `svg { max-width: 100% }` reset silently rescales any svg wider than its
  parent.** A svg keeps its viewBox aspect, so clamping the width makes `preserveAspectRatio`
  shrink the whole drawing AND centre it vertically. The journey thread (2092 wide in a 1440
  box) rendered at 69% and 89px lower than its coordinates said — which is what put the rail
  through the year headings. Any Threadline on an overflowing rail needs `max-width: none`.
- **Never measure SVG with `getBBox()` plus a screen-space offset.** `getBBox()` is user-space
  and ignores `preserveAspectRatio` scaling, so `svgTop + bbox.y` reported the rail at y=230
  while it painted at 317. That flawed probe returned "no overlap" across 30 viewport/zoom
  combinations while the client was looking at the overlap. Use
  `getBoundingClientRect()` on the rendered element. **A confident measurement built on the
  wrong coordinate space is worse than no measurement — it argues against the client.**
- **A progress rail needs a BASE line, not just a progress line.** Without the full track
  drawn underneath there is nothing ahead of the progress, so it reads as a stray mark rather
  than a track being filled. `.thread__base` at 0.22 opacity.
- **"Active" is a comparison between neighbours.** A step cannot know it is the current one
  from its own threshold — it needs the NEXT step's too (`--tn`), so active is
  "reached, and the one after is not".
- **Detect a stacked layout from the anchors, not a media query.** Threadline compares x-spread
  against y-spread; if the anchors form a column it rails down the left gutter instead of
  through the centre of the copy. Follows whatever the layout actually did, at any breakpoint.

- **Match the mechanic to the content, not to the reference site.** Why Sarom orbited one of
  five reasons into view and ghosted the rest; the client rejected it repeatedly. The
  reference it copied (pear.no) carries a question with a long answer per item, which is what
  earns a scroll-jack. Five one-line claims want to be COMPARED — hiding four of five fights
  the copy. Rebuilt as a numbered 01-05 index, all legible at once. **When a section is
  rejected several times, stop tuning and re-examine the mechanic.**
- **Measure contrast over photographs, don't assume it.** Hide the text, screenshot the true
  background, take the 95th-percentile luminance under each text box and composite the
  foreground at its own alpha. Why Sarom's inactive row bodies measured 3.27:1 over a bright
  patch — well below AA — while looking fine at a glance. Fixed to a worst case of 6.93:1.
- **Scrims: prefer one linear gradient to a linear plus a radial.** The two stacked took the
  photograph to near-black AND painted a visible disc across the middle of the section.
- **Anchor a fade-out to the section LEAVING.** `bottom 78%` fires very early on a section
  only ~1.2 viewports tall — its bottom enters the viewport long before the reader is done.
  `bottom 40%` -> `bottom 2%` holds the section at full opacity across its readable span.
- **`ch` in a grid template resolves against the GRID's font, not the child's.** `minmax(0,
  22ch)` for a column of display-type titles came out ~176px against titles needing 300+, so
  three of five wrapped. Size such columns in px/vw.

- **Sarom has NO testimonials, reviews or client quotes.** Searched the Brand Book and
  sarom.info: zero hits for testimonial/review/quote/dealer. Any reference design built around
  social proof has to be refilled with real Sarom content — the five Why Sarom reasons, the
  catalogue covers, the 11 collections or the reach figures. Never write a quote.
- **In a fixed-headline card sweep, the headline must NOT move.** The depth comes entirely
  from cards crossing its plane; parallax the type as well and neither layer reads as being in
  front of the other. Verify by asserting the headline's bounding box is identical at every
  scroll sample.
- **Cards that cross type should be near-opaque, not glass.** Translucent panels turn the
  letters behind them into a smear rather than depth, and body copy loses contrast over
  whichever glyph happens to be behind it.
- **Cap depth-of-field blur at ~1.4px.** Past roughly 1.5px it stops reading as distance and
  starts reading as a rendering fault.
- **Measure a pinned section using the trigger's own start/end, never a fixed scroll offset.**
  A probe that scrolled to `sectionTop + 120` reported 0 cards on screen at 1000px wide and
  looked like a real bug; the pin spacer means the measured section top is not the pin start.

- **`filter` and `backdrop-filter` cannot coexist on one element in Chrome** — the element's
  own filter kills its backdrop-filter, and an ancestor filter kills a descendant's. Pick one.
  For frosted cards over type, the frosting is almost always the one worth keeping.
- **Lightning CSS emits only `-webkit-backdrop-filter`** in this project's build. Reading
  `getComputedStyle(el).backdropFilter` therefore returns "none" even when frosting works —
  a false alarm. Verify visually, or read the prefixed property.
- **Reset EVERY property a scroll effect touches in the static fallbacks.** The mobile and
  reduced-motion blocks reset `transform` and `filter` but not `opacity`, so cards driven by a
  position-derived falloff sat at 0.58 with no `--xn` ever written. Same class of miss as
  zeroing a gutter: the fallback is written once and then not revisited when the effect grows.
- **To reproduce a reference's motion, use optical flow and FIT, don't eyeball.** Grouping LK
  flow into horizontal bands showed noomo's cards share one `dx` (a rigid train), while
  fitting `dy = a + b*x` per frame separated page scroll from tilt and exposed a consistent
  negative `b` — the cards ride an arc. That gradient was invisible by eye and was the whole
  difference between the build reading right and reading wrong.

- **Three separate things silently kill `backdrop-filter` in Chrome**: `transform-style:
  preserve-3d` on an ancestor; an ancestor with a `transform` (it becomes a BACKDROP ROOT, so
  descendants can only frost what is painted inside it); and an animated `opacity` on an
  ancestor (promotes it to a layer, also a backdrop root). If a frosted panel must blur
  something painted OUTSIDE its parent, none of those may sit between them.
- **TEST backdrop-filter, never infer it.** Set `background: transparent` and
  `backdrop-filter: invert(1)` on the element and sample the region: bright means it
  composites, unchanged means it does not. Reading `getComputedStyle().backdropFilter` is
  useless here (Lightning CSS emits only the `-webkit-` form, so it returns "none"), and
  judging by eye is worse — three rounds of inference on this project concluded the frosting
  was dead when it had worked all along, and the panel was pushed to 0.92 alpha to compensate,
  which is exactly what made the cards look flat.
- **Glass over a DARK ground has a hard alpha floor.** Dark body copy stops clearing AA below
  about 0.75 panel alpha over charcoal. Below that, switch the card's text to light instead.
- **A real 3D side face needs `preserve-3d`, which costs the frosting.** Fake thickness in 2D:
  a lit top inset edge, a shaded bottom one, an offset SOLID shadow for the bottom face, and a
  pseudo-element per side fading in against the sign of the rotation.
- **"It's hiding behind X" is often not a z-order bug.** Hit-test before touching z-index —
  `document.elementFromPoint` said the card was topmost while it plainly looked behind. The
  real cause was a translucent panel letting bright type read through it.
- **Linear rotation means "straight" lasts one instant.** Cube the signed distance from centre
  (`--d3`) so the middle third is flat and the element genuinely HOLDS square while it crosses.

- **`--radius-md` DOES NOT EXIST.** The scale in `tokens.css` is `--radius-sm` (2px),
  `--radius` (4px), `--radius-lg` (14px), `--radius-pill`. An undefined `var()` silently falls
  back to the property's initial value, so `var(--radius-md)` renders SQUARE corners rather
  than erroring — it survived several passes on the Why Sarom card unnoticed. Check a
  custom property exists before using it, and verify `borderRadius` computed, not just the source.
- **Never chain a file edit behind a `grep` that may find nothing.** `grep ... && python <<EOF`
  silently skips the edit when grep exits 1, and the verification that follows then measures
  the OLD file and reports plausible-looking "bugs" that are not real. Cost a full debugging
  round. Use `;` or run the edit on its own.

- **`align-items` centres on the CROSS axis — check `flex-direction` first.** A flex child
  that inherits `flex-direction: column` from a shared base class is centred HORIZONTALLY by
  `align-items: center`; the vertical axis needs `justify-content`. This left the Journey
  closing statement at the top of its card with 420px of dead space under it, looking like a
  layout bug rather than a one-property omission.
- **This client rejects pinned sequential reveals for short content.** A pin that holds the
  page to deal out three one-line statements reads as the page having stalled. Pins are fine
  where there is genuinely a lot to travel through (the card sweep, the timeline rail); for a
  few short blocks, use a stagger.

- **Store data: 195 stockists across 25 states**, scraped from
  sarom.info/store-locator.php into `lib/stores.ts`. The source has NO store names and NO
  coordinates - only a state and a postal address - which is why `/store-locator` pins per
  state and sends the address string to Google Maps search instead of a lat/lng. This is not
  the "1,000+ stores" the brand claims; those are different figures.
- **India map data: use Natural Earth (PUBLIC DOMAIN), never GADM.** GADM forbids commercial
  use and is recognisable by its `ID_0` / `ISO` / `NAME_0` / `NAME_1` property names. Check the
  licence before shipping any geodata on a client site.
- **Depictions of India's external boundaries are regulated.** Any map of India on this site
  is decorative, and the client must check it against the official Survey of India depiction
  before going live. Flag this every time a map is added.
- **A tilted map needs the plane and the pin layer to share the SAME transform**, with each pin
  counter-rotating by the tilt angle plus a translateZ lift. Any difference between the two
  layers and every pin drifts off its location.
- **Never use a `"\1"` backreference in a replacement string inside a shell heredoc.** It
  collapses to chr(1) and silently destroys the captured text - it ate the pincode from all 195
  store addresses and only showed up as a tofu box in the rendered page. Use a lambda.

- **An element that mounts ALREADY in view never transitions.** Its first painted style is the
  end state, so there is nothing to animate from - the delays compute correctly and do nothing,
  which looks like a stagger that is simply too fast. Use a CSS `animation` with
  `animation-fill-mode: both` instead: it runs on mount regardless of prior state and holds the
  start state until each element's delay elapses. Diagnose by sampling how many elements have
  landed over time, not by watching.

- **To place a marker inside a map region, use the POLE OF INACCESSIBILITY, not a centroid.**
  Averaging ring vertices is not a centroid at all - it drags toward dense vertices, and
  coastlines have far more than inland borders, which put Punjab's pin over Himachal. A true
  centroid fixes the bias but still falls outside concave shapes (Gujarat wraps the Gulf of
  Kutch). Compute it on the SIMPLIFIED ring that gets rendered, on the largest ring only, and
  assert every marker lands inside its own polygon at generation time.
  Generator: `reference/build-india-map.py`.

- **Overlaying HTML markers on an SVG map: the stage box MUST match the viewBox aspect
  exactly.** Markers positioned in `%` of the element box and artwork laid out by the viewBox
  are two different coordinate systems, and `preserveAspectRatio`'s default `xMidYMid meet`
  letterboxes the drawing the moment the aspects differ - so every marker drifts. Cost two
  wrong diagnoses on the store locator.
- **A hidden-but-present grid row still reserves space.** A label shown only on hover still
  gave `.loc__pin` its height, so `translate(-50%, -100%)` anchored the element below an
  invisible label. Take such labels out of flow (`position: absolute`).
- **`getScreenCTM()` ignores CSS 3D transforms**, so any SVG hit-test on a tilted map is
  meaningless. Neutralise the transform first (safe when every layer shares it), then test with
  `path.isPointInFill()`.

- **"The Edit" films section has NO video files.** `public/media/films/` holds only jpg poster
  frames; the `src: ".../film-N.mp4"` field is an unused identifier and the play button is the
  site's own overlay. Each tile links out to the Instagram post. Adding a reel = one poster
  + one entry in `FILMS.items`; the counter and dots derive from `items.length`.
- **Instagram now login-walls unauthenticated fetches** - curl gets a shell with no `og:image`
  and no CDN URLs. Loading the post in a real browser still exposes the `og:image` meta tag,
  which is how poster frames are obtained. Always check `og:description` for the account name
  and date first, to confirm the post is actually the client's own content before downloading.
  Instagram CDN URLs are signed and expire, so store the frame locally - never hotlink.

## Reference mockups — which file drives which section

The client's mockups are unlabelled WhatsApp screenshots in `reference/`. Mapping:

- `WhatsApp Image 2026-08-20 at 1.05.20 PM.jpeg` — the **"Furniture, Made to Belong"** tablet
  mockup. This is the reference for **01 — Collections** (`.statement` / `.belong`).
  Card measures 562x399px inside that JPEG; card origin (88, 115).
- `WhatsApp Image 2026-08-20 at 1.05.20 PM (1).jpeg` — the **LUMORA** dark mockup. Reference
  for **03 — Studio** (`.studio`).
- `WhatsApp Image 2026-08-20 at 1.44.59 PM.jpeg` — long scroll of "Objects That Shape
  Everyday Living" / "A Letter Worth Keeping" / LOMORA footer. Drives the lower editorial
  sections.
- `(2).jpeg` and `1.45.00 PM.jpeg` — further frames of the same set.

### 01 — Collections: the measured geometry (as built)

Ratios of the card box, all traced not guessed. Scale factor from mockup px to the 1440
build is **2.29**.

| | Reference | Built |
|---|---|---|
| Seam (panel left edge) | 39.9% of width, **straight** | 40.7% |
| Thumb-row breakout ends | 59.3% | 59.3% |
| Breakout band | 10.3%–41.9% of height | ~9.0%–45.4% |
| Thumb aspect | 1:1 (109x112px) | 1.000 |

The panel is a **plain rounded rect**. The only thing interrupting its straight left edge is
the thumbnail row, which is deliberately *wider than its own grid column*: it spans the
column, crosses the gutter and punches `--reach` into the panel, backed by an ivory cradle
(`::before`) so it reads as the light column bulging out. `::after` draws the two concave
fillets, parked on the seam via `calc(100% - var(--reach))`. The shop pill is flush in the
panel's top-right corner with an ivory channel on its left and bottom only.

Geometry vars live on `.belong` (`--col-gap`, `--left-pad`, `--reach`, `--cradle-pad`,
`--panel-r`, `--cradle-r`, `--fillet`, `--thumb-r`) so the cradle can compute where the seam
falls. Breakout + cradle + fillets all switch off below 1024px.

**Note:** the build's comp is proportionally wider than the mockup card (1.73 vs 1.41), so
width ratios and height ratios cannot both match. Width was matched; the cradle therefore
runs ~3.5pp taller than the reference. That is expected, not a bug.
- **GSAP pin engaging on the wrong trigger**: pin the specific element that should hold still
  (e.g. `.edit3__viewport`, the card row), not the whole section — otherwise headings/copy get
  dragged along and can't scroll away first.
- **Playwright/Chrome verification**: the in-app Browser pane's compositing is unreliable in
  this environment. `reference/shoot.mjs`, `diag.mjs`, `pincheck.mjs`, `labels.mjs` drive the
  installed Chrome via `playwright-core` instead — more reliable for pixel-level checks.

## Content facts (real, from live site — don't invent)

- 11 collections: Alesia (Bouclé), Addis (Chenille), Antalya (Velvet), Aston (Leather),
  Bikaner (Jacquard), Charcoal (Textured), Cortina (Chenille), Coventry (Bouclé), Gizel
  (Velvet), Jodhpur (Jacquard), Wooly (Knitted).
- 5 house brands: SJ, Oofy, Matlin, Smart Plus, Beds & More.
- Contact: Sarom Fab Pvt. Ltd., 2nd Floor, Kerom, Plot No A/112, Wagle Industrial Estate,
  Thane West – 400604. customercare@sarom.info, +91-8657944323.
  The **contact page** carries a LONGER form of that address than the footer does — it adds
  the two landmarks "Near Toyota Showroom, Next To SBI Bank". Both are the client's; `/contact`
  uses the full one, `SITE.address` stays the compact one. There is also a second,
  **registered office**: VidyaVihar, Mumbai – 400086, same email and phone.
- Performance tags (from live site): Water Repellent, Child Friendly, Party Friendly, Pet
  Friendly, Durable, Easy Clean, Stain Friendly, Fire Retardant.
- **204 catalogues** drive `/ecatalogue`, in `lib/catalogues.ts`, filterable by brand and by
  category. Two audits were run over the covers and both found real problems: **22** pointed
  at files that had been deleted, and **17** were photographs of physical swatch books rather
  than product photography. Both were fixed — if a cover looks wrong, check it against the
  live site before assuming a code bug.
- **Bedsheet catalogues are still a stand-in.** "Beds & More" is standing in for real bedsheet
  catalogues that the client has not supplied.
- **5 catalogues have no PDF on sarom.info**: Regalia, Cloud, Willow, Auralia, Abruzzi.

## The /contact page — the form is not ours

`/contact` is `components/ContactPage.tsx` + `lib/contact.ts` + `app/contact.css`, with a
route handler at `app/api/contact/route.ts`.

**The enquiry form belongs to the client's vendor.** Their live contact page iframes a form at
`spectrum-impact.org/saromwebsiteformlive/`. We render our own markup but post the vendor's
exact payload — `first_name`, `phone_number`, `email`, `f_option` (values `End User` / `Store`
/ `Interior or Architect`), plus `submit` — **proxied server-side**. Both browser-side options
fail: a native form POST navigates the visitor onto the vendor's bare success page, and
`fetch` is blocked cross-origin with no CORS. The names live once in `FIELD_NAMES`; renaming
one silently detaches the form from the client's inbox. `CONTACT_FORM_ENDPOINT` overrides the
URL.

- **There is no message field, on purpose.** The handler accepts those four fields and no free
  text. Do not add a textarea until the handler accepts one — it would collect what the
  endpoint discards.
- **Never fire a live submission to verify.** It puts a real lead in the client's inbox. The
  route rejects invalid payloads *before* any outbound fetch, so validation is testable
  (400s, 405 on GET, honeypot → silent 200); the form's failure and success paths are testable
  by intercepting `/api/contact` in Playwright.
- **`maxLength` on a phone input is a trap.** It counts raw characters, so "+91 86579 44323"
  is cut to "+91 86579 " and a digit-strip then yields `9186579` — silently wrong. Use
  `normalisePhone()` from `lib/contact.ts` (shared by form and route), not an inline strip.
- **The Google Maps embed is the client's verbatim `pb=` string**, kept because it carries
  Google's own place id for "Kerom" and therefore lands on the real building. Rebuilding it
  from a lat/lng would invent coordinates the source does not publish — same rule as the store
  locator. Its viewport is a ~240km span and the centre sits ~14km west of the pin, so
  tightening the zoom needs real coordinates first.
- **Headless Chrome does not composite Google Maps tiles.** The frame loads (200s) and the
  embed's own UI chrome paints, but the map reads as a blank grey box. Verify the map headed.

## The hero video: two cuts, and the sound toggle is gone for good

`/` serves **two** files, picked by viewport (`components/Hero.tsx`):

- `public/media/sarom-interiors.mp4` — 1920x1080, desktop and tablet.
- `public/media/sarom-interiors-portrait.mp4` — 1080x1920, phones.

Chosen with `<source media="(max-width: 680px)">` so the browser resolves it **during HTML
parse** and fetches only one 11MB file. 680px is the site's own phone breakpoint
(`responsive.css`), not a new number. `<source media>` is NOT a live query — it resolves once
— so a `matchMedia` listener calls `video.load()` when the viewport crosses the breakpoint,
guarded on the match actually changing because `load()` restarts playback from zero.

**Sound: the control came BACK on 2026-09-12, as an icon.** History, so it does not get
re-litigated: the original "Sound Off / Sound On" TEXT pill was removed on 2026-09-11 at the
client's request (and was dead anyway — those files had zero `soun`/`mp4a` atoms). The
2026-09-12 videos DO carry real audio (~82-87KB decoded in 3s), the client then asked why they
could not hear it, and chose a **small speaker icon, no text**. So:

- The film ALWAYS starts muted. This is not negotiable — an unmuted autoplay is blocked for a
  first-time visitor (Safari/iOS outright), and a blocked autoplay leaves the hero frozen on a
  still. The icon is what opts into sound.
- `.hero__sound` is a FLEX ITEM inside `.hero__foot`, not an absolute overlay. Both bottom
  corners are spoken for — the fixed WhatsApp FAB owns bottom-right of the viewport, the tag
  list bottom-left — and a floating version measured collisions with the headline at 390px and
  1024px. In the row, layout keeps it clear with no offsets to maintain.
- `.hero__tags` carries `margin-right: auto` because the foot is `space-between`: with three
  children the tag list would centre, and it had always been left-aligned.
- The breakpoint `load()` must re-apply `v.muted` — `load()` restores the muted ATTRIBUTE from
  markup, so an unmuted visitor would be silently re-muted by rotating their phone.

The `<video muted>` attribute stays regardless: that is what permits autoplay, and is not the
toggle.

## The Inspiration section and /journal articles

`components/Journal.tsx` (homepage section 05) + `components/JournalArticle.tsx`
+ `app/journal/[slug]/page.tsx`. Data: **`lib/journal.ts`, which is GENERATED** —
regenerate with `python reference/ingest-journal.py`, never hand-edit it.

- **The copy is read out of the client's .docx files, never retyped.** Add a
  blog by appending to POSTS in the generator and re-running it.
- **Bold does not mean heading.** Word bolds headings, but the client also bolds
  closing SENTENCES. Rule: bold + no terminal punctuation -> heading; bold +
  full stop -> "cta" (a styled sign-off). Getting this wrong puts an `<h2>` at
  the foot of an article with nothing beneath it.
- `JOURNAL_TOPICS` is **derived from the posts**. Do not hard-code it again —
  the old fixed list left chips that filtered to nothing.
- The six posts that used to be in `lib/content.ts` were **invented placeholder
  copy** and were deleted on 2026-12-14. Do not reinstate them.

**`.shell` beats an unscoped page rule.** `.shell` is defined in globals.css
AFTER the `@import` block, so for any element carrying both `shell` and a page
class, the page rule must be scoped (`.sect.jart .jart__body`, two classes) or
it silently loses on order. This cost a full-width reading column.

**A page-wide Playwright screenshot resizes the viewport and resets the reveal
observers**, so below-fold copy photographs as BLANK even when it renders fine.
Twice that looked like a missing-body bug. Assert on computed opacity after
scrolling; never conclude from the screenshot alone.

**Hero images are capped by HEIGHT, not cropped to a ratio.** The sources run
from 3:2 landscape to 866x1024 portrait; a fixed wide ratio takes a band out of
the middle of the founders portrait and cuts their heads off.

## Where the site lives

- **Production is `https://sarom.co.in`** (confirmed by the client 2026-12-14).
  Verify every deploy against it, never against the Vercel URL.
- **THEY ARE TWO DIFFERENT DEPLOYMENTS, and a git push updates only one.**
  Measured from the response headers on 2026-12-14:
    - `sarom.co.in`          -> `Server: nginx/1.28.3 (Ubuntu)` — a SELF-HOSTED
      Next.js server behind nginx. It does **not** auto-deploy from a push:
      someone has to pull, build and restart on that box.
    - `sarom-red.vercel.app` -> `Server: Vercel`, auto-deploys on push.
  So after a push the Vercel URL goes green within a minute or two while
  production stays on the old build indefinitely. Commit b0cca7d was live on
  Vercel and 404ing on sarom.co.in for exactly this reason. Do not report a
  push as shipped until sarom.co.in serves it.
  `sarom.co.in` also sets `Cache-Control: s-maxage=31536000` with
  `x-nextjs-cache: HIT`, so expect caching on top of the deploy lag.
- The repo is `github.com/millisheth1104/sarom`, branch `main`, and it is
  PUBLIC. No secrets are committed: the Microsoft Graph mail credentials in
  `lib/enquiry-mail.ts` come from `process.env` (read via `const e = process.env`,
  so a grep for `process.env.MS_...` misses them), and `.gitignore` covers
  `.env*`.
- The working copy is `C:\Users\Lenovo\sarom-repo`. The old
  `OneDrive\Desktop\sarom` folder was emptied at some point before
  2026-12-14; an 8.2GB `sarom.zip` of it sits on the Desktop.

## Verification harness (use it — build success proves almost nothing here)

Every visual claim in this project is checked by driving the **installed Chrome** through
`playwright-core` (`executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe"`),
not the in-app Browser pane, which does not composite reliably in this environment.

`window.__ScrollTrigger` is exposed outside production, which is what makes pin/progress
auditing possible — keep it. The pattern that has caught every recent bug:

1. Scroll the whole page once in ~300px steps so lazy triggers register.
2. Find the trigger by class, read its real `start`/`end`.
3. Sample at fractions of the pin and assert on **numbers** — progress monotonic, travel
   ratio ≈ 1.00, an element's rect landing on a computed target, node scales firing in order.

Standard checks before reporting done: no horizontal overflow at 1440 **and** 390, zero broken
images, console errors (expect the 3 font 404s), reduced-motion clean, `tsc --noEmit`,
`next build`. Scratch harness scripts go in `reference/` and are **deleted afterwards** — and
never with a broad glob: `rm -f reference/shots/_s*.png` once destroyed 18 committed reference
screenshots (recovered with `git checkout -- reference/shots/`).


## The /about page — content provenance (READ BEFORE EDITING COPY)

The client's standing rule: **do not invent** founder information, dates, statistics,
locations, awards, customer numbers, revenue, manufacturing claims, certifications,
partnerships or historical events. The page was first built with placeholders on that basis;
the client then supplied two sources and everything was replaced with real copy.

`lib/about.ts` is fully sourced and carries the provenance in its header comment. **Zero
placeholders remain — do not add one.** Sources:

- `https://sarom.info/about.php` — founding year (2005), the six directors and their titles,
  their portraits, reach figures, vision/mission, the dated timeline.
- `reference/Brand Book.pdf` — About Us and Our Strength copy, the founders' note, warehouse
  and SKU figures.

**A THIRD SOURCE now outranks both: client copy supplied 2026-09-11.** It rewrote Mission,
Vision, Strength, all four timeline entries and all five Why cards, and it RAISED the reach
figures. Where it overlaps the other two, it wins.

Facts, so they don't get re-derived: founded **2005** by Mr. Amarshi Shah and Mr. Shantilal
Shah; six directors (Amarshi, Shantilal, Manish, Rohit, Milin Shah, Deepak Nishar);
**200+ cities, 10,000+ touchpoints, 10,000+ SKUs, 3 Lakh+ sq ft** warehouse; Thane,
Maharashtra. The client's own term is **touchpoints**, not stores. The older
*1,000+ stores / 6,000+ SKUs* pair is superseded as a CURRENT claim but is still correct
inside the timeline as 2005-2010 and 2016-2021 period figures - don't "fix" those.

Reach figures live in `REACH` + `REACH_CHAPTERS`, which are a different section from the
timeline and Why cards. **Changing one and not the other puts two contradictory counts on the
same page** - that already happened once and had to be reconciled.

Where the sources disagree the **live site wins as the public claim** — the Brand Book says
"over 1,200 stores", about.php says "1000+". `1,000+` is used, true under both.

`FOUNDERS_NOTE.body` is kept in the file but deliberately **not rendered** (the client cut the
paragraph). Left in place because it is real sourced copy and restoring it should not mean
re-reading the PDF.

### Section-by-section design brief (client-assigned, from three reference sites)

The client supplied noomoagency.com, pear.no and aerodynamics.nl and then assigned treatments
explicitly — this mapping is theirs, not a suggestion:

1. Hero — free choice, explicitly "don't mix-match from these 3".
2. About Sarom — free choice.
3. Meet the Founders — aerodynamics' team section.
4. How Sarom Is Today — **pear.no's progress rail**.
5. Vision & Mission — aerodynamics' 3 value blocks, "exactly how they are emerging".
6. Why Sarom — pear.no's circular/orbit questions section, "copy paste same".
7. Our Journey — pear.no progress rail again.

Later instruction: **Why Sarom and Vision & Mission were swapped** in page order.

The Why Sarom orbit is a real ring (CSS trig off `--pos`), not a horizontal slide — the client
rejected the horizontal reading explicitly. Its decorative lines are **tethers**: one end
pinned to a fixed point in the frame, the other tracking the moving panel. That was measured,
not designed — see the working-style note below.

## User working style (this client)

- Wants **exact replicas** of reference screenshots/mockups when given one — not
  "inspired by," literal structural match (nav position, card counts, cut/curve geometry,
  label placement). Say so explicitly when a request means "make it identical," not "similar."
- Cares about curvature/cuts as the premium signal specifically — notched image corners,
  concave panel joins, nested nothing-picked-by-hand radii.
- Wants sections that fit one viewport where the reference shows that (not scroll-cropped).
  Check `compH <= innerHeight` before calling a full-bleed/viewport-height layout done.
- Corrects fast and precisely — re-verify with the Chrome harness after every visual change
  before reporting done; screenshots have caught real bugs (stale cache, broken cascades,
  cropped carousels) that `tsc`/build success did not.
- Mixes Hindi/English in requests ("samajh gaya" = understood, "pehle X fir Y" = X first then
  Y). Read intent from context, confirm understanding briefly, then execute.
- **Iterates in rapid mid-turn messages, often changing scope.** Expect several corrections
  arriving while work is still running, sometimes contradicting the previous one ("do the same
  to other sections" → "I don't want it like this section" → "only 01, no other section").
  What worked: treat the *latest* message as authoritative, restate the scope you settled on
  in the reply, and confirm what you did **not** touch. Don't batch-apply a treatment across
  sections on the strength of one approving sentence.
- **"Exactly like the reference" is literal.** When they attach a mockup they mean measured
  parity, not the same idea. Trace the image before writing CSS; a plausible-looking reading
  of the geometry has already been wrong once (see the straight-vs-curved seam above).
- **They spot sub-20px artifacts and circle them in red.** Dark slivers from a mis-shaped
  ring, a 1px edge jog, a crowded corner — all flagged. Zoom every new cut/notch to ~5x in
  the shot before reporting done.
- Says "ss2" to mean whichever reference image is attached to that message — not a fixed file.
- **They share reference *videos* as Google Drive links**, not just stills. Drive needs its
  confirm-token flow to download; extract frames with OpenCV and work from those.
- **When interpretation keeps failing, measure the reference mechanically.** The Why Sarom
  decorative lines went through many rejected passes built on watching the clip. Running
  `cv2.HoughLinesP` over the frames ended it in one step: the detected line's foot held at
  (500,893) across the whole scroll while only its head moved, so the changing angle was a
  *consequence*, not the thing to author. Every earlier attempt had fixed the angle and let
  the far end fall where it may — which is precisely why the client kept saying the lines
  looked like they were "flying here n there". Generalise: when a motion is hard to read,
  detect it numerically rather than iterating on impressions.
- **Vague-sounding complaints are usually literal and measurable.** "the scroll is not proper"
  was a 0.46 travel ratio; "this line is not moving properly" was a non-monotonic `--p` plus a
  path built 650px short. Diagnose with numbers before changing anything — every one of these
  turned out to be a specific arithmetic fault, not a matter of taste.

## Open threads

### Uncommitted work — the whole /about page

**Nothing from the About page work has been committed or pushed.** As of the last session
`git status` showed modified `app/globals.css` and `lib/content.ts`, plus untracked
`PRODUCT.md`, `app/about.css`, `app/about/`, `components/AboutPage.tsx`,
`components/Threadline.tsx`, `lib/about.ts`, `public/media/about/`, `public/media/founders/`.
Verified and building, but not deployed. Confirm with the client before committing.

### Offered and unanswered: the `.letter` mobile overflow

`.letter` (the shared `ClosingCta`) overflows **28px horizontally at 390px** — a `<p>` inside
it overruns. This is **pre-existing and site-wide**: it is on the homepage too, so it is
already live. A fix was offered; the client has not answered. Not a regression from the
About work — don't attribute it there.

### Waiting on the client

1. **The three AvantGarde `.woff2` files** for `public/fonts/` (see Typography above) —
   `AvantGardeBkBT-Book`, `AvantGardeBkBT-BookOblique`, `AvantGardeMdBT-Medium`.
   No code change needed; the `@font-face` blocks already reference them.
2. **Real bedsheet catalogues** — "Beds & More" is a stand-in.
3. **PDFs for 5 catalogues** absent from sarom.info: Regalia, Cloud, Willow, Auralia, Abruzzi.
4. ~~A compressed hero video~~ — **DONE 2026-09-11**: 11.3MB re-encode swapped in (was
   19.9MB). Still no poster frame. **Verify a supplied video by parsing its MP4 atoms, not by
   its filename** — the round before this one shipped a file called compressed that was
   byte-identical to the original, and it was caught only by MD5.
5. **More photography.** The `/about` pool is SIX images (`public/media/about/1..6.webp`,
   all 267x388) shared across the story, reach, Why cards and timeline — so they repeat, and
   at 267px they are upscaled by every consumer (the journey renders them ~350px wide, and
   the `<Image>` declares 534x776). Replaced wholesale on 2026-09-12 with the client's set;
   larger originals would still help.

### 03 — Studio → LUMORA parity (not started)

**03 — Studio → LUMORA parity.** Client asked for `.studio` to be an exact replica of the
LUMORA mockup, saying "the image cut out is not proper". Measured deltas, for whenever this
resumes:

1. Feature-image caption card (`.studio__featurecopy`) is flush in the image's bottom-left
   corner; LUMORA insets it with a gap and notches the image around it (rounded, filleted).
2. Vertical tag (`.studio__vtag`) is flush to the image's right edge with one rounded corner;
   LUMORA has it as a fully-rounded standalone tab with a gap, image notched.
3. Right panel image (`.studio__panelimg`) is inset on all sides; LUMORA's bleeds into the
   panel's bottom-right corner, rounded top-left only.
4. Bigger, un-asked deltas: LUMORA's ground is near-black (ours is warm ivory) and it has a
   top bar (logo + search) and a left vertical nav rail that `.studio` does not have. Flipping
   the section to near-black is a brand-level call — confirm before doing it.
