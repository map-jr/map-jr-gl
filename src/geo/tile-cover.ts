// The tiles that cover a view. The page script of the main entry does not have this code (#2861): only the engine and the
// entry maplibre-compat find tiles. The build gives the compat entry a copy of its own (`compatCopy` in build.mjs), because a file
// that it shared with the engine for the main thread would be one more request. So this file has no state.
import {MIN_TILE_SIZE, TILE_SIZE, clamp, type TileID, type Transform} from './geo.ts';

/** The screen's corners on the ground: one quad on flat ground, two (lowest and highest ground in view) with 3D terrain. */
export function cornersOnGround(tr: Transform): [number, number][][] {
    // Ground level with the camera has no sensible footprint, so a height is kept well below the camera, or well above
    // it when the camera is below the lowest ground (above a pitch of 90).
    const ppm = tr.pixelsPerMetre, d = tr.cameraDistance, cam = d * Math.cos(tr.pitch * Math.PI / 180), gap = 0.4 * Math.max(Math.abs(cam), 0.01 * d);
    const zs = tr.groundRange ? tr.groundRange.map(h => (h - tr.elevation) * ppm) : [tr.flatZ], below = zs[0] < cam;
    const planes = zs.map(z => below ? Math.min(cam - gap, z) : Math.max(cam + gap, z));
    // Without 3D terrain, as the bottom edge of the view nears the horizon (within 15°), the area also covers a plane
    // up to 500 m above the center (at most at the camera, which `screenToMerc` keeps apart), so that the tiles
    // behind the bottom edge whose buildings rise into view stay (MapLibre GL JS's getElevationForTileCulling; #2719).
    const near = clamp((15 - 89.25 + tr.pitch + tr.fov * 90 / Math.PI) / 15, 0, 1);
    if (!tr.groundRange && near && below) planes.push(Math.min(cam, near * 500 * ppm));
    // Symbols in the air (#6032): what is seen up to their height is above the area between that of the ground and that of the plane
    // at their height, or the point under the camera when they are higher than the camera. (They are also seen past the horizon of 3D terrain.)
    if (tr.aloft && below) planes.push(Math.min(cam, zs[zs.length - 1] + tr.aloft * ppm));
    // (The ground itself, the first plane, needs tiles as far as it is drawn, or the background shows between the tiles and the sky, #5475.)
    return planes.map((z, i) => { const top = i || tr.groundRange && !tr.aloft ? undefined : tr.groundTop?.(); return screenArea(tr, z, top).map(([x, y]) => tr.screenToMerc(x, y, z, false, top)); });
}

/**
 * The corners of the screen. With a roll, the horizon (or the line of `underside` for the plane `z`) crosses the
 * screen at a slant: the area is then the screen less the part beyond that line, with up to five corners.
 */
function screenArea(tr: Transform, z: number, top = tr.horizon()): number[][] {
    const c = [[0, 0], [tr.width, 0], [tr.width, tr.height], [0, tr.height]];
    if (!tr.roll) return c;
    const under = tr.underside(z), lim = under ?? -top, s = under === null ? 1 : -1, out: number[][] = [];
    const u = c.map(([x, y]) => tr.rolled(x - tr.cx, y - tr.cy, true));
    u.forEach((a, i) => {
        const b = u[(i + 1) % 4], fa = s * (a[1] - lim), fb = s * (b[1] - lim);
        if (fa >= 0) out.push(a);
        if (fa * fb < 0) out.push([a[0] + (b[0] - a[0]) * fa / (fa - fb), lim]);
    });
    return (out.length > 2 ? out : u).map(([x, y]) => { const [sx, sy] = tr.rolled(x, y); return [sx + tr.cx, sy + tr.cy]; });
}

/**
 * The tiles that cover the view of `tr`. `tileSize` shifts the zoom level chosen: 256px tiles are fetched one level deeper than 512px ones.
 */
export function coverTiles(tr: Transform, minzoom: number, maxzoom: number, tileSize = TILE_SIZE, round = false, lod?: number[]): TileID[] {
    // (A `tileSize` below 64 pixels counts as 64: a source with a `tileSize` of 1 asked for thousands of tiles and froze
    // the page, and one of 0 never ended; #4069. The engine warns about it in `setStyle`.)
    tileSize = Math.max(MIN_TILE_SIZE, tileSize) || TILE_SIZE;
    const all = cover(tr, minzoom, maxzoom, tileSize, round, lod);
    // (With a flat projection of reproject.ts, a tile of another world is the part of the world past the meridian opposite the center, and not a copy.)
    return tr.copies || tr.globeness ? all : all.filter(t => !t.w);
}

function cover(tr: Transform, minzoom: number, maxzoom: number, tileSize: number, round: boolean, lod?: number[]): TileID[] {
    // Image tiles switch level at the half-way point (as MapLibre does) so they are never stretched more than about 1.4x.
    // (Below zoom 0 the tiles of zoom 0 are drawn smaller.)
    const want = Math.max(0, (round ? Math.round : Math.floor)(tr.zoom - sunkBy(tr) + Math.log2(TILE_SIZE / tileSize)));
    // Below a source's minimum zoom nothing is drawn (as in MapLibre); shrinking its coarsest tiles would mean
    // loading ever more of them the further out the map goes.
    if (tr.globeness) return tr.globe!.covering(tr, minzoom, maxzoom, tileSize, round);
    if (want < minzoom) return [];
    const z = Math.min(want, maxzoom), n = 2 ** z;
    // (With 3D terrain, ground that is nearer to the camera than the center can take a deeper level, as in MapLibre.)
    if (tr.pitch > 0.5) return coveringPitched(tr, levelsVary(tr) ? maxzoom : z, tr.zoom + Math.log2(TILE_SIZE / tileSize), round, lod, minzoom);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [mx, my] of cornersOnGround(tr).flat()) {
        x0 = Math.min(x0, mx); x1 = Math.max(x1, mx);
        y0 = Math.min(y0, my); y1 = Math.max(y1, my);
    }
    const out: TileID[] = [];
    const cx = tr.mx * n, cy = tr.my * n;
    // A tile whose edge touches the edge of the view is in the cover on every side, as in MapLibre GL JS: a circle or
    // a line of that tile can reach into the view (#3552).
    const tx0 = Math.ceil(x0 * n) - 1, tx1 = Math.floor(x1 * n);
    const ty0 = clamp(Math.ceil(y0 * n) - 1, 0, n - 1), ty1 = clamp(Math.floor(y1 * n), 0, n - 1);
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > (tr.maxTiles ?? Infinity)) throw new RangeError('tiles');
    for (let tx = tx0; tx <= tx1; tx++) {
        const w = Math.floor(tx / n), x = tx - w * n;
        for (let y = ty0; y <= ty1; y++) out.push({z, x, y, w, key: `${z}/${x}/${y}`});
    }
    const d = (t: TileID) => (t.x + t.w * n + 0.5 - cx) ** 2 + (t.y + 0.5 - cy) ** 2;
    return out.sort((a, b) => d(a) - d(b));
}

/**
 * The levels of zoom that flat ground is farther away than the center, when the center is above it (`elevation`, or
 * `follow` of a point of a source with `heightMode`). The tiles have the levels of the camera at the same place whose
 * center is on the ground. With the zoom of the center, a camera at a plane 8.7 km high asked for 29,146 tiles of zoom 18. The
 * rule of MapLibre GL JS (`levelsVary`) takes the distance of each tile, so it has no such term.
 */
export function sunkBy(tr: Transform) { return levelsVary(tr) ? 0 : Math.log2(1 + Math.max(0, -tr.flatZ) / tr.cameraDistance / Math.cos(tr.pitch * Math.PI / 180)); }

/** Whether the tile cover of a tilted camera takes the rule of MapLibre GL JS (see `coveringPitched`). */
export function levelsVary(tr: Transform) { return !!tr.heightAt || tr.pitch > clamp(78.5 - tr.fov * 90 / Math.PI, 0, 60); }

/**
 * The level that the rule of MapLibre GL JS gives a tile (its corners in Mercator units), for a map of the zoom `exact`, or null when every
 * tile takes the zoom of the center (#1045).
 */
export function levelAt(tr: Transform, exact: number, round = false, lod = [9.314, 3]) {
    // As in MapLibre GL JS, the zoom varies with the distance from the camera with 3D terrain, and above the pitch
    // where MapLibre GL JS starts to vary it (78.5° less half the field of view, at most 60°).
    if (!levelsVary(tr)) return null;
    // (The rule takes the height of the camera above the plane of the center, as MapLibre GL JS does, also when the center
    // has an `elevation` above flat ground (#1854). Above a pitch of 90 the camera can be below that plane. At a pitch of
    // 90, to which terrain can raise a camera, that height is almost 0, as in MapLibre GL JS: the tile under the camera
    // takes the deepest level and the tiles beside the camera's tiles keep their own level (#4147).)
    const d = tr.cameraDistance, ws = tr.worldSize, cam = tr.cameraPosition(), zoomAt = lodZoom(lod, exact, Math.abs(Math.cos(tr.pitch * Math.PI / 180) * d) / ws, d / ws, tr.fov);
    return (x0: number, y0: number, x1: number, y1: number) => (round ? Math.round : Math.floor)(zoomAt(Math.hypot(clamp(cam[0], x0, x1) - cam[0], clamp(cam[1], y0, y1) - cam[1])));
}

/**
 * Tile cover for a tilted camera. The view is a trapezoid on the ground whose far edge covers much more area,
 * drawn much smaller, so tiles are chosen by descending a quadtree and stopping earlier the farther away a tile is.
 */
function coveringPitched(tr: Transform, maxZ: number, exact: number, round: boolean, lod?: number[], minZ = 0): TileID[] {
    // The area to cover: the screen's footprint on the ground (with 3D terrain, the hull of its lowest and highest footprints).
    // (The terms that do not depend on the tile are computed once here, not at each step of the visit: #4613.)
    const fp = cornersOnGround(tr), pts = fp.flat().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cross = (o: number[], p: number[], q: number[]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const half = (list: [number, number][]) => { const h: [number, number][] = []; for (const p of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const quad = pts.length > 4 ? [...half(pts), ...half([...pts].reverse())] : fp[0];
    const mid = [quad.reduce((t, q) => t + q[0], 0) / quad.length, quad.reduce((t, q) => t + q[1], 0) / quad.length];
    const level = levelAt(tr, exact, round, lod);
    // Separating-axis test between that convex area and a tile's square: the bounds of the area, and each edge with
    // the side of the area (an edge whose line passes through the middle separates nothing).
    let qx0 = Infinity, qx1 = -Infinity, qy0 = Infinity, qy1 = -Infinity;
    const edges: number[] = [];
    for (let i = 0; i < quad.length; i++) {
        const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % quad.length], nx = by - ay, ny = ax - bx;
        qx0 = Math.min(qx0, ax); qx1 = Math.max(qx1, ax); qy0 = Math.min(qy0, ay); qy1 = Math.max(qy1, ay);
        const inside = Math.sign((mid[0] - ax) * nx + (mid[1] - ay) * ny);
        if (inside) edges.push(ax, ay, nx, ny, inside);
    }
    const overlaps = (x0: number, y0: number, x1: number, y1: number) => {
        if (qx1 < x0 || qx0 > x1 || qy1 < y0 || qy0 > y1) return false;
        for (let i = 0; i < edges.length; i += 5) {
            const ax = edges[i], ay = edges[i + 1], nx = edges[i + 2], ny = edges[i + 3], s = edges[i + 4];
            // (Each corner strictly on the far side of the edge: the sign of its side is the opposite of the middle's.)
            if (((x0 - ax) * nx + (y0 - ay) * ny) * s < 0 && ((x1 - ax) * nx + (y0 - ay) * ny) * s < 0
                && ((x1 - ax) * nx + (y1 - ay) * ny) * s < 0 && ((x0 - ax) * nx + (y1 - ay) * ny) * s < 0) return false;
        }
        return true;
    };
    const out: TileID[] = [];
    const visit = (z: number, x: number, y: number, w: number) => {
        const n = 2 ** z, x0 = (x + w * n) / n, y0 = y / n, x1 = x0 + 1 / n, y1 = y0 + 1 / n;
        if (!overlaps(x0, y0, x1, y1)) return;
        const wanted = level ? Math.min(maxZ, level(x0, y0, x1, y1)) : maxZ;
        // Far ground that wants a level below the source's minimum zoom has no tile, as in MapLibre (#1480).
        if (z >= maxZ || z >= wanted) { if (z >= minZ) { if (out.length >= (tr.maxTiles ?? Infinity)) throw new RangeError('tiles'); out.push({z, x, y, w, key: `${z}/${x}/${y}`}); } return; }
        for (let i = 0; i < 4; i++) visit(z + 1, x * 2 + (i & 1), y * 2 + (i >> 1), w);
    };
    for (let w = Math.floor(qx0), w1 = Math.floor(qx1); w <= w1; w++) visit(0, 0, 0, w);
    const dist = (t: TileID) => { const n = 2 ** t.z; return ((t.x + 0.5) / n + t.w - tr.mx) ** 2 + ((t.y + 0.5) / n - tr.my) ** 2; };
    return out.sort((a, b) => dist(a) - dist(b));
}

/**
 * The zoom that a tile wants in a pitched view, as `createCalculateTileZoomFunction` of MapLibre GL JS computes it:
 * less detail with the distance from the camera to the nearest point of the tile, less again for ground seen at a flat
 * angle (more so with more `levels` on screen), and less everywhere when the view would need more than `ratio` times
 * the tiles of an unpitched view. `dz` is the height of the camera and `d3` the distance to the center. The terms of
 * the camera are computed once: the function returned takes the distance `d2` on the ground from the camera to the
 * tile, in the same unit, and gives the zoom.
 */
export function lodZoom([levels, ratio]: number[], zoom: number, dz: number, d3: number, f: number) {
    const H = 89.25 * Math.PI / 180, b = 2 * ((levels - 1) / Math.log2(Math.cos(H - f) / Math.cos(H)) - 1);
    const sum = (a: number, c: number) => { let s = 0; for (let i = 0; i < 10; i++) s += Math.cos(a + (i + 0.5) / 10 * (c - a)) ** (b - 1); return s * (c - a) / 10; };
    const pitch = Math.acos(dz / d3), hi = Math.min(H, pitch + f / 2), lo = Math.min(hi, pitch - f / 2);
    const fov = Math.max(0.5, Math.cos(f / 2)), more = Math.log2(Math.max(1, sum(lo, hi) / sum(-f / 2, f / 2) / ratio)) / 2;
    return (d2: number) => { const d = Math.hypot(d2, dz); return zoom + Math.log2(d3 / d / fov) + b * Math.log2(dz / d) / 2 - more; };
}
