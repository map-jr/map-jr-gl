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
