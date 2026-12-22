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
/**
 * The batches `layers` of a tile, before `toGL` or `tessellate`, with vertices for the plain walls of buildings, as the walls with a
 * pattern have them. (Plain walls are in a texture, see `WALL` in src/tiles/tile.ts. The tests that read the vertices of walls use
 * this, and `wall-texture.test.ts` checks that the texture has the same walls.)
 */
export function wallVertices<T extends Record<string, any>>(layers: T): T {
    for (const b of Object.values(layers)) if (b.height) b.ed = true;
    return layers;
}
/** A tile of `buildTile` with `wallVertices`. */
export const withWallVertices = <T extends {layers: Record<string, any>}>(ir: T): T => { wallVertices(ir.layers); return ir; };
/** The layers of a tile without the distances along the ring that `wallVertices` adds. */
export const withoutDistances = (layers: Record<string, any>): Record<string, any> => Object.fromEntries(Object.entries(layers).map(([id, {ed, ...g}]) => [id, g]));
