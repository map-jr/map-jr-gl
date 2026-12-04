// @nazka/map-gl-js-spiderfy: spreads the points of a cluster when it is clicked.
import Spiderfy from '@nazka/map-gl-js-spiderfy';
export async function run({map, wait, mouse}) {
    const points = Array.from({length: 12}, (_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]}}));
    map.addSource('points', {type: 'geojson', data: {type: 'FeatureCollection', features: points}, cluster: true});
    map.addLayer({id: 'markers', type: 'symbol', source: 'points', layout: {'text-field': ['coalesce', ['get', 'point_count_abbreviated'], 'x'], 'text-font': ['Noto Sans Regular'], 'text-allow-overlap': true}}); // (the plugin takes only a symbol layer)
    const spiderfy = new Spiderfy(map, {forceSpiderifyMinZoom: 1}); // (0 turns the option off: a click then zooms in)
    spiderfy.applyTo('markers');
    await wait(1000);
    const at = map.project([-74.0065, 40.7085]), seen = (await map.queryRenderedFeatures([at.x, at.y], {layers: ['markers']})).length;
    await mouse.click(at.x, at.y);
    await wait(800);
    const added = map.getStyle().layers.filter(l => /spiderfy/i.test(l.id)).length + Object.keys(map.getStyle().sources).filter(s => /spiderfy/i.test(s)).length;
    return {ok: added > 0, detail: `the cluster is drawn (${seen} features at its point); layers and sources of the spread cluster after a click: ${added}; zoom ${map.getZoom().toFixed(1)}`};
}
