// maplibre-transition: animates a paint property of a layer.
import MaplibreTransition from 'maplibre-transition';
export async function run({map, wait}) {
    MaplibreTransition.init(map);
    map.addSource('square', {type: 'geojson', generateId: true, data: {type: 'Polygon', coordinates: [[[-74.01, 40.70], [-74.0, 40.70], [-74.0, 40.71], [-74.01, 40.71], [-74.01, 40.70]]]}});
    map.addLayer({id: 'square', type: 'fill', source: 'square', paint: {'fill-color': '#088', 'fill-opacity': 0.1}});
    // The plugin animates a feature: it sets its feature state and puts `coalesce` of that state into the paint property.
    let feature;
    for (let i = 0; i < 50 && !feature; i++) { await wait(100); [feature] = await map.queryRenderedFeatures({layers: ['square']}); }
    if (!feature) return {ok: false, detail: 'the square was not drawn'};
    map.transition(feature, {duration: 500, paint: {'fill-opacity': [0.1, 1]}});
    await wait(1200);
    const state = map.getFeatureState({source: 'square', id: feature.id}), paint = map.getPaintProperty('square', 'fill-opacity');
    return {ok: state['fill-opacity'] === 1 && JSON.stringify(paint).includes('feature-state'), detail: `after the transition the feature state is ${JSON.stringify(state)} and fill-opacity is ${JSON.stringify(paint)}`};
}
