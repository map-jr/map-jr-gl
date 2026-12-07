/**
 * The `hillshade` layer of the server render (#3210): each elevation tile is shaded on the CPU as the map's shaders shade
 * it (`demPrepare` of src/engine/gl.ts, then `hillshade` of src/engine/layers-more.ts, which follow MapLibre GL JS), and
 * becomes one PNG image, which the SVG draws as a raster tile.
 */
import {hillshadeLights} from '../style/hillshade-lights.ts';
import {decodeElevation, type DemEncoding} from '../tiles/elevation.ts';
import type {CompiledLayer} from '../style/style.ts';
import type {Proj} from '../geo/geo.ts';

const PI = Math.PI, clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v;

/**
 * The pixels (RGBA, premultiplied, 0 to 1) of the `hillshade` layer `L` on the elevation tile `z/y` (`w` by `h` RGBA pixels in
 * `px`), at the zoom `zoom` and the bearing `bearing` (degrees) of the view. `around(dx, dy)` gives the pixels of the neighbor
 * tile at (dx, dy) of the same size, when it is loaded. With a margin `m`, the result has `m` more pixels on each side, shaded from
 * the neighbors, and is `w + 2m` by `h + 2m`. With `crop` (`[i, j, cw, ch]`, in pixels of the tile) only that part is shaded and
 * the result is `cw + 2m` by `ch + 2m`, with the pixels that the whole tile has there (#3568).
 */
export function shadeTile(L: CompiledLayer, zoom: number, bearing: number, P: Proj, z: number, y: number, w: number, h: number, px: Uint8Array, encoding: DemEncoding, around?: (dx: number, dy: number) => Uint8Array | undefined, margin = 0, crop?: number[]): Float32Array {
    const [ci, cj, cw, ch] = crop ?? [0, 0, w, h];
    const e = new Float32Array(w * h);
    for (let k = 0; k < w * h; k++) e[k] = decodeElevation(px, k * 4, encoding);
    // A pixel past the edge is that of the neighbor tile, as in MapLibre GL JS (its `backfillBorder`), so that the slopes at the
    // edge are those of the ground and the tiles meet without a step; without the neighbor, the pixel repeats the edge.
    const at = (i: number, j: number) => {
        if (i >= 0 && j >= 0 && i < w && j < h) return e[j * w + i];
        const dx = i < 0 ? -1 : i < w ? 0 : 1, dy = j < 0 ? -1 : j < h ? 0 : 1, n = around?.(dx, dy);
        return n ? decodeElevation(n, ((j - dy * h) * w + i - dx * w) * 4, encoding) : e[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)];
    };
    const factor = z < 2 ? 0.4 : z < 4.5 ? 0.35 : 0.3, scale = w / 2 ** ((z < 15 ? (z - 15) * factor : 0) + (P.wraps ? 28.2562 : Math.log2(P.m(0)) + 3) - z);
    const n = 2 ** z, top = P.wraps ? P.lat(0, y / n) : 0, bottom = P.wraps ? P.lat(0, (y + 1) / n) : 0;
    const p = L.p, k = p.exaggeration.eval(zoom), lt = hillshadeLights(p, zoom, p.anchor.eval(zoom) === 'viewport' ? bearing * PI / 180 : 0);
    const c4 = p.accent.eval(zoom) as number[], accent = [c4[0] * c4[3], c4[1] * c4[3], c4[2] * c4[3], c4[3]];
    // (The colors are premultiplied, as in the shader; `o` is the color of a pixel.)
    const sh = lt.shadow, hi = lt.highlight, o = [0, 0, 0, 0];
    // The slope is kept in 8 bits, as in the texture of the map (flat ground is 128/255).
    const byte = (v: number) => (Math.round(clamp(v / 8 + 128 / 255, 0, 1) * 255) - 128) / 255 * 8;
    const ow = cw + 2 * margin, out = new Float32Array(ow * (ch + 2 * margin) * 4);
    for (let j = cj - margin; j < cj + ch + margin; j++) {
        const cos = Math.cos((top - bottom) * (1 - (j + 0.5) / h) * PI / 180 + bottom * PI / 180);
        for (let i = ci - margin; i < ci + cw + margin; i++) {
            const a = at(i - 1, j - 1), b = at(i, j - 1), c = at(i + 1, j - 1), d = at(i - 1, j), f = at(i + 1, j), g = at(i - 1, j + 1), hh = at(i, j + 1), ii = at(i + 1, j + 1);
            let dx = byte(((c + f + f + ii) - (a + d + d + g)) * scale) / cos, dy = byte(((g + hh + hh + ii) - (a + b + b + c)) * scale) / cos;
            const aspect = dx !== 0 ? Math.atan2(dy, -dx) : PI / 2 * (dy > 0 ? 1 : -1), x = (aspect + lt.sun[0]) / PI + 1.5;
            const shade = Math.abs(x - 2 * Math.floor(x / 2) - 1);
            if (lt.method > 0) {
                dx *= k * 2; dy *= k * 2;
                const steep = Math.atan(Math.hypot(dx, dy)) * 2 / PI;
                for (let m = 0; m < 4; m++) o[m] = (sh[m] + (hi[m] - sh[m]) * shade) * steep;
                if (lt.method !== 2) for (let l = 0; l < lt.n; l++) {
                    const s = lt.sun[l * 2], alt = lt.sun[l * 2 + 1];
                    const cl = clamp((Math.sin(alt) + Math.cos(alt) * (dy * Math.cos(s) - dx * Math.sin(s))) / Math.sqrt(1 + dx * dx + dy * dy), 0, 1), t = Math.acos(cl) * 2 / PI;
                    for (let m = 0; m < 4; m++) {
                        if (lt.method === 1) o[m] = (hi[m] + (sh[m] - hi[m]) * t) * steep;
                        else o[m] = (l ? o[m] : 0) + (cl > 0.5 ? hi[l * 4 + m] * (2 * cl - 1) : sh[l * 4 + m] * (1 - 2 * cl)) / lt.n;
                    }
                    if (lt.method === 1) break;
                }
            } else {
                const slope = Math.atan(0.625 * Math.hypot(dx, dy)), base = 1.875 - k * 1.75, fade = clamp(k * 2, 0, 1);
                const scaled = k !== 0.5 ? (base ** slope - 1) / (base ** (PI / 2) - 1) * PI / 2 : slope, sa = (sh[3] + (hi[3] - sh[3]) * shade) * Math.sin(scaled) * fade;
                for (let m = 0; m < 4; m++) o[m] = accent[m] * (1 - Math.cos(scaled)) * fade * (1 - sa) + (sh[m] + (hi[m] - sh[m]) * shade) * Math.sin(scaled) * fade;
            }
            const alpha = clamp(o[3], 0, 1), q = ((j - cj + margin) * ow + i - ci + margin) * 4;
            for (let m = 0; m < 3; m++) out[q + m] = clamp(o[m], 0, alpha);
            out[q + 3] = alpha;
        }
    }
    return out;
}

/**
 * The image of a shaded tile (`shadeTile`, `w` by `h`) with `f` by `f` of its pixels in each pixel, as their mean, so that
 * the edges of the image stay those of the tile; the SVG scales it up with smoothing. The channels (not premultiplied)
 * are rounded to steps of 8 of 255 (32 levels), which changes a pixel by at most 4 of 255 and makes the PNG about 20%
 * smaller than 64 levels.
 */
export function tileImage(o: Float32Array, w: number, h: number, f: number): {width: number; height: number; data: Uint8Array} {
    const W = Math.ceil(w / f), H = Math.ceil(h / f), data = new Uint8Array(W * H * 4), sum = [0, 0, 0, 0];
    const round = (v: number) => Math.min(255, Math.round(v * 31.875) * 8);
    for (let J = 0; J < H; J++) for (let I = 0; I < W; I++) {
        let n = 0;
        sum.fill(0);
        for (let j = J * f; j < Math.min(h, J * f + f); j++) for (let i = I * f; i < Math.min(w, I * f + f); i++, n++) for (let m = 0; m < 4; m++) sum[m] += o[(j * w + i) * 4 + m];
        const a = sum[3] / n, q = (J * W + I) * 4;
        for (let m = 0; m < 3; m++) data[q + m] = a > 0 ? round(sum[m] / n / a) : 0;
        data[q + 3] = round(a);
    }
    return {width: W, height: H, data};
}

let crcs: Int32Array | undefined;
const crc32 = (b: Uint8Array) => {
    if (!crcs) { crcs = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; crcs[n] = c; } }
    let c = -1;
    for (const v of b) c = crcs[(c ^ v) & 255] ^ c >>> 8;
    return ~c >>> 0;
};

/**
 * The PNG image of the RGBA pixels `px` (`w` by `h`, not premultiplied) of a shaded tile, for the SVG, which draws the
 * hillshade as two opaque images that need no alpha (see `hill` of svg.ts, #3637). The image is `3h` rows: the colors
 * premultiplied by their alpha, `h` transparent rows, and 1 minus the alpha as gray. The SVG multiplies what is under the
 * layer by the third part and adds the first. The image is gray with alpha (2 bytes a pixel) when every pixel is gray, as
 * with the colors of the defaults, and each row has the filter "Up", which writes the transparent rows in a few bytes.
 * The data is compressed with `CompressionStream`, which Node, Deno, Bun and Cloudflare Workers have, as `decodePNG` uses
 * `DecompressionStream`.
 */
export async function encodePNG(w: number, h: number, px: Uint8Array): Promise<Uint8Array> {
    const n = w * h * 4, rgba = new Uint8Array(3 * n);
    for (let q = 0; q < n; q += 4) {
        const a = px[q + 3];
        for (let m = 0; m < 3; m++) rgba[q + m] = Math.round(px[q + m] * a / 255);
        rgba.fill(255 - a, 2 * n + q, 2 * n + q + 3);
        rgba[q + 3] = rgba[2 * n + q + 3] = 255;
    }
    h *= 3;
    let gray = true;
    for (let q = 0; q < rgba.length && gray; q += 4) gray = rgba[q] === rgba[q + 1] && rgba[q] === rgba[q + 2];
    const ch = gray ? 2 : 4, stride = w * ch + 1, raw = new Uint8Array(h * stride);
    for (let y = 0; y < h; y++) {
        raw[y * stride] = 2;
        for (let x = 0; x < w; x++) for (let m = 0; m < ch; m++) {
            const q = (y * w + x) * 4 + (gray && m ? 3 : m);
            raw[y * stride + 1 + x * ch + m] = rgba[q] - (y ? rgba[q - w * 4] : 0);
        }
    }
    const data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const head = new Uint8Array(13), hv = new DataView(head.buffer);
    hv.setUint32(0, w); hv.setUint32(4, h); head[8] = 8; head[9] = gray ? 4 : 6;
    const parts: [string, Uint8Array][] = [['IHDR', head], ['IDAT', data], ['IEND', new Uint8Array(0)]];
    const png = new Uint8Array(8 + parts.reduce((s, [, d]) => s + d.length + 12, 0)), view = new DataView(png.buffer);
    png.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]);
    let o = 8;
    for (const [type, d] of parts) {
        view.setUint32(o, d.length);
        for (let k = 0; k < 4; k++) png[o + 4 + k] = type.charCodeAt(k);
        png.set(d, o + 8);
        view.setUint32(o + 8 + d.length, crc32(png.subarray(o + 4, o + 8 + d.length)));
        o += d.length + 12;
    }
    return png;
}
