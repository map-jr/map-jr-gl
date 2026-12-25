// @watergis/maplibre-gl-terradraw: the control of Terra Draw, drawing a line with clicks on the map.
import {MaplibreTerradrawControl} from '@watergis/maplibre-gl-terradraw';
export async function run({map, wait, mouse, icons}) {
    const control = new MaplibreTerradrawControl({modes: ['linestring', 'select'], open: true});
    map.addControl(control, 'top-left');
    await wait(500);
    const icon = icons('[class*="maplibregl-terradraw-add-"]');
    const draw = control.getTerraDrawInstance();
    draw.setMode('linestring');
    await mouse.click(300, 300); await wait(200); await mouse.click(450, 320); await wait(200); await mouse.click(450, 320);
    await wait(500);
    const features = draw.getSnapshot();
    return {ok: features.some(f => f.geometry.type === 'LineString') && icon.ok, detail: `Terra Draw has ${features.length} features after the clicks: ${features.map(f => f.geometry.type).join(', ')}; ${icon.text}`};
}
