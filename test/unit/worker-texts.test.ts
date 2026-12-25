// The page of the development build puts the text back into a message of the workers, whose file has only the codes (#5354).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fullText, fullTexts} from '../../src/tiles/worker-texts.ts';
// @ts-expect-error (a module of the build, without types)
import {developmentTexts, productionMessages} from '../../scripts/message-codes.mjs';

const wrap = 'const wrap = (source) => `[map-jr-gl] E2106 The source "${source}": `;';
const failed = 'const failed = (what, url, reason) => `[map-jr-gl] E1163 the request for the ${what} ${url} failed: ${reason}`;';
const lights = 'const lights = (count, max) => "E10569 a layer has " + count + " lights, and it draws " + max + ". Give at most " + max + ".";';
const code = [wrap, failed, lights].join('\n'), file = '/x/src/a.ts';
const texts = developmentTexts([[file, code]]);
const run = (source: string) => new Function(source + '\nreturn {wrap, failed, lights};')();
const source = run(code), worker = run(productionMessages(code, file).code);

test('a message of the worker gets the text of src/, with its values', () => {
    for (const args of [['tile', 'https://example.com/a b.pbf', 'HTTP 404'], ['a "quoted" \\ name', 'x reason="no"', 'line 1\nline 2 $& $1'], ['', '', '']]) {
        assert.match(worker.failed(...args), /https:\/\/map-jr\.org\/e\/1163 what=/);
        assert.equal(fullText(worker.failed(...args), texts), source.failed(...args));
    }
    assert.equal(fullText(worker.lights(5, 4), texts), 'E10569 a layer has 5 lights, and it draws 4. Give at most 4.');
});

test('a message after another one, and a message inside a value, get their texts too', () => {
    const inner = ['tile', 'https://example.com/1.pbf', 'HTTP 500'];
    assert.equal(fullText(worker.wrap('roads') + worker.failed(...inner), texts), source.wrap('roads') + source.failed(...inner));
    assert.equal(fullText(worker.failed('style', 'u', worker.failed(...inner)), texts), source.failed('style', 'u', source.failed(...inner)));
});

test('a text that is full already, an unknown code and values of another version stay as they are', () => {
    for (const m of [source.failed('tile', 'u', 'r'), 'aborted', '[map-jr-gl] E7 https://map-jr.org/e/7 a="b"', '[map-jr-gl] E1163 https://map-jr.org/e/1163 other="b"']) assert.equal(fullText(m, texts), m);
});

test('a warning, an error event and a failed request of a worker are changed in place, and other data is not', () => {
    const data = {type: 'x', msg: 'a', message: 'b', error: undefined, n: 1};
    fullTexts(data); fullTexts(null);
    assert.deepEqual(data, {type: 'x', msg: 'a', message: 'b', error: undefined, n: 1});
});

test('the texts are the same for the paths of a build on Windows, which have backslashes (#5354)', () => {
    // (E569 has a value whose name comes from the list `valueNames`, which has the name of the file.)
    const lights = readFileSync(new URL('../../src/style/hillshade-lights.ts', import.meta.url), 'utf8');
    assert.deepEqual(developmentTexts([['D:\\a\\src\\style\\hillshade-lights.ts', lights]]), developmentTexts([['/a/src/style/hillshade-lights.ts', lights]]));
});
