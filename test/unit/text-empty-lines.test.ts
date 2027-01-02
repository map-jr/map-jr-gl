// `text-field` keeps the empty lines at its start and at its end, as MapLibre GL JS does, which trims each line and not
// the text (#6053).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EM, EstimateShaper} = await import('../../src/labels/text.ts');
const {EngineTransform: Transform} = await import('../../src/geo/engine-transform.ts'), {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');
const globe = await import('../../src/geo/globe.ts'), {of} = await import('../../src/geo/reproject.ts');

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

const lineLabel = (coordinates: number[][], field: unknown, layout: object = {}) => {
    const layer = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': field, 'symbol-placement': 'line-center', 'text-size': 20, ...layout}} as any)!;
    return {layer, labels: buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), 0, 0, 0), 0, [layer], false).labels};
};

// (A row is 24 px tall: 20 px times the line height of 1.2.)
test('text that follows its line keeps its empty lines, which move its glyphs across the line, also in a column (#6064)', () => {
    const at = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};
    const place = (coordinates: number[][], field: unknown, projection = 'mercator', pitch = 0, layout = {}) => {
        const {layer, labels} = lineLabel(coordinates, field, layout), tr = new Transform();
        tr.width = 800; tr.height = 600;
        if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as any; tr.globeStops = [0, 1]; }
        tr.set([0, 0], 2, 0, pitch);
        return placeLabels(tr, renderItems(tr, [at], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => undefined)[0];
    };
    // (A line to the right and one that goes down 80 degrees, with the step of one pixel across it. The characters of Chinese stand upright in a column there.)
    const right = [[-60, 0], [60, 0]], a = 80 * Math.PI / 180, r = 40 * Math.PI / 180;
    const steep = [1, -1].map(d => [Math.cos(a) * r * d * -180 / Math.PI, Math.atan(Math.sinh(Math.sin(a) * r * d)) * 180 / Math.PI]);
    for (const [line, across] of [[right, [0, 1]], [steep, [-Math.sin(a), Math.cos(a)]]] as const) for (const text of ['HHH', 'H', '東京都', 'A東']) for (const anchor of ['center', 'bottom']) {
        for (const [field, rows] of [['\n\nT', 1], ['T\n\n', -0.5], ['T\n\n\n', -1], [' \n T \n \t', 0], [['format', '\n', {'font-scale': 0.8}, 'T', {}], 0.5], [['format', 'T\n', {}, '\n\n', {'font-scale': 0.8}], -1]] as const) {
            const put = JSON.parse(JSON.stringify(field).replace('T', text)), layout = {'text-anchor': anchor}, p = place(line, put, 'mercator', 0, layout), q = place(line, text, 'mercator', 0, layout), what = `${JSON.stringify(put)}, ${anchor}, ${across}`;
            // (`text-anchor` bottom puts the bottom of the last empty line on the line.)
            const count = {'1': 2, '-0.5': 1, '-1': 2, '0': 2, '0.5': 1}[rows]!, d = (anchor === 'center' ? rows : rows - count / 2) * 24;
            assert.equal(p.curve!.length, text.length * 3, what);
            // (The anchor is at a whole unit of the tile, which bends the line by 0.05 degrees. Text with sections puts its rows 2.6 units lower: see `shape` in text.ts.)
            const near = typeof field === 'string' ? 0.1 : 2.3;
            p.curve!.forEach((v, i) => assert.ok(Math.abs(v - q.curve![i] - (i % 3 === 2 ? 0 : across[i % 3] * d)) < near, `${what}: ${p.curve} and ${q.curve}`));
            // (The circles stay around the line, and have the height of the whole text.)
            const middle = (boxes: readonly number[][], k: number) => (Math.min(...boxes.map(b => b[k])) + Math.max(...boxes.map(b => b[k + 2]))) / 2;
            for (const k of [0, 1]) assert.ok(Math.abs(middle(p.boxes as any, k) - middle(q.boxes as any, k)) < 0.1, what);
            assert.equal((p.boxes as any)[0][4], (count + 1) * 12 + 2, what);
        }
    }
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const pitch of [0, 60]) for (const field of ['\n\nHHH', ['format', '\n', {'font-scale': 0.8}, 'HHH', {}], '\n東京都\n\n']) {
        const p = place(right, field, projection, pitch);
        assert.ok([...p.curve!, ...p.ground ?? [], ...(p.boxes as any).flat()].every(Number.isFinite) && p.boxes!.length, `${JSON.stringify(field)}, ${projection}, pitch ${pitch}`);
    }
});

test('100,000 spaces and line breaks around a text take linear time (#6064)', () => {
    const line = [[-90, 0], [90, 0]], time = (n: number) => { const t = performance.now(); for (const c of [' ', '\n', ' \n']) for (const field of [c.repeat(n) + 'A', 'A' + c.repeat(n), 'A' + c.repeat(n) + 'B']) lineLabel(line, field); return performance.now() - t; };
    time(1000);
    const [small, large] = [Math.min(time(10000), time(10000), time(10000)), Math.min(time(100000), time(100000))];
    assert.ok(large < Math.max(small, 2) * 50, `${small} ms and ${large} ms`);
});

test('the name of an image loses the whitespace around it', () => {
    assert.equal(label('A', {'icon-image': '\n pin \n\n'}).icon!.name, 'pin');
});
