// `text-field` keeps the empty lines at its start and at its end, as MapLibre GL JS does, which trims each line and not
// the text (#6053).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EM} = await import('../../src/labels/text.ts');

const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}} as any), 0, 0, 0);
const label = (field: unknown, layout: object = {}) => buildTile(data, 0, [compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': field, ...layout}} as any)!], false).labels.t?.[0];
const rows = (field: string) => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    atlas.glyph = () => ({x: 0, y: 0, w: 10, h: 10, left: 0, top: 0, advance: EM});
    return atlas.shape(field, '400\u0000Noto Sans', 1000, 0, 1.2, 24).lines.map((l: any) => l.chars.join(''));
};

test('the empty lines at the start and at the end of a text stay, and the whitespace around it goes (#6053)', () => {
    for (const [field, lines] of [
        ['  A \t', ['A']], ['\nA', ['', 'A']], [' \t\n\nA', ['', '', 'A']], ['\r\n\r\nA\r\n', ['', '', 'A']], ['A\n', ['A']], ['A\n ', ['A', '']],
        ['A\n\n', ['A', '']], ['A\n\n\n', ['A', '', '']], ['A\n\n ', ['A', '', '']], ['A\n \t\nB', ['A', '', 'B']], [' A \n\t B ', ['A', 'B']],
    ] as const) assert.deepEqual(rows(label(field).text), lines, JSON.stringify(field));
    assert.equal(label('\n\nA').text, '\n\nA');
    assert.equal(label('A\n').text, 'A');
    for (const field of ['  \t ', '\n\n\n', ' \r\n ']) assert.equal(label(field), undefined, JSON.stringify(field));
});

test('a line break at the end of a section of format adds no line (#6053)', () => {
    assert.deepEqual(rows(label(['format', 'A\n', {'font-scale': 0.8}]).text).length, 1);
});

test('text that follows its line has no empty lines at its start and at its end', () => {
    assert.equal(label('\n\nA\n\n', {'symbol-placement': 'line-center'}), undefined, 'a point has no line');
    const line = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-90, 0], [90, 0]]}} as any), 0, 0, 0);
    const layer = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': '\n\nA\n\n', 'symbol-placement': 'line-center'}} as any)!;
    assert.equal(buildTile(line, 0, [layer], false).labels.t[0].text, 'A');
});

test('the name of an image loses the whitespace around it', () => {
    assert.equal(label('A', {'icon-image': '\n pin \n\n'}).icon!.name, 'pin');
});
