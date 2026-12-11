// Temporary probe of #4254: where headed Firefox delivers a pointer event to the lowest row of a 1000 x 700 page.
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const {firefox} = require('playwright');
const h = Number(process.env.PROBE_H || 700);
const firefoxUserPrefs = {'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': true, 'webgl.enable-webgl2': true, 'gfx.webrender.software': true};
for (const [name, args] of [['plain', []], ['kiosk', ['-kiosk']]]) {
    const browser = await firefox.launch({firefoxUserPrefs, headless: false, args});
    const page = await browser.newPage({viewport: {width: 1000, height: h}});
    await page.setContent('<body style="margin:0;height:100vh"></body>');
    await page.evaluate(() => { window.seen = []; addEventListener('pointermove', e => window.seen.push([e.clientX, e.clientY]), true); addEventListener('wheel', e => window.seen.push(['wheel', e.clientX, e.clientY]), true); });
    const sizes = await page.evaluate(() => ({screen: [screen.width, screen.height, screen.availHeight], outer: [outerWidth, outerHeight], inner: [innerWidth, innerHeight], visual: [visualViewport.width, visualViewport.height]}));
    const sent = [[500, 5], [500, h - 1], [500, 5], [10, h - 1], [500, h / 2]];
    for (const [x, y] of sent) { await page.mouse.move(x, y); await page.waitForTimeout(150); }
    await page.mouse.move(600, h - 2); await page.mouse.wheel(0, 50); await page.waitForTimeout(300);
    const seen = await page.evaluate(() => window.seen);
    console.log(`PROBE ${name}: ${JSON.stringify({sizes, sent, seen})}`);
    await browser.close();
}
