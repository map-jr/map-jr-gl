// The server writes only the drawing elements and attributes of an SVG image, because the image can come from another
// party and the SVG of the server is put into a page (#3227).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
import {cleanSVG} from '../../src/server/clean-svg.ts';

// Each way that markup of an image can run script or load a document, with a red square that must stay.
const vectors = [
    '<script>window.ran=1</script>', '<SCRIPT>window.ran=1</SCRIPT>', '<svg:script xmlns:svg="http://www.w3.org/2000/svg">window.ran=1</svg:script>',
    '<rect width="1" height="1" onload="window.ran=1"/>', '<image href="x.png" ONERROR="window.ran=1"/>', '<g onclick=\'window.ran=1\'><circle r="1"/></g>',
    '<foreignObject width="9" height="9"><img xmlns="http://www.w3.org/1999/xhtml" src="x" onerror="window.ran=1"/></foreignObject>',
    '<a href="javascript:window.ran=1"><circle r="1"/></a>', '<image href="javascript:window.ran=1"/>', '<image xlink:href="data:text/html,&lt;script&gt;window.ran=1&lt;/script&gt;"/>',
    '<image href="&#106;avascript:window.ran=1"/>', '<image href=" javascript:window.ran=1"/>', '<use href="https://example.com/a.svg#x"/>', '<use href="data:image/svg+xml,&lt;svg/&gt;#x"/>',
    '<feImage href="https://example.com/a.svg"/>', '<iframe src="javascript:window.ran=1"></iframe>', '<embed src="x.svg"/>', '<object data="x.svg"></object>',
    '<set attributeName="href" to="javascript:window.ran=1"/>', '<animate attributeName="href" values="javascript:window.ran=1"/>',
    '<style>@import url(https://example.com/x.css);</style>', '<rect width="1" height="1" fill="url(https://example.com/a.svg#p)"/>',
    '<rect width="1" height="1" style="fill:u\\72l(https://example.com/a.svg#p)"/>', '<rect width="1" height="1" style="fill:&#117;rl(https://example.com/a.svg#p)"/>',
    '<!DOCTYPE svg [<!ENTITY x "<script>window.ran=1</script>">]><text>&x;</text>', '<![CDATA[<script>window.ran=1</script>]]>', '<?xml-stylesheet href="https://example.com/x.css"?>',
    // (A CSS function that loads an image by a string: each of these makes Chromium, Firefox and WebKit request the URL.)
    ...['mask-image:image-set(&quot;https://example.com/x&quot; 1x)', "mask:-webkit-image-set('https://example.com/x' 1x)", 'cursor:image-set(&quot;https://example.com/x&quot; 1x),auto',
        'mask-image:url(#a),image-set(&quot;https://example.com/x&quot; 1x)', 'mask-image:src(&quot;https://example.com/x&quot;)', 'mask-image:image(&quot;https://example.com/x&quot;)',
        'mask-image:cross-fade(&quot;https://example.com/x&quot; 50%, red)', 'mask-image:IMAGE-SET(&quot;https://example.com/x&quot; 1x)'].map(s => `<rect width="1" height="1" style="${s}"/>`),
    '<rect width="1" height="1" x="1" x="2"/>', '<title>a</title></g></svg><script>window.ran=1</script>',
];
const square = '<rect width="10" height="10" fill="#f00"/>';
const bad = /<\/?(?!rect|g\b|circle|image|use|title|text)[a-z]|\bon[a-z]+=|javascript|data:text|https?:|\\|url\(|x="1" x=|ENTITY|xlink|CDATA/i;

test('each vector of an image is left out, and the drawing stays', () => {
    for (const v of vectors) {
        const out = cleanSVG(v + square);
        assert.doesNotMatch(out, bad, v);
        assert.ok(out.endsWith(square) || out.includes(square), `${v} → ${out}`);
    }
});

test('the drawing elements and attributes stay as they were, an image may load an image, and the output is well-formed', () => {
    const keep = '<defs><linearGradient id="a" x2="1"><stop offset="0" stop-color="#f00"/></linearGradient></defs><g transform="scale(2)" fill="url(#a)"><path d="M0 0h1v1z" style="stroke: url(&#34;#a&#34;)"/></g>' +
        '<image href="https://example.com/a.png" width="1" height="1"/><image href="data:image/png;base64,AA==" width="1" height="1"/><use href="#a"/><text x="1">a &#38; b</text>';
    assert.equal(cleanSVG(keep), keep);
    assert.equal(cleanSVG('<text>a &amp; &#x3c; &unknown;</text>'), '<text>a &#38; &#60; &#38;unknown;</text>');
    assert.equal(cleanSVG('<image xlink:href="pin.png"/>'), '<image href="pin.png"/>');
    assert.equal(cleanSVG('<!DOCTYPE svg [<!ENTITY x "<script>a</script>">]><!-- c --><rect/>'), '<rect/>');
    assert.equal(cleanSVG('<g><g><rect/>'), '<g><g><rect/></g></g>');
    assert.equal(cleanSVG('<g></rect><rect a="1>2"/></g>'), '<g><rect/></g>');
});

test('the rules of a class of a <style> go into the style of its elements, and no rule styles the page', () => {
    // (An export of Illustrator colors by classes. A <style> in a page would style the whole page: body, and the class st0 of the site.)
    const left = new Set<string>();
    assert.equal(cleanSVG('<style type="text/css">\n\t.st0{fill:#E30613;}\n\t.st1{fill:#fff;stroke:#000}\n</style><circle class="st0" r="9"/><rect class="st0 st1" style="stroke-width:2"/>', left),
        '<circle class="st0" r="9" style="fill:#E30613;;"/><rect class="st0 st1" style="fill:#E30613;;fill:#fff;stroke:#000;stroke-width:2"/>');
    assert.deepEqual([...left], []);
    // (A rule of another selector, and a rule that loads from another host, are left out with the warning.)
    assert.equal(cleanSVG('<style><![CDATA[body{display:none} .a,.b{fill:red} .c{mask-image:image-set("https://example.com/x" 1x)} @media x{.a{fill:blue}}]]></style><g class="b c"/>', left), '<g class="b c" style="fill:red;"/>');
    assert.deepEqual([...left], ['<style>']);
});

test('renderToSVG writes an image of images and of the style without any of the vectors (#3227)', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${vectors.join('')}${square}</svg>`;
    // (The map leaves out an image of the style that refers to another file, so the style has the other vectors.)
    const style = {version: 8, metadata: {'map-jr:images': {b: `<svg viewBox="0 0 10 10">${vectors.filter(v => !/href|url\(/.test(v)).join('')}${square}</svg>`}},
        sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [['a', -20], ['b', 20]].map(([i, x]) => ({type: 'Feature', geometry: {type: 'Point', coordinates: [x, 0]}, properties: {i}}))}}},
        layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': ['get', 'i'], 'icon-allow-overlap': true}}]};
    const out = (await renderToSVG({style, images: {a: svg}, center: [0, 0], zoom: 2, width: 300, height: 200, fetch: async () => new Response('', {status: 404})})).svg;
    // (`renderToSVG` itself writes the references as `xlink:href`, #5515.)
    const symbols = [...out.matchAll(/<symbol[^>]*>([\s\S]*?)<\/symbol>/g)].map(m => m[1].replaceAll(' xlink:href=', ' href='));
    assert.equal(symbols.length, 2, out);
    for (const s of symbols) { assert.doesNotMatch(s, bad); assert.ok(s.includes(square), s); }
});

test('cleaning is linear in the size of the markup on hostile input', () => {
    // (The least of five runs, so that a pause of a loaded machine in one run does not count.)
    const time = (part: string, n: number) => { const s = part.repeat(n); let best = Infinity; for (let i = 0; i < 5; i++) { const t0 = performance.now(); cleanSVG(s); best = Math.min(best, performance.now() - t0); } return best; };
    for (const part of ['<g a="', '<g ', '<!--', '<!-- -->', '< ', '<g a="1" ', '&#', '<x>', '"\'', '<rect style="url(', ' ', '<!x [>', '<![', '<?x ', '<', '<g', '<style>.a{', '<style>.a{b:c}</style><g class="a a"/>']) {
        cleanSVG(part.repeat(1000));
        const small = Math.max(time(part, 6_250), 2), large = time(part, 100_000);
        // (Sixteen times the length takes about sixteen times as long, and a quadratic cost takes 256 times as long. The limit of 100 leaves room for the memory and the load of a busy machine, which slow the longer run by up to three times more.)
        assert.ok(large < small * 100, `${JSON.stringify(part)}: ${small.toFixed(1)} ms and ${large.toFixed(1)} ms`);
    }
});

test('renderToSVG warns once for an image of which it leaves out parts, and not for what only an editor reads (E3227)', async (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [['a', -20], ['b', 20], ['a', 0]].map(([i, x]) => ({type: 'Feature', geometry: {type: 'Point', coordinates: [x, 0]}, properties: {i}}))}}},
        layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
    const images = {a: '<svg viewBox="0 0 10 10"><style>.c{fill:red} rect{fill:red}</style><rect class="c" width="10" height="10" onload="x()"/></svg>',
        b: '<svg viewBox="0 0 10 10"><title>b</title><metadata>m</metadata><g inkscape:label="l" data-x="1" aria-hidden="true"><rect width="10" height="10"/></g></svg>'};
    await renderToSVG({style, images, center: [0, 0], zoom: 2, width: 300, height: 200, fetch: async () => new Response('', {status: 404})});
    assert.deepEqual(warn.mock.calls.map(c => String(c.arguments[0])), ['[map-jr-gl] E3227 server render: the image "a" is drawn without <style>, onload of its SVG, because the server render keeps only the elements and attributes that draw, and nothing that could run script or load a document in the page. The map draws the whole image in the browser. To draw the same in both, write the image with drawing elements and attributes only, for example fill="#f00" in place of a <style>.']);
});

test('renderToSVG writes well-formed XML for an image with a hostile viewBox and a control character reference (#3235)', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [{type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}]}}},
        layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'a'}}]};
    const images = {a: '<svg viewBox=\'0 0 <2 &x\'><text x="1" y="1" fill="&#1;red">a&#1;b&#0;&#xD800;&#x9;c</text></svg>'};
    const svg = (await renderToSVG({style, images, center: [0, 0], zoom: 2, width: 300, height: 200, fetch: async () => new Response('', {status: 404})})).svg;
    assert.match(svg, /<symbol [^>]*viewBox="0 0 &#60;2 &#38;x"/);
    assert.doesNotMatch(svg, /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]/);
    assert.equal(cleanSVG('<text>a&#1;b&#x9;c</text>'), '<text>ab\tc</text>');
});
