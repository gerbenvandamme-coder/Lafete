(function () {
  'use strict';

  /* Teken & Beeld uit: one player secretly reads a prompt and draws it (on the phone or on paper)
     or acts it out; the others shout their guesses. Whoever guesses it and the performer both score.
     Options: draw / act / alternate, timer on or off with a length, turns per player,
     prompt types (objecten, activiteiten, ...) and themes (feest, natuur, ...). */

  const LG = window.LG;
  const $ = LG.$, $$ = LG.$$, h = LG.h, store = LG.store, ui = LG.ui;

  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 20;
  const DATA = LG.data.pictionary;
  const MODES = [
    { id: 'draw', label: 'TEKENEN', icon: 'saboteur', note: 'Teken op het scherm of op papier. Geen letters of cijfers.' },
    { id: 'act', label: 'UITBEELDEN', icon: 'spec-nar', note: 'Beeld uit zonder te praten of geluid te maken.' },
    { id: 'mix', label: 'WISSEL AF', icon: 'spec-mutators', note: 'Om de beurt tekenen en uitbeelden.' }
  ];

  let cfg = null;
  let game = null;
  let tick = null;

  const HTML = ui.setupHtml('pic', 'TEKEN & BEELD UIT', '<div class="stack" id="pic-opts"></div>', 'START SPEL') + `
  <section class="screen" id="s-pic-play" aria-label="Tekenen of uitbeelden">
    <div class="wrap">
      <header class="top">
        <button type="button" class="icon-btn glass" id="pic-stop" aria-label="Stop spel"><svg class="ic"><use href="#i-x"/></svg></button>
        <span class="chip glass-lite" id="pic-turn"></span>
        <span class="chip glass-lite" id="pic-mode"></span>
      </header>
      <div class="pic-head">
        <div class="pic-timer" id="pic-timer" aria-live="off">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="52"/><circle class="arc" id="pic-arc" cx="60" cy="60" r="52"/></svg>
          <b id="pic-secs"></b>
        </div>
        <div class="pic-who"><span class="eyebrow" id="pic-verb"></span><b id="pic-name"></b></div>
      </div>
      <div class="pic-board glass" id="pic-board">
        <canvas id="pic-canvas" aria-label="Tekenvlak"></canvas>
        <div class="pic-act" id="pic-act"><img src="assets/icons/spec-nar.webp" alt=""><span>Beeld uit! Geen woorden, geen geluid.</span></div>
        <div class="pic-up" id="pic-up" hidden>
          <span class="eyebrow">TIJD OM! HET WAS</span>
          <strong id="pic-upword"></strong>
        </div>
      </div>
      <div class="pic-tools glass-lite" id="pic-tools" role="toolbar" aria-label="Tekengereedschap">
        <div class="pt-row">
          <div class="pt-group" role="radiogroup" aria-label="Gereedschap">
            <button type="button" class="pt-btn" data-tool="pen" role="radio" aria-checked="true" aria-label="Potlood"><svg class="ic"><use href="#i-pen"/></svg></button>
            <button type="button" class="pt-btn" data-tool="eraser" role="radio" aria-checked="false" aria-label="Gom"><svg class="ic"><use href="#i-eraser"/></svg></button>
          </div>
          <div class="pt-group pt-sizes" id="pic-sizes" role="radiogroup" aria-label="Dikte"></div>
          <div class="pt-group">
            <button type="button" class="pt-btn" id="pic-undo" aria-label="Ongedaan maken"><svg class="ic"><use href="#i-undo"/></svg></button>
            <button type="button" class="pt-btn" id="pic-redo" aria-label="Opnieuw"><svg class="ic"><use href="#i-redo"/></svg></button>
            <button type="button" class="pt-btn danger" id="pic-clear" aria-label="Alles wissen"><svg class="ic"><use href="#i-trash"/></svg></button>
          </div>
        </div>
        <div class="pt-colors" id="pic-colors" role="radiogroup" aria-label="Kleur"></div>
      </div>
      <div class="pic-actions">
        <button type="button" class="btn pic-peek" id="pic-peek"><svg class="ic" aria-hidden="true"><use href="#i-eye"/></svg><span id="pic-peekword">SPIEK</span></button>
        <button type="button" class="btn" id="pic-skip"><svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>NIET GERADEN</button>
        <button type="button" class="btn btn-primary" id="pic-got"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>GERADEN!</button>
      </div>
    </div>
  </section>

  <section class="screen" id="s-pic-who" aria-label="Wie raadde het?">
    <div class="wrap">
      <header class="top">
        <button type="button" class="icon-btn glass" id="pic-wback" aria-label="Terug"><svg class="ic"><use href="#i-back"/></svg></button>
        <h2 class="title">Wie raadde het?</h2>
        <span class="chip glass-lite" id="pic-wword"></span>
      </header>
      <div class="vgrid scroll-y" id="pic-wlist"></div>
    </div>
  </section>

  <section class="screen victory" id="s-pic-end" aria-label="Einde">
    <div class="wrap">
      <div class="vscroll">
        <div class="vhead">
          <img class="pic-endico" src="assets/icons/scorebord.webp" alt="">
          <h2 id="pic-etitle"></h2>
          <p class="eyebrow" id="pic-esub"></p>
        </div>
        <ul class="plist" id="pic-elist"></ul>
      </div>
      <div class="foot">
        <button type="button" class="btn" id="pic-ehome"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg>SPELLEN</button>
        <button type="button" class="btn btn-primary" id="pic-again" data-autofocus><svg class="ic" aria-hidden="true"><use href="#i-refresh"/></svg>NIEUW POTJE</button>
      </div>
    </div>
  </section>`;

  // Pass screen + secret prompt card for the performer.
  const flow = LG.passflow.create('pic', {
    tag: 'TEKEN & BEELD UIT', eyebrow: 'GEEF AAN', seeLabel: 'BEKIJK OPDRACHT', seeIcon: 'eye', flip: true,
    lastLabel: 'VERBERG & START',
    fill(el) {
      const t = game.turnNow;
      el.appendChild(h('span', { class: 'pc-tag' }, t.typeName + ' · ' + t.themeName));
      const w = h('strong', {});
      LG.fitText(w, t.word, 54, 280);
      el.appendChild(w);
      el.appendChild(h('span', { class: 'pic-hint' }, t.mode === 'draw' ? 'Jij tekent dit' : 'Jij beeldt dit uit'));
    },
    onDone() { startPlay(); },
    onStop() { LG.home(); }
  });

  /* ----- setup ----- */
  function loadCfg() {
    const allTypes = {}; DATA.types.forEach((t) => { allTypes[t.id] = true; });
    const allThemes = {}; DATA.themes.forEach((t) => { allThemes[t.id] = true; });
    cfg = store.cfg('pictionary', { mode: 'mix', timer: true, secs: 60, turns: 1, types: allTypes, themes: allThemes });
    store.save();
  }

  const on = (map, id) => map[id] !== false;

  function pool() {
    const out = [];
    DATA.themes.forEach((th) => {
      if (!on(cfg.themes, th.id)) return;
      DATA.types.forEach((ty) => {
        if (!on(cfg.types, ty.id)) return;
        (th.words[ty.id] || []).forEach((w) => out.push({ word: w, type: ty, theme: th }));
      });
    });
    return out;
  }

  function pillGroup(list, map, minMsg, onChange) {
    const box = h('div', { class: 'pills', role: 'group' });
    list.forEach((it) => {
      const b = h('button', {
        type: 'button', class: 'pill', 'aria-pressed': on(map, it.id) ? 'true' : 'false',
        onclick: () => {
          if (on(map, it.id) && list.filter((x) => on(map, x.id)).length === 1) { ui.toast(minMsg); LG.buzz(25); return; }
          map[it.id] = !on(map, it.id);
          store.save();
          b.setAttribute('aria-pressed', on(map, it.id) ? 'true' : 'false');
          LG.buzz(8);
          onChange();
        }
      }, LG.iconImg(it.icon), it.name);
      box.appendChild(b);
    });
    return h('div', { class: 'glass' }, box);
  }

  function renderMeta() {
    $('#pic-chip').textContent = pool().length + ' OPDRACHTEN';
  }

  function renderSetup() {
    if (!cfg) loadCfg();
    ui.fillStrip('pic');
    renderMeta();
    const box = $('#pic-opts');
    box.textContent = '';
    box.appendChild(h('p', { class: 'how glass-lite' },
      h('b', {}, 'HOE WERKT HET? '),
      'Eén speler ziet stiekem een opdracht en tekent of beeldt die uit. De rest roept wat het is. Wie het raadt en wie tekent of uitbeeldt, krijgen allebei een punt.'));

    box.appendChild(h('p', { class: 'sec' }, 'MODUS'));
    const modeNote = h('p', { class: 'sheet-text spec-note' });
    const modes = h('div', { class: 'pills spec-pills', role: 'radiogroup', 'aria-label': 'Modus' });
    const paintModes = () => {
      Array.prototype.forEach.call(modes.children, (b) => b.setAttribute('aria-pressed', b.getAttribute('data-id') === cfg.mode ? 'true' : 'false'));
      modeNote.textContent = MODES.filter((m) => m.id === cfg.mode)[0].note;
    };
    MODES.forEach((m) => {
      const b = h('button', {
        type: 'button', class: 'pill' + (m.id === 'mix' ? ' solo' : ''), role: 'radio', 'data-id': m.id,
        onclick: () => { cfg.mode = m.id; store.save(); paintModes(); LG.buzz(8); }
      }, LG.iconImg(m.icon), m.label);
      modes.appendChild(b);
    });
    paintModes();
    box.appendChild(h('div', { class: 'glass' }, modes, modeNote));

    box.appendChild(h('p', { class: 'sec' }, 'TIJD'));
    const secsRow = ui.numStepper({
      label: 'SECONDEN', icon: 'beurten', rgb: '255,173,107', minus: 'Minder tijd', plus: 'Meer tijd',
      obj: cfg, key: 'secs', min: 30, max: 180, step: 15
    }).el;
    secsRow.hidden = !cfg.timer;
    box.appendChild(ui.switchRow({
      label: 'TIMER', icon: 'beurten', rgb: '255,173,107',
      get: () => cfg.timer, set: (v) => { cfg.timer = v; store.save(); secsRow.hidden = !v; }
    }).el);
    box.appendChild(secsRow);
    box.appendChild(ui.numStepper({
      label: 'BEURTEN PER SPELER', icon: 'rondes', rgb: '108,184,255', minus: 'Minder beurten', plus: 'Meer beurten',
      obj: cfg, key: 'turns', min: 1, max: 5
    }).el);

    box.appendChild(h('p', { class: 'sec' }, 'SOORT OPDRACHTEN'));
    box.appendChild(pillGroup(DATA.types, cfg.types, 'Minstens 1 soort', renderMeta));
    box.appendChild(h('p', { class: 'sec' }, "THEMA'S"));
    box.appendChild(pillGroup(DATA.themes, cfg.themes, 'Minstens 1 thema', renderMeta));
  }

  /* ----- game flow ----- */
  function startGame() {
    const roster = store.active();
    if (roster.length < MIN_PLAYERS || roster.length > MAX_PLAYERS) {
      ui.toast('Teken & Beeld uit is voor ' + MIN_PLAYERS + '–' + MAX_PLAYERS + ' spelers');
      LG.buzz(25);
      return;
    }
    if (!cfg) loadCfg();
    const players = LG.shuffle(roster.map((p) => ({ pid: p.id, name: p.name, color: store.color(p.id), pts: 0 })));
    const order = [];
    for (let r = 0; r < cfg.turns; r++) players.forEach((p) => order.push(p));
    game = { players: players, order: order, turn: 0, turnNow: null, left: 0, busy: false };
    LG.buzz(20);
    nextTurn();
  }

  function modeFor(i) {
    if (cfg.mode === 'mix') return i % 2 === 0 ? 'draw' : 'act';
    return cfg.mode;
  }

  function nextTurn() {
    const g = game;
    if (g.turn >= g.order.length) { endGame(); return; }
    const items = pool();
    const picked = store.draw('pictionary', items, (it) => it.theme.id + ':' + it.word);
    if (picked.recycled) ui.toast('Alle opdrachten gehad, opnieuw geschud');
    const it = picked.item;
    g.turnNow = {
      p: g.order[g.turn], word: it.word, typeName: it.type.name, themeName: it.theme.name, mode: modeFor(g.turn)
    };
    flow.start([g.turnNow.p]);
    $('#pic-pcount').textContent = 'BEURT ' + (g.turn + 1) + ' / ' + g.order.length;
  }

  /* ----- play ----- */
  function startPlay() {
    const g = game, t = g.turnNow;
    g.busy = false;
    $('#pic-turn').textContent = 'BEURT ' + (g.turn + 1) + '/' + g.order.length;
    $('#pic-mode').textContent = t.mode === 'draw' ? 'TEKENEN' : 'UITBEELDEN';
    $('#pic-verb').textContent = t.mode === 'draw' ? 'TEKENT' : 'BEELDT UIT';
    $('#pic-name').textContent = t.p.name;
    $('#pic-name').style.color = t.p.color;
    const board = $('#pic-board');
    board.classList.toggle('acting', t.mode === 'act');
    $('#pic-up').hidden = true;
    $('#pic-peekword').textContent = 'SPIEK';
    $('#pic-skip').innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>NIET GERADEN';
    ui.show('pic-play');
    $('#pic-tools').hidden = t.mode !== 'draw';
    pad.reset();
    // The screen springs in with a transform; measure again once it has settled.
    requestAnimationFrame(() => pad.resize());
    LG.later(() => pad.resize(), 650);
    startTimer();
  }

  function startTimer() {
    stopTimer();
    const g = game;
    const box = $('#pic-timer');
    box.classList.toggle('off', !cfg.timer);
    box.classList.remove('low');
    if (!cfg.timer) { $('#pic-secs').textContent = '∞'; $('#pic-arc').style.strokeDashoffset = '0'; return; }
    g.left = cfg.secs;
    const total = cfg.secs;
    const C = 2 * Math.PI * 52;
    const paint = () => {
      $('#pic-secs').textContent = String(g.left);
      $('#pic-arc').style.strokeDasharray = C.toFixed(1);
      $('#pic-arc').style.strokeDashoffset = (C * (1 - g.left / total)).toFixed(1);
      box.classList.toggle('low', g.left <= 10);
    };
    paint();
    const step = () => {
      if (game !== g || ui.current() !== 'pic-play') return;
      g.left--;
      paint();
      if (g.left <= 5 && g.left > 0) LG.buzz(6);
      if (g.left <= 0) { timeUp(); return; }
      tick = LG.later(step, 1000);
    };
    tick = LG.later(step, 1000);
  }

  function stopTimer() { LG.cancel(tick); tick = null; }

  function timeUp() {
    stopTimer();
    LG.buzz(40);
    $('#pic-upword').textContent = game.turnNow.word;
    $('#pic-up').hidden = false;
    LG.restart($('#pic-up'), 'pop');
    $('#pic-skip').innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>VOLGENDE';
  }

  function guessed() {
    if (!game || ui.current() !== 'pic-play') return;
    stopTimer();
    const g = game, t = g.turnNow;
    $('#pic-wword').textContent = t.word.toUpperCase();
    const list = $('#pic-wlist');
    list.textContent = '';
    g.players.filter((p) => p !== t.p).forEach((p, i) => {
      list.appendChild(h('button', {
        type: 'button', class: 'vbtn glass', style: '--i:' + i,
        onclick: () => award(p)
      }, h('span', { class: 'pav', style: '--pc:' + p.color }, LG.initial(p.name)), p.name));
    });
    ui.show('pic-who');
  }

  function award(guesser) {
    const g = game;
    if (!g || g.busy) return;
    g.busy = true;
    const perf = g.turnNow.p;
    perf.pts++;
    guesser.pts++;
    store.addPoints(perf.pid, 1);
    store.addPoints(guesser.pid, 1);
    ui.confetti();
    ui.toast(guesser.name + ' en ' + perf.name + ' scoren!');
    LG.buzz(20);
    LG.later(() => { if (game === g) { g.turn++; nextTurn(); } }, 700);
  }

  function skip() {
    if (!game || ui.current() !== 'pic-play') return;
    stopTimer();
    const g = game;
    if ($('#pic-up').hidden) { ui.toast('Het was: ' + g.turnNow.word); }
    g.turn++;
    nextTurn();
  }

  /* ----- drawing board ----- */
  const COLORS = [
    ['#1d1d24', 'Zwart'], ['#6b6f7a', 'Grijs'], ['#ffffff', 'Wit'], ['#8a5a3b', 'Bruin'], ['#f2c6a0', 'Huidskleur'],
    ['#e63946', 'Rood'], ['#ff7b2e', 'Oranje'], ['#ffc93c', 'Geel'], ['#8bd346', 'Lichtgroen'], ['#2a9d5c', 'Groen'],
    ['#2ec4b6', 'Turkoois'], ['#4cc9f0', 'Lichtblauw'], ['#2f5fd0', 'Blauw'], ['#7b4fd6', 'Paars'], ['#f06bb5', 'Roze']
  ];
  const SIZES = [['Fijn', 0.005], ['Normaal', 0.011], ['Dik', 0.022], ['Extra dik', 0.042]];
  let pad = null;

  function syncTools() {
    if (!pad) return;
    $$('#pic-tools [data-tool]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tool === pad.tool)));
    $$('#pic-sizes .pt-btn').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.size) === pad.size)));
    $$('#pic-colors .pt-sw').forEach((b) => b.setAttribute('aria-checked', String(pad.tool === 'pen' && b.dataset.color === pad.color)));
    const custom = $('#pic-custom');
    const isCustom = pad.tool === 'pen' && !COLORS.some((c) => c[0] === pad.color);
    custom.parentNode.setAttribute('aria-checked', String(isCustom));
    if (isCustom) custom.parentNode.style.setProperty('--sw', pad.color);
    $('#pic-tools').style.setProperty('--ink-now', pad.tool === 'eraser' ? '#9aa0ad' : pad.color);
    $('#pic-undo').disabled = !pad.canUndo();
    $('#pic-redo').disabled = !pad.canRedo();
    $('#pic-clear').disabled = pad.isEmpty();
  }

  function bindCanvas() {
    pad = LG.createSketch($('#pic-board'), $('#pic-canvas'), syncTools);
    const sizes = $('#pic-sizes');
    SIZES.forEach((s) => {
      sizes.appendChild(h('button', {
        type: 'button', class: 'pt-btn', role: 'radio', 'aria-label': s[0], 'data-size': String(s[1]),
        style: '--d:' + Math.round(4 + s[1] * 520) + 'px',
        onclick: () => { pad.setSize(s[1]); if (pad.tool !== 'eraser') pad.setTool('pen'); LG.buzz(6); syncTools(); }
      }, h('i', { class: 'pt-dot' })));
    });
    const colors = $('#pic-colors');
    COLORS.forEach((c) => {
      colors.appendChild(h('button', {
        type: 'button', class: 'pt-sw', role: 'radio', 'aria-label': c[1], 'data-color': c[0], style: '--sw:' + c[0],
        onclick: () => { pad.setColor(c[0]); LG.buzz(6); syncTools(); }
      }));
    });
    // Any other colour: the system colour picker behind a rainbow swatch.
    const input = h('input', { type: 'color', id: 'pic-custom', value: '#ff3d7f', 'aria-label': 'Eigen kleur kiezen' });
    input.addEventListener('input', () => { pad.setColor(input.value); syncTools(); });
    input.addEventListener('click', () => { pad.setColor(input.value); syncTools(); });
    colors.appendChild(h('label', { class: 'pt-sw pt-custom', role: 'radio', title: 'Alle kleuren' }, input));

    $$('#pic-tools [data-tool]').forEach((b) => b.addEventListener('click', () => { pad.setTool(b.dataset.tool); LG.buzz(6); syncTools(); }));
    $('#pic-undo').addEventListener('click', () => { pad.undo(); LG.buzz(8); });
    $('#pic-redo').addEventListener('click', () => { pad.redo(); LG.buzz(8); });
    $('#pic-clear').addEventListener('click', () => { pad.clear(); LG.buzz(12); ui.toast('Gewist. Tik op ongedaan maken om terug te halen.'); });
    syncTools();
  }

  /* ----- end ----- */
  function endGame() {
    const g = game;
    const rows = g.players.slice().sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name));
    const top = rows[0];
    const tie = rows.length > 1 && rows[1].pts === top.pts;
    $('#pic-etitle').textContent = top.pts === 0 ? 'NIEMAND SCOORDE' : tie ? 'GELIJKSPEL!' : top.name.toUpperCase() + ' WINT!';
    $('#pic-esub').textContent = g.order.length + ' BEURTEN GESPEELD';
    if (top.pts > 0) rows.filter((r) => r.pts === top.pts).forEach((r) => store.addWin(r.pid));
    const list = $('#pic-elist');
    list.textContent = '';
    rows.forEach((r, i) => {
      list.appendChild(h('li', {}, h('div', { class: 'prow glass-lite' + (i === 0 && r.pts > 0 ? ' win' : ''), style: '--i:' + i },
        h('span', { class: 'n rank r' + (i < 3 ? i + 1 : 0) }, i + 1),
        h('span', { class: 'pav', style: '--pc:' + r.color }, LG.initial(r.name)),
        h('span', { class: 'nm' }, r.name),
        h('b', { class: 'pts' }, r.pts))));
    });
    ui.show('pic-end');
    if (top.pts > 0) ui.confetti();
    LG.buzz(30);
  }

  function cleanup() {
    stopTimer();
    flow.cancel();
    game = null;
  }

  function mount() {
    ui.mount(HTML);
    flow.mount();
    bindCanvas();
    const stop = () => ui.confirm({ title: 'STOPPEN?', yes: 'STOP SPEL', onYes: () => LG.home() });
    $('#pic-start').addEventListener('click', startGame);
    $('#pic-stop').addEventListener('click', stop);
    $('#pic-got').addEventListener('click', guessed);
    $('#pic-skip').addEventListener('click', skip);
    $('#pic-wback').addEventListener('click', () => { if (game) { ui.show('pic-play', { back: true }); if (cfg.timer && game.left > 0) startTimerResume(); } });
    // Peek: hold to see the prompt again (performer only).
    const peek = $('#pic-peek');
    const show = (e) => { if (e) e.preventDefault(); if (game) $('#pic-peekword').textContent = game.turnNow.word.toUpperCase(); };
    const hide = () => { $('#pic-peekword').textContent = 'SPIEK'; };
    peek.addEventListener('pointerdown', show);
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((ev) => peek.addEventListener(ev, hide));
    peek.addEventListener('contextmenu', (e) => e.preventDefault());
    $('#pic-again').addEventListener('click', () => { cleanup(); ui.show('pic-setup'); });
    $('#pic-ehome').addEventListener('click', () => LG.home());
    document.addEventListener('screenshow', (e) => { if (e.detail === 'pic-setup') renderSetup(); });
  }

  // Back from "who guessed": the clock runs on from where it stopped.
  function startTimerResume() {
    const g = game;
    const C = 2 * Math.PI * 52;
    const step = () => {
      if (game !== g || ui.current() !== 'pic-play') return;
      g.left--;
      $('#pic-secs').textContent = String(g.left);
      $('#pic-arc').style.strokeDashoffset = (C * (1 - g.left / cfg.secs)).toFixed(1);
      $('#pic-timer').classList.toggle('low', g.left <= 10);
      if (g.left <= 0) { timeUp(); return; }
      tick = LG.later(step, 1000);
    };
    stopTimer();
    tick = LG.later(step, 1000);
  }

  LG.registerGame({
    id: 'pictionary', title: 'TEKEN & BEELD UIT', tag: 'Teken of beeld uit, de rest raadt',
    icon: 'pen', rgb: '180,156,255', min: MIN_PLAYERS, max: MAX_PLAYERS,
    mount: mount,
    open() { cleanup(); loadCfg(); ui.show('pic-setup'); },
    reset: cleanup
  });
})();
