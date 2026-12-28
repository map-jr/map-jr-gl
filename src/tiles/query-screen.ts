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

/**
 * The questions of a query of the data of a source on a globe (`querySourceFeatures`): each of the `tiles`, which are those that the map
 * draws, with the rectangle `box` of the screen in its units, once for each turn around the world in which the rectangle reaches it.
 * (Below zoom 5 the map draws tiles of a lower level than its zoom, so the tiles of `tilesUnderBox` are not those of the map: #5759.)
 */
export function dataQuestions(tr: Transform, box: number[], sets: QuerySet[], tiles: TileID[]) {
    let [w, s, e, n] = tr.globe!.bounds(tr, box as [number, number, number, number]);
    // (Points on the two sides of the meridian opposite the center leave a gap there: all longitudes count then.)
    if (e - w > 180) e = (w = tr.lng - 180) + 360;
    const west = mercX(w), east = mercX(e), north = clamp(mercY(n), 0, 1), south = clamp(mercY(s), 0, 1);
    return tiles.flatMap(t => {
        const c = 2 ** t.z, out: {t: TileID; box: [number, number, number, number]; sets: QuerySet[]}[] = [];
        for (let k = Math.ceil(west - (t.x + 1) / c); k <= east - t.x / c; k++) out.push({t, box: [((west - k) * c - t.x) * EXTENT, (north * c - t.y) * EXTENT, ((east - k) * c - t.x) * EXTENT, (south * c - t.y) * EXTENT], sets});
        return out;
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

const lineSizes = new WeakMap<QuerySet, ReturnType<typeof compileProp>[]>(), lineLooks = new WeakMap<QuerySet, ReturnType<typeof compileProp>[]>();
/** How a line is drawn at its ends and at its corners. `closed`: it is the ring of a polygon, which has a corner where it starts. */
interface LineLook { cap: string; join: string; limit: number; closed: boolean }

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
    let look: LineLook | undefined;
    if (type === 'line') {
        let c = lineLooks.get(s);
        if (!c) lineLooks.set(s, c = [compileProp(s.layout?.['line-cap'], 'string', 'butt'), compileProp(s.layout?.['line-join'], 'string', 'miter'), compileProp(s.layout?.['line-miter-limit'], 'number', 2)]);
        const [cap, join, limit] = c.map(p => p.eval(s.size?.zoom ?? tr.zoom, q.typed(f, states)));
        look = {cap, join, limit, closed: /Polygon/.test(g.type)};
    }
    return screenTouches(tr, q, type, s, tr.proj.c ? parts : parts.map(p => p.map(([lng, lat]) => [tr.proj.x(lng, lat), tr.proj.y(lng, lat)])), f.heights, box, r, offset, raised, t, look);
}

/**
 * `sightTouches` for `parts`, the points in Mercator units (0 to 1). `r`: the radius of the circle with its stroke, or half of the
 * width of the line, in pixels. Without `t` it is a live point.
 */
export function screenTouches(tr: Transform, q: Tests, type: string, s: QuerySet, parts: number[][][], heights: number[] | undefined, box: number[], r: number, offset = 0, raised?: string, t?: TileID, look?: LineLook): boolean {
    const ws = tr.worldSize, m = q.tileShift(tr, s) ?? [0, 0], d = tr.cameraDistance, near = d / 100, G = tr.globeness ? tr.globe! : null, RAD = Math.PI / 180;
    // (The turn of the world around the central meridian of a flat projection: a line does not cross the meridian opposite to it.)
    const middle = G && tr.flat ? G.frame(tr).horizon[0] / 2 / Math.PI : 0, turn = (x: number) => Math.floor(x - middle);
    const at = (x: number, y: number, h: number) => q.place(tr, x, y, h);
    const inside = (points: number[][]) => q.touches(3, points.flatMap(p => [p[0], p[1]]), [points.length], 0, 0, 0, box);
    /** A point on the screen: x, y and the height, its distance from the camera (0: not drawn), its pixels, and its height above the ground of the source. */
    const point = (x: number, y: number, up = 0) => {
        const h = up + (raised !== 'absolute' && tr.heightAt ? tr.heightAt(x, y, undefined, t?.z) : 0), p = at(x, y, h);
        return [x, y, h, G && beyond(tr, x, y, h, raised) ? 0 : p[2], p[0], p[1], up];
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
    // (The tip of a miter is `line-miter-limit` times half of the width from its corner at most.)
    const reach = look?.join === 'miter' ? Math.max(2, look.limit) : 2;
    /** Whether what the line draws at or between these points is too far from the rectangle (most of it is). */
    const far = (a: number[], b: number[]) => {
        const l = reach * (r + Math.abs(offset)) * Math.max(1, d / Math.min(a[3], b[3])) + 2;
        return Math.max(a[4], b[4]) < box[0] - l || Math.min(a[4], b[4]) > box[2] + l || Math.max(a[5], b[5]) < box[1] - l || Math.min(a[5], b[5]) > box[3] + l;
    };
    /** The point `p` of a line moved by (u, v) pixels on the ground. The line lies level at its height, with the width in pixels that it has at the height of the center of the map (see `u_center`). */
    const moved = (p: number[], u: number, v: number) => {
        const l = Math.hypot(u, v), k = l && (raised ? Math.min(p[3] / at(p[0], p[1], tr.elevation)[2] || 1, 1) : 1) * grow(p[0], p[1], u / l, v / l) / ws;
        return at(p[0] + u * k, p[1] + v * k, p[2]);
    };
    /** The normal of the segment from `a` to `b`, to the right of its direction. */
    const normal = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
    /** Whether the line from `a` to `b` is drawn in the rectangle. `ma` and `mb`: how far `line-offset` moves its ends, in pixels, where they are corners. */
    const piece = (a: number[], b: number[], ma?: number[], mb?: number[]): boolean => {
        if (a[3] < near && b[3] < near || a[0] === b[0] && a[1] === b[1]) return false;
        // (The part of the segment in front of the camera. The numbers are linear along it, but not on the globe, where an end can be hidden.)
        if (a[3] < near || b[3] < near) {
            if (G) {
                // (The part of a short piece up to the horizon, found by halves.)
                if (heights) return false;
                let on = a[3] < near ? b : a, off = on === a ? b : a;
                for (let i = 0; i < 8; i++) { const c = point((on[0] + off[0]) / 2, (on[1] + off[1]) / 2); if (c[3] < near) off = c; else on = c; }
                return on !== a && on !== b && (a[3] < near ? piece(on, b, undefined, mb) : piece(a, on, ma));
            }
            const cut = a.map((v, k) => v + (b[k] - v) * (near - a[3]) / (b[3] - a[3]));
            if (a[3] < near) a = cut, ma = undefined; else b = cut, mb = undefined;
        } else if (G) {
            if (tr.flat && turn(a[0]) !== turn(b[0]) || far(a, b)) return false;
            if (type === 'fill') return q.touches(2, [a[4], a[5], b[4], b[5]], [2], 0, 0, 0, box);
        }
        const [nx, ny] = normal(a, b), side = (p: number[], [u, v]: number[] = [nx * offset, ny * offset], w: number) => moved(p, u + nx * w, v + ny * w);
        return inside([side(a, ma, -r), side(b, mb, -r), side(b, mb, r), side(a, ma, r)]);
    };
    /** Whether the circle of the radius `r` around the point `p`, moved by (u, v), is drawn in the rectangle. */
    const disc = (p: number[], [u, v]: number[], r: number) => inside(Array.from({length: 24}, (_, j) => { const a = j * Math.PI / 12; return moved(p, u + r * Math.cos(a), v + r * Math.sin(a)); }));
    // The map cuts a line for the globe into short pieces (`globeGrid` of tile.ts), but not one with heights.
    const pieces = G && !heights && tr.zoom < 12 ? 40 * 2 ** (tr.zoom / 2) : 0;
    let i = 0;
    return parts.some(part => {
        const ps = part.map(([x, y]) => point(x + (t ? t.w : tr.copies ? Math.round(tr.mx - x) : 0) + m[0] / ws, y + m[1] / ws, heights?.[i++]))
            .filter((p, i, all) => type === 'circle' || !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
        if (type === 'circle') return ps.some(p => {
            const [x, y, h, depth, px, py] = p;
            if (depth < near) return false;
            const k = d / depth, [onMap, scaled] = s.pitch ?? [false, true], R = scaled ? r * k : r;
            if (!onMap) return Math.hypot(Math.max(box[0] - px, 0, px - box[2]), Math.max(box[1] - py, 0, py - box[3])) <= R;
            return inside(Array.from({length: 24}, (_, j) => { const a = j * Math.PI / 12, u = Math.cos(a), v = Math.sin(a), l = R / k / ws * grow(x, y, u, v); return at(x + u * l, y + v * l, h); }));
        });
        const n = ps.length - 1, ns = ps.slice(1).map((p, i) => normal(ps[i], p));
        /** Where `line-offset` moves the end of the segment before each point, and the start of the one after it, as `tessellateLine` does. */
        const ends: number[][][] = [], slides: (number | undefined)[] = [];
        if (look && ps.some((p, i) => {
            const a = ns[i - 1] ?? (look.closed ? ns[n - 1] : undefined), b = ns[i] ?? (look.closed ? ns[0] : undefined), c = a ?? b;
            if (!c) return false;
            const u = c[0] + (b ?? c)[0], v = c[1] + (b ?? c)[1], l = Math.hypot(u, v), cos = l / 2, x = u / (l || 1), y = v / (l || 1), ease = cos < 0.5 ? clamp(0.2 / cos - 0.6, 0, 1) * offset : 0, k = cos < 0.5 ? 2 * (offset - ease) : offset / cos;
            const [ma, mb] = ends[i] = [c, b ?? c].map(e => [x * k + e[0] * ease, y * k + e[1] * ease]);
            // (A line with heights has that stop at each corner sharper than 75 degrees, because its height changes there.)
            slides[i] = cos < 0.5 && offset || heights && cos < 0.7934 ? Math.sign(c[0] * (b ?? c)[1] - c[1] * (b ?? c)[0]) * k * Math.sqrt(1 - Math.max(cos, 0.5) ** 2) : undefined;
            if (p[3] < near || G && far(p, p)) return false;
            if ((a && b ? look.join : look.cap) === 'round') return disc(p, ma, r) || ease !== 0 && disc(p, mb, r);
            const shape = (...to: number[][]) => inside(to.map(([u, v]) => moved(p, u, v))), e = b ?? c;
            // (A square end goes on by half of the width.)
            if (!a || !b) { const w = a ? r : -r; return look.cap === 'square' && shape([ma[0] - c[0] * r, ma[1] - c[1] * r], [ma[0] + c[0] * r, ma[1] + c[1] * r], [ma[0] + c[0] * r + c[1] * w, ma[1] + c[1] * r - c[0] * w], [ma[0] - c[0] * r + c[1] * w, ma[1] - c[1] * r - c[0] * w]); }
            // (The outer side of the corner, with the tip of a miter.)
            const o = c[0] * e[1] < c[1] * e[0] ? r : -r;
            return shape(ma, [ma[0] + c[0] * o, ma[1] + c[1] * o], ...look.join === 'miter' && cos * look.limit >= 1 ? [[ma[0] + x * o / cos, ma[1] + y * o / cos]] : [], [mb[0] + e[0] * o, mb[1] + e[1] * o]);
        })) return true;
        return ns.some(([u, v], i) => {
            const from = ps[i], to = ps[i + 1], dx = to[0] - from[0], dy = to[1] - from[1], n = clamp(Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * pieces), 1, 256);
            // (15 pixels from a sharp corner the segment has its own offset again, moved along it by `slides`: see `near` in `tessellateLine`.)
            const w = 15 / 512 / 2 ** Math.max(t?.z ?? 0, Math.floor(tr.zoom)) / Math.hypot(dx, dy), stops: [number, number[]?][] = [[0, ends[i]?.[1]]], slid = (k: number) => [u * offset + v * k, v * offset - u * k];
            const s0 = slides[i], s1 = slides[i + 1];
            if (s0 !== undefined && w * n < 0.5) stops.push([w, slid(s0)]);
            for (let j = 1; j < n; j++) stops.push([j / n]);
            if (s1 !== undefined && w * n < 0.5) stops.push([1 - w, slid(-s1)]);
            stops.push([1, ends[i + 1]?.[0]]);
            let last = from;
            return stops.some(([k, m], j) => {
                if (!j) return false;
                const a = last;
                // (A line with heights has only the stops near its sharp corners, and the tile gives them the height of the corner.)
                last = k < 1 ? point(from[0] + dx * k, from[1] + dy * k, (k < 0.5 ? from : to)[6]) : to;
                return piece(a, last, stops[j - 1][1], m);
            });
        });
    });
}
