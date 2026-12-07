// Experiment (c) of #3636: a real union of the rings of one paint of a tile (polygon-clipping, MIT, a devDependency
// of this experiment only), then the reduction of today on each ring of the union.
import polygonClipping from 'polygon-clipping';
import type {Ring, Write} from './join.ts';

export function unionRings(rings: Ring[], minSize: number, tol: number, write: Write): string {
    // The rings of a feature: an outer ring (the sign of the feature) and the holes after it.
    const polys: [number, number][][][] = [];
    for (const {pts, s} of rings) {
        const r: [number, number][] = [];
        for (let i = 0; i < pts.length; i += 2) r.push([pts[i], pts[i + 1]]);
        if (r.length < 3) continue;
        let a = 0;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
        if (a * s > 0 || !polys.length) polys.push([r]); else polys[polys.length - 1].push(r);
    }
    if (!polys.length) return '';
    let u: [number, number][][][];
    try { u = polygonClipping.union(polys[0], ...polys.slice(1)) as [number, number][][][]; } catch { return ''; }
    let d = '';
    for (const poly of u) for (const ring of poly) d += write(ring.slice(0, -1).flat(), minSize, tol);
    return d;
}
