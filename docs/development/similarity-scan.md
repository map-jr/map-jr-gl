# Similarity scan

The similarity scan compares the source of Map Jr. GL (`src/`) with the source of the projects that it follows, to
check that it contains no code of those projects without the notice that their license requires. Run it for each release (step 7 of "How a release is made" in
[development.md](../development.md#how-a-release-is-made)) and after a change that follows another project. Both tools run on your computer and upload nothing.

## Projects that the scan compares

| Project | Version | License | Where the source comes from |
|---|---|---|---|
| MapLibre GL JS | 6.20.0 | BSD-3-Clause | `node_modules/maplibre-gl/src` after `pnpm install` (test files removed) |
| supercluster | 8.0.1 | ISC | `npm pack supercluster@8.0.1`, file `index.js` |
| kdbush | 4.0.2 | ISC | `npm pack kdbush@4.0.2`, file `index.js` (supercluster uses it) |
| maplibre-contour | 0.1.0 | BSD-3-Clause | `npm pack maplibre-contour@0.1.0`, folder `src` and `dist/index.mjs` |
| geojson-vt | 5.0.4 | ISC | `npm pack geojson-vt@5.0.4`, folder `src` (`ACKNOWLEDGEMENTS.md` names it) |

earcut is not compared, because the built files contain it as a library with its notice in `THIRD-PARTY-LICENSES.md`.
`@mapbox/point-geometry` is not compared, because only the names and results of some methods follow it.

## How to run it

Copy the trees into one empty folder outside the repository, so that the paths in the results are short:

```sh
mkdir scan && cd scan
cp -r ../map-jr-gl/src ours
cp -r ../map-jr-gl/node_modules/maplibre-gl/src ml && find ml -name '*.test.ts' -delete
mkdir oth && for p in supercluster@8.0.1 kdbush@4.0.2 maplibre-contour@0.1.0 geojson-vt@5.0.4; do npm pack -q $p; done
# unpack each .tgz and copy the files named in the table above into oth/
```

Then run the two tools:

1. **jscpd** finds blocks with the same tokens. Raise its limits, because by default it skips files longer than 1000
   lines, and the largest files of `src/` are longer:

   ```sh
   npx jscpd@4 --min-tokens 25 --min-lines 3 --max-lines 100000 --max-size 10mb --mode weak \
     --format typescript,javascript,css,glsl --ignore '**/*.d.ts' --reporters json --output out ours ml oth
   ```

   Keep only the clones that have one side in `ours/` and the other side in `ml/` or `oth/`.

2. **`scripts/similarity-scan.mjs`** finds runs of tokens that are the same when every name is replaced by one
   token. It finds a copy whose variables were renamed, which jscpd does not find. A run is reported from 40
   tokens (`--k`), which is about two or three lines.

   ```sh
   node ../map-jr-gl/scripts/similarity-scan.mjs ours ml oth --top=25
   ```

Read each reported block next to its source. Decide for each one whether it is a method that `ACKNOWLEDGEMENTS.md`
names, a copy that needs its license text in `THIRD-PARTY-LICENSES.md` (see "Code and methods from other projects" in
`CLAUDE.md`), or unrelated code that looks the same because the API or the task is the same.

The versions of the other projects are the ones that `ACKNOWLEDGEMENTS.md` follows, which does not state a version for
them. The table has the version that the last scan used, and the scan for a release takes the latest version of each
project and changes the table. The version of MapLibre GL JS is the one in `package.json` (`maplibre-gl`), which is the
version that `test/conformance` and the docs compare with. When a project of `ACKNOWLEDGEMENTS.md` is not in the table,
add it.

## Result of 2026-12-03

The scan ran on `main` at the commit `b6b35416`, with 29,387 lines of TypeScript in `src/` and 77,613 lines in the
source of MapLibre GL JS 6.20.0 (test files and `.d.ts` files left out). The other projects were supercluster 8.0.1,
kdbush 4.0.2, maplibre-contour 0.1.0 and geojson-vt 5.0.4.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects, and 6 of them have 50 tokens or more.
  All 12 are declarations of types and options that follow the API of MapLibre GL JS (`src/compat-types.ts`,
  `src/tile-mesh.ts`, `src/compat-map.ts:25-28`, the class `AJAXError` with the same constructor and message), the
  `createTileMesh` options that `ACKNOWLEDGEMENTS.md` names, or the `gl.texParameteri` calls of
  `src/gl.ts:848-853`. The longest has 94 tokens (`compat-types.ts:358-375`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 89 runs of at least 40 tokens. The longest run has 157 tokens. The largest
  runs are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 157, 60, 57 | `src/text.ts:82-83`, `:114` | MapLibre `util/unicode_properties.g.ts` | Copied and acknowledged: the code point ranges of upright and neutral characters. The notice is in `THIRD-PARTY-LICENSES.md`. |
| 121 | `src/index.ts:3` | MapLibre `index.ts:283-323` | Unrelated: a list of exported names. |
| 95 | `src/geojson.ts:207-213` | geojson-vt `src/simplify.js:59-77` | Found: see below. |
| 80 | `src/gl.ts:847-852` | MapLibre `webgl/draw/draw_heatmap.ts:214-219` | Unrelated: the same WebGL calls to set up a texture. |
| 71, 64, 64 | `src/mistakes.ts:126`, `src/element.ts:25`, `src/map-events.ts:9` | MapLibre `util/dom.ts:10-14` | Unrelated: the same DOM calls. |
| 69 | `src/vue.ts:527-529` | MapLibre `style/style.ts:1569-1580` | Unrelated: a list of property names. |
| 67 | `src/engine.ts:241-244` | MapLibre `ui/camera.ts:1588-1591` | Method, acknowledged: the formula of `flyTo` by van Wijk and Nuij, with names changed. |
| 58, 56, 53, 51, 50, 48 | `src/compat-types.ts`, `src/geo.ts:79-85`, `src/vue.ts:466`, `src/host.ts:20`, `src/engine.ts`, `src/map.ts`, `src/tile.ts` | MapLibre `style/style_image.ts`, `geo/world_types.ts`, `ui/map.ts`, `data/bucket/symbol_bucket.ts` | Unrelated: declarations of types, options and fields with the same names as the API. |
| 57 | `src/lnglat.ts:14-16` | MapLibre `geo/lng_lat.ts:136-139` | Unrelated: the spherical law of cosines with the mean radius of the Earth. |
| 52, 52 | `src/globe.ts:193-194`, `src/globe.ts:277-278` | MapLibre `camera/vertical_perspective_camera_solver.ts:255-256`, `camera/vertical_perspective_camera_motions.ts:90-95` | Found: see below. |

Found by this run, not fixed here (each has an issue or goes to the owner):

- `src/geojson.ts:207-213` (`segDist`) has the same statements in the same order as `getSqSegDist` in
  `src/simplify.js:59-77` of geojson-vt 5.0.4 (ISC), with other names and without the blank lines. The formula is the
  usual distance from a point to a segment, but `ACKNOWLEDGEMENTS.md` says that the code of this library is new and
  names geojson-vt only as a method.
- `src/globe.ts:193-194` has the same expressions as `targetAtHandover` and `slopeAtHandover` in
  `vertical_perspective_camera_solver.ts:255-256` of MapLibre GL JS 6.20.0 (BSD-3-Clause), with other names.
  `src/globe.ts:277-278` has the same test and the same expression of `t` as `vertical_perspective_camera_motions.ts:90-95`.
  `ACKNOWLEDGEMENTS.md` names `vertical_perspective_camera_helper` and other files of the globe, but not these two files.

No other block is a copy. `README.md` states what this run found.

## Result of 2026-11-14

The scan ran on `main` at the time of this document, with 13,411 lines in `src/` and 80,899 lines in the source of
MapLibre GL JS.

- **jscpd** found no clone between `src/` and the other projects at 50 tokens. At 25 tokens it found 2 overlapping
  clones of 4 lines (`src/gl.ts:486-491`, `draw_layer_opacity.ts:49-54` of MapLibre GL JS). They are the four
  `gl.texParameteri` calls that every WebGL program writes to set up a texture.
- **`scripts/similarity-scan.mjs`** found 36 runs of at least 40 tokens. The longest run has 80 tokens, about six
  lines. The largest runs are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 80 | `src/gl.ts:485-490` | MapLibre `webgl/draw/draw_heatmap.ts:213-218` | Unrelated: the same WebGL calls to set up a texture. |
| 76 | `src/index.ts:3` | MapLibre `index.ts:282-307` | Unrelated: a list of exported names. |
| 67 | `src/engine.ts:149-152` | MapLibre `ui/camera.ts:1453-1456` | Method, acknowledged: the formula of `flyTo` by van Wijk and Nuij. The code is written new (other names, one function for both cases). |
| 64 | `src/vue.ts:148-150` | MapLibre `util/dom.ts:11-13` | Unrelated: the same DOM calls with other names. |
| 57 | `src/lnglat.ts:14-16` | MapLibre `geo/lng_lat.ts:136-139` | Unrelated: `distanceTo` uses the spherical law of cosines, a public formula, with the mean radius of the Earth (6371008.8 m). |
| 57 | `src/vue.ts:10-15` | MapLibre `webgl/context.ts:9-15` | Unrelated: a list of imported names. |
| 53 | `src/vue.ts:320-321` | MapLibre `render/image_manager.ts:320-329` | Unrelated: a chain of short conditions. |
| 50 | `src/gl.ts:1298-1300` | MapLibre `webgl/draw/draw_layer_opacity.ts:52-54` | Unrelated: the same WebGL calls to set up a texture. |
| 45 | `src/overlays.ts:196-198` | maplibre-contour `src/types.ts:31-59` | Unrelated: type declarations of option objects. The form of `thresholds` is acknowledged. |
| 43 | `src/map.ts:1755-1758` | MapLibre `util/image.ts:160-163` | Unrelated: a loop that premultiplies alpha, with a different formula. |

No block is a copy of code. No change to `ACKNOWLEDGEMENTS.md` or `THIRD-PARTY-LICENSES.md` was needed. The CSS that
the compat entry copies from `maplibre-gl.css` (the rule for pseudo fullscreen and the hint of
`cooperativeGestures`) is acknowledged, and its license text is in `THIRD-PARTY-LICENSES.md`. The scan compares code
and does not prove the absence of a copy that was rewritten line by line.
