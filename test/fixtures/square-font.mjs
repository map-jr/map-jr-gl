// Minimal TrueType fonts for tests, made in memory.
const u16 = n => [(n >> 8) & 255, n & 255], i16 = n => u16(n & 0xffff), u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
// The outline of one rectangle: one contour of four points on the curve, from (x0, y0) to (x1, y1) in font units.
const rectangle = (x0, y0, x1, y1) => [...i16(1), ...i16(x0), ...i16(y0), ...i16(x1), ...i16(y1), ...u16(3), ...u16(0), 1, 1, 1, 1,
    ...i16(x0), ...i16(x1 - x0), ...i16(0), ...i16(x0 - x1), ...i16(y0), ...i16(0), ...i16(y1 - y0), ...i16(0)];

// The font file of `glyf` (glyph 0 is empty and the others follow at the offsets of `loca`), `cmap` (one subtable for
// Windows Unicode), `hmtx` (one advance for each glyph) and the first and last character of `cmap`.
function fontFile(familyName, {glyf, loca, cmap, hmtx, first, last}) {
    const glyphs = hmtx.length;
    const head = [...u32(0x10000), ...u32(0x10000), ...u32(0), ...u32(0x5f0f3cf5), ...u16(0x000b), ...u16(1000),
        ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...i16(0), ...i16(-100), ...i16(1000), ...i16(900), ...u16(0), ...u16(8), ...i16(2), ...i16(0), ...i16(0)];
    const hhea = [...u32(0x10000), ...i16(900), ...i16(-100), ...i16(0), ...u16(1000), ...i16(0), ...i16(0), ...i16(1000),
        ...i16(1), ...i16(0), ...i16(0), ...i16(0), ...i16(0), ...i16(0), ...i16(0), ...i16(0), ...u16(glyphs)];
    const maxp = [...u32(0x10000), ...u16(glyphs), ...u16(4), ...u16(1), ...u16(0), ...u16(0), ...u16(1), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u16(0)];
    const os2 = [...u16(1), ...i16(1000), ...u16(400), ...u16(5), ...u16(0), ...Array(20).fill(0), ...i16(0), ...Array(10).fill(0),
        ...Array(16).fill(0), ...Array(4).fill(0), ...u16(0x40), ...u16(first), ...u16(last), ...i16(900), ...i16(-100), ...i16(0), ...u16(900), ...u16(100), ...u32(1), ...u32(0)];
    const names = [[1, familyName], [2, 'Regular'], [4, familyName + ' Regular'], [6, familyName.replace(/\s/g, '') + '-Regular']];
    const strings = names.map(([, s]) => [...s].flatMap(c => u16(c.charCodeAt(0))));
    let offset = 0;
    const records = names.flatMap(([id], i) => { const r = [...u16(3), ...u16(1), ...u16(0x409), ...u16(id), ...u16(strings[i].length), ...u16(offset)]; offset += strings[i].length; return r; });
    const name = [...u16(0), ...u16(names.length), ...u16(6 + 12 * names.length), ...records, ...strings.flat()];
    const post = [...u32(0x30000), ...u32(0), ...i16(0), ...i16(0), ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...u32(0)];
    const tables = Object.entries({'OS/2': os2, cmap: [...u16(0), ...u16(1), ...u16(3), ...u16(1), ...u32(12), ...cmap], glyf, head, hhea,
        hmtx: hmtx.flatMap(a => [...u16(a), ...i16(0)]), loca, maxp, name, post});
    const out = [...u32(0x10000), ...u16(tables.length), ...u16(128), ...u16(3), ...u16(tables.length * 16 - 128)];
    let at = 12 + 16 * tables.length;
    const body = [];
    for (const [tag, data] of tables) {
        const padded = [...data]; while (padded.length % 4) padded.push(0);
        let sum = 0; for (let i = 0; i < padded.length; i += 4) sum = (sum + ((padded[i] << 24) | (padded[i + 1] << 16) | (padded[i + 2] << 8) | padded[i + 3])) >>> 0;
        out.push(...[...tag].map(c => c.charCodeAt(0)), ...u32(sum), ...u32(at), ...u32(data.length));
        body.push(...padded); at += padded.length;
    }
    return Buffer.from([...out, ...body]);
}

// Each printable ASCII character is a filled square of 1 em, so text drawn with it looks clearly different from text
// drawn with any font of the device.
export function squareFont(familyName = 'Test Square', advance = 1100) {
    // glyph 1: a square from (0, -100) to (1000, 900)
    const glyf = rectangle(0, -100, 1000, 900);
    while (glyf.length % 4) glyf.push(0);
    const loca = [...u16(0), ...u16(0), ...u16(glyf.length / 2)];
    // cmap format 4: 0x20–0x7E to glyph 1 (through the glyph id array), and the final segment.
    const cmap = [...u16(4), ...u16(32 + 2 * 95), ...u16(0), ...u16(4), ...u16(4), ...u16(1), ...u16(0),
        ...u16(0x7e), ...u16(0xffff), ...u16(0), ...u16(0x20), ...u16(0xffff), ...i16(0), ...i16(1), ...u16(4), ...u16(0), ...Array(95).fill(u16(1)).flat()];
    return fontFile(familyName, {glyf, loca, cmap, hmtx: [500, advance], first: 0x20, last: 0x7e});
}

// The Hebrew letters (U+05D0 to U+05EA) as the boxes of the glyph file of the checks of #1796 in test/interact/label-queries.mjs,
// at a size of 24 px: a box 8 px wide and 10 px high, with an advance of 10 px, and a space of 5 px. The top of the box is
// 18.12 px above the baseline, where MapLibre GL JS draws the box of the file: the file gives it the top -8, and MapLibre GL JS
// puts the baseline of a glyph file 26.12 px below the origin of that top (BASELINE in src/labels/text.ts). A browser that
// draws Hebrew with this font measures the advances that MapLibre GL JS reads from that file and draws the same ink.
export function hebrewBoxFont(familyName = 'Test Hebrew Box') {
    const px = n => Math.round(n * 1000 / 24);
    // glyph 1: the box; glyph 2: the space, which has no outline
    const glyf = rectangle(0, px(8.12), px(8), px(18.12));
    while (glyf.length % 4) glyf.push(0);
    const loca = [...u16(0), ...u16(0), ...u16(glyf.length / 2), ...u16(glyf.length / 2)];
    // cmap format 4 with three segments: the space to glyph 2 (by its delta), U+05D0 to U+05EA to glyph 1 (through the glyph id
    // array, which starts 4 bytes after the second range offset), and the final segment.
    const letters = 0x5ea - 0x5d0 + 1;
    const cmap = [...u16(4), ...u16(16 + 4 * 6 + 2 * letters), ...u16(0), ...u16(6), ...u16(4), ...u16(1), ...u16(2),
        ...u16(0x20), ...u16(0x5ea), ...u16(0xffff), ...u16(0), ...u16(0x20), ...u16(0x5d0), ...u16(0xffff),
        ...i16(2 - 0x20), ...i16(0), ...i16(1), ...u16(0), ...u16(4), ...u16(0), ...Array(letters).fill(u16(1)).flat()];
    return fontFile(familyName, {glyf, loca, cmap, hmtx: [500, px(10), px(5)], first: 0x20, last: 0x5ea});
}
