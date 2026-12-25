// The types that public signatures use are exported from the main API (`@map-jr/map-jr-gl`).
// `node test/examples.mjs` checks that it compiles against the built types (dist/types). It is not run.
import {createMap, type Anchor, type FlyOptions, type LngLatBounds, type LngLatBoundsInput, type OverlayOptions, type Position, type RequestTransform, type ResourceType} from '@map-jr/map-jr-gl';

const bounds: LngLatBoundsInput = [-74.3, 40.5, -73.7, 40.9];
const anchor: Anchor = 'bottom-left';
const overlay: OverlayOptions = {lngLat: [-74, 40.7], anchor};
const fly: FlyOptions = {speed: 1.2, maxDuration: 3000};
// The second parameter of `transformRequest` has a type that the main entry exports (#1753).
const transformRequest: RequestTransform = (url: string, kind?: ResourceType) => kind === 'Tile' ? {url, credentials: 'include'} : undefined;
const showBounds = (b: LngLatBounds) => b.getNorth();
createMap(document.body, {style: {version: 8, sources: {}, layers: []}, maxBounds: bounds, transformRequest});
// The callbacks of a drag give a position that turf and GeoJSON take, and a callback with a `Position` fits (#5409).
declare function distance(from: GeoJSON.Position, to: [number, number]): number;
const dragged: OverlayOptions = {lngLat: [0, 0], onDragStart: (at: Position) => at.length, onDrag: at => distance(at, at), onDragEnd: at => { at[0] = 0; }};
export {overlay, fly, showBounds, dragged};
