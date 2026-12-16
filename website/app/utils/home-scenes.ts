// What the map of the home page shows (components/home/HomeMap.vue). The panel beside the map (components/home/HomeDemo.vue)
// has one set of controls, and every control changes one value of the scene (`SceneState`). The scene gives the props of
// `MapJr` (`sceneProps`) and the description of the main API (`@map-jr/map-jr-gl`) that makes the same map, as text
// (`sceneCode`). The camera moves only when the panel asks for it (a projection, a style on a globe, a place).
// The first view of the page is `firstState()` at `firstCamera`: scripts/first-paint.mjs renders that view as the SVG of
// the first paint.
import type {FlightLive, FlightParts} from './home-flights';

export type Camera = {center: [number, number]; zoom: number; bearing?: number; pitch?: number};
/**
 * A click on the map and the view of the map, as components/home/HomeMap.vue reports them. `features` are those of
 * `interactiveLayers` at the point: the planes of the section Flights.
 */
export type HomeClick = {point: {x: number; y: number}; lngLat: [number, number]; features?: readonly {id?: unknown; layer?: unknown}[]};
export type HomeView = {center: [number, number]; zoom: number; bearing: number; pitch: number};
/** What the stage shows: the live map, or the SVG of the server renderer for the same scene. */
export type StageView = 'live' | 'server';
/**
 * The flights while they play (components/home/HomeDemo.vue): the fields of the description that do not change, the data
 * and the follow of each poll, and the space at the bottom of the map that the card of a followed flight covers.
 */
/** The credit of the flight data, as the source `planes` has it (utils/home-flights.ts). */
export const flightAttribution = 'Flight data © <a href="https://www.adsb.lol/docs/open-data/historical">adsb.lol</a>';
export type SceneFlights = {parts: FlightParts; live: FlightLive; padding: number};

const base = 'https://styles.map-jr.org/1/';
export const styleUrl = (id: string) => `${base}${id}.json`;

/** A property of the global state that one or more of the elevation styles read (README of map-jr/map-jr-styles). */
export type StateKey = 'language' | 'elevation-unit' | 'relief' | 'contours' | 'imagery' | 'overlay';
/** The default of each property in the styles. `color-scheme` comes from `colorScheme` and is not listed. */
export const stateDefaults: Record<StateKey, string | boolean> = {language: '', 'elevation-unit': 'ft', relief: true, contours: true, imagery: 'day', overlay: 'radar'};

// The names and the text follow the table of the styles in the README of map-jr/map-jr-styles (/styles); the text is one
// line of the menu of styles. `state` lists the
// properties of the global state that the style reads, `terrain` says that it has the raster-dem source `terrarium`,
// `buildings` that it has the vector source `openmaptiles` with the layer `building`, and `globe` that the style itself
// asks for the globe and draws stars.
export const styleChoices = [
    {id: 'elevation-zero', label: 'Elevation Zero', text: 'Streets and 3D buildings, without terrain.',
        state: ['language'], terrain: false, buildings: true, globe: false},
    {id: 'elevation', label: 'Elevation', text: 'Terrain with hillshade and contour lines.',
        state: ['language', 'elevation-unit', 'relief', 'contours'], terrain: true, buildings: true, globe: false},
    {id: 'elevation-radar', label: 'Elevation Radar', text: 'A gray base for an overlay, with relief.',
        state: ['language', 'elevation-unit', 'relief'], terrain: true, buildings: true, globe: false},
    {id: 'elevation-satellite', label: 'Elevation Satellite', text: "NASA's pictures of day and night on a globe.",
        state: ['language', 'elevation-unit', 'relief', 'imagery', 'overlay'], terrain: false, buildings: false, globe: true},
    {id: 'elevation-atlas', label: 'Elevation Atlas', text: 'An atlas that needs no credit, without streets.',
        state: ['language'], terrain: false, buildings: false, globe: false},
    {id: 'elevation-radar-atlas', label: 'Elevation Radar Atlas', text: 'Elevation Radar that needs no credit.',
        state: ['language', 'elevation-unit', 'relief'], terrain: false, buildings: false, globe: false},
] as const satisfies readonly {id: string; label: string; text: string; state: readonly StateKey[]; terrain: boolean; buildings: boolean; globe: boolean}[];
export type StyleId = typeof styleChoices[number]['id'];
export const styleOf = (id: StyleId) => styleChoices.find(item => item.id === id)!;

// The language codes are those of the names in the tiles (the global state `language` of the elevation styles).
export const languageChoices = [
    {value: '', label: 'Local'},
    {value: 'en', label: 'English'},
    {value: 'de', label: 'Deutsch'},
    {value: 'fr', label: 'Français'},
    {value: 'es', label: 'Español'},
    {value: 'ja', label: '日本語'},
    {value: 'zh', label: '中文'},
    {value: 'ar', label: 'العربية'},
];
// The templates of the markers. Each shows one more thing that a slot can do: fill an attribute ({{color}}), stand in
// the text of the SVG ({{price}}), turn a group (rotate({{heading}})), or set the length of an arc ({{level}}). A slot that `params`
// does not name takes the property of the feature with the same name. Every value comes from a small set, because the
// map draws one image for each different set of values (at most 1000).
export const shapeChoices = [
    {id: 'pin', label: 'Pin', size: 0.6, anchor: 'bottom', slots: '{{color}}',
        svg: '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" stroke-width="1.5" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>'},
    {id: 'price', label: 'Price', size: 1, anchor: 'center', slots: '{{color}}, {{price}}',
        svg: '<svg viewBox="0 0 40 20"><rect x="1" y="1" width="38" height="18" rx="9" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><text x="20" y="14" fill="#fff" font-family="system-ui, sans-serif" font-size="11" font-weight="700" text-anchor="middle">${{price}}</text></svg>'},
    {id: 'heading', label: 'Heading', size: 0.8, anchor: 'center', slots: '{{color}}, {{heading}}',
        svg: '<svg viewBox="0 0 24 24"><g transform="rotate({{heading}} 12 12)"><path fill="{{color}}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" d="M12 2.5 19 20 12 16 5 20z"/></g></svg>'},
    // A ring that fills to the level of the point (0 to 100), with the level in the middle. `pathLength="100"` makes the
    // level the length of the arc. Its color comes from an expression on the level (`levelColor`), not from the kind.
    {id: 'gauge', label: 'Gauge', size: 0.85, anchor: 'center', slots: '{{color}}, {{level}}',
        svg: '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="11.75" fill="#fff" stroke="#e3e1dc" stroke-width="3.5"/><circle cx="14" cy="14" r="11.75" fill="none" stroke="{{color}}" stroke-width="3.5" pathLength="100" stroke-dasharray="{{level}} 100" transform="rotate(-90 14 14)"/><text x="14" y="17.2" fill="#1d1d1f" font-family="system-ui, sans-serif" font-size="8.75" font-weight="700" letter-spacing="-0.3" text-anchor="middle">{{level}}</text></svg>'},
] as const;
// The colors of the five kinds of point, and of a level of the template "gauge" (low, middle, high).
export const kindColors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'] as const;
const levelColor = ['step', ['get', 'level'], '#d6453d', 40, '#e08a1e', 70, '#2e9d5b'];
const byKind = (values: readonly string[]) => ['match', ['get', 'kind'], 0, values[0], 1, values[1], 2, values[2], 3, values[3], values[4]];
/** The most markers that the panel adds. */
export const markerLimit = 200000;
// The projections. The two conic projections are set for the contiguous United States (docs/reference/description.md,
// `projection`): Albers with its defaults, Lambert with the parallels of the example of the reference. Both turn into
// Mercator between zoom 4 and 8. `flat` says that the server renderer draws the projection as Mercator.
export const projectionChoices = [
    {id: 'mercator', label: 'Mercator', flat: false},
    {id: 'globe', label: 'Globe', flat: false},
    {id: 'equal-earth', label: 'Equal Earth', flat: true},
    {id: 'albers', label: 'Albers', flat: true, spec: {center: [-96, 37.5], parallels: [29.5, 45.5]}},
    {id: 'lambert-conformal-conic', label: 'Lambert', flat: true, spec: {center: [-96, 37.5], parallels: [33, 45]}},
] as const;
/** The `projection` of the description for a choice. */
export function projectionSpec(id: typeof projectionChoices[number]['id']): Record<string, unknown> {
    const choice = projectionChoices.find(item => item.id === id)!;
    return {type: id, ...('spec' in choice ? choice.spec : {})};
}
export const roofChoices = [
    {id: 'flat', label: 'Flat'},
    {id: 'hipped', label: 'Hipped'},
    {id: 'dome', label: 'Dome'},
] as const;

/**
 * A group of markers spread evenly over `bounds` ([west, south, east, north]): `total` points, of which the first `count`
 * show, from the generator of `seed`.
 */
export type MarkerBatch = {seed: number; bounds: [number, number, number, number]; total: number; count: number};

export interface SceneState {
    style: StyleId;
    /** The global state of the style, by property. Only the properties that the style reads reach the map. */
    language: string;
    unit: 'm' | 'ft';
    relief: boolean;
    contours: boolean;
    imagery: 'day' | 'night' | 'auto';
    overlay: 'radar' | 'atlas' | 'none';
    projection: typeof projectionChoices[number]['id'];
    /** 3D terrain from the source `terrarium` of the style, when it has one. */
    terrain: boolean;
    exaggeration: number;
    /** The stars and the Milky Way around the globe (`sky`). `stars` starts as the style has it. */
    stars: boolean;
    starIntensity: number;
    milkyWay: number;
    /** A fill-extrusion layer of the page over the buildings of the tiles. */
    buildings: boolean;
    seedColors: boolean;
    rounded: boolean;
    roof: typeof roofChoices[number]['id'];
    /** The groups of markers that the panel added, each around the center of the view at that moment. */
    markers: MarkerBatch[];
    shape: typeof shapeChoices[number]['id'];
    /** The size of a marker, as a factor of the size of its template. */
    markerSize: number;
    /** What a click on the map does: a popup with what is there, or a marker. */
    click: 'popup' | 'marker';
    /** The markers that the visitor added with a click, as positions. */
    clicks: [number, number][];
    /** The replay of real flights over New York (utils/home-flights.ts). */
    flights: boolean;
}
export const firstState = (): SceneState => ({
    style: 'elevation-zero', language: '', unit: 'ft', relief: true, contours: true, imagery: 'day', overlay: 'radar',
    projection: 'mercator', terrain: false, exaggeration: 1, stars: false, starIntensity: 0.6, milkyWay: 0.3,
    buildings: false, seedColors: true, rounded: true, roof: 'flat',
    markers: [], shape: 'pin', markerSize: 1, click: 'popup', clicks: [],
    flights: false,
});

// The first view of the page: San Francisco, where the atlas styles have the detail of the United States (to zoom 10).
// scripts/first-paint.mjs has the same center and zoom.
export const firstCamera: Camera = {center: [-122.33, 37.77], zoom: 10};
export const globeCamera: Camera = {center: [10, 30], zoom: 1.5};
// The places of the panel. Each section that needs a place to show (buildings, terrain, markers) names one of these.
export const homePlaces = {
    'San Francisco': firstCamera,
    'New York': {center: [-74.0119, 40.7069], zoom: 16.5, pitch: 50, bearing: 30},
    Midtown: {center: [-73.9855, 40.7505], zoom: 15.3, pitch: 55, bearing: -20},
    Matterhorn: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
    Tokyo: {center: [139.7671, 35.6812], zoom: 14.5, pitch: 55, bearing: -20},
    'Rio de Janeiro': {center: [-43.1729, -22.9519], zoom: 13.2, pitch: 60, bearing: 150},
    // The air traffic of New York, for the section Flights.
    Flights: {center: [-73.95, 40.72], zoom: 7.6, pitch: 55, bearing: -14},
    // The Nile through Cairo: names in Arabic script with the language "Local".
    Cairo: {center: [31.2243, 30.0459], zoom: 12.2, pitch: 40, bearing: -15},
} satisfies Record<string, Camera>;
// The places of "Fly to" (PlaceChips.vue, as on /ssr): each pill names what the map shows there, and its title names the
// place. `needs` is what the panel turns on when the scene does not show it (components/home/HomeDemo.vue).
export const flightPlaces = [
    {id: 'San Francisco', icon: 'i-lucide-shield', label: 'San Francisco', kind: 'Road shields'},
    {id: 'New York', icon: 'i-lucide-building-2', label: 'Lower Manhattan', kind: '3D buildings'},
    {id: 'Tokyo', icon: 'i-lucide-tram-front', label: 'Tokyo', kind: 'Rail and transit'},
    {id: 'Cairo', icon: 'i-lucide-languages', label: 'Cairo', kind: 'Labels in Arabic', needs: 'local-names'},
    {id: 'Rio de Janeiro', icon: 'i-lucide-sailboat', label: 'Rio de Janeiro', kind: 'Coast and peaks'},
    {id: 'Matterhorn', icon: 'i-lucide-mountain-snow', label: 'The Matterhorn', kind: 'Hillshade and contours', needs: 'contours'},
] as const satisfies readonly {id: keyof typeof homePlaces; icon: string; label: string; kind: string; needs?: string}[];

// Equal Earth is as wide as the Mercator world at the same zoom (512 px at zoom 0). The zoom is the largest one, to 0.1, at which
// 95% of the width of the stage holds the world. Below the width `lg` the stage is as wide as the window, and above it the
// window less the widest panel (31rem, pages/index.vue).
export function equalEarthCamera(): Camera {
    const width = typeof innerWidth !== 'number' ? 1024 : innerWidth < 1024 ? innerWidth : innerWidth - 496;
    return {center: [10, 15], zoom: Math.min(0.9, Math.floor(Math.log2(width * 0.95 / 512) * 10) / 10)};
}
// The contiguous United States in a conic projection: about 58 degrees of longitude take 90% of the width of the stage, at
// most zoom 3.5. Below zoom 4 the zoom gives the scale of Mercator at the latitude of the center (37.5).
function conicCamera(): Camera {
    const width = typeof innerWidth !== 'number' ? 1024 : innerWidth < 1024 ? innerWidth : innerWidth - 496;
    const zoom = Math.log2(width * 0.9 * 360 / 58 / 512 * Math.cos(37.5 * Math.PI / 180));
    return {center: [-96, 38.5], zoom: Math.min(3.5, Math.floor(zoom * 10) / 10)};
}
/** The camera that a projection starts at. */
export const projectionCamera = (projection: SceneState['projection']): Camera =>
    projection === 'globe' ? globeCamera : projection === 'equal-earth' ? equalEarthCamera()
        : projection === 'albers' || projection === 'lambert-conformal-conic' ? conicCamera() : firstCamera;

// The points of each group, made once by a deterministic generator and kept, so that a group that grows frame by frame
// only shows more of them. The points are a jittered grid: the bounds are cut into about `total` cells of the same size,
// and each point lies anywhere in its own cell, so they cover the bounds evenly with no pattern. The cells come in a
// random order, so a growing group fills the whole bounds at once. Each point has a kind (its color), a price, a heading
// and a level for the templates.
const batchPoints = new Map<number, unknown[]>();
function pointOf(index: number, coordinates: [number, number], random: () => number) {
    return {type: 'Feature', properties: {kind: index % 5, price: 10 + 5 * Math.floor(random() * 17), heading: 15 * Math.floor(random() * 24), level: 10 * Math.floor(random() * 11)}, geometry: {type: 'Point', coordinates}};
}
function pointsOfBatch(batch: MarkerBatch) {
    let points = batchPoints.get(batch.seed);
    if (!points) {
        let seed = batch.seed * 7919 + 7;
        const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
        const [west, south, east, north] = batch.bounds;
        const aspect = (east - west) * Math.cos((south + north) / 2 * Math.PI / 180) / (north - south);
        const columns = Math.max(1, Math.round(Math.sqrt(batch.total * aspect))), rows = Math.ceil(batch.total / columns);
        const cells = Array.from({length: columns * rows}, (_, index) => index);
        for (let index = cells.length - 1; index > 0; index--) {
            const other = Math.floor(random() * (index + 1));
            [cells[index], cells[other]] = [cells[other]!, cells[index]!];
        }
        const width = (east - west) / columns, height = (north - south) / rows;
        points = cells.slice(0, batch.total).map((cell, index) =>
            pointOf(index, [west + (cell % columns + random()) * width, south + (Math.floor(cell / columns) + random()) * height], random));
        batchPoints.set(batch.seed, points);
    }
    return points.slice(0, batch.count);
}
// The data of the markers. The same object comes back while the markers stay as they are, so that a change of another
// control does not send the points to the map again.
let markerCache = {key: '', data: undefined as unknown};
function markerData(state: SceneState) {
    const key = state.markers.map(batch => `${batch.seed}:${batch.count}`).join() + '|' + state.clicks.length;
    if (key === markerCache.key) return markerCache.data;
    let seed = 11;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const features = [...state.markers.flatMap(pointsOfBatch), ...state.clicks.map((position, index) => pointOf(index, position, random))];
    markerCache = {key, data: {type: 'FeatureCollection', features}};
    return markerCache.data;
}
/** The number of markers of a scene. */
export const markerCount = (state: SceneState) => state.markers.reduce((sum, batch) => sum + batch.count, 0) + state.clicks.length;

// The buildings of the tiles as a fill-extrusion layer of the page. The source of the style has `geometrySeed: true`, so
// each building has a seed of its own. The style draws its own 3D buildings from zoom 15.5, so the layer keeps the map
// below that zoom.
const buildingColors = ['#e8c37a', '#e39a76', '#86b8a8', '#a3aee0', '#d8d2c6'];
const buildingsMaxZoom = 15.45;
const roofColor = '#8f6f62';
const buildingLayer = (state: SceneState) => ({
    id: 'my-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building',
    // The corners and the roof shape are layout properties. Rounded corners apply only to a flat roof.
    layout: {'fill-extrusion-rounded-corner-distance': state.rounded ? 12 : 0, 'fill-extrusion-roof-shape': state.roof},
    paint: {
        'fill-extrusion-color': state.seedColors ? ['match', ['%', ['get', '$seed'], 5], 0, buildingColors[0], 1, buildingColors[1], 2, buildingColors[2], 3, buildingColors[3], buildingColors[4]] : buildingColors[4],
        'fill-extrusion-height': ['get', 'render_height'],
        'fill-extrusion-base': ['get', 'render_min_height'],
        ...(state.roof === 'flat' ? {} : {'fill-extrusion-roof-color': roofColor}),
    },
});


/** The global state that the map gets: the properties that the style reads and that differ from their default. */
export function sceneGlobalState(state: SceneState): Record<string, unknown> {
    const values: Record<StateKey, unknown> = {language: state.language, 'elevation-unit': state.unit, relief: state.relief, contours: state.contours, imagery: state.imagery, overlay: state.overlay};
    return Object.fromEntries(styleOf(state.style).state.filter(key => values[key] !== stateDefaults[key]).map(key => [key, values[key]]));
}

/** The stars of the scene, as the properties of `sky` that change. `null` keeps the sky of the style. */
export function sceneStars(state: SceneState): Record<string, unknown> | null {
    const style = styleOf(state.style);
    if (!state.stars) return style.globe ? {'star-intensity': 0, 'milky-way-intensity': 0} : null;
    if (style.globe && state.starIntensity === 0.6 && state.milkyWay === 0.3) return null;
    // The stars fade out between zoom 3 and 5, while the globe fills more of the view.
    return {'space-color': '#010b19', 'star-intensity': ['interpolate', ['linear'], ['zoom'], 3, state.starIntensity, 5, 0], 'milky-way-intensity': state.milkyWay};
}

// The images of a scene. The same object comes back while the images stay as they are, so that a new position of the
// flights does not send the images to the map again.
let imageCache: {marker?: string; planes?: Record<string, string>; images?: Record<string, string>} = {};
function sceneImages(marker?: string, planes?: Record<string, string>) {
    if (!marker && !planes) return undefined;
    if (imageCache.marker !== marker || imageCache.planes !== planes) imageCache = {marker, planes, images: {...planes, ...(marker ? {marker} : {})}};
    return imageCache.images;
}

/**
 * The props of `MapJr` for a scene. `styleSky` is the `sky` of the style, once the panel has fetched it: the prop `sky`
 * replaces the whole sky of the style, so the stars are added to it. `flights` are the flights once they play.
 */
export function sceneProps(state: SceneState, styleSky?: Record<string, unknown> | null, flights?: SceneFlights): Record<string, unknown> {
    const style = styleOf(state.style);
    const props: Record<string, unknown> = {mapStyle: styleUrl(state.style)};
    const globalState = sceneGlobalState(state);
    if (Object.keys(globalState).length) props.globalState = globalState;
    if (state.projection !== (style.globe ? 'globe' : 'mercator')) props.projection = projectionSpec(state.projection);
    if (style.terrain) props.terrain = state.terrain ? {source: 'terrarium', exaggeration: state.exaggeration} : null;
    const stars = sceneStars(state);
    if (stars && styleSky !== undefined) props.sky = {...styleSky, ...stars};
    const data: Record<string, unknown> = {}, layers: unknown[] = [];
    let marker: string | undefined;
    if (state.buildings && style.buildings) {
        props.maxZoom = buildingsMaxZoom;
        layers.push(buildingLayer(state));
    }
    if (markerCount(state)) {
        const shape = shapeChoices.find(choice => choice.id === state.shape)!;
        marker = shape.svg;
        data.places = markerData(state);
        const params: Record<string, unknown> = {color: shape.id === 'gauge' ? levelColor : byKind(kindColors)};
        layers.push({id: 'places', type: 'symbol', source: 'places', layout: {
            'icon-image': ['image', 'marker', {params}], 'icon-size': shape.size * state.markerSize, 'icon-anchor': shape.anchor,
            'icon-allow-overlap': true, 'icon-ignore-placement': true,
            // The arrows of "heading" turn with the map.
            ...(shape.id === 'heading' ? {'icon-rotation-alignment': 'map'} : {}),
        }});
    }
    const planes = state.flights ? flights : undefined;
    if (planes) {
        props.sources = planes.parts.sources;
        Object.assign(data, planes.live.data);
        layers.push(...planes.parts.layers);
        props.animations = planes.parts.animations;
        props.interactiveLayers = planes.parts.interactiveLayers;
        if (planes.live.follow) props.follow = planes.live.follow;
        if (planes.padding) props.padding = {bottom: planes.padding};
    }
    const images = sceneImages(marker, planes?.parts.images);
    if (images) props.images = images;
    if (Object.keys(data).length) props.data = data;
    if (layers.length) props.layers = layers;
    // Deep pitch for the 3D scenes.
    props.maxPitch = 85;
    return props;
}

const literal = (value: unknown) => typeof value === 'string' ? `'${value}'` : String(value);
const key = (name: string) => /^[a-z]+$/i.test(name) ? name : `'${name}'`;

/**
 * The description of `@map-jr/map-jr-gl` that makes the map of a scene, as lines of code. `scheme` is the color scheme
 * that the map draws, `view` the view of the map and `followed` the id of the plane that the camera follows. Long values
 * and the data are shortened to a comment, so the text is a sketch and not a program.
 */
export function sceneCode(state: SceneState, scheme: 'light' | 'dark', view: Camera, followed?: string): string[] {
    const style = styleOf(state.style);
    const round = (value: number, digits: number) => +value.toFixed(digits);
    const camera = [`center: [${round(view.center[0], 4)}, ${round(view.center[1], 4)}]`, `zoom: ${round(view.zoom, 1)}`, view.pitch ? `pitch: ${round(view.pitch, 0)}` : '', view.bearing ? `bearing: ${round(view.bearing, 0)}` : ''].filter(Boolean).join(', ');
    const lines = ["const map = createMap('map', {"];
    const add = (line: string) => lines.push('  ' + line);
    add(`style: '${styleUrl(state.style)}',`);
    add(`initialView: {${camera}},`);
    add(`colorScheme: '${scheme}',`);
    const globalState = sceneGlobalState(state);
    if (Object.keys(globalState).length) add(`globalState: {${Object.entries(globalState).map(([name, value]) => `${key(name)}: ${literal(value)}`).join(', ')}},`);
    if (state.projection !== (style.globe ? 'globe' : 'mercator')) add(`projection: ${JSON.stringify(projectionSpec(state.projection)).replace(/"([a-z]+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')},`);
    if (style.terrain && state.terrain) add(`terrain: {source: 'terrarium', exaggeration: ${state.exaggeration}},`);
    else if (style.terrain) add('terrain: null,');
    const stars = sceneStars(state);
    if (stars) add(`sky: {...style.sky, ${state.stars ? `'star-intensity': ${state.starIntensity}, 'milky-way-intensity': ${state.milkyWay}` : "'star-intensity': 0"}},`);
    const count = markerCount(state);
    if (count) {
        const shape = shapeChoices.find(choice => choice.id === state.shape)!;
        add(`images: {${state.flights ? '...planeIcons, ' : ''}marker: '${shape.svg.length > 90 ? shape.svg.slice(0, 60) + '…' : shape.svg}'},  // slots ${shape.slots}`);
    } else if (state.flights) {
        add('images: planeIcons,  // a template for each kind of aircraft, with the slot {{color}}');
    }
    if (state.flights) {
        add('sources: {');
        add(`  planes: {type: 'geojson', attribution: '${flightAttribution}', heightMode: 'absolute', live: {glide: 1000, extrapolate: 3000, trail: {positions: 90}}},  // [lon, lat, meters]`);
        add("  focus: {type: 'geojson', heightMode: 'absolute', live: {glide: 1000, extrapolate: 3000, trail: {positions: 3600}}},  // the followed plane");
        add('},');
    }
    if (count && state.flights) add(`data: {places, planes, focus},  // ${count.toLocaleString('en')} points of places, new planes each second`);
    else if (count) add(`data: {places},  // ${count.toLocaleString('en')} points`);
    else if (state.flights) add('data: {planes, focus},  // new positions of the planes each second');
    const layers: string[] = [];
    if (state.buildings && style.buildings) {
        const parts = [`'fill-extrusion-color': ${state.seedColors ? "['match', ['%', ['get', '$seed'], 5], …]" : `'${buildingColors[4]}'`}`];
        if (state.rounded && state.roof === 'flat') parts.push("'fill-extrusion-rounded-corner-distance': 12");
        if (state.roof !== 'flat') parts.push(`'fill-extrusion-roof-shape': '${state.roof}'`);
        layers.push(`{id: 'my-buildings', type: 'fill-extrusion', source: 'openmaptiles', …},  // ${parts.join(', ')}`);
    }
    if (count) layers.push("{id: 'places', type: 'symbol', source: 'places', layout: {'icon-image': ['image', 'marker', …]}},");
    if (state.flights) {
        layers.push("{id: 'flight-tracks', type: 'line', source: 'planes', …},  // the trail: the last 6 minutes of each plane, at its height");
        layers.push("{id: 'flight-path', type: 'line', source: 'focus', …},  // the whole track of the followed plane");
        layers.push("{id: 'flight-ring', type: 'circle', source: 'focus', …},");
        layers.push("{id: 'flight-planes', type: 'symbol', source: 'planes', layout: {'symbol-height-offset': ['get', 'h'], 'symbol-height-anchor': 'absolute', 'icon-image': ['image', ['get', 'shape'], {params: {color: ['get', 'color']}}], …}},");
        layers.push("{id: 'flight-focus', type: 'symbol', source: 'focus', …}, {id: 'flight-callsigns', …},");
    }
    if (layers.length) {
        add('layers: [');
        for (const layer of layers) add('  ' + layer);
        add('],');
    }
    if (state.flights) {
        add("animations: [{layer: 'flight-ring', paint: {'circle-radius': [12, 40], 'circle-stroke-opacity': [0.95, 0]}, duration: 1700}],");
        add("interactiveLayers: ['flight-planes'],");
        if (followed) add(`follow: {source: 'planes', id: '${followed}', duration: 1600, zoom: …},  // flies to the plane; a drag ends it (onFollowEnd)`);
    }
    if (state.click === 'popup') {
        add(`onClick: async ({point, lngLat${state.flights ? ', features' : ''}}) => {`);
        if (state.flights) add('  if (features.length) return followPlane(features[0]);  // sets follow');
        add('  const features = await map.queryFeatures(point);');
        add('  const height = await map.queryElevation(lngLat);');
        add('  showPopup(lngLat, features, height);');
        add('},');
    } else {
        add(state.flights ? 'onClick: ({lngLat, features}) => features.length ? followPlane(features[0]) : addMarker(lngLat),' : 'onClick: ({lngLat}) => addMarker(lngLat),  // a new point in data.places');
    }
    lines.push('});');
    return lines;
}
