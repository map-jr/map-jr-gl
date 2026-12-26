/** The event methods of MapLibre's `Marker`, `Popup` and `GeolocateControl`: listeners on the object itself, not on the map. */
/** `of`: the function that the caller gave to `once`, whose wrapper this is. */
type Listener = ((e: any) => void) & {of?: (e: any) => void};
export class Evented {
    private listeners: Record<string, Listener[]> = {};
    /** Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener. */
    on(type: string, fn: Listener): {unsubscribe(): void} { const l = this.listeners[type] ??= []; if (!l.includes(fn)) l.push(fn); return {unsubscribe: () => { this.off(type, fn); }}; }
    off(type: string, fn: Listener) { this.listeners[type] = (this.listeners[type] ?? []).filter(f => f !== fn && f.of !== fn); return this; }
    // (As in MapLibre GL JS, a function that is added twice is called once, and `off` also removes what `once` added, #5484.)
    once(type: string, fn: Listener) { const w: Listener = e => { this.off(type, w); fn(e); }; w.of = fn; if (!this.listeners[type]?.some(l => l.of === fn)) this.on(type, w); return this; }
    // (The listeners of `once` come after the others, also those that one of the others has just added, as in MapLibre GL JS.)
    fire(type: string, data?: Record<string, unknown>) { for (const once of [false, true]) for (const fn of [...this.listeners[type] ?? []]) if (!!fn.of === once) fn({type, target: this, ...data}); return this; }
}
