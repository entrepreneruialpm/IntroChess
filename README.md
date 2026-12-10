# IntroChess ♞

A phone-installable (PWA) trainer for 20 chess openings — 10 as White, 10 as Black. No build step, no dependencies, works offline.

**How it works**
- Pick **White** or **Black**; openings are grouped by family (Open Games, Sicilian, Indian Defences, …), each with its own emoji and a "Best against" note.
- Play your side of the book line; the app plays the opponent's replies. A wrong move shakes the board and doesn't count.
- When the line is finished a pop-up offers **Start over** or **Continue 5 more moves** (free play against a small built-in engine; repeatable).
- **Show next move** switch: previews the move with the piece at 50% opacity (green square = piece to move).
- Stars (★) track clean runs (no mistakes, no hint). A **Suggested next** card picks the next opening to learn from what you've mastered (same family / shared first moves).
- Openings that share a start (e.g. Najdorf / Dragon) say so on their screen.

**Run locally:** `python3 -m http.server` then open http://localhost:8000. **Tests:** `node test/openings.test.js`.

**Install on a phone:** it must be served over HTTPS. Push to `main` and enable *Settings → Pages → Source: GitHub Actions* (workflow included), open the URL on your phone, then *Share → Add to Home Screen* (iOS Safari) or *⋮ → Install app* (Android Chrome).

Edit openings in `openings.js` (SAN lines, White's first move first); the test checks every line is legal.
