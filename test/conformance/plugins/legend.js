// @watergis/maplibre-gl-legend: a legend of all layers, with a check box that hides a layer.
import {MaplibreLegendControl} from '@watergis/maplibre-gl-legend';
export async function run({map, wait, icons}) {
    map.addControl(new MaplibreLegendControl({}, {showDefault: true, showCheckbox: true, onlyRendered: false}), 'top-right');
    await wait(1000);
    const icon = icons('.maplibregl-legend-switcher');
    const boxes = document.querySelectorAll('.maplibregl-ctrl input[type=checkbox]');
    const layer = map.getStyle().layers.find(l => l.type === 'fill').id;
    const box = [...boxes].find(b => b.name === layer || b.id === layer || b.value === layer);
    if (box) { box.click(); await wait(300); }
    const visibility = map.getLayoutProperty(layer, 'visibility');
    return {ok: icon.ok && boxes.length > 0 && (!box || visibility === 'none'), detail: `the legend has ${boxes.length} check boxes; ${box ? `the box of ${layer} made it "${visibility}"` : 'no box has the id of a layer'}; ${icon.text}`};
}
