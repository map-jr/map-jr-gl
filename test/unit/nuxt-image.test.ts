// <MapJrImage> of the module for Nuxt, rendered on a server without Nuxt (#3395). Run with: pnpm test:unit (after pnpm build)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSSRApp, h} from 'vue';
import {renderToString} from 'vue/server-renderer';

/** The HTML of a server render of the component, and the errors that it printed. */
async function render(file: string, props: Record<string, unknown>) {
    const {MapJrImage} = await import(file);
    const error = console.error, warn = console.warn, seen: string[] = [];
    console.error = (...args: unknown[]) => { seen.push(args.join(' ')); };
    console.warn = () => {};
    try {
        return {html: await renderToString(createSSRApp({render: () => h(MapJrImage, props)})), errors: seen};
    } finally { console.error = error; console.warn = warn; }
}

test('the image has src and srcset of the route for each pixel ratio, and its alt (#3395)', async () => {
    const {html} = await render('../../dist/nuxt-image.js', {mapStyle: 'https://example.com/style.json', initialView: {center: [7.44, 46.95], zoom: 13}, alt: 'Map of Bern', width: 400, height: 300});
    const key = /src="\/_map-jr\/([0-9a-f]{32})\.jpg"/.exec(html)?.[1];
    assert.ok(key, html);
    assert.ok(html.includes(`srcset="/_map-jr/${key}.jpg 1x, /_map-jr/${key}-2x.jpg 2x"`), html);
    assert.match(html, /alt="Map of Bern"/);
    assert.match(html, /width="400" height="300"/);
});

test('without "alt", the development build prints the error E3395, and the production build prints none (#3395)', async () => {
    const props = {mapStyle: 'https://example.com/style.json', initialView: {center: [0, 0], zoom: 1}};
    const dev = await render('../../dist/nuxt-image.dev.js', props);
    assert.ok(dev.errors.some(e => /^\[map-jr-gl\] E3395 <MapJrImage>: the image has no "alt"\./.test(e)), dev.errors.join('\n'));
    // (Without Nuxt the server render has no registry either: E13395.)
    assert.ok(dev.errors.some(e => /^\[map-jr-gl\] E13395 /.test(e)), dev.errors.join('\n'));
    const production = await render('../../dist/nuxt-image.js', props);
    assert.deepEqual(production.errors.filter(e => e.includes('[map-jr-gl]')), []);
});

test('the props sky, light and projection change the key of the image (#4157)', async () => {
    const base = {mapStyle: 'https://example.com/style.json', initialView: {center: [0, 0], zoom: 1}, alt: 'Map'};
    const key = async (more: Record<string, unknown>) => /_map-jr\/([0-9a-f]{32})/.exec((await render('../../dist/nuxt-image.js', {...base, ...more})).html)?.[1];
    const plain = await key({});
    const keys = [await key({sky: {'sky-color': '#88c6fc'}}), await key({light: {anchor: 'map'}}), await key({projection: {type: 'globe'}}), await key({sky: null})];
    for (const k of keys) { assert.ok(k); assert.notEqual(k, plain); }
    assert.equal(new Set(keys).size, 4);
});

test('the prop first-view changes the key of the image, and first-view false keeps the key of an image without it (#4577)', async () => {
    const base = {mapStyle: 'https://example.com/style.json', initialView: {center: [0, 0], zoom: 1}, alt: 'Map'};
    const key = async (more: Record<string, unknown>) => /_map-jr\/([0-9a-f]{32})/.exec((await render('../../dist/nuxt-image.js', {...base, ...more})).html)?.[1];
    const plain = await key({});
    assert.ok(plain);
    assert.equal(await key({firstView: false}), plain);
    const keys = [await key({firstView: true}), await key({firstView: {precision: 2}}), await key({firstView: {precision: 1}})];
    for (const k of keys) { assert.ok(k); assert.notEqual(k, plain); }
    assert.equal(new Set(keys).size, 3);
});
