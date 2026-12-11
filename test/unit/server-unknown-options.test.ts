// The render functions of the server warn once for each option that they do not know (#3303).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderToSVG, renderFirstView, renderToImage, renderElement} from '../../src/server.ts';

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
const source = readFileSync(new URL('../../src/server.ts', import.meta.url), 'utf8');

/** The members of an interface of `src/server.ts`, as written at its top level. */
function members(name: string) {
    const m = source.match(new RegExp(`export interface ${name}[^{]*\\{\\n([\\s\\S]*?)\\n\\}\\n`));
    assert.ok(m, name);
    return [...m[1].matchAll(/^    (\w+)\??:/gm)].map(x => x[1]);
}
/** The names of a list `const NAME = [...]`, with `...OTHER` resolved. */
function list(name: string): string[] {
    const m = source.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
    assert.ok(m, name);
    return [...m[1].matchAll(/'(\w+)'|\.\.\.(\w+)/g)].flatMap(x => x[1] ? [x[1]] : list(x[2]));
}
const sorted = (a: string[]) => [...new Set(a)].sort();

test('each list of known options has the members of its interface', () => {
    const base = members('RenderOptionsBase');
    assert.deepEqual(sorted(list('RENDER_OPTIONS')), sorted(base));
    assert.deepEqual(sorted(list('FIRST_VIEW_OPTIONS')), sorted([...base, ...members('FirstViewOptionsBase')]));
    assert.deepEqual(sorted(list('IMAGE_OPTIONS')), sorted([...base, ...members('ImageOptionsBase')]));
    const omitted = source.match(/export interface ElementRenderOptions extends Omit<RenderOptionsBase, ([^>]*)>/)![1].match(/'(\w+)'/g)!.map(x => x.slice(1, -1));
    assert.deepEqual(sorted(list('ELEMENT_OPTIONS')), sorted([...base.filter(k => !omitted.includes(k)), ...members('ElementRenderOptions')]));
});

async function warnings(run: () => Promise<unknown>) {
    const out: string[] = [], warn = console.warn;
    console.warn = (m: string) => { out.push(String(m)); };
    try { await run(); } finally { console.warn = warn; }
    return out.filter(m => /E1?3303/.test(m));
}
const view = {style, center: [0, 0], zoom: 1, width: 40, height: 30};
const rasteriser = {render: async () => new Uint8Array(1)} as any;
const cases: [string, (extra: object) => Promise<unknown>][] = [
    ['renderToSVG', extra => renderToSVG({...view, ...extra} as any)],
    ['renderFirstView', extra => renderFirstView({...view, ...extra} as any)],
    ['renderToImage', extra => renderToImage({...view, rasteriser, ...extra} as any).catch(() => undefined)],
    ['renderElement', extra => renderElement({style, view: {center: [0, 0], zoom: 1}} as any, {width: 40, height: 30, ...extra})],
];

for (const [name, run] of cases) {
    test(`${name}: one warning for each unknown field, and a hint for a near miss or a browser feature`, async () => {
        const w = await warnings(() => run({overlay: 1, allowHost: ['a.example'], bogusField: 1}));
        assert.equal(w.length, 3, w.join('\n'));
        assert.match(w.find(m => m.includes('"overlay"'))!, /no option "overlay".*in the browser/);
        assert.match(w.find(m => m.includes('"allowHost"'))!, /Did you mean "allowHosts"\?/);
        assert.doesNotMatch(w.find(m => m.includes('"bogusField"'))!, /Did you mean/);
        assert.deepEqual(await warnings(() => run({})), []);
    });
}

test('a documented option raises no warning', async () => {
    const some = {timeout: 1000, maxTiles: 100, allowHosts: ['a.example'], label: 'Map'};
    for (const [name, run] of cases) assert.deepEqual(await warnings(() => run(name === 'renderToImage' ? {...some, pixelRatio: 1} : some)), [], name);
    assert.deepEqual(await warnings(() => renderFirstView({...view, attribution: false, controls: [], nonce: 'n'} as any)), []);
});

test('renderToImage draws the projection of its options (#4157)', async () => {
    const svgs: string[] = [];
    const take = {render: async (svg: string) => { svgs.push(svg); return new Uint8Array(1); }} as any;
    const sky = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    const base = {style: sky, center: [0, 0], zoom: 1, width: 200, height: 200, rasteriser: take};
    const seen = await warnings(async () => {
        await renderToImage(base);
        await renderToImage({...base, projection: {type: 'globe'}});
    });
    assert.deepEqual(seen, []);
    assert.notEqual(svgs[0], svgs[1]);
});
