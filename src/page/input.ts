// The gestures of the map: the pointer, the touch, the wheel and the keyboard (#3970). This is a chunk that the map
// fetches at the same time as its style (see `loadInput` in map.ts), so that it is there when the map is ready.
import {LngLatBounds} from '../geo/lnglat.ts';
import {addTurnSample, bezier, inertiaSpan, pinchInertia, turnInertia} from '../geo/geo.ts';
import {cls} from '../controls/controls.ts';
import type {Map} from './map.ts';

// (A class whose type extends the map, so that the code reads the protected members of the map as its own methods did.
// It extends `Object` when it runs: its method is called with a map as `this`, and the chunk does not import the map.)
class Input extends (Object as unknown as typeof Map) {
    bind(kept?: Event[], stop?: () => void) {
        const el = this.canvas, pointers = new globalThis.Map<number, {x: number; y: number}>();
        // (The listeners of the canvas are added at the end, after the input that arrived before this chunk: see below.)
        const on: Record<string, ((e: any) => void)[]> = {}, later: (() => void)[] = [];
        const listen = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
            (on[type] ??= []).push(fn);
            later.push(() => el.addEventListener(type, fn, opts));
            this.inputCleanup.push(() => el.removeEventListener(type, fn, opts));
        };
        // Screen pixels are divided by the CSS scale of the container, as in MapLibre's DOM.mousePos.
        const pos = (e: MouseEvent) => { const c = this.container, r = c.getBoundingClientRect(), sx = r.width / c.offsetWidth || 1, sy = r.height / c.offsetHeight || 1; return {x: (e.clientX - r.left) / sx - c.clientLeft, y: (e.clientY - r.top) / sy - c.clientTop}; };
        /**
         * Fires a map event for a DOM event. Returns true if a listener called preventDefault(): the map then does not act on it.
         * `act` is what the map does when no listener prevents it. It waits when `fire` sends the event later (see `fire`).
         */
        const mouseEvent = (type: string, e: MouseEvent, extra = {}, act?: () => void) => {
            const point = pos(e);
            let prevented = false;
            const sent = this.fire(type, {point, lngLat: this.unproject(point), originalEvent: e, preventDefault() { prevented = true; }, get defaultPrevented() { return prevented; }, ...extra});
            if (sent) sent.then(() => { if (!prevented && !this.removed) act?.(); });
            else if (!prevented) act?.();
            return prevented;
        };
        /** The same for a pointer: touches fire touchstart, touchmove, touchend; a mouse fires mousedown, mousemove, mouseup. */
        const pointerEvent = (kind: 'start' | 'move' | 'end' | 'cancel', e: PointerEvent) => {
            if (e.pointerType !== 'touch') return kind === 'cancel' ? false : mouseEvent(kind === 'start' ? 'mousedown' : kind === 'move' ? 'mousemove' : 'mouseup', e);
            const points = [...pointers.values()].map(p => ({...p}));
            return mouseEvent('touch' + kind, e, {points, lngLats: points.map(p => this.unproject(p))});
        };
        // A listener that prevents the default of the event that starts a gesture takes the whole gesture for itself.
        let inert = false;
        /** True after the first finger of a pinch has lifted, until the last one has. */
        let pinched = false, lastMid = {x: 0, y: 0};
        /** True after a pinch has ended at the lift of its first finger, while the other finger stays down (#2651). */
        let afterPinch = false;
        /** The frame that ends the zoom, rotate and pitch of a gesture with a drag after its first finger lifts. */
        let axesFrame = 0;
        let box: {x: number; y: number; el: HTMLElement} | null = null;
        // `isActive()` of a handler is true from the start of its gesture (see where each is set) until a pointer of the gesture lifts.
        const rest = () => { for (const h of [this.dragPan, this.dragRotate, this.touchZoomRotate, this.touchPitch, this.boxZoom]) h.active = false; };
        this.inputCleanup.push(rest);
        let movePan: {type: 'pan'; dx: number; dy: number; x: number; y: number} | null = null;
        /** Posts the pan of the moves since the last frame (see `pointermove`). */
        const flushPan = () => {
            const pan = movePan;
            movePan = null;
            if (!pan || this.removed) return;
            this.post(pan);
        };
        let panFrame = 0, pinchFrame = 0, pinchFrom: {x: number; y: number} | undefined, pinchMoved = new Set<number>(), pendingPan: {x: number; y: number} | null = null, rotating = false, rolls = false, ctrlRight = false, moved = 0, samples: {t: number; x: number; y: number; w?: number}[] = [], aim = {b: 0, p: 0}, pinch: {dist: number; angle: number} | null = null, pinchZ = 0, pinchB = 0, pinchSamples: {t: number; x: number; y: number}[] = [];
        // Wheel events do not say what produced them. As MapLibre does, tell mouse wheels from trackpads by their
        // deltas and timing, because the two need different handling to feel right.
        let replaying = false, wheelKind: 'wheel' | 'trackpad' | null = null, lastWheel = 0, held = 0, heldTimer: ReturnType<typeof setTimeout> | undefined, wheelEnd: ReturnType<typeof setTimeout> | undefined;
        // `scrollZoom.isActive()` is true from a wheel event until 200 ms after the zoom has ended, as in MapLibre GL JS.
        const rested = () => { this.scrollZoom.active = false; };
        this.wheelDone = () => { if (this.scrollZoom.active) { clearTimeout(wheelEnd); wheelEnd = setTimeout(rested, 200); } };
        this.inputCleanup.push(() => { clearTimeout(heldTimer); clearTimeout(wheelEnd); this.wheelDone = undefined; });

        // Touch gestures, matching MapLibre's set: one-finger pan, pinch to zoom and (past a threshold) rotate,
        // two fingers moving vertically together to tilt, double-tap to zoom in, two-finger tap to zoom out, and
        // double-tap-then-drag to zoom with one hand.
        let gesture: {mode: 'undecided' | 'pinch' | 'pitch'; dist: number; angle: number; startAngle: number; rotating: boolean; mid: {x: number; y: number}; sum: {x: number; y: number}; panning?: boolean; zooming?: boolean; startDist?: number; minDist?: number; seen?: Set<number>; moveDist?: number; moveAngle?: number; lastDist?: number; lastAngle?: number; tm?: number[]; start: {x: number; y: number}[]; t0: number; travel: number; three?: boolean} | null = null;
        let lastTap = {t: 0, x: 0, y: 0}, tapDrag: {x: number; y: number; zoomed: boolean} | null = null, suppressClick = false, lastPointerType = 'mouse';
        // With `cooperativeGestures`, a touch that stays one finger is blocked and reported (the hint). The report waits
        // 150 ms from the first finger, because a hand puts its two fingers down one after the other (iOS, #1687), and a
        // touch that has had two fingers is not reported again when one of them lifts first, as in MapLibre GL JS.
        let touches = {two: false, t: 0}, report: ReturnType<typeof setTimeout> | undefined;
        this.inputCleanup.push(() => clearTimeout(report));
        const solo = (e: PointerEvent) => {
            const seq = touches, wait = seq.t + 150 - performance.now();
            if (seq.two) return;
            if (wait <= 0) { this.gate?.('touch_pan', e); return; }
            report ??= setTimeout(() => { report = undefined; if (!seq.two) this.gate?.('touch_pan', e); }, wait);
        };
        const twoFingers = () => { const [a, b] = [...pointers.values()]; return {a, b, dist: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(b.y - a.y, b.x - a.x), mid: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}}; };

        // A rotate drag (the right mouse button, or Ctrl with the left one) turns the map as the default of MapLibre GL JS
        // does (`generateMouseRotationHandler` in its `src/ui/handler/mouse.ts`; the code here is new, #557). More than 100
        // pixels above or below the center of the map, the map turns by the angle that the sideways movement of the pointer
        // makes around that center. Nearer to the center, the map turns by 0.8 degrees for each pixel: with the pointer
        // below the center a drag to the right increases the bearing, and above the center it decreases the bearing.
        // The center is the point of the screen that the camera looks at (`centerPoint` in MapLibre GL JS), not the
        // projected center position: with 3D terrain the two differ (#1489).
        const turn = (a: {x: number; y: number}, b: {x: number; y: number}) => {
            const {cx, cy} = this.tr, y = b.y - cy, x0 = a.x - cx, x1 = b.x - cx;
            return Math.abs(cy - a.y) > 100 ? Math.atan2(y * (x1 - x0), x1 * x0 + y * y) * 180 / Math.PI : (x1 - x0) * (y < 0 ? -.8 : .8);
        };
        // With `cooperativeGestures`, a finger on a control counts toward the two fingers that move the map (#3849): it joins
        // the gesture, and the canvas captures it, once a finger on the canvas is down too. A finger alone on a control stays
        // with the control, so a tap works and a drag does not pan.
        const aside = new globalThis.Map<number, PointerEvent>(), c = this.container;
        const onControl = (t: EventTarget | null) => Object.values(this.corners).some(k => k!.contains(t as Node));
        const join = () => { for (const [id, ev] of aside) { aside.delete(id); down(ev); } };
        // (The end of a finger is heard on the window, in the capture phase: a control that is removed under the finger, or
        // that stops the propagation of `pointerup`, would otherwise leave the finger aside, and the next finger on the canvas
        // would join a finger that is not there.)
        const near = (type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', fn: (e: PointerEvent) => void, on: EventTarget = c) => {
            on.addEventListener(type, fn as EventListener, on !== c);
            this.inputCleanup.push(() => on.removeEventListener(type, fn as EventListener, on !== c));
        };
        near('pointerdown', e => { if (e.pointerType === 'touch' && this.gated && onControl(e.target)) { aside.set(e.pointerId, e); if (pointers.size) join(); } });
        near('pointermove', e => { if (aside.has(e.pointerId)) aside.set(e.pointerId, e); });
        near('pointerup', e => aside.delete(e.pointerId), window);
        near('pointercancel', e => aside.delete(e.pointerId), window);
        this.inputCleanup.push(() => aside.clear());
        listen('pointerdown', e => { if (e.pointerType === 'touch') join(); down(e); });
        const down = (e: PointerEvent) => {
            this.flushRelease();
            try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capturable pointer */ }
            const p = pos(e), now = performance.now();
            lastPointerType = e.pointerType;
            pointers.set(e.pointerId, p);
            afterPinch = false;
            if (pointers.size === 1) touches = {two: false, t: now};
            else touches.two = true;
            rotating = e.button === 2 || (e.ctrlKey && this.dragRotate.isEnabled()); // as in MapLibre GL JS, Ctrl + drag pans when rotation is off
            ctrlRight = e.button === 2 && e.ctrlKey; // MapLibre GL JS: the rotate handler skips this drag, so it only tilts (#3882), or rolls and tilts with `rollEnabled`
            rolls = this.rollEnabled && ctrlRight; // MapLibre GL JS `rollEnabled`: Ctrl and the right button roll (and tilt) the map
            moved = 0; samples = []; aim = {b: this.tr.bearing, p: this.tr.pitch}; pinch = null; this.held = null; this.turned = 0;
            if (pointerEvent('start', e)) inert = true;
            if (inert) return;
            // Shift and drag: a box to zoom to.
            if (e.shiftKey && e.button === 0 && e.pointerType === 'mouse' && this.boxZoom.isEnabled()) {
                box = {x: p.x, y: p.y, el: this.container.appendChild(Object.assign(document.createElement('div'), {className: cls('boxzoom')}))};
                box.el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;border:2px dotted #202020;background:rgba(255,255,255,.3);pointer-events:none;z-index:2';
                this.boxZoom.active = true;
                this.fire('boxzoomstart', {originalEvent: e});
                return;
            }
            flushPan();
            this.post({type: 'stop'});
            if (pointers.size === 1) {
                // (As in MapLibre, a mouse button that is down makes `dragPan` active before the pointer moves.)
                this.dragPan.active = e.pointerType === 'mouse' && !rotating && this.dragPan.isEnabled();
                suppressClick = false;
                // A second tap landing soon after and near the first starts a double-tap (or tap-and-drag zoom).
                tapDrag = e.pointerType === 'touch' && now - lastTap.t < 300 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30 ? {x: p.x, y: p.y, zoomed: false} : null;
            } else if (pointers.size === 2) {
                const f = twoFingers();
                tapDrag = null;
                pinchFrom = undefined; pinchMoved.clear(); pinchZ = this.tr.zoom; pinchB = this.tr.bearing; pinchSamples = [];
                gesture = {mode: 'undecided', dist: f.dist, angle: f.angle, startAngle: f.angle, rotating: false, mid: f.mid, sum: {x: 0, y: 0}, start: [{...f.a}, {...f.b}], t0: now, travel: 0};
            } else if (pointers.size === 3 && this.gated) {
                // With `cooperativeGestures`, three fingers tilt, as in MapLibre GL JS, which measures the first two (#1762). The
                // fingers of a hand land one after the other, so the gesture is decided again from where the first two are now.
                const f = twoFingers();
                pinchFrom = undefined; pinchMoved.clear(); pinchSamples = []; samples = []; rest();
                gesture = {mode: 'undecided', dist: f.dist, angle: f.angle, startAngle: f.angle, rotating: false, mid: f.mid, sum: {x: 0, y: 0}, start: [{...f.a}, {...f.b}], t0: now, travel: 0, three: true};
            } else if (gesture) gesture.three = true; // (a tap of three fingers does not zoom out, as in MapLibre GL JS)
        };
        listen('pointermove', e => {
            // A mouse button released where we could not see it (outside the window, over a native dialog) leaves a
            // pointer we still think is down. No buttons pressed means the drag is over.
            if (e.pointerType === 'mouse' && e.buttons === 0 && pointers.has(e.pointerId)) up(e);
            const p = pos(e), prev = pointers.get(e.pointerId);
            if (!prev) {
                mouseEvent('mousemove', e);
                return;
            }
            pointers.set(e.pointerId, p);
            const dx = p.x - prev.x, dy = p.y - prev.y;
            moved += Math.abs(dx) + Math.abs(dy);
            pointerEvent('move', e);
            if (inert) return;
            // (As in MapLibre GL JS, whose touch pan stays active, a move of the finger that stays down after a pinch stops the
            // inertia of the pinch, with its end events.)
            if (afterPinch && this.moving && !this.dragging) {
                afterPinch = false;
                this.post({type: 'stop'}); this.jumped = this.silenced = this.seq; this.eased = undefined; this.seen = undefined; this.awaitingRest = this.engineMoving;
                this.halt();
            }
            if (box) {
                Object.assign(box.el.style, {left: Math.min(box.x, p.x) + 'px', top: Math.min(box.y, p.y) + 'px', width: Math.abs(p.x - box.x) + 'px', height: Math.abs(p.y - box.y) + 'px'});
                return;
            }
            if (gesture && (pointers.size === 2 || (pointers.size === 3 && gesture.three && this.gated))) {
                const g = gesture, f = twoFingers();
                g.travel += Math.abs(dx) + Math.abs(dy);
                // (The move that crosses a threshold applies the change of the whole touch move, which arrives as one event for
                // each finger here: `moveDist` and `moveAngle` are where the fingers were before the first of those events.)
                if ((g.seen ??= new Set()).has(e.pointerId) || !g.seen.size) { g.seen.clear(); g.moveDist = g.lastDist ?? g.dist; g.moveAngle = g.lastAngle ?? g.angle; g.tm = [1, 0, 0, 0, 0, 0]; }
                g.seen.add(e.pointerId);
                // Decide what the gesture is once both fingers have moved (events arrive one finger at a time).
                const moved2 = (k: 0 | 1) => Math.hypot((k ? f.b : f.a).x - g.start[k].x, (k ? f.b : f.a).y - g.start[k].y);
                if (g.mode === 'undecided' && g.travel > 8 && ((moved2(0) > 3 && moved2(1) > 3) || g.travel > 40)) {
                    // Tilt: both fingers travel vertically in the same direction while staying side by side.
                    const da = f.a.y - g.start[0].y, db = f.b.y - g.start[1].y, sideways = Math.abs(f.a.x - g.start[0].x) + Math.abs(f.b.x - g.start[1].x);
                    const together = Math.sign(da) === Math.sign(db) && Math.abs(da) > 4 && Math.abs(db) > 4 && sideways < Math.abs(da) + Math.abs(db);
                    // (With `cooperativeGestures`, two fingers move the map and do not tilt it, and three tilt it, as in MapLibre GL JS; #1687.)
                    g.mode = together && (!this.gated || g.three) && Math.abs(f.a.y - f.b.y) < 120 && Math.abs(f.dist - g.dist) < 12 ? 'pitch' : 'pinch';
                    this.dragging = true;
                }
                const drag = () => { if (!this.dragged) this.fire('dragstart', {originalEvent: e}); this.dragged = true; this.fire('drag', {originalEvent: e}); };
                if (g.mode === 'pitch') drag();
                // As in MapLibre GL JS, the drag events of a pinch fire in a frame where the center of the fingers has moved
                // (#2530). The fingers of one touch move arrive one at a time, so a frame counts once both have moved.
                else if (g.mode === 'pinch') {
                    pinchFrom ??= g.mid;
                    pinchMoved.add(e.pointerId);
                    if (!pinchFrame) pinchFrame = requestAnimationFrame(() => {
                        pinchFrame = 0;
                        if (gesture !== g || this.removed || ![...pointers.keys()].slice(0, 2).every(id => pinchMoved.has(id))) return;
                        pinchMoved.clear();
                        const t = performance.now(), {mid} = twoFingers(), from = pinchFrom!;
                        pinchSamples.push({t, x: pinchZ, y: pinchB}); // (one sample per frame, as the inertia of MapLibre GL JS records)
                        pinchFrom = mid;
                        // (The center of the fingers gives the samples of the pan inertia, as the touch pan of MapLibre GL JS records it.)
                        if (Math.hypot(g.sum.x, g.sum.y) >= 3) { samples.push({t, ...mid}); if (mid.x !== from.x || mid.y !== from.y) drag(); }
                    });
                }
                if (g.mode === 'pitch') { if (this.touchPitch.isEnabled()) { this.touchPitch.active = true; this.post({type: 'rotate', delta: 0, pitch: -(f.mid.y - g.mid.y) * 0.5}); } }
                else if (g.mode === 'pinch' && this.touchZoomRotate.isEnabled()) {
                    // (As in MapLibre GL JS, whose touch pan runs together with the pinch, and moves the map and fires the drag
                    // events while the center of the fingers is 3 px or more from where it began, its `clickTolerance`.) Once the
                    // pan has begun, every move of the center pans: the fingers of one touch move arrive one at a time, and the
                    // move of the second finger brings the center back (#2810).
                    this.touchZoomRotate.active = true; this.dragPan.active = this.dragPan.isEnabled();
                    // (The pan, the zoom and the turn of one pointer event go to the engine in one message: with the worker renderer a
                    // frame of the engine could come between two messages, and its report would fire the `move` of the pan before the
                    // `zoomstart` of the zoom, where MapLibre GL JS fires the start of each axis before the first `move`; #3942.)
                    this.batched = [];
                    // (A throw before the delivery still sends what was collected, and the commands after it are not held.)
                    try {
                        g.sum.x += f.mid.x - g.mid.x; g.sum.y += f.mid.y - g.mid.y;
                        // (MapLibre GL JS applies a touch move once, around the center of both fingers where they are now. Here the
                        // fingers of one touch move arrive one at a time, and the zoom and the turn of the first go around a center
                        // that only one finger has moved. `tm` is the change of the screen that the events of this touch move have
                        // applied so far (x → A·x + B, with A and B complex, and the pan that MapLibre GL JS would apply): the pan of
                        // each event puts the point that MapLibre GL JS keeps under the center of the fingers, so that a pinch or a
                        // turn around the center of the map does not move it; #3547.)
                        const t = g.tm!, zoomed = pinchZ;
                        if (g.panning ||= Math.hypot(g.sum.x, g.sum.y) >= 3) { t[4] += f.mid.x - g.mid.x; t[5] += f.mid.y - g.mid.y; }
                        const ax = f.mid.x - t[4], ay = f.mid.y - t[5], dx = f.mid.x - (t[0] * ax - t[1] * ay + t[2]), dy = f.mid.y - (t[1] * ax + t[0] * ay + t[3]);
                        if (g.panning || Math.abs(dx) + Math.abs(dy) > 1e-6) this.post({type: 'pan', dx, dy, x: f.mid.x, y: f.mid.y});
                        // (As in MapLibre GL JS, each axis starts once its own threshold is crossed, measured from the start of the
                        // gesture: 0.1 zoom levels for the zoom, and 25 px of arc at the smallest distance of the fingers for the turn.
                        // The move that crosses the threshold applies its own change, and the moves before it apply none; #2679, #2680.)
                        g.startDist ??= g.dist; g.minDist = Math.min(g.minDist ?? g.startDist, f.dist);
                        const zoomFrom = g.zooming ? g.dist : g.moveDist!;
                        if (!g.zooming && f.dist > 0 && g.startDist > 0) g.zooming = Math.abs(Math.log2(f.dist / g.startDist)) >= 0.1;
                        if (g.zooming && f.dist > 0 && zoomFrom > 0) { const delta = Math.log2(f.dist / zoomFrom); pinchZ = Math.max(this.tr.minZoom, Math.min(this.tr.maxZoom, pinchZ + delta)); this.post({type: 'zoom', delta, x: f.mid.x, y: f.mid.y}); }
                        let turn = f.angle - (g.rotating ? g.angle : g.moveAngle!);
                        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
                        if (!g.rotating) {
                            let total = f.angle - g.startAngle;
                            total = Math.atan2(Math.sin(total), Math.cos(total));
                            g.rotating = Math.abs(total) * g.minDist / 2 >= 25;
                        }
                        if (g.rotating && this.touchZoomRotate.rotation) { const c = {type: 'rotate' as const, delta: -turn * 180 / Math.PI, x: f.mid.x, y: f.mid.y}; pinchB += c.delta; this.post(c); this.turned = (c as {seq?: number}).seq!; } else turn = 0;
                        // (A' = k·A and B' = mid + k·(B + pan − mid), with k the zoom and the turn of this event as a complex factor.)
                        const s = 2 ** (pinchZ - zoomed), kr = s * Math.cos(turn), ki = s * Math.sin(turn), bx = t[2] + dx - f.mid.x, by = t[3] + dy - f.mid.y;
                        [t[0], t[1], t[2], t[3]] = [kr * t[0] - ki * t[1], ki * t[0] + kr * t[1], f.mid.x + kr * bx - ki * by, f.mid.y + ki * bx + kr * by];
                    } finally {
                        const steps = this.batched; this.batched = undefined;
                        if (steps?.length) this.deliver(steps.length > 1 ? {type: 'many', list: steps} : steps[0]);
                    }
                }
                // Until the gesture is decided, keep measuring from where it began so no movement is lost.
                if (g.mode !== 'undecided') { g.dist = f.dist; g.angle = f.angle; g.mid = f.mid; }
                g.lastDist = f.dist; g.lastAngle = f.angle;
            } else if (tapDrag && pointers.size === 1) {
                // Second tap held and dragged: down zooms in, up zooms out, around where the taps landed.
                if (moved > 6) { tapDrag.zoomed = this.touchZoomRotate.active = true; this.post({type: 'zoom', delta: dy * 0.01, x: tapDrag.x, y: tapDrag.y}); }
            } else if (rotating) { if (this.dragRotate.isEnabled()) { this.dragRotate.active = true; const b = ctrlRight ? 0 : turn(prev, p), t = performance.now(); aim = {b: aim.b + b, p: Math.max(this.tr.minPitch, Math.min(this.tr.maxPitch, aim.p - dy * 0.5))}; addTurnSample(samples, {t, x: aim.b, y: aim.p}); const c = {type: 'rotate' as const, delta: b, pitch: -dy * 0.5, ...rolls && {roll: (p.x - prev.x) * (p.y < this.tr.cy ? -.3 : .3)}}; this.post(c); this.turned = (c as {seq?: number}).seq!; } } // right- or ctrl-drag: turn and tilt
            else if (moved > 3 && pointers.size === 1 && this.dragPan.isEnabled() && !(e.pointerType === 'touch' && this.gated && (solo(e), true))) {
                // As in MapLibre GL JS, `movestart` comes before `dragstart`, and the camera moves (`move`) before `drag`.
                if (!this.dragging) {
                    if (!this.moving) { this.moving = true; this.fire('movestart', {originalEvent: e}); }
                    this.fire('dragstart', {originalEvent: e});
                }
                this.dragging = this.dragged = this.dragPan.active = true;
                // (With 3D terrain the page does not know the ground well enough, and the engine moves the camera alone.)
                // On the globe, as in MapLibre GL JS (handler_manager), the moves of one frame are applied together, once,
                // in the frame: one turn from the first pointer to the last differs from several small turns (#479). On a
                // flat map the sum of the moves is the same pan, and each move is sent at once, so that the camera, the
                // markers and `move` follow the pointer in the same frame.
                let seq: number | undefined;
                if (this.tr.globeness) {
                    if (movePan) { movePan.dx += dx; movePan.dy += dy; movePan.x = p.x; movePan.y = p.y; }
                    else movePan = {type: 'pan', dx, dy, x: p.x, y: p.y};
                } else {
                    flushPan();
                    const pan = {type: 'pan' as const, dx, dy, x: p.x, y: p.y};
                    this.post(pan);
                    seq = (pan as {seq?: number}).seq;
                }
                // (`drag` follows the `move` of the camera that this move gives: see `dragMove`.)
                this.dragMove = e;
                this.dragSeq = seq ?? 0;
                // (Not on the globe: there each move turns the globe from the last pointer, and the page waits for the engine's camera.)
                // (The main renderer keeps `held` too, for the release: its engine reports a move in the next frame, see `up`.)
                const h = seq === undefined || this.tr.heightAt ? null : this.held ??= {from: seq, t: 0, start: this.tr.unproject(p.x - dx, p.y - dy)};
                if (h && this.renderer === 'worker') {
                    // The worker draws a move in the frame after the one in which the page receives it: the page places
                    // the markers for each move one frame later too.
                    h.pend = [p.x, p.y];
                    const frame = () => {
                        if (this.held !== h) return;
                        if (h.next && h.at) {
                            [h.x, h.y] = h.next; h.t = performance.now();
                            this.tr.setLocationAt(h.at[0], h.at[1], h.x, h.y);
                            for (const place of this.overlays) place();
                        }
                        h.next = h.pend; h.pend = undefined;
                        if (h.next) requestAnimationFrame(frame); else h.loop = false;
                    };
                    if (!h.loop) { h.loop = true; requestAnimationFrame(frame); }
                }
                // As in MapLibre GL JS, the moves of one frame give one sample, at the time of the frame (see `up`).
                const list = samples;
                pendingPan = {x: p.x, y: p.y};
                if (!panFrame) panFrame = requestAnimationFrame(() => { panFrame = 0; flushPan(); if (pendingPan && list === samples) list.push({t: performance.now(), ...pendingPan}); pendingPan = null; });
            }
        });
        const up = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return;
            // (The pan of the moves of this frame comes before the end of the drag, as in MapLibre GL JS.)
            flushPan();
            // With the worker renderer the camera of the page is a frame or two behind the drag, and with the main renderer
            // it lacks the moves of this frame, which the engine reports in its next frame (WebKit gives a move and the
            // release in one frame, #3010). At `dragend` it is where the last move put the map, as in MapLibre GL JS, and
            // older reports of the engine do not move it back: the inertia then starts from there (#2151).
            // (Before the first report of the engine, the point under the pointer is the one where the drag began.)
            const h = this.held, at = pointers.get(e.pointerId), grab = h?.at ?? h?.start;
            if (grab && at && !this.tr.heightAt && !this.tr.globeness && !this.adjusted()) {
                this.tr.setLocationAt(grab[0], grab[1], at.x, at.y);
                this.jumped = this.seq;
                for (const place of this.overlays) place();
            }
            this.held = null;
            rest();
            if (e.type !== 'blur') pointerEvent(e.type === 'pointerup' ? 'end' : 'cancel', e);
            pointers.delete(e.pointerId);
            if (inert) { if (!pointers.size) inert = false; return; }
            if (box) {
                const b = box, at = e.type === 'blur' ? b : pos(e);
                box = null;
                b.el.remove();
                if (e.type !== 'pointerup' || Math.abs(at.x - b.x) < 4 || Math.abs(at.y - b.y) < 4) { this.fire('boxzoomcancel', {originalEvent: e}); return; }
                const bounds = new LngLatBounds(this.unproject(b), this.unproject(at)).extend(this.unproject({x: b.x, y: at.y})).extend(this.unproject({x: at.x, y: b.y}));
                // (An ease, as in MapLibre GL JS, also in the compat entry, whose fitBounds flies.)
                this.easeTo({...this.cameraForBounds(bounds), duration: 300});
                this.fire('boxzoomend', {originalEvent: e, boxZoomBounds: bounds});
                return;
            }
            pinch = null;
            const now = performance.now(), pinchEnds = gesture?.mode === 'pinch' && pointers.size === 1 && !this.dragged;
            // (A pinch or tilt with a drag ends its zoom, rotate and pitch there, and the drag goes on with the other finger. As
            // in MapLibre GL JS, they end in the next frame, after `dragend` when both fingers lift in this one.)
            if (gesture && gesture.mode !== 'undecided' && pointers.size === 1 && this.dragged) axesFrame = requestAnimationFrame(() => { axesFrame = 0; if (pointers.size === 1 && this.dragging && !this.removed) this.endAxes(); });
            if (gesture) {
                // Two fingers down and up again quickly, without moving: zoom out.
                if (gesture.mode === 'undecided' && !gesture.three && now - gesture.t0 < 300 && gesture.travel < 12 && this.touchZoomRotate.isEnabled()) this.easeTo({zoom: this.tr.zoom - 1, aroundPoint: [gesture.mid.x, gesture.mid.y], duration: 300});
                lastMid = gesture.mid;
                gesture = null;
                pinched = true;
                suppressClick = true; // the finger still down must not pan-fling or click when it lifts
                // (The samples of the center move to the finger that stays down, whose drag goes on from there.)
                const last = samples[samples.length - 1], stays = pointers.values().next().value;
                samples = last && stays ? samples.map(s => ({t: s.t, x: s.x - last.x + stays.x, y: s.y - last.y + stays.y})) : [];
            }
            // As in MapLibre GL JS, a pinch whose center has not moved ends when its first finger lifts, with its zoom
            // inertia and `moveend`, and the finger that stays down can then start a drag of its own (#2651).
            if (pinchEnds) { moved = 0; afterPinch = true; }
            else if (pointers.size) return;
            cancelAnimationFrame(axesFrame); axesFrame = 0;
            const wasDragging = this.dragging, wasPinch = pinched, zs = wasPinch && !this.easedDuringDrag && this.touchZoomRotate.isEnabled() ? pinchSamples : [];
            pinchSamples = [];
            // The zoom and the rotation of a pinch go on in one ease around the center of the fingers, as in MapLibre GL JS,
            // whose `around` then leaves out the pan inertia: a pinch without them goes on with the pan inertia of a drag.
            // (The zoom goes on from the zoom that the engine has when the ease starts, not from the sum of the page, which differs on
            // the globe and in a flat projection, and which the engine may not have reached yet, #2812.)
            const mid = lastMid, endB = pinchB, inertiaAt = (t: number) => { const flung = pinchInertia(zs, samples, t); return flung && (() => { this.inertial = true; try { this.easeTo({zoom: flung.zoom ? this.tr.zoom + flung.zoom : undefined, zoomBy: flung.zoom || undefined, bearing: flung.bearing ? this.spinBearing(endB + flung.bearing) : undefined, aroundPoint: [mid.x, mid.y], duration: flung.duration, easing: flung.easing ?? bezier(0, 0, 0.3, 1)}); } finally { this.inertial = false; } }); };
            pinched = false;
            this.dragging = false;
            // (A move that the engine has not reported yet gets its `move` here, so that `drag` follows a `move`, #2157.)
            if (this.dragMove) { const ev = this.dragMove; this.dragMove = undefined; if (this.moving) this.fire('move'); this.fire('drag', {originalEvent: ev}); }
            if (this.dragged) { this.dragged = false; this.fire('dragend', {originalEvent: e}); }
            if (tapDrag) {
                if (!tapDrag.zoomed) {
                    // (The zoom waits for the listeners of `dblclick`, which the compat entry calls later: see `mouseEvent`.)
                    // (`doubleClickZoom.isActive()` is true until the next task, as in MapLibre GL JS.)
                    if (this.doubleClickZoom.isEnabled()) { this.doubleClickZoom.active = true; setTimeout(() => { this.doubleClickZoom.active = false; }); }
                    const {x, y} = tapDrag, zoom = () => { if (this.doubleClickZoom.isEnabled()) this.easeTo({zoom: this.tr.zoom + 1, aroundPoint: [x, y], duration: 300}); };
                    if (e.type === 'blur') zoom(); else mouseEvent('dblclick', e, {}, zoom);
                }
                tapDrag = null;
                lastTap.t = 0;
                if (wasDragging) { this.moving = false; this.fire('moveend'); }
                return;
            }
            const last = samples[samples.length - 1];
            // A rotate drag turns on as in MapLibre GL JS (see `turnInertia`). Its samples are the bearing and the pitch
            // that the drag asked for, because the view of a worker renderer can be a frame behind.
            const spin = rotating && this.dragRotate.isEnabled() && turnInertia(samples, now);
            if (rotating) samples = [];
            if (spin) this.easeTo({bearing: this.spinBearing(last.x + spin.bearing), pitch: last.y + spin.pitch, duration: spin.duration, easing: spin.easing ?? bezier(0, 0, 0.3, 1)});
            // A rotate drag released after a pause ends here; one released while the engine still turns ends at its next report.
            else if (rotating && this.moving && !this.engineMoving && !this.dragging && !this.turnPending()) this.settle();
            if (wasDragging && !rotating && !this.easedDuringDrag) {
                // Inertia as in MapLibre GL JS (see `inertiaSpan`): in the next frame, the movement of the last 60 ms of
                // frames over the time up to that frame, so that a pointer that slowed or stopped before the release
                // gives less or none (#479).
                const list = samples;
                this.awaitingInertia = true;
                cancelAnimationFrame(panFrame); panFrame = 0;
                requestAnimationFrame(() => {
                    if (this.removed) return;
                    if (list !== samples || this.dragging) { this.awaitingInertia = false; return; }
                    const t = performance.now();
                    if (pendingPan) list.push({t, ...pendingPan}), pendingPan = null;
                    const inertia = inertiaAt(t), [a, b] = inertia ? [] : inertiaSpan(list, t);
                    if (a && b && (a.x !== b.x || a.y !== b.y)) this.post({type: 'fling', dx: b.x - a.x, dy: b.y - a.y, ms: t - a.t});
                    else { this.awaitingInertia = false; if (this.moving) this.released(wasPinch, inertia); }
                });
            } else if (wasDragging && this.moving) this.released(wasPinch);
            if (moved <= 3 && e.type === 'pointerup' && e.button === 0 && !suppressClick) {
                const at = pos(e);
                if (e.pointerType === 'touch') lastTap = {t: now, x: at.x, y: at.y};
                mouseEvent('click', e);
            }
        };
        // While `cooperativeGestures` is on, the canvas has `touch-action: pan-x pan-y` so that one finger scrolls the
        // page. A move of two fingers that started on the canvas cancels its default, as MapLibre GL JS does, so that
        // the browser does not take the gesture and end it with `pointercancel` (iOS Safari, #1286).
        // (A finger on a control counts too, #3849: the listener is on the container, where the moves of both arrive.)
        const hold = (e: TouchEvent) => { if ([...e.touches].filter(t => t.target === el || onControl(t.target)).length > 1 && e.cancelable) e.preventDefault(); };
        (this.holdTouch = () => { c.removeEventListener('touchmove', hold); if (this.gated) c.addEventListener('touchmove', hold, {passive: false}); })();
        this.inputCleanup.push(() => { c.removeEventListener('touchmove', hold); this.holdTouch = undefined; });
        listen('pointerup', up);
        // (The pointers that stay down after `stop()` move nothing until they lift, as a gesture that a listener took.)
        this.dropGesture = () => { inert = pointers.size > 0; gesture = tapDrag = movePan = pendingPan = null; rotating = false; samples = []; this.held = null; this.dragMove = undefined; cancelAnimationFrame(panFrame); panFrame = 0; rest(); };
        listen('pointercancel', up);
        listen('lostpointercapture', up);
        const blur = () => { for (const id of [...pointers.keys()]) up({pointerId: id, type: 'blur'} as PointerEvent); };
        window.addEventListener('blur', blur);
        this.inputCleanup.push(() => window.removeEventListener('blur', blur));
        listen('wheel', e => {
            // With scroll zoom off, the wheel scrolls the page as it does outside the map.
            if (mouseEvent('wheel', e) || !this.scrollZoom.isEnabled() || this.gate?.('wheel_zoom', e)) return;
            e.preventDefault();
            const p = pos(e), now = performance.now(), gap = now - lastWheel;
            let value = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
            lastWheel = now;
            const send = (v: number) => {
                this.scrollZoom.active = true;
                clearTimeout(wheelEnd);
                // (If the map does not move, at the limit of the zoom, the handler rests after 1 s.)
                wheelEnd = setTimeout(rested, 1000);
                this.post({type: 'wheel', delta: -v, x: p.x, y: p.y, kind: wheelKind!});
            };
            if (value !== 0 && value % 4.000244140625 === 0) wheelKind = 'wheel';
            else if (value !== 0 && Math.abs(value) < 4) wheelKind = 'trackpad';
            else if (gap > 400 && !replaying) {
                // First event after a pause and ambiguous: wait a moment to see whether more follow quickly.
                wheelKind = null;
                held = value;
                heldTimer = setTimeout(() => { wheelKind = 'wheel'; heldTimer = undefined; send(held); }, 40);
                return;
            } else if (!wheelKind) {
                wheelKind = Math.abs(gap * value) < 200 ? 'trackpad' : 'wheel';
                if (heldTimer) { clearTimeout(heldTimer); heldTimer = undefined; value += held; }
            }
            if (e.shiftKey) value /= 4;
            if (wheelKind && value) send(value);
        }, {passive: false});
        listen('dblclick', e => { if (lastPointerType === 'touch') return; /* touch double-taps are handled above, uniformly across browsers */ const p = pos(e); mouseEvent('dblclick', e, {}, () => { if (this.doubleClickZoom.isEnabled()) this.easeTo({zoom: this.tr.zoom + (e.shiftKey ? -1 : 1), aroundPoint: [p.x, p.y], duration: 300}); }); });
        listen('contextmenu', e => { e.preventDefault(); mouseEvent('contextmenu', e); });
        listen('pointerenter', e => { if (e.pointerType === 'mouse') mouseEvent('mouseover', e); });
        listen('pointerleave', e => { if (e.pointerType === 'mouse') mouseEvent('mouseout', e); });
        // The keyboard focus shows on the frame of the map. (The canvas has no outline of its own: it is scaled.)
        const ring = (on: boolean) => { this.container.style.outline = on ? '2px solid var(--map-control-focus,#2f7fd1)' : ''; this.container.style.outlineOffset = on ? '-2px' : ''; };
        listen('focus', () => ring(this.canvas.matches(':focus-visible')));
        listen('blur', () => ring(false));
        listen('keydown', e => {
            if (!this.keyboard.isEnabled()) return;
            const step = 100, k = e.key;
            if (k === '+' || k === '=') this.zoomIn();
            else if (k === '-') this.zoomOut();
            else if (k.startsWith('Arrow')) {
                e.preventDefault();
                // As in MapLibre GL JS: Shift with left or right rotates by 15°, with up or down pitches by 10°.
                if (e.shiftKey) { this.easeTo(k === 'ArrowLeft' || k === 'ArrowRight' ? {bearing: this.getBearing() + (k === 'ArrowLeft' ? -15 : 15), duration: 300} : {pitch: this.getPitch() + (k === 'ArrowUp' ? 10 : -10), duration: 300}); return; }
                const c = this.unproject({x: this.tr.cx + (k === 'ArrowLeft' ? -step : k === 'ArrowRight' ? step : 0), y: this.tr.cy + (k === 'ArrowUp' ? -step : k === 'ArrowDown' ? step : 0)});
                // (With the zoom given, as MapLibre GL JS does: on the globe the arrows keep the zoom, and the size of the globe changes.)
                this.easeTo({center: c, zoom: this.tr.zoom, duration: 200});
            }
        });
        const attach = () => { for (const add of later) add(); };
        if (!kept) return attach();
        // The input that arrived while this chunk loaded goes to the gestures now, in its order (see `bindInput` in map.ts).
        // The moves of a drag go at once. An event that starts a gesture waits until the map rests from the gesture before
        // it, but not longer than the time between the two events: a key that the user pressed after a wheel zoom then moves
        // the map from where the zoom ended, and one pressed during the zoom stops it, as without the wait for this chunk.
        // Input that comes during the replay is kept too, until the listeners take over at its end.
        // (A first wheel event waits 40 ms for more to tell a mouse wheel from a trackpad. In the replay the events that
        // follow it are already here, and that wait would put the wheel after them.)
        let live = true;
        this.inputCleanup.push(() => { live = false; });
        const still = () => this.reported >= this.seq && !this.moving && !this.engineMoving && !this.eased && !this.awaitingInertia;
        void (async () => {
            for (let i = 0; i < kept.length; i++) {
                const e = kept[i], until = i && /^(pointerdown|wheel|keydown|dblclick)$/.test(e.type) ? performance.now() + e.timeStamp - kept[i - 1].timeStamp : 0;
                while (live && performance.now() < until && !still()) await new Promise(r => setTimeout(r, 10));
                if (!live) return;
                replaying = true;
                try { for (const fn of on[e.type] ?? []) fn(e); } finally { replaying = false; }
            }
            stop!();
            attach();
        })();
    }
}

/**
 * Binds the gestures to the canvas of `map`. The events of `kept`, which the map kept while this chunk loaded, go to the
 * gestures first, and `stop` then ends the keeping.
 */
export const bindInput = (map: Map, kept?: Event[], stop?: () => void) => Input.prototype.bind.call(map as unknown as Input, kept, stop);
