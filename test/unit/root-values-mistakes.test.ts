// An invalid `sky`, `light`, `transition` or `terrain` of the description warns in the development build (#4159).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('sky, light, transition and terrain: an invalid value warns once for each field', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        const base = {style: {version: 8, sources: {}, layers: []}};
        check(c, 2, {...base, sky: 5, light: 'x', transition: 'x', terrain: 5});
        check(c, 2, {...base, sky: 5, light: 'x', transition: 'x', terrain: 5});
        assert.equal(warnings.length, 4, warnings.join('\n'));
        for (const [i, f] of ['sky', 'light', 'transition', 'terrain'].entries()) assert.match(warnings[i], new RegExp(`^\\[map-jr-gl\\] E3244 ${f}: .* is not an object`));
        warnings.length = 0;
        check(c, 2, {...base, sky: {'sky-color': 5, 'fog-ground-blend': 2, nope: 1}});
        check(c, 2, {...base, terrain: {source: 'dem', exaggeration: -1}, transition: {duration: 'a'}});
        assert.equal(warnings.length, 5, warnings.join('\n'));
        warnings.length = 0;
        check(c, 2, {...base, sky: {'sky-color': '#fff', 'fog-ground-blend': ['interpolate', ['linear'], ['zoom'], 0, 0, 5, 1]}, light: {anchor: 'map', position: [1, 2, 3]}, transition: {duration: 0, delay: 0}, terrain: {source: 'dem', exaggeration: 1.5}});
        check(c, 2, {...base, sky: null, terrain: null});
        assert.equal(warnings.length, 0, warnings.join('\n'));
    } finally { console.warn = warn; }
});

test('sky: space-color, star-intensity and milky-way-intensity are properties, and their values are checked (#4318)', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        const base = {style: {version: 8, sources: {}, layers: []}};
        check(c, 2, {...base, sky: {'space-color': '#010b19', 'star-intensity': 0.6, 'milky-way-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0, 5, 1]}});
        assert.equal(warnings.length, 0, warnings.join('\n'));
        check(c, 2, {...base, sky: {'star-intensity': 2}});
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /^\[map-jr-gl\] E3244 sky.*star-intensity/);
    } finally { console.warn = warn; }
});
