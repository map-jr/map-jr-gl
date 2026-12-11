// line-trim-offset reads the place along the whole line, which a GeoJSON source gives with `lineMetrics: true`, as for
// line-gradient. The development build of the main API warns once for each layer whose source does not give it (#4103).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, unknownProperties, type Checked} from '../../src/page/mistakes.ts';

test('line-trim-offset: a source without lineMetrics and a trim of each feature warn once for each layer, and the properties are known', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const line = (id: string, source: string, paint: object = {'line-trim-offset': [0, 0.5]}) => ({id, type: 'line', source, paint});
        const sources = {
            metrics: {type: 'geojson', data: {}, lineMetrics: true},
            plain: {type: 'geojson', data: {}},
            tiles: {type: 'vector', url: 'https://example.com/tiles.json'},
        };
        const layers = [line('ok', 'metrics'), line('no-metrics', 'plain'), line('vector', 'tiles', {'line-trim-offset': [0, 1], 'line-trim-color': '#f00'}), line('untrimmed', 'plain', {'line-color': '#f00'}), line('each', 'metrics', {'line-trim-offset': [0, 0.5], 'line-trim-color': ['get', 'c']})];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {layers, sources});
        check(c, 4, {layers, sources});
        const told = warnings.filter(w => / E1?4103 /.test(w));
        assert.equal(told.length, 2, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] .*"no-metrics": "line-trim-offset" needs .*"lineMetrics: true".*The source "plain" does not set it/);
        assert.match(told[1], /"vector": .*The source "tiles" is not GeoJSON/);
        const feature = warnings.filter(w => w.includes('E24103'));
        assert.equal(feature.length, 1, feature.join('\n'));
        assert.match(feature[0], /"each": "line-trim-color" reads the feature/);
        const unknown: string[] = [];
        unknownProperties(layers, (_l, _g, k) => unknown.push(k));
        assert.deepEqual(unknown, []);
    } finally { console.warn = warn; }
});
