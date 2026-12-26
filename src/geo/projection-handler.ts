// The part `crs` of the tile workers (parts.ts): the projections of `addProjection` there. The converter of a projection
// is a function of the page, which a worker cannot receive: a worker makes it from the `definition` of the projection
// with the projection handler, which a script of `importScriptInWorkers` sets
// (`self.setProjectionHandler(definition => proj4(definition))`), as in MapLibre GL JS 6. The tile workers need it to cut
// GeoJSON sources; tiles of other sources are not projected again. A worker loads this part at its first script of
// `importScriptInWorkers` or at its first GeoJSON source in such a projection.
import {projections, type ProjectionConverter, type TileMatrixSet} from './geo.ts';
import {crsProj} from './crs.ts';
// (The projection of a CRS is in the file of this part: see `partOwn` in build.mjs.)
export * from './crs.ts';
import {warnOnce} from '../style/expr.ts';

let handler: ((definition: string) => ProjectionConverter) | null = null;
/** What a script of `importScriptInWorkers` can call, as in the workers of MapLibre GL JS 6. A later call replaces the handler. */
(globalThis as unknown as {setProjectionHandler(fn: typeof handler): void}).setProjectionHandler = fn => { handler = fn; };

/** The scripts of `importScriptInWorkers` by URL: each runs once, and one that failed loads again at the next call. */
const scripts = new Map<string, Promise<unknown>>();
/** The scripts that this worker loads: a projection waits for them, because one of them can set the handler. */
let scriptsLoading: Promise<unknown> = Promise.resolve();
let policy: {createScriptURL(url: string): unknown} | null | undefined;
/**
 * The URL for `importScripts` in a worker of a page with `require-trusted-types-for 'script'` (#2895). A blob worker has the CSP of
 * the page, and the page's policy is not in the worker, so the worker makes its own policy `map-jr-gl` (the name of trusted.ts).
 * Where the browser has no Trusted Types or the page forbids the name, the plain URL goes on and the browser decides.
 */
const scriptURL = (url: string) => {
    if (policy === undefined) {
        try { policy = (self as unknown as {trustedTypes?: {createPolicy(name: string, rules: object): typeof policy}}).trustedTypes?.createPolicy('map-jr-gl', {createScriptURL: (s: string) => s}) ?? null; } catch { policy = null; }
    }
    return (policy?.createScriptURL(url) ?? url) as string;
};
/**
 * `import()` of a URL. No module of src/ has the call, because this module is also in files of the page, and webpack reads an
 * `import()` of a variable there as an import of the whole folder. build.mjs adds the call to the file of the worker's part, as
 * `MapJrImport` (#5473). Where it is missing (the worker of the standalone build), a script made at run time has it.
 */
const importModule = (url: string) => {
    const scope = self as unknown as {importScripts(u: string): void; MapJrImport?(u: string): Promise<unknown>; MapJrModule?: Promise<unknown>};
    if (scope.MapJrImport) return scope.MapJrImport(url);
    const blob = URL.createObjectURL(new Blob([`self.MapJrModule=import(${JSON.stringify(url)})`], {type: 'text/javascript'}));
    try { scope.importScripts(scriptURL(blob)); return scope.MapJrModule; } finally { URL.revokeObjectURL(blob); scope.MapJrModule = undefined; }
};
/**
 * Runs a script of `importScriptInWorkers` once, as MapLibre GL JS 6 does: a module (a file `.mjs`, or one with a line
 * that starts with `import` or `export`) with `import()`, and a classic script with `importScripts`.
 */
export function run(url: string) {
    let p = scripts.get(url);
    if (!p) {
        scripts.set(url, p = (async () => {
            if (/\.mjs([?#]|$)/.test(url)) return importModule(url);
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const code = await res.text(), blob = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            try { if (/^[ \t]*(import|export)\s/m.test(code)) await importModule(blob); else (self as unknown as {importScripts(u: string): void}).importScripts(scriptURL(blob)); } finally { URL.revokeObjectURL(blob); }
        })());
        p.catch(() => scripts.delete(url));
        scriptsLoading = Promise.all([scriptsLoading, p.catch(() => {})]);
    }
    return p;
}

/**
 * Makes the projection `projection` of the page in this thread from its definition, unless the registry has it already
 * (on the page, or from an earlier source). Without a handler the projection stays unknown, and the source is cut in Mercator.
 */
export async function crsReady(projection: string, {definition, tileMatrixSet}: {definition?: string; tileMatrixSet: TileMatrixSet}) {
    await scriptsLoading;
    const had = projections.get(projection)?.c;
    if (had && had.definition === definition && '' + had.tileMatrixSet.origin + had.tileMatrixSet.extentAtZoom0 === '' + tileMatrixSet.origin + tileMatrixSet.extentAtZoom0) return;
    if (!handler || !definition) return warnOnce(`E51729 GeoJSON sources in the projection "${projection}" are drawn in the wrong place: the projection has no "definition", or the tile workers have no projection handler. Pass "definition" to addProjection(), and load a script that calls self.setProjectionHandler() with importScriptInWorkers() before the map is created.`);
    try { projections.set(projection, crsProj({name: projection, projection: handler(definition), tileMatrixSet, definition})); }
    catch (err) { const reason = (err as Error)?.message; warnOnce(`E61729 The projection handler of the tile workers failed for the projection "${projection}" (${reason}). GeoJSON sources in it are drawn in the wrong place.`); }
}

/** The projection handler once the scripts of `importScriptInWorkers` that this worker loads have run (for `flatIn` of reproject.ts). */
export const handlerNow = () => scriptsLoading.then(() => handler);
