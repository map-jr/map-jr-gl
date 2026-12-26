// LngLat and LngLatBounds, with the methods of the MapLibre classes of the same names.

export type LngLatInput = LngLat | [number, number] | {lng: number; lat: number} | {lon: number; lat: number};
export type LngLatBoundsInput = LngLatBounds | [LngLatInput, LngLatInput] | [number, number, number, number];

/** A `LngLat` that the constructor does not check. The map of `@map-jr/map-jr-gl` uses it for results that are `NaN` while the map has no size (a hidden container). */
export const lngLat = (lng: number, lat: number) => Object.assign(Object.create(LngLat.prototype), {lng, lat}) as LngLat;
/** Bounds from four numbers that are not checked, as `lngLat` does. */
export const boundsOf = ([w, s, e, n]: number[]) => Object.assign(new LngLatBounds(), {_sw: lngLat(w, s), _ne: lngLat(e, n)}) as LngLatBounds;

export class LngLat {
    lng: number;
    lat: number;
    /** Throws for a longitude or latitude that is not a number and for a latitude outside -90 to 90, as MapLibre GL JS does. */
    constructor(lng: number, lat: number) {
        if (isNaN(lng) || isNaN(lat)) throw new Error(`[map-jr-gl] E4264 new LngLat(${lng}, ${lat}): the longitude and the latitude must be numbers. Pass two finite numbers.`);
        this.lng = +lng;
        this.lat = +lat;
        if (this.lat > 90 || this.lat < -90) throw new Error(`[map-jr-gl] E14264 new LngLat(${lng}, ${lat}): the latitude must be between -90 and 90. Pass a latitude in that range.`);
    }
    /** The same position with the longitude in -180 to 180, where 180 stays 180 and -180 becomes 180, as in MapLibre GL JS. */
    wrap() { const w = ((this.lng + 180) % 360 + 360) % 360 - 180; return new LngLat(w === -180 ? 180 : w, this.lat); }
    toArray(): [number, number] { return [this.lng, this.lat]; }
    toString() { return `LngLat(${this.lng}, ${this.lat})`; }
    /** The distance to another position in meters, on a sphere. */
    distanceTo(other: LngLatInput) {
        // The formula of Vincenty for a sphere, as in MapLibre GL JS: the arc cosine of the law of cosines gives NaN for some opposite points and loses small distances (#5195).
        const o = LngLat.convert(other), rad = Math.PI / 180, lat1 = this.lat * rad, lat2 = o.lat * rad, d = (o.lng - this.lng) * rad;
        const s1 = Math.sin(lat1), c1 = Math.cos(lat1), s2 = Math.sin(lat2), c2 = Math.cos(lat2), c = c2 * Math.cos(d);
        return 6371008.8 * Math.atan2(Math.hypot(c2 * Math.sin(d), c1 * s2 - s1 * c), s1 * s2 + c1 * c);
    }
    /** Converts a position to a `LngLat`, with numbers made of strings as in MapLibre GL JS. Throws for anything else. */
    static convert(v: LngLatInput): LngLat {
        if (v instanceof LngLat) return v;
        if (Array.isArray(v) && (v.length === 2 || v.length === 3)) return new LngLat(Number(v[0]), Number(v[1]));
        if (!Array.isArray(v) && typeof v === 'object' && v !== null) return new LngLat(Number('lng' in v ? v.lng : v.lon), Number(v.lat));
        throw new Error('[map-jr-gl] E24264 LngLat.convert(): the argument must be a LngLat, an object {lng, lat} or {lon, lat}, or an array [lng, lat]. Pass one of these.');
    }
}

export class LngLatBounds {
    // (The names of MapLibre GL JS, which pages read and which `JSON.stringify` writes, #5321.)
    /** @internal */ _sw?: LngLat;
    /** @internal */ _ne?: LngLat;
    constructor(sw?: LngLatInput | LngLatBoundsInput, ne?: LngLatInput) {
        if (sw === undefined) return;
        // As in MapLibre GL JS, the corners are kept as given: a west edge east of the east edge crosses the antimeridian.
        if (ne !== undefined) { this.setSouthWest(sw as LngLatInput).setNorthEast(ne); return; }
        if (sw instanceof LngLatBounds) { this.extend(sw); return; }
        const b = sw as unknown[];
        if (b.length === 4) this.setSouthWest([b[0], b[1]] as [number, number]).setNorthEast([b[2], b[3]] as [number, number]);
        else this.setSouthWest(b[0] as LngLatInput).setNorthEast(b[1] as LngLatInput);
    }
    /** Keeps a copy of the position, as MapLibre GL JS does. */
    setSouthWest(sw: LngLatInput) { this._sw = sw instanceof LngLat ? lngLat(sw.lng, sw.lat) : LngLat.convert(sw); return this; }
    setNorthEast(ne: LngLatInput) { this._ne = ne instanceof LngLat ? lngLat(ne.lng, ne.lat) : LngLat.convert(ne); return this; }
    /** Makes the bounds larger so that they contain a position or other bounds. */
    extend(v: LngLatInput | LngLatBoundsInput | null | undefined): this {
        // As in MapLibre GL JS, a value that is no position and no bounds changes nothing.
        if (!v) return this;
        if (v instanceof LngLatBounds) { if (v._sw && v._ne) { this.extend(v._sw); this.extend(v._ne); } return this; }
        if (Array.isArray(v) && (v.length === 4 || v.every(Array.isArray))) {
            const b = v as unknown[];
            if (b.length === 4) { this.extend([b[0], b[1]] as [number, number]); this.extend([b[2], b[3]] as [number, number]); }
            else { this.extend(b[0] as LngLatInput); this.extend(b[1] as LngLatInput); }
            return this;
        }
        if (!Array.isArray(v) && !(v instanceof LngLat) && !(typeof v === 'object' && ('lng' in v || 'lon' in v) && 'lat' in v)) return this;
        const p = LngLat.convert(v as LngLatInput);
        this._sw = this._sw ? new LngLat(Math.min(this._sw.lng, p.lng), Math.min(this._sw.lat, p.lat)) : new LngLat(p.lng, p.lat);
        this._ne = this._ne ? new LngLat(Math.max(this._ne.lng, p.lng), Math.max(this._ne.lat, p.lat)) : new LngLat(p.lng, p.lat);
        return this;
    }
    getSouthWest() { return this._sw!; }
    getNorthEast() { return this._ne!; }
    getNorthWest() { return new LngLat(this.getWest(), this.getNorth()); }
    getSouthEast() { return new LngLat(this.getEast(), this.getSouth()); }
    getWest() { return this._sw!.lng; }
    getSouth() { return this._sw!.lat; }
    getEast() { return this._ne!.lng; }
    getNorth() { return this._ne!.lat; }
    getCenter() { return new LngLat((this.getWest() + this.getEast()) / 2, (this.getSouth() + this.getNorth()) / 2); }
    isEmpty() { return !(this._sw && this._ne); }
    contains(v: LngLatInput) {
        const p = LngLat.convert(v), w = this.getWest(), e = this.getEast();
        // As MapLibre GL JS does, bounds whose west edge is east of the east edge contain the longitudes from east to west.
        return (w > e ? p.lng <= w && p.lng >= e : p.lng >= w && p.lng <= e) && p.lat >= this.getSouth() && p.lat <= this.getNorth();
    }
    toArray(): [[number, number], [number, number]] { return [this._sw!.toArray(), this._ne!.toArray()]; }
    toString() { return `LngLatBounds(${this._sw}, ${this._ne})`; }
    /** Converts bounds given as an array. `null` and `undefined` come back as they are, as in MapLibre GL JS. */
    static convert(v: LngLatBoundsInput): LngLatBounds;
    static convert(v: null | undefined): null | undefined;
    static convert(v: LngLatBoundsInput | null | undefined): LngLatBounds | null | undefined { return !v || v instanceof LngLatBounds ? v as LngLatBounds | null | undefined : new LngLatBounds(v); }
    // The four sides as plain values, which earlier versions of this library returned from getBounds().
    get west() { return this.getWest(); }
    get south() { return this.getSouth(); }
    get east() { return this.getEast(); }
    get north() { return this.getNorth(); }
}
