// `addProjection`, `removeProjection` and `importScriptInWorkers` of MapLibre GL JS 6, as small functions of the page
// script. They record their input; the code that only maps in such a projection need (the projection of a CRS, and
// the scripts of the tile workers) loads on demand at the first call (crs-page.ts, and the part `crs` of the workers).
import {projections, type ProjectionCRS} from './geo.ts';

/** The coordinate reference systems of `addProjection` by name. crs-page.ts makes their projections (`projections` of geo.ts). */
export const crsInputs = new Map<string, ProjectionCRS>();
let crsPart: Promise<typeof import('./crs-page.ts')> | undefined;
/** Loads crs-page.ts, which makes the projection of each recorded CRS and of each one that is recorded later. */
export const crsLoaded = () => crsPart ??= import('./crs-page.ts').then(m => (m.sync(), m));
/** A promise while the projection `type` of a style is recorded and not made yet, so that a map waits for it. */
export const crsWait = (type: unknown) => crsInputs.has(type as string) && !projections.has(type) ? crsLoaded() : undefined;

/**
 * Registers a coordinate reference system as a projection, as `addProjection` of MapLibre GL JS 6. A style then
 * names it in `projection.type`, and `setProjection({type: name})` takes it. The tiles of every source must come in the
 * tile grid `tileMatrixSet`: the map does not project their content again. The map has no copies of the world.
 * A GeoJSON source is cut in the tile workers, which need `definition` and a projection handler (`importScriptInWorkers`).
 * A map in such a projection draws on the main thread. The code of the projection loads on demand at the first call:
 * a converter without `forward` and `inverse`, or a `tileMatrixSet` without an `origin` or an `extentAtZoom0` above 0,
 * then writes an error, and the name stays unregistered.
 * @param crs The name, the converter, the tile grid and the `definition` of the coordinate reference system.
 * @throws When the name has no colon or is registered already.
 */
export function addProjection(crs: ProjectionCRS) {
    const name = crs?.name, projection = JSON.stringify(name);
    if (typeof name != 'string' || !name.includes(':') || crsInputs.has(name)) throw new Error(`[map-jr-gl] E1729 addProjection(): the name ${projection} has no colon, or a projection of that name is registered already. Name the projection like "EPSG:3413" (names without a colon are for the built-in projections), and call removeProjection() before you register a name again.`);
    crsInputs.set(name, crs);
    void crsLoaded().then(m => m.sync());
}

/**
 * Removes a projection that `addProjection` registered, as `removeProjection` of MapLibre GL JS 6. A map that uses it
 * keeps it until its projection changes. Another name, such as that of a built-in projection, changes nothing.
 * @param name The name of the projection.
 */
export function removeProjection(name: string) { if (crsInputs.delete(name)) projections.delete(name); }

/**
 * Runs a script in each tile worker of the page, as `importScriptInWorkers` of MapLibre GL JS 6, and in each tile worker
 * that starts later. The script can call `self.setProjectionHandler(fn)`, where `fn` turns the `definition` of a
 * projection of `addProjection` into its converter, so that the workers can cut GeoJSON sources in that projection.
 * A file `.mjs`, or a script with a line that starts with `import` or `export`, runs as a module.
 * @param url The URL of the script, which can be a `blob:` URL.
 * @returns A promise that resolves when each tile worker that runs now has run the script, and rejects when one could
 * not. Before the first map, no tile worker runs, and the promise resolves at once: a failure then writes an error.
 */
export const importScriptInWorkers = (url: string | URL): Promise<void> => crsLoaded().then(m => m.importScriptInWorkers(url));
