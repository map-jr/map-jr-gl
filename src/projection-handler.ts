// The projections of `addProjection` in the tile workers. The converter of a projection is a function of the page,
// which a worker cannot receive: a worker makes it from the `definition` of the projection with the projection handler,
// which a script of `importScriptInWorkers` sets (`self.setProjectionHandler(definition => proj4(definition))`), as in
// MapLibre GL JS 6. The tile workers need it to cut GeoJSON sources; tiles of other sources are not projected again.
import {crsProj, projections, type ProjectionConverter, type TileMatrixSet} from './geo.ts';
import {warnOnce} from './expr.ts';

let handler: ((definition: string) => ProjectionConverter) | null = null;
/** Sets the function that turns the `definition` of a projection into its converter. A later call replaces it. */
export const setProjectionHandler = (fn: typeof handler) => { handler = fn; };
/** The scripts of `importScriptInWorkers` that this worker loads: a projection waits for them, because one of them can set the handler. */
export let scriptsLoading: Promise<unknown> = Promise.resolve();
export const addScriptLoad = (p: Promise<unknown>) => { scriptsLoading = Promise.all([scriptsLoading, p.catch(() => {})]); };

/**
 * Makes the projection `name` of the page in this thread from its definition, unless the registry has it already (on
 * the page, or from an earlier source). Without a handler the projection stays unknown, and the source is cut in Mercator.
 */
export async function crsReady(projection: string, {definition, tileMatrixSet}: {definition?: string; tileMatrixSet: TileMatrixSet}) {
    await scriptsLoading;
    const had = projections.get(projection)?.c;
    if (had && had.definition === definition && '' + had.tileMatrixSet.origin + had.tileMatrixSet.extentAtZoom0 === '' + tileMatrixSet.origin + tileMatrixSet.extentAtZoom0) return;
    if (!handler || !definition) return warnOnce(`E51729 GeoJSON sources in the projection "${projection}" are drawn in the wrong place: the tile workers have no projection handler. Load a script that calls self.setProjectionHandler() with importScriptInWorkers() before the map is created.`);
    try { projections.set(projection, crsProj({name: projection, projection: handler(definition), tileMatrixSet, definition})); }
    catch (err) { const reason = (err as Error)?.message; warnOnce(`E61729 The projection handler of the tile workers failed for the projection "${projection}" (${reason}). GeoJSON sources in it are drawn in the wrong place.`); }
}
