// `fill-extrusion-layer-opacity` has no effect, as in MapLibre GL JS 6.20, which declares it and does not read it. The development
// build says so once for each layer that has it (#3286).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('fill-extrusion-layer-opacity: the main API warns once for each layer that has it', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const style = {layers: [
            {id: 'a', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-layer-opacity': 0.3}},
            {id: 'b', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-opacity': 0.3}},
        ]};
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, style);
        check(c, 4, style);
        assert.deepEqual(warnings.filter(w => w.includes('extrusion-layer-opacity')), [
            '[map-jr-gl] E3286 the fill-extrusion layer "a": "fill-extrusion-layer-opacity" has no effect, as in MapLibre GL JS, which does not read it. Use "fill-extrusion-opacity".',
        ]);
        // (The property is in the style specification, so it is not reported as an unknown property.)
        assert.equal(warnings.filter(w => w.includes('no such property')).length, 0);
    } finally { console.warn = warn; }
});
