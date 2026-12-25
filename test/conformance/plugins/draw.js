// @mapbox/mapbox-gl-draw: add a polygon, select it with a click, move it with a drag. `add` and `remove` are addControl and
// removeControl, or `plugins` of the main API (plugins.mjs --main).
import MapboxDraw from '@mapbox/mapbox-gl-draw';
export async function run({map, mouse, wait, icons, add, remove}) {
    const draw = new MapboxDraw({displayControlsDefault: false, controls: {polygon: true, trash: true}});
    await add(draw);
    const icon = icons('.mapbox-gl-draw_ctrl-draw-btn');
    const c = map.getCenter(), d = 0.004;
    const [id] = draw.add({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]}});
    await wait(1500);
    const p = map.project(c), before = map.getCenter();
    await mouse.click(p.x, p.y);
    await wait(300);
    const selected = draw.getSelectedIds().length;
    await mouse.drag(p.x, p.y, p.x + 60, p.y + 40);
    await wait(500);
    const moved = draw.get(id).geometry.coordinates[0][0][0] !== c.lng - d, panned = Math.abs(map.getCenter().lng - before.lng) > 1e-9;
    const added = draw.getAll().features.length;
    await remove(draw);
    const gone = !map.getContainer().querySelector('[class*="mapbox-gl-draw_"]') && !map.getStyle().layers.some(l => l.id.startsWith('gl-draw'));
    return {ok: selected === 1 && moved && !panned && gone && icon.ok, detail: `added ${added}, selected by a click: ${selected}, moved by a drag: ${moved}, the map panned: ${panned}, the buttons and layers are gone after the removal: ${gone}, ${icon.text}`};
}
