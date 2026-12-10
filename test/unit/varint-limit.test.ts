// A varint of a tile or a glyph file ends after 10 bytes, so that a long run cannot make a value Infinity or NaN (#4076).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {readGlyphs} = await import('../../src/labels/text.ts');

test('a glyph whose advance is a run of 2000 continuation bytes has a finite advance', () => {
    const advance = [...new Array(2000).fill(0xff), 0x01];
    const glyph = [0x08, 65, 0x20, ...advance];
    const stack = [0x1a, ...varint(glyph.length), ...glyph];
    const file = new Uint8Array([0x0a, ...varint(stack.length), ...stack]);
    for (const g of readGlyphs(file).values()) for (const v of Object.values(g)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `a field is ${v}`);
});

function varint(n: number) { const out = []; while (n > 127) { out.push(n & 127 | 128); n >>>= 7; } out.push(n); return out; }
