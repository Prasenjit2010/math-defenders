/* Math Defenders — main.js
   Screens, HUD, math bar, build/upgrade menus, Tower Almanac, Teacher view,
   session rating, sound and the main loop. Nothing is stored in the browser. Progress is
   saved only when a student joins a class code (see cloud.js), and only on the server. */
(function (MD) {
  'use strict';
  const T = MD.Towers, Q = MD.Questions, W = MD.Waves, B = MD.Board;
  const $ = id => document.getElementById(id);
  const JAM_MS = 1200;

  const RANKS = [
    { name: 'Rookie', min: 0, color: '#A8A29E', dark: '#57534E' },
    { name: 'Bronze', min: 1050, color: '#D97706', dark: '#92400E' },
    { name: 'Silver', min: 1150, color: '#CBD5E1', dark: '#64748B' },
    { name: 'Gold', min: 1300, color: '#FACC15', dark: '#A16207' },
    { name: 'Platinum', min: 1500, color: '#5EEAD4', dark: '#0F766E' },
    { name: 'Diamond', min: 1750, color: '#93C5FD', dark: '#1D4ED8' },
    { name: 'Legend', min: 2050, color: '#F87171', dark: '#991B1B' }
  ];
  const rankIndex = elo => { let i = 0; RANKS.forEach((r, k) => { if (elo >= r.min) i = k; }); return i; };

  /* All state lives here, in memory, for this tab only. */
  const S = {
    nick: '', band: 'k1', mapId: 'meadow', startWave: 1,
    game: null, session: new Q.Session(), paused: false, speed: 1, ended: false,
    ui: { hoverPad: -1, selectedPad: -1, rangeFor: null, castleHurt: 0, time: 0, showArrow: true },
    problem: null, shownAt: 0, pausedAt: 0, jamUntil: 0, locked: false, fast: 0,
    elo: 1000, milestoneShown: false, muted: false, teacherPaused: false,
    teacher: { pin: null, cloudCode: null, cloudPin: null, roster: [], classTopic: null, grade: null },   // memory only
    classTopic: null,   // { code, topic } the teacher saved for the class code typed on the start screen
    cloud: { player: null, code: '', base: null, games: 0, bestWave: 0, lastElo: 0, saving: false, dirty: false, warned: false },
    joining: false,
    scale: 1, hud: {}, icons: {}, errors: 0, alm: { chassis: 'dart', path: 'A', tier: 1, tab: 'towers' }
  };

  /* ================= Sound (synthesized, optional) ================= */
  const Sound = (() => {
    let ac = null; const last = {};
    const ctx = () => { if (!ac) { try { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } catch (e) { ac = null; } } return ac; };
    function tone(f, d, type, v, slide) {
      const a = ctx(); if (!a || S.muted) return;
      try {
        if (a.state === 'suspended') a.resume();
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
        o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
        g.gain.setValueAtTime(v || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* sound is optional */ }
    }
    const lim = (n, gap, fn) => { const now = Date.now(); if (last[n] && now - last[n] < gap) return; last[n] = now; fn(); };
    const map = {
      correct: () => { tone(660, 0.08, 'square', 0.045); setTimeout(() => tone(990, 0.12, 'square', 0.045), 70); },
      wrong: () => tone(150, 0.25, 'sawtooth', 0.05, 0.6),
      build: () => tone(220, 0.12, 'triangle', 0.09, 1.8),
      upgrade: () => [440, 660, 880].forEach((f, i) => setTimeout(() => tone(f, 0.09, 'square', 0.045), i * 60)),
      sell: () => tone(500, 0.12, 'triangle', 0.06, 0.6),
      click: () => tone(700, 0.03, 'square', 0.03),
      dart: () => lim('dart', 70, () => tone(900, 0.04, 'square', 0.012, 0.7)),
      cryo: () => lim('cryo', 160, () => tone(1400, 0.2, 'sine', 0.03, 0.5)),
      mortar: () => lim('mortar', 120, () => tone(130, 0.15, 'triangle', 0.07, 0.6)),
      boom: () => lim('boom', 110, () => tone(80, 0.28, 'sawtooth', 0.05, 0.4)),
      tesla: () => lim('tesla', 120, () => tone(1800, 0.08, 'sawtooth', 0.02, 0.4)),
      gravity: () => lim('grav', 200, () => tone(90, 0.3, 'sine', 0.06, 1.6)),
      saw: () => lim('saw', 120, () => tone(1200, 0.06, 'sawtooth', 0.015, 1.2)),
      glue: () => lim('glue', 150, () => tone(260, 0.1, 'triangle', 0.04, 0.5)),
      rail: () => lim('rail', 100, () => tone(2400, 0.12, 'sawtooth', 0.03, 0.2)),
      tornado: () => lim('torn', 200, () => tone(300, 0.25, 'triangle', 0.03, 1.4)),
      leak: () => tone(200, 0.3, 'square', 0.06, 0.5),
      wave: () => { tone(392, 0.12, 'square', 0.045); setTimeout(() => tone(523, 0.18, 'square', 0.045), 110); },
      boss: () => tone(110, 0.5, 'sawtooth', 0.07, 1.5),
      won: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'square', 0.05), i * 130)),
      lost: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.07), i * 200)),
      rank: () => [523, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.045), i * 90))
    };
    return { play: n => { if (map[n]) map[n](); }, unlock: () => { const a = ctx(); if (a && a.state === 'suspended') { try { a.resume(); } catch (e) { } } } };
  })();

  /* ================= Helpers ================= */
  function show(name) { ['start', 'game'].forEach(n => $('screen-' + n).classList.toggle('active', n === name)); }
  function anyModal() { return !!document.querySelector('.modal:not([hidden])'); }
  function openModal(id) { $(id).hidden = false; const m = $(id), f = m.querySelector('.btn-felt:not(:disabled)') || m.querySelector('button:not(:disabled)'); if (f) setTimeout(() => { try { f.focus(); } catch (e) { } }, 30); }
  function closeModal(id) { $(id).hidden = true; }
  let toastT = 0;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  function bump(id, cls) { const e = $(id); cls = cls || 'bump'; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }

  function renderSeg(el, opts, current, onPick) {
    el.innerHTML = '';
    opts.forEach(o => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'seg' + (o.id === current ? ' on' : '');
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(o.id === current));
      b.textContent = o.label;
      b.addEventListener('click', () => {
        [...el.children].forEach(c => { c.classList.remove('on'); c.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true'); onPick(o.id);
      });
      el.appendChild(b);
    });
  }

  function badgeSVG(idx) {
    const r = RANKS[idx]; let pips = '';
    for (let i = 0; i < idx; i++) {
      const row = i < 3 ? 0 : 1, col = i < 3 ? i : i - 3, n = idx <= 3 ? idx : (row ? idx - 3 : 3);
      const cx = 32 + (col - (n - 1) / 2) * 11, cy = 50 + row * 9;
      pips += '<rect x="' + (cx - 3.5) + '" y="' + (cy - 3.5) + '" width="7" height="7" transform="rotate(45 ' + cx + ' ' + cy + ')" fill="#fff" stroke="#1E293B" stroke-width="2"/>';
    }
    return '<svg viewBox="0 0 64 72" role="img" aria-label="' + r.name + ' rank"><path d="M32 4 7 13v19c0 17 10 29 25 36 15-7 25-19 25-36V13z" fill="' + r.dark + '" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/><path d="M32 10 13 17v15c0 13 8 23 19 29 11-6 19-16 19-29V17z" fill="' + r.color + '"/><path d="M32 17l3.6 7.4 8.1 1.1-5.9 5.6 1.5 8-7.3-3.9-7.3 3.9 1.5-8-5.9-5.6 8.1-1.1z" fill="#fff" stroke="#1E293B" stroke-width="2.4" stroke-linejoin="round"/>' + pips + '</svg>';
  }

  function icon(chassis, path, tier, size) {
    const key = chassis + (path || '') + (tier || 0) + ':' + size;
    if (!S.icons[key]) { const c = document.createElement('canvas'); c.width = size; c.height = size; T.drawIcon(c, chassis, path, tier); S.icons[key] = c; }
    const out = document.createElement('canvas'); out.width = size; out.height = size; out.getContext('2d').drawImage(S.icons[key], 0, 0);
    return out;
  }

  /* ================= Session rating ================= */
  function addElo(d, why) {
    const before = rankIndex(S.elo);
    S.elo = Math.max(0, Math.round(S.elo + d));
    const after = rankIndex(S.elo);
    if (after > before) { banner('Rank up: ' + RANKS[after].name + '!', 'good'); Sound.play('rank'); }
  }

  /* ================= Class saving (optional, see cloud.js) ================= */
  const C = MD.Cloud;
  const cloudOn = () => !!(C && C.enabled());
  function snapBase() {
    const ss = S.session, by = {};
    Object.keys(ss.byCat).forEach(k => { by[k] = { a: ss.byCat[k].a, c: ss.byCat[k].c }; });
    return { answered: ss.answered, correct: ss.correct, by };
  }
  /* Sends only what changed since the last save. Called after wave 1 and every 3 waves, at game end,
     on quit and when the tab closes, so 10,000 students make light, spread-out traffic. */
  function cloudSave(opts) {
    opts = opts || {};
    const cl = S.cloud;
    if (!cl.player || !cloudOn()) return;
    if (cl.saving && !opts.keepalive) { cl.dirty = true; return; }
    const ss = S.session, b = cl.base, topics = {};
    Object.keys(ss.byCat).forEach(k => {
      const st = ss.byCat[k], o = b.by[k] || { a: 0, c: 0 };
      if (st.a > o.a) topics[k] = { a: st.a - o.a, c: Math.max(0, st.c - o.c) };
    });
    if (S.game) cl.bestWave = Math.max(cl.bestWave, S.game.wavesCleared);
    const dAns = ss.answered - b.answered;
    if (!dAns && !cl.games && S.elo === cl.lastElo && cl.bestWave === cl.savedWave) return;
    const payload = {
      p_id: cl.player.id, p_code: cl.code, p_elo: S.elo, p_best_wave: cl.bestWave,
      p_answered: dAns, p_correct: Math.max(0, ss.correct - b.correct), p_best_streak: ss.bestStreak,
      p_games: cl.games, p_topics: topics,
      p_weak: ss.weakest(8).map(w => ({ t: w.text.replace(' = ?', ''), a: String(w.answer), c: w.c, n: w.a }))
    };
    cl.lastSaveAt = Date.now();
    const nextBase = snapBase(), games = cl.games, elo = S.elo, wave = cl.bestWave;
    const commit = () => { cl.base = nextBase; cl.games -= games; cl.lastElo = elo; cl.savedWave = wave; };
    if (opts.keepalive) { commit(); C.save(payload, true).catch(() => { }); return; }
    cl.saving = true;
    C.save(payload, false).then(ok => {
      if (ok === false) { cl.player = null; toast('Your teacher removed this nickname from the class. Progress is no longer saved.'); return; }
      commit(); cl.warned = false;
    }, () => {
      if (!cl.warned) { cl.warned = true; toast('Could not save just now. The game will try again.'); }
    }).then(() => { cl.saving = false; if (cl.dirty) { cl.dirty = false; cloudSave(); } });
  }
  /* Students show up with progress quickly: first save after 5 answers, then every 15 answers (at most every 40 s). */
  function saveSoon() {
    const cl = S.cloud;
    if (!cl.player || !cloudOn() || !cl.base) return;
    const unsaved = S.session.answered - cl.base.answered, first = cl.base.answered === 0 && !cl.savedOnce;
    if ((first && unsaved >= 5) || (unsaved >= 15 && Date.now() - (cl.lastSaveAt || 0) > 40000)) { cl.savedOnce = true; cloudSave(); }
  }
  function endGameForSave() {
    if (S.game && !S.gameCounted && (S.game.wavesCleared > 0 || S.session.answered > (S.cloud.base ? S.cloud.base.answered : 0))) { S.gameCounted = true; S.cloud.games++; }
    cloudSave();
  }

  /* ================= Anonymous play counters (see supabase/update-2026-12-stats.sql) ================= */
  /* Counts games, answers and waves for the public Impact page (stats.html). Sends no nickname, class
     code or anything about the player: only the grade and a random ticket made fresh for each game,
     kept in memory and never saved on the device. A game counts once it has its first answer or wave. */
  const trackOn = () => !!(C && C.trackable && C.trackable()) && !S.trackOff;
  function newTicket() {
    try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { }
    const b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function trackNewGame() {
    trackFlush(true);
    let t = null; try { t = newTicket(); } catch (e) { }
    S.track = t ? { t, grade: (Q.parseTopic(S.session.topic) || { band: S.band }).band, ans: 0, cor: 0, waves: 0, last: 0, sending: false } : null;
  }
  function trackCount(ans, ok, wave) {
    const k = S.track; if (!k) return;
    if (ans) { k.ans++; if (ok) k.cor++; }
    if (wave) k.waves++;
    trackFlush(false);
  }
  /* First report at the first answer, then about every 30 answers or 5 waves (at most every 45 s),
     plus game end, quit and leaving the page. */
  function trackFlush(force, keepalive) {
    const k = S.track;
    if (!k || !trackOn() || (!k.ans && !k.waves)) return;
    if (k.sending && !keepalive) return;
    if (!force && !keepalive && k.last && (Date.now() - k.last < 45000 || (k.ans < 30 && k.waves < 5))) return;
    const a = Math.min(k.ans, 60), c = Math.min(k.cor, a), w = Math.min(k.waves, 20);
    k.ans -= a; k.cor -= c; k.waves -= w; k.last = Date.now();
    const sent = C.track({ p_ticket: k.t, p_grade: k.grade, p_answers: a, p_correct: c, p_waves: w }, !!keepalive);
    if (keepalive) { sent.catch(() => { }); return; }
    k.sending = true;
    sent.catch(e => {
      if (e && e.server) S.trackOff = true;            // counters not set up on the server: stop trying
      else { k.ans += a; k.cor += c; k.waves += w; }   // network hiccup: send these with the next report
    }).then(() => { k.sending = false; });
  }

  /* ================= Start screen ================= */
  function setupStart() {
    renderBand();
    const picks = $('map-picks'); picks.innerHTML = '';
    B.MAPS.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'map-pick' + (m.id === S.mapId ? ' on' : ''); b.setAttribute('role', 'radio');
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; B.drawMapPreview(cv, m);
      b.appendChild(cv); b.insertAdjacentHTML('beforeend', '<span>' + m.name + '</span>');
      b.title = m.tag;
      b.addEventListener('click', () => { S.mapId = m.id; [...picks.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); });
      picks.appendChild(b);
    });
    const msNote = w => { const m = W.MILESTONES.find(x => x.wave === w); $('ms-note').textContent = w === 1 ? 'The full campaign from the first wave.' : 'Practice mode: starts at wave ' + w + ' (' + W.eraFor(w).name + ') with ' + fmt(m.energy) + ' energy.'; };
    renderSeg($('ms-seg'), W.MILESTONES.map(m => ({ id: m.wave, label: m.label })), S.startWave, v => { S.startWave = v; msNote(v); });
    msNote(S.startWave);
    drawStartArt();
  }

  /* Grade buttons + "What to practice" menu (start screen and teacher screen share this). */
  function fillTopicSelect(sel, band, current) {
    sel.innerHTML = '';
    Q.topicOptions(band).forEach(g => {
      const og = document.createElement('optgroup'); og.label = g.group;
      g.items.forEach(it => og.appendChild(new Option(it.label, it.value)));
      sel.appendChild(og);
    });
    const p = Q.parseTopic(current);
    if (p && p.band === band) {
      if (![...sel.options].some(o => o.value === current)) sel.insertBefore(new Option(Q.topicLabel(current), current), sel.firstChild);
      sel.value = current;
    } else sel.value = Q.soFarTopic(band);
  }
  function renderBand() {
    const p = Q.parseTopic(S.session.topic); if (p) S.band = p.band;
    renderSeg($('band-seg'), Q.BANDS.map(b => ({ id: b.id, label: b.short })), S.band, v => {
      S.band = v; S.session.topic = Q.soFarTopic(v); fillTopicSelect($('topic-sel'), v, S.session.topic);
    });
    fillTopicSelect($('topic-sel'), S.band, S.session.topic);
    showClassTopicNote();
  }
  /* When a class code is typed (or comes in a link), show the math the teacher picked for that class. */
  function showClassTopicNote() {
    const ct = S.classTopic, code = cloudOn() ? C.cleanCode($('class-code').value) : '';
    const on = !!(ct && ct.topic && ct.code === code), was = $('topic-sel').disabled;
    $('band-note').hidden = !on;
    if (on) {
      $('band-note').textContent = 'Your teacher picked the math for class ' + code + ': ' + Q.topicLabel(ct.topic) + '.';
      if (S.session.topic !== ct.topic || !was) { S.session.topic = ct.topic; S.band = Q.parseTopic(ct.topic).band; renderSeg($('band-seg'), Q.BANDS.map(b => ({ id: b.id, label: b.short })), S.band, () => { }); fillTopicSelect($('topic-sel'), S.band, ct.topic); }
    } else if (was) { $('topic-sel').disabled = false; renderBand(); return; }
    $('topic-sel').disabled = on;
    [...$('band-seg').children].forEach(b => { b.disabled = on; });
  }
  let topicLookup = 0;
  function lookUpClassTopic() {
    if (!cloudOn()) return;
    const code = C.cleanCode($('class-code').value), mine = ++topicLookup;
    if (!C.validCode(code)) { showClassTopicNote(); return; }
    if (S.classTopic && S.classTopic.code === code) { showClassTopicNote(); return; }
    C.classTopic(code).then(t => { if (mine !== topicLookup) return; S.classTopic = { code, topic: Q.validTopic(t) ? t : null }; showClassTopicNote(); }, () => { });
  }

  function drawStartArt() {
    const c = $('start-art'), ctx = c.getContext('2d'), G = MD.gfx;
    ctx.clearRect(0, 0, c.width, c.height);
    // felt strip on a paper sheet
    ctx.save(); ctx.translate(20, 40);
    G.box(ctx, 0, 0, 600, 230, 14, '#8DBF6E', 4);
    ctx.lineCap = 'round';
    const path = [[-10, 170], [200, 170], [200, 80], [420, 80], [420, 160], [560, 160]];
    const stroke = (w, col, dash) => { ctx.beginPath(); ctx.moveTo(path[0][0], path[0][1]); path.forEach(p => ctx.lineTo(p[0], p[1])); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
    ctx.save(); ctx.beginPath(); ctx.rect(2, 2, 596, 226); ctx.clip();
    stroke(60, '#1E293B'); stroke(54, '#6B4429'); stroke(46, '#8B5E3C'); stroke(2.5, 'rgba(244,235,221,.0)');
    ctx.restore();
    const towers = [['dart', 'C', 3, 120, 108], ['tesla', 'B', 2, 310, 160], ['mortar', 'A', 3, 300, 40], ['beacon', null, 0, 500, 92]];
    const enemies = [['scout', 60, 170, 0], ['shield', 140, 170, 0], ['swarm', 200, 125, -1.57], ['ironclad', 320, 80, 0]];
    const items = [];
    towers.forEach(t => items.push({ y: t[4], draw: () => T.drawTower(ctx, { x: t[3], y: t[4], chassis: t[0], path: t[1], tier: t[2], angle: -0.3, recoil: 0, pop: 0, heat: 0 }, 0.8) }));
    enemies.forEach(e => { const d = W.ENEMIES[e[0]]; items.push({ y: e[2], draw: () => W.drawEnemy(ctx, { x: e[1], y: e[2], def: d, type: e[0], radius: d.radius, a: e[3], wob: 1, hitT: 0, hp: 1, maxHp: 1, shield: 0, maxShield: 0, id: 3, revealed: true, dist: 0 }, 0.6) }); });
    items.push({ y: 170, draw: () => { ctx.save(); ctx.translate(560, 150); ctx.scale(0.75, 0.75); B.drawCastle(ctx, 0, 0, 0.5, 0); ctx.restore(); } });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    ctx.restore();
  }

  /* ================= Game start / end ================= */
  function startGame(startWave) {
    if (S.game && !S.ended) endGameForSave();
    S.gameCounted = false;
    trackNewGame();
    if (startWave) S.startWave = startWave;
    S.game = new MD.Engine({ mapId: S.mapId, startWave: S.startWave });
    S.paused = false; S.speed = 1; S.ended = false; S.locked = false; S.jamUntil = 0; S.fast = 0;
    S.ui.selectedPad = -1; S.ui.hoverPad = -1; S.ui.rangeFor = null; S.ui.castleHurt = 0; S.ui.showArrow = true;
    S.hud = {};
    if (S.startWave > 20) S.milestoneShown = true;
    $('btn-speed').innerHTML = '1×<span class="sl"> Speed</span>';
    $('intro').hidden = S.startWave > 1;
    $('mb-jam').hidden = true;
    closeMenus(); show('game'); fit(); nextProblem();
    toast(S.startWave > 1 ? 'Practice from wave ' + S.startWave + '. Build up, then send the wave.' : 'Good luck, ' + S.nick + '!');
  }

  function setPaused(v) {
    if (!S.game || S.ended || v === S.paused) return;
    S.paused = v;
    if (v) { S.pausedAt = performance.now(); closeMenus(); }
    else { const gap = performance.now() - S.pausedAt; S.shownAt += gap; if (S.jamUntil) S.jamUntil += gap; }
  }
  function openPause() { if (!S.game || S.ended) return; setPaused(true); renderPauseMs(); openModal('modal-pause'); }
  function resume() { closeModal('modal-pause'); setPaused(false); }
  function renderPauseMs() {
    renderSeg($('pause-ms'), W.MILESTONES.map(m => ({ id: m.wave, label: m.label })), null, v => { closeModal('modal-pause'); startGame(v); });
  }

  function showResults(won) {
    if (S.ended) return;
    S.ended = true;
    const g = S.game, ss = S.session, acc = ss.accuracy();
    $('res-title').textContent = won ? 'Victory!' : 'Clocktower fallen';
    $('res-title').classList.toggle('win', won);
    $('res-sub').textContent = (won ? S.nick + ' held all 100 waves. Incredible.' : S.nick + ' reached wave ' + g.wave + ' (' + W.eraFor(Math.max(1, g.wave)).name + ').')
      + (S.cloud.player ? ' Progress saved to class ' + S.cloud.code + '.' : '');
    endGameForSave(); trackFlush(true);
    $('res-grid').innerHTML = [['Waves cleared', g.wavesCleared + '/100'], ['Math accuracy', acc === null ? '—' : Math.round(acc * 100) + '%'], ['Problems solved', ss.correct], ['Best streak', ss.bestStreak]]
      .map(r => '<div class="stat-tile"><span class="eyebrow">' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
    const ri = rankIndex(S.elo);
    $('res-badge').innerHTML = badgeSVG(ri); $('res-elo').textContent = S.elo; $('res-rank').textContent = RANKS[ri].name + ' rank';
    const weak = ss.weakest(3);
    $('res-facts').innerHTML = weak.length ? 'Practice these: ' + weak.map(w => '<b>' + esc(w.text.replace(' = ?', '')) + ' = ' + esc(w.answer) + '</b>').join(' · ') : '';
    openModal('modal-results');
  }

  function backToStart() {
    if (S.game) endGameForSave();
    trackFlush(true); S.track = null;
    ['modal-pause', 'modal-results', 'modal-milestone', 'modal-teacher'].forEach(closeModal);
    S.game = null; S.paused = false; setTeacherBtn(false);
    show('start');
  }

  /* ================= Math bar ================= */
  // Seconds to answer and still count as "fast" for the streak. Longer problems get more time.
  function fastLimit(p) { const n = p.text.length; return n > 70 ? 25 : n > 40 ? 20 : n > 26 ? 18 : n > 16 ? 13 : 10; }
  function nextProblem() {
    S.problem = S.session.next();
    S.shownAt = performance.now(); S.locked = false;
    const p = S.problem, eq = $('mb-eq');
    eq.textContent = p.text;
    eq.classList.toggle('long', p.text.length > 18 && p.text.length <= 34);
    eq.classList.toggle('xlong', p.text.length > 34);
    eq.classList.remove('pop'); void eq.offsetWidth; eq.classList.add('pop');
    $('mb-topic').textContent = p.catName + ' · ' + Q.bandById(p.band).name.replace(/ /g, '\u00a0').replace('–', '\u2060–\u2060');   // keep "Grades K–1" on one line
    $('mb-practice').hidden = !p.practice;
    const longest = Math.max(...p.choices.map(ch => String(ch).length));
    $('mb-answers').classList.toggle('long', longest > 6 && longest <= 9);
    $('mb-answers').classList.toggle('xlong', longest > 9);
    [...$('mb-answers').children].forEach((b, i) => {
      b.classList.remove('right', 'wrong'); b.disabled = false;
      b.querySelector('span').textContent = p.choices[i];
      b.setAttribute('aria-label', 'Answer ' + p.choices[i] + ', key ' + (i + 1));
    });
    updateStreak();
  }
  const multiplier = () => 1 + 0.2 * Math.min(5, S.fast);
  function updateStreak() {
    const m = multiplier(), el = $('mb-mult');
    el.textContent = '×' + m.toFixed(1); el.classList.toggle('hot', m >= 1.6);
    $('mb-streak').textContent = S.fast + ' fast in a row';
  }

  function answer(i) {
    if (!S.game || S.ended || S.paused || S.locked || anyModal() || performance.now() < S.jamUntil) return;
    Sound.unlock();
    const p = S.problem, ok = p.choices[i] === p.answer, btn = $('mb-answers').children[i];
    const secs = (performance.now() - S.shownAt) / 1000, fast = secs <= fastLimit(p);
    S.locked = true;
    S.session.record(p, ok);
    saveSoon(); trackCount(true, ok, false);
    if (ok) {
      const base = Math.round(W.answerEnergy(Math.max(1, S.game.wave)) * multiplier());
      const total = S.game.addMathEnergy(base);
      S.fast = fast ? S.fast + 1 : 0;
      addElo(fast ? 2 : 1);
      btn.classList.add('right'); Sound.play('correct');
      flyText(btn, '+' + total); bump('pill-energy');
      setTimeout(nextProblem, 260);
    } else {
      S.fast = 0; addElo(-2);
      btn.classList.add('wrong'); Sound.play('wrong');
      S.jamUntil = performance.now() + JAM_MS;
      [...$('mb-answers').children].forEach(b => { b.disabled = true; });
      $('mb-jam').hidden = false;
      $('mb-jam').textContent = 'Jammed!  ' + p.text.replace(' = ?', '').replace('?', '_') + '  →  ' + p.answer;
    }
    updateStreak();
    if (!$('modal-teacher').hidden) renderTeacher();
  }
  function flyText(el, text) {
    const r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'fly'; f.textContent = text; f.style.left = (r.left + r.width / 2 - 20) + 'px'; f.style.top = (r.top - 10) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 820);
  }

  /* ================= Build & tower menus ================= */
  function closeMenus() {
    $('build-menu').hidden = true; $('tower-menu').hidden = true;
    S.ui.selectedPad = -1; S.ui.rangeFor = null;
    if (S.game && S.game.state === 'ready' && S.startWave === 1) $('intro').hidden = false;
  }
  function place(menu, pad) {
    const st = $('stage'), c = $('game'), p = S.game.map.pads[pad];
    $('intro').hidden = true; menu.hidden = false;
    const px = c.offsetLeft + 4 + p[0] * S.scale, py = c.offsetTop + 4 + p[1] * S.scale;
    const w = menu.offsetWidth, h = menu.offsetHeight;
    let x = px - w / 2, y = py - h - 44 * S.scale;
    if (y < 6) y = py + 36 * S.scale;
    x = Math.max(6, Math.min(st.clientWidth - w - 6, x)); y = Math.max(6, Math.min(st.clientHeight - h - 6, y));
    menu.style.left = x + 'px'; menu.style.top = y + 'px';
  }

  function openBuild(pad) {
    closeMenus(); S.ui.selectedPad = pad;
    const m = $('build-menu'), g = S.game, p = g.map.pads[pad];
    m.innerHTML = '';
    T.CHASSIS.forEach(ch => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'menu-opt'; b.dataset.cost = ch.cost; b.title = ch.name + ': ' + ch.blurb;
      b.appendChild(icon(ch.id, null, 0, 112));
      b.insertAdjacentHTML('beforeend', '<span class="mo-name">' + ch.short + '</span><span class="mo-cost"><svg class="ico"><use href="#i-bolt"/></svg>' + ch.cost + '</span>');
      const tip = () => { $('bm-tip').textContent = ch.name + ': ' + ch.blurb; S.ui.rangeFor = ch.range ? { x: p[0], y: p[1], r: ch.range } : null; };
      b.addEventListener('mouseenter', tip); b.addEventListener('focus', tip);
      b.addEventListener('mouseleave', () => { S.ui.rangeFor = null; });
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        if (g.energy < ch.cost) { toast('Need ' + Math.ceil(ch.cost - g.energy) + ' more energy. Solve a problem!'); return; }
        if (g.build(pad, ch.id)) closeMenus();
      });
      m.appendChild(b);
    });
    m.insertAdjacentHTML('beforeend', '<div class="bm-tip" id="bm-tip">Pick a tower. Hover to see what it does.</div>');
    refreshLocks(); place(m, pad);
  }

  function statHTML(s) { return T.describe(s).map(r => '<span>' + r[0] + ' <b>' + r[1] + '</b></span>').join(''); }

  function openTower(t) {
    closeMenus(); S.ui.selectedPad = t.pad;
    const g = S.game, s = t.stats, m = $('tower-menu');
    S.ui.rangeFor = s.range ? { x: t.x, y: t.y, r: s.range } : null;
    m.innerHTML = '';
    const head = document.createElement('div'); head.className = 'tm-head';
    head.appendChild(icon(t.chassis, t.path, t.tier, 108));
    head.insertAdjacentHTML('beforeend', '<div><div class="tm-sub">' + (t.tier ? 'Path ' + t.path + ' · ' + T.PATHS[t.path].name + ' · Tier ' + t.tier + '/3' : 'Base chassis · pick a path') + '</div><div class="tm-title">' + esc(s.name) + '</div></div>');
    m.appendChild(head);
    m.insertAdjacentHTML('beforeend', '<div class="stat-rows">' + statHTML(s) + '</div>');
    const opts = g.upgradeOptions(t);
    opts.forEach(o => {
      const P = T.PATHS[o.path], b = document.createElement('button');
      b.type = 'button'; b.className = 'path-opt'; b.dataset.cost = o.cost;
      b.innerHTML = '<span class="po-letter" style="background:' + P.color + '">' + o.path + '</span>';
      b.appendChild(icon(t.chassis, o.path, o.tier, 88));
      b.insertAdjacentHTML('beforeend', '<span><span class="po-name">' + esc(o.name) + '</span><br><span class="po-path">' + P.name + ' · Tier ' + o.tier + '</span></span><span class="po-cost"><svg class="ico"><use href="#i-bolt"/></svg>' + fmt(o.cost) + '</span>');
      const next = T.stats(t.chassis, o.path, o.tier);
      b.title = T.describe(next).map(r => r[0] + ': ' + r[1]).join(' · ');
      b.addEventListener('mouseenter', () => { if (next.range) S.ui.rangeFor = { x: t.x, y: t.y, r: next.range }; });
      b.addEventListener('mouseleave', () => { S.ui.rangeFor = s.range ? { x: t.x, y: t.y, r: s.range } : null; });
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        if (g.energy < o.cost) { toast('Need ' + fmt(o.cost - g.energy) + ' more energy'); return; }
        if (g.upgrade(t, o.path)) { toast(o.name + ' ready!'); openTower(t); }
      });
      m.appendChild(b);
    });
    if (!opts.length) m.insertAdjacentHTML('beforeend', '<div class="note">Fully evolved. Find all 108 in the Almanac.</div>');
    const sb = document.createElement('button');
    sb.type = 'button'; sb.className = 'btn btn-paper btn-sm';
    sb.innerHTML = 'Sell for <svg class="ico"><use href="#i-bolt"/></svg>' + fmt(g.sellValue(t));
    sb.addEventListener('click', ev => { ev.stopPropagation(); g.sell(t); closeMenus(); });
    m.appendChild(sb);
    refreshLocks(); place(m, t.pad);
  }

  function refreshLocks() {
    if (!S.game) return;
    const e = S.game.energy;
    if (!$('build-menu').hidden) [...$('build-menu').querySelectorAll('.menu-opt')].forEach(b => b.classList.toggle('locked', e < +b.dataset.cost));
    if (!$('tower-menu').hidden) [...$('tower-menu').querySelectorAll('.path-opt')].forEach(b => b.classList.toggle('locked', e < +b.dataset.cost));
  }

  /* ================= Canvas input ================= */
  function toLogical(ev) { const r = $('game').getBoundingClientRect(); return { x: (ev.clientX - r.left - 4) / (r.width - 8) * MD.VIEW.w, y: (ev.clientY - r.top - 4) / (r.height - 8) * MD.VIEW.h }; }
  function padAt(pt) {
    const pads = S.game.map.pads;
    for (let i = 0; i < pads.length; i++) {
      const dx = pt.x - pads[i][0], dy = pt.y - pads[i][1];
      if (S.game.towerAt(i)) { if (Math.abs(dx) < 34 && dy > -78 && dy < 28) return i; }
      else if ((dx * dx) / (36 * 36) + (dy * dy) / (28 * 28) <= 1) return i;
    }
    return -1;
  }
  function onCanvasClick(ev) {
    if (!S.game || S.ended || S.paused) return;
    Sound.unlock();
    const i = padAt(toLogical(ev));
    if (i < 0 || i === S.ui.selectedPad) { closeMenus(); return; }
    Sound.play('click');
    const t = S.game.towerAt(i);
    if (t) openTower(t); else openBuild(i);
  }

  /* ================= HUD ================= */
  function setText(id, v) { if (S.hud[id] !== v) { S.hud[id] = v; $(id).textContent = v; } }
  function updateHUD() {
    const g = S.game; if (!g) return;
    setText('hud-wave', String(g.wave));
    setText('hud-era', W.eraFor(Math.max(1, g.wave + (g.state === 'ready' ? 1 : 0))).name);
    setText('hud-hearts', String(g.hearts));
    setText('hud-energy', fmt(g.energy));
    setText('hud-elo', String(S.elo));
    const ri = rankIndex(S.elo);
    if (S.hud.rank !== ri) { S.hud.rank = ri; $('hud-badge').innerHTML = badgeSVG(ri); $('pill-elo').title = 'Session rating · ' + RANKS[ri].name; }
    const wb = $('btn-wave'), can = g.canCallWave();
    let label; const narrow = window.innerWidth <= 420;   // small phones get shorter button words
    if (g.state === 'ready') label = 'Start Wave ' + (g.wave + 1);
    else if (g.wave >= g.totalWaves) label = 'Final wave';
    else if (!can) label = narrow ? 'Wave ' + g.wave : 'Wave ' + g.wave + ' incoming';
    else { const b = g.earlyBonus(); label = (narrow ? 'Next' : 'Next wave') + (b ? ' +' + fmt(b) : '') + (g.nextWaveTimer !== null ? ' · ' + Math.ceil(g.nextWaveTimer) + 's' : ''); }
    setText('btn-wave', label);
    if (S.hud.can !== can) { S.hud.can = can; wb.disabled = !can; }
    wb.classList.toggle('ready', g.state === 'ready' && g.towers.length > 0);
    const ef = Math.floor(g.energy);
    if (S.hud.lock !== ef) { S.hud.lock = ef; refreshLocks(); }

    const now = performance.now();
    if (now >= S.jamUntil && !$('mb-jam').hidden) { $('mb-jam').hidden = true; nextProblem(); }
    const lim = S.problem ? fastLimit(S.problem) : 10;
    const left = S.paused ? 1 : Math.max(0, 1 - (now - S.shownAt) / 1000 / lim);
    const f = $('mb-timer-fill');
    f.style.transform = 'scaleX(' + left.toFixed(3) + ')';
    f.style.background = left > 0.4 ? '#3F7D4E' : left > 0 ? '#D4A72C' : '#CBD5E1';
  }

  function banner(text, cls) { const b = $('banner'); b.className = 'banner'; void b.offsetWidth; b.textContent = text; b.className = 'banner show' + (cls ? ' ' + cls : ''); }

  function drainEvents() {
    const g = S.game;
    for (const e of g.events) {
      switch (e.type) {
        case 'wave': banner('Wave ' + e.data); Sound.play('wave'); $('intro').hidden = true; S.ui.showArrow = false;
          if (e.data === 25 || e.data === 50 || e.data === 75) setTimeout(() => banner(W.eraFor(e.data).name, 'boss'), 1900);
          break;
        case 'bosswave': banner(e.data >= 75 && e.data % 10 ? 'Mega-Dreadnought!' : 'Boss wave ' + e.data + '!', 'boss'); Sound.play('boss'); $('intro').hidden = true; S.ui.showArrow = false; break;
        case 'waveclear': {
          const n = e.data.wave, acc = S.session.accuracy();
          addElo(Math.round((3 + n * 0.12) * (acc !== null && acc >= 0.85 ? 1.5 : 1)));
          if (n === 20 && !S.milestoneShown) { S.milestoneShown = true; setTimeout(showMilestone, 900); }
          if (n === 1 || n % 3 === 0) cloudSave();   // first save early so teachers see the student, then every 3 waves
          trackCount(false, false, true);
          break;
        }
        case 'leak': S.ui.castleHurt = 1; bump('pill-hearts', 'hurt'); Sound.play('leak'); addElo(-e.data); break;
        case 'build': Sound.play('build'); break;
        case 'upgrade': Sound.play('upgrade'); break;
        case 'sell': Sound.play('sell'); break;
        case 'shoot': Sound.play(e.data); break;
        case 'boom': Sound.play('boom'); break;
        case 'bosskill': banner(e.data + ' down!', 'good'); addElo(10); break;
        case 'won': Sound.play('won'); banner('Victory!', 'good'); setTimeout(() => showResults(true), 1400); break;
        case 'lost': Sound.play('lost'); setTimeout(() => showResults(false), 1200); break;
      }
    }
    g.events.length = 0;
  }

  /* ================= Milestone ================= */
  function showMilestone() {
    if (!S.game || S.ended) return;
    setPaused(true);
    const ss = S.session, acc = ss.accuracy();
    $('ms-text').textContent = 'Your clockwork defense held for 20 waves, ' + S.nick + '. Waves 25 and up bring armor, camo and shields.';
    $('ms-stats').innerHTML = [['Waves cleared', '20'], ['Math accuracy', acc === null ? '—' : Math.round(acc * 100) + '%'], ['Problems solved', ss.correct], ['Session rating', S.elo + ' · ' + RANKS[rankIndex(S.elo)].name], ['Towers built', S.game.stats.built], ['Best streak', ss.bestStreak]]
      .map(r => '<div class="stat-tile"><span class="eyebrow">' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
    $('acc-name').value = S.nick;
    const saved = !!S.cloud.player;
    $('acc-class').value = saved ? S.cloud.code : '';
    $('acc-eyebrow').textContent = saved ? 'Saved' : 'Not saved';
    $('acc-title').textContent = saved ? 'Progress saved' : 'Save your progress';
    $('acc-note').textContent = saved ? 'Your rating and best wave are saved to your class every few waves. Use the same nickname and class code next time.'
      : cloudOn() ? 'Ask your teacher for a class code. Next time, type it on the start screen and your rank and best wave will be saved.'
      : 'This copy of the game is not connected to a class server, so progress lasts until you close the tab.';
    openModal('modal-milestone');
    Sound.play('won');
  }

  /* ================= Teacher view ================= */
  function setTeacherBtn(on) {
    $('btn-teacher').setAttribute('aria-pressed', String(on));
    $('mode-student').classList.toggle('on', !on); $('mode-student').setAttribute('aria-pressed', String(!on));
    $('mode-teacher').classList.toggle('on', on); $('mode-teacher').setAttribute('aria-pressed', String(on));
  }
  /* Teacher PIN: set on first use this session, asked every time Teacher Mode opens. */
  let pinStep = 'enter', pinFirst = '';
  function requestTeacher() {
    if (!$('modal-teacher').hidden || !$('modal-pin').hidden) return;
    S.teacherPaused = !!S.game && !S.ended && !S.paused && $('screen-game').classList.contains('active');
    if (S.game) { setPaused(true); closeMenus(); }
    setTeacherBtn(true);
    pinStep = S.teacher.pin ? 'enter' : S.teacher.pendingOpen ? 'class' : 'create'; pinFirst = '';
    $('pin-title').textContent = pinStep === 'create' ? 'Make a teacher PIN' : pinStep === 'class' ? 'Open class ' + S.teacher.pendingOpen : 'Teacher PIN';
    $('pin-text').textContent = pinStep === 'create'
      ? 'Make up a 4–6 digit PIN. It keeps students out of the teacher screen. If you create a class, this is also your class PIN, so write it down. Already have a class? Type its PIN here.'
      : pinStep === 'class' ? 'Type the class PIN you chose when you made this class.'
      : 'Enter your PIN to open Teacher Mode.';
    $('pin-input').value = ''; $('pin-error').textContent = '';
    openModal('modal-pin');
    setTimeout(() => { try { $('pin-input').focus(); } catch (e) { } }, 40);
  }
  function cancelPin() {
    closeModal('modal-pin'); setTeacherBtn(false);
    if (S.teacherPaused) setPaused(false);
    S.teacherPaused = false;
  }
  function submitPin(e) {
    e.preventDefault();
    const v = $('pin-input').value.trim();
    if (!/^\d{4,6}$/.test(v)) { $('pin-error').textContent = 'Use 4 to 6 digits.'; return; }
    if (pinStep === 'class') {
      S.teacher.pin = v;
    } else if (pinStep === 'create') {
      if (!pinFirst) { pinFirst = v; $('pin-input').value = ''; $('pin-text').textContent = 'Type the same PIN again to confirm.'; $('pin-error').textContent = ''; return; }
      if (v !== pinFirst) { pinFirst = ''; $('pin-input').value = ''; $('pin-text').textContent = 'Choose a 4–6 digit PIN.'; $('pin-error').textContent = 'The PINs did not match. Try again.'; return; }
      S.teacher.pin = v;
      toast('Teacher PIN set for this session');
    } else if (v !== S.teacher.pin) { $('pin-error').textContent = 'That PIN is not right.'; $('pin-input').value = ''; return; }
    closeModal('modal-pin');
    openTeacher();
  }

  function exportCSV() {
    const ss = S.session, acc = ss.accuracy(), g = S.game;
    const topic = Q.topicLabel(ss.topic);
    const rows = [
      ['Math Defenders session report'],
      ['Student', S.nick || '(not started)'], ['Class code', S.cloud.code || S.teacher.cloudCode || ''], ['Date', new Date().toLocaleString('en-US')],
      ['Map', g ? g.map.name : ''], ['Wave reached', g ? g.wave : 0], ['Waves cleared', g ? g.wavesCleared : 0],
      ['Session rating', S.elo], ['Rank', RANKS[rankIndex(S.elo)].name], ['Active topic', topic],
      ['Problems answered', ss.answered], ['Problems correct', ss.correct], ['Math accuracy %', acc === null ? '' : Math.round(acc * 100)],
      ['Current streak', ss.streak], ['Best streak', ss.bestStreak],
      [], ['Topic', 'Grade', 'Answered', 'Correct', 'Accuracy %']
    ];
    Q.CATS.filter(c => ss.byCat[c.id]).forEach(c => { const st = ss.byCat[c.id]; rows.push([c.name, c.grade, st.a, st.c, Math.round(st.c / st.a * 100)]); });
    rows.push([], ['Weakest math facts', 'Correct answer', 'Right', 'Tries']);
    ss.weakest(20).forEach(w => rows.push([w.text.replace(' = ?', ''), w.answer, w.c, w.a]));
    downloadCSV(rows, S.nick || 'session');
  }
  function downloadCSV(rows, name) {
    const csv = rows.map(r => r.map(v => { v = String(v); if (/^[=+\-@]/.test(v) && isNaN(+v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
    try {
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'math-defenders-' + String(name).replace(/[^\w-]+/g, '-').toLowerCase() + '-' + (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()) + '.csv';
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('Report downloaded');
    } catch (err) { toast('This browser could not create the file'); }
  }

  /* Saved class (teacher side): create, open, roster, remove, class CSV. */
  function renderClass() {
    const on = cloudOn(), open = on && !!S.teacher.cloudCode;
    $('t-class').hidden = !on;
    $('t-title').textContent = on ? 'Your class' : 'Teacher view';
    if (!on) { $('t-device').open = true; return; }
    $('t-class-none').hidden = open; $('t-class-open').hidden = !open;
    if (!open) { if (!$('t-open-code').value && S.cloud.code) $('t-open-code').value = S.cloud.code; return; }
    const code = S.teacher.cloudCode, base = siteBase();
    $('t-code2').textContent = code;
    $('t-site').textContent = base.replace(/^https?:\/\//, '').replace(/\/$/, '');
    $('t-student-link').value = base + '?class=' + code;
    $('t-teacher-link').value = base + '?teach=' + code;
    const t = S.teacher;
    $('t-updated').textContent = t.updatedAt ? 'Updated ' + new Date(t.updatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })
      + (Date.now() - t.openedAt < AUTO_REFRESH_FOR ? ' · updates by itself every 45 seconds while this screen is open' : ' · click Refresh for the latest') : '';
    const r = S.teacher.roster;
    $('t-roster-title').innerHTML = '<span class="t-num">3</span> Watch progress · ' + r.length + (r.length === 1 ? ' student' : ' students');
    $('t-roster').innerHTML = r.length ? r.map(p => {
      const acc = p.answered ? Math.round(p.correct / p.answered * 100) + '%' : '—';
      const last = p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      return '<tr><td>' + esc(p.nickname) + '</td><td class="num">' + p.elo + '</td><td class="num">' + p.best_wave + '</td><td class="num">' + p.answered + '</td><td class="num">' + acc + '</td><td>' + last + '</td><td><button class="btn btn-paper btn-xs t-del" type="button" data-id="' + esc(p.id) + '">Remove</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="empty">No students yet. Students appear here as soon as they join with the code or link in step 2.</td></tr>';
  }
  /* Step 1 of an open class: the grade and modules every student in the class plays. */
  function renderClassMath() {
    const t = S.teacher, saved = t.classTopic, sp = Q.parseTopic(saved);
    if (!t.grade) t.grade = sp ? sp.band : S.band;
    renderSeg($('t-grade-seg'), Q.BANDS.map(b => ({ id: b.id, label: b.short })), t.grade, v => { t.grade = v; fillTopicSelect($('t-class-topic'), v, saved); markTopicDirty(); });
    fillTopicSelect($('t-class-topic'), t.grade, saved);
    markTopicDirty();
  }
  function markTopicDirty() {
    const saved = S.teacher.classTopic, now = $('t-class-topic').value;
    $('t-topic-status').textContent = !saved ? 'Not saved yet. Until you save, students pick their own grade.'
      : now === saved ? 'Saved. Students get: ' + Q.topicLabel(saved) + '.'
      : 'Students get: ' + Q.topicLabel(saved) + '. Click Save to change it.';
    $('t-topic-save').disabled = !!saved && now === saved;
  }
  async function saveClassTopic() {
    const t = S.teacher, topic = $('t-class-topic').value, btn = $('t-topic-save');
    if (!t.cloudCode || !Q.validTopic(topic)) return;
    busy(btn, true, 'Saving…');
    try {
      const ok = await C.setTopic(t.cloudCode, t.cloudPin, topic);
      if (!ok) { toast('Could not save. Check your class PIN.'); return; }
      t.classTopic = topic; S.classTopic = { code: t.cloudCode, topic };
      if (!S.game) { S.session.topic = topic; S.band = Q.parseTopic(topic).band; }
      toast('Saved for class ' + t.cloudCode + ': ' + Q.topicLabel(topic, { short: true }));
    } catch (err) { toast(err.server ? (/schema cache|md_set_topic/.test(err.message) ? 'Saving the class math is not switched on yet. The site owner needs to run the November database update.' : err.message) : 'Could not reach the class server. Check the internet connection, or try again in a minute.'); }
    finally { busy(btn, false); markTopicDirty(); }
  }
  const AUTO_REFRESH_EVERY = 45000, AUTO_REFRESH_FOR = 15 * 60000;
  function siteBase() { return /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://mathdefenders.vercel.app/'; }
  function codeProblem(code) {
    if (/[OI01]/.test(code)) return 'Class codes never use the letters O or I or the numbers 0 or 1. Check the code with your teacher.';
    if (code.length !== 6) return 'Class codes are 6 letters and numbers, like K7QM2P.';
    return C.validCode(code) ? '' : 'That doesn\'t look like a class code. Check it with your teacher.';
  }
  function copyText(text, input, label) {
    const done = () => toast(label + ' copied');
    const fallback = () => { try { input.focus(); input.select(); } catch (e) { } toast('Press Ctrl+C (or ⌘C) to copy'); };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  }
  function classError(msg) { $('t-class-error').textContent = msg || ''; }
  function busy(btn, on, label) { btn.disabled = on; if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; } else if (btn.dataset.label) btn.textContent = btn.dataset.label; }
  async function loadRoster(code, pin, btn) {
    classError('');
    if (btn) busy(btn, true, 'Loading…');
    try {
      const res = await C.report(code, pin);
      if (!Array.isArray(res)) { classError('That class code or PIN is not right.'); return false; }
      const fresh = S.teacher.cloudCode !== C.cleanCode(code);
      S.teacher.cloudCode = C.cleanCode(code); S.teacher.cloudPin = pin; S.teacher.roster = res; S.teacher.updatedAt = Date.now();
      if (fresh) { S.teacher.grade = null; S.teacher.classTopic = null; try { const tp = await C.classTopic(S.teacher.cloudCode); S.teacher.classTopic = Q.validTopic(tp) ? tp : null; } catch (e) { } renderClassMath(); }
      renderClass();
      return true;
    } catch (err) { classError(err.server ? err.message : 'Could not reach the class server. Check the internet connection, or try again in a minute.'); return false; }
    finally { if (btn) busy(btn, false); }
  }
  async function createClass() {
    classError('');
    const btn = $('t-create'); busy(btn, true, 'Creating…');
    try {
      const code = await C.createClass(S.teacher.pin);
      S.teacher.cloudCode = code; S.teacher.cloudPin = S.teacher.pin; S.teacher.roster = []; S.teacher.updatedAt = Date.now();
      S.teacher.classTopic = null; S.teacher.grade = S.band;
      renderClassMath(); renderClass();
      toast('Class ' + code + ' created. Next, choose the math for your class.');
    } catch (err) { classError(err.server ? err.message : 'Could not reach the class server. Check the internet connection, or try again in a minute.'); }
    finally { busy(btn, false); }
  }
  async function removeStudent(btn) {
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Sure?'; setTimeout(() => { if (btn.isConnected) { btn.dataset.sure = ''; btn.textContent = 'Remove'; } }, 4000); return; }
    busy(btn, true, '…');
    try {
      const ok = await C.removePlayer(S.teacher.cloudCode, S.teacher.cloudPin, btn.dataset.id);
      if (!ok) { toast('Could not remove that student.'); busy(btn, false); return; }
      S.teacher.roster = S.teacher.roster.filter(p => p.id !== btn.dataset.id);
      renderClass(); toast('Student removed');
    } catch (err) { toast(err.server ? err.message : 'Could not reach the class server.'); busy(btn, false); }
  }
  function exportClassCSV() {
    const r = S.teacher.roster, used = Q.CATS.filter(c => r.some(p => p.topics && p.topics[c.id]));
    const rows = [['Math Defenders class report'], ['Class code', S.teacher.cloudCode], ['Date', new Date().toLocaleString('en-US')], ['Students', r.length], [],
      ['Nickname', 'Rating', 'Rank', 'Best wave', 'Games', 'Answered', 'Correct', 'Accuracy %', 'Best streak', 'Last played', 'Weakest facts'].concat(used.map(c => c.name + ' %'))];
    r.forEach(p => rows.push([p.nickname, p.elo, RANKS[rankIndex(p.elo)].name, p.best_wave, p.games, p.answered, p.correct,
      p.answered ? Math.round(p.correct / p.answered * 100) : '', p.best_streak, p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-US') : '',
      (p.weak || []).slice(0, 5).map(w => w.t + ' = ' + w.a).join('; ')]
      .concat(used.map(c => { const t = p.topics && p.topics[c.id]; return t && t.a ? Math.round(t.c / t.a * 100) : ''; }))));
    downloadCSV(rows, 'class-' + S.teacher.cloudCode);
  }

  function openTeacher() {
    setTeacherBtn(true);
    classError('');
    S.teacher.openedAt = Date.now();
    renderClass();
    if (cloudOn() && S.teacher.cloudCode) loadRoster(S.teacher.cloudCode, S.teacher.cloudPin);
    else if (cloudOn() && S.teacher.pendingOpen) {
      const want = S.teacher.pendingOpen;
      $('t-open-code').value = want;
      loadRoster(want, S.teacher.pin, $('t-open')).then(ok => {
        if (ok) { S.teacher.pendingOpen = null; toast('Class ' + want + ' opened'); }
        else classError('That PIN didn\'t open class ' + want + '. Type the class PIN you chose when you made it, then click Open.');
      });
    }
    clearInterval(S.teacher.timer);
    S.teacher.timer = setInterval(() => {
      const t = S.teacher;
      if ($('modal-teacher').hidden || !t.cloudCode || document.hidden) return;
      if (Date.now() - t.openedAt > AUTO_REFRESH_FOR) { renderClass(); return; }
      loadRoster(t.cloudCode, t.cloudPin);
    }, AUTO_REFRESH_EVERY);
    const sel = $('t-topic'), band = (Q.parseTopic(S.session.topic) || { band: S.band }).band;
    fillTopicSelect(sel, band, S.session.topic);
    const og = document.createElement('optgroup'); og.label = 'Other grades (learned so far)';
    Q.BANDS.filter(b => b.id !== band).forEach(b => og.appendChild(new Option(Q.topicLabel(Q.soFarTopic(b.id), { short: true }), Q.soFarTopic(b.id))));
    sel.appendChild(og);
    if (S.teacher.cloudCode) renderClassMath();
    renderTeacher();
    openModal('modal-teacher');
  }
  function closeTeacher() {
    closeModal('modal-teacher'); setTeacherBtn(false); closeModal('modal-pin');
    clearInterval(S.teacher.timer);
    if (S.teacherPaused) setPaused(false);
    S.teacherPaused = false;
    if (!S.game) renderBand();
  }
  function renderTeacher() {
    const ss = S.session, acc = ss.accuracy(), ri = rankIndex(S.elo);
    const inGame = !!S.game && $('screen-game').classList.contains('active');
    $('t-note').textContent = (inGame ? (S.nick || 'Student') + ' · wave ' + S.game.wave + '. The game is paused while this screen is open. ' : 'Nobody is playing on this computer yet. ')
      + 'These numbers are only for this computer and disappear when the tab closes.' + (cloudOn() ? ' Your whole class is in the steps above.' : '');
    $('t-close').textContent = inGame ? 'Back to game' : 'Back to start';
    $('t-tiles').innerHTML =
      '<div class="t-tile"><span class="eyebrow">Live accuracy</span><b>' + (acc === null ? '—' : Math.round(acc * 100) + '%') + '</b></div>' +
      '<div class="t-tile"><span class="eyebrow">Current streak</span><b>' + ss.streak + '</b></div>' +
      '<div class="t-tile"><span class="eyebrow">Problems answered</span><b>' + ss.answered + ' <span class="note">(' + ss.correct + ' right)</span></b></div>' +
      '<div class="t-tile"><span class="eyebrow">Best streak</span><b>' + ss.bestStreak + '</b></div>' +
      '<div class="t-tile" style="grid-column:1/-1"><span class="eyebrow">Session rating</span><div class="rank"><span class="badge-md">' + badgeSVG(ri) + '</span><b>' + S.elo + ' · ' + RANKS[ri].name + '</b></div></div>';
    const rows = Q.CATS.filter(c => ss.byCat[c.id]).map(c => {
      const st = ss.byCat[c.id], a = st.c / st.a, col = a >= 0.85 ? '#3F7D4E' : a >= 0.65 ? '#D4A72C' : '#DC2626';
      return '<tr><td>' + c.name + '</td><td>' + c.grade + '</td><td class="num">' + st.a + '</td><td class="num">' + Math.round(a * 100) + '%<span class="acc-bar"><i style="width:' + Math.round(a * 100) + '%;background:' + col + '"></i></span></td></tr>';
    });
    $('t-cats').innerHTML = rows.length ? rows.join('') : '<tr><td colspan="4" class="empty">No answers yet this session.</td></tr>';
    const weak = ss.weakest(8);
    $('t-weak').innerHTML = weak.length ? weak.map(w => '<span class="chip" title="' + w.c + ' of ' + w.a + ' right">' + esc(w.text.replace(' = ?', '')) + ' = ' + esc(w.answer) + ' · ' + w.c + '/' + w.a + '</span>').join('') : '<span class="empty">Nothing missed yet.</span>';
    $('t-queue').innerHTML = ss.requeue.length ? ss.requeue.map(r => '<span class="chip blue">' + Q.byId[r.cat].name + ' · missed ' + r.misses + '×</span>').join('') : '<span class="empty">No re-practice needed right now.</span>';
  }

  /* ================= Almanac ================= */
  const FIRST_WAVE = { scout: 1, shield: 3, swarm: 4, boss: 10, ironclad: 25, phantom: 25, warden: 25, elite: 50, dread: 75 };
  function openAlmanac() {
    if (S.game && !S.ended) { S.almPaused = !S.paused; setPaused(true); closeMenus(); }
    renderAlmTab(); openModal('modal-almanac');
  }
  function closeAlmanac() { closeModal('modal-almanac'); if (S.almPaused) setPaused(false); S.almPaused = false; }
  function renderAlmTab() {
    const towers = S.alm.tab === 'towers';
    $('alm-towers').hidden = !towers; $('alm-enemies').hidden = towers;
    $('alm-tab-towers').classList.toggle('on', towers); $('alm-tab-towers').setAttribute('aria-selected', String(towers));
    $('alm-tab-enemies').classList.toggle('on', !towers); $('alm-tab-enemies').setAttribute('aria-selected', String(!towers));
    if (towers) renderAlmanac(); else renderEnemies();
  }
  function renderAlmanac() {
    const list = $('alm-list');
    if (!list.children.length) {
      T.CHASSIS.forEach(ch => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'alm-item'; b.dataset.id = ch.id; b.setAttribute('role', 'option');
        b.appendChild(icon(ch.id, null, 0, 80)); b.insertAdjacentHTML('beforeend', '<span>' + ch.name + '</span>');
        b.addEventListener('click', () => { S.alm.chassis = ch.id; S.alm.path = 'A'; S.alm.tier = 1; renderAlmanac(); });
        list.appendChild(b);
      });
    }
    [...list.children].forEach(b => { const on = b.dataset.id === S.alm.chassis; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const ch = T.byId[S.alm.chassis], idx = T.CHASSIS.indexOf(ch);
    T.drawIcon($('alm-base'), ch.id, null, 0);
    $('alm-count').textContent = 'Chassis ' + (idx + 1) + ' of 12 · base cost ' + ch.cost;
    $('alm-name').textContent = ch.name; $('alm-blurb').textContent = ch.blurb;
    $('alm-base-stats').innerHTML = statHTML(T.stats(ch.id, null, 0));
    const grid = $('alm-grid'); grid.innerHTML = '';
    ['A', 'B', 'C'].forEach(p => {
      const P = T.PATHS[p];
      grid.insertAdjacentHTML('beforeend', '<div class="alm-path" style="background:' + P.color + '"><b>' + p + '</b>' + P.name + '</div>');
      [1, 2, 3].forEach(t => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'evo' + (S.alm.path === p && S.alm.tier === t ? ' on' : '');
        b.appendChild(icon(ch.id, p, t, 152));
        b.insertAdjacentHTML('beforeend', '<span class="ev-name">' + esc(T.NAMES[ch.id][p][t - 1]) + '</span><span class="ev-tier">Tier ' + t + ' · ' + fmt(T.cost(ch, p, t)) + '</span>');
        b.addEventListener('click', () => { S.alm.path = p; S.alm.tier = t; renderAlmanac(); });
        grid.appendChild(b);
      });
    });
    const s = T.stats(ch.id, S.alm.path, S.alm.tier), det = $('alm-detail');
    det.innerHTML = '';
    det.appendChild(icon(ch.id, S.alm.path, S.alm.tier, 300));
    det.insertAdjacentHTML('beforeend', '<div class="eyebrow" style="color:' + T.PATHS[S.alm.path].color + '">Path ' + S.alm.path + ' · ' + T.PATHS[S.alm.path].name + ' · Tier ' + S.alm.tier + '</div><h3>' + esc(s.name) + '</h3><div class="note">Upgrade cost ' + fmt(T.cost(ch, S.alm.path, S.alm.tier)) + ' · total ' + fmt(s.spent) + '</div><div class="stat-rows">' + statHTML(s) + '</div><div class="note">Evolution ' + (idx * 9 + ['A', 'B', 'C'].indexOf(S.alm.path) * 3 + S.alm.tier) + ' of 108</div>');
  }
  function renderEnemies() {
    const g = $('alm-enemies'); if (g.children.length) return;
    Object.keys(W.ENEMIES).forEach(k => {
      const d = W.ENEMIES[k], card = document.createElement('div'); card.className = 'enemy-card';
      const cv = document.createElement('canvas'); cv.width = 144; cv.height = 144; W.drawEnemyIcon(cv, k);
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend', '<div><span class="from">From wave ' + FIRST_WAVE[k] + '</span><b>' + d.name + '</b><span class="note">' + d.blurb + '</span></div>');
      g.appendChild(card);
    });
  }

  /* ================= Sizing & loop ================= */
  function fit() {
    const st = $('stage'), c = $('game');
    if (!st.clientWidth) return;
    const aw = st.clientWidth - 12 - 8, ah = st.clientHeight - 12 - 8;
    const sc = Math.max(0.2, Math.min(aw / MD.VIEW.w, ah / MD.VIEW.h));
    const w = Math.floor(MD.VIEW.w * sc), h = Math.floor(MD.VIEW.h * sc), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.style.width = (w + 8) + 'px'; c.style.height = (h + 8) + 'px';
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    S.scale = sc;
    if (!$('build-menu').hidden || !$('tower-menu').hidden) closeMenus();
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (!S.game || !$('screen-game').classList.contains('active')) return;
    try {
      const g = S.game;
      if (!S.paused) {
        for (let k = 0; k < S.speed; k++) g.update(dt);
        S.ui.time += dt; S.ui.castleHurt = Math.max(0, S.ui.castleHurt - dt * 2.5);
      }
      drainEvents();
      const c = $('game'), ctx = c.getContext('2d'), s = c.width / MD.VIEW.w;
      ctx.setTransform(s, 0, 0, s, 0, 0);
      B.drawScene(ctx, g, S.ui);
      updateHUD();
    } catch (err) {
      if (S.errors++ < 5 && window.console) console.error('Math Defenders frame error:', err);
    }
  }

  /* ================= Wiring ================= */
  function wire() {
    $('start-form').addEventListener('submit', async e => {
      e.preventDefault();
      if (S.joining) return;
      const n = $('nick').value.trim().replace(/\s+/g, ' ');
      if (!n) { $('nick').focus(); toast('Type a nickname to start'); return; }
      S.nick = n.slice(0, 18);
      Sound.unlock();
      let hello = '';
      const cl = S.cloud, err = $('class-error');
      err.textContent = '';
      const code = cloudOn() ? C.cleanCode($('class-code').value) : '';
      const same = cl.player && cl.code === code && cl.player.nickname.toLowerCase() === S.nick.toLowerCase();
      if (cl.player && !same) { cloudSave(); cl.player = null; }
      if (code && !same) {
        const bad = codeProblem(code);
        if (bad) { err.textContent = bad; $('class-code').focus(); return; }
        const btn = $('start-form').querySelector('button[type=submit]');
        S.joining = true; busy(btn, true, 'Joining class…');
        try {
          const p = await C.join(code, S.nick);
          if (!p) { err.textContent = 'We could not find class ' + code + '. Check the code with your teacher, or ask for the student link.'; $('class-code').focus(); return; }
          Object.assign(cl, { player: p, code, base: snapBase(), games: 0, bestWave: p.best_wave, savedWave: p.best_wave, lastElo: p.elo, warned: false });
          S.nick = p.nickname; S.elo = p.elo;
          hello = p.returning ? 'Welcome back, ' + p.nickname + '! Your rating is ' + p.elo + '.' : 'Joined class ' + code + '. Progress will be saved.';
          if (Q.validTopic(p.topic)) { S.session.topic = p.topic; S.band = Q.parseTopic(p.topic).band; S.classTopic = { code, topic: p.topic }; hello += ' Math: ' + Q.topicLabel(p.topic, { short: true }) + '.'; }
        } catch (x) {
          if (x.server) { err.textContent = x.message; return; }
          hello = 'Could not reach the class server. Playing without saving.';
        } finally { S.joining = false; busy(btn, false); }
      }
      startGame();
      if (hello) setTimeout(() => toast(hello), 50);
    });
    window.addEventListener('pagehide', () => { if (S.cloud.player) cloudSave({ keepalive: true }); trackFlush(true, true); });
    $('btn-almanac-start').addEventListener('click', openAlmanac);
    $('btn-almanac').addEventListener('click', openAlmanac);
    $('alm-close').addEventListener('click', closeAlmanac);
    $('alm-tab-towers').addEventListener('click', () => { S.alm.tab = 'towers'; renderAlmTab(); });
    $('alm-tab-enemies').addEventListener('click', () => { S.alm.tab = 'enemies'; renderAlmTab(); });

    $('game').addEventListener('click', onCanvasClick);
    $('game').addEventListener('mousemove', ev => { if (!S.game) return; const i = padAt(toLogical(ev)); S.ui.hoverPad = i; $('game').style.cursor = i >= 0 ? 'pointer' : 'default'; });
    $('game').addEventListener('mouseleave', () => { S.ui.hoverPad = -1; });
    $('stage').addEventListener('click', e => { if (e.target === $('stage')) closeMenus(); });
    $('btn-wave').addEventListener('click', () => { if (S.game && !S.paused && S.game.callWave()) closeMenus(); });
    $('btn-speed').addEventListener('click', () => { S.speed = S.speed === 3 ? 1 : S.speed + 1; $('btn-speed').innerHTML = S.speed + '×<span class="sl"> Speed</span>'; });
    $('btn-pause').addEventListener('click', openPause);
    $('pause-resume').addEventListener('click', resume);
    $('pause-restart').addEventListener('click', () => { closeModal('modal-pause'); startGame(); });
    $('pause-quit').addEventListener('click', backToStart);
    $('btn-sound').addEventListener('click', () => {
      S.muted = !S.muted;
      $('btn-sound').innerHTML = '<svg class="ico"><use href="#i-' + (S.muted ? 'mute' : 'sound') + '"/></svg><span>' + (S.muted ? 'Sound off' : 'Sound on') + '</span>';
      Sound.play('click');
    });
    $('btn-teacher').addEventListener('click', () => { if ($('modal-teacher').hidden) requestTeacher(); else closeTeacher(); });
    $('pin-form').addEventListener('submit', submitPin);
    $('pin-cancel').addEventListener('click', cancelPin);
    $('t-csv').addEventListener('click', exportCSV);
    $('t-create').addEventListener('click', createClass);
    $('t-open').addEventListener('click', () => {
      const code = C.cleanCode($('t-open-code').value), pin = $('t-open-pin').value.trim();
      const bad = codeProblem(code); if (bad) return classError(bad);
      if (!/^\d{4,6}$/.test(pin)) return classError('The class PIN is 4 to 6 digits.');
      loadRoster(code, pin, $('t-open')).then(ok => { if (ok) $('t-open-pin').value = ''; });
    });
    $('t-open-pin').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('t-open').click(); } });
    $('t-refresh').addEventListener('click', () => loadRoster(S.teacher.cloudCode, S.teacher.cloudPin, $('t-refresh')));
    $('t-class-csv').addEventListener('click', exportClassCSV);
    $('t-copy-student').addEventListener('click', () => copyText($('t-student-link').value, $('t-student-link'), 'Student link'));
    $('t-copy-teacher').addEventListener('click', () => copyText($('t-teacher-link').value, $('t-teacher-link'), 'Teacher link'));
    $('t-class-topic').addEventListener('change', markTopicDirty);
    $('t-topic-save').addEventListener('click', saveClassTopic);
    $('topic-sel').addEventListener('change', e => { S.session.topic = e.target.value; });
    $('class-code').addEventListener('input', () => { clearTimeout(S.codeT); S.codeT = setTimeout(lookUpClassTopic, 500); });
    $('t-roster').addEventListener('click', e => { const b = e.target.closest('.t-del'); if (b) removeStudent(b); });
    $('t-close').addEventListener('click', closeTeacher);
    $('mode-teacher').addEventListener('click', () => { if ($('modal-teacher').hidden) requestTeacher(); });
    $('mode-student').addEventListener('click', () => { if (!$('modal-teacher').hidden) closeTeacher(); else if (!$('modal-pin').hidden) cancelPin(); });
    $('t-topic').addEventListener('change', e => {
      S.session.topic = e.target.value;
      const tp = Q.parseTopic(e.target.value); if (tp) S.band = tp.band;
      if (S.game && !S.locked && performance.now() >= S.jamUntil) nextProblem();
      renderTeacher();
      toast('Topic set: ' + e.target.selectedOptions[0].textContent);
    });
    $('ms-continue').addEventListener('click', () => { closeModal('modal-milestone'); setPaused(false); });
    $('res-start').addEventListener('click', backToStart);
    $('res-again').addEventListener('click', () => { closeModal('modal-results'); startGame(); });
    [...$('mb-answers').children].forEach(b => b.addEventListener('click', () => answer(+b.dataset.i)));

    document.addEventListener('keydown', e => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'Escape') {
        if (!$('modal-almanac').hidden) return closeAlmanac();
        if (!$('modal-pin').hidden) return cancelPin();
        if (!$('modal-teacher').hidden) return closeTeacher();
        if (!$('modal-pause').hidden) return resume();
      }
      const inGame = $('screen-game').classList.contains('active') && S.game;
      if (!inGame) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') { e.preventDefault(); answer(+e.key - 1); }
      else if (e.key === 'Escape') { if (!$('build-menu').hidden || !$('tower-menu').hidden) closeMenus(); else if (!anyModal()) openPause(); }
      else if ((e.key === 'f' || e.key === 'F') && !anyModal()) $('btn-speed').click();
      else if ((e.key === 'p' || e.key === 'P') && !anyModal()) openPause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) trackFlush(true, true);   // phones often close a tab without "pagehide"
      if (document.hidden && S.game && !S.ended && S.game.state === 'playing' && !anyModal()) openPause();
    });
    if (window.ResizeObserver) new ResizeObserver(() => { if (S.game) fit(); }).observe($('stage'));
    else window.addEventListener('resize', () => { if (S.game) fit(); });
  }

  function boot() {
    if (!cloudOn()) $('class-field').hidden = true;
    else $('start-fine').textContent = 'With a class code, your nickname, rating and best wave are saved for your teacher. No emails or real names. Without one, nothing is saved.';
    wire(); setupStart();
    if (cloudOn()) {
      let qs; try { qs = new URLSearchParams(location.search); } catch (e) { qs = null; }
      const join = qs && C.cleanCode(qs.get('class') || ''), teach = qs && C.cleanCode(qs.get('teach') || '');
      if (join && C.validCode(join)) {
        $('class-code').value = join;
        $('class-note').textContent = 'You\'re joining class ' + join + '. Just type your nickname and start.';
        $('class-note').hidden = false;
        lookUpClassTopic();
        setTimeout(() => { try { $('nick').focus(); } catch (e) { } }, 400);
      }
      if (teach && C.validCode(teach)) { S.teacher.pendingOpen = teach; setTimeout(requestTeacher, 120); }
    }
    requestAnimationFrame(frame);
    MD.debug = S;   // handy in the console; still memory-only
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(globalThis.MD = globalThis.MD || {});
