// The comparison of a render test's image with its expected images (#3130). The run reads the drawing buffer with
// `gl.readPixels` as the harness of MapLibre GL JS does (test/integration/render/render.test.ts of its checkout), and
// this module measures that image in two ways:
//   - `diff`: the share of pixels whose color differs noticeably when both images lie on white. The status of a test
//     (match, near, differ) in render-tests.json comes from it and from `cluster` (see `statusOf`).
//   - `cluster`: the size in pixels of the largest solid area of differing pixels, which a missing feature leaves (#3530).
//   - `maplibreDiff`: the share of pixels that pixelmatch 8 counts, with the test's `threshold`, as MapLibre GL JS's
//     harness counts them (anti-aliased pixels are not counted). A test passes by MapLibre's criterion when this share
//     is at most the test's `allowed`.
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';

/** The defaults of MapLibre GL JS's harness for `metadata.test.allowed` and `metadata.test.threshold`. */
export const ALLOWED = 0.00025, THRESHOLD = 0.1285;

// flipRows and unpremultiply are close translations of getImageFromStyle and compareRenderResults in
// test/integration/render/render.test.ts of MapLibre GL JS 6.17 (BSD-3-Clause; the notice is in THIRD-PARTY-LICENSES.md).

/** Flips the rows of RGBA pixels that `gl.readPixels` gives (bottom row first) in place, so that the top row comes first. */
export function flipRows(data, width, height) {
    const stride = width * 4, row = new Uint8Array(stride);
    for (let i = 0, j = height - 1; i < j; i++, j--) {
        row.set(data.subarray(i * stride, (i + 1) * stride));
        data.copyWithin(i * stride, j * stride, (j + 1) * stride);
        data.set(row, j * stride);
    }
    return data;
}

/**
 * The colors of premultiplied pixels made unassociated, with the arithmetic of MapLibre GL JS's harness (each channel
 * divided by the alpha in a Uint8Array, which truncates). Returns a new array.
 */
export function unpremultiply(premultiplied) {
    const data = new Uint8Array(premultiplied);
    for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3] / 255;
        if (a !== 0) { data[i] /= a; data[i + 1] /= a; data[i + 2] /= a; }
    }
    return data;
}

/** Premultiplied pixels laid on white, as a page with a white background shows the canvas. */
function premultipliedOnWhite(p) {
    const out = new Uint8Array(p.length);
    for (let i = 0; i < p.length; i += 4) {
        const w = 255 - p[i + 3];
        out[i] = Math.min(255, p[i] + w); out[i + 1] = Math.min(255, p[i + 1] + w); out[i + 2] = Math.min(255, p[i + 2] + w); out[i + 3] = 255;
    }
    return out;
}

/** Unassociated pixels (a decoded PNG) laid on white. */
function onWhite(d) {
    const out = new Uint8Array(d.length);
    for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255;
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(d[i + c] * a + 255 * (1 - a));
        out[i + 3] = 255;
    }
    return out;
}

/** For each pixel of two opaque images, 1 when the perceptual (YIQ) color distance is above `threshold`, as pixelmatch measures it, and 0 otherwise. */
function differentPixels(a, b, threshold) {
    const out = new Uint8Array(a.length / 4);
    for (let i = 0; i < a.length; i += 4) {
        const dr = a[i] - b[i], dg = a[i + 1] - b[i + 1], db = a[i + 2] - b[i + 2];
        const y = dr * 0.29889531 + dg * 0.58662247 + db * 0.11448223, ii = dr * 0.59597799 - dg * 0.2741761 - db * 0.32180189, q = dr * 0.21147017 - dg * 0.52261711 + db * 0.31114694;
        if (0.5053 * y * y + 0.299 * ii * ii + 0.1957 * q * q > 35215 * threshold * threshold) out[i / 4] = 1;
    }
    return out;
}

/** The share of pixels of two opaque images whose perceptual (YIQ) color distance is above `threshold`, as pixelmatch measures it, counting every pixel. */
export function shareDifferent(a, b, threshold) {
    let bad = 0;
    for (const d of differentPixels(a, b, threshold)) bad += d;
    return bad / (a.length / 4);
}

/**
 * The size of the largest solid area of differing pixels (`mask`, one byte for each pixel): the count of the largest
 * 8-connected group of pixels that differ together with their eight neighbors. A feature that is drawn one pixel off
 * differs along its edges only and gives a small count, and a feature that is missing gives a count near its area (#3530).
 */
export function largestCluster(mask, width, height) {
    const solid = new Uint8Array(mask.length);
    for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        solid[p] = mask[p - width - 1] & mask[p - width] & mask[p - width + 1] & mask[p - 1] & mask[p] & mask[p + 1] & mask[p + width - 1] & mask[p + width] & mask[p + width + 1];
    }
    let largest = 0;
    const stack = [];
    for (let s = 0; s < solid.length; s++) {
        if (solid[s] !== 1) continue;
        let n = 0;
        solid[s] = 2; stack.push(s);
        while (stack.length) {
            const p = stack.pop(), x = p % width;
            n++;
            for (let dy = -width; dy <= width; dy += width) for (let dx = x > 0 ? -1 : 0; dx <= (x < width - 1 ? 1 : 0); dx++) {
                const q = p + dy + dx;
                if (q >= 0 && q < solid.length && solid[q] === 1) { solid[q] = 2; stack.push(q); }
            }
        }
        largest = Math.max(largest, n);
    }
    return largest;
}

/** The largest solid area of differing pixels (`cluster`) that a test can have and still match (#3530). */
export const CLUSTER = 200;

/**
 * The status of a test in render-tests.json: `match` when 1% of the pixels or less differ and no solid area of 200
 * differing pixels or more is left (a missing symbol, circle or part of a model), `near` when 5% or less differ, and
 * `differ` above that.
 */
export const statusOf = (diff, cluster) => diff <= 0.01 && cluster < CLUSTER ? 'match' : diff <= 0.05 ? 'near' : 'differ';

/**
 * Compares the pixels that a test drew with each of its expected images and keeps the smallest difference of each kind.
 * `premultiplied` is the drawing buffer as `gl.readPixels` gives it with the rows flipped (top row first),
 * `expected` the files of the expected images (PNG). `meta` is `metadata.test` of the style. An expected image of
 * another size than the drawing buffer gives the share 1 for both kinds, as pixelmatch fails on it in MapLibre's harness.
 * `cluster` is the largest solid area of differing pixels against the expected image with the smallest `diff`.
 * Returns `{diff, cluster, maplibreDiff, pass, actual}`, where `actual` is the unassociated image (for --save).
 */
export function compareImages(premultiplied, width, height, expected, meta = {}) {
    const actual = unpremultiply(premultiplied), white = premultipliedOnWhite(premultiplied);
    let diff = 1, cluster = width * height, maplibreDiff = 1;
    for (const file of expected) {
        const png = PNG.sync.read(file);
        if (png.width !== width || png.height !== height) continue;
        const mask = differentPixels(white, onWhite(png.data), 0.1285);
        let bad = 0;
        for (const d of mask) bad += d;
        if (bad / mask.length < diff) { diff = bad / mask.length; cluster = largestCluster(mask, width, height); }
        maplibreDiff = Math.min(maplibreDiff, pixelmatch(actual, png.data, null, width, height, {threshold: meta.threshold ?? THRESHOLD}) / (width * height));
    }
    return {diff, cluster, maplibreDiff, pass: maplibreDiff <= (meta.allowed ?? ALLOWED), actual};
}

/**
 * The images to examine a test: the expected image that is closest to `actual` (unassociated RGBA, as `compareImages` returns
 * it) and a diff image in which the pixels that differ noticeably are red on a faded copy of the actual image. Returns
 * `null` when no expected image has the size of the drawing buffer.
 */
export function evidenceImages(actual, width, height, expected) {
    const white = onWhite(actual);
    let best = null, bestFile = null, bestShare = Infinity;
    for (const file of expected) {
        const png = PNG.sync.read(file);
        if (png.width !== width || png.height !== height) continue;
        const share = shareDifferent(white, onWhite(png.data), 0.1285);
        if (share < bestShare) { bestShare = share; best = png; bestFile = file; }
    }
    if (!best) return null;
    const ref = onWhite(best.data), diff = new Uint8Array(actual.length);
    for (let i = 0; i < actual.length; i += 4) {
        const dr = white[i] - ref[i], dg = white[i + 1] - ref[i + 1], db = white[i + 2] - ref[i + 2];
        const y = dr * 0.29889531 + dg * 0.58662247 + db * 0.11448223, ii = dr * 0.59597799 - dg * 0.2741761 - db * 0.32180189, q = dr * 0.21147017 - dg * 0.52261711 + db * 0.31114694;
        const bad = 0.5053 * y * y + 0.299 * ii * ii + 0.1957 * q * q > 35215 * 0.1285 * 0.1285;
        diff.set(bad ? [255, 0, 0, 255] : [255 - (255 - white[i]) * 0.25, 255 - (255 - white[i + 1]) * 0.25, 255 - (255 - white[i + 2]) * 0.25, 255], i);
    }
    return {expected: bestFile, diff: encodePng(diff, width, height)};
}

/** The PNG file of unassociated RGBA pixels. */
export const encodePng = (data, width, height) => PNG.sync.write(Object.assign(new PNG({width, height}), {data: Buffer.from(data.buffer, data.byteOffset, data.byteLength)}));

/**
 * The text of render-pass.json: for each test, whether it passes by MapLibre's criterion (`pass`, `fail`, `error` or
 * `skipped`), in the column of this library (`map-jr-gl`) and in that of MapLibre GL JS (`maplibre-gl`). `results` fill
 * the column `engine` of their tests; the other column and the other tests keep their values from `before`.
 */
export function passLines(before, results, engine) {
    const out = structuredClone(before);
    for (const r of results) (out[r.id] ??= {})[engine] = r.status === 'skipped' || r.status === 'error' ? r.status : r.pass ? 'pass' : 'fail';
    const ids = Object.keys(out).sort((x, y) => x < y ? -1 : x > y ? 1 : 0);
    return '{\n' + ids.map(id => `${JSON.stringify(id)}: ${JSON.stringify({'map-jr-gl': out[id]['map-jr-gl'], 'maplibre-gl': out[id]['maplibre-gl']})}`).join(',\n') + '\n}\n';
}
