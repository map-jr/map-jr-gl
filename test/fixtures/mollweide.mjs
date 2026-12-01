// The Mollweide projection as `addFlatProjection` takes it, for the tests of flat projections (#2825): test/unit and
// test/interact.mjs. The auxiliary angle t solves 2t + sin 2t = π sin φ by Newton's method; at the poles t is ±π/2.
// The formulas are those of Snyder, "Map Projections: A Working Manual" (1987), p. 251.
export const MOLLWEIDE = {
    name: 'mollweide',
    project(lambda, phi) {
        let t = phi;
        for (let i = 0; i < 20; i++) {
            const d = 2 + 2 * Math.cos(2 * t);
            if (d < 1e-9) break;
            const step = (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(phi)) / d;
            t -= step;
            if (Math.abs(step) < 1e-12) break;
        }
        return [2 * Math.SQRT2 / Math.PI * lambda * Math.cos(t), Math.SQRT2 * Math.sin(t)];
    },
    glsl: `float t = phi;
for (int i = 0; i < 20; i++) {
  float d = 2.0 + 2.0 * cos(2.0 * t);
  if (d < 1e-6) break;
  t -= (2.0 * t + sin(2.0 * t) - 3.141592653589793 * sin(phi)) / d;
}
return vec2(0.9003163161571061 * lambda * cos(t), 1.4142135623730951 * sin(t));`,
};
