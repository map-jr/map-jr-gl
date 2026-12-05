// The ids inside the SVG of each image of `images`, and the ids of a first view, are unique in a page (#3188).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';
import {scopeIds} from '../../src/server/svg.ts';

// Two images whose SVG defines the same id `g`, each a gradient of its own color, referred to in each way that SVG has.
// (`cleanSVG` writes the rule of the class `a` into the `style` attribute of the last `use`, #3227.)
const icon = (color: string, use = 'fill="url(#g)"') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}"/></linearGradient><rect id='r' width="10" height="10"/></defs><style>.a{fill:url("#g")}</style><rect width="10" height="10" ${use}/><use xlink:href="#r" style="fill:url(&quot;#g&quot;)"/><use href="#r" class="a"/></svg>`;
const images = {red: icon('#ff0000'), blue: icon('#0000ff')};
const point = (x: number) => ({type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}}});
const layer = (id: string, image: string) => ({id, type: 'symbol', source: id, layout: {'icon-image': image, 'icon-allow-overlap': true}});
const style = (a: string, b: string) => ({version: 8, sources: {a: point(-20), b: point(20)}, layers: [layer('a', a), layer('b', b)]});
const none = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
const view = {center: [0, 0] as [number, number], zoom: 2, width: 300, height: 200, attribution: false as const, fetch: none, images};

/** The ids that `text` defines, each once, and the color of the gradient that each reference of each symbol reaches. */
function resolve(text: string) {
    const ids = [...text.matchAll(/\sid=["']([^"']*)["']/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, `an id is defined twice: ${ids.join(' ')}`);
    const colors: string[][] = [];
    for (const [, inner] of text.matchAll(/<symbol [^>]*>([\s\S]*?)<\/symbol>/g)) {
        const refs = [...inner.matchAll(/url\((?:"|&quot;|&#3[49];)?#([^)"&]+)|href="#([^"]+)"/g)].map(m => m[1] ?? m[2]);
        assert.equal(refs.length, 5);
        colors.push(refs.map(id => {
            const def = new RegExp(`<(\\w+) id=["']${id}["'][^>]*>(?:<stop [^>]*stop-color="([^"]*)")?`).exec(text);
            assert.ok(def, `#${id} is not defined`);
            return def[1] === 'rect' ? 'rect' : def[2];
        }));
    }
    return colors.map(c => c.join(' '));
}

test('two images whose SVG defines the same id each refer to their own definitions in one render (#3188)', async () => {
    const {svg} = await renderToSVG({...view, style: style('red', 'blue')});
    assert.deepEqual(resolve(svg).sort(), ['#0000ff rect #0000ff rect #0000ff', '#ff0000 rect #ff0000 rect #ff0000']);
});

test('with colorScheme "auto", an image of the light and another of the dark scheme keep their own definitions (#3188)', async () => {
    const pair = {light: style('red', 'red'), dark: style('blue', 'blue')};
    const {html} = await renderFirstView({...view, style: pair, colorScheme: 'auto'});
    assert.deepEqual(resolve(html).sort(), ['#0000ff rect #0000ff rect #0000ff', '#ff0000 rect #ff0000 rect #ff0000']);
    // An image that both schemes draw is one symbol, though its symbol has another id in each render.
    const both = await renderFirstView({...view, style: {light: style('red', 'blue'), dark: style('blue', 'blue')}, colorScheme: 'auto'});
    assert.deepEqual(resolve(both.html).sort(), ['#0000ff rect #0000ff rect #0000ff', '#ff0000 rect #ff0000 rect #ff0000']);
});

test('a reference to an id that the server leaves out of an image does not reach the same id of another image (#3188)', async () => {
    // (`cleanSVG` leaves out `title` with its id, #3227; the other image defines `g` as a blue gradient.)
    const lone = '<svg viewBox="0 0 10 10"><title id="g">x</title><rect width="10" height="10" fill="url(#g)"/></svg>';
    const {svg} = await renderToSVG({...view, images: {lone, blue: images.blue}, style: style('lone', 'blue')});
    const ref = /<symbol id="(i\d)"[^>]*><rect [^>]*fill="url\(#([^)]*)\)"/.exec(svg);
    assert.ok(ref, svg);
    assert.equal(ref[2], ref[1] + '-g');
    assert.ok(!svg.includes(`id="${ref[2]}"`), 'the id that the reference names is defined nowhere');
});

test('two first views of other maps have no id in common, and one map gives the same ids each time (#3188)', async () => {
    const one = (await renderFirstView({...view, style: style('red', 'red')})).html, two = (await renderFirstView({...view, style: style('blue', 'blue')})).html;
    const ids = (html: string) => [...html.matchAll(/\sid=["']([^"']*)["']/g)].map(m => m[1]);
    assert.ok(ids(one).length > 2);
    // (The name of a map is `m` and two characters, as the owner decided in #3188.)
    for (const id of [...ids(one), ...ids(two)]) assert.match(id, /^m[0-9a-z]{2}(?:c|i|p|f|r|d|sprite)\d*/);
    assert.deepEqual(ids(one).filter(id => ids(two).includes(id)), []);
    assert.equal((await renderFirstView({...view, style: style('red', 'red')})).html, one);
    // Every reference of the page is to an id of the same map.
    for (const html of [one, two]) for (const [, id] of html.matchAll(/(?:url\((?:"|&quot;)?|href=")#([\w-]+)/g)) assert.ok(ids(html).includes(id), id);
});

test('scopeIds inserts its prefix into tags and style sheets only, and an id cannot leave its attribute (#3188)', () => {
    const text = `<g id="a" data-id="b"><text> id="c" url(#c)</text><a xlink:href='#d' href=#e/><path style="clip-path:url( '#f')"/></g><style><![CDATA[x{fill:url(#h)}]]></style><style>y{fill:url(#i)}</style><text>url(#j)</text>`;
    assert.equal(scopeIds(text, 'p-'), `<g id="p-a" data-id="b"><text> id="c" url(#c)</text><a xlink:href='#p-d' href=#p-e/><path style="clip-path:url( '#p-f')"/></g><style><![CDATA[x{fill:url(#p-h)}]]></style><style>y{fill:url(#p-i)}</style><text>url(#j)</text>`);
    // An id with a quote stays in its attribute.
    assert.equal(scopeIds(`<g id='a"b'/>`, 'p-'), `<g id='p-a"b'/>`);
    // A comment stays as it is: the prefix, which ends with "-", would end `<!-- id=->` before the markup in it.
    const comment = `<!-- id=-> <script>alert(1)</script> --><!-- href=#-> <g id="x"/>`;
    assert.equal(scopeIds(comment, 'p-'), comment);
    // A <style> element in capitals is one in an HTML page, and <style/> has no text.
    assert.equal(scopeIds(`<STYLE>a{fill:url(#a)}</STYLE><style/><text>url(#b)</text>`, 'p-'), `<STYLE>a{fill:url(#p-a)}</STYLE><style/><text>url(#b)</text>`);
});

test('scopeIds takes linear time on a run of "<" without ">" and of "<!--" (#3188)', () => {
    // (Each "<" read the rest of the text before: 200,000 of them, the length of one image of a style, took 14 s.)
    for (const run of ['<'.repeat(200_000), '<!--'.repeat(50_000)]) {
        const before = performance.now();
        assert.equal(scopeIds(run, 'p-'), run);
        assert.ok(performance.now() - before < 2000, `${Math.round(performance.now() - before)} ms`);
    }
});
