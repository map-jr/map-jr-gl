// The checks of the development build after a change of layers read no data of the GeoJSON sources: a copy of the data of
// 100,000 points took more than 100 ms for each change (#5382).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).__DEV__ = true; (globalThis as any).__VERSION__ = 'test';
const {check} = await import('../../src/page/mistakes.ts');
type Checked = import('../../src/page/mistakes.ts').Checked;

test('the checks of the layers and the sources read no data of a GeoJSON source', () => {
    const fail = () => { throw new Error('the data was read'); };
    const data = new Proxy({}, {get: fail, has: fail, ownKeys: fail, getOwnPropertyDescriptor: fail});
    const layers = [{id: 'a', type: 'circle', source: 's', paint: {'circle-radius': 3, 'circle-radious': 3}}], sources = {s: {type: 'geojson', data}};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const map = {
            getStyle: fail, styleNow: () => ({sources, layers}),
            getLayer: (id: string) => layers.find(l => l.id === id), getSource: (id: string) => sources[id as 's'],
        };
        const spec = {style: 'x', layers, sources, images: {}}, c = {map, warned: new Set<string>(), name: 'createMap()', spec: () => spec, ready: () => true} as unknown as Checked;
        check(c, 1);
        check(c, 2, {...spec, images: {dot: '<svg/>'}}, spec);
        check(c, 4, {sources, layers: []}, {sources, layers});
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /E1139 the circle layer "a", paint property "circle-radious"/);
    } finally { console.warn = warn; }
});

// `plugin()` of the production compat entry gives the description a map without `styleNow` (review of #5437).
test('the checks of the layers and the images work with a map that has no styleNow', () => {
    const layers = [{id: 'a', type: 'circle', source: 's', paint: {'circle-radious': 3}}], sources = {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const map = {getStyle: () => ({version: 8, sources, layers}), getLayer: (id: string) => layers.find(l => l.id === id), getSource: (id: string) => sources[id as 's']};
        const spec = {style: 'x', layers, sources, images: {}}, c = {map, warned: new Set<string>(), name: 'createMap()', spec: () => spec, ready: () => true} as unknown as Checked;
        check(c, 1);
        check(c, 2, {...spec, images: {dot: '<svg/>'}}, spec);
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /E1139 the circle layer "a", paint property "circle-radious"/);
    } finally { console.warn = warn; }
});
