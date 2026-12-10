/* Minimal chess rules engine: legal moves, SAN, and a small search for the practice opponent. */
(function (root) {
  const F = 'abcdefgh';
  const sqName = (i) => F[i & 7] + (8 - (i >> 3));
  const col = (p) => (p === '' ? null : p === p.toUpperCase() ? 'w' : 'b');
  const DIRS = {
    N: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
    K: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
    B: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
    R: [[-1, 0], [1, 0], [0, -1], [0, 1]],
  };
  DIRS.Q = DIRS.B.concat(DIRS.R);

  function initial() {
    const board = [];
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'.split('/').forEach((row) => {
      for (const ch of row) {
        if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) board.push('');
        else board.push(ch);
      }
    });
    return { board, turn: 'w', castle: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1 };
  }

  function attacked(board, sq, by) {
    const r = sq >> 3, f = sq & 7, w = by === 'w';
    const pr = w ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8)
      for (const df of [-1, 1]) {
        const ff = f + df;
        if (ff >= 0 && ff < 8 && board[pr * 8 + ff] === (w ? 'P' : 'p')) return true;
      }
    for (const [list, piece] of [[DIRS.N, w ? 'N' : 'n'], [DIRS.K, w ? 'K' : 'k']])
      for (const [dr, df] of list) {
        const rr = r + dr, ff = f + df;
        if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && board[rr * 8 + ff] === piece) return true;
      }
    for (const [list, a, b] of [[DIRS.B, 'B', 'Q'], [DIRS.R, 'R', 'Q']])
      for (const [dr, df] of list) {
        let rr = r + dr, ff = f + df;
        while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
          const p = board[rr * 8 + ff];
          if (p) {
            if (p === (w ? a : a.toLowerCase()) || p === (w ? b : b.toLowerCase())) return true;
            break;
          }
          rr += dr; ff += df;
        }
      }
    return false;
  }

  function pseudo(pos) {
    const { board, turn: me } = pos, moves = [];
    const add = (from, to, extra) =>
      moves.push(Object.assign({ from, to, piece: board[from], cap: board[to] }, extra));
    for (let from = 0; from < 64; from++) {
      const p = board[from];
      if (!p || col(p) !== me) continue;
      const t = p.toUpperCase(), r = from >> 3, f = from & 7;
      if (t === 'P') {
        const d = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7, r1 = r + d;
        if (r1 < 0 || r1 > 7) continue;
        const push = (to, extra) => {
          if (to >> 3 === last) for (const pr of 'qrbn') add(from, to, Object.assign({ promo: pr }, extra));
          else add(from, to, extra);
        };
        if (!board[r1 * 8 + f]) {
          push(r1 * 8 + f);
          if (r === start && !board[(r + 2 * d) * 8 + f]) add(from, (r + 2 * d) * 8 + f, { dbl: 1 });
        }
        for (const df of [-1, 1]) {
          const ff = f + df;
          if (ff < 0 || ff > 7) continue;
          const to = r1 * 8 + ff;
          if (board[to] && col(board[to]) !== me) push(to);
          else if (to === pos.ep) add(from, to, { ep: 1, cap: me === 'w' ? 'p' : 'P' });
        }
      } else if (t === 'N' || t === 'K') {
        for (const [dr, df] of DIRS[t]) {
          const rr = r + dr, ff = f + df;
          if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
          const to = rr * 8 + ff;
          if (col(board[to]) !== me) add(from, to);
        }
      } else {
        for (const [dr, df] of DIRS[t]) {
          let rr = r + dr, ff = f + df;
          while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
            const to = rr * 8 + ff;
            if (board[to]) {
              if (col(board[to]) !== me) add(from, to);
              break;
            }
            add(from, to);
            rr += dr; ff += df;
          }
        }
      }
    }
    const opp = me === 'w' ? 'b' : 'w';
    const kSq = me === 'w' ? 60 : 4, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q', R = me === 'w' ? 'R' : 'r';
    if (board[kSq] === K && !attacked(board, kSq, opp)) {
      if (pos.castle[K] && board[kSq + 3] === R && !board[kSq + 1] && !board[kSq + 2] &&
          !attacked(board, kSq + 1, opp) && !attacked(board, kSq + 2, opp))
        add(kSq, kSq + 2, { castle: 'K' });
      if (pos.castle[Q] && board[kSq - 4] === R && !board[kSq - 1] && !board[kSq - 2] && !board[kSq - 3] &&
          !attacked(board, kSq - 1, opp) && !attacked(board, kSq - 2, opp))
        add(kSq, kSq - 2, { castle: 'Q' });
    }
    return moves;
  }

  function play(pos, m) {
    const b = pos.board.slice(), me = pos.turn;
    b[m.to] = m.promo ? (me === 'w' ? m.promo.toUpperCase() : m.promo) : b[m.from];
    b[m.from] = '';
    if (m.ep) b[m.to + (me === 'w' ? 8 : -8)] = '';
    if (m.castle === 'K') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
    if (m.castle === 'Q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
    const c = Object.assign({}, pos.castle);
    const rm = (s) => {
      if (s === 60) c.K = c.Q = 0;
      if (s === 63) c.K = 0;
      if (s === 56) c.Q = 0;
      if (s === 4) c.k = c.q = 0;
      if (s === 7) c.k = 0;
      if (s === 0) c.q = 0;
    };
    rm(m.from); rm(m.to);
    return { board: b, turn: me === 'w' ? 'b' : 'w', castle: c, ep: m.dbl ? (m.from + m.to) / 2 : -1 };
  }

  function inCheck(pos) {
    const k = pos.turn === 'w' ? 'K' : 'k';
    const sq = pos.board.indexOf(k);
    return sq >= 0 && attacked(pos.board, sq, pos.turn === 'w' ? 'b' : 'w');
  }

  function legal(pos) {
    const me = pos.turn, opp = me === 'w' ? 'b' : 'w', k = me === 'w' ? 'K' : 'k';
    return pseudo(pos).filter((m) => {
      const n = play(pos, m);
      return !attacked(n.board, n.board.indexOf(k), opp);
    });
  }

  function sanOf(pos, m, list) {
    list = list || legal(pos);
    let s;
    if (m.castle) s = m.castle === 'K' ? 'O-O' : 'O-O-O';
    else {
      const t = m.piece.toUpperCase();
      s = '';
      if (t === 'P') {
        if (m.cap) s = F[m.from & 7] + 'x';
        s += sqName(m.to);
        if (m.promo) s += '=' + m.promo.toUpperCase();
      } else {
        s = t;
        const others = list.filter((o) => o.from !== m.from && o.piece === m.piece && o.to === m.to);
        if (others.length) {
          const sameFile = others.some((o) => (o.from & 7) === (m.from & 7));
          const sameRank = others.some((o) => o.from >> 3 === m.from >> 3);
          if (!sameFile) s += F[m.from & 7];
          else if (!sameRank) s += 8 - (m.from >> 3);
          else s += sqName(m.from);
        }
        if (m.cap) s += 'x';
        s += sqName(m.to);
      }
    }
    const n = play(pos, m);
    if (inCheck(n)) s += legal(n).length ? '+' : '#';
    return s;
  }

  const clean = (s) => s.replace(/[+#!?]/g, '').replace(/0/g, 'O');
  function findSAN(pos, san) {
    const list = legal(pos), want = clean(san);
    return list.find((m) => clean(sanOf(pos, m, list)) === want) || null;
  }

  /* ---- tiny engine (used for the practice opponent after the book line ends) ---- */
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function evalSide(pos) {
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const p = pos.board[i];
      if (!p) continue;
      const t = p.toLowerCase(), w = p === p.toUpperCase(), r = i >> 3, f = i & 7;
      const cen = 7 - Math.abs(2 * f - 7) / 2 - Math.abs(2 * r - 7) / 2; // 0..6
      let v = VAL[t];
      if (t === 'n' || t === 'b') v += cen * 5;
      if (t === 'p') v += cen * 2 + (w ? 6 - r : r - 1) * 4;
      s += w ? v : -v;
    }
    return pos.turn === 'w' ? s : -s;
  }
  function search(pos, depth, alpha, beta) {
    const ms = legal(pos);
    if (!ms.length) return inCheck(pos) ? -100000 - depth : 0;
    if (!depth) return evalSide(pos);
    ms.sort((a, b) => (VAL[(b.cap || 'p').toLowerCase()] || 0) - (VAL[(a.cap || 'p').toLowerCase()] || 0) || 0);
    let best = -Infinity;
    for (const m of ms) {
      const sc = -search(play(pos, m), depth - 1, -beta, -alpha);
      if (sc > best) best = sc;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  function bestMove(pos, opts) {
    const { depth = 3, noise = 0 } = opts || {};
    let best = null, bs = -Infinity;
    for (const m of legal(pos)) {
      const sc = -search(play(pos, m), depth - 1, -Infinity, Infinity) + Math.random() * noise;
      if (sc > bs) { bs = sc; best = m; }
    }
    return best;
  }

  root.Chess = { initial, legal, play, inCheck, sanOf, findSAN, bestMove, sqName, col };
  if (typeof module !== 'undefined') module.exports = root.Chess;
})(typeof window !== 'undefined' ? window : globalThis);
