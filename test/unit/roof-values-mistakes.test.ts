// A roof direction outside 0 to 360 and a negative roof height read as unset, in silence, so the development build of
// the main API warns once for each layer and property (#3814). The values of the specification are the bounds.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('fill-extrusion-roof-direction and -roof-height: a value outside the specification warns once for each layer', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const ext = (id: string, layout: object, paint: object = {}) => ({id, type: 'fill-extrusion', source: 's', layout, paint});
        const layers = [
            ext('negative', {'fill-extrusion-roof-direction': -1}, {'fill-extrusion-roof-height': -2}),
            ext('over', {'fill-extrusion-roof-direction': 361}),
            ext('edges', {'fill-extrusion-roof-direction': 360}, {'fill-extrusion-roof-height': 0}),
            ext('shape', {'fill-extrusion-roof-shape': 'tower'}),
            ext('known', {'fill-extrusion-roof-shape': 'dome'}),
            ext('zero', {'fill-extrusion-roof-direction': 0}),
            ext('expression', {'fill-extrusion-roof-direction': ['get', 'dir']}, {'fill-extrusion-roof-height': ['get', 'h']}),
        ];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {layers});
        check(c, 4, {layers});
        const told = warnings.filter(w => w.includes('E33814'));
        assert.equal(told.length, 3, told.join('\n'));
        assert.match(told[0], /"negative": "fill-extrusion-roof-direction" is below 0 or above 360/);
        assert.match(told[1], /"negative": "fill-extrusion-roof-height" is below 0/);
        assert.match(told[2], /"over": "fill-extrusion-roof-direction" is below 0 or above 360/);
        const shape = warnings.filter(w => w.includes('E43814'));
        assert.equal(shape.length, 1, shape.join('\n'));
        assert.match(shape[0], /"shape": "fill-extrusion-roof-shape" is "tower", which is not a roof shape/);
    } finally { console.warn = warn; }
});
