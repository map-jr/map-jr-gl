// The first view writes `@font-face` rules for the web fonts of the style and of the description (#3206).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firstViewOptions, renderFirstView, renderToSVG} from '../../src/server.ts';

const style = (faces: unknown) => ({version: 8, 'font-faces': faces, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]});
const view = {center: [0, 0] as [number, number], zoom: 1, width: 100, height: 100};

test('firstViewOptions passes fonts, and the first view has a rule for a font of the style and of the description', async () => {
    const o = firstViewOptions({style: style({'My Font Bold': 'https://f.example/a.woff2'}), fonts: {Other: [{url: 'https://f.example/o.woff2', 'unicode-range': ['U+0-FF']}]}} as any);
    assert.deepEqual(o.fonts, {Other: [{url: 'https://f.example/o.woff2', 'unicode-range': ['U+0-FF']}]});
    const {html, css} = await renderFirstView({...o, ...view});
    assert.match(html, /^<style data-map-jr-ssr="">/);
    assert.ok(css.includes('@font-face{font-family:"My Font";font-weight:700;font-style:normal;src:url("https://f.example/a.woff2")}'));
    assert.ok(css.includes('@font-face{font-family:"Other";font-weight:400;font-style:normal;unicode-range:U+0-FF;src:url("https://f.example/o.woff2")}'));
    assert.ok(!(await renderToSVG({...o, ...view})).svg.includes('@font-face'));
});

test('a URL of another party is escaped, and only http, https and data URLs of an allowed host stay, with a warning', async () => {
    const warns: string[] = [], was = console.warn;
    console.warn = (m: string) => { warns.push(m); };
    let result;
    try {
        result = await renderFirstView({style: style({'A"}</style><b>': 'https://f.example/x"});}</style>.woff2', B: 'javascript:alert(1)', C: 'file:///etc/passwd', D: 'data:font/woff2;base64,AAAA', E: 'https://evil.example/e.woff2'}), allowHosts: ['f.example'], ...view} as any);
    } finally { console.warn = was; }
    const {css, html} = result;
    assert.equal((css.match(/@font-face/g) ?? []).length, 2);
    assert.ok(!/<|javascript|file:|evil/.test(css), css);
    assert.ok(!css.includes('"}'.repeat(2)));
    assert.equal((html.match(/<\/style>/g) ?? []).length, 1);
    assert.ok(warns.some(w => w.includes('E3206') && w.includes('evil.example')));
});
