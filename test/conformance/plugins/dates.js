// @openhistoricalmap/maplibre-gl-dates: filters each layer by a date with `global-state`.
import {filterByDate} from '@openhistoricalmap/maplibre-gl-dates';
export async function run({map, wait}) {
    const layer = map.getStyle().layers.find(l => l.type === 'fill').id;
    filterByDate(map, '2013-04-14');
    await wait(500);
    const filter = map.getFilter(layer);
    return {ok: JSON.stringify(filter ?? null).includes('global-state'), detail: `the filter of ${layer} after filterByDate: ${JSON.stringify(filter).slice(0, 80)}`};
}
