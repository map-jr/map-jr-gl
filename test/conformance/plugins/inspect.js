// @maplibre/maplibre-gl-inspect: the inspect control, switched on, and a popup at a click. The plugin reads the features of a box
// around the click at once. The map has them from the second click on (#5444), so the scenario clicks at two places.
import MaplibreInspect from '@maplibre/maplibre-gl-inspect';
export async function run({lib, map, wait, mouse}) {
    const popup = new lib.Popup({closeButton: false, closeOnClick: false});
    const inspect = new MaplibreInspect({popup, showMapPopup: true, showMapPopupOnHover: false, showInspectMapPopupOnHover: false});
    map.addControl(inspect);
    await wait(500);
    inspect.toggleInspector();
    await wait(2500);
    const open = [];
    for (const [x, y] of [[300, 250], [480, 330]]) {
        popup.remove();
        await mouse.click(x, y);
        await wait(800);
        open.push(popup.isOpen());
    }
    return {ok: open[1], detail: `the inspect view is on; the style has ${map.getStyle().layers.length} layers; the popup of the second click is ${open[1] ? 'open' : 'missing'}`};
}
