(function () {
  const { OPENINGS, CATEGORIES } = window;
  const C = window.Chess;
  const $app = document.getElementById('app'), $modal = document.getElementById('modal');
  const KEY = 'introchess.v1';

  /* Original flat-style SVG pieces (drawn for this project). f = filled shape, l = detail line. */
  const BASE = '<path class="f" d="M27 90 Q27 80 38 79 H62 Q73 80 73 90 Z"/>';
  const SHAPES = {
    p: '<circle class="f" cx="50" cy="31" r="12"/><path class="f" d="M41 46 H59 Q63 66 70 79 H30 Q37 66 41 46 Z"/>' + BASE,
    r: '<path class="f" d="M29 17 H40 V26 H45 V17 H55 V26 H60 V17 H71 V35 L64 42 V68 L71 79 H29 L36 68 V42 L29 35 Z"/><path class="l" d="M36 42 H64 M36 68 H64"/>' + BASE,
    n: '<path class="f" d="M30 79 C28 58 38 46 49 38 C42 38 37 41 33 45 L24 42 C27 30 38 18 52 15 L57 8 L62 16 C76 22 80 44 74 66 L72 79 Z"/><circle class="e" cx="53" cy="26" r="3"/><path class="l" d="M37 44 L31 40"/>' + BASE,
    b: '<circle class="f" cx="50" cy="13" r="5"/><path class="f" d="M50 19 C66 30 68 44 58 53 C63 60 64 70 62 79 H38 C36 70 37 60 42 53 C32 44 34 30 50 19 Z"/><path class="l" d="M45 36 L55 46 M50 53 V62"/>' + BASE,
    q: '<circle class="f" cx="22" cy="28" r="5"/><circle class="f" cx="38" cy="19" r="5"/><circle class="f" cx="50" cy="15" r="5"/><circle class="f" cx="62" cy="19" r="5"/><circle class="f" cx="78" cy="28" r="5"/><path class="f" d="M27 79 L21 33 L37 52 L38 24 L50 48 L62 24 L63 52 L79 33 L73 79 Z"/><path class="l" d="M30 66 H70"/>' + BASE,
    k: '<path class="f" d="M47 8 H53 V15 H60 V21 H53 V28 H47 V21 H40 V15 H47 Z"/><path class="f" d="M50 30 C70 32 78 50 70 66 L74 79 H26 L30 66 C22 50 30 32 50 30 Z"/><path class="l" d="M32 66 H68"/>' + BASE,
  };
  const pieceSVG = (t, w, extra) => `<svg class="pc ${w ? 'w' : 'b'} ${extra || ''}" viewBox="0 0 100 100" aria-hidden="true">${SHAPES[t]}</svg>`;
  const BOOK_PLUS = 5; // moves added each time you press "Continue"

  /* ---------- storage ---------- */
  let S = { side: 'w', progress: {}, last: null, ghost: false };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const prog = (id) => S.progress[id] || { runs: 0, clean: 0 };

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const byId = (id) => OPENINGS.find((o) => o.id === id);
  const stars = (id) => { const n = Math.min(3, prog(id).clean); return '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>'; };
  const prefix = (a, b) => { let i = 0; while (i < a.line.length && i < b.line.length && a.line[i] === b.line[i]) i++; return i; };
  const moveNo = (plies) => Math.ceil(plies / 2);

  /* ---------- "what should I learn next?" ---------- */
  function suggest(side) {
    const ops = OPENINGS.filter((o) => o.side === side);
    const learned = ops.filter((o) => prog(o.id).clean >= 1);
    const todo = ops.filter((o) => prog(o.id).clean < 1);
    if (!todo.length) {
      const op = ops.slice().sort((a, b) => prog(a.id).clean - prog(b.id).clean)[0];
      return { op, why: 'You’ve learned every opening on this side! Sharpen the one you’ve practised least.' };
    }
    if (!learned.length) {
      const op = todo.slice().sort((a, b) => a.level - b.level || ops.indexOf(a) - ops.indexOf(b))[0];
      return { op, why: 'A friendly first opening: clear ideas that are easy to remember.' };
    }
    const avg = learned.reduce((s, o) => s + o.level, 0) / learned.length;
    let best = null;
    for (const op of todo) {
      let score = -Math.abs(op.level - avg) * 0.6, why = 'A natural next step up from what you already know.';
      for (const l of learned) {
        const p = prefix(op, l);
        if (p >= 6) { score += 4; why = `It starts like your ${l.name} for ${moveNo(p)} moves, then branches off — quick to pick up.`; }
        else if (op.cat === l.cat) { score += 3; why = `Same family as the ${l.name} you’ve already learned (${catName(op).split(' (')[0]}).`; }
      }
      if (S.last && byId(S.last) && byId(S.last).cat === op.cat) score += 1;
      if (!best || score > best.score) best = { op, why, score };
    }
    return best;
  }
  const catName = (op) => CATEGORIES[op.side].find((c) => c.id === op.cat).name;

  /* ---------- home screen ---------- */
  function home() {
    T = null; closeModal();
    const sg = suggest(S.side);
    const cats = CATEGORIES[S.side].map((c) => {
      const ops = OPENINGS.filter((o) => o.side === S.side && o.cat === c.id);
      return `<div class="cat"><h2>${c.emoji} ${esc(c.name)}</h2><p>${esc(c.blurb)}</p></div>` +
        ops.map((o) => `<button class="op" data-op="${o.id}"><span class="em">${o.emoji}</span>
          <span class="tx"><b>${esc(o.name)}</b><span class="d">${esc(o.short)}</span></span>${stars(o.id)}</button>`).join('');
    }).join('');
    const learnedN = OPENINGS.filter((o) => o.side === S.side && prog(o.id).clean >= 1).length;
    $app.innerHTML = `<h1>♞ IntroChess</h1>
      <p class="sub">Choose a side · ${learnedN}/10 openings learned · v6</p>
      <div class="seg"><button data-side="w" class="${S.side === 'w' ? 'on' : ''}">♔ Play White</button>
      <button data-side="b" class="${S.side === 'b' ? 'on' : ''}">♚ Play Black</button></div>
      <button class="suggest" data-op="${sg.op.id}"><small>Suggested next</small><b>${sg.op.emoji} ${esc(sg.op.name)}</b><p>${esc(sg.why)}</p></button>
      ${cats}`;
    $app.querySelectorAll('[data-side]').forEach((b) => b.onclick = () => { S.side = b.dataset.side; save(); home(); });
    $app.querySelectorAll('[data-op]').forEach((b) => b.onclick = () => start(byId(b.dataset.op)));
    window.scrollTo(0, 0);
  }

  /* ---------- trainer ---------- */
  let T = null;
  function start(op) {
    closeModal();
    T = { op, user: op.side, pos: C.initial(), idx: 0, hist: [], mode: 'book', freeMoves: 0, mistakes: 0,
          hinted: false, sel: null, last: null, busy: false, msg: '', msgCls: '', bad: null, target: 0, token: Math.random() };
    renderTrainer();
    advance();
  }

  function related(op) {
    return OPENINGS.filter((o) => o !== op && o.side === op.side)
      .map((o) => ({ o, p: prefix(op, o) })).filter((x) => x.p >= 4).sort((a, b) => b.p - a.p).slice(0, 2);
  }

  function renderTrainer() {
    const op = T.op, flip = T.user === 'b';
    const total = op.line.length;
    const rel = related(op).map((x) => `${x.o.emoji} ${esc(x.o.name)} (${moveNo(x.p)} moves)`).join(' · ');
    $app.innerHTML = `<div class="top"><button class="back" id="back" aria-label="Back">‹</button>
        <span class="em">${op.emoji}</span><h1>${esc(op.name)}</h1>${stars(op.id)}</div>
      <div class="best"><b>Best against:</b> ${esc(op.bestVs)}</div>
      ${rel ? `<div class="share">🔀 Starts the same as: ${rel}</div>` : ''}
      <div class="boardwrap"><div class="board" id="board"></div></div>
      <div class="status" id="status"></div>
      <button class="btn hint" id="hint">💡 Hint — why this move?</button>
      <div class="why" id="why" hidden></div>
      <button class="btn" id="reopen" hidden>☰ Show options</button>
      <div class="hist" id="hist"></div>
      <div class="bar"><label class="sw"><input type="checkbox" id="ghost" ${S.ghost ? 'checked' : ''}><span class="t"></span>Show next move</label>
        <button class="btn" id="restart">↺ Restart</button></div>
      <label class="bar free"><span class="fl"><b>Free play</b><small>Turn training off and play on from here</small></span><input type="checkbox" id="free"></label>
      <div class="prog" id="prog" style="margin-top:12px"></div>
      <button class="btn strat" id="strat">📖 Background &amp; Strategy</button>`;
    document.getElementById('back').onclick = home;
    document.getElementById('restart').onclick = () => start(op);
    document.getElementById('free').onchange = (e) => setFree(e.target.checked);
    document.getElementById('hint').onclick = () => { T.whyOpen = !T.whyOpen; if (T.whyOpen && T.mode === 'book' && T.pos.turn === T.user && T.idx < T.op.line.length) T.hinted = true; drawBoard(); };
    document.getElementById('strat').onclick = () => showStrategy(op);
    document.getElementById('ghost').onchange = (e) => { S.ghost = e.target.checked; if (S.ghost) T.hinted = true; save(); drawBoard(); };
    drawBoard();
  }

  const strip = (s) => s.replace(/[+#]/g, '');
  function setFree(on) {
    if (!T) return;
    if (on) {
      closeModal(); T.reopen = null; T.msg = '';
      T.mode = 'free'; T.uninterrupted = true; T.target = Infinity;
      drawBoard(); advance();
      return;
    }
    // Turning training back on only works while the game is still exactly on the book line.
    const onBook = !T.bookDone && T.hist.length < T.op.line.length && T.hist.every((s, i) => strip(s) === strip(T.op.line[i]));
    if (!onBook) { flash('You’re off the book now — tap Restart to train this opening again.', 'err', 3000); return drawBoard(); }
    T.mode = 'book'; T.idx = T.hist.length; T.uninterrupted = false; T.target = 0; T.suggestCache = null;
    drawBoard(); advance();
  }

  function nextTarget() {
    // The move to ghost-preview: the book move, or the engine's suggestion after the book ends.
    if (!T || T.pos.turn !== T.user) return null;
    if (T.mode === 'book') return T.idx < T.op.line.length ? C.findSAN(T.pos, T.op.line[T.idx]) : null;
    if (T.suggestCache && T.suggestCache.key === T.hist.length) return T.suggestCache.m;
    const m = C.bestMove(T.pos, { depth: 3 });
    T.suggestCache = { key: T.hist.length, m };
    return m;
  }

  function drawBoard() {
    if (!T) return;
    const flip = T.user === 'b', pos = T.pos, b = pos.board;
    const hint = S.ghost && !T.busy && T.pos.turn === T.user ? nextTarget() : null;
    const legalFrom = T.sel != null ? C.legal(pos).filter((m) => m.from === T.sel) : [];
    let html = '';
    for (let v = 0; v < 64; v++) {
      const r = flip ? 7 - (v >> 3) : v >> 3, f = flip ? 7 - (v & 7) : v & 7, i = r * 8 + f;
      const p = b[i], light = (r + f) % 2 === 0;
      let cls = 'sq ' + (light ? 'l' : 'd');
      if (T.last && (T.last.from === i || T.last.to === i)) cls += ' last';
      if (hint && hint.from === i) cls += ' src';
      if (T.sel === i) cls += ' sel';
      if (T.bad === i) cls += ' bad';
      const mv = legalFrom.find((m) => m.to === i);
      if (mv) cls += p || mv.ep ? ' dotcap' : ' dot';
      let inner = '';
      if ((v & 7) === 0) inner += `<span class="coord r">${8 - r}</span>`;
      if (v >> 3 === 7) inner += `<span class="coord f">${'abcdefgh'[f]}</span>`;
      if (p) { const w = p === p.toUpperCase(); inner += pieceSVG(p.toLowerCase(), w); }
      if (hint && hint.to === i) {
        const hp = hint.promo ? (T.user === 'w' ? hint.promo.toUpperCase() : hint.promo) : hint.piece;
        inner += pieceSVG(hp.toLowerCase(), T.user === 'w', 'ghost');
      }
      html += `<div class="${cls}" data-sq="${i}">${inner}</div>`;
    }
    const el = document.getElementById('board');
    el.innerHTML = html;
    el.querySelectorAll('.sq').forEach((s) => s.onclick = () => tap(+s.dataset.sq));

    const st = document.getElementById('status');
    st.textContent = T.msg || statusText();
    st.className = 'status ' + (T.msgCls || '');
    document.getElementById('hist').textContent = histText();
    renderWhy();
    document.getElementById('free').checked = T.mode === 'free';
    const ro = document.getElementById('reopen');
    ro.hidden = !T.reopen;
    ro.onclick = () => T.reopen && T.reopen();
    const total = T.op.line.length;
    document.getElementById('prog').innerHTML = T.op.line.map((_, i) => `<i class="${i < T.idx ? 'on' : ''}"></i>`).join('');

  }

  const plyLabel = (i, san) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : `${(i - 1) / 2 + 1}… ${san}`);
  function renderWhy() {
    const box = document.getElementById('why'), btn = document.getElementById('hint');
    btn.textContent = T.whyOpen ? '💡 Hide hint' : '💡 Hint — why this move?';
    box.hidden = !T.whyOpen;
    if (!T.whyOpen) return;
    const W = (window.MOVE_WHY || {})[T.op.id] || [], line = T.op.line;
    let html = '';
    if (T.mode === 'book') {
      const last = T.idx - 1, next = T.idx;
      if (last >= 0) html += `<div class="wl"><span class="wh">${last % 2 === (T.user === 'w' ? 0 : 1) ? 'You played' : 'Opponent played'}</span> <b>${esc(plyLabel(last, line[last]))}</b><p>${esc(W[last] || '')}</p></div>`;
      if (next < line.length) {
        const mine = T.pos.turn === T.user;
        html += `<div class="wl nx"><span class="wh">${mine ? 'Your next move' : 'Opponent’s next move'}</span> <b>${esc(plyLabel(next, line[next]))}</b><p>${esc(W[next] || '')}</p></div>`;
      } else html += '<div class="wl"><p>That completes the opening — every move above had a purpose.</p></div>';
    } else {
      const m = T.pos.turn === T.user ? nextTarget() : null;
      html += `<div class="wl"><p>You’re out of the book. Keep developing your pieces, control the centre, castle, and don’t leave pieces undefended.</p></div>`;
      if (m) html += `<div class="wl nx"><span class="wh">Computer’s suggestion</span> <b>${esc(C.sanOf(T.pos, m))}</b></div>`;
    }
    box.innerHTML = html;
  }

  function statusText() {
    if (T.over) return T.over + ' Tap Restart to play again.';
    if (T.busy) return 'Opponent is thinking…';
    if (T.mode === 'book') return `Your move (${T.user === 'w' ? 'White' : 'Black'}) · move ${Math.min(moveNo(T.idx + 1), moveNo(T.op.line.length))} of ${moveNo(T.op.line.length)}`;
    if (T.target === Infinity) return 'Free play · finish the game your way';
    const left = T.target - T.freeMoves;
    return `Free play · ${left} more move${left === 1 ? '' : 's'} to go`;
  }

  function histText() {
    let s = '';
    T.hist.forEach((m, i) => { s += (i % 2 === 0 ? `${i / 2 + 1}. ` : '') + m + ' '; });
    return s.trim();
  }

  function flash(msg, cls, ms) {
    T.msg = msg; T.msgCls = cls || '';
    const tok = T.token;
    setTimeout(() => { if (T && T.token === tok && T.msg === msg) { T.msg = ''; T.msgCls = ''; drawBoard(); } }, ms || 2200);
  }

  function apply(m) {
    T.hist.push(C.sanOf(T.pos, m));
    T.pos = C.play(T.pos, m);
    T.last = { from: m.from, to: m.to };
    T.sel = null; T.bad = null; T.suggestCache = null;
  }

  function tap(i) {
    if (!T || T.busy || $modal.hidden === false || T.pos.turn !== T.user) return;
    if (T.mode === 'book' && T.idx >= T.op.line.length) return;
    const mine = C.legal(T.pos);
    if (T.sel != null) {
      const cands = mine.filter((m) => m.from === T.sel && m.to === i);
      if (cands.length) return attempt(cands.find((m) => m.promo === 'q') || cands[0]);
    }
    const p = T.pos.board[i];
    T.sel = p && C.col(p) === T.user && T.sel !== i ? i : null;
    drawBoard();
  }

  function attempt(m) {
    if (T.mode === 'book') {
      const exp = C.findSAN(T.pos, T.op.line[T.idx]);
      if (!exp || exp.from !== m.from || exp.to !== m.to || (exp.promo || '') !== (m.promo || '')) {
        T.mistakes++; T.sel = null; T.bad = m.to;
        flash('Not the book move — try again' + (T.mistakes >= 2 && !S.ghost ? ' (tip: turn on “Show next move”)' : ''), 'err', 2600);
        drawBoard();
        const el = document.getElementById('board'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        setTimeout(() => { if (T) { T.bad = null; drawBoard(); } }, 450);
        return;
      }
      apply(m); T.idx++;
      drawBoard();
      advance();
    } else {
      apply(m); T.freeMoves++;
      drawBoard();
      advance();
    }
  }

  /* Move the game along: play the opponent's reply when it is their turn, or finish a phase. */
  function advance() {
    if (!T) return;
    const tok = T.token;
    const over = gameOver();
    if (over) return endModal(over);
    if (T.mode === 'book') {
      if (T.idx >= T.op.line.length) return finishBook();
      if (T.pos.turn !== T.user) {
        T.busy = true; drawBoard();
        setTimeout(() => {
          if (!T || T.token !== tok) return;
          if (T.mode !== 'book') { T.busy = false; return advance(); }
          const m = C.findSAN(T.pos, T.op.line[T.idx]);
          apply(m); T.idx++; T.busy = false; drawBoard(); advance();
        }, 550);
      } else drawBoard();
    } else {
      if (T.pos.turn !== T.user) {
        T.busy = true; drawBoard();
        setTimeout(() => {
          if (!T || T.token !== tok) return;
          const m = C.bestMove(T.pos, { depth: 3, noise: 12 });
          apply(m); T.busy = false; drawBoard(); advance();
        }, 450);
      } else if (T.freeMoves >= T.target) endModal(null);
      else drawBoard();
    }
  }

  function gameOver() {
    if (C.legal(T.pos).length) return null;
    return C.inCheck(T.pos) ? (T.pos.turn === T.user ? 'You were checkmated.' : 'Checkmate — you won! 🏆') : 'Stalemate — it’s a draw.';
  }

  function finishBook() {
    T.bookDone = true;
    const p = S.progress[T.op.id] = prog(T.op.id);
    p.runs++;
    const clean = T.mistakes === 0 && !T.hinted;
    if (clean) p.clean++;
    S.last = T.op.id; save();
    T.busy = false; drawBoard();
    const msg = clean ? 'Perfect run, no mistakes and no hints! ⭐'
      : T.mistakes ? `Finished with ${T.mistakes} mistake${T.mistakes > 1 ? 's' : ''}. Try again for a clean run.` : 'Finished using hints. Try once more with the switch off for a star.';
    showModal(`🎉 ${T.op.emoji} ${esc(T.op.name)}`, `${msg}<br><br>You’ve set up the opening. Want to start over, or play on for ${BOOK_PLUS} more moves?`, true, true);
  }

  function endModal(over) {
    if (over) {
      T.over = over; drawBoard();
      if (T.uninterrupted) return;
      T.reopen = () => endModal(over);
      return showModal('Game over', over, false);
    }
    T.reopen = () => endModal(null);
    showModal(`${BOOK_PLUS} moves played`, `Nice work. Start over from the opening, or keep going for ${BOOK_PLUS} more?`, true);
  }

  function showModal(title, body, canContinue, withCheck) {
    $modal.hidden = false;
    $modal.innerHTML = `<div class="dlg"><button class="x" id="m-x" aria-label="Close">✕</button><h3>${title}</h3><p>${body}</p>
      ${canContinue && withCheck ? '<label class="chk"><input type="checkbox" id="m-unint"> Complete the game uninterrupted</label>' : ''}
      ${canContinue ? `<button class="btn pri" id="m-cont">➡ Continue ${BOOK_PLUS} more moves</button>` : ''}
      <button class="btn ${canContinue ? '' : 'pri'}" id="m-restart">↺ Start over</button>
      <button class="btn" id="m-view">👁 View the board</button>
      <button class="btn link" id="m-home">Back to all openings</button></div>`;
    const op = T.op;
    const dismiss = () => { closeModal(); if (T) { if (T.mode === 'free' && canContinue) T.target = T.freeMoves + BOOK_PLUS; if (!T.reopen) T.reopen = () => showModal(title, body, canContinue, withCheck); drawBoard(); } };
    document.getElementById('m-restart').onclick = () => start(op);
    document.getElementById('m-home').onclick = home;
    document.getElementById('m-x').onclick = dismiss;
    document.getElementById('m-view').onclick = dismiss;
    $modal.onclick = (e) => { if (e.target === $modal) dismiss(); };
    const c = document.getElementById('m-cont');
    if (c) c.onclick = () => {
      const un = !!(document.getElementById('m-unint') || {}).checked;
      closeModal(); T.reopen = null;
      if (un) T.uninterrupted = true;
      T.mode = 'free'; T.target = un || T.uninterrupted ? Infinity : T.freeMoves + BOOK_PLUS;
      drawBoard(); advance();
    };
  }
  function showStrategy(op) {
    const st = (window.STRATEGY || {})[op.id];
    if (!st) return;
    const list = (a) => '<ul>' + a.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
    $modal.hidden = false;
    $modal.innerHTML = `<div class="dlg tall"><button class="x" id="m-x" aria-label="Close">✕</button>
      <h3>${op.emoji} ${esc(op.name)}</h3>
      <div class="sbody">
        <h4>📜 Background</h4><p>${esc(st.bg)}</p>
        <h4>🎯 Why people play it</h4><p>${esc(st.why)}</p>
        <h4>✅ Benefits</h4>${list(st.benefits)}
        <h4>🏁 Target outcomes</h4>${list(st.goals)}
        <h4>⚠️ Watch out for</h4><p>${esc(st.watch)}</p>
        <h4>🧭 Best against</h4><p>${esc(op.bestVs)}</p>
      </div>
      <button class="btn pri" id="m-close">Got it — back to the board</button></div>`;
    const close = () => closeModal();
    document.getElementById('m-x').onclick = close;
    document.getElementById('m-close').onclick = close;
    $modal.onclick = (e) => { if (e.target === $modal) close(); };
  }
  function closeModal() { $modal.hidden = true; $modal.innerHTML = ''; $modal.onclick = null; }

  home();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {});
  }
})();
