// The projection of a coordinate reference system of `addProjection`. Only maps in such a projection need it: the page
// loads it with crs-page.ts, and the tile workers with their part `crs` (projection-handler.ts).
import {clamp, type Proj, type ProjectionCRS} from './geo.ts';

/**
 * The projection of a CRS. World x and y are the coordinates of the CRS from the origin of the tile grid, in widths of
 * tile 0/0/0, with y down; the world does not repeat. As `CRSWorldCoordinateHelper` of MapLibre GL JS 6: a world
 * position where the converter has no inverse (past the edge of the CRS) gives the nearest position inside the world
 * square that has one, or the last one on the line to the center of the square.
 */
export function crsProj({name, projection: f, tileMatrixSet: t, definition}: ProjectionCRS): Proj {
    const [ox, oy] = t.origin, e = t.extentAtZoom0;
    // (x and y of one position are asked one after the other: each direction keeps its last answer.)
    let a: number[] = [], w: number[] = [], b: number[] = [], g: number[] = [];
    const to = (lng: number, lat: number) => {
        if (a[0] !== lng || a[1] !== lat) { const [x, y] = f.forward([lng, lat]); a = [lng, lat]; w = [(x - ox) / e, (oy - y) / e]; }
        return w;
    };
    // (No inverse: none that is finite, or one that `forward` does not take back to the position, as proj4 gives past
    // the edge of a world projection.)
    const inv = (x: number, y: number) => {
        let p;
        try { p = f.inverse([ox + x * e, oy - y * e]); } catch { return null; }
        if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
        const [fx, fy] = to(p[0], p[1]);
        return Math.hypot(fx - x, fy - y) <= 1e-3 ? p : null;
    };
    const from = (x: number, y: number) => {
        if (b[0] !== x || b[1] !== y) {
            const cx = clamp(x, 0, 1), cy = clamp(y, 0, 1), along = (k: number) => inv(0.5 + (cx - 0.5) * k, 0.5 + (cy - 0.5) * k);
            let p = inv(x, y) ?? inv(cx, cy);
            if (!p) {
                let lo = 0, hi = 1;
                for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2; if (along(k)) lo = k; else hi = k; }
                p = along(lo) ?? [0, 0];
            }
            b = [x, y]; g = [p[0], clamp(p[1], -90, 90)];
        }
        return g;
    };
    return {name, x: (lng, lat) => to(lng, lat)[0], y: (lng, lat) => to(lng, lat)[1], lng: (x, y) => from(x, y)[0], lat: (x, y) => from(x, y)[1], m: () => e, maxLat: 90, wraps: false, c: {definition, tileMatrixSet: t}};
}
