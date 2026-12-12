// line-dash-offset in the SVG of the server renderer (#4362): a stroke-dashoffset from 0 to the period, of the opposite
// sign, so that a value that grows moves the dashes toward the end of the line, as the map draws them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const svg = async (offset?: number, cap = 'butt') => (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 200, style: {version: 8,
    sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-90, 0], [90, 0]]}}}},
    layers: [{id: 'l', type: 'line', source: 'l', layout: {'line-cap': cap}, paint: {'line-color': '#000', 'line-width': 6, 'line-dasharray': [2, 2], ...(offset === undefined ? {} : {'line-dash-offset': offset})}}]}})).svg;

test('line-dash-offset moves the dashes of the SVG toward the end of the line, in line widths', async () => {
    // (The period is (2 + 2) × 6 = 24 px: an offset of 1 line width, 6 px toward the end, is a stroke-dashoffset of 18.)
    assert.match(await svg(1), /stroke-dasharray="12 12" stroke-dashoffset="18"/);
    assert.match(await svg(-1), /stroke-dasharray="12 12" stroke-dashoffset="6"/);
    assert.match(await svg(4), /stroke-dasharray="12 12"(?! stroke-dashoffset)/);
    assert.doesNotMatch(await svg(), /stroke-dashoffset/);
    assert.doesNotMatch(await svg(0), /stroke-dashoffset/);
});

test('line-dash-offset moves where a square cap of a dashed line ends', async () => {
    // (The end of the line is in a dash without the offset, and in a gap with half a period of offset: no extension at the end.)
    const ext = (out: string) => [...out.matchAll(/<path [^>]*stroke-width="6"(?![^>]*stroke-dasharray)[^>]*d="([^"]+)"/g)].map(m => [...m[1].matchAll(/M/g)].length)[0] ?? 0;
    assert.equal(ext(await svg(0, 'square')), 2);
    assert.equal(ext(await svg(2, 'square')), 1);
});
