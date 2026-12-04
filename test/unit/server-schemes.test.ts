// The first view of `colorScheme: 'auto'` has the light and the dark scheme in one SVG (#1425).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderElement, renderToSVG} from '../../src/server.ts';
import {mergeSchemes} from '../../src/server/schemes.ts';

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
    return html.slice(html.indexOf('<svg'), html.indexOf('</svg>')).replace(/var\((--\w+),([^)]*)\)/g, (_, name, light) => values.get(name) ?? light);
}

test('a style that reads the global state "color-scheme" is one SVG, with the dark values in one media rule', async () => {
    const {html, css} = await renderFirstView({...view, style: byState, colorScheme: 'auto'});
    assert.equal(count(html, '<svg'), 1);
    assert.equal(css, undefined);
    const rule = /<style data-map-jr-ssr="">@media \(prefers-color-scheme:dark\)\{\[data-map-jr-scheme="(\w+)"\]\{([^}]*)\}\}<\/style>/.exec(html);
    assert.ok(rule, html.slice(0, 300));
    assert.ok(html.includes(`<div data-map-jr-ssr="" data-map-jr-scheme="${rule[1]}" `), 'the box of the SVG has the name of the rule');
    assert.ok(!rule[2].includes('--L') && !rule[2].includes('--D'), 'no element is of one scheme only');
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
    assert.ok(day.includes('display="var(--L,inline)"'), day);
    assert.ok(night.includes('display="var(--D,none)"'), night);
    const rule = /\{\[data-map-jr-scheme="\w+"\]\{([^}]*)\}\}/.exec(html)![1];
    assert.ok(rule.startsWith('--L:none;--D:inline;'), rule);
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

test('schemeCSS: "separate" returns the rule as css, and darkSelector takes the place of the media query', async () => {
    const inline = await renderFirstView({...view, style: byState, colorScheme: 'auto'});
    const {html, css} = await renderFirstView({...view, style: byState, colorScheme: 'auto', schemeCSS: 'separate'});
    assert.ok(!html.includes('<style') && html.includes('data-map-jr-scheme='));
    assert.match(css!, /^@media \(prefers-color-scheme:dark\)\{\[data-map-jr-scheme="\w+"\]\{--a:[^}]+\}\}$/);
    assert.equal(inline.html, `<style data-map-jr-ssr="">${css}</style>${html}`);
    const named = await renderFirstView({...view, style: byState, colorScheme: 'auto', schemeCSS: 'separate', darkSelector: ' html.dark '});
    assert.match(named.css!, /^html\.dark \[data-map-jr-scheme="\w+"\]\{--a:[^}]+\}$/);
    assert.equal((await renderFirstView({...view, style: byState, colorScheme: 'light', schemeCSS: 'separate'})).css, '');
    for (const bad of ['', '.dark{}', '</style>', 5]) await assert.rejects(renderFirstView({...view, style: byState, colorScheme: 'auto', darkSelector: bad as string}), /^Error: \[map-jr-gl\] E1425 server render: "darkSelector" is .* for example darkSelector: "\.dark"\.$/);
});

test('schemes that do not differ give the light picture with no rule', async () => {
    const plain = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abcdef'}}]};
    const auto = await renderFirstView({...view, style: plain, colorScheme: 'auto', schemeCSS: 'separate'});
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
    assert.match(html, /<g data-layer="land">/);
});

test('renderElement and renderToSVG: the element has both schemes, and renderToSVG keeps the light one', async () => {
    const element = await renderElement({style: byState, colorScheme: 'auto', attribution: false, initialView: {center: [0, 0], zoom: 5}}, {width: 200, height: 200, fetch: none});
    assert.match(element, /fill="var\(--a,#ffffff\)"/);
    assert.match(await renderElement({style: byState, colorScheme: 'auto', attribution: false, initialView: {center: [0, 0], zoom: 5}}, {width: 200, height: 200, fetch: none, darkSelector: '.dark'}), /<style data-map-jr-ssr="">\.dark \[data-map-jr-scheme=/);
    const {svg} = await renderToSVG({...view, style: byState, colorScheme: 'auto'});
    assert.ok(svg.includes('fill="#ffffff"') && !svg.includes('var('));
});

test('mergeSchemes: definitions with one content share an id, and a definition of the dark scheme gets a new id', () => {
    const clip = (id: string) => `<clipPath id="${id}"><rect x="0" y="0" width="8" height="8"/></clipPath>`;
    const light = {open: '<svg>', defs: [clip('c0'), clip('c1'), '<path id="p0" d="M0 0h4"/>'], body: '<g clip-path="url(#c1)"><use href="#p0" stroke="#111111" stroke-width="2"/></g>'};
    const dark = {open: '<svg>', defs: [clip('c0'), '<path id="p0" d="M0 0v4"/>', '<path id="p1" d="M0 0h4"/>'], body: '<g clip-path="url(#c0)"><use href="#p1" stroke="#eeeeee" stroke-width="2"/><use href="#p0" stroke="#eeeeee" stroke-width="2"/></g>'};
    const {svg, dark: rule} = mergeSchemes(light, dark);
    assert.equal(svg, `<svg><defs>${clip('c0')}<path id="p0" d="M0 0h4"/><path id="d2" d="M0 0v4"/></defs>` +
        '<g clip-path="url(#c0)"><use href="#p0" stroke="var(--a,#111111)" stroke-width="2"/><use href="#d2" stroke="#eeeeee" stroke-width="2" display="var(--D,none)"/></g></svg>');
    assert.equal(rule, '--D:inline;--a:#eeeeee');
    // Text is compared as a whole: a label with another text is two elements.
    const text = (t: string, fill: string) => ({open: '<svg>', defs: [], body: `<g font-family="a"><text x="1" y="2" fill="${fill}">${t}</text></g>`});
    assert.equal(mergeSchemes(text('Bern', '#000000'), text('Bern', '#ffffff')).svg, '<svg><defs></defs><g font-family="a"><text x="1" y="2" fill="var(--a,#000000)">Bern</text></g></svg>');
    assert.equal(mergeSchemes(text('Bern', '#000000'), text('Berne', '#000000')).svg, '<svg><defs></defs><g font-family="a"><text x="1" y="2" fill="#000000" display="var(--L,inline)">Bern</text><text x="1" y="2" fill="#000000" display="var(--D,none)">Berne</text></g></svg>');
});
