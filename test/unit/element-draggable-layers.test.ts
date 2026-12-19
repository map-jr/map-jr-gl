// The attribute `interactive-layers` of `<map-jr>` writes a draggable entry of `interactiveLayers` as `id:draggable` (#4875),
// and the server renderer writes the same form.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readAttribute} from '../../src/page/element-attributes.ts';
import {renderElement} from '../../src/server.ts';

test('the attribute interactive-layers reads an id with :draggable as a draggable entry', () => {
    assert.deepEqual(readAttribute('l', ' route  stops:draggable '), ['route', {layer: 'stops', draggable: true}]);
});

test('renderElement writes a draggable entry of interactiveLayers as id:draggable, and an object without draggable as its id', async () => {
    const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    const html = await renderElement({style, initialView: {center: [0, 0], zoom: 2}, interactiveLayers: ['route', {layer: 'stops', draggable: true}, {layer: 'areas'}]} as any, {width: 100, height: 100});
    assert.match(html, /interactive-layers="route stops:draggable areas"/);
});
