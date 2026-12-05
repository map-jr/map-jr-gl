import type {FontSource} from '../style/resolve.ts';

// A CSS string: a character that could end the string, the rule or the style element is written as a hex escape.
const css = (v: string) => v.replace(/[\\"'<>&\n\r\f]/g, c => `\\${c.charCodeAt(0).toString(16)} `);

/**
 * The `@font-face` rules of the web fonts of a render, for the first view. The URLs come from a style of another party:
 * only `http:`, `https:` and `data:` URLs stay, and an `http:` or `https:` URL stays only when its host is in `hosts`
 * (when there is a list). The server does not load a font.
 * @returns The rules, and the URLs that were left out.
 */
export function fontFaceRules(fonts: FontSource[], hosts?: string[]): {rules: string[]; left: string[]} {
    const rules = new Set<string>(), left: string[] = [];
    for (const f of fonts) {
        let url: URL | undefined;
        try { url = new URL(f.src); } catch { /* not a complete URL */ }
        const web = url && /^https?:$/.test(url.protocol);
        if (!url || !(web ? !hosts || hosts.includes(url.hostname.toLowerCase()) : url.protocol === 'data:') || rules.size >= 64) { left.push(f.src); continue; }
        const range = f.unicodeRange && /^[Uu+0-9a-fA-F?, -]+$/.test(f.unicodeRange) ? `unicode-range:${f.unicodeRange};` : '';
        rules.add(`@font-face{font-family:"${css(f.family)}";font-weight:${+f.weight! || 400};font-style:${f.style === 'italic' ? 'italic' : 'normal'};${range}src:url("${css(url.href)}")}`);
    }
    return {rules: [...rules], left};
}
