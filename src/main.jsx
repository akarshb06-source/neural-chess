import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Chess } from 'chess.js';
import { ArrowRight, Check, ChevronDown, CircleHelp, Cpu, RotateCcw, Sparkles, Undo2, Volume2, X } from 'lucide-react';
import { PERSONALITIES, explainMove } from './chessLogic';
import { analyze } from './engine';
import Board3D from './Board3D';
import './styles.css';

const files = 'abcdefgh';
const base = import.meta.env.BASE_URL;
function pieceUrl(p) { return `${base}pieces/${p.color}${p.type.toUpperCase()}.svg`; }
function statusText(game, thinking) {
  if (game.isCheckmate()) return game.turn() === 'w' ? 'Checkmate · AI wins' : 'Checkmate · You win';
  if (game.isStalemate()) return 'Draw by stalemate';
  if (game.isThreefoldRepetition()) return 'Draw by repetition';
  if (game.isInsufficientMaterial()) return 'Draw · insufficient material';
  if (game.isDraw()) return 'Game drawn';
  if (thinking) return 'Opponent is thinking';
  return game.isCheck() ? 'Check · your move' : 'Your move';
}
function App() {
  const game = useRef(new Chess());
  const [revision, setRevision] = useState  (0);
  const [selected, setSelected] = useState(null);
  const [personality, setPersonality] = useState('strategic');
  const [thinking, setThinking] = useState(false);
  const [engineState, setEngineState] = useState('Ready to play');
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [promotion, setPromotion] = useState(null);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [lastMove, setLastMove] = useState(null);
  const [muted, setMuted] = useState(true);
  const [retry, setRetry] = useState(0);
  const p = PERSONALITIES[personality];
  const chess = game.current;
  const moves = chess.history({ verbose: true });
  const rows = [];
  for (let i=0; i<moves.length; i+=2) rows.push([moves[i], moves[i+1]]);
  const legal = selected ? chess.moves({ square:selected, verbose:true }) : [];
  function update() { setRevision(v=>v+1); }
  function sound() {
    if (muted) return;
    try { const ctx = new AudioContext(); const osc=ctx.createOscillator(); const gain=ctx.createGain(); osc.type='sine'; osc.frequency.setValueAtTime(420,ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(180,ctx.currentTime+.08); gain.gain.setValueAtTime(.04,ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12); osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime+.12); osc.onended=()=>ctx.close(); } catch { /* audio is optional */ }
  }
  useEffect(() => {
    if (game.current.turn() !== 'b' || game.current.isGameOver()) return;
    let live = true; const fen = game.current.fen(); setThinking(true); setError(''); setEngineState('Waking up Stockfish');
    const search = analyze(fen, personality, setEngineState);
    search.promise.then(candidate => {
      if (!live || game.current.fen() !== fen) return;
      const explanation = explainMove(fen,candidate,personality);
      const move = game.current.move({from:candidate.move.from,to:candidate.move.to,promotion:candidate.move.promotion});
      setLastMove({from:move.from,to:move.to}); setAnalysis(explanation); setThinking(false); setEngineState('Analysis complete'); update();
    }).catch(e => { if (live && e.message !== 'cancelled') { setThinking(false); setEngineState('Engine unavailable'); setError(e.message); } });
    return () => { live=false; search.cancel(); };
  }, [revision, personality, retry]);
  function commit(from,to,piece='q') {
    try { const m=game.current.move({from,to,promotion:piece}); if (!m) return; setSelected(null); setPromotion(null); setLastMove({from:m.from,to:m.to}); setAnalysis(null); sound(); update(); } catch { setSelected(null); }
  }
  function squareClick(square) {
    if (thinking || chess.turn() !== 'w' || chess.isGameOver() || promotion) return;
    const piece=chess.get(square);
    if (selected && legal.some(m=>m.to===square)) {
      if (legal.some(m=>m.to===square && m.promotion)) setPromotion({from:selected,to:square});
      else commit(selected,square);
    } else if (piece?.color === 'w') setSelected(square===selected?null:square);
    else setSelected(null);
  }
  function newGame() {
    if (moves.length && !window.confirm('Start a new game? Your current game will be lost.')) return;
    game.current=new Chess(); setLastMove(null); setSelected(null); setAnalysis(null); setError(''); setThinking(false); setPromotion(null); setEngineState('Ready to play'); update();
  }
  function undo() {
    if (!game.current.history().length) return;
    game.current.undo(); if (game.current.turn()==='b') game.current.undo();
    const h=game.current.history({verbose:true}); const m=h[h.length-1]; setLastMove(m?{from:m.from,to:m.to}:null); setSelected(null); setPromotion(null); setAnalysis(null); setError(''); setThinking(false); setEngineState('Ready to play'); update();
  }
  function changePersonality(key) {
    if (key===personality) { setMenu(false); return; }
    if (moves.length && !window.confirm('Changing opponents starts a new game. Continue?')) return;
    game.current=new Chess(); setLastMove(null); setSelected(null); setAnalysis(null); setError(''); setThinking(false); setPromotion(null); setEngineState('Ready to play'); setPersonality(key); setMenu(false); update();
  }
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Neural Chess home"><span className="brand-mark"><span>♞</span></span><span>NEURAL<span className="brand-light">CHESS</span></span></a><div className="top-center"><span className="top-dot"/> THE THINKING GAME <span className="top-divider"/> <span className="top-muted">A NEW KIND OF OPPONENT</span></div><div className="top-actions"><button className="icon-button" onClick={()=>setMuted(!muted)} aria-label={muted?'Turn sound on':'Turn sound off'} title={muted?'Turn sound on':'Turn sound off'}><Volume2 size={17}/><span className={muted?'mute-mark':''}/></button><button className="icon-button" onClick={()=>setHelp(true)} aria-label="How to play"><CircleHelp size={18}/></button><span className="top-line"/><span className="avatar">NC</span></div></header>
    <main id="top" className="workspace"><div className="intro"><div><div className="eyebrow"><span className="spark">✳</span> A GAME OF INTELLIGENCE <span className="eyebrow-line"/></div><h1>Every move <em>has a mind.</em></h1><p>Play beautifully. Think deeper. Discover the game within the game.</p></div><div className="intro-index"><span>THE NEURAL SERIES</span><strong>{String(Object.keys(PERSONALITIES).indexOf(personality)+1).padStart(2,'0')} <i>/</i> 04</strong></div></div>
      <div className="layout"><section className="board-section" aria-label="Chess game"><div className="board-top"><div className="player"><div className="player-avatar ai-avatar"><span>{p.icon}</span></div><div><div className="player-name">{p.name} <span className="ai-tag">AI</span></div><div className="player-sub"><span className="live-dot"/> {thinking?engineState.toUpperCase():'STOCKFISH 17.1 · LITE'}</div></div></div><div className="player-side">BLACK <span>●</span></div></div>
        <div className="board-stage"><div className="stage-glow"/><Board3D fen={chess.fen()} selected={selected} legal={legal.map(m=>m.to)} lastMove={lastMove} onSquare={squareClick}/><div className="board-accessible"><div className="board-grid" role="grid" aria-label="Chess board, white at bottom">{Array.from({length:64},(_,i)=>{const file=i%8, rank=8-Math.floor(i/8), sq=files[file]+rank, piece=chess.get(sq); const isLegal=legal.some(m=>m.to===sq); const light=(file+rank)%2===1; return <button key={sq} role="gridcell" aria-label={`${sq}${piece?` ${piece.color==='w'?'white':'black'} ${{p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}[piece.type]}`:''}${isLegal?' legal move':''}`} aria-selected={selected===sq} onClick={()=>squareClick(sq)} className={`square ${light?'light':'dark'} ${selected===sq?'selected':''} ${lastMove && (lastMove.from===sq||lastMove.to===sq)?'last':''} ${isLegal?'legal':''}`}>{file===0 && <span className="coord rank">{rank}</span>}{rank===1 && <span className="coord file">{files[file]}</span>}{isLegal && <span className={piece?'legal-ring':'legal-dot'}/ >}{piece && <img draggable="false" className={`piece ${piece.color==='w'?'white-piece':'black-piece'}`} src={pieceUrl(piece)} alt=""/>}</button>})}</div></div></div>
        <div className="board-bottom"><div className="player"><div className="player-avatar human-avatar">YOU</div><div><div className="player-name">You <span className="you-tag">PLAYER</span></div><div className="player-sub">PLAYING AS WHITE</div></div></div><div className="board-status"><span className={thinking?'pulse-dot':'status-dot'}/>{statusText(chess,thinking)}</div></div>
        <div className="controls"><button onClick={undo} disabled={!moves.length} className="control-button"><Undo2 size={15}/> Undo move</button><span className="control-separator"/><button onClick={newGame} className="control-button"><RotateCcw size={15}/> New game</button><span className="control-hint">SELECT A PIECE TO SEE LEGAL MOVES</span></div>
      </section>
      <aside className="sidebar"><div className="panel opponent-panel"><div className="panel-heading"><span>YOUR OPPONENT</span><span className="tiny-index">{String(Object.keys(PERSONALITIES).indexOf(personality)+1).padStart(2,'0')} / 04</span></div><div className="opponent-identity"><div className="opponent-emblem" style={{'--personality':p.color}}><div>{p.icon}</div></div><div className="opponent-title"><div className="opponent-kicker" style={{color:p.color}}>{p.label} PERSONALITY</div><h2>{p.name}</h2><p>{p.subtitle}</p></div></div><p className="opponent-description">{p.description}</p><div className="menu-wrap"><button className="choose-button" onClick={()=>setMenu(!menu)} aria-expanded={menu}>Change opponent <ChevronDown size={15} className={menu?'rotate':''}/></button>{menu && <div className="opponent-menu">{Object.entries(PERSONALITIES).map(([key,item])=><button key={key} onClick={()=>changePersonality(key)}><span className="menu-symbol" style={{color:item.color}}>{item.icon}</span><span><strong>{item.name}</strong><small>{item.subtitle}</small></span>{personality===key && <Check size={15}/>}</button>)}</div>}</div></div>
        <div className="panel insight-panel"><div className="panel-heading"><span><Sparkles size={14}/> INSIDE THE AI'S MIND</span><span className="insight-live">● LIVE INSIGHT</span></div><div className="insight-content"><div className="quote-mark">“</div>{analysis ? <><p className="insight-quote">{analysis.text}</p><div className="analysis-meta"><div><span>ENGINE EVAL <CircleHelp size={11}/></span><strong>{analysis.evaluation}</strong><small>Black's perspective</small></div><div><span>SEARCH DEPTH</span><strong>{analysis.depth} <small>ply</small></strong><small>Candidate #{analysis.rank}</small></div></div><div className="variation"><span>ENGINE LINE</span><strong>{analysis.variation}</strong></div></> : <><p className="insight-quote placeholder">{thinking?'I’m looking a few moves ahead. Every position has a story.':'Your next move starts the conversation.'}</p><p className="insight-sub">{thinking?'Reading the board and weighing possibilities.':'Make your first move to see how your opponent thinks.'}</p><div className="insight-divider"/><div className="waiting"><span className="waiting-icon"><Sparkles size={15}/></span><div><strong>Thoughtful by design</strong><small>Real engine analysis, explained simply.</small></div></div></>}{error && <div className="error" role="alert">{error} <button onClick={()=>setRetry(v=>v+1)}>Retry</button></div>}</div><div className="insight-footer"><Cpu size={13}/> POWERED BY STOCKFISH <span>✦</span> NO API KEY NEEDED</div></div>
        <div className="panel moves-panel"><div className="panel-heading"><span>THE GAME SO FAR</span><span className="move-count">{moves.length ? `${String(moves.length).padStart(2,'0')} PLY`:'MOVE HISTORY'}</span></div>{rows.length ? <div className="move-list">{rows.map(([w,b],i)=><div className="move-row" key={i}><span>{String(i+1).padStart(2,'0')}</span><strong>{w.san}</strong><strong>{b?.san || '—'}</strong></div>)}</div> : <div className="empty-moves"><span className="empty-lines">≋</span><span>Your story begins with a move.</span></div>}</div>
      </aside></div><footer><div>DESIGNED FOR THE CURIOUS MIND <span>✳</span></div><div>NOT JUST A GAME. A CONVERSATION.</div></footer></main>
    {promotion && <div className="modal-backdrop"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="promotion-title"><div className="modal-top"><span>PROMOTION</span><button onClick={()=>setPromotion(null)} aria-label="Close"><X size={18}/></button></div><h2 id="promotion-title">Choose your piece</h2><p>Your pawn has reached the other side.</p><div className="promotion-options">{['q','r','b','n'].map(x=><button key={x} onClick={()=>commit(promotion.from,promotion.to,x)} aria-label={`Promote to ${{q:'queen',r:'rook',b:'bishop',n:'knight'}[x]}`}><img src={pieceUrl({color:'w',type:x})} alt=""/></button>)}</div></div></div>}
    {help && <div className="modal-backdrop" onClick={()=>setHelp(false)}><div className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e=>e.stopPropagation()}><div className="modal-top"><span>THE BASICS</span><button onClick={()=>setHelp(false)} aria-label="Close"><X size={18}/></button></div><h2 id="help-title">A more thoughtful game.</h2><p>You play White. Select a piece, then select a highlighted square. Stockfish replies as your chosen opponent and shares the facts behind its move.</p><div className="help-rule"><span>01</span><div><strong>Four minds, one engine</strong><p>Personalities pick from strong engine candidates using different simple preferences. They are styles, not separate trained models.</p></div></div><div className="help-rule"><span>02</span><div><strong>Know the numbers</strong><p>Evaluation is from Black's perspective, in pawns. Positive favors Black; negative favors White. Depth counts half-moves, or ply.</p></div></div><div className="help-rule"><span>03</span><div><strong>Play at your pace</strong><p>Undo takes back a full turn. Change opponents or start a new game whenever you want.</p></div></div><button className="primary-button" onClick={()=>setHelp(false)}>Let's play <ArrowRight size={16}/></button></div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
