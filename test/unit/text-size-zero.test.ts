// Text of size 0 is placed with a box of `text-padding` around its anchor and is not drawn, as in MapLibre GL JS (#5716).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, lineCircles, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, n = 2 ** z, tx = n / 2, ty = n / 2, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const center: [number, number] = [(tx + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI];
const px = 360 / (512 * n);

/** Two points `apart` pixels from each other, with an icon of 20 pixels: `name:text+icon` for each label that shows, and its boxes. */
function shown(layout: object, apart: number, pitch = 0) {
    const features = ['one', 'two'].map((name, i) => ({type: 'Feature', properties: {name, zero: 0, big: 24}, geometry: 'symbol-placement' in layout ? {type: 'LineString', coordinates: [-200, 200].map(x => [center[0] + x * px, center[1] + i * apart * px])} : {type: 'Point', coordinates: [center[0] + i * apart * px, center[1]]}}));
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty), tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, pitch);
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], 'icon-image': 'a', ...layout}} as any)!;
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    return {placed, list: placed.map(p => `${features[p.src.at].properties.name}:${[p.shaped && 'text', p.icon && 'icon'].filter(Boolean).join('+')}`).join(' ')};
}

const sizes = {'0': 0, 'by the zoom': ['step', ['zoom'], 0, 17, 12], 'by the data': ['get', 'zero'], 'by both': ['interpolate', ['linear'], ['zoom'], 17, ['get', 'zero'], 18, 12]};

for (const [name, size] of Object.entries(sizes)) for (const pitch of [0, 60]) test(`text-size ${name}, pitch ${pitch}: a label keeps its place without its icon where icon-optional allows it`, () => {
    assert.equal(shown({'text-size': size, 'icon-optional': true}, 18, pitch).list, 'one:text+icon two:text');
    assert.equal(shown({'text-size': size, 'icon-optional': true, 'text-optional': true}, 18, pitch).list, 'one:text+icon two:text');
    assert.equal(shown({'text-size': size}, 18, pitch).list, 'one:text+icon', 'without icon-optional the label goes with its icon');
    assert.equal(shown({'text-size': size, 'icon-optional': true}, 3, pitch).list, 'one:text+icon', 'the anchor is under the box of the other text');
    assert.equal(shown({'text-size': size, 'icon-allow-overlap': true}, 3, pitch).list, 'one:text+icon', 'text that collides takes its icon with it');
});

test('the box of text of size 0 is text-padding around the anchor, whatever the offset', () => {
    const {placed: [p]} = shown({'text-size': 0, 'text-padding': 5, 'text-offset': [3, 4], 'text-anchor': 'top'}, 100);
    for (const [i, v] of [-5, -5, 5, 5].entries()) assert.ok(Math.abs(p.boxes![0][i] - (i % 2 ? p.ay : p.ax) - v) < 1e-6, `side ${i} of ${p.boxes![0]} around ${p.ax}, ${p.ay}`);
    assert.ok(p.size < 0.01, 'the renderers draw nothing of it');
});

test('a size that is 0 at one end of the zoom level only: the box has the size at the next level', () => {
    const width = (size: unknown) => { const b = shown({'text-size': size}, 200).placed[0].boxes![0]; return b[2] - b[0]; };
    const full = width(24);
    for (const big of [24, ['get', 'big']]) {
        assert.ok(Math.abs(width(['interpolate', ['linear'], ['zoom'], 14, 0, 15, big]) - full) < 0.01, `0 to ${big}`);
        assert.ok(Math.abs(width(['interpolate', ['linear'], ['zoom'], 14, big, 15, 0]) - 4) < 0.01, `${big} to 0`);
    }
});

test('along a line, the circles have the size at the next level too, also on a tilted map', () => {
    for (const pitch of [0, 60]) {
        const radius = (size: unknown) => shown({'text-size': size, 'symbol-placement': 'line-center', 'icon-image': ''}, 200, pitch).placed[0].boxes![0][4];
        assert.ok(Math.abs(radius(['interpolate', ['linear'], ['zoom'], 14, 0, 15, 24]) - radius(24)) < 0.01, `pitch ${pitch}, 0 to 24`);
        assert.ok(Math.abs(radius(['interpolate', ['linear'], ['zoom'], 14, 24, 15, 0]) - 2) < 0.01, `pitch ${pitch}, 24 to 0`);
    }
});

test('an image in text of size 0 is no text', () => {
    assert.equal(shown({'text-field': ['format', ['image', 'a'], {}], 'text-size': 0}, 100).list, 'one:icon two:icon');
});

/** Runs `run`, and fails it once it has made more than 10,000 circles, in place of a run out of memory. */
function limited<T>(run: () => T): T {
    const push = Array.prototype.push;
    let made = 0;
    Array.prototype.push = function (this: unknown[], ...items: unknown[]) {
        if (Array.isArray(items[0]) && items[0].length === 5 && ++made > 10000) throw new Error('more than 10,000 circles');
        return push.apply(this, items);
    };
    try { return run(); } finally { Array.prototype.push = push; }
}

const toNothing = (from: unknown) => ['interpolate', ['linear'], ['zoom'], 14, from, 15, 0];
for (const [name, layout] of Object.entries({
    'a step to 0, padding 0': {'text-size': ['step', ['zoom'], 12, 15, 0], 'text-padding': 0},
    'a size that shrinks to 0, padding 0': {'text-size': toNothing(12), 'text-padding': 0},
    'legacy stops to 0, padding 0': {'text-size': {stops: [[14, 12], [15, 0]]}, 'text-padding': 0},
    'a size from the data that shrinks to 0': {'text-size': toNothing(['get', 'big']), 'text-padding': 0},
    'a size from the data near 0 at the next level': {'text-size': ['interpolate', ['linear'], ['zoom'], 14, ['get', 'big'], 15, 1e-6], 'text-padding': 0},
    'a size from the data near 0': {'text-size': ['+', ['get', 'zero'], 1e-6], 'text-padding': 0},
    'a tiny padding': {'text-size': toNothing(12), 'text-padding': 1e-6},
    'a negative padding': {'text-size': toNothing(12), 'text-padding': -1},
    'a line height of 0': {'text-size': 12, 'text-line-height': 0, 'text-padding': 0},
})) for (const pitch of [0, 60]) test(`along a line, ${name}, pitch ${pitch}: a short label has a few circles`, () => {
    const {placed} = limited(() => shown({'symbol-placement': 'line-center', 'icon-image': '', ...layout}, 200, pitch));
    assert.ok(placed.length > 0);
    for (const p of placed) assert.ok(p.boxes!.length <= 8, `${p.boxes!.length} circles`);
});

test('a path of any length has at most 256 circles, from its start to its end', () => {
    for (const r of [0, 1e-10, 0.1, 8]) {
        const boxes = limited(() => lineCircles([0, 0, 1e7, 0], r));
        assert.equal(boxes.length, 256, `radius ${r}`);
        assert.ok(boxes[0][0] <= r && boxes.at(-1)![2] >= 1e7 - r, `radius ${r}`);
    }
});

test('the circles of a usual label are 2.5 radii apart', () => {
    const boxes = lineCircles([0, 0, 200, 0], 8);
    assert.equal(boxes.length, Math.ceil(196 / 20) + 1);
});
