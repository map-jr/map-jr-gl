// maplibre-gl-layer-control: a panel with the visibility of each layer.
import {LayerControl} from 'maplibre-gl-layer-control';
export async function run({map, wait}) {
    map.addSource('square', {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-74.01, 40.70], [-74.0, 40.70], [-74.0, 40.71], [-74.01, 40.71], [-74.01, 40.70]]]}});
    map.addLayer({id: 'my-layer', type: 'fill', source: 'square', paint: {'fill-color': '#088', 'fill-opacity': 0.5}});
    map.addControl(new LayerControl({collapsed: false, layers: ['my-layer']}), 'top-right');
    await wait(1000);
    const box = document.querySelector('.layer-control-checkbox'); // (the panel is a child of the map's container)
    if (box) { box.click(); await wait(300); }
    const visibility = map.getLayoutProperty('my-layer', 'visibility');
    return {ok: !!box && visibility === 'none', detail: `the panel has a check box: ${!!box}; my-layer after a click: ${visibility}`};
}
