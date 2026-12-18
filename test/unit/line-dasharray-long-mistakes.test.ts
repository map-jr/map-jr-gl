// A line-dasharray of more than 16 values draws its first 16, so the development build of the main API warns once for
// each layer (#4420).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

test('line-dasharray: more than 16 values warns once for each layer', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const line = (id: string, dash: unknown) => ({id, type: 'line', source: 's', paint: {'line-dasharray': dash}});
        const layers = [line('long', Array.from({length: 18}, () => 1)), line('limit', Array.from({length: 16}, () => 1)), line('expression', ['literal', [1, 2]])];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {layers});
        check(c, 4, {layers});
        const told = warnings.filter(w => w.includes('E4420'));
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /"long": "line-dasharray" has 18 values, and the map draws the first 16/);
    } finally { console.warn = warn; }
});
