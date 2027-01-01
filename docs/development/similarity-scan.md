# Similarity scan

The similarity scan compares the source of Map Jr. GL (`src/`) with the source of the projects that it follows, to
check that it contains no code of those projects without the notice that their license requires. Run it for each release (step 7 of "How a release is made" in
[development.md](../development.md#how-a-release-is-made)) and after a change that follows another project. Both tools run on your computer and upload nothing.

## Projects that the scan compares

| Project | Version | License | Where the source comes from |
|---|---|---|---|
| MapLibre GL JS | 6.23.1 | BSD-3-Clause | `node_modules/maplibre-gl/src` after `pnpm install` (test files removed) |
| supercluster | 9.1.0 | ISC | `npm pack supercluster@9.1.0`, file `index.js` |
| kdbush | 4.1.0 | ISC | `npm pack kdbush@4.1.0`, file `index.js` (supercluster uses it) |
| maplibre-contour | 0.2.0 | BSD-3-Clause | `npm pack maplibre-contour@0.2.0`, folder `src` (test files removed) and `dist/index.mjs` |
| geojson-vt | 5.0.4 | ISC | `npm pack geojson-vt@5.0.4`, folder `src` (`ACKNOWLEDGEMENTS.md` names it) |
| polylabel | 2.1.0 | ISC | `npm pack polylabel@2.1.0`, file `polylabel.js` |
| tinyqueue | 3.0.0 | ISC | `npm pack tinyqueue@3.0.0`, file `index.js` |
| MapLibre style specification | 27.7.0 | ISC | `src` of `@maplibre/maplibre-gl-style-spec` in `node_modules` (test files removed), and `dist/index.d.ts` renamed to `.ts` for the types |
| Draft maplibre/maplibre-gl-js#9213 (roof shapes) | head `d983107d` | BSD-3-Clause | The files `src/**/*.ts` and `*.glsl` that the pull request adds or changes, without tests and benchmarks, from `gh api repos/etnav/maplibre-gl-js/contents/<file>?ref=<head>` |

earcut is not compared, because the built files contain it as a library with its notice in `THIRD-PARTY-LICENSES.md`.
`@mapbox/point-geometry` is not compared, because only the names and results of some methods follow it.

## How to run it

Copy the trees into one empty folder outside the repository, so that the paths in the results are short:

```sh
mkdir scan && cd scan
cp -r ../map-jr-gl/src ours
cp -r ../map-jr-gl/node_modules/maplibre-gl/src ml && find ml -name '*.test.ts' -delete
mkdir oth && for p in supercluster@9.1.0 kdbush@4.1.0 maplibre-contour@0.2.0 geojson-vt@5.0.4 polylabel@2.1.0 tinyqueue@3.0.0; do npm pack -q $p; done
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

## Result of 2026-12-31

The scan ran for the release 0.18.5 on the source of `main` at the commit `28d2289a` with #6020, #6021, #6022, #6026 and
#6027 merged into it, with 50,706 lines of TypeScript in `src/` and 78,913 lines in the source of MapLibre GL JS 6.23.1
(test files and `.d.ts` files left out). The other projects are those of 2026-12-30, each still at the latest version, so
the table does not change. The draft maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan
could not read that repository on GitHub. The same scan of `v0.18.4` was compared with this one.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are those of `v0.18.4` with the same
  lengths. The longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 186 runs of at least 40 tokens, and 187 for `v0.18.4`. The longest has 157
  tokens (`NEUTRAL`, `src/labels/vertical.ts:7`, acknowledged). One run has another length: a list of imports (42 tokens,
  `src/server.ts:11-14`). It is not copied code.
- **The globe camera:** `fit` and `turnTo` of `src/geo/globe.ts`, which #5992 and #5976 wrote again, have no run of 40
  tokens. They were also read next to `cameraForBoxAndBearing` and `getCameraForLocationAtPoint` of MapLibre GL JS 6.23,
  and they are close translations of these two. `ACKNOWLEDGEMENTS.md` and `THIRD-PARTY-LICENSES.md` name both.
- **Shaders:** the text of the shaders in strings of `src/` has the same 12 runs of at least 30 tokens with the shaders of
  MapLibre GL JS as in `v0.18.4`. The longest has 94 tokens (`hillshade_prepare`). The script that takes the shaders out
  of the strings was written again for this scan, so the number differs from the 13 of 2026-12-30.

No block is a copy of code without its notice.

## Result of 2026-12-30

The scan ran for the release 0.18.4 on the source of `main` at the commit `3c9146f1`, with 50,368 lines of TypeScript in
`src/` and 78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left out). The other
projects are those of 2026-12-29, each still at the latest version, so the table does not change. The draft
maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository on
GitHub. The same scan of `v0.18.3` was compared with this one.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are those of `v0.18.3` with the same
  lengths. The longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 187 runs of at least 40 tokens, and 186 for `v0.18.3`. The longest has 157
  tokens (`NEUTRAL`, `src/labels/vertical.ts:7`, acknowledged). Five runs are new or have another length: the fields of
  an object (44 tokens, `src/labels/placement.ts:1805`, and 42, `src/labels/label-shape.ts:22-23`), the parameters of a
  function (42, `src/tiles/contour.ts:144-145`, and 40, `src/labels/placement.ts:397-416`) and the fields of a type (41,
  `src/tiles/tile.ts:164-175`). None is copied code.
- **Shaders:** the text of the shaders in strings of `src/` has the same 13 runs of at least 30 tokens with the shaders of
  MapLibre GL JS as in `v0.18.3`. The longest has 94 tokens (`hillshade_prepare`). The script that takes the shaders out
  of the strings was written again for this scan, so the number differs from the 14 of 2026-12-29.

No block is a copy of code without its notice.

## Result of 2026-12-29

The scan ran for the release 0.18.3 on the source of `main` at the commit `f8a48420`, with 49,741 lines of TypeScript in
`src/` and 78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left out). The other
projects are those of 2026-12-28, each still at the latest version, so the table does not change. The draft
maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository on
GitHub. The same scan of `v0.18.2` was compared with this one.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are those of `v0.18.2` with the same
  lengths. The longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 185 runs of at least 40 tokens, and 184 for `v0.18.2`. The longest has 157
  tokens (`NEUTRAL`, `src/labels/vertical.ts:7`, acknowledged). Three runs are new or have another length: the fields of
  an object (52 tokens, `src/labels/placement.ts:1643`), the smallest and the largest of two values (45,
  `src/geo/globe.ts:151-152`) and a row of calls (44, `src/page/map.ts:3059-3063`). None is copied code.
- **Shaders:** the text of the shaders in strings of `src/` has the same 14 runs of at least 30 tokens with the shaders of
  MapLibre GL JS as in `v0.18.2`. The longest has 94 tokens (`hillshade_prepare`). The script that takes the shaders out
  of the strings was written again for this scan, so the number differs from the 18 of 2026-12-28.

No block is a copy of code without its notice.

## Result of 2026-12-28

The scan ran for the release 0.18.2 on the source of `main` at the commit `5a97e7e6`, with 49,291 lines of
TypeScript in `src/` and 78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left out). The other projects are those of 2026-12-27, each still at the latest version, so the table does not
change. The draft maplibre/maplibre-gl-js#9213 was not compared. The same scan of `v0.18.1` was compared with this one.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are those of `v0.18.1` with the same
  lengths. The longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 184 runs of at least 40 tokens with all the projects of the table in one run,
  and 182 for `v0.18.1` with the same command. The longest has 157 tokens (`NEUTRAL`, `src/labels/vertical.ts:7`,
  acknowledged). The runs that `v0.18.1` does not have are of 40 to 52 tokens. They are lists of imports, a list of names
  (`GLOBE_PROGRAMS`), a type of options, two nested loops and the fields of an object. None is copied code.
- **Shaders:** the text of the shaders in strings of `src/` has the same 18 runs of at least 30 tokens with the shaders of
  MapLibre GL JS as in `v0.18.1`, some of them in another file. The script that takes the shaders out of the strings was
  written again for this scan, so the number differs from the 12 of 2026-12-27.

No block is a copy of code without its notice.

## Result of 2026-12-27

The scan ran for the release 0.18.1 on `main` at the commit `1d7511d2`, with 48,687 lines of TypeScript in `src/` and
78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left out). The other projects are
those of 2026-12-26, each still at the latest version, so the table does not change. The draft
maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository on
GitHub. The same scan of `v0.18.0` was compared with this one.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are the clones of 2026-12-26 at
  their new lines. The longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 144 runs of at least 40 tokens. The longest run has 157 tokens (`NEUTRAL`,
  `src/labels/vertical.ts:7`, acknowledged). They are the runs of `v0.18.0` with the same lengths, some of them at new
  lines, and the decisions of 2026-12-26 hold.
- **polylabel, tinyqueue and the MapLibre style specification:** the runs are those of `v0.18.0`. `pole` of
  `src/tiles/tile.ts`, which #5601 changed, still has no run of 25 tokens with polylabel or tinyqueue.
- **Shaders:** the text of the shaders in strings of `src/` has the same 12 runs of at least 30 tokens with the shaders of
  MapLibre GL JS as in `v0.18.0`. #5589 changed the line program, and its new code has no run.

No block is a copy of code without its notice.

## Result of 2026-12-26

The scan ran for the release 0.18.0 on `main` at the commit `d1c76359`, with 48,564
lines of TypeScript in `src/` and 78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left
out). The other projects were supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0 and geojson-vt 5.0.4, each the
latest version. New in the table are polylabel 2.1.0, tinyqueue 3.0.0 and the MapLibre style specification 27.7.0. The
draft maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository
on GitHub.

- **jscpd** (25 tokens) found 12 clones between `src/` and MapLibre GL JS and the first four other projects. They are
  declarations of types and options, `AJAXError`, the constructor of `LngLat` and the WebGL calls of a texture. The
  longest has 94 tokens (`compat-types.ts:510-527`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 144 runs of at least 40 tokens against the same projects. The longest run has
  157 tokens (`NEUTRAL`, `src/labels/vertical.ts:7`, acknowledged). `IDEO_BREAK` now has a run of 83 tokens, because its
  table is shorter. The same scan of `v0.17.0` was compared with this one, and the runs that are new or have another
  length are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 83, 46, 43 | `src/labels/text.ts:190`, `:230-231` | MapLibre `util/unicode_properties.g.ts` | `IDEO_BREAK` is acknowledged. The other two are the bidirectional classes from the Unicode data, also acknowledged. |
| 45 | `src/compat/custom-layers.ts:145-147` (`tileRelative`) | MapLibre `camera/vertical_perspective_camera_math.ts:95-98` | Close translation of `getTileRelativeMatrix`. `ACKNOWLEDGEMENTS.md` names it, and the notice is in `THIRD-PARTY-LICENSES.md`. |
| 45 | `src/compat/compat-map.ts:1421-1428` | MapLibre `ui/camera.ts:749-756` | Unrelated: the signatures of `fitBounds` and `fitScreenCoordinates`, which the API defines. |
| 45, 45, 44 | `src/geo/tile-cover.ts:64-66`, `:120-121`, `src/tiles/round-corners.ts:87-89` | MapLibre `render/subdivision.ts`, `util/util.ts:336-345` | Unrelated: the bounding box of points. The code moved to these files. |
| 42 | `src/page/map.ts:3143` | MapLibre `symbol/grid_index.ts:111-115` | Unrelated: a list of calls that remove an image from several maps, and one that adds numbers to a list. |
| 41 | `src/labels/text.ts:149-157` | MapLibre `symbol/arabic_shaping.ts:12-23` | Unrelated: constants with a range of characters. |
| 40 to 148 | `src/index.ts`, `src/page/map.ts`, `src/engine/engine.ts`, `src/compat/compat-types.ts` and other files | MapLibre `index.ts`, `ui/map.ts`, imports and declarations | Unrelated: lists of names, imports, object literals and declarations of fields. |

- **polylabel and tinyqueue:** no run of 25 tokens in `pole` of `src/tiles/tile.ts`. The function was also read next to
  both and to `find_pole_of_inaccessibility.ts` of MapLibre GL JS. It follows their method with code of its own, and
  `ACKNOWLEDGEMENTS.md` names them.
- **The MapLibre style specification:** four runs of at least 60 tokens, in `src/style/expr.ts` and
  `src/style/within.ts`, the same as in `v0.17.0` and with their notice. `src/style/style-types.ts` is new. A script
  writes it from the data of the specification, so its names and its allowed values are those of the specification, and it
  has runs of up to 124 tokens with the declared types. The license text of the specification is in
  `THIRD-PARTY-LICENSES.md`, and `ACKNOWLEDGEMENTS.md` names the file.
- **Shaders:** the text of the shaders in strings of `src/` was compared with the shaders of MapLibre GL JS at 30 tokens,
  for `v0.17.0` and for this commit. The new runs are three in the program of the slopes and of `color-relief` (39, 30 and
  a run of 82 tokens that is now 94), which follow the acknowledged method of `hillshade_prepare` and `color_relief`.

## Result of 2026-12-25

The scan ran for the release 0.17.0 on `main` at the commit `8f1cdbf9`, with 44,696 lines of TypeScript in `src/` and
78,913 lines in the source of MapLibre GL JS 6.23.1 (test files and `.d.ts` files left out). The other projects were
supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0 and geojson-vt 5.0.4, each the latest version. The draft
maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository
on GitHub.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are the clones of 2026-12-21 at
  their new lines. The longest has 94 tokens (`compat-types.ts:398-415`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 137 runs of at least 40 tokens. The longest run has 212 tokens (`IDEO_BREAK`,
  `src/labels/text.ts:182`, copied and acknowledged). The decisions of 2026-12-21 hold. The runs on lines that changed
  since `v0.16.0` are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 44 | `src/engine/gl.ts:2010` (`u_spin`) | MapLibre `webgl/program/raster_program.ts:91-93` (`spinWeights`) | Close translation, with the factors of the saturation and the contrast beside it. The formula was in 0.16.0 too. Notice added in #5288. |
| 45, 42 | `src/engine/animate.ts:558`, `src/tiles/query.ts:521` | MapLibre `render/subdivision.ts:130-134`, `util/util.ts:336-342` | Unrelated: the bounding box of points. |
| 43 | `src/engine/gl.ts:1362-1364` | MapLibre `webgl/context.ts:263-266` | Unrelated: the same WebGL calls to set up a texture. |
| 58, 52, 44, 43, 41, 40, 40 | `src/page/map.ts:5-7`, `:12-16`, `src/page/host.ts:20-23`, `src/engine/engine-query.ts:15-16`, `src/labels/placement.ts:4-8`, `src/engine/engine.ts:9-10`, `src/server.ts:23-27` | MapLibre imports | Unrelated: lists of imported names. |
| 58, 50, 50, 43, 43, 42, 41 | `src/compat/compat-types.ts:73-93`, `src/engine/engine.ts:241`, `src/tiles/tile.ts:75-95`, `src/page/map.ts:56-79`, `src/server.ts:77-108`, `src/page/host.ts:515-550`, `:390-419` | MapLibre `ui/map.ts`, `ui/handler_manager.ts` | Unrelated: declarations of options and fields. |
| 52, 46, 43, 40 | `src/engine/gl.ts:870`, `src/server.ts:457-458`, `src/engine/engine.ts:3193`, `src/page/mistakes.ts:176-178` | MapLibre `util/dom.ts`, `camera/project_camera.ts:72-79` | Unrelated: lists of names in strings, and an object literal. |

The two tools do not compare the text of a shader inside a string of `src/`. The ambient light and the ambient occlusion
of the extrusion program (#5280, #5287) were read next to `fill_extrusion.vertex.glsl` and
`fill_extrusion.fragment.glsl` of MapLibre GL JS 6.23.1. They follow the method, with the same formulas in code of their
own, and `ACKNOWLEDGEMENTS.md` names both.

With the notice of #5288, no block is a copy of code without its notice.

## Result of 2026-12-21

The scan ran for the release 0.16.0 on `main` at the commit `eee660ce`, with 43,159 lines of TypeScript in `src/` and
78,040 lines in the source of MapLibre GL JS 6.21.0 (test files and `.d.ts` files left out). The other projects were
supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0 and geojson-vt 5.0.4. Each is still the latest version, and
`package.json` still names MapLibre GL JS 6.21.0 (npm has 6.23.0), so the table does not change. The draft
maplibre/maplibre-gl-js#9213 was not compared, because the session that ran the scan could not read that repository
on GitHub. The code that follows it (`src/tiles/roof-shapes.ts`, `layersOf` in `src/tiles/tiles.ts` and the roofs of
the extrusion program in `src/engine/gl.ts`) has not changed since `v0.15.0`, except the uniforms of the patterns of
that program (#4916).

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. They are the clones of 2026-12-16 at
  their new lines (declarations of types and options of the compat entry, `AJAXError`, the `createTileMesh` options,
  the constructor of `LngLat`, and the `gl.texParameteri` calls of `src/engine/gl.ts:1097-1100`), and the types of
  custom layers in `src/compat/compat-types.ts:158-184` now include `renderTerrainHeightMap` (#4246). The longest has 94
  tokens (`compat-types.ts:396-413`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 138 runs of at least 40 tokens. The longest run has 212 tokens (`IDEO_BREAK`,
  `src/labels/text.ts:177`, copied and acknowledged). The runs of 2026-12-16 are at their new lines, and the decisions
  of that table hold. The runs on lines that changed since `v0.15.0` are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 42 | `src/compat/custom-layers.ts:233` (`renderTerrainHeightMap`, #4246) | MapLibre `webgl/draw/draw_terrain.ts:86-89` (`drawTerrainHeightMap`) | Method: the place of a ground tile in `bounds`, the formula that the API defines. #4246 says that the function follows `drawTerrainHeightMap` of MapLibre GL JS 6.21. Notice added in #5005: the entry for custom layers in `ACKNOWLEDGEMENTS.md` names that function. |
| 142, 59, 58, 52, 50, 48, 44, 41, 40 | `src/index.ts:3`, `src/maplibre-compat.ts:447-451`, `src/tile-query.ts:8-15`, `src/page/host.ts:20-23`, `src/engine/engine.ts:236`, `:9-10`, `src/vue.ts:11-17`, `src/server.ts:11-13`, `src/tiles/query.ts:1-8` | MapLibre `index.ts`, imports and type declarations | Unrelated: lists of exported and imported names, and the declaration of a type. |
| 71, 64, 42, 40 | `src/page/mistakes.ts:174-177`, `src/element.ts:26-27`, `src/engine/gl.ts:823` | MapLibre `util/dom.ts:10-17` | Unrelated: lists of names in strings, and the same DOM calls. |
| 68, 54, 49, 43, 42 | `src/labels/label-shape.ts:14-17`, `src/vue.ts:532-534` | MapLibre `style/style.ts:1588-1599`, `render/image_manager.ts:320-328`, `camera/project_camera.ts:73-79` | Unrelated: object literals that copy fields by name, and lists of property names. |

No block is a copy of code without its notice.

## Result of 2026-12-16

The scan ran for the release 0.15.0 on `main` at the commit `c9a8c793`, with 41,593 lines of TypeScript in `src/` and
78,040 lines in the source of MapLibre GL JS 6.21.0 (test files and `.d.ts` files left out). The other projects were
supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0 and geojson-vt 5.0.4. Each is still the latest version, and
`package.json` still names MapLibre GL JS 6.21.0 (npm has 6.22.0), so the table does not change. The draft
maplibre/maplibre-gl-js#9213 was not compared this time, because the session that ran the scan could not read the list
of its files from GitHub. The code that follows it (`src/tiles/roof-shapes.ts`, `layersOf` in `src/tiles/tiles.ts`
and the roofs of the extrusion program in `src/engine/gl.ts`) has not changed since `v0.14.0`.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects. All are clones of 2026-12-13 at their
  new lines (declarations of types and options of the compat entry, `AJAXError`, the `createTileMesh` options, the
  constructor of `LngLat`, and the `gl.texParameteri` calls of `src/engine/gl.ts:1001-1004`). The longest has 94
  tokens (`compat-types.ts:389-406`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 136 runs of at least 40 tokens. The longest run has 212 tokens
  (`IDEO_BREAK`, `src/labels/text.ts:166`, copied and acknowledged). The runs of 2026-12-13 are at their new lines, and
  the decisions of that table hold. The runs on lines that changed since `v0.14.0` are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 68, 42 (×5) | `src/labels/label-shape.ts:14-22` (`labelShape`, #4546) | MapLibre `style/style.ts:1588-1599`, `camera/project_camera.ts:73-79` | Unrelated: an object literal that copies the fields of a label by name. |
| 53, 47, 43, 41 | `src/tiles/tile.ts:1649`, `:234`, `src/engine/engine.ts:3004`, `src/engine/animate.ts:29`, `:401` | MapLibre `render/image_manager.ts`, `ui/map.ts`, `camera/project_camera.ts`, `data/dem_data.ts`, `source/source.ts` | Unrelated: object literals and declarations of fields. |
| 51 | `src/tiles/tile.ts:809-811` (`equal`, #4575) | MapLibre `util/util.ts:533-535` (`deepEqual`) | Unrelated: the usual loop that compares two arrays entry by entry. The rest of the function differs (prototypes, `Object.hasOwn`, NaN). |
| 46, 45, 45 | `src/engine/animate.ts:542`, `:792`, `src/geo/geo.ts:772-773` | MapLibre `render/subdivision.ts:129-134` | Unrelated: the bounding box of points with `Math.min` and `Math.max`. |
| 50 | `src/engine/gl.ts:999-1002` | MapLibre `data/bucket/symbol_bucket.ts:150-153` | Unrelated: the same WebGL calls to set up a texture. |
| 48, 46, 41 | `src/labels/placement.ts:1378`, `:1015-1021`, `:112-126` | maplibre-contour `index.mjs:2221-2229`, MapLibre `webgl/draw/draw_line.ts:114-126`, `camera/camera_motions.ts:34-43` | Unrelated: a chain of assignments, a function signature and declarations of fields. |
| 121, 64, 44, 48, 48, 41, 40, 40 | `src/index.ts:3`, `src/server.ts:11-13`, `:452-459`, `src/vue.ts:11-17`, `src/style/resolve.ts:249`, `src/style/style.ts:261-290`, `src/compat/compat-map.ts:18-19`, `src/engine/engine.ts:9-10` | MapLibre `index.ts`, `util/dom.ts`, imports and type declarations | Unrelated: lists of exported and imported names, DOM calls and declarations, as in the earlier scans. |

No block is a copy without its notice. No change to `ACKNOWLEDGEMENTS.md` or `THIRD-PARTY-LICENSES.md` is needed.

## Result of 2026-12-13

The scan ran for the release 0.14.0 on `main` at the commit `4f8cd3dc`, with 40,275 lines of TypeScript in `src/` and
78,040 lines in the source of MapLibre GL JS 6.21.0 (test files and `.d.ts` files left out). The other projects were
supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0, geojson-vt 5.0.4 and the draft maplibre/maplibre-gl-js#9213 at
its head `d983107d` (9,117 lines). Each is still the latest version, so the table does not change.

- **jscpd** (25 tokens) found 13 clones between `src/` and the other projects. Twelve are the clones of 2026-12-08 at
  their new lines (declarations of types and options of the compat entry, `AJAXError`, the `createTileMesh` options,
  the `gl.texParameteri` calls of `src/engine/gl.ts:960-965`, and the types of the draft). The new one has 62 tokens:
  the constructor of `LngLat` (`src/geo/lnglat.ts:9-16`), whose checks follow the API of MapLibre GL JS with messages of
  its own. The longest has 94 tokens (`compat-types.ts:380-397`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 129 runs of at least 40 tokens. The longest run has 212 tokens. The runs of
  2026-12-08 are at their new lines, and the decisions of that table hold. The new runs are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 212, 81 | `src/labels/text.ts:141` (`IDEO_BREAK`) | MapLibre `util/unicode_properties.g.ts:31` | Copied and acknowledged since the scan of 2026-12-08. |
| 57 | `src/labels/text.ts:142` (`WORDLESS`) | MapLibre `util/unicode_properties.g.ts:8` | Unrelated: a list of whole Unicode blocks, which matches only in its form. |
| 50 | `src/engine/engine.ts:228` | MapLibre `ui/map.ts:233-290` | Unrelated: the declaration of a type. |
| 44 | `src/compat/lnglat-extras.ts:24-26` (`fromLngLat`) | MapLibre `geo/lng_lat_bounds.ts:385-389` | Close translation, with `intersects` and `adjustAntiMeridian` of the same file (#4289). Acknowledged by #4489. |
| 41 | `src/geo/engine-transform.ts:61-62` (`farZ`) | MapLibre `camera/mercator_camera_math.ts:213-217` (`calculateNearFarZ`) | Close translation of the far plane, already in 0.13.0 at `src/geo/geo.ts:672`. Acknowledged by #4489. |
| 45, 44, 41 | `src/tile-query.ts:7-22`, `src/engine/animate.ts:14-18`, `:29`, `:333` | MapLibre imports and type declarations | Unrelated: lists of imports and fields. |

`CURSIVE` moved from `src/tiles/tile.ts` to `src/labels/symbol-src.ts` (#4460), and #4489 moves its path in
`ACKNOWLEDGEMENTS.md` and `THIRD-PARTY-LICENSES.md`. The run no longer finds it, because the new file writes the
characters of the ranges in place of `\u` escapes. No other block is a copy.

## Result of 2026-12-08

The scan ran for the release 0.13.0 on `main` at the commit `5f303361` (the release branch does not change `src/`),
with 36,061 lines of TypeScript in `src/` and 78,040 lines in the source of MapLibre GL JS 6.21.0 (test files and
`.d.ts` files left out). The other projects were supercluster 9.1.0, kdbush 4.1.0, maplibre-contour 0.2.0,
geojson-vt 5.0.4 and the draft maplibre/maplibre-gl-js#9213 at its head `d983107d` (9,117 lines), which the roof
shapes follow.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects, and 6 of them have 50 tokens or more.
  Eleven are the clones of 2026-12-03 at their new lines (declarations of types and options of the compat entry,
  `AJAXError`, the `createTileMesh` options, and the `gl.texParameteri` calls of `src/engine/gl.ts:888-893`). The new
  one has 42 tokens: the types `TransformStyleFunction` and `StyleOptions` (`src/compat/compat-types.ts:391-396`)
  against `style.ts` of the draft, which declares the same types of the API. The longest has 94 tokens
  (`compat-types.ts:358-375`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 117 runs of at least 40 tokens. The longest run has 212 tokens. The largest
  runs, and each new run since 2026-12-03, are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 212 | `src/labels/text.ts:113` (`IDEO_BREAK`) | MapLibre `util/unicode_properties.g.ts:31` (`codePointAllowsIdeographicBreaking`) | Copied: the regular expression is the same, range by range (#3083, #3095). Neither `ACKNOWLEDGEMENTS.md` nor `THIRD-PARTY-LICENSES.md` names it. Waits for the owner. |
| 157, 60, 57 | `src/labels/vertical.ts:6` (`NEUTRAL`), `src/labels/text.ts:102` (`UPRIGHT`), `:114` | MapLibre `util/unicode_properties.g.ts` | Copied and acknowledged: the code point ranges of upright and neutral characters. The notice is in `THIRD-PARTY-LICENSES.md`, which names `src/labels/text.ts`; `NEUTRAL` has moved to `src/labels/vertical.ts`. |
| 146 | `src/tiles/tile.ts:3` (`CURSIVE`) | MapLibre `util/unicode_properties.g.ts:8` (`codePointIsInCursiveScript`) | Copied: the regular expression is the same, range by range (#3040). Neither `ACKNOWLEDGEMENTS.md` nor `THIRD-PARTY-LICENSES.md` names it. Waits for the owner. |
| 121 | `src/index.ts:3` | MapLibre `index.ts:283-323` | Unrelated: a list of exported names. |
| 95 | `src/tiles/geojson.ts:211-217` | geojson-vt `src/simplify.js:59-77` | Copied and acknowledged (#2971): the distance from a point to a segment. |
| 80 | `src/engine/gl.ts:887-892` | MapLibre `webgl/draw/draw_heatmap.ts:214-219` | Unrelated: the same WebGL calls to set up a texture. |
| 71, 64, 64, 64, 64 | `src/page/mistakes.ts:155`, `src/element.ts:25`, `src/labels/label-shape.ts:4`, `src/page/map-events.ts:9`, `src/server.ts:419` | MapLibre `util/dom.ts:10-14` | Unrelated: the same DOM calls. |
| 69, 67, 48 | `src/vue.ts:557-559`, `src/nuxt-image.ts:156-157`, `src/page/map.ts:913` | MapLibre `style/style.ts:1588-1599` | Unrelated: lists of property names. |
| 67 | `src/engine/engine.ts:261-264` | MapLibre `ui/camera.ts:1589-1592` | Method, acknowledged: the formula of `flyTo` by van Wijk and Nuij, with names changed. |
| 59 | `src/maplibre-compat.ts:296-301` | MapLibre `data/array_types.g.ts:735` | Unrelated: a list of exported names. |
| 58, 56, 53, 51, 50, 49, 48, 47 | `src/compat/compat-types.ts`, `src/geo/geo.ts:97-103`, `src/vue.ts:489`, `src/page/host.ts:20`, `src/engine/engine.ts`, `src/page/map.ts`, `src/tiles/tile.ts`, `src/compat/compat-map.ts:950`, `src/style/resolve.ts:241` | MapLibre `style/style_image.ts`, `geo/world_types.ts`, `ui/map.ts`, `render/image_manager.ts`, `source/load_tilejson.ts`, `camera/project_camera.ts` | Unrelated: declarations of types, options and fields with the same names as the API, and chains of short conditions. |
| 57 | `src/geo/lnglat.ts:14-16` | MapLibre `geo/lng_lat.ts:136-139` | Unrelated: the spherical law of cosines with the mean radius of the Earth. |
| 52, 52 | `src/geo/globe.ts:202-203`, `src/geo/globe.ts:286-287` | MapLibre `camera/vertical_perspective_camera_solver.ts:255-256`, `camera/vertical_perspective_camera_motions.ts:90-95` | Copied and acknowledged (#2971): the formulas of the globe. |
| 50 | `src/tiles/round-corners.ts:32-33` | MapLibre `data/bucket/round_polygon_corners.ts:245-246` | Method, acknowledged: the arc of a rounded corner in steps of about 30 degrees, written with other names and other steps. |
| 48 | `src/tiles/roof-shapes.ts:295-298` | draft #9213 `source/roof_outlines.ts:256-265` | Close translation of the cells that a cut building covers (the same expressions in the same order, with other names). `ACKNOWLEDGEMENTS.md` names the method of `roof_outlines.ts` and says that the code is new. Waits for the owner. |

At 30 tokens, the roof code (`src/tiles/roof-shapes.ts`, `src/tiles/tile.ts`, `src/tiles/tiles.ts`,
`src/engine/gl.ts`) has no other run against the draft longer than 42 tokens, and those are lists of names and
imports. The shader of the roofs is written differently from `fill_extrusion.vertex.glsl` of the draft.

Three blocks lack a notice that names them: `CURSIVE`, `IDEO_BREAK` and the cells of `roof-shapes.ts`. The license
text of MapLibre GL JS (BSD-3-Clause) is in `THIRD-PARTY-LICENSES.md`. The release waits until the owner decides
whether these blocks get a notice or are rewritten.

## Result of 2026-12-03

The scan ran on `main` at the commit `b6b35416`, with 29,387 lines of TypeScript in `src/` and 77,613 lines in the
source of MapLibre GL JS 6.20.0 (test files and `.d.ts` files left out). The other projects were supercluster 8.0.1,
kdbush 4.0.2, maplibre-contour 0.1.0 and geojson-vt 5.0.4.

- **jscpd** (25 tokens) found 12 clones between `src/` and the other projects, and 6 of them have 50 tokens or more.
  All 12 are declarations of types and options that follow the API of MapLibre GL JS (`src/compat/compat-types.ts`,
  `src/compat/tile-mesh.ts`, `src/compat/compat-map.ts:25-28`, the class `AJAXError` with the same constructor and message), the
  `createTileMesh` options that `ACKNOWLEDGEMENTS.md` names, or the `gl.texParameteri` calls of
  `src/engine/gl.ts:848-853`. The longest has 94 tokens (`compat-types.ts:358-375`, the `StyleImageInterface` type).
- **`scripts/similarity-scan.mjs`** found 89 runs of at least 40 tokens. The longest run has 157 tokens. The largest
  runs are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 157, 60, 57 | `src/labels/text.ts:82-83`, `:114` | MapLibre `util/unicode_properties.g.ts` | Copied and acknowledged: the code point ranges of upright and neutral characters. The notice is in `THIRD-PARTY-LICENSES.md`. |
| 121 | `src/index.ts:3` | MapLibre `index.ts:283-323` | Unrelated: a list of exported names. |
| 95 | `src/tiles/geojson.ts:207-213` | geojson-vt `src/simplify.js:59-77` | Copied, acknowledged by #2971: the distance from a point to a segment. |
| 80 | `src/engine/gl.ts:847-852` | MapLibre `webgl/draw/draw_heatmap.ts:214-219` | Unrelated: the same WebGL calls to set up a texture. |
| 71, 64, 64 | `src/page/mistakes.ts:126`, `src/element.ts:25`, `src/page/map-events.ts:9` | MapLibre `util/dom.ts:10-14` | Unrelated: the same DOM calls. |
| 69 | `src/vue.ts:527-529` | MapLibre `style/style.ts:1569-1580` | Unrelated: a list of property names. |
| 67 | `src/engine/engine.ts:241-244` | MapLibre `ui/camera.ts:1588-1591` | Method, acknowledged: the formula of `flyTo` by van Wijk and Nuij, with names changed. |
| 58, 56, 53, 51, 50, 48 | `src/compat/compat-types.ts`, `src/geo/geo.ts:79-85`, `src/vue.ts:466`, `src/page/host.ts:20`, `src/engine/engine.ts`, `src/page/map.ts`, `src/tiles/tile.ts` | MapLibre `style/style_image.ts`, `geo/world_types.ts`, `ui/map.ts`, `data/bucket/symbol_bucket.ts` | Unrelated: declarations of types, options and fields with the same names as the API. |
| 57 | `src/geo/lnglat.ts:14-16` | MapLibre `geo/lng_lat.ts:136-139` | Unrelated: the spherical law of cosines with the mean radius of the Earth. |
| 52, 52 | `src/geo/globe.ts:193-194`, `src/geo/globe.ts:277-278` | MapLibre `camera/vertical_perspective_camera_solver.ts:255-256`, `camera/vertical_perspective_camera_motions.ts:90-95` | Copied, acknowledged by #2971: the formulas of the globe. |

Fixed by #2971 (#2970): the run found three blocks that lacked a notice (`src/tiles/geojson.ts:207-213`, `src/geo/globe.ts:193-194`
and `src/geo/globe.ts:277-278`). `ACKNOWLEDGEMENTS.md` now names geojson-vt for `segDist`, with its ISC notice in
`THIRD-PARTY-LICENSES.md`, and MapLibre GL JS 6.20 for the two blocks of the globe. No other block is a copy.

## Result of 2026-11-14

The scan ran on `main` at the time of this document, with 13,411 lines in `src/` and 80,899 lines in the source of
MapLibre GL JS.

- **jscpd** found no clone between `src/` and the other projects at 50 tokens. At 25 tokens it found 2 overlapping
  clones of 4 lines (`src/engine/gl.ts:486-491`, `draw_layer_opacity.ts:49-54` of MapLibre GL JS). They are the four
  `gl.texParameteri` calls that every WebGL program writes to set up a texture.
- **`scripts/similarity-scan.mjs`** found 36 runs of at least 40 tokens. The longest run has 80 tokens, about six
  lines. The largest runs are these:

| Tokens | Map Jr. GL | Other project | Decision |
|---|---|---|---|
| 80 | `src/engine/gl.ts:485-490` | MapLibre `webgl/draw/draw_heatmap.ts:213-218` | Unrelated: the same WebGL calls to set up a texture. |
| 76 | `src/index.ts:3` | MapLibre `index.ts:282-307` | Unrelated: a list of exported names. |
| 67 | `src/engine/engine.ts:149-152` | MapLibre `ui/camera.ts:1453-1456` | Method, acknowledged: the formula of `flyTo` by van Wijk and Nuij. The code is written new (other names, one function for both cases). |
| 64 | `src/vue.ts:148-150` | MapLibre `util/dom.ts:11-13` | Unrelated: the same DOM calls with other names. |
| 57 | `src/geo/lnglat.ts:14-16` | MapLibre `geo/lng_lat.ts:136-139` | Unrelated: `distanceTo` uses the spherical law of cosines, a public formula, with the mean radius of the Earth (6371008.8 m). |
| 57 | `src/vue.ts:10-15` | MapLibre `webgl/context.ts:9-15` | Unrelated: a list of imported names. |
| 53 | `src/vue.ts:320-321` | MapLibre `render/image_manager.ts:320-329` | Unrelated: a chain of short conditions. |
| 50 | `src/engine/gl.ts:1298-1300` | MapLibre `webgl/draw/draw_layer_opacity.ts:52-54` | Unrelated: the same WebGL calls to set up a texture. |
| 45 | `src/page/overlays.ts:196-198` | maplibre-contour `src/types.ts:31-59` | Unrelated: type declarations of option objects. The form of `thresholds` is acknowledged. |
| 43 | `src/page/map.ts:1755-1758` | MapLibre `util/image.ts:160-163` | Unrelated: a loop that premultiplies alpha, with a different formula. |

No block is a copy of code. No change to `ACKNOWLEDGEMENTS.md` or `THIRD-PARTY-LICENSES.md` was needed. The CSS that
the compat entry copies from `maplibre-gl.css` (the rule for pseudo fullscreen and the hint of
`cooperativeGestures`) is acknowledged, and its license text is in `THIRD-PARTY-LICENSES.md`. The scan compares code
and does not prove the absence of a copy that was rewritten line by line.
