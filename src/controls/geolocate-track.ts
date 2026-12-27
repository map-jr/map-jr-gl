// What GeolocateControl does with a position, and its `trackUserLocation`, loaded on demand at the first click (see
// controls-more.ts), so that a map does not load it for a button that nobody presses. It follows MapLibre GL JS 6.17.
import type {Map} from '../page/map.ts';
import {cls, toggleClass} from './controls.ts';
import type {GeolocateControl, GeolocateOptions} from './controls-more.ts';

/** `ONCE` and `ONCE_ERROR`: the control has no `trackUserLocation`, and the position of the last click shows. */
type WatchState = 'OFF' | 'ONCE' | 'ONCE_ERROR' | 'WAITING_ACTIVE' | 'ACTIVE_LOCK' | 'ACTIVE_ERROR' | 'BACKGROUND' | 'BACKGROUND_ERROR';
// In a map of the main API (#4364), the position is a point of a live source (see animate.ts, #1870), which glides to
// each new position in GLIDE ms, and the center of the camera follows that point while tracking is locked on it.
const ID = 'map-jr-geolocate', GLIDE = 1000;
// The look of the elements of the compat entry (controls.ts): a dot of 15 px with a white ring of 2 px and a shadow, and
// a circle of #1da1f2 at 20%, whose radius is `r` (the accuracy in pixels at zoom 0, see `draw`) at zoom 0 and doubles
// at each zoom. The accuracy circle lies flat on the map, as in MapLibre GL JS.
const LAYERS = [
    {id: ID + '-accuracy', paint: {'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 0, ['get', 'r'], 24, ['*', ['get', 'r'], 2 ** 24]], 'circle-color': '#1da1f2', 'circle-opacity': 0.2, 'circle-pitch-alignment': 'map'}},
    {id: ID + '-shadow', paint: {'circle-radius': 12.5, 'circle-color': '#000', 'circle-opacity': 0.35, 'circle-blur': 0.48, 'circle-pitch-scale': 'viewport'}},
    {id: ID + '-dot', paint: {'circle-radius': 7.5, 'circle-color': ['case', ['>', ['get', 'stale'], 0.5], '#aaa', '#1da1f2'], 'circle-stroke-width': 2, 'circle-stroke-color': '#fff', 'circle-pitch-scale': 'viewport'}},
];

/**
 * Returns `click()` (one step of the button), `once()` and `failed()` (the position of a control without `trackUserLocation`, and
 * the error in place of it) and `remove()`. `added` says whether the control is still on `map`.
 */
export function tracker(host: GeolocateControl, added: () => boolean, map: Map, b: HTMLButtonElement, o: GeolocateOptions) {
    // Whether the map is one of the main API, whose container has the class `map-jr-glass` of host.ts: the control then draws the position as a live point (see above).
    const live = map.getContainer().classList.contains('map-jr-glass'), showDot = o.showUserLocation !== false, showCircle = o.showAccuracyCircle !== false;
    /** Checks `maxBounds` and fires `outofmaxbounds`, or `geolocate`. Returns false when the position is outside `maxBounds`. */
    const found = (p: GeolocationPosition, move?: boolean) => {
        if (!added()) return false;
        const {longitude: x, latitude: y} = p.coords, m = map.getMaxBounds();
        if (m && (x < m.getWest() || x > m.getEast() || y < m.getSouth() || y > m.getNorth())) { host.fire('outofmaxbounds', {coords: p.coords, timestamp: p.timestamp}); return false; }
        if (move) moveTo(p);
        host.fire('geolocate', {coords: p.coords, timestamp: p.timestamp});
        map.fire('geolocate', {coords: p.coords});
        return true;
    };
    const failed = (err: {code: number; message: string}) => {
        if (!added()) return;
        host.fire('error', {code: err.code, message: err.message});
        // (`onError` of the main API gets it. MapLibre GL JS fires it on the control only, #5456. A browser can leave the message empty.)
        if (!live) return;
        const error = err.message ? new Error(err.message) : new Error(`[map-jr-gl] E95321 geolocate(): the browser gave no position (code ${err.code}). Check that the location service of the device is on, and try again.`);
        map.fire('error', {error: Object.assign(error, {cause: err})});
    };
    const moveTo = (p: GeolocationPosition) => {
        const {longitude: x, latitude: y, accuracy} = p.coords;
        // As in MapLibre GL JS, the events of the move carry `geolocateSource`, so that the tracker does not take this move for the user's (`movestart` of the compat entry fires inside the call).
        const data = {geolocateSource: true}, m = map as unknown as {easeTo(o: object, d: object): void, flyTo(o: object, d: object): void, fitBounds(b: object, o: object, d: object): void};
        if (o.zoom !== undefined) { m.easeTo({duration: 1200, center: [x, y], zoom: Math.max(map.getZoom(), o.zoom)}, data); return; }
        // As in MapLibre GL JS: with zoomToUserAccuracy false, keep the zoom and fly (or ease when linear) with fitBoundsOptions.
        if (o.zoomToUserAccuracy === false) {
            const {linear, maxZoom: _, ...f} = o.fitBoundsOptions ?? {}, c = {...f, center: [x, y] as [number, number], bearing: map.getBearing(), zoom: map.getZoom()};
            if (linear) m.easeTo(c, data); else m.flyTo(c, data);
            return;
        }
        // As in MapLibre GL JS: fit the accuracy circle (meters); a given fitBoundsOptions replaces the default as a whole.
        const r = (accuracy || 0) / 111320, rx = r / Math.max(Math.cos(y * Math.PI / 180), 1e-6);
        m.fitBounds([x - rx, y - r, x + rx, y + r], {bearing: map.getBearing(), ...(o.fitBoundsOptions ?? {maxZoom: 15})}, data);
    };
    let state: WatchState = 'OFF', watch: number | undefined, last: GeolocationPosition | undefined, own = false, dot: HTMLElement | undefined, circle: HTMLElement | undefined, shown = false, following = false;
    const layers = live && showDot ? LAYERS.slice(showCircle ? 0 : 1) : [];
    // (A new style has none of the layers: they are added again.)
    const addLayers = () => {
        if (!map.getSource(ID)) map.addSource(ID, {type: 'geojson', data: {type: 'FeatureCollection', features: []}});
        for (const l of layers) if (!map.getLayer(l.id)) map.addLayer(Object.assign({type: 'circle', source: ID}, l));
    };
    const onStyle = () => { if (shown) addLayers(); };
    const unfollow = () => { if (following) { following = false; map._follow(null, {source: ID, id: 1}); } };
    // The live point is there while tracking is on, also without `showUserLocation`, because the camera follows it.
    const draw = () => {
        if (!last || state === 'OFF') {
            if (shown) { shown = false; map._live(ID, null); for (const l of layers) if (map.getLayer(l.id)) map.removeLayer(l.id); if (map.getSource(ID)) map.removeSource(ID); }
            return;
        }
        const {longitude, latitude, accuracy} = last.coords;
        if (!shown) { shown = true; addLayers(); }
        // (The meters of one pixel at zoom 0 are the circumference of the earth at the latitude over 512 pixels.)
        const r = accuracy ? accuracy * 512 / (40075016.686 * Math.max(Math.cos(latitude * Math.PI / 180), 1e-6)) : 0;
        map._live(ID, {type: 'Feature', id: 1, properties: {r, stale: +state.endsWith('ERROR')}, geometry: {type: 'Point', coordinates: [longitude, latitude]}}, GLIDE);
    };
    // The dot and the accuracy circle of the compat entry are elements over the map that follow the position at every
    // `move` (which a zoom fires too). They show while tracking is on.
    const place = () => {
        if (live) { draw(); return; }
        if (!last || state === 'OFF' || !showDot) { dot?.remove(); circle?.remove(); return; }
        const container = map.getContainer(), ll = [last.coords.longitude, last.coords.latitude] as [number, number], {x, y} = map.project(ll), at = `translate(${x}px,${y}px) translate(-50%,-50%)`;
        // As in MapLibre GL JS 6.17: the diameter is twice the accuracy (meters) over the meters of one pixel, measured over 100 px at the position.
        const accuracy = last.coords.accuracy;
        if (showCircle && accuracy) {
            circle ??= Object.assign(document.createElement('div'), {className: cls(map, 'user-location-accuracy-circle')});
            if (!circle.parentNode) container.appendChild(circle);
            const d = (2 * accuracy * 100 / map.unproject([x, y]).distanceTo(map.unproject([x + 100, y]))).toFixed(2) + 'px';
            Object.assign(circle.style, {width: d, height: d, transform: at});
        } else circle?.remove();
        dot ??= Object.assign(document.createElement('div'), {className: cls(map, 'user-location-dot')});
        if (!dot.parentNode) container.appendChild(dot);
        toggleClass(dot, 'user-location-dot-stale', state.endsWith('ERROR'));
        dot.style.transform = at;
    };
    // The class names of the button are those of MapLibre GL JS (`map-jr-ctrl-geolocate-active`, and `maplibregl-ctrl-geolocate-active` in the compat entry).
    const set = (s: WatchState) => {
        state = s;
        if (s !== 'ACTIVE_LOCK') unfollow();
        for (const [name, on] of [['active', s === 'ACTIVE_LOCK'], ['active-error', s === 'ACTIVE_ERROR'], ['background', s === 'BACKGROUND'], ['background-error', s === 'BACKGROUND_ERROR'], ['waiting', s === 'WAITING_ACTIVE']] as const) toggleClass(b, 'ctrl-geolocate-' + name, on);
        b.setAttribute('aria-pressed', String(s !== 'OFF'));
        place();
    };
    // `own` is set after easeTo, so that the end of an earlier move that easeTo stops does not clear it.
    // In the main API the camera then follows the live point: the move of `moveTo` comes first, and the engine follows the
    // point once that move ends (see `followLive` in animate.ts).
    const follow = (p: GeolocationPosition) => { moveTo(p); own = true; if (live) { following = true; map._follow({source: ID, id: 1}); } };
    const stop = () => { if (watch !== undefined) navigator.geolocation.clearWatch(watch); watch = undefined; set('OFF'); };
    const bg = () => state.startsWith('BACKGROUND');
    const onPosition = (p: GeolocationPosition) => {
        if (state === 'OFF') return;
        last = p;
        if (!found(p)) set(bg() ? 'BACKGROUND_ERROR' : 'ACTIVE_ERROR');
        else if (state === 'BACKGROUND_ERROR') set('BACKGROUND');
        else if (state === 'BACKGROUND' || following) place();
        else { set('ACTIVE_LOCK'); follow(p); }
    };
    const onError = (err: GeolocationPositionError) => {
        // As in MapLibre GL JS, a refused permission turns tracking off and disables the button.
        if (err.code === 1) { stop(); b.disabled = true; }
        else if (state !== 'OFF') set(bg() ? 'BACKGROUND_ERROR' : 'ACTIVE_ERROR');
        failed(err);
    };
    // A move that the control did not start (a drag, the wheel, a call of the application) ends the lock, as in MapLibre GL JS.
    const onUserMove = () => {
        own = false;
        if (state !== 'ACTIVE_LOCK') return;
        set('BACKGROUND'); host.fire('trackuserlocationend'); host.fire('userlocationlostfocus');
    };
    // (A move of the camera that follows the live point is not the user's. A move that ends the follow, such as `moveTo`,
    // can start while the map is moving with the follow, with no `movestart`: the end of the follow ends the lock too.)
    const onMoveStart = (e: object) => { if (!own && !(e as {geolocateSource?: boolean}).geolocateSource && !(following && map._followMoving)) onUserMove(); };
    const onMoveEnd = () => { own = false; };
    // (The end of the follow of the lock: a drag, `moveTo`, or a `follow` of the description that takes the camera.)
    const onFollowEnd = (e: object) => { if (following && (e as {follow?: {source: string}}).follow?.source === ID) { following = false; onUserMove(); } };
    map.on('movestart', onMoveStart); map.on('dragstart', onUserMove); map.on('moveend', onMoveEnd);
    if (live) { map.on('styledata', onStyle); map.on('_followend', onFollowEnd); } else map.on('move', place);
    // (As in MapLibre GL JS, the compat entry shows the dot and the circle at the position of a control without
    // `trackUserLocation` too, #5446. `geolocate()` of the main API shows them while it tracks the position.)
    const show = (s: WatchState) => { state = s; if (!live) place(); };
    return {
        /** Moves the map to `p` and shows it. A position outside `maxBounds` hides the dot and the circle. */
        once(p: GeolocationPosition) {
            last = found(p, true) ? p : undefined;
            show('ONCE');
        },
        /** The request failed: a dot that shows is out of date. */
        failed(err: GeolocationPositionError) {
            if (err.code !== 1) show('ONCE_ERROR');
            failed(err);
        },
        click() {
            switch (state) {
                case 'OFF':
                    set('WAITING_ACTIVE'); host.fire('trackuserlocationstart');
                    watch = navigator.geolocation.watchPosition(onPosition, onError, o.positionOptions);
                    break;
                case 'BACKGROUND': case 'BACKGROUND_ERROR':
                    if (state === 'BACKGROUND' && last) { set('ACTIVE_LOCK'); follow(last); } else set('ACTIVE_ERROR');
                    host.fire('trackuserlocationstart'); host.fire('userlocationfocus');
                    break;
                default:
                    stop(); host.fire('trackuserlocationend');
            }
        },
        remove() {
            if (watch !== undefined) navigator.geolocation.clearWatch(watch);
            watch = undefined; state = 'OFF';
            map.off('movestart', onMoveStart).off('dragstart', onUserMove).off('moveend', onMoveEnd).off('move', place).off('styledata', onStyle).off('_followend', onFollowEnd);
            unfollow(); draw();
            dot?.remove(); circle?.remove();
        },
    };
}
