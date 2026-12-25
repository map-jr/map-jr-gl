// @watergis/maplibre-gl-export: the export control is added to the map. The scenario does not export an image. The
// generator of the plugin reads `map._requestManager._transformRequestFn`, a private member of MapLibre GL JS that the
// compat map has for this plugin (#719), and the scenario does not check that read.
import {MaplibreExportControl} from '@watergis/maplibre-gl-export';
export async function run({map, wait, icons}) {
    map.addControl(new MaplibreExportControl({}), 'top-right');
    await wait(300);
    const icon = icons('.gl-export-control');
    return {ok: !!document.querySelector('[class*=export]') && icon.ok, detail: `the control is in the page (an export of an image is not tested); ${icon.text}`};
}
