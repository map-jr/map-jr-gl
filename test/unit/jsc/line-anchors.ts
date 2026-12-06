// `anchors`, which finds the anchors of the line labels and the path of text along the line, stops throwing its
// optimized code away in JavaScriptCore (#3488). Most anchors of a tile are closer to the start of their line than the
// path reaches, and the distances are whole numbers for some lines and fractions for others. JavaScriptCore compiled
// `Math.max(0, d - window)` for whole numbers, left the code at each fraction, and compiled the same check again, round
// after round. The case builds the real tile of `label-shape.ts` with a style of a few kinds of layers (a style with
// only the line labels does not show the fault), places its line labels 60 times with a new shaper each time, as the
// map does when glyphs arrive, and then 600 times more.
//
// The check is that the count of thrown-away code does not grow in the last 600 rounds. `anchors` still throws its code
// away a few times while the kinds of its arrays settle (an array of whole numbers or of fractions; #3488), so the case
// does not `report` it, which would ask for none.
import {compileLayer} from '../../../src/style/style.ts';
import {anchors, buildTile} from '../../../src/tiles/tile.ts';
import {lineLabels} from '../../../src/labels/placement.ts';
import {EstimateShaper} from '../../../src/labels/text.ts';
import type {LabelSrc} from '../../../src/tiles/tile.ts';
import {bytesOf, check, done} from './hooks.ts';

declare const numberOfDFGCompiles: (f: unknown) => number;
declare const reoptimizationRetryCount: (f: unknown) => number;

const bytes = bytesOf('test/fixtures/14-4823-6160.pbf');
const layers = [
    {id: 'water', type: 'fill', source: 'v', 'source-layer': 'water'},
    {id: 'landuse', type: 'fill', source: 'v', 'source-layer': 'landuse'},
    {id: 'building', type: 'fill', source: 'v', 'source-layer': 'building'},
    {id: 'roads', type: 'line', source: 'v', 'source-layer': 'transportation', paint: {'line-width': ['interpolate', ['exponential', 1.2], ['zoom'], 13, 1, 20, 12]}},
    {id: 'road-names', type: 'symbol', source: 'v', 'source-layer': 'transportation_name', layout: {'text-field': ['get', 'name'], 'symbol-placement': 'line', 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 12, 14, 13]}},
    {id: 'waterway-names', type: 'symbol', source: 'v', 'source-layer': 'waterway', layout: {'text-field': ['get', 'name'], 'symbol-placement': 'line', 'text-size': 14}},
    {id: 'poi', type: 'symbol', source: 'v', 'source-layer': 'poi', layout: {'text-field': ['get', 'name'], 'text-size': 12}},
    {id: 'place', type: 'symbol', source: 'v', 'source-layer': 'place', layout: {'text-field': ['get', 'name'], 'text-size': 14}},
].map(l => compileLayer(l as any)!);
const sets: LabelSrc[][] = [];
for (const z of [13, 14]) for (const labels of Object.values(buildTile(bytes, z, layers, z + 0.5).labels)) if (labels.some(l => l.line)) sets.push(labels);
check(sets.length === 4, `the tile has line labels in two layers at two zooms (${sets.length} sets)`);
const place = (rounds: number) => {
    let n = 0;
    for (let r = 0; r < rounds; r++) {
        const shaper = new EstimateShaper();
        for (const labels of sets) n += lineLabels(labels, shaper as any).length;
    }
    return n;
};
check(place(60) > 60 * 20, 'the line labels have anchors');
const early = reoptimizationRetryCount(anchors);
place(600);
const compiles = numberOfDFGCompiles(anchors), late = reoptimizationRetryCount(anchors);
check(compiles >= 1, 'JavaScriptCore compiled anchors with an optimizing tier');
check(late === early, `anchors threw its optimized code away ${late - early} more times in the last 600 rounds (${early} in the first 60). Run \`node test/unit/jsc/run.mjs line-anchors --verbose\` to see each speculation failure.`);
done();
