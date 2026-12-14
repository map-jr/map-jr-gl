<!--
  The view "Server render" of the home page: the SVG that the server renderer (`renderToSVG` of `@map-jr/map-jr-gl/server`)
  draws for the scene and the view of the live map, in place of the map, so that a visitor can compare the two. The renderer
  runs in the browser, and its file loads with `import()` when the visitor first chooses this view, so the first load of the
  page does not have it.

  `mapProps` are the props of the live map (utils/home-scenes.ts), `view` is the view of the map (`camera` until the map
  reports one), and `scheme` its color scheme. Without `tuned`, the render leaves out the settings that the layers of the
  style carry for the server render (`map-jr:ssr` in their metadata: `overrides: false`), so it draws every layer as the
  map does. With `tuned`, it applies them, as the first view of a page does.

  The SVG is shown as an image of a blob URL, so its markup does not enter the page, and the render embeds the raster tiles
  (`inlineImages`), which an image cannot load. The render follows a change of each prop, after a pause, and an older
  render that ends later is dropped. It renders only while `active` (the page keeps the component after its first use).

  A picture of an older scene is hidden while the new render runs (`stale`). The cache holds the two renders of one scene (the props, the view and the size), without and with `tuned`, so a switch
  between them, or back from the live map, shows the SVG at once. A change of the scene empties it. A scene that the renderer draws in another way gets one line that says how (`note`),
  and a render that fails shows its message in place of the SVG.
-->
<script setup lang="ts">
import type {Camera, HomeView} from '~/utils/home-scenes';

const props = defineProps<{mapProps: Record<string, unknown>; view?: HomeView; camera: Camera; scheme: 'light' | 'dark'; tuned?: boolean; active?: boolean}>();

const root = useTemplateRef<HTMLElement>('root');
const url = ref('');
const status = ref<'rendering' | 'done' | 'failed'>('rendering');
const failure = ref('');

// What the renderer draws in another way than the map, for the props of a scene (docs/reference/server.md).
const note = computed(() => {
    const projection = (props.mapProps.projection as {type?: string} | undefined)?.type;
    const flat = {'equal-earth': 'Equal Earth', albers: 'Albers', 'lambert-conformal-conic': 'Lambert conformal conic'}[projection ?? ''];
    if (flat) return `The server renderer draws ${flat} as Mercator.`;
    const layers = (props.mapProps.layers as {type?: string}[] | undefined) ?? [];
    if (layers.some(layer => layer.type === 'fill-extrusion')) return 'The server renderer draws buildings flat, without walls and roofs.';
    if ((props.mapProps.data as Record<string, unknown> | undefined)?.planes) return 'The server renderer draws the tracks of the flights and not the planes.';
    return '';
});

// The styles by URL, each fetched once: a scene with a projection gets a copy with the projection, as the map applies it.
const styles = new Map<string, Promise<Record<string, unknown>>>();
const styleOf = (url: string) => {
    let style = styles.get(url);
    if (!style) styles.set(url, style = fetch(url).then(response => response.json()));
    return style;
};

// The renders of one scene: the blob URL of each, by `tuned`. The URLs of an older scene are released once a new render
// has replaced the picture that shows.
const cache: {key: string; urls: Map<boolean, string>} = {key: '', urls: new Map()};
const retired: string[] = [];

// The key of a scene: the props, the view, the scheme and the size of the stage. The view is rounded, so that a change too
// small to see after the map has stopped keeps the cache.
let size = [0, 0];
function sceneKey() {
    const view = props.view ?? {bearing: 0, pitch: 0, ...props.camera};
    const round = (value: number, step: number) => Math.round(value / step) * step;
    const near = [round(view.center[0], 1e-6), round(view.center[1], 1e-6), round(view.zoom, 1e-3), round(view.bearing, 0.1), round(view.pitch, 0.1)];
    return JSON.stringify([props.mapProps, near, props.scheme, ...size]);
}
// The picture that shows is of another scene: the scene changed while the live map showed. Such a picture is hidden
// until the new render is there, so that a switch back to the server render does not show the old view for a moment.
const stale = ref(false);

let asked = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
async function render() {
    const mine = ++asked;
    const element = root.value;
    if (!element || !props.active) return;
    // The view of the map, or the camera of the scene before the map has reported a view.
    const view = props.view ?? {bearing: 0, pitch: 0, ...props.camera};
    const width = Math.round(element.clientWidth), height = Math.round(element.clientHeight);
    // A stage that is hidden or not laid out yet has no size, and the renderer needs one (E1670): the render waits a frame.
    if (!width || !height) {
        status.value = 'rendering';
        timer = setTimeout(render, 50);
        return;
    }
    size = [width, height];
    const key = sceneKey();
    if (key !== cache.key) {
        retired.push(...cache.urls.values());
        cache.urls.clear();
        cache.key = key;
    }
    const tuned = !!props.tuned;
    const cached = cache.urls.get(tuned);
    if (cached) {
        url.value = cached;
        stale.value = false;
        status.value = 'done';
        return;
    }
    status.value = 'rendering';
    try {
        const {renderToSVG} = await import('@map-jr/map-jr-gl/server');
        const {mapStyle, projection, globalState, maxZoom: _maxZoom, maxPitch: _maxPitch, sources: _sources, animations: _animations, follow: _follow, padding: _padding, interactiveLayers: _interactive, ...rest} = props.mapProps as Record<string, any>;
        // The server renderer draws one picture, so the planes of the flights (live sources, with the followed plane and its
        // path) stay out of it, with their icons. The tracks stay.
        if (rest.data?.planes) {
            const {planes: _planes, focus: _focus, path: _path, ...data} = rest.data;
            rest.data = data;
            rest.layers = rest.layers.filter((layer: {source: string}) => !['planes', 'focus', 'path'].includes(layer.source));
            rest.images = rest.images?.marker ? {marker: rest.images.marker} : undefined;
        }
        const style = projection ? {...await styleOf(mapStyle), projection} : mapStyle;
        if (mine !== asked) return;
        const result = await renderToSVG({
            ...rest,
            style,
            colorScheme: props.scheme,
            globalState: {'color-scheme': props.scheme, ...globalState},
            center: view.center, zoom: view.zoom, bearing: view.bearing, pitch: view.pitch,
            maxPitch: 85,
            width, height,
            label: 'The server render of the map',
            inlineImages: true,
            ...(tuned ? {} : {overrides: false as const}),
        });
        // A newer render has started, or the view was closed.
        if (mine !== asked) return;
        const blob = new Blob([result.svg], {type: 'image/svg+xml'});
        url.value = URL.createObjectURL(blob);
        cache.urls.set(tuned, url.value);
        stale.value = false;
        for (const old of retired.splice(0)) URL.revokeObjectURL(old);
        status.value = 'done';
    } catch (error) {
        if (mine !== asked) return;
        failure.value = error instanceof Error ? error.message : String(error);
        status.value = 'failed';
    }
}
const later = () => { clearTimeout(timer); timer = setTimeout(render, 300); };
watch(() => [props.mapProps, props.view, props.scheme], () => {
    if (!props.active) stale.value = !!url.value && sceneKey() !== cache.key;
    later();
});
// After the update of the page, so that the stage is shown again (v-show) before the render measures it.
watch(() => [props.tuned, props.active], () => { clearTimeout(timer); render(); }, {flush: 'post'});
onMounted(render);
onBeforeUnmount(() => {
    asked++;
    clearTimeout(timer);
    for (const old of [...retired, ...cache.urls.values()]) URL.revokeObjectURL(old);
});
</script>

<template>
  <div ref="root" class="absolute inset-0 z-20 overflow-hidden" :style="{backgroundColor: scheme === 'dark' ? '#17181a' : '#f6f5f2'}" data-home-server :data-render="status">
    <img v-if="status !== 'failed' && url && !stale" :src="url" alt="The server render of the map" class="absolute inset-0 size-full" data-home-server-svg>
    <p class="absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] border border-accented bg-default/90 px-3 py-1 text-center text-sm text-toned" role="status">
      <template v-if="status === 'failed'">The server renderer cannot draw this view: {{ failure }}</template>
      <template v-else-if="status === 'rendering'">Rendering the SVG…</template>
      <template v-else-if="tuned">The server render with the settings of the style for a small first view. {{ note }} <NuxtLink to="/ssr" class="font-medium text-primary hover:underline" data-home-tune>Tune the first view →</NuxtLink></template>
      <template v-else>The server render of every layer of the style. {{ note }}</template>
    </p>
  </div>
</template>
