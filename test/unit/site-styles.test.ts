// The pages of /styles on the docs site (website/build/styles.ts), which the site writes from the text of
// map-jr/map-jr-styles, map-jr/maputnik and map-jr/maplibre-style-spec. The fixtures have the shape of those files.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {absoluteLinks, safeMarkdown, editingPage, indexPage, sectionOf, specPage, styleChoice, styleRows} from '../../website/build/styles.ts';

const readme = `# map-jr-styles

Map styles for map-jr-gl. To compare the styles on a live map, see
[Styles](https://map-jr.org/styles) on the site of Map Jr. GL.

![Elevation](https://raw.githubusercontent.com/map-jr/map-jr-styles/main/docs/elevation.webp)

## The styles

| Style | map-jr-gl | MapLibre GL JS 5.16+ | What it is |
|---|---|---|---|
| Elevation | [elevation.json](https://styles.map-jr.org/1/elevation.json) | [maplibre/elevation.json](https://styles.map-jr.org/1/maplibre/elevation.json) | A terrain map. |
| OpenFreeMap Bright | [openfreemap-bright.json](https://styles.map-jr.org/1/openfreemap-bright.json) | [OpenFreeMap's](https://tiles.openfreemap.org/styles/bright) | The styles of OpenFreeMap. |
| OpenFreeMap Dark | [openfreemap-dark.json](https://styles.map-jr.org/1/openfreemap-dark.json) | [OpenFreeMap's](https://tiles.openfreemap.org/styles/dark) | 〃 |

## Use

See [the changelog](CHANGELOG.md).

\`\`\`bash
## not a heading
\`\`\`

### From npm

pnpm add @map-jr/styles

## Change what a style shows

See [Styles and dark mode](https://map-jr.org/guide/color-scheme).

<!-- A note for those who edit: **Global state.** -->

| Property | Values |
|---|---|
| \`relief\` | \`true\` |

## Release

For maintainers.

## Editing a style with Maputnik

Open it in Maputnik.

## Sources and licences

The licence is MIT.
`;

test('a section ends at the next heading of its level, and a fence does not end it', () => {
    const use = sectionOf(readme, '## Use');
    assert.match(use, /## not a heading/);
    assert.match(use, /### From npm/);
    assert.doesNotMatch(use, /maintainers/);
});

test('a relative link leads to the file on GitHub, and other links stay', () => {
    const source = {name: 'map-jr-styles', branch: 'main'};
    assert.equal(absoluteLinks('[a](CHANGELOG.md) [b](#use) [c](/styles) [d](https://x.org)', source),
        '[a](https://github.com/map-jr/map-jr-styles/blob/main/CHANGELOG.md) [b](#use) [c](/styles) [d](https://x.org)');
});

test('the rows of the table of the styles, with 〃 as the text of the row above', () => {
    const rows = styleRows(readme);
    assert.deepEqual(rows.map(row => row.name), ['elevation', 'openfreemap-bright', 'openfreemap-dark']);
    assert.equal(rows[2]!.text, 'The styles of OpenFreeMap.');
});

test('/styles has the demo, links each style to its view on the map, and leaves out the release', () => {
    const safe = safeMarkdown(readme);
    const page = indexPage(safe, styleRows(safe));
    assert.equal(page.match(/^::style-demo$/gm)?.length, 1);
    assert.match(page, /\| \[Elevation\]\(\/styles\?style=elevation\) \| A terrain map\. \[elevation\.json\]\(https:\/\/styles\.map-jr\.org\/1\/elevation\.json\) \|/);
    assert.match(page, /\[Bright\]\(\/styles\?style=openfreemap-bright\), \[Dark\]\(\/styles\?style=openfreemap-dark\)\./);
    assert.doesNotMatch(page, /\]\(\/styles\/(?!editing|spec)/);
    assert.doesNotMatch(page, /\| OpenFreeMap Bright \|/);
    assert.match(page, /blob\/main\/CHANGELOG\.md/);
    assert.match(page, /The licence is MIT\./);
    assert.doesNotMatch(page, /maintainers/);
    assert.match(page, /^editUrl: /m);
});

test('/styles leaves out what is for the README only, and a link to the site is a link of the page', () => {
    const safe = safeMarkdown(readme);
    const page = indexPage(safe, styleRows(safe));
    assert.match(page, /Map styles for map-jr-gl\.\n\n::style-demo/);
    assert.doesNotMatch(page, /!\[|those who edit|on a live map/);
    assert.match(page, /\[Styles and dark mode\]\(\/guide\/color-scheme\)/);
    assert.match(page, /\| `relief` \| `true` \|/);
});

test('/styles is complete without the sections that an older README does not have', () => {
    const older = readme.replace(/## Change what a style shows[\s\S]*?(?=## Release)/, '');
    const page = indexPage(older, styleRows(older));
    assert.doesNotMatch(page, /## Change what a style shows/);
    assert.match(page, /## Use a style/);
});

test('a style of the demo has its URL, its text, the global state that it reads, and its terrain', () => {
    const [own, copy] = styleRows(readme);
    assert.deepEqual(styleChoice(own!, {state: {'color-scheme': {default: 'light'}}, sources: {terrarium: {type: 'raster-dem'}}, terrain: {source: 'terrarium'}}),
        {name: 'elevation', title: 'Elevation', text: 'A terrain map.', url: 'https://styles.map-jr.org/1/elevation.json', own: true, reads: ['color-scheme'], terrain: true, globe: false});
    assert.deepEqual(styleChoice(copy!, {projection: {type: 'globe'}}),
        {name: 'openfreemap-bright', title: 'OpenFreeMap Bright', text: 'The styles of OpenFreeMap.', url: 'https://styles.map-jr.org/1/openfreemap-bright.json', own: false, reads: [], globe: true});
});

test('/styles/editing has the note of the fork of Maputnik without the quote marks', () => {
    const maputnik = '# Maputnik\n\n> **This is the Map Jr. GL fork of Maputnik.** It edits styles.\n>\n> - It renders with Map Jr. GL.\n\n[badge](x)\n';
    const page = editingPage(maputnik, readme);
    assert.match(page, /^\*\*This is the Map Jr\. GL fork of Maputnik\.\*\* It edits styles\.$/m);
    assert.match(page, /^- It renders with Map Jr\. GL\.$/m);
    assert.doesNotMatch(page, /badge/);
    assert.match(page, /Open it in Maputnik\./);
});

test('/styles/spec is docs/map-jr.md of the fork, escaped, under the heading of the site', () => {
    const page = specPage('# Additions of Map Jr. GL\n\nA <b>key</b> of [MapLibre](https://maplibre.org/).\n\n## `params`\n\n```json\n["image", "pin", {"params": {}}]\n```\n');
    assert.match(page, /^# Style spec additions$/m);
    assert.doesNotMatch(page, /^# Additions/m);
    assert.match(page, /A &lt;b&gt;key&lt;\/b&gt;/);
    assert.match(page, /\[MapLibre\]\(https:\/\/maplibre\.org\/\)/);
    assert.match(page, /^## `params`$/m);
    assert.match(page, /^\["image", "pin", \{"params": \{\}\}\]$/m);
    assert.match(page, /blob\/map-jr-main\/docs\/map-jr\.md/);
    assert.throws(() => specPage('no heading'), /no heading/);
    assert.throws(() => specPage('```md\n# not a heading\n```\n'), /no heading/);
    assert.throws(() => specPage('Text first.\n\n# Additions\n'), /text before its heading/);
    assert.match(specPage('\n# Additions\n\nBody.\n'), /^Body\.$/m);
});

test('an inline component, and HTML after a fence that holds the other marker, show as text (#1551)', () => {
    const inline = safeMarkdown('A :badge[x]{color=red} and :icon{name=x} here, and `:code[x]` stays.\n');
    assert.match(inline, /A \\:badge\[x\]\\\{color=red\} and \\:icon\\\{name=x\} here, and `:code\[x\]` stays\./);
    assert.match(safeMarkdown('See https://example.com.\n'), /https:\/\/example\.com/);
    for (const [open, inner] of [['~~~', '```'], ['```', '~~~'], ['````', '```']]) {
        const out = safeMarkdown(`${open}md\n${inner}\n<b>in code</b>\n${open}\n\nAfter <img src=x onerror=alert(1)> :badge[x]\n`);
        assert.match(out, /^<b>in code<\/b>$/m, open);
        assert.match(out, /^After &lt;img src=x onerror=alert\(1\)&gt; \\:badge\[x\]$/m, open);
    }
});

test('code spans, attributes, indented code, fences in quotes and lists, URLs and images (#1551)', () => {
    // Backtick runs of unequal length are no code span.
    assert.match(safeMarkdown('a `` b :x[y] ` c\n'), /b \\:x\[y\] ` c/);
    assert.match(safeMarkdown('```a :x[y]` <b>\n'), /\\:x\[y\]` &lt;b&gt;/);
    assert.match(safeMarkdown('a `` b ` c `` :x[y]\n'), /^a `` b ` c `` \\:x\[y\]$/m);
    // A code span over two lines of a paragraph, and an escaped backtick that opens none.
    assert.match(safeMarkdown('a `b\nc` :x[y] `d`\n'), /^c` \\:x\[y\] `d`$/m);
    assert.match(safeMarkdown('a \\` :x[y] `\n'), /\\:x\[y\]/);
    // Attributes of MDC after markup.
    assert.match(safeMarkdown('**x**{style="position:fixed;inset:0"}\n'), /^\*\*x\*\*\\\{style=/m);
    // Indented code stays as it is, and a list item continues.
    const indented = safeMarkdown('Text.\n\n    <b>code</b> :x[y]\n    more <i>\n\n- item\n\n    <b>in the item</b>\n');
    assert.match(indented, /^    <b>code<\/b> :x\[y\]$/m);
    assert.match(indented, /^    more <i>$/m);
    assert.match(indented, /^    &lt;b&gt;in the item/m);
    // Fences in a quote and in a list item.
    assert.match(safeMarkdown('> ```\n> <b>quoted code</b>\n> ```\n> after <b>\n'), /^> <b>quoted code<\/b>$[\s\S]*^> after &lt;b&gt;$/m);
    assert.match(safeMarkdown('- ```\n  <b>listed code</b>\n  ```\n- after <b>\n'), /^  <b>listed code<\/b>$[\s\S]*^- after &lt;b&gt;$/m);
    // Bare URLs and autolinks.
    assert.match(safeMarkdown('See https://example.com/a:b here.\n'), /See https:\/\/example\.com\/a:b here\./);
    assert.match(safeMarkdown('See <https://example.com/x>.\n'), /^See https:\/\/example\.com\/x\.$/m);
    // Images from other hosts become links.
    assert.match(safeMarkdown('![x](https://evil.example/x.png)\n'), /^\[x\]\(https:\/\/evil\.example\/x\.png\)$/m);
    assert.match(safeMarkdown('![x](https://raw.githubusercontent.com/map-jr/a/x.png)\n'), /^!\[x\]/m);
    assert.match(safeMarkdown('![x](docs/x.png)\n'), /^!\[x\]\(docs\/x\.png\)$/m);
    assert.match(safeMarkdown('![x][ref]\n\n[ref]: https://evil.example/x.png\n'), /^\\!\[x\]\[ref\]$/m);
});

test('raw HTML and component blocks of another repository show as text, and code stays', () => {
    const hostile = safeMarkdown('# x\n\nA <script>alert(1)</script> & <img src=x onerror=alert(1)>.\n::style-preview{style-url="https://evil.example"}\n::\n> a quote with <b>\n\n`<code>` and\n\n```html\n<div></div>\n```\n');
    assert.doesNotMatch(hostile.replace(/`[^`]*`|```[\s\S]*?```/g, ''), /<|^::/m);
    assert.match(hostile, /A &lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &lt;img/);
    assert.match(hostile, /^\\:\\:style-preview/m);
    assert.match(hostile, /^> a quote with &lt;b&gt;$/m);
    assert.match(hostile, /`<code>`/);
    assert.match(hostile, /^<div><\/div>$/m);
    const page = indexPage(safeMarkdown(readme.replace('Map styles for map-jr-gl.', 'Map styles <iframe src="https://evil.example"></iframe>.')), styleRows(readme));
    assert.doesNotMatch(page, /<iframe/);
});
