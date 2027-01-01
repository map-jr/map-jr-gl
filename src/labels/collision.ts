/**
 * Screen-space boxes and circles in a coarse grid, for asking "does this overlap anything placed so far?". The circles
 * are those of text along a line, as in MapLibre GL JS's `GridIndex`.
 */
export class CollisionGrid {
    /** Whether the boxes are for a query: those of text along a line lie where it is drawn (see `followLine`). */
    drawn = false;
    private cells = new Map<number, number[]>();
    /** Five numbers for each entry: its bound, and the radius of a circle (0 for a box). */
    private boxes: number[] = [];
    /** The entries that cover more than `MAX_CELLS` cells (a text size of 1e12 makes one): they are not in the cells, and each query checks them all (#3703). */
    private big: number[] = [];
    /** The entries that a `cooperative` symbol overlaps: those of symbols that may overlap (#5496). */
    private soft = new Set<number>();
    constructor(private cell = 48) {}

    /** Whether the box, or the circle at (`cx`, `cy`) with the radius `r` in that box, overlaps an entry, or with `cooperative` one of a symbol that must not be overlapped. */
    hits(x0: number, y0: number, x1: number, y1: number, r = 0, cooperative = false): boolean {
        const b = this.boxes, c = this.cell;
        // A query over more than `MAX_CELLS` cells checks every entry. A query over fewer also checks the big entries.
        if ((Math.floor(y1 / c) - Math.floor(y0 / c) + 1) * (Math.floor(x1 / c) - Math.floor(x0 / c) + 1) > MAX_CELLS) {
            for (let i = 0; i < b.length; i += 5) if (this.touch(i, x0, y0, x1, y1, r) && !(cooperative && this.soft.has(i))) return true;
            return false;
        }
        for (let n = 0; n < this.big.length; n++) if (this.touch(this.big[n], x0, y0, x1, y1, r) && !(cooperative && this.soft.has(this.big[n]))) return true;
        // (The cells in loops here, and not through a function for each cell: the numbers that such a function reads
        // become objects, and the placement asks this for each candidate of each label in each frame of a moving map, #3380.)
        for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) {
            const list = this.cells.get((cy + 512) * 4096 + cx + 512);
            if (list) for (let n = 0; n < list.length; n++) {
                const i = list[n];
                // Boxes that touch collide, as in MapLibre GL JS (`GridIndex`, with its epsilon of 1e-6).
                if (!(x0 <= b[i + 2] + 1e-6 && x1 >= b[i] - 1e-6 && y0 <= b[i + 3] + 1e-6 && y1 >= b[i + 1] - 1e-6)) continue;
                const s = b[i + 4];
                if (r || s) {
                    // Two circles touch when their centers are closer than the sum of the radii. A circle and a box touch
                    // when the point of the box nearest to the center is within the radius (as in MapLibre GL JS).
                    const dx = Math.abs(x0 + x1 - b[i] - b[i + 2]) / 2, dy = Math.abs(y0 + y1 - b[i + 1] - b[i + 3]) / 2;
                    if (r && s ? dx * dx + dy * dy >= (r + s) * (r + s) : (r ? sq(dx - (b[i + 2] - b[i]) / 2) + sq(dy - (b[i + 3] - b[i + 1]) / 2) > r * r : sq(dx - (x1 - x0) / 2) + sq(dy - (y1 - y0) / 2) > s * s)) continue;
                }
                if (cooperative && this.soft.has(i)) continue;
                return true;
            }
        }
        return false;
    }
    /** Whether the entry at `i` overlaps the box (or the circle with the radius `r`). Used for the rare paths; `hits` has the same test in its loop. */
    private touch(i: number, x0: number, y0: number, x1: number, y1: number, r: number): boolean {
        const b = this.boxes;
        if (!(x0 <= b[i + 2] + 1e-6 && x1 >= b[i] - 1e-6 && y0 <= b[i + 3] + 1e-6 && y1 >= b[i + 1] - 1e-6)) return false;
        const s = b[i + 4];
        if (r || s) {
            const dx = Math.abs(x0 + x1 - b[i] - b[i + 2]) / 2, dy = Math.abs(y0 + y1 - b[i + 1] - b[i + 3]) / 2;
            if (r && s ? dx * dx + dy * dy >= (r + s) * (r + s) : (r ? sq(dx - (b[i + 2] - b[i]) / 2) + sq(dy - (b[i + 3] - b[i + 1]) / 2) > r * r : sq(dx - (x1 - x0) / 2) + sq(dy - (y1 - y0) / 2) > s * s)) return false;
        }
        return true;
    }
    /** `hits` with the numbers of a box or a circle in a list (four numbers, or five with the radius). */
    hitsBox(b: readonly number[], cooperative = false): boolean { return this.hits(b[0], b[1], b[2], b[3], b.length > 4 ? b[4] : 0, cooperative); }
    /** `insert` with the numbers of a box or a circle in a list (four numbers, or five with the radius). */
    insertBox(b: readonly number[], soft = false) { this.insert(b[0], b[1], b[2], b[3], b.length > 4 ? b[4] : 0, soft); }
    /** Adds a box, or with `r` the circle of that radius in the box. `soft`: the symbol may overlap others. */
    insert(x0: number, y0: number, x1: number, y1: number, r = 0, soft = false) {
        const i = this.boxes.length, c = this.cell;
        if (soft) this.soft.add(i);
        this.boxes.push(x0, y0, x1, y1, r);
        if (!((Math.floor(y1 / c) - Math.floor(y0 / c) + 1) * (Math.floor(x1 / c) - Math.floor(x0 / c) + 1) <= MAX_CELLS)) { this.big.push(i); return; }
        for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) {
            const key = (cy + 512) * 4096 + cx + 512, list = this.cells.get(key);
            if (list) list.push(i); else this.cells.set(key, [i]);
        }
    }
}

/** The most cells that one entry or one query covers before it takes the path for big boxes (#3703). */
const MAX_CELLS = 256;

/** The square of the part of a distance that is positive. */
const sq = (d: number) => d > 0 ? d * d : 0;
