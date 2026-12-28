/* Thread art: a thread goes on by the same gap around a ring of pegs. Does it visit every peg? */
MT.games.thread = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], gcd = (a, b) => b ? gcd(b, a % b) : a;
  const SILK = [[255, 92, 96], [80, 170, 255], [255, 190, 50], [80, 214, 130], [226, 110, 236], [255, 130, 60]];
  let step = -1, phase = "", pt = 0, time = 0, dead = false, n = 8, gap = 3, path = [0], fly = 1, auto = null, bad = -1, badT = 0, show = 0;

  const plan = (() => {
    const s = l => U.shuffle(l), a = pick([[8, 3], [10, 3], [7, 3]]), b = pick([[12, 4], [12, 3], [10, 4], [12, 8]]), yesP = pick([[13, 5], [15, 4], [14, 5], [16, 7]]), noP = pick([[14, 6], [15, 6], [16, 6], [15, 10]]), two = s([yesP, noP]);
    const every = (n, g) => { const d = gcd(n, g); return { do: "ask", n, g, q: n + " pegs and a gap of " + g + ". Will the thread visit every peg?", right: d === 1 ? "Yes, every peg" : "No, not all", options: ["Yes, every peg", "No, not all"], hint: () => d === 1 ? "Is there a number other than 1 that divides both " + n + " and " + g + "?" : n + " and " + g + " can both be divided by " + d + ".", secs: 40, ok: d === 1 ? n + " and " + g + " share only the factor 1: co-prime!" : "Both have the factor " + d + ", so it visits only " + n / d + " pegs.", eq: "Every peg or not?" }; };
    const c = pick([[14, 5, [4, 7]], [15, 7, [6, 10]], [16, 5, [6, 4]], [12, 5, [8, 9]]]), e = pick([[12, 8], [15, 9], [16, 12], [14, 8]]), k = e[0] / gcd(...e), odd = [gcd(...e), e[0], e[1]].filter((v, i, l) => v !== k && l.indexOf(v) === i).slice(0, 2);
    return [
      { do: "wind", n: a[0], g: a[1], secs: 60, eq: a[0] + " pegs, gap " + a[1], ok: "The thread visited every peg. " + a[0] + " and " + a[1] + " are co-prime." },
      { do: "wind", n: b[0], g: b[1], secs: 45, eq: b[0] + " pegs, gap " + b[1], ok: "Back so soon! " + b[0] + " and " + b[1] + " share the factor " + gcd(...b) + ", so only " + b[0] / gcd(...b) + " pegs." },
      every(...two[0]), every(...two[1]),
      { do: "ask", n: c[0], g: c[1], q: "The ring has " + c[0] + " pegs. Which gap visits them all?", right: String(c[1]), options: s([c[1], ...c[2]]).map(String), hint: v => v + " and " + c[0] + " share the factor " + gcd(+v, c[0]) + ".", secs: 45, ok: c[0] + " and " + c[1] + " are co-prime, so every peg gets its thread.", eq: "Choose the gap", blank: true },
      { do: "ask", n: e[0], g: e[1], q: e[0] + " pegs and a gap of " + e[1] + ". How many pegs does the thread visit?", right: String(k), options: s([k, ...odd]).map(String), hint: v => +v === e[0] ? "All of them? But " + e[0] + " and " + e[1] + " share the factor " + gcd(...e) + "." : +v === gcd(...e) ? v + " is the factor they share. Now divide " + e[0] + " by it." : "Go round with your finger: 1, " + (e[1] + 1) + " \u2026 until you are back at 1.", secs: 60, ok: "Shared factor " + gcd(...e) + ", and " + e[0] + " \u00f7 " + gcd(...e) + " = " + k + " pegs.", eq: "How many pegs?" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, ask = q.do === "ask", low = ask ? H - (side ? 100 : Math.min(196, H * .27) + 8) : H - (side ? 8 : 118), top = side ? 62 : 120, R = Math.min((low - top) / 2, W * .49 - 3, 330), x = side && !ask ? Math.min(W - R - 8, (304 + W) / 2) : W / 2, y = (top + low) / 2, at = (i, r) => { const a = i / n * P.TAU - Math.PI / 2; return { x: x + Math.cos(a) * R * r, y: y + Math.sin(a) * R * r }; };
    return { W, H, side, wide, low, top, R, x, y, at };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(); pt = 0; phase = "come"; n = q.n; gap = q.g; path = [0]; fly = 1; auto = null; bad = -1; show = 0; host.pips(plan.length, step); host.eq(q.eq); host.toast(""); host.sound("whoosh"); }
  const word = () => "Count " + gap + " pegs on, clockwise, and tap. Go on until you are back at peg 1.";
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "wind") { host.toast(word(), false, 0); host.clock.start(q.secs, late); return; } host.ask(q.q, q.options, q.right, q.hint, () => { phase = "run"; auto = { t: 0, d: U.clamp(3 / (n / gcd(n, gap)), .18, .5), end: () => finish(false) }; }, q.secs); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function finish(own) { if (own) { const f = host.clock.stop(); host.say(f < .4 ? "fast" : "good"); } host.sound("right"); phase = "yes"; pt = 0; bad = -1; show = 1; const G = geo(); [...new Set(path)].forEach(i => { const p = G.at(i, .74); sparks.burst(p.x, p.y, 4, SILK[step].join(), 130); }); host.toast(now().ok, false, 0); }
  function next() { const i = (path[path.length - 1] + gap) % n; path.push(i); fly = 0; host.sound("fill", path.length % 8); return i; }

  /* ---- drawing ---- */
  function silk(g, a, b, c, w) { // a twisted thread: shadow, body, light strands
    const d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 1) return; g.lineCap = "round"; P.line(g, a.x + w * .5, a.y + w * 1.3, b.x + w * .5, b.y + w * 1.3, w * 1.1, "rgba(0,0,0,.35)"); P.line(g, a.x, a.y, b.x, b.y, w, "rgb(" + c.map(v => v * .62 | 0).join() + ")"); P.line(g, a.x, a.y - w * .16, b.x, b.y - w * .16, w * .60, "rgb(" + c.join() + ")"); g.setLineDash([w * .8, w * .9]); P.line(g, a.x, a.y - w * .22, b.x, b.y - w * .22, w * .30, "rgba(255,255,255,.55)"); g.setLineDash([]);
  }
  function peg(g, x, y, r, lit) { g.fillStyle = "rgba(0,0,0,.38)"; g.beginPath(); g.arc(x + r * .35, y + r * .55, r * 1.02, 0, 7); g.fill(); const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); f.addColorStop(0, "#fff6d2"); f.addColorStop(.4, lit ? "#ffd35e" : "#d9a441"); f.addColorStop(1, lit ? "#b8701a" : "#7a4a14"); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) bad = -1; fly = Math.min(1, fly + dt / (auto ? auto.d * .9 : .22)); if (phase === "come" && pt > .9) ask();
      if (auto && (auto.t += dt) >= auto.d) { auto.t -= auto.d; if (path.length > 1 && path[path.length - 1] === 0) { const e = auto.end; auto = null; e(); } else next(); }
      if (phase === "yes" && pt > 3) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(now().n + " \u00f7 " + gcd(now().n, now().g) + " = " + now().right); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, R, x, y } = G, c = SILK[step], w = Math.max(3, R * .022), k = phase === "come" ? U.ease(Math.min(1, pt * 1.8)) : 1; g.clearRect(0, 0, W, H); P.cover(g, pics.table, W, H, .5, .5); const vg = g.createRadialGradient(W * .4, H * .35, Math.min(W, H) * .3, W * .5, H * .5, Math.max(W, H) * .75); vg.addColorStop(0, "rgba(255,220,150,.06)"); vg.addColorStop(1, "rgba(10,4,2,.52)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      const s = R * 2 * 1.035; g.fillStyle = "rgba(0,0,0,.20)"; for (const [d, r] of [[16, 1.03], [11, 1.01], [7, 1]]) { g.beginPath(); g.arc(x + d * .8, y + d, R * r, 0, 7); g.fill(); } g.drawImage(pics.board, x - s / 2, y - s / 2, s, s);
      const last = path.length - 1; if (show) P.add(g, () => P.glow(g, x, y, R * .95, c.join(), .22 + .08 * Math.sin(time * 3)));
      for (let i = 1; i <= last; i++) { const a = G.at(path[i - 1], .74), b = G.at(path[i], .74), t = i === last ? U.ease(fly) : 1; silk(g, a, { x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t) }, c, w); }
      if (phase === "play" && q.do === "wind") { // the loose end hangs from the last peg
        const a = G.at(path[last], .74), b = G.at(path[last], .30), v = MT.calm ? 0 : Math.sin(time * 2) * R * .03; g.lineCap = "round"; g.lineWidth = w * .8; g.strokeStyle = "rgba(" + c.join() + ",.75)"; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo((a.x + b.x) / 2 + v * 3, (a.y + b.y) / 2 - v * 2, b.x + v, b.y); g.stroke(); }
      const used = new Set(path), pr = Math.max(5, R * (n > 13 ? .036 : .044)), fz = Math.max(11.5, R * (n > 13 ? .088 : .105)); for (let i = 0; i < n; i++) { const p = G.at(i, .74), t = G.at(i, .868), cur = phase === "play" && q.do === "wind" && i === path[last], u = Math.max(0, U.back(U.clamp(k * 2.2 - i / n, 0, 1))); if (cur) P.add(g, () => P.glow(g, p.x, p.y, pr * 4.5, GOLD, .6 + .25 * Math.sin(time * 5))); peg(g, p.x, p.y, pr * u, used.has(i) && (last > 0 || cur)); if (bad === i) { g.lineWidth = 3.5; g.strokeStyle = "#ff3d5a"; g.beginPath(); g.arc(p.x, p.y, pr * 2, 0, 7); g.stroke(); } g.globalAlpha = Math.min(1, Math.max(0, u)); g.font = "800 " + fz + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = used.has(i) && last > 0 ? "#7a1f00" : "#3a1f0c"; g.fillText(i + 1, t.x, t.y + fz * .06); g.globalAlpha = 1; }
      if (!(q.blank && phase !== "run" && phase !== "yes") && phase !== "yes") { const r = R * .165, a = phase === "play" && q.do === "ask" ? 1 : last > 1 ? .0 : 1; if (a) { g.fillStyle = "rgba(8,14,38,.72)"; P.round(g, x - R * .30, y - r, R * .60, r * 2, r); g.fill(); g.font = "800 " + R * .15 + "px " + MT.FONT; g.fillStyle = "#ffe9b0"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("gap " + gap, x, y + R * .012); } }
      if (step === 0 && phase === "play" && path.length < 3 && pt > 1.2) { const i = path[last], m = Math.min(gap, Math.floor((pt - 1.2) % 2.4 / .5)); if (m > 0) { const p = G.at(i + m, .74); P.finger(g, p.x + 6, p.y + 8, m === gap, 1); P.tag(g, m, G.at(i + m, .56).x, G.at(i + m, .56).y, R * .12, "#ffe27a"); } }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type !== "down" || phase !== "play" || now().do !== "wind") return; const G = geo(); let i = -1, d = Math.max(26, Math.min(R0(G) * .9, 60)); for (let k = 0; k < n; k++) { const p = G.at(k, .78), e = Math.hypot(px - p.x, py - p.y); if (e < d) { d = e; i = k; } } if (i < 0) return;
      const from = path[path.length - 1], to = (from + gap) % n; if (i === to) { next(); if (to === 0) finish(true); return; } if (i === from) return;
      host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.8; host.toast("Oops! From peg " + (from + 1) + " go " + gap + " on: " + Array.from({ length: gap }, (_, j) => (from + j + 1) % n + 1).join(", ") + ".", true, 0);
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, n, gap, moving: phase !== "play", next: G.at((path[path.length - 1] + gap) % n, .78), miss: G.at((path[path.length - 1] + gap + 1) % n, .78), right: q.right || "", R: G.R, x: G.x, y: G.y, low: G.low, near: P.TAU * G.R * .74 / n, count: path.length }; }
  };
  function R0(G) { return P.TAU * G.R * .78 / n / 1.4; }
};
