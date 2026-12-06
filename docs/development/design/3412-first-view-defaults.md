# Defaults of `renderFirstView` for any style

This design proposes the simplifications that `renderFirstView` applies to every layer of any style by default. It
starts from what the elevation style of `map-jr-styles` sets by hand in `map-jr:ssr`, keeps only the rules that need
no knowledge of the schema of the tiles, and measures them on OpenFreeMap Liberty. The owner asked for defaults that
are more conservative than the elevation style: that style shows how far a style can go, and the library default
takes the smallest set that still gives a clear saving.

The proposal is #3412. It extends the split of #3210, where the owner decided that a hillshade layer gets
`simplify: 3` in `renderFirstView` and 1 in `renderToSVG` and `renderToImage` (pull request #3398), to the vector
layers.

## Decision

The owner decided on 2026-12-06 in #3412 to use the set S3: in `renderFirstView` (and so `renderElement` and the `ssr`
prop), fill and fill-extrusion layers get `simplify: 3, minSize: 8`, and line layers get `simplify: 2`. `renderToSVG`
and `renderToImage` keep `simplify: 0.6, minSize: 0.8`. A `simplify` or `minSize` of the layer, in `map-jr:ssr` or
`overrides`, comes first. On OpenFreeMap Liberty at 1024×768, the gzip of the first view goes from 189, 291 and
345 KB to 120, 214 and 193 KB (−36%, −27%, −44%) in Innsbruck z10, Paris z13 and Germany z5, with 0.55%, 0.63% and
3.74% of the pixels changed at 2x. The recommendation below (S2) is the one that the owner was given.

## Today

- `renderFirstView`, `renderToSVG` and `renderToImage` draw each fill and line with `simplify: 0.6` and `minSize: 0.8`
  (`src/server/svg.ts:854`), which drops only what is smaller than a pixel. A layer changes these values with
  `map-jr:ssr` in its metadata or with `overrides`.
- The elevation style (`map-jr-styles`, `ssr()` and `ssrOf()` in `lib/style.mjs`) treats the first view as a
  placeholder, like a blurred image while the full one loads. It sets:
  - `simplify: 8, minSize: 48` for the fills of `landcover`, `landuse` and `park`, `6/24` for `water`, and `8/32` for
    `boundary`;
  - `simplify: 8, minSize: 1` for the main roads, with a filter of road classes by zoom;
  - `hidden` for casings, tunnels, rail, buildings, `fill-extrusion`, image patterns, and every label except the
    places of class `continent`, `country`, `state`, `city` and `town`;
  - a `minzoom` below which the width or the opacity of the layer draws nothing.

## Which rules need the schema

| Rule of the elevation style | Needs the schema | Why |
|---|---|---|
| `simplify` and `minSize` of fills and lines | No | They depend on the type of the layer only. The elevation style picks values by `source-layer`, but one value for each type works for any style. |
| Leave out a layer below the zoom where its width or opacity draws nothing | No | It reads the paint properties. The server already draws nothing for such a layer (see the measurements), so the library needs no new rule. |
| Hide `fill-extrusion` and image patterns | No | They depend on the type and the paint. They draw something, so hiding them changes the look; this design leaves them as they are. |
| Hide casings | Partly | A casing can be found as a line under a later line of the same source layer whose filter has a subset of its terms. Liberty shows the limit: at zoom 5 to 7, `road_motorway_casing` is the only visible motorway, because `road_motorway` has a width of 0 there. A rule must check that the upper line draws at the zoom, and it still makes the roads thinner. It is a choice of look, not a default. |
| Road classes by zoom, place classes for labels | Yes | They name the classes `motorway`, `primary`, `city` and the others of the OpenMapTiles schema. |
| Hide tunnels, rail, buildings | Yes | They are found by `source-layer`, the id or the `brunnel` and `class` values. |

Only the first two rows can be library defaults. The rest stays in styles, through `map-jr:ssr` and `overrides`.

## Measurements

Measured on 2026-12-06 with `dist/server.js` of `origin/main` at `962f14ab`. Each view is 1024×768. The style is
OpenFreeMap Liberty from `https://tiles.openfreemap.org/styles/liberty` (no `map-jr:ssr`), and the candidate defaults
are given as `overrides` for each layer by its type. The elevation style is `dist/styles/elevation.json` of
`map-jr-styles` with its own `map-jr:ssr`. Its hillshade layer is not drawn on `main` (E2434), and its 3D terrain
loads 4 elevation tiles.

The three views are Innsbruck `[11.4, 47.25]` at zoom 10, Paris `[2.35, 48.86]` at zoom 13 and Germany `[10, 51]` at
zoom 5. The bytes are those of `html` of the result. The tiles are in memory, so the time is the decoding and the
render without the network: the median of 10 rounds after 2 rounds of warm-up, with the candidates interleaved, on a
machine without a GPU (relative numbers). "Changed" is the share of pixels of the 2x screenshot (Chromium, pixelmatch
threshold 0.1) that differ from today's first view.

| Set | Fills `simplify`/`minSize` | Lines `simplify` |
|---|---|---|
| Today | 0.6 / 0.8 | 0.6 |
| Z | 0.6 / 0.8, and a layer that draws nothing at the zoom is hidden | 0.6 |
| S1 | 1 / 2 | 1 |
| S2 | 2 / 4 | 1.5 |
| S3 | 3 / 8 | 2 |
| S4 | 4 / 16 | 3 |
| Strong (reference) | 8 / 48 | 8 |

Every set from S1 on also hides what draws nothing; the line `minSize` stays 0.8 in each set.

### Bytes of `html` (KB, raw / gzip) and the saving against today (gzip)

| Set | Innsbruck z10 | Paris z13 | Germany z5 |
|---|---|---|---|
| Today | 625 / 189 | 843 / 291 | 1,250 / 345 |
| Z | 625 / 189 (0%) | 843 / 291 (0%) | 1,250 / 345 (0%) |
| S1 | 591 / 177 (6%) | 794 / 275 (6%) | 1,018 / 281 (19%) |
| S2 | 499 / 145 (23%) | 717 / 247 (15%) | 829 / 228 (34%) |
| S3 | 427 / 120 (36%) | 626 / 214 (27%) | 710 / 193 (44%) |
| S4 | 350 / 95 (50%) | 488 / 162 (44%) | 557 / 153 (56%) |
| Strong | 174 / 41 (78%) | 261 / 80 (72%) | 295 / 83 (76%) |
| Elevation style, hand-tuned | 129 / 32 | 59 / 16 | 389 / 44 |

Fills and lines on their own, with Z:

| Set | Innsbruck | Paris | Germany |
|---|---|---|---|
| Fills 2/4 only | 513 / 150 (21%) | 720 / 249 (15%) | 1,066 / 294 (15%) |
| Lines 1.5 only | 612 / 185 (2%) | 840 / 290 (0%) | 1,013 / 280 (19%) |
| Fills 3/8 only | 447 / 126 (33%) | 631 / 216 (26%) | 1,006 / 277 (20%) |
| Lines 2 only | 606 / 183 (3%) | 838 / 290 (1%) | 954 / 262 (24%) |

### Render time (ms) and changed pixels

| Set | Innsbruck | Paris | Germany |
|---|---|---|---|
| Today | 53 | 96 | 121 |
| S1 | 52, 0.34% | 93, 0.02% | 115, 2.53% |
| S2 | 50, 0.43% | 89, 0.16% | 120, 3.19% |
| S3 | 52, 0.55% | 88, 0.63% | 107, 3.74% |
| S4 | 45, 0.74% | 77, 2.29% | 98, 4.45% |
| Strong | 39, 1.78% | 74, 9.52% | 88, 6.43% |
| Elevation style | 153 | 104 | 305 |

The time changes by at most 20% from today to S4, because most of it goes to decoding the tiles. The elevation style
takes longer because it decodes the elevation tiles of its 3D terrain.

### What each step saves

- **Z** saves nothing. The server already writes no path for a line of width 0 or a layer of opacity 0 (for example
  `road_minor` at zoom 13 in Paris, whose width starts at zoom 13.5). The library needs no rule for it.
- **S1** saves 6% in the two detailed views and 19% at zoom 5, where the line simplify of 1 thins the long dashed
  `park_outline` and the motorway casing.
- **S2** adds the largest step for the fills: 23% in Innsbruck (forests and grass), 15% in Paris, 34% in Germany. In
  Paris it keeps the buildings and the small parks; the changed pixels stay under 0.5% in the two detailed views.
- **S3** adds 9 to 13 points. It drops the small buildings and small water areas of Paris at zoom 13 (0.63% of the
  pixels).
- **S4** adds 12 to 17 points, and the cost rises faster than the saving: Paris has 2.29% changed pixels: the small
  buildings disappear and leave light gaps in the blocks, and the blocks lose their corners.
- The Germany view changes about 2.5% of its pixels already at S1. Most of it is the dash pattern of `park_outline`,
  which starts at other places along the simplified line; the screenshots show no lost shape.

The saving does not flatten in bytes up to S4. The look flattens earlier: from S3 on, shapes that a user recognizes
(buildings, small lakes) disappear in the city view. The hand-tuned elevation style is 2 to 9 times smaller than S4,
and its saving comes from the rules that need the schema (classes of roads and labels, hidden layers), not from
larger `simplify` values.

## Recommendation given to the owner

**S2**: in `renderFirstView`, a fill layer gets `simplify: 2, minSize: 4` and a line layer gets `simplify: 1.5`, unless
the layer sets its own value in `map-jr:ssr` or `overrides`. `renderToSVG` and `renderToImage` keep 0.6 and 0.8, as
the hillshade keeps 1 there (#3210).

- It is the most conservative set with a saving of at least 15% in every view (15% to 34% gzip), and it changes less
  than 0.5% of the pixels of the detailed views.
- It needs no knowledge of the schema, so it suits any style.
- A first view shows the place until the map draws, which takes a second or two. A vertex 2 pixels off or a feature
  smaller than 4 pixels does not change what the user recognizes in that time.
- `renderToSVG` and `renderToImage` make images that stay on the page or in a file, and the server-vs-map suite uses
  `renderToSVG`, so their results stay at full detail.

S3 is the alternative: it saves 27% to 44% for 0.55% to 0.63% changed pixels in the detailed views.

What it costs:

- A style author who wants a detailed first view must set `simplify` and `minSize` lower in `map-jr:ssr` or in
  `overrides`, for example `{simplify: 0.6, minSize: 0.8}`. Today the first view is detailed without that.
- The first view and `renderToSVG` of the same view differ. A test that compares them must pass the same values.
- `docs/reference/server.md` (`SSROverrides`, `renderFirstView`), the guide `server-rendering.md` and the TSDoc of
  `SSROverrides` must give the default by entry.
- The size of `server.js` grows by 47 bytes after gzip (120,974 to 121,021, measured with S3 in #3411).

## Screenshots

The 2x screenshots of each set and view are in the scratchpad of the session that measured them, named
`docs-first-view-defaults-<view>-<style>-<set>.png`, for example
`/tmp/claude-0/s/927626152420/scratchpad/docs-first-view-defaults-work/shots/docs-first-view-defaults-paris-liberty-Z+S2.png`.
Crops put sets side by side in the same folder: `cmp-paris.png` and `cmp-germany.png` (today, S2, S3),
`cmp-germany-line.png` (today, lines 1.5, S2) and `cmp-paris-s4.png` (today, S4, the elevation style). They are not committed.

## Not checked

- Styles other than Liberty and the elevation style.
- A view with pitch, the globe or a high-density render.
- A phone or a GPU: the times are relative numbers of a machine without a GPU.
