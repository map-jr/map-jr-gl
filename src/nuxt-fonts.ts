/**
 * The fonts of the labels of `<MapJrImage>` (#3396): the option `image.fonts` of the module for Nuxt (src/nuxt.ts). Takumi draws
 * a label only in a font that is registered with it, so the module collects the font files at build, and the image route registers
 * them (src/nuxt-image-server.ts). Only src/nuxt.ts imports this file, so the build puts it into dist/nuxt.js.
 */
// @ts-ignore: the kit of Nuxt comes with the application, it is not a dependency of this library
import {hasNuxtModule} from '@nuxt/kit';
// (The module runs in Node.js, and the types of Node.js are not in the tsconfig of the library.)
// @ts-ignore
import {mkdir, readFile, writeFile} from 'node:fs/promises';
// @ts-ignore
import {join, resolve} from 'node:path';

/** An entry of `image.fonts`: a family or a `text-font` name that @nuxt/fonts finds, or the file of a `text-font` name. */
type ImageFont = string | {name: string; src: string; unicodeRange?: string};
/** A face that the image route registers with Takumi: its file in the server assets and the fields of `registerFont` (src/nuxt-image-server.ts). */
export interface ImageFontFace { file: string; name: string; weight?: number; style?: string; unicodeRange?: [number, number][] }
/** The module of the server that lists the faces, and the server assets that hold their files. */
const FONTS = '#map-jr-gl/image-fonts', FONT_ASSETS = 'map-jr-gl-fonts';

/** The valid entries of `image.fonts`. With `warn`, it warns for each other entry. */
function fontList(list: unknown, warn: boolean): ImageFont[] {
    if (list === undefined) return [];
    const all = Array.isArray(list) ? list : [list];
    return all.filter((font, i) => {
        const ok = Array.isArray(list) && (typeof font === 'string' ? !!font.trim() : !!font && typeof font.name === 'string' && typeof font.src === 'string');
        // E3396: An entry of `image.fonts` of the module for Nuxt is neither the name of a font family nor an object `{name, src}`, or
        // `image.fonts` is not a list. The module ignores it.
        const option = Array.isArray(list) ? `mapJr.image.fonts[${i}]` : 'mapJr.image.fonts';
        if (!ok && warn) console.warn(`[map-jr-gl] E3396 nuxt.config: ${option} is not a font, so the module ignores it. Write a list of the names of font families that @nuxt/fonts finds, such as ["Noto Sans"], or of objects with the file of a text-font name, such as {name: "Noto Sans Bold", src: "./fonts/noto-sans-700.woff2"}.`);
        return ok;
    });
}

/**
 * The families of the names of `image.fonts` as entries of `fonts.families` of @nuxt/fonts. A family name alone takes the weights
 * of @nuxt/fonts (400 and 700 unless `fonts.defaults` changes them), and a `text-font` name with a weight or a style takes those.
 * `global: true` puts the `@font-face` rules on every page, because no CSS of the application names these families.
 */
function fontFamilies(fonts: ImageFont[]) {
    const families = new Map<string, {name: string; plain: boolean; weights: Set<number>; styles: Set<string>}>();
    for (const font of fonts) {
        if (typeof font !== 'string') continue;
        const p = parseFontName(font), key = p.family.toLowerCase();
        if (!p.family) continue;
        const f = families.get(key) ?? {name: p.family, plain: false, weights: new Set(), styles: new Set()};
        families.set(key, f);
        f.plain ||= key === font.trim().replace(/\s+/g, ' ').toLowerCase();
        f.weights.add(p.weight);
        f.styles.add(p.style);
    }
    return [...families.values()].map(f => ({name: f.name, global: true, preload: false, ...(f.plain ? {} : {weights: [...f.weights], styles: [...f.styles]})}));
}

/** The module dependency on @nuxt/fonts: the families of `image.fonts` as defaults of its option `families`, when the application has it. */
export function fontsDependency(nuxt: any, list: unknown) {
    const families = fontFamilies(fontList(list, false));
    return families.length && hasNuxtModule('@nuxt/fonts', nuxt) ? {'@nuxt/fonts': {optional: true, defaults: {families}}} : {};
}

/**
 * Collects the font files of `image.fonts` at build: those that @nuxt/fonts resolves for the families (its hook `fonts:resolved`,
 * which it calls when Nuxt is ready), and the files and URLs of the other entries. Before Nitro builds, it writes them to the server
 * assets `map-jr-gl-fonts` and lists their faces in `#map-jr-gl/image-fonts`, from which the image route registers them with Takumi.
 * (Not when the hook comes: `nuxt build` empties the build folder after Nuxt is ready.)
 */
export function addImageFonts(nuxt: any, list: unknown) {
    const fonts = fontList(list, true), families = fontFamilies(fonts), faces: ImageFontFace[] = [];
    const files: Promise<(Omit<ImageFontFace, 'file'> & {data: Uint8Array; ext: string}) | undefined>[] = [];
    const dir = () => join(nuxt.options.buildDir, FONT_ASSETS), ext = (url: string) => /\.(woff2?|ttf|otf)(?:[?#]|$)/i.exec(url)?.[1].toLowerCase() ?? 'font';
    const failed = (fontName: string, src: string) => (cause: unknown) => {
        // E33396: The build could not read a font file of `image.fonts` of the module for Nuxt: a file of the entry `{name, src}`, or a
        // file that @nuxt/fonts resolved for a family. The images of `<MapJrImage>` then draw the labels of that font in the fallback
        // font of Takumi. A relative path in `src` is relative to the folder of nuxt.config.
        console.warn(`[map-jr-gl] E33396 nuxt.config: the font file ${src} of "${fontName}" in mapJr.image.fonts could not be read, so the images of <MapJrImage> draw its labels in the fallback font. Check the path or the URL. The cause: ${(cause as Error)?.message ?? cause}`);
        return undefined;
    };
    if (families.length && !hasNuxtModule('@nuxt/fonts', nuxt)) {
        const names = families.map(f => `"${f.name}"`).join(', ');
        // E13396: `image.fonts` of the module for Nuxt names a font family, and the application does not have the module @nuxt/fonts,
        // which finds the files of a family. Add `@nuxt/fonts` to `modules`, or give each font as an object with its file or URL.
        console.warn(`[map-jr-gl] E13396 nuxt.config: mapJr.image.fonts names the families ${names}, and the module @nuxt/fonts is not in "modules", so the images of <MapJrImage> draw their labels in the fallback font. Add "@nuxt/fonts" to "modules", or give each font with its file: {name: "Noto Sans Bold", src: "./fonts/noto-sans-700.woff2"}.`);
    } else if (families.length) {
        // (Where Nuxt has no module dependencies, or for options next to the module in `modules`: @nuxt/fonts reads its options when it starts.)
        const listed = ((nuxt.options.fonts ||= {}).families ||= []);
        for (const f of families) if (!listed.some((l: {name?: string}) => l?.name?.toLowerCase() === f.name.toLowerCase())) listed.push(f);
        const seen = new Set<string>();
        nuxt.hook('fonts:resolved', (details: {fontFamily: string; fonts: {src: {url?: string}[]; weight?: unknown; style?: string; unicodeRange?: string[]}[]; files: {url: string; readFont(): Promise<Uint8Array>}[]}) => {
            const family = families.find(f => f.name.toLowerCase() === details.fontFamily.toLowerCase());
            if (!family) return;
            for (const face of details.fonts) {
                // (The first file of the face that @nuxt/fonts can read: WOFF2 before WOFF and TrueType.)
                const file = face.src.map(s => details.files.find(f => f.url === s.url)).find(f => f);
                const weight = Number(face.weight) || undefined, unicodeRange = unicodeRanges(face.unicodeRange), key = JSON.stringify([file?.url, weight, face.style, unicodeRange]);
                if (!file || seen.has(key)) continue;
                seen.add(key);
                files.push(file.readFont().then(data => ({name: family.name, weight, style: face.style, unicodeRange, data: new Uint8Array(data), ext: ext(file.url)}), failed(family.name, file.url)));
            }
        });
    }
    nuxt.hook('nitro:config', (config: any) => {
        if (fonts.length) (config.serverAssets ||= []).push({baseName: FONT_ASSETS, dir: dir()});
        // (A function: Nitro calls it when it bundles the server, after the hook below.)
        (config.virtual ||= {})[FONTS] = () => `export const fonts = ${JSON.stringify(faces)};`;
    });
    nuxt.hook('nitro:build:before', async () => {
        // (The files and URLs of entries `{name, src}` are read here, so that `nuxt prepare` reads none.)
        const own: typeof files = [];
        for (const font of fonts) {
            if (typeof font === 'string') continue;
            const {family, weight, style} = parseFontName(font.name), src = font.src;
            const read = /^https?:/i.test(src) ? fetch(src).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }) : readFile(resolve(nuxt.options.rootDir, src));
            own.push(read.then((data: ArrayBuffer) => ({name: family, weight, style, unicodeRange: unicodeRanges(font.unicodeRange), data: new Uint8Array(data), ext: ext(src)}), failed(font.name, src)));
        }
        const read = (await Promise.all([...files, ...own])).filter(f => !!f);
        faces.length = 0;
        if (read.length) await mkdir(dir(), {recursive: true});
        for (const [i, {data, ext, ...face}] of read.entries()) {
            const file = `${i}.${ext}`;
            await writeFile(join(dir(), file), data);
            faces.push({file, ...face});
        }
        for (const {name: family} of families) {
            // E23396: @nuxt/fonts gave no font file for a family of `image.fonts` of the module for Nuxt, so the images of `<MapJrImage>`
            // draw its labels in the fallback font of Takumi. A provider of @nuxt/fonts must have the family: for the provider `local`,
            // a file such as `public/fonts/noto-sans-400.woff2`. An entry of the family in `fonts.families` of nuxt.config without
            // `global: true` also has this effect, because @nuxt/fonts then resolves the family only where the CSS of a page names it.
            if (!faces.some(face => face.name === family) && hasNuxtModule('@nuxt/fonts', nuxt)) console.warn(`[map-jr-gl] E23396 nuxt.config: @nuxt/fonts found no font file for the family "${family}" of mapJr.image.fonts, so the images of <MapJrImage> draw its labels in the fallback font. Give the family a provider of @nuxt/fonts, such as a file in public/, and give it "global: true" where "fonts.families" names it.`);
        }
    });
}

/** The ranges of a CSS `unicode-range` ("U+0000-00FF, U+0131, U+02??") as the pairs of code points of `registerFont` of Takumi. */
export function unicodeRanges(range: string | string[] | undefined): [number, number][] | undefined {
    const out: [number, number][] = [];
    for (const part of [range ?? []].flat().join(',').split(',')) {
        const m = /^\s*u\+([0-9a-f?]{1,6})(?:-([0-9a-f]{1,6}))?\s*$/i.exec(part);
        if (m) out.push([parseInt(m[1].replace(/\?/g, '0'), 16), parseInt(m[2] ?? m[1].replace(/\?/g, 'f'), 16)]);
    }
    return out.length ? out : undefined;
}

/**
 * A copy of `parseFontName` of src/style/resolve.ts, which splits a `text-font` name into the family, the weight and the style
 * that the server render writes into the SVG. With an import, this module of the build of Nuxt would load a chunk of the map
 * (#3392). test/unit/nuxt.test.ts checks that the two agree.
 */
export function parseFontName(name: string): {family: string; weight: number; style: 'normal' | 'italic'} {
    const n = name.toLowerCase();
    const weight = /black|heavy/.test(n) ? 900 : /(extra|ultra) ?bold/.test(n) ? 800 : /semi ?bold|demi/.test(n) ? 600 : /bold/.test(n) ? 700 :
        /medium/.test(n) ? 500 : /thin|hairline/.test(n) ? 100 : /(extra|ultra) ?light/.test(n) ? 200 : /light/.test(n) ? 300 : 400;
    const family = name.replace(/\b(thin|hairline|extra ?light|ultra ?light|light|regular|normal|book|medium|semi ?bold|demi ?bold|demi|extra ?bold|ultra ?bold|bold|black|heavy|italic|oblique)\b/gi, '').replace(/\s+/g, ' ').trim().replace(/["\\|]/g, '');
    return {family, weight, style: /italic|oblique/.test(n) ? 'italic' : 'normal'};
}
