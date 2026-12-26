// `querySource` and `queryElevation` of the main entry, with no map (#4435). Their code (src/tile-query.ts) loads on
// demand at the first call: a page that does not call them does not download it, and a page with a map reuses the
// map's chunks and its `addProtocol` registry. (src/tile-query.ts is an entry of the build, so that its file has its
// exports and the page script needs no helper for a namespace object: see `entries` in build.mjs.)
import type {Elevation, ElevationOptions, ElevationProfile, Elevations, ProfileOptions, SourceFeatures, SourcePlace, StandaloneSourceOptions, TileSourceInput} from '../tile-query.ts';
import type {Position} from './host.ts';

const load = () => import('../tile-query.ts');

/**
 * Returns the features of a vector source (MVT, MLT, PMTiles or TileJSON) at a place, read from its tiles, with no map.
 * @param source A `vector` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, and its other fields.
 * @param at A tile `{z, x, y}`, a rectangle `[west, south, east, north]` in degrees, or a position `[lng, lat]`.
 * @param options `sourceLayers`, `filter`, `zoom`, `radius` (meters), `geometry`, and the request options.
 * @returns A promise of the features, one for each id (with `geometry: true`, one for each tile that has a piece of it), with `attribution` and `errors`.
 */
export function querySource(source: TileSourceInput, at: SourcePlace, options?: StandaloneSourceOptions): Promise<SourceFeatures> {
    return load().then(m => m.querySource(source, at, options));
}

/**
 * Returns the heights of a `raster-dem` source in meters, read from its tiles, with no map. A `LineString` gives the profile of a route.
 * @param source A `raster-dem` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, `encoding`, and its other fields.
 * @param at A position `[lng, lat]`, a list of positions, or a GeoJSON `LineString`.
 * @param options `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options.
 * @returns A promise of `{height, attribution, errors}` for a position, of a list of heights for a list, and of an `ElevationProfile` for a `LineString`.
 */
export function queryElevation(source: TileSourceInput, at: Position, options?: ElevationOptions): Promise<Elevation>;
export function queryElevation(source: TileSourceInput, at: readonly Position[], options?: ElevationOptions): Promise<Elevations>;
export function queryElevation(source: TileSourceInput, at: {type: 'LineString'; coordinates: readonly Position[]}, options?: ProfileOptions): Promise<ElevationProfile>;
export function queryElevation(source: TileSourceInput, at: Position | readonly Position[] | {type: 'LineString'; coordinates: readonly Position[]}, options?: ProfileOptions): Promise<Elevation | Elevations | ElevationProfile> {
    return load().then(m => m.queryElevation(source, at as Position, options));
}

/** `queryMapElevation` of src/tile-query.ts, for `MapInstance.queryElevation` (#4438). */
export const queryMapElevation = (...args: Parameters<typeof import('../tile-query.ts').queryMapElevation>) => load().then(m => m.queryMapElevation(...args));
