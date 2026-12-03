// A style and a tile come from other parties. A name in them that every object has as a member ("constructor",
// "valueOf", "__proto__") is a name as any other, and a tile that is cut off or has an extent of 0 still builds.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileExpr, compileFilter} from '../../src/style/expr.ts';
import {decodeVectorTile} from '../../src/tiles/mvt.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';

const varint = (n: number) => { const b: number[] = []; while (n > 127) { b.push((n & 127) | 128); n >>>= 7; } b.push(n); return b; };
const field = (n: number, bytes: number[]) => [...varint(n << 3 | 2), ...varint(bytes.length), ...bytes];
const text = (s: string) => [...new TextEncoder().encode(s)];
/** A tile with one layer of one feature of the type `type` with the geometry `geometry`, and the extent `extent`. */
const tile = (name: string, type: number, geometry: number[], extent = 4096) =>
    new Uint8Array(field(3, [...field(1, text(name)), ...field(2, [8, 1, 24, type, ...field(4, geometry)]), 40, ...varint(extent), 120, 2]));
const f = {type: 1, id: 1, properties: {class: 'a'}} as any;

test('an operator with the name of a member of every object is no operator', () => {
    // (Before, `["constructor", 1]` gave `Object(1)`, and the filter `["valueOf", "class", 1]` threw for each feature.)
    for (const op of ['constructor', 'valueOf', 'toString', 'hasOwnProperty']) {
        const value = compileExpr([op, 1], {dd: false, zoom: false})({zoom: 0, f});
        assert.ok(value === null || typeof value !== 'object' && typeof value !== 'function', `the expression "${op}" gives ${String(value)}`);
        // (A filter of the old form, which a `none` makes it: an operator that is not known passes each feature.)
        assert.equal(compileFilter(['none', [op, 'class', 1]])!({zoom: 0, f}), false, `the filter "${op}"`);
    }
});

test('"has" with a second argument that is no object is false', () => {
    // (Before, `"class" in "text"` threw for each feature.)
    assert.equal(compileExpr(['has', 'class', ['get', 'class']], {dd: true, zoom: false})({zoom: 0, f}), false);
    assert.equal(compileExpr(['has', 'class', ['literal', {class: 1}]], {dd: true, zoom: false})({zoom: 0, f}), true);
});

test('a tile with a layer that has the name "__proto__" keeps its other layers, and the layer is one of them', () => {
    const layers = decodeVectorTile(new Uint8Array([...tile('a', 1, [9, 50, 50]), ...tile('__proto__', 1, [9, 50, 50])]));
    assert.deepEqual(Object.keys(layers).sort(), ['__proto__', 'a']);
    assert.equal(layers.a.features.length, 1);
    assert.equal(Object.getPrototypeOf(layers), null);
});

test('a style layer whose source-layer has the name of a member of every object builds no features and does not throw', () => {
    // (A tile of GeoJSON or of MapLibre Tiles is a plain object: `tile["constructor"]` is a function with no features.)
    const data = {a: {features: []}} as any;
    for (const name of ['constructor', 'toString', '__proto__']) {
        const L = compileLayer({id: 'l', type: 'circle', source: 's', 'source-layer': name} as any)!;
        assert.deepEqual(Object.keys(buildTile(data, 0, [L], false).layers), [], name);
    }
});

test('a layer with an extent of 0 has the extent 4096', () => {
    // (Before, each coordinate was a number divided by 0.)
    const feature = decodeVectorTile(tile('a', 1, [9, 50, 50], 0)).a.features[0], coords: number[] = [];
    feature.geometry(4096, coords, []);
    assert.deepEqual(coords, [25, 25]);
});

test('a geometry that ends in the middle of a point gives the points before it', () => {
    // MoveTo(1) of (25, 25), then LineTo(2) with the first point whole and only the x of the second.
    const feature = decodeVectorTile(tile('a', 2, [9, 50, 50, 18, 10, 10, 10])).a.features[0], coords: number[] = [], ends: number[] = [];
    feature.geometry(4096, coords, ends);
    assert.deepEqual(coords, [25, 25, 30, 30]);
});
