// The style specification 27 removed `fill-extrusion-layer-opacity`, and 27.1.0 added the `fill-extrusion-roof-*` properties
// (#3814, #3815). The development build reports the first as an unknown property. It accepts the `fill-extrusion-roof-*` properties, which
// the map draws.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED); // (Node has no canvas to ask for the value of a color name)

const run = (style: object) => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, style);
        check(c, 4, style);
    } finally { console.warn = warn; }
    return warnings;
};

test('fill-extrusion-layer-opacity: the main API reports an unknown property, once for each layer', () => {
    const warnings = run({layers: [{id: 'a', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-layer-opacity': 0.3}}]});
    assert.equal(warnings.length, 1, warnings.join('\n'));
    assert.match(warnings[0], /^\[map-jr-gl\] E1139 .*"fill-extrusion-layer-opacity".*no such property in the style specification/);
});

test('fill-extrusion-roof-color: the main API accepts it with a color and with an expression', () => {
    assert.deepEqual(run({layers: [{id: 'a', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-roof-color': 'red'}},
        {id: 'b', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-roof-color': ['get', 'roof']}}]}), []);
});

test('fill-extrusion-roof-shape, -direction and -height: the main API accepts them without a warning', () => {
    assert.deepEqual(run({layers: [{id: 'a', type: 'fill-extrusion', source: 's', layout: {'fill-extrusion-roof-shape': 'gabled', 'fill-extrusion-roof-direction': 90},
        paint: {'fill-extrusion-roof-height': 3}}]}), []);
});
