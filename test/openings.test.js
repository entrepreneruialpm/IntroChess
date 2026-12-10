const Chess = require('../chess.js');
const { OPENINGS } = require('../openings.js');
let bad = 0;
for (const o of OPENINGS) {
  let pos = Chess.initial();
  for (let i = 0; i < o.line.length; i++) {
    const m = Chess.findSAN(pos, o.line[i]);
    if (!m) { console.log(`✗ ${o.name}: illegal "${o.line[i]}" at ply ${i + 1}`); bad++; break; }
    pos = Chess.play(pos, m);
  }
}
const n = (s) => OPENINGS.filter((o) => o.side === s).length;
console.log(`white=${n('w')} black=${n('b')} total=${OPENINGS.length}`);
// perft sanity for the rules engine
const perft = (p, d) => (d ? Chess.legal(p).reduce((s, m) => s + perft(Chess.play(p, m), d - 1), 0) : 1);
const pf = perft(Chess.initial(), 3);
console.log('perft(3) =', pf, pf === 8902 ? 'ok' : 'WRONG');
if (pf !== 8902) bad++;
console.log(bad ? `${bad} problem(s)` : 'all openings legal');
process.exit(bad ? 1 : 0);
