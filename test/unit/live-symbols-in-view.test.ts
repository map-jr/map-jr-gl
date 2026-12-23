// The symbols of the points of a live source (`liveLabels`, #5115): the values of a point whose anchor is out of the reach of the
// placement, and of a layer that is hidden at the zoom, are not worked out. The labels are those of the points in reach.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import {mercX, mercY} from '../../src/geo/geo.ts';
import {compileLayer} from '../../src/style/style.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {liveLabels} from '../../src/engine/animate.ts';

const layer = (more: object = {}, layout: object = {}) => compileLayer({id: 'planes', type: 'symbol', source: 'planes', layout: {
    'text-field': ['get', 'name'], 'text-allow-overlap': true, 'text-ignore-placement': true, ...layout}, ...more} as any)!;

/** The names of the labels, and the names of the points whose text was worked out, for points at these pixels east of the center. */
function run(L: ReturnType<typeof layer>, pixels: number[], elevation = 0, h = 0) {
    const tr = new EngineTransform(), read: string[] = [], labels: any[] = [], field = L.p.field, evaluate = field.eval;
    tr.width = 400; tr.height = 300;
    tr.set([0, 0], 10, 0, 0);
    tr.elevation = elevation;
    field.eval = function (this: any, zoom: number, f: any) { read.push(f.properties.name); return evaluate.call(this, zoom, f); } as any;
    const at = pixels.map((x, id) => ({x: mercX(0) + x / tr.worldSize, y: mercY(0), z: h, f: {type: 1, id, properties: {name: 'p' + x, h}}}));
    liveLabels.call({layers: [L], atlas: new EstimateShaper(), icon: () => undefined}, tr, new Map([['planes', at]]) as any, labels);
    return {read, shown: labels.map(l => l.src.text).sort()};
}

test('a live point more than 300 px out of the view has no symbol values worked out (#5115)', () => {
    // (The view ends 200 px from the center. The text of a point at 190 px is in the view, and that of a point at 490 px is tried.)
    const {read, shown} = run(layer(), [0, 190, -490, 510, -900, 5000]);
    assert.deepEqual(read, ['p0', 'p190', 'p-490']);
    assert.deepEqual(shown, ['p0', 'p190']);
});

test('the place of a lifted symbol of a live point is the one at its height (#5115)', () => {
    // A point 10 km high under a center at that height is on the screen where it is without the height, and a point on the
    // ground is nearer to the middle: 5,000 px at the height of the center are fewer pixels on the ground far below it.
    const L = () => layer({}, {'symbol-height-offset': ['get', 'h'], 'symbol-height-anchor': 'absolute'});
    assert.deepEqual(run(L(), [0, 510], 1e4, 1e4).read, ['p0']);
    assert.deepEqual(run(L(), [0, 510], 1e4, 0).read, ['p0', 'p510']);
});

test('a symbol layer of a live source that is hidden at the zoom has no values worked out (#5115)', () => {
    for (const more of [{minzoom: 11}, {maxzoom: 10}, {layout: {visibility: 'none', 'text-field': ['get', 'name']}}]) assert.deepEqual(run(layer(more), [0]), {read: [], shown: []});
    assert.deepEqual(run(layer({minzoom: 10, maxzoom: 11}), [0]).shown, ['p0']);
});
