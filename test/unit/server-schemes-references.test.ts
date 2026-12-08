// With `colorScheme: 'auto'`, a definition that refers to another definition (the pattern of a distance-field image refers to
// the filter that gives it its color) is compared after its references are renamed, so each scheme draws its own (#3725).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG();
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify({dot: {x: 0, y: 0, width: 24, height: 24, pixelRatio: 1, sdf: true}}))
    : String(url).endsWith('sprite.png') ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const square = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}}]};
const scheme = (dark: unknown, light: unknown) => ['case', ['==', ['global-state', 'color-scheme'], 'dark'], dark, light];
const style = {version: 8, sprite: 'https://example.test/sprite', sources: {g: {type: 'geojson', data: square}}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}},
    {id: 'land', type: 'fill', source: 'g', paint: {'fill-pattern': 'dot', 'fill-color': scheme('#ff0000', '#0000ff')}},
]};
const view = {center: [0, 0] as [number, number], zoom: 5, width: 200, height: 200, attribution: false as const, fetch, style};

/** The color matrix of the filter that the pattern of the fill uses, in the picture that a browser with the scheme draws. */
function matrixOf(html: string, dark: boolean): string {
    const rule = /\[data-map-jr-scheme="[^"]*"\]\{([^}]*)\}/.exec(html)?.[1] ?? '';
    const values = new Map(dark ? rule.split(';').map(d => d.split(':') as [string, string]) : []);
    const svg = html.replace(/var\((--[\w-]+),((?:[^()]|\([^)]*\))*)\)/g, (_, name, light) => values.get(name) ?? light);
    // (The first path of the fill that this scheme shows: each tile has its own pattern.)
    const fills = [...svg.matchAll(/<path[^>]* fill="url\(#([\w-]+)\)"[^>]*>/g)].filter(m => !m[0].includes('display="none"'));
    const pattern = new RegExp(`<pattern id="${fills[0][1]}"[^>]*>.*?</pattern>`).exec(svg)![0];
    const filter = / filter="url\(#([\w-]+)\)"/.exec(pattern)![1];
    return new RegExp(`<filter id="${filter}"[^>]*><feColorMatrix values="([^"]*)"`).exec(svg)![1];
}

test('each scheme draws a distance-field fill-pattern with the filter of its own fill-color (#3725)', async () => {
    const own = async (dark: boolean) => matrixOf((await renderFirstView({...view, colorScheme: dark ? 'dark' : 'light'})).html, false);
    const {html} = await renderFirstView({...view, colorScheme: 'auto'});
    assert.equal(matrixOf(html, false), await own(false));
    assert.equal(matrixOf(html, true), await own(true));
    assert.notEqual(await own(false), await own(true));
});
