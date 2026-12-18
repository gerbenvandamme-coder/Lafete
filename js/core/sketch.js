(function () {
  'use strict';

  /* Sketch board for Teken & Beeld uit.
     - Coordinates come from the canvas' layout size (clientWidth/Height), not from getBoundingClientRect alone,
       so a screen transition (scale/translate) or an iPad zoom never shifts the line away from the finger.
     - Strokes are stored normalised (0..1), so a rotation or resize redraws the drawing at the right place.
     - Tools: pen in any colour, eraser, four sizes, undo, redo and clear (clear can be undone too). */

  const LG = window.LG;
  const MAX_POINTS = 4000;

  LG.createSketch = function (wrap, canvas, onChange) {
    const ctx = canvas.getContext('2d');
    let cw = 0, ch = 0;
    let color = '#1d1d24';
    let size = 0.011;          // line width as a fraction of the board's shorter side
    let tool = 'pen';          // 'pen' | 'eraser'
    let strokes = [];          // visible strokes
    let undo = [];             // actions: { t:'s' } or { t:'c', prev:[...] }
    let redo = [];
    let live = null;

    const unit = () => Math.min(cw, ch) || 1;

    function style(s) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.5, s.w * unit());
      ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
      ctx.strokeStyle = s.erase ? '#000' : s.color;
      ctx.fillStyle = ctx.strokeStyle;
    }

    function dot(s, p) {
      ctx.beginPath();
      ctx.arc(p.x * cw, p.y * ch, Math.max(1.5, s.w * unit()) / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawStroke(s) {
      const p = s.pts;
      if (!p.length) return;
      ctx.save();
      style(s);
      if (p.length < 3) {
        if (p.length === 1) dot(s, p[0]);
        else { ctx.beginPath(); ctx.moveTo(p[0].x * cw, p[0].y * ch); ctx.lineTo(p[1].x * cw, p[1].y * ch); ctx.stroke(); }
      } else {
        ctx.beginPath();
        ctx.moveTo(p[0].x * cw, p[0].y * ch);
        for (let i = 1; i < p.length - 1; i++) {
          ctx.quadraticCurveTo(p[i].x * cw, p[i].y * ch, ((p[i].x + p[i + 1].x) / 2) * cw, ((p[i].y + p[i + 1].y) / 2) * ch);
        }
        const l = p[p.length - 1];
        ctx.lineTo(l.x * cw, l.y * ch);
        ctx.stroke();
      }
      ctx.restore();
    }

    // While the finger moves: only the newest smoothed piece is drawn.
    function drawTail(s) {
      const p = s.pts, n = p.length;
      if (n < 2) return;
      ctx.save();
      style(s);
      ctx.beginPath();
      if (n === 2) {
        ctx.moveTo(p[0].x * cw, p[0].y * ch);
        ctx.lineTo(((p[0].x + p[1].x) / 2) * cw, ((p[0].y + p[1].y) / 2) * ch);
      } else {
        const a = p[n - 3], b = p[n - 2], c = p[n - 1];
        ctx.moveTo(((a.x + b.x) / 2) * cw, ((a.y + b.y) / 2) * ch);
        ctx.quadraticCurveTo(b.x * cw, b.y * ch, ((b.x + c.x) / 2) * cw, ((b.y + c.y) / 2) * ch);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redraw() {
      if (!cw || !ch) return;
      ctx.clearRect(0, 0, cw, ch);
      strokes.forEach(drawStroke);
      if (live) drawStroke(live);
    }

    function resize() {
      const w = canvas.clientWidth, hh = canvas.clientHeight;
      if (!w || !hh) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const bw = Math.round(w * dpr), bh = Math.round(hh * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cw = w;
      ch = hh;
      redraw();
    }

    function toPoint(e) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      // Ratio of the visual box: correct under CSS transforms, zoom and scroll.
      return { x: LG.clamp((e.clientX - r.left) / r.width, 0, 1), y: LG.clamp((e.clientY - r.top) / r.height, 0, 1) };
    }

    function changed() { if (onChange) onChange(api); }

    function onDown(e) {
      if (live) return;                                  // one stroke at a time; a palm or second finger is ignored
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // Measure again if the board was laid out after the last resize (e.g. during a screen transition).
      if (canvas.clientWidth !== cw || canvas.clientHeight !== ch) resize();
      const pt = toPoint(e);
      if (!pt) return;
      e.preventDefault();
      live = { id: e.pointerId, color: color, w: tool === 'eraser' ? size * 2.2 : size, erase: tool === 'eraser', pts: [pt] };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* niet ondersteund */ }
      ctx.save(); style(live); dot(live, pt); ctx.restore();
    }

    function onMove(e) {
      if (!live || e.pointerId !== live.id) return;
      e.preventDefault();
      const list = (typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
      list.forEach((ev) => {
        if (live.pts.length >= MAX_POINTS) return;
        const pt = toPoint(ev);
        if (!pt) return;
        const last = live.pts[live.pts.length - 1];
        const dx = (pt.x - last.x) * cw, dy = (pt.y - last.y) * ch;
        if (dx * dx + dy * dy < 2.25) return;            // under 1.5 px: noise
        live.pts.push(pt);
        drawTail(live);
      });
    }

    function onUp(e) {
      if (!live || e.pointerId !== live.id) return;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* al losgelaten */ }
      const s = live;
      live = null;
      delete s.id;
      strokes.push(s);
      undo.push({ t: 's', s: s });
      redo = [];
      redraw();
      changed();
    }

    function onCancel(e) {
      if (!live || e.pointerId !== live.id) return;
      live = null;
      redraw();
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);
    canvas.addEventListener('lostpointercapture', onUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS: stop the page from scrolling or zooming under the pencil.
    canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(wrap);
    window.addEventListener('resize', resize);

    const api = {
      resize: resize,
      setColor(c) { color = c; tool = 'pen'; },
      setTool(t) { tool = t; },
      setSize(w) { size = w; },
      get color() { return color; },
      get tool() { return tool; },
      get size() { return size; },
      canUndo() { return undo.length > 0; },
      canRedo() { return redo.length > 0; },
      isEmpty() { return strokes.length === 0; },
      undo() {
        const a = undo.pop();
        if (!a) return;
        if (a.t === 's') strokes.pop();
        else strokes = a.prev;
        redo.push(a);
        redraw();
        changed();
      },
      redo() {
        const a = redo.pop();
        if (!a) return;
        if (a.t === 's') strokes.push(a.s);
        else strokes = [];
        undo.push(a);
        redraw();
        changed();
      },
      clear() {
        if (!strokes.length) return;
        undo.push({ t: 'c', prev: strokes });
        strokes = [];
        redo = [];
        redraw();
        changed();
      },
      reset() {
        strokes = []; undo = []; redo = []; live = null;
        resize();
        redraw();
        changed();
      }
    };
    return api;
  };
})();
