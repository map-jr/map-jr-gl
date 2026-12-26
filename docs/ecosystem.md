# Plugins and frameworks

This report is written by `node test/conformance/ecosystem.mjs --write`. The script reads the MapLibre plugins and
framework wrappers of the catalog of Make with MapLibre from npm (69 packages).
It finds the methods of `Map`, the exports of `maplibre-gl`, the map events and the methods
of controls, `Marker` and `Popup` that each package uses, and compares them with the entry
`@map-jr/map-jr-gl/maplibre-compat` of this library.

The lists of packages and styles come from the catalog of [Make with MapLibre (makewithmaplibre.com), by Birk Skyum](https://makewithmaplibre.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with a few entries of this project that the catalog does not have.

The packages that the catalog does not have, and why they are read:

- `@mapbox/mapbox-gl-draw`: the drawing tool that most MapLibre pages use (with a few lines of CSS).
- `terra-draw-maplibre-gl-adapter`: the adapter of Terra Draw for MapLibre GL JS; the catalog lists only terra-draw.
- `@mapbox/mapbox-gl-sync-move`: keeps two maps at one camera; the compare plugins use it.
- `maplibre-gl-style-flipper`: a control that switches styles with setStyle.
- `@mapbox/mapbox-gl-language`: changes the language of the labels; many MapLibre pages use it.
- `@deck.gl/mapbox`: the module of deck.gl that calls the map; the catalog lists deck.gl as a whole.
- `maplibre-gl-vector-text-protocol`: a protocol for CSV, KML and GPX files.
- `@americana/maplibre-shield-generator`: draws the route shields of OSM Americana with addImage.
- `@vis.gl/react-maplibre`: the MapLibre part of react-map-gl 8, which the catalog lists only as react-map-gl.
- `@maplibre/ngx-maplibre-gl`: the package of ngx-maplibre-gl; the catalog names the old ngx-maplibre-gl, which npm marks deprecated.
- `@maptiler/sdk`: an SDK that extends the Map of MapLibre GL JS.

A method of a control, `Marker` or `Popup` is found when the package keeps the new instance in a name and calls the
method on that name in the same file (for example `const gc = new maplibregl.GeolocateControl(); gc.on(...)`).

The script reads the code as text. It does not run the packages. So a package with "none" in each column can still
have a problem, and a method in the list is possibly used only in a part of the package that you do not use.

**65 of 69 packages** use only parts of the API that this library has.

A missing method throws a `TypeError` when the package calls it. A method that is "accepted, with no effect" exists and
does nothing, so the package goes on, and it does not count as missing. Most of these methods warn once when they get a
value that the library cannot do (see "Accepted, with no effect" in `docs/development/maplibre-behavior.md`).

The tables below read react-map-gl version 8 only. Version 8 works (the field test of #187). Version 7 is not tested:
it reads the private `map.transform` of MapLibre GL JS, which the compat map has as a copy of the camera.

<!-- plugins:start -->
## Plugins that were run

These plugins were run with this library in a browser by `node test/conformance/plugins.mjs --write`. Each one has a
short scenario in `test/conformance/plugins/`. The plugin imports `maplibre-gl` and gets this library.

**28 of 30 scenarios pass.**

| Scenario | Plugin | Result |
|---:|---|---|
| 1 | @mapbox/mapbox-gl-draw 1.5.2 | Pass |
| 2 | terra-draw 1.42.0, terra-draw-maplibre-gl-adapter 1.5.0 | Pass |
| 3 | @maplibre/maplibre-gl-compare 0.5.0 | Pass |
| 4 | @mapbox/mapbox-gl-sync-move 0.4.0 | Pass |
| 5 | pmtiles 4.5.0 | Pass |
| 6 | maplibre-gl-opacity 1.8.0 | Pass |
| 7 | @maplibre/maplibre-gl-inspect 1.9.0 | Pass |
| 8 | @watergis/maplibre-gl-export 6.1.0 | Pass |
| 9 | @vis.gl/react-maplibre 8.2.0, react 19.3.1, react-dom 19.3.1 | Pass |
| 10 | @vis.gl/react-maplibre 8.2.0, react 19.3.1, react-dom 19.3.1 | Pass |
| 11 | @indoorequal/vue-maplibre-gl 9.0.1, vue 3.5.48 | Pass |
| 12 | @deck.gl/maplibre 10.0.0, @deck.gl/layers 10.0.0, @deck.gl/core 10.0.0 | Pass |
| 13 | @maplibre/maplibre-gl-geocoder 1.10.0 | Pass |
| 14 | @maplibre/maplibre-gl-directions 0.10.1 | Pass |
| 15 | @mapbox/mapbox-gl-language 1.0.1 | Pass |
| 16 | @geoman-io/maplibre-geoman-free 0.10.10 | Fail |
| 17 | svelte-maplibre-gl 2.4.1, svelte 5.63.0, esbuild-svelte 0.9.5 | Pass |
| 18 | maplibre-contour 0.2.0 | Pass |
| 19 | @openhistoricalmap/maplibre-gl-dates 2.0.0 | Pass |
| 20 | @americana/diplomat 0.6.0 | Pass |
| 21 | @watergis/maplibre-gl-legend 4.2.1 | Pass |
| 22 | maplibre-gl-layer-control 0.20.0 | Pass |
| 23 | maplibre-gl-measures 0.0.21 | Pass |
| 24 | @watergis/maplibre-gl-terradraw 1.17.1 | Pass |
| 25 | @nazka/map-gl-js-spiderfy 2.0.0 | Fail |
| 26 | maplibre-gl-mask-plugin 0.3.0 | Pass |
| 27 | @versatiles/maplibre-svg-export 2.10.0 | Pass |
| 28 | maplibre-transition 3.0.1 | Pass |
| 29 | geogrid-maplibre-gl 0.2.4 | Pass |
| 30 | @maptiler/sdk 5.1.0 | Pass |

What each scenario found:

1. added 1, selected by a click: 1, moved by a drag: true, the map panned: false, the buttons and layers are gone after the removal: true, 2 of 2 buttons have their icon
2. features after one click: 1; stopped after the removal: true
3. slider at 200, zooms 14.00 and 14.00
4. the second map is at 10.00, 50.00, zoom 6.00
5. a layer of a pmtiles:// source draws 92 features; the library read the archive itself (the protocol of the plugin was called 0 times)
6. the control is in the page: true; fill-opacity after the slider: 0.7
7. the inspect view is on; the style has 49 layers; 1 of 1 buttons have their icon; the popup of the second click is open
8. the control is in the page (an export of an image is not tested); 1 of 1 buttons have their icon
9. events: load, move; layer from <Layer>: true; marker: true; control: true; popup: true; zoom after jumpTo: 13.00
10. default renderer: drag followed by the state: true; state change from outside: true; onMove that limits the latitude: true (after the drag: map 40.72000, limit 40.72000; during the drag the map went 0.01702° past the limit); jumpTo north of the limit: true (map -74.000000, 40.720000); warnings about setTransformCameraUpdate: 0 before the limit, 0 after it. renderer 'main': drag followed by the state: true; state change from outside: true; onMove that limits the latitude: true (after the drag: map 40.72000, limit 40.72000; during the drag the map went 0.00000° past the limit); jumpTo north of the limit: true (map -74.000000, 40.720000); warnings about setTransformCameraUpdate: 0 before the limit, 0 after it
11. events: load; layer from <MglCircleLayer>: true; marker: true; control: true
12. deck.gl canvas: true; frames drawn: 2 then 9; the point at the map center was picked there: true; the canvas is gone after the removal: true
13. the control is in the page: true; result: Eiffel Tower; the map went to the place: true; marker: true
14. routes: 1; layers of the plugin: 11; features under the first waypoint, read at once: 7; waypoints added by a click on the map: 1
15. the plugin changes the text fields: true; the map has the changed fields: true; in 5 s, style.load fired 2 times and setStyle was called 3 times
16. features after the import: 1; after a marker was drawn with a click: 2; layers of the plugin: 33 Errors: Failed to load resource: the server responded with a status of 404 () https://tiles.openfreemap.org/fonts/Open%20Sans%20Regular%2CArial%20Unicode%20MS%20Regular/0-255.pbf
17. load: true; layer from <CircleLayer>: true; marker: true; control: true; the fragment has the camera from <Hash>: true (#12/40.7085/-74.0065)
18. a layer of the contour source draws 113 lines
19. the filter of park after filterByDate: ["all",["case",["==",null,["global-state","maplibre_gl_dates__endDecimalYear"]],
20. the text-field of waterway_line_label changed to French: true
21. the legend has 112 check boxes; the box of park made it "none"; 1 of 1 buttons have their icon
22. the panel has a check box: true; my-layer after a click: none
23. the control has 3 buttons; sources of the drawing: mapbox-gl-draw-cold, mapbox-gl-draw-hot, source-draw-labels
24. Terra Draw has 1 features after the clicks: LineString; 2 of 2 buttons have their icon
25. the cluster is drawn (1 features at its point); layers and sources of the spread cluster after a click: 0; zoom 13.0
26. the mask has the layers mask_mask_background, mask_mask_gradient, mask_maskroad_one_way_arrow, mask_maskroad_one_way_arrow_opposite, mask_maskwaterway_line_label, mask_maskwater_name_point_label, mask_maskwater_name_line_label, mask_maskpoi_r20, mask_maskpoi_r7, mask_maskpoi_r1, mask_maskpoi_transit, mask_maskhighway-name-path, mask_maskhighway-name-minor, mask_maskhighway-name-major, mask_maskhighway-shield-non-us, mask_maskhighway-shield-us-interstate, mask_maskroad_shield_us, mask_maskairport, mask_masklabel_other, mask_masklabel_village, mask_masklabel_town, mask_masklabel_state, mask_masklabel_city, mask_masklabel_city_capital, mask_masklabel_country_3, mask_masklabel_country_2, mask_masklabel_country_1, which draw 34 features
27. the SVG has 1851943 characters and 144 paths
28. after the transition the feature state is {"fill-opacity":1} and fill-opacity is ["coalesce",["feature-state","fill-opacity"],0.1]
29. the grid has the layers geo-grid_parallers, geo-grid_meridians and 5 labels
30. the SDK map is an instance of the Map of the library: true; features of the polygon: 1; zoom after jumpTo: 6; error event: null
<!-- plugins:end -->

<!-- maputnik:start -->
## Maputnik, the style editor

`node test/conformance/maputnik.mjs --write` runs Maputnik in a browser two times: with MapLibre GL JS, and with the
entry `@map-jr/map-jr-gl/maplibre-compat` of this library in its place. It uses the fork
[map-jr/maputnik](https://github.com/map-jr/maputnik), whose preview renders with this library; the fork also accepts `params` of the
`image` expression. Each build runs the end-to-end tests of Maputnik and the scenarios below, which test what those
tests do not.

The run used Maputnik 3.1.0 (2ca0ccc) and MapLibre GL JS 6.18.0.

| Tests | Passing | Total | Share |
|---|---:|---:|---:|
| Maputnik's own tests, with this library | 194 | 194 | 100.0% |
| Maputnik's own tests, with MapLibre GL JS | 194 | 194 | 100.0% |

| Scenario | This library | MapLibre GL JS |
|---|---|---|
| Loads the style elevation of map-jr-styles | Pass | Pass |
| Loads the style liberty of OpenFreeMap | Pass | Pass |
| Opens with the empty default style | Pass | Pass |
| Suggests the properties of a source layer in the filter editor | Pass | Pass |
| Shows the icons of the navigation control in the colors of the editor | Pass | Pass |

What each scenario found:

- Loads the style elevation of map-jr-styles. Both libraries: layers: 113; messages of the editor: 0; errors: 0.
- Loads the style liberty of OpenFreeMap. Both libraries: layers: 111; errors: 0.
- Opens with the empty default style. Both libraries: errors: 0.
- Suggests the properties of a source layer in the filter editor. Both libraries: properties of the layer "building": render_height, render_min_height, colour, hide_3d.
- Shows the icons of the navigation control in the colors of the editor. Both libraries: icons with the color of the editor: 3 of 3.
<!-- maputnik:end -->

<!-- styles:start -->
## Public styles that were drawn

These styles were drawn with MapLibre GL JS and with this library by `node test/conformance/styles.mjs --write`, at
the same places. Each number is the percentage of pixels that differ clearly between the two images. The two
libraries draw text in different ways and can select different labels, so a small difference is usual for a view
with many labels. In this run, 147 of 150 views differ by less than 1 percent, and the largest difference is
1 percent (openfreemap-bright, world). A much larger number shows something that the library draws wrongly or not at all.

The lists of packages and styles come from the catalog of [Make with MapLibre (makewithmaplibre.com), by Birk Skyum](https://makewithmaplibre.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with a few entries of this project that the catalog does not have. An entry of the catalog that has only tiles (raster or terrain) is drawn by a style of one `raster` or `hillshade` layer.

| Style | world | country | city | streets | close | tilted |
|---|---|---|---|---|---|---|
| [aws-terrarium](https://makewithmaplibre.com/basemaps/styles/aws-terrarium/) | 0 | 0 | 0 | 0 | 0 | 0 |
| [eox-cloudless](https://makewithmaplibre.com/basemaps/styles/eox-cloudless/) | 0 | 0 | 0 | 0 | 0 | 0 |
| [maplibre-demotiles](https://demotiles.maplibre.org/style.json) | 0 | 0 | 0 | 0 | 0 | 0 |
| [mapterhorn](https://makewithmaplibre.com/basemaps/styles/mapterhorn/) | 0 | 0 | 0 | 0 | 0 | 0 |
| [maptoolkit-cycling](https://styles.maptoolkit.org/cycling.json) | 0.4 | 0 | 0.1 | 0.1 | 0 | 0 |
| [maptoolkit-dark](https://styles.maptoolkit.org/dark.json) | 0 | 0 | 0.1 | 0 | 0 | 0 |
| [maptoolkit-hiking](https://styles.maptoolkit.org/hiking.json) | 0.4 | 0 | 0.1 | 0 | 0 | 0.1 |
| [maptoolkit-light](https://styles.maptoolkit.org/light.json) | 0 | 0 | 0.1 | 0 | 0 | 0 |
| [maptoolkit-street](https://styles.maptoolkit.org/street.json) | 0.1 | 0 | 0.3 | 0 | 0 | 0 |
| [maptoolkit-summer](https://styles.maptoolkit.org/summer.json) | 0.4 | 0 | 0.1 | 0 | 0 | 0 |
| [maptoolkit-winter](https://styles.maptoolkit.org/winter.json) | 0.4 | 0 | 0.1 | 0 | 0 | 0 |
| [mierune-color](https://makewithmaplibre.com/basemaps/styles/mierune-color/) | 0 | 0 | 0 | 0 | 0 | 0 |
| [mierune-mono](https://makewithmaplibre.com/basemaps/styles/mierune-mono/) | 0 | 0 | 0 | 0 | 0 | 0 |
| [openfreemap-bright](https://tiles.openfreemap.org/styles/bright) | 1 | 0 | 0 | 0 | 0 | 0 |
| [openfreemap-dark](https://tiles.openfreemap.org/styles/dark) | 0.2 | 0 | 0 | 0 | 0 | 0 |
| [openfreemap-fiord](https://tiles.openfreemap.org/styles/fiord) | 0.3 | 0 | 0 | 0 | 0 | 0 |
| [openfreemap-liberty](https://tiles.openfreemap.org/styles/liberty) | 1 | 0 | 0 | 0 | 0 | 0 |
| [openfreemap-positron](https://tiles.openfreemap.org/styles/positron) | 1 | 0 | 0 | 0 | 0 | 0 |
| [openwaters-seamap](https://tiles.openwaters.io/seamap/style.json) | 0 | 0 | 0 | 0 | 0 | 0.1 |
| [openwaters-seascape](https://tiles.openwaters.io/seascape/style.json) | 0 | 0 | 0 | 0 | 0 | 0 |
| [osm-americana](https://americanamap.org/style.json) | 0.7 | 0.7 | 0 | 0.2 | 0 | 0.2 |
| [versatiles-colorful](https://tiles.versatiles.org/assets/styles/colorful/style.json) | 0 | 0 | 0 | 0 | 0 | 0 |
| [carto-voyager](https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json) | 0 | 0 | 0 | 0 | 0 | 0 |
| [carto-darkmatter](https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json) | 0 | 0 | 0 | 0 | 0 | 0 |
| [osm-shortbread](https://vector.openstreetmap.org/styles/shortbread/colorful.json) | 0 | 0 | 0 | 0 | 0 | 0 |

The views: world (zoom 1.6), country (zoom 5.3), city (zoom 11.2), streets (zoom 14.6), close (zoom 17.4), tilted (zoom 15.7, tilted).
<!-- styles:end -->

<!-- examples:start -->
## The example pages of MapLibre GL JS

The documentation of MapLibre GL JS has an example page for each common task. `node test/conformance/examples.mjs --write`
runs each page two times: with MapLibre GL JS, and with this library in its place (the page itself is not changed).
A page works when this library gives no error that MapLibre GL JS does not give, at most 12 percent of the
pixels of the two images differ clearly (labels and controls are drawn in different ways), and no compact region of
1500 pixels or more differs (a missing icon or layer does not change the share much).

**136 of 142 pages work.**

| Result | Pages | Share |
|---|---:|---:|
| Works | 136 | 95.8% |
| Gives an error | 1 | 0.7% |
| Draws a different image | 5 | 3.5% |
| Not compared | 0 | 0.0% |

The pages that do not work:

| Example page | Result | Pixels that differ, % |
|---|---|---:|
| add-3d-tiles-3d-objects-and-models-using-threejs | differs | 41 |
| add-a-3d-model-with-babylonjs | differs | 8.8 |
| add-custom-icons-with-markers | differs | 1.2 |
| create-deckgl-layer-using-rest-api | differs | 8.1 |
| display-html-clusters-with-custom-properties | error | 0.2 |
| update-geojson-polygons | differs | 5.2 |

The first error that this library gives on each of these pages:

- display-html-clusters-with-custom-properties: request answered 404: https://demotiles.maplibre.org/font/Open%20Sans%20Semibold%2CArial%20Unicode%20MS%20Bold/0-255.pbf
<!-- examples:end -->

A map that draws in a worker moves to the main thread at its first custom layer (#1987), so the example pages with a
custom layer need no option. The page add-custom-layers-that-follow-the-terrain calls `renderTerrainHeightMap` in `prerender` (#1731); it differs by 3.3% from MapLibre GL JS (cluster of 42 pixels, one run on 2026-12-20). The page animate-map-camera-around-a-point turns the
camera by the timestamp of `requestAnimationFrame`, so the tool gives both libraries the same timestamp (#4152); alone,
the page then differed by 1.3% in 3 of 3 runs, and the 47.6% in the table comes from two different bearings. The page
set-center-point-above-ground differed by 1.7% in 3 of 3 runs alone, so its 18.6% in the table is probably a capture
under load (the full run kept no images). The page raycast-3d-tiles-using-threejs gave 0.5%, 95.3% and 16.2% in three
runs alone, and 93.9%, 12% and 12% in three more. The 404 answers for the z17 terrain tiles at `tiles.mapterhorn.com`
come for both libraries in every run, because that server has no z17 tiles, so they are not the cause. The share
depends on when each library draws the 3D tiles model, which streams in some seconds after the map is at rest (not drawn at 2.5 s, drawn at 40 s) in software
WebGL: at 93.9% MapLibre had not drawn the model yet, and at 12% both had drawn it and the model of this library is
sharper (#4162). The tool now waits for this page until its image has changed and then stays the same for two shots
(3 s apart), and three runs alone gave 2.3% each. The table values were not measured again.

## What is missing most often

| Missing | Kind | Packages | Names of the packages |
|---|---|---:|---|
| `now` | export | 2 | maplibre-image-plugins, maplibre-gl-video-export |
| `addSourceType` | export | 1 | @maptiler/sdk |
| `ErrorEvent` | export | 1 | svelte-maplibre |
| `isTimeFrozen` | export | 1 | maplibre-gl-video-export |
| `restoreNow` | export | 1 | maplibre-gl-video-export |
| `setNow` | export | 1 | maplibre-gl-video-export |

## What is accepted with no effect

No package uses a method that is accepted with no effect.

## Each package

### Data and layers

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @allmaps/maplibre | 1.0.0-beta.44 | 12 | 0 | 2 | none | none | none | none | none |
| deck.gl | 9.4.2 | 0 | 0 | 0 | none | none | none | none | none |
| @geomatico/maplibre-cog-protocol | 0.10.0 | 2 | 0 | 2 | none | none | none | none | none |
| maplibre-contour | 0.2.0 | 0 | 1 | 0 | none | none | none | none | none |
| maplibre-gl-indoorequal | 1.6.0 | 18 | 0 | 4 | none | none | none | none | none |
| maplibre-gl-lidar | 0.22.0 | 26 | 0 | 9 | none | none | none | none | none |
| maplibre-gl-panoramax | 0.4.0 | 8 | 0 | 3 | none | none | none | none | none |
| @dvt3d/maplibre-three-plugin | 1.7.1 | 11 | 0 | 4 | none | none | none | none | none |
| pmtiles | 4.5.0 | 2 | 0 | 0 | none | none | none | none | none |
| @openmeteo/weather-map-layer | 0.3.3 | 10 | 0 | 0 | none | none | none | none | none |
| @carbonplan/zarr-layer | 0.12.1 | 11 | 0 | 2 | none | none | none | none | none |
| @deck.gl/mapbox | 9.4.2 | 18 | 0 | 12 | none | none | none | none | none |
| maplibre-gl-vector-text-protocol | 0.0.5 | 1 | 0 | 0 | none | none | none | none | none |
| @americana/maplibre-shield-generator | 0.2.1 | 7 | 0 | 1 | none | none | none | none | none |

### Search and directions

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @any-routing/maplibre-engine | 1.0.6 | 17 | 2 | 6 | none | none | none | none | none |
| @maplibre/maplibre-gl-directions | 0.10.1 | 13 | 0 | 9 | none | none | none | none | none |
| @maplibre/maplibre-gl-geocoder | 1.10.0 | 9 | 3 | 3 | none | none | none | none | none |
| @stadiamaps/maplibre-search-box | 3.2.0 | 6 | 0 | 0 | none | none | none | none | none |
| @maptiler/geocoding-control | 4.1.0 | 18 | 3 | 1 | none | none | none | none | none |
| omt-router | 1.0.5 | 18 | 1 | 6 | none | none | none | none | none |

### Effects and labels

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @americana/diplomat | 0.6.0 | 3 | 0 | 0 | none | none | none | none | none |
| geogrid-maplibre-gl | 0.2.4 | 17 | 0 | 4 | none | none | none | none | none |
| @nazka/map-gl-js-spiderfy | 2.0.0 | 20 | 0 | 5 | none | none | none | none | none |
| @openhistoricalmap/maplibre-gl-dates | 2.0.0 | 5 | 0 | 0 | none | none | none | none | none |
| maplibre-gl-mask-plugin | 0.3.0 | 16 | 0 | 2 | none | none | none | none | none |
| maplibre-image-plugins | 0.1.1 | 2 | 1 | 0 | none | none | `now` | none | none |
| @leoneljdias/maplibre-label-callout | 1.1.4 | 22 | 0 | 7 | none | none | none | none | none |
| maplibre-transition | 3.0.0 | 7 | 0 | 0 | none | none | none | none | none |

### Frameworks

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| ember-maplibre-gl | 0.9.0 | 28 | 2 | 4 | none | none | none | none | none |
| ngx-maplibre-gl | 12.0.0 | 39 | 5 | 48 | none | none | none | none | none |
| react-map-gl | 8.1.3 | 54 | 20 | 8 | none | none | none | none | none |
| solid-maplibre | 0.5.0 | 18 | 5 | 1 | none | none | none | none | none |
| solidjs-maplibre-gl | 0.1.1 | 25 | 0 | 1 | none | none | none | none | none |
| svelte-maplibre | 2.1.0 | 37 | 21 | 30 | none | none | `ErrorEvent` | none | none |
| svelte-maplibre-gl | 2.2.1 | 55 | 26 | 5 | none | none | none | none | none |
| vue-maplibre-gl | 5.6.1 | 40 | 6 | 17 | none | none | none | none | none |
| @indoorequal/vue-maplibre-gl | 9.0.1 | 39 | 9 | 5 | none | none | none | none | none |
| @vis.gl/react-maplibre | 8.1.3 | 48 | 15 | 6 | none | none | none | none | none |
| @maplibre/ngx-maplibre-gl | 22.3.1 | 51 | 11 | 46 | none | none | none | none | none |
| @maptiler/sdk | 5.0.0 | 71 | 57 | 20 | none | none | `addSourceType` | none | none |

### Styling

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| figmasset | 0.1.8 | 4 | 0 | 0 | none | none | none | none | none |
| stipple-maplibre | 0.5.0 | 19 | 0 | 0 | none | none | none | none | none |

### Bridges to other libraries

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @esri/maplibre-arcgis | 1.3.3 | 13 | 3 | 3 | none | none | none | none | none |
| @maplibre/maplibre-gl-leaflet | 0.1.4 | 13 | 0 | 2 | none | none | none | none | none |
| @geoblocks/ol-maplibre-layer | 2.0.0 | 13 | 0 | 2 | none | none | none | none | none |

### Drawing and editing

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @geoman-io/maplibre-geoman-free | 0.10.10 | 31 | 0 | 2 | none | none | none | none | none |
| maplibre-gl-measures | 0.0.21 | 18 | 0 | 0 | none | none | none | none | none |
| @watergis/maplibre-gl-terradraw | 1.17.0 | 25 | 1 | 2 | none | none | none | none | none |
| terra-draw | 1.40.0 | 5 | 0 | 0 | none | none | none | none | none |
| @mapbox/mapbox-gl-draw | 1.5.2 | 14 | 0 | 8 | none | none | none | none | none |
| terra-draw-maplibre-gl-adapter | 1.5.0 | 13 | 0 | 0 | none | none | none | none | none |

### Controls and tools

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| maplibre-gl-basemaps | 0.1.3 | 5 | 0 | 1 | none | none | none | none | none |
| @maplibre/maplibre-gl-compare | 0.5.0 | 11 | 0 | 2 | none | none | none | none | none |
| @watergis/maplibre-gl-export | 6.1.0 | 29 | 2 | 2 | none | none | none | none | none |
| @maplibre/maplibre-gl-inspect | 1.9.0 | 7 | 1 | 6 | none | none | none | none | none |
| maplibre-gl-layer-control | 0.20.0 | 21 | 0 | 4 | none | none | none | none | none |
| @watergis/maplibre-gl-legend | 4.2.1 | 20 | 0 | 3 | none | none | none | none | none |
| maplibre-gl-opacity | 1.8.0 | 2 | 0 | 0 | none | none | none | none | none |
| maplibre-gl-temporal-control | 1.2.0 | 4 | 0 | 1 | none | none | none | none | none |
| maplibre-gl-video-export | 0.2.0 | 39 | 6 | 7 | none | none | `isTimeFrozen`, `now`, `restoreNow`, `setNow` | none | none |
| @maptoolkit/maplibre-style-control | 1.1.2 | 8 | 1 | 1 | none | none | none | none | none |
| @versatiles/maplibre-svg-export | 2.10.0 | 15 | 0 | 0 | none | none | none | none | none |
| maplibre-theme | 1.0.0 | 0 | 0 | 0 | none | none | none | none | none |
| @mapbox/mapbox-gl-sync-move | 0.4.0 | 7 | 0 | 1 | none | none | none | none | none |
| maplibre-gl-style-flipper | 1.0.9 | 9 | 0 | 1 | none | none | none | none | none |
| @mapbox/mapbox-gl-language | 1.0.1 | 4 | 0 | 0 | none | none | none | none | none |

### Charts and visualization

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| @naivemap/maplibre-gl-echarts-layer | 0.2.1 | 6 | 0 | 0 | none | none | none | none | none |
| plotly.js | 4.3.1 | 42 | 3 | 23 | none | none | none | none | none |

### AI tools

| Package | Version | Methods in use | Exports in use | Events in use | Missing methods | Accepted, with no effect | Missing exports | Missing events | Missing methods of instances |
|---|---|---:|---:|---:|---|---|---|---|---|
| maplibre-mcp | 0.9.2 | 18 | 4 | 4 | none | none | none | none | none |
