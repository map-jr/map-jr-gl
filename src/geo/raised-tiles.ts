// The tiles that a view needs only for symbols in the air (`symbol-height-offset`, #6025, #6032). They are in the part `raised`
// (src/engine/query-raised.ts), which loads with the first style that has such a layer, and in the server renderer.
import {TILE_SIZE, clamp, mercX, mercY, type TileID, type Transform} from './geo.ts';
import {lodZoom} from './tile-cover.ts';

const PI = Math.PI, RAD = PI / 180, EARTH = 6371008.8;
/** The most tiles that one source gets for its raised symbols. */
const MOST = 48;

/**
 * `tiles`, the tiles of a source in the view, and after them the tiles out of view above which a point up to `high` meters
 * above the ground is in view. MapLibre GL JS moves the horizon and the far plane of its tile cover for them
 * (`expandCullingToContentElevation`). Here the tiles in view stay as they are, and no tile that is added overlaps one of them.
 * On a flat map they are the tiles that the cover gets with the area under those points (`cornersOnGround`). `lod` is that of `tileCover`.
 */
export function withRaised(tr: Transform, tiles: TileID[], high: number, minzoom: number, maxzoom: number, tileSize: number, lod?: number[]): TileID[] {
    if (!(high > 0)) return tiles;
    if (!tr.globeness) {
        // (Without a tilt, a symbol in the air is farther from the center of the screen than its ground.)
        if (tr.pitch <= 0.5) return tiles;
        const id = (t: TileID) => t.key + '/' + t.w, shown = new Set(tiles.map(id));
        tr.aloft = high;
        try { return tiles.concat(tr.tileCover!(minzoom, maxzoom, tileSize, false, lod).filter(t => !shown.has(id(t)))); } finally { tr.aloft = 0; }
    }
    tileSize = Math.max(64, tileSize) || TILE_SIZE; // (As in `coverTiles`.)
    // (Kept with the globe of this camera, as the tiles of `covering` are.)
    const f = tr.globe!.frame(tr), covers = f.covers ??= new Map(), key = ['raised', high, minzoom, maxzoom, tileSize, tr.globeness, tr.groundRange].join();
    let more = covers.get(key);
    if (!more) covers.set(key, more = find(tr, tiles, Math.min(high, 1e9), minzoom, maxzoom, tileSize));
    return tiles.concat(more.map((t: TileID) => ({...t})));
}

function find(tr: Transform, tiles: TileID[], high: number, minzoom: number, maxzoom: number, tileSize: number): TileID[] {
    const {m, cam, radius} = tr.globe!.frame(tr), g = tr.ground, [lo, hi] = tr.groundRange ?? [g, g], c = Math.hypot(...cam), unit = tr.cameraDistance / radius;
    // The radii of the lowest ground, of the highest symbol, of the ground at the center, and of the sphere that hides what is behind it.
    const low = 1 + Math.min(0, lo) / EARTH, top = 1 + (Math.max(0, hi) + high) / EARTH, up = 1 + g / EARTH, sea = 1 + Math.min(0, g) / EARTH;
    // A symbol can be seen up to this angle from the point under the camera: the angle to the horizon, and from there on until the line of sight is at its height.
    const behind = Math.cos(Math.min(PI, Math.acos(Math.min(1, sea / c)) + Math.acos(sea / top))) - 1e-6;
    // (The edges of the view are 60 pixels farther out, as in `covering`.)
    const ex = 1 + 120 / tr.width, ey = 1 + 120 / tr.height, ux = mercX(Math.atan2(cam[0], cam[2]) / RAD), uy = mercY(clamp(Math.asin(cam[1] / c) / RAD, -85.051129, 85.051129));
    const id = (z: number, x: number, y: number) => 4 ** z + y * 2 ** z + x, shown = new Set<number>(), above = new Set<number>();
    for (const t of tiles) { shown.add(id(t.z, t.x, t.y)); for (let d = 1; d <= t.z; d++) above.add(id(t.z - d, t.x >> d, t.y >> d)); }
    let exact = tr.zoom + Math.log2(TILE_SIZE / tileSize), out: (TileID & {near: number})[] = [];
    const visit = (z: number, x: number, y: number) => {
        const n = 2 ** z, own = id(z, x, y);
        if (shown.has(own) || out.length > MOST) return;
        // The tile is out of view when a hull around all that can be above it is outside one edge of the view, or when all of it is
        // behind the horizon of the highest symbol. (The hull is that of `covering`, with 3 x 3 points.)
        const lifts = [low, top / Math.cos(PI / 2 ** (z + 1))];
        let edges = 15, most = -1, least = Infinity;
        const put = (mx: number, my: number, pole?: number) => {
            const a = (mx - 0.5) * 2 * PI, e = Math.exp(PI - my * 2 * PI), q = pole ? 0 : 2 * e / (e * e + 1), px = Math.sin(a) * q, py = pole ?? (e * e - 1) / (e * e + 1), pz = Math.cos(a) * q;
            most = Math.max(most, (px * cam[0] + py * cam[1] + pz * cam[2]) / c);
            least = Math.min(least, Math.hypot(px * up - cam[0], py * up - cam[1], pz * up - cam[2]));
            for (const k of lifts) {
                const w = k * (m[3] * px + m[7] * py + m[11] * pz) + m[15], cx = k * (m[0] * px + m[4] * py + m[8] * pz) + m[12], cy = k * (m[1] * px + m[5] * py + m[9] * pz) + m[13];
                edges &= (-cx > w * ex ? 1 : 0) | (-cy > w * ey ? 2 : 0) | (cx > w * ex ? 4 : 0) | (cy > w * ey ? 8 : 0);
            }
        };
        for (let i = 0; i <= 2; i++) {
            for (let j = 0; j <= 2; j++) put((x + i / 2) / n, (y + j / 2) / n);
            put((x + i / 2) / n, (y < n / 2 ? y + 1 + 1 / 16 : y - 1 / 16) / n);
        }
        if (y === 0) put(0, 0, 1);
        if (y === n - 1) put(0, 0, -1);
        // (The point nearest to the point under the camera.)
        const u = ux - Math.floor(ux - x / n + 0.5 - 0.5 / n);
        put(clamp(u, x / n, (x + 1) / n), clamp(uy, y / n, (y + 1) / n));
        if (z > 1 && (edges || most < behind)) return;
        if (!above.has(own)) {
            // (The level that `covering` gives the ground of the tile.)
            const cos = 1 / Math.cosh(PI * (1 - (2 * y + 1) / n)) / Math.cos(Math.min(Math.abs(tr.lat), 85.051129) * RAD);
            if (z >= maxzoom || z >= Math.floor(exact + Math.log2(unit / Math.max(least, 1e-9) * cos))) { if (z >= minzoom) out.push({z, x, y, w: 0, key: `${z}/${x}/${y}`, near: least}); return; }
        }
        for (let i = 0; i < 4; i++) visit(z + 1, x * 2 + (i & 1), y * 2 + (i >> 1));
    };
    // (Too many tiles: lower levels, as in `covering`. The tiles beside those in view can still be too many: then the nearest ones.)
    for (visit(0, 0, 0); out.length > MOST && exact > 0;) { out = []; exact--; visit(0, 0, 0); }
    // The zoom whose layers a tile has, and its copy of the world in the change to Mercator, as in `covering`.
    const at = tr.cameraPosition(), d = tr.cameraDistance / tr.worldSize, zoomAt = tr.zoom + Math.log2(TILE_SIZE / tileSize) >= 5 ? lodZoom([9.314, 3], tr.zoom, d * Math.cos(tr.pitch * RAD), d, tr.fov) : undefined;
    const away = (v: number, half: number) => Math.max(0, Math.abs(v) - half);
    return out.sort((a, b) => a.near - b.near).slice(0, MOST).map(({near: _, ...t}) => {
        const n = 2 ** t.z, x = (t.x + 0.5) / n, dx = at[0] - x;
        return {...t, w: tr.globeness < 1 ? Math.round(tr.mx - x) : 0, at: zoomAt ? Math.min(tr.zoom, zoomAt(Math.hypot(away(dx - Math.round(dx), 0.5 / n), away(at[1] - (t.y + 0.5) / n, 0.5 / n)))) : tr.zoom};
    });
}
