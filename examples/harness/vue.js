// What a Vue form gets as `@map-jr/map-jr-gl/vue` when the harness (mount.js) runs it: the entry itself, except that
// `MapJr` is a wrapper that gives each map that it makes to `nextMap()`. A Vue form keeps its map in its own state, so
// this is how the harness gets the map to return. Only imports from a .vue file are sent here (the plugin
// `vueReactExamples` of scripts/examples-plugins.mjs), so the import below is the entry itself.
import {defineComponent, h, onMounted, ref} from 'vue';
import {MapJr as Base} from '@map-jr/map-jr-gl/vue';

export * from '@map-jr/map-jr-gl/vue';

const waiting = [];
/** Resolves with the next map that a `MapJr` makes. */
export const nextMap = () => new Promise(resolve => waiting.push(resolve));

export const MapJr = defineComponent({
    name: 'MapJr',
    inheritAttrs: false,
    setup(_, {attrs, slots, expose}) {
        const map = ref();
        // (A template ref of a form holds the members of the map, as with the entry itself.)
        expose(new Proxy({}, {has: (_, k) => !!map.value && k in map.value, get: (_, k) => map.value?.[k]}));
        // (The members of the exposed object are undefined until the map exists, which is a little after the component is mounted.)
        onMounted(async () => {
            while (!map.value?.state) await new Promise(resolve => requestAnimationFrame(resolve));
            for (const resolve of waiting.splice(0)) resolve(map.value);
        });
        return () => h(Base, {...attrs, ref: map}, slots);
    },
});
