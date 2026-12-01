// The page side of the projections of `addProjection`, which loads on demand at the first call of `addProjection` or
// `importScriptInWorkers` (projection-stubs.ts): the projection of each recorded CRS, and the scripts of the tile workers.
import {crsProj} from './crs.ts';
import {projections, type ProjectionCRS} from './geo.ts';
import {poolStarts, poolWorkers} from './loader.ts';
import {crsCalls} from './projection-stubs.ts';

/** Does the calls of `addProjection` and `removeProjection` that projection-stubs.ts recorded, in their order. */
export function sync() {
    for (const crs of crsCalls.splice(0)) {
        if (typeof crs != 'object') {
            const projection = JSON.stringify(crs);
            if (typeof crs == 'string' && crs.includes(':')) projections.delete(crs);
            else console.error(`[map-jr-gl] E81729 removeProjection(): the name ${projection} has no colon, so it is a built-in projection, which cannot be removed. Pass the name that addProjection() registered.`);
            continue;
        }
        const {name, projection: f, tileMatrixSet: t} = crs ?? {} as ProjectionCRS, projection = JSON.stringify(name);
        if (typeof name != 'string' || !name.includes(':')) console.error(`[map-jr-gl] E1729 addProjection(): the name ${projection} has no colon. Name the projection like "EPSG:3413" or "custom:floor-plan": names without a colon are for the built-in projections.`);
        else if (projections.has(name)) console.error(`[map-jr-gl] E11729 addProjection(): a projection named ${projection} is registered already. Call removeProjection(${projection}) first, or use another name.`);
        else if (typeof f?.forward != 'function' || typeof f.inverse != 'function' || !(t?.extentAtZoom0 > 0) || !Number.isFinite(t.origin?.[0]) || !Number.isFinite(t.origin?.[1])) console.error(`[map-jr-gl] E21729 addProjection(): the projection ${projection} needs a converter "projection" with forward() and inverse(), as proj4('EPSG:4326', ${projection}) gives, and a "tileMatrixSet" with an "origin" [x, y] and an "extentAtZoom0" above 0.`);
        else projections.set(name, crsProj(crs));
    }
}

/** The URLs of `importScriptInWorkers`, for the tile workers that start later. */
const workerScripts = new Set<string>();
let asked = 0;
/** The URLs of the parts of the worker (`partUrls` of loader.ts): a worker that runs a script before its first map loads its part `crs` from them. */
let parts: Record<string, string> | undefined;
/** Runs the script at `url` in the worker `w`, and resolves when it has run there. */
function importIn(w: Worker, url: string) {
    return new Promise<void>((resolve, reject) => {
        const id = ++asked, answer = (e: MessageEvent) => {
            if (e.data?.imported !== id) return;
            w.removeEventListener('message', answer);
            if (e.data.error) reject(new Error(`[map-jr-gl] E71729 importScriptInWorkers(): the tile workers could not run ${url} (${e.data.error}). Check that the URL answers with a script that runs without an error in a worker. A worker has no window or document, so the script can use only what a worker has, such as self.setProjectionHandler().`)); else resolve();
        };
        w.addEventListener('message', answer);
        w.postMessage({role: 'import', url, id, parts});
    });
}
// (The scripts run in each new tile worker before its first tile.)
poolStarts.f = (ws, urls) => { parts = urls; for (const url of workerScripts) for (const w of ws) importIn(w, url).catch((err: Error) => console.error(err.message)); };

/** See `importScriptInWorkers` of projection-stubs.ts. */
export async function importScriptInWorkers(url: string | URL): Promise<void> {
    const href = new URL(url, location.href).href;
    workerScripts.add(href);
    const ws = await poolWorkers()?.catch(() => []) ?? [];
    await Promise.all(ws.map(w => importIn(w, href)));
}
