// The operators of expressions that few styles use are not in the worker file: their code is in src/style/within.ts,
// which loads when a style uses one (#4430).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileExpr, compileProp, geo, loadMore, usesMore, STYLE_OPEN, STYLE_CLOSE} from '../../src/style/expr.ts';
import * as moreExpressions from '../../src/style/within.ts';

/** Runs `run` with or without the code of the operators, and puts back what was there. */
const withCode = <T>(code: typeof geo.code, run: () => T): T => { const was = geo.code; geo.code = code; try { return run(); } finally { geo.code = was; } };
const value = (e: unknown[]) => compileExpr(e, {dd: false, zoom: false})({zoom: 0, f: {type: 1, properties: {name: 'Zürich', list: ['a', 'b']}} as any});

test('each of the nine operators gives its value through the code that loads on demand (#4430)', () => {
    withCode(moreExpressions, () => {
        assert.equal(value(['index-of', 'r', ['get', 'name']]), 2);
        assert.equal(value(['slice', ['get', 'name'], 0, 3]), 'Zür');
        assert.deepEqual(value(['slice', ['get', 'list'], 1]), ['b']);
        assert.deepEqual(value(['split', 'a,b', ',']), ['a', 'b']);
        assert.equal(value(['join', ['get', 'list'], '-']), 'a-b');
        assert.deepEqual(value(['array', 'string', 2, ['get', 'list']]), ['a', 'b']);
        assert.equal(value(['array', 'number', ['get', 'list']]), null);
        assert.deepEqual(value(['to-rgba', '#ff0000']), [255, 0, 0, 1]);
        assert.equal(value(['==', 'a', 'A', ['collator', {'case-sensitive': false}]]), true);
        assert.equal(value(['==', 'a', 'A', ['collator', {'case-sensitive': true}]]), false);
        assert.equal(value(['resolved-locale', ['collator', {locale: 'en'}]]), 'en');
        assert.equal(value(['format', ['get', 'name'], {}, ' ', {}, 'b', {'font-scale': 2}]), `Zürich ${STYLE_OPEN}2||${STYLE_CLOSE}b${STYLE_OPEN}${STYLE_CLOSE}`);
    });
});

test('an expression that is compiled before the code has arrived is not folded, and gives its value once the code is there (#4430)', () => {
    geo.wanted = false;
    const early = withCode(undefined, () => compileProp(['slice', 'abcdef', 1, 3], 'string', 'none'));
    // The compiler asks for the code, and the property counts as one that depends on the zoom.
    assert.equal(geo.wanted, true);
    assert.deepEqual([early.dd, early.zoom], [false, true]);
    assert.equal(withCode(undefined, () => early.eval(0)), 'none');
    assert.equal(withCode(moreExpressions, () => early.eval(0)), 'bc');
    // With the code there, the same expression is a constant, as it was when the operator was in the worker file.
    const late = withCode(moreExpressions, () => compileProp(['slice', 'abcdef', 1, 3], 'string', 'none'));
    assert.deepEqual([late.dd, late.zoom, late.eval(0)], [false, false, 'bc']);
});

test('the arguments of such an operator set the flags as before: a property of the feature makes the value data-driven (#4430)', () => {
    const p = withCode(moreExpressions, () => compileProp(['format', ['get', 'name'], {'font-scale': ['interpolate', ['linear'], ['zoom'], 0, 1, 10, 2]}], 'string', ''));
    assert.deepEqual([p.dd, p.zoom], [true, true]);
});

test('loadMore loads the code only for a piece of a style that names one of the operators, and a failed load warns (#4430)', async () => {
    assert.equal(usesMore(['all', ['==', ['get', 'class'], 'park'], ['has', 'name']]), false);
    for (const op of ['within', 'distance', 'collator', 'resolved-locale', 'to-rgba', 'join', 'split', 'array', 'index-of', 'slice', 'format']) assert.equal(usesMore({filter: [op, 1]}), true, op);
    let loads = 0;
    const load = async () => { loads++; return moreExpressions; };
    const was = geo.code;
    try {
        geo.code = undefined;
        assert.equal(loadMore(['==', ['get', 'a'], 1], load), undefined);
        assert.equal(loads, 0);
        await loadMore(['>', ['index-of', 'x', ['get', 'a']], 0], load);
        assert.equal(loads, 1);
        assert.equal(geo.code, moreExpressions);
        // The code is there: nothing loads again.
        assert.equal(loadMore(['slice', 'abc', 1], load), undefined);
        // A failed load resolves, with one warning, and the operators give no value.
        geo.code = undefined;
        const warned: string[] = [], warn = console.warn;
        console.warn = (m: string) => { warned.push(m); };
        try { await loadMore(['slice', 'abc', 1], async () => { throw new Error('[map-jr-gl] E31846 The worker could not load the part.'); }); } finally { console.warn = warn; }
        assert.equal(warned.length, 1);
        assert.match(warned[0], /E31846/);
        assert.equal(geo.code, undefined);
        assert.equal(value(['slice', 'abc', 1]), null);
    } finally { geo.code = was; }
});

test('a GeoJSON source whose filter uses such an operator loads the code first, and a tile that is asked for at once waits for it (#4430)', async () => {
    const {TileBuilder} = await import('../../src/tiles/tiles.ts'), {setPartLoader} = await import('../../src/engine/parts.ts'), {srcPath} = await import('../../scripts/src-files.mjs');
    const asked: string[] = [], was = geo.code;
    setPartLoader(async name => { asked.push(name); await new Promise(r => setTimeout(r, 30)); return import(`../../src/${srcPath(name + '.ts')}`); });
    try {
        geo.code = undefined;
        const b = new TileBuilder(), point = (name: string, at: number[]) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: at}});
        b.setStyle([{id: 'c', type: 'circle', source: 'g'}]);
        b.setGeoJSON('g', {type: 'FeatureCollection', features: [point('Hauptbahnhof', [2, 2]), point('Rathaus', [8, 8])]}, {filter: ['>=', ['index-of', 'bahnhof', ['get', 'name']], 0]});
        const ir = await b.loadIR({id: 1, source: 'g', url: 'geojson://g/0/0/0', z: 0, overscaled: false});
        // One of the two points passes the filter. Without the code the filter gives no value, and the tile has no layer.
        assert.equal((ir.layers.c as any)?.geom.featEnds.length, 1, JSON.stringify(Object.keys(ir.layers)));
        assert.equal(asked.includes('within'), true);
        // A source without such an operator awaits nothing more: its tile finds the data as before.
        b.setGeoJSON('h', {type: 'Point', coordinates: [10, 20]});
        b.setStyle([{id: 'c', type: 'circle', source: 'g'}, {id: 'd', type: 'circle', source: 'h'}]);
        assert.ok(Object.keys((await b.loadIR({id: 2, source: 'h', url: 'geojson://h/0/0/0', z: 0, overscaled: false})).layers).length > 0);
    } finally { geo.code = was; }
});

test('a style whose layer uses such an operator loads the code, and its tiles wait for it (#4430)', async () => {
    const {TileBuilder} = await import('../../src/tiles/tiles.ts'), {setPartLoader} = await import('../../src/engine/parts.ts'), {srcPath} = await import('../../scripts/src-files.mjs');
    const was = geo.code;
    setPartLoader(async name => { await new Promise(r => setTimeout(r, 30)); return import(`../../src/${srcPath(name + '.ts')}`); });
    try {
        geo.code = undefined;
        const b = new TileBuilder(), point = (name: string, at: number[]) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: at}});
        // The layer keeps the features whose name starts with "H": one of the two.
        b.setStyle([{id: 'c', type: 'circle', source: 'g', filter: ['==', ['slice', ['get', 'name'], 0, 1], 'H']}]);
        b.setGeoJSON('g', {type: 'FeatureCollection', features: [point('Hauptbahnhof', [2, 2]), point('Rathaus', [8, 8])]});
        const ir = await b.loadIR({id: 1, source: 'g', url: 'geojson://g/0/0/0', z: 0, overscaled: false});
        assert.equal((ir.layers.c as any)?.geom.featEnds.length, 1, JSON.stringify(Object.keys(ir.layers)));
        // (The part can be loaded already, by a test before this one: what counts is that the builder took its code.)
        assert.equal(geo.code !== undefined, true);
        // A style without such an operator takes no code.
        geo.code = undefined;
        b.setStyle([{id: 'c', type: 'circle', source: 'g', filter: ['==', ['get', 'name'], 'Rathaus']}]);
        assert.equal((await b.loadIR({id: 2, source: 'g', url: 'geojson://g/0/0/0', z: 0, overscaled: false})).layers.c !== undefined, true);
        assert.equal(geo.code, undefined);
    } finally { geo.code = was; }
});

test('odd arguments give what they gave when the operators were in the worker file (#4430)', () => {
    withCode(moreExpressions, () => {
        // An argument that is missing gives no value, and does not throw.
        assert.equal(value(['index-of', 'b']), -1);
        assert.deepEqual(value(['split']), []);
        assert.equal(value(['join']), null);
        assert.equal(value(['to-rgba']), null);
        assert.equal(value(['resolved-locale']), null);
        assert.equal(value(['array']), null);
        // `slice` without its arguments is an error of its expression, as it was.
        assert.throws(() => value(['slice']), /is not a function/);
        // The type and the length of `array` are not expressions: a `get` in their place does not make the value data-driven.
        const typed = compileProp(['array', 'string', ['get', 'list'], ['literal', ['a']]], 'raw', null);
        assert.deepEqual([typed.dd, typed.zoom], [false, false]);
        // An option that the operator does not read is not compiled, so it warns about nothing.
        const warned: string[] = [], warn = console.warn;
        console.warn = (m: string) => { warned.push(m); };
        try { assert.equal(value(['format', ['get', 'name'], {'font-scale': 1, bogus: ['no-such-operator-4430']}]), `${STYLE_OPEN}1||${STYLE_CLOSE}Zürich${STYLE_OPEN}${STYLE_CLOSE}`); } finally { console.warn = warn; }
        assert.deepEqual(warned, []);
    });
});

test('compat: a query made at once on a source whose filter uses such an operator finds its features once the code has arrived (#4430)', async () => {
    const {queryGeoJSON} = await import('../../src/compat/sync-query.ts'), {EngineTransform} = await import('../../src/geo/engine-transform.ts');
    const tr = new EngineTransform();
    tr.width = 800; tr.height = 600; tr.set([0, 0], 3, 0, 0);
    const point = (name: string) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}});
    const data = {type: 'FeatureCollection', features: [point('Hauptbahnhof'), point('Rathaus')]}, filter = ['>=', ['index-of', 'bahnhof', ['get', 'name']], 0];
    const [x, y] = tr.project(0, 0), query = () => queryGeoJSON('s', {data, filter}, tr, [x - 2, y - 2, x + 2, y + 2], [{layer: 'l', radius: 5}]).length;
    const was = geo.code;
    try {
        geo.code = undefined;
        // Before the code is there the filter of the source decides nothing, and the query starts to load the code.
        assert.equal(query(), 0);
        for (let i = 0; i < 100 && !geo.code; i++) await new Promise(r => setTimeout(r, 10));
        assert.equal(geo.code !== undefined, true);
        // The source is prepared again: the first result is not kept.
        assert.equal(query(), 1);
        assert.equal(query(), 1);
    } finally { geo.code = was; }
});

test('a setGeoJSON that waited for the code does not replace the data of a later call for the same source (#4430)', async () => {
    const {TileBuilder} = await import('../../src/tiles/tiles.ts'), {setPartLoader} = await import('../../src/engine/parts.ts'), {srcPath} = await import('../../scripts/src-files.mjs');
    setPartLoader(async name => { await new Promise(r => setTimeout(r, name === 'within' ? 60 : 5)); return import(`../../src/${srcPath(name + '.ts')}`); });
    const was = geo.code;
    try {
        const b = new TileBuilder(), points = (n: number) => ({type: 'FeatureCollection', features: Array.from({length: n}, (_, i) => ({type: 'Feature', properties: {name: 'p' + i}, geometry: {type: 'Point', coordinates: [i, i]}}))});
        b.setStyle([{id: 'c', type: 'circle', source: 'g'}]);
        await b.setGeoJSON('g', points(1));
        geo.code = undefined;
        // The first call waits for the code of its filter; the second, without such a filter, sets three points at once.
        const first = b.setGeoJSON('g', points(2), {filter: ['>=', ['index-of', 'p', ['get', 'name']], 0]}), second = b.setGeoJSON('g', points(3));
        await Promise.all([first, second]);
        const ir = await b.loadIR({id: 1, source: 'g', url: 'geojson://g/0/0/0', z: 0, overscaled: false});
        assert.equal((ir.layers.c as any)?.geom.featEnds.length, 3);
    } finally { geo.code = was; }
});
