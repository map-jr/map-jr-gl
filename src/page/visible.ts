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
