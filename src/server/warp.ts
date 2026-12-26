/**
 * The `hillshade` layer of a server render in a tilted view, on 3D terrain and on the globe (#3637): the server draws the
 * shaded image of each tile through the triangles of its cells into one image of the view, and the SVG has that one image.
 * A rasterizer drew each triangle of a hillshade as an image with a clip and a mask, which took seconds (Takumi smooths the
 * whole image again for each triangle), and two triangles that share an edge drew it twice or left it open (#3579, #3632).
 */
import {type TileID, EXTENT} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import type {RenderItem} from '../labels/placement.ts';
import {edgeHeight, sideZooms} from './svg.ts';
import {horizonOf, onGlobe} from './horizon.ts';

/** A shaded image (`tileImage`: RGBA, not premultiplied) and the part of its tile that it covers (`cover`: x, y, width, height, in tiles). */
export interface Shaded {width: number; height: number; data: Uint8Array; cover: [number, number, number, number]}

/**
 * The cells across a tile on 3D terrain. The map has 128. The image of the view gets no larger with more cells, and with 8, as the raster
 * tiles of the SVG have, the peaks between their corners were cut off (#5220). 64 adds 7% to the time of a render of 800 by 600 pixels.
 * (Not for a layer whose finest tile is more than 1024 pixels wide, past the `maxzoom` of its source: 64 cells do not follow its ground either.)
 */
const GROUND = 64;

/**
 * Each pixel of the view (`w` by `h` pixels, the view scaled by `w / tr.width`) within `[x0, y0, x1, y1)` that a triangle of an item
 * of `list` covers: `put` gets the index of the item, the pixel, the distance of the point from the camera and the point of the
 * tile (`U`, `V`, in tiles). Each tile is drawn in `GROUND` by `GROUND` cells on 3D
 * terrain, and else in those that the SVG draws a raster tile in on the globe (8 by 8 elsewhere), each cell as two triangles. A triangle is cut at the near plane, and the part in front of it is drawn (#3648). The point of the
 * tile follows the perspective of the triangle, as a GPU interpolates. `ids` are the tiles whose sides the cells on 3D terrain
 * follow (`sideZooms`).
 */
function cells(tr: Transform, list: RenderItem<unknown>[], ids: {id: TileID}[], w: number, [x0, y0, x1, y1]: number[], put: (n: number, x: number, y: number, z: number, U: number, V: number) => void) {
    const s = w / tr.width, H = tr.globeness ? horizonOf(tr) : undefined, near = tr.cameraDistance / 10, ground = !!tr.heightAt && tr.worldSize / 2 ** ids.reduce((z, t) => Math.max(z, t.id.z), 0) <= 1024;
    // A triangle whose corners are the screen point (x, y), the distance from the camera, 1 behind the horizon, and the point of the tile.
    const tri = (n: number, p: number[], q: number[], r: number[]) => {
        const det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
        if (!det) return;
        const X0 = Math.max(x0, Math.floor(Math.min(p[0], q[0], r[0]))), X1 = Math.min(x1 - 1, Math.ceil(Math.max(p[0], q[0], r[0])));
        const Y0 = Math.max(y0, Math.floor(Math.min(p[1], q[1], r[1]))), Y1 = Math.min(y1 - 1, Math.ceil(Math.max(p[1], q[1], r[1])));
        const ip = 1 / p[2], iq = 1 / q[2], ir = 1 / r[2];
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
            const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1], l1 = (dx * (r[1] - p[1]) - dy * (r[0] - p[0])) / det, l2 = (dy * (q[0] - p[0]) - dx * (q[1] - p[1])) / det, l0 = 1 - l1 - l2;
            if (l1 < 0 || l2 < 0 || l0 < 0) continue;
            const W0 = l0 * ip, W1 = l1 * iq, W2 = l2 * ir, z = 1 / (W0 + W1 + W2);
            put(n, x, y, z, (W0 * p[4] + W1 * q[4] + W2 * r[4]) * z, (W0 * p[5] + W1 * q[5] + W2 * r[5]) * z);
        }
    };
    list.forEach((it, n) => {
        const [cx0, cy0, cx1, cy1] = it.clip, span = (cx1 - cx0) / EXTENT;
        const N = ground ? GROUND : H ? Math.max(8, 16 >> it.id.z, Math.min(32 * span, 2 ** Math.ceil(Math.log2(tr.worldSize / 2 ** it.id.z * span / 128)))) : 8;
        const zooms = tr.heightAt && !H ? sideZooms(ids, it.id) : [];
        const pts = Array.from({length: (N + 1) * (N + 1)}, (_, k) => {
            const x = cx0 + k % (N + 1) * (cx1 - cx0) / N, y = cy0 + Math.floor(k / (N + 1)) * (cy1 - cy0) / N;
            const p = H ? onGlobe(tr, it.id as TileID, x, y, H) : tr.projectTile(it.id, x, y, tr.heightAt && edgeHeight(tr, it.id, zooms, x, y, N));
            return [p[0] * s, p[1] * s, p[2], p[3] ?? 0, x / EXTENT, y / EXTENT];
        });
        for (let k = 0; k < N * N; k++) {
            const o = k + Math.floor(k / N), a = pts[o], b = pts[o + 1], c = pts[o + N + 1], d = pts[o + N + 2];
            for (const T of [[a, b, c], [d, c, b]]) {
                if (T[0][3] && T[1][3] && T[2][3]) continue;
                // The cut at the near plane: (x w, y w, w) and the point of the tile are linear along an edge in space.
                const P: number[][] = [];
                T.forEach((A, i) => {
                    const B = T[(i + 1) % 3], t = (near - A[2]) / (B[2] - A[2]);
                    if (A[2] >= near) P.push(A);
                    if (A[2] >= near !== B[2] >= near) P.push(A.map((v, j) => j < 2 ? (v * A[2] + (B[j] * B[2] - v * A[2]) * t) / near : v + (B[j] - v) * t));
                });
                for (let m = 2; m < P.length; m++) tri(n, P[0], P[m - 1], P[m]);
            }
        }
    });
}

/**
 * The part of the tile of each item of `list` that the image of the view (`w` by `h` pixels) samples (`[U0, V0, U1, V1]` in tiles,
 * or `undefined` for an item that draws no pixel), and the pixels of the view that the items draw (`[x0, y0, x1, y1)`, with one
 * pixel more on each side, so that the smoothing of the viewer fades the edge as it does in an image of the whole view).
 */
export function warpParts(tr: Transform, list: RenderItem<unknown>[], w: number, h: number): {parts: (number[] | undefined)[]; rect: number[]} {
    const parts: (number[] | undefined)[] = list.map(() => undefined), r = [w, h, 0, 0];
    cells(tr, list, list, w, [0, 0, w, h], (n, x, y, z, U, V) => {
        const b = parts[n] ??= [U, V, U, V];
        b[0] = Math.min(b[0], U); b[1] = Math.min(b[1], V); b[2] = Math.max(b[2], U); b[3] = Math.max(b[3], V);
        r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x + 1); r[3] = Math.max(r[3], y + 1);
    });
    return {parts, rect: r[0] < r[2] ? [Math.max(0, r[0] - 1), Math.max(0, r[1] - 1), Math.min(w, r[2] + 1), Math.min(h, r[3] + 1)] : [0, 0, 0, 0]};
}

/**
 * The image of the pixels `rect` (`warpParts`) of the view (`w` by `h` pixels) of the hillshade images of `list`, whose tiles have
 * the sides of the tiles of `ids` (`cells`). Each pixel samples the image of its tile with smoothing (bilinear, as a browser draws
 * an image, or the nearest pixel with `nearest`) at the point of the tile that `cells` gives. A pixel takes the triangle nearest
 * to the camera, so that each pixel is drawn once. The result is RGBA, not premultiplied.
 */
export function warpView(tr: Transform, list: RenderItem<Shaded>[], ids: {id: TileID}[], w: number, rect: number[], nearest = false): Uint8Array {
    const [x0, y0, x1, y1] = rect, rw = x1 - x0, out = new Uint8Array(rw * (y1 - y0) * 4), depth = new Float32Array(rw * (y1 - y0)).fill(Infinity);
    cells(tr, list, ids, w, rect, (n, x, y, z, U, V) => {
        const o = (y - y0) * rw + x - x0;
        if (z > depth[o]) return;
        depth[o] = z;
        const img = list[n].tile, [ox, oy, cw, ch] = img.cover, iw = img.width, ih = img.height, px = img.data;
        const u = Math.min(iw - 1, Math.max(0, (U - ox) / cw * iw - 0.5)), v = Math.min(ih - 1, Math.max(0, (V - oy) / ch * ih - 0.5));
        const i = Math.min(iw - 2, Math.floor(u)), j = Math.min(ih - 2, Math.floor(v)), fu = nearest ? +(u - i >= 0.5) : u - i, fv = nearest ? +(v - j >= 0.5) : v - j;
        // (Smoothing of premultiplied colors, as a browser does: a pixel without alpha has no color.)
        let A = 0, R = 0, G = 0, B = 0;
        for (let m = 0; m < 4; m++) {
            const e = ((j + (m >> 1)) * iw + i + (m & 1)) * 4, f = (m & 1 ? fu : 1 - fu) * (m >> 1 ? fv : 1 - fv) * px[e + 3];
            A += f; R += f * px[e]; G += f * px[e + 1]; B += f * px[e + 2];
        }
        const q = o * 4;
        out[q + 3] = Math.round(A);
        if (A) { out[q] = Math.round(R / A); out[q + 1] = Math.round(G / A); out[q + 2] = Math.round(B / A); }
    });
    return out;
}
