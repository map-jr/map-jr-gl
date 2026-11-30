# Show the world in the Equal Earth projection

This example shows the world in the Equal Earth projection with a vector style, and names the projection below the
map. Zoom in past zoom 8 and the map is Mercator.

<!-- example:equal-earth:start -->
<!-- example:equal-earth:end -->

## How it works

- [`projection`](../reference/description.md#projection) of the description selects `{type: 'equal-earth'}`. Use
  `{type: 'equirectangular'}` for a map with longitude as x and latitude as y. MapLibre GL JS 6 does not have these
  two names: see [MapLibre differences](../reference/maplibre-differences.md#equal-earth-and-equirectangular-projections).
- The map draws the Mercator tiles of the style, so the sources need no change. The code for the projection loads on
  demand, as the file `map-jr-gl-worker-reproject.js` (about 3.8 KB gzip), only for a map that uses one of the names.
- The map turns into Mercator between zoom 4 and 8. A style or a description changes the range with
  `{type: ['interpolate', ['linear'], ['zoom'], 2, 'equal-earth', 6, 'mercator']}`.
- The central meridian is the longitude of the center of the view.
- The event `projectiontransition` fires when the projection is applied.

## Limits

- Text on the ground and text along a line is stretched ([#2775](https://github.com/map-jr/map-jr-gl/issues/2775)).
- `fitBounds` and `initialView.bounds` fit the box in Mercator ([#2776](https://github.com/map-jr/map-jr-gl/issues/2776)).
- Custom layers and `calculateCameraOptionsFromTo` of the compat entry use the maths of the sphere
  ([#2777](https://github.com/map-jr/map-jr-gl/issues/2777)).

## See also

- [The globe](../guide/globe.md) for the other projections.
- [`projection`](../reference/description.md#projection) in the description.
