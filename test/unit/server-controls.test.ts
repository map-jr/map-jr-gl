// The first view from the server has the controls of the description as static markup (#1396).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {controlsMarkup, controlsParts, type FirstViewControls} from '../../src/server/server-controls.ts';
import {navigation, scale, fullscreen, geolocate, terrain, globe, colorScheme, styles} from '../../src/control-specs.ts';
import {renderFirstView, renderElement} from '../../src/server.ts';

const base = (o: Partial<FirstViewControls> = {}): FirstViewControls => ({controls: [], lat: 0, zoom: 10, bearing: 0, colorScheme: 'light', credits: false, ...o});
/** The markup without the style sheet, whose rules name the classes too. */
const layer = (html: string) => html.slice(html.lastIndexOf('</style>'));
const corner = (html: string, name: string) => html.match(new RegExp(`<div class="map-jr-ctrl-${name}">.*?(?=<div class="map-jr-ctrl-(top|bottom)|</div>$)`, 's'))?.[0] ?? '';

test('each built-in control has its markup in its corner, with the classes of the browser controls', () => {
    const html = controlsMarkup(base({controls: [navigation(), scale(), fullscreen(), geolocate({position: 'top-left'}), terrain({source: 'dem'}), globe(), colorScheme()], terrain: true}));
    for (const c of ['zoom-in', 'zoom-out', 'compass', 'fullscreen', 'globe', 'terrain', 'geolocate', 'color-scheme']) assert.match(html, new RegExp(`<button class="map-jr-ctrl-${c}" type="button"`), c);
    assert.match(html, /<div class="map-jr-ctrl-top-left"><div class="map-jr-ctrl map-jr-ctrl-group"><button class="map-jr-ctrl-geolocate/);
    assert.match(html, /<div class="map-jr-ctrl-bottom-left"><div class="map-jr-ctrl map-jr-ctrl-scale map-jr-ssr-s/);
    // The markup is that of a map of the main API, which has only the names of this library (#722).
    assert.doesNotMatch(layer(html), /maplibregl-/);
    // The label says what a click does, with the texts of MapLibre GL JS (#1234).
    assert.match(html, /title="Disable terrain"/);
    assert.match(controlsMarkup(base({controls: [terrain({source: 'dem'})]})), /title="Enable terrain"/);
    assert.match(html, /^<style data-map-jr-ssr="">.*<\/style><div data-map-jr-ssr="" class="map-jr-map map-jr-glass map-jr-k\w+ map-jr-ssr-layer">/s);
});

test('the scale has the value of the first view', () => {
    // At zoom 10 on the equator a pixel is 76.3 m with the earth radius of MapLibre GL JS (6,371,008.8 m, #1039): 100
    // pixels are 7.6 km, and the bar is the 5 km that fit.
    const html = controlsMarkup(base({controls: [scale()]}));
    assert.match(html, />5\u00a0km<\/div>/);
    const width = 5000 / (2 * Math.PI * 6371008.8 / (512 * 2 ** 10));
    assert.ok(html.includes(`--map-jr-scale:${width}px`), `the bar is ${width}px`);
    assert.match(controlsMarkup(base({controls: [scale({unit: 'imperial'})], zoom: 14, lat: 60})), />(\d+)\u00a0(ft|mi)<\/div>/);
    assert.match(controlsMarkup(base({controls: [scale({unit: 'nautical'})]})), /nm<\/div>/);
});

test('the compass shows the bearing of the view, and a zoom button is disabled at the limit', () => {
    const html = controlsMarkup(base({controls: [navigation()], bearing: 90, zoom: 22, maxZoom: 22}));
    assert.match(html, />E<\/text>/);
    assert.match(html, /\.map-jr-ssr-r90\{transform:rotateX\(0deg\) rotate\(-90deg\)\}/);
    assert.match(html, /map-jr-ctrl-zoom-in" type="button" title="Zoom in" aria-label="Zoom in" disabled/);
    assert.doesNotMatch(html, /zoom-out[^>]* disabled/);
    assert.doesNotMatch(layer(controlsMarkup(base({controls: [navigation({showCompass: false})]}))), /compass/);
});

test('the compass of the first view turns with the roll and the pitch as the live control does (#3638)', async () => {
    // (The transforms of `NavigationControl` in src/controls/controls-more.ts at bearing 20, pitch 40 and roll 30.)
    const turn = (o: object) => /\.map-jr-ssr-r\w+\{transform:([^}]*)\}/.exec(controlsMarkup(base({controls: [navigation(o)], bearing: 20, pitch: 40, roll: 30})))![1];
    assert.equal(turn({}), 'rotateX(0deg) rotate(-50deg)');
    assert.equal(turn({visualizeRoll: false}), 'rotateX(0deg) rotate(-20deg)');
    assert.equal(turn({visualizePitch: true}), 'rotate(-30deg) rotateX(40deg) rotate(-20deg)');
    assert.equal(turn({visualizePitch: true, visualizeRoll: false}), 'rotateX(40deg) rotate(-20deg)');
    // (renderFirstView gives the controls the roll of the view.)
    const first = await renderFirstView({style: {version: 8, sources: {}, layers: []}, center: [0, 0], zoom: 4, bearing: 20, roll: 30, width: 600, height: 400, controls: [navigation()]} as any);
    assert.match(first.html, /\{transform:rotateX\(0deg\) rotate\(-50deg\)\}/);
});

test('the attribution is the lowest control of the bottom right corner, and is escaped', () => {
    const credits = ['<a href="https://example.com/c?a=1&b=2" onclick="x()">Example</a> <script>alert(1)</script>', '<a href="javascript:alert(1)">bad</a>'];
    const html = controlsMarkup(base({controls: [fullscreen()], credits, attribution: {customAttribution: ' Mine '}}));
    const right = html.slice(html.indexOf('map-jr-ctrl-bottom-right'));
    assert.ok(right.indexOf('ctrl-attrib') < right.indexOf('ctrl-fullscreen') || !right.includes('ctrl-fullscreen'));
    assert.match(right, /<a href="https:\/\/example.com\/c\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Example<\/a>/);
    assert.doesNotMatch(html, /<script|onclick|javascript:/);
    assert.match(right, />Mine \| /); // (the shortest credit comes first, #4573)
    assert.doesNotMatch(layer(controlsMarkup(base({credits: false, controls: [navigation()]}))), /ctrl-attrib/);
    assert.ok(corner(html, 'bottom-right').includes('ctrl-attrib'));
});

test('without compact, the credits have the full and the folded form, and a container query of 640 pixels picks one (#3646)', () => {
    const html = controlsMarkup(base({credits: ['Credits']}));
    const forms = [...layer(html).matchAll(/<div class="map-jr-ctrl map-jr-ctrl-attrib ?([^"]*)"/g)].map(m => m[1]);
    assert.deepEqual(forms, ['map-jr-ssr-w', 'map-jr-compact map-jr-compact-show map-jr-ssr-n']);
    assert.match(layer(html), /map-jr-ssr-n"><button[^>]*aria-expanded="true">i<\/button>/);
    assert.ok(html.includes('.map-jr-ssr-n{display:none}@container (width<640.5px){.map-jr-ssr-n{display:flex}.map-jr-ssr-w{display:none}'));
    assert.ok(html.includes('.map-jr-ssr-layer{position:absolute;inset:0;pointer-events:none;container-type:inline-size}'));
    // The rule of the map that lifts the scale beside folded credits also sees the hidden folded form: a wider layer puts the scale back.
    assert.ok(html.includes('@container (width>=640.5px){@supports (backdrop-filter:blur(1px)){.map-jr-ssr-layer .map-jr-ctrl-scale{margin-bottom:-10px;'));
    // `compact` forces one form, as on the map.
    for (const compact of [true, false]) {
        const one = layer(controlsMarkup(base({credits: ['Credits'], attribution: {compact}})));
        assert.equal(one.match(/map-jr-ctrl-attrib-inner/g)?.length, 1);
        assert.equal(one.includes('map-jr-compact'), compact);
        assert.doesNotMatch(one, /map-jr-ssr-[nw]/);
    }
});

test('text from the description is escaped, the nonce goes on the style, and a custom control is left out', () => {
    const html = controlsMarkup(base({controls: [navigation(), {key: 'custom:mine', create: () => ({onAdd: () => ({} as HTMLElement), onRemove() {}})}], locale: {'NavigationControl.ZoomIn': '"><img src=x onerror=alert(1)>'}, nonce: 'a"b'}));
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /title="&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/);
    assert.match(html, /<style data-map-jr-ssr="" nonce="a&quot;b">/);
    assert.doesNotMatch(html, /style="/, 'no style attribute: a strict style-src does not block the layout');
});

test('the color scheme sets the class of the layer, and auto gets rules for the browser scheme and both icons', () => {
    assert.match(controlsMarkup(base({controls: [colorScheme()], colorScheme: 'dark'})), /map-jr-glass map-jr-dark map-jr-k\w+ map-jr-ssr-layer.*Use light colors/s);
    const auto = controlsMarkup(base({controls: [colorScheme()], colorScheme: 'auto'}));
    assert.match(auto, /map-jr-glass map-jr-auto map-jr-k\w+ map-jr-ssr-layer/);
    // (The root `div` gives the rules of the first view one element more than those of the live map, which load after them: #3707.)
    assert.match(auto, /@media \(prefers-color-scheme:dark\)\{div:where\(\.map-jr-auto\.map-jr-k\w+\) :where\(\.map-jr-ctrl\)\{/);
    assert.match(auto, /@media \(prefers-color-scheme:dark\)\{&\.map-jr-auto\{--map-jr-o:\.45/);
    assert.ok(auto.includes('map-jr-ssr-sun') && auto.includes('map-jr-ssr-moon'));
    const style = auto.match(/<style[^>]*>(.*?)<\/style>/s)![1];
    let depth = 0;
    for (const ch of style.replace(/"[^"]*"/g, '""')) { depth += ch === '{' ? 1 : ch === '}' ? -1 : 0; assert.ok(depth >= 0); }
    assert.equal(depth, 0, 'the braces of the style balance');
});

test('with darkModeSelector, the dark rules of the controls select the layer inside the selector, and each selector has its own rules (#3205)', () => {
    const one = controlsParts(base({controls: [colorScheme()], colorScheme: 'auto', darkModeSelector: ' .dark '}));
    const other = controlsParts(base({controls: [colorScheme()], colorScheme: 'auto', darkModeSelector: "[class$='night']"}));
    const key = one.markup.match(/data-map-jr-dark="(\w+)"/)![1], ck = one.markup.match(/map-jr-k(\w+)/)![1];
    assert.match(one.markup, /class="map-jr-map map-jr-glass map-jr-k\w+ map-jr-ssr-layer"/, 'no class map-jr-auto, which the media rules of another first view select');
    assert.doesNotMatch(one.css, /prefers-color-scheme/);
    assert.ok(one.css.includes(`div:where(:is(.dark) [data-map-jr-dark="${key}"].map-jr-k${ck}) :where(.map-jr-ctrl){`));
    assert.ok(one.css.includes(`:is(.dark) &[data-map-jr-dark="${key}"]{--map-jr-o:.45`));
    assert.ok(one.css.includes(`:is(.dark) [data-map-jr-dark="${key}"] .map-jr-ssr-sun,[data-map-jr-dark="${key}"]:not(:is(.dark) *) .map-jr-ssr-moon{display:none}`));
    // (The `$'` of the selector stays as it is: it is not a pattern of a replacement string.)
    assert.ok(other.css.includes(":where(:is([class$='night']) [data-map-jr-dark="));
    assert.ok(!other.css.includes(':is(.dark)') && !other.css.includes(key), 'the second selector does not get the rules of the first');
    // (The `&` of the nested rule goes before the attribute of the layer, and not before a ` [` of the selector.)
    const list = controlsParts(base({controls: [colorScheme()], colorScheme: 'auto', darkModeSelector: '.a, [data-theme="dark"]'}));
    assert.match(list.css, /:is\(\.a, \[data-theme="dark"\]\) &\[data-map-jr-dark="\w+"\]\{--map-jr-o:\.45/);
    assert.ok(controlsParts(base({controls: [colorScheme()], colorScheme: 'auto'})).css.includes('@media (prefers-color-scheme:light){.map-jr-auto .map-jr-ssr-moon{display:none}}'));
});

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abcdef'}}]};
test('renderFirstView and renderElement put the controls into the first view; without controls renderFirstView keeps the plain credits', async () => {
    const view = {style, center: [0, 0] as [number, number], zoom: 4, width: 600, height: 400, attribution: 'Own <a href="https://example.com">credits</a>'};
    const plain = (await renderFirstView(view)).html;
    assert.doesNotMatch(plain, /<style|ctrl-/);
    assert.match(plain, /<div data-map-jr-ssr="" style="position:absolute;right:0;bottom:0/);
    const parts = await renderFirstView({...view, controls: [navigation(), scale()]}), withControls = parts.html;
    // The style sheet of the controls is `css`, and `html` has it in one <style> element in front of the markup (#1425).
    assert.match(parts.markup, /^<div data-map-jr-ssr="" style="position:absolute;inset:0;overflow:hidden"><svg[^>]*data-map-jr-ssr/);
    assert.equal(withControls, `<style data-map-jr-ssr="">${parts.css}</style>${parts.markup}`);
    assert.match(withControls, /map-jr-ctrl-zoom-in/);
    assert.match(withControls, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer">credits<\/a>/);
    const element = await renderElement({style, initialView: {center: [0, 0], zoom: 4}, controls: [navigation()], nonce: 'n1', locale: {'NavigationControl.ZoomOut': 'Dezoomer'}}, {width: 600, height: 400, attribution: 'Credits'});
    assert.match(element, /<style data-map-jr-ssr="" nonce="n1">/);
    assert.match(element, /title="Dezoomer"/);
    assert.match(element, />Credits<\/span><\/span><\/span><\/span><\/span><\/map-jr>$/);
    const none = await renderElement({style, initialView: {zoom: 4}, attribution: false}, {width: 600, height: 400});
    assert.doesNotMatch(layer(none), /ctrl-attrib/);
});

test('renderFirstView with a nonce has no style attribute, so that style-src \'nonce-…\' allows it (#466)', async () => {
    const view = {style, center: [0, 0] as [number, number], zoom: 4, width: 600, height: 400, nonce: 'n1', attribution: 'Own credits'};
    for (const extra of [{}, {controls: [navigation(), scale()]}, {bounds: [[-1, -1], [1, 1]] as [[number, number], [number, number]], center: undefined, zoom: undefined}]) {
        const html = (await renderFirstView({...view, ...extra})).html;
        assert.doesNotMatch(html, /\sstyle=/);
        assert.match(html, /<style data-map-jr-ssr="" nonce="n1">/);
        assert.match(html, /\.map-jr-ssr-box\{position:absolute;inset:0;overflow:hidden\}/);
        // The box of the picture shares no class with the attribution, or its rule moves the attribution out of the map.
        assert.ok(!/class="[^"]*map-jr-ctrl-attrib[^"]*map-jr-ssr-box/.test(html) && !/\.map-jr-ssr-w\{position/.test(html));
    }
    // Blended and pixelated raster tiles and the atmosphere of a globe are classes too (#5101).
    const fetched = globalThis.fetch;
    globalThis.fetch = (async () => new Response(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpXlwAAAABJRU5ErkJggg==', 'base64'), {headers: {'content-type': 'image/png'}})) as typeof fetch;
    try {
        const raster = {version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': 1}, sources: {r: {type: 'raster', tiles: ['http://localhost/{z}/{x}/{y}.png']}},
            layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-resampling': 'nearest', 'raster-layer-blend': 'multiply'}}]};
        for (const projection of ['globe', 'mercator']) {
            const {html} = await renderFirstView({...view, zoom: projection === 'globe' ? 1 : 4, style: {...raster, projection: {type: projection}} as any});
            assert.doesNotMatch(html, /\sstyle=/);
            for (const rule of [projection === 'globe' ? 'mix-blend-mode:screen' : 'mix-blend-mode:plus-lighter', 'mix-blend-mode:multiply', 'image-rendering:pixelated', ...projection === 'mercator' ? ['isolation:isolate'] : []])
                assert.equal(html.split(`{${rule}}`).length, 2, `${projection}: ${rule}`);
        }
    } finally { globalThis.fetch = fetched; }
    // An icon and a pattern whose SVG has a `style` or classes keep their colors, as classes too (#5242).
    const icon = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${body}</svg>`;
    const images = {
        i: icon('<style>.a{fill:#00f;stroke:lime}</style><path class="a b" d="M0 0h8v8z"/><path style="fill:red" d="M8 8h8v8z"/><path class="a" style="font-family:\'A b\';fill:url(#g)" d="M0 8h8v8z"/><linearGradient id="g"><stop style="stop-color:#123456"/></linearGradient>'),
        p: icon('<rect width="8" height="8" style="fill:rgb(1, 2, 3)"/>'),
        // (A value that would end the rule or go on past it is left out, and the others stay.)
        bad: icon('<path style="fill:red}body{display:none;stroke:blue" d="M0 0h1v1z"/><path style="fill:rgb(1;stroke:\'x;opacity:.5" d="M0 0h1v1z"/><path style=\'fill:url(#a"b)c"();stroke:"&lt;/style>";opacity:.6\' d="M0 0h1v1z"/>'),
    };
    const drawn = {version: 8, sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-pattern': 'p'}},
        ...['i', 'bad'].map(name => ({id: name, type: 'symbol', source: 's', layout: {'icon-image': name, 'icon-overlap': 'always'}}))]};
    for (const colorScheme of ['light', 'auto'] as const) {
        const {html, css} = await renderFirstView({...view, colorScheme, style: drawn as any, images});
        assert.doesNotMatch(html, /\sstyle=/);
        const rule = (tag: RegExp) => { const names = html.match(tag)![1].split(' ').filter(n => n.startsWith('map-jr-ssr-')); assert.equal(names.length, 1); return css.split(`.${names[0]}{`)[1].split('}')[0]; };
        assert.equal(rule(/<path class="a b ([^"]*)" d="M0 0h8v8z"/), 'fill:#00f;stroke:lime');
        assert.equal(rule(/<path d="M8 8h8v8z" class="([^"]*)"/), 'fill:red');
        assert.match(rule(/<path class="a ([^"]*)" d="M0 8h8v8z"/), /^fill:#00f;stroke:lime;font-family:'A b';fill:url\(#m\w\wi\d-g\)$/);
        assert.equal(rule(/<stop class="([^"]*)"/), 'stop-color:#123456');
        assert.equal(rule(/<rect width="8" height="8" class="([^"]*)"/), 'fill:rgb(1, 2, 3)');
        assert.doesNotMatch(css, /display:none;stroke|body|rgb\(1;|'x|a"b|&lt;|<\/style/);
        for (const kept of ['{stroke:blue}', '{opacity:.5}', '{opacity:.6}']) assert.ok(css.includes(kept), kept);
    }
    // A colorScheme that is not one of the three is not written into the markup.
    const odd = (await renderFirstView({...view, colorScheme: 'x"><img src=x onerror=alert(1)>' as any})).html;
    assert.doesNotMatch(odd, /<img/);
    assert.doesNotMatch(odd, /\sstyle=/);
    // Rich text with font-scale uses a font-size attribute.
    const rich = {version: 8, glyphs: 'http://localhost/{fontstack}/{range}.pbf', sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
        layers: [{id: 'l', type: 'symbol', source: 's', layout: {'text-field': ['format', 'Big', {'font-scale': 2}], 'text-size': 16}}]};
    const text = (await renderFirstView({...view, style: rich as any})).html;
    assert.match(text, /<text [^>]*font-size="48"/);
    assert.doesNotMatch(text, /\sstyle=/);
    // Without a nonce the sizes stay in style attributes, as before.
    assert.match((await renderFirstView({...view, nonce: undefined})).html, /<svg[^>]* style="position:absolute;left:50%/);
});

test('renderElement labels the first view with Map.Title of the locale of the description, and the option label wins (#1620)', async () => {
    const d = {style, initialView: {center: [0, 0] as [number, number], zoom: 4}, locale: {'Map.Title': 'Karte'}};
    assert.match(await renderElement(d, {width: 300, height: 200}), /aria-label="Karte"/);
    assert.match(await renderElement(d, {width: 300, height: 200, label: 'Hotels'}), /aria-label="Hotels"/);
});

test('a controls item without a key is left out with a warning (#3241)', () => {
    const warn = console.warn, seen: string[] = [];
    console.warn = (m: string) => { seen.push(m); };
    try {
        const html = controlsMarkup(base({controls: [{position: 'top-right'} as any, navigation()]}));
        assert.match(html, /map-jr-ctrl-zoom-in/);
    } finally { console.warn = warn; }
    assert.equal(seen.length, 1);
    assert.match(seen[0], /^\[map-jr-gl\] E3241 first view: an item of "controls" has no "key"/);
});

test('styles() has its closed button in its corner, before the navigation that follows it (#4332)', () => {
    const html = controlsMarkup(base({controls: [styles({entries: [{label: 'Streets', style: 'https://example.com/s.json'}]}), navigation()], locale: {'StylesControl.Open': 'Choisir'}}));
    assert.match(corner(html, 'top-right'), /<div class="map-jr-ctrl map-jr-styles"><div class="map-jr-ctrl map-jr-ctrl-group"><button class="map-jr-ctrl-styles" type="button" title="Choisir" aria-label="Choisir" aria-expanded="false">.*?<div class="map-jr-ctrl map-jr-ssr-nav">/s);
    assert.doesNotMatch(layer(html), /map-jr-styles-list/);
});
