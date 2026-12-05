// The server renderer moves fill, line and circle layers by `*-translate`, as the map does (#3182).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const ring = [[-40, -20], [40, -20], [40, 20], [-40, 20], [-40, -20]];
const svg = async (type: string, paint: Record<string, unknown>, bearing = 0) => (await renderToSVG({center: [0, 0], zoom: 2, bearing, width: 400, height: 300, style: {version: 8,
    sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {}, geometry: type === 'fill' ? {type: 'Polygon', coordinates: [ring]} : type === 'line' ? {type: 'LineString', coordinates: ring} : {type: 'Point', coordinates: [0, 0]}}]}}},
    layers: [{id: 'l', type, source: 's', paint: type === 'circle' ? {'circle-radius': 5, ...paint} : {[type + '-color']: '#000', ...paint}}]} as never})).svg;
/** The screen position of the first thing that the layer draws. */
const at = (out: string) => {
    const c = out.match(/<circle cx="([\d.-]+)" cy="([\d.-]+)"/);
    if (c) return [+c[1], +c[2]];
    const t = out.match(/<g transform="matrix\(([^)]+)\)" clip-path/)![1].split(' ').map(Number);
    return [t[4], t[5]];
};

for (const type of ['fill', 'line', 'circle']) {
    test(`${type}-translate moves the layer by pixels of the screen`, async () => {
        const a = at(await svg(type, {})), b = at(await svg(type, {[type + '-translate']: [30, 20]}));
        assert.ok(Math.abs(b[0] - a[0] - 30) < 0.1 && Math.abs(b[1] - a[1] - 20) < 0.1, `${a} ${b}`);
    });
    test(`${type}-translate-anchor viewport keeps the direction on the screen with a bearing`, async () => {
        const a = at(await svg(type, {}, 90)), b = at(await svg(type, {[type + '-translate']: [30, 0], [type + '-translate-anchor']: 'viewport'}, 90));
        const c = at(await svg(type, {[type + '-translate']: [30, 0]}, 90));
        assert.ok(Math.abs(b[0] - a[0] - 30) < 0.1 && Math.abs(b[1] - a[1]) < 0.1, `${a} ${b}`);
        assert.ok(Math.abs(c[0] - a[0]) < 0.1 && Math.abs(Math.abs(c[1] - a[1]) - 30) < 0.1, `${a} ${c}`);
    });
}
