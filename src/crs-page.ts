// The page side of the projections of `addProjection`, which loads on demand at the first call of `addProjection` or
// `importScriptInWorkers` (projection-stubs.ts): the projection of each recorded CRS, and the scripts of the tile workers.
import {crsProj} from './crs.ts';
import {projections} from './geo.ts';
import {poolStarts, poolWorkers} from './loader.ts';
import {crsInputs} from './projection-stubs.ts';

/** Makes the projection of each CRS of `addProjection` that has none yet. */
export function sync() {
    for (const [name, crs] of crsInputs) {
        if (projections.has(name)) continue;
        const {projection: f, tileMatrixSet: t} = crs, projection = JSON.stringify(name);
        if (typeof f?.forward == 'function' && typeof f.inverse == 'function' && t?.extentAtZoom0 > 0 && Number.isFinite(t.origin?.[0]) && Number.isFinite(t.origin?.[1])) projections.set(name, crsProj(crs));
        else { crsInputs.delete(name); console.error(`[map-jr-gl] E21729 addProjection(): the projection ${projection} needs a converter "projection" with forward() and inverse(), as proj4('EPSG:4326', ${projection}) gives, and a "tileMatrixSet" with an "origin" [x, y] and an "extentAtZoom0" above 0. The projection is not registered.`); }
    }
}

/** The URLs of `importScriptInWorkers`, for the tile workers that start later. */
const workerScripts = new Set<string>();
let asked = 0;
/** Runs the script at `url` in the worker `w`, and resolves when it has run there. */
function importIn(w: Worker, url: string) {
    return new Promise<void>((resolve, reject) => {
        const id = ++asked, answer = (e: MessageEvent) => {
            if (e.data?.imported !== id) return;
            w.removeEventListener('message', answer);
            if (e.data.error) reject(new Error(`[map-jr-gl] E71729 importScriptInWorkers(): the tile workers could not run ${url} (${e.data.error}). Check the URL, and that the script calls only self.setProjectionHandler() of the workers.`)); else resolve();
        };
        w.addEventListener('message', answer);
        w.postMessage({role: 'import', url, id});
    });
}
// (The scripts run in each new tile worker before its first tile.)
poolStarts.f = ws => { for (const url of workerScripts) for (const w of ws) importIn(w, url).catch((err: Error) => console.error(err.message)); };

/** See `importScriptInWorkers` of projection-stubs.ts. */
export async function importScriptInWorkers(url: string | URL): Promise<void> {
    const href = new URL(url, location.href).href;
    workerScripts.add(href);
    const ws = await poolWorkers()?.catch(() => []) ?? [];
    await Promise.all(ws.map(w => importIn(w, href)));
}
