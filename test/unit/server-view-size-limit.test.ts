// The server render rejects a size above 16384 pixels with a message that names the option and the limit (#3500).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderToImage, renderFirstView} from '../../src/server.ts';

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
const view = {style: style as any, center: [0, 0] as [number, number], zoom: 0, width: 100, height: 100};
const rasteriser = {render: async () => new Uint8Array(1)} as any;

test('renderToSVG and renderFirstView reject a width or a height above 16384', async () => {
    for (const run of [renderToSVG, renderFirstView] as const) {
        await assert.rejects(run({...view, width: 1e300}), /^Error: \[map-jr-gl\] E3500 .*"width" is 1e\+300.*limit of 16384/);
        await assert.rejects(run({...view, height: 16385}), /E3500 .*"height" is 16385.*limit of 16384/);
        await run({...view, width: 16384, height: 16384, maxTiles: 0});
    }
});

test('renderToImage rejects a size times pixelRatio above 16384 and a pixelRatio that is not a positive number', async () => {
    await assert.rejects(renderToImage({...view, width: 9000, pixelRatio: 2, rasteriser}), /E23500 .*"width" 9000 times "pixelRatio" 2 is 18000 pixels.*limit of 16384/);
    await assert.rejects(renderToImage({...view, width: 1e300, rasteriser}), /E3500 .*"width"/);
    await assert.rejects(renderToImage({...view, pixelRatio: NaN, rasteriser}), /E13500 .*"pixelRatio" is NaN/);
    await renderToImage({...view, width: 8000, pixelRatio: 2, rasteriser});
});
