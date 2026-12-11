// The server render places labels with the advances of the glyph files of the style, which the map draws with (#3689).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';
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

test('each render requests its glyph files as a plain GET through "fetch", and a "fetch" that caches them serves later renders (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), calls: [string, RequestInit | undefined][] = [];
    const fetch = (async (url: string, init?: RequestInit) => { calls.push([url, init]); return new Response(glyphFile(codes, () => 15)); }) as typeof globalThis.fetch;
    for (let n = 0; n < 2; n++) await renderToSVG({style: style('glyphs-each.test', text), ...view, fetch});
    assert.equal(calls.length, 2, 'the library keeps no cache: each render requests the file');
    // The request has the URL as a string and no method, headers or body, so that a cache of the caller can key it by the URL.
    for (const [url, init] of calls) {
        assert.equal(url, 'https://glyphs-each.test/Test%20Sans/0-255.pbf');
        assert.deepEqual(Object.keys(init ?? {}).filter(k => k !== 'signal'), []);
    }
    // The cache of the reference of the server render ("Cache the glyph files").
    const cache = new Map<string, Uint8Array>();
    const cachingFetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input);
        if (!/\/\d+-\d+\.pbf$/.test(new URL(url).pathname)) return fetch(input, init);
        let bytes = cache.get(url);
        if (!bytes) {
            const res = await fetch(input, init);
            if (!res.ok) return res;
            cache.set(url, bytes = new Uint8Array(await res.arrayBuffer()));
        }
        return new Response(bytes);
    }) as typeof globalThis.fetch;
    calls.length = 0;
    for (let n = 0; n < 3; n++) {
        const {svg} = await renderToSVG({style: style('glyphs-each.test', text), ...view, fetch: cachingFetch});
        assert.ok(Math.abs(width(svg) / (15 * text.length) - 1) <= 0.01, `${width(svg)} px`);
    }
    assert.equal(calls.length, 1, 'three renders with a caching "fetch" make one request');
});

test('renders at the same time each request a glyph file, and a render after a failure requests it again (#3689)', async () => {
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
    const text = Array.from({length: 40}, (_, r) => String.fromCodePoint(0x4E00 + r * 256 + 0x41)).join(''), urls: string[] = [], warned: string[] = [], warn = console.warn;
    const fetch = (async (url: string) => { urls.push(url); return new Response(glyphFile([Number(/\/(\d+)-/.exec(url)![1]) + 0x41], () => 20)); }) as typeof globalThis.fetch;
    console.warn = (m: string) => warned.push(m);
    try {
        await renderToSVG({style: style('glyphs-limit.test', text), ...view, fetch});
        assert.equal(urls.length, 32);
        assert.equal(warned.length, 1, warned.join('\n'));
        assert.match(warned[0], /^\[map-jr-gl\] E3689 .*glyphs-limit\.test.*at most 32 glyph files/);
    } finally { console.warn = warn; }
});

test('an empty or truncated glyph file is a failure: it warns and keeps the estimate, and the next render requests it again (#3689)', async () => {
    const text = 'Market Street', file = glyphFile([...text].map(c => c.charCodeAt(0)), () => 15), warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => warned.push(m);
    try {
        for (const [name, body] of [['empty', new Uint8Array(0)], ['truncated', file.subarray(0, file.length >> 1)], ['cut at 10 bytes', file.subarray(0, 10)]] as const) {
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

test('a glyph file with an advance above 255 is a failure: it warns and keeps the estimate (#3689)', async () => {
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
            assert.match(warned.filter(m => m.includes(host)).join('\n'), /^\[map-jr-gl\] E3689 .*more than 255$/);
        }
    } finally { console.warn = warn; }
});

test('a glyph file with no glyph of its range keeps the estimate and does not warn (#3689)', async () => {
    const text = 'Market Street', codes = [...text].map(c => c.charCodeAt(0)), warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => warned.push(m);
    try {
        // A font stack with no glyph, an empty font stack, and glyphs of another range or with ids past 65535.
        for (const [i, body] of [glyphFile([], () => 0), new Uint8Array([10, 0]), glyphFile(codes.map(c => c + 256), () => 15), glyphFile(codes.map(c => c + 65536), () => 15)].entries()) {
            const {svg} = await renderToSVG({style: style(`glyphs-no-glyph-${i}.test`, text), ...view, fetch: (async () => new Response(body)) as typeof globalThis.fetch});
            assert.ok(Math.abs(width(svg) / (estimate(text) * 24 / EM) - 1) <= 0.01, `body ${i}: ${width(svg)} px`);
        }
        assert.deepEqual(warned, []);
    } finally { console.warn = warn; }
});

test('a glyph file behind a redirect to a host that "allowHosts" leaves out keeps the estimate in every render (#3689)', async () => {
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

test('resources have the glyph file 0-255 of each font of the view, which the map requests at its start, also for Arabic text only (#3730)', async () => {
    const fetch = (async () => new Response(glyphFile([], () => 10))) as typeof globalThis.fetch;
    const {resources} = await renderFirstView({style: style('glyphs-warm.test', 'القاهرة'), ...view, fetch});
    // (The map measures the Arabic for its line breaks with the file of its presentation forms, U+FE00 to U+FEFF; #4144.)
    assert.deepEqual(resources.filter(r => r.type === 'Glyphs').map(r => r.url), ['https://glyphs-warm.test/Test%20Sans/0-255.pbf', 'https://glyphs-warm.test/Test%20Sans/65024-65279.pbf']);
});

// The map draws a line of Arabic, Hebrew or Devanagari with the canvas (#3695). It measures Arabic and Hebrew for its line breaks with the
// glyph files, Arabic in presentation forms, as MapLibre GL JS does, so it requests the file of the Hebrew letters and that of the forms
// of Arabic, and not that of the Arabic letters (#4144). It requests no file of Devanagari, which MapLibre GL JS draws with a local font.
test('a line that the map draws with the canvas lists and requests the glyph files that its line breaks measure, and no other of its script (#3695, #4144)', async () => {
    for (const [text, range, measured] of [['القاهرة', '1536-1791', '65024-65279'], ['ירושלים', '', '1280-1535'], ['दिल्ली', '2304-2559', ''], ['Cairo القاهرة', '1536-1791', '65024-65279']]) {
        const urls: string[] = [];
        const fetch = (async (url: string) => { urls.push(url); return new Response(glyphFile([], () => 10)); }) as typeof globalThis.fetch;
        const {resources} = await renderFirstView({style: style('glyphs-complex.test', text), ...view, fetch});
        const glyphs = resources.filter(r => r.type === 'Glyphs').map(r => r.url);
        if (range) assert.ok(!glyphs.some(u => u.includes(range)) && !urls.some(u => u.includes(range)), `${text}: ${glyphs.join(', ')}; ${urls.join(', ')}`);
        if (measured) assert.ok(glyphs.some(u => u.includes(measured)) && urls.some(u => u.includes(measured)), `${text}: ${glyphs.join(', ')}; ${urls.join(', ')}`);
        else assert.deepEqual(glyphs, ['https://glyphs-complex.test/Test%20Sans/0-255.pbf'], text);
    }
});
