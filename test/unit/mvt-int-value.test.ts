// Issue #4257: a negative int_value property of a vector tile is a 10-byte varint and must decode as a negative number.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeVectorTile} from '../../src/tiles/mvt.ts';

const varint = (n: bigint): number[] => {
    let u = BigInt.asUintN(64, n);
    const out: number[] = [];
    do { const b = Number(u & 0x7fn); u >>= 7n; out.push(u ? b | 0x80 : b); } while (u);
    return out;
};
const ld = (field: number, body: number[]): number[] => [(field << 3) | 2, ...varint(BigInt(body.length)), ...body];
const val = (field: number, n: bigint): number[] => [(field << 3), ...varint(n)];
const str = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
const tile = (values: number[][]): Uint8Array => {
    const tags = values.flatMap((_, i) => [i, i]);
    const feat = [0x18, 1, ...ld(2, tags), ...ld(4, [9, 0, 0])];
    const layer = [0x78, 2, ...ld(1, str('t')), ...ld(2, feat), ...values.flatMap((_, i) => ld(3, str('k' + i))),
        ...values.flatMap((v) => ld(4, v)), 0x28, 0x80, 0x20];
    return Uint8Array.from(ld(3, layer));
};

test('int_value, uint_value and sint_value decode as in MapLibre GL JS', () => {
    const t = decodeVectorTile(tile([val(4, -5n), val(4, 7n), val(4, -(2n ** 40n)), val(5, 9n), val(6, 5n)]));
    const props = t.t.features[0].properties;
    assert.equal(props.k0, -5);
    assert.equal(props.k1, 7);
    assert.equal(props.k2, -(2 ** 40));
    assert.equal(props.k3, 9);
    assert.equal(props.k4, -3);
});
