// deck.gl: its overlay for MapLibre (MapLibreOverlay) as a control, with one layer of points on its own canvas. `add` and
// `remove` are addControl and removeControl, or `plugins` of the main API (plugins.mjs --main).
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ScatterplotLayer} from '@deck.gl/layers';
export async function run({map, wait, add, remove}) {
    const data = [{position: [-74.0065, 40.7085]}, {position: [-74.0, 40.715]}];
    let drawn = 0;
    const overlay = new MapLibreOverlay({interleaved: false, onAfterRender: () => drawn++,
        layers: [new ScatterplotLayer({id: 'points', data, getPosition: d => d.position, getRadius: 120, getFillColor: [230, 50, 50], pickable: true})]});
    await add(overlay);
    await wait(1500);
    const before = drawn;
    map.jumpTo({center: [-74.0, 40.715], zoom: 14, pitch: 40, bearing: 20});
    await wait(1500);
    const canvas = [...map.getContainer().querySelectorAll('canvas')].find(c => c !== map.getCanvas());
    // The point at the map center must be at the center of the deck.gl canvas: its view follows the map.
    const picked = overlay.pickObject({x: map.getContainer().clientWidth / 2, y: map.getContainer().clientHeight / 2, radius: 4});
    await remove(overlay);
    const gone = !map.getContainer().querySelectorAll('canvas')[1];
    return {ok: !!canvas && before > 0 && drawn > before && picked?.object === data[1] && gone,
        detail: `deck.gl canvas: ${!!canvas}; frames drawn: ${before} then ${drawn}; the point at the map center was picked there: ${picked?.object === data[1]}; the canvas is gone after the removal: ${gone}`};
}
