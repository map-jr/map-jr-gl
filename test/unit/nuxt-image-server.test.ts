// The bounds of the registry of <MapJrImage> in its Nitro plugin (src/nuxt-image-server.ts, #4071), with fake modules of Nitro and of the
// server renderer. Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

const fakes: Record<string, string> = {
    '#imports': `const g = globalThis.__nitro; export const useStorage = () => g.storage, appendResponseHeader = () => {}, getRequestHeader = () => undefined,
        setResponseHeader = () => {}, createError = e => Object.assign(new Error(e.statusMessage), e);`,
    '@map-jr/map-jr-gl/server': `const g = globalThis.__nitro; export const firstViewOptions = d => ({...d});
        export const renderToSVG = async () => g.render('svg'), renderToImage = async o => { g.options = o; return g.render('image'); };`,
    '#map-jr-gl/image-rasteriser': `export const getRasteriser = async () => ({registerFont: async () => {}});`,
    '#map-jr-gl/image-fonts': `export const fonts = [];`,
};
register('data:text/javascript,' + encodeURIComponent(`const fakes = ${JSON.stringify(fakes)};
    export async function resolve(s, c, next) { return s in fakes ? {url: 'data:text/javascript,' + encodeURIComponent(fakes[s]), shortCircuit: true} : next(s, c); }`));

const items = new Map<string, unknown>();
let running = 0, most = 0, renders = 0;
(globalThis as any).__nitro = {
    storage: {
        getItem: async (k: string) => items.has(k) ? structuredClone(items.get(k)) : null, setItem: async (k: string, v: unknown) => { items.set(k, structuredClone(v)); },
        getItemRaw: async (k: string) => items.get(k) ?? null, setItemRaw: async (k: string, v: unknown) => { items.set(k, v); }, removeItem: async (k: string) => { items.delete(k); },
    },
    render: async (kind: string) => {
        renders++; most = Math.max(most, ++running);
        await new Promise(r => setTimeout(r, 1));
        running--;
        return kind === 'svg' ? {attribution: ['© A']} : {image: new Uint8Array([1, 2, 3]), attribution: ['© A']};
    },
};
const plugin = (await import('../../src/nuxt-image-server.ts')).default;
const {imageKey, imagePath} = await import('../../src/nuxt-image-key.ts');
const hooks: Function[] = [];
plugin({hooks: {hook: (_: string, fn: Function) => hooks.push(fn)}});
const request = (path = '/') => { const event: any = {path, context: {}}; hooks[0](event); return event.context.mapJrImage; };
const entry = (zoom: number, more = {}) => ({description: {style: 's', initialView: {center: [0, 0], zoom}}, width: 10, height: 10, format: 'jpeg' as const, quality: 75, pixelRatios: [1], ...more});
const warns = () => { const seen: string[] = [], warn = console.warn; console.warn = (m: string) => seen.push(m); return {seen, done: () => { console.warn = warn; }}; };

test('the sky, the light and the projection of an entry reach renderToImage (#4157)', async () => {
    items.clear();
    const description = {style: 's', initialView: {center: [0, 0], zoom: 1}, sky: {'sky-color': '#123456'}, light: {anchor: 'map'}, projection: {type: 'globe'}};
    const {key} = await request().register(entry(1, {description}));
    await request(`/_map-jr/${key}.jpg`).serve();
    const o = (globalThis as any).__nitro.options;
    assert.deepEqual([o.sky, o.light, o.projection], [description.sky, description.light, description.projection]);
});

test('an entry that refers to itself is registered, and the storage gets it as JSON (#5642)', async () => {
    items.clear();
    const metadata: Record<string, unknown> = {n: 1};
    metadata.self = metadata;
    const e = entry(1, {description: {style: 's', layers: [{id: 'a', metadata}, {id: 'b', metadata: {list: [metadata, metadata]}}]}});
    const {key} = await request().register(e);
    assert.equal(key, await imageKey(e));
    assert.equal(JSON.stringify((items.get(key) as any).description.layers), '[{"id":"a","metadata":{"n":1}},{"id":"b","metadata":{"list":[{"n":1},{"n":1}]}}]');
    // (A second server render finds the entry that it registered, and keeps its images.)
    await request(`/_map-jr/${key}.jpg`).serve();
    await request().register(e);
    assert.ok(items.has(`${key}:1`));
});

test('the credit SVG of the route .json and of a server render waits in the queue of the images (#4071 L12)', async () => {
    items.clear(); most = 0;
    const keys = await Promise.all(Array.from({length: 8}, async (_, i) => (await request().register(entry(100 + i))).key));
    for (const k of keys) { const e = items.get(k) as any; delete e.credits; }
    const answers = await Promise.all(keys.map(k => request(`/_map-jr/${k}.json`).serve()));
    assert.deepEqual(answers[0], {attribution: ['© A']});
    assert.equal(most, 1);
});

test('an entry of another description under the same hash is replaced with its images, not kept (#4071 L14)', async () => {
    items.clear();
    const e = entry(3), key = await imageKey(e);
    // (Another entry that the registry has under the hash of `e`, as a collision of the hash would give.)
    items.set(key, {...entry(4), pixelRatios: [1], credits: ['© B']});
    items.set(`${key}:1`, new Uint8Array([9]));
    assert.deepEqual(await request().register(e), {key, credits: ['© A']});
    assert.deepEqual((items.get(key) as any).description, e.description);
    assert.equal(items.has(`${key}:1`), false);
    assert.equal(imagePath(key, 'jpeg', 1), `/_map-jr/${key}.jpg`);
});

test('a request registers an entry only under the key that the server computes, so it cannot replace the entry of another page (#4082)', async () => {
    items.clear();
    const page = entry(6), visitor = entry(7), {key} = await request().register(page);
    assert.match(key, /^[0-9a-f]{32}$/);
    // (A page whose props depend on the request registers the visitor's entry, with the key of the page's entry forced on it, as a
    // collision of the hash would give. Before #4082 the component passed the key, and the visitor's entry replaced the page's.)
    await (request().register as Function)(key, visitor).catch(() => {});
    assert.notEqual((await request().register(visitor)).key, key);
    assert.deepEqual((items.get(key) as any).description, page.description);
    assert.deepEqual(await request(`/_map-jr/${key}.json`).serve(), {attribution: ['© A']});
});

test('the registry takes no entry above the bounds, and the route answers 404 for it (#4071 L13)', async () => {
    items.clear();
    const w = warns();
    try {
        const big = entry(1, {description: {style: 'x'.repeat(100_001)}}), ratios = entry(2, {pixelRatios: [1, 2, 3, 4, 5]});
        assert.deepEqual((await request().register(big)).credits, []);
        assert.deepEqual((await request().register(ratios)).credits, []);
        assert.equal(items.size, 0);
        await assert.rejects(request(`/_map-jr/${await imageKey(ratios)}.json`).serve(), {statusCode: 404});
        for (let i = 0; i < 1000; i++) { const e = entry(1000 + i); await request().register(e); }
        const kept = entry(1000), over = entry(5000);
        assert.deepEqual((await request().register(kept)).credits, ['© A']);
        assert.deepEqual((await request().register(over)).credits, []);
        assert.equal(await items.get(await imageKey(over)), undefined);
        assert.equal(w.seen.length, 1);
        assert.match(w.seen[0], /^\[map-jr-gl\] E4071 <MapJrImage>: /);
    } finally { w.done(); }
});

test('a null terrain or transition has another key than none (#4266)', async () => {
    const e = (description: Record<string, unknown>) => imageKey(entry(1, {description: {style: 's', initialView: {center: [0, 0], zoom: 1}, ...description}}));
    const none = await e({});
    for (const k of ['terrain', 'transition']) assert.notEqual(await e({[k]: null}), none, k);
    assert.equal(await e({name: null}), none);
});
