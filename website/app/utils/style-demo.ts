// The demo of /styles (components/StyleDemo.vue): the places that suit each style, the settings in the address of the
// page, and the code that makes the map. The settings are those of the home page (utils/home-scenes.ts).
import {stateDefaults, type Camera, type SceneState, type StateKey} from './home-scenes';

export type StyleSettings = Pick<SceneState, 'language' | 'unit' | 'relief' | 'contours' | 'imagery' | 'overlay'>;
export const firstSettings = (): StyleSettings => ({language: '', unit: 'ft', relief: true, contours: true, imagery: 'day', overlay: 'radar'});

/** What the demo shows. `reads` are the properties of the global state that the style reads. */
export interface StyleScene {
    url: string;
    reads: readonly string[];
    settings: StyleSettings;
    scheme: 'light' | 'dark';
    /** 3D terrain: `undefined` for a style with no elevation data, and otherwise whether the ground is in 3D. */
    terrain?: boolean;
    /** The style itself turns the terrain on, or shows the globe. */
    styleTerrain?: boolean;
    styleGlobe?: boolean;
    globe: boolean;
    camera: Camera;
}

const field = (key: StateKey): keyof StyleSettings => key === 'elevation-unit' ? 'unit' : key;
const keys = Object.keys(stateDefaults) as StateKey[];

/** The global state for the map: the properties that the style reads and that differ from their default. */
export function globalStateOf(reads: readonly string[], settings: StyleSettings): Record<string, string | boolean> {
    return Object.fromEntries(keys.filter(key => reads.includes(key) && settings[field(key)] !== stateDefaults[key]).map(key => [key, settings[field(key)]]));
}

const allowed: Record<StateKey, (value: string) => boolean> = {
    language: value => /^[a-z]{2,3}(-[A-Za-z]+)?$/.test(value),
    'elevation-unit': value => value === 'm' || value === 'ft',
    relief: value => value === 'true' || value === 'false',
    contours: value => value === 'true' || value === 'false',
    imagery: value => ['day', 'night', 'auto'].includes(value),
    overlay: value => ['radar', 'atlas', 'none'].includes(value),
};
/** The settings of an address such as `?style=elevation&contours=false`. A value that no control has is left out. */
export function settingsOf(query: Record<string, unknown>): StyleSettings {
    const settings = firstSettings() as Record<string, string | boolean>;
    for (const key of keys) {
        const value = query[key];
        if (typeof value === 'string' && allowed[key](value)) settings[field(key)] = value === 'true' ? true : value === 'false' ? false : value;
    }
    return settings as StyleSettings;
}

export type StylePlace = {id: string; label: string; kind: string; icon: string; camera: Camera};
const cities: StylePlace[] = [
    {id: 'new-york', label: 'Lower Manhattan', kind: '3D buildings', icon: 'i-lucide-building-2', camera: {center: [-74.0119, 40.7069], zoom: 16.2, pitch: 50, bearing: 30}},
    {id: 'los-angeles', label: 'Los Angeles', kind: 'Road shields', icon: 'i-lucide-shield', camera: {center: [-118.25, 34.06], zoom: 11.6}},
    {id: 'tokyo', label: 'Tokyo', kind: 'Rail and transit', icon: 'i-lucide-tram-front', camera: {center: [139.7671, 35.6812], zoom: 14.5}},
    {id: 'cairo', label: 'Cairo', kind: 'Labels in Arabic', icon: 'i-lucide-languages', camera: {center: [31.2243, 30.0459], zoom: 12.2}},
];
const mountains: StylePlace[] = [
    {id: 'matterhorn', label: 'The Matterhorn', kind: 'Peaks and glaciers', icon: 'i-lucide-mountain-snow', camera: {center: [7.6586, 45.9763], zoom: 12.2, pitch: 55, bearing: 25}},
    {id: 'grand-canyon', label: 'The Grand Canyon', kind: 'Canyon', icon: 'i-lucide-mountain', camera: {center: [-112.09, 36.1], zoom: 11.8, pitch: 50, bearing: -10}},
];
const world: StylePlace[] = [
    {id: 'world', label: 'The world', kind: 'World', icon: 'i-lucide-earth', camera: {center: [10, 25], zoom: 1.4}},
    {id: 'europe', label: 'Europe', kind: 'Countries', icon: 'i-lucide-map', camera: {center: [12, 49], zoom: 4}},
    {id: 'himalaya', label: 'The Himalaya', kind: 'Mountain ranges', icon: 'i-lucide-mountain-snow', camera: {center: [84, 30], zoom: 4.6}},
    {id: 'florida', label: 'Florida', kind: 'US states and counties', icon: 'i-lucide-sailboat', camera: {center: [-81.2, 27.6], zoom: 6.6}},
];
const globe: StylePlace[] = [
    {id: 'africa', label: 'Africa and Europe', kind: 'The globe', icon: 'i-lucide-earth', camera: {center: [15, 22], zoom: 1.8}},
    {id: 'nile', label: 'The Nile', kind: 'The Nile', icon: 'i-lucide-waves', camera: {center: [31, 27], zoom: 5}},
    {id: 'bahamas', label: 'The Bahamas', kind: 'Shallow seas', icon: 'i-lucide-sailboat', camera: {center: [-77, 24.3], zoom: 5.6}},
    {id: 'east-asia', label: 'East Asia', kind: 'City lights', icon: 'i-lucide-lightbulb', camera: {center: [128, 36], zoom: 4}},
];
/** The places for a style. The first one is where the demo starts. */
export function placesOf(style: string): StylePlace[] {
    if (style === 'elevation-satellite') return globe;
    if (style.endsWith('-atlas')) return world;
    // The label names what the style shows there: only some styles have 3D buildings, and only Elevation and Elevation
    // Zero have road shields at this zoom level.
    const kinds: Record<string, Partial<StylePlace> | undefined> = {
        'new-york': /^elevation|liberty$/.test(style) ? undefined : {kind: 'City center'},
        'los-angeles': /^elevation(-zero)?$/.test(style) ? undefined : {kind: 'Freeways', icon: 'i-lucide-route'},
    };
    const towns = cities.map(place => ({...place, ...kinds[place.id]}));
    return style === 'elevation' || style === 'elevation-radar' ? [...mountains, ...towns.slice(1)] : towns;
}
/** Two styles with the same places keep the view when the reader changes the style, so that the two can be compared. */
export const placeGroup = (style: string) => style === 'elevation-satellite' ? 'globe' : style.endsWith('-atlas') ? 'world' : 'streets';

const literal = (value: unknown) => typeof value === 'string' ? `'${value}'` : String(value);
const name = (key: string) => /^[a-z]+$/i.test(key) ? key : `'${key}'`;
const object = (values: Record<string, unknown>) => `{${Object.entries(values).map(([key, value]) => `${name(key)}: ${literal(value)}`).join(', ')}}`;

/** The variants of the code, with the labels and the slugs of the docs (website/build/variants.ts). */
export const codeVariants = [{slug: 'main', label: 'Map Jr'}, {slug: 'compat', label: 'MapLibre'}, {slug: 'vue', label: 'Vue'}, {slug: 'react', label: 'React'}] as const;
export type CodeVariant = typeof codeVariants[number]['slug'];

/** The complete code that makes the map of the demo, as lines. */
export function styleCode(scene: StyleScene, variant: CodeVariant): string[] {
    const {center, zoom, pitch, bearing} = scene.camera;
    const at = `[${center.map(value => +value.toFixed(4)).join(', ')}]`;
    const rest: [string, number][] = [['zoom', +zoom.toFixed(1)]];
    if (pitch && Math.round(pitch)) rest.push(['pitch', Math.round(pitch)]);
    if (bearing && Math.round(bearing)) rest.push(['bearing', Math.round(bearing)]);
    const view = `{center: ${at}, ${rest.map(([key, value]) => `${key}: ${value}`).join(', ')}}`;
    const values = globalStateOf(scene.reads, scene.settings);
    const dark = scene.reads.includes('color-scheme') && scene.scheme === 'dark';
    const state = Object.keys(values).length ? object(values) : '';
    const terrain = scene.terrain === undefined || scene.terrain === !!scene.styleTerrain ? '' : scene.terrain ? "{source: 'terrarium'}" : 'null';
    const projection = scene.globe === !!scene.styleGlobe ? '' : `{type: '${scene.globe ? 'globe' : 'mercator'}'}`;
    if (variant === 'main') return [
        "import {createMap} from '@map-jr/map-jr-gl';", '',
        "const map = createMap('map', {",
        `  style: '${scene.url}',`,
        `  initialView: ${view},`,
        ...dark ? ["  colorScheme: 'dark',"] : [],
        ...state ? [`  globalState: ${state},`] : [],
        ...terrain ? [`  terrain: ${terrain},`] : [],
        ...projection ? [`  projection: ${projection},`] : [],
        '});'];
    if (variant === 'compat') {
        const calls = [
            ...Object.entries({...dark ? {'color-scheme': 'dark'} : {}, ...values}).map(([key, value]) => `map.setGlobalStateProperty('${key}', ${literal(value)});`),
            ...terrain ? [`map.setTerrain(${terrain});`] : [],
            ...projection ? [`map.setProjection(${projection});`] : [],
        ];
        return [
            "import {Map} from '@map-jr/map-jr-gl/maplibre-compat';", '',
            'const map = new Map({',
            "  container: 'map',",
            `  style: '${scene.url}',`,
            `  center: ${at},`,
            ...rest.map(([key, value]) => `  ${key}: ${value},`),
            '});',
            ...calls.length ? ["map.on('load', () => {", ...calls.map(call => '  ' + call), '});'] : []];
    }
    const vue = variant === 'vue';
    const bound = (vueName: string, reactName: string, value: string) => vue ? `:${vueName}="${value}"` : `${reactName}={${value}}`;
    const props = [
        `${vue ? 'map-style' : 'mapStyle'}="${scene.url}"`,
        bound('initial-view', 'initialView', view),
        ...dark ? [`${vue ? 'color-scheme' : 'colorScheme'}="dark"`] : [],
        ...state ? [bound('global-state', 'globalState', state)] : [],
        ...terrain ? [bound('terrain', 'terrain', terrain)] : [],
        ...projection ? [bound('projection', 'projection', projection)] : [],
    ];
    if (vue) return [
        '<script setup>', "import {MapJr} from '@map-jr/map-jr-gl/vue';", '</script>', '',
        '<template>', '  <div style="height: 400px">', '    <MapJr', ...props.map(prop => '      ' + prop), '    />', '  </div>', '</template>'];
    return [
        "import {MapJr} from '@map-jr/map-jr-gl/react';", '',
        'export default function App() {', '  return (', '    <div style={{height: 400}}>', '      <MapJr', ...props.map(prop => '        ' + prop), '      />', '    </div>', '  );', '}'];
}
