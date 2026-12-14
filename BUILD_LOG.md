# Build Log — Sarom Homepage Redesign

**Date:** 2026-08-20
**Scope:** Homepage only. Links point at existing `.php` pages.
**Stack:** Next.js 16.3.1 · React 19.1.1 · GSAP 3.13 (ScrollTrigger) · TypeScript strict

---

## Decisions taken with the client

| Question | Answer |
|---|---|
| Stack | Next.js + React + GSAP |
| Imagery | Pull real images from sarom.info |
| Fonts | Client supplying Albra files; wire swap-ready slots meanwhile |
| Scope | Homepage only, links to existing pages |

---

## What was built

Starting point was an empty folder — assets only (video, two logo PNGs, brand PDFs, five
inspiration screenshots). No existing codebase to evolve, so the homepage was built from scratch.

Ten sections in an alternating light/dark rhythm: cinematic video hero → marquee → brand
statement → categories (pinned image column) → fabric experience (pinned horizontal travel) →
video chapter + performance properties → editorial collection grid → heritage story → house
brands → closing CTA → footer.

Design system in four CSS layers (tokens / globals / components / sections) plus a dedicated
responsive layer. All copy centralised in `lib/content.ts`.

---

## Asset pipeline

1. Scraped the live site's homepage and five inner pages for image URLs.
2. Downloaded 41 real brand assets: 6 fabric swatches, 3 category images, 11 collection shots,
   5 brand logos, 8 performance icons, 10 interior/editorial shots.
   - Three `imgnew/*` URLs referenced on the homepage returned 404 on the live server; skipped.
3. Found every source small (largest 541×782; most 180×258 or 267×388). Upscaled with
   Lanczos + unsharp mask to match display sizes.
4. Trimmed the logo PNGs — the "white" logo was a 1000×1000 canvas with the wordmark occupying
   only 829×266 in the middle, which rendered as a ~10px smudge in the nav.
5. Converted collection images PNG → WebP: **37 MB → 2.8 MB**. Total media 59 MB → 24 MB
   (20 MB of which is the hero video, flagged for compression).
6. Pruned superseded 1× sources, unused mirror-tiled fabric panels, and untrimmed logo originals.

---

## Bugs found and fixed during review

| # | Issue | Fix |
|---|---|---|
| 1 | Nav logo rendered as a 33×33 smudge — source PNG was a 1000×1000 canvas with the mark tiny and centred | Trimmed to a tight 829×266 crop; size by height, let width follow the 3.12 ratio |
| 2 | Category image swap never fired | An empty `gsap.timeline()` with a scrollTrigger doesn't reliably fire callbacks — replaced with `ScrollTrigger.create` + `onToggle` |
| 3 | Fabric section held ~360px of dead scroll after the track finished travelling | Removed the extra `innerHeight * 0.5` from the pin's `end` |
| 4 | Seven WCAG AA contrast failures (3.11–3.40:1 where 4.5:1 needed) — all from `--stone: #8A8078` on light grounds | Retuned to `#6B625A` (5.32:1 ivory, 4.89:1 linen); added `--stone-mid` for large-text de-emphasis |
| 5 | Inactive category headings at 1.79:1 — effectively unreadable | Switched to `--stone-mid` (3.11:1, clears the large-text threshold) |
| 6 | Reduced-motion desktop users couldn't reach fabric cards 4–6 — the pin providing the travel was skipped, with no scroll fallback at that width | Reduced-motion block now gives the track native snap-scroll on desktop too |
| 7 | Line-split headings concatenated words in the accessible name: "dressedin timelesselegance" | Explicit separator between line spans |
| 8 | `sizes` hints under-declared tile widths, so the optimiser fetched images too small for their slots | Per-tile-span `TILE_SIZES` map; corrected category and story hints |
| 9 | All content sat at `opacity: 0` pending JS — a bundle failure or disabled JS meant a blank page | Reveal start-states scoped to `html[data-js]` (set by an inline head script) + 3s failsafe; `initReveals` moved out of `requestAnimationFrame` |
| 10 | Nav tone/pin logic entirely rAF-gated, and offset maths would misread GSAP's pin spacers | Tone via a 1px IntersectionObserver band; pin/retract on a synchronous scroll listener (reads only `scrollY`, no layout) |
| 11 | Next.js 15.5.4 flagged with CVE-2025-66478 | Upgraded to 16.3.1 |
| 12 | Six font 404s per page load from `.woff` fallbacks | Dropped to `.woff2` only |

---

## Second pass — real-Chrome screenshot review

The in-app Browser pane never regained compositing, so verification was redone by driving the
**installed Chrome** via `playwright-core` (no Chromium download). Harnesses kept in `reference/`:
`shoot.mjs` (section + full-page captures at 1440 and 390), `diag.mjs` (reveal-state audit),
`navcheck.mjs` (nav tone + contrast at every section), `labels.mjs` (chapter numbering).

This caught four things measurement alone had missed:

| # | Issue | Fix |
|---|---|---|
| 13 | **Fabrics and story sections rendered as empty voids.** 106 of 109 elements had `data-inview="true"` yet `opacity: 0` — the progressive-enhancement refactor (#9) created a specificity regression: `html[data-js] [data-reveal]` at (0,2,1) outranked `[data-reveal][data-inview="true"]` at (0,2,0), so the hiding rule always won | Rewrote the block with start *and* end states both scoped under `html[data-js]`, and scoped the directional start-transforms too (without JS they'd have left content permanently offset). Comment in the CSS explains why the scoping is not redundant |
| 14 | Duplicate chapter numbering — collection grid and story both rendered "05", brands then off by one | Replaced hardcoded labels with a single ordered `SECTION_ORDER`/`SECTION_INDEX` in `content.ts`, so numbering derives from page order and can't drift |
| 15 | Hydration mismatch warning from the inline `data-js` script stamping `<html>` before React hydrates | `suppressHydrationWarning` on `<html>` |
| 16 | The desktop-scale e-Catalogue pill crowded the hamburger on mobile | Hidden below 1024px; e-Catalogue is already the third drawer item |

Confirmed after the fixes: `stillHidden: 0`, `stillClipped: 0`, chapter numbers 01–07 sequential
with no duplicates, nav contrast 16.58:1 at every section with correct logo-variant swapping, and
`hScroll=false` at both 1440 (page 17449px) and 390 (page 15118px).

Note on #13: the very first hero screenshot was taken *before* the #9 refactor, which is why the
hero looked correct while everything below it was silently blank. A measurement-only pass reported
`data-inview="true"` and read as healthy — only a rendered pixel caught it.

---

## Verification performed

- Production build clean; `tsc --noEmit` clean.
- Contrast audit over 20 text/background pairs — all pass AA after fix #4/#5.
- Semantic audit: 1 `<h1>`, ordered headings, `<main>`, skip link, 0 images without `alt`,
  0 empty links, 0 unlabelled buttons, 0 external links missing `noopener`.
- Mobile at 375px: body exactly 375px wide, horizontal scroll impossible, correct component
  swaps (drawer, stacked categories, snap-scroll fabric rail).
- Nav tone zones contiguous across the document, 0 uncovered scroll positions.
- Scroll choreography driven manually through the GSAP ticker: hero scale 1.07→1.00; fabric pin
  holds at 0 while track travels 0→−1007px against progress 0→1; categories swap 01→02→03.

All ten sections are now visually confirmed at 1440 and 390 via real Chrome — captures in
`reference/shots/`.

### Remaining caveat

Captures are static frames. The *feel* of the scroll-linked motion — the fabric rail's horizontal
pacing, the hero video drift, how the category swap reads in motion — can only be judged by
scrolling it live. Worth a pass before sign-off.

---

## Third pass — three art-directed compositions

Replaced Categories, The Edit and the Fabric rail with three distinct compositions
(client-confirmed placement). Dark chapters (hero, story, footer) retained; the three new
sections are warm-palette only.

**The blur was solved at source.** `reference/Brand Book.pdf` (67 MB) turned out to hold
print-resolution photography that no earlier pass had looked at. `pdfimages` pulled 152 images;
after filtering, 14 usable product/interior shots at 886–3277px — versus the 180–541px live-site
scrapes that had been causing the softness all along. `reference/build-assets.py` crops and
downsamples them, with an explicit UPSCALED guard so no asset is ever enlarged past its source.
Pages 2–4 of the same PDF also independently confirmed the palette and the Albra / Albra Grotesk
pairing already in `tokens.css`.

| # | Issue | Fix |
|---|---|---|
| 17 | Every image on the page was soft — all sources capped at 541px | Extracted 14 print-res images from the Brand Book PDF; new `public/media/product/` set, all downsampled only |
| 18 | First asset build silently upscaled two dominants (886→1600) | Reallocated sources by native resolution — dominants from the 1240–1350px files, thumbnails from the smaller ones |
| 19 | Composition navs duplicated the site header ("Collections / About / Contact") | Rescoped to what each composition shows: Upholstery / Curtains / Bed Sheets, and All / Living / Bedroom / Dining. Also restores the product taxonomy the replaced Categories section carried |
| 20 | Large dead band under each composition — the standard section rhythm assumed a section with its own internal spacing | `.sect--comp` with tighter `padding-block`; showroom rail narrowed from 150px to 118px |
| 21 | Pill labels collided with brand marks printed into the lower edge of some Brand Book photos | Added `.clabel--tl`; both hero labels now sit in the top corners |

Page height went 14,661px → 11,162px. Chapter numbers re-derive automatically from
`SECTION_ORDER`: 01 Philosophy → 02 Showroom → 03 The Edit → 04 Collections → 05 In the Room →
06 Our Story → 07 House Brands, no duplicates.

Verified: `stillHidden: 0`, `stillClipped: 0`, `hScroll=false` at 1440 and 390, build and
`tsc --noEmit` clean.

### Still unresolved

`COLLECTIONS` in `content.ts` (the 11 named collection shots — Alesia, Jodhpur, Antalya…) is no
longer rendered anywhere. The data is intact; those product names currently have no home on the
page.

---

## Fourth pass — replica parity, curvature, and the section redesigns

Ran a 44-agent audit workflow (three per-section auditors, one adversarial verifier
per claim, one synthesiser) against written transcriptions of the reference mockups.
**40 claims -> 10 confirmed**; the verify layer rejected 30, including two the audit
flagged that had already been fixed mid-run.

### Curvature — the thing that was actually missing

| # | Issue | Fix |
|---|---|---|
| 22 | Radii were hand-picked per element, so nesting read as stacked boxes rather than one carved object | Derived chain on `.comp`: `--r-outer` -> `--r-panel` (minus the container gap) -> `--r-img`. Every panel and frame now steps down from its parent |
| 23 | No concave/inverted corners anywhere — the detail carrying the references' premium feel | Two mask sites, one documented technique. Studio: radial-gradient mask on a **sibling ground layer** so the overhanging badge stays visible. Belong: mask directly on the panel, two corner cuts intersected, left corners squared first |
| 24 | The product panel stopped at a straight vertical edge; the reference **bulges out and cradles** the protruding thumbnails | `.product__thumbs::before` cradle in the same charcoal, reaching back under the panel padding (no seam) and out past its edge with an asymmetric right radius |
| 25 | `.comp { overflow: hidden }` clipped the studio badge | Rail `margin-bottom` clearance sized against the badge overhang plus its shadow blur |

### Watermarks — three compounding causes

| # | Issue | Fix |
|---|---|---|
| 26 | Brand marks printed into the bottom edge of Brand Book photos | `trim_bottom` in the asset pipeline, values **measured** by row-variance scan (bb-050/072 ~90%, bb-016 ~70%) rather than guessed |
| 27 | The variance detector missed marks on busy/floral sources (bb-045, bb-033, bb-037) | Trimmed those to match after visual confirmation |
| 28 | Trimming reduced usable height, silently reintroducing upscaling on three heroes | Target widths lowered to what each source actually provides; all three coll heroes share one width so the cross-fade stays consistent |
| 29 | **Watermarks persisted through cache clears, server restarts and verified-clean files.** `curl` returned clean bytes; the browser rendered marked ones | Next's image optimizer was serving stale output keyed by source *path*, not content. These assets are pre-cropped, pre-sized WebP, so the optimizer added nothing but a staleness surface — marked `unoptimized` on all 13 product `<Image>` tags. Diagnosed by dumping srcset candidates, hit-testing the pixel, and probing with images removed |
| 30 | `bb-037` is a printed advertisement (headline + collection name baked in), used as the Our Story hero | Replaced with a purpose-built landscape crop from the only natively landscape source (bb-000, 3277x1873) |

### Section redesigns

Removed the **By Room** selector — it duplicated the Collections editorial. Rebuilt
In the Room, Our Story, House Brands, the CTA and the footer from the supplied
wireframes: philosophy row over a staggered card slider; heading + oversized image
over a 4x2 grid mixing photography with text tiles; a restrained brand row; an
image-left/copy-right "letter" card on the dark ground; and a footer that regained
three real information columns beneath a two-tone wordmark.

**Two-tone headings** are palette-derived, not raw pastels: on light grounds Dusty
Peach is unusable as text (1.39:1 on ivory), so `--ink-2` is the same hue taken down
to `#7E5F4D` — 5.10:1 on warm ivory, 4.66:1 on linen, clearing AA for body copy and
not just headings. On dark grounds Dusty Peach is used directly at 11.9:1.

| # | Issue | Fix |
|---|---|---|
| 31 | Chapter numbering skipped 04 once In the Room switched to a display label | Removed it from `SECTION_ORDER`; numbering re-derives 01-05 |
| 32 | Footer column links rendered as one run-on string | `.foot__col` styles had been dropped when the footer became a poster; restored with `display: block` on the links |
| 33 | Collections slider showed all eleven cards compressed to ~100px and never scrolled | `grid-auto-columns: minmax(0, …)` let the columns shrink to fit. Switched to a flex track with `flex: 0 0` so width is pinned and the overflow is real |

Verified after: 73 reveals with 0 hidden and 0 clipped, chapters 01-05 with no
duplicates, no horizontal scroll at 1440 or 390, slider scroll width 4913 against a
1319 viewport across 11 cards, build and `tsc --noEmit` clean. Page height is now
8795px, down from 17449px at the first pass.

---

## Fifth pass — marquee scale, index removal, pinned carousel

| # | Change | Detail |
|---|---|---|
| 34 | Marquee was competing with the section headings | 49px display type in a ~118px band -> 21.6px in a 60px band; item gaps and star spacing tightened to match |
| 35 | Collection index removed from the Collections editorial | The `SEASON'S COLLECTIONS - 11` list and its hover preview are gone. Dead code cleaned up too: 22 `.cindex` rules, their responsive overrides, and the `collectionIndex` content object. The eleven names are not lost - they are the source for the In-the-Room slider |
| 36 | A cleanup regex left a dangling `.cindex__list,` selector | Broke the Turbopack CSS parse; caught on the build, fixed |
| 37 | **In-the-Room carousel now pins** | ScrollTrigger pins the section and scrubs `track.scrollLeft` from page scroll, so the next section is unreachable until the last card has passed |

### Pin implementation notes

- Pin duration is set to exactly the track's overflow (`end: +=distance()`), which makes
  page scroll and track scroll 1:1. The arrow buttons exploit that: while pinned they call
  `window.scrollBy` instead of `el.scrollBy`, so the buttons and the scrub never disagree.
- `scroll-snap-type` fights programmatic `scrollLeft`, so it is set to `none` on pin enter
  and restored on release (verified switching correctly at both ends).
- Desktop only, behind `gsap.matchMedia("(min-width: 1025px)")`. Pinning a viewport-height
  section on a phone traps the scroll, so mobile keeps native swipe + snap.
- Skipped entirely under `prefers-reduced-motion`, falling back to native scrolling.

Measured with `reference/pincheck.mjs`: track overflow 3594px; the section held at
`top: 0` for 11/11 samples across that range; `scrollLeft` advanced monotonically 1:1
(359px of page = 359px of track); reached 3594/3594 exactly at release. Mobile confirmed
NOT pinned - section scrolls away normally, snap still active, track still swipeable.

---

## Sixth pass — 01-Collections rebuilt off measured reference geometry

Scope was **only** the 01-Collections (`.statement` / `.belong`) section; Product, Studio and
everything else were deliberately left untouched (verified by grepping the diff).

**The mistake worth recording.** A first attempt read the mockup by eye, concluded its panel
edge was an organic full-height curve, and carved one with an SVG mask. Tracing the actual
pixels killed that: the panel's left edge sits at x=311 for *every* row sampled between
y=300 and y=492, and its top edge at y=122 — a plain straight-edged rectangle. The curve was
removed. All the geometric interest is in the thumbnail row, which is the only thing that
interrupts that edge.

Geometry traced from `reference/WhatsApp Image 2026-08-20 at 1.05.20 PM.jpeg` (card
562x399px), then applied as ratios:

| | Reference | Built |
|---|---|---|
| Seam (panel left edge) | 39.9% of width | 40.7% |
| Thumb-row breakout ends | 59.3% | 59.3% |
| Breakout band top | 10.3% of height | ~9.0% |
| Thumb aspect | 1:1 (109x112px) | 1.000 |

What changed:
- Left column narrowed to `1fr 1.5fr` so the seam lands at ~40%.
- `.belong__previews` is now **wider than its own column** — it spans the column, crosses the
  gutter and punches `--reach` into the dark panel, backed by an ivory cradle (`::before`) so
  it reads as the light column bulging out rather than thumbnails floating on the photo.
- `::after` draws the two **concave fillets** where the cradle rejoins the panel's straight
  edge, parked exactly on the seam via `calc(100% - var(--reach))`.
- Thumbs squared to 1:1; rail moved to 48% to clear the cradle.
- Shop pill moved flush into the panel's top-right corner with an ivory channel around its
  left and bottom, plus the same two fillets — the client asked for "that cut" there too.

Four CSS traps hit and documented inline (also in `memory.md`):
1. `circle closest-side at <corner>` resolves to **radius 0** — the centre sits on two sides —
   so the tile floods with the end colour and renders a blocky step. Needs `farthest-side`.
2. Stop order decides which side of the arc gets rounded. Ivory must take *tile minus disc*
   so the DARK corner is the one rounded off; inverting it leaves a dark spur in the corner.
3. A negative-`z-index` pseudo-element still paints **above its own parent's background**, so
   a `::before` channel covered the pill instead of ringing it.
4. A `box-shadow` ring follows the element's *own* radius, so ringing a pill produced a
   pill-shaped channel that curved away near its ends and left dark slivers against the
   straight panel edges — the client circled all three in red. Fixed by wrapping the pill:
   `.belong__shopwrap` is the channel (padding on the two inset sides only, radius on the one
   exposed corner), giving the rounded *rect* the reference actually has. `--fillet` was also
   dropped below `--panel-r`, since the ~70px strip of panel edge above the cradle left no
   straight run between the two arcs and read as a floating lozenge.

Also: a decorative `clip-path` cannot be used on anything carrying `.reveal-img` —
`ImageReveal` animates `clip-path` and wins on specificity once the reveal completes.

Verified with `reference/shoot.mjs` (real Chrome) plus `getBoundingClientRect` ratio
measurement; the in-app Browser pane was not compositing this session. Composition still
fits one viewport; mobile stacks with cradle and fillets switched off, no horizontal scroll.
`tsc --noEmit` clean.

---

## Our Journey — horizontal rail scroll (about page)

Two measured faults, not a feel problem.

**1. Travel distance was a guess.** `scrollWidth - innerWidth * 0.9` overshot by 84px, so
the rail parked with 144px of ragged dead space to the right of the closing card instead of
resting on the gutter. Replaced with `scrollWidth - innerWidth + gutter`, reading the gutter
off the track's own computed `padding-left` rather than hardcoding the clamp.

**2. The pin was 2.2x longer than the travel.** `distance * 1.6 + innerHeight * 0.5` gave
1724px of scroll for 796px of motion — a 0.46 ratio, so the page held still while the rail
crawled. The original comment claimed the stretch made it glide; it does the opposite, by
decoupling the rail from the wheel. Now `distance + innerHeight * 0.35`, with the extra
mapped as a genuine hold (`progress / travelShare`, clamped) rather than a slower ramp —
so the travel runs 1:1 and the closing line gets a beat before unpin. `scrub` 1.2 -> 0.6;
1.2s of catch-up read as mush.

Verified in real Chrome at 1440x900: ratio 1.00 across the travel, `lastRight` lands on
1380 = `innerWidth - gutter` exactly, then holds through the last quarter. No overflow at
1440 or 390, mobile keeps `transform: none` (the sub-900px vertical fallback), no gap at
the section join, `next build` passes.

The 3 console 404s are pre-existing and site-wide — the Avant Garde `.woff2` files, already
listed under Outstanding.

---

## Our Journey — the timeline thread

The line was short and its progress ran backwards. Two separate faults.

**1. The path was sized to the wrong box.** `Threadline` measured its parent with
`offsetWidth`. For a horizontal rail the children overflow the parent: the journey track's
padding box is 1440 while its content spans 2092. So the path was built 1440 long and simply
stopped in mid-air ~650px short of the end — the last two stops sat past the end of the line,
and the final node landed at `t=0.99` because the lead-out had nowhere left to run, so it
never popped until the very last frame. Now `max(offsetWidth, scrollWidth)`.
Path length measured 2092 after the fix, exactly the track's `scrollWidth`.

**2. Two ScrollTriggers were writing the same `--p`.** The rail's pin (7956->8983) and
Threadline's own trigger (7370->8219) both wrote `--p` on `.journey__track`, and their ranges
overlap. They do not average, they alternate — `--p` measured
`0 -> 0.93 -> 0.58 -> 0.86 -> 1` across the scroll, so the line drew, retracted, and drew
again. A self trigger is meaningless inside a pin regardless: once the section pins, the
element is frozen in the viewport and its own progress stops measuring anything.

Added an `externalDrive` prop — a media query under which an outside trigger owns `--p`, so
Threadline skips creating its own. The journey passes `(min-width: 900px)`, matching the pin's
own `matchMedia`, and the listener re-evaluates on change so a resize across the breakpoint
never leaves the line with no driver.

Verified at 1440x900: one trigger on the section, `--p` monotonic 0->1, drawn tip advancing
0 -> 2092px, nodes popping in order (`[1,0,0,0]` -> `[1,1,0,0]` -> `[1,1,1,0.41]` ->
`[1,1,1,1]`). At 390px the self trigger still runs (9 distinct `--p` values across the
scroll, ends at 1, no overflow). Under reduced motion `--p` holds at 1 and the line renders
complete and static. No console errors, `tsc --noEmit` and `next build` clean.

---

## Our Journey — line over the year headings, and the cropped photographs

**The line over the text could not be reproduced here, and that is the finding.** Swept 10
viewport sizes x 3 zoom levels: clearance measured 21–32px, never an overlap. The cause is
that `public/fonts/` is missing, so this machine renders a fallback face while the client has
the real AvantGarde installed. `.journey__year` uses `line-height: 1`, where ink overflows the
line box by an amount that depends entirely on the font's ascent — so their digits rise into
the line and are struck through, and the measurement here stays clean.

`.thread` is `z-index: 2` on the track and `.journey__stop` had no z-index, so the line painted
over the headings. Fixed on both axes rather than picking one: `.journey__stop { z-index: 3 }`
so text wins on paint order whatever the metrics, and the padding band widened
(`clamp(1.6rem, 3vw, 2.4rem)` -> `clamp(2.3rem, 3.8vw, 3.1rem)`) so the line is not near the
ink at all. Clearance 32px -> 44px.

**The photographs.** Sources are portrait (267x388, AR 0.69) and `.journey__shot` was a 350x168
box (AR 2.08), so `object-fit: cover` was discarding two thirds of each one. Two faults:
the global `border-box` subtracted the 20.8px `padding-top` from the declared height (a 189px
box rendered a 168px picture), and the height itself was too small. Now `box-sizing:
content-box`, and the height derived from the space left over rather than a flat `vh`
fraction — everything else in the pinned section is ~535px tall at every width, so
`clamp(150px, calc(100svh - 545px), 330px)`. At 1440x900 the picture went 350x168 -> 350x330,
visible fraction 0.33 -> 0.65.

The first attempt used a flat `29svh`, which grew the section to 741px on a 720-tall window —
a pinned section past the viewport clips its own bottom. The leftover-space formula fits at
1280x720, 1366x768, 1440x900, 1920x1080 and 2560x1440. At heights <=650px the section still
cannot fit (689px); it could not before this change either and the copy alone sets that floor.

Verified: no overflow at 1440 or 390, 0 broken images, no image clipped inside its frame,
reduced motion clean, no console errors beyond the 3 known font 404s, `next build` passes.

---

## Our Journey — rebuilt as a real progress rail

**The root cause of the line-through-the-headings, found at last, and it was mine.**
`globals.css` has a global `svg { max-width: 100% }` reset. The scrollWidth fix earlier had
widened the thread's svg to 2092 against a 1440 padding box, so that reset clamped it — and
because the svg keeps its viewBox aspect, `preserveAspectRatio` scaled the whole drawing to
69% and centred it **89px DOWN**, landing the rail on the year headings. Nothing about the
path data was ever wrong. Fixed with `max-width: none` on `.thread svg`.

**Why the earlier sweep said "no overlap" when the client could see one.** It measured
`svgTop + path.getBBox().y`. `getBBox()` returns USER-SPACE coordinates and knows nothing
about the scaling `preserveAspectRatio` applied, so it reported the rail at y=230 while it
rendered at 317. Mixing a user-space measurement with a screen-space origin produced a
confident, repeatable, wrong answer across 30 size/zoom combinations. **Measure SVG with
`getBoundingClientRect()` on the rendered element, never `getBBox()` plus a screen offset.**

**The rail itself.** It had a progress line and no base line, so there was nothing ahead of
the progress and it never read as a track. Now:

- `.thread__base` — the full path underneath at 0.22 opacity, so the distance still to go is
  visible. This was the substance of "the progress rail is not proper".
- Three step states, all computed from the same `--p` the line is drawn from, so markers
  cannot drift out of step with the rail: `--s` (this step's completion) and `--a` (whether it
  is the step currently reached). `--a` needs the NEXT step's threshold, so Threadline now
  stamps `--tn` — active is a comparison between neighbours, not something a step knows alone.
- Idle steps wait on the rail as small dim rings; the active one carries a halo; completed
  ones fill and draw a tick on, via the same dash technique as the rail.

**Responsive.** Threadline now detects a COLUMN from its own anchors (x-spread vs y-spread)
rather than from a media query, and moves the rail into a left gutter with `railInset`. A
centred rail runs straight down the middle of stacked copy, which is what it had been doing
on mobile all along. `.journey__stop` reserves 2.6rem for it when stacked.

Verified rect-based at 1440x900, 1280x720, 390x844 and under reduced motion: **0 text
collisions**, base rail present, 4 steps and 4 checks, horizontal on desktop and vertical when
stacked, no overflow, 0 broken images, no console errors beyond the 3 known font 404s,
`tsc --noEmit` and `next build` clean.

---

## Drop The Edit from the homepage

The Edit composition and Collections did the same job — a pill nav over a thumbnail row and
one dominant image, both driven by the same catalogue data — so the page made the same
argument twice. `HomePage` carried a `variant` prop and two noindex preview routes built
solely so the two could be compared before one was dropped. That call is now made:
Collections keeps the slot, and the scaffolding goes with it.

Removed: the `EditorialShowcase` render, the `HomeVariant` type and the `variant` branching,
and `app/preview/collections` + `app/preview/edit`. The `EditorialShowcase` component itself
is left in `Compositions.tsx` rather than deleted, so restoring it is a one-line change.

Numbering needed no edit — the eyebrows are numbered by POSITION from HomePage's `order`
array, not a fixed map, so the rest renumbered themselves. Verified in the rendered page:
`01 — House Brands, 02 — Collections, 03 — Showroom, 04 — Our Story`, with no gap in the
section rhythm where it used to sit.

Also fixed while in here: `STATEMENT.nav`, `FOOTER_LINKS.explore` and both `PRODUCT.nav`
blocks in `lib/replicas.ts` still pointed at `/about.php` and `/ecatalogue.php`. Those were
missed when the nav was repointed at the new Next routes, and they 404 inside the app. No
`.php` href remains except the client's real pages that have not been rebuilt —
store-locator, contact, privacy-policy and the five brand pages.

Note: the Films section still labels itself "The Edit". That is its own name, not a leftover
of the removed composition, so it was left alone — but it does mean the phrase still appears
once on the page.

Verified at 1440 and 390: no overflow, 0 broken images, no console errors beyond the 3 known
font 404s, no 4xx responses, `next build` clean on a wiped `.next`.

---

## Why Sarom — fade the section in and out

An envelope built from two independent factors multiplied in CSS:

    --fin    0 -> 1 on approach, written by its own trigger
    --fout   1 -> 0 over the last 14% of the pin

`--fin` needs a separate trigger because the pin cannot do that job: the pin starts at
"top top", by which point the section already fills the screen, so a fade driven off pin
progress would have the section arrive fully formed and only *then* begin fading in. The
approach trigger runs while the section is still rising into view and is finished before the
pin takes over.

Two triggers on one element is normally the bug documented above; it is safe here because
they write DIFFERENT properties and CSS multiplies them. `--fout` is not written at all — it
is derived from `--ap`, which already carries the pin's progress, so there is no second style
write per frame and the fade cannot drift out of step with the aperture.

Only the photograph and the copy fade. The section's charcoal ground stays, so it resolves to
its own colour at both ends rather than letting the sections either side show through.

**The fade exposed a real defect.** `--pos` used to reach the last panel at exactly progress
1.0 — the same point the fade reaches zero — so the fifth reason arrived just as the section
vanished and never rose above **0.63** effective opacity. It was unreadable, and had been
since the section was built; the fade only made it visible as a problem. The carousel now
lands at 75% of the pin and holds, with the pin lengthened by the same proportion so the ring
keeps its original pace instead of being sped up to fit. Panel 5 now reaches a full **1.00**
and holds before anything fades.

Both factors default to 1, so below 900px and under reduced motion — where neither trigger
runs — the section renders at full opacity. Verified: 390 and reduced motion never drop below
1.00 while on screen; on desktop the envelope measures 0 -> 0.27 -> 0.56 -> 0.86 -> 1 on
approach, holds 1 through 75% of the pin, then 0.72 -> 0.36 -> 0. No overflow, no console
errors, `next build` clean.

---

## Why Sarom — rebuilt as an editorial index

The client rejected the orbit. The fault was the mechanic, not its tuning: it brought one
reason to the front and ghosted the other four, so "Service" and "Quality & Design" read as
half-loaded rather than as a carousel. It was borrowed from a reference whose items are
questions with long answers, where dwelling on one at a time is the point. These are five
one-line claims — their value is in being COMPARED, and hiding four of five worked against
them. Several rounds had already gone into tuning it; another was not going to fix that.

Replaced with a numbered 01-05 index: all five legible at once, the reason and its sentence
side by side so the set scans as a table, and the photograph behind changing to whichever row
the reader is on. Gone with it: the pin, the tethers, the sparks, the aperture zoom and
`ASK_ANCHORS` — no orphans remain.

Active state is one integer, `--active`, on the section root. Both the backdrop frames and the
rows resolve their own state from it with the same comparison
(`1 - min(1, max(--i - --active, --active - --i))`), so a row and its photograph cannot
disagree. Scroll picks the row nearest a line at 45% of the viewport; pointer takes over while
it is inside the list and the next scroll resumes control.

**Contrast was measured, not assumed.** The copy sits over a photograph, so the text was hidden,
the true background screenshotted, and the 95th-percentile luminance under each text box
compared against the composited foreground. First pass: inactive row bodies came out at
**3.27:1** over a light patch — below AA — because the scrim was too weak in the body column
and the inactive floor too low. Scrim rebalanced (and its radial dropped, which had been
painting a visible disc across the section) and the floor raised 0.56 -> 0.74. Worst element
now **6.93:1** against the 4.5 AA needs; every row passes.

The fade envelope carried over from the previous build, re-anchored. `bottom 78%` fired while
the reader was still on the second row and had the closing line at 0.03 by the time they
reached it — the section is only ~1.2 viewports tall, so its bottom enters early. Now
`bottom 40%` -> `bottom 2%`: in by the time the rows arrive, held at 1 across the whole
readable span, out only as the section genuinely leaves.

Verified at 1440, 390 and reduced motion: 5 rows, every body visible, **0 titles wrapping**,
no row below opacity 1, no overflow, 0 broken images, no console errors, `next build` clean.

---

## Why Sarom — the noomo card sweep

Client supplied noomoagency.com plus a screen recording. Frames pulled with OpenCV; sampling
the bright card columns across the clip shows their left edges marching steadily leftward
while the headline's bounding box never moves. So the mechanic is: **the type is fixed, and
the cards cross in front of it.** All the depth comes from cards crossing the headline's
plane — if the headline parallaxed too, neither would read as being in front of the other.

The reference fills its cards with client testimonials. Sarom has none: searched the Brand
Book and sarom.info for testimonial/review/quote/dealer — **zero hits**, and inventing them is
forbidden. The client chose the five Why Sarom reasons instead, which is a good fit: each is
already a title plus a paragraph, the exact card shape, and every word is sourced.

GSAP writes one value, `--x`. Each card's rotation, lift, scale and blur derive from its index
in CSS via trig, so the arrangement is deterministic, identical on every load, and a sixth
reason would need no new numbers. Depth-of-field blur is capped at 1.4px — past about 1.5 it
reads as a rendering fault rather than as distance.

Cards are near-opaque ivory rather than glass. Translucent panels let the headline show
through as a smear rather than as depth, and the body copy loses contrast over whichever
letter happens to sit behind it.

Two things the screenshots caught that the numbers did not: the lead line sat in normal flow
and spent most of the sweep buried under the first card (now pinned top-right, above the band
the train travels through, as the reference does), and the stacked mobile fallback had its
gutter zeroed so the cards bled to both edges.

Verified with the trigger's own range rather than a fixed offset — at 1000x800, 1280x720 and
1920x1080 the sweep runs 1 card entering / 4-5 mid / 1 leaving, with the headline's left edge
identical at every sample. 390 and reduced motion fall back to a plain stack, transform none,
no overflow, 0 broken images, no console errors, `next build` clean.

---

## Why Sarom — the arc, translucency and a smaller headline

Client rejected the first pass: headline too big, cards should be translucent, motion wrong.
Went back to the recording rather than adjusting by feel.

**The motion.** Optical flow (LK on goodFeaturesToTrack), grouped into horizontal bands:

* every band shares the same `dx` (frame 51: -15.47, -15.31, -15.55) — it IS a rigid train,
  so that part was already right;
* fitting `dy = a + b*x` per frame separates page scroll (`a`) from tilt (`b`), and `b` came
  back consistently NEGATIVE, scaling with `dx` at roughly 0.31x.

That gradient is the thing the first build missed entirely: the cards ride an **arc**, highest
mid-screen and dipping at both edges. Mine travelled dead flat, which is what read as wrong.

Implemented by giving each card its live screen position. GSAP writes `--xn` (unitless px) and,
on refresh, `--cwn` / `--stepn` / `--vwn`; CSS derives `--u` (0 at the left edge, 1 at the
right) and `--off` (distance from mid-screen). Arc, rotateY, rotateZ, scale and opacity are all
functions of those, so each card animates AS IT CROSSES rather than holding one fixed pose for
the whole sweep. Unitless throughout, because CSS cannot divide a length by a length.

**Translucency.** Looking again at the reference, the blur on those cards is the HEADLINE
BEHIND being frosted — each card's own text is perfectly sharp. So the previous build had it
backwards: it blurred the cards and made them opaque. Now `backdrop-filter` frosting with a
0.76 panel, and NO `filter` — an element carrying a filter loses its backdrop-filter in Chrome,
and they cannot both be had. Depth comes from the arc's scale instead.
(Note: Lightning CSS emits only the `-webkit-` prefixed form; reading the unprefixed
`backdropFilter` in a probe returns "none" and is a false alarm — verify visually.)

**Headline** 8.4vw -> 5vw. Two words were filling the frame and the cards read as clutter on
top of it rather than as the subject.

**Contrast, measured on the real panel.** Translucency put the body copy at **3.87:1** — the
panel resolves to ~168 luma over charcoal and `#4c453e` is not dark enough for it. Edge cards
also fell to 0.71 opacity, compounding it. Body copy darkened to `#35302a` and the falloff
eased 1.15 -> 0.8. Worst element now **6.39:1**.

Bug caught in the fallbacks: the stacked mobile and reduced-motion blocks reset `transform`
and `filter` but not `opacity`, so with no `--xn` written every stacked card resolved to 0.58.
Reset every property the sweep touches, not just the obvious one.

Verified 1000x800 / 1280x720 / 1920x1080 (2 / 4-5 / 2 cards on screen, headline's left edge
identical at every sample, highest card top varying with the arc), 390 and reduced motion
(transform none, opacity 1, no overflow), 0 broken images, no console errors, `next build`
clean.

---

## Card slant, occlusion, and two new section animations

**Slant.** rotateZ/rotateY were linear in `--u`, so a card was exactly square only at the
single instant it crossed the centre line. Cubing the signed distance flattens the middle
third to almost nothing: measured, a card now reads -7.0deg arriving at u=0.04, -0.9deg at
u=0.30, **0.0deg across u=0.48-0.56**, then +8.1deg leaving. Arrives slanted, squares up,
holds square, slants away.

**"Hiding behind the heading."** Hit-testing said the card WAS topmost, so it was never a
z-order fault — the ivory headline was reading through the translucent panel as legible
letters, which is what made the card look like it was behind. Chasing the frosting that
should have washed those letters out cost three attempts, and each found a real rule:

1. `transform-style: preserve-3d` disables `backdrop-filter` on descendants in Chrome.
2. An ancestor carrying a `transform` becomes a BACKDROP ROOT, so a card inside the
   transformed track could only ever frost what was painted inside that track — and the
   headline is a sibling of it. Moved the sweep translation onto the cards themselves.
3. An animated `opacity` on an ancestor promotes it to its own layer, which is also a
   backdrop root. Replaced the section fade with a veil element over the top.

After all three the frosting still would not composite in this stack, so it is declared but
not relied on. The panel alpha carries the job (0.92) and the headline is held back to 0.6
ivory — still 8:1 on charcoal, in no way hard to read, but what shows through a card is now a
faint ghost rather than bright type. Dimming it also answers "the heading is too big": it is
scenery, and it now behaves like scenery.

**Our Team — sticky + parallax.** The sticky heading already existed; what was missing was
parallax. `data-parallax` goes on `.team__frame`, NOT on `.team__card`: the card is a reveal
target and the reveal engine owns transform there at (0,3,1), so the drift would have been
silently dead. Depth alternates by column (0.06 / 0.16 / 0.10) so the three columns separate
as they pass. The middle column also drops, which stops six portraits reading as a plain grid
AND makes the row taller than the heading — without that the sticky head had almost no travel
to hold through, which is the entire point of a sticky-scroll section.

**Vision & Mission — pinned sequential reveal.** The section pins and writes one value,
`--seq`, counting up through the cards; each works out its own state against its index.
Measured across the pin: `0,0,0 -> 1,0,0 -> 1,0.76,0 -> 1,1,0.52 -> 1,1,1`. The cards are no
longer `Reveal` elements — the reveal engine would have owned their transform and the sequence
could never have moved them. `--seq` defaults to 99, so below 900px, under reduced motion, or
with JS off every card resolves to fully landed and no separate fallback rule is needed.

Verified 1440 / 390 / reduced motion: pillars and cards all at opacity 1 in the static
fallbacks, no overflow, 0 broken images, no console errors, `next build` clean. The three pins
do not overlap (ask 3671-6430, pillars 7330-9004, journey 9904-10931).

---

## Why Sarom — fade removed

Client asked for the section fade to go. Removed the envelope from the pin, the `--fade`
variable, and the `.ask__veil` element that existed only to carry it (the veil was added
because an animated ancestor opacity was killing the cards' backdrop-filter; with no fade at
all, neither is needed).

The section now holds full opacity from the moment it pins to the moment it releases —
measured 1.00 at every sample through the pin. Cards still enter and leave by travelling, so
nothing appears or vanishes in place. No console errors, `next build` clean.

---

## Why Sarom — glass slabs

**A correction first.** An earlier pass concluded backdrop-filter did not composite in this
stack and compensated by pushing the panel to 0.92 alpha. That was wrong. Tested properly —
give a card `background: transparent` and `backdrop-filter: invert(1)`, then sample the
region — the charcoal ground came back **219,222,225**, fully inverted. The frosting worked
the whole time; at 0.92 alpha only 8% of it was ever visible, which is why the cards read as
flat. **The right probe settles in one step what three rounds of inference got wrong.**

With that established the cards are real glass: a 138deg gradient from 0.90 to 0.75 alpha so
the face catches light across it, `blur(26px) saturate(140%)`, and a 0.5-white hairline. The
0.75 floor is a contrast limit rather than a taste call — below it the dark body copy stops
clearing AA over charcoal.

**Thickness.** Two things give the slab depth. A lit top edge paired with a shaded bottom one
(`inset 0 1px` / `inset 0 -1px`) is what stops a rectangle reading as a decal, and an offset
SOLID shadow (`0 7px 0 -2px`) draws the bottom face. The vertical side face is a pair of
pseudo-elements, one per edge, each fading in against the sign of `--d3` — a card turned about
Y shows one edge or the other depending on which way it turned, so both are drawn and the
rotation decides which is visible.

Faked in 2D deliberately. A real side face needs `transform-style: preserve-3d` on the card,
and that disables the backdrop-filter the whole look depends on — the two cannot both be had.

Contrast re-measured on the finished panels: worst **6.21:1** against the 4.5 AA needs.
Side faces are switched off in the stacked fallbacks. 1440 / 390 / reduced motion all clean,
no overflow, 0 broken images, no console errors, `next build` clean.

---

## Why Sarom — flatten the tile, keep the glass

Client: the tile should match the reference exactly, and the 3D effect added in the previous
pass is not wanted. The reference tile is a flat plane.

Removed: both side-face pseudo-elements, the offset solid bottom face, and the lit-top /
shaded-bottom inset edge pair — everything that was there to suggest thickness. Also removed
`perspective()` and `rotateY()`, which were turning the tile's face into a trapezoid; that
perspective turn is the other half of what read as 3D.

Kept: the glassmorphism (gradient panel, blur(26px) saturate(140%), white hairline) and the
rotateZ slant, since the client separately asked that cards arrive slanted and square up
through the centre. Those two requests are compatible — a flat plane can still be rotated in
its own plane.

Verified every card transform now reports `is2D: true`, with the slant intact: -7.7deg
arriving at u=0.04, 0.0deg at u=0.56, +9.8deg leaving at u=1.08. No card pseudo-elements
remain. 1440 / 390 / reduced motion clean, no overflow, 0 broken images, no console errors,
`next build` clean.

One detail deliberately NOT copied: the reference tiles carry a faint dashed line inset from
their right and bottom edges. It is not clear whether that is a design detail or an artifact
of the recording, so it was left out rather than guessed at.

---

## Why Sarom — the tilted paper card, and a token that never existed

Client clarified: the 3D IS wanted, as a tilted paper card matching the reference. The
previous pass had stripped it on a misread. Restored, tuned gentler than the first attempt —
`perspective(1400px)` with rotateY at ~10deg rather than ~19deg, because past about fifteen
the face skews into a wedge and the body copy visibly distorts.

**`--radius-md` does not exist.** The card asked for `border-radius: var(--radius-md)`; the
scale in tokens.css is `--radius-sm` / `--radius` / `--radius-lg`. An undefined `var()` makes
the property fall back to its initial value, so every card had been rendering with SQUARE
corners for several passes and nobody caught it — the reference's rounded corners were one of
the things that never matched. Now `calc(var(--radius) * 2)` = 8px, verified computed.

The side faces are back and now measurably correct: face opacity runs 1.00 at u=0.04, 0.18 at
u=0.30, **0.00 at the centre**, 0.28, 1.00 at u=1.09 — the edge shows only while the card is
turned and vanishes as it squares up, which is what a real card does.

Also rewrote the whole `.ask__card` rule rather than patching it again. It had accumulated
five superseded comment blocks across passes, several of them contradicting each other about
whether backdrop-filter worked.

**A process note.** The rewrite silently did not run the first time: the command was
`grep -n "radius-md" app/tokens.css && python - <<'PYEOF'`, and because that grep found
nothing it exited 1 and `&&` skipped the Python. The verification then measured the OLD file
and reported `is2D: true` and both side faces at full opacity, which read as CSS bugs. Chaining
an edit behind a grep that is expected to find nothing will do this every time.

Verified: all transforms `is3D: true`, radius 8px, side faces `block` on desktop and `none` in
both stacked fallbacks, 1440 / 390 / reduced motion clean, no overflow, 0 broken images, no
console errors, `next build` clean.

---

## Revert the pillars pin; centre two stranded text blocks

**Vision & Mission — pin removed.** The pinned sequential reveal added earlier was rejected:
holding the page still to deal out three short statements one at a time reads as the page
having stalled, not as choreography. Back to the staircase with a 0.12 stagger, which is how
the rest of the page behaves. The `--seq` machinery, the `--on` derivation and the
`min-height: 100svh` centring block all came out with it — only two pins remain on the page
(`ask`, `journey`), confirmed.

**Our Journey's closing line.** `.journey__stop--close` set `display: flex; align-items:
center` — but `flex-direction: column` is inherited from `.journey__stop`, so align-items was
centring it on the wrong axis and `justify-content` was never set. The statement sat at the
top of a 573px card with **420px of dead space** beneath it. Measured 50 above / 420 below;
now 235 / 235. Its top padding also went — the milestones need that to clear the rail, a
statement with no rail node does not.

**A letter worth keeping.** The paragraph is capped at 40ch and the two buttons are narrower
still, so left-aligned in a 597px column they trailed off and left a wide empty gutter down
the right of the card. Body centred within its column; actions measured 120 left / 120 right,
balanced against the photograph beside it. At 390px it reads 5 / 5 with no overflow.

Verified 1440 and 390: no overflow, no console errors, `next build` clean.

---

## Store Locator

New route at `/store-locator`, replacing the link out to `/store-locator.php`.

**The data is real and complete.** All 195 stockists were scraped once from
sarom.info/store-locator.php - they sit in `article.news-item` elements carrying a
`data-category` state and a postal address - across 25 states. Maharashtra 42, Gujarat 35,
Karnataka 16, Delhi 13, West Bengal 11. Nothing invented.

**Why one pin per state and not per store.** The source publishes no coordinates, only
address strings. Geocoding 195 addresses needs a paid API run and a token, and a rooftop pin
derived from a bad geocode is worse than an honest state-level one. The count rides in the
pin head; the panel carries the actual addresses. "Get directions" hands the address string
to Google Maps search, which is what a person would type - so directions work with no
coordinates at all.

**The map is generated, not drawn.** Natural Earth 1:50m admin-1 - PUBLIC DOMAIN, so no
attribution burden and free commercially. The first candidate found was GADM (recognisable by
its `ID_0`/`NAME_1` property names) whose licence forbids commercial use; it was discarded.
Rings are projected equirectangular with a cos(mid-latitude) correction so India keeps its
proportions, Douglas-Peucker simplified at ~1.1px, and specks under 6 square units dropped:
35 states in 33KB. Centroids are area-weighted, and place the pins.

**The tilt.** The map plane and the pin layer take an identical `rotateX(24deg)`, and each pin
counter-rotates by the same angle with a `translateZ` lift. That is what makes a pin read as
STANDING ON the map rather than lying flat on it. Both layers must share the transform exactly
or every pin drifts off its state. Below 1000px the tilt is dropped - it only reads when the
map is large, and at phone width it just eats height and shrinks the smallest states.

**A data bug worth recording.** The first generated `lib/stores.ts` had every pincode replaced
by ``. The tidy step used a `"\1"` backreference in the replacement string, which
collapsed to `""` = chr(1) passing through a shell heredoc, silently eating the digits -
addresses rendered as "MAHARASHTRA - [box]". Regenerated with a lambda replacement instead of
a backreference: all 195 now carry their pincode, verified, zero control characters in the file.

Verified 1440 / 768 / 390 / reduced motion: 25 pins all landing, state filter (Gujarat -> 35
listed, 1 state lit), search ("thane" -> 3 results), no overflow at any width, 0 broken images,
no console errors, `next build` clean.

**FOR THE CLIENT: depictions of India's external boundaries are regulated.** This is a
decorative, heavily simplified map from a public-domain dataset, not a survey document. Have
it checked against the official Survey of India depiction before the site goes live.

---

## Store locator - the pin landing, measured off the video

Client asked for the motion from the reference clip rather than an approximation, so it was
measured rather than eyeballed. Counting saturated-red blobs frame by frame:

* pins arrive ONE AT A TIME, roughly every 0.2s - nineteen of them over about four seconds;
* tracking a single pin through its entrance, its blob area runs 247 -> 582 in two frames
  (~67ms), OVERSHOOTS to 678, then settles back to 578.

So it is a spring anchored at the tip, not a fade, and the sequence is slow. The first build
staggered at 42ms and put all twenty-five pins down inside a second, which read as one blob
appearing. Now 190ms apart with `--ease-pop` (the overshoot curve already in tokens), matching
the reference at 25 pins over ~5.1s.

**Why a keyframe and not a transition.** The map sits above the fold, so the pins mount
already in view: the reveal flag is set before their start styles are ever painted, the
transition has nothing to run FROM, and every pin jumped straight to landed inside 300ms with
its delay correctly set and doing nothing at all. Measured: `landed 0 -> 25 by 295ms` with a
4.56s delay on the last pin. A CSS animation runs on mount regardless of prior state, and
`animation-fill-mode: both` holds each pin at its start until its own delay elapses. After the
change: 1 pin at 549ms, 13 at 2.7s, 25 at 5.1s.

`scale` and `opacity` are animated as INDEPENDENT properties, never inside `transform` -
transform already carries the tilt counter-rotation, and overwriting it would lie every pin
flat on the map.

The hidden start state is scoped under `html[data-js]`, so with the bundle absent or broken
the map still shows all 25 pins. Verified at 1440 / 390 / reduced motion / **JavaScript
disabled**: 25 of 25 pins visible in every case, no overflow, no console errors,
`next build` clean.

---

## Store locator - smaller pins

Head down from 24-32px to 17-23px, with the label, stem and shadow scaled to match. Measured:
24px tall at 1440 (was 32) and 17px at 390 (was 24). The map is far less cluttered and the
state shapes read through it.

The size is now declared ONCE as `--pin` on `.loc__pin`. It had been repeated in three
places - min-width, height, and the stem's `top` offset - and the stem detaches from the head
the moment any of them drifts, which is exactly the kind of bug a resize would have introduced
silently.

Verified 1440 / 390: 25 pins visible, no overflow, no console errors, `next build` clean.

---

## Store locator - pins were in the wrong places

Client spotted it: Punjab's pin sat over Himachal, Maharashtra's up near the Madhya Pradesh
border, and several others were off their state.

The cause was my own maths. Each pin was placed at the mean of its ring's VERTICES, weighted
by area - which is not a centroid at all. It drags toward wherever vertices are dense, and a
crinkled coastline carries far more of them than a straight inland border, so every coastal
state pulled its pin seawards and every state bordering one pulled the other way.

A true polygon centroid fixes that bias but is still wrong here: it falls OUTSIDE concave
states, and Gujarat wraps the Gulf of Kutch. So the pins now use the **pole of
inaccessibility** - the point furthest from any border while still inside the shape, which is
what mapping libraries use to place labels. Computed on the SIMPLIFIED ring that actually gets
rendered, so a pin can never disagree with the drawn shape, and on the largest ring only so it
never lands on an offshore island.

Verified at generation: every one of the 35 pins asserted inside its own polygon, smallest
clearance from a border 1.3px. Spot-checked against real geography, worst deviation from a
state's true centre is 37px on a 1000x1146 map - 3.7% of the width - and that difference is
expected, since the widest inscribed point of a long thin state like Kerala is not its centroid.

The generator is kept as `reference/build-india-map.py` rather than thrown away, alongside
`build-assets.py`, so the map can be regenerated if the state list or the simplification
tolerance ever changes.

---

## Store locator - the pins were never registered to the map

Client: the pins are outside their states. Two separate faults, and the second was the real one.

**1. The anchor was below the pin.** `.loc__pin` was a grid containing the head AND the name
label. The label only shows on hover, but a grid row still RESERVES its height, so the
element's bottom edge sat below an invisible label rather than at the head - and
`translate(-50%, -100%)` anchors that bottom edge. Every head floated above its point. Now
`display: block` with the label taken out of flow, and `translate(-50%, -50%)` so the head's
CENTRE sits on the state. The stem went too: a stem points at a spot below the head, which is
only honest when the head is anchored by its tip.

**2. The two coordinate systems were never the same.** Pins are positioned as a percentage of
the stage box; the artwork is laid out by the svg's viewBox. The stage was
`aspect-ratio: 1 / 1.02` (0.980) against a viewBox aspect of 0.873, so
`preserveAspectRatio`'s default `xMidYMid meet` letterboxed the drawing - scaled to fit and
centred - and the two systems came apart, walking the narrow coastal states clean off the map.
Worse, the comment on that line justified the value as *avoiding* a letterbox. It caused one.
Now `aspect-ratio: 1000 / 1146`, exactly the viewBox.

**Verified by hit-testing, not by eye.** For each pin, its head centre is converted into the
svg's own user space and tested with `path.isPointInFill()`. The shared tilt is neutralised
first, because `getScreenCTM()` does not account for CSS 3D transforms and the test is
worthless otherwise - both layers carry the identical transform, so registration is unaffected
by removing it. Result: **25 / 25 inside**, at 1440, 390 and under reduced motion, up from
19/25.

A red herring on the way: `translateZ(16px)` on each pin genuinely does displace it outward
from the vanishing point under perspective, so it was removed - but it was not the cause here,
and the count stayed at 19/25 until the aspect ratio was fixed.

---

## Buy Now CTA and a WhatsApp button

The nav action was "e-Catalogue" pointing at /ecatalogue. It is now **Buy Now**, pointing at
the Beds & More Shopify store, with `target="_blank"` and `data-cursor="Beds & More"` so the
custom cursor names the destination on hover. A Buy Now that silently swaps domains is a
surprise, not a shortcut, which is why it both opens in a new tab and says where it goes.

**WhatsApp** is a plain anchor to `wa.me`, fixed bottom-right on every page. No SDK and no
script: wa.me opens the desktop app or web client if one is installed and falls back to
WhatsApp Web, and it still works with JavaScript off. The number is DERIVED from `SITE.phone`
(`replace(/\D/g, "")` -> `918657944323`) rather than typed a second time, so it cannot drift
out of sync with the contact details.

Collision caught by measuring rather than by eye: the hero's scroll cue sits at x=1315 and the
button at x=1358 — straight through each other. The cue now carries a right margin clearing it,
and is hidden below 900px anyway.

Verified on /, /about, /store-locator and /ecatalogue: CTA text, href, target and cursor label
all correct, wa.me href correct, button inside the viewport at 1440 and 390, and no clash with
any interactive element. No console errors, `next build` clean. (The 28px overflow still
reported at 390 is the pre-existing `.letter` bug, unrelated and unchanged.)

---

## The Edit - fifth reel added

Client supplied an Instagram reel link to add to the films carousel.

Worth being clear what that section is: the tiles are POSTER FRAMES that link out to the
post. There are no video files at all - `public/media/films/` holds four jpgs and no mp4s,
and the `src: ".../film-N.mp4"` field is an unused identifier (the existing comment says so).
The play button is the site's own overlay. So adding a reel is a poster plus a data entry,
not an embed.

**Instagram has since closed the route the original four came through.** An unauthenticated
fetch now returns a login-walled shell - no `og:image`, no CDN URLs, nothing. Loading the reel
in a real browser does still expose the `og:image` meta tag, and that is where the cover came
from. The og:description confirmed provenance before anything was downloaded: "saromfab on
September 3, 2026" - the client's own account, their own content, going onto their own site.

The cover came down at 360x640, aspect 0.562 - identical to all four existing posters, so no
cropping or processing was needed. It also carries Instagram's baked-in play triangle, and
checking film-3 confirmed the existing four carry the same one, so it is consistent rather
than an artefact.

The CDN URL is signed and expires (`oe=6AA86293`), which is exactly why these are stored
locally rather than hotlinked - the existing comment in `content.ts` already warned of this.

The `?stkn=` share token on the supplied link was stripped: it is a per-share credential, not
part of the permalink.

Verified: counter reads `01 / 05`, five distinct posters render, the reel URL is linked, 0
broken images, no 4xx beyond the three known font 404s, `next build` clean. The carousel
counter and dot count are derived from `items.length`, so both picked up the fifth on their own.

---

## Store Locator - replaced with the client's real customer list

Client supplied `CUSTOMER DETAILS.xlsx` (Sept 2026) with the actual field set: Store name,
Address, City, State, Pincode. **This replaces the 195-store list scraped from
sarom.info/store-locator.php.** That source had no store names and no coordinates - only a
state and a free-text address - so directions were built by shipping the whole blob to Maps
search. The new list has 150 rows, every one complete (checked: 0 missing fields, 0 malformed
pincodes, 0 duplicate names), across 14 states, all of which already exist on the generated
India map.

The two lists are NOT merged. They were scraped/supplied independently and never reconciled
against each other - the same physical store could easily appear under a different name or
address string in each, and merging blind would silently double-count stockists on the map.

`lib/stores.ts` now carries a real shape: `{ name, address, city, state, pincode }` rather than
`{ state, address }` with the city and pincode baked into the address string. The store card
shows the stockist's own name above its address (new `.loc__storeName` style), and directions
now hand Maps the name, address, city, state AND pincode together - more precise than the
scraped list could ever be, since Maps can match on the actual business name.

Verified: 150 stockists across 14 states rendered (was 195/25 under the scraped list), map pin
counts match the state totals (Maharashtra 38, Gujarat 25, Delhi 16, Karnataka 15...), every
store card shows name + full address + working directions link, no horizontal overflow at 1440
or 390, `tsc --noEmit` and `next build` clean.

---

## Store locator - close the empty band below the store list

Client pointed at a large area of empty background under the store cards.

**It was not a padding problem.** Measured the two columns across widths: the sticky map is a
portrait-aspect country and is naturally taller than a search bar, two rows of chips and a
count line, so the panel column simply ran out before the map did.

    width   map    panel   gap
    1200    621    713     -92   (panel taller, no gap)
    1440    746    713     +33
    1600    809    714     +95
    1920    844    720    +124

Making `.loc__store` bigger - the literal request - would not have fixed it. For any state
with more than a handful of stockists the list is already pinned at its `max-height`
regardless of card size, so the panel's height is effectively fixed and the shortfall stays.
Only a small state would have looked any different.

**A pure-CSS grid stretch was tried first and reverted.** `align-items: stretch` plus
`flex: 1` plus `height: 100%` creates a circular sizing dependency: with no definite height
yet established, the unclamped list reports its full content height as its contribution to
the grid row's own auto-height, so the row - and the map stretched to match it - both inflated
to ~5800px. Measured that before backing it out; the map column was reporting 5898px tall.

Fixed instead with a measurement: a `ResizeObserver` on the map's own aspect-ratio box writes
`--loc-map-h` in px onto the grid, and the panel reads it as its height with the list
absorbing the slack via flex. No feedback loop, because the value is read off the map and
never depends on the panel. Same one-value-per-frame pattern the rest of this site uses for
scroll-driven CSS, triggered by size rather than scroll.

Scoped to the `@media (min-width: 1000px)` two-column layout only; the single-column stack
below that keeps its original `max-height` cap and is untouched (verified: panel still
`display:grid`, natural height, 0 overflow at 390px).

**One real bug this surfaced.** Grid's default `align-content` behaves as `stretch` for
auto-sized rows, so once the list box was taller than its content - a state with 2 stockists
stretched to match the map - the leftover space was distributed by INFLATING each card
instead of collecting after the last one. Cards rendered with a visible gap between the name
and the address. Fixed with `align-content: start` on `.loc__list`.

Verified after: gap is 0 at 1200 / 1440 / 1600 / 1920; map heights back to their true
621-844px; list still internally scrollable (scrollHeight 5635 against a 580px box, so cards
past the fold scroll rather than overflowing the page); Chandigarh's 2 cards keep their
natural height with the slack below them; mobile unchanged; no console errors beyond the three
known font 404s, including across a live resize to exercise the observer; tsc and next build
clean.

## /contact — the contact page

New route `/contact`, built from the client's own live `contact.php` plus the enquiry form
that page embeds. Files: `components/ContactPage.tsx`, `lib/contact.ts`, `app/contact.css`,
`app/contact/page.tsx`, `app/api/contact/route.ts`. Nav, footer nav and footer legal links all
repointed from `/contact.php` to `/contact` (3 occurrences in `lib/content.ts`).

Three movements, dark -> ivory -> linen: the heading with the three direct lines (email, phone,
WhatsApp) beside it rather than under it; the enquiry form with both offices and the social
links in a narrower column next to it; the corporate office on the map.

**The form posts to the client's own handler, proxied.** The live contact page iframes a form
at `spectrum-impact.org/saromwebsiteformlive/`. Keeping our own markup but posting straight
there fails both ways from the browser: a native form POST navigates the visitor off the site
onto the vendor's bare success page, and `fetch` is blocked cross-origin with no CORS headers.
`app/api/contact/route.ts` takes JSON from our form, validates it, and re-posts it as the
url-encoded payload the vendor's PHP handler actually reads - server-to-server, so neither
problem applies and the visitor never leaves the page. The field names (`first_name`,
`phone_number`, `email`, `f_option`, plus the `submit` button name) are the VENDOR's, stated
once in `lib/contact.ts`; renaming any of them silently detaches the form from the inbox.
Endpoint is overridable via `CONTACT_FORM_ENDPOINT`.

**No message field.** The client's handler accepts name, phone, email and audience, and no
free text. A textarea is deliberately not rendered rather than collecting what the endpoint
would discard.

**One real bug, caught by measurement.** `maxLength={10}` on the phone input counts RAW
characters, not digits: pasting "+91 86579 44323" was cut to "+91 86579 " and the digit-strip
then left `9186579` - a seven-digit number, wrong and silently so. The code comment had
claimed the opposite. Replaced with `normalisePhone()` in `lib/contact.ts`, shared by the form
and the route: strip non-digits, drop leading zeros (STD trunk and `00` international), then
drop a `91` country code but only while what remains is longer than 10, so a genuine 10-digit
mobile beginning `91` is left alone. 10 cases unit-tested, all pass.

Also fixed: social pills measured 34px tall at 390px (over the 24px WCAG 2.5.8 floor but under
a comfortable thumb) - padded on `max-width: 700px` only.

Verified in real Chrome: no horizontal page overflow at 1440 or 390 (`scrollWidth == innerWidth`
both); floating labels move on focus and return when blurred empty; empty submit posts nothing,
raises all four messages, sets `aria-invalid` and focuses the first bad field; a pasted
international number normalises to `8657944323`; failure path shows the email/phone fallback in
an `aria-live` region with the form intact; success path replaces the form and moves focus to
the confirmation. Route validation exercised directly - 400 on short name, short phone, bad
email and an out-of-set audience, 405 on GET, and a filled honeypot answers a silent 200
without forwarding. All 17 text styles measured for contrast over their real composited
backgrounds, lowest 4.74:1, zero failures. Reduced motion leaves nothing hidden. tsc and
next build clean.

**The map.** Google's `/maps/embed?pb=` string is the client's verbatim, kept rather than
rebuilt from coordinates because it carries Google's own place id for "Kerom" - verified in
headed Chrome to resolve to "Kerom SAROM Fab Pvt Ltd, Plot No. A/112 ... Thane West 400604".
Re-deriving it from a lat/lng would mean inventing coordinates the source does not publish.
Its viewport is very wide (a ~240km span, the client's own value); tightening it would need
real coordinates for the office, since the string's centre sits ~14km west of the pin.
Headless Chrome does not composite the map tiles - the embed's own UI chrome paints and the
requests return 200, so verify the map headed.

## /about — client rewrote Mission, Vision, Strength, the timeline and the Why cards

Copy supplied 2026-09-11 and used as given. Replaced in `lib/about.ts`: all three `PILLARS`
bodies (Mission / Vision / Strength), all four `JOURNEY` entries (titles and bodies both
rewritten, not just renumbered), and all five `WHY` cards.

**The Why cards gained a third level.** The client wrote them as "01 - DESIGN & QUALITY", then
a headline, then a supporting line - three levels against the old shape's two. Added `label`
alongside `title` rather than folding the category into the headline, and rendered it beside
the card number as "01 - DESIGN & QUALITY", the same numbered-eyebrow idiom the rest of the
site uses. The number is still generated from array order, so it cannot drift out of step with
the copy.

**Reconciled a contradiction the new copy created.** The new timeline and Why cards state
"200+ cities and 10,000+ Touchpoints with 10,000+ SKU's"; `REACH` and `REACH_CHAPTERS` still
said **1,000+ Stores** and **6,000+ SKUs**, from about.php and the Brand Book. Those sit in
section 4 of the same page as the new section 6 and 7 copy, so the page would have published
two different store counts and two different SKU counts about itself. Raised to the client's
figures and the label changed from "Stores" to "Touchpoints", which is the client's own term
now. The 3 lakh+ sq. ft. warehouse is not contradicted and is unchanged. `lib/about.ts`'s
header comment now names this as the third and newest source, superseding the other two where
they overlap.

Note the 1,000+ and 6,000+ figures DO still appear in the timeline - as the 2005-2010 and
2016-2021 period counts, which is what the client's copy says. Verified by a sweep asserting
they appear nowhere except `.journey__stopBody`.

**One pre-existing bug fixed, because it broke the new figures.** The reach counters rendered
`<span data-count=...>0</span>` and the count-up effect returns early under
`prefersReducedMotion()`, so those visitors - and anyone with JS off - read "0+ Cities",
"0+ Touchpoints". The markup now carries the real formatted figure and the animation zeroes it
itself, only once it knows it is going to run. Verified: a reduced-motion context reads
"200 + CITIES / 10,000 + TOUCHPOINTS / 10,000 + SKUS".

`SAROM` was set as `Sarom` throughout, matching the site's existing typography; the journey
titles are stored sentence-case because `.journey__stopTitle` already applies
`text-transform: uppercase`, so they render in the caps the client wrote.

Verified in real Chrome at 1440 and 390: every block renders the supplied wording; card
numbers pair correctly 01-05 with their labels; the label sits on one line on every card at
both widths (measured with `offsetHeight`, not `getBoundingClientRect` - the Why cards are
inside a 3D sweep, so their transformed heights are meaningless); zero clipped or overflowing
text in the pillars, Why cards or timeline; no horizontal page overflow; no console errors
beyond the three known font 404s. tsc and next build clean.

## Hero video swapped, and the sound toggle removed

Client supplied a properly compressed hero video and asked for the sound control to go.

`public/media/sarom-interiors.mp4` is now the 11.3MB re-encode (was 19.9MB, -43%). Verified
it is the same footage before swapping, by parsing the MP4 atoms rather than trusting the
filename: both 1920x1080, both 10.177s, both H.264, differing only in bitrate (8,885 vs
15,669 kbps) and MD5. This matters because the file supplied on the previous round was
byte-identical to the original and nothing was actually swapped.

**The sound toggle was a dead control.** Removed `.hero__vidctl` — the button, the `muted`
state, `toggleSound`, and its CSS in both `sections.css` and `responsive.css`. Worth
recording WHY it was dead rather than just unwanted: neither the old nor the new file has an
audio track at all. Zero `soun`, `mp4a` and `esds` atoms in both, one `hdlr` of type `vide`
and nothing else, and Chrome reports `webkitAudioDecodedByteCount === 0` at runtime. So
clicking "Sound Off" only ever unmuted silence. If audio is ever added to the footage the
control has to come back with it.

The video keeps its `muted` attribute — that is what permits autoplay, and is unrelated to
the toggle. The autoplay-retry fallback no longer re-mutes on failure, since there is now no
path by which the element could be unmuted.

Verified in real Chrome at 1440 and 390: zero `.hero__vidctl` nodes and no "Sound Off"/"Sound
On" text anywhere in the page; the new 11,303,388-byte file is the one served; the video is
genuinely PLAYING, not merely loaded (`paused: false`, and `currentTime` advanced 1.21s over
a 1.2s wait); 1920x1080 at `data-ready="true"` and opacity 1; no console errors beyond the
known font 404s. tsc clean.

## Client photography swap, and a portrait hero cut for phones

Two client deliveries, 2026-09-12.

**Six new /about images.** Supplied as `timeline1..6.png`, all 267x388 — byte-for-byte the
same dimensions as the existing `public/media/about/1..6.webp` pool, which is what identified
them as a 1:1 replacement of that pool rather than six new slots. Converted to WebP at q90 so
every path in `lib/about.ts` keeps working untouched; the whole pool is 86KB, down from
111KB. q90 rather than something smaller because the source is ALREADY upscaled at render
(267px wide against a 534x776 `<Image>` and a ~350px journey box), and there is no reason to
compound that with compression artefacts for the sake of 40KB.

Note the pool is shared: the timeline uses four of the six, and the About story, Reach anchor
and Why cards draw from the same files. Replacing the pool changes all of them, which is the
intent — the new set is consistently warm where the old one had a teal sofa and a grey drape
sitting outside the palette.

**Corrected three alt texts that described the OLD photographs.** `3.webp` was "drapery
falling beside a wooden side table" and is now curtain panels at a window; `6.webp` was
"textured curtain over a boucle stool" and is now a bedroom in striped bedding; `4.webp` was
"throw draped over a bed frame" and is now a curtain gathered by a carved tieback. Left
uncorrected these would have described the wrong picture to a screen reader. (`4.webp`'s alt
is not currently rendered — `REACH_ANCHOR`'s image is a full-bleed background hardcoded to
`alt=""` in AboutPage.tsx, correctly — but the data is now accurate if it is ever wired up.)

**A portrait hero cut for phones.** `public/media/sarom-interiors-portrait.mp4` (1080x1920) is
served to phones; the 1920x1080 cut stays at `sarom-interiors.mp4`. Both are the client's,
both 10.048s.

Implemented as `<source media="(max-width: 680px)">` rather than a JS src swap, so the browser
resolves it during HTML PARSE and only ever fetches the one it needs — an 11MB hero is not
something to start downloading twice, or to start late. 680px is the site's own phone
breakpoint from `responsive.css`. Source order matters: the list is evaluated top-down and
first match wins, so the media-qualified entry precedes the unqualified fallback.

`<source media>` resolves ONCE, at parse — it is not live — so a phone rotated to landscape or
a window dragged narrow would otherwise keep the file it loaded with. A `matchMedia` listener
calls `video.load()` on a breakpoint crossing, guarded on the match actually changing, because
`load()` restarts playback from zero and firing it per resize tick would stutter the hero.

**These videos DO have audio tracks**, unlike the pair they replace. That invalidates the
note recorded yesterday that the hero has no audio — the sound toggle stays removed because
the client asked for it gone, NOT because there is nothing to play. Both play muted, so the
audio is downloaded and never heard; stripping it needs ffmpeg, which is not installed here.

Verified in real Chrome. Desktop 1440: `currentSrc` is the landscape cut, 1920x1080, playing
(`currentTime` advanced 1.21s over 1.2s), and **exactly one** mp4 was fetched. Phone 390:
portrait cut, 1080x1920, playing, again exactly one mp4. Crossing the breakpoint live
1440 -> 390 -> 1440 re-picked correctly in both directions and resumed playing. All six about
images load with zero broken images and zero 4xx, and the two rendered alt texts match the new
pictures. tsc and next build clean.

## Overlapping labels on the homepage panel, and a sound icon for the hero

**Two labels stacked on top of each other at phone width.** The client reported it as an
unreadable "EXPLORE" under "MAIN CURTAIN". Both readings were partial: the dark pill is
`.belong__shop` reading "EXPLORE COLLECTION" and the light one is `.belong__float--a` reading
"PLAIN CURTAIN" — its P was occluded, which is what made it look like "MAIN".

Cause was plain geometry, found by measuring rather than by eye: `.belong__shopwrap` is pinned
`top: 0; right: 0` on the panel, and the `max-width: 680px` override put `.belong__float--a`
at `top: 0.8rem; right: 0.8rem` — the same corner. Measured 2,714px of overlap at 390px, with
the float landing WHOLLY inside the shop pill. Zero at 1440px, because on desktop the float
sits at `top: 26% / right: 11%`, well clear.

Moved the float to bottom-right at that breakpoint: `--b` is already hidden there and
`.belong__rail` is bottom-LEFT, ending ~90px short, so it is the one free corner. Re-measured:
0 overlap at 390 and 1440, no horizontal page overflow at either.

**A sound control, back as an icon.** The client asked why there is no audio. Established
first that the question was real: both 2026-09-12 videos carry genuine audio (Chrome decoded
82,248 and 87,283 bytes in ~3s of playback), so the files are not silent — they were inaudible
only because the element is muted, which is what removing the toggle on 2026-09-11 did.

Put to the client as a choice, since it collides with their own earlier instruction, and they
chose a small speaker icon with no text. Note the film still ALWAYS starts muted: an unmuted
autoplay is blocked for a first-time visitor in every current browser, and a blocked autoplay
leaves the hero frozen on a still. (A headless test here allowed unmuted autoplay, but
headless does not enforce the Media Engagement policy real browsers use, so it proves nothing
either way and was not relied on.)

Implementation notes worth keeping:

- `.hero__sound` is a FLEX ITEM in `.hero__foot`, not an absolute overlay. Placed absolutely
  first, and measured collisions with the headline — 732px against "Spaces, dressed" at 390px,
  1,240px against "elegance." at 1024px. Both bottom corners are already spoken for (fixed
  WhatsApp FAB bottom-right of the viewport, tags bottom-left), so in the row layout keeps it
  clear by construction rather than by hand-tuned offsets. Exactly the failure just fixed on
  the belong panel, caught this time before shipping.
- `.hero__tags` gained `margin-right: auto`: the foot is `space-between`, and a third child
  centred the tag list, which had always been left-aligned.
- The breakpoint `load()` now re-applies `v.muted`, because `load()` restores the muted
  ATTRIBUTE from markup — an unmuted visitor would otherwise be silently re-muted by rotating
  their phone.
- Below 680px `.hero__foot` is now `row` + `wrap` rather than `column`, so the icon sits beside
  the tags instead of taking a line of its own.

Verified in real Chrome at 390 / 680 / 1024 / 1440: zero collisions against every hero text
line, the nav, the CTA, the tags, the Scroll cue and the WhatsApp FAB; starts muted and
playing with `aria-pressed="false"` and no text in the button; one tap unmutes and keeps
playing, a second re-mutes; unmuting then crossing the breakpoint keeps BOTH the portrait
source and the unmuted state; no page errors. tsc and next build clean.

(The dark disc bottom-left in dev screenshots is `NEXTJS-PORTAL`, Next's dev-only indicator —
not part of the page, and absent in production.)

## Inspiration restored, and the client's three real articles published

The section was hidden on 2026-10-15 (8935f94) and is back at the client's
request, in its original slot above the closing CTA, so the homepage runs 01-05
again. The hide commit had left an exact restore recipe and it was accurate.

**The six posts in it were placeholder copy we wrote** — invented titles and
excerpts, `href: null` on every one. While the section was hidden that was
harmless; restoring it would have put six fabricated article teasers on the
live homepage, against the client's standing "do not invent" rule. They were
REPLACED wholesale by the three real articles, so nothing invented ships.

**Articles, not just cards.** The client supplied three .docx files (266-390
words each, with headings), so a card with no link would have left the writing
unpublished. New route `app/journal/[slug]/page.tsx` + `components/
JournalArticle.tsx`, prerendered per slug, with article metadata, Article
schema and a "keep reading" pair. Every card is now a real link; the `href ?
"a" : "article"` fallback is gone.

`lib/journal.ts` is GENERATED by `reference/ingest-journal.py` straight from the
.docx files — the copy is never retyped, so it cannot drift from what the client
wrote. Verified the committed pipeline reproduces the data byte-for-byte.

Things worth keeping:

- **Bold does not mean heading.** Word marks headings bold, but Blog 2 also
  ends on a bold full SENTENCE ("Explore SAROM's collections and find your
  nearest retail partner."). Rendered by the obvious rule it became an `<h2>`
  at the foot of the article with nothing under it. Rule now: bold + no
  terminal punctuation -> heading; bold + full stop -> "cta", a styled sign-off.
- **`JOURNAL_TOPICS` is now derived from the posts.** The hard-coded list named
  seven topics; against three posts, four chips would have filtered to nothing.
- **The reading measure silently did nothing.** `.jart__body` also carries
  `shell`, and `.shell` sets `max-width: var(--max-w)`. Both are single-class
  selectors and `.shell` sits in globals.css AFTER its `@import` block, so it
  won on order and the body ran the full 1440px. Scoped to `.sect.jart .jart__body`
  (two classes) to win. Measured 565px after the fix.
- **Heroes were taller than the viewport** — 1237, 1368 and 1560px against 900.
  An article opened on a photograph and nothing else. Capped by HEIGHT with the
  width following, deliberately NOT cropped to a fixed ratio: the sources run
  3:2 landscape to 866x1024 portrait, and a wide ratio would have taken a band
  out of the middle of the founders portrait and cut their heads off. Now 522px,
  nothing cropped.
- **A patch of mine corrupted the stylesheet** and is worth remembering: an
  anchor of `".jart__foot {"` matched INSIDE the selector list
  `.jart__head, .jart__body, .jart__foot {` and split it in half, so
  `.jart__body` silently inherited the sign-off styling. Rewrote the file.
  Anchor on something that cannot appear mid-selector.
- Blog 3 came with no photograph and uses the existing founders group portrait.
  Blog 2's two spare shots are spaced through its body at computed positions.

Verified in real Chrome at 1440 and 390: section present as 05 with 3 cards,
none stuck invisible, derived chips (All Topics / Buying Guide / Design Tips /
Designer Diaries), every card a `/journal/` link; all three articles 200 with
correct h1, topic, read time and headings; 14/14 body blocks visible after
scroll; images unbroken; the SAROM acronym keeps its four line breaks; an
unknown slug 404s; no page errors and no horizontal overflow. tsc and next
build clean, all three prerendered as static HTML.

NOTE on verifying this page: a full-page Playwright screenshot resizes the
viewport, which resets the reveal observers, so below-fold copy photographs as
blank even when it renders. Twice that looked like a bug and was not — assert on
computed opacity after scrolling, not on the screenshot.

---

## Outstanding for the client

1. **Drop Albra `.woff2` files into `public/fonts/`** — six exact filenames listed in README.
   No code change needed.
2. **Photography** — largely resolved from the Brand Book extracts (886–3277px). Remaining gap:
   only ~8 distinct product scenes exist, so images repeat across sections. More shots would let
   each composition hold its own imagery.
3. ~~**Compress the hero video**~~ — **RESOLVED 2026-09-11.** The client supplied
   `Sarom 10 Mb.mp4`, genuinely re-encoded this time: 11,303,388 bytes against the original's
   19,933,242 (-43%), MD5 `b58a6954…` against `9185b3e0…`. Same footage — 1920x1080, 10.177s,
   H.264 — at 8,885 kbps instead of 15,669. Swapped in as
   `public/media/sarom-interiors.mp4`. A poster frame is still not set; the `ffmpeg` recipe
   for one is in the README if the 11MB first paint needs improving further.

---

## 2026-10-16 — Hide Buy Now button

Nav "Buy Now" link (`components/Chrome.tsx`) commented out; `SHOP` import removed. `SHOP` config in
`lib/content.ts` kept. To restore: uncomment the block and re-add `SHOP` to the import.
