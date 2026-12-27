/* Mirror lake: numbers that read the same from both ends, and turning a number round to add it. */
MT.games.mirror = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,206,110", RED = "255,96,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), turn = s => [...String(s)].reverse().join("");
  let step = -1, phase = "", pt = 0, time = 0, cells = [], at = 0, bad = 0, badPair = null, tapped = null, round = 0, dead = false, wait = null; const rings = [];

  /* cells: "?" is a gap; a digit that is given stays; ":" and "+" stand without a tile */
  const plan = (() => {
    const d = U.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), e = U.shuffle([2, 3, 4, 5, 6, 7, 8]), a = pick([1, 2, 3, 4]), b = pick([1, 3, 5, 7, 9].filter(v => v !== a && v !== a * 2)), t = pick([["10:01", "11:11", "10:10", "11:01"], ["11:11", "12:21", "11:21", "12:12"], ["2:52", "3:03", "2:58", "3:30"], ["4:54", "5:05", "4:59", "5:40"], ["7:57", "8:08", "7:59", "8:10"], ["12:21", "1:01", "12:51", "1:10"]]);
    const one = pick([[4, 7], [2, 9], [3, 8], [5, 6], [6, 5], [8, 3], [2, 6], [3, 5], [1, 7]]).join(""), two = pick([[5, 7], [7, 5], [4, 8], [8, 4], [3, 9], [9, 3], [5, 8], [8, 5], [6, 7], [7, 6], [4, 9]]).join("");
    return [
      { do: "fill", show: [d[0], d[1], d[2], "?", d[0]], full: [d[0], d[1], d[2], d[1], d[0]], pads: U.shuffle([d[1], d[2], d[0]]), secs: 35, title: "Same from both ends", ask: "This number must read the same from left and from right. What is missing?" },
      { do: "fill", show: [e[0], e[1], e[2], "?", "?", "?"], full: [e[0], e[1], e[2], e[2], e[1], e[0]], pads: U.shuffle([e[0], e[1], e[2], e[3]]), secs: 40, title: "Build the other half", ask: "Fill the gaps from left to right. The two halves are mirror twins." },
      { do: "fill", show: [b, a, "?", "?", "?"], full: [b, a, a * 2, a, b], pads: U.shuffle([...new Set([b, a, a * 2, a * 2 + 1, Math.max(0, a * 2 - 1)])].slice(0, 5)), secs: 45, title: "Who am I?", ask: "I read the same both ways. My middle digit is double the one next to it." },
      { do: "ask", show: [...t[0]], title: "Mirror time", secs: 35, q: "It is " + t[0] + ". Which time reads the same both ways next?", right: t[1], options: U.shuffle(t.slice(1)), hint: v => v + " backwards is " + turn(v.replace(":", "")).replace(/(\d\d)$/, ":$1") + ".", after: [...t[1]], yes: t[1] + " reads the same both ways." },
      { do: "add", n: one, title: "Turn it and add", secs: 40 },
      { do: "add", n: two, title: "Turn it and add again", secs: 45 }
    ];
  })();
  const now = () => plan[step], gapAt = () => cells.findIndex(c => c.gap && c.s === "?"), tile = c => /[\d?]/.test(c.s), mirror = s => { const t = String(s); return t === turn(t); };
  const set = (l, fresh) => { cells = l.map((s, i) => ({ s: String(s), gap: s === "?", in: fresh ? 0 : 1, wait: i * .07, lit: 0 })); };

  function geo() {
    const W = host.W, H = host.H, q = now(), A = P.area(host, true), side = A.side, wide = W > H * 1.05, w = cells.reduce((a, c) => a + (tile(c) ? 1.08 : .56), 0), s = Math.min((Math.min(W, 1000) - 20) / Math.max(w, 5.4), A.h * (side ? .31 : wide ? .32 : .22), 132), y = side ? A.y + A.h * .66 : A.y + A.h * (wide ? .60 : .50), n = q.pads ? q.pads.length : 0, z = Math.min(side ? 58 : 76, (W - 24) / 5.6), py = side ? H - 48 : H - (wide ? 160 : 158), cx = side ? W * .66 : W / 2; let x = W / 2 - w * s / 2; const xs = cells.map(c => { const k = (tile(c) ? 1.08 : .56) * s, m = x + k / 2; x += k; return m; });
    return { W, H, side, wide, s, y, xs, z, h0: y - s * .16, pads: Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * z * 1.12, y: py })) };
  }

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); pt = 0; bad = 0; badPair = tapped = wait = null; phase = "play"; host.pips(plan.length, step); host.eq(q.title); if (!again) host.sound("pour");
    if (q.do === "fill") { set(q.show, !again); host.toast(q.ask, false, 0); host.clock.start(q.secs, late); }
    else if (q.do === "ask") { set(q.show, true); host.ask(q.q, q.options, q.right, q.hint, () => { set(q.after, true); yes(q.yes); }, q.secs); }
    else { round = 0; add(q.n); }
  }
  function add(n) { // the number, turned round, added
    const q = now(), r = turn(n), sum = +n + +r, s = String(sum); set([...n, "+", ...r], true); const near = [sum + 10, sum - 10, sum - 11, sum + 100, sum + 9].filter(v => v > 0 && v !== sum && String(v) !== turn(s)); let w = U.shuffle(near).slice(0, 2);
    host.ask(n + " turned round is " + r + ". Add them: " + n + " + " + r + " = ?", U.shuffle([sum, ...w]).map(String), s, v => { const o = (+n % 10) + (+r % 10); return "Start with the ones: " + (+n % 10) + " + " + (+r % 10) + " = " + o + "."; }, () => { set([...s], true); pt = 0; if (mirror(s)) yes(s + " reads the same both ways!"); else { phase = "wait"; host.toast(s + " is not a mirror number yet. Turn it and add again.", false, 0); wait = s; round++; } }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; tapped = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function yes(t) { phase = "yes"; pt = 0; host.toast(t, false, 0); }
  function put(v) {
    const q = now(), i = gapAt(); if (i < 0) return; cells[i].s = String(v); cells[i].in = 0; cells[i].wait = 0; const G = geo(); rings.push({ x: G.xs[i], y: G.y + G.s * .1, t: 0 }); host.sound("clack");
    if (String(q.full[i]) !== String(v)) { const j = cells.length - 1 - i, mid = i === j; host.mistake(); host.sound("wrong"); host.say("oops"); bad = 2.3; badPair = [i, j]; phase = "bad"; pt = 0; host.toast(mid ? "Oops! Double " + q.full[i - 1] + " is not " + v + "." : "Oops! " + (j < i ? "The twin of this place is " + q.full[j] + "." : "Try another digit."), true, 0); return; }
    if (gapAt() < 0) { const used = host.clock.stop(), n = q.full.join(""); host.sound("right"); host.say(used < .4 ? "fast" : "good"); yes(n + " reads the same both ways."); }
  }
  const next = () => { step++; begin(); };

  /* ---- drawing ---- */
  function lake(g, G) {
    const { W, H, h0 } = G, k = Math.max(W / 1600, h0 / 592), w = 1600 * k, x = (W - w) * .52, h = 592 * k, low = H - h0, ky = Math.max(1, low / h), n = 44; g.drawImage(pics.dawn, 0, 0, 1600, 592, x, h0 - h, w, h + 1);
    for (let i = 0; i < n; i++) { const a = low * Math.pow(i / n, 1.3), b = low * Math.pow((i + 1) / n, 1.3), t = i / n, off = MT.calm ? 0 : Math.sin(time * 1.1 + i * .9) * (.3 + 5 * t) + Math.sin(time * .63 - i * .47) * 3 * t, sy = 592 - b / ky / k; g.save(); g.translate(0, h0 + b); g.scale(1, -1); g.drawImage(pics.dawn, 0, Math.max(0, sy), 1600, Math.max(1, (b - a) / ky / k), x + off - 9, 0, w + 18, b - a + 1.2); g.restore(); }
    let f = g.createLinearGradient(0, h0, 0, H); f.addColorStop(0, "rgba(12,30,62,.30)"); f.addColorStop(.5, "rgba(10,26,64,.52)"); f.addColorStop(1, "rgba(6,16,48,.82)"); g.fillStyle = f; g.fillRect(0, h0, W, low); P.line(g, 0, h0, W, h0, 1.6, "rgba(255,236,214,.35)");
    g.save(); g.lineCap = "round"; for (let i = 0; i < 26; i++) { const t = (i * .618) % 1, yy = h0 + low * Math.pow(t, 1.4) + 3, l = 14 + 60 * t, xx = ((i * 197.3 + time * (4 + 9 * t)) % (W + 160)) - 80; g.globalAlpha = .10 + .12 * Math.sin(time * 1.3 + i); if (g.globalAlpha > .02) P.line(g, xx, yy, xx + l, yy, .8 + t, "#ffeedd"); } g.restore();
  }
  function digit(g, c, x, y, s, hot) { // y: middle of the tile
    if (!tile(c)) { P.tag(g, c.s, x, y, s * .72, "#fff3d8", "rgba(8,18,48,.75)"); return; }
    g.drawImage(pics.tile, x - s * .55, y - s * .55, s * 1.1, s * 1.1); if (hot) { g.globalCompositeOperation = "multiply"; g.fillStyle = hot; g.beginPath(); g.roundRect ? g.roundRect(x - s * .49, y - s * .49, s * .98, s * .98, s * .08) : g.rect(x - s * .49, y - s * .49, s * .98, s * .98); g.fill(); g.globalCompositeOperation = "source-over"; }
    g.font = "800 " + s * .68 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,250,235,.8)"; g.fillText(c.s, x, y + s * .055); g.fillStyle = c.s === "?" ? "#c2410c" : "#1b2450"; g.fillText(c.s, x, y + s * .04);
  }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); for (const r of rings) r.t += dt; while (rings.length && rings[0].t > 1.6) rings.shift();
      for (const c of cells) { if (c.wait > 0) c.wait -= dt; else if (c.in < 1) { c.in = Math.min(1, c.in + dt * 2.6); } }
      if (phase === "bad" && (bad -= dt) <= 0) { phase = "play"; const i = cells.map(c => c.gap && c.s !== "?").lastIndexOf(true); if (i >= 0) { cells[i].s = "?"; } badPair = null; host.toast(now().ask, false, 0); }
      if (phase === "wait" && pt > 3) { phase = "play"; const s = wait; wait = null; host.toast(""); add(s); }
      if (phase === "yes") { const n = cells.length, k = Math.min(n >> 1, Math.floor((pt - .35) / .28)); for (let i = 0; i <= k; i++) for (const j of [i, n - 1 - i]) if (cells[j] && !cells[j].lit) { cells[j].lit = .01; const G = geo(); rings.push({ x: G.xs[j], y: G.y + G.s * .1, t: 0 }); if (j === i) host.sound("fill", i * 2); sparks.burst(G.xs[j], G.y - G.s * 1.1, 7, GOLD, 130); } for (const c of cells) if (c.lit) c.lit = Math.min(1, c.lit + dt * 4); if (pt > 3.1) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) { const n = cells.map(c => c.s).join(""); host.win(n + "  same both ways"); } } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, s, y, xs } = G; g.clearRect(0, 0, W, H); lake(g, G); const act = gapAt(), n = cells.length;
      const mid = i => { const c = cells[i], t = U.back ? U.ease(c.in) : c.in; return y - s * .55 + (1 - t) * s * 1.6 + (MT.calm ? 0 : Math.sin(time * 1.4 + i * .7) * s * .012); };
      g.save(); g.beginPath(); g.rect(0, 0, W, y + 1); g.clip(); // tiles come up out of the water
      cells.forEach((c, i) => { const hot = badPair && badPair.includes(i) ? "rgba(255,120,130," + (.6 + .4 * Math.sin(time * 10)) + ")" : c.lit ? "rgba(255,214,120," + c.lit + ")" : i === act && phase === "play" ? "rgba(255,206,96," + (.75 + .25 * Math.sin(time * 5)) + ")" : null; if (c.lit) P.add(g, () => P.glow(g, xs[i], mid(i), s * 1.05, GOLD, .5 * c.lit)); digit(g, c, xs[i], mid(i), s, hot); }); g.restore();
      cells.forEach((c, i) => { const off = MT.calm ? 0 : Math.sin(time * 1.7 + i) * s * .02; g.save(); g.beginPath(); g.rect(0, y, W, H); g.clip(); g.globalAlpha = .36; g.translate(off, y * 2); g.scale(1, -1); digit(g, c, xs[i], mid(i), s, null); g.restore(); });
      for (const r of rings) { const t = r.t / 1.6; g.lineWidth = 2; for (const k of [0, .22]) { const u = t - k; if (u <= 0) continue; g.strokeStyle = "rgba(255,244,224," + .5 * (1 - t) + ")"; g.beginPath(); g.ellipse(r.x, r.y, s * (.4 + 1.5 * u), s * (.08 + .28 * u), 0, 0, 7); g.stroke(); } }

      if (q.do === "fill" || phase === "yes") for (let i = 0; i < n >> 1; i++) { const j = n - 1 - i, on = cells[i].lit && cells[j].lit, wrong = badPair && badPair.includes(i); if (!tile(cells[i])) continue; const y0 = y - s * 1.12, up = Math.min(s * (.26 + .30 * ((n >> 1) - i)), (y0 - (G.side ? 92 : 100)) / .75 * (1 - i * .24)); g.save(); g.setLineDash && g.setLineDash([7, 6]); g.lineWidth = on ? 4 : 2.4; g.strokeStyle = "rgba(" + (wrong ? RED : GOLD) + "," + (on || wrong ? .95 : .55) + ")"; g.beginPath(); g.moveTo(xs[i], y0); g.bezierCurveTo(xs[i], y0 - up, xs[j], y0 - up, xs[j], y0); g.stroke(); g.restore(); }
      if (q.pads && phase !== "yes" && phase !== "end") { const a = phase === "bad" ? .45 : 1; G.pads.forEach((p, i) => { g.save(); g.globalAlpha = a; g.fillStyle = "rgba(4,12,36,.45)"; g.beginPath(); g.ellipse(p.x, p.y + G.z * .46, G.z * .52, G.z * .14, 0, 0, 7); g.fill(); digit(g, { s: String(q.pads[i]) }, p.x, p.y - (tapped === i ? 4 : 0), G.z, null); g.restore(); }); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { if (type === "up" && tapped !== null && phase === "play") { const v = now().pads[tapped]; tapped = null; put(v); } tapped = null; return; } if (type !== "down" || phase !== "play" || now().do !== "fill") return;
      const G = geo(), i = G.pads.findIndex(p => Math.abs(p.x - px) < G.z * .56 && Math.abs(p.y - py) < G.z * .62); if (i >= 0) { tapped = i; host.sound("tap"); }
    },
    key(c) { },
    late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, moving: phase !== "play", s: G.s, y: G.y, cells: cells.map(c => c.s), xs: G.xs, pads: G.pads.map((p, i) => ({ ...p, v: q.pads[i] })), z: G.z, full: q.full, gap: gapAt(), right: q.right || "" }; }
  };
};
