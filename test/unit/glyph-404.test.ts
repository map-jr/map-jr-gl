// The rule of the conformance tools for the 404 of one glyph file (test/conformance/glyph-404.mjs, #5499).
import assert from 'node:assert/strict';
import test from 'node:test';
import {isGlyphFile, withoutGlyph404} from '../conformance/glyph-404.mjs';

const glyphs = 'https://a.org/font/{fontstack}/{range}.pbf?key=1', file = (range: string, font = 'Open%20Sans%2CArial') => `https://a.org/font/${font}/${range}.pbf?key=1`;
const answer = (url: string, status = 404) => ({text: `${status} ${url}`, url, status});

test('only a URL that matches the template of the style is a glyph file (#5499)', () => {
    assert.equal(isGlyphFile(file('0-255'), glyphs), true);
    for (const url of [file('x'), file('0-255') + '&b', file('0-255').replace('?key=1', ''), file('0-255', 'a/b'), 'https://b.org/font/A/0-255.pbf?key=1', 'https://aXorg/font/A/0-255.pbf?key=1', undefined]) assert.equal(isGlyphFile(url, glyphs), false, url);
    for (const template of [undefined, '', 'https://a.org/font/']) assert.equal(isGlyphFile(file('0-255'), template), false);
});

test('the 404 of one glyph file is left out, and every other error stays (#5499)', () => {
    const one = answer(file('0-255')), second = answer(file('256-511')), gone = answer(file('0-255'), 500), tile = answer('https://a.org/1/0/0.pbf'), message = {text: 'threw'};
    assert.deepEqual(withoutGlyph404([message, one, tile, one], glyphs), [message, tile]);
    assert.deepEqual(withoutGlyph404([one, second], glyphs), [second]);
    assert.deepEqual(withoutGlyph404([gone, tile, message], glyphs), [gone, tile, message]);
    assert.deepEqual(withoutGlyph404([one], undefined), [one]);
});
