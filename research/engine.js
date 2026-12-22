// Texas Hold'em engine: 7 card evaluator and Monte Carlo equity.
// Card id 0..51: rank = id >> 2 (0 = 2 ... 12 = A), suit = id & 3.
const PK = (() => {
  const B = 1 << 20;
  const cnt = new Int8Array(13), sm = new Int32Array(4), sc = new Int8Array(4);
  function straightTop(m) {
    m = (m << 1) | ((m >> 12) & 1);
    for (let r = 12; r >= 3; r--) if (((m >> (r - 3)) & 31) === 31) return r;
    return -1;
  }
  function top(m, k) {
    let v = 0, n = 0;
    for (let r = 12; r >= 0 && n < k; r--) if ((m >> r) & 1) { v = v * 16 + r; n++; }
    while (n < k) { v *= 16; n++; }
    return v;
  }
  // c: array of card ids, n: how many to use
  function ev(c, n) {
    cnt.fill(0); sm.fill(0); sc.fill(0);
    let all = 0;
    for (let i = 0; i < n; i++) {
      const x = c[i], r = x >> 2, s = x & 3;
      cnt[r]++; sm[s] |= 1 << r; sc[s]++; all |= 1 << r;
    }
    for (let s = 0; s < 4; s++) if (sc[s] >= 5) {
      const st = straightTop(sm[s]);
      if (st >= 0) return 8 * B + st;
      return 5 * B + top(sm[s], 5);
    }
    let q = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
    for (let r = 12; r >= 0; r--) {
      const k = cnt[r];
      if (k === 4) q = r;
      else if (k === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; }
      else if (k === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; }
    }
    if (q >= 0) return 7 * B + q * 16 + top(all & ~(1 << q), 1);
    if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return 6 * B + t1 * 16 + Math.max(t2, p1);
    const st = straightTop(all);
    if (st >= 0) return 4 * B + st;
    if (t1 >= 0) return 3 * B + t1 * 256 + top(all & ~(1 << t1), 2);
    if (p2 >= 0) return 2 * B + p1 * 256 + p2 * 16 + top(all & ~((1 << p1) | (1 << p2)), 1);
    if (p1 >= 0) return 1 * B + p1 * 4096 + top(all & ~(1 << p1), 3);
    return top(all, 5);
  }
  const cat = v => Math.floor(v / B);

  // 169 starting hand classes. index: pair r -> r*13+r; suited hi>lo -> hi*13+lo; offsuit -> lo*13+hi
  function cls(a, b) {
    let r1 = a >> 2, r2 = b >> 2;
    if (r1 < r2) { const t = r1; r1 = r2; r2 = t; }
    if (r1 === r2) return r1 * 13 + r1;
    return (a & 3) === (b & 3) ? r1 * 13 + r2 : r2 * 13 + r1;
  }

  // Monte Carlo. hole: [a,b]; board: known board cards (0..5); opp: opponents;
  // model: null (any two cards) or an array of Uint8Array(169) masks. Each opponent in each
  // simulated game gets one mask picked at random from the array, so a mixed array means
  // every game has opponents of random tightness.
  // flopRank: optional rank (0..12); with an empty board, only flops holding that rank count.
  function sim(hole, board, opp, iters, model, flopRank) {
    const fr = flopRank == null || board.length ? -1 : flopRank;
    const dead = new Uint8Array(52);
    hole.forEach(c => dead[c] = 1); board.forEach(c => dead[c] = 1);
    const deck = [];
    for (let c = 0; c < 52; c++) if (!dead[c]) deck.push(c);
    const L = deck.length, used = new Int32Array(52);
    // each mask becomes a flat list of allowed (a,b) card pairs that avoid the known cards
    const lists = model ? model.map(m => {
      const l = [];
      for (let a = 0; a < 52; a++) if (!dead[a]) for (let b = a + 1; b < 52; b++) if (!dead[b] && m[cls(a, b)]) l.push(a, b);
      return l;
    }) : null;
    const h = new Int32Array(7), o = new Int32Array(7), bc = new Int32Array(5);
    const k = board.length;
    for (let i = 0; i < k; i++) { h[2 + i] = board[i]; o[2 + i] = board[i]; }
    h[0] = hole[0]; h[1] = hole[1];
    const oc = new Int32Array(opp * 2);
    let win = 0, tie = 0, share = 0;
    const cats = new Float64Array(9);
    const draw = st => { let c; do c = deck[(Math.random() * L) | 0]; while (used[c] === st); used[c] = st; return c; };
    for (let it = 1; it <= iters; it++) {
      // opponents first (ranges apply to their hole cards only), then the board
      for (let p = 0; p < opp; p++) {
        const l = lists ? lists[(Math.random() * lists.length) | 0] : null;
        let a = -1, b = -1;
        if (l && l.length) {
          const n = l.length >> 1;
          for (let t = 0; t < 400; t++) {
            const j = ((Math.random() * n) | 0) * 2, x = l[j], y = l[j + 1];
            if (used[x] !== it && used[y] !== it) { a = x; b = y; break; }
          }
        }
        if (a < 0) { a = draw(it); b = draw(it); } else { used[a] = it; used[b] = it; }
        oc[2 * p] = a; oc[2 * p + 1] = b;
      }
      for (let tries = 0; ; tries++) {
        for (let i = k; i < 5; i++) { const c = draw(it); bc[i] = c; h[2 + i] = c; o[2 + i] = c; }
        if (fr < 0 || tries > 200 || (h[2] >> 2) === fr || (h[3] >> 2) === fr || (h[4] >> 2) === fr) break;
        for (let i = k; i < 5; i++) used[bc[i]] = 0;
      }
      const hv = ev(h, 7);
      cats[cat(hv)]++;
      let best = -1, nb = 0;
      for (let p = 0; p < opp; p++) {
        o[0] = oc[2 * p]; o[1] = oc[2 * p + 1];
        const v = ev(o, 7);
        if (v > best) { best = v; nb = 1; } else if (v === best) nb++;
      }
      if (hv > best) win++;
      else if (hv === best) { tie++; share += 1 / (nb + 1); }
    }
    return { win: win / iters, tie: tie / iters, lose: 1 - (win + tie) / iters, eq: (win + share) / iters, cats: Array.from(cats, x => x / iters) };
  }
  return { ev, cat, cls, sim, B };
})();
globalThis.PK = PK;
if (typeof module !== 'undefined') module.exports = PK;
