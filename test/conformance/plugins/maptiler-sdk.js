// @maptiler/sdk 5: a wrapper that extends the Map class of `maplibre-gl` and imports many of its classes (the handlers and Style
// among them, #1925). The scenario makes an SDK map with a style of its own (a GeoJSON polygon, so that no MapTiler key and no tile
// server is needed), waits for it to be idle, and checks that it draws the polygon and that the SDK methods work.
import {Map as SdkMap, config} from '@maptiler/sdk';
export async function run({lib, wait}) {
    // The key stays unset. The SDK works without one for a style that is not of MapTiler.
    config.telemetry = false;
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;width:300px;height:300px;z-index:5';
    document.body.append(el);
    const style = {version: 8, sources: {s: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}}}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'poly', type: 'fill', source: 's', paint: {'fill-color': '#ff0000'}}]};
    const map = new SdkMap({container: el, style, center: [0, 0], zoom: 5, forceNoAttributionControl: true, navigationControl: false, geolocateControl: false, scaleControl: false, terrainControl: false, fullscreenControl: false, projectionControl: false, minimapControl: false, halo: false, space: false});
    let failed = null;
    map.on('error', e => { failed = e.error?.message ?? 'error'; });
    await new Promise(r => { map.once('idle', r); setTimeout(r, 20000); });
    const isLib = map instanceof lib.Map, features = map.queryRenderedFeatures({layers: ['poly']}).length;
    map.jumpTo({center: [0.5, 0.5], zoom: 6});
    await wait(500);
    const zoom = map.getZoom();
    const px = map.getCanvas().width > 0;
    map.remove();
    el.remove();
    return {ok: isLib && features > 0 && zoom === 6 && px && !failed,
        detail: `the SDK map is an instance of the Map of the library: ${isLib}; features of the polygon: ${features}; zoom after jumpTo: ${zoom}; error event: ${failed}`};
}
