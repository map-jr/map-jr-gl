// Temporary probe of #4254: where headed Firefox delivers pointer events near the lowest row of a 1000 x 700 page.
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const {firefox} = require('playwright');
const h = Number(process.env.PROBE_H || 700);
const firefoxUserPrefs = {'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': true, 'webgl.enable-webgl2': true, 'gfx.webrender.software': true};
const browser = await firefox.launch({firefoxUserPrefs, headless: false});
const sequences = {
    check: [['move', 500, h - 1], ['move', 5, h - 1], ['move', 500, 5]],
    drag: [['move', 500, h - 1], ['move', 500, 300], ['down'], ['move', 500, 50], ['up'], ['move', 500, 300], ['down'], ['move', 500, h - 1], ['up']],
};
for (const [name, steps] of Object.entries(sequences)) {
    const page = await browser.newPage({viewport: {width: 1000, height: h}});
    await page.setContent('<body style="margin:0">');
    await page.evaluate(() => { window.seen = []; for (const t of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(t, e => window.seen.push([t.slice(7), e.clientX, e.clientY]), true); });
    const sizes = await page.evaluate(() => ({screen: [screen.width, screen.height, screen.availHeight], outer: [outerWidth, outerHeight], inner: [innerWidth, innerHeight]}));
    for (const [s, x, y] of steps) { if (s === 'move') await page.mouse.move(x, y); else await page.mouse[s](); await page.waitForTimeout(100); }
    const seen = await page.evaluate(() => window.seen);
    console.log(`PROBE ${name}: ${JSON.stringify({sizes, steps: steps.map(s => s.join(':')).join(' '), seen: seen.map(s => s.join(':')).join(' ')})}`);
    await page.close();
}
await browser.close();
