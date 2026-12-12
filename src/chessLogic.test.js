import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { chooseCandidate, explainMove, parseInfo, uciMove, describeScore } from './chessLogic';

describe('engine analysis', () => {
  it('parses UCI multipv scores and ignores partial lines', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 2 score cp -45 nodes 123 pv e7e5 g1f3')).toEqual({depth:12,rank:2,scoreType:'cp',score:-45,pv:['e7e5','g1f3']});
    expect(parseInfo('info string loading')).toBeNull();
    expect(parseInfo('info depth 10 multipv 1 score mate -3 pv e7e5').scoreType).toBe('mate');
  });
  it('preserves promotion and formats scores from the side-to-move view', () => {
    expect(uciMove('a7a8n')).toEqual({from:'a7',to:'a8',promotion:'n'});
    expect(describeScore({scoreType:'cp',score:-35})).toBe('−0.35');
    expect(describeScore({scoreType:'mate',score:-3})).toBe('facing mate in 3');
  });
  it('selects legal alternatives and explains the actual line', () => {
    const game = new Chess(); game.move('e4');
    const candidates = [
      {depth:12,rank:1,scoreType:'cp',score:10,pv:['e7e5','g1f3']},
      {depth:12,rank:2,scoreType:'cp',score:0,pv:['g8f6','b1c3']},
      {depth:12,rank:3,scoreType:'cp',score:-200,pv:['a7a6']},
      {depth:12,rank:4,scoreType:'cp',score:0,pv:['a1a8']},
    ];
    const pick=chooseCandidate(game.fen(), candidates, 'unpredictable',()=>.99);
    expect(pick.move.san).toBe('Nf6');
    const explanation=explainMove(game.fen(),pick,'unpredictable');
    expect(explanation.text).toContain('knight to f6');
    expect(explanation.text).toContain('candidate #2');
    expect(explanation.variation).toBe('Nf6  Nc3');
  });
  it('respects checkmate and draw rules in chess.js',()=>{
    const game=new Chess(); ['f3','e5','g4','Qh4#'].forEach(x=>game.move(x));
    expect(game.isCheckmate()).toBe(true);
    expect(game.turn()).toBe('w');
  });
});
