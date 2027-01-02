// Whether the 2D canvas of this browser adds noise to the pixels that it returns (see exact-pixels.ts). It is a module of
// its own because the page script needs the check before it loads the exact read on demand: only some browsers need it.

/** A canvas of `w` × `h` pixels: an OffscreenCanvas where there is one, and otherwise a canvas element. */
export function canvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
    return typeof document === 'undefined' || typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h)
        : Object.assign((globalThis as any).document.createElement('canvas') as HTMLCanvasElement, {width: w, height: h});
}

let distorted: boolean | undefined;

/** Whether `getImageData` returns other pixels than the ones drawn. Checked once per JavaScript context. */
export function canvasDistorted(): boolean {
    if (distorted === undefined) {
        distorted = false;
        try {
            const n = 5, ctx = canvas(n, n).getContext('2d', {willReadFrequently: true}) as CanvasRenderingContext2D | null;
            if (ctx) {
                // Pixel i gets the color (4i, 4i + 1, 4i + 2), so byte k of the result must be k (alpha aside).
                for (let i = 0; i < n * n; i++) { ctx.fillStyle = `rgb(${i * 4},${i * 4 + 1},${i * 4 + 2})`; ctx.fillRect(i % n, i / n | 0, 1, 1); }
                const d = ctx.getImageData(0, 0, n, n).data;
                for (let k = 0; k < d.length; k++) if (k % 4 !== 3 && d[k] !== k) { distorted = true; break; }
            }
        } catch { /* No 2D canvas here: nothing is read back through one. */ }
    }
    return distorted;
}
