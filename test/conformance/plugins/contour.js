// maplibre-contour: a DemSource that registers a protocol, and a vector source of contour lines from it.
import mlcontour from 'maplibre-contour';
export async function run({lib, map, wait}) {
    const dem = new mlcontour.DemSource({url: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', encoding: 'terrarium', maxzoom: 12, worker: true});
    dem.setupMaplibre(lib);
    map.jumpTo({center: [7.66, 45.98], zoom: 12});
    map.addSource('contours', {type: 'vector', tiles: [dem.contourProtocolUrl({thresholds: {11: [200, 1000], 12: [100, 500], 14: [50, 200]}, elevationKey: 'ele', levelKey: 'level', contourLayer: 'contours'})], maxzoom: 15});
    map.addLayer({id: 'contour-lines', type: 'line', source: 'contours', 'source-layer': 'contours', paint: {'line-color': '#f0f', 'line-width': 1}});
    let found = 0;
    for (let i = 0; i < 100 && !found; i++) { await wait(200); found = (await map.queryRenderedFeatures({layers: ['contour-lines']})).length; }
    return {ok: found > 0, detail: `a layer of the contour source draws ${found} lines`};
}
