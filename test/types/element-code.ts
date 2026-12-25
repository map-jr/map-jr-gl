// TypeScript code for the element `<map-jr>` (`@map-jr/map-jr-gl/element`): the events have the type of their `detail` (#5321).
import '@map-jr/map-jr-gl/element';
import type {MapJrElement, MapInstance} from '@map-jr/map-jr-gl/element';

const element: MapJrElement = document.createElement('map-jr');
element.addEventListener('map-ready', event => { const map: MapInstance = event.detail; map.moveTo({zoom: 3}); });
element.addEventListener('map-click', event => console.log(event.detail.lngLat[0], event.detail.features[0]?.layer.id));
element.addEventListener('map-viewchange', event => event.detail.zoom.toFixed(1));
element.addEventListener('map-moveend', event => event.detail.target.state.get().view.zoom);
element.addEventListener('map-styleload', event => event.detail.type);
element.addEventListener('map-error', event => { event.preventDefault(); console.log(event.detail.message); });
element.addEventListener('click', event => event.clientX);
element.addEventListener('own-event', event => event.type);
document.querySelector('map-jr')?.addEventListener('map-hover', event => event.detail.point.x);
// @ts-expect-error: the detail of map-click has no `zoom`
element.addEventListener('map-click', event => event.detail.zoom);
