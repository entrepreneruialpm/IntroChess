/* 20 openings: 10 as White, 10 as Black. `line` is the full game in SAN, White's first move first. */
(function (root) {
  const CATEGORIES = {
    w: [
      { id: 'open', emoji: '🔓', name: 'Open Games (1.e4 e5)', blurb: 'Fast development, a fight for the centre, and early tactics.' },
      { id: 'qp', emoji: '♟️', name: "Queen's Pawn (1.d4 d5)", blurb: 'Slow-building plans with solid pawn structures.' },
      { id: 'flank', emoji: '🏹', name: 'Flank Openings (1.c4 / 1.Nf3)', blurb: 'Flexible; control the centre from the side.' },
    ],
    b: [
      { id: 'sicilian', emoji: '🌋', name: 'Sicilian (1.e4 c5)', blurb: 'Unbalanced, sharp, and made for winning with Black.' },
      { id: 'solid', emoji: '🧱', name: 'Solid vs 1.e4 (…e6 / …c6 / …d5)', blurb: 'Challenge the e4 pawn with a sturdy pawn structure.' },
      { id: 'e5', emoji: '⚖️', name: 'Classical (1.e4 e5)', blurb: 'Mirror White and aim for equality.' },
      { id: 'dd', emoji: '🛡️', name: "Queen's Pawn (1.d4 d5)", blurb: 'Meet 1.d4 by holding the d5 square.' },
      { id: 'indian', emoji: '🐘', name: 'Indian Defences (1.d4 Nf6)', blurb: 'Let White build a centre, then strike at it.' },
    ],
  };

  const O = (side, cat, id, emoji, name, level, short, bestVs, line) => ({
    side, cat, id, emoji, name, level, short, bestVs, line: line.split(' '),
  });

  const OPENINGS = [
    // ---------- WHITE ----------
    O('w', 'open', 'italian', '🍝', 'Italian Game', 1, 'Aim the bishop at f7 and build a strong centre with c3 and d3.',
      'Players who answer 1.e4 with …e5, especially beginners and club players who like open, tactical positions.',
      'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O'),
    O('w', 'open', 'ruy', '🇪🇸', 'Ruy Lopez (Closed)', 2, 'Pressure the knight that guards e5, then play for a long, squeezing middlegame.',
      'Players who defend with …e5 and …Nc6. A favourite of strong players, so lots of material to learn.',
      'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'),
    O('w', 'open', 'scotch', '🥃', 'Scotch Game', 2, 'Open the centre at once with d4 and get active pieces.',
      '…e5 players who like quiet, closed play; it dodges the Berlin and gets open lines immediately.',
      'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6'),
    O('w', 'open', 'kingsgambit', '👑', "King's Gambit", 3, 'Sacrifice the f-pawn for a big centre and an open f-file.',
      'Passive or unprepared …e5 players; brilliant for fast, attacking chess and quick wins.',
      'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 Bc4 d5 exd5 Bd6'),
    O('w', 'open', 'vienna', '🎻', 'Vienna Gambit', 2, 'Knight to c3, then strike with f4 — an attacking Ruy-Lopez alternative.',
      '…e5 players who have studied the Ruy and the Italian but not the Vienna.',
      'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d3 Nxc3 bxc3 O-O'),
    O('w', 'qp', 'london', '🎡', 'London System', 1, 'The same easy setup every game: Bf4, e3, c3, Nd2, Bd3.',
      'Almost anyone who plays …d5 or …Nf6. The best low-theory choice when you want a reliable plan.',
      'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3 b6'),
    O('w', 'qp', 'qgd', '👸', "Queen's Gambit", 2, 'Offer a pawn on c4 to win the centre; Black can’t really keep it.',
      '…d5 players, especially those who go for …e6 or …c6 setups. A true classic for improving your positional play.',
      'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6'),
    O('w', 'qp', 'colle', '🧇', 'Colle System', 1, 'A compact setup with e3, Bd3 and c3, ready for a later e4 break.',
      '…d5 and …Nf6 players who let you build slowly and then attack on the kingside.',
      'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6 Nbd2 Bd6 O-O O-O'),
    O('w', 'flank', 'english', '🫖', 'English Opening', 2, 'Control d5 from the side and keep every option open.',
      '…e5 players (it becomes a Sicilian with colours reversed) and anyone who likes to walk into unfamiliar structures.',
      'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7'),
    O('w', 'flank', 'reti', '🍺', 'Réti Opening', 2, 'Fianchetto the bishop and strike the centre later with c4 or e4.',
      'Players who rely on memorised theory; very flexible and great against …d5.',
      'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3 O-O Nbd2 c5 e4 Nc6'),

    // ---------- BLACK ----------
    O('b', 'sicilian', 'najdorf', '🇦🇷', 'Sicilian Najdorf', 3, '…a6 gives you flexibility and ideas of …b5 and …e5.',
      'White players who go for the Open Sicilian (2.Nf3 and 3.d4). Sharp and ambitious: play it to win.',
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O'),
    O('b', 'sicilian', 'dragon', '🐉', 'Sicilian Dragon', 3, 'Fianchetto your bishop on g7 and breathe fire down the long diagonal.',
      'Aggressive White players (the Yugoslav Attack) — you’ll get a wild race of attacks.',
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6'),
    O('b', 'solid', 'french', '🥖', 'French Defence', 2, 'Hit the centre with …d5 and play on the queenside with …c5.',
      '1.e4 players who push forward aggressively — you get a rock-solid, counter-punching game.',
      'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5'),
    O('b', 'solid', 'caro', '🛡️', 'Caro-Kann', 1, 'Rock-solid pawn structure and a free-flowing light-squared bishop.',
      '1.e4 players of any kind. Great if you dislike sharp theory and prefer a healthy structure.',
      'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7'),
    O('b', 'solid', 'scandi', '❄️', 'Scandinavian Defence', 1, 'Take the centre pawn right away with …d5 and get easy development.',
      '1.e4 players who haven’t studied it. Very little theory; good for beginners.',
      'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6'),
    O('b', 'e5', 'petrov', '🪆', 'Petrov Defence', 2, 'Mirror White’s knight move and fight for equality with …Nf6.',
      '1.e4 players who open 2.Nf3. A safe, drawing-ish weapon when you need a solid result.',
      'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4 Nb4 Be2 O-O'),
    O('b', 'dd', 'slav', '🐻', 'Slav Defence', 2, 'Support d5 with …c6 and keep your light-squared bishop free.',
      '1.d4 players who go for the Queen’s Gambit (2.c4). Very solid, with plenty of counter-chances.',
      'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O'),
    O('b', 'indian', 'kid', '🐘', "King's Indian Defence", 3, 'Let White build a big centre, then smash it with …e5 and a kingside attack.',
      '1.d4 players who play 2.c4 and build a big pawn centre. Ideal if you like attacking.',
      'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7'),
    O('b', 'indian', 'nimzo', '📌', 'Nimzo-Indian Defence', 3, 'Pin the c3 knight with …Bb4 to stop White controlling e4.',
      '1.d4 players who go 2.c4 and 3.Nc3. Flexible and respected at every level.',
      'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6 a3 Bxc3 bxc3 dxc4 Bxc4 Qc7'),
    O('b', 'indian', 'grunfeld', '🦅', 'Grünfeld Defence', 3, 'Give White the centre, then attack it with pieces and …c5.',
      '1.d4 players who go 2.c4 and 3.Nc3 and love big pawn centres; hits back hard.',
      'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O'),
  ];

  root.OPENINGS = OPENINGS;
  root.CATEGORIES = CATEGORIES;
  if (typeof module !== 'undefined') module.exports = { OPENINGS, CATEGORIES };
})(typeof window !== 'undefined' ? window : globalThis);
