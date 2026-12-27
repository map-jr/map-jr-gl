// The members of `Marker` and `Popup` that only MapLibre GL JS has, and the main API does not use, are in the file of the
// compat entry and not in the chunk that both entries load (#4686).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const dist = new URL('../../dist/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, dist), 'utf8');

test('the chunk of the map has no member of Marker or Popup that only the compat entry uses', () => {
    const shared = readdirSync(dist).filter(f => /^map-jr-gl-map-[\w-]+\.js$/.test(f)), compat = read('map-jr-gl-maplibre-compat.js');
    assert.ok(shared.length > 0, 'dist/ has no chunk map-jr-gl-map-*.js: run pnpm build');
    for (const name of ['getRotationAlignment', 'setPitchAlignment', 'getMaxWidth', 'toggleClassName', 'isDraggable']) {
        for (const f of shared) assert.ok(!read(f).includes(name + '('), `${f} has ${name}`);
        assert.ok(compat.includes(name + '('), `map-jr-gl-maplibre-compat.js has no ${name}`);
    }
});

test('the chunk of the map has no listeners of layers and no updateData(), which only the compat entry has (#2861)', () => {
    const shared = readdirSync(dist).filter(f => /^map-jr-gl-map-[\w-]+\.js$/.test(f)), compat = read('map-jr-gl-maplibre-compat.js');
    for (const name of ['updateData', 'updateImage']) {
        for (const f of shared) assert.ok(!read(f).includes(name), `${f} has ${name}`);
        assert.ok(compat.includes(name), `map-jr-gl-maplibre-compat.js has no ${name}`);
    }
});

test('the compat Popup has no getBox, which MapLibre GL JS does not have (#4689)', () => {
    assert.ok(!read('map-jr-gl-maplibre-compat.js').includes('getBox('), 'map-jr-gl-maplibre-compat.js has getBox');
});
