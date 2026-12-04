// Vertical text is a part of the worker that loads on demand (#3122): a label waits for it, the engine places again
// when it is there, and a part that fails leaves the text horizontal with one warning.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setPartLoader, type PartName} from '../../src/engine/parts.ts';

const font = '400\u0000Noto Sans';

test('a text without upright characters never asks for the part of vertical text', async () => {
    const asked: PartName[] = [];
    setPartLoader(async name => { asked.push(name); throw new Error('not expected'); });
    const {EstimateShaper} = await import('../../src/labels/text.ts?none');
    const shaper = new EstimateShaper();
    assert.equal(shaper.vertical('Main Street', font, 10, 0), null);
    assert.equal(shaper.shape('東京', font, 10, 0).lines.length, 1);
    assert.deepEqual(asked, []);
});

test('a part of vertical text that fails leaves the text of that map horizontal with one error, and another map asks again', async () => {
    let tries = 0;
    setPartLoader(async () => { tries++; throw new Error('no part'); });
    const {EstimateShaper} = await import('../../src/labels/text.ts?fails');
    const shaper = new EstimateShaper(), errors: string[] = [];
    let placed = 0;
    shaper.onGlyphs = () => placed++;
    shaper.onPartError = err => errors.push(err.message);
    assert.equal(shaper.vertical('東京', font, 10, 0)?.wait, true, 'the label waits while the part loads');
    assert.equal(shaper.loading, 1, 'the map is not idle while the part loads');
    await new Promise(r => setTimeout(r, 10));
    assert.equal(placed, 1, 'the engine places the labels again');
    assert.equal(shaper.loading, 0);
    assert.equal(shaper.vertical('東京', font, 10, 0), null, 'the text is horizontal');
    assert.equal(shaper.vertical('大阪', font, 10, 0), null);
    assert.equal(errors.length, 1, 'one error');
    assert.match(errors[0], /^\[map-jr-gl\] .*vertical/);
    const later = new EstimateShaper();
    assert.equal(later.vertical('東京', font, 10, 0)?.wait, true, 'another map asks for the part again');
    await new Promise(r => setTimeout(r, 10));
    assert.equal(tries, 2);
});

test('a label with upright text waits for the part of vertical text, and is in columns once it is there', async () => {
    const asked: PartName[] = [];
    setPartLoader(async name => { asked.push(name); return import('../../src/labels/vertical.ts'); });
    const {EstimateShaper} = await import('../../src/labels/text.ts?loads');
    const shaper = new EstimateShaper(), other = new EstimateShaper();
    let placed = 0;
    shaper.onGlyphs = () => placed++;
    other.onGlyphs = () => placed++;
    assert.equal(shaper.vertical('東京', font, 10, 0)?.wait, true);
    assert.equal(other.vertical('東京', font, 10, 0)?.wait, true, 'a second shaper (a second map) waits too');
    await new Promise(r => setTimeout(r, 10));
    assert.equal(placed, 2, 'each shaper places again');
    assert.deepEqual(asked, ['vertical'], 'the part is asked for once');
    const v = shaper.vertical('東京', font, 10, 0)!;
    assert.equal(v.columns?.length, 1);
    assert.equal(v.height, 48, 'two upright glyphs of one em each');
});
