import {orderCredits} from '../controls/controls.ts';
import {cleanCredits} from './credits.ts';

// The most characters of the credits in an image, and the height of a line of them in CSS pixels.
const MAX_LENGTH = 1000, LINE = 15;

/**
 * The credits as a box in the bottom right corner of the HTML that Takumi draws, or an empty string when they have no text. The credits
 * come from other parties: only their text is drawn, escaped and cut to `MAX_LENGTH` characters. Takumi wraps the text, because
 * only it knows the width of the font. The box is as wide as the image at most, and the lines that do not fit into half of its height
 * are cut with an ellipsis.
 * @internal
 */
export function imageCredits(credits: string[], o: {height: number; dark: boolean; fontFamily: string}): string {
    const texts = orderCredits(credits.map(c => cleanCredits(c).replace(/<[^>]*>/g, '').trim()).filter(Boolean)).join(' | ');
    if (!texts) return '';
    // (A character reference counts as one character and is not cut in two.)
    const parts = texts.slice(0, MAX_LENGTH * 40).match(/&#?\w{1,31};|[^]/gu)!;
    const text = parts.length > MAX_LENGTH ? parts.slice(0, MAX_LENGTH).join('') + '…' : texts;
    const lines = Math.max(1, Math.floor((o.height / 2 - 4) / LINE)), colors = o.dark ? 'background:rgba(30,30,30,.75);color:#ccc' : 'background:rgba(255,255,255,.75);color:#333';
    return `<div style="position:absolute;right:0;bottom:0;box-sizing:border-box;max-width:100%;padding:2px 6px;border-top-left-radius:8px;${colors};` +
        `font-family:${o.fontFamily.replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`)};font-size:11px;line-height:${LINE}px;overflow-wrap:anywhere;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines}">${text}</div>`;
}
