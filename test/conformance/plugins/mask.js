// maplibre-gl-mask-plugin: dims the map outside a polygon.
import {createMask} from 'maplibre-gl-mask-plugin';
export async function run({map, wait}) {
    const area = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
    createMask(map, 'mask', area);
    await wait(1000);
    const layers = map.getStyle().layers.filter(l => /mask/.test(l.id)).map(l => l.id);
    const found = layers.length ? (await map.queryRenderedFeatures({layers})).length : 0;
    return {ok: found > 0, detail: `the mask has the layers ${layers.join(', ') || 'none'}, which draw ${found} features`};
}
