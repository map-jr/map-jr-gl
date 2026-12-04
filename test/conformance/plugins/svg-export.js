// @versatiles/maplibre-svg-export: renders the map as SVG from the style that getStyle() gives, at its center and zoom.
import {renderToSVG} from '@versatiles/maplibre-svg-export';
export async function run({map}) {
    const {lng, lat} = map.getCenter();
    const text = await renderToSVG({style: map.getStyle(), lon: lng, lat, zoom: map.getZoom(), width: 640, height: 480});
    const paths = (text.match(/<path/g) ?? []).length;
    return {ok: paths > 10, detail: `the SVG has ${text.length} characters and ${paths} paths`};
}
