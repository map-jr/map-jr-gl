// Symbol layers with the same source, filter, zoom range and layout are placed as one unit, as in MapLibre GL JS (#5654).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {EXTENT} from '../../src/geo/geo.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, placing, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, n = 2 ** z, tx = n / 2, ty = n / 2, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const center: [number, number] = [(tx + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI];
const text = {'text-field': ['get', 'name'], 'text-size': 16}, icon = {'icon-image': 'a'}, line = {...text, 'symbol-placement': 'line-center'};
const layer = (id: string, layout: object, more: object = {}) => compileLayer({id, type: 'symbol', source: 'g', layout, ...more} as any)!;

/** The labels that show, as `layer:name`, from the lowest layer up. */
function shown(layers: ReturnType<typeof layer>[], pitch = 0, along = false) {
    const features = [['Main Street', 0, 2], ['Main Square', 0.0004, 1]].map(([name, d, k]) => ({type: 'Feature', properties: {name, k}, geometry: along ? {type: 'LineString', coordinates: [-0.008, 0.008].map(e => [center[0] + e, center[1] + +d])} : {type: 'Point', coordinates: [center[0] + +d, center[1]]}}));
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty), tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, pitch);
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    return {placed, list: layers.flatMap(L => placed.filter(p => p.layer === L.id).map(p => `${L.id}:${features[p.src.at].properties.name}`)).join(' ')};
}

for (const pitch of [0, 60]) {
    test(`at pitch ${pitch}, a unit takes the turn of its lowest layer`, () => {
        for (const [layout, along] of [[text, false], [icon, false], [{...text, ...icon}, false], [line, true]] as const) {
            const what = JSON.stringify(layout), a = layer('a', layout), b = layer('b', layout, {paint: {'text-translate': [3, 3], 'icon-translate': [3, 3]}}), other = layer('z', {...layout, 'text-padding': 3, 'icon-padding': 3});
            assert.equal(shown([a, other, b], pitch, along).list, 'z:Main Street', `${what}: a layer between the two hides both`);
            assert.equal(shown([other, a, b], pitch, along).list, 'a:Main Street b:Main Street', `${what}: a layer under the two is hidden`);
            assert.equal(shown([a, b, layer('c', layout)], pitch, along).list, 'a:Main Street b:Main Street c:Main Street', `${what}: three layers`);
        }
    });
    test(`at pitch ${pitch}, the boxes of a unit are those of its lowest layer`, () => {
        for (const paint of [{}, {'text-translate': [40, 50], 'icon-translate': [40, 50]}]) for (const layout of [text, icon, {...text, ...icon}]) {
            const a = layer('a', layout, {paint}), b = layer('b', layout, {paint: {'text-translate': [-9, 0], 'icon-translate': [-9, 0]}}), [alone] = shown([a], pitch).placed, {placed} = shown([a, b], pitch);
            assert.equal(placed.length, 2);
            for (const p of placed) { assert.deepEqual(p.boxes, alone.boxes); assert.deepEqual(p.iconBox, alone.iconBox); }
        }
    });
}

test('the order of the keys of a layout does not matter, and another layout, filter or zoom range is another unit', () => {
    const a = layer('a', {...text, 'text-padding': 2}), both = 'a:Main Street b:Main Street';
    assert.equal(shown([a, layer('b', {'text-padding': 2, ...Object.fromEntries(Object.entries(text).reverse())})]).list, both);
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 3})]).list, 'b:Main Street');
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 2}, {minzoom: 3})]).list, 'b:Main Street');
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 2}, {metadata: {'map-jr:and-filter': ['==', ['get', 'k'], 1]}})]).list, 'b:Main Square');
});

test('symbol-sort-key and symbol-z-order: every layer of a unit shows the label that wins', () => {
    for (const more of [{'symbol-sort-key': ['get', 'k']}, {'symbol-z-order': 'viewport-y'}]) {
        const layout = {...text, ...more}, alone = shown([layer('a', layout)]).list;
        assert.equal(shown([layer('a', layout), layer('b', layout)]).list, `${alone} ${alone.replace('a:', 'b:')}`);
    }
});

// (Pairs whose paint puts icons of one layer only into the buffers of the tile: see `batchedLayer` of tile.ts.)
const spots = [['Alpha', 0], [undefined, 1], ['Beta', 0], [undefined, 0], ['Gamma', 1]] as const;
const shownIcon = {...text, ...icon, 'text-offset': [0, 1.5], 'icon-allow-overlap': true}, halo = {'icon-halo-width': 2, 'icon-halo-color': '#000'};
const haloAt = (k: number) => ({...halo, 'icon-halo-width': ['case', ['==', ['get', 'k'], k], 2, 0]});
/** The placement of `layers` for a tile that has the layers of `built`, with the icons that need no place in buffers. */
function direct(layers: ReturnType<typeof layer>[], {built = layers, low, zoom = z, pitch = 0}: {built?: typeof layers; low?: number; zoom?: number; pitch?: number} = {}) {
    const features = spots.map(([name, k], i) => ({type: 'Feature', properties: {name, k}, geometry: {type: 'Point', coordinates: [center[0] + (i - 2) * 0.002, center[1]]}}));
    const tr = new Transform(), kept: string[] = [], grid = new CollisionGrid();
    tr.width = 800; tr.height = 600;
    tr.set(center, zoom, 0, pitch);
    const tile = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty), z, built, false, undefined, undefined, true);
    const run = placing(tr, renderItems(tr, [id], () => tile), layers, new EstimateShaper(), grid, () => ({x: 0, y: 0, width: 12, height: 12, pixelRatio: 1}) as any, L => { kept.push(L.id); }, undefined, undefined, undefined, low);
    let step; while (!(step = run.next()).done);
    const nearest = (x: number) => { const d = features.map(f => Math.abs(((f.geometry.coordinates[0] + 180) / 360 * n - tx) * EXTENT - x)); return d.indexOf(Math.min(...d)); };
    // What shows of each layer: its labels, and its icons in buffers.
    const of = (id: string) => [...step.value.filter(p => p.layer === id).map(p => p.src.at), ...tile.icons?.[id] ? Array.from(tile.icons[id].pos).filter((_, i) => i % 2 === 0).map(nearest) : []].sort().join('');
    return {of, kept, placed: step.value, tile};
}
const byK = ['case', ['==', ['get', 'k'], 1], 'red', 'blue'], byState = ['case', ['boolean', ['feature-state', 'h'], false], 'red', 'blue'];
// (With `haloAt`, the lists of the labels of the two layers have the same length and other members.)
for (const [what, pairs] of Object.entries({'one layer': [[halo, {}], [{}, halo], [{'icon-color': byK}, {}], [{}, {'icon-color': byState}]], 'some features': [[haloAt(0), haloAt(1)], [haloAt(1), haloAt(0)]]})) for (const pitch of [0, 60]) test(`at pitch ${pitch}, paint that puts the icons of ${what} into buffers does not change which labels of a unit show`, () => {
    for (const [a, b] of pairs) {
        const layers = [layer('a', shownIcon, {paint: a}), layer('b', shownIcon, {paint: b}), layer('c', shownIcon)], r = direct(layers, {pitch});
        assert.ok(r.tile.icons, 'icons are in buffers');
        for (const L of layers) assert.equal(r.of(L.id), '01234', `${JSON.stringify([a, b])}: layer ${L.id}`);
        for (const p of r.placed) assert.equal(p.src.text, spots[p.src.at][0] ?? '');
        // (Each label with text is where the same label of the lowest layer is.)
        for (const p of r.placed) if (p.src.text) assert.deepEqual(p.boxes, r.placed.find(q => q.layer === 'a' && q.src.at === p.src.at)!.boxes);
    }
});

test('a tile without the lowest layer of a unit shows the labels of the others', () => {
    const [a, b, c] = ['a', 'b', 'c'].map(id => layer(id, text)), r = direct([a, b, c], {built: [b, c]});
    assert.deepEqual([r.of('a'), r.of('b'), r.of('c')], ['', '024', '024']);
});

test('while a unit waits for its minzoom, the icons in buffers of each of its layers keep their space', () => {
    const more = {minzoom: z}, layers = [layer('a', shownIcon, {...more, paint: halo}), layer('b', shownIcon, more)];
    assert.deepEqual(direct(layers, {zoom: z + 0.1, low: z - 1}).kept.sort(), ['a', 'b']);
    assert.deepEqual(direct(layers, {zoom: z + 0.1}).kept, ['a']);
});

test('a glyph file that arrives between two layers of a unit does not pair a label with another one', () => {
    const features = ['One Road', 'Two Road', 'Three Road'].map((name, i) => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: [-0.008, 0.008].map(e => [center[0] + e, center[1] + (i - 1) * 0.002])}}));
    const layers = [layer('a', line), layer('b', line)], tr = new Transform(), shaper = new EstimateShaper(), shape = shaper.shape.bind(shaper);
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, 0);
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty), z, layers, false).labels;
    let missing = true, asked = 0;
    // (The first layer asks for the text of the first road once, before the file has arrived.)
    (shaper as any).shape = (...args: Parameters<typeof shape>) => { const s = shape(...args); if (!missing || args[0] !== 'One Road') return s; asked++; missing = false; (shaper as any).generation = 1; return {...s, wait: true}; };
    const place = () => placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, shaper, new CollisionGrid()).map(p => p.layer + p.src.at).join(' ');
    assert.equal(place(), 'a1 a2 b1 b2');
    assert.equal(asked, 1);
    assert.equal(place(), 'a0 a1 a2 b0 b1 b2');
});
