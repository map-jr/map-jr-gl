import {TOPS} from '../tiles/tile.ts';
import {Transform, clamp, type TileID, EXTENT, MAX_LAT, toLngLat, TILE_SIZE, MIN_TILE_SIZE, type Mat} from './geo.ts';
import {cornersOnGround, coverTiles, levelsVary, lodZoom, sunkBy} from './tile-cover.ts';


/**
 * The deep walk of `Transform.blocked` for the labels of the engine: between two points where the line of sight is so
 * close to the ground that a ridge as steep as 2 in 1 can rise above it there, it halves the step up to `k` times
 * (#4844).
 */
function deepWalk(gap: (t: number) => number, rise: number, a: number, ga: number, b: number, gb: number, k = 5): [number, number] | undefined {
    if (!k || ga + gb >= rise * (b - a)) return;
    const m = (a + b) / 2, gm = gap(m);
    return gm < 0 ? [a, m] : deepWalk(gap, rise, a, ga, m, gm, k - 1) ?? deepWalk(gap, rise, m, gm, b, gb, k - 1);
}

/** The point in work in `projectPoints`. */
const POINT: [number, number, number] = [0, 0, 0];

/** The camera with what only the engine needs: the tiles that cover the view, the matrices of a tile, the far plane. The page uses `Transform`. */
export class EngineTransform extends Transform {
    /** The most tiles that `tileCover` returns for one source. A cover with more throws a `RangeError` before it is built (the server render sets it). */
    override maxTiles = Infinity;
    override tileCover(minzoom: number, maxzoom: number, tileSize?: number, round?: boolean, lod?: number[]) { return coverTiles(this, minzoom, maxzoom, tileSize, round, lod); }
    footprints() { return cornersOnGround(this); }

    /**
     * The level of the tile of `tileCover(0, 22, tileSize)` that holds the mercator point (mx, my) in view, without the work
     * of the whole cover. With a steep tilt that level can be below the zoom of the map at the center too, as in MapLibre GL JS.
     */
    coverLevel(mx: number, my: number, tileSize = TILE_SIZE): number {
        const zoom = this.zoom - sunkBy(this) + Math.log2(TILE_SIZE / (Math.max(MIN_TILE_SIZE, tileSize) || TILE_SIZE)), z = Math.max(0, Math.floor(zoom));
        // (On the globe too, from level 5 as in MapLibre GL JS: the ground near a tilted camera reads a deeper level (#5220).)
        if (this.globeness && z < 5 || this.pitch <= 0.5) return Math.min(z, 22);
        const ml = levelsVary(this), maxZ = ml ? 22 : Math.min(z, 22), d = this.cameraDistance, ws = this.worldSize, cam = this.cameraPosition();
        const zoomAt = ml ? lodZoom([9.314, 3], zoom, Math.abs(Math.cos(this.pitch * Math.PI / 180) * d) / ws, d / ws, this.fov) : null;
        // (The same descent as `visit` of coveringPitched, along the tiles that hold the point.)
        for (let level = 0; ; level++) {
            const n = 2 ** level, x0 = Math.floor(mx * n) / n, y0 = clamp(Math.floor(my * n), 0, n - 1) / n;
            const wanted = !zoomAt ? maxZ : Math.min(maxZ, Math.floor(zoomAt(Math.hypot(clamp(cam[0], x0, x0 + 1 / n) - cam[0], clamp(cam[1], y0, y0 + 1 / n) - cam[1]))));
            if (level >= maxZ || level >= wanted) return level;
        }
    }

    /**
     * With 3D terrain: the level of the terrain tile of MapLibre GL JS that holds the ground tile `id` (a tile of
     * `tileCover(0, 22)`), and so the level whose elevation tiles its mesh reads (`demLevel`). MapLibre GL JS covers the
     * ground with tiles of twice the `tileSize` of the elevation source, so with a `tileSize` of 512 that tile is mostly
     * one level above the ground tile, and of its level where the cover is finer near the camera (#4856). On the globe a
     * ground tile near the camera can be one level above that tile, because `covering` has a rule of its own (#5220).
     */
    terrainLevel(id: {z: number; x: number; y: number; w?: number}, tileSize: number): number {
        const n = 2 ** id.z;
        return Math.min(id.z + (this.globeness ? 1 : 0), this.coverLevel((id.x + 0.5) / n + (id.w ?? 0), (id.y + 0.5) / n, tileSize * 2));
    }

    /** A point in a tile (tile units, optional height in meters) to screen pixels. */
    /**
     * Tile units to screen pixels. The third value is the distance from the camera, in pixels along the view direction.
     * With `out`, the result is written into it and it is returned (on the globe, a new array is still made).
     */
    projectTile(id: TileID, x: number, y: number, meters?: number, out?: [number, number, number]): [number, number, number] {
        const t = this.terms, {ws} = t, n = 2 ** id.z, s = ws / n / EXTENT;
        meters ??= this.heightAt ? this.heightAt((id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n) : this.globeness ? this.ground : 0;
        const dx = (id.x + id.w * n) * ws / n - t.mx * ws + x * s, dy = id.y * ws / n - t.my * ws + y * s, up = (meters - this.elevation) * t.ppm;
        if (this.globeness) {
            const flat = this.view(dx, dy, up, undefined, t);
            return this.globe!.toScreen(this, (id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n, meters, flat);
        }
        return this.view(dx, dy, up, out, t);
    }

    /**
     * `projectTile` of the first `count` points of `xy` (x and y of each), which all have the height `meters`: it writes the x,
     * the y and the distance of each into `out`. A number that is not an integer is an object when it is passed to a
     * function, so text along lines projects its points through these lists (#5071).
     */
    projectPoints(id: TileID, xy: Float64Array, count: number, out: Float64Array, meters?: number) {
        if (this.heightAt || this.globeness) {
            for (let i = 0; i < count; i++) { const p = this.projectTile(id, xy[i * 2], xy[i * 2 + 1], meters, POINT); out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2]; }
            return;
        }
        // (The same steps as `projectTile` and `view`, in the same order, so that the result is the same to the last bit.)
        const {ws, mx, my, ppm, d, cos, sin, cp, sp} = this.terms, n = 2 ** id.z, s = ws / n / EXTENT, ox = (id.x + id.w * n) * ws / n - mx * ws, oy = id.y * ws / n - my * ws;
        const z = ((meters ?? 0) - this.elevation) * ppm, zc = z * cp, zs = z * sp, cx = this.cx, cy = this.cy, r = this.roll * Math.PI / 180, rc = Math.cos(r), rs = Math.sin(r);
        for (let i = 0; i < count; i++) {
            const dx = ox + xy[i * 2] * s, dy = oy + xy[i * 2 + 1] * s, rx = cos * dx - sin * dy, ry = sin * dx + cos * dy, depth = d - ry * sp - zc, k = d / depth;
            const x = rx * k, y = (ry * cp - zs) * k;
            out[i * 3] = (r ? rc * x + rs * y : x) + cx; out[i * 3 + 1] = (r ? rc * y - rs * x : y) + cy; out[i * 3 + 2] = depth;
        }
    }

    /**
     * The distance of the near plane from the camera. With 3D terrain the camera can be close above the ground: the plane is that of
     * MapLibre GL JS and of `terrainAboveCamera` (terrain.ts), or the ground in front of the camera is cut off (#5418). Without it, the plane is
     * in front of the nearest building in the view, and at most a tenth of the distance to the map center away, so that the depth far
     * away stays precise (#5494).
     */
    nearPlane(): number {
        const n = this.height / 50;
        return this.groundRange && !this.globeness ? n : clamp(this.nearest, n, Math.max(n, this.cameraDistance / 10));
    }

    /** The distance from the camera of the nearest building in the view (see `nearestWall`), which the engine sets for each frame. 0: anything can be close. */
    nearest = 0;

    /**
     * The distance from the camera, along the view, of the nearest building of the tile `id` that is in the view, or `best` when none
     * is nearer. `tops` has the heights of the buildings by cell (see `TOPS`), `height` is the height that the layer gives them, and
     * `pad` is how far `fill-extrusion-translate` moves them, in pixels. A cell counts as a box as high as its tallest building.
     */
    nearestWall(id: TileID, tops: Float32Array, height: number, pad: number, best: number): number {
        const {ws, mx, my, ppm, d, cos, sin, cp, sp} = this.terms, n = 2 ** id.z, c = ws / n / TOPS, ox = (id.x + id.w * n) * ws / n - mx * ws, oy = id.y * ws / n - my * ws;
        const {width: w, height: h, cx, cy} = this, far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)), least = h / 50, low = -this.elevation * ppm;
        // (How far the view reaches from the center: up, down and to the sides. With a roll, to its farthest corner.)
        const above = (this.roll ? far : cy) + 2, below = (this.roll ? far : h - cy) + 2, side = (this.roll ? far : Math.max(cx, w - cx)) + 2;
        const drop = sp * d - below * cp;
        /** The distance of the box from (x0, y0) to (x1, y1), in pixels from the map center, and `top` meters high. */
        const box = (x0: number, y0: number, x1: number, y1: number, top: number) => {
            const x = (x0 + x1) / 2, y = (y0 + y1) / 2, ex = (x1 - x0) / 2 + pad, ey = (y1 - y0) / 2 + pad, rx = Math.abs(cos * x - sin * y) - Math.abs(cos) * ex - Math.abs(sin) * ey;
            const ry = sin * x + cos * y, er = Math.abs(sin) * ex + Math.abs(cos) * ey, up = low + top * ppm, depth = (p: number[]) => d - p[0] * sp - p[1] * cp;
            // (Most boxes end here: too far away, too far to the side, or below the bottom of the view.)
            if (d - (ry + er) * sp - up * cp >= best || rx * d >= best * side || below * (d - (ry - er) * sp) - (ry - er) * cp * d + Math.max(low * drop, up * drop) < 0) return best;
            // (The section of the box along the view, as points (down the screen on the ground, up), cut by the bottom and the top of the view.)
            let ps = [[ry - er, low], [ry + er, low], [ry + er, up], [ry - er, up]];
            for (const side of [(p: number[]) => below * depth(p) / d - p[0] * cp + p[1] * sp, (p: number[]) => above * depth(p) / d + p[0] * cp - p[1] * sp, (p: number[]) => depth(p) - least]) ps = ps.flatMap((p, i) => {
                const q = ps[(i + 1) % ps.length], a = side(p), b = side(q), t = a / (a - b);
                return [...a >= 0 ? [p] : [], ...a >= 0 !== b >= 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : []];
            });
            // (The view is as wide as `side` at the distance `d`.)
            const zs = ps.map(depth), z = Math.max(Math.min(...zs), rx * d / side);
            return z <= Math.max(...zs) ? Math.min(best, z * 0.99) : best;
        };
        let most = 0;
        for (let i = 0; i < tops.length; i++) if (tops[i] > most) most = tops[i];
        const of = (top: number) => Math.max(top, height);
        // (The outer cells are three cells wide: what a tile has past its sides ends there.)
        if (!most || box(ox - 3 * c, oy - 3 * c, ox + (TOPS + 3) * c, oy + (TOPS + 3) * c, of(most)) >= best) return best;
        const from = (i: number) => i ? i - 1 : -3, to = (i: number) => i > TOPS ? TOPS + 3 : i;
        for (let j = 0, i = 0; j < TOPS + 2; j++) for (let k = 0; k < TOPS + 2; k++, i++) if (tops[i]) best = box(ox + from(k) * c, oy + from(j) * c, ox + to(k) * c, oy + to(j) * c, of(tops[i]));
        return best;
    }

    /** The distances of the near and the far plane from the camera, in pixels (the w of a point in clip space). */
    depthRange(): [number, number] {
        const p = this.pitch * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p), d = this.cameraDistance;
        // With 3D terrain, ground far below the map center is seen from higher up and so reaches further away.
        const drop = this.groundRange ? Math.max(0, this.elevation - this.groundRange[0]) * this.pixelsPerMetre : Math.max(0, -this.flatZ);
        // The far plane reaches the ground at the top of the screen or at the horizon, whichever is nearer (and at least 4
        // times the camera distance, for buildings beyond that ground at a low pitch).
        const top = Math.min(this.up, Math.max(0, this.horizon())), reach = cp * d - top * sp > 1e-6 ? d + top * d * sp / (cp * d - top * sp) : 100 * d;
        const far = Math.min(100 * d, Math.max(4 * d, reach * 1.01) * (1 + drop / (d * Math.max(cp, 1e-3))));
        // At least MapLibre GL JS's far plane (`farZ`, for a plane 100 m below the camera), so the tiles reach as far as
        // its ground does at a high pitch (#2211).
        return [this.nearPlane(), this.globeness ? far : Math.max(far, this.farZ())];
    }

    /** The pixels from the map center up to the farthest corner of the screen, along the up of the camera (`cy` without a roll). */
    private get up() {
        const w = this.width, h = this.height;
        return this.roll ? Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => -this.rolled(x - this.cx, y - this.cy, true)[1])) : this.cy;
    }

    /**
     * The near and far distances of MapLibre GL JS's fog (its fog matrix): the near one is the camera's distance to sea
     * level along the view, and the far one is its far plane (`farZ`).
     */
    fogRange(): [number, number] {
        const p = Math.min(this.pitch, 89.25) * Math.PI / 180, d = this.cameraDistance;
        return [Math.max(d / 2, d + this.elevation * this.pixelsPerMetre / Math.cos(p)), this.farZ()];
    }

    /**
     * With 3D terrain: the opacity of a label whose anchor is `h` m high at (mx, my) and `depth` from the camera, by how
     * far behind the ground it is, as MapLibre GL JS finds it in its symbol shaders (`calculate_visibility`). MapLibre GL
     * JS compares the depth of the anchor with the depth of the ground at its pixel, in its depth range (the near plane is
     * 1/50 of the height of the map, the far one is `farZ`): a label up to 0.0001 of that range behind the ground is drawn,
     * and one 0.0021 or more behind it is not. When the anchor is not wholly in view, the opacity is the mean with that
     * of the point 0.5% of the height of the map above it on the screen, at the same depth.
     */
    seen(mx: number, my: number, h: number | undefined, depth: number): number {
        h ??= this.heightAt?.(mx, my) ?? 0;
        const n = this.height / 50, f = this.farZ(), k = 2 * f * n / (f - n) / depth;
        // (`t`: the share of the way from the camera at which the ground hides the line of sight, so `t * depth` is the
        // depth of the ground at that pixel.)
        const opacity = (t: number) => 1 - clamp((k * (1 / t - 1) - 0.0001) * 500, 0, 1);
        const at = opacity(this.blocked(mx, my, h, 0, 1, deepWalk));
        if (at > 0.95) return 1;
        // (That point is the anchor moved along the up of the screen, which leans toward the far side of the map: `w` world pixels.)
        const p = this.pitch * Math.PI / 180, a = this.angle, w = 0.005 * this.height * depth / this.cameraDistance, s = w * Math.cos(p) / this.worldSize;
        return (at + opacity(this.blocked(mx - Math.sin(a) * s, my - Math.cos(a) * s, h + w * Math.sin(p) / this.pixelsPerMetre, 0, 1, deepWalk))) / 2;
    }

    /**
     * MapLibre GL JS's far plane (_calculateNearFarZ). It is worked out for the lowest of the ground under the center, the
     * lowest ground of the elevation tile there (`lowUnder`) and a plane 100 m below the camera, so at a high pitch the
     * ground reaches a little above the horizon line.
     */
    farZ(): number {
        const p = this.pitch * Math.PI / 180, lp = Math.min(p, 89.25 * Math.PI / 180), d = this.cameraDistance, h = this.horizon();
        const near = Math.max(d / 2, d + this.elevation * this.pixelsPerMetre / Math.cos(lp)), oy = this.cy - this.height / 2;
        const low = Math.min(this.elevation, this.lowUnder ?? this.elevation, Math.cos(p) * d / this.pixelsPerMetre + this.elevation - 100);
        const plane = low < 0 ? near - low * this.pixelsPerMetre / Math.cos(lp) : near;
        const ground = Math.PI / 2 + p, far = (a: number) => Math.sin(a) * plane / Math.sin(clamp(Math.PI - ground - a, 0.01, Math.PI - 0.01));
        const ha = Math.atan(h / d), min = (90 - 89.25) * Math.PI / 180;
        // (As in MapLibre GL JS, a roll widens the field of view above the center by the turned size of the screen.)
        const r = this.roll * Math.PI / 180, wide = (Math.abs(Math.cos(r)) * this.height + Math.abs(Math.sin(r)) * this.width) / this.height;
        const top = Math.min(far(this.fov * wide * (0.5 + oy / this.height)), far(ha > min ? 2 * ha * (0.5 + oy / (h * 2)) : min));
        return (Math.sin(lp) * top + plane) * 1.01;
    }

    /**
     * The pixels from the map center up to where flat ground at the center's height meets MapLibre GL JS's far plane
     * (`farZ`), which is where it stops drawing the ground; at least `horizon`.
     */
    groundTop(): number {
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, h = this.horizon();
        return p <= 0 || p >= Math.PI / 2 ? h : Math.max(h, d * Math.cos(p) * (1 - d / this.farZ()) / Math.sin(p));
    }

    /** Tile units (x, y) and meters (z) to clip space, as a column-major 4x4 matrix for the GPU. */
    tileMatrix4(id: TileID): Float32Array {
        const ws = this.worldSize, n = 2 ** id.z, s = ws / n / EXTENT;
        const a = this.angle, cos = Math.cos(a), sin = Math.sin(a), p = this.pitch * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p);
        const d = this.cameraDistance, ppm = this.pixelsPerMetre;
        const ox = (id.x + id.w * n) * ws / n - this.mx * ws, oy = id.y * ws / n - this.my * ws;
        const tx = cos * ox - sin * oy, ty = sin * ox + cos * oy, kx = 2 * d / this.width, ky = -2 * d / this.height;
        // A tight depth range (everything visible at the steepest pitch fits) keeps depth precise even in a 16-bit buffer.
        // With 3D terrain, ground far below the map center is seen from higher up and so reaches further away.
        const [near, far] = this.depthRange(), A = (far + near) / (far - near), B = -2 * far * near / (far - near);
        // Rows: X = kx * xc, Y = ky * yc, W = depth, Z = A * depth + B (so Z/W runs -1..1 from near to far).
        const X = [cos * s * kx, -sin * s * kx, 0, tx * kx];
        const Y = [sin * s * cp * ky, cos * s * cp * ky, -ppm * sp * ky, ty * cp * ky];
        const W = [-sin * s * sp, -cos * s * sp, -ppm * cp, d - ty * sp];
        // The ground at the map center sits at height `elevation`: shift everything down by that much.
        Y[3] -= Y[2] * this.elevation; W[3] -= W[2] * this.elevation;
        // The roll turns the picture about the map center (the rows are in pixels times kx and ky).
        if (this.roll) for (let i = 0; i < 4; i++) { const [x, y] = this.rolled(X[i] / kx, Y[i] / ky); X[i] = x * kx; Y[i] = y * ky; }
        // Padding moves the point the camera looks at away from the middle of the screen.
        const px = (this.cx - this.width / 2) * 2 / this.width, py = (this.cy - this.height / 2) * 2 / this.height;
        for (let i = 0; i < 4; i++) { X[i] += W[i] * px; Y[i] -= W[i] * py; }
        const Z = [A * W[0], A * W[1], A * W[2], A * W[3] + B];
        return new Float32Array([X[0], Y[0], Z[0], W[0], X[1], Y[1], Z[1], W[1], X[2], Y[2], Z[2], W[2], X[3], Y[3], Z[3], W[3]]);
    }

    /**
     * The center after the view moves by (sx, sy) screen pixels: a pan with the keys, a fling. On the globe the center
     * moves along the latitude and the meridian (as MapLibre's computeGlobePanCenter does), so that a horizontal fling
     * does not drift north or south.
     */
    panned(sx: number, sy: number): [number, number] {
        // (The plane of the center, as in MapLibre GL JS: with a center in the air the ground there is behind it, #5339.)
        if (!this.globeness) { const [mx, my] = this.screenToMerc(this.cx + sx, this.cy + sy, 0); return this.toLngLat(mx, clamp(my, 0, 1)); }
        // A flat projection moves by the pixels of the gesture, as a drag does: the place under (cx + sx, cy + sy) comes to the center (#2976).
        if (this.flat) { const t = Object.assign(new EngineTransform(), this); this.globe!.drag(t, this.cx + sx, this.cy + sy, this.cx, this.cy); return [t.lng, t.lat]; }
        [sx, sy] = this.rolled(sx, sy, true);
        const a = this.angle, east = Math.cos(a) * sx + Math.sin(a) * sy, south = -Math.sin(a) * sx + Math.cos(a) * sy;
        // Degrees per pixel at the center, and the speed of longitude: 1 / cos(latitude), or with the latitude capped at
        // 60° while the globe is small (zoom 3 at the equator and less), as MapLibre's computeGlobePanCenter does.
        const cos = (lat: number) => Math.cos(Math.min(Math.abs(lat), MAX_LAT) * Math.PI / 180), perPx = 360 * cos(this.lat) / this.worldSize;
        const zoom0 = this.zoom + Math.log2(cos(this.lat)), t = clamp((7 - zoom0) / 4, 0, 1);
        const lngSpeed = 1 / cos(this.lat) + (1 / cos(Math.min(Math.abs(this.lat), 60)) - 1 / cos(this.lat)) * t;
        return [this.lng + east * perPx * lngSpeed, clamp(this.lat - south * perPx, -90, 90)];
    }

    /**
     * With 3D terrain: makes the map center the point of ground the camera is actually looking at, without moving
     * the camera. The center slides along the line of sight to the surface, and the zoom changes to match the new
     * distance, so the picture stays exactly as it was. (This is what MapLibre does when a movement ends.)
     * Returns whether anything changed.
     */
    recenterOnGround(): boolean {
        if (!this.heightAt) return false;
        const p = this.pitch * Math.PI / 180, d = this.cameraDistance, ppm = this.pixelsPerMetre;
        // A center that is on the ground stays. (The walk of screenToGround can step over a narrow peak under the center
        // and find the ground behind it; the center then went back and forth between the two, #1459.)
        if (Math.abs(this.heightAt(this.mx, this.my) - this.elevation) * ppm < 0.25) return false;
        const [mx, my] = this.screenToGround(this.cx, this.cy), h = this.heightAt(mx, my), z = (h - this.elevation) * ppm;
        const dist = d - z / Math.cos(p); // camera to that point, in pixels at the current scale
        if (Math.abs(z) < 0.25 || dist < d * 0.05) return false;
        const [lng, lat] = this.toLngLat(mx, clamp(my, 0, 1));
        // The same distance in meters must come out as `d` pixels at the new zoom and latitude.
        const zoom = Math.log2(d / (dist / ppm) * this.proj.m(lat) / TILE_SIZE);
        this.lng = lng; this.lat = clamp(lat, -this.proj.maxLat, this.proj.maxLat);
        this.zoom = clamp(zoom, this.minZoom, this.maxZoom);
        this.elevation = h;
        return true;
    }

    /** Pixels per tile unit for a tile at zoom z. */
    tileScale(z: number) { return this.worldSize / 2 ** z / EXTENT; }

    /** Tile units (0..EXTENT) to screen pixels. The one matrix both the WebGL and SVG backends consume. */
    tileMatrix(id: TileID): Mat {
        const ws = this.worldSize, n = 2 ** id.z, s = ws / n / EXTENT;
        // (At a pitch of 0 the roll turns the map as the bearing does.)
        const a = -this.turn * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        const ox = (id.x + id.w * n) * ws / n - this.mx * ws;
        const oy = id.y * ws / n - this.my * ws;
        return [cos * s, sin * s, -sin * s, cos * s,
            cos * ox - sin * oy + this.cx, sin * ox + cos * oy + this.cy];
    }
}

/**
 * `projectTile` of the ground for many points of the tile `id`: it writes into `out` and returns it. On flat ground (no 3D
 * terrain, no globe) the constants of the view are worked out once, and each point gives the same numbers as
 * `projectTile` (#3348); otherwise each point calls `projectTile`. (A function and not a method, so that only the server
 * render, which uses it, contains it.)
 */
export function tileProjector(tr: EngineTransform, id: TileID): (x: number, y: number, out: [number, number, number]) => [number, number, number] {
    if (tr.heightAt || tr.globeness) return (x, y, out) => tr.projectTile(id, x, y, undefined, out);
    const ws = tr.worldSize, n = 2 ** id.z, s = ws / n / EXTENT, ox = (id.x + id.w * n) * ws / n - tr.mx * ws, oy = id.y * ws / n - tr.my * ws;
    // The same steps as `view`, in the same order, so that the result is the same to the last bit.
    const a = -tr.bearing * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), p = tr.pitch * Math.PI / 180, sp = Math.sin(p), cp = Math.cos(p), d = tr.cameraDistance;
    const z = (0 - tr.elevation) * tr.pixelsPerMetre, zc = z * Math.cos(p), zs = z * Math.sin(p), cx = tr.cx, cy = tr.cy;
    const r = tr.roll * Math.PI / 180, rc = Math.cos(r), rs = Math.sin(r), roll = !!tr.roll;
    return (x, y, o) => {
        const dx = ox + x * s, dy = oy + y * s, rx = cos * dx - sin * dy, ry = sin * dx + cos * dy;
        const depth = d - ry * sp - zc, k = d / depth;
        let X = rx * k, Y = (ry * cp - zs) * k;
        if (roll) { const t = rc * X + rs * Y; Y = rc * Y - rs * X; X = t; }
        o[0] = X + cx; o[1] = Y + cy; o[2] = depth;
        return o;
    };
}
