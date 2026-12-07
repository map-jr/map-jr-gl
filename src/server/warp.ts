/**
 * The `hillshade` layer of a server render in a tilted view, on 3D terrain and on the globe (#3637): the server draws the
 * shaded image of each tile through the triangles of its cells into one image of the view, and the SVG has that one image.
 * A rasterizer drew each triangle of a hillshade as an image with a clip and a mask, which took seconds (Takumi smooths the
 * whole image again for each triangle), and two triangles that share an edge drew it twice or left it open (#3579, #3632).
 */
import {type Transform, type TileID, EXTENT} from '../geo/geo.ts';
import type {RenderItem} from '../labels/placement.ts';
import {edgeHeight, sideZooms} from './svg.ts';
import {horizonOf, onGlobe} from './horizon.ts';

/** A shaded image (`tileImage`: RGBA, not premultiplied) and the part of its tile that it covers (`cover`: x, y, width, height, in tiles). */
export interface Shaded {width: number; height: number; data: Uint8Array; cover: [number, number, number, number]}

/**
 * The image of the view (`w` by `h` pixels, the view scaled by `w / tr.width`) of the hillshade images of `list`. Each tile is
 * drawn in the cells that the SVG draws a raster tile in on 3D terrain and the globe (8 by 8 on terrain and in a tilted view,
 * smaller on the globe), each cell as two triangles, and each pixel of a triangle samples the image with smoothing (bilinear, as a
 * browser draws an image, or the nearest pixel with `nearest`) at the point that the perspective of the triangle puts there. A pixel takes the triangle nearest to the
 * camera, so that each pixel is drawn once. The result is RGBA, not premultiplied.
 */
export function warpView(tr: Transform, list: RenderItem<Shaded>[], w: number, h: number, nearest = false): Uint8Array {
    const out = new Uint8Array(w * h * 4), depth = new Float32Array(w * h).fill(Infinity), s = w / tr.width, H = tr.globeness ? horizonOf(tr) : undefined;
    const near = tr.cameraDistance / 10, ids = list.map(it => ({id: it.id}));
    for (const it of list) {
        const img = it.tile, [ox, oy, cw, ch] = img.cover, iw = img.width, ih = img.height, px = img.data;
        const [x0, y0, x1, y1] = it.clip, span = (x1 - x0) / EXTENT;
        const N = H ? Math.max(8, 16 >> it.id.z, Math.min(32 * span, 2 ** Math.ceil(Math.log2(tr.worldSize / 2 ** it.id.z * span / 128)))) : 8;
        const zooms = tr.heightAt && !H ? sideZooms(ids, it.id) : [];
        // The corners of the grid: the screen point (x, y, distance from the camera, 1 behind the horizon) and the point of the image.
        const pts = Array.from({length: (N + 1) * (N + 1)}, (_, k) => {
            const x = x0 + k % (N + 1) * (x1 - x0) / N, y = y0 + Math.floor(k / (N + 1)) * (y1 - y0) / N;
            const p = H ? onGlobe(tr, it.id as TileID, x, y, H) : tr.projectTile(it.id, x, y, tr.heightAt && edgeHeight(tr, it.id, zooms, x, y));
            return [p[0] * s, p[1] * s, p[2], p[3] ?? 0, (x / EXTENT - ox) / cw * iw - 0.5, (y / EXTENT - oy) / ch * ih - 0.5];
        });
        for (let k = 0; k < N * N; k++) {
            const a = pts[k + Math.floor(k / N)], b = pts[k + Math.floor(k / N) + 1], c = pts[k + Math.floor(k / N) + N + 1], d = pts[k + Math.floor(k / N) + N + 2];
            if (Math.min(a[2], b[2], c[2], d[2]) < near) continue;
            for (const [p, q, r] of [[a, b, c], [d, c, b]]) {
                if (p[3] && q[3] && r[3]) continue;
                const det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
                if (!det) continue;
                const X0 = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))), X1 = Math.min(w - 1, Math.ceil(Math.max(p[0], q[0], r[0])));
                const Y0 = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))), Y1 = Math.min(h - 1, Math.ceil(Math.max(p[1], q[1], r[1])));
                const ip = 1 / p[2], iq = 1 / q[2], ir = 1 / r[2];
                for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
                    const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1], l1 = (dx * (r[1] - p[1]) - dy * (r[0] - p[0])) / det, l2 = (dy * (q[0] - p[0]) - dx * (q[1] - p[1])) / det, l0 = 1 - l1 - l2;
                    if (l1 < 0 || l2 < 0 || l0 < 0) continue;
                    // (Perspective: the weights over the distance from the camera, as a GPU interpolates.)
                    const W0 = l0 * ip, W1 = l1 * iq, W2 = l2 * ir, sum = W0 + W1 + W2, z = 1 / sum, o = y * w + x;
                    if (z > depth[o]) continue;
                    depth[o] = z;
                    const u = Math.min(iw - 1, Math.max(0, (W0 * p[4] + W1 * q[4] + W2 * r[4]) * z)), v = Math.min(ih - 1, Math.max(0, (W0 * p[5] + W1 * q[5] + W2 * r[5]) * z));
                    const i = Math.min(iw - 2, Math.floor(u)), j = Math.min(ih - 2, Math.floor(v)), fu = nearest ? +(u - i >= 0.5) : u - i, fv = nearest ? +(v - j >= 0.5) : v - j;
                    // (Smoothing of premultiplied colors, as a browser does: a pixel without alpha has no color.)
                    let A = 0, R = 0, G = 0, B = 0;
                    for (let n = 0; n < 4; n++) {
                        const e = ((j + (n >> 1)) * iw + i + (n & 1)) * 4, f = (n & 1 ? fu : 1 - fu) * (n >> 1 ? fv : 1 - fv) * px[e + 3];
                        A += f; R += f * px[e]; G += f * px[e + 1]; B += f * px[e + 2];
                    }
                    const q4 = o * 4;
                    out[q4 + 3] = Math.round(A);
                    if (A) { out[q4] = Math.round(R / A); out[q4 + 1] = Math.round(G / A); out[q4 + 2] = Math.round(B / A); }
                }
            }
        }
    }
    return out;
}
