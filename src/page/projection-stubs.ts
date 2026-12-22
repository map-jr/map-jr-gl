// `addProjection`, `removeProjection` and `importScriptInWorkers` of MapLibre GL JS 6, as small functions of the page
// script. They record their input; the code that only maps in such a projection need (the projection of a CRS, and
// the scripts of the tile workers) loads on demand at the first call (crs-page.ts, and the part `crs` of the workers).
import {flats, projections, type FlatProjection, type ProjectionCRS} from '../geo/geo.ts';

/** The calls of `addProjection` (a CRS, or a projection without a tile grid) and `removeProjection` (a name) that crs-page.ts has not done yet. */
export const crsCalls: (ProjectionCRS | FlatProjection | string)[] = [];
let crsPart: Promise<typeof import('./crs-page.ts')> | undefined, crsModule: typeof import('./crs-page.ts') | undefined;
/** Loads crs-page.ts, which does the calls of `addProjection` and `removeProjection`: those before it loaded, and each later one at once. */
export const crsLoaded = () => crsPart ??= import('./crs-page.ts').then(m => (crsModule = m, m.sync(), m));
const call = (c: ProjectionCRS | FlatProjection | string) => { crsCalls.push(c); if (crsModule) crsModule.sync(); else void crsLoaded(); };
/**
 * A promise while crs-page.ts has calls to do and the projection `type` of a style (a name with a colon, also in an
 * `interpolate` with `mercator`) is not made yet, so that a map waits for it.
 */
export const projectionWait = (type: unknown) => {
    const name = Array.isArray(type) ? type.find(v => typeof v == 'string' && v.includes(':')) : type;
    return crsCalls.length && typeof name == 'string' && name.includes(':') && !projections.has(name) && !flats.has(name) ? crsLoaded() : undefined;
};

/**
 * Registers a coordinate reference system as a projection, as `addProjection` of MapLibre GL JS 6. A style then
 * names it in `projection.type`, and `setProjection({type: name})` takes it. The tiles of every source must come in the
 * tile grid `tileMatrixSet`: the map does not project their content again. The map has no copies of the world.
 * A GeoJSON source is cut in the tile workers, which need `definition` and a projection handler (`importScriptInWorkers`).
 * A map in such a projection draws on the main thread.
 *
 * A projection without `tileMatrixSet` and with `glsl` (a `FlatProjection`, which MapLibre GL JS does not have) is a
 * projection of the world that the map draws from Mercator tiles, as it draws `equal-earth`. Such a map renders in a
 * worker when the projection has a `definition` and a script of `importScriptInWorkers` sets the projection handler,
 * and on the main thread otherwise.
 *
 * The code of projections loads on demand at the first call, and a map whose style names the projection waits for it.
 * @param crs The name, the converter, and the tile grid or the GLSL. A name without a colon or one that is registered
 * already, a converter without `forward` and `inverse`, a `tileMatrixSet` without an `origin` or an `extentAtZoom0`
 * above 0, or a `forward` that does not give two finite numbers over the world writes an error, and the projection is
 * not registered.
 */
export function addProjection(crs: ProjectionCRS | FlatProjection): void { call(crs); }

/**
 * Removes a projection that `addProjection` registered, as `removeProjection` of MapLibre GL JS 6. A map that uses it
 * keeps it until its projection changes.
 * @param name The name of the projection. A name without a colon (a built-in projection) writes an error.
 */
export function removeProjection(name: string): void { call(name); }

/**
 * Runs a script in each tile worker of the page, as `importScriptInWorkers` of MapLibre GL JS 6, and in each tile worker
 * and engine worker that starts later. The script can call `self.setProjectionHandler(fn)`, where `fn` turns the
 * `definition` of a projection of `addProjection` into its converter: the tile workers then cut GeoJSON sources in a
 * CRS, and an engine worker renders a map in a projection without a tile grid.
 * A file `.mjs`, or a script with a line that starts with `import` or `export`, runs as a module.
 * @param url The URL of the script, which can be a `blob:` URL.
 * @returns A promise that resolves when each tile worker that runs now has run the script, and rejects when one could
 * not. Before the first map, no tile worker runs, and the promise resolves immediately: a failure then writes an error.
 */
export function importScriptInWorkers(url: string | URL): Promise<void> { return crsLoaded().then(m => m.importScriptInWorkers(url)); }

