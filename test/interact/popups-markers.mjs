// The checks of accessibility, Popup, the drags and clicks of a Marker, the attribution, the control corners, the
// compass, rotate drags. test/interact.mjs runs them in each renderer, on the page of the demo (see
// docs/development.md).
import {check, skip, noCDP} from './setup.mjs';
import {browserName} from '../launch.mjs';

export default async function popupsMarkers({page, mode}) {
    // Accessibility: the canvas says that it is a map and shows the keyboard focus, a marker with a popup works with the
    // keyboard, the fullscreen button says what it does, and a camera animation respects "reduce motion".
    if (mode === 'main') {
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.a11yEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
            const m = window.a11yMap = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            m.addControl(new mod.FullscreenControl());
            window.a11yMarker = new mod.Marker().setLngLat([0, 0]).setPopup(new mod.Popup().setText('Popup of the marker')).addTo(m);
            window.a11yPlain = new mod.Marker().setLngLat([5, 5]).addTo(m);
            await new Promise(r => m.once('load', r));
            document.activeElement?.blur();
        });
        const before = await page.evaluate(() => ({outline: window.a11yEl.style.outline, role: window.a11yMap.getCanvas().getAttribute('role'), label: window.a11yMap.getCanvas().getAttribute('aria-label')}));
        await page.evaluate(() => window.a11yMap.getCanvas().focus({focusVisible: true}));
        await page.keyboard.press('Shift'); // (a key press: the browser now shows the focus as for a keyboard user)
        const focused = await page.evaluate(() => { const c = window.a11yMap.getCanvas(); c.blur(); c.focus({focusVisible: true}); return window.a11yEl.style.outline; });
        const blurred = await page.evaluate(() => { window.a11yMap.getCanvas().blur(); return window.a11yEl.style.outline; });
        const marker = await page.evaluate(async () => {
            const el = window.a11yMarker.getElement(), plain = window.a11yPlain.getElement(), button = window.a11yEl.querySelector('.map-jr-ctrl-group button');
            el.focus();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const open = window.a11yMarker.getPopup().isOpen();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true}));
            await new Promise(r => setTimeout(r, 400)); // (the popup closes with a short animation)
            // The focus: Enter moves it to the close button of the popup, and it is on the marker again after the close button.
            // A click on the marker moves it into the popup too (focusAfterOpen, as in MapLibre GL JS). A link in the content comes before the close button.
            const popup = window.a11yMarker.getPopup(), close = popup.getElement().querySelector('button');
            el.focus();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const focusIn = document.activeElement === close;
            close.click();
            await new Promise(r => setTimeout(r, 400));
            const focusBack = document.activeElement === el && !popup.isOpen();
            window.a11yMap.getCanvas().focus();
            el.click();
            const focusClick = document.activeElement === close && popup.isOpen();
            el.click();
            await new Promise(r => setTimeout(r, 400));
            popup.setHTML('<a href="https://example.com/">A link</a>');
            el.focus();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true}));
            const focusLink = document.activeElement?.tagName === 'A';
            el.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true}));
            await new Promise(r => setTimeout(r, 400));
            // Candidates that cannot take the focus are passed over, up to the close button.
            popup.setHTML('<button disabled>Off</button><input type="hidden"><a href="https://example.com/" style="display:none">Hidden</a><link href="data:text/css,">');
            el.focus();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const focusSkips = document.activeElement === close;
            await new Promise(r => setTimeout(r, 400));
            // (This is a second opening: the box is opaque when the opening animation has ended.)
            const opacity = getComputedStyle(close.parentElement).opacity;
            close.click();
            await new Promise(r => setTimeout(r, 400));
            // A popup wider than the map does not scroll the container when it takes the focus.
            popup.setMaxWidth('520px').setHTML('<div style="width:500px">Wide</div>');
            el.focus();
            el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            await new Promise(r => setTimeout(r, 100));
            const scroll = [document.activeElement === close, window.a11yEl.scrollLeft, window.a11yEl.scrollTop].join();
            close.click();
            await new Promise(r => setTimeout(r, 400));
            window.a11yFocus = {focusIn, focusBack, focusClick, focusLink, focusSkips, opacity, scroll, closed: !popup.isOpen()};
            return {label: el.getAttribute('aria-label'), role: el.getAttribute('role'), tab: el.tabIndex, plainRole: plain.getAttribute('role'), plainTab: plain.getAttribute('tabindex'), open, closed: !window.a11yMarker.getPopup().isOpen(),
                fullscreen: button.getAttribute('aria-label'), title: button.title, pressed: button.getAttribute('aria-pressed')};
        });
        // Faults of #92: a popup that opens again during its closing animation stays open, a second remove() fires `close`
        // once, the focus goes to the map when the marker of a focused popup is removed, and Enter on a child of a
        // marker element does not toggle the popup.
        const faults = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            let closes = 0;
            const p = new mod.Popup().setLngLat([0, 0]).setText('Again'); p.on('close', () => closes++); p.addTo(m);
            await wait(300);
            p.remove(); p.remove(); p.addTo(m);
            await wait(500);
            const reopened = p.isOpen() && p.getElement().isConnected, closesReopen = closes;
            p.remove(); p.remove();
            await wait(500);
            const closesTwice = closes - closesReopen, gone = !p.getElement().isConnected;
            const mk = new mod.Marker().setLngLat([0, 0]).setPopup(new mod.Popup().setText('Focus')).addTo(m);
            mk.getElement().focus();
            mk.getElement().dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const inPopup = mk.getPopup().getElement().contains(document.activeElement);
            mk.remove();
            await wait(500);
            const focusMap = document.activeElement === m.getCanvas();
            const custom = Object.assign(document.createElement('div'), {innerHTML: '<button type="button">Child</button>'});
            const ck = new mod.Marker({element: custom}).setLngLat([0, 0]).setPopup(new mod.Popup().setText('Child')).addTo(m);
            custom.firstChild.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const childToggles = ck.getPopup().isOpen();
            ck.remove();
            await wait(300);
            return {reopened, closesReopen, closesTwice, gone, inPopup, focusMap, childToggles};
        });
        check('[main] Popup: addTo() during the closing animation keeps it open, remove() twice fires close once, the focus goes to the map when its marker is removed, and Enter on a child of the marker does not toggle it',
            faults.reopened && faults.closesReopen === 1 && faults.closesTwice === 1 && faults.gone && faults.inPopup && faults.focusMap && !faults.childToggles, JSON.stringify(faults));
        // addClassName() and removeClassName() return the popup, so that a call chains (#4262).
        const chain = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), p = new mod.Popup();
            const added = p.addClassName('a4262'), has = p.getElement().classList.contains('a4262');
            const removed = p.removeClassName('a4262');
            return {added: added === p, has, removed: removed === p, gone: !p.getElement().classList.contains('a4262')};
        });
        check('[main] Popup: addClassName() and removeClassName() return the popup (#4262)', chain.added && chain.has && chain.removed && chain.gone, JSON.stringify(chain));
        // #709: Escape closes a popup that has a close button and holds the focus, and the focus returns to the marker.
        const escape = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            const key = el => { const e = new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}); el.dispatchEvent(e); return e.defaultPrevented; };
            let closes = 0;
            const mk = new mod.Marker().setLngLat([0, 0]).setPopup(new mod.Popup().setText('Escape')).addTo(m); mk.getPopup().on('close', () => closes++);
            mk.getElement().focus();
            mk.getElement().dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
            const p = mk.getPopup(), inPopup = p.getElement().contains(document.activeElement);
            // (A key that the content used does not close the popup.)
            const used = e => e.preventDefault();
            p.getElement().addEventListener('keydown', used, true);
            key(document.activeElement);
            const keptUsed = p.isOpen();
            p.getElement().removeEventListener('keydown', used, true);
            const prevented = key(document.activeElement), closed = !p.isOpen();
            await wait(500);
            const focusMarker = document.activeElement === mk.getElement(), gone = !p.getElement().isConnected;
            mk.remove();
            // (Without a close button, the popup stays open.)
            const input = document.createElement('input');
            const plain = new mod.Popup({closeButton: false}).setLngLat([0, 0]).setDOMContent(input).addTo(m);
            input.focus();
            const plainPrevented = key(input), plainOpen = plain.isOpen() && document.activeElement === input;
            plain.remove();
            await wait(500);
            return {inPopup, keptUsed, prevented, closed, closes, focusMarker, gone, plainPrevented, plainOpen};
        });
        check('[main] Popup: Escape closes a popup that has a close button and holds the focus, the focus returns to the marker, and a popup without a close button stays open',
            escape.inPopup && escape.keptUsed && escape.prevented && escape.closed && escape.closes === 1 && escape.focusMarker && escape.gone && !escape.plainPrevented && escape.plainOpen, JSON.stringify(escape));
        // A closing animation that never ends (here: paused, as on a page that draws no frames) does not keep the popup on the page.
        const stuck = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            const p = new mod.Popup().setLngLat([0, 0]).setText('Stuck').addTo(m);
            await wait(300);
            const animate = Element.prototype.animate;
            Element.prototype.animate = function (...a) { const an = animate.apply(this, a); an.pause(); return an; };
            try { p.remove(); } finally { Element.prototype.animate = animate; }
            await wait(1000);
            return {connected: p.getElement().isConnected, open: p.isOpen()};
        });
        check('[main] Popup: remove() removes the element when the closing animation never ends', !stuck.connected && !stuck.open, JSON.stringify(stuck));
        // #4307: addTo on an open popup of the same map plays no opening animation, fires `close` and then `open`, and keeps one
        // `closeOnClick` listener. remove() then addTo, and addTo on another map, animate again.
        const again = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            const other = new mod.Map({container: Object.assign(document.body.appendChild(document.createElement('div')), {style: 'position:fixed;right:0;top:0;width:200px;height:150px'}),
                renderer: 'main', center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const animate = Element.prototype.animate; let animations = 0;
            Element.prototype.animate = function (...a) { animations++; return animate.apply(this, a); };
            const count = async fn => { animations = 0; await fn(); return animations; };
            try {
                const p = new mod.Popup().setLngLat([0, 0]).setText('a'), events = [];
                p.on('open', () => events.push('open')); p.on('close', () => events.push('close'));
                const first = await count(() => p.addTo(m));
                await wait(300);
                events.length = 0;
                // (The handlers of 'click' that the popup holds on the map: `on` and `off` of the map are followed.)
                const held = []; const on = m.on, off = m.off;
                m.on = function (t, ...a) { if (t === 'click' && a.length === 1) held.push(a[0]); return on.call(this, t, ...a); };
                m.off = function (t, ...a) { if (t === 'click' && a.length === 1) { const i = held.indexOf(a[0]); if (i >= 0) held.splice(i, 1); } return off.call(this, t, ...a); };
                const repeat = await count(async () => { p.addTo(m); p.addTo(m); });
                await wait(50);
                m.on = on; m.off = off;
                const net = held.length, seen = events.join();
                const edits = await count(async () => { p.setLngLat([1, 1]); p.setHTML('<b>b</b>'); p.setText('c'); p.setDOMContent(document.createElement('i')); });
                await wait(50);
                p.remove(); await wait(400);
                const reopened = await count(() => p.addTo(m));
                await wait(300);
                events.length = 0;
                const moved = await count(() => p.addTo(other));
                const movedEvents = events.join();
                p.remove(); await wait(400); other.remove();
                return {first, repeat, edits, events: seen, net, reopened, moved, movedEvents};
            } finally { Element.prototype.animate = animate; }
        });
        check('[main] Popup: addTo on an open popup plays no animation and fires close and then open, remove() and addTo or another map animate again, the edits play none (#4307)',
            again.first >= 1 && again.repeat === 0 && again.edits === 0 && again.events === 'close,open,close,open' && again.reopened >= 1 && again.moved >= 1 && again.movedEvents === 'close,open', JSON.stringify(again));
        check('[main] Popup: a repeated addTo keeps one closeOnClick listener (one handler of click is held, #4307)', again.net === 1, JSON.stringify(again));
        // #435: the other cases in which the closing animation does not play. The element leaves the page on a hidden page
        // (at once), in a container with `display: none`, and when the map is removed (at once, open or fading out).
        const left = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = t => new Promise(r => setTimeout(r, t));
            const el = Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'});
            document.body.appendChild(el);
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const popup = text => new mod.Popup().setLngLat([0, 0]).setText(text).addTo(m), on = p => p.getElement().isConnected;
            const hidden = popup('Hidden page'), none = popup('No display');
            await wait(300);
            Object.defineProperty(document, 'hidden', {get: () => true, configurable: true});
            try { hidden.remove(); } finally { delete document.hidden; }
            const hiddenPage = on(hidden);
            el.style.display = 'none';
            none.remove();
            await wait(1000);
            const displayNone = on(none);
            el.style.display = '';
            let closes = 0;
            const open = popup('Open'), fading = popup('Fading'); open.on('close', () => closes++); fading.on('close', () => closes++);
            const marker = new mod.Marker().setLngLat([0, 0]).setPopup(new mod.Popup().setText('Of the marker')).addTo(m).togglePopup();
            await wait(300);
            fading.remove();
            const during = on(fading);
            m.remove();
            const out = {hiddenPage, displayNone, during, open: on(open) || open.isOpen(), fading: on(fading), marker: on(marker) || on(marker.getPopup()), closes,
                rest: el.querySelectorAll('.maplibregl-popup,.maplibregl-marker').length};
            el.remove();
            return out;
        });
        check('[main] Popup: remove() removes the element at once on a hidden page and within a second in a container with display: none; Map.remove() removes its popups and markers at once, and each popup fires close once',
            !left.hiddenPage && !left.displayNone && left.during && !left.open && !left.fading && !left.marker && left.closes === 2 && left.rest === 0, JSON.stringify(left));
        // A popup that fades out after remove() does not catch a click: the click goes to the map below it.
        const fading = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            const p = new mod.Popup().setLngLat(m.getCenter()).setText('Fading').addTo(m);
            await wait(300);
            const r = p.getElement().querySelector('.maplibregl-popup-content').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            const before = p.getElement().contains(document.elementFromPoint(x, y));
            p.remove();
            const during = p.getElement().contains(document.elementFromPoint(x, y)), connected = p.getElement().isConnected;
            await wait(500);
            return {before, during, connected};
        });
        check('[main] Popup: while it fades out after remove(), a click goes to the map below it', fading.before && !fading.during, JSON.stringify(fading));
        // #5123: a rule of the page for the class of the box wins, without !important, whether it comes before the map or after it,
        // also in a shadow root. It needs no more specificity than in MapLibre GL JS.
        const rules = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = t => new Promise(r => setTimeout(r, t));
            const out = [];
            for (const shadow of [false, true]) for (const first of [true, false]) {
                const holder = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;z-index:1000'}));
                const root = shadow ? holder.attachShadow({mode: 'open'}) : holder;
                const el = root.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const rule = Object.assign(document.createElement('style'), {textContent: '.maplibregl-popup-content{background:rgb(255, 0, 0);color:rgb(0, 0, 255);padding:33px;border-radius:9px;box-shadow:none}'});
                const add = () => (shadow ? root : document.head).prepend(rule);
                if (first) add();
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                const p = new mod.Popup().setLngLat([0, 0]).setText('Styled').addTo(m);
                await wait(100);
                if (!first) add();
                const c = getComputedStyle(p.getElement().querySelector('.maplibregl-popup-content'));
                out.push([c.backgroundColor, c.color, c.padding, c.borderTopLeftRadius, c.boxShadow].join('|'));
                m.remove(); rule.remove(); holder.remove();
            }
            return out;
        });
        check('[main] Popup: a rule of the page for .maplibregl-popup-content sets the background, color, padding, radius and shadow, before or after the map, also in a shadow root (#5123)',
            rules.length === 4 && rules.every(r => r === 'rgb(255, 0, 0)|rgb(0, 0, 255)|33px|9px|none'), JSON.stringify(rules));
        // #5490: the elements of the app are children of the content, so that its CSS for them works, and `maxWidth` is the width of
        // the whole popup, both as in MapLibre GL JS. The content is there again after the popup closed and opened, and content that is
        // set or taken out during the closing animation stays so.
        const direct = await page.evaluate(async () => {
            const wait = t => new Promise(r => setTimeout(r, t)), out = {};
            const css = document.head.appendChild(Object.assign(document.createElement('link'), {rel: 'stylesheet', href: '/ml/maplibre-gl.css'}));
            const flex = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: '.flex5490 .maplibregl-popup-content{display:flex}.maplibregl-popup-content > h3{color:rgb(1, 2, 3)}'}));
            await new Promise(r => { css.onload = r; });
            for (const lib of ['ml', 'ours']) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') { mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href); css.disabled = false; } else css.disabled = true;
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                const p = new mod.Popup({maxWidth: '240px', closeOnClick: false}).setLngLat([0, 0]).setHTML(`<h3>Title</h3><p style="margin:0">${'word '.repeat(60)}</p>`).addTo(m), content = p.getElement().querySelector('.maplibregl-popup-content');
                const tags = () => [...p.getElement().querySelector('.maplibregl-popup-content').children].filter(e => !/popup/.test(e.className)).map(e => e.tagName).join();
                const one = out[lib] = {tags: tags(), color: getComputedStyle(content.querySelector('h3')).color, box: content.offsetWidth, popup: p.getElement().offsetWidth};
                p.addClassName('flex5490');
                const [a, b] = content.children;
                one.row = b.getBoundingClientRect().left >= a.getBoundingClientRect().right;
                p.setText('A <b>text'); one.text = content.firstChild.nodeType + content.firstChild.textContent;
                p.setHTML('<i>1</i><i>2</i>'); p.remove(); p.addTo(m); one.again = tags();
                if (lib === 'ours') {
                    p.remove(); one.fading = tags(); p.setHTML('<u>new</u>'); one.stillFading = tags(); await wait(600); p.addTo(m); one.set = tags();
                    const node = document.createElement('em'), other = document.createElement('div');
                    p.setDOMContent(node); p.remove(); other.append(node); await wait(600); one.taken = node.parentNode === other; p.addTo(m); one.left = tags();
                }
                m.remove(); el.remove();
            }
            css.remove(); flex.remove();
            return out;
        });
        check('[main] Popup: the elements of the app are children of .maplibregl-popup-content, and maxWidth is the width of the popup, as in MapLibre GL JS (#5490)', (({fading, stillFading, set, taken, left, ...ours}) =>
            JSON.stringify(ours) === JSON.stringify(direct.ml) && ours.tags === 'H3,P' && ours.box === 240 && fading === 'I,I' && stillFading === 'I,I' && set === 'U' && taken && left === '')(direct.ours), JSON.stringify(direct));
        // #5123: a reset of the page for `div` (Eric Meyer's lists it) does not change the look of the box, in either entry, and a
        // rule for the class still wins over it.
        const reset = await page.evaluate(async () => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), core = await import('/dist/map-jr-gl.js'), wait = t => new Promise(r => setTimeout(r, t));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const sheet = textContent => document.head.appendChild(Object.assign(document.createElement('style'), {textContent}));
            const look = async (css, main) => {
                const rules = sheet(css);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                let box, destroy;
                if (main) {
                    const content = Object.assign(document.createElement('div'), {textContent: 'Reset'}), host = core.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, renderer: 'main'});
                    host.overlay(content, {lngLat: [0, 0], popup: true, closeButton: true});
                    await wait(500);
                    box = content.closest('.map-jr-popup-content'); destroy = () => host.destroy();
                } else {
                    const m = new compat.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style});
                    box = new compat.Popup().setLngLat([0, 0]).setText('Reset').addTo(m).getElement().querySelector('.maplibregl-popup-content');
                    await wait(100);
                    destroy = () => m.remove();
                }
                const c = getComputedStyle(box), out = [c.margin, c.padding, c.borderTopWidth, c.borderTopStyle, c.borderBottomWidth, c.borderBottomStyle, c.font].join('|');
                destroy(); rules.remove(); el.remove();
                // (A popup of the compat entry inherits the font of the container, which the reset takes, as in MapLibre GL JS.)
                return main ? out : out.slice(0, out.lastIndexOf('|'));
            };
            const meyer = 'html,body,div,span{margin:0;padding:0;border:0;font-size:100%;font:inherit;vertical-align:baseline}';
            const out = {};
            for (const [name, main] of [['compat', false], ['main', true]]) out[name] = [await look('', main), await look(meyer, main), await look(meyer + '.map-jr-popup-content{padding:33px}', main)];
            return out;
        });
        check('[main] Popup: a reset of the page for div does not change the margin, padding, border and (main API) font of the box, and a rule for the class wins over it (#5123)',
            Object.values(reset).every(([plain, after, ruled]) => plain === after && ruled.split('|')[1].startsWith('33px')), JSON.stringify(reset));
        // #5163: the same for the close button: a rule of the page for the class wins, and a reset for `button` does not change it.
        const button = await page.evaluate(async () => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), core = await import('/dist/map-jr-gl.js'), wait = t => new Promise(r => setTimeout(r, t));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const look = async (css, main) => {
                const rules = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: css}));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                let found, destroy;
                if (main) {
                    const content = Object.assign(document.createElement('div'), {textContent: 'Close'}), host = core.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, renderer: 'main'});
                    host.overlay(content, {lngLat: [0, 0], popup: true, closeButton: true});
                    await wait(500);
                    found = content.closest('.map-jr-popup-content').querySelector('button'); destroy = () => host.destroy();
                } else {
                    const m = new compat.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style});
                    found = new compat.Popup().setLngLat([0, 0]).setText('Close').addTo(m).getElement().querySelector('.maplibregl-popup-close-button');
                    await wait(100);
                    destroy = () => m.remove();
                }
                const c = getComputedStyle(found), out = [c.width, c.height, c.color, c.padding, c.borderTopWidth, c.opacity, c.fontFamily].join('|');
                destroy(); rules.remove(); el.remove();
                return out;
            };
            const reset = 'button{width:auto;height:auto;padding:9px;border:3px solid;opacity:.5;font:inherit;color:red}';
            const rule = '.maplibregl-popup-close-button,.map-jr-popup-close-button{width:40px;height:41px;color:rgb(0, 0, 255)}';
            const out = {};
            for (const [name, main] of [['compat', false], ['main', true]]) out[name] = [await look('', main), await look(reset, main), await look(reset + rule, main)];
            return out;
        });
        check('[main] Popup: a rule of the page for .maplibregl-popup-close-button sets its size and color, and a reset for button does not change it, in both entries (#5163)',
            Object.values(button).every(([plain, after, ruled]) => plain === after && ruled.startsWith('40px|41px|rgb(0, 0, 255)|')), JSON.stringify(button));
        // #42: the options focusAfterOpen, closeOnMove, trackPointer and subpixelPositioning work as in MapLibre GL JS.
        const options = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.a11yMap, wait = t => new Promise(r => setTimeout(r, t));
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            const out = {};
            try {
                m.getCanvas().focus();
                let p = new mod.Popup({closeOnClick: false}).setLngLat([0, 0]).setHTML('<a href="https://example.com/">Link</a>').addTo(m);
                out.focus = document.activeElement?.tagName === 'A';
                p.remove(); await wait(400);
                m.getCanvas().focus();
                p = new mod.Popup({focusAfterOpen: false}).setLngLat([0, 0]).setText('No focus').addTo(m);
                out.noFocus = document.activeElement === m.getCanvas();
                p.remove(); await wait(400);
                // (A jumpTo just before addTo does not close it: the engine reports that move after addTo.)
                m.jumpTo({center: [0.5, 0.5]});
                p = new mod.Popup({closeOnMove: true}).setLngLat([0, 0]).setText('Move').addTo(m);
                await wait(100);
                const still = p.isOpen();
                m.jumpTo({center: [1, 1]});
                await wait(100);
                out.closeOnMove = still && !p.isOpen();
                m.jumpTo({center: [0, 0]}); await wait(400);
                const c = m.getContainer().getBoundingClientRect();
                p = new mod.Popup({trackPointer: true, closeOnClick: false, animate: false}).setText('Pointer').addTo(m);
                // #4368: as in MapLibre GL JS, the element is in the container, hidden, before the pointer has moved.
                out.hiddenFirst = p.getElement().style.visibility === 'hidden' && p.getElement().parentNode === m.getContainer();
                m.getCanvas().dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse', clientX: c.left + 100, clientY: c.top + 120}));
                await wait(50);
                const at = p.getLngLat() ? m.project(p.getLngLat()) : {x: NaN, y: NaN};
                out.follows = p.getElement().style.visibility !== 'hidden' && Math.abs(at.x - 100) < 1 && Math.abs(at.y - 120) < 1;
                out.noClicks = p.getElement().querySelector('.maplibregl-popup-content').style.pointerEvents === 'none';
                // #4398: the classes that the CSS of MapLibre GL JS uses to hide the popup while a button is down and to show the cursor `pointer`.
                const tracks = () => [p.getElement().classList.contains('maplibregl-popup-track-pointer'), m.getContainer().classList.contains('maplibregl-track-pointer')].join();
                out.trackClasses = tracks();
                p.setLngLat([0, 0]);
                out.trackClassesOff = tracks();
                m.getCanvas().dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse', clientX: c.left + 30, clientY: c.top + 30}));
                await wait(50);
                const fixed = m.project(p.getLngLat()), mid = m.project([0, 0]);
                out.setLngLatStops = Math.abs(fixed.x - mid.x) < 1e-6 && Math.abs(fixed.y - mid.y) < 1e-6;
                p.trackPointer();
                out.trackClassesAgain = tracks();
                m.getCanvas().dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse', clientX: c.left + 60, clientY: c.top + 70}));
                await wait(50);
                const again = p.getLngLat() ? m.project(p.getLngLat()) : {x: NaN, y: NaN};
                out.trackAgain = Math.abs(again.x - 60) < 1 && Math.abs(again.y - 70) < 1;
                // #1737: as in MapLibre GL JS, a touch move does not move it (MapLibre's "drag" event has no point).
                const touch = (type, x, y) => m.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: c.left + x, clientY: c.top + y}));
                touch('pointerdown', 150, 150); touch('pointermove', 170, 160); touch('pointermove', 190, 170); touch('pointerup', 190, 170);
                await wait(50);
                const afterTouch = p.getLngLat() ? m.project(p.getLngLat()) : {x: NaN, y: NaN};
                out.touchStays = Math.abs(afterTouch.x - 60) < 1 && Math.abs(afterTouch.y - 70) < 1;
                p.remove();
                out.trackClassesRemoved = tracks();
                const frac = m.unproject([100.4, 80.3]);
                const t = q => (q.getElement().style.transform.match(/translate\(([^p]+)px/) || [])[1];
                const round = new mod.Popup({anchor: 'top-left', animate: false}).setLngLat(frac).setText('a').addTo(m);
                const sub = new mod.Popup({anchor: 'top-left', animate: false, subpixelPositioning: true}).setLngLat(frac).setText('b').addTo(m);
                out.round = t(round); out.sub = t(sub);
                out.subpixel = round.getElement().style.transform.startsWith('translate(100px') && Math.abs(parseFloat(t(sub)) - 100.4) < 0.01;
                round.remove(); sub.remove();
                // #1782: Marker has setSubpixelPositioning and the option subpixelPositioning, as in MapLibre GL JS.
                const pin = new mod.Marker().setLngLat(frac).addTo(m), pinned = new mod.Marker({subpixelPositioning: true}).setLngLat(frac).addTo(m);
                out.markerRound = t(pin); out.markerOption = t(pinned);
                out.markerSet = t(pin.setSubpixelPositioning(true)); out.markerBack = t(pin.setSubpixelPositioning(false));
                out.markerSubpixel = out.markerRound === '100' && Math.abs(out.markerOption - 100.4) < 0.01 && Math.abs(out.markerSet - 100.4) < 0.01 && out.markerBack === '100';
                pin.remove(); pinned.remove();
                // #2160: as in MapLibre GL JS, a marker without subpixelPositioning is on fractions of a pixel during a move and on a whole pixel after moveend.
                const glide = new mod.Marker().setLngLat(frac).addTo(m), seen = [], onMove = () => seen.push(t(glide));
                m.on('move', onMove);
                await new Promise(r => { m.once('moveend', r); m.panBy([10.3, 0], {duration: 300}); });
                m.off('move', onMove);
                out.glideDuring = seen.filter(v => v?.includes('.')).length; out.glideMoves = seen.length; out.glideEnd = t(glide);
                out.glides = out.glideDuring > 0 && /^-?\d+$/.test(out.glideEnd);
                // #2226: setLngLat during a move writes a whole position, as in MapLibre GL JS.
                const set = new mod.Marker().setLngLat(frac).addTo(m);
                await new Promise(r => { m.once('moveend', r); m.panBy([10.3, 0], {duration: 300}); setTimeout(() => { set.setLngLat(m.unproject([100.4, 100.4])); out.setDuring = t(set); }, 100); });
                out.glides = out.glides && /^-?\d+$/.test(out.setDuring);
                set.remove();
                glide.remove(); m.jumpTo({center: m.unproject([m.getContainer().clientWidth / 2 - 10.3, m.getContainer().clientHeight / 2])});
                // #1783: Popup.setPadding and the option padding move the anchor away from the padded edges, as in MapLibre GL JS.
                const box = m.getContainer(), W = box.clientWidth, H = box.clientHeight, mid2 = m.unproject([W / 2, H / 2]);
                const pad = new mod.Popup({animate: false}).setLngLat(mid2).setText('pad').addTo(m), anchors = [pad.getAnchor()];
                pad.setPadding({top: H, left: W}); anchors.push(pad.getAnchor());
                pad.setPadding({right: W}); anchors.push(pad.getAnchor());
                pad.setPadding(); anchors.push(pad.getAnchor());
                pad.remove();
                const opt = new mod.Popup({animate: false, padding: {top: H}}).setLngLat(mid2).setText('pad').addTo(m);
                anchors.push(opt.getAnchor()); opt.remove();
                out.padding = anchors.join();
                // #2198: near a side at mid height the anchor is `left` or `right` alone, and `padding.bottom` adds `bottom`.
                const sides = [];
                for (const x of [4, W - 4]) {
                    const q = new mod.Popup({animate: false}).setLngLat(m.unproject([x, H / 2])).setText('side').addTo(m);
                    sides.push(q.getAnchor()); q.setPadding({bottom: H}); sides.push(q.getAnchor()); q.remove();
                }
                out.sides = sides.join();
            } finally { console.warn = warn; }
            out.warns = warns.filter(w => w.includes('Popup'));
            return out;
        });
        check('[main] maplibre-compat: Popup moves the focus into itself (unless focusAfterOpen is false), closes on a move with closeOnMove, follows the pointer with trackPointer until setLngLat but not a touch (#1737), has the classes `maplibregl-popup-track-pointer` and `maplibregl-track-pointer` meanwhile (#4398), and places itself on fractions of a pixel with subpixelPositioning (#42)',
            options.focus && options.noFocus && options.closeOnMove && options.hiddenFirst && options.follows && options.noClicks && options.trackClasses === 'true,true' && options.trackClassesOff === 'false,false' && options.trackClassesAgain === 'true,true' && options.trackClassesRemoved === 'false,false' && options.setLngLatStops && options.trackAgain && options.touchStays && options.subpixel && !options.warns.length, JSON.stringify(options));
        check('[main] maplibre-compat: Marker places itself on fractions of a pixel with the option subpixelPositioning and setSubpixelPositioning(true), and on whole pixels by default (#1782)', options.markerSubpixel, JSON.stringify(options));
        check('[main] maplibre-compat: Marker is on fractions of a pixel while the map moves and on a whole pixel after moveend, as in MapLibre GL JS (#2160)', options.glides, JSON.stringify(options));
        check('[main] maplibre-compat: Popup.setPadding and the option padding change the anchor near the padded edges, as in MapLibre GL JS (#1783)', options.padding === 'bottom,top-left,right,bottom,top', JSON.stringify(options.padding));
        check('[main] maplibre-compat: Popup takes the anchor left or right alone near a side at mid height, and bottom-left or bottom-right with padding.bottom, as in MapLibre GL JS (#2198)', options.sides === 'left,bottom-left,right,bottom-right', JSON.stringify(options.sides));
        // A camera animation of one second: with "reduce motion" the map is there at once; `essential: true` keeps the animation.
        const keys = await page.evaluate(async () => {
            const m = window.a11yMap, c = m.getCanvas(), out = {};
            const press = async (key, shiftKey) => { c.dispatchEvent(new KeyboardEvent('keydown', {key, shiftKey, bubbles: true})); await new Promise(r => setTimeout(r, 450)); };
            m.jumpTo({center: [0, 0], bearing: 0, pitch: 0});
            await press('ArrowRight', true); out.bearing = Math.round(m.getBearing()); out.center = m.getCenter().lng;
            await press('ArrowUp', true); out.pitch = Math.round(m.getPitch());
            await press('ArrowLeft', true); out.back = Math.round(m.getBearing());
            m.jumpTo({bearing: 0, pitch: 0}); await press('ArrowRight', false); out.panned = m.getCenter().lng > 1 && m.getBearing() === 0;
            m.jumpTo({center: [0, 0]});
            return out;
        });
        check('[main] Shift with an arrow key rotates and pitches the map; an arrow key alone pans it', keys.bearing === 15 && Math.abs(keys.center) < 1e-6 && keys.pitch === 10 && keys.back === 0 && keys.panned, JSON.stringify(keys));
        const zoomSoon = async options => page.evaluate(async options => { const m = window.a11yMap; m.jumpTo({zoom: 2}); await new Promise(r => setTimeout(r, 200)); m.easeTo({zoom: 4, duration: 1000, ...options}); await new Promise(r => setTimeout(r, 250)); return m.getZoom(); }, options);
        const moving = await zoomSoon({});
        await page.emulateMedia({reducedMotion: 'reduce'});
        const reduced = await zoomSoon({}), essential = await zoomSoon({essential: true});
        // (Back to the default of Playwright: `null` would bring back the setting of the system, which asks for less
        // motion on some CI runners, for every check after this one; #2326.)
        await page.emulateMedia({reducedMotion: 'no-preference'});
        await page.evaluate(() => { window.a11yMap.remove(); window.a11yEl.remove(); });
        check('[main] the canvas has the role and the name of a map, and the frame of the map shows the keyboard focus', before.role === 'region' && before.label === 'Map' && !before.outline && /2px solid/.test(focused) && !blurred, JSON.stringify({before, focused, blurred}));
        check('[main] a marker with a popup is a button that Enter and the space bar work, a plain default pin has the role img (#4311); the fullscreen button says what it does',
            marker.label === 'Map marker' && marker.role === 'button' && marker.tab === 0 && marker.plainRole === 'img' && marker.plainTab === null && marker.open && marker.closed && marker.fullscreen === 'Enter fullscreen' && marker.title === 'Enter fullscreen' && marker.pressed === 'false', JSON.stringify(marker));
        const focus = await page.evaluate(() => window.a11yFocus);
        check('[main] the focus goes into a popup that the keyboard opens, and back to the marker when the popup closes', focus.focusIn && focus.focusBack && focus.focusClick && focus.focusLink && focus.focusSkips && focus.opacity === '1' && focus.scroll === 'true,0,0' && focus.closed, JSON.stringify(focus));
        check('[main] a camera animation jumps with "reduce motion", but for essential: true', moving < 3.9 && reduced === 4 && essential < 3.9, JSON.stringify({moving, reduced, essential}));
    }
    // A click on a draggable marker fires no drag events, and a drag fires dragstart only after the pointer moves, with
    // no click after it, as in MapLibre GL JS (#258). A click fires `click` on the marker before the map's (#676).
    if (mode === 'main') {
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.dragEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:1000'}));
            const m = window.dragMap = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const mk = new mod.Marker({draggable: true}).setLngLat(m.unproject({x: 200, y: 150})).addTo(m);
            window.markerEvents = [];
            for (const t of ['dragstart', 'drag', 'dragend']) mk.on(t, () => window.markerEvents.push(t));
            mk.on('click', e => window.markerEvents.push('marker click' + (e.originalEvent && e.target === mk ? '' : '!')));
            mk.getElement().addEventListener('click', () => window.markerEvents.push('click'));
            // #198: the marker has a popup, and another popup with closeOnClick is open.
            (window.popup198 = new mod.Popup({offset: 40}).setText('Marker')), mk.setPopup(window.popup198); // (the offset keeps the popup off the marker)
            m.on('click', () => window.markerEvents.push('map click'));
            await new Promise(r => m.once('load', r));
            window.otherPopup = new mod.Popup().setLngLat(m.unproject({x: 50, y: 50})).setText('Other').addTo(m);
            await new Promise(r => setTimeout(r, 100));
        });
        const box = await page.evaluate(() => { const r = window.dragEl.querySelector('.map-jr-marker').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
        await page.mouse.click(box.x, box.y);
        await page.waitForTimeout(500); // (a map `click` of the compat entry can wait up to 300 ms for the features, and the popup opens after it)
        const click = await page.evaluate(() => window.markerEvents.splice(0).join(' '));
        const afterClick = await page.evaluate(() => ({other: window.otherPopup.isOpen()}));
        afterClick.own = await page.evaluate(() => window.popup198.isOpen());
        await page.mouse.click(box.x, box.y); // closes the popup of the marker again
        await page.waitForTimeout(400);
        await page.evaluate(() => window.markerEvents.splice(0));
        await page.mouse.move(box.x, box.y); await page.mouse.down();
        await page.mouse.move(box.x + 1, box.y);
        const early = await page.evaluate(() => window.markerEvents.join(' '));
        await page.mouse.move(box.x + 30, box.y + 20, {steps: 5}); await page.mouse.up();
        await page.waitForTimeout(100);
        await page.waitForTimeout(300);
        const popupAfterDrag = await page.evaluate(() => window.popup198.isOpen());
        const drag = await page.evaluate(() => { const ev = window.markerEvents.join(' '); window.dragMap.remove(); window.dragEl.remove(); return ev; });
        check('[main] a click on a draggable marker fires click on the marker and the map and no drag events, and a drag starts after a move and fires no click', ['marker click map click click', 'click marker click map click'].includes(click) && early === '' && /^dragstart( drag)+ dragend$/.test(drag), JSON.stringify({click, early, drag}));
        check('[main] a click on a marker toggles its popup and is a click of the map that closes a closeOnClick popup; a drag does not open the popup (#198)', afterClick.own && !afterClick.other && !popupAfterDrag, JSON.stringify({afterClick, popupAfterDrag}));
    }
    // A marker in a container scaled by CSS follows the pointer, and the 3 px threshold is in CSS pixels of the map
    // (#234): at scale(0.5), 2 screen pixels are 4 map pixels, and a move of (30, 20) on the screen is (60, 40) on the map.
    if (mode === 'main') {
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.dragEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:1000;transform:scale(0.5);transform-origin:0 0'}));
            const m = window.dragMap = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const mk = window.dragMarker = new mod.Marker({draggable: true}).setLngLat(m.unproject({x: 200, y: 150})).addTo(m);
            window.markerEvents = [];
            mk.on('dragstart', () => window.markerEvents.push('dragstart'));
            await new Promise(r => m.once('load', r));
        });
        const box = await page.evaluate(() => { const r = window.dragMarker.getElement().getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
        await page.mouse.move(box.x, box.y); await page.mouse.down();
        await page.mouse.move(box.x + 2, box.y);
        const early = await page.evaluate(() => window.markerEvents.join(' '));
        await page.mouse.move(box.x + 30, box.y + 20, {steps: 5}); await page.mouse.up();
        await page.waitForTimeout(100);
        // (The marker moves on the map and the map does not pan, so the centre of the map stays at [0, 0].)
        const at = await page.evaluate(() => { const m = window.dragMap, p = m.project(window.dragMarker.getLngLat()), c = m.getCenter(); m.remove(); window.dragEl.remove(); return [p.x, p.y, Math.abs(c.lng) + Math.abs(c.lat)]; });
        check('[main] a marker dragged in a container scaled by CSS follows the pointer, with the threshold in map pixels', early === 'dragstart' && Math.abs(at[0] - 260) < 1.5 && Math.abs(at[1] - 190) < 1.5 && at[2] < 1e-6, JSON.stringify({early, at}));
    }
    // The credits of a small map: they do not go under the controls of the other corner, markers are below them, and a
    // press on the map closes them.
    if (mode === 'main') {
        const box = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.creditsEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:390px;height:300px;z-index:1000'}));
            const m = window.creditsMap = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            m.addControl(new mod.AttributionControl({customAttribution: '© Mapterhorn | OpenFreeMap © OpenMapTiles Data from OpenStreetMap contributors and more'}), 'top-left');
            m.addControl(new mod.NavigationControl({showCompass: false}), 'top-right');
            const marker = new mod.Marker().setLngLat(m.unproject({x: 150, y: 40})).addTo(m);
            await new Promise(r => { m.once('idle', r); setTimeout(r, 2000); });
            await new Promise(r => setTimeout(r, 100));
            const credits = el.querySelector('.map-jr-ctrl-attrib'), a = credits.getBoundingClientRect(), n = el.querySelector('.map-jr-ctrl-group').getBoundingClientRect();
            return {open: credits.classList.contains('map-jr-compact-show'), creditsRight: Math.round(a.right), controlsLeft: Math.round(n.left), markerZ: +getComputedStyle(marker.getElement()).zIndex, cornerZ: +getComputedStyle(credits.parentElement).zIndex};
        });
        const isOpen = () => page.evaluate(() => window.creditsEl.querySelector('.map-jr-ctrl-attrib').classList.contains('map-jr-compact-show'));
        await page.mouse.click(200, 220); // a press on the map, with no drag: MapLibre keeps the credits open
        await page.waitForTimeout(200);
        const afterClick = await isOpen();
        await page.mouse.move(200, 220); await page.mouse.down(); await page.mouse.move(240, 240, {steps: 5}); await page.mouse.up();
        await page.waitForTimeout(200);
        const closed = !await isOpen();
        await page.evaluate(() => { window.creditsMap.remove(); window.creditsEl.remove(); });
        check('[main] the credits of a small map end before the controls of the other corner, are above markers, stay open after a click and close with a drag (#263)',
            box.open && box.creditsRight < box.controlsLeft && box.markerZ < box.cornerZ && afterClick && closed, JSON.stringify({...box, afterClick, closed}));
        // As in MapLibre: the "i" button is placed absolutely inside the compact credits, so page CSS on `button` does
        // not move it out of the box, closed or open, in either bottom corner (#263).
        const placed = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const css = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: 'button{position:static;margin:40px;float:left;display:inline-block}'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:390px;height:300px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: []}});
            const out = [];
            for (const corner of ['bottom-right', 'bottom-left']) {
                const c = new mod.AttributionControl({compact: true, customAttribution: '© Example contributors'});
                m.addControl(c, corner);
                const box = el.querySelector('.map-jr-ctrl-attrib'), b = box.querySelector('.map-jr-ctrl-attrib-button');
                for (const open of [false, true]) {
                    box.classList.toggle('map-jr-compact-show', open);
                    const r = box.getBoundingClientRect(), q = b.getBoundingClientRect();
                    out.push({corner, open, inside: q.width > 0 && q.left >= r.left - 1 && q.right <= r.right + 1 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1, atRight: Math.abs(q.right - r.right) < 1.5});
                }
                m.removeControl(c);
            }
            m.remove(); el.remove(); css.remove();
            return out;
        });
        check('[main] page CSS on button does not move the "i" button of the compact credits out of their box (#263)', placed.every(p => p.inside && p.atRight), JSON.stringify(placed));
        // As in MapLibre: a source used only by hidden layers or outside the zoom range of its layers gives no credit,
        // and a blank attribution gives no box (#263).
        const credits = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:300px'}));
            const fc = a => ({type: 'geojson', attribution: a, data: {type: 'FeatureCollection', features: []}});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8,
                sources: {shown: fc('Shown'), hidden: fc('Hidden'), far: fc('Far'), unused: fc('Unused'), blank: fc(' ')},
                layers: [{id: 's', type: 'circle', source: 'shown'}, {id: 'h', type: 'circle', source: 'hidden', layout: {visibility: 'none'}}, {id: 'f', type: 'circle', source: 'far', minzoom: 10}, {id: 'b', type: 'circle', source: 'blank'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
            const text = el.querySelector('.map-jr-ctrl-attrib-inner').textContent;
            m.setLayoutProperty('s', 'visibility', 'none');
            await new Promise(r => setTimeout(r, 300)); m.triggerRepaint(); await new Promise(r => { m.once('idle', r); setTimeout(r, 2000); });
            const box = el.querySelector('.map-jr-ctrl-attrib'), shown = box.style.display !== 'none' && box.getBoundingClientRect().width > 0;
            m.remove(); el.remove();
            return {text, shown};
        });
        check('[main] the credits list only sources of visible layers at the current zoom, and a blank attribution shows no box (#263)', credits.text === 'Shown' && !credits.shown, JSON.stringify(credits));
        // #4068: an attribution longer than 10,000 characters is left out with one warning E14068, and the credits are not
        // parsed again at each idle and resize while their text stays the same.
        const longCredits = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), warned = [], warn = console.warn;
            console.warn = (...a) => { warned.push(String(a[0])); warn(...a); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:300px'}));
            const fc = a => ({type: 'geojson', attribution: a, data: {type: 'FeatureCollection', features: []}});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8,
                sources: {ok: fc('Short'), long: fc('<a href="https://example.com">x</a>'.repeat(2000))},
                layers: [{id: 'o', type: 'circle', source: 'ok'}, {id: 'l', type: 'circle', source: 'long'}]}});
            try {
                await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
                const inner = el.querySelector('.map-jr-ctrl-attrib-inner'), first = inner.firstChild, text = inner.textContent;
                m.resize(); m.triggerRepaint(); await new Promise(r => { m.once('idle', r); setTimeout(r, 2000); });
                return {text, same: inner.firstChild === first, warnings: warned.filter(w => w.includes('E14068')).length};
            } finally { console.warn = warn; m.remove(); el.remove(); }
        });
        check('[main] an attribution longer than 10,000 characters is left out with one warning, and the same credits are not parsed again (#4068)', longCredits.text === 'Short' && longCredits.same && longCredits.warnings === 1, JSON.stringify(longCredits));
    }
    // The four corners of the controls exist as soon as the map is made, as in MapLibre GL JS (#200), and the attribution
    // is the lowest control of the bottom-right corner, also below a control that the app added at once (#202).
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].every(p => el.querySelector(`.maplibregl-ctrl-${p}.map-jr-ctrl-${p}`));
            m.addControl(new mod.NavigationControl(), 'bottom-right');
            await new Promise(r => m.once('load', r));
            const first = el.querySelector('.map-jr-ctrl-bottom-right').firstElementChild?.className ?? '';
            m.remove(); el.remove();
            return {corners, first};
        });
        check('[main] the four control corners exist at once, and the attribution is the lowest control of its corner', r.corners && r.first.includes('ctrl-attrib'), JSON.stringify(r));
    }
    // #46: as in MapLibre GL JS, the element of getCanvasContainer() carries the state names of dragPan and touchZoomRotate.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', touchZoomRotate: false, style: {version: 8, sources: {}, layers: []}});
            const c = m.getCanvasContainer(), has = n => c.classList.contains('maplibregl-' + n);
            const out = [has('touch-drag-pan'), has('touch-zoom-rotate')];
            m.dragPan.disable(); m.touchZoomRotate.enable();
            out.push(has('touch-drag-pan'), has('touch-zoom-rotate'));
            m.remove(); out.push(has('touch-zoom-rotate')); el.remove();
            return out.join();
        });
        check('[main] maplibre-compat: the canvas container has maplibregl-touch-drag-pan and maplibregl-touch-zoom-rotate while those handlers are enabled (#46)', r === 'true,false,false,true,false', r);
    }
    // #16, #42: dragging the compass rotates the map, and a click resets the bearing, as in MapLibre GL JS. In the compat
    // entry, the compass shows and changes the pitch only with visualizePitch: true (MapLibre's default is false). The
    // drag is made with the mouse and, with visualizePitch, with touch events.
    if (mode === 'main') {
        const compass = async (visualizePitch, touch) => {
            await page.evaluate(async visualizePitch => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = window.compassEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px;z-index:9'}));
                const m = window.compassMap = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, pitch: 20, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                m.addControl(new mod.NavigationControl(visualizePitch === undefined ? {} : {visualizePitch}), 'top-right');
                await new Promise(r => m.once('load', r));
            }, visualizePitch);
            const box = await page.evaluate(() => { const r = window.compassEl.querySelector('.maplibregl-ctrl-compass').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
            const center = await page.evaluate(() => window.compassMap.getCenter().lng);
            if (touch) {
                const cdp = await page.context().newCDPSession(page);
                const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
                await t('touchStart', box.x, box.y);
                for (let i = 1; i <= 6; i++) await t('touchMove', box.x + i * 8, box.y - i * 4);
                await t('touchEnd'); await cdp.detach();
            } else {
                await page.mouse.move(box.x, box.y); await page.mouse.down();
                for (let i = 1; i <= 6; i++) await page.mouse.move(box.x + i * 8, box.y - i * 4);
                await page.mouse.up();
            }
            const dragged = await page.evaluate(() => { const m = window.compassMap; return {bearing: m.getBearing(), pitch: m.getPitch(), lng: m.getCenter().lng, needle: m.getContainer().querySelector('.maplibregl-ctrl-compass svg').style.transform}; });
            dragged.panned = Math.abs(dragged.lng - center) > 1e-6;
            await page.waitForTimeout(100);
            await page.mouse.click(box.x, box.y); await page.waitForTimeout(1200);
            const clicked = await page.evaluate(() => { const m = window.compassMap, r = {bearing: m.getBearing(), pitch: m.getPitch()}; m.remove(); window.compassEl.remove(); return r; });
            return {dragged, clicked};
        };
        let r = await compass(undefined, false);
        check('[main] compat: without visualizePitch, dragging the compass only rotates, the needle shows no pitch, and a click resets only the bearing', Math.abs(r.dragged.bearing) > 1 && Math.abs(r.dragged.pitch - 20) < 0.01 && !r.dragged.panned && r.dragged.needle.startsWith('rotateX(0deg)') && Math.abs(r.clicked.bearing) < 0.01 && Math.abs(r.clicked.pitch - 20) < 0.01, JSON.stringify(r));
        const r1 = r;
        r = await compass(true, false);
        const r0 = r;
        check('[main] compat: with visualizePitch, dragging the compass rotates and pitches the map, and a click resets both', Math.abs(r.dragged.bearing) > 1 && r.dragged.pitch > 21 && !r.dragged.panned && Math.abs(r.clicked.bearing) < 0.01 && r.clicked.pitch < 0.01, JSON.stringify(r));
        if (browserName === 'chromium') {
            r = await compass(true, true);
            check('[main] compat: a touch drag on the compass rotates and pitches the map without panning it', Math.abs(r.dragged.bearing) > 1 && r.dragged.pitch > 21 && !r.dragged.panned, JSON.stringify(r));
        } else skip('[main] compat: a touch drag on the compass rotates and pitches the map without panning it', noCDP);
        // #3639: with visualizePitch, the compass also scales by 1 / sqrt(cos(pitch)), as in MapLibre GL JS; without it, no scale.
        const grown = +(/^scale\(([\d.]+)\)/.exec(r0.dragged.needle) ?? [])[1];
        check('[main] compat: with visualizePitch, the compass scales by 1 / sqrt(cos(pitch)), and without it has no scale', Math.abs(grown - 1 / Math.cos(r0.dragged.pitch * Math.PI / 180) ** .5) < 1e-3 && grown > 1 && !r1.dragged.needle.includes('scale'), r0.dragged.needle + ' | ' + r1.dragged.needle);
        // #3548: the compass turns by the bearing plus the roll unless visualizeRoll is false, as in MapLibre GL JS
        // (navigation_control.ts: `rotate(${-bearing - roll}deg)`, and with visualizePitch the roll outside the tilt). The
        // control of navigation() in the main API is the same class.
        const rolled = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, out = {};
            for (const [name, options] of [['default', {}], ['off', {visualizeRoll: false}], ['pitch', {visualizePitch: true}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px;z-index:9'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, bearing: 20, pitch: 10, roll: 30, style});
                m.addControl(new mod.NavigationControl(options), 'top-right');
                await new Promise(r => m.once('load', r));
                out[name] = el.querySelector('.maplibregl-ctrl-compass svg').style.transform;
                m.setRoll(40); out[name + 'After'] = el.querySelector('.maplibregl-ctrl-compass svg').style.transform;
                m.remove(); el.remove();
            }
            for (const [name, options] of [['main', {}], ['mainOff', {visualizeRoll: false}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px;z-index:9'}));
                const host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 2, bearing: 20, roll: 30}, controls: [navigation(options)], attribution: false});
                await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
                for (let i = 0; i < 50 && !el.querySelector('.map-jr-ctrl-compass svg g'); i++) await new Promise(r => setTimeout(r, 100));
                out[name] = el.querySelector('.map-jr-ctrl-compass svg g')?.style.transform;
                host.destroy(); el.remove();
            }
            return out;
        });
        check('[main] NavigationControl: the compass turns by the bearing plus the roll, visualizeRoll: false turns it by the bearing only, and with visualizePitch the roll turns it outside the tilt, in both entries (#3548)',
            rolled.default === 'rotateX(0deg) rotate(-50deg)' && rolled.defaultAfter === 'rotateX(0deg) rotate(-60deg)' && rolled.off === 'rotateX(0deg) rotate(-20deg)' && rolled.offAfter === rolled.off
            && rolled.pitch.replace(/^scale\(1\.0076\d*\) /, '') === 'rotate(-30deg) rotateX(10deg) rotate(-20deg)' && rolled.main === 'rotateX(0deg) rotate(-50deg)' && rolled.mainOff === 'rotateX(0deg) rotate(-20deg)', JSON.stringify(rolled));
        // #3548: with visualizePitch, a click on the compass also resets the roll (resetNorthPitch of MapLibre GL JS);
        // without it, the roll stays (resetNorth). Both libraries run the same click (MapLibre GL JS is served at /ml/).
        const clicked = await page.evaluate(async () => {
            const out = {};
            for (const lib of ['ml', 'mjr']) for (const visualizePitch of [false, true]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px;z-index:9'}));
                const m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 2, bearing: 20, pitch: 10, roll: 30, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                m.addControl(new mod.NavigationControl({visualizePitch}), 'top-right');
                await new Promise(r => m.once('load', r));
                el.querySelector('.maplibregl-ctrl-compass').click();
                await new Promise(r => setTimeout(r, 1500));
                out[`${lib} ${visualizePitch ? 'pitch' : 'plain'}`] = {bearing: +m.getBearing().toFixed(3), pitch: +m.getPitch().toFixed(3), roll: +m.getRoll().toFixed(3),
                    needle: el.querySelector(lib === 'ml' ? '.maplibregl-ctrl-compass .maplibregl-ctrl-icon' : '.maplibregl-ctrl-compass svg').style.transform};
                m.remove(); el.remove();
            }
            return out;
        });
        const same = k => ['bearing', 'pitch', 'roll'].every(p => clicked[`ml ${k}`][p] === clicked[`mjr ${k}`][p]);
        check('[main] compat: a click on the compass with visualizePitch resets the bearing, the pitch and the roll, and without it only the bearing, as in MapLibre GL JS (#3548)',
            same('plain') && same('pitch') && clicked['mjr plain'].roll === 30 && clicked['mjr pitch'].roll === 0
            && clicked['mjr plain'].needle === 'rotateX(0deg) rotate(-30deg)' && clicked['mjr pitch'].needle === 'scale(1) rotateX(0deg) rotate(0deg)', JSON.stringify(clicked));
    }
    // #557: a rotate drag (the right mouse button, or Ctrl with the left one) turns the map of the compat entry as it
    // turns MapLibre GL JS (served at /ml/): the same way and by the same angle, at five heights of the map. Two fingers
    // that turn (Chromium only) do the same. test/host.mjs has the same drags for the main API.
    try {
        const make = kind => page.evaluate(async ([kind, renderer]) => {
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const el = window.turnEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:9'}));
            if (kind === 'ml') {
                const ml = await import('/ml/maplibre-gl.mjs');
                ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                window.turnMap = new ml.Map({container: el, style, center: [0, 0], zoom: 2, attributionControl: false});
            } else {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                window.turnMap = new mod.Map({container: el, renderer, style, center: [0, 0], zoom: 2, attributionControl: false});
            }
            await new Promise(r => window.turnMap.once('load', r));
        }, [kind, mode]);
        const bearing = async () => { await page.waitForTimeout(250); return page.evaluate(() => { const m = window.turnMap, b = m.getBearing(); m.jumpTo({bearing: 0, pitch: 0}); return b; }); };
        const drags = async kind => {
            await make(kind);
            // (Each drag holds still for 250 ms before it ends, so that the inertia of MapLibre GL JS adds no turn.)
            const out = [];
            for (const y of [40, 150, 200, 250, 360]) {
                await page.waitForTimeout(100);
                await page.mouse.move(250, y); await page.mouse.down({button: 'right'});
                for (let i = 1; i <= 10; i++) await page.mouse.move(250 + i * 10, y);
                await page.waitForTimeout(250); await page.mouse.up({button: 'right'});
                out.push(await bearing());
            }
            await page.keyboard.down('Control'); await page.mouse.move(250, 250); await page.mouse.down();
            for (let i = 1; i <= 10; i++) await page.mouse.move(250 + i * 10, 250);
            await page.waitForTimeout(250); await page.mouse.up(); await page.keyboard.up('Control');
            out.push(await bearing());
            if (browserName === 'chromium') {
                // Two fingers 200 pixels apart turn by 40 degrees around the centre of the map, clockwise on the screen.
                const cdp = await page.context().newCDPSession(page);
                const at = deg => [0, 1].map(k => ({id: k, x: 300 + (k ? -100 : 100) * Math.cos(deg * Math.PI / 180), y: 200 + (k ? -100 : 100) * Math.sin(deg * Math.PI / 180)}));
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(0)});
                for (let d = 2; d <= 40; d += 2) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(d)});
                await page.waitForTimeout(250); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await cdp.detach();
                out.push(await bearing());
            }
            await page.evaluate(() => { window.turnMap.remove(); window.turnEl.remove(); window.turnMap = undefined; });
            return out.map(b => Math.round(b * 10) / 10);
        };
        const ml = await drags('ml'), compat = await drags('compat');
        check(`[${mode}] compat: a rotate drag with the right button, with Ctrl and the left button${browserName === 'chromium' ? ', and with two fingers' : ''} turns the map the same way and by the same angle as MapLibre GL JS (#557)`,
            ml.length === compat.length && ml.every((b, i) => Math.abs(b) > 10 && Math.abs(b - compat[i]) < 1.5), JSON.stringify({ml, compat}));
        if (browserName !== 'chromium') skip(`[${mode}] compat: a rotate drag with two fingers turns the map as MapLibre GL JS does (#557)`, noCDP);
        // #679: a rotate drag released while it moves turns on with inertia. (The amount depends on the timing of the
        // moves; test/unit/turn-inertia.test.ts compares it with MapLibre GL JS on fixed samples.)
        await make('compat');
        // The clock of the page is fake while the drag runs: each move is 25 ms after the one before and the release is
        // 5 ms after the last move, however long the browser takes to deliver the events (a drag with real waits got
        // no inertia in some runs, because the moves came more than 60 ms apart; #2576).
        await page.evaluate(() => {
            const real = performance.now.bind(performance); let t = real();
            performance.now = () => t;
            addEventListener('pointermove', () => { t += 25; }, true);
            addEventListener('pointerup', () => { t += 5; setTimeout(() => { performance.now = real; }); }, true);
        });
        await page.mouse.move(250, 250); await page.mouse.down({button: 'right'});
        for (let i = 1; i <= 10; i++) await page.mouse.move(250 + i * 10, 250);
        const atRelease = await page.evaluate(() => window.turnMap.getBearing());
        await page.mouse.up({button: 'right'});
        await page.waitForTimeout(1500);
        const spun = await page.evaluate(() => { const b = window.turnMap.getBearing(); window.turnMap.remove(); window.turnEl.remove(); window.turnMap = undefined; return b; });
        check(`[${mode}] compat: a rotate drag released while it moves turns on with inertia (#679)`, spun - atRelease > 3, JSON.stringify({atRelease, end: spun}));
    } catch (e) { check(`[${mode}] the rotate drags of #557: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await markerGestures({page, mode});
    await popupOffset({page, mode});
    await defaultPinAnchor({page, mode});
    await overlayFaults({page, mode});
}

// A drag, a wheel and a double-click that start on a Marker move the map as on the canvas, as in MapLibre GL JS, where the
// marker is inside the element that the handlers listen on (#4310). A draggable marker keeps its own drag, and a click on
// a marker still reaches the marker after a press that did not move.
async function markerGestures({page, mode}) {
    try {
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.mgEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:1000'}));
            const m = window.mgMap = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            window.mgPlain = new mod.Marker().setLngLat([0, 0]).addTo(m);
            window.mgDrag = new mod.Marker({draggable: true}).setLngLat([10, 0]).addTo(m);
            window.mgClicks = 0;
            window.mgPlain.getElement().addEventListener('click', () => window.mgClicks++);
            await new Promise(r => m.once('load', r));
        }, mode);
        const centre = () => page.evaluate(() => { const c = window.mgMap.getCenter(); return {lng: c.lng, zoom: window.mgMap.getZoom()}; });
        const at = name => page.evaluate(n => { const r = window[n].getElement().getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; }, name);
        const settle = () => page.waitForTimeout(700);
        const p = await at('mgPlain');
        await page.mouse.move(p.x, p.y); await page.mouse.down();
        for (let i = 1; i <= 10; i++) await page.mouse.move(p.x + i * 8, p.y);
        await page.waitForTimeout(300);
        await page.mouse.up(); await settle();
        const dragged = await centre();
        check(`[${mode}] compat: a drag that starts on a marker pans the map (#4310)`, dragged.lng < -5, JSON.stringify(dragged));
        const after = await at('mgPlain');
        await page.mouse.move(after.x, after.y); await page.mouse.wheel(0, -100); await settle();
        const wheeled = await centre();
        check(`[${mode}] compat: a wheel on a marker zooms the map (#4310)`, wheeled.zoom > dragged.zoom, JSON.stringify({dragged, wheeled}));
        const again = await at('mgPlain');
        await page.mouse.dblclick(again.x, again.y); await settle();
        const doubled = await centre();
        check(`[${mode}] compat: a double-click on a marker zooms the map (#4310)`, doubled.zoom > wheeled.zoom, JSON.stringify({wheeled, doubled}));
        // A press that does not move is a click of the marker, and the map does not move.
        await page.evaluate(() => window.mgMap.jumpTo({center: [0, 0], zoom: 3}));
        await settle();
        const q = await at('mgPlain');
        await page.evaluate(() => { window.mgClicks = 0; });
        await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + 1, q.y); await page.mouse.up(); await settle();
        const still = await centre(), clicks = await page.evaluate(() => window.mgClicks);
        check(`[${mode}] compat: a click on a marker still reaches the marker and does not move the map (#4310)`, clicks === 1 && Math.abs(still.lng) < 0.5, JSON.stringify({clicks, still}));
        // A draggable marker drags itself, and the map stays.
        await page.evaluate(() => window.mgMap.jumpTo({center: [0, 0], zoom: 3}));
        await settle();
        const d = await at('mgDrag');
        await page.mouse.move(d.x, d.y); await page.mouse.down();
        for (let i = 1; i <= 8; i++) await page.mouse.move(d.x + i * 6, d.y + 10);
        await page.mouse.up(); await settle();
        const own = await page.evaluate(() => ({lng: window.mgDrag.getLngLat().lng, center: window.mgMap.getCenter().lng}));
        check(`[${mode}] compat: a draggable marker still drags itself and the map stays (#4310)`, own.lng > 10 && Math.abs(own.center) < 0.01, JSON.stringify(own));
    } catch (e) { check(`[${mode}] the marker gestures of #4310: the test run was completed`, false, String(e.message).split('\n')[0]); }
    finally { await page.evaluate(() => { window.mgMap?.remove(); window.mgEl?.remove(); }).catch(() => {}); }
}

// #4309: setPopup gives a popup that has no offset of its own the offsets of MapLibre GL JS: for the default pin one for each
// anchor (the box ends 48 px above the point), for another
// element the offset of the marker, and a popup with an offset keeps it. A drag that starts on the pin with its popup open moves the marker.
async function popupOffset({page, mode}) {
    try {
        const out = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.poEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:1000'}));
            const m = window.poMap = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const pin = window.poPin = new mod.Marker({draggable: true}).setLngLat([0, 0]).setPopup(new mod.Popup({closeButton: false}).setText('Pin')).addTo(m);
            pin.togglePopup();
            const own = new mod.Marker().setLngLat([10, 0]).setPopup(new mod.Popup({offset: 7}).setText('Own')).addTo(m);
            const custom = new mod.Marker({element: Object.assign(document.createElement('div'), {style: 'width:10px;height:10px'}), offset: [3, 4]}).setLngLat([-10, 0]).setPopup(new mod.Popup().setText('Custom')).addTo(m);
            await new Promise(r => setTimeout(r, 400));
            const p = m.project([0, 0]), r = el.getBoundingClientRect(), box = pin.getPopup().getElement().firstElementChild.getBoundingClientRect();
            return {gap: Math.round(p.y + r.top - box.bottom), own: own.getPopup().options.offset, custom: custom.getPopup().options.offset};
        }, mode);
        check(`[${mode}] compat: a popup with no offset of its own gets the offsets of MapLibre GL JS from Marker.setPopup (#4309)`,
            Math.abs(out.gap - 48) <= 2 && out.own === 7 && JSON.stringify(out.custom) === '[3,4]', JSON.stringify(out));
        const at = await page.evaluate(() => { const r = window.poPin.getElement().getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
        await page.mouse.move(at.x, at.y); await page.mouse.down();
        for (let i = 1; i <= 8; i++) await page.mouse.move(at.x + i * 6, at.y + 10);
        await page.mouse.up(); await page.waitForTimeout(400);
        const moved = await page.evaluate(() => window.poPin.getLngLat().lng);
        check(`[${mode}] compat: a drag that starts on the pin of a marker with an open popup moves the marker (#4309)`, moved > 3, String(moved));
    } catch (e) { check(`[${mode}] the popup offset of #4309: the test run was completed`, false, String(e.message).split('\n')[0]); }
    finally { await page.evaluate(() => { window.poMap?.remove(); window.poEl?.remove(); }).catch(() => {}); }
}

// #4312: the default pin of Marker in the compat entry has the anchor center and the offset [0, -14], as in MapLibre GL JS.
async function defaultPinAnchor({page, mode}) {
    try {
        const out = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.dpEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:1000'}));
            const m = window.dpMap = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const pin = new mod.Marker().setLngLat([0, 0]).addTo(m);
            const own = new mod.Marker({offset: [2, 3], anchor: 'top'}).setLngLat([0, 0]).addTo(m);
            const box = new mod.Marker({element: Object.assign(document.createElement('div'), {style: 'width:10px;height:10px'})}).setLngLat([0, 0]).addTo(m);
            await new Promise(r => setTimeout(r, 200));
            pin.setPopup(new mod.Popup({closeButton: false}).setText('P')).togglePopup();
            await new Promise(r => setTimeout(r, 400));
            const p = m.project([0, 0]), r = el.getBoundingClientRect(), b = pin.getElement().getBoundingClientRect(), pop = pin.getPopup().getElement().firstElementChild.getBoundingClientRect();
            return {offset: [pin.getOffset().x, pin.getOffset().y].join(), ownOffset: [own.getOffset().x, own.getOffset().y].join(), boxOffset: [box.getOffset().x, box.getOffset().y].join(), cx: Math.round(b.left + b.width / 2 - (p.x + r.left)), cy: Math.round(b.top + b.height / 2 - (p.y + r.top)), tipY: Math.round((() => { const path = pin.getElement().querySelector('path'), bb = path.getBoundingClientRect(); return bb.bottom - (p.y + r.top); })()), tipX: 0, gap: Math.round(p.y + r.top - pop.bottom)};
        }, mode);
        check(`[${mode}] compat: the default pin has the anchor center and the offset [0, -14], and its popup still ends 48 px above the point (#4312)`,
            out.offset === '0,-14' && out.ownOffset === '2,3' && out.boxOffset === '0,0' && out.cx === 0 && out.cy === -14 && Math.abs(out.tipY) <= 1 && Math.abs(out.gap - 48) <= 2, JSON.stringify(out));
    } catch (e) { check(`[${mode}] the default pin of #4312: the test run was completed`, false, String(e.message).split('\n')[0]); }
    finally { await page.evaluate(() => { window.dpMap?.remove(); window.dpEl?.remove(); }).catch(() => {}); }
}

// #4311: seven behaviors of Marker and Popup in the compat entry that follow MapLibre GL JS.
async function overlayFaults({page, mode}) {
    try {
        await page.evaluate(async renderer => {
            const mod = window.ofMod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:1000'}));
            const make = (el, center) => new mod.Map({container: el, renderer, attributionControl: false, center, zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            window.ofEls = [box(), box()];
            window.ofMaps = [make(window.ofEls[0], [0, 0]), make(window.ofEls[1], [170, 0])];
            await Promise.all(window.ofMaps.map(m => new Promise(r => m.once('load', r))));
        }, mode);
        // A marker that is added to a map again, here or on another map, closes its open popup first, as in MapLibre GL JS.
        const again = await page.evaluate(() => {
            const mod = window.ofMod, [m, other] = window.ofMaps;
            const popup = new mod.Popup({animate: false}).setText('A'), marker = new mod.Marker().setLngLat([0, 0]).setPopup(popup).addTo(m);
            let closes = 0;
            popup.on('close', () => closes++);
            marker.togglePopup();
            marker.addTo(m);
            const same = {open: popup.isOpen(), closes};
            marker.togglePopup();
            marker.addTo(other);
            const out = {same, open: popup.isOpen(), closes, onOld: window.ofEls[0].contains(popup.getElement()), markerOnNew: window.ofEls[1].contains(marker.getElement())};
            marker.remove();
            return out;
        });
        check(`[${mode}] compat: Marker.addTo on a marker that is on a map closes its open popup and fires close, as in MapLibre GL JS (#4311)`,
            !again.same.open && again.same.closes === 1 && !again.open && again.closes === 2 && !again.onOld && again.markerOnNew, JSON.stringify(again));
        // A number `offset` moves a popup on a corner anchor by round(|offset| / √2) on each axis, as in MapLibre GL JS.
        const corner = await page.evaluate(() => {
            const mod = window.ofMod, [m] = window.ofMaps, p = m.project([0, 0]);
            const shift = (offset, anchor) => {
                const popup = new mod.Popup({offset, anchor, animate: false}).setLngLat([0, 0]).setText('x').addTo(m);
                const [x, y] = popup.getElement().style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/).slice(1).map(Number);
                popup.remove();
                return [x - Math.round(p.x), y - Math.round(p.y)].join();
            };
            return {topLeft: shift(10, 'top-left'), negative: shift(-10, 'top-left'), bottomRight: shift(10, 'bottom-right'), top: shift(10, 'top')};
        });
        check(`[${mode}] compat: a number offset moves a popup on a corner anchor by round(|offset| / √2), as in MapLibre GL JS (#4311)`,
            corner.topLeft === '7,7' && corner.negative === '7,7' && corner.bottomRight === '-7,-7' && corner.top === '0,10', JSON.stringify(corner));
        // Marker.setLngLat moves the position of its popup also while the popup is closed, as in MapLibre GL JS.
        const follows = await page.evaluate(() => {
            const mod = window.ofMod, [m] = window.ofMaps, popup = new mod.Popup().setText('x'), marker = new mod.Marker().setLngLat([0, 0]).setPopup(popup).addTo(m);
            marker.setLngLat([5, 6]);
            const out = popup.getLngLat()?.toArray().join();
            marker.remove();
            return out;
        });
        check(`[${mode}] compat: Marker.setLngLat moves the position of its closed popup, as in MapLibre GL JS (#4311)`, follows === '5,6', String(follows));
        // getMaxWidth() gives the max-width of the open popup, and undefined before addTo and after remove().
        const width = await page.evaluate(() => {
            const mod = window.ofMod, [m] = window.ofMaps, popup = new mod.Popup({animate: false}).setLngLat([0, 0]).setText('x');
            const before = popup.getMaxWidth(), open = popup.addTo(m).getMaxWidth();
            popup.remove();
            return {before: String(before), open, after: String(popup.getMaxWidth())};
        });
        check(`[${mode}] compat: Popup.getMaxWidth() gives "240px" while the popup is open and undefined after remove(), as in MapLibre GL JS (#4311)`,
            width.before === 'undefined' && width.open === '240px' && width.after === 'undefined', JSON.stringify(width));
        // A popup without a position or without content adds nothing to the page until it has both, as in MapLibre GL JS.
        const empty = await page.evaluate(() => {
            const mod = window.ofMod, [m] = window.ofMaps, root = window.ofEls[0];
            const noPlace = new mod.Popup({className: 'of-no-place', animate: false}).setText('x').addTo(m), noText = new mod.Popup({className: 'of-no-text', animate: false}).setLngLat([0, 0]).addTo(m);
            const out = {noPlace: !!root.querySelector('.of-no-place'), noText: !!root.querySelector('.of-no-text'), open: noPlace.isOpen() && noText.isOpen()};
            noPlace.setLngLat([0, 0]); noText.setText('y');
            out.later = !!root.querySelector('.of-no-place') && !!root.querySelector('.of-no-text');
            noPlace.remove(); noText.remove();
            return out;
        });
        check(`[${mode}] compat: Popup.addTo without setLngLat or without content adds nothing to the page until it has both, as in MapLibre GL JS (#4311)`,
            !empty.noPlace && !empty.noText && empty.open && empty.later, JSON.stringify(empty));
        // A marker or popup on the world copy near the center gives the longitude of that copy, as in MapLibre GL JS.
        const copy = await page.evaluate(() => {
            const mod = window.ofMod, [, m] = window.ofMaps;
            const marker = new mod.Marker().setLngLat([-170, 0]).addTo(m), popup = new mod.Popup({animate: false}).setLngLat([-170, 10]).setText('x').addTo(m);
            const out = {marker: marker.getLngLat().lng, popup: popup.getLngLat().lng};
            marker.remove(); popup.remove();
            return out;
        });
        check(`[${mode}] compat: getLngLat() of a marker and a popup on the world copy near the center gives the longitude of that copy, as in MapLibre GL JS (#4311)`,
            copy.marker === 190 && copy.popup === 190, JSON.stringify(copy));
        // A draggable default pin is a button that takes the focus and that the arrow keys move (10 pixels with Shift), with
        // the drag events; a plain pin has the role img; the classes of MapLibre GL JS say the anchor and the drag.
        const keys = await page.evaluate(() => {
            const mod = window.ofMod, [m] = window.ofMaps;
            const pin = new mod.Marker({draggable: true}).setLngLat([0, 0]).addTo(m), plain = new mod.Marker({anchor: 'bottom'}).setLngLat([5, 5]).addTo(m);
            const el = pin.getElement(), events = [];
            for (const type of ['dragstart', 'drag', 'dragend']) pin.on(type, () => events.push(type));
            const x0 = m.project(pin.getLngLat()).x, key = (type, key, shiftKey = false) => el.dispatchEvent(new KeyboardEvent(type, {key, shiftKey, bubbles: true, cancelable: true}));
            el.focus();
            key('keydown', 'ArrowRight'); key('keydown', 'ArrowRight', true); key('keyup', 'ArrowRight');
            const dx = Math.round(m.project(pin.getLngLat()).x - x0);
            const out = {role: el.getAttribute('role'), tabindex: el.getAttribute('tabindex'), classes: [...el.classList].filter(c => c.startsWith('maplibregl-marker-')).sort().join(' '),
                plainRole: plain.getElement().getAttribute('role'), plainClasses: [...plain.getElement().classList].filter(c => c.startsWith('maplibregl-marker-')).join(' '), dx, events: events.join(' ')};
            pin.setDraggable(false);
            out.after = [el.getAttribute('role'), el.getAttribute('tabindex'), el.classList.contains('maplibregl-marker-draggable')].join();
            pin.remove(); plain.remove();
            return out;
        });
        check(`[${mode}] compat: a draggable default pin has role button and tabindex 0 and moves with the arrow keys, a plain pin has role img, and the classes of MapLibre GL JS are set (#4311)`,
            keys.role === 'button' && keys.tabindex === '0' && keys.classes === 'maplibregl-marker-anchor-center maplibregl-marker-draggable' && keys.plainRole === 'img' &&
            keys.plainClasses === 'maplibregl-marker-anchor-bottom' && keys.dx === 11 && keys.events === 'dragstart drag drag dragend' && keys.after === 'img,,false', JSON.stringify(keys));
        // The arrow keys move every draggable marker (#4369): a compat Marker with an element of its own, and an overlay() of
        // the main entry, with the drag events. A tabindex that the marker set goes when it is not draggable and has no popup;
        // a tabindex of the element's own stays (the first case of #4368).
        const own = await page.evaluate(async renderer => {
            const mod = window.ofMod, [m] = window.ofMaps, lib = await import('/dist/map-jr-gl.js');
            const make = (attrs = {}) => Object.assign(document.createElement('div'), {style: 'width:20px;height:20px;background:#d00'}, attrs);
            const key = (el, type, key, shiftKey = false) => el.dispatchEvent(new KeyboardEvent(type, {key, shiftKey, bubbles: true, cancelable: true}));
            const out = {};
            const el = make(), mk = new mod.Marker({element: el, draggable: true}).setLngLat([0, 0]).addTo(m), events = [];
            for (const type of ['dragstart', 'drag', 'dragend']) mk.on(type, () => events.push(type));
            const x0 = el.getBoundingClientRect().left;
            el.focus(); key(el, 'keydown', 'ArrowLeft'); key(el, 'keydown', 'ArrowLeft', true); key(el, 'keyup', 'ArrowLeft');
            out.compat = [el.getAttribute('tabindex'), el.hasAttribute('role'), Math.round(x0 - el.getBoundingClientRect().left), events.join(' ')].join('|');
            mk.setDraggable(false); out.compatOff = String(el.getAttribute('tabindex'));
            const mine = make({tabIndex: -1}), mk2 = new mod.Marker({element: mine, draggable: true}).setLngLat([1, 1]).addTo(m);
            mk2.setDraggable(false); out.mine = mine.getAttribute('tabindex');
            const role = make({role: 'note'}), mk3 = new mod.Marker({element: role}).setLngLat([2, 2]).setPopup(new mod.Popup()).addTo(m);
            const withPopup = role.getAttribute('tabindex'); mk3.setPopup(null); out.popupGone = [withPopup, role.getAttribute('tabindex'), role.getAttribute('role')].join('|');
            mk.remove(); mk2.remove(); mk3.remove();
            const box = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:1000'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const host = lib.createMap(box, {style, view: {center: [0, 0], zoom: 3}, renderer});
            await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
            const hev = [], pe = make(), ov = host.overlay(pe, {lngLat: [0, 0], draggable: true, onDragStart: p => hev.push('start'), onDrag: p => hev.push('drag'), onDragEnd: p => hev.push('end:' + Math.round(p[0] * 1e4))});
            const y0 = pe.getBoundingClientRect().top;
            pe.focus(); key(pe, 'keydown', 'ArrowDown'); key(pe, 'keydown', 'ArrowDown', true); key(pe, 'keyup', 'ArrowDown');
            out.main = [pe.getAttribute('tabindex'), Math.round(pe.getBoundingClientRect().top - y0), hev.join(' ').replace(/end:-?\d+/, 'end')].join('|');
            ov.update({lngLat: [0, 0], draggable: false}); out.mainOff = String(pe.getAttribute('tabindex'));
            ov.remove(); host.destroy(); box.remove();
            return out;
        }, mode);
        check(`[${mode}] a draggable Marker with an element of its own and a draggable overlay() move with the arrow keys and fire the drag events; the tabindex that the marker set goes, one of the element's own stays (#4369, #4368)`,
            own.compat === '0|false|11|dragstart drag drag dragend' && own.compatOff === 'null' && own.mine === '-1' && own.popupGone === '0||note' &&
            own.main === '0|11|start drag drag end' && own.mainOff === 'null', JSON.stringify(own));
    } catch (e) { check(`[${mode}] the overlay faults of #4311: the test run was completed`, false, String(e.message).split('\n')[0]); }
    finally { await page.evaluate(() => { for (const m of window.ofMaps ?? []) m.remove(); for (const el of window.ofEls ?? []) el.remove(); }).catch(() => {}); }
}
