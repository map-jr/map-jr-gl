// The Arabic shaping of line breaking in a style with glyphs (#4144): MapLibre GL JS measures Arabic with the advances of the glyph
// files, each letter in its presentation form. A part of the worker that loads on demand (`arabic`), the first time that a label of
// a style with glyphs has an Arabic letter.

/**
 * The joining types of Unicode that MapLibre GL JS gives the characters of Arabic writing (`ENCODED_JOINING_TYPES` of its
 * `arabic_shaping.ts`, copied): for each type, ranges "start,length" in base 36, each start counted from the end of the range before.
 * T is a mark (transparent), R joins the letter before, D joins both neighbors, and C (tatweel, ZWJ) joins both and has no form.
 */
const JOINING: Record<string, string> = {
    T: '174,b;1,1;1a,l;g,1;2t,7;2,6;2,2;1,4;bt,9;16,o;1,t;1clb,1',
    R: '17m,4;1,1;1,1;5,4;l,1;14,3;1,3;g,i;12,1;2,9;1,1;1,1;2,2;1,1;o,2;2x,3;f,2;4,1;1,2;3,2;6u,j;b,1;r,3;1,1;2,2;6,1',
    D: '17k,1;5,1;1,1;1,5;4,d;1,7;1,2;z,2;8,g;i,12;1,2;9,1;1,1;1,2;14,3;2,1;28,9;3,f;2,4;1,1;2,3;2,6;7a,1;2,5;1,1;g,a;5,2;2,6;1,f',
    C: '18g,1;g2,3;4nb,1',
};
/** By code point: how a character joins (0 a mark, 2 the letter before, 4 both neighbors, 5 both without a form; see `JOINING`), and the presentation forms by text (see `presentationForms`). */
let JOINING_TYPE: Map<number, number> | undefined, FORMS: Map<string, string[]>;
/**
 * The characters of the text, with each Arabic letter as the presentation form that its neighbors give it, each vowel mark as the form
 * that its letter gives it, and lam with alef as their ligature. MapLibre GL JS writes Arabic text so before it measures and draws it
 * from the glyph files (`applyArabicShaping`; #4144). The forms come from the compatibility decompositions of Unicode
 * (`normalize('NFKC')`), which give the forms of a letter in the order isolated, final, initial, medial, as MapLibre has them.
 */
export function presentationForms(text: string): string[] {
    if (!JOINING_TYPE) {
        JOINING_TYPE = new Map(); FORMS = new Map();
        for (const [type, ranges] of Object.entries(JOINING)) {
            let end = 0;
            for (const r of ranges.split(';')) {
                const [d, n] = r.split(',').map(x => parseInt(x, 36));
                for (let c = end + d; c < end + d + n; c++) JOINING_TYPE.set(c, type === 'T' ? 0 : type === 'R' ? 2 : type === 'D' ? 4 : 5);
                end += d + n;
            }
        }
        for (let c = 0xFE70; c !== 0xFE00; c = c === 0xFEFC ? 0xFB50 : c + 1) {
            const form = String.fromCharCode(c), base = form.normalize('NFKC'), mark = /^([ ـ])(\p{Mn})$/u.exec(base);
            if (mark) (FORMS.get(mark[2]) ?? FORMS.set(mark[2], []).get(mark[2])!)[mark[1] === ' ' ? 0 : 3] = form;
            else if (/^([؀-ۿ]|ل[آأإا])$/.test(base)) FORMS.get(base)?.push(form) ?? FORMS.set(base, [form]);
        }
        // (The form of U+0677 decomposes into two characters.)
        FORMS.set('ٷ', ['ﯝ']);
    }
    const chars = [...text], forms = FORMS, kind = (ch: string) => JOINING_TYPE!.get(ch.codePointAt(0)!) ?? 1;
    // The form of a letter: 0 isolated, 1 final, 2 initial, 3 medial, or -1 for a letter that joins neither neighbor. A mark does not count as a neighbor.
    const seen = chars.map((ch, i) => [i, kind(ch)]).filter(([, k]) => k), form: number[] = [];
    seen.forEach(([i, k], n) => form[i] = k < 2 || k > 4 ? -1 : (n && seen[n - 1][1] > 3 ? 1 : 0) + (k > 3 && (seen[n + 1]?.[1] ?? 0) > 1 ? 2 : 0));
    const out: string[] = [];
    for (let i = 0, letter = 0, skip = -1; i < chars.length; i++) {
        const ch = chars[i], f = forms.get(ch);
        // (A mark takes its medial form after a letter that joins the next one, as in MapLibre; the alef of a ligature is left out.)
        if (!kind(ch)) { out.push(f?.[letter > 1 ? 3 : 0] ?? f?.[0] ?? ch); continue; }
        letter = form[i];
        if (i === skip) continue;
        let j = i + 1;
        while (j < chars.length && !kind(chars[j])) j++;
        const lig = ch === 'ل' && forms.get(ch + chars[j]);
        if (lig) skip = j;
        out.push(lig ? lig[form[i] & 1] : form[i] < 0 ? ch : f?.[form[i]] ?? f?.[0] ?? ch);
    }
    return out;
}
