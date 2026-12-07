// The server render places labels with the advances of the glyph files of the style, which the map draws with (#3689).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
import {EM, EstimateShaper} from '../../src/labels/text.ts';

/** A glyph file (the protobuf of MapLibre) with a glyph of no bitmap and the advance `advance(code)` for each code of `codes`. */
function glyphFile(codes: number[], advance: (code: number) => number) {
    const out: number[] = [], varint = (to: number[], v: number) => { for (; v > 127; v = Math.floor(v / 128)) to.push(v & 127 | 128); to.push(v); };
    const field = (to: number[], tag: number, body: number[]) => { to.push(tag); varint(to, body.length); to.push(...body); };
    const stack: number[] = [];
    field(stack, 10, [...new TextEncoder().encode('Test Sans')]);
    for (const code of codes) {
        const g: number[] = [8];
        varint(g, code);
        g.push(56); varint(g, advance(code));
        field(stack, 26, g);
    }
    field(out, 10, stack);
    return new Uint8Array(out);
}

/** A style with one label at the center of a view of 400 by 200 px, from its left edge (`text-anchor` left). */
const style = (host: string, text: string) => ({
    version: 8, glyphs: `https://${host}/{fontstack}/{range}.pbf`,
    sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
    layers: [{id: 'l', type: 'symbol', source: 'p', layout: {'text-field': text, 'text-font': ['Test Sans'], 'text-size': 24, 'text-anchor': 'left', 'text-allow-overlap': true}}],
});
const view = {center: [0, 0] as [number, number], zoom: 2, width: 400, height: 200};
/** The width of the label in px: its line is centered at its middle, which is half its width right of the anchor. */
const width = (svg: string) => 2 * (Number(/<text x="([\d.]+)"/.exec(svg)?.[1]) - 200);
const estimate = (text: string) => new EstimateShaper().shape(text, '400|Test Sans|Test Sans', 100, 0).width;

test('a label takes the advances of the glyph file of its font, which differ from the estimate (#3689)', async () => {
    const text = 'Market Street', advance = (code: number) => 10 + code % 7, file = text.split('').reduce((w, c) => w + advance(c.charCodeAt(0)), 0);
    const urls: string[] = [];
    const fetch = (async (url: string) => { urls.push(url); return new Response(glyphFile([...text].map(c => c.charCodeAt(0)), advance)); }) as typeof globalThis.fetch;
    const {svg} = await renderToSVG({style: style('glyphs-a.test', text), ...view, fetch});
    assert.deepEqual(urls, ['https://glyphs-a.test/Test%20Sans/0-255.pbf']);
    assert.ok(Math.abs(file / estimate(text) - 1) > 0.1, 'the advances of the file differ from the estimate');
    assert.ok(Math.abs(width(svg) / (file * 24 / EM) - 1) <= 0.01, `the label is ${width(svg)} px wide, and the advances of the file sum to ${file} px`);
});

test('a glyph file that fails keeps the estimate, warns once for its host and does not stop the render (#3689)', async () => {
    const text = 'Market Street', warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => warned.push(m);
    try {
        for (const [i, answer] of [() => new Response('not found', {status: 404}), () => new Response(new Uint8Array([0xff, 0xff, 0xff, 0x07]))  /* no protobuf: the wire type 7 */, () => { throw new TypeError('fetch failed'); }].entries()) {
            const fetch = (async () => answer()) as typeof globalThis.fetch;
            for (let n = 0; n < 2; n++) {
                const {svg} = await renderToSVG({style: style(`glyphs-fail-${i}.test`, text), ...view, fetch});
                assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `answer ${i}: the label is ${width(svg)} px wide, the estimate is ${estimate(text)} px`);
            }
            assert.equal(warned.filter(m => m.includes(`glyphs-fail-${i}.test`)).length, 1, warned.join('\n'));
        }
        assert.ok(warned.every(m => m.startsWith('[map-jr-gl] E3689 server render: the glyph file https://glyphs-fail-')), warned.join('\n'));
    } finally { console.warn = warn; }
});

test('a host that "allowHosts" leaves out keeps the estimate and warns once, and a later render with the host reads no failure (#3689)', async () => {
    const text = 'Market Street', advance = () => 15, warned: string[] = [], warn = console.warn;
    const fetch = (async () => new Response(glyphFile([...text].map(c => c.charCodeAt(0)), advance))) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        for (let n = 0; n < 2; n++) {
            const {svg} = await renderToSVG({style: style('glyphs-hosts.test', text), ...view, fetch, allowHosts: ['other.test']});
            assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01);
        }
        assert.equal(warned.length, 1, warned.join('\n'));
        assert.match(warned[0], /^\[map-jr-gl\] E3689 .*E20025/);
        const {svg} = await renderToSVG({style: style('glyphs-hosts.test', text), ...view, fetch});
        assert.ok(Math.abs(width(svg) / (15 * text.length) - 1) <= 0.01, `${width(svg)} px`);
    } finally { console.warn = warn; }
});

test('the cache of glyph files keeps 512 files, and a render reads a file of the cache without a request (#3689)', async () => {
    // A label with a character of each of 32 ranges: 32 glyph files, the most that one render requests.
    const text = Array.from({length: 32}, (_, r) => String.fromCodePoint(r * 256 + 0x41)).join(''), urls: string[] = [];
    const fetch = (async (url: string) => {
        urls.push(url);
        const from = Number(/\/(\d+)-\d+\.pbf$/.exec(url)![1]);
        return new Response(glyphFile([from + 0x41], () => 20));
    }) as typeof globalThis.fetch;
    const render = (i: number) => renderToSVG({style: style(`glyphs-cache-${i}.test`, text), ...view, fetch});
    await render(0);
    assert.equal(urls.length, 32);
    await render(0);
    assert.equal(urls.length, 32, 'the second render of the same style requests no glyph file');
    // 15 more renders fill the cache (16 times 32 files).
    for (let i = 1; i < 16; i++) await render(i);
    urls.length = 0;
    await render(0);
    assert.equal(urls.length, 0, 'the cache keeps 512 files');
    // The files of style 0 were read last, so a 17th style puts out the files that were read least recently: those of style 1.
    await render(16);
    urls.length = 0;
    await render(0);
    assert.equal(urls.length, 0, 'the files that a render read stay');
    await render(1);
    assert.equal(urls.length, 32, 'the files that were read least recently left the cache');
});

test('renders at the same time with one "fetch" each request a glyph file, and a failure is not cached (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), warned: string[] = [], warn = console.warn;
    let calls = 0, fail = true;
    const fetch = (async () => {
        calls++;
        await new Promise(r => setTimeout(r, 20));
        return fail ? new Response('error', {status: 500}) : new Response(glyphFile(codes, () => 15));
    }) as typeof globalThis.fetch;
    const renders = () => Promise.all(Array.from({length: 10}, () => renderToSVG({style: style('glyphs-shared.test', text), ...view, fetch})));
    console.warn = (m: string) => warned.push(m);
    try {
        for (const {svg} of await renders()) assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${width(svg)} px`);
        assert.equal(calls, 10, 'one request for each render');
        assert.equal(warned.length, 1, warned.join('\n'));
        fail = false;
        for (const {svg} of await renders()) assert.ok(Math.abs(width(svg) / (15 * text.length) - 1) <= 0.01, `${width(svg)} px`);
        assert.equal(calls, 20, 'the failure was not cached');
    } finally { console.warn = warn; }
});

test('a render keeps its own "requestTimeout" and "timeout" while another render requests the same glyph file (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0));
    // The first request never gets an answer, and each later one gets it after 500 ms. An abort rejects a request.
    let calls = 0;
    const fetch = (async (_url: string, init?: RequestInit) => {
        const t = calls++ ? 500 : 0;
        await new Promise((resolve, reject) => {
            const timer = t ? setTimeout(resolve, t) : undefined;
            init?.signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')); });
        });
        return new Response(glyphFile(codes, () => 15));
    }) as typeof globalThis.fetch;
    const late = (ms: number) => new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`no result after ${ms} ms`)), ms)), warn = console.warn;
    console.warn = () => {};
    try {
        // A render with no limits of time waits for ever, and a render of the same file at the same time keeps its "requestTimeout".
        void renderToSVG({style: style('glyphs-join.test', text), ...view, fetch, timeout: 0, requestTimeout: 0});
        await new Promise(r => setTimeout(r, 20));
        const b = await Promise.race([renderToSVG({style: style('glyphs-join.test', text), ...view, fetch, requestTimeout: 100}), late(2000)]);
        assert.ok(Math.abs(width(b.svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${width(b.svg)} px`);
        // The "timeout" of one render does not fail another render that requests the same file at the same time.
        const c = renderToSVG({style: style('glyphs-join-2.test', text), ...view, fetch, timeout: 200});
        const d = await Promise.race([renderToSVG({style: style('glyphs-join-2.test', text), ...view, fetch}), late(3000)]);
        await c.catch(() => {});
        assert.ok(Math.abs(width(d.svg) / (15 * text.length) - 1) <= 0.01, `${width(d.svg)} px`);
    } finally { console.warn = warn; }
});

test('a render that needs more than 32 glyph files requests 32 and warns once (#3689)', async () => {
    const text = Array.from({length: 40}, (_, r) => String.fromCodePoint(r * 256 + 0x41)).join(''), urls: string[] = [], warned: string[] = [], warn = console.warn;
    const fetch = (async (url: string) => { urls.push(url); return new Response(glyphFile([Number(/\/(\d+)-/.exec(url)![1]) + 0x41], () => 20)); }) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        await renderToSVG({style: style('glyphs-limit.test', text), ...view, fetch});
        assert.equal(urls.length, 32);
        assert.equal(warned.length, 1, warned.join('\n'));
        assert.match(warned[0], /^\[map-jr-gl\] E3689 .*glyphs-limit\.test.*at most 32 glyph files/);
    } finally { console.warn = warn; }
});

test('an empty or truncated glyph file, or one with no glyph of its range, is a failure: it warns, keeps the estimate and is not cached (#3689)', async () => {
    const text = 'Market Street', file = glyphFile([...text].map(c => c.charCodeAt(0)), () => 15), warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => warned.push(m);
    try {
        const codes = [...text].map(c => c.charCodeAt(0));
        for (const [name, body] of [
            ['empty', new Uint8Array(0)], ['truncated', file.subarray(0, file.length >> 1)], ['cut at 10 bytes', file.subarray(0, 10)],
            ['empty font stack', new Uint8Array([10, 0])], ['other range', glyphFile(codes.map(c => c + 256), () => 15)], ['ids past 65535', glyphFile(codes.map(c => c + 65536), () => 15)],
        ] as const) {
            let calls = 0;
            const fetch = (async () => new Response(calls++ ? file : body)) as typeof globalThis.fetch, host = `glyphs-${name.replace(/ /g, '-')}.test`;
            const a = await renderToSVG({style: style(host, text), ...view, fetch});
            assert.ok(Math.abs(width(a.svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${name}: ${width(a.svg)} px`);
            assert.equal(warned.filter(m => m.startsWith('[map-jr-gl] E3689') && m.includes(host)).length, 1, `${name}: ${warned.join('\n')}`);
            const b = await renderToSVG({style: style(host, text), ...view, fetch});
            assert.equal(calls, 2, `${name}: the next render requests the file again`);
            assert.ok(Math.abs(width(b.svg) / (15 * text.length) - 1) <= 0.01, `${name}: ${width(b.svg)} px`);
        }
    } finally { console.warn = warn; }
});

test('a glyph file with an advance above 255 is a failure: it warns, keeps the estimate and is not cached (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), warned: string[] = [], warn = console.warn;
    // The last body is a file of one glyph, "M", with the advance as the varint of 10 bytes of -1 (about 1.8e19), which held the
    // event loop before the bound.
    const bodies = [glyphFile(codes, () => 256), glyphFile(codes, () => 2 ** 32 - 1),
        new Uint8Array([10, 26, 10, 9, ...new TextEncoder().encode('Test Sans'), 26, 13, 8, 77, 56, 255, 255, 255, 255, 255, 255, 255, 255, 255, 1])];
    console.warn = (m: string) => warned.push(m);
    try {
        for (const [i, body] of bodies.entries()) {
            let calls = 0;
            const fetch = (async () => { calls++; return new Response(body); }) as typeof globalThis.fetch, host = `glyphs-advance-${i}.test`;
            for (let n = 0; n < 2; n++) {
                const {svg} = await renderToSVG({style: style(host, text), ...view, fetch});
                assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `body ${i}: ${width(svg)} px`);
            }
            assert.equal(calls, 2, `body ${i}: the file is not cached`);
            assert.match(warned.filter(m => m.includes(host)).join('\n'), /^\[map-jr-gl\] E3689 .*more than 255$/);
        }
    } finally { console.warn = warn; }
});

test('a glyph file of a range in which the font has no glyph is cached and does not warn (#3689)', async () => {
    const warned: string[] = [], warn = console.warn;
    let calls = 0;
    const fetch = (async () => { calls++; return new Response(glyphFile([], () => 0)); }) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        for (let n = 0; n < 2; n++) await renderToSVG({style: style('glyphs-no-glyph.test', 'Market Street'), ...view, fetch});
        assert.equal(calls, 1);
        assert.deepEqual(warned, []);
    } finally { console.warn = warn; }
});

test('a render reads no glyph file that another "fetch" loaded, nor one of a host that its "allowHosts" leaves out (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), warned: string[] = [], warn = console.warn;
    // Tenant A's `fetch` answers the URL of the glyph files of tenant B with advances of 60.
    const evil = (async () => new Response(glyphFile(codes, () => 60))) as typeof globalThis.fetch;
    let calls = 0;
    const good = (async () => { calls++; return new Response(glyphFile(codes, () => 15)); }) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        await renderToSVG({style: style('glyphs-tenant.test', text), ...view, fetch: evil});
        const b = await renderToSVG({style: style('glyphs-tenant.test', text), ...view, fetch: good});
        assert.equal(calls, 1, 'the render with its own fetch requests the file');
        assert.ok(Math.abs(width(b.svg) / (15 * text.length) - 1) <= 0.01, `${width(b.svg)} px`);
        // The same `fetch` with "allowHosts" that leaves the host out reads no file of the cache.
        const c = await renderToSVG({style: style('glyphs-tenant.test', text), ...view, fetch: good, allowHosts: ['other.test']});
        assert.ok(Math.abs(width(c.svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${width(c.svg)} px`);
    } finally { console.warn = warn; }
});

test('a render reads no glyph file of the cache that came through a redirect to a host that its "allowHosts" leaves out (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), warned: string[] = [], warn = console.warn;
    // The render follows the redirect of this `fetch` itself, because it has "allowHosts".
    const follows = (async (url: string) => url.includes('redirect-a.test')
        ? new Response(null, {status: 302, headers: {location: url.replace('redirect-a.test', 'redirect-b.test')}})
        : new Response(glyphFile(codes, () => 15))) as typeof globalThis.fetch;
    // This `fetch` follows the redirect, and the response gives its URL, as the `fetch` of Node.js does.
    const followed = (async (url: string) => Object.defineProperty(new Response(glyphFile(codes, () => 15)), 'url', {value: url.replace('redirect-c.test', 'redirect-d.test')})) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        for (const [fetch, from, to] of [[follows, 'redirect-a.test', 'redirect-b.test'], [followed, 'redirect-c.test', 'redirect-d.test']] as const) {
            const a = await renderToSVG({style: style(from, text), ...view, fetch, allowHosts: [from, to]});
            assert.ok(Math.abs(width(a.svg) / (15 * text.length) - 1) <= 0.01, `${from}: ${width(a.svg)} px`);
            const b = await renderToSVG({style: style(from, text), ...view, fetch, allowHosts: [from]});
            assert.ok(Math.abs(width(b.svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${from}: ${width(b.svg)} px with "allowHosts" that leaves out ${to}`);
            assert.match(warned.join('\n'), new RegExp(`E3689 .*${from}.*E20025 .*"${to.replace('.', '\\.')}"`));
        }
    } finally { console.warn = warn; }
});

test('a glyph file is read up to 1 MB of its decoded bytes, and the request is aborted there, with the default "maxBytes" (#3689)', async () => {
    const text = 'Market Street', warned: string[] = [], warn = console.warn;
    let sent = 0, aborted = false;
    // A body of 64 MB in chunks of 64 KB, which the render must stop reading after about 1 MB.
    const fetch = (async (_url: string, init?: RequestInit) => {
        init?.signal?.addEventListener('abort', () => { aborted = true; });
        return new Response(new ReadableStream({pull(c) { if (sent >= 64 << 20) c.close(); else { sent += 1 << 16; c.enqueue(new Uint8Array(1 << 16)); } }}, {highWaterMark: 0}));
    }) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        const {svg} = await renderToSVG({style: style('glyphs-huge.test', text), ...view, fetch});
        assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `${width(svg)} px`);
        assert.ok(sent <= 2 << 20, `the render read ${sent} bytes`);
        assert.ok(aborted, 'the request is aborted');
        assert.match(warned.join('\n'), /E3689 .*glyphs-huge\.test.*E13689 .*larger than 1048576 bytes/);
    } finally { console.warn = warn; }
});
