// Experiments of #3636: the fills of one paint in a tile, joined or reduced in other ways before they are written.
// Each function gets the rings of one paint of one tile (path units, with `s` the sign of the area of the outer
// rings of the feature) and returns the path data. `write` writes one reduced ring (`ringData` of svg.ts).
export type Ring = {pts: number[]; s: number};
export type Write = (q: number[], minSize: number, tol: number) => string;

const area = (q: number[]) => { let a = 0; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1]; return a; };

/** (a) Drops each edge that another ring of the paint has in the opposite direction, chains the edges that are left into rings, and reduces those. */
export function joinShared(rings: Ring[], minSize: number, tol: number, write: Write): string {
    const k = (x: number, y: number) => x + ',' + y, from = new Map<string, number[][]>(), rev = new Map<string, number>();
    const edges: number[][] = [];
    for (const {pts} of rings) {
        const n = pts.length / 2 - (pts[0] === pts[pts.length - 2] && pts[1] === pts[pts.length - 1] ? 1 : 0);
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, e = [pts[i * 2], pts[i * 2 + 1], pts[j * 2], pts[j * 2 + 1]];
            if (e[0] === e[2] && e[1] === e[3]) continue;
            edges.push(e);
            const key = k(e[0], e[1]) + ' ' + k(e[2], e[3]);
            rev.set(key, (rev.get(key) ?? 0) + 1);
        }
    }
    // An edge and the same edge in the opposite direction cancel each other.
    const left = new Map<string, number>();
    for (const [key, c] of rev) { const [a, b] = key.split(' '); left.set(key, c - Math.min(c, rev.get(b + ' ' + a) ?? 0)); }
    for (const e of edges) {
        const key = k(e[0], e[1]) + ' ' + k(e[2], e[3]), m = left.get(key)!;
        if (!m) continue;
        left.set(key, m - 1);
        const s = k(e[0], e[1]);
        if (!from.has(s)) from.set(s, []);
        from.get(s)!.push(e);
    }
    let d = '';
    for (const list of from.values()) while (list.length) {
        const first = list.pop()!, q = [first[0], first[1]];
        let e: number[] | undefined = first;
        while (e) {
            if (e[2] === q[0] && e[3] === q[1]) break;
            q.push(e[2], e[3]);
            e = from.get(k(e[2], e[3]))?.pop();
        }
        d += write(q, minSize, tol);
    }
    return d;
}

/**
 * (b) Reduces each ring only outward: a vertex goes when the fill turns away from it there (the triangle that it leaves
 * out is outside the fill) and it is at most `tol` from the line between its neighbors. The rings of the paint are one path.
 */
export function outward(rings: Ring[], minSize: number, tol: number, write: Write): string {
    let d = '';
    for (const {pts, s} of rings) {
        // `o` has the kept vertices and `at` their index in `pts`. A vertex goes when every vertex of `pts` between its
        // neighbors lies on the fill side of the new edge (or on it) and at most `tol` from it.
        const o: number[] = [pts[0], pts[1]], at = [0];
        for (let i = 2; i < pts.length; i += 2) {
            const nx = pts[i], ny = pts[i + 1];
            while (o.length >= 4) {
                const px = o[o.length - 4], py = o[o.length - 3], len = Math.hypot(nx - px, ny - py);
                let ok = len > 0;
                for (let j = at[at.length - 2] + 2; ok && j < i; j += 2) {
                    // (The signed distance of the vertex from the edge, times its length: positive on the fill side.)
                    const c = ((nx - px) * (pts[j + 1] - py) - (ny - py) * (pts[j] - px)) * s;
                    ok = c >= 0 && c <= tol * len;
                }
                if (!ok) break;
                o.length -= 2; at.pop();
            }
            o.push(nx, ny); at.push(i);
        }
        d += write(o, minSize, 0);
    }
    return d;
}

/** (d) Douglas–Peucker with the tolerance `tol * f` instead of the distance between kept vertices. */
export function peucker(rings: Ring[], minSize: number, tol: number, write: Write, f = 0.5): string {
    let d = '';
    const e = tol * f;
    for (const {pts} of rings) {
        const n = pts.length / 2;
        if (n < 4) { d += write(pts, minSize, 0); continue; }
        const keep = new Uint8Array(n);
        // The farthest vertex from the first splits the ring into two lines.
        let far = 0, fd = -1;
        for (let i = 1; i < n; i++) { const dd = (pts[i * 2] - pts[0]) ** 2 + (pts[i * 2 + 1] - pts[1]) ** 2; if (dd > fd) { fd = dd; far = i; } }
        keep[0] = keep[far] = keep[n - 1] = 1;
        const stack = [0, far, far, n - 1];
        while (stack.length) {
            const b = stack.pop()!, a = stack.pop()!;
            const ax = pts[a * 2], ay = pts[a * 2 + 1], bx = pts[b * 2], by = pts[b * 2 + 1], len = Math.hypot(bx - ax, by - ay);
            let m = -1, md = e;
            for (let i = a + 1; i < b; i++) {
                const x = pts[i * 2], y = pts[i * 2 + 1], dd = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay);
                if (dd > md) { md = dd; m = i; }
            }
            if (m >= 0) { keep[m] = 1; stack.push(a, m, m, b); }
        }
        const q: number[] = [];
        for (let i = 0; i < n; i++) if (keep[i]) q.push(pts[i * 2], pts[i * 2 + 1]);
        d += write(q, minSize, 0);
    }
    return d;
}

/**
 * (e) Visvalingam–Whyatt: removes the vertex whose triangle with its neighbors has the smallest area, again and again,
 * while that area is under `(tol * f)²`. A spike is a thin triangle, so it goes before a corner of the outline.
 */
export function visvalingam(rings: Ring[], minSize: number, tol: number, write: Write, f = 0.5): string {
    let d = '';
    const lim = (tol * f) ** 2;
    for (const {pts} of rings) {
        const n = pts.length / 2;
        if (n < 5) { d += write(pts, minSize, 0); continue; }
        const prev = new Int32Array(n), next = new Int32Array(n), ar = new Float64Array(n), gone = new Uint8Array(n);
        for (let i = 0; i < n; i++) { prev[i] = (i + n - 1) % n; next[i] = (i + 1) % n; }
        const tri = (i: number) => Math.abs((pts[prev[i] * 2] - pts[i * 2]) * (pts[next[i] * 2 + 1] - pts[i * 2 + 1]) - (pts[next[i] * 2] - pts[i * 2]) * (pts[prev[i] * 2 + 1] - pts[i * 2 + 1])) / 2;
        // A binary heap of vertices by area (entries go stale when a neighbor goes; a stale entry is skipped).
        const heap: number[] = [], key: number[] = [];
        const push = (i: number) => {
            heap.push(i); key.push(ar[i]);
            for (let c = heap.length - 1; c > 0;) { const p = c - 1 >> 1; if (key[p] <= key[c]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; [key[p], key[c]] = [key[c], key[p]]; c = p; }
        };
        const pop = () => {
            const top = heap[0], k = key[0], li = heap.pop()!, lk = key.pop()!;
            if (heap.length) {
                heap[0] = li; key[0] = lk;
                for (let c = 0; ;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && key[l] < key[m]) m = l; if (r < heap.length && key[r] < key[m]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; [key[m], key[c]] = [key[c], key[m]]; c = m; }
            }
            return [top, k];
        };
        for (let i = 0; i < n; i++) { ar[i] = tri(i); push(i); }
        let left = n;
        while (heap.length && left > 3) {
            const [i, k] = pop();
            if (gone[i] || k !== ar[i]) continue;
            if (k >= lim) break;
            gone[i] = 1; left--;
            const a = prev[i], b = next[i];
            next[a] = b; prev[b] = a;
            // (The area of a neighbor never falls below that of the vertex that went, so the order stays monotone.)
            ar[a] = Math.max(tri(a), k); push(a); ar[b] = Math.max(tri(b), k); push(b);
        }
        const q: number[] = [];
        for (let i = 0; i < n; i++) if (!gone[i]) q.push(pts[i * 2], pts[i * 2 + 1]);
        d += write(q, minSize, 0);
    }
    return d;
}

export {area};
