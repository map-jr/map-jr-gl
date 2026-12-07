// The comparison of the render tests with MapLibre GL JS's criterion (#3130): the pixels of gl.readPixels are flipped
// and made unassociated as in MapLibre's harness, pixelmatch counts with the test's threshold and allowed, and the
// status of render-tests.json still comes from the share of differing pixels on white and from the largest solid area of
// differing pixels, which a missing feature leaves (#3530).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the conformance tools, without types)
import {flipRows, unpremultiply, compareImages, encodePng, passLines, statusOf} from '../../test/conformance/render-compare.mjs';

/** A width x height image of one RGBA color. */
const fill = (width: number, height: number, rgba: number[]) => { const d = new Uint8Array(width * height * 4); for (let i = 0; i < d.length; i += 4) d.set(rgba, i); return d; };

test('render compare: the rows of readPixels are flipped, so that the top row comes first', () => {
    const d = new Uint8Array([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    assert.deepEqual([...flipRows(d, 1, 3)], [3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1]);
});

test('render compare: premultiplied pixels are divided by their alpha as in MapLibre GL JS\'s harness', () => {
    assert.deepEqual([...unpremultiply(new Uint8Array([64, 32, 0, 128, 10, 10, 10, 0]))], [127, 63, 0, 128, 10, 10, 10, 0]);
});

test('render compare: a half-transparent canvas passes against its own image and fails against the same color opaque', () => {
    const w = 8, h = 8, premultiplied = fill(w, h, [0, 0, 128, 128]);
    const same = compareImages(premultiplied, w, h, [encodePng(fill(w, h, [0, 0, 255, 128]), w, h)]);
    assert.equal(same.maplibreDiff, 0);
    assert.equal(same.diff, 0);
    assert.equal(same.pass, true);
    const opaque = compareImages(premultiplied, w, h, [encodePng(fill(w, h, [0, 0, 255, 255]), w, h)]);
    assert.equal(opaque.pass, false);
    assert.ok(opaque.maplibreDiff > 0.5, String(opaque.maplibreDiff));
});

test('render compare: one different pixel of 4096 passes at the default allowed (0.00025) and fails at 0', () => {
    const w = 64, h = 64, expected = fill(w, h, [255, 255, 255, 255]), actual = fill(w, h, [255, 255, 255, 255]);
    actual.set([0, 0, 0, 255], (10 * w + 10) * 4);
    const png = encodePng(expected, w, h);
    const r = compareImages(actual, w, h, [png]);
    assert.equal(r.maplibreDiff, 1 / 4096);
    assert.equal(r.pass, true);
    assert.equal(compareImages(actual, w, h, [png], {allowed: 0}).pass, false);
    // The status measure counts the same pixel, a share far below 1%.
    assert.equal(r.diff, 1 / 4096);
});

test('render compare: the best of several expected images counts, and an image of another size counts as all different', () => {
    const w = 4, h = 4, actual = fill(w, h, [255, 0, 0, 255]);
    const r = compareImages(actual, w, h, [encodePng(fill(w, h, [0, 0, 255, 255]), w, h), encodePng(fill(w, h, [255, 0, 0, 255]), w, h)]);
    assert.equal(r.maplibreDiff, 0);
    const other = compareImages(actual, w, h, [encodePng(fill(8, 8, [255, 0, 0, 255]), 8, 8)]);
    assert.deepEqual([other.diff, other.maplibreDiff, other.pass], [1, 1, false]);
});

test('render compare: a missing square of 18 x 18 pixels is not a match, and the same square one pixel off is', () => {
    // 324 of 40000 pixels (0.81%) differ in both cases, under the 1% of a match, as for the symbol of
    // terrain/symbol-height-offset-occluded-ground that the map left out (#3530).
    const w = 200, h = 200, square = (x0: number) => { const d = fill(w, h, [255, 255, 255, 255]); for (let y = 50; y < 68; y++) for (let x = x0; x < x0 + 18; x++) d.set([0, 0, 0, 255], (y * w + x) * 4); return d; };
    const expected = [encodePng(square(50), w, h)];
    const missing = compareImages(fill(w, h, [255, 255, 255, 255]), w, h, expected);
    assert.equal(missing.diff, 324 / 40000);
    assert.equal(missing.cluster, 256);
    assert.equal(statusOf(missing.diff, missing.cluster), 'near');
    const shifted = compareImages(square(51), w, h, expected);
    assert.equal(shifted.diff, 36 / 40000);
    assert.equal(shifted.cluster, 0);
    assert.equal(statusOf(shifted.diff, shifted.cluster), 'match');
    assert.equal(statusOf(0.02, 0), 'near');
    assert.equal(statusOf(0.06, 0), 'differ');
});

test('render compare: render-pass.json fills the column of the library that ran and keeps the other', () => {
    const before = {'a/b': {'map-jr-gl': 'fail', 'maplibre-gl': 'pass'}};
    const text = passLines(before, [{id: 'a/b', status: 'match', pass: true}, {id: 'a/a', status: 'error'}, {id: 'c/d', status: 'skipped'}], 'map-jr-gl');
    assert.equal(text, '{\n"a/a": {"map-jr-gl":"error"},\n"a/b": {"map-jr-gl":"pass","maplibre-gl":"pass"},\n"c/d": {"map-jr-gl":"skipped"}\n}\n');
});
