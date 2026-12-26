// The fonts that render.mjs gives to a test: a face only when the test names a font of which the fixtures have glyph files (#5221).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a JavaScript module of the conformance tools)
import {facesFor} from '../conformance/render-fixtures.mjs';

const faces = {'Open Sans Semibold': 'a', 'Open Sans Regular': 'a', 'Noto Sans Regular': 'b'};
const style = (font?: string[]) => ({version: 8, layers: [{id: 't', type: 'symbol', layout: {'text-field': 'text', ...font && {'text-font': font}}}]});

test('a render test gets the web fonts only when it names a font with glyph files, as MapLibre GL JS draws the others in the font of the system', () => {
    assert.deepEqual(facesFor(style(), faces), {});
    assert.deepEqual(facesFor(style(['Open Sans Regular']), faces), {});
    for (const name of ['Open Sans Semibold', 'Open Sans Bold', 'NotoCJK', 'Noto Sans Regular']) assert.equal(facesFor(style([name]), faces), faces, name);
});
