/**
 * The parts of the worker code that only some maps need (#79; the globe, #2006; the cut of tiles for the globe, #2075; the layer types heatmap, hillshade and color-relief, #2215; the queries of features, #2342; those of raised circles and lines, #5345, with the tiles of raised symbols on the globe, #6025; the table of color names, #72; the decoder of MapLibre Tiles, #1436; the projections of `addProjection`, #1729; the debug drawing, #3075; fill-extrusion-rounded-corner-distance, #1693; fill-extrusion-roof-shape, #3814; vertical text, #3122; space, the stars and the Milky Way around the globe, #4108; the sky and the fog, #5190; the animations, #1870; the pixels of elevation tiles for a worker without `OffscreenCanvas`, #4982, #4994). In the worker file they are files of their own
 * (`map-jr-gl-worker-<name>.js`), which the worker loads when a map needs one (see `fromUrl` in worker.ts). On the
 * page they are chunks that load on demand, and the built files that contain everything (the server renderer, the
 * worker inside the standalone build) import them (the plugin `all-in-one` of build.mjs).
 *
 * To add a part: a line in `Parts` and in `loaders`, a line in `partUrls` of loader.ts, and the names that the part
 * imports from other modules in the exports of worker.ts. build.mjs builds a file for each line of `loaders`.
 */
export interface Parts {
    geojson: typeof import('../tiles/geojson.ts');
    dem: typeof import('./dem.ts');
    pmtiles: typeof import('../tiles/pmtiles.ts');
    within: typeof import('../style/within.ts');
    globe: typeof import('../geo/globe.ts');
    reproject: typeof import('../geo/reproject.ts');
    subdivide: typeof import('../tiles/subdivide.ts');
    layers: typeof import('./layers-more.ts');
    query: typeof import('./engine-query.ts');
    raised: typeof import('./query-raised.ts');
    colors: typeof import('../style/color-names.ts');
    mlt: typeof import('../tiles/mlt.ts');
    crs: typeof import('../geo/projection-handler.ts');
    debug: typeof import('./debug-draw.ts');
    corners: typeof import('../tiles/round-corners.ts');
    roofs: typeof import('../tiles/roof-shapes.ts');
    vertical: typeof import('../labels/vertical.ts');
    space: typeof import('../geo/space.ts');
    sky: typeof import('./sky.ts');
    animate: typeof import('./animate.ts');
    webp: typeof import('../server/webp.ts');
}
export type PartName = keyof Parts;

const loaders: {[K in PartName]: () => Promise<Parts[K]>} = {
    geojson: () => import('../tiles/geojson.ts'),
    dem: () => import('./dem.ts'),
    pmtiles: () => import('../tiles/pmtiles.ts'),
    within: () => import('../style/within.ts'),
    globe: () => import('../geo/globe.ts'),
    reproject: () => import('../geo/reproject.ts'),
    subdivide: () => import('../tiles/subdivide.ts'),
    layers: () => import('./layers-more.ts'),
    query: () => import('./engine-query.ts'),
    raised: () => import('./query-raised.ts'),
    colors: () => import('../style/color-names.ts'),
    mlt: () => import('../tiles/mlt.ts'),
    crs: () => import('../geo/projection-handler.ts'),
    debug: () => import('./debug-draw.ts'),
    corners: () => import('../tiles/round-corners.ts'),
    roofs: () => import('../tiles/roof-shapes.ts'),
    vertical: () => import('../labels/vertical.ts'),
    space: () => import('../geo/space.ts'),
    sky: () => import('./sky.ts'),
    animate: () => import('./animate.ts'),
    webp: () => import('../server/webp.ts'),
};

/** How this thread loads a part. The worker file replaces it with a loader from URLs. */
let load = (name: PartName): Promise<unknown> => loaders[name]();
export function setPartLoader(f: (name: PartName) => Promise<unknown>) { load = f; }

/**
 * Each part loads once on a thread. A part that failed is dropped, so that the next use requests it again (#2950); the events of a map report one failure once (`oncePerPart`).
 * Calls that wait for one part are answered in the order of the calls, so code that waits for a part after an earlier
 * call has started work with it (`setGeoJSON`, then a tile of that source) runs after that work.
 */
const loading = new Map<PartName, Promise<unknown>>();
export function part<K extends PartName>(name: K): Promise<Parts[K]> {
    let p = loading.get(name);
    if (!p) {
        const partName = name;
        p = load(name).then(m => { (m as {registerShaders?(): void}).registerShaders?.(); return m; }).catch((err: Error) => { if (loading.get(name) === p) loading.delete(name); throw isPartFailure(err.message) ? err : new Error(`[map-jr-gl] E11846 The page could not load the part of the library for ${partName} (${err.message}). Serve the chunks of the library from the same folder and version as its entry.`); });
        loading.set(name, p); p.catch(() => {});
    }
    return p as Promise<Parts[K]>;
}

/** Whether an error message is the failure of a part (see `fromUrl` in worker.ts): its code, which the production files keep (#2148). */
export const isPartFailure = (message: string) => /^\[map-jr-gl\] E[123]1846 /.test(message);

/** Wraps the events of one map so that the failure of each part is reported once, and not by each tile and query (#79). */
export function oncePerPart<E extends {type: string; message?: string}>(emit: (e: E) => void): (e: E) => void {
    const seen = new Set<string>();
    return e => {
        if (e.type === 'error' && e.message && isPartFailure(e.message)) { if (seen.has(e.message)) return; seen.add(e.message); }
        emit(e);
    };
}
