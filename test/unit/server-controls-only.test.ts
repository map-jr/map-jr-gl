// A first view without the picture (`controlsOnly: true`, `ssr="controls"` of the Vue component): the controls and the attribution
// with their style sheet, from the style and the TileJSON of its sources, with no request of a tile (#4753).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {navigation, scale} from '../../src/control-specs.ts';
import {renderFirstView, renderElement, firstViewOptions} from '../../src/server.ts';

/** A fetch that answers the style, a TileJSON and a GeoJSON file, and notes each URL. */
function server() {
    const asked: string[] = [];
    const answers: Record<string, unknown> = {
        'https://example.com/style.json': {version: 8, sources: {
            roads: {type: 'vector', url: 'https://example.com/roads.json'},
            pois: {type: 'geojson', data: 'https://example.com/pois.geojson'},
        }, layers: [
            {id: 'roads', type: 'line', source: 'roads', 'source-layer': 'roads'},
            {id: 'pois', type: 'circle', source: 'pois'},
        ]},
        'https://example.com/roads.json': {tiles: ['https://example.com/tiles/{z}/{x}/{y}.pbf'], attribution: '<a href="https://example.com/">Roads Co</a>', maxzoom: 14},
        'https://example.com/pois.geojson': {type: 'FeatureCollection', features: []},
    };
    const fetch = (async (url: string) => {
        asked.push(String(url));
        const body = answers[String(url)];
        return body ? new Response(JSON.stringify(body), {headers: {'content-type': 'application/json'}}) : new Response('', {status: 404});
    }) as typeof globalThis.fetch;
    return {asked, fetch};
}

const description = {style: 'https://example.com/style.json', initialView: {center: [7.44, 46.95] as [number, number], zoom: 12}, controls: [navigation(), scale()]};

test('controlsOnly: true renders the controls and the credits of the sources, and requests no tile and no GeoJSON file', async () => {
    const {asked, fetch} = server();
    const view = await renderFirstView(firstViewOptions(description, {controlsOnly: true, fetch}));
    assert.deepEqual(asked.sort(), ['https://example.com/roads.json', 'https://example.com/style.json']);
    assert.deepEqual(view.tiles, []);
    assert.doesNotMatch(view.html, /<svg[^>]*data-map-jr-ssr/, 'no picture');
    assert.match(view.html, /^<style data-map-jr-ssr="">/);
    assert.match(view.markup, /^<div data-map-jr-ssr="" class="map-jr-map map-jr-glass map-jr-k\w+ map-jr-ssr-layer">/);
    assert.match(view.markup, /map-jr-ctrl-zoom-in/);
    assert.match(view.markup, /map-jr-ctrl-scale/);
    assert.match(view.markup, /<a href="https:\/\/example.com\/" target="_blank" rel="noopener noreferrer">Roads Co<\/a>/);
    // The markup of the controls is that of the first view with its picture.
    const {fetch: full} = server();
    const withPicture = await renderFirstView(firstViewOptions(description, {fetch: full}));
    assert.ok(withPicture.markup.endsWith(view.markup), 'the same layer of controls');
});

test('controlsOnly: true with a nonce and colorScheme auto has no rule of the picture', async () => {
    const {fetch} = server();
    const view = await renderFirstView(firstViewOptions({...description, nonce: 'n1', colorScheme: 'auto'}, {controlsOnly: true, fetch}));
    assert.doesNotMatch(view.css, /\.map-jr-ssr-(p\w*|w)\{position|data-map-jr-scheme/);
    assert.doesNotMatch(view.markup, /style="/);
    assert.match(view.html, /^<style data-map-jr-ssr="" nonce="n1">/);
});

test('renderElement with controlsOnly: true puts only the controls and the credits into <map-jr>', async () => {
    const {asked, fetch} = server();
    const html = await renderElement(description, {controlsOnly: true, fetch, width: 600, height: 400});
    assert.match(html, /^<map-jr [^>]*><style data-map-jr-ssr="">.*<\/style><span data-map-jr-block="" data-map-jr-ssr="" class="map-jr-map[^"]*map-jr-ssr-layer">.*Roads Co.*<\/map-jr>$/s);
    assert.doesNotMatch(html, /<svg[^>]*data-map-jr-ssr/);
    assert.ok(!asked.some(u => u.includes('/tiles/')), 'no tile');
});

test('without controls, controlsOnly: true gives the plain credits', async () => {
    const {fetch} = server();
    const view = await renderFirstView({...firstViewOptions(description, {controlsOnly: true, fetch}), controls: undefined});
    assert.match(view.html, /^<div data-map-jr-ssr="" style="position:absolute;right:0;bottom:0;[^"]*">.*Roads Co.*<\/div>$/);
});

test('a "controlsOnly" that is not true or false gets one message and the picture is drawn', async () => {
    const warned: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warned.push(String(m)); };
    try {
        for (const controlsOnly of ['true', 1, null]) {
            const {fetch} = server();
            const view = await renderFirstView({...firstViewOptions(description, {fetch}), controlsOnly: controlsOnly as unknown as boolean});
            assert.match(view.html, /<svg[^>]*data-map-jr-ssr/, `controlsOnly ${JSON.stringify(controlsOnly)} draws the picture`);
        }
        const {fetch} = server();
        assert.match(await renderElement(description, {controlsOnly: 'yes' as unknown as boolean, fetch, width: 300, height: 200}), /<svg/);
    } finally { console.warn = warn; }
    assert.equal(warned.filter(m => m.includes('E14753')).length, 1, warned.join('\n'));
    assert.match(warned.find(m => m.includes('"controlsOnly"')) ?? '', /"controlsOnly" is the string "true", which cannot be used\. .* Pass true or false\./);
});
