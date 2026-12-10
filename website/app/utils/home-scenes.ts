// What the map of the home page shows (components/home/HomeMap.vue). The panel beside the map (components/home/HomeDemo.vue)
// has seven demos. Each demo has its own choices, a camera, the props of `MapJr` that the choices give, and the description
// of the main API (`@map-jr/map-jr-gl`) that makes the same map, as text. The first view of the page is the demo "styles"
// with its first choices: scripts/first-paint.mjs renders that view as the SVG of the first paint.
export type Camera = {center: [number, number]; zoom: number; bearing?: number; pitch?: number};
/** A click on the map and the view of the map, as components/home/HomeMap.vue reports them. */
export type HomeClick = {point: {x: number; y: number}; lngLat: [number, number]};
export type HomeView = {center: [number, number]; zoom: number; bearing: number; pitch: number};
/** What the stage shows: the live map, or the SVG of the server renderer for the same scene. */
export type StageView = 'live' | 'server';
export type DemoId = 'styles' | 'markers' | 'terrain' | 'buildings' | 'camera' | 'worker' | 'query';

const base = 'https://styles.map-jr.org/1/';
export const flatStyle = base + 'elevation-zero.json';
const terrainStyle = base + 'elevation.json';

// The names and the text follow the table of the styles in the README of map-jr/map-jr-styles (/styles). `short` is one
// line at the width of a phone.
export const styleChoices = [
    {id: 'elevation-zero', label: 'Elevation Zero', short: 'Streets and 3D buildings, without terrain.',
        text: 'A street map with 3D buildings, without elevation tiles: no hillshade, contour lines or 3D terrain.'},
    {id: 'elevation', label: 'Elevation', short: 'Terrain with hillshade and contour lines.',
        text: 'A full-color terrain map with hillshade, contour lines and the names of mountain ranges.'},
    {id: 'elevation-radar', label: 'Elevation Radar', short: 'A gray base for an overlay, with relief.',
        text: 'A neutral gray base for an overlay, such as a choropleth or snowfall, with relief and peaks for context.'},
    {id: 'elevation-atlas', label: 'Elevation Atlas', short: 'An atlas that needs no credit, without streets.',
        text: 'An atlas from data in the public domain, so the map needs no credit. It has no streets or buildings, and its detail ends at about zoom 9 (zoom 10 in the United States).'},
    {id: 'elevation-radar-atlas', label: 'Elevation Radar Atlas', short: 'Elevation Radar that needs no credit.',
        text: 'Elevation Radar on the data of Elevation Atlas: a gray base with relief and peaks that needs no credit, without streets.'},
] as const;
// The language codes are those of the names in the tiles (the global state `language` of the elevation styles).
export const languageChoices = [
    {id: '', label: 'Local'},
    {id: 'en', label: 'English'},
    {id: 'ja', label: '日本語'},
] as const;
export const countChoices = [1000, 10000, 100000] as const;
export const shapeChoices = [
    {id: 'pin', label: 'Pin', size: 0.6, anchor: 'bottom',
        svg: '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>'},
    {id: 'dot', label: 'Dot', size: 1, anchor: 'center',
        svg: '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>'},
    {id: 'diamond', label: 'Diamond', size: 1, anchor: 'center',
        svg: '<svg viewBox="0 0 14 14"><path fill="{{color}}" stroke="#fff" stroke-width="1.5" d="M7 1.2 12.8 7 7 12.8 1.2 7z"/></svg>'},
] as const;
// Each palette has a color for each of the five kinds of point.
export const paletteChoices = [
    {id: 'signs', label: 'Five colors', colors: ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e']},
    {id: 'survey', label: 'One hue', colors: ['#f5ab87', '#ee8a5c', '#d95f30', '#b4441c', '#752f18']},
] as const;
export const exaggerationChoices = [1, 1.5, 2] as const;
export const projectionChoices = [
    {id: 'mercator', label: 'Mercator'},
    {id: 'globe', label: 'Globe'},
    {id: 'equal-earth', label: 'Equal Earth'},
] as const;

export interface DemoState {
    style: typeof styleChoices[number]['id'];
    language: string;
    projection: typeof projectionChoices[number]['id'];
    /** The demo "buildings": a color for each building from its seed, rounded corners, and the shape of the roofs. */
    seedColors: boolean;
    rounded: boolean;
    roof: typeof roofChoices[number]['id'];
    count: number;
    shape: typeof shapeChoices[number]['id'];
    palette: typeof paletteChoices[number]['id'];
    /** The size of a marker, as a factor of the size of its template. */
    markerSize: number;
    /** The markers that the visitor added with a click, as positions. */
    added: [number, number][];
    terrain: boolean;
    contours: boolean;
    exaggeration: number;
    unit: 'm' | 'ft';
    /** The position of the last click of the demo "query". */
    picked: [number, number] | null;
}
export const firstState = (): DemoState => ({style: 'elevation-zero', language: '', projection: 'mercator', seedColors: true, rounded: true, roof: 'flat', count: 10000, shape: 'pin', palette: 'signs', markerSize: 1, added: [], terrain: true, contours: true, exaggeration: 1.5, unit: 'm', picked: null});

const newYork: [number, number] = [-74.0065, 40.7085];
// The first view of the page: San Francisco, where the atlas styles have the detail of the United States (to zoom 10).
// scripts/first-paint.mjs has the same center and zoom.
export const firstCamera: Camera = {center: [-122.33, 37.77], zoom: 10};
const cameras = {
    globe: {center: [10, 30], zoom: 1.5},
    'equal-earth': {center: [10, 15], zoom: 0.9},
    buildings: {center: [-73.9855, 40.7505], zoom: 15.3, pitch: 55, bearing: -20},
    markers: {center: newYork, zoom: 11.4},
    terrain: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
    // elevation-zero fades its 3D buildings in from zoom 15.5 to 16.5, so the demo starts where they are whole.
    camera: {center: [-74.0119, 40.7069], zoom: 16.5, pitch: 50, bearing: 30},
    // Midtown Manhattan: dense, tall 3D buildings in each width of the stage, so the map has work while the page is blocked.
    worker: {center: [-73.9845, 40.757], zoom: 16.5, pitch: 60, bearing: 30},
    query: {center: [8.3093, 47.0502], zoom: 12.6},
} satisfies Record<string, Camera>;
// The places of the demo "camera".
export const placeChoices: {label: string; camera: Camera}[] = [
    {label: 'New York', camera: cameras.camera},
    {label: 'Tokyo', camera: {center: [139.7671, 35.6812], zoom: 14.5, pitch: 55, bearing: -20}},
    {label: 'Rio de Janeiro', camera: {center: [-43.1729, -22.9519], zoom: 13.2, pitch: 60, bearing: 150}},
    {label: 'Lucerne', camera: {center: [8.3093, 47.0502], zoom: 13.2, pitch: 0, bearing: 0}},
];

// Equal Earth is as wide as the Mercator world at the same zoom (512 px at zoom 0). The zoom is the largest one, to 0.1, at which
// 95% of the width of the stage holds the world. Below the width `lg` the stage is as wide as the window, and above it the
// window less the widest panel (31rem, pages/index.vue). The zoom of `cameras` is the limit for a wide window.
const equalEarthCameras = new Map<number, Camera>();
function equalEarth(): Camera {
    const width = typeof innerWidth !== 'number' ? 1024 : innerWidth < 1024 ? innerWidth : innerWidth - 496;
    const zoom = Math.min(cameras['equal-earth'].zoom, Math.floor(Math.log2(width * 0.95 / 512) * 10) / 10);
    let camera = equalEarthCameras.get(zoom);
    if (!camera) equalEarthCameras.set(zoom, camera = {...cameras['equal-earth'], zoom});
    return camera;
}

/** The camera of a demo. The same object comes back while the choices that move the camera stay as they are. */
export function demoCamera(id: DemoId, state: DemoState): Camera {
    if (id === 'styles' && state.projection === 'equal-earth') return equalEarth();
    if (id === 'styles') return state.projection === 'mercator' ? firstCamera : cameras.globe;
    return cameras[id];
}

// Points around New York, each of one of five kinds. The generator is deterministic, so a visit always shows the same
// points, and the points of a count are made once.
const pointSets = new Map<number, unknown>();
function markerData(count: number) {
    let data = pointSets.get(count);
    if (data) return data;
    let seed = 7;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const features = Array.from({length: count}, (_, index) => {
        const radius = Math.sqrt(random()) * 0.35, angle = random() * 2 * Math.PI;
        return {type: 'Feature', properties: {kind: index % 5}, geometry: {type: 'Point', coordinates: [newYork[0] + radius * Math.cos(angle) * 1.3, newYork[1] + radius * Math.sin(angle)]}};
    });
    pointSets.set(count, data = {type: 'FeatureCollection', features});
    return data;
}
const pointsOf = (positions: [number, number][]) => ({type: 'FeatureCollection', features: positions.map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))});
// The mark of the last click of the demo "query": a ring in the survey color.
const pickSvg = '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="8" fill="none" stroke="#fff" stroke-width="5"/><circle cx="11" cy="11" r="8" fill="none" stroke="#b4441c" stroke-width="2.5"/><circle cx="11" cy="11" r="2" fill="#b4441c"/></svg>';
const colorOfKind = (colors: readonly string[]) => ['match', ['get', 'kind'], 0, colors[0], 1, colors[1], 2, colors[2], 3, colors[3], colors[4]];

// The demo "buildings": the buildings of the tiles as a fill-extrusion layer of the page. The source of the style has
// `geometrySeed: true`, so each building has a seed of its own, also where the tiles merge buildings into one feature. The
// style draws its own 3D buildings from zoom 15.5, so the demo keeps the map below that zoom.
const buildingColors = ['#e8c37a', '#e39a76', '#86b8a8', '#a3aee0', '#d8d2c6'];
const buildingsMaxZoom = 15.45;
const roofColor = '#8f6f62';
export const roofChoices = [
    {id: 'flat', label: 'Flat'},
    {id: 'hipped', label: 'Hipped'},
    {id: 'dome', label: 'Dome'},
] as const;
const buildingLayer = (state: DemoState) => ({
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

/** The props of `MapJr` for a demo. A prop that a demo does not name is not set. */
export function demoProps(id: DemoId, state: DemoState): Record<string, unknown> {
    if (id === 'styles') {
        return {
            mapStyle: `${base}${state.style}.json`,
            ...(state.language ? {globalState: {language: state.language}} : {}),
            ...(state.projection !== 'mercator' ? {projection: {type: state.projection}} : {}),
        };
    }
    if (id === 'markers') {
        const shape = shapeChoices.find(choice => choice.id === state.shape)!;
        const palette = paletteChoices.find(choice => choice.id === state.palette)!;
        const layout = {'icon-anchor': shape.anchor, 'icon-allow-overlap': true, 'icon-ignore-placement': true};
        return {
            mapStyle: flatStyle,
            images: {marker: shape.svg},
            data: {places: markerData(state.count), yours: pointsOf(state.added)},
            layers: [
                {id: 'places', type: 'symbol', source: 'places', layout: {...layout, 'icon-image': ['image', 'marker', {params: {color: colorOfKind(palette.colors)}}], 'icon-size': shape.size * state.markerSize}},
                // The markers of the visitor: the same template in one color, twice the size.
                {id: 'yours', type: 'symbol', source: 'yours', layout: {...layout, 'icon-image': ['image', 'marker', {params: {color: '#1d1d1f'}}], 'icon-size': shape.size * state.markerSize * 2}},
            ],
        };
    }
    if (id === 'terrain') {
        return {
            mapStyle: terrainStyle,
            // The style draws contour lines in feet or in meters, and the global state `contours` turns them on and off.
            globalState: {'elevation-unit': state.unit, contours: state.contours},
            ...(state.terrain ? {terrain: {source: 'terrarium', exaggeration: state.exaggeration}} : {}),
        };
    }
    if (id === 'buildings') return {mapStyle: flatStyle, maxZoom: buildingsMaxZoom, layers: [buildingLayer(state)]};
    if (id === 'camera' || id === 'worker') return {mapStyle: flatStyle, maxPitch: 85};
    if (id === 'query') {
        return {
            mapStyle: terrainStyle,
            globalState: {'elevation-unit': 'm'},
            images: {pick: pickSvg},
            data: {picked: pointsOf(state.picked ? [state.picked] : [])},
            layers: [{id: 'picked', type: 'symbol', source: 'picked', layout: {'icon-image': 'pick', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}],
        };
    }
    return {mapStyle: flatStyle};
}

/**
 * The description of `@map-jr/map-jr-gl` that makes the map of a demo, as lines of code. `scheme` is the color scheme
 * that the map draws. Long values are shortened to a comment, so the text is a sketch and not a program.
 */
export function demoCode(id: DemoId, state: DemoState, scheme: 'light' | 'dark'): string[] {
    const camera = demoCamera(id, state);
    const view = [`center: [${camera.center.join(', ')}]`, `zoom: ${camera.zoom}`, camera.pitch ? `pitch: ${camera.pitch}` : '', camera.bearing ? `bearing: ${camera.bearing}` : ''].filter(Boolean).join(', ');
    const lines = ["createMap('map', {"];
    const add = (line: string) => lines.push('  ' + line);
    if (id === 'styles') {
        add(`style: '${base}${state.style}.json',`);
        add(`initialView: {${view}},`);
        add(`colorScheme: '${scheme}',`);
        if (state.language) add(`globalState: {language: '${state.language}'},`);
        if (state.projection !== 'mercator') add(`projection: {type: '${state.projection}'},`);
    } else if (id === 'markers') {
        const shape = shapeChoices.find(choice => choice.id === state.shape)!;
        const palette = paletteChoices.find(choice => choice.id === state.palette)!;
        add(`style: '${flatStyle}',`);
        add(`initialView: {${view}},`);
        add(`images: {marker: '<svg…><${shape.id === 'dot' ? 'circle' : 'path'} fill="{{color}}" …/></svg>'},`);
        add(`data: {places${state.added.length ? ', yours' : ''}},  // ${state.count.toLocaleString('en')} points${state.added.length ? ` and ${state.added.length} of yours` : ''}`);
        add('layers: [{');
        add("  id: 'places', type: 'symbol', source: 'places',");
        add('  layout: {');
        add("    'icon-image': ['image', 'marker', {params: {color:");
        add(`      ['match', ['get', 'kind'], 0, '${palette.colors[0]}', 1, '${palette.colors[1]}', …]}}],`);
        if (state.markerSize !== 1) add(`    'icon-size': ${+(shape.size * state.markerSize).toFixed(2)},`);
        add("    'icon-allow-overlap': true,");
        add('  },');
        add('}],');
    } else if (id === 'terrain') {
        add(`style: '${terrainStyle}',`);
        add(`initialView: {${view}},`);
        add(`globalState: {'elevation-unit': '${state.unit}', contours: ${state.contours}},`);
        if (state.terrain) add(`terrain: {source: 'terrarium', exaggeration: ${state.exaggeration}},`);
    } else if (id === 'buildings') {
        add(`style: '${flatStyle}',  // its source has geometrySeed: true`);
        add(`initialView: {${view}},`);
        add(`maxZoom: ${buildingsMaxZoom},`);
        add('layers: [{');
        add("  id: 'my-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building',");
        if (state.rounded || state.roof !== 'flat') {
            add('  layout: {');
            if (state.rounded) add("    'fill-extrusion-rounded-corner-distance': 12,");
            if (state.roof !== 'flat') add(`    'fill-extrusion-roof-shape': '${state.roof}',`);
            add('  },');
        }
        add('  paint: {');
        if (state.seedColors) add(`    'fill-extrusion-color': ['match', ['%', ['get', '$seed'], 5], 0, '${buildingColors[0]}', …],`);
        else add(`    'fill-extrusion-color': '${buildingColors[4]}',`);
        add("    'fill-extrusion-height': ['get', 'render_height'],");
        add("    'fill-extrusion-base': ['get', 'render_min_height'],");
        if (state.roof !== 'flat') add(`    'fill-extrusion-roof-color': '${roofColor}',`);
        add('  },');
        add('}],');
    } else if (id === 'camera') {
        lines[0] = "const map = createMap('map', {";
        add(`style: '${flatStyle}',`);
        add(`initialView: {${view}},`);
        add('maxPitch: 85,');
        lines.push('});', '', '// A slider sets one value of the view, and a place is a flight.', 'map.moveTo({pitch: 70});', 'map.moveTo({center: [139.7671, 35.6812], zoom: 14.5, fly: {preload: true}, duration: 5000});', '', '// The state of the map is a store.', 'map.state.subscribe(state => state.view, view => show(view));');
        return lines;
    } else if (id === 'worker') {
        lines[0] = "const map = createMap('map', {";
        add(`style: '${flatStyle}',`);
        add(`initialView: {${view}},`);
        add("renderer: 'auto',  // the default: a worker where the browser can draw there");
        lines.push('});', '', '// The thread that draws the map.', 'map.state.subscribe(state => state.renderer, renderer => show(renderer));');
        return lines;
    } else {
        lines[0] = "const map = createMap('map', {";
        add(`style: '${terrainStyle}',`);
        add(`initialView: {${view}},`);
        add('onClick: async ({point, lngLat}) => {');
        add('  const features = await map.queryFeatures(point);');
        add('  const height = await map.queryElevation(lngLat);');
        add('  show(features, height);');
        add('},');
    }
    lines.push('});');
    return lines;
}
