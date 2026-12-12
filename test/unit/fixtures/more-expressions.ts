// A unit test that compiles `format`, `slice` or another operator of `more` in src/style/within.ts imports this file:
// in a browser the code of these operators loads on demand, as a part of the worker (#4430).
import {geo} from '../../../src/style/expr.ts';
import * as moreExpressions from '../../../src/style/within.ts';

geo.code = moreExpressions;
