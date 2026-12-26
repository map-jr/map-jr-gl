// The methods of `LngLatBounds` that exist only in MapLibre GL JS. They are on the class here, so that the core does not carry them
// and the bounds that the core creates (`getBounds()`) have them in the compat entry.
import {LngLat, LngLatBounds, type LngLatBoundsInput} from '../geo/lnglat.ts';

declare module '../geo/lnglat.ts' {
    interface LngLatBounds {
        /** Copies of the bounds with the east edge increased by 360 degrees when it is west of the west edge. */
        adjustAntiMeridian(): LngLatBounds;
        /** Whether the bounds share an area with other bounds, also across the antimeridian. */
        intersects(other: LngLatBoundsInput): boolean;
    }
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace LngLatBounds {
        /** The bounds of a square around a position with a half side in meters. */
        function fromLngLat(center: LngLat, radius?: number): LngLatBounds;
    }
}

/** Adds the methods to the class. The compat entry calls it once (a call, so that a bundler does not drop it). */
export function addLngLatBoundsMethods() {
    const wrap = (n: number) => { const x = ((n + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x; };
    const proto = LngLatBounds.prototype;
    LngLatBounds.fromLngLat = (center: LngLat, radius = 0) => {
        const lat = 360 * radius / 40075017, lng = lat / Math.cos(Math.PI / 180 * center.lat);
        return new LngLatBounds(new LngLat(center.lng - lng, center.lat - lat), new LngLat(center.lng + lng, center.lat + lat));
    };
    proto.adjustAntiMeridian = function (this: LngLatBounds) {
        const sw = this.getSouthWest(), ne = this.getNorthEast();
        return new LngLatBounds(new LngLat(sw.lng, sw.lat), new LngLat(sw.lng > ne.lng ? ne.lng + 360 : ne.lng, ne.lat));
    };
    proto.intersects = function (this: LngLatBounds, other: LngLatBoundsInput) {
        const o = LngLatBounds.convert(other);
        if (!(o.getNorth() >= this.getSouth() && o.getSouth() <= this.getNorth())) return false;
        if (Math.abs(this.getEast() - this.getWest()) >= 360 || Math.abs(o.getEast() - o.getWest()) >= 360) return true;
        const tw = wrap(this.getWest()), te = wrap(this.getEast()), ow = wrap(o.getWest()), oe = wrap(o.getEast()), tWraps = tw > te, oWraps = ow > oe, west = ow <= te, east = oe >= tw;
        // (Bounds across the antimeridian share an area with others that reach one of their sides.)
        return tWraps && oWraps || (tWraps || oWraps ? west || east : west && east);
    };
}
