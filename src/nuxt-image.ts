/**
 * `<MapJrImage>` of the module for Nuxt (#3395): a static image of a map as an `<img>`, which the route `/_map-jr/<hash>`
 * of the module renders on the server with `renderToImage`. The module registers the component; an application does
 * not import this file.
 *
 * In a server render of a page, the component writes its options under their hash into the storage of Nitro (through
 * the Nitro plugin, src/nuxt-image-server.ts), and the route renders only a hash that is there. The page gets the
 * attribution of the sources as HTML under the image.
 *
 * When the route does not know the hash (the browser renders the component after a navigation in the application or a change
 * of a prop, and no server render has registered those options), the component loads `@map-jr/map-jr-gl/vue` with `import()` and
 * draws the same description in a map that has `interactive: false`, in a box of the same size (#3445).
 */
declare const __DEV__: boolean;
import {defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, onServerPrefetch, shallowRef, toRaw, useSSRContext, watch, type PropType, type ShallowRef} from 'vue';
import {mistake} from './page/mistakes.ts';
import type {AttributionOptions, InitialView, MapDescription, ViewInput} from './page/host.ts';
import {imageKey, imagePath, stable, type ImageEntry} from './nuxt-image-key.ts';
import type {MapJr as MapJrComponent} from './vue.ts';
import type {FirstViewSettings} from './server.ts';

export type {ImageEntry};


/**
 * A static image of a map, which the server renders with `renderToImage` (`@map-jr/map-jr-gl/server`). It is an `<img>`
 * with `srcset` in a `<figure>`, and the attribution of the sources is HTML in a `<figcaption>` under the image.
 *
 * ```vue
 * <MapJrImage map-style="https://styles.map-jr.org/1/elevation-zero.json" :initial-view="{center: [7.44, 46.95], zoom: 13}" alt="Map of the old town of Bern" />
 * ```
 */
export const MapJrImage = defineComponent({
    name: 'MapJrImage',
    props: {
        /** The text of the image for screen readers and when the image does not load. Required. */
        alt: {type: String, required: true},
        /** The style, as `style` of the description. */
        mapStyle: {type: [String, Object] as PropType<MapDescription['style']>, required: true},
        /** The view, as `view` of the description. It takes the place of `initialView`. */
        view: Object as PropType<ViewInput | null>,
        /** The view, as `initialView` of the description: `center` and `zoom`, or `bounds`. */
        initialView: Object as PropType<InitialView | null>,
        /** As `sources` of the description. */
        sources: Object as PropType<MapDescription['sources']>,
        /** As `layers` of the description. */
        layers: Array as PropType<MapDescription['layers']>,
        /** As `terrain` of the description. */
        terrain: {type: Object as PropType<MapDescription['terrain']>, default: undefined},
        /** As `sky` of the description. `null` removes the `sky` of the style. */
        sky: {type: Object as PropType<MapDescription['sky']>, default: undefined},
        /** As `light` of the description. `null` removes the `light` of the style. */
        light: {type: Object as PropType<MapDescription['light']>, default: undefined},
        /** As `projection` of the description. The server draws `{type: 'globe'}`, `'mercator'` and `'identity'`, and the other projections as Mercator (E13208). */
        projection: {type: Object as PropType<MapDescription['projection']>, default: undefined},
        /** As `images` of the description. */
        images: Object as PropType<MapDescription['images']>,
        /** As `sprite` of the description. */
        sprite: Array as PropType<MapDescription['sprite']>,
        /** As `data` of the description. */
        data: Object as PropType<MapDescription['data']>,
        /** As `fonts` of the description. */
        fonts: Object as PropType<MapDescription['fonts']>,
        /** As `fontFamily` of the description. */
        fontFamily: String as PropType<string | null>,
        /** As `colorScheme` of the description. The server renders `'auto'` as `'light'`. */
        colorScheme: String as PropType<MapDescription['colorScheme']>,
        /** As `globalState` of the description. */
        globalState: Object as PropType<MapDescription['globalState']>,
        /** As `maxPitch` of the description. */
        maxPitch: Number as PropType<number | null>,
        /** As `padding` of the description. */
        padding: [Number, Object] as PropType<MapDescription['padding']>,
        /** As `renderWorldCopies` of the description. */
        renderWorldCopies: {type: Boolean as PropType<boolean | null>, default: undefined},
        /** As `maxBounds` of the description. */
        maxBounds: [Array, Object] as unknown as PropType<MapDescription['maxBounds']>,
        /** As `centerElevation` of the description. */
        centerElevation: Number as PropType<number | null>,
        /** `false` shows no attribution. `customAttribution` adds credits, which the attribution shows with those of the sources from the shortest to the longest, leaving out a credit that a longer one contains. */
        attribution: {type: [Boolean, Object] as PropType<false | AttributionOptions | null>, default: undefined},
        /** The width of the image in CSS pixels. @default 800 */
        width: {type: Number, default: 800},
        /** The height of the image in CSS pixels. @default 500 */
        height: {type: Number, default: 500},
        /** The format of the image. @default 'jpeg' */
        format: {type: String as PropType<'jpeg' | 'png' | 'webp'>, default: 'jpeg'},
        /** The quality of a `'jpeg'` or `'webp'` image. @default 75 */
        quality: {type: Number, default: 75},
        /** The pixel ratios of the images of `srcset`. The first one is `src`. @default [1, 2] */
        pixelRatios: {type: Array as PropType<number[]>, default: () => [1, 2]},
        /**
         * Whether the image applies the settings of the style for the first view (`metadata["map-jr:first-view"]`), as `firstView` of
         * `renderToImage`: `true`, or an object with `precision`, `simplify`, `minSize` and `tileZoomOffset` for all layers. @default false
         */
        firstView: {type: [Boolean, Object] as PropType<boolean | FirstViewSettings>, default: false},
    },
    setup(props) {
        // E3395: A `<MapJrImage>` has no `alt`. The image is shown, and a screen reader has no text for it. Write what the map shows.
        if (__DEV__ && !props.alt) console.error(mistake(3395));
        const instance = getCurrentInstance();
        const base = ((instance?.appContext.config.globalProperties as any)?.$config?.app?.baseURL as string | undefined ?? '/').replace(/\/$/, '');
        const raw = (v: unknown) => v && typeof v === 'object' ? toRaw(v) : v;
        const entry = (): ImageEntry => ({
            description: {style: raw(props.mapStyle), view: raw(props.view), initialView: raw(props.initialView), sources: raw(props.sources), layers: raw(props.layers), terrain: raw(props.terrain), sky: raw(props.sky), light: raw(props.light), projection: raw(props.projection),
                images: raw(props.images), sprite: raw(props.sprite), data: raw(props.data), fonts: raw(props.fonts), fontFamily: props.fontFamily, colorScheme: props.colorScheme, globalState: raw(props.globalState),
                maxPitch: props.maxPitch, padding: raw(props.padding), renderWorldCopies: props.renderWorldCopies, maxBounds: raw(props.maxBounds), centerElevation: props.centerElevation, attribution: raw(props.attribution)},
            width: props.width, height: props.height, format: props.format, quality: props.quality, pixelRatios: [...props.pixelRatios],
            firstView: props.firstView ? props.firstView === true ? true : toRaw(props.firstView) as Record<string, unknown> : undefined,
        });
        // The attribution as HTML. On the server the Nitro plugin gives it. In the browser it is read from the page that the server
        // rendered, so that hydration finds no difference, and else from the route (`/_map-jr/<hash>.json`).
        const credits = shallowRef((instance?.vnode.el as HTMLElement | null)?.querySelector?.('figcaption')?.innerHTML ?? '');
        // @ts-ignore: `import.meta.env` is Vite's, and it must stay written out in full for Vite to replace it
        const server = !import.meta.env || import.meta.env.SSR;
        // The key of the image. The server computes it and writes it into the `<img>` (#4082), and the browser reads it from there;
        // after a change of a prop or a navigation, the browser computes it.
        const key = shallowRef((instance?.vnode.el as HTMLElement | null)?.querySelector?.('img')?.getAttribute('src')?.match(/_map-jr\/([0-9a-f]{32})/)?.[1] ?? '');
        // (The state of the browser branch: the hashes that the route serves and does not know, and the component of the map.)
        let fallback: {ready: ShallowRef<string>; missing: ShallowRef<string>; map: ShallowRef<typeof MapJrComponent | null>} | undefined, retry: ((key: string) => unknown) | undefined;
        if (server) {
            const context = useSSRContext() as {event?: {context?: {mapJrImage?: {register(entry: ImageEntry): Promise<{key: string; credits: string[]}>}}}} | undefined;
            onServerPrefetch(async () => {
                const image = context?.event?.context?.mapJrImage, e = entry();
                key.value = await imageKey(e);
                // E13395: A server render of `<MapJrImage>` without the module for Nuxt, which keeps the registry of the images: the
                // `<img>` points at a route that the server does not have.
                if (!image) { if (__DEV__) console.error(mistake(13395)); return; }
                const registered = await image.register(e);
                key.value = registered.key;
                credits.value = registered.credits.join(' | ');
            });
        } else {
            // `ready` is the hash that the route is known to serve, `missing` the hash that it answered 404 for, and `map` the component
            // of the map, which loads only for a missing hash. The `<img>` has no `src` before its hash is ready, so that it never shows broken.
            const first = key.value, state = fallback = {ready: shallowRef(first || '-'), missing: shallowRef(''), map: shallowRef<typeof MapJrComponent | null>(null)};
            let asked = first, gone = false, hashed = 0;
            const ask = retry = async (key: string) => {
                asked = key;
                const res = await fetch(`${base}/_map-jr/${key}.json`).catch(() => undefined);
                const json = res?.ok ? await res.json().catch(() => undefined) : undefined;
                // (The component is gone, or a newer key replaced this one while the request ran.)
                if (gone || asked !== key) return;
                if (res?.status === 404) {
                    if (!state.map.value) {
                        // @ts-ignore: the package refers to itself, which the type check of this project does not resolve
                        const loaded = (await import('@map-jr/map-jr-gl/vue') as typeof import('./vue.ts')).MapJr;
                        if (gone || asked !== key) return;
                        state.map.value = loaded;
                    }
                    state.missing.value = key;
                    return;
                }
                // (Another failure of the request shows the image, which may still load.)
                credits.value = Array.isArray(json?.attribution) ? json.attribution.join(' | ') : '';
                state.ready.value = key;
            };
            // Hydration keeps the `<img>` of the server render, which has the key that the server registered. When that image fails (the
            // route lost its storage in a restart, or another instance answers; #3458), the route is asked as above.
            const img = instance?.vnode.el?.querySelector?.('img') as HTMLImageElement | null | undefined;
            onMounted(() => { if (first && img?.complete && !img.naturalWidth) ask(first); });
            onBeforeUnmount(() => { gone = true; });
            // (A newer change of the props replaces the hash of an older one that is still running.)
            watch(() => stable(entry(), 'entry'), async () => {
                const n = ++hashed, k = await imageKey(entry());
                if (gone || n !== hashed) return;
                key.value = k;
                if (k !== asked) ask(k);
            }, {immediate: true});
        }
        return () => {
            const e = entry(), k = key.value, url = (r: number) => base + imagePath(k, e.format, r);
            const box = 'width:' + e.width + 'px;max-width:100%;aspect-ratio:' + e.width + '/' + e.height;
            if (fallback && fallback.missing.value === k && fallback.map.value) {
                const d = e.description;
                // (The attribution is the map's own. `interactive: false` makes the map a picture that takes no gesture.)
                return h('figure', {class: 'map-jr-image'}, [
                    h('div', {role: 'img', 'aria-label': props.alt, style: box + ';position:relative'}, [
                        h(fallback.map.value as any, {mapStyle: d.style, view: d.view, initialView: d.initialView, sources: d.sources, layers: d.layers, terrain: d.terrain, sky: d.sky, light: d.light, projection: d.projection, images: d.images, sprite: d.sprite, data: d.data,
                            fonts: d.fonts, fontFamily: d.fontFamily, colorScheme: d.colorScheme, globalState: d.globalState, maxPitch: d.maxPitch, padding: d.padding, renderWorldCopies: d.renderWorldCopies,
                            maxBounds: d.maxBounds, centerElevation: d.centerElevation, attribution: d.attribution, interactive: false}),
                    ]),
                ]);
            }
            // (Before the route has answered, the browser shows an empty box of the size of the image, and no `<img>`.)
            const shown = !fallback || fallback.ready.value === k;
            // (The styles of the server HTML are in the CSS file that the module adds, `IMAGE_CSS` in nuxt.ts: a Content Security Policy blocks `style` attributes, #5365.)
            return h('figure', {class: 'map-jr-image'}, [
                shown
                    ? h('img', {src: url(e.pixelRatios[0] ?? 1), srcset: e.pixelRatios.map(r => `${url(r)} ${r}x`).join(', '), width: e.width, height: e.height, alt: props.alt, decoding: 'async', onError: retry && (() => retry!(k))})
                    : h('div', {style: box}),
                // (The HTML comes from the Nitro plugin, which keeps only text and links of http and https; src/server/credits.ts.)
                credits.value && shown ? h('figcaption', {class: 'map-jr-image-attribution', innerHTML: credits.value}) : null,
            ]);
        };
    },
});
