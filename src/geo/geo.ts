export const EXTENT = 4096;
export const TILE_SIZE = 512;
/** The smallest `tileSize` of a source that the tile cover takes (#4069). */
export const MIN_TILE_SIZE = 64;
/** The circumference of the earth in meters, from the mean radius that MapLibre GL JS uses (6,371,008.8 m) for camera
 * heights, terrain and the scale bar. Tile coordinates use the EPSG:3857 radius instead (`src/style/resolve.ts`). */
export const EARTH_CIRCUMFERENCE = 2 * Math.PI * 6371008.8;
const MAX_LAT = 85.051129;
/** The highest pitch that the camera takes (degrees), as in MapLibre GL JS. Above 90 the camera looks up. */
export const MAX_PITCH = 180;
/**
 * The change of zoom that keeps the size of the globe on the screen when the center moves from one latitude to
 * another (MapLibre's `getZoomAdjustment`). Past 85.05° the size of the globe stays that of 85.05°.
 */
export const keepSize = (from: number, to: number) => {
    const cos = (lat: number) => Math.cos(Math.min(Math.abs(lat), MAX_LAT) * Math.PI / 180);
    return Math.log2(cos(to) / cos(from));
};

/** 2D affine matrix in CSS `matrix(a b c d e f)` order: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type Mat = [number, number, number, number, number, number];
/**
 * A position: `[lng, lat]` or an object. The array is `readonly number[]` and not a pair, because TypeScript gives an
 * array that is declared apart from its use (`const NYC = [-74, 40.7]`) the type `number[]`.
 */
export type LngLatLike = readonly number[] | {lng: number; lat: number} | {lon: number; lat: number};

export interface TileID { z: number; x: number; y: number; w: number; key: string }
/** The order of MapLibre GL JS for the tiles of a source in which symbols are placed and drawn: the deepest level first, then world copy, x and y (#2511). */
export const tileOrder = (a: {id: TileID; tile: {z?: number}}, b: typeof a) => (b.tile.z ?? b.id.z) - (a.tile.z ?? a.id.z) || a.id.w - b.id.w || a.id.x - b.id.x || a.id.y - b.id.y;

/**
 * The level of the elevation tiles that shape a ground tile, as the TerrainTileManager of MapLibre GL JS chooses it: one
 * level above the ground tile (its `deltaZoom`), within the zoom range of the source, also for a source whose images
 * are wider than its `tileSize`. A ground tile then gets as many heights across as MapLibre GL JS gives it, which is half
 * the width of the image of an elevation tile. Where the source has no tile at the level, a level above stands in.
 * (#2725: one level deeper drew a spiky surface where MapLibre GL JS is smooth.) The camera, the queries and the first
 * elevation requests use it too, for the ground tile at the zoom of the map (#2946, #2952).
 */
export function demLevel(id: {z: number}, src: {minzoom: number; maxzoom: number}) {
    return Math.min(id.z, Math.max(src.minzoom, Math.min(id.z - 1, src.maxzoom)));
}

/**
 * With 3D terrain, heights are kept on the CPU as one square grid per elevation tile, with one sample for each pixel of
 * its image up to this many a side. A wider image gets cells that take the mean of the pixels that they cover.
 */
export const MAX_HEIGHT_GRID = 1024;
/** The number of samples a side of the height grid of an elevation image (see MAX_HEIGHT_GRID). */
export const heightGridSize = (w: number, h: number) => Math.min(MAX_HEIGHT_GRID, Math.max(w, h, 1));
/**
 * Ground height in meters at a mercator position, from height grids keyed "z/x/y": the deepest one at or above
 * zoom `from` that covers the point, or `unknown` if there is none.
 */
export function groundHeight(grids: Map<string, Float32Array>, mx: number, my: number, from: number, to = 0, unknown = 0): number {
    mx -= Math.floor(mx);
    // Which grid has the heights of a place is found once for each tile of the deepest level and kept (the search
    // makes a text key for each level, which is slow when it is done for thousands of points in a frame).
    let found = foundGrids.get(grids);
    if (!found) foundGrids.set(grids, found = new Map());
    const nf = 2 ** from, key = (from * 65536 + Math.floor(mx * nf)) * 65536 + Math.floor(my * nf);
    let g = found.get(key);
    if (g === undefined) {
        g = null;
        for (let z = from; z >= to && !g; z--) {
            const n = 2 ** z, h = grids.get(`${z}/${Math.floor(mx * n)}/${Math.floor(my * n)}`);
            if (h) g = {h, n, G: Math.sqrt(h.length)};
        }
        if (found.size > 20000) found.clear();
        found.set(key, g);
    }
    if (!g) return unknown;
    // (Bilinear between the centers of the samples, as MapLibre GL JS reads its DEM: `sampleBilinear`.)
    const {h, n, G} = g, fx = clamp((mx * n % 1) * G - 0.5, 0, G - 1), fy = clamp((my * n % 1) * G - 0.5, 0, G - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(G - 1, x0 + 1), y1 = Math.min(G - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
    return (h[y0 * G + x0] * (1 - tx) + h[y0 * G + x1] * tx) * (1 - ty) + (h[y1 * G + x0] * (1 - tx) + h[y1 * G + x1] * tx) * ty;
}
const foundGrids = new WeakMap<object, Map<number, {h: Float32Array; n: number; G: number} | null>>();
/** Call this after a grid is added to or removed from `grids`: what groundHeight remembers about them is then out of date. */
export function heightsChanged(grids: Map<string, Float32Array>) { foundGrids.get(grids)?.clear(); }

export const mercX = (lng: number) => (lng + 180) / 360;
export const mercY = (lat: number) => {
    const s = Math.sin(lat * Math.PI / 180);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};
export const lngFromMerc = (x: number) => x * 360 - 180;
/** The default vertical field of view in radians (36.87 degrees, as in MapLibre GL JS). */
export const FOV = 0.6435011087932844;
export const latFromMerc = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;

/**
 * The projection of a map: how a position turns into world coordinates, in which tile 0/0/0 is the square 0..1 with y
 * down, and back. Each map has its own (`Transform.proj`), and the tile workers take it by `name` with the options of a
 * GeoJSON source. A projection that a page registers (`addProjection` of MapLibre GL JS) can be one more of these.
 */
export interface Proj {
    /** The name, as in `projection.type` of the style. */
    name: string;
    x(lng: number, lat: number): number;
    y(lng: number, lat: number): number;
    lng(x: number, y: number): number;
    lat(x: number, y: number): number;
    /** Meters in one world unit at the latitude `lat`. */
    m(lat: number): number;
    /** The latitude of the top edge of the world square. */
    maxLat: number;
    /** Whether the world repeats east and west, so that copies of the world are drawn beside it. */
    wraps: boolean;
    /** For a projection of `addProjection`: its `definition` and its tile grid, which the tile workers and `{bbox}` take. */
    c?: {definition?: string; tileMatrixSet: TileMatrixSet};
}
export const MERCATOR: Proj = {name: 'mercator', x: mercX, y: (_, lat) => mercY(lat), lng: lngFromMerc, lat: (_, y) => latFromMerc(y), m: lat => EARTH_CIRCUMFERENCE * Math.cos(lat * Math.PI / 180), maxLat: MAX_LAT, wraps: true};
/**
 * The built-in projection `identity` of MapLibre GL JS 6: x is the longitude and y the latitude, tile 0/0/0 spans
 * -90..90 on both axes, its units count as meters, and the world does not repeat.
 */
export const IDENTITY: Proj = {name: 'identity', x: lng => (lng + 90) / 180, y: (_, lat) => (90 - lat) / 180, lng: x => x * 180 - 90, lat: (_, y) => 90 - y * 180, m: () => 180, maxLat: 90, wraps: false};
/**
 * The projections by name: `identity`, and those that the page registers with `addProjection` (in a tile worker, those
 * that it built with the projection handler; see projection-handler.ts). The registry is the same for every map of the
 * page, as in MapLibre GL JS.
 */
export const projections = new Map<unknown, Proj>([['identity', IDENTITY]]);
/** The projection of the name `type` of a style (Mercator for every other name, and for the globe, which draws Mercator past zoom 12). */
export const projectionOf = (type: unknown): Proj => projections.get(type) ?? MERCATOR;

/** A converter of a coordinate reference system, as proj4 makes one: `forward([lng, lat])` gives [x, y] in the units of the CRS, and `inverse` goes back. */
export interface ProjectionConverter { forward(position: number[]): number[]; inverse(position: number[]): number[] }
/** The square tile grid of a CRS: the top-left corner of tile 0/0/0 (`origin`, in the units of the CRS) and its width (`extentAtZoom0`). */
export interface TileMatrixSet {
    /** The top-left corner of tile 0/0/0, [x, y] in the units of the CRS. */
    origin: number[];
    /** The width of tile 0/0/0 in the units of the CRS. Each zoom level splits each tile in four. */
    extentAtZoom0: number;
}
/** A coordinate reference system for `addProjection`, as in MapLibre GL JS 6. */
export interface ProjectionCRS {
    /** The name, with a colon (`EPSG:3413`), as `projection.type` of the style gives it. */
    name: string;
    /** The converter between lng/lat and the coordinates of the CRS. */
    projection: ProjectionConverter;
    /** The tile grid of the tiles of the map, in the coordinates of the CRS. */
    tileMatrixSet: TileMatrixSet;
    /** The text that the projection handler of the tile workers turns into a converter, for GeoJSON sources (`importScriptInWorkers`). */
    definition?: string;
}
/**
 * A projection of the world for `addProjection` that has no tile grid: the map draws Mercator tiles in it, as it draws
 * `equal-earth`. MapLibre GL JS does not have this form.
 */
export interface FlatProjection {
    /** The name, with a colon (`ESRI:54009`, `custom:mollweide`), as `projection.type` of the style gives it. */
    name: string;
    /**
     * The converter between lng/lat (degrees) and x, y in meters on a sphere of radius 6,371,008.8 m, y to the north, as
     * proj4('EPSG:4326', definition) gives. The map calls `forward` with the longitude from its central meridian, from
     * -180 to 180, so the projection is centered on longitude 0. `inverse` gives null past the edge of the world.
     */
    projection: ProjectionConverter;
    /**
     * The body of `forward` in GLSL ES 3.00: it reads the floats `lng` and `lat` (degrees) and returns a `vec2` with the
     * same x and y as `forward`.
     */
    glsl: string;
    /**
     * The text from which the projection handler of the workers makes the same converter
     * (`self.setProjectionHandler()` in a script of `importScriptInWorkers`). With it, the map can render in a worker;
     * without it, the map renders on the main thread.
     */
    definition?: string;
}
/** Padding in CSS pixels: one number for all sides, or some of the sides. */
export type PaddingInput = number | Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
/**
 * The center and zoom that fit the box [west, south, east, north] into a view of `width` by `height` pixels, less
 * `pad` ([top, right, bottom, left]) on each side, as `cameraForBoxAndBearing` of MapLibre GL JS 6.17 does in Mercator.
 * The box is turned by `bearing` (degrees) before it is fitted. `shift` is the part of the padding that moves the
 * center, and `offset` ([x, y] in CSS pixels at the end) moves it further.
 */
export function fitBox([w, s, e, n]: number[], width: number, height: number, pad: number[], shift: number[], maxZoom: number, bearing = 0, [ox, oy] = [0, 0], P = MERCATOR) {
    // An east edge west of the west edge crosses the antimeridian: the box goes one world further east.
    const x0 = P.x(w, n), x1 = P.x(e < w ? e + 360 : e, s), y0 = P.y(w, n), y1 = P.y(e, s), dx = x1 - x0, dy = y1 - y0;
    const r = bearing * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), ac = Math.abs(c), as = Math.abs(sn);
    const zoom = Math.min(maxZoom, Math.log2(Math.min(Math.max(1, width - pad[1] - pad[3]) / Math.max(dx * ac + dy * as, 1e-12), Math.max(1, height - pad[0] - pad[2]) / Math.max(dx * as + dy * ac, 1e-12)) / 512));
    // Shift the center so the box sits in the middle of the area inside `shift` (along the turned axes), then by `offset`.
    const world = 512 * 2 ** zoom, px = (shift[3] - shift[1]) / 2, py = (shift[0] - shift[2]) / 2;
    const cx = (x0 + x1) / 2 - (ox + c * px - sn * py) / world, cy = (y0 + y1) / 2 - (oy + sn * px + c * py) / world;
    return {center: {lng: P.lng(cx, cy), lat: P.lat(cx, cy)}, zoom};
}
/** `PaddingInput` as [top, right, bottom, left]. */
export const sides = (p: PaddingInput = 0) => typeof p === 'number' ? [p, p, p, p] : [p.top ?? 0, p.right ?? 0, p.bottom ?? 0, p.left ?? 0];

export function toLngLat(v: LngLatLike): [number, number] {
    // (The casts are for the type check only: `Array.isArray` does not separate a readonly array from the objects.)
    return Array.isArray(v) ? v as [number, number] : ['lng' in v ? (v as {lng: number}).lng : (v as {lon: number}).lon, (v as {lat: number}).lat];
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Whether two tiles cover some of the same ground: one is the other, or contains it. */
export const touches = (a: TileID, b: TileID) => {
    const d = a.z - b.z;
    return a.w === b.w && (d >= 0 ? a.x >> d === b.x && a.y >> d === b.y : b.x >> -d === a.x && b.y >> -d === a.y);
};


/**
 * The name of the projection `type` of a style when it is a flat projection that the map draws from Mercator tiles
 * (reproject.ts), which uses the path of the globe. An `interpolate` on `zoom` between such a name and `mercator` has
 * that name, and its stops say where the map turns into Mercator (see `globeStops`).
 */
export const flatName = (type: unknown): string | undefined => Array.isArray(type) ? type.map(flatName).find(v => v) : type === 'equal-earth' || type === 'equirectangular' || flats.has(type) || /^(albers|lambert-conformal-conic) /.test(type as string) ? type as string : undefined;

/**
 * The `type` of the projection `p` of a style, which the rest of the map reads. A conic projection (`albers`,
 * `lambert-conformal-conic`) gets its `center` and its `parallels` in the name, after a space each
 * (`albers -96,37.5 29.5,45.5`): two maps with other parallels then have other names, and the engine worker makes the
 * projection from the name alone (`conic` of reproject.ts, which fills in the defaults and checks the values).
 */
export const typeOf = (p?: {type?: unknown; center?: unknown; parallels?: unknown} | null) => p?.type === 'albers' || p?.type === 'lambert-conformal-conic' ? `${p.type} ${p.center ?? ''} ${p.parallels ?? ''}` : p?.type;

/**
 * A flat projection. `f` takes the longitude from the central meridian `l` and the latitude `p`, in radians, to x and
 * y on the plane in radii. `glsl` is the body of the same function in GLSL: it reads the floats `l` and `p` and returns
 * a vec2. A projection of `addProjection` that reprojects Mercator tiles (see `flatOf` of reproject.ts) also has the inverse
 * `i` (x and y in radii to `l` and `p`), the GLSL `pre` that comes before that body, and its `definition` `d`. A conic
 * projection (`conic` of reproject.ts) has the fixed central meridian `m` and the latitude `p0` of its `center` in
 * degrees; the others take the longitude of the center of the view. A Lambert conformal conic projection draws only the
 * hemisphere of its parallels, which `cut` names: 1 for the north and -1 for the south (see `cutAt` of reproject.ts).
 */
export interface Flat { f(l: number, p: number): number[]; glsl: string; i?(x: number, y: number): [number, number]; pre?: string; d?: string; m?: number; p0?: number; cut?: number }
/**
 * The projections of `addProjection` without a `tileMatrixSet`, which the map draws from Mercator tiles, by name: on the
 * page those that crs-page.ts has checked, and in an engine worker those that it made from their `definition` with the
 * projection handler (`flatIn` of reproject.ts). The built-in ones are `PROJECTIONS` of reproject.ts.
 */
export const flats = new Map<unknown, Flat>();

/**
 * The y of the latitude `lat` (degrees) on the plane of the flat projection `name` (see `flatName`), in radii of the
 * sphere: the formula of `PROJECTIONS` of reproject.ts at the central meridian, here so that `constrain` has it before
 * that part has loaded.
 */
export const flatY = (name: string, lat: number) => {
    const p = lat * Math.PI / 180, t = Math.asin(Math.sqrt(3) / 2 * Math.sin(p)), q = t * t, own = flats.get(name);
    return own ? own.f(0, p)[1] : name === 'equirectangular' ? p : t * (1.340264 - 0.081106 * q + q * q * q * (0.000893 + 0.003796 * q));
};

/**
 * How much of a globe the projection `type` of a style draws, as stops [zoom, globeness, ...] (1 is the globe, 0 is
 * Mercator), or null for Mercator. `globe` turns into Mercator between zoom 11 and 12, as in MapLibre GL JS. The flat
 * projections `equal-earth` and `equirectangular` turn into Mercator between zoom 4 and 8, as
 * `['interpolate', ['linear'], ['zoom'], 4, name, 8, 'mercator']` does, because their shape differs more from
 * Mercator than the globe's does at zoom 11 (#2771). An `interpolate` on `zoom` between the names gives its stops;
 * another expression gives the stops of `globe`.
 */
export function globeStops(type: unknown): number[] | null {
    if (type === 'globe') return [11, 1, 12, 0];
    if (typeof type == 'string' && flatName(type)) return [4, 1, 8, 0];
    if (type === 'vertical-perspective') return [0, 1];
    if (!Array.isArray(type)) return null;
    if (type[0] === 'interpolate' && type[2]?.[0] === 'zoom') {
        const stops: number[] = [];
        for (let i = 3; i + 1 < type.length; i += 2) stops.push(+type[i], type[i + 1] === 'mercator' ? 0 : 1);
        return stops.every(Number.isFinite) && stops.some((v, i) => i % 2 && v) ? stops : null;
    }
    return [11, 1, 12, 0];
}

/**
 * Camera state plus the pure maths that turns it into screen positions.
 * No DOM access: the same class runs in the browser, a worker and on the server.
 */
export class Transform {
    width = 0;
    height = 0;
    lng = 0;
    lat = 0;
    zoom = 0;
    bearing = 0;
    /** Camera tilt in degrees: 0 looks straight down. */
    pitch = 0;
    /** The turn of the camera about its line of sight in degrees (`roll`, as in MapLibre GL JS): the picture turns the other way about the map center on the screen. */
    roll = 0;
    minZoom = -2;
    maxZoom = 22;
    maxPitch = 60;
    minPitch = 0;
    /**
     * Space at the edges (top, right, bottom, left, in pixels) covered by other things, such as a side panel. The map
     * center, and the point the camera looks at, sit in the middle of what is left.
     */
    padding: [number, number, number, number] = [0, 0, 0, 0];
    /** Where on screen the map center is drawn. */
    get cx() { return this.width / 2 + (this.padding[3] - this.padding[1]) / 2; }
    get cy() { return this.height / 2 + (this.padding[0] - this.padding[2]) / 2; }
    /** If set, the view is kept inside this box: west, south, east, north. */
    maxBounds: [number, number, number, number] | null = null;
    /**
     * Whether copies of the world are drawn beside it (`renderWorldCopies`). Without them, as in MapLibre GL JS, the view
     * stays inside -180..180 as if that were `maxBounds`, tiles of other copies are left out, and `project` does not wrap.
     */
    worldCopies = true;
    /** Whether copies of the world are drawn: `worldCopies`, in a projection whose world repeats. */
    get copies() { return this.worldCopies && this.proj.wraps; }
    /** The projection (see `Proj`). */
    proj: Proj = MERCATOR;
    /** The world position of the map center (see `Proj`). */
    get mx() { return this.proj.x(this.lng, this.lat); }
    get my() { return this.proj.y(this.lng, this.lat); }
    /** Raster tiles are filtered anisotropically when the pitch is above this many degrees (`setAnisotropicFilterPitch`). */
    aniso = 20;

    /**
     * With 3D terrain: the height of the ground at the map center, in (exaggerated) meters. The camera looks at that
     * point rather than at sea level, so it rides over mountains instead of ending up inside them.
     */
    elevation = 0;
    /**
     * The height of the ground above the map center in pixels without 3D terrain: 0, or below the center when the
     * center has a height of its own (`setCenterElevation`), since the ground is then at sea level.
     */
    get flatZ() { return this.heightAt ? 0 : -this.elevation * this.pixelsPerMetre; }
    /**
     * A plane `z` pixels above the map center, kept at least 1% of the camera distance above or below the camera. A camera
     * in the plane (at a pitch of 90 on the ground) sees it as a line, and every pixel would map to one point.
     */
    private apart(z: number) {
        const d = this.cameraDistance, c = d * Math.cos(this.pitch * Math.PI / 180);
        return Math.abs(c - z) < 0.01 * d ? c + (z > c ? 0.01 : -0.01) * d : z;
    }
    /**
     * With 3D terrain: (exaggerated) ground height in meters at a mercator position, used to lift labels onto the surface.
     * `unknown` is the height to return where no elevation tile covers the position, in meters before exaggeration (the
     * page's `heightAt` multiplies it by the exaggeration). It defaults to the height of the map center.
     */
    heightAt?: (mx: number, my: number, unknown?: number) => number;
    /** With 3D terrain: the lowest and highest ground in view, in the same meters. Tile selection covers both extremes. */
    groundRange?: [number, number];
    /** With 3D terrain: the lowest ground of the elevation tile under the center, in the same meters (see `farZ`). */
    lowUnder?: number;

    /** The globe (globe.ts) once it has loaded, and the stops of the projection (see `globeStops`). */
    globe?: typeof import('./globe.ts') & {
        /** In a flat projection (reproject.ts): the shape of the plane at a Mercator position, for symbols on the ground (`groundSteps` of placement.ts). */
        stretch?(tr: Transform, mx: number, my: number): number[];
        /** In a flat projection: its GLSL, the function `flatOf(l, p)`. */
        FLAT_GLSL?: string;
        /** In a flat projection: `f` of `Flat`, the longitude from the central meridian and the latitude in radians to x and y in radii. */
        plane?: Flat['f'];
        /** In a conic projection: the latitude of its `center` (see `scaleLat`). */
        p0?: number;
        /** In a conic projection: keeps its world in view (`keep` of reproject.ts). */
        keep?(tr: Transform, keepZoom: boolean): void;
    };
    globeStops: number[] | null = null;
    /** The name of the flat projection of the style (`flatName`), which `constrain` keeps in view. */
    flat?: string;
    /** How much of a globe is drawn at this zoom: 1 is the globe, 0 is Mercator (and always 0 until globe.ts has loaded). */
    get globeness() { return this.globe ? globenessAt(this.globeStops, this.zoom) : 0; }

    get worldSize() { return TILE_SIZE * 2 ** this.zoom; }
    private get angle() { return -this.bearing * Math.PI / 180; }
    /** The angle on the screen, in degrees, by which the map is turned with the bearing and the roll at a pitch of 0. */
    get turn() { return this.bearing + this.roll; }
    /** Screen pixels from the map center turned by the roll (`back` turns them back): the roll turns the picture about the map center. */
    rolled(x: number, y: number, back = false): [number, number] {
        const r = (back ? -this.roll : this.roll) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        return [c * x + s * y, c * y - s * x];
    }

    set(center: LngLatLike | undefined, zoom?: number, bearing?: number, pitch?: number, roll?: number) {
        if (pitch !== undefined) this.pitch = clamp(pitch, this.minPitch, Math.min(MAX_PITCH, this.maxPitch));
        const lat0 = this.lat;
        if (center) {
            [this.lng, this.lat] = toLngLat(center);
            // A longitude of many worlds keeps no fraction of a degree, and the tile cover would never reach its end (#3557). The
            // same place in the first world is the same view, and a longitude within a million degrees stays as it is given.
            if (Math.abs(this.lng) > 1e6) this.lng = ((this.lng + 180) % 360 + 360) % 360 - 180;
        }
        // On the globe a new center without a zoom keeps the size of the globe on the screen, and the zoom changes
        // with the latitude instead, as in MapLibre GL JS. (`constrain` applies the floor of the zoom after it has kept
        // a flat world in view, which can move the center back and the zoom with it; #2816.)
        if (zoom !== undefined) this.zoom = clamp(zoom, this.minZoom, this.maxZoom);
        else if (center && globenessAt(this.globeStops, this.zoom)) this.zoom = Math.min(this.zoom + keepSize(this.scaleLat(lat0), this.scaleLat()), this.maxZoom);
        this.constrain(zoom !== undefined);
        if (bearing !== undefined) this.bearing = ((bearing + 180) % 360 + 360) % 360 - 180;
        // (As in MapLibre GL JS, the roll is kept as it is given; an animation takes the shorter way.)
        if (roll !== undefined) this.roll = roll;
    }

    /**
     * The latitude whose scale of Mercator the plane of a flat projection or the globe has at the center (`frame` of
     * reproject.ts and of globe.ts): the latitude `lat` of the center. A conic projection takes the latitude of its
     * `center` instead (`p0` of `Flat`) while it is not mixed with Mercator, and the mix goes from one to the other: a
     * move of the center then changes neither the size of its world nor the zoom.
     */
    scaleLat(lat = this.lat) { const p0 = this.globe?.p0; return p0 === undefined ? lat : p0 + (lat - p0) * (1 - globenessAt(this.globeStops, this.zoom)); }

    /** The lowest zoom: `minZoom`, or the zoom at which the world is as tall as the view (not on a globe, which can be smaller than the view). */
    // (A world that does not repeat, as that of `identity`, can be less tall than the view, as in MapLibre GL JS.)
    get zoomFloor() { return globenessAt(this.globeStops, this.minZoom) || !this.proj.wraps ? this.minZoom : Math.max(this.minZoom, Math.log2(this.height / TILE_SIZE)); }

    /** Keeps the view on the map, and inside `maxBounds` if there are any (as MapLibre GL JS does). */
    /** A function that replaces this constraint (`setTransformConstrain` of the compat entry). */
    customConstrain?: ((tr: Transform) => void) | null;
    constrain(keepZoom = false) {
        if (this.customConstrain) return this.customConstrain(this);
        // As in MapLibre, the view does not go past the top or the bottom of the world (when the world is taller than the view).
        // (A latitude that needs no change is left exactly as it was given.)
        // A flat projection keeps the world in view as Mercator does: the center stays at the equator while the world
        // is less tall than the view, and the top or the bottom of the world does not come inside the view (#2815,
        // #2816). The center moves to the latitude `lo`, which bisection finds: the farthest from the equator, up to the
        // latitude of the center, at which the world reaches past the half of the view.
        // With `keepZoom` (a zoom that is passed) the zoom stays. Otherwise the size of the world stays: a drag that
        // lowers the zoom as it moves the center to a pole gets that zoom back when the center comes back. (This comes
        // before the floor of the zoom, which the zoom that comes back can be above.)
        // (A conic projection, whose name has a space, keeps its world in view on the plane once reproject.ts has loaded.)
        if (this.flat?.includes(' ')) { if (globenessAt(this.globeStops, this.zoom)) this.globe?.keep?.(this, keepZoom); }
        else if (this.flat && globenessAt(this.globeStops, this.zoom)) {
            const Y = (lat: number) => flatY(this.flat!, lat), cos = (lat: number) => Math.cos(Math.min(lat, MAX_LAT) * Math.PI / 180), abs = Math.abs(this.lat);
            const out = (lat: number) => Y(lat) + this.height / 2 / (this.worldSize / (2 * Math.PI * cos(keepZoom ? lat : abs))) > Y(90);
            if (out(abs)) {
                let lo = 0, hi = abs;
                for (let i = 0, fits = !out(0); i < 40 && fits; i++) { const m = (lo + hi) / 2; if (out(m)) hi = m; else lo = m; }
                if (!keepZoom) this.zoom += keepSize(this.lat, lo);
                this.lat = Math.sign(this.lat) * lo;
            }
        }
        // The world is never less tall than the view: the zoom stops there (as in MapLibre).
        this.zoom = Math.max(this.zoom, this.zoomFloor);
        // (On a globe the center only stays between the latitudes that Mercator reaches. MapLibre does not keep a globe
        // inside maxBounds either.)
        // (The stops decide this, also before globe.ts has loaded, so that a camera at the start is not moved.)
        if (globenessAt(this.globeStops, this.zoom)) {
            // The center reaches the pole only while the area past the edge of Mercator fits in the view, and eases back
            // to that edge as it outgrows it (MapLibre's _getMaxLatitude).
            const area = (90 - MAX_LAT) * Math.PI / 180, areaPx = this.worldSize / (2 * Math.PI * Math.cos(MAX_LAT * Math.PI / 180)) * area, reach = Math.min(this.width, this.height) / 2;
            // (The center stops a millionth of a degree short of the pole, where the Mercator y of the center, which
            // the view uses, is infinite.)
            const centrePx = Math.min(areaPx, reach) * clamp(1 - (areaPx - reach) / (reach * 3), 0, 1), max = Math.min(MAX_LAT + area * centrePx / areaPx * 180 / Math.PI, 90 - 1e-6);
            this.lat = clamp(this.lat, -max, max);
            return;
        }
        const P = this.proj, L = P.maxLat;
        // A world that does not repeat (`identity`, a projection of `addProjection`) only keeps the center inside its
        // square when there are no bounds, and the view can show the space around the square, as MapLibre's
        // constrainToWorldSquare does.
        if (!P.wraps && !this.maxBounds) {
            const x = this.mx, y = this.my, cx = clamp(x, 0, 1), cy = clamp(y, 0, 1);
            if (cx !== x || cy !== y) [this.lng, this.lat] = this.toLngLat(cx, cy);
            return;
        }
        const half = Math.min(0.5, this.height / 2 / this.worldSize), y = P.y(this.lng, this.lat = clamp(this.lat, -L, L)), inside = clamp(y, half, 1 - half);
        // (In a CRS the latitude alone does not move the center along y: the box of `maxBounds` below keeps it inside.)
        if (inside !== y && !P.c) this.lat = P.lat(this.mx, inside);
        // (Without copies, the world of the projection: -180..180 in Mercator.)
        const W = P.lng(1, 0.5) - 1e-10, b = this.maxBounds ?? (this.copies ? null : [-W, -L, W, L]);
        if (!b) return;
        // As MapLibre's Mercator transform does, the view stays inside the bounds: the canvas less the padding, as if
        // there were no bearing and no pitch. When the bounds are smaller than that, the zoom rises until they fill it,
        // centered on them (and can then go past maxZoom, as in MapLibre).
        const [pt, pr, pb, pl] = this.padding, vw = this.width - pl - pr, vh = this.height - pt - pb;
        // As in MapLibre, both edges are wrapped into one world, and an east edge west of the west edge (bounds that
        // cross the antimeridian) lies one world further east. The center is then wrapped to the copy nearest the bounds.
        const ws = this.worldSize, wrap = (v: number, lo: number) => { const r = ((v - lo) % ws + ws) % ws + lo; return r === lo ? lo + ws : r; };
        const x0 = wrap(P.x(b[0], b[3]) * ws, 0), y0 = P.y(b[0], b[3]) * ws, y1 = P.y(b[2], b[1]) * ws;
        let x1 = wrap(P.x(b[2], b[1]) * ws, 0);
        if (x1 <= x0) x1 += ws;
        const sx = x1 - x0 < vw ? vw / (x1 - x0) : 0, sy = y1 - y0 < vh ? vh / (y1 - y0) : 0;
        const xw = this.copies ? wrap(this.mx * ws, (x0 + x1 - ws) / 2) : this.mx * ws;
        let x = xw, y2 = this.my * ws;
        if (sx || sy) {
            if (sx) x = (x0 + x1) / 2;
            if (sy) y2 = (y0 + y1) / 2;
            this.zoom += Math.log2(Math.max(sx, sy));
        } else {
            const w = vw / 2, h = vh / 2;
            x = x - w < x0 ? x0 + w : x + w > x1 ? x1 - w : x;
            y2 = y2 - h < y0 ? y0 + h : y2 + h > y1 ? y1 - h : y2;
        }
        // As in MapLibre, a center that moves is wrapped into (-180, 180].
        const dy = y2 !== this.my * ws;
        const nx = x === xw ? this.mx : x / ws;
        if (dy || P.c && x !== xw) this.lat = P.lat(nx, y2 / ws);
        if (x !== xw || dy) { const l = ((P.lng(nx, y2 / ws) + 180) % 360 + 360) % 360 - 180; this.lng = l === -180 ? 180 : l; }
    }

    /** The vertical field of view in radians: 36.87 degrees by default, as in MapLibre GL JS (`setVerticalFieldOfView` of the compat entry). */
    fov = FOV;
    /** Distance from the camera to the map center in pixels, from the vertical field of view. */
    get cameraDistance() { return 0.5 / Math.tan(this.fov / 2) * this.height; }
    /** Pixels per meter of height at the map center. */
    get pixelsPerMetre() { return this.worldSize / this.proj.m(this.lat); }

    /**
     * The camera model, shared by every projection below. A point (dx, dy) pixels from the center on the map plane
     * (and z pixels above the height of the ground at the center) is rotated by the bearing, tilted by the pitch, seen in perspective from
     * `cameraDistance` away, then turned by the roll about the map center on the screen. With no pitch this reduces to the plain 2D rotation.
     * `tileProjector` repeats these steps for many points: change both together.
     */
    private view(dx: number, dy: number, z = 0, out?: [number, number, number]): [number, number, number] {
        const a = this.angle, cos = Math.cos(a), sin = Math.sin(a), p = this.pitch * Math.PI / 180, d = this.cameraDistance;
        const rx = cos * dx - sin * dy, ry = sin * dx + cos * dy;
        const depth = d - ry * Math.sin(p) - z * Math.cos(p), k = d / depth;
        const o = out ?? [0, 0, 0];
        let x = rx * k, y = (ry * Math.cos(p) - z * Math.sin(p)) * k;
        if (this.roll) [x, y] = this.rolled(x, y);
        o[0] = x + this.cx; o[1] = y + this.cy; o[2] = depth;
        return o;
    }

    /**
     * The pixels from the map center up to the horizon on the screen, as MapLibre GL JS draws it (`getMercatorHorizon`):
     * a little below the true horizon, so that the ground ends at a finite distance.
     */
    horizon(): number {
        const p = this.pitch * Math.PI / 180;
        return this.cameraDistance * Math.min(0.85 * Math.tan(Math.PI / 2 - p), Math.tan((89.25 * Math.PI / 180) - p));
    }

    /**
     * Above a pitch of 90, when the camera is below the plane `z` pixels above the map center: the pixels from the map
     * center down to the screen line above which the camera sees that plane from below. It mirrors `horizon` at 180 less
     * the pitch, so that the ground ends a little before the line where the view rays turn upward. Otherwise null: the
     * camera is above the plane and sees it below `horizon`.
     */
    underside(z = this.flatZ): number | null {
        const p = this.pitch, R = Math.PI / 180, d = this.cameraDistance;
        return p > 90 && d * Math.cos(p * R) < this.apart(z) ? d * Math.min(0.85 * Math.tan((p - 90) * R), Math.tan((p - 90.75) * R)) : null;
    }

    /**
     * How much larger a thing at the mercator position is drawn than the same thing at the map center: the camera
     * distance over the depth of the point (MapLibre's `cameraToCenterDistance / signedDistanceFromCamera`).
     */
    perspectiveAt(mx: number, my: number): number {
        const z = this.heightAt ? (this.heightAt(mx, my) - this.elevation) * this.pixelsPerMetre : this.flatZ, ws = this.worldSize;
        return this.cameraDistance / this.view((mx - this.mx) * ws, (my - this.my) * ws, z)[2];
    }

    /** Mercator [0..1] coordinates to screen pixels (on the ground surface, with 3D terrain). */
    mercToScreen(mx: number, my: number): [number, number] {
        const z = this.heightAt ? (this.heightAt(mx, my) - this.elevation) * this.pixelsPerMetre : this.flatZ;
        const ws = this.worldSize, flat = this.view((mx - this.mx) * ws, (my - this.my) * ws, z);
        if (this.globeness) { const [x, y] = this.globe!.toScreen(this, mx, my, this.heightAt ? this.heightAt(mx, my) : this.elevation, flat); return [x, y]; }
        return [flat[0], flat[1]];
    }

    /**
     * Screen pixels to the mercator position on the ground under them (`z` pixels above the height of the map center).
     * With `exact`, the point is where the view ray meets that plane, as in MapLibre GL JS: above the horizon it is
     * behind the camera. Without it, the point is kept on the ground in view (see below), for the tile cover and the bounds.
     */
    screenToMerc(px: number, py: number, z = this.flatZ, exact = false): [number, number] {
        if (this.globeness) return this.globe!.toMerc(this, px, py, this.elevation + z / this.pixelsPerMetre);
        // `exact` takes the plane itself, as MapLibre GL JS does: near a pitch of 90 a plane moved by `apart` gives
        // another point (#1907). A camera in the plane sees it as a line, and a ray along it gives the camera.
        if (!exact) z = this.apart(z);
        const ws = this.worldSize, a = this.angle, cos = Math.cos(a), sin = Math.sin(a), p = this.pitch * Math.PI / 180, d = this.cameraDistance;
        let sx = px - this.cx, ry0 = py - this.cy;
        if (this.roll) [sx, ry0] = this.rolled(sx, ry0, true);
        const cp = Math.cos(p), sp = Math.sin(p), floor = d * Math.min(0.02, 0.1 * Math.abs(cp)), under = this.underside(z);
        // Invert the perspective for a point on that plane. Above the horizon there is no ground: a point there is taken
        // on the horizon, and the floor keeps planes above the map center (with 3D terrain) below their own horizon.
        // A camera below the plane sees it above the line of `underside`, and a point below that line is taken on it.
        const sy = exact ? ry0 : under !== null ? Math.min(ry0, under) : Math.max(ry0, -this.horizon());
        const denom = exact ? cp * d + sy * sp || 1e-9 : under !== null ? Math.min(cp * d + sy * sp, -floor) : Math.max(cp * d + sy * sp, floor);
        const along = exact && Math.abs(denom) < 1e-9 * d && Math.abs(cp * d - z) < 1e-9 * d;
        const ry = along ? d * sp : (sy * (d - z * cp) + d * z * sp) / denom, rx = along ? 0 : sx * (d - ry * sp - z * cp) / d;
        return [this.mx + (cos * rx + sin * ry) / ws, this.my + (-sin * rx + cos * ry) / ws];
    }

    /**
     * Screen pixels to the mercator position of the ground actually seen there: with 3D terrain, the nearest point
     * of the surface along the view ray.
     */
    screenToGround(px: number, py: number): [number, number] {
        if (!this.heightAt) return this.screenToMerc(px, py);
        return this.screenToMerc(px, py, (this.groundHeight(px, py) - this.elevation) * this.pixelsPerMetre);
    }

    /** The height in metres of the ground seen at screen pixels, with 3D terrain (see `screenToGround`). */
    private groundHeight(px: number, py: number): number {
        // Walk the view ray from the highest ground down to the lowest and stop where it first goes under the surface,
        // then narrow that step down. (Raising or lowering the assumed plane moves along the ray.) A step covers at most
        // one pixel of the world on the ground, so that a crest one cell of the elevation data wide is not stepped
        // over (#1488); MapLibre GL JS walks its ray the same way, in steps of 4 pixels.
        const ppm = this.pixelsPerMetre, [lo, hi] = this.groundRange ?? [this.elevation, this.elevation];
        // The walk takes its points between the two ends, since the ray is straight; the narrowing asks for each point.
        const at = (h: number) => this.screenToMerc(px, py, (h - this.elevation) * ppm);
        const heightAt = this.heightAt!, below = (h: number) => { const m = at(h); return heightAt(m[0], m[1]) >= h; };
        const p = at(hi), q = at(lo), n = clamp(Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) * this.worldSize), 96, 4096);
        let a = hi + 1, b = lo - 1;
        for (let i = 1; i <= n; i++) {
            const t = i / n, h = hi + (lo - hi) * t;
            if (heightAt(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) >= h) { b = h; break; }
            a = h;
        }
        for (let i = 0; i < 12; i++) { const mid = (a + b) / 2; if (below(mid)) b = mid; else a = mid; }
        return (a + b) / 2;
    }

    /**
     * With 3D terrain: whether the ground hides a point on the surface (a label behind a ridge, say) from the camera, or
     * the point `h` m high there (a label that `symbol-height-offset` lifts).
     */
    occluded(mx: number, my: number, h = this.heightAt?.(mx, my) ?? 0): boolean {
        if (!this.heightAt || this.pitch < 1 || this.globeness) return false;
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, ws = this.worldSize, ppm = this.pixelsPerMetre, a = this.angle;
        // The camera sits back from the map center along the view direction, above the ground there.
        const back = d * Math.sin(p) / ws, camX = this.mx + Math.sin(a) * back, camY = this.my + Math.cos(a) * back;
        const camH = this.elevation + d * Math.cos(p) / ppm, slack = (camH - this.elevation) * 0.008;
        for (let i = 1; i < 40; i++) {
            const t = i / 40 * 0.98; // stop short of the point itself
            if (this.heightAt(camX + (mx - camX) * t, camY + (my - camY) * t) > camH + (h - camH) * t + slack) return true;
        }
        return false;
    }

    /** The screen's corners on the ground: one quad on flat ground, two (lowest and highest ground in view) with 3D terrain. */
    private footprints(): [number, number][][] {
        // Ground level with the camera has no sensible footprint, so a height is kept well below the camera, or well above
        // it when the camera is below the lowest ground (above a pitch of 90).
        const ppm = this.pixelsPerMetre, d = this.cameraDistance, cam = d * Math.cos(this.pitch * Math.PI / 180), gap = 0.4 * Math.max(Math.abs(cam), 0.01 * d);
        const zs = this.groundRange ? this.groundRange.map(h => (h - this.elevation) * ppm) : [this.flatZ], below = zs[0] < cam;
        const planes = zs.map(z => below ? Math.min(cam - gap, z) : Math.max(cam + gap, z));
        // Without 3D terrain, as the bottom edge of the view nears the horizon (within 15°), the area also covers a plane
        // up to 500 m above the center (at most at the camera, which `screenToMerc` keeps apart), so that the tiles
        // behind the bottom edge whose buildings rise into view stay (MapLibre GL JS's getElevationForTileCulling; #2719).
        const near = clamp((15 - 89.25 + this.pitch + this.fov * 90 / Math.PI) / 15, 0, 1);
        if (!this.groundRange && near && below) planes.push(Math.min(cam, near * 500 * ppm));
        return planes.map(z => this.screenArea(z).map(([x, y]) => this.screenToMerc(x, y, z)));
    }

    /**
     * The corners of the screen. With a roll, the horizon (or the line of `underside` for the plane `z`) crosses the
     * screen at a slant: the area is then the screen less the part beyond that line, with up to five corners.
     */
    private screenArea(z: number): number[][] {
        const c = [[0, 0], [this.width, 0], [this.width, this.height], [0, this.height]];
        if (!this.roll) return c;
        const under = this.underside(z), lim = under ?? -this.horizon(), s = under === null ? 1 : -1, out: number[][] = [];
        const u = c.map(([x, y]) => this.rolled(x - this.cx, y - this.cy, true));
        u.forEach((a, i) => {
            const b = u[(i + 1) % 4], fa = s * (a[1] - lim), fb = s * (b[1] - lim);
            if (fa >= 0) out.push(a);
            if (fa * fb < 0) out.push([a[0] + (b[0] - a[0]) * fa / (fa - fb), lim]);
        });
        return (out.length > 2 ? out : u).map(([x, y]) => { const [sx, sy] = this.rolled(x, y); return [sx + this.cx, sy + this.cy]; });
    }

    /** A point in a tile (tile units, optional height in meters) to screen pixels. */
    /**
     * Tile units to screen pixels. The third value is the distance from the camera, in pixels along the view direction.
     * With `out`, the result is written into it and it is returned (on the globe, a new array is still made).
     */
    projectTile(id: TileID, x: number, y: number, metres?: number, out?: [number, number, number]): [number, number, number] {
        const ws = this.worldSize, n = 2 ** id.z, s = ws / n / EXTENT;
        metres ??= this.heightAt ? this.heightAt((id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n) : this.globeness ? this.elevation : 0;
        if (this.globeness) {
            const flat = this.view((id.x + id.w * n) * ws / n - this.mx * ws + x * s, id.y * ws / n - this.my * ws + y * s, (metres - this.elevation) * this.pixelsPerMetre);
            return this.globe!.toScreen(this, (id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n, metres, flat);
        }
        return this.view((id.x + id.w * n) * ws / n - this.mx * ws + x * s, id.y * ws / n - this.my * ws + y * s, (metres - this.elevation) * this.pixelsPerMetre, out);
    }

    /** The distances of the near and the far plane from the camera, in pixels (the w of a point in clip space). */
    depthRange(): [number, number] {
        const p = this.pitch * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p), d = this.cameraDistance;
        // With 3D terrain, ground far below the map center is seen from higher up and so reaches further away.
        const drop = this.groundRange ? Math.max(0, this.elevation - this.groundRange[0]) * this.pixelsPerMetre : Math.max(0, -this.flatZ);
        // The far plane reaches the ground at the top of the screen or at the horizon, whichever is nearer (and at least 4
        // times the camera distance, for buildings beyond that ground at a low pitch).
        const top = Math.min(this.up, Math.max(0, this.horizon())), reach = cp * d - top * sp > 1e-6 ? d + top * d * sp / (cp * d - top * sp) : 100 * d;
        const far = Math.min(100 * d, Math.max(4 * d, reach * 1.01) * (1 + drop / (d * Math.max(cp, 1e-3))));
        // At least MapLibre GL JS's far plane (`farZ`, for a plane 100 m below the camera), so the tiles reach as far as
        // its ground does at a high pitch (#2211).
        return [d / 10, this.globeness ? far : Math.max(far, this.farZ())];
    }

    /** The pixels from the map center up to the farthest corner of the screen, along the up of the camera (`cy` without a roll). */
    private get up() {
        const w = this.width, h = this.height;
        return this.roll ? Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => -this.rolled(x - this.cx, y - this.cy, true)[1])) : this.cy;
    }

    /**
     * The near and far distances of MapLibre GL JS's fog (its fog matrix): the near one is the camera's distance to sea
     * level along the view, and the far one is its far plane (`farZ`).
     */
    fogRange(): [number, number] {
        const p = Math.min(this.pitch, 89.25) * Math.PI / 180, d = this.cameraDistance;
        return [Math.max(d / 2, d + this.elevation * this.pixelsPerMetre / Math.cos(p)), this.farZ()];
    }

    /**
     * MapLibre GL JS's far plane (_calculateNearFarZ). It is worked out for the lowest of the ground under the center, the
     * lowest ground of the elevation tile there (`lowUnder`) and a plane 100 m below the camera, so at a high pitch the
     * ground reaches a little above the horizon line.
     */
    farZ(): number {
        const p = this.pitch * Math.PI / 180, lp = Math.min(p, 89.25 * Math.PI / 180), d = this.cameraDistance, h = this.horizon();
        const near = Math.max(d / 2, d + this.elevation * this.pixelsPerMetre / Math.cos(lp)), oy = this.cy - this.height / 2;
        const low = Math.min(this.elevation, this.lowUnder ?? this.elevation, Math.cos(p) * d / this.pixelsPerMetre + this.elevation - 100);
        const plane = low < 0 ? near - low * this.pixelsPerMetre / Math.cos(lp) : near;
        const ground = Math.PI / 2 + p, far = (a: number) => Math.sin(a) * plane / Math.sin(clamp(Math.PI - ground - a, 0.01, Math.PI - 0.01));
        const ha = Math.atan(h / d), min = (90 - 89.25) * Math.PI / 180;
        // (As in MapLibre GL JS, a roll widens the field of view above the center by the turned size of the screen.)
        const r = this.roll * Math.PI / 180, wide = (Math.abs(Math.cos(r)) * this.height + Math.abs(Math.sin(r)) * this.width) / this.height;
        const top = Math.min(far(this.fov * wide * (0.5 + oy / this.height)), far(ha > min ? 2 * ha * (0.5 + oy / (h * 2)) : min));
        return (Math.sin(lp) * top + plane) * 1.01;
    }

    /**
     * The pixels from the map center up to where flat ground at the center's height meets MapLibre GL JS's far plane
     * (`farZ`), which is where it stops drawing the ground; at least `horizon`.
     */
    groundTop(): number {
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, h = this.horizon();
        return p <= 0 || p >= Math.PI / 2 ? h : Math.max(h, d * Math.cos(p) * (1 - d / this.farZ()) / Math.sin(p));
    }

    /** Tile units (x, y) and meters (z) to clip space, as a column-major 4x4 matrix for the GPU. */
    tileMatrix4(id: TileID): Float32Array {
        const ws = this.worldSize, n = 2 ** id.z, s = ws / n / EXTENT;
        const a = this.angle, cos = Math.cos(a), sin = Math.sin(a), p = this.pitch * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p);
        const d = this.cameraDistance, ppm = this.pixelsPerMetre;
        const ox = (id.x + id.w * n) * ws / n - this.mx * ws, oy = id.y * ws / n - this.my * ws;
        const tx = cos * ox - sin * oy, ty = sin * ox + cos * oy, kx = 2 * d / this.width, ky = -2 * d / this.height;
        // A tight depth range (everything visible at the steepest pitch fits) keeps depth precise even in a 16-bit buffer.
        // With 3D terrain, ground far below the map center is seen from higher up and so reaches further away.
        const [near, far] = this.depthRange(), A = (far + near) / (far - near), B = -2 * far * near / (far - near);
        // Rows: X = kx * xc, Y = ky * yc, W = depth, Z = A * depth + B (so Z/W runs -1..1 from near to far).
        const X = [cos * s * kx, -sin * s * kx, 0, tx * kx];
        const Y = [sin * s * cp * ky, cos * s * cp * ky, -ppm * sp * ky, ty * cp * ky];
        const W = [-sin * s * sp, -cos * s * sp, -ppm * cp, d - ty * sp];
        // The ground at the map center sits at height `elevation`: shift everything down by that much.
        Y[3] -= Y[2] * this.elevation; W[3] -= W[2] * this.elevation;
        // The roll turns the picture about the map center (the rows are in pixels times kx and ky).
        if (this.roll) for (let i = 0; i < 4; i++) { const [x, y] = this.rolled(X[i] / kx, Y[i] / ky); X[i] = x * kx; Y[i] = y * ky; }
        // Padding moves the point the camera looks at away from the middle of the screen.
        const px = (this.cx - this.width / 2) * 2 / this.width, py = (this.cy - this.height / 2) * 2 / this.height;
        for (let i = 0; i < 4; i++) { X[i] += W[i] * px; Y[i] -= W[i] * py; }
        const Z = [A * W[0], A * W[1], A * W[2], A * W[3] + B];
        return new Float32Array([X[0], Y[0], Z[0], W[0], X[1], Y[1], Z[1], W[1], X[2], Y[2], Z[2], W[2], X[3], Y[3], Z[3], W[3]]);
    }

    /** A world position (see `Proj`) as [lng, lat]. */
    toLngLat(x: number, y: number): [number, number] { return [this.proj.lng(x, y), this.proj.lat(x, y)]; }

    project(lng: number, lat: number): [number, number] {
        // Pick the world copy nearest the center so markers stay put across the antimeridian.
        let mx = this.proj.x(lng, lat);
        const cx = this.mx;
        if (this.copies) mx += Math.round(cx - mx);
        return this.mercToScreen(mx, this.proj.y(lng, lat));
    }

    /**
     * Screen pixels to a position. With `exact` (the public `unproject`), a point on flat ground, or above the ground
     * in view with 3D terrain, is where the view ray meets the plane of the map center, as in MapLibre GL JS: above the
     * horizon it is behind the camera. Without it, the point is kept on the ground in view.
     */
    unproject(px: number, py: number, exact = false): [number, number] {
        // On the globe the latitude comes from the sphere, so that a point of a polar cap is past 85.05° (#703).
        // With 3D terrain, the point is on the ground at its height (as MapLibre's screenTerrainPointToMercatorCoordinate).
        if (this.globeness) return this.globe!.toLngLat(this, px, py, this.heightAt ? this.groundHeight(px, py) : this.elevation);
        const flat = exact && !this.globeness && (!this.heightAt || (this.pitch <= 90 && this.rolled(px - this.cx, py - this.cy, true)[1] < -this.horizon()));
        const [mx, my] = flat ? this.screenToMerc(px, py, this.flatZ, true) : this.screenToGround(px, py);
        return this.toLngLat(mx, flat ? my : clamp(my, 0, 1));
    }

    /**
     * The center after the view moves by (sx, sy) screen pixels: a pan with the keys, a fling. On the globe the center
     * moves along the latitude and the meridian (as MapLibre's computeGlobePanCenter does), so that a horizontal fling
     * does not drift north or south.
     */
    panned(sx: number, sy: number): [number, number] {
        if (!this.globeness) return this.unprojectFlat(this.cx + sx, this.cy + sy);
        // A flat projection moves by the pixels of the gesture, as a drag does: the place under (cx + sx, cy + sy) comes to the center (#2976).
        if (this.flat) { const t = Object.assign(new Transform(), this); this.globe!.drag(t, this.cx + sx, this.cy + sy, this.cx, this.cy); return [t.lng, t.lat]; }
        [sx, sy] = this.rolled(sx, sy, true);
        const a = this.angle, east = Math.cos(a) * sx + Math.sin(a) * sy, south = -Math.sin(a) * sx + Math.cos(a) * sy;
        // Degrees per pixel at the center, and the speed of longitude: 1 / cos(latitude), or with the latitude capped at
        // 60° while the globe is small (zoom 3 at the equator and less), as MapLibre's computeGlobePanCenter does.
        const cos = (lat: number) => Math.cos(Math.min(Math.abs(lat), MAX_LAT) * Math.PI / 180), perPx = 360 * cos(this.lat) / this.worldSize;
        const zoom0 = this.zoom + Math.log2(cos(this.lat)), t = clamp((7 - zoom0) / 4, 0, 1);
        const lngSpeed = 1 / cos(this.lat) + (1 / cos(Math.min(Math.abs(this.lat), 60)) - 1 / cos(this.lat)) * t;
        return [this.lng + east * perPx * lngSpeed, clamp(this.lat - south * perPx, -90, 90)];
    }

    /** Screen pixels to the position under them on the level plane through the map center (ignoring 3D terrain). */
    unprojectFlat(px: number, py: number): [number, number] {
        const [mx, my] = this.screenToMerc(px, py);
        return this.toLngLat(mx, clamp(my, 0, 1));
    }

    /** With 3D terrain: where the camera itself is (mercator), and its height in the same meters as the terrain. */
    cameraPosition(): [number, number, number] {
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, back = d * Math.sin(p) / this.worldSize, a = this.angle;
        return [this.mx + Math.sin(a) * back, this.my + Math.cos(a) * back, this.elevation + d * Math.cos(p) / this.pixelsPerMetre];
    }

    /**
     * With 3D terrain: makes the map center the point of ground the camera is actually looking at, without moving
     * the camera. The center slides along the line of sight to the surface, and the zoom changes to match the new
     * distance, so the picture stays exactly as it was. (This is what MapLibre does when a movement ends.)
     * Returns whether anything changed.
     */
    recenterOnGround(): boolean {
        if (!this.heightAt) return false;
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, ppm = this.pixelsPerMetre;
        // A center that is on the ground stays. (The walk of screenToGround can step over a narrow peak under the center
        // and find the ground behind it; the center then went back and forth between the two, #1459.)
        if (Math.abs(this.heightAt(this.mx, this.my) - this.elevation) * ppm < 0.25) return false;
        const [mx, my] = this.screenToGround(this.cx, this.cy), h = this.heightAt(mx, my), z = (h - this.elevation) * ppm;
        const dist = d - z / Math.cos(p); // camera to that point, in pixels at the current scale
        if (Math.abs(z) < 0.25 || dist < d * 0.05) return false;
        const [lng, lat] = this.toLngLat(mx, clamp(my, 0, 1));
        // The same distance in meters must come out as `d` pixels at the new zoom and latitude.
        const zoom = Math.log2(d / (dist / ppm) * this.proj.m(lat) / TILE_SIZE);
        this.lng = lng; this.lat = clamp(lat, -this.proj.maxLat, this.proj.maxLat);
        this.zoom = clamp(zoom, this.minZoom, this.maxZoom);
        this.elevation = h;
        return true;
    }

    /** Move the camera so that `lngLat` sits under screen point (px, py). Used for zoom-around-cursor. */
    setLocationAt(lng: number, lat: number, px: number, py: number, height?: number) {
        if (this.globeness) { this.globe!.turnTo(this, lng, lat, px, py); this.constrain(); return; }
        const z = height !== undefined ? (height - this.elevation) * this.pixelsPerMetre : this.heightAt ? (this.heightAt(this.proj.x(lng, lat), this.proj.y(lng, lat)) - this.elevation) * this.pixelsPerMetre : this.flatZ;
        const [mx, my] = this.screenToMerc(px, py, z);
        [this.lng, this.lat] = this.toLngLat(this.mx + this.proj.x(lng, lat) - mx, clamp(this.my + this.proj.y(lng, lat) - my, 0, 1));
        this.constrain();
    }

    /** Pixels per tile unit for a tile at zoom z. */
    tileScale(z: number) { return this.worldSize / 2 ** z / EXTENT; }

    /** Tile units (0..EXTENT) to screen pixels. The one matrix both the WebGL and SVG backends consume. */
    tileMatrix(id: TileID): Mat {
        const ws = this.worldSize, n = 2 ** id.z, s = ws / n / EXTENT;
        // (At a pitch of 0 the roll turns the map as the bearing does.)
        const a = -this.turn * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        const ox = (id.x + id.w * n) * ws / n - this.mx * ws;
        const oy = id.y * ws / n - this.my * ws;
        return [cos * s, sin * s, -sin * s, cos * s,
            cos * ox - sin * oy + this.cx, sin * ox + cos * oy + this.cy];
    }

    /** The most tiles that `tileCover` returns for one source. A cover with more throws a `RangeError` before it is built (the server render sets it). */
    maxTiles = Infinity;

    /** `tileSize` shifts the zoom level chosen: 256px tiles are fetched one level deeper than 512px ones. */
    tileCover(minzoom: number, maxzoom: number, tileSize = TILE_SIZE, round = false, lod?: number[]): TileID[] {
        // (A `tileSize` below 64 pixels counts as 64: a source with a `tileSize` of 1 asked for thousands of tiles and froze
        // the page, and one of 0 never ended; #4069. The engine warns about it in `setStyle`.)
        tileSize = Math.max(MIN_TILE_SIZE, tileSize) || TILE_SIZE;
        const all = this.cover(minzoom, maxzoom, tileSize, round, lod);
        // (With a flat projection of reproject.ts, a tile of another world is the part of the world past the meridian opposite the center, and not a copy.)
        return this.copies || this.globeness ? all : all.filter(t => !t.w);
    }
    private cover(minzoom: number, maxzoom: number, tileSize: number, round: boolean, lod?: number[]): TileID[] {
        // Image tiles switch level at the half-way point (as MapLibre does) so they are never stretched more than about 1.4x.
        // (Below zoom 0 the tiles of zoom 0 are drawn smaller.)
        const want = Math.max(0, (round ? Math.round : Math.floor)(this.zoom + Math.log2(TILE_SIZE / tileSize)));
        // Below a source's minimum zoom nothing is drawn (as in MapLibre); shrinking its coarsest tiles would mean
        // loading ever more of them the further out the map goes.
        if (this.globeness) return this.globe!.covering(this, minzoom, maxzoom, tileSize, round);
        if (want < minzoom) return [];
        const z = Math.min(want, maxzoom), n = 2 ** z;
        // (With 3D terrain, ground that is nearer to the camera than the center can take a deeper level, as in MapLibre.)
        if (this.pitch > 0.5) return this.coveringPitched(this.mlRule() ? maxzoom : z, this.zoom + Math.log2(TILE_SIZE / tileSize), round, lod, minzoom);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [mx, my] of this.footprints().flat()) {
            x0 = Math.min(x0, mx); x1 = Math.max(x1, mx);
            y0 = Math.min(y0, my); y1 = Math.max(y1, my);
        }
        const out: TileID[] = [];
        const cx = this.mx * n, cy = this.my * n;
        // A tile whose edge touches the edge of the view is in the cover on every side, as in MapLibre GL JS: a circle or
        // a line of that tile can reach into the view (#3552).
        const tx0 = Math.ceil(x0 * n) - 1, tx1 = Math.floor(x1 * n);
        const ty0 = clamp(Math.ceil(y0 * n) - 1, 0, n - 1), ty1 = clamp(Math.floor(y1 * n), 0, n - 1);
        if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > this.maxTiles) throw new RangeError('tiles');
        for (let tx = tx0; tx <= tx1; tx++) {
            const w = Math.floor(tx / n), x = tx - w * n;
            for (let y = ty0; y <= ty1; y++) out.push({z, x, y, w, key: `${z}/${x}/${y}`});
        }
        const d = (t: TileID) => (t.x + t.w * n + 0.5 - cx) ** 2 + (t.y + 0.5 - cy) ** 2;
        return out.sort((a, b) => d(a) - d(b));
    }

    /** Whether the tile cover of a tilted camera takes the rule of MapLibre GL JS (see `coveringPitched`). */
    private mlRule() { return !!this.heightAt || this.pitch > clamp(78.5 - this.fov * 90 / Math.PI, 0, 60); }

    /**
     * Tile cover for a tilted camera. The view is a trapezoid on the ground whose far edge covers much more area,
     * drawn much smaller, so tiles are chosen by descending a quadtree and stopping earlier the farther away a tile is.
     */
    private coveringPitched(maxZ: number, exact: number, round: boolean, lod?: number[], minZ = 0): TileID[] {
        // The area to cover: the screen's footprint on the ground (with 3D terrain, the hull of its lowest and highest footprints).
        const pts = this.footprints().flat().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        const cross = (o: number[], p: number[], q: number[]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
        const half = (list: [number, number][]) => { const h: [number, number][] = []; for (const p of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
        const quad = pts.length > 4 ? [...half(pts), ...half([...pts].reverse())] : this.footprints()[0];
        const mid = [quad.reduce((t, q) => t + q[0], 0) / quad.length, quad.reduce((t, q) => t + q[1], 0) / quad.length];
        const d = this.cameraDistance, ws = this.worldSize, cx = this.mx, cy = this.my;
        // (The rule takes the height of the camera above the plane of the center, as MapLibre GL JS does, also when the center
        // has an `elevation` above flat ground (#1854). Above a pitch of 90 the camera can be below that plane. At a pitch of
        // 90, to which terrain can raise a camera, that height is almost 0, as in MapLibre GL JS: the tile under the camera
        // takes the deepest level and the tiles beside the camera's tiles keep their own level (#4147).)
        const cam = this.cameraPosition(), camZ = Math.abs(Math.cos(this.pitch * Math.PI / 180) * d) / ws;
        // Separating-axis test between that convex area and a tile's square.
        const overlaps = (x0: number, y0: number, x1: number, y1: number) => {
            if (Math.max(...quad.map(q => q[0])) < x0 || Math.min(...quad.map(q => q[0])) > x1 || Math.max(...quad.map(q => q[1])) < y0 || Math.min(...quad.map(q => q[1])) > y1) return false;
            for (let i = 0; i < quad.length; i++) {
                const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % quad.length], nx = by - ay, ny = ax - bx;
                const side = (x: number, y: number) => (x - ax) * nx + (y - ay) * ny;
                const inside = Math.sign(side(mid[0], mid[1]));
                if (inside && [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].every(([x, y]) => Math.sign(side(x, y)) === -inside)) return false;
            }
            return true;
        };
        const out: TileID[] = [];
        const visit = (z: number, x: number, y: number, w: number) => {
            const n = 2 ** z, x0 = (x + w * n) / n, y0 = y / n, x1 = x0 + 1 / n, y1 = y0 + 1 / n;
            if (!overlaps(x0, y0, x1, y1)) return;
            // As in MapLibre GL JS, the zoom varies with the distance from the camera with 3D terrain, and above the pitch
            // where MapLibre GL JS starts to vary it (78.5° less half the field of view, at most 60°); below that pitch
            // every tile takes the zoom of the center (#1045).
            const wanted = !this.mlRule() ? maxZ : Math.min(maxZ, (round ? Math.round : Math.floor)(lodZoom(lod ?? [9.314, 3], exact,
                Math.hypot(clamp(cam[0], x0, x1) - cam[0], clamp(cam[1], y0, y1) - cam[1]), camZ, d / ws, this.fov)));
            // Far ground that wants a level below the source's minimum zoom has no tile, as in MapLibre (#1480).
            if (z >= maxZ || z >= wanted) { if (z >= minZ) { if (out.length >= this.maxTiles) throw new RangeError('tiles'); out.push({z, x, y, w, key: `${z}/${x}/${y}`}); } return; }
            for (let i = 0; i < 4; i++) visit(z + 1, x * 2 + (i & 1), y * 2 + (i >> 1), w);
        };
        const w0 = Math.floor(Math.min(...quad.map(q => q[0]))), w1 = Math.floor(Math.max(...quad.map(q => q[0])));
        for (let w = w0; w <= w1; w++) visit(0, 0, 0, w);
        const dist = (t: TileID) => { const n = 2 ** t.z; return ((t.x + 0.5) / n + t.w - cx) ** 2 + ((t.y + 0.5) / n - cy) ** 2; };
        return out.sort((a, b) => dist(a) - dist(b));
    }
}

/**
 * `projectTile` of the ground for many points of the tile `id`: it writes into `out` and returns it. On flat ground (no 3D
 * terrain, no globe) the constants of the view are worked out once, and each point gives the same numbers as
 * `projectTile` (#3348); otherwise each point calls `projectTile`. (A function and not a method, so that only the server
 * render, which uses it, contains it.)
 */
export function tileProjector(tr: Transform, id: TileID): (x: number, y: number, out: [number, number, number]) => [number, number, number] {
    if (tr.heightAt || tr.globeness) return (x, y, out) => tr.projectTile(id, x, y, undefined, out);
    const ws = tr.worldSize, n = 2 ** id.z, s = ws / n / EXTENT, ox = (id.x + id.w * n) * ws / n - tr.mx * ws, oy = id.y * ws / n - tr.my * ws;
    // The same steps as `view`, in the same order, so that the result is the same to the last bit.
    const a = -tr.bearing * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), p = tr.pitch * Math.PI / 180, sp = Math.sin(p), cp = Math.cos(p), d = tr.cameraDistance;
    const z = (0 - tr.elevation) * tr.pixelsPerMetre, zc = z * Math.cos(p), zs = z * Math.sin(p), cx = tr.cx, cy = tr.cy;
    const r = tr.roll * Math.PI / 180, rc = Math.cos(r), rs = Math.sin(r), roll = !!tr.roll;
    return (x, y, o) => {
        const dx = ox + x * s, dy = oy + y * s, rx = cos * dx - sin * dy, ry = sin * dx + cos * dy;
        const depth = d - ry * sp - zc, k = d / depth;
        let X = rx * k, Y = (ry * cp - zs) * k;
        if (roll) { const t = rc * X + rs * Y; Y = rc * Y - rs * X; X = t; }
        o[0] = X + cx; o[1] = Y + cy; o[2] = depth;
        return o;
    };
}

/**
 * The zoom that a tile wants in a pitched view, as `createCalculateTileZoomFunction` of MapLibre GL JS computes it:
 * less detail with the distance from the camera to the nearest point of the tile, less again for ground seen at a flat
 * angle (more so with more `levels` on screen), and less everywhere when the view would need more than `ratio` times
 * the tiles of an unpitched view. `d2` is the distance on the ground, `dz` the height of the camera and `d3` the
 * distance to the center, all in the same unit.
 */
function lodZoom([levels, ratio]: number[], zoom: number, d2: number, dz: number, d3: number, f: number) {
    const H = 89.25 * Math.PI / 180, b = 2 * ((levels - 1) / Math.log2(Math.cos(H - f) / Math.cos(H)) - 1);
    const sum = (a: number, c: number) => { let s = 0; for (let i = 0; i < 10; i++) s += Math.cos(a + (i + 0.5) / 10 * (c - a)) ** (b - 1); return s * (c - a) / 10; };
    const pitch = Math.acos(dz / d3), hi = Math.min(H, pitch + f / 2), lo = Math.min(hi, pitch - f / 2), d = Math.hypot(d2, dz);
    return zoom + Math.log2(d3 / d / Math.max(0.5, Math.cos(f / 2))) + b * Math.log2(dz / d) / 2 - Math.log2(Math.max(1, sum(lo, hi) / sum(-f / 2, f / 2) / ratio)) / 2;
}

/** The globeness at a zoom from stops [zoom, value, ...]: linear between stops, and the nearest stop outside them. */
export function globenessAt(stops: number[] | null, zoom: number): number {
    if (!stops?.length) return 0;
    if (zoom <= stops[0]) return stops[1];
    for (let i = 2; i < stops.length; i += 2) if (zoom < stops[i]) return stops[i - 1] + (stops[i + 1] - stops[i - 1]) * (zoom - stops[i - 2]) / (stops[i] - stops[i - 2]);
    return stops[stops.length - 1];
}

export function apply(m: Mat, x: number, y: number): [number, number] {
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** CSS-style cubic bezier easing: returns y for a given x on the curve (0,0) (x1,y1) (x2,y2) (1,1). */
export function bezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return x => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 8; i++) {
            const err = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx;
            if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
            t -= err / d;
        }
        t = Math.max(0, Math.min(1, t));
        return ((ay * t + by) * t + cy) * t;
    };
}

/**
 * Records a sample of a rotate drag: the samples of one 16 ms window (one frame, as `HandlerInertia` of MapLibre GL JS
 * has one entry for each frame) merge into one with the latest time and value, and samples older than 160 ms go.
 * `w` is the time at which the window of a sample begins, so that moves that are always less than 16 ms apart still
 * leave one sample for each window (#939).
 */
export function addTurnSample(samples: {t: number; x: number; y: number; w?: number}[], s: {t: number; x: number; y: number}) {
    const last = samples[samples.length - 1], w = last && s.t - (last.w ?? last.t) < 16 ? samples.pop()!.w ?? last.t : s.t;
    samples.push({...s, w});
    while (samples[0].t < s.t - 160) samples.shift();
}

/**
 * The samples that the inertia of a drag is measured between, as `HandlerInertia` of MapLibre GL JS takes them: the
 * first sample of the last 60 ms before the release (or the last but one) and the last sample. Samples older than
 * 160 ms do not count. Returns nothing when fewer than two samples are left.
 */
export function inertiaSpan<S extends {t: number}>(samples: S[], now: number): [S, S] | [] {
    samples = samples.filter(s => s.t >= now - 160);
    const last = samples[samples.length - 1], from = samples.find(s => now - s.t <= 60 && s !== last) ?? samples[samples.length - 2];
    return from ? [from, last] : [];
}

/**
 * The inertia after a pinch, as `HandlerInertia` of MapLibre GL JS computes it for the zoom: the samples hold the zoom of
 * the pinch (`x`, in zoom levels) once per frame. The change from the first sample of the last 60 ms (or the last but one)
 * to the last sample, over the time up to the release, gives a speed (at most 1400 levels per second) that decelerates by
 * 20 levels per second. Returns the zoom still to come and the duration in ms, or nothing.
 */
export function zoomInertia(samples: {t: number; x: number}[], now: number) {
    const [from, last] = inertiaSpan(samples, now);
    if (!from || !last) return;
    const z = clamp((last.x - from.x) * 300 / Math.max(now - from.t, 1), -1400, 1400);
    if (z) return {zoom: z * Math.abs(z) / 12, duration: Math.abs(z) * 1000 / 6};
}

/**
 * The inertia after a pinch, as `HandlerInertia` of MapLibre GL JS computes it: the samples hold the zoom (`x`) and the
 * bearing (`y`) of the pinch once per frame, and `pan` the center of the fingers. The zoom (see `zoomInertia`) and the
 * rotation (see `turnInertia`) go on in one ease around the center of the fingers, which leaves out the movement of the
 * center, and the ease lasts as long as the longest of the three would (the pan at most 1400 px per second, decelerating
 * by 2500 px per second). Returns the zoom and the bearing still to come (0 for an axis without inertia), the duration
 * in ms and the easing of the bearing when the bearing lasts longest, or nothing when neither the zoom nor the bearing goes on.
 */
export function pinchInertia(samples: {t: number; x: number; y: number}[], pan: {t: number; x: number; y: number}[], now: number) {
    const z = zoomInertia(samples, now), b = turnInertia(samples.map(s => ({t: s.t, x: s.y, y: 0})), now), [from, last] = inertiaSpan(pan, now);
    const p = from && last ? Math.min(1400, Math.hypot(last.x - from.x, last.y - from.y) * 300 / Math.max(now - from.t, 1)) * 4 / 3 : 0;
    const d = Math.max(z?.duration ?? 0, p);
    if (z || b) return {zoom: z?.zoom ?? 0, bearing: b?.bearing ?? 0, duration: Math.max(d, b?.duration ?? 0), easing: b && b.duration > d ? b.easing : undefined};
}

/**
 * The inertia after a rotate drag, as `HandlerInertia` of MapLibre GL JS 6.21 computes it: the change of the bearing (`x`)
 * and the pitch (`y`) from the first sample of the last 60 ms (or the last but one) to the last sample, over the time
 * up to the release, gives a speed. The pitch (at most 90 degrees per second) decelerates by 1000 degrees per second. The
 * bearing turns on with friction (`calculateFriction`): its speed (at most 1200 degrees per second, and no inertia below
 * 60) halves every 140 ms until it is 1 degree per second, and `easing` follows that decay when the bearing lasts longer
 * than the pitch. Samples older than 160 ms count as in MapLibre GL JS: not at all. Returns the turn and the tilt still to
 * come and the duration in ms, or nothing.
 */
export function turnInertia(samples: {t: number; x: number; y: number}[], now: number) {
    const [from, last] = inertiaSpan(samples, now);
    if (!from || !last) return;
    const ms = now - from.t, b = clamp((last.x - from.x) * 1000 / ms, -1200, 1200), s = Math.abs(b) < 60 ? 0 : Math.abs(b), p = clamp((last.y - from.y) * 300 / ms, -90, 90);
    const spin = s && 140 * Math.log2(s), tilt = Math.abs(p) * 10 / 3;
    if (s || p) return {bearing: s && clamp(b * 0.14 / Math.LN2 * (1 - 1 / s), -179, 179), pitch: p * Math.abs(p) / 600, duration: Math.max(spin, tilt), easing: s && spin >= tilt ? (t: number) => (1 - s ** -clamp(t, 0, 1)) / (1 - 1 / s) : undefined};
}

/**
 * Keeps the camera at or above sea level, as `_raiseCameraByPitchAndZoom` of MapLibre GL JS does without terrain (#1851):
 * a camera under altitude 0 (a pitch above 90, or a center below 0) rises to it over the same point, and the pitch and
 * the zoom are solved again with the same center. MapLibre GL JS does this on every camera update, during a gesture or
 * an animation too.
 */
export function aboveSeaLevel(tr: Transform) {
    const ppm = tr.pixelsPerMetre, d = tr.cameraDistance, p = tr.pitch * Math.PI / 180;
    if (d * Math.cos(p) / ppm + tr.elevation >= 0) return;
    const across = d * Math.sin(p) / ppm, up = -tr.elevation;
    tr.pitch = Math.atan2(across, up) * 180 / Math.PI;
    tr.zoom = Math.max(tr.minZoom, tr.zoom + Math.log2(d / ppm / Math.hypot(across, up)));
}
