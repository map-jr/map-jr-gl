/**
 * Calls `run` once when the element is in the viewport (for the prop `startOnVisible` of the adapters, #4743). A browser
 * without `IntersectionObserver` calls it at once. The result stops the wait.
 */
export function whenVisible(el: Element, run: () => void): () => void {
    if (!globalThis.IntersectionObserver) { run(); return () => {}; }
    const watcher = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { watcher.disconnect(); run(); } });
    watcher.observe(el);
    return () => watcher.disconnect();
}

/**
 * A style sheet with the nonce of a Content Security Policy, for the sizes of the elements that a server writes: such a policy
 * blocks their `style` attributes (#5365). The map does not take it for a first view (`data-map-jr-ssr`), and it can stay in the page.
 * (It is in this file because both adapters load this file already: a file of its own is one more request.)
 */
export const sizeSheet = (nonce: string, css: string) => `<style data-map-jr-size="" nonce="${nonce.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">${css}</style>`;

/** The parts of the description that `trailKeeper` reads. */
interface Trailed { data?: unknown; sources?: unknown }
/**
 * For a map that starts after its first descriptions (`startOnVisible`, or the map code that loads in Vue): the result takes each
 * description until the start and returns the one to start with. A live point (`live.trail`) has only its last position there, so
 * its feature gets the member `trail` with the positions of the descriptions before, as a map that runs would have them (#5349).
 */
export function trailKeeper(): <D extends Trailed>(spec: D) => D {
    // The last `data` of each source, as it was given and with the trails.
    let last: Record<string, {given: any; made: any}> = {};
    const list = (d: any): any[] => d?.type === 'FeatureCollection' ? Array.isArray(d.features) ? d.features : [] : d ? [d] : [];
    return spec => {
        const data = {...spec?.data as Record<string, any>}, now: typeof last = {};
        for (const id in data) {
            const n = (spec.sources as any)?.[id]?.live?.trail?.positions, given = data[id], was = last[id];
            if (!(n > 0)) continue;
            if (was?.given !== given) {
                const old = new Map(list(was?.made).map(f => [f?.id, f]));
                const features = list(given).map(f => {
                    const o = old.get(f?.id), at = o?.geometry?.coordinates;
                    return !f || f.trail || !Array.isArray(at) ? f : {...f, trail: [...Array.isArray(o.trail) ? o.trail : [], at].slice(-n)};
                });
                data[id] = {type: 'FeatureCollection', features};
            } else data[id] = was!.made;
            now[id] = {given, made: data[id]};
        }
        last = now;
        return Object.keys(now).length ? {...spec, data} : spec;
    };
}
