// The clock of MapLibre GL JS 6.x that plugins import (#3138). As in MapLibre GL JS, it is one clock for the page: each
// map of the compat entry takes the time of `setNow` for its animations, its paint transitions and the fades of its
// labels while the time is frozen (#3141).

/** The time that `setNow` froze, or `null` while the time runs. */
let frozenAt: number | null = null;
/** For each map of the compat entry that is not removed: a function that sends it the time of `setNow` (see `followClock`). */
const maps = new Set<(at: number | null) => void>();
const tell = () => { for (const send of maps) send(frozenAt); };

/** The current time in milliseconds (`performance.now()`), or the time that `setNow` froze. */
export const now = (): number => frozenAt ?? performance.now();
/**
 * Freezes the time at `timestamp` (milliseconds) for `now()` and for the maps of the page: their camera animations,
 * paint transitions and fades of labels are drawn at that time in each frame until the next `setNow` or `restoreNow`.
 */
export const setNow = (timestamp: number): void => { frozenAt = timestamp; tell(); };
/** Ends the time that `setNow` froze. */
export const restoreNow = (): void => { frozenAt = null; tell(); };
/** Returns `true` while the time that `now()` returns is frozen by `setNow`. */
export const isTimeFrozen = (): boolean => frozenAt !== null;
/** A map follows the clock: `send` gets the time now when it is frozen, and each change. Returns the function that ends it. */
export const followClock = (send: (at: number | null) => void) => {
    maps.add(send);
    if (frozenAt !== null) send(frozenAt);
    return () => { maps.delete(send); };
};
