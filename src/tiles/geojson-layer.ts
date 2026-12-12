// The name of the one layer of a tile of a GeoJSON source. It is a module of its own so that the feature query
// (query.ts), which the standalone `querySource` loads, does not bring the whole of geojson.ts with it (#4435).
export const GEOJSON_LAYER = '_geojson';
