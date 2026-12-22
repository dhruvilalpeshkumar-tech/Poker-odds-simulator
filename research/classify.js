// Classify a hero hand on the flop or turn into a strategy category.
// Works in the browser (global PKC) and in Node.
const PKC = (() => {
  const PK = typeof module !== 'undefined' ? require('./engine.js') : globalThis.PK;
  const ST = m => { m = (m << 1) | ((m >> 12) & 1); for (let r = 12; r >= 3; r--) if (((m >> (r - 3)) & 31) === 31) return true; return false; };
  const mask = cs => cs.reduce((m, c) => m | (1 << (c >> 2)), 0);
  // ranks that would complete a straight using at least one hole card
  function straightOuts(hole, board) {
    const all = mask(hole.concat(board)), bm = mask(board);
    if (ST(all)) return 0;
    let n = 0;
    for (let r = 0; r < 13; r++) if (!(all >> r & 1) && ST(all | 1 << r) && !ST(bm | 1 << r)) n++;
    return n;
  }
  function flushDraw(hole, board) {
    for (let s = 0; s < 4; s++) {
      const n = hole.concat(board).filter(c => (c & 3) === s).length, hn = hole.filter(c => (c & 3) === s).length;
      if (n === 4 && hn > 0) return true;
    }
    return false;
  }
  const CATS = ['Monster', 'Overpair', 'Top pair, strong kicker', 'Top pair, weak kicker', 'Middle or low pair', 'Weak pair plus draw', 'Combo draw', 'Flush draw', 'Open ended straight draw', 'Gutshot straight draw', 'Two overcards', 'Nothing'];
  function classify(hole, board) {
    const cs = hole.concat(board), v = PK.ev(cs, cs.length), c = PK.cat(v);
    const br = board.map(x => x >> 2), top = Math.max(...br);
    const h1 = hole[0] >> 2, h2 = hole[1] >> 2;
    const bcount = r => br.filter(x => x === r).length;
    const fd = c < 5 && flushDraw(hole, board), so = c < 4 ? straightOuts(hole, board) : 0;
    const draw = fd || so >= 1;
    // monsters: straight or better, or two pair / trips that use a hole card
    if (c >= 4) return 0;
    if (c === 3 && (bcount(h1) >= 1 || bcount(h2) >= 1 || h1 === h2)) return 0;
    if (c === 2 && bcount(h1) && bcount(h2) && h1 !== h2) return 0;
    const pocket = h1 === h2;
    if (pocket && h1 > top) return 1;
    const tp = (bcount(h1) && h1 === top) || (bcount(h2) && h2 === top);
    if (tp) { const k = bcount(h1) && h1 === top ? h2 : h1; return k >= 9 ? 2 : 3; }
    const anyPair = pocket || bcount(h1) || bcount(h2);
    if (anyPair) return draw ? 5 : 4;
    if (fd && so >= 1) return 6;
    if (fd) return 7;
    if (so >= 2) return 8;
    if (so === 1) return 9;
    if (h1 > top && h2 > top) return 10;
    return 11;
  }
  const outsOf = (hole, board) => ({ flush: flushDraw(hole, board), straight: straightOuts(hole, board) });
  return { classify, CATS, outsOf };
})();
if (typeof module !== 'undefined') module.exports = PKC;
