// The page side of the projections of `addProjection`, which loads on demand at the first call of `addProjection` or
// `importScriptInWorkers` (projection-stubs.ts): the projection of each recorded CRS, and the scripts of the tile workers.
import {crsProj} from '../geo/crs.ts';
import {flatOf} from '../geo/flat-of.ts';
import {flats, projections, type FlatProjection, type ProjectionCRS} from '../geo/geo.ts';
import {poolStarts, tilePool} from './loader.ts';
import {crsCalls} from './projection-stubs.ts';

/**
 * Where `forward` of a projection without a tile grid does not give two finite numbers, as [longitude, latitude] of a
 * grid of 30 by 15 degrees over the world, or the error that it threw. The grid ends 0.1 degrees before each pole: a
 * projection can have no single point at the pole itself.
 */
function badPoint(f: FlatProjection['projection']) {
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
        const at = [-180 + i * 30, Math.max(-89.9, Math.min(89.9, -90 + j * 15))], r = f.forward(at);
        if (!Number.isFinite(r?.[0]) || !Number.isFinite(r?.[1])) return at;
    }
}

/** Does the calls of `addProjection` and `removeProjection` that projection-stubs.ts recorded, in their order. */
export function sync() {
    for (const crs of crsCalls.splice(0)) {
        if (typeof crs != 'object') {
            const projection = JSON.stringify(crs);
            if (typeof crs == 'string' && crs.includes(':')) { projections.delete(crs); flats.delete(crs); }
            else console.error(`[map-jr-gl] E81729 removeProjection(): the name ${projection} has no colon, so it is a built-in projection, which cannot be removed. Pass the name that addProjection() registered.`);
            continue;
        }
        const {name, projection: f, tileMatrixSet: t, glsl} = (crs ?? {}) as ProjectionCRS & FlatProjection, projection = JSON.stringify(name);
        if (typeof name != 'string' || !name.includes(':')) { console.error(`[map-jr-gl] E1729 addProjection(): the name ${projection} has no colon. Name the projection like "EPSG:3413" or "custom:mollweide": names without a colon are for the built-in projections.`); continue; }
        if (projections.has(name) || flats.has(name)) { console.error(`[map-jr-gl] E11729 addProjection(): a projection named ${projection} is registered already. Call removeProjection(${projection}) first, or use another name.`); continue; }
        const converter = typeof f?.forward == 'function' && typeof f.inverse == 'function';
        if (!t && typeof glsl == 'string' && converter) {
            // (A projection of the world without a tile grid: the map reprojects Mercator tiles, see `flats` of geo.ts.)
            let at;
            try { at = badPoint(f); } catch (error) {
                console.error(`[map-jr-gl] E52825 addProjection(): forward() of the projection ${projection} threw "${error}". It must give [x, y] in meters for each longitude from -180 to 180 and each latitude from -90 to 90 (degrees).`);
                continue;
            }
            if (at) { const [longitude, latitude] = at; console.error(`[map-jr-gl] E32825 addProjection(): forward() of the projection ${projection} does not give two finite numbers at the longitude ${longitude} and the latitude ${latitude}. It must give [x, y] in meters for each longitude from -180 to 180 and each latitude between -90 and 90 (degrees).`); }
            else flats.set(name, flatOf(crs as FlatProjection));
        } else if (!converter || !(t?.extentAtZoom0 > 0) || !Number.isFinite(t.origin?.[0]) || !Number.isFinite(t.origin?.[1])) console.error(`[map-jr-gl] E21729 addProjection(): the projection ${projection} needs a converter "projection" with forward() and inverse(), as proj4('EPSG:4326', ${projection}) gives, and either a "tileMatrixSet" with an "origin" [x, y] and an "extentAtZoom0" above 0 (tiles in this projection) or a string "glsl" with the body of forward() in GLSL (Mercator tiles that the map reprojects).`);
        else {
            if (glsl !== undefined) console.warn(`[map-jr-gl] E22825 addProjection(): the projection ${projection} has a "tileMatrixSet", so its tiles come in this projection and "glsl" has no effect. Leave out "tileMatrixSet" to reproject Mercator tiles with "glsl".`);
            projections.set(name, crsProj(crs as ProjectionCRS));
        }
    }
}

/** The URLs of `importScriptInWorkers`, for the tile workers that start later. */
const workerScripts = new Set<string>();
let asked = 0;
/**
 * Runs the script at `url` in the worker `w`, and resolves when it has run there. The worker can have no map yet, so the
 * message has the URLs of the parts (`partUrls` of loader.ts), from which the worker loads its part `crs`.
 */
function importIn(w: Worker, url: string, parts?: Record<string, string>) {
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
poolStarts.f = (ws, parts) => { for (const url of workerScripts) for (const w of ws) importIn(w, url, parts).catch((err: Error) => console.error(err.message)); };

/** See `importScriptInWorkers` of projection-stubs.ts. */
export async function importScriptInWorkers(url: string | URL): Promise<void> {
    const href = new URL(url, location.href).href;
    workerScripts.add(href);
    // (The pool can have started before this file loaded, so the URLs of the parts come from the pool and not from `poolStarts.f`, #5156.)
    const pool = tilePool(), ws = await pool?.workers.catch(() => []) ?? [];
    await Promise.all(ws.map(w => importIn(w, href, pool!.parts)));
}
