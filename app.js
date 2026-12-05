/* Dotwise — UEB braille reference & trainer
 * Vanilla JS, no build step. Built by Minescout Studio.
 */
(function () {
  'use strict';

  const UEB = window.UEB;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const STORAGE_KEY = 'dotwise-ueb-v1';
  const VIEWS = ['practice', 'chart', 'learn'];
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

  const DEFAULT_SETTINGS = {
    grade: 1,
    categories: { letters: true, numbers: false, punctuation: false, symbols: false, contractions: false },
    mode: 'read',
    speed: 700,
    length: 3,
    sound: false,
    letters: LETTERS.slice(),
    numbers: NUMBERS.slice()
  };
  const DEFAULT_STATS = { score: 0, streak: 0, best: 0, answered: 0 };

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  function sanitizeSelection(value, allowed) {
    if (!Array.isArray(value)) return allowed.slice();
    const out = [];
    value.forEach((v) => { if (allowed.indexOf(v) !== -1 && out.indexOf(v) === -1) out.push(v); });
    out.sort((a, b) => allowed.indexOf(a) - allowed.indexOf(b));
    return out;
  }

  /* ------------------------------------------------------------ state */
  let settings = loadSettings();
  let stats = loadStats();
  let currentView = 'practice';
  let currentPrompt = null;
  let answered = false;
  let buildDots = new Set();
  let audioCtx = null;
  let lastFocused = null;

  const letterDots = {};
  UEB.letters.forEach((it) => { letterDots[it.label] = it.cells[0]; });

  /* ------------------------------------------------------------ storage */
  function loadSettings() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { /* ignore */ }
    const raw = saved.settings || {};
    const merged = Object.assign({}, DEFAULT_SETTINGS, raw);
    merged.categories = Object.assign({}, DEFAULT_SETTINGS.categories, raw.categories || {});
    merged.grade = Number(merged.grade) === 2 ? 2 : 1;
    merged.mode = merged.mode === 'build' ? 'build' : 'read';
    merged.speed = clamp(Number(merged.speed) || DEFAULT_SETTINGS.speed, 150, 2000);
    merged.length = clamp(Number(merged.length) || DEFAULT_SETTINGS.length, 1, 6);
    merged.sound = !!merged.sound;
    merged.letters = sanitizeSelection(raw.letters, LETTERS);
    merged.numbers = sanitizeSelection(raw.numbers, NUMBERS);
    if (merged.grade === 1) merged.categories.contractions = false;
    if (!Object.keys(merged.categories).some((k) => merged.categories[k])) merged.categories.letters = true;
    return merged;
  }

  function loadStats() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { /* ignore */ }
    const raw = saved.stats || {};
    return {
      score: Math.max(0, Number(raw.score) || 0),
      streak: Math.max(0, Number(raw.streak) || 0),
      best: Math.max(0, Number(raw.best) || 0),
      answered: Math.max(0, Number(raw.answered) || 0)
    };
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: settings, stats: stats }));
    } catch (e) { /* storage may be unavailable */ }
  }

  /* ------------------------------------------------------------ helpers */
  function signature(cells) {
    return cells.map((c) => c.slice().sort((a, b) => a - b).join(',')).join('|');
  }

  function norm(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[\u2018\u2019\u201b]/g, "'")
      .replace(/[\u201c\u201d\u201f]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const normLoose = (s) => norm(s).replace(/\s+/g, '');

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function parseCells(str) {
    return String(str).split('|').map((cell) => {
      const t = cell.trim();
      if (!t) return [];
      return t.split('-').map(Number).filter((n) => n >= 1 && n <= 6);
    });
  }

  /* ------------------------------------------------------------ braille svg */
  const NS = 'http://www.w3.org/2000/svg';
  const DOT_POS = { 1: [19, 23], 2: [19, 48], 3: [19, 73], 4: [45, 23], 5: [45, 48], 6: [45, 73] };

  function cellSVG(dots, opts) {
    opts = opts || {};
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 64 96');
    svg.setAttribute('class', 'braille-cell' + (opts.plate ? ' has-plate' : ''));
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', dots && dots.length ? 'braille cell, dots ' + dots.join('-') : 'blank braille cell');

    if (opts.plate) {
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', '0.5');
      rect.setAttribute('y', '0.5');
      rect.setAttribute('width', '63');
      rect.setAttribute('height', '95');
      rect.setAttribute('rx', '12');
      rect.setAttribute('class', 'cell-plate');
      svg.appendChild(rect);
    }

    const on = new Set(dots || []);
    for (let n = 1; n <= 6; n++) {
      const pos = DOT_POS[n];
      const isOn = on.has(n);
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', pos[0]);
      c.setAttribute('cy', pos[1]);
      c.setAttribute('r', isOn ? '7.4' : '6.2');
      c.setAttribute('class', isOn ? 'dot dot-on' : 'dot dot-off');
      if (isOn) c.setAttribute('filter', 'url(#dotShadow)');
      svg.appendChild(c);
      if (isOn) {
        const hi = document.createElementNS(NS, 'circle');
        hi.setAttribute('cx', pos[0] - 2.2);
        hi.setAttribute('cy', pos[1] - 2.4);
        hi.setAttribute('r', '2.1');
        hi.setAttribute('class', 'dot-hi');
        svg.appendChild(hi);
      }
    }
    return svg;
  }

  /* ------------------------------------------------------------ filtering */
  function enabledGroups() {
    return UEB.groups.filter((g) => g.grade <= settings.grade && settings.categories[g.category]);
  }

  function isSelected(it, g) {
    if (g.category === 'letters') return settings.letters.indexOf(it.label) !== -1;
    if (g.category === 'numbers') return settings.numbers.indexOf(it.label) !== -1;
    return true;
  }

  function activeGroups() {
    return enabledGroups()
      .map((g) => Object.assign({}, g, { items: g.items.filter((it) => isSelected(it, g)) }))
      .filter((g) => g.items.length);
  }

  function enabledEntries() {
    const out = [];
    activeGroups().forEach((g) => {
      g.items.forEach((it) => out.push(Object.assign({}, it, {
        group: g, category: g.category, groupTitle: g.title, grade: g.grade
      })));
    });
    return out;
  }

  /* ------------------------------------------------------------ settings UI */
  function applySettingsUI() {
    const gs = $('#grade-switch');
    if (gs) gs.dataset.active = String(settings.grade);
    $$('.seg-btn[data-grade]').forEach((b) => {
      const on = Number(b.dataset.grade) === settings.grade;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    const gradeNote = $('#grade-note');
    if (gradeNote) gradeNote.textContent = settings.grade === 2 ? 'Contracted' : 'Uncontracted';

    $$('.toggle[data-cat]').forEach((b) => {
      const cat = b.dataset.cat;
      const on = !!settings.categories[cat];
      const locked = b.dataset.gradeOnly && settings.grade < Number(b.dataset.gradeOnly);
      b.classList.toggle('is-on', on && !locked);
      b.classList.toggle('is-disabled', !!locked);
      b.setAttribute('aria-pressed', on && !locked ? 'true' : 'false');
      b.setAttribute('aria-disabled', locked ? 'true' : 'false');
    });
    const cNote = $('#contraction-note');
    if (cNote) cNote.textContent = settings.grade === 2
      ? 'Contractions are available in Grade 2.'
      : 'Contractions are part of Grade 2.';

    const ms = $('#mode-switch');
    if (ms) ms.dataset.active = settings.mode === 'build' ? '2' : '1';
    $$('.seg-btn[data-mode]').forEach((b) => {
      const on = b.dataset.mode === settings.mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    const speed = $('#speed');
    if (speed) {
      speed.value = String(settings.speed);
      $('#speed-value').textContent = settings.speed + ' ms';
      updateRangeFill(speed);
    }
    const len = $('#length');
    if (len) {
      len.value = String(settings.length);
      $('#length-value').textContent = String(settings.length);
      updateRangeFill(len);
    }

    const sound = $('#sound-toggle');
    if (sound) {
      sound.classList.toggle('is-on', settings.sound);
      sound.setAttribute('aria-pressed', settings.sound ? 'true' : 'false');
    }

    const title = $('#practice-title');
    const sub = $('#practice-sub');
    const tip = $('#practice-tip');
    if (title && sub) {
      if (settings.mode === 'build') {
        title.textContent = 'Build the cell';
        sub.textContent = 'A print sign appears. Tap the dots to build its braille cell.';
        if (tip) tip.innerHTML = 'Tap the six dots to build the cell, then press <b>Check</b>.';
      } else {
        title.textContent = 'Read the braille';
        sub.textContent = 'Cells appear one at a time. Type what you read.';
        if (tip) tip.innerHTML = '<span class="kbd">Enter</span> checks your answer, then moves to the next sign.';
      }
    }
    renderDrillSet();
  }

  function updateRangeFill(input) {
    const min = Number(input.min);
    const max = Number(input.max);
    const val = Number(input.value);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--fill', pct + '%');
  }

  function renderDrillSet() {
    const panel = $('#drill-panel');
    if (!panel) return;
    const showLetters = !!settings.categories.letters;
    const showNumbers = !!settings.categories.numbers;
    panel.hidden = !showLetters && !showNumbers;

    const lp = $('#letter-picker');
    if (lp) lp.hidden = !showLetters;
    const np = $('#number-picker');
    if (np) np.hidden = !showNumbers;

    const note = $('#drill-note');
    if (note) {
      const parts = [];
      if (showLetters) parts.push(settings.letters.length + (settings.letters.length === 1 ? ' letter' : ' letters'));
      if (showNumbers) parts.push(settings.numbers.length + (settings.numbers.length === 1 ? ' number' : ' numbers'));
      note.textContent = parts.join(' \u00b7 ');
    }

    const lc = $('#letter-chips');
    if (lc) {
      if (!lc.children.length) LETTERS.forEach((ch) => lc.appendChild(letterChip(ch, false)));
      $$('.letter-chip[data-letter]', lc).forEach((b) => {
        const on = settings.letters.indexOf(b.dataset.letter) !== -1;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    const nc = $('#number-chips');
    if (nc) {
      if (!nc.children.length) NUMBERS.forEach((d) => nc.appendChild(letterChip(d, true)));
      $$('.letter-chip[data-number]', nc).forEach((b) => {
        const on = settings.numbers.indexOf(b.dataset.number) !== -1;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
  }

  function letterChip(value, isNumber) {
    const on = isNumber ? settings.numbers.indexOf(value) !== -1 : settings.letters.indexOf(value) !== -1;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'letter-chip' + (on ? ' is-on' : '');
    if (isNumber) b.dataset.number = value;
    else b.dataset.letter = value;
    b.textContent = value;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', (isNumber ? 'Number ' : 'Letter ') + value.toUpperCase());
    return b;
  }

  /* ------------------------------------------------------------ views */
  function setView(view) {
    if (!VIEWS.includes(view)) view = 'practice';
    currentView = view;
    $$('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view; });
    $$('.tab').forEach((t) => {
      const on = t.dataset.view === view;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (view === 'chart') renderChart();
    if (view === 'practice' && !currentPrompt) newPrompt();
    try { history.replaceState(null, '', '#' + view); } catch (e) { /* ignore */ }
    closeDrawer();
    if (window.scrollY > 0) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }
  }

  /* ------------------------------------------------------------ chart */
  function tileSub(it, g) {
    if (g.category === 'letters') return 'letter';
    if (g.category === 'numbers') return 'digit';
    if (g.category === 'contractions') return it.type || 'contraction';
    return it.name || g.title;
  }

  function renderChart() {
    const chart = $('#chart');
    if (!chart) return;
    chart.innerHTML = '';
    const groups = activeGroups();
    if (!groups.length) {
      const anyCategory = Object.keys(settings.categories).some((k) => settings.categories[k]);
      const empty = document.createElement('div');
      empty.className = 'chart-empty';
      empty.innerHTML = anyCategory
        ? '<strong>No signs selected</strong>Pick at least one letter or number in the Drill set.'
        : '<strong>Nothing selected</strong>Turn on a category in the settings panel to fill the chart.';
      chart.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    groups.forEach((g) => {
      const sec = document.createElement('section');
      sec.className = 'chart-group';

      const head = document.createElement('div');
      head.className = 'group-head';
      const h2 = document.createElement('h2');
      h2.textContent = g.title;
      const count = document.createElement('span');
      count.className = 'group-count';
      count.textContent = String(g.items.length);
      h2.appendChild(count);
      const p = document.createElement('p');
      p.textContent = g.blurb;
      head.append(h2, p);

      const grid = document.createElement('div');
      grid.className = 'tile-grid';

      g.items.forEach((it) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sign-tile';
        btn.setAttribute('aria-label', 'Inspect ' + it.label);

        const cells = document.createElement('span');
        cells.className = 'tile-cells';
        it.cells.forEach((d) => cells.appendChild(cellSVG(d)));

        const label = document.createElement('span');
        label.className = 'tile-label' + (it.label.length > 6 ? ' long' : '');
        label.textContent = it.label;

        const sub = document.createElement('span');
        sub.className = 'tile-sub';
        sub.textContent = tileSub(it, g);

        const dots = document.createElement('span');
        dots.className = 'tile-dots';
        dots.textContent = it.cells.map((c) => c.join('-')).join(' \u00b7 ');

        btn.append(cells, label, sub, dots);
        btn.addEventListener('click', () => openSignModal(it, g));
        grid.appendChild(btn);
      });

      sec.append(head, grid);
      frag.appendChild(sec);
    });
    chart.appendChild(frag);
  }

  /* ------------------------------------------------------------ modal */
  function openSignModal(it, g) {
    lastFocused = document.activeElement;
    const body = $('#modal-body');
    body.innerHTML = '';

    const hero = document.createElement('div');
    hero.className = 'modal-hero';
    it.cells.forEach((d) => hero.appendChild(cellSVG(d, { plate: true })));

    const title = document.createElement('h2');
    title.className = 'modal-title';
    title.id = 'modal-title';
    title.textContent = it.label;

    const kicker = document.createElement('p');
    kicker.className = 'modal-kicker';
    const dotText = it.cells.map((c) => c.join('-')).join(' \u00b7 ');
    const typeText = it.type || g.title;
    kicker.textContent = (it.name && it.name !== it.label ? it.name + ' \u00b7 ' : '') + typeText + ' \u00b7 dots ' + dotText;

    const desc = document.createElement('p');
    desc.className = 'modal-desc';
    desc.textContent = g.blurb;

    body.append(hero, title, kicker, desc);

    if (it.example && it.example !== it.label) {
      const ex = document.createElement('p');
      ex.className = 'modal-example';
      ex.innerHTML = 'Used in <b>' + escapeHtml(it.example) + '</b>.';
      body.appendChild(ex);
    }

    const actions = document.createElement('div');
    actions.className = 'modal-actions';

    const hear = document.createElement('button');
    hear.type = 'button';
    hear.className = 'ghost-btn';
    hear.textContent = 'Hear it';
    hear.addEventListener('click', () => speak(speakText(it)));

    const practice = document.createElement('button');
    practice.type = 'button';
    practice.className = 'primary-btn';
    practice.textContent = 'Practice this';
    practice.addEventListener('click', () => {
      closeModal();
      if (settings.mode !== 'read') { settings.mode = 'read'; applySettingsUI(); save(); }
      setView('practice');
      newPrompt(Object.assign({}, it, { group: g, category: g.category, groupTitle: g.title, grade: g.grade }));
    });

    actions.append(hear, practice);
    body.appendChild(actions);

    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    const close = $('.modal-close');
    if (close) close.focus();
  }

  function closeModal() {
    const modal = $('#modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function speakText(it) {
    if (it.category === 'punctuation' || it.category === 'symbols') return it.name || it.label;
    return it.label;
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ static braille */
  function renderStatic() {
    $$('[data-cells]').forEach((el) => {
      if (el.dataset.rendered) return;
      parseCells(el.dataset.cells).forEach((d) => el.appendChild(cellSVG(d)));
      el.dataset.rendered = '1';
    });
    $$('[data-series]').forEach((el) => {
      if (el.dataset.rendered) return;
      const parts = el.dataset.series.split('-');
      const letters = Object.keys(letterDots);
      const start = letters.indexOf(parts[0]);
      const end = letters.indexOf(parts[1]);
      if (start < 0 || end < 0) return;
      for (let i = start; i <= end; i++) {
        const item = document.createElement('span');
        item.className = 'series-item';
        item.appendChild(cellSVG(letterDots[letters[i]]));
        const lab = document.createElement('span');
        lab.className = 'series-letter';
        lab.textContent = letters[i];
        item.appendChild(lab);
        el.appendChild(item);
      }
      el.dataset.rendered = '1';
    });
  }

  /* ------------------------------------------------------------ prompt generation */
  function generatePrompt(forced) {
    const groups = activeGroups();
    const entries = enabledEntries();

    if (forced) {
      return {
        mode: 'read', cells: forced.cells, answer: forced.label, label: forced.label,
        name: forced.name, category: forced.category || 'letters',
        groupTitle: forced.groupTitle || 'Letters', type: forced.type, example: forced.example,
        item: forced
      };
    }

    if (!entries.length) {
      const anyCategory = Object.keys(settings.categories).some((k) => settings.categories[k]);
      return anyCategory ? { empty: true, reason: 'selection' } : null;
    }

    if (settings.mode === 'build') {
      const single = entries.filter((e) => e.cells.length === 1 && e.category !== 'numbers');
      if (!single.length) return { empty: true, reason: 'build' };
      const e = single[Math.floor(Math.random() * single.length)];
      return {
        mode: 'build', cells: e.cells, answer: e.label, label: e.label, name: e.name,
        category: e.category, groupTitle: e.groupTitle, type: e.type, example: e.example, item: e
      };
    }

    const lettersOn = !!settings.categories.letters;
    const activeCats = Object.keys(settings.categories).filter((k) => settings.categories[k]);
    const onlyLetters = activeCats.length === 1 && activeCats[0] === 'letters';
    if (lettersOn && settings.letters.length && settings.length > 1 && (onlyLetters || Math.random() < 0.45)) {
      const n = settings.length;
      const pool = settings.letters;
      const cells = [];
      let answer = '';
      for (let i = 0; i < n; i++) {
        const ch = pool[Math.floor(Math.random() * pool.length)];
        answer += ch;
        cells.push(letterDots[ch]);
      }
      return {
        mode: 'read', cells: cells, answer: answer, answers: [answer], label: answer,
        category: 'letters', groupTitle: 'Letters', isWord: true
      };
    }

    const group = groups[Math.floor(Math.random() * groups.length)];
    const item = group.items[Math.floor(Math.random() * group.items.length)];
    return {
      mode: 'read', cells: item.cells, answer: item.label, label: item.label, name: item.name,
      category: group.category, groupTitle: group.title, type: item.type, example: item.example,
      item: item, group: group
    };
  }

  /* ------------------------------------------------------------ rendering the prompt */
  function newPrompt(forced) {
    answered = false;
    buildDots = new Set();
    setAnsweredUI(false);
    currentPrompt = generatePrompt(forced);
    if (!currentPrompt || currentPrompt.empty) {
      renderEmpty(currentPrompt);
      return;
    }
    if (settings.mode === 'build') renderBuild(currentPrompt);
    else renderRead(currentPrompt);
  }

  function renderEmpty(p) {
    const stage = $('#braille-stage');
    stage.hidden = false;
    stage.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.innerHTML = p && p.reason === 'build'
      ? '<strong>Build mode uses single-cell signs</strong>Turn on Letters, Punctuation, Symbols or Contractions, or switch to Read mode.'
      : p && p.reason === 'selection'
        ? '<strong>No signs selected</strong>Pick at least one letter or number in the Drill set, or turn on another category.'
        : '<strong>Nothing selected</strong>Turn on a category in the settings panel to start practising.';
    stage.appendChild(div);
    $('#build-wrap').hidden = true;
    $('#answer-area').hidden = true;
    $('#build-tools').hidden = true;
    $('#prompt-category').textContent = '\u2014';
    $('#prompt-type').textContent = '';
    $('#prompt-count').textContent = '';
    setResult('', '');
  }

  function renderCells(p) {
    const stage = $('#braille-stage');
    stage.hidden = false;
    stage.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'cells-row';
    const delay = Math.max(60, settings.speed);
    p.cells.forEach((dots, i) => {
      const el = cellSVG(dots, { plate: true });
      el.classList.add('cell-in');
      el.style.animationDelay = (i * delay) + 'ms';
      row.appendChild(el);
    });
    stage.appendChild(row);
  }

  function renderRead(p) {
    $('#braille-stage').hidden = false;
    $('#build-wrap').hidden = true;
    $('#answer-area').hidden = false;
    $('#build-tools').hidden = true;
    renderCells(p);

    $('#prompt-category').textContent = p.isWord ? 'Letter word' : (p.type || p.groupTitle);
    $('#prompt-type').textContent = settings.grade === 2 ? 'Grade 2' : 'Grade 1';
    $('#prompt-count').textContent = p.cells.length + (p.cells.length === 1 ? ' cell' : ' cells');

    const input = $('#answer-input');
    input.value = '';
    input.readOnly = false;
    input.disabled = false;
    $('#check-btn').disabled = false;
    setResult('', '');

    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      input.focus({ preventScroll: true });
    }
  }

  function renderBuild(p) {
    $('#braille-stage').hidden = true;
    $('#answer-area').hidden = true;
    $('#build-wrap').hidden = false;
    $('#build-tools').hidden = false;

    $('#prompt-category').textContent = p.type || p.groupTitle;
    $('#prompt-type').textContent = settings.grade === 2 ? 'Grade 2' : 'Grade 1';
    $('#prompt-count').textContent = '1 cell';

    const target = $('#build-target');
    target.textContent = p.label;
    target.title = p.name || p.label;

    buildDots = new Set();
    renderBuildCell();
    setResult('', '');
  }

  function renderBuildCell() {
    const cell = $('#build-cell');
    cell.innerHTML = '';
    [1, 4, 2, 5, 3, 6].forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bdot' + (buildDots.has(n) ? ' on' : '');
      b.dataset.dot = String(n);
      b.textContent = String(n);
      b.setAttribute('aria-pressed', buildDots.has(n) ? 'true' : 'false');
      b.setAttribute('aria-label', 'Dot ' + n);
      b.addEventListener('click', () => {
        if (answered) return;
        if (buildDots.has(n)) buildDots.delete(n);
        else buildDots.add(n);
        b.classList.toggle('on', buildDots.has(n));
        b.setAttribute('aria-pressed', buildDots.has(n) ? 'true' : 'false');
        sfxTap();
      });
      cell.appendChild(b);
    });
  }

  /* ------------------------------------------------------------ checking */
  function displayAnswer(p) {
    if ((p.category === 'punctuation' || p.category === 'symbols') && p.name) {
      return p.label + '  (' + p.name + ')';
    }
    return p.label;
  }

  function acceptedSet(p) {
    const set = new Set();
    const sig = signature(p.cells);
    enabledEntries().forEach((e) => {
      if (signature(e.cells) !== sig) return;
      set.add(norm(e.label));
      (e.accept || []).forEach((a) => set.add(norm(a)));
      if (e.name) set.add(norm(e.name));
    });
    if (p.answers) p.answers.forEach((a) => set.add(norm(a)));
    set.add(norm(p.answer));
    if (p.name) set.add(norm(p.name));
    return set;
  }

  function matchesAnswer(raw, p) {
    const a = norm(raw);
    const b = normLoose(raw);
    let hit = false;
    acceptedSet(p).forEach((t) => {
      if (hit) return;
      if (a === t || b === normLoose(t)) hit = true;
    });
    return hit;
  }

  function checkAnswer() {
    if (!currentPrompt || currentPrompt.empty) return;
    if (answered) { newPrompt(); return; }
    if (settings.mode === 'build') checkBuild();
    else checkRead();
  }

  function checkRead() {
    const input = $('#answer-input');
    const raw = input.value.trim();
    if (!raw) {
      setResult('info', 'Type an answer first \u2014 or press Reveal to see it.');
      input.focus();
      return;
    }
    const ok = matchesAnswer(raw, currentPrompt);
    answered = true;
    input.readOnly = true;
    setAnsweredUI(true);
    if (ok) {
      recordResult(true);
      setResult('correct', 'Correct \u2014 <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>.');
      sfxCorrect();
    } else {
      recordResult(false);
      setResult('wrong', 'Not quite. It reads <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>.');
      sfxWrong();
    }
  }

  function checkBuild() {
    const target = new Set(currentPrompt.cells[0]);
    const ok = target.size === buildDots.size && Array.from(target).every((d) => buildDots.has(d));
    answered = true;
    setAnsweredUI(true);
    if (ok) {
      recordResult(true);
      setResult('correct', 'Correct \u2014 <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>.');
      sfxCorrect();
      flashBuild('correct');
    } else {
      recordResult(false);
      setResult('wrong', 'Not quite. Dots <b>' + currentPrompt.cells[0].join('-') + '</b> make <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>.');
      sfxWrong();
      flashBuild('wrong');
    }
  }

  function flashBuild(kind) {
    const cell = $('#build-cell');
    cell.classList.add(kind);
    setTimeout(() => cell.classList.remove(kind), 700);
  }

  function setAnsweredUI(isAnswered) {
    const check = $('#check-btn');
    const buildCheck = $('#build-check');
    if (check) check.textContent = isAnswered ? 'Next' : 'Check';
    if (buildCheck) buildCheck.textContent = isAnswered ? 'Next' : 'Check';
  }

  function reveal() {
    if (!currentPrompt || currentPrompt.empty) return;
    if (settings.mode === 'build') {
      buildDots = new Set(currentPrompt.cells[0]);
      renderBuildCell();
      answered = true;
      setAnsweredUI(true);
      setResult('info', 'Dots <b>' + currentPrompt.cells[0].join('-') + '</b> \u2014 <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>. Not counted.');
      return;
    }
    answered = true;
    const input = $('#answer-input');
    input.value = currentPrompt.label;
    input.readOnly = true;
    setAnsweredUI(true);
    setResult('info', 'The answer is <b>' + escapeHtml(displayAnswer(currentPrompt)) + '</b>. Not counted.');
    sfxTap();
  }

  /* ------------------------------------------------------------ results + stats */
  function recordResult(ok) {
    stats.answered += 1;
    if (ok) {
      stats.score += 1;
      stats.streak += 1;
      if (stats.streak > stats.best) stats.best = stats.streak;
    } else {
      stats.streak = 0;
    }
    updateStatsUI(true);
    save();
  }

  function updateStatsUI(bump) {
    const score = $('#stat-score');
    const streak = $('#stat-streak');
    const best = $('#stat-best');
    const acc = $('#stat-acc');
    if (!score) return;
    score.textContent = String(stats.score);
    streak.textContent = String(stats.streak);
    best.textContent = String(stats.best);
    acc.textContent = stats.answered ? Math.round((stats.score / stats.answered) * 100) + '%' : '\u2014';
    if (bump) {
      [score, streak, best, acc].forEach((el) => {
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      });
    }
  }

  function setResult(kind, html) {
    const el = $('#result');
    if (!el) return;
    if (!kind) {
      el.hidden = true;
      el.className = 'result';
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    el.className = 'result ' + kind;
    el.innerHTML = html;
  }

  /* ------------------------------------------------------------ sound */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { audioCtx = new AC(); } catch (e) { audioCtx = null; } }
    }
    return audioCtx;
  }

  function beep(freq, dur, type, vol, when) {
    if (!settings.sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function sfxCorrect() { beep(660, 0.1, 'sine', 0.05); beep(990, 0.16, 'sine', 0.05, 0.09); }
  function sfxWrong() { beep(200, 0.16, 'triangle', 0.05); beep(150, 0.2, 'triangle', 0.04, 0.1); }
  function sfxTap() { beep(520, 0.03, 'sine', 0.025); }

  /* ------------------------------------------------------------ drawer */
  function openDrawer() {
    $('#sidebar').classList.add('is-open');
    $('#drawer-backdrop').hidden = false;
    const t = $('#settings-toggle');
    if (t) t.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    const sb = $('#sidebar');
    if (sb) sb.classList.remove('is-open');
    const bd = $('#drawer-backdrop');
    if (bd) bd.hidden = true;
    const t = $('#settings-toggle');
    if (t) t.setAttribute('aria-expanded', 'false');
  }
  function toggleDrawer() {
    if ($('#sidebar').classList.contains('is-open')) closeDrawer();
    else openDrawer();
  }

  /* ------------------------------------------------------------ settings mutations */
  function setGrade(g) {
    settings.grade = g === 2 ? 2 : 1;
    if (settings.grade === 1) settings.categories.contractions = false;
    if (!Object.keys(settings.categories).some((k) => settings.categories[k])) settings.categories.letters = true;
    applySettingsUI();
    if (currentView === 'chart') renderChart();
    newPrompt();
    save();
  }

  function toggleCategory(cat) {
    const btn = $('.toggle[data-cat="' + cat + '"]');
    if (btn && btn.dataset.gradeOnly && settings.grade < Number(btn.dataset.gradeOnly)) return;
    const currentlyOn = !!settings.categories[cat];
    if (currentlyOn) {
      const onCount = Object.keys(settings.categories).filter((k) => settings.categories[k]).length;
      if (onCount <= 1) {
        flashToggle(cat);
        return;
      }
    }
    settings.categories[cat] = !currentlyOn;
    applySettingsUI();
    if (currentView === 'chart') renderChart();
    newPrompt();
    save();
  }

  function flashToggle(cat) {
    const btn = $('.toggle[data-cat="' + cat + '"]');
    if (!btn) return;
    btn.classList.add('nudge');
    setTimeout(() => btn.classList.remove('nudge'), 420);
  }

  function setMode(mode) {
    settings.mode = mode === 'build' ? 'build' : 'read';
    applySettingsUI();
    newPrompt();
    save();
  }

  function afterSelectionChange() {
    applySettingsUI();
    if (currentView === 'chart') renderChart();
    newPrompt();
    save();
  }

  function toggleLetter(ch) {
    const i = settings.letters.indexOf(ch);
    if (i === -1) settings.letters.push(ch);
    else settings.letters.splice(i, 1);
    settings.letters.sort();
    afterSelectionChange();
  }

  function toggleNumber(d) {
    const i = settings.numbers.indexOf(d);
    if (i === -1) settings.numbers.push(d);
    else settings.numbers.splice(i, 1);
    settings.numbers.sort((a, b) => NUMBERS.indexOf(a) - NUMBERS.indexOf(b));
    afterSelectionChange();
  }

  function setSelection(kind, all) {
    if (kind === 'letters') settings.letters = all ? LETTERS.slice() : [];
    else settings.numbers = all ? NUMBERS.slice() : [];
    afterSelectionChange();
  }

  /* ------------------------------------------------------------ events */
  function bindEvents() {
    $$('.tab').forEach((t) => t.addEventListener('click', () => setView(t.dataset.view)));

    const settingsToggle = $('#settings-toggle');
    if (settingsToggle) settingsToggle.addEventListener('click', toggleDrawer);
    const backdrop = $('#drawer-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    $$('.seg-btn[data-grade]').forEach((b) => b.addEventListener('click', () => setGrade(Number(b.dataset.grade))));
    $$('.seg-btn[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    $$('.toggle[data-cat]').forEach((b) => b.addEventListener('click', () => toggleCategory(b.dataset.cat)));

    const letterChips = $('#letter-chips');
    if (letterChips) letterChips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-letter]');
      if (b) toggleLetter(b.dataset.letter);
    });
    const numberChips = $('#number-chips');
    if (numberChips) numberChips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-number]');
      if (b) toggleNumber(b.dataset.number);
    });
    $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
      const parts = b.dataset.pick.split('-');
      setSelection(parts[0], parts[1] === 'all');
    }));

    const speed = $('#speed');
    if (speed) {
      speed.addEventListener('input', () => {
        settings.speed = clamp(Number(speed.value), 150, 2000);
        $('#speed-value').textContent = settings.speed + ' ms';
        updateRangeFill(speed);
      });
      speed.addEventListener('change', save);
    }

    const len = $('#length');
    if (len) {
      len.addEventListener('input', () => {
        settings.length = clamp(Number(len.value), 1, 6);
        $('#length-value').textContent = String(settings.length);
        updateRangeFill(len);
      });
      len.addEventListener('change', () => { save(); if (currentView === 'practice') newPrompt(); });
    }

    const sound = $('#sound-toggle');
    if (sound) sound.addEventListener('click', () => {
      settings.sound = !settings.sound;
      applySettingsUI();
      save();
      if (settings.sound) sfxTap();
    });

    const reset = $('#reset-stats');
    if (reset) reset.addEventListener('click', () => {
      stats = { score: 0, streak: 0, best: 0, answered: 0 };
      updateStatsUI(true);
      save();
      reset.textContent = 'Score reset';
      setTimeout(() => { reset.textContent = 'Reset score'; }, 1400);
    });

    const newBtn = $('#new-btn');
    if (newBtn) newBtn.addEventListener('click', () => newPrompt());

    const replayBtn = $('#replay-btn');
    if (replayBtn) replayBtn.addEventListener('click', () => {
      if (!currentPrompt || currentPrompt.empty) return;
      if (settings.mode === 'build') {
        if (!answered) { buildDots = new Set(); renderBuildCell(); }
      } else {
        renderCells(currentPrompt);
      }
    });

    const revealBtn = $('#reveal-btn');
    if (revealBtn) revealBtn.addEventListener('click', reveal);

    const checkBtn = $('#check-btn');
    if (checkBtn) checkBtn.addEventListener('click', checkAnswer);

    const buildCheck = $('#build-check');
    if (buildCheck) buildCheck.addEventListener('click', checkAnswer);

    const buildClear = $('#build-clear');
    if (buildClear) buildClear.addEventListener('click', () => {
      if (answered) return;
      buildDots = new Set();
      renderBuildCell();
    });

    const input = $('#answer-input');
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (answered) newPrompt();
          else checkRead();
        }
      });
    }

    $$('[data-close]').forEach((el) => el.addEventListener('click', closeModal));

    document.addEventListener('keydown', (e) => {
      const modal = $('#modal');
      if (modal && !modal.hidden) {
        if (e.key === 'Escape') { closeModal(); return; }
        if (e.key === 'Tab') {
          const focusables = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', modal)
            .filter((el) => !el.disabled && el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        return;
      }
      if (e.key === 'Escape') closeDrawer();
    });

    window.addEventListener('hashchange', () => {
      const v = (location.hash || '').replace('#', '');
      if (VIEWS.includes(v) && v !== currentView) setView(v);
    });
  }

  /* ------------------------------------------------------------ init */
  function init() {
    applySettingsUI();
    renderStatic();
    renderChart();
    updateStatsUI(false);
    bindEvents();
    const hash = (location.hash || '').replace('#', '');
    setView(VIEWS.includes(hash) ? hash : 'practice');
    if (!currentPrompt) newPrompt();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
