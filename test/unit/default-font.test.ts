// The default `fontFamily` is `sans-serif`, after the names of `text-font`, as in MapLibre GL JS (#5221).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FONT} from '../../src/style/resolve.ts';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const style = (font?: string[]) => ({version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'Main Street', ...font && {'text-font': font}}}]});

test('without fontFamily, labels are drawn in the fonts of text-font and then in sans-serif, in the map and in both server renders', async () => {
    // (The map gives the same constant to its glyph atlas: `fontFamily` in src/page/map.ts.)
    assert.equal(DEFAULT_FONT, 'sans-serif');
    const view = {center: [0, 0] as [number, number], zoom: 2, width: 300, height: 200};
    for (const [font, families] of [[undefined, '"Open Sans", "Arial Unicode MS", sans-serif'], [['Segoe UI Semibold', 'Roboto Medium'], '"Segoe UI", "Roboto", sans-serif']] as const) {
        const o = {...view, style: style(font && [...font]) as any};
        for (const markup of [(await renderToSVG(o)).svg, (await renderFirstView(o)).html]) {
            assert.equal(markup.match(/<text [^>]*font-family="([^"]*)"/)?.[1].replaceAll('&#34;', '"'), families);
            assert.match(markup, /<g font-family="sans-serif" text-anchor="middle"/);
        }
    }
    assert.match((await renderToSVG({...view, style: style() as any, fontFamily: 'Georgia, serif'})).svg, /<g font-family="Georgia, serif"/);
});
