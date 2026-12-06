// The rules of the suite that compares the server render with the map (#3301): which fixtures it leaves out, that the
// list agrees with docs/reference/server.md, and how a run compares with render-server.json.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// @ts-expect-error (a plain module of the conformance tools, without types)
import {leaveOut, docMismatches, unruled, notDrawn, noFont, compareScores, scoreLines, TOLERANCE} from '../../test/conformance/render-server-rules.mjs';

const doc = readFileSync(new URL('../../docs/reference/server.md', import.meta.url), 'utf8');

test('each rule of the fixtures that the server does not draw names a row of the table of server.md, and each row has a rule', () => {
    assert.deepEqual(docMismatches(doc, unruled), {missing: [], unknown: []});
    const changed = doc.replace('| `color-relief` and `heatmap` layers |', '| `color-relief` layers |');
    assert.deepEqual(docMismatches(changed, unruled), {missing: [notDrawn[0].row], unknown: ['`color-relief` layers']});
});

test('a fixture with Arabic or CJK text is left out, because the browser has no font for it (#3315)', () => {
    const base = {version: 8, sources: {}, layers: []};
    const text = (field: string) => ({...base, layers: [{id: 't', type: 'symbol', source: 's', layout: {'text-field': field}}]});
    assert.equal(leaveOut(text('Hello')), null);
    assert.equal(leaveOut(text('\u0645\u0631\u062d\u0628\u0627')), noFont[0].reason);
    assert.equal(leaveOut(text('\u4f60\u597d')), noFont[0].reason);
    assert.equal(leaveOut(text('\u30ab\u30bf\u30ab\u30ca')), noFont[0].reason);
    assert.equal(leaveOut(text('\ud55c\uae00')), noFont[0].reason);
});

test('a fixture is left out for an operation, a debug view or a feature that the server does not draw', () => {
    const base = {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}};
    assert.equal(leaveOut({...base, layers: [{id: 'l', type: 'line', source: 's'}]}), null);
    assert.equal(leaveOut({...base, metadata: {test: {operations: [['wait']]}}, layers: []}), 'operations (a view after a script)');
    assert.equal(leaveOut({...base, metadata: {test: {collisionDebug: true}}, layers: []}), 'a debug view (tile boundaries, collision boxes, overdraw or padding)');
    assert.equal(leaveOut({...base, layers: [{id: 'h', type: 'heatmap', source: 's'}]}), notDrawn[0].row);
    assert.equal(leaveOut({...base, layers: [{id: 'h', type: 'hillshade', source: 's'}]}), null, 'the server draws hillshade layers (#3210)');
    assert.equal(leaveOut({...base, layers: [{id: 'l', type: 'line', source: 's', paint: {'line-gap-width': 0}}]}), null);
    assert.equal(leaveOut({...base, layers: [{id: 'l', type: 'line', source: 's', paint: {'line-gap-width': ['get', 'gap']}}]}), null);
    assert.equal(leaveOut({...base, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-blur': 0.5}}]}), '`circle-blur` above 0');
    assert.equal(leaveOut({...base, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-blur': 0}}]}), null);
    assert.equal(leaveOut({...base, projection: {type: 'mercator'}, layers: []}), null);
    assert.equal(leaveOut({...base, projection: {type: 'globe'}, layers: []}), null, 'the server draws the globe (#3216)');
    assert.equal(leaveOut({...base, projection: {type: 'equal-earth'}, layers: []}), notDrawn[1].row);
    assert.equal(leaveOut({...base, layers: [{id: 'f', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-height': 0}}]}), null);
    assert.equal(leaveOut({...base, layers: [{id: 'f', type: 'fill', source: 's', paint: {'fill-pattern': 'dot'}}]}), null, 'the server draws fill-pattern (#3191)');
    assert.equal(leaveOut({...base, layers: [{id: 'l', type: 'line', source: 's', paint: {'line-pattern': 'dot'}}]}), notDrawn[5].row);
    // An image source is drawn when its corners are a parallelogram on the screen, and left out with pitch in Mercator. On the
    // globe it is drawn with pitch too (#3365).
    const image = (coordinates: number[][], pitch = 0) => ({...base, zoom: 2, pitch, sources: {i: {type: 'image', url: 'x.png', coordinates}}, layers: [{id: 'r', type: 'raster', source: 'i'}]});
    const box = [[-10, 10], [10, 10], [10, -10], [-10, -10]];
    assert.equal(leaveOut(image(box)), null);
    assert.equal(leaveOut(image(box, 30)), notDrawn[3].row);
    assert.equal(leaveOut({...image(box, 30), projection: {type: 'globe'}}), null);
    assert.equal(leaveOut(image([[-10, 10], [10, 10], [20, -10], [-10, -10]])), notDrawn[3].row);
});

test('a score above its line by more than the tolerance, or an error, is worse; --write refuses it unless --lower names it', () => {
    const before = {'a/1': 2, 'a/2': 10, 'a/3': 'error', 'a/4': 5};
    const verdict = compareScores(before, {'a/1': 2 + TOLERANCE, 'a/2': 10 + TOLERANCE + 0.1, 'a/3': 4, 'a/4': 'error', 'a/5': 1});
    assert.deepEqual(verdict.worse.map((t: {id: string}) => t.id), ['a/2', 'a/4']);
    assert.deepEqual(verdict.better.map((t: {id: string}) => t.id), ['a/3']);
    assert.equal(verdict.fail, true);
    assert.ok(verdict.lines.some((l: string) => l.startsWith('NEW: a/5')));
    assert.match(scoreLines(before, {'a/2': 11}, verdict).error, /a\/2, a\/4 are worse/);
    const lowered = scoreLines(before, {'a/2': 11, 'a/4': 'error'}, verdict, ['a/2', 'a/4']);
    assert.equal(lowered.text, '{\n"a/1": 2,\n"a/2": 11,\n"a/3": "error",\n"a/4": "error"\n}\n');
    // A run without --filter writes only the fixtures that it drew, and a score within the tolerance keeps its line.
    const ok = compareScores(before, {'a/1': 1, 'a/2': 10 - TOLERANCE});
    assert.equal(scoreLines(before, {'a/1': 1, 'a/2': 10 - TOLERANCE}, ok, [], true).text, '{\n"a/1": 1,\n"a/2": 10\n}\n');
});
