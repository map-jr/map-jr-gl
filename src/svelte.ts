/**
 * For Svelte: `import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte'`.
 *
 * ```svelte
 * <script>
 *   import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte';
 *   let map = $state(null);
 *   let description = $derived({style, initialView, data: {places}, layers: [placesLayer]});
 * </script>
 * <div {@attach mapJr({description, ready: instance => map = instance})} style="height: 400px"></div>
 * ```
 * `mapJr(options)` is an attachment (Svelte 5.29). `mapJr(node, options)` is the same as an action, for `use:`.
 * Neither needs the Svelte package.
 * `mapState(map)` gives the state of the map as a Svelte store (`const live = mapState(map)`, then `$live.view.zoom`).
 */
import {trailKeeper, whenVisible} from './page/visible.ts';
import {makeMap, type MapInstance, type MapDescription, type MapState} from './page/host.ts';

/** The options of `mapJr`. */
export interface MapAction {
    /** The description of the map. A new object applies it with `update`. */
    description: MapDescription;
    /** Called with the map once it is created. */
    ready?: (map: MapInstance) => void;
    /** Whether the map starts when the element comes into the viewport, not immediately. Read once. @default false */
    startOnVisible?: boolean;
}

function action(node: HTMLElement, options: MapAction, name: string) {
    let map: MapInstance | undefined, latest = options;
    const keep = trailKeeper(), start = () => { map = makeMap(node, keep(latest.description), name); latest.ready?.(map); };
    const stopWaiting = options.startOnVisible ? (keep(options.description), whenVisible(node, start)) : (start(), () => {});
    return {
        // (Before the map starts, the new description is kept for the start.)
        update(next: MapAction) { latest = next; if (map) map.update(next.description); else keep(next.description); },
        destroy() { stopWaiting(); map?.destroy(); },
    };
}

// The map of each element that has the attachment, the description that it shows, and the number of the last run.
const attached = new WeakMap<HTMLElement, {handle: ReturnType<typeof action>; description: MapDescription; run: number}>();

// Svelte runs an attachment again when the state that it reads changes: it calls the function that the last run
// returned, and then the new one, on the same element. The map stays for that, and goes only when no run follows.
function attach(options: MapAction) {
    return (node: HTMLElement) => {
        const {description} = options;
        let entry = attached.get(node);
        if (!entry) attached.set(node, entry = {handle: action(node, options, '{@attach mapJr}'), description, run: 0});
        // (Only another object is applied: a run for other state that `ready` or `update` read must not call `update`.)
        else if (entry.description !== description) entry.handle.update(options), entry.description = description;
        const current = entry, run = ++current.run;
        return () => queueMicrotask(() => {
            if (current.run !== run) return;
            attached.delete(node);
            current.handle.destroy();
        });
    };
}

/**
 * Creates a map in an element, applies each new `description`, and destroys the map with the element. Write
 * `{@attach mapJr(options)}`, or `use:mapJr={options}`.
 * @returns With the options, the attachment. With the element and the options, the object of the action.
 */
export function mapJr(options: MapAction): (node: HTMLElement) => () => void;
export function mapJr(node: HTMLElement, options: MapAction): {update(next: MapAction): void; destroy(): void};
export function mapJr(first: HTMLElement | MapAction, options?: MapAction): any {
    return 'nodeType' in first ? action(first, options!, 'use:mapJr') : attach(first);
}

/**
 * Returns the state of a map as a Svelte store: `subscribe` calls the function with the state, and after each change.
 * @returns A readable store of `MapState`.
 */
export function mapState(map: MapInstance) {
    return {subscribe(fn: (state: MapState) => void) { fn(map.state.get()); return map.state.subscribe(fn); }};
}
export type {MapInstance, MapDescription, MapState};
