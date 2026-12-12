import { Chess } from 'chess.js';

export const PERSONALITIES = {
  aggressive: { name: 'The Attacker', subtitle: 'Tactical & relentless', description: 'Looks for forcing moves and opportunities to strike.', color: '#dfaa7b', label: 'AGGRESSIVE', icon: '✦' },
  defensive: { name: 'The Guardian', subtitle: 'Solid & resilient', description: 'Values a secure position and measured exchanges.', color: '#95b8a9', label: 'DEFENSIVE', icon: '◇' },
  strategic: { name: 'The Strategist', subtitle: 'Patient & precise', description: 'Builds a position with an eye on the center.', color: '#ae9ed0', label: 'STRATEGIC', icon: '♜' },
  unpredictable: { name: 'The Wildcard', subtitle: 'Inventive & unexpected', description: 'Explores alternatives beyond the engine’s first choice.', color: '#e6b56c', label: 'UNPREDICTABLE', icon: '✳' },
};

export function parseInfo(line) {
  const match = line.match(/\bdepth (\d+).*?\bmultipv (\d+).*?\bscore (cp|mate) (-?\d+).*?\bpv (.+)$/);
  if (!match) return null;
  return { depth: +match[1], rank: +match[2], scoreType: match[3], score: +match[4], pv: match[5].trim().split(/\s+/) };
}
export function uciMove(uci) { return { from: uci.slice(0,2), to: uci.slice(2,4), ...(uci[4] ? { promotion: uci[4] } : {}) }; }
export function describeScore(candidate) {
  if (candidate.scoreType === 'mate') return candidate.score > 0 ? `mate in ${candidate.score}` : `facing mate in ${Math.abs(candidate.score)}`;
  const n = candidate.score / 100;
  return `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}`;
}
export function chooseCandidate(fen, candidates, personality, random = Math.random) {
  const legal = candidates.map(c => {
    const chess = new Chess(fen); let move;
    try { move = chess.move(uciMove(c.pv[0])); } catch { return null; }
    if (!move) return null;
    const center = ['d4','e4','d5','e5'].includes(move.to) ? 1 : 0;
    const develop = ['n','b'].includes(move.piece) && ['1','8'].includes(move.from[1]) ? 1 : 0;
    const kingSafe = move.san.startsWith('O-O') ? 1 : 0;
    const checking = move.san.includes('+') || move.san.includes('#') ? 1 : 0;
    const capture = move.captured ? 1 : 0;
    const material = {p:1,n:3,b:3,r:5,q:9,k:0};
    const recaptureRisk = chess.isAttacked(move.to, chess.turn()) ? (material[move.piece] || 0) : 0;
    return { ...c, move, center, develop, kingSafe, checking, capture, recaptureRisk };
  }).filter(Boolean).sort((a,b) => a.rank-b.rank);
  if (!legal.length) return null;
  // Keep personality choices within 1.25 pawns of the leading candidate, when comparable.
  const best = legal[0];
  const eligible = legal.filter(c => c.rank === 1 || (c.scoreType === 'cp' && best.scoreType === 'cp' && c.score >= best.score - 125));
  if (personality === 'unpredictable') return eligible[Math.floor(random() * eligible.length)];
  const utility = c => {
    const base = c.scoreType === 'cp' ? (c.score - (best.scoreType === 'cp' ? best.score : c.score)) / 100 : (c.rank === 1 ? 0 : -1);
    if (personality === 'aggressive') return base + c.checking * 1.2 + c.capture * .8 + c.center * .2;
    if (personality === 'defensive') return base + c.kingSafe * 1.4 - c.recaptureRisk * .22 + c.capture * .15;
    return base + c.center * .65 + c.develop * .55 + c.kingSafe * .35;
  };
  return eligible.reduce((a,b) => utility(b) > utility(a) ? b : a);
}
export function explainMove(fen, candidate, personality) {
  const c = candidate; const move = c.move;
  const name = {p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}[move.piece];
  let action = move.san.startsWith('O-O') ? 'I castle to bring my king toward safety and connect my rook.' : `I move my ${name} to ${move.to}${move.captured ? `, capturing your ${{p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen'}[move.captured]}` : ''}.`;
  const facts = [];
  if (c.checking) facts.push('It gives check');
  if (c.center) facts.push('It occupies a central square');
  if (c.develop) facts.push('It develops a piece from its starting rank');
  if (c.recaptureRisk) facts.push('The destination is attacked, so the piece may be challenged');
  const preference = {aggressive:'I favor forcing chances', defensive:'I favor solidity', strategic:'I favor development and central control', unpredictable:'I am willing to explore another viable line'}[personality];
  const chess = new Chess(fen); const line = [];
  for (const uci of c.pv.slice(0, 4)) { try { const m = chess.move(uciMove(uci)); if (!m) break; line.push(m.san); } catch { break; } }
  return { text: `${action} ${facts.length ? facts.join('. ') + '. ' : ''}${preference}; this was Stockfish’s candidate #${c.rank} at depth ${c.depth}.`, variation: line.join('  '), evaluation: describeScore(c), depth: c.depth, rank: c.rank, scoreType:c.scoreType };
}
