import { parseInfo, chooseCandidate } from './chessLogic';

// Each search owns its worker, so a reset or undo can cancel it cleanly.
export function analyze(fen, personality, onStatus) {
  const worker = new Worker(`${import.meta.env.BASE_URL}engine/stockfish-17.1-lite-single-03e3232.js`);
  const latest = new Map(); let settled = false; let timeout;
  let rejectPromise;
  const promise = new Promise((resolve, reject) => {
    rejectPromise = reject;
    timeout = setTimeout(() => { if (!settled) { settled = true; worker.terminate(); reject(new Error('The engine took too long to respond. Please try again.')); } }, 45000);
    worker.onerror = () => { if (!settled) { settled = true; clearTimeout(timeout); worker.terminate(); reject(new Error('Could not start Stockfish. Try reloading the page.')); } };
    worker.onmessage = ({data}) => {
      const line = String(data);
      if (line === 'uciok') { worker.postMessage('setoption name MultiPV value 4'); worker.postMessage('isready'); }
      else if (line === 'readyok') { onStatus?.('Finding a line'); worker.postMessage(`position fen ${fen}`); worker.postMessage('go depth 12'); }
      else if (line.startsWith('info ')) { const info = parseInfo(line); if (info) { const old = latest.get(info.rank); if (!old || info.depth >= old.depth) latest.set(info.rank, info); } }
      else if (line.startsWith('bestmove')) {
        if (settled) return; settled = true; clearTimeout(timeout); worker.terminate();
        const choice = chooseCandidate(fen, [...latest.values()], personality);
        if (choice) resolve(choice); else reject(new Error('Stockfish returned no usable move. Please try again.'));
      }
    };
    worker.postMessage('uci');
  });
  return { promise, cancel() { if (!settled) { settled = true; clearTimeout(timeout); worker.terminate(); rejectPromise(new Error('cancelled')); } } };
}
