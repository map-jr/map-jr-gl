import type {Geom} from '../tiles/tile.ts';

/**
 * The lines `rings` (indexes of rings of `g`) joined where one ends at the point where another starts or ends, as one ring
 * of the result each (#3660). A piece is reversed where that makes the ends meet. At a point where several pieces end, the
 * line goes on along the piece that turns least, and only when the turn is at most 90° and `fits` takes its cosine. (The
 * reduction of `simplify` drops the tip of a line that turns back on itself, and with it a piece that goes back along
 * another, or the second of two equal pieces.) The turn is measured from the nearest point of each piece that is not the
 * point where they meet, so that a repeated point does not hide it. A piece whose two ends are one point stays alone. The rings of the result
 * are in the order of their first piece, in the units of `g`. No line goes on at a point where more than 8 pieces end, so
 * the time is linear in the points.
 */
export function joinLines(g: Geom, rings: number[], fits: (cos: number) => boolean): Geom {
    const c = g.coords, n = rings.length, s = new Uint32Array(n), e = new Uint32Array(n), si = new Uint32Array(n), ei = new Uint32Array(n), used = new Uint8Array(n);
    // The end points by place: for each place, the pieces that start (2i) or end (2i + 1) there. (The place of a whole number
    // of int16 is one number, which a map finds faster than a string.)
    const at = new Map<number | string, number[]>(), key = c instanceof Int16Array ? (p: number) => c[p * 2] * 65536 + c[p * 2 + 1] : (p: number) => c[p * 2] + ' ' + c[p * 2 + 1];
    const put = (p: number, v: number) => { const k = key(p), l = at.get(k); if (l) l.push(v); else at.set(k, [v]); };
    for (let i = 0; i < n; i++) {
        const r = rings[i];
        s[i] = r ? g.ringEnds[r - 1] : 0; e[i] = g.ringEnds[r] - 1;
        if (e[i] <= s[i] || key(s[i]) === key(e[i])) { used[i] = 2; continue; }
        put(s[i], i * 2); put(e[i], i * 2 + 1);
        // The nearest point inside the piece from each end that is not the end (one exists, because the two ends differ).
        const ks = key(s[i]), ke = key(e[i]);
        for (si[i] = s[i] + 1; key(si[i]) === ks; si[i]++);
        for (ei[i] = e[i] - 1; key(ei[i]) === ke; ei[i]--);
    }
    // The piece that goes on from the point `p`, which the line reaches from the point `q`, as 2i (it starts at `p`) or 2i + 1
    // (it ends there), or -1.
    const next = (q: number, p: number) => {
        let best = -1, top = -2;
        const ax = c[p * 2] - c[q * 2], ay = c[p * 2 + 1] - c[q * 2 + 1], here = at.get(key(p))!;
        // (No line goes on at a point where more than 8 pieces end, so that the time stays linear: the input is untrusted.)
        if (here.length > 8) return -1;
        for (const v of here) {
            const i = v >> 1;
            if (used[i]) continue;
            const o = v & 1 ? ei[i] : si[i], bx = c[o * 2] - c[p * 2], by = c[o * 2 + 1] - c[p * 2 + 1];
            const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1);
            if (cos > top && cos >= 0 && fits(cos)) { top = cos; best = v; }
        }
        return best;
    };
    const coords: number[] = [], ends: number[] = [];
    for (let i = 0; i < n; i++) {
        if (used[i] === 1) continue;
        const alone = used[i];
        used[i] = 1;
        // The pieces of the line as 2i (forward) or 2i + 1 (reversed): on from the end of piece i, then back from its start.
        const tail = [i * 2], head: number[] = [];
        if (!alone) for (let last = i * 2, v; (v = next(last & 1 ? si[last >> 1] : ei[last >> 1], last & 1 ? s[last >> 1] : e[last >> 1])) >= 0; last = v) { used[v >> 1] = 1; tail.push(v); }
        if (!alone) for (let first = i * 2 + 1, v; (v = next(first & 1 ? si[first >> 1] : ei[first >> 1], first & 1 ? s[first >> 1] : e[first >> 1])) >= 0; first = v) { used[v >> 1] = 1; head.push(v ^ 1); }
        let m = 0;
        for (const v of [...head.reverse(), ...tail]) {
            const j = v >> 1, rev = v & 1;
            for (let k = 0, len = e[j] - s[j] + 1; k < len; k++) {
                if (m && !k) continue; // (The point where the pieces meet is written once.)
                const p = rev ? e[j] - k : s[j] + k;
                coords.push(c[p * 2], c[p * 2 + 1]); m++;
            }
        }
        ends.push(coords.length / 2);
    }
    return {coords: new (c.constructor as new (a: number[]) => Int16Array | Float32Array)(coords), half: g.half, ringEnds: new Uint32Array(ends), featEnds: new Uint32Array([ends.length])};
}
