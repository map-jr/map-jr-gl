// The first view of `colorScheme: 'auto'` has the light and the dark scheme in one SVG (#1425).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderElement, renderToSVG} from '../../src/server.ts';
import {mergeSchemes, sharedFetch} from '../../src/server/schemes.ts';

const square = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}}]};
const scheme = (dark: unknown, light: unknown) => ['case', ['==', ['global-state', 'color-scheme'], 'dark'], dark, light];
// One style whose colors, and one width, read the global state `color-scheme`.
const byState = {version: 8, sources: {g: {type: 'geojson', data: square}}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': scheme('#000000', '#ffffff')}},
    {id: 'land', type: 'fill', source: 'g', paint: {'fill-color': scheme('#112233', '#ddeeff'), 'fill-opacity': scheme(0.5, 1)}},
    {id: 'edge', type: 'line', source: 'g', paint: {'line-color': '#ff0000', 'line-width': scheme(4, 2)}},
]};
// Two styles: each has a layer that the other does not have.
const pair = {
    light: {version: 8, sources: {g: {type: 'geojson', data: square}}, layers: [
        {id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}},
        {id: 'land', type: 'fill', source: 'g', paint: {'fill-color': '#ddeeff'}},
        {id: 'day', type: 'line', source: 'g', paint: {'line-color': '#00ff00', 'line-width': 2}},
    ]},
    dark: {version: 8, sources: {g: {type: 'geojson', data: square}}, layers: [
        {id: 'bg', type: 'background', paint: {'background-color': '#000000'}},
        {id: 'night', type: 'line', source: 'g', paint: {'line-color': '#0000ff', 'line-width': 2}},
        {id: 'land', type: 'fill', source: 'g', paint: {'fill-color': '#112233'}},
    ]},
};
const none = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
const view = {center: [0, 0] as [number, number], zoom: 5, width: 200, height: 200, attribution: false as const, fetch: none};
const count = (text: string, part: string) => text.split(part).length - 1;
// The picture as a browser with the given scheme draws it: each `var()` has its value, and a hidden element is removed.
function shown(html: string, dark: boolean): string {
    const rule = /\[data-map-jr-scheme="[^"]*"\]\{([^}]*)\}/.exec(html)?.[1] ?? '';
    const values = new Map(dark ? rule.split(';').map(d => d.split(':') as [string, string]) : []);
    return html.slice(html.indexOf('<svg'), html.indexOf('</svg>')).replace(/var\((--[\w-]+),([^)]*)\)/g, (_, name, light) => values.get(name) ?? light);
}

test('a style that reads the global state "color-scheme" is one SVG, with the dark values in one media rule', async () => {
    const {html} = await renderFirstView({...view, style: byState, colorScheme: 'auto'});
    assert.equal(count(html, '<svg'), 1);
    const rule = /<style data-map-jr-ssr="">@media \(prefers-color-scheme:dark\)\{\[data-map-jr-scheme="(\w+)"\]\{([^}]*)\}\}<\/style>/.exec(html);
    assert.ok(rule, html.slice(0, 300));
    assert.ok(html.includes(`<div data-map-jr-ssr="" data-map-jr-scheme="${rule[1]}" `), 'the box of the SVG has the name of the rule');
    assert.ok(!rule[2].includes('-L') && !rule[2].includes('-D'), 'no element is of one scheme only');
    // The light picture is the picture of colorScheme 'light', and the dark one that of 'dark'.
    for (const dark of [false, true]) {
        const one = (await renderFirstView({...view, style: byState, colorScheme: dark ? 'dark' : 'light'})).html;
        assert.ok(!one.includes('var(') && !one.includes('<style') && !one.includes('data-map-jr-scheme'), 'a render of one scheme has no rule');
        const got = shown(html, dark);
        for (const attribute of one.match(/ (?:fill|stroke|fill-opacity|stroke-width)="[^"]*"/g)!) assert.ok(got.includes(attribute), `${dark ? 'dark' : 'light'}: ${attribute}`);
        assert.equal(count(got, '<path') + count(got, '<use'), count(one.slice(one.indexOf('</defs>')), '<path') + count(one.slice(one.indexOf('</defs>')), '<use'));
    }
    assert.match(shown(html, true), /fill="#000000"/);
    assert.match(shown(html, false), /fill="#ffffff"/);
});

test('a style of {light, dark} whose layers differ shows each layer in its scheme', async () => {
    const {html} = await renderFirstView({...view, style: pair, colorScheme: 'auto'});
    assert.equal(count(html, '<svg'), 1);
    const day = /<g data-layer="day"[^>]*>/.exec(html)![0], night = /<g data-layer="night"[^>]*>/.exec(html)![0];
    assert.ok(day.includes('display="var(--map-jr-L,inline)"'), day);
    assert.ok(night.includes('display="var(--map-jr-D,none)"'), night);
    const rule = /\{\[data-map-jr-scheme="\w+"\]\{([^}]*)\}\}/.exec(html)![1];
    assert.ok(rule.startsWith('--map-jr-L:none;--map-jr-D:inline;'), rule);
    // The layer that both have is written once, and the layers keep the order of each style.
    assert.equal(count(html, 'data-layer="land"'), 1);
    assert.ok(html.indexOf('data-layer="night"') < html.indexOf('data-layer="land"') && html.indexOf('data-layer="land"') < html.indexOf('data-layer="day"'));
    assert.match(shown(html, true), /<g data-layer="land"><g[^>]*><path fill="#112233"/);
});

test('with a nonce the rule is in the style sheet of the first view, and the markup has no style attribute', async () => {
    const {html} = await renderFirstView({...view, style: byState, colorScheme: 'auto', nonce: 'n1'});
    assert.equal(count(html, '<style'), 1);
    assert.match(html, /^<style data-map-jr-ssr="" nonce="n1">\.map-jr-ssr-.*@media \(prefers-color-scheme:dark\)\{\[data-map-jr-scheme=/);
    assert.ok(!/ style="/.test(html));
});

test('the result has the rules as css and the rest as markup, and darkModeSelector takes the place of the media query', async () => {
    const {html, css, markup} = await renderFirstView({...view, style: byState, colorScheme: 'auto'});
    assert.match(css, /^@media \(prefers-color-scheme:dark\)\{\[data-map-jr-scheme="\w+"\]\{--map-jr-a:[^}]+\}\}$/);
    assert.ok(!markup.includes('<style') && markup.includes('data-map-jr-scheme='));
    assert.equal(html, `<style data-map-jr-ssr="">${css}</style>${markup}`);
    // The selector is inside :is(), so that each selector of a list is an ancestor of the map, and not the element of the rule.
    const named = await renderFirstView({...view, style: byState, colorScheme: 'auto', darkModeSelector: ' html.dark, [data-theme="dark"] '});
    assert.match(named.css, /^:is\(html\.dark, \[data-theme="dark"\]\) \[data-map-jr-scheme="\w+"\]\{--map-jr-a:[^}]+\}$/);
    // A first view with no rule has no <style> element, and one with a nonce or with controls has its rules in css too.
    const light = await renderFirstView({...view, style: byState, colorScheme: 'light'});
    assert.deepEqual([light.css, light.html], ['', light.markup]);
    const nonce = await renderFirstView({...view, style: byState, colorScheme: 'auto', nonce: 'n1'});
    assert.ok(nonce.css.startsWith('.map-jr-ssr-') && nonce.css.includes('@media (prefers-color-scheme:dark){[data-map-jr-scheme='));
    assert.equal(nonce.html, `<style data-map-jr-ssr="" nonce="n1">${nonce.css}</style>${nonce.markup}`);
    const controls = await renderFirstView({...view, style: byState, colorScheme: 'auto', controls: []});
    assert.equal(controls.html.split('<style').length, 2);
    assert.ok(controls.css.includes('[data-map-jr-scheme=') && controls.css.includes('.map-jr-ssr-layer') && !controls.markup.includes('<style'));
    assert.equal(controls.html, `<style data-map-jr-ssr="">${controls.css}</style>${controls.markup}`);
    // A value that is not a selector warns and matches nothing, so the first view is light, as the map is in the browser (#3232).
    const warn = console.warn, warned: string[] = [];
    console.warn = (m: string) => warned.push(m);
    try {
        for (const bad of ['', '.dark{}', '</style>', 5, {}, ['.dark'], '.dark /*', '[data-theme="dark]', ".a'", ':is(.dark', '.dark\\', '.a;b', '@media', '.dark' + ':not(.x)'.repeat(25)]) {
            warned.length = 0;
            const odd = await renderFirstView({...view, style: byState, colorScheme: 'auto', darkModeSelector: bad as string, controls: []});
            assert.match(odd.css, /^:is\(:not\(\*\)\) \[data-map-jr-scheme="\w+"\]\{--map-jr-a:[^}]+\}/, String(bad));
            assert.ok(!odd.html.includes('prefers-color-scheme'), String(bad));
            assert.ok(odd.html.length < 20000, String(odd.html.length));
            assert.deepEqual(warned.map(m => m.replace(/ is .* which /, ' is … which ')), ['[map-jr-gl] E1425 server render: "darkModeSelector" is … which is not a CSS selector of at most 200 characters without <, >, {, }, ;, @, \\ or a comment, so it matches nothing and the first view is light, as the map is. Pass a CSS selector that matches an ancestor of the map while the page is dark, for example darkModeSelector: ".dark".'], String(bad));
        }
    } finally { console.warn = warn; }
});

test('schemes that do not differ give the light picture with no rule', async () => {
    const plain = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abcdef'}}]};
    const auto = await renderFirstView({...view, style: plain, colorScheme: 'auto'});
    assert.equal(auto.css, '');
    assert.ok(!auto.html.includes('data-map-jr-scheme') && !auto.html.includes('var('));
    // A global state "color-scheme" of the options sets both schemes.
    const fixed = await renderFirstView({...view, style: byState, colorScheme: 'auto', globalState: {'color-scheme': 'dark'}});
    assert.ok(!fixed.html.includes('var(') && fixed.html.includes('fill="#000000"'));
});

test('the two renders request each URL once and write a warning once', async () => {
    const urls: string[] = [];
    const fetchOnce = async (url: any): Promise<Response> => { urls.push(String(url)); return new Response(JSON.stringify(square), {headers: {'content-type': 'application/json'}}); };
    const style = {...byState, sources: {g: {type: 'geojson', data: 'https://example.com/square.geojson'}}, layers: [...byState.layers, {id: 'heat', type: 'heatmap', source: 'g'}]};
    const seen: string[] = [], warn = console.warn;
    console.warn = (...a: unknown[]) => { seen.push(a.join(' ')); };
    let html: string;
    try { html = (await renderFirstView({...view, style, colorScheme: 'auto', fetch: fetchOnce})).html; } finally { console.warn = warn; }
    assert.deepEqual(urls, ['https://example.com/square.geojson']);
    assert.equal(seen.filter(w => w.includes('E2434')).length, 1, seen.join('\n'));
    assert.match(html, /<g data-layer="land"[ >]/);
});

test('renderElement and renderToSVG: the element has both schemes, and renderToSVG keeps the light one', async () => {
    const element = await renderElement({style: byState, colorScheme: 'auto', attribution: false, initialView: {center: [0, 0], zoom: 5}}, {width: 200, height: 200, fetch: none});
    assert.match(element, /fill="var\(--map-jr-a,#ffffff\)"/);
    // (`darkModeSelector` of the description reaches the first view and the attribute of the element: #3232.)
    const selected = await renderElement({style: byState, colorScheme: 'auto', darkModeSelector: '.dark', attribution: false, initialView: {center: [0, 0], zoom: 5}}, {width: 200, height: 200, fetch: none});
    assert.match(selected, /<style data-map-jr-ssr="">:is\(\.dark\) \[data-map-jr-scheme=/);
    assert.match(selected, /^<map-jr [^>]* dark-mode-selector="\.dark"/);
    // (A wrong value of any type gives a light first view and an element whose selector matches nothing, so that the map is light too.)
    const warn = console.warn;
    console.warn = () => {};
    try {
        for (const bad of [{}, ['.dark'], 5, '.dark{}', '.dark' + ':not(.x)'.repeat(25)]) {
            const odd = await renderElement({style: byState, colorScheme: 'auto', darkModeSelector: bad as string, attribution: false, initialView: {center: [0, 0], zoom: 5}}, {width: 200, height: 200, fetch: none});
            assert.match(odd, /^<map-jr [^>]* dark-mode-selector=":not\(\*\)"/, String(bad));
            assert.match(odd, /<style data-map-jr-ssr="">:is\(:not\(\*\)\) \[data-map-jr-scheme=/, String(bad));
        }
    } finally { console.warn = warn; }
    const {svg} = await renderToSVG({...view, style: byState, colorScheme: 'auto'});
    assert.ok(svg.includes('fill="#ffffff"') && !svg.includes('var('));
});

test('a line whose gap width differs between the schemes refers to the mask of its scheme (#3666)', async () => {
    // (A line with a gap is drawn with a mask in <defs> whose stroke is the gap: 4 in the light scheme and 8 in the dark one.)
    const gap = {...byState, layers: [{id: 'edge', type: 'line', source: 'g', paint: {'line-color': '#ff0000', 'line-width': 2, 'line-gap-width': scheme(8, 4)}}]};
    const {html} = await renderFirstView({...view, style: gap, colorScheme: 'auto'});
    const masks = new Map([...html.matchAll(/<mask id="([^"]+)".*?stroke-width="([^"]+)"\/><\/mask>/g)].map(m => [m[1], m[2]]));
    for (const [dark, width] of [[false, '4'], [true, '8']] as const) {
        const used = [...shown(html, dark).matchAll(/<path [^>]*mask="url\(#([^)]+)\)"[^>]*>/g)].filter(m => !m[0].includes('display="none"')).map(m => masks.get(m[1]));
        assert.ok(used.length > 0 && used.every(w => w === width), `${dark ? 'dark' : 'light'}: the masks have the gap ${used.join(', ')}`);
    }
});

test('mergeSchemes: definitions with one content share an id, and a definition of the dark scheme gets a new id', () => {
    const clip = (id: string) => `<clipPath id="${id}"><rect x="0" y="0" width="8" height="8"/></clipPath>`;
    const light = {open: '<svg>', defs: [clip('c0'), clip('c1'), '<path id="p0" d="M0 0h4"/>'], body: '<g clip-path="url(#c1)"><use href="#p0" stroke="#111111" stroke-width="2"/></g>'};
    const dark = {open: '<svg>', defs: [clip('c0'), '<path id="p0" d="M0 0v4"/>', '<path id="p1" d="M0 0h4"/>'], body: '<g clip-path="url(#c0)"><use href="#p1" stroke="#eeeeee" stroke-width="2"/><use href="#p0" stroke="#eeeeee" stroke-width="2"/></g>'};
    const {svg, dark: rule} = mergeSchemes(light, dark);
    assert.equal(svg, `<svg><defs>${clip('c0')}<path id="p0" d="M0 0h4"/><path id="d2" d="M0 0v4"/></defs>` +
        '<g clip-path="url(#c0)"><use href="#p0" stroke="var(--map-jr-a,#111111)" stroke-width="2"/><use href="#d2" stroke="#eeeeee" stroke-width="2" display="var(--map-jr-D,none)"/></g></svg>');
    assert.equal(rule, '--map-jr-D:inline;--map-jr-a:#eeeeee');
    // Text is compared as a whole: a label with another text is two elements.
    const text = (t: string, fill: string) => ({open: '<svg>', defs: [], body: `<g font-family="a"><text x="1" y="2" fill="${fill}">${t}</text></g>`});
    assert.equal(mergeSchemes(text('Bern', '#000000'), text('Bern', '#ffffff')).svg, '<svg><defs></defs><g font-family="a"><text x="1" y="2" fill="var(--map-jr-a,#000000)">Bern</text></g></svg>');
    assert.equal(mergeSchemes(text('Bern', '#000000'), text('Berne', '#000000')).svg, '<svg><defs></defs><g font-family="a"><text x="1" y="2" fill="#000000" display="var(--map-jr-L,inline)">Bern</text><text x="1" y="2" fill="#000000" display="var(--map-jr-D,none)">Berne</text></g></svg>');
});

test('mergeSchemes: two long lists that differ in one place are compared, and a reference is renamed only in its attribute', () => {
    // 2500 labels are more than the lists that are compared in full: the equal start and end are pairs as they are.
    const labels = (fill: string, odd: string) => ({open: '<svg>', defs: [], body: `<g font-family="a">${Array.from({length: 2500}, (_, i) => `<text x="${i}" y="2" fill="${fill}">${i === 1200 ? odd : 'n' + i}</text>`).join('')}</g>`});
    const {svg, dark} = mergeSchemes(labels('#000000', 'day'), labels('#ffffff', 'night'));
    assert.equal(svg.split('<text').length - 1, 2501);
    assert.equal(svg.split('display=').length - 1, 2);
    assert.equal(dark, '--map-jr-L:none;--map-jr-D:inline;--map-jr-a:#ffffff');
    const clip = (id: string, w: number) => `<clipPath id="${id}"><rect width="${w}"/></clipPath>`;
    const layer = (ids: string[]) => ({open: '<svg>', defs: [clip(ids[0], 1), clip(ids[1], 2)], body: `<g data-layer="url(#c1)"><g clip-path="url(#${ids[1]})"><path fill="#000000" d="M0 0"/></g></g>`});
    assert.equal(mergeSchemes(layer(['c0', 'c1']), layer(['c1', 'c0'])).svg, `<svg><defs>${clip('c0', 1)}${clip('c1', 2)}</defs><g data-layer="url(#c1)"><g clip-path="url(#c1)"><path fill="#000000" d="M0 0"/></g></g></svg>`);
});

test('sharedFetch: requests of one URL with other headers are different requests, and each caller has its own response', async () => {
    const calls: string[] = [];
    const inner = (async (url: any, init?: RequestInit) => { const range = new Headers(init?.headers).get('range') ?? ''; calls.push(`${url} ${range}`); return new Response(`body ${range}`); }) as typeof fetch;
    const shared = sharedFetch(inner, new Map());
    const text = async (range?: string) => (await shared('https://example.com/a.pmtiles', range ? {headers: {Range: range}} : undefined)).text();
    assert.deepEqual([await text('bytes=0-9'), await text('bytes=10-19'), await text('bytes=0-9'), await text(), await text()], ['body bytes=0-9', 'body bytes=10-19', 'body bytes=0-9', 'body ', 'body ']);
    assert.deepEqual(calls, ['https://example.com/a.pmtiles bytes=0-9', 'https://example.com/a.pmtiles bytes=10-19', 'https://example.com/a.pmtiles ']);
});

test('with colorScheme "auto", maxBytes stops a response before the whole body is read', async () => {
    let read = 0;
    const endless = (async () => new Response(new ReadableStream({pull(c) { read += 65536; c.enqueue(new Uint8Array(65536)); }}))) as typeof fetch;
    const style = {...byState, sources: {g: {type: 'geojson', data: 'https://example.com/large.geojson'}}};
    await assert.rejects(renderFirstView({...view, style, colorScheme: 'auto', fetch: endless, maxBytes: 100000}), /E60025/);
    assert.ok(read < 1e6, `read ${read} bytes`);
});
