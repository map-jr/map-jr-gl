// An app that starts with `initialView` and then controls `view` can leave `initialView` out (#5362).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('update: a description without initialView gives no message, and a different initialView gives E8', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const style = 'https://example.com/style.json', first = {style, initialView: {bounds: [[-74.1, 40.6], [-73.8, 40.9]]}}, view = {center: [-74, 40.7], zoom: 11};
        const c = {map: {}, warned: new Set<string>(), name: 'createMap()', spec: () => first, ready: () => false} as unknown as Checked;
        check(c, 2, {style, view}, first);
        check(c, 2, {style, view}, {style, view});
        assert.deepEqual(warnings, []);
        check(c, 2, {style, initialView: {center: [0, 0], zoom: 2}}, first);
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /^\[map-jr-gl\] E8 update\(\): "initialView" changed/);
    } finally { console.warn = warn; }
});
