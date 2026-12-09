// An image of `images` given as a URL whose answer is an SVG is drawn as an SVG given as text (#3566): its size comes from
// `width` and `height` or from its `viewBox`, a template has its slots filled, the markup is cleaned, and the requests count
// against the limits.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

(globalThis as any).__DEV__ = false;

const pin = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="{{color}}"/></svg>';
const style = (color?: string) => ({version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: color ? {color} : {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
    layers: [{id: 'b', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]});
const answer = (body: string | Uint8Array, type = 'image/svg+xml', status = 200): typeof fetch => (async () => new Response(body as BodyInit, {status, headers: type ? {'content-type': type} : {}})) as typeof fetch;
const red = pin.replace('{{color}}', 'red');

async function render(images: Record<string, unknown>, fetchFn: typeof fetch, extra: Record<string, unknown> = {}, color?: string) {
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try { return {svg: (await renderToSVG({style: style(color) as any, center: [0, 0], zoom: 2, width: 200, height: 200, images: images as any, fetch: fetchFn, ...extra})).svg, told}; } finally { console.warn = warn; }
}

test('an SVG answer without a size is drawn at the size of its viewBox', async () => {
    const {svg, told} = await render({pin: 'https://x.test/pin.svg'}, answer(red));
    assert.deepEqual(told, []);
    assert.match(svg, /<circle[^>]*fill="red"/);
    assert.doesNotMatch(svg, /pin\.svg/);
});

test('an SVG answer is found by its first characters when the type is not SVG, after a BOM and white space', async () => {
    const {svg, told} = await render({pin: 'https://x.test/pin'}, answer('﻿ \n<?xml version="1.0"?>' + pin.replace('{{color}}', 'blue'), 'application/octet-stream'));
    assert.deepEqual(told, []);
    assert.match(svg, /<circle[^>]*fill="blue"/);
});

test('an SVG answer with a size takes the given size, and a template has its slots filled from the feature', async () => {
    const {svg, told} = await render({pin: {image: 'https://x.test/pin.svg', width: 40, height: 30}}, answer(pin), {}, '#0f0');
    assert.deepEqual(told, []);
    assert.match(svg, /fill="#0f0"/);
    assert.doesNotMatch(svg, /\{\{/);
});

test('an SVG answer with a script is cleaned as an SVG given as text', async () => {
    const hostile = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" onload="window.ran=1"><script>window.ran=1</script><circle cx="10" cy="10" r="8" onclick="window.ran=1" fill="red"/></svg>';
    const {svg} = await render({pin: 'https://x.test/pin.svg'}, answer(hostile));
    assert.match(svg, /<circle[^>]*fill="red"/);
    assert.doesNotMatch(svg, /<script|onload|onclick|window\.ran/);
});

test('an SVG answer counts against "maxBytes", and an SVG above the bound that the map reads warns E1300', async () => {
    await assert.rejects(render({pin: 'https://x.test/pin.svg'}, answer(red), {maxBytes: 50}), /E60025/);
    const {svg, told} = await render({pin: 'https://x.test/pin.svg'}, answer(red + '<!--' + 'a'.repeat(200_000) + '-->'));
    assert.doesNotMatch(svg, /<circle/);
    assert.match(told[0], /^\[map-jr-gl\] E1300 the server render draws no image "pin", because the SVG is larger than 200000 bytes/);
});

test('an SVG URL whose host is not in "allowHosts" rejects', async () => {
    await assert.rejects(render({pin: 'https://x.test/pin.svg'}, answer(pin), {allowHosts: ['y.test']}), /allowHosts|y\.test/);
});

test('a URL that answers 404 keeps the warning E1300', async () => {
    const {svg, told} = await render({pin: 'https://x.test/pin.svg'}, answer('not found', 'text/plain', 404));
    assert.doesNotMatch(svg, /<circle/);
    assert.equal(told.length, 1);
    assert.match(told[0], /^\[map-jr-gl\] E1300 the server render draws no image "pin", because .*HTTP 404/);
});
