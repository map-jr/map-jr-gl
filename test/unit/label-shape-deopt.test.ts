// The label sources that reach the map from a tile worker have one hidden class in V8 (#3400). Labels that were made
// by adding fields one by one got a class for each order of fields, and V8 deprecated such a class when a field that
// had held small integers got a fraction (`text-halo-width` 0 in one layer and 1.5 in another). `textQuads` then met
// label sources of deprecated classes and lost its optimized code. The test makes the labels of two point layers and
// one line layer whose number fields hold integers in one layer and fractions in the next, as the copy between threads
// does, and checks that they share one class, also after the placement writes `reach`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setFlagsFromString} from 'node:v8';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, packLabels, unpackLabels} from '../../src/tiles/tile.ts';
import {lineLabels} from '../../src/labels/placement.ts';
import type {Shaper} from '../../src/labels/text.ts';

setFlagsFromString('--allow-natives-syntax');
const sameMap = new Function('a', 'b', 'return %HaveSameMap(a, b)') as (a: unknown, b: unknown) => boolean;
const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));

test('unpackLabels: every label source has one hidden class', () => {
    const layers = [
        compileLayer({id: 'plain', type: 'symbol', source: 'v', 'source-layer': 'poi', layout: {'text-field': ['get', 'name']}})!,
        compileLayer({id: 'halo', type: 'symbol', source: 'v', 'source-layer': 'place', layout: {'text-field': ['get', 'name'], 'text-letter-spacing': 0.1}, paint: {'text-halo-width': 1.5, 'text-halo-blur': 0.5, 'text-opacity': 0.8}})!,
        compileLayer({id: 'road', type: 'symbol', source: 'v', 'source-layer': 'transportation_name', layout: {'text-field': ['get', 'name'], 'symbol-placement': 'line'}, paint: {'text-halo-width': 1.25}})!,
    ];
    const labels = unpackLabels(structuredClone(packLabels(buildTile(bytes, 14, layers, 14.5).labels)));
    const all = Object.values(labels).flat();
    for (const id of ['plain', 'halo', 'road']) assert.ok(labels[id]?.length, `the tile has labels of the layer ${id}`);
    const first = all[0];
    assert.equal(all.filter(l => !sameMap(l, first)).length, 0, 'the labels of points and of lines share one hidden class');
    all[1].reach = [1.5, 2, 0];
    assert.ok(sameMap(all[1], first), 'writing `reach` keeps the hidden class');
    // (A shaper that gives every text the same width: the anchors of the line labels need only that.)
    const shaper = {generation: 0, shape: () => ({width: 60, height: 24, lines: []})} as unknown as Shaper;
    const anchored = lineLabels(labels.road, shaper).filter(l => !l.line);
    assert.ok(anchored.length > 0, 'the line labels have anchors');
    assert.equal(anchored.filter(l => !sameMap(l, first)).length, 0, 'a label at an anchor of a line has the hidden class of the others');
});
