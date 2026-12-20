// The credits are sorted by length and a credit that another one contains is dropped, as in MapLibre GL JS (#4573).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderCredits} from '../../src/controls/controls.ts';
import {controlsMarkup, type FirstViewControls} from '../../src/server/server-controls.ts';
import {fullscreen} from '../../src/control-specs.ts';

test('the credits are sorted by length and a contained credit is dropped', () => {
    const long = '<a href="https://openfreemap.org">OpenFreeMap</a> © OpenMapTiles Data from OpenStreetMap';
    assert.deepEqual(orderCredits([long, '© Mapterhorn', 'MapLibre']), ['MapLibre', '© Mapterhorn', long]);
    assert.deepEqual(orderCredits(['OpenStreetMap', `© ${'OpenStreetMap'} contributors`, 'OpenStreetMap']), ['© OpenStreetMap contributors']);
});

test('the server markup has the same order', () => {
    const base: FirstViewControls = {controls: [fullscreen()], lat: 0, zoom: 10, bearing: 0, colorScheme: 'light', credits: ['Longer credit text', 'Short', 'Short']};
    const html = controlsMarkup(base);
    assert.ok(html.indexOf('Short') < html.indexOf('Longer credit text'));
});
