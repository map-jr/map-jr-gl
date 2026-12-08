// The globe cuts each tile to the sphere, and the roofs of a fill-extrusion layer stay flat there. The development build
// warns once for each layer that sets a roof shape other than "flat" while the projection is "globe" (#3814).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('fill-extrusion-roof-shape: the main API warns once for a layer on the globe, and not in Mercator or for flat', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const layers = [
            {id: 'roofed', type: 'fill-extrusion', source: 's', layout: {'fill-extrusion-roof-shape': 'gabled'}},
            {id: 'flat', type: 'fill-extrusion', source: 's', layout: {'fill-extrusion-roof-shape': 'flat'}},
            {id: 'plain', type: 'fill-extrusion', source: 's'},
        ];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {layers, projection: {type: 'mercator'}});
        check(c, 4, {layers});
        assert.deepEqual(warnings.filter(w => w.includes('E13814')), []);
        check(c, 4, {layers, projection: {type: 'globe'}});
        check(c, 4, {layers, projection: {type: 'globe'}});
        const told = warnings.filter(w => w.includes('E13814'));
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E13814 the fill-extrusion layer "roofed": "fill-extrusion-roof-shape" has no effect on the globe/);
    } finally { console.warn = warn; }
});
