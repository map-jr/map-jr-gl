// A `fill-outline-color` that the style sets, also to a transparent color, is an outline color: the fill draws no edges
// in its fill color (#2736). The layer says so in `outlined`; an unset property leaves it false.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED);

test('compileLayer: outlined tells a transparent fill-outline-color of the style from an unset one (#2736)', () => {
    const outlined = (paint?: Record<string, unknown>, type = 'fill') => compileLayer({id: 'f', type, source: 's', paint} as any)!.outlined;
    assert.equal(outlined({'fill-outline-color': 'rgba(0,0,0,0)'}), true);
    assert.equal(outlined({'fill-outline-color': 'red'}), true);
    assert.equal(outlined({'fill-outline-color': ['get', 'c']}), true);
    assert.equal(outlined({'fill-color': 'red'}), false);
    assert.equal(outlined(), false);
    assert.equal(outlined({'line-color': 'red'}, 'line'), false);
});
