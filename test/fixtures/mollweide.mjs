// The Mollweide projection as `addProjection` takes it without a tile grid, for the tests of reprojected projections
// (#2825): test/unit and test/interact.mjs. It has the shape of a converter of proj4 ('+proj=moll', with the radius
// 6,378,137 m of proj4): `forward` takes [lng, lat] in degrees to [x, y] in meters, and `inverse` goes back, with null
// outside the outline. The auxiliary angle t solves 2t + sin 2t = π sin φ by Newton's method; at the poles t is ±π/2.
// The formulas are those of Snyder, "Map Projections: A Working Manual" (1987), p. 251.
// (The object is written so that its source text also runs in a worker: `mollweideHandler` below.)
export const MOLLWEIDE = {
    name: 'custom:mollweide',
    definition: '+proj=moll',
    projection: {
        forward([lng, lat]) {
            const R = 6378137, l = lng * Math.PI / 180, p = lat * Math.PI / 180;
            let t = p;
            for (let i = 0; i < 30; i++) {
                const d = 2 + 2 * Math.cos(2 * t);
                if (d < 1e-12) break;
                const step = (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(p)) / d;
                t -= step;
                if (Math.abs(step) < 1e-13) break;
            }
            return [R * 2 * Math.SQRT2 / Math.PI * l * Math.cos(t), R * Math.SQRT2 * Math.sin(t)];
        },
        inverse([x, y]) {
            const R = 6378137, s = y / (R * Math.SQRT2);
            if (!(Math.abs(s) <= 1)) return null;
            const t = Math.asin(s), c = Math.cos(t), lng = c < 1e-12 ? 0 : Math.PI * x / (2 * Math.SQRT2 * R * c) * 180 / Math.PI;
            if (Math.abs(lng) > 180) return null;
            return [lng, Math.asin(Math.max(-1, Math.min(1, (2 * t + Math.sin(2 * t)) / Math.PI))) * 180 / Math.PI];
        },
    },
    glsl: `float p = radians(lat), t = p;
for (int i = 0; i < 30; i++) {
  float d = 2.0 + 2.0 * cos(2.0 * t);
  if (d < 1e-6) break;
  t -= (2.0 * t + sin(2.0 * t) - 3.141592653589793 * sin(p)) / d;
}
return 6378137.0 * vec2(0.9003163161571061 * radians(lng) * cos(t), 1.4142135623730951 * sin(t));`,
};

/** The text of a script for `importScriptInWorkers` that sets a projection handler, which makes the converter of `MOLLWEIDE` from its definition. */
export const mollweideHandler = () => `const MOLLWEIDE = {projection: {forward: ${MOLLWEIDE.projection.forward.toString().replace(/^forward/, 'function')}, inverse: ${MOLLWEIDE.projection.inverse.toString().replace(/^inverse/, 'function')}}};
self.setProjectionHandler(definition => { if (definition !== '+proj=moll') throw new Error('unknown definition ' + definition); return MOLLWEIDE.projection; });`;
