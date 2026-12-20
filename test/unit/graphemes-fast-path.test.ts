import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graphemes} from '../../src/labels/text.ts';

const seg = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
// The clusters of the segmenter, joined after a stacker and before a spacing mark as MapLibre GL JS joins them (#4379).
const reference = (s: string) => Array.from(seg.segment(s), x => x.segment).reduce((out: string[], g) => {
    if (out.length && (/[\u1039\u17D2\u1A60\u1BAB\u200D\uAAF6]$/.test(out[out.length - 1]) || /^\p{Mc}/u.test(g))) out[out.length - 1] += g; else out.push(g);
    return out;
}, []);

test('graphemes() splits like Intl.Segmenter for the edge cases of the fast path (#3385)', () => {
    const cases = ['', 'Berlin', 'Z\u00FCrich', 'M\u00FCnchen', '\u6771\u4EAC\u90FD', '\u041C\u043E\u0441\u043A\u0432\u0430', 'a\r\nb', '\r\n', '\n\r', 'e\u0301', '\u00E9', '\u0E01\u0E33', '\u0E81\u0EB3',
        '\uFF76\uFF9E', '\u200D', 'a\u200Db', '\u0600a', '\u0D4E\u0D15', '\uAC01', '\u1100\u1161\u11A8', '\u1100\uAC00', '\u{1F1E9}\u{1F1EA}\u{1F1EB}\u{1F1F7}', '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', '\u{1F44D}\u{1F3FD}', '#\uFE0F\u20E3',
        'a\uFE0F', '\uD83C', 'a\uDC00b', '\uE800a', '\u0915\u094D\u0937', '\u0939\u093F\u0928\u094D\u0926\u0940', '\uA992', '\u{E0067}', '\u0378\u0301', 'a\u0378', '\u0378\u0378',
        '\u101C\u102C\u1038', '\u1019\u1014\u1039\u1010'];
    for (const s of cases) assert.deepEqual(graphemes(s), reference(s), JSON.stringify(s));
    // (A Burmese syllable with its spacing marks is one grapheme, as in UAX #29 without the tailoring of CLDR; #4379.)
    assert.deepEqual(graphemes('\u101C\u102C\u1038'), ['\u101C\u102C\u1038']);
});

test('graphemes() splits like Intl.Segmenter around every BMP code point (#3385)', () => {
    const next = ['a', '\u0301', '\u200D', '\u1161', '\n', '\u0915'];
    for (let c = 0; c < 0x10000; c++) {
        const ch = String.fromCharCode(c);
        for (const o of next) for (const s of [ch + o, o + ch, ch + ch])
            if (graphemes(s).join('|') !== reference(s).join('|')) assert.fail(`U+${c.toString(16)} in ${JSON.stringify(s)}`);
    }
});

test('graphemes() agrees with Intl.Segmenter on strings with supplementary characters (#3385)', () => {
    for (const c of [0x1F1E6, 0x1F3FB, 0x1F600, 0x20000, 0xE0020, 0x11000, 0x111C2, 0x1F468])
        for (const o of ['a', '\u200D', '\u0301', String.fromCodePoint(c)]) {
            const s = String.fromCodePoint(c) + o + String.fromCodePoint(c);
            assert.deepEqual(graphemes(s), reference(s), JSON.stringify(s));
        }
});

test('graphemes() does not run the segmenter on a string that cannot have a long grapheme (#3385)', () => {
    const proto = Object.getPrototypeOf(seg), segment = proto.segment;
    let calls = 0;
    proto.segment = function (this: unknown, s: string) { calls++; return segment.call(this, s); };
    try {
        assert.deepEqual(graphemes('Z\u00FCrich \u6771\u4EAC \u041C\u043E\u0441\u043A\u0432\u0430'), Array.from('Z\u00FCrich \u6771\u4EAC \u041C\u043E\u0441\u043A\u0432\u0430'));
        assert.equal(calls, 0);
        graphemes('e\u0301');
        assert.equal(calls, 1);
    } finally { proto.segment = segment; }
});
