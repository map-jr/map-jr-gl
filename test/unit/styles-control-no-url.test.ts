// A picture of the styles control leaves a source without `url` as it is: no key `url` with the value undefined (#4323).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pictureStyle} from '../../src/controls/styles-control.ts';

(globalThis as any).location ??= {href: 'https://example.com/'};

test('pictureStyle: a source without url gets no url key, and a relative url is made absolute', async () => {
    const style = {version: 8, sources: {contours: {type: 'vector', tiles: ['t/{z}/{x}/{y}.pbf']}, rel: {type: 'vector', url: 'tiles.json'}}, layers: []};
    const get = (async () => new Response(JSON.stringify(style))) as typeof fetch;
    const s: any = await pictureStyle('https://example.com/a/style.json', true, undefined, get, new AbortController().signal);
    assert.equal('url' in s.sources.contours, false);
    assert.equal(s.sources.contours.tiles[0], 'https://example.com/a/t/{z}/{x}/{y}.pbf');
    assert.equal(s.sources.rel.url, 'https://example.com/a/tiles.json');
});
