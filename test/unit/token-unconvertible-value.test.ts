// A property of a GeoJSON feature that cannot become text (an object whose own "toString" and "valueOf" are not
// functions) and that the text or the image of a symbol layer reads gives that feature no text or image from it, with a
// warning. It made the build of the tile throw, so that the whole source failed (E2106), in the map and in the server
// render (#4272).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {renderToSVG} from '../../src/server.ts';
import './fixtures/more-expressions.ts';

const bad = JSON.parse('{"toString": 1, "valueOf": 1}');
const collection = {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {o: bad}, geometry: {type: 'Point', coordinates: [0, 0]}},
    {type: 'Feature', properties: {o: 'ok'}, geometry: {type: 'Point', coordinates: [20, 0]}},
]};

/** Runs `run` with the warnings of the console collected. */
async function warnings<T>(run: () => T | Promise<T>): Promise<[T, string[]]> {
    const warn = console.warn, seen: string[] = [];
    console.warn = (...a: unknown[]) => { seen.push(a.join(' ')); };
    try { return [await run(), seen]; } finally { console.warn = warn; }
}

test('a token or a "get" of text-field or icon-image that reads a value that cannot become text gives that feature none, and the tile is built (#4272)', async () => {
    const data = sliceGeoJSON(prepareGeoJSON(collection as any), 0, 0, 0);
    // (Each case has a layer of its own, because a warning is shown once.)
    for (const [i, layout] of [{'text-field': '{o}'}, {'text-field': 'x {o} y'}, {'text-field': ['get', 'o']}, {'text-field': 'A', 'icon-image': '{o}'}, {'text-field': 'A', 'icon-image': ['get', 'o']}].entries()) {
        const id = `s${i}`, [ir, seen] = await warnings(() => buildTile(data, 0, [compileLayer({id, type: 'symbol', source: 'g', layout})!], false));
        const labels = (ir.labels[id] ?? []).map(l => [l.text, l.icon?.name ?? '']);
        // (A "get" gives the JSON of the value, as MapLibre GL JS does, so it needs no warning: #4288.)
        const json = layout['text-field'] instanceof Array;
        const want = 'icon-image' in layout ? [['A', ''], ['A', 'ok']] : layout['text-field'] === 'x {o} y' ? [['x  y', ''], ['x ok y', '']] : json ? [['ok', ''], ['{"toString":1,"valueOf":1}', '']] : [['ok', '']];
        assert.deepEqual(labels.sort(), want, JSON.stringify(layout));
        if (!json) assert.ok(seen.some(m => m.includes(`E4272 layer "${id}"`)), `${JSON.stringify(layout)}: a warning E4272: ${seen.join(' | ')}`);
    }
});

test('"concat", "format", "upcase" and "downcase" give no text for such a value, and the tile is built (#4272)', async () => {
    const data = sliceGeoJSON(prepareGeoJSON(collection as any), 0, 0, 0);
    const cases: [unknown, string, string[]][] = [
        [['concat', ['get', 'o'], '!'], '"concat"', ['ok!', '{"toString":1,"valueOf":1}!']],
        [['format', ['get', 'o'], {}], '"format"', ['ok', '{"toString":1,"valueOf":1}']],
        [['format', ['get', 'o'], {'font-scale': 2}], '"format"', ['ok', '{"toString":1,"valueOf":1}']],
        [['upcase', ['get', 'o']], '"upcase"', ['OK']],
        [['downcase', ['get', 'o']], '"downcase"', ['ok']],
    ];
    for (const [i, [field, op, want]] of cases.entries()) {
        const id = `e${i}`, [ir, seen] = await warnings(() => buildTile(data, 0, [compileLayer({id, type: 'symbol', source: 'g', layout: {'text-field': field}})!], false));
        // (The text of a section with options has style markers around it: only the plain text is compared.)
        const texts = (ir.labels[id] ?? []).map(l => l.text.replace(/[^]*/g, '')).sort();
        assert.deepEqual(texts, want, JSON.stringify(field));
        // ("concat" and "format" give the JSON of the value and no warning: #4288.)
        if (i >= 3) assert.ok(seen.some(m => m.includes(`E4295 ${op}`)), `${JSON.stringify(field)}: a warning: ${seen.join(' | ')}`);
    }
});

test('the server render draws a source with such a value, and the label of the other feature (#4272)', async () => {
    const style = {version: 8, sources: {g: {type: 'geojson', data: collection}}, layers: [
        {id: 'dots', type: 'circle', source: 'g', paint: {'circle-radius': 4}},
        {id: 'server', type: 'symbol', source: 'g', layout: {'text-field': '{o}', 'text-allow-overlap': true}},
    ]};
    const [{svg}, seen] = await warnings(() => renderToSVG({style: style as any, center: [10, 0], zoom: 2, width: 400, height: 200}));
    assert.equal(svg.match(/<circle\b/g)?.length, 2, 'both circles are drawn');
    assert.match(svg, />ok</, 'the label "ok" is drawn');
    assert.ok(seen.some(m => m.includes('E4272 layer "server"')), `a warning E4272: ${seen.join(' | ')}`);
    assert.ok(!seen.some(m => m.includes('E2106')), `no failure of the source: ${seen.join(' | ')}`);
});

test('an object or an array that "get", "concat" or "format" gives is its JSON, and a token of it is "[object Object]" (#4288)', async () => {
    const features = [{o: {a: 1}, arr: [1, 2], s: 'x'}].map(properties => ({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [0, 0]}}));
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), 0, 0, 0);
    const cases: [unknown, string][] = [
        [['get', 'o'], '{"a":1}'],
        [['get', 'arr'], '[1,2]'],
        [['concat', ['get', 'o'], '!'], '{"a":1}!'],
        [['concat', 'a', ['get', 'arr']], 'a[1,2]'],
        [['format', ['get', 'o'], {}], '{"a":1}'],
        [['format', ['get', 'arr'], {'font-scale': 2}], '[1,2]'],
        ['{o}', '[object Object]'],
        ['{arr}', '1,2'],
    ];
    for (const [i, [field, want]] of cases.entries()) {
        const id = `j${i}`, ir = await buildTile(data, 0, [compileLayer({id, type: 'symbol', source: 'g', layout: {'text-field': field}})!], false);
        assert.deepEqual((ir.labels[id] ?? []).map(l => l.text.replace(/\uE002[^\uE003]*\uE003/g, '')), [want], JSON.stringify(field));
    }
});

test('"upcase" and "downcase" of an object or an array give no text, and a string and a number still change case (#4295)', async () => {
    const features = [{o: {a: 1}, arr: [1, 2], s: 'xY', n: 12}].map(properties => ({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [0, 0]}}));
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), 0, 0, 0);
    const cases: [unknown, string[]][] = [
        [['upcase', ['get', 'o']], []],
        [['downcase', ['get', 'o']], []],
        [['upcase', ['get', 'arr']], []],
        [['downcase', ['get', 'arr']], []],
        [['upcase', ['get', 's']], ['XY']],
        [['downcase', ['get', 's']], ['xy']],
        [['upcase', ['get', 'n']], ['12']],
    ];
    // (The warning E4295 is shown once, and the test above checks it.)
    for (const [i, [field, want]] of cases.entries()) {
        const id = `u${i}`, ir = await buildTile(data, 0, [compileLayer({id, type: 'symbol', source: 'g', layout: {'text-field': field}})!], false);
        assert.deepEqual((ir.labels[id] ?? []).map(l => l.text), want, JSON.stringify(field));
    }
});
