// The flat projection of a projection of `addProjection` without a tile grid (`flatOf`). It is a file of its own, so that a
// page that registers only a CRS does not load reproject.ts (crs-page.ts), and the page that registers a flat one does.
import {clamp, type Flat, type FlatProjection} from './geo.ts';

/**
 * Where `forward` of a projection without a tile grid does not give two finite numbers, as [longitude, latitude] of a
 * grid of 30 by 15 degrees over the world, or the error that it threw. The grid ends 0.1 degrees before each pole: a
 * projection can have no single point at the pole itself.
 */
export function badPoint(f: FlatProjection['projection']) {
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
        const at = [-180 + i * 30, Math.max(-89.9, Math.min(89.9, -90 + j * 15))], r = f.forward(at);
        if (!Number.isFinite(r?.[0]) || !Number.isFinite(r?.[1])) return at;
    }
}

const EARTH = 6371008.8;
/** The radius in meters on which the meters of a `FlatProjection` are read: the mean radius of the earth, as in the rest of the map. */
const R = EARTH, D = 180 / Math.PI;
/**
 * The flat projection of a projection of `addProjection` without a tile grid (see `Flat` of geo.ts), on the page
 * (crs-page.ts) and in an engine worker (`flatIn`). A point where `inverse` has no answer (null, a value that is not finite or past the world, one that
 * `forward` does not take back to the point, or an error) gives the last point that has one on the line to the image of
 * 0, 0, as for a CRS: outside the outline of the world, a point of its edge. The GLSL of `glsl` (degrees to meters) is
 * the function `mjProject` before `flatOf`.
 */
export function flatOf({projection: f, glsl, definition}: FlatProjection): Flat {
    // (Near a pole, `forward` is asked 1e-7 degrees from it: a projection can have no single point at the pole.)
    const to = (l: number, p: number) => { const r = f.forward([l * D, clamp(p * D, -90 + 1e-7, 90 - 1e-7)]); return [r[0] / R, r[1] / R]; };
    const back = (x: number, y: number): [number, number] | null => {
        let q;
        try { q = f.inverse([x * R, y * R]); } catch { return null; }
        if (!q || !(Math.abs(q[0]) <= 180) || !(Math.abs(q[1]) <= 90)) return null;
        const l = q[0] / D, p = q[1] / D, [a, b] = to(l, p);
        return Math.hypot(a - x, b - y) <= 1e-6 ? [l, p] : null;
    };
    const [cx, cy] = to(0, 0), along = (x: number, y: number, k: number) => back(cx + (x - cx) * k, cy + (y - cy) * k);
    return {
        f: to, d: definition,
        i(x, y) {
            let p = back(x, y);
            if (!p) {
                let lo = 0, hi = 1;
                for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2; if (along(x, y, k)) lo = k; else hi = k; }
                p = along(x, y, lo) ?? [0, 0];
            }
            return p;
        },
        // (Strings and not templates: the build renames the names in the GLSL of templates of this file, and the GLSL of the page keeps lng and lat.)
        pre: 'vec2 mjProject(float lng, float lat) {\n' + glsl + '\n}\n', glsl: 'return mjProject(degrees(l), degrees(p)) / ' + R + ';',
    };
}
