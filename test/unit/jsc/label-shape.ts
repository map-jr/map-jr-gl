// The label sources that reach the map from a tile worker have one structure (hidden class) in JavaScriptCore, as
// `test/unit/label-shape-deopt.test.ts` checks for V8 (#3400). The case makes the labels of two point layers and one
// line layer whose number fields hold integers in one layer and fractions in the next, copies them as the message
// between threads does, and checks that they share one structure, also after the placement writes `reach` and for the
// labels at the anchors of a line. (The second test of that file, of `LocalBackend.load`, needs `fetch`, which the
// shell does not have.)
import {compileLayer} from '../../../src/style/style.ts';
import {buildTile, packLabels, unpackLabels} from '../../../src/tiles/tile.ts';
import {lineLabels} from '../../../src/labels/placement.ts';
import type {Shaper} from '../../../src/labels/text.ts';
import {bytesOf, check, done, structureOf} from './hooks.ts';

const bytes = bytesOf('test/fixtures/14-4823-6160.pbf');
const layers = [
    compileLayer({id: 'plain', type: 'symbol', source: 'v', 'source-layer': 'poi', layout: {'text-field': ['get', 'name']}} as any)!,
    compileLayer({id: 'halo', type: 'symbol', source: 'v', 'source-layer': 'place', layout: {'text-field': ['get', 'name'], 'text-letter-spacing': 0.1}, paint: {'text-halo-width': 1.5, 'text-halo-blur': 0.5, 'text-opacity': 0.8}} as any)!,
    compileLayer({id: 'road', type: 'symbol', source: 'v', 'source-layer': 'transportation_name', layout: {'text-field': ['get', 'name'], 'symbol-placement': 'line'}, paint: {'text-halo-width': 1.25}} as any)!,
];
const labels = unpackLabels(structuredClone(packLabels(buildTile(bytes, 14, layers, 14.5).labels)));
const all = Object.values(labels).flat();
for (const id of ['plain', 'halo', 'road']) check(labels[id]?.length, `the tile has labels of the layer ${id}`);
const first = structureOf(all[0]);
check(first, 'describe() gives the structure of a label');
const other = all.filter(l => structureOf(l) !== first).length;
check(other === 0, `the labels of points and of lines share one structure (${other} of ${all.length} differ)`);
all[1].reach = [1.5, 2, 0];
check(structureOf(all[1]) === first, 'writing `reach` keeps the structure');
// (A shaper that gives every text the same width: the anchors of the line labels need only that.)
const shaper = {generation: 0, shape: () => ({width: 60, height: 24, lines: []})} as unknown as Shaper;
const anchored = lineLabels(labels.road, shaper).filter(l => !l.line);
check(anchored.length > 0, 'the line labels have anchors');
const moved = anchored.filter(l => structureOf(l) !== first).length;
check(moved === 0, `a label at an anchor of a line has the structure of the others (${moved} of ${anchored.length} differ)`);
done();
