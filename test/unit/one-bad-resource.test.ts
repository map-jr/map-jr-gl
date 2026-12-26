// Unit test for #4070: one bad layer, source, sprite entry, font face or feature value is left out, and the rest of the style and the tile is used.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveStyle, fontFaces} from '../../src/style/resolve.ts';
import {loadSprite} from '../../src/style/engine-style.ts';
import {compileLayer} from '../../src/style/style.ts';
import {compileExpr} from '../../src/style/expr.ts';

const quiet = <T>(f: () => T): [T, string[]] => {
    const said: string[] = [], warn = console.warn;
    console.warn = (m: string) => { said.push(m); };
    try { return [f(), said]; } finally { console.warn = warn; }
};
const answer = (body: unknown) => (() => Promise.resolve(new Response(JSON.stringify(body)))) as typeof fetch;

test('M4: a layer with a malformed expression is left out with a warning that names it, and the other layers compile', () => {
    const [bad, said] = quiet(() => compileLayer({id: 'broken', type: 'line', source: 's', paint: {'line-width': ['interpolate', null, ['zoom'], 0, 1]}} as any));
    assert.equal(bad, null);
    assert.match(said.join('\n'), /E4070 The layer "broken" is left out/);
    const [legacy] = quiet(() => compileLayer({id: 'stops', type: 'line', source: 's', paint: {'line-width': {stops: 'x'}}} as any));
    assert.equal(legacy, null);
    assert.ok(compileLayer({id: 'good', type: 'line', source: 's', paint: {'line-width': 2}} as any));
    let deep: any = 1;
    for (let i = 0; i < 10000; i++) deep = ['+', deep, 1];
    const [nested] = quiet(() => compileLayer({id: 'deep', type: 'line', source: 's', paint: {'line-width': deep}} as any));
    assert.equal(nested, null);
});

test('M5: a TileJSON or a "tiles" that is not a list of URLs leaves out only its source', async () => {
    for (const body of [{}, null, {tiles: 'x'}, {tiles: ['http://[bad']}]) {
        const failed: unknown[] = [];
        const style = await resolveStyle({version: 8, sources: {a: {type: 'vector', url: 'https://x.test/a.json'}, b: {type: 'vector', tiles: ['https://x.test/{z}/{x}/{y}.pbf']}}, layers: []}, answer(body), undefined, undefined, e => failed.push(e));
        assert.deepEqual(Object.keys(style.sources), ['b'], JSON.stringify(body));
        assert.match(String((failed[0] as Error).message), /E14070 The source "a"/);
    }
    const failed: unknown[] = [];
    const style = await resolveStyle({version: 8, sources: {a: {type: 'raster', tiles: 'x'}, b: {type: 'raster', tiles: ['https://x.test/{z}.png']}}, layers: []}, answer({}), 'https://x.test/style.json', undefined, e => failed.push(e));
    assert.deepEqual(Object.keys(style.sources), ['b']);
    assert.equal(failed.length, 1);
});

test('M5: a sprite entry or a font face that cannot be read is left out, and the others are kept', async () => {
    const [style, said] = await (async () => { const out: string[] = [], warn = console.warn; console.warn = (m: string) => { out.push(m); }; try { return [await resolveStyle({version: 8, sources: {}, layers: [], sprite: [null, {id: 'a', url: 'https://x.test/a'}]}, answer({})), out] as const; } finally { console.warn = warn; } })();
    assert.deepEqual(JSON.parse(style.sprite!), [{id: 'a', url: 'https://x.test/a'}]);
    assert.match(said.join('\n'), /E34070/);
    const [fonts, warned] = quiet(() => fontFaces({'A Regular': [{url: 'http://[bad'}, {url: 'a.woff2', 'unicode-range': 'x' as any}, {url: 'b.woff2'}]}, 'https://x.test/style.json'));
    assert.deepEqual(fonts.map(f => f.src), ['https://x.test/b.woff2']);
    assert.equal(warned.length, 2);
});

test('L7: a sprite entry that is null is left out, and the other icons are used', async () => {
    const sprite = await loadSprite('https://x.test/sprite', false, answer({bad: null, good: {x: 0, y: 0, width: 4, height: 2, pixelRatio: 1}}));
    assert.deepEqual(Object.keys(sprite.icons), ['good']);
    assert.equal(sprite.width, 4);
});

test('L6: join, index-of and slice give no value for a property of the wrong type instead of throwing', () => {
    const c = {properties: {n: 5, o: {a: 1}}} as any;
    const run = (e: unknown) => compileExpr(e, {} as any)(c);
    assert.equal(run(['join', ['get', 'n'], ',']), null);
    assert.equal(run(['index-of', 'a', ['get', 'n']]), -1);
    assert.equal(run(['index-of', 'a', ['get', 'o']]), -1);
    assert.equal(run(['slice', ['get', 'n'], 0]), null);
    assert.equal(run(['slice', ['get', 'o'], 0]), null);
    assert.equal(run(['join', ['literal', ['a', 'b']], ',']), 'a,b');
});
