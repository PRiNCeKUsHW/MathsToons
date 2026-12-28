/* Crystal cave: put out every number that is not prime, one family of multiples after the other. */
MT.games.cave = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, N = 50, GOLD = "255,196,80", ICE = "90,220,255", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], prime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }, small = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return i; return n; };
  let step = -1, phase = "", pt = 0, time = 0, dead = false, put = 0, bad = -1, badT = 0, press = -1, sel = [], wave = null;
  const cells = Array.from({ length: N + 1 }, (_, n) => ({ n, out: 0, gold: 0, f: 0 })); // out and gold run from 0 to 1, f is a flash

  const plan = (() => {
    const s = l => U.shuffle(l), big = pick([[51, 57, 53, 55], [63, 61, 69, 65], [77, 71, 75, 78], [87, 83, 81, 85], [91, 97, 93, 95]]);
    return [
      { do: "sieve", p: [2], secs: 50, say: "1 has only one factor, so it is not prime. Tap 1, then the multiples of 2 after 2.", eq: "Put out the multiples of 2" },
      { do: "sieve", p: [3], secs: 50, say: "Next is 3. Put out the multiples of 3 that still shine, but keep 3.", eq: "Put out the multiples of 3" },
      { do: "sieve", p: [5, 7], secs: 50, say: "Only three are left: multiples of 5 or 7. Keep 5 and 7.", eq: "Multiples of 5 and 7" },
      { do: "twins", secs: 60, say: "17 and 19 are twins: 2 apart. Tap two twins above 20.", eq: "Find prime twins" },
      { do: "big", n: s(big), secs: 60, say: "Now without the grid. Only one of these is prime. Try 3 and 7 too!", eq: "Which one is prime?" },
      { do: "ask", q: "Which of these three is prime?", right: "2", options: s(["1", "2", "9"]), hint: v => v === "1" ? "1 has only one factor. A prime has exactly two." : "9 = 3 \u00d7 3, so it has three factors: 1, 3 and 9.", secs: 40, ok: "2 has two factors, 1 and 2. It is the only even prime.", eq: "What is a prime?" }
    ];
  })(), now = () => plan[step], goes = n => { const q = now(); return n === 1 && step === 0 || q.p.some(p => n > p && n % p === 0); }, left = () => cells.filter(c => c.n && !c.gone && goes(c.n));

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, ask = q.do === "ask", top = side ? 82 : 122, low = side ? H - (ask ? 100 : 104) : H - (ask ? Math.min(196, H * .27) + 6 : 120), cols = side ? 13 : wide ? 10 : W > 560 ? 7 : 6, rows = Math.ceil(N / cols), cw = Math.min((W - (side ? 16 : 10)) / cols, wide && !side ? 112 : 104), ch = Math.min((low - top) / rows, cw * 1.04), w = Math.min(cw, ch * 1.45), x0 = W / 2 - cols * w / 2, y0 = top + ((low - top) - rows * ch) / 2;
    const at = n => ({ x: x0 + ((n - 1) % cols + .5) * w, y: y0 + (Math.floor((n - 1) / cols) + .5) * ch }), size = Math.min(w, ch) * .96; let big = [];
    if (q.do === "big") { const c = side || wide ? 4 : 2, b = Math.min((W - 24) / c, (low - top) / (4 / c), 210) * .94; big = q.n.map((n, i) => ({ n, x: W / 2 + (i % c - (c - 1) / 2) * b * 1.05, y: (top + low) / 2 + (Math.floor(i / c) - (4 / c - 1) / 2) * b * 1.05, s: b })); }
    return { W, H, side, wide, top, low, at, size, w, ch, big };
  }

  /* ---- the steps ---- */
  function begin(again) { const q = now(); pt = 0; phase = "come"; put = 0; bad = -1; sel = []; wave = null; press = -1; host.pips(plan.length, step); host.eq(q.eq); host.toast(""); if (again && q.do === "sieve") cells.forEach(c => { if (c.gone === step + 1) { c.gone = 0; } }); host.sound("whoosh"); }
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => { cells[2].f = 1; const a = geo().at(2); sparks.burst(a.x, a.y, 20, GOLD, 220); yes(q.ok); }, q.secs); host.toast(q.say, false, 0); host.clock.start(q.secs, late); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function off(n, quiet) { const c = cells[n], a = geo().at(n); c.gone = step + 1; if (!quiet) { host.sound("ice", n % 3); sparks.burst(a.x, a.y, 7, ICE, 130); } }
  function good() { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); }
  function slip(i, t) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.8; host.toast("Oops! " + t, true, 0); }
  function tapCell(n) {
    const q = now(), c = cells[n]; if (c.gone) { if (q.do === "twins") host.toast(n === 1 ? "1 is not prime. Tap a golden one." : n + " = " + small(n) + " \u00d7 " + n / small(n) + ". Tap a golden one.", true, 2200); return; }
    if (q.do === "sieve") {
      if (goes(n)) { off(n); put++; const l = left(); if (!l.length || put >= 6 && !(step === 0 && !cells[1].gone)) { good(); wave = { l: l.map(c => c.n), t: 0 }; phase = "wave"; pt = 0; host.toast(l.length ? "You have it! The others go out too." : "", false, 0); } else if (step === 0 && n === 1) host.toast("Right. Now 4, 6, 8 \u2026 all multiples of 2, but not 2 itself.", false, 0); return; }
      if (q.p.includes(n)) slip(n, n + " stays! It has only the factors 1 and " + n + "."); else slip(n, n + " is not a multiple of " + q.p.join(" or ") + "."); return;
    }
    if (q.do === "twins") { host.sound("pick"); if (sel.includes(n)) { sel = []; return; } sel.push(n); if (sel.length < 2) return; const [a, b] = sel.slice().sort((x, y) => x - y); if (b - a === 2 && a > 20) { good(); [a, b].forEach(v => { const p = geo().at(v); cells[v].f = 1; sparks.burst(p.x, p.y, 18, GOLD, 210); }); yes(a + " and " + b + " are twins: " + b + " \u2212 " + a + " = 2."); } else { slip(n, b - a === 2 ? "They are twins, but look above 20." : b + " \u2212 " + a + " = " + (b - a) + ". Twins are 2 apart."); sel = []; } }
  }

  /* ---- drawing ---- */
  function gem(g, x, y, s, c, o) { // o: chosen, bad
    const v = c.out, k = c.gold; if (v < 1) { const h = MT.calm ? 0 : .05 * Math.sin(time * 1.7 + c.n * 1.3); P.add(g, () => P.glow(g, x, y, s * (.82 + .3 * c.f), k > .5 ? GOLD : ICE, (.30 + h + .5 * c.f) * (1 - v))); }
    const im = v > .5 ? pics.out : k > .5 ? pics.prime : pics.live, z = s * (v > .5 ? .84 : 1 + .10 * c.f), sq = Math.max(.08, Math.abs(1 - 2 * (v > 0 && v < 1 ? v : k))); g.save(); g.translate(x, y); g.scale(sq, 1); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore();
    g.font = "800 " + s * (c.n > 99 ? .34 : .44) + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; if (v > .5) { g.fillStyle = "rgba(210,216,236,.55)"; g.fillText(c.n, x, y + s * .03); } else { g.lineWidth = s * .10; g.strokeStyle = k > .5 ? "rgba(92,38,0,.80)" : "rgba(2,38,66,.80)"; g.strokeText(c.n, x, y + s * .03); g.fillStyle = "#fff"; g.fillText(c.n, x, y + s * .03); }
    if (o) { g.lineWidth = Math.max(3, s * .06); g.strokeStyle = o === 2 ? "#ff5d73" : "#fff"; g.beginPath(); g.arc(x, y, s * .52, 0, 7); g.stroke(); }
  }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) bad = -1; const q = now();
      for (const c of cells) { c.out = U.clamp(c.out + (c.gone ? 1 : -1) * dt * 4, 0, 1); c.f = Math.max(0, c.f - dt * .8); const g = prime(c.n) && (step > 2 || step === 2 && phase === "yes" || step > 0 && c.n === 2 || step > 1 && c.n === 3 || step === 0 && phase === "yes" && c.n === 2 || step === 1 && phase === "yes" && c.n === 3); c.gold = U.clamp(c.gold + (g ? dt * 3 : 0), 0, 1); }
      if (phase === "come" && pt > (step ? .7 : 1.1)) ask();
      if (phase === "wave") { wave.t += dt; while (wave.l.length && wave.t > .07) { wave.t -= .07; off(wave.l.shift(), wave.l.length % 3 !== 0); } if (!wave.l.length && pt > .5) { const p = q.p; yes(step === 2 ? "Every crystal that still shines is a prime number!" : p[0] + " is prime. Its multiples are not: they have " + p[0] + " as a factor."); if (step === 2) { host.sound("win"); const G = geo(); cells.filter(c => prime(c.n)).forEach(c => { const a = G.at(c.n); c.f = 1; sparks.burst(a.x, a.y, 6, GOLD, 150); }); } else cells[p[0]].f = 1; } }
      if (phase === "yes" && pt > 2.9) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win("2, 3, 5, 7, 11, 13 \u2026"); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.deep, W, H, .5, .45, 1 + (MT.calm ? 0 : .015 + .015 * Math.sin(time * .2))); g.fillStyle = "rgba(2,6,16,.30)"; g.fillRect(0, 0, W, H);
      if (!MT.calm) P.add(g, () => { for (let i = 0; i < 16; i++) { const t = time * .05 + i * .43; P.glow(g, ((i * .618 + Math.sin(t) * .06 + 1) % 1) * W, H * ((i * .377 - t * .12 + 40) % 1), 4 + i % 3 * 2, i % 3 ? ICE : "200,120,255", .30 + .2 * Math.sin(time * 1.6 + i)); } });
      if (q.do === "big") G.big.forEach((b, i) => { const up = phase === "come" ? U.back(U.clamp(pt * 2.2 - i * .2, 0, 1)) : 1, won = phase === "yes" && prime(b.n); gem(g, b.x, b.y, b.s * up * (press === i ? .95 : 1), { n: b.n, out: phase === "yes" && !won ? 1 : 0, gold: won ? 1 : 0, f: won ? .6 : 0 }, bad === i ? 2 : 0); });
      else for (let n = 1; n <= N; n++) { const a = G.at(n), up = step === 0 && phase === "come" ? U.back(U.clamp(pt * 2.4 - n * .025, 0, 1)) : 1; if (up > 0) gem(g, a.x, a.y, G.size * up * (press === n ? .92 : 1), cells[n], bad === n ? 2 : sel.includes(n) ? 1 : 0); }
      if (step === 0 && phase === "play" && !cells[1].gone && pt > .8) { const a = G.at(1), c = (time % 1.1) / 1.1; P.finger(g, a.x + G.size * .15, a.y + G.size * .2, c > .4 && c < .75, 1); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      const G = geo(), q = now(); let i = -1; if (q.do === "big") i = G.big.findIndex(b => Math.hypot(px - b.x, py - b.y) < b.s * .52); else for (let n = 1; n <= N; n++) { const a = G.at(n); if (Math.abs(px - a.x) <= G.w / 2 && Math.abs(py - a.y) <= G.ch / 2) i = n; }
      if (type === "down") { press = phase === "play" && q.do !== "ask" ? i : -1; return; } if (type === "move") return; const p = press; press = -1; if (type !== "up" || p < 0 || p !== i || phase !== "play") return;
      if (q.do === "big") { const n = q.n[i]; if (prime(n)) { good(); const b = G.big[i]; sparks.burst(b.x, b.y, 26, GOLD, 260); yes(n + " has only two factors: 1 and " + n + "."); } else slip(i, n + " = " + small(n) + " \u00d7 " + n / small(n) + "."); } else tapCell(i);
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, p: q.p || [], moving: phase !== "play", left: q.p ? left().map(c => c.n) : [], stay: q.p ? cells.filter(c => c.n && !c.gone && !goes(c.n)).map(c => c.n) : [], live: cells.filter(c => c.n && !c.gone).map(c => c.n), big: G.big.map(b => ({ ...b, prime: prime(b.n) })), pos: Array.from({ length: N }, (_, i) => G.at(i + 1)), w: G.w, ch: G.ch, low: G.low, right: q.right || "", sel }; }
  };
};
