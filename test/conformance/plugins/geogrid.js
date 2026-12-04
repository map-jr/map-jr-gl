// geogrid-maplibre-gl: a grid of meridians and parallels with labels.
import {GeoGrid} from 'geogrid-maplibre-gl';
export async function run({map, wait}) {
    // The plugin adds the grid on `load`, which has passed here, so add() adds it.
    new GeoGrid({map}).add();
    await wait(1000);
    const layers = map.getStyle().layers.filter(l => /geo-grid/.test(l.id)).map(l => l.id);
    const labels = document.querySelectorAll('[class*=geogrid]').length;
    return {ok: layers.length > 0, detail: `the grid has the layers ${layers.join(', ') || 'none'} and ${labels} labels`};
}
