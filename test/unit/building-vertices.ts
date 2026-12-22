// Not a test: a batch of buildings with four numbers for each vertex in `v` (x, y, the height, and what the vertex is), as
// the tests read it. The tile has x and y in `pos`, in 16 bits where they are whole (see `tessellateExtrusion`).
export function fourNumbers(g: any): any {
    if (g?.type !== 'extrusion') return g;
    const {type, pos, v, ...rest} = g, out = new Float32Array(v.length * 2);
    for (let i = 0; i < v.length / 2; i++) out.set([pos[i * 2], pos[i * 2 + 1], v[i * 2], v[i * 2 + 1]], i * 4);
    return {type, v: out, ...rest};
}
/** The same for each layer of a tile. */
export const fourNumbersOf = (layers: Record<string, any>): Record<string, any> => Object.fromEntries(Object.entries(layers).map(([id, g]) => [id, fourNumbers(g)]));
