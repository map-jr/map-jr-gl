// The style specification 27 (MapLibre GL JS 6.21) removed `fill-extrusion-layer-opacity` and added the four
// `fill-extrusion-roof-*` properties, which MapLibre GL JS accepts and does not draw (#3794). The development build reports
// the first as an unknown property, and says once for each layer and property that the roof properties have no effect.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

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

test('fill-extrusion-roof-*: the main API accepts them and warns once for each layer and property that they have no effect', () => {
    const warnings = run({layers: [
        {id: 'a', type: 'fill-extrusion', source: 's', layout: {'fill-extrusion-roof-shape': 'gabled', 'fill-extrusion-roof-direction': 90},
            paint: {'fill-extrusion-roof-color': 'red', 'fill-extrusion-roof-height': 3}},
        {id: 'b', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-opacity': 0.3}},
    ]});
    assert.deepEqual(warnings.filter(w => w.includes('roof')), ['shape', 'direction', 'color', 'height'].map(k =>
        `[map-jr-gl] E3794 the fill-extrusion layer "a": "fill-extrusion-roof-${k}" has no effect, as in MapLibre GL JS, which does not draw roof shapes. Remove the property.`));
    assert.equal(warnings.filter(w => w.includes('no such property')).length, 0);
});

test('fill-extrusion-layer-opacity is not a property of the style specification 27, so the main API reports it as unknown', () => {
    const warnings = run({layers: [{id: 'a', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-layer-opacity': 0.3}}]});
    assert.equal(warnings.length, 1, warnings.join('\n'));
    assert.match(warnings[0], /^\[map-jr-gl\] E1139 .*"fill-extrusion-layer-opacity".*no such property in the style specification/);
});
