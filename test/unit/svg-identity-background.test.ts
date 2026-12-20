// The background of an identity map is drawn on the world square only, not over the whole view (#2804).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDENTITY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {compileLayer} from '../../src/style/style.ts';

const render = (identity: boolean) => {
    const tr = new Transform(); if (identity) tr.proj = IDENTITY; tr.width = 1024; tr.height = 1024; tr.set([0, 0], 0, 0, 0);
    const layers = [compileLayer({id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}} as any)!];
    return renderSVG({tr, layers, items: new Map(), labels: [], fontFamily: 'sans-serif'});
};

test('renderToSVG draws the background of an identity map on the world square', () => {
    const svg = render(true);
    assert.ok(!svg.includes('width="100%"'), svg);
    assert.match(svg, /<path d="M256 256L768 256L768 768L256 768z" fill="#ff0000"/, svg);
});

test('renderToSVG draws the background of a Mercator map over the whole view', () => {
    assert.match(render(false), /<rect width="100%" height="100%" fill="#ff0000"/);
});
