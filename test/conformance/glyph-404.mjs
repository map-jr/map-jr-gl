// The 404 of one glyph file that the tools of this folder do not count as an error (the owner, #5499). The library asks for the
// first glyph file of a layer before it knows that a label needs it, because the map is ready sooner then. MapLibre GL JS does
// not ask for it, and the browser writes the 404 of the server to the console.

/** True when `url` is a glyph file of the style: it matches `glyphs`, the template of the style, from its start to its end. */
export function isGlyphFile(url, glyphs) {
    if (typeof glyphs !== 'string' || !glyphs.includes('{range}')) return false;
    const pattern = glyphs.split(/(\{fontstack\}|\{range\})/).map(p => p === '{fontstack}' ? '[^/?#]+' : p === '{range}' ? '\\d+-\\d+' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
    return new RegExp(`^${pattern}$`).test(url);
}

/**
 * The errors without the 404 of one glyph file. `errors` has an entry for each error, with the `url` and the `status` when it
 * is the answer to a request. A second glyph file with a 404, another status, and the 404 of any other file stay errors.
 */
export function withoutGlyph404(errors, glyphs) {
    const first = errors.find(e => e.status === 404 && isGlyphFile(e.url, glyphs));
    return first ? errors.filter(e => e.status !== 404 || e.url !== first.url) : errors;
}
