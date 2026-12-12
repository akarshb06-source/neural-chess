# Neural Chess

A cinematic, locally playable chess experience with an opponent that shows its thinking. Play as White against four personalities, all powered by Stockfish 17.1 Lite running in your browser. No account, paid API, or server-side engine is required.

## Get started

Requires Node.js 20.19+ or 22.12+ and npm. On macOS, double-click `Start Neural Chess.command`, then open the Local address it prints. Keep the Terminal window open while you play.

Or, in this folder:

```sh
npm install
npm run dev
```

Open the local address printed in the terminal (usually http://127.0.0.1:5173/). Click a white piece and then a highlighted destination. Choose a piece on promotion. The opponent considers up to four Stockfish candidate lines and explains the move it picks. Use **?** in the header for a quick guide.

```sh
npm test          # unit tests
npm run build     # production build, output in dist/
npm run preview   # serve a production build locally
```

Use a current browser with WebAssembly and Web Workers enabled. The engine files are served locally, including in production builds; don't open `index.html` directly as a file. The optional Google Fonts stylesheet requires an internet connection; system fonts are used if unavailable. The 3D board uses WebGL, with a keyboard-operable 2D fallback when WebGL is unavailable. Use a static host and deploy the contents of `dist/`. The Vite base is relative so a subdirectory deployment works.

## The personalities

Each personality searches the **same real position** with Stockfish MultiPV, then selects among legal lines within 1.25 pawns of its leading line when scores are comparable. The Attacker favors checks and captures; the Guardian favors castling and less exposed destinations; the Strategist favors the center, development, and castling; the Wildcard randomly picks an eligible line. These are lightweight, transparent heuristics, not separately trained models. Search depth is 12 ply (half-moves), so a turn may take longer on older devices.

Move explanations are deterministic templates based on the selected legal move, position, and engine output—not an LLM or a claim about Stockfish's internal reasoning. The displayed evaluation is from Black's perspective, in pawns (positive favors Black); mate scores are shown separately. The engine line is the selected principal variation, in chess notation, starting with Black's move. Destination attack is not necessarily an actual threat: it may be protected or tactically sound. Analysis is informational, not a guarantee of best play.

## Project layout

- `src/chessLogic.js`: parsing, selection, and fact-based explanations
- `src/engine.js`: isolated Stockfish worker and UCI lifecycle
- `src/Board3D.jsx`: original procedural 3D pieces, board, lighting and animation
- `src/main.jsx`, `src/styles.css`: interface and game state
- `public/engine/`: bundled browser engine and GPL license
- `public/pieces/`: chess piece artwork
- `src/chessLogic.test.js`: tests

## Credits and licensing

- **Stockfish.js 17.1 Lite single-thread** by Nathan Rugg / Chess.com and contributors, based on Stockfish. GPL-3.0; the license is in `public/engine/GPL-3.0.txt`. The bundled JS/WASM are unmodified `stockfish@17.1.0` npm assets. The npm package identifies upstream revision [`602fd7e1a571a2be71f242942db90483731f2a1f`](https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f) as its source. See `public/engine/NOTICE.txt` for the pinned source, build instructions, neural network, and checksums. Stockfish's GPL obligations apply when redistributing or deploying; make the complete corresponding source available and review those obligations before distribution.
- **Chess piece artwork:** Cburnett chess pieces from Lichess, https://github.com/lichess-org/lila/tree/master/public/piece/cburnett. The Cburnett set is distributed under GPL-3.0-or-later; see https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces. Artwork is unmodified.
- **chess.js** by Jeff Hlywa and contributors, BSD-2-Clause: https://github.com/jhlywa/chess.js.
- **Three.js**, **React**, **Vite**, **Vitest**, and **Lucide** are open source; see their package metadata for licenses. DM Sans and DM Serif Display are from Google Fonts, OFL-1.1.

This project is provided under GPL-3.0-or-later; see `LICENSE`. No endorsement by the named projects is implied.
