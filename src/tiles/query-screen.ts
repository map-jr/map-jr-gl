// The test of a circle, a line or a fill where it is drawn on the screen: for the sources with `heightMode` (#5345), and for
// each layer on the globe or in a flat projection, where a rectangle of the screen is no rectangle of the tiles (#5501). The part
// `raised` of the engine and the page (sync-query.ts) load it on demand. The functions of query.ts come as an argument, because an
// import would put a second copy of them into the part.
import {EXTENT, clamp, mercX, mercY, type TileID, type Transform} from '../geo/geo.ts';
import {compileProp, type MapStates} from '../style/expr.ts';
import type {FoundFeature, QueriedFeature, QuerySet} from './query.ts';

export type Tests = Pick<typeof import('./query.ts'), 'circleRadius' | 'setReach' | 'sizeOf' | 'tileShift' | 'touches' | 'typed'> & Pick<typeof import('./query-buildings.ts'), 'place'>;

/** What the layer of a set draws. (A heatmap is found as circles, and a symbol layer is none of these.) */
export const drawnAs = (s: QuerySet) => s.kind ?? (s.ring ? 'line' : '');
/** Whether a set is found with `sightTouches` on a globe. A fill at a point is not: the tile tests the place under the point. */
export const bySight = (tr: Transform, s: QuerySet, box: number[]) => !!tr.globeness && (/^(circle|line)$/.test(drawnAs(s)) || s.kind === 'fill' && (box[0] < box[2] || box[1] < box[3]));

/** The ground in the rectangle `box` of the screen of a globe, grown by `r` pixels: left, top, right and bottom in Mercator units (0 to 1). */
function globeGround(tr: Transform, box: number[], r: number): number[] {
    const out = [Infinity, 1, -Infinity, 0];
    for (const h of tr.heightAt && tr.groundRange || [tr.ground]) {
        const [w, s, e, n] = tr.globe!.bounds(tr, [box[0] - r, box[1] - r, box[2] + r, box[3] + r], h);
        out[0] = Math.min(out[0], mercX(w)); out[1] = Math.min(out[1], clamp(mercY(n), 0, 1)); out[2] = Math.max(out[2], mercX(e)); out[3] = Math.max(out[3], clamp(mercY(s), 0, 1));
    }
    // (The tiles of a flat projection are in the world of the center.)
    if (tr.flat) return out;
    const k = Math.floor((out[0] + out[2]) / 2);
    out[0] -= k; out[2] -= k;
    // (Tiles have one copy of the world here: ground on both sides of the antimeridian is the whole width.)
    if (out[0] < 0 || out[2] > 1) out[0] = 0, out[2] = 1;
    return out;
}

/** The rectangle `b` in Mercator units in units of the tile `t`, or nothing when it does not touch the tile. (That of `globeGround` is in the world 0, also when the tile is drawn in another one.) */
export function inTileUnits(tr: Transform, b: number[], t: TileID): [number, number, number, number] | undefined {
    const n = 2 ** t.z, w = tr.globeness && !tr.flat ? 0 : t.w, box = [((b[0] - w) * n - t.x) * EXTENT, (b[1] * n - t.y) * EXTENT, ((b[2] - w) * n - t.x) * EXTENT, (b[3] * n - t.y) * EXTENT] as [number, number, number, number];
    return box[0] > EXTENT || box[1] > EXTENT || box[2] < 0 || box[3] < 0 ? undefined : box;
}

/**
 * The questions for the `tiles` of a source, for its layers `sets` that are found by sight on a globe: each tile that touches the ground of the
 * rectangle `box`, with that ground in its units. `sightTouches` tests what the tiles give.
 */
export function sightQuestions(tr: Transform, q: Pick<Tests, 'tileShift' | 'setReach'>, box: number[], sets: QuerySet[], tiles: TileID[]) {
    // (The rectangle grows by the reach of a circle that is four times as near as the center of the map, and the ground by the largest `*-translate`.)
    const b = globeGround(tr, box, Math.min(4 * Math.max(...sets.map(q.setReach)), Math.max(tr.width, tr.height))), m = Math.max(...sets.map(s => Math.hypot(...q.tileShift(tr, s) ?? [0]))) / tr.worldSize;
    return tiles.flatMap(t => {
        const at = inTileUnits(tr, [b[0] - m, b[1] - m, b[2] + m, b[3] + m], t);
        return at ? [{t, box: at, sets: sets.map(s => ({...s, radius: 0, size: undefined, translate: undefined}))}] : [];
    });
}

/** Whether the map does not draw the Mercator position (x, y) at the height `h`, because it is on the far side of the globe. */
function beyond(tr: Transform, x: number, y: number, h: number, raised?: string): boolean {
    const G = tr.globe!, t = tr.globeness;
    if (t === 1 || tr.flat || raised) return G.hidden(tr, x, y, 0, h);
    // (While the globe is mixed with Mercator, the GPU cuts the far side by the mixed depth: see `mixClip` and `local` of globe.ts.)
    const s = G.sphere(x, y), {m, horizon} = G.frame(tr), w = m[3] * s[0] + m[7] * s[1] + m[11] * s[2] + m[15], flat = tr.cameraDistance / tr.perspectiveAt(x, y);
    return clamp((t - 0.2) / 0.8, 0, 1) * (1 - Math.min(G.side(tr, x, y) / Math.max(1 + horizon[3], 1e-9), 0.5)) * w > flat + (w - flat) * t;
}

const lineSizes = new WeakMap<QuerySet, ReturnType<typeof compileProp>[]>();

/**
 * Whether the feature `f` of one of the `sets` is drawn in the rectangle `box` of the screen, as the shaders `circle`, `line` and `fill` of gl.ts
 * draw it. `f` has its geometry, and the height of each point in `heights`. `raised` is the `heightMode` of its source, and `t` its tile.
 */
export function sightTouches(tr: Transform, q: Tests, sets: QuerySet[], f: FoundFeature, box: number[], states?: MapStates['f'][string], t?: TileID, raised?: string): boolean {
    const s = sets.find(s => s.layer === f.layer)!;
    const g = f.geometry as {type: string; coordinates: any};
    const parts: number[][][] = g.type === 'Point' ? [[g.coordinates]] : /^(MultiPoint|LineString)$/.test(g.type) ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.coordinates;
    const type = drawnAs(s);
    let r = type === 'fill' ? 0 : s.radius, offset = 0;
    if (type === 'circle') r = q.circleRadius(s, f as QueriedFeature, states);
    else if (type === 'line' && s.size) {
        let c = lineSizes.get(s);
        if (!c) lineSizes.set(s, c = [compileProp(s.size.a, 'number', 1), compileProp(s.size.b, 'number', 0), compileProp(s.size.o, 'number', 0)]);
        const [a, b, o] = c.map(p => p.eval(s.size!.zoom, q.typed(f, states)));
        r = q.sizeOf(true, a, b); offset = o;
    }
    return screenTouches(tr, q, type, s, tr.proj.c ? parts : parts.map(p => p.map(([lng, lat]) => [tr.proj.x(lng, lat), tr.proj.y(lng, lat)])), f.heights, box, r, offset, raised, t);
}

/**
 * `sightTouches` for `parts`, the points in Mercator units (0 to 1). `r`: the radius of the circle with its stroke, or half of the
 * width of the line, in pixels. Without `t` it is a live point.
 */
export function screenTouches(tr: Transform, q: Tests, type: string, s: QuerySet, parts: number[][][], heights: number[] | undefined, box: number[], r: number, offset = 0, raised?: string, t?: TileID): boolean {
    const ws = tr.worldSize, m = q.tileShift(tr, s) ?? [0, 0], d = tr.cameraDistance, near = d / 100, G = tr.globeness ? tr.globe! : null, RAD = Math.PI / 180;
    // (The turn of the world around the central meridian of a flat projection: a line does not cross the meridian opposite to it.)
    const middle = G && tr.flat ? G.frame(tr).horizon[0] / 2 / Math.PI : 0, turn = (x: number) => Math.floor(x - middle);
    const at = (x: number, y: number, h: number) => q.place(tr, x, y, h);
    const inside = (points: number[][]) => q.touches(3, points.flatMap(p => [p[0], p[1]]), [points.length], 0, 0, 0, box);
    /** A point on the screen: x, y and the height, its distance from the camera (0: not drawn), and its pixels. */
    const point = (x: number, y: number, up = 0) => {
        const h = up + (raised !== 'absolute' && tr.heightAt ? tr.heightAt(x, y, undefined, t?.z) : 0), p = at(x, y, h);
        return [x, y, h, G && beyond(tr, x, y, h, raised) ? 0 : p[2], p[0], p[1]];
    };
    // How much longer than in Mercator a step in the direction (nx, ny) is, to be as long on the globe or on the plane of a flat projection (`lineScale` of the shaders).
    const grow = (x: number, y: number, nx: number, ny: number) => {
        if (!G) return 1;
        const S = G.stretch?.(tr, x, y) ?? [1, 0, 0, 1], k = Math.cosh(Math.PI * (1 - 2 * y)) * Math.cos(clamp(tr.scaleLat(), -85.051129, 85.051129) * RAD);
        return 1 + (k / Math.hypot(S[0] * nx + S[1] * ny, S[2] * nx + S[3] * ny) - 1) * tr.globeness;
    };
    if (type === 'fill' && G) {
        // (A fill that has no side in the rectangle has all of it or nothing: one place in the rectangle tells which.)
        const all = parts.flatMap(p => p.flatMap(c => [c[0], c[1]]));
        let n = 0;
        const ends = parts.map(p => n += p.length), [x0, y0, x1, y1] = box;
        for (const [px, py] of [[(x0 + x1) / 2, (y0 + y1) / 2], [clamp(tr.cx, x0, x1), clamp(tr.cy, y0, y1)], [x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
            const [x, y] = tr.screenToMerc(px, py), [sx, sy] = tr.mercToScreen(x, y);
            if (Math.hypot(sx - px, sy - py) > 1) continue; // (space beside the globe)
            const u = x - m[0] / ws, v = y - m[1] / ws;
            if (q.touches(3, all, ends, u - Math.floor(u), v, 0)) return true;
            break;
        }
    }
    /** Whether the line from `a` to `b` is drawn in the rectangle. */
    const piece = (a: number[], b: number[]): boolean => {
        if (a[3] < near && b[3] < near || a[0] === b[0] && a[1] === b[1]) return false;
        // (The part of the segment in front of the camera. The numbers are linear along it, but not on the globe, where an end can be hidden.)
        if (a[3] < near || b[3] < near) {
            if (G) {
                // (The part of a short piece up to the horizon, found by halves.)
                if (heights) return false;
                let on = a[3] < near ? b : a, off = on === a ? b : a;
                for (let i = 0; i < 8; i++) { const c = point((on[0] + off[0]) / 2, (on[1] + off[1]) / 2); if (c[3] < near) off = c; else on = c; }
                return on !== a && on !== b && piece(a[3] < near ? on : a, a[3] < near ? b : on);
            }
            const cut = a.map((v, k) => v + (b[k] - v) * (near - a[3]) / (b[3] - a[3]));
            if (a[3] < near) a = cut; else b = cut;
        } else if (G) {
            if (tr.flat && turn(a[0]) !== turn(b[0])) return false;
            // (Most pieces are far from the rectangle.)
            const l = 2 * (r + Math.abs(offset)) * Math.max(1, d / Math.min(a[3], b[3])) + 2;
            if (Math.max(a[4], b[4]) < box[0] - l || Math.min(a[4], b[4]) > box[2] + l || Math.max(a[5], b[5]) < box[1] - l || Math.min(a[5], b[5]) > box[3] + l) return false;
            if (type === 'fill') return q.touches(2, [a[4], a[5], b[4], b[5]], [2], 0, 0, 0, box);
        }
        // The line lies level at its height, with the width in pixels that it has at the height of the center of the map (see `u_center`).
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l, ny = (b[0] - a[0]) / l;
        const side = (p: number[], w: number) => { const k = (raised ? Math.min(p[3] / at(p[0], p[1], tr.elevation)[2] || 1, 1) : 1) * grow(p[0], p[1], nx, ny) / ws * w; return at(p[0] + nx * k, p[1] + ny * k, p[2]); };
        return inside([side(a, offset - r), side(b, offset - r), side(b, offset + r), side(a, offset + r)]);
    };
    let i = 0;
    return parts.some(part => {
        let a: number[] | undefined;
        // The map cuts a line for the globe into short pieces (`globeGrid` of tile.ts), but not one with heights.
        const pieces = G && !heights && tr.zoom < 12 ? 40 * 2 ** (tr.zoom / 2) : 0;
        return part.some(([x, y]) => {
            const up = heights?.[i++] ?? 0;
            x += (t ? t.w : tr.copies ? Math.round(tr.mx - x) : 0) + m[0] / ws; y += m[1] / ws;
            if (type === 'circle') {
                const [, , h, depth, px, py] = point(x, y, up);
                if (depth < near) return false;
                const k = d / depth, [onMap, scaled] = s.pitch ?? [false, true], R = scaled ? r * k : r;
                if (!onMap) return Math.hypot(Math.max(box[0] - px, 0, px - box[2]), Math.max(box[1] - py, 0, py - box[3])) <= R;
                return inside(Array.from({length: 24}, (_, j) => { const a = j * Math.PI / 12, u = Math.cos(a), v = Math.sin(a), l = R / k / ws * grow(x, y, u, v); return at(x + u * l, y + v * l, h); }));
            }
            const from = a, n = from ? clamp(Math.ceil(Math.max(Math.abs(x - from[0]), Math.abs(y - from[1])) * pieces), 1, 256) : 1;
            for (let j = 1; j <= n; j++) {
                const b = from && j < n ? point(from[0] + (x - from[0]) * j / n, from[1] + (y - from[1]) * j / n) : point(x, y, up), last = a;
                a = b;
                if (last && piece(last, b)) return true;
            }
            return false;
        });
    });
}
