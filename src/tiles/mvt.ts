/** Minimal protobuf reader and Mapbox Vector Tile decoder. */
export class Pbf {
    pos = 0;
    constructor(public buf: Uint8Array, public end = buf.length) {}

    varint(): number {
        const b = this.buf;
        let v = 0, mul = 1, byte, n = 0;
        // (At most 10 bytes, as in protobuf: a longer run from a file would make the value Infinity or NaN.)
        do {
            byte = b[this.pos++];
            v += (byte & 0x7f) * mul;
            mul *= 128;
        } while (byte & 0x80 && ++n < 10);
        return v;
    }
    /** A signed `int64` (the field `int_value`): a negative value takes 10 bytes, and the unsigned reading gives about 1.8e19. */
    int64(): number {
        const start = this.pos, v = this.varint();
        if (v < 2 ** 63) return v;
        // (A double cannot hold 2^64 - 5, so the bytes are read again as a 64-bit integer.)
        let u = 0n;
        for (let i = start, shift = 0n; i < this.pos; i++, shift += 7n) u |= BigInt(this.buf[i] & 0x7f) << shift;
        return Number(BigInt.asIntN(64, u));
    }
    svarint(): number {
        const n = this.varint();
        return n % 2 === 1 ? -(n + 1) / 2 : n / 2;
    }
    skip(wire: number) {
        if (wire === 0) this.varint();
        else if (wire === 1) this.pos += 8;
        else if (wire === 2) this.pos = this.varint() + this.pos; // (the length is read first: it moves `pos`)
        else if (wire === 5) this.pos += 4;
        else throw new Error('Unsupported protobuf wire type ' + wire);
    }
    /** Returns a reader scoped to a length-delimited field and advances past it. */
    sub(): Pbf {
        const len = this.varint();
        const p = new Pbf(this.buf, Math.min(this.end, this.pos + len)); // (a length from the file is not trusted past its parent)
        p.pos = this.pos;
        this.pos += len;
        return p;
    }
}

const utf8 = new TextDecoder();

export class VTFeature {
    /** The `id` of the feature in the tile, or the property that `promoteId` of the source names (see `decodeVectorTile`). */
    id: number | string | undefined;
    /** 1 point, 2 line, 3 polygon */
    type = 0;
    private tagPos = -1;
    private tagEnd = 0;
    private geomPos = -1;
    private geomEnd = 0;
    private props: Record<string, any> | undefined;

    constructor(p: Pbf, private layer: VTLayer) {
        while (p.pos < p.end) {
            const tag = p.varint(), field = tag >> 3;
            if (field === 1) this.id = p.varint();
            else if (field === 3) this.type = p.varint();
            else if (field === 2 || field === 4) {
                const len = Math.min(p.varint(), p.end - p.pos); // (a length from the file is not trusted past its parent)
                if (field === 2) { this.tagPos = p.pos; this.tagEnd = p.pos + len; } else { this.geomPos = p.pos; this.geomEnd = p.pos + len; }
                p.pos += len;
            } else p.skip(tag & 7);
        }
    }

    get properties(): Record<string, any> {
        if (!this.props) {
            this.props = {};
            if (this.tagPos >= 0) {
                const p = new Pbf(this.layer.buf, this.tagEnd);
                p.pos = this.tagPos;
                while (p.pos < p.end) {
                    const k = this.layer.keys[p.varint()];
                    this.props[k] = this.layer.values[p.varint()];
                }
            }
        }
        return this.props;
    }

    /** Appends rings to `coords` (scaled to `extent`) and their cumulative end offsets (in points) to `ringEnds`. */
    geometry(extent: number, coords: number[], ringEnds: number[]): number {
        if (this.geomPos < 0) return 0;
        const p = new Pbf(this.layer.buf, this.geomEnd);
        p.pos = this.geomPos;
        const scale = extent / this.layer.extent;
        // (No closures: the two that each call made allocated more than the coordinates that it reads, #3362.)
        let cmd = 1, len = 0, x = 0, y = 0, rings = 0, open = false;
        while (p.pos < p.end) {
            if (len <= 0) {
                const c = p.varint();
                cmd = c & 7;
                len = c >> 3;
            }
            len--;
            if (cmd === 1 || cmd === 2) {
                x += p.svarint();
                if (p.pos >= p.end) break; // (a geometry that ends in the middle of a point)
                y += p.svarint();
                if (cmd === 1 && this.type !== 1 && open) { ringEnds.push(coords.length / 2); rings++; }
                const px = Math.round(x * scale), py = Math.round(y * scale);
                coords.push(px < -32768 ? -32768 : px > 32767 ? 32767 : px, py < -32768 ? -32768 : py > 32767 ? 32767 : py);
                open = this.type !== 1;
                if (!open) { ringEnds.push(coords.length / 2); rings++; }
            } else if (cmd === 7) {
                // (A ClosePath has no numbers, so a count above 1 reads nothing more: the rest of the count is left out,
                // or a tile with a count of 2^28 in a few bytes would keep the worker in this loop.)
                if (open) { ringEnds.push(coords.length / 2); rings++; open = false; }
                len = 0;
            } else throw new Error('Unknown vector tile command ' + cmd);
        }
        if (open) { ringEnds.push(coords.length / 2); rings++; }
        return rings;
    }
}

export class VTLayer {
    name = '';
    extent = 4096;
    keys: string[] = [];
    values: any[] = [];
    features: VTFeature[] = [];
    buf: Uint8Array;

    constructor(p: Pbf) {
        this.buf = p.buf;
        const feats: Pbf[] = [];
        while (p.pos < p.end) {
            const tag = p.varint(), field = tag >> 3;
            if (field === 1) { const s = p.sub(); this.name = utf8.decode(s.buf.subarray(s.pos, s.end)); } else if (field === 2) feats.push(p.sub());
            else if (field === 3) { const s = p.sub(); this.keys.push(utf8.decode(s.buf.subarray(s.pos, s.end))); } else if (field === 4) this.values.push(readValue(p.sub()));
            else if (field === 5) this.extent = p.varint() || 4096; // (an extent of 0 would give coordinates that are no numbers)
            else p.skip(tag & 7);
        }
        for (const f of feats) this.features.push(new VTFeature(f, this));
    }
}

function readValue(p: Pbf): any {
    let v: any = null;
    const dv = new DataView(p.buf.buffer, p.buf.byteOffset);
    while (p.pos < p.end) {
        const tag = p.varint(), field = tag >> 3;
        if (field === 1) { const s = p.sub(); v = utf8.decode(s.buf.subarray(s.pos, s.end)); } else if (field === 2) { v = dv.getFloat32(p.pos, true); p.pos += 4; } else if (field === 3) { v = dv.getFloat64(p.pos, true); p.pos += 8; } else if (field === 4) v = p.int64();
        else if (field === 5) v = p.varint();
        else if (field === 6) v = p.svarint();
        else if (field === 7) v = !!p.varint();
        else p.skip(tag & 7);
    }
    return v;
}

/**
 * `promoteId`: the property that gives the id of each feature, or such a property for each source layer. As in MapLibre
 * GL JS, a boolean becomes 0 or 1, and a feature without the property (or a layer that the object does not name) has
 * no id.
 */
export function decodeVectorTile(bytes: Uint8Array, promoteId?: string | Record<string, string>): Record<string, VTLayer> {
    const p = new Pbf(bytes);
    // (No prototype: a layer of a tile can have the name `__proto__`.)
    const layers: Record<string, VTLayer> = Object.create(null);
    while (p.pos < p.end) {
        const tag = p.varint();
        // (Some programs give a tile in a larger buffer, with zeros after its end. No field has the number 0.)
        if (!tag) break;
        if (tag >> 3 === 3) {
            const l = new VTLayer(p.sub());
            if (promoteId != null) {
                const key = typeof promoteId === 'string' ? promoteId : promoteId[l.name];
                for (const f of l.features) {
                    const v = key === undefined ? undefined : f.properties[key];
                    f.id = typeof v === 'boolean' ? +v : typeof v === 'number' || typeof v === 'string' ? v : undefined;
                }
            }
            if (l.features.length) layers[l.name] = l;
        } else p.skip(tag & 7);
    }
    return layers;
}
