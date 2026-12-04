// maplibre-gl-measures: the control that measures a length, with clicks on the map.
// (The package is a UMD file whose class is `exports.default`.)
import * as measures from 'maplibre-gl-measures';
const MeasuresControl = typeof measures.default === 'function' ? measures.default : measures.default.default;
export async function run({map, wait, mouse}) {
    map.addControl(new MeasuresControl({units: 'metric'}), 'top-left');
    await wait(500);
    const buttons = document.querySelectorAll('.maplibregl-ctrl-top-left button');
    buttons[0]?.click();
    await wait(300);
    await mouse.click(300, 300); await wait(200); await mouse.click(500, 300); await wait(200); await mouse.click(500, 300); await mouse.click(500, 300);
    await wait(800);
    const sources = Object.keys(map.getStyle().sources).filter(s => /draw|measure/i.test(s));
    return {ok: buttons.length > 0 && sources.length > 0, detail: `the control has ${buttons.length} buttons; sources of the drawing: ${sources.join(', ') || 'none'}`};
}
