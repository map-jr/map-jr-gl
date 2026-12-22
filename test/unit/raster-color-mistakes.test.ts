// `["raster-value"]` has a value only in `raster-color`, and `raster-color-mix` and `raster-color-range` act only with
// `raster-color`, so the development build of the main API warns once for each misuse (#4106). The three properties
// are known names of a raster layer, so they get no warning of an unknown property.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('raster-color: raster-value outside raster-color, and raster-color-mix or -range without it, warn once', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const ramp = ['interpolate', ['linear'], ['raster-value'], 0, 'blue', 1, 'red'];
        const layers = [
            {id: 'colored', type: 'raster', source: 'r', paint: {'raster-color': ramp, 'raster-color-mix': [1, 0, 0, 0], 'raster-color-range': [0, 2]}},
            {id: 'opacity', type: 'raster', source: 'r', paint: {'raster-opacity': ['interpolate', ['linear'], ['raster-value'], 0, 0, 1, 1]}},
            {id: 'alone', type: 'raster', source: 'r', paint: {'raster-color-range': [0, 2]}},
        ];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {layers});
        check(c, 4, {layers});
        const value = warnings.filter(w => w.includes('E4106'));
        assert.equal(value.length, 1, value.join('\n'));
        assert.match(value[0], /"opacity": "raster-opacity" reads \["raster-value"\], which has a value only in "raster-color"/);
        const alone = warnings.filter(w => w.includes('E14106'));
        assert.equal(alone.length, 1, alone.join('\n'));
        assert.match(alone[0], /"alone": "raster-color-range" has no effect without "raster-color"/);
        assert.equal(warnings.filter(w => /E1139|E1683/.test(w)).length, 0, warnings.join('\n'));
    } finally { console.warn = warn; }
});
