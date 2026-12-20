// terra-draw with its MapLibre adapter: draw a point with a click. `add` and `remove` start and stop it directly, or through
// `plugins` of the main API (plugins.mjs --main).
import {TerraDraw, TerraDrawPointMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';
export async function run({mouse, wait, add, remove}) {
    let draw;
    const start = map => {
        draw = new TerraDraw({adapter: new TerraDrawMapLibreGLAdapter({map}), modes: [new TerraDrawPointMode()]});
        draw.start();
        draw.setMode('point');
        return () => draw.stop();
    };
    await add(start);
    await wait(500);
    await mouse.click(400, 300);
    await wait(800);
    const n = draw.getSnapshot().length;
    await remove(start);
    return {ok: n === 1 && !draw.enabled, detail: `features after one click: ${n}; stopped after the removal: ${!draw.enabled}`};
}
