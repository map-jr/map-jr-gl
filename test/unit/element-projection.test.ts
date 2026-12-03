// The attribute `projection` of `<map-jr>` reads every name that the description takes (#2842).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readAttribute} from '../../src/page/element-attributes.ts';

test('the attribute projection reads the built-in names and the names of addProjection', () => {
    for (const name of ['mercator', 'globe', 'equal-earth', 'equirectangular', 'identity', 'EPSG:3413', 'ESRI:54009']) assert.deepEqual(readAttribute('p', name), {type: name});
});

test('the attribute projection cannot read another name', () => {
    for (const text of ['', 'flat', 'Globe', 'equal earth', ':x', 'EPSG:', 'a b:c']) assert.equal(readAttribute('p', text), undefined, text);
});
