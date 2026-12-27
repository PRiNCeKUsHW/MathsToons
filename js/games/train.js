/* Mountain train: the bridge is a number line. Stop the train at a number. */
MT.games.train = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,206,100", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), num = n => String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,");
  let step = -1, phase = "", pt = 0, time = 0, v = 0, shown = 0, spin = 0, grab = null, touched = false, miss = 0, wrongAt = null, dead = false, view = null, from = null, lit = 0; const puffs = [];

  /* from..to is what the bridge shows; tick: small marks, big: marks with a number, tol: how far off is still right */
  const plan = (() => {
    const k = ri(2, 6), a = k * 1000 + pick([200, 300, 400, 600, 700, 800]), b = ri(1, 6) * 1000, bt = b + pick([0, 1]) * 1000 + ri(1, 8) * 100 + pick([20, 30, 50, 70, 80]), c = ri(11, 88) * 1000, ct = c + pick([2, 3, 4, 6, 7, 8]) * 100, d = ri(2, 7) * 1000, e = pick([9990, 99990]), f0 = ri(12, 60) * 1000, f = f0 + ri(3, 7);
    return [
      { do: "go", from: k * 1000 - 1000 * (a % 2000 < 1000 ? 1 : 0), to: k * 1000 + 1000 * (a % 2000 < 1000 ? 1 : 2), tick: 100, big: 1000, target: a, tol: 45, secs: 45, ask: "The bridge is a number line. Drag the train to " + num(a) + ".", yes: num(a) + " is " + (a - k * 1000) / 100 + " small marks after " + num(k * 1000) + "." },
      { do: "go", from: b, to: b + 2000, tick: 100, big: 1000, target: bt, tol: 45, secs: 45, ask: "Stop between two marks: " + num(bt) + ".", yes: num(bt) + " is between " + num(Math.floor(bt / 100) * 100) + " and " + num(Math.floor(bt / 100) * 100 + 100) + "." },
      { do: "read", from: c, to: c + 1000, tick: 100, big: 500, target: ct, secs: 30, ask: "Where did the train stop?", options: U.shuffle([ct, c + (ct - c) / 10, ct + (ct - c > 500 ? -100 : 100)]), yes: "Every small mark is 100. The train is at " + num(ct) + "." },
      { do: "go", from: d, to: d + 2000, tick: 250, big: 1000, target: d + pick([250, 750, 1250, 1750]), tol: 60, secs: 40, ask: "", yes: "" },
      { do: "read", from: e, to: e + 20, tick: 1, big: 10, target: e + pick([8, 9, 11, 12]), secs: 30, ask: "Count the small marks. Where is the train?", options: null, yes: "" },
      { do: "go", from: 0, to: 10000, tick: 5000, big: 10000, target: pick([2500, 7500, 2000, 8000, 3000, 7000]), tol: 700, secs: 30, ask: "", yes: "", guess: true }
    ];
  })();
  { const q = plan[3]; q.ask = "4 small gaps make 1,000. Stop at " + num(q.target) + "."; q.yes = "Every small gap is 250."; const r = plan[4]; r.options = U.shuffle([r.target, r.target < r.from + 10 ? r.from + 10 + (r.target - r.from) : r.target - 2, r.from + (r.target - r.from) * 10]); r.yes = "After " + num(r.from + 9) + " comes " + num(r.from + 10) + "."; plan[5].ask = "Only two numbers are left. Guess where " + num(plan[5].target) + " is."; }
  const now = () => plan[step];

  function geo() { const W = host.W, H = host.H, A = P.area(host, true), side = A.side, u = Math.min(W * .115, A.h * (side ? .19 : .165), 100), pad = Math.max(34, Math.min(W * .09, 110)), y = side ? A.y + A.h * .70 : A.y + A.h * (W > H ? .66 : .60); return { W, H, side, u, pad, y, x0: pad, x1: W - pad }; } // u: one unit of the pictures; y: the rails
  const at = (G, n, w) => { w = w || view; return U.lerp(G.x0, G.x1, (n - w.from) / (w.to - w.from)); };
  const val = (G, x) => { const q = now(); return U.clamp(q.from + (x - G.x0) / (G.x1 - G.x0) * (q.to - q.from), q.from, q.to); };

  function begin() {
    const q = now(); phase = "come"; pt = 0; touched = false; grab = null; miss = 0; wrongAt = null; host.pips(plan.length, step); host.eq(q.do === "go" ? (q.guess ? "Guess: " : "Stop at ") + num(q.target) : "Where is the train?"); host.toast(""); if (!view) view = { from: q.from, to: q.to }; from = { ...view, v };
    host.sound("whoosh");
  }
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "go") host.task(q.ask, "Stop here", check, yes, q.secs); else host.ask(q.ask, q.options.map(num), num(q.target), t => { const n = +t.replace(/,/g, ""); return n < q.from || n > q.to ? num(n) + " is not on this bridge." : n > q.target ? num(n) + " is further along." : num(n) + " is before that."; }, yes, q.secs); }
  function check() { const q = now(), d = v - q.target; if (Math.abs(d) <= q.tol) { v = q.target; return ""; } miss = 2.4; wrongAt = Math.round(v / 10) * 10; return "This is about " + num(q.to - q.from > 5000 ? Math.round(v / 500) * 500 : Math.round(v / 50) * 50) + ". Go " + (Math.abs(d) < q.tol * 3 ? "a little " : "") + (d > 0 ? "back." : "further."); }
  function yes() { const q = now(); phase = "yes"; pt = 0; miss = 0; lit = 1; const off = q.guess ? Math.round(Math.abs(shown - q.target) / 100) * 100 : 0; host.toast(q.guess ? off ? "Good eye! Only about " + num(off) + " off." : "Wow, exactly right!" : q.yes, false, 0); }
  const next = () => { step++; begin(); };

  /* ---- drawing ---- */
  let deck = null; function bridge(g, G) { // the arches, painted once for each screen size
    const { W, H, u, y } = G, key = W + "x" + H; if (!deck || deck.key !== key) { const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"), k = u * 1.5, h = Math.max(k * 3.2, H - y + k * .2); c.width = Math.ceil(W * d); c.height = Math.ceil(h * d); const q = c.getContext("2d"); q.scale(d, d); const n = Math.ceil(W / (2 * k)) + 1, x = W / 2 - n * k; for (let i = 0; i < n; i++) q.drawImage(pics.bridge, x + i * 2 * k, 0, 2 * k + .7, 3.2 * k); for (let t = 3.2 * k; t < h; t += .8 * k) for (let i = 0; i < n; i++) q.drawImage(pics.bridge, 0, 600, 500, 200, x + i * 2 * k, t - .5, 2 * k + .7, .8 * k + 1); deck = { key, c, h, top: k * .15, edge: k * .5 }; }
    let f = g.createLinearGradient(0, y + deck.h * .3, 0, y + deck.h * 1.2); g.drawImage(deck.c, 0, y - deck.top, W, deck.h); f.addColorStop(0, "rgba(120,160,170,0)"); f.addColorStop(1, "rgba(120,160,170,.72)"); g.fillStyle = f; g.fillRect(0, y + deck.h * .3, W, H);
  }
  function wheel(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(spin / r); g.drawImage(pics.wheel, -r * 1.06, -r * 1.06, r * 2.12, r * 2.12); g.restore(); }
  function train(g, G, x) { // x: the nose of the engine
    const { u, y } = G, s = u * .62, b = y - u * .04; for (let i = 0; i < 6; i++) { const cx = x - s * (5.35 + i * 3.14); if (cx < -s * 2) break; if (cx > G.W + s * 2) continue; g.drawImage(pics.car, cx - s * 1.667, b - s * 1.62, s * 3.333, s * 1.6); for (const k of [-1.0, -.55, .55, 1.0]) wheel(g, cx + k * s, b - s * .20, s * .20); P.line(g, cx + s * 1.5, b - s * .32, cx + s * 1.66, b - s * .32, s * .06, "#23262e"); }
    const ex = x - s * 1.78; g.drawImage(pics.engine, ex - s * 1.964, b - s * 2.00, s * 3.929, s * 2.2); for (const k of [-1.20, -.52, .16]) wheel(g, ex + k * s, b - s * .33, s * .33); wheel(g, ex + .92 * s, b - s * .18, s * .18); const a = -spin / (s * .33), rx = Math.cos(spin / (s * .33) + 1.57) * s * .17, ry = Math.sin(spin / (s * .33) + 1.57) * s * .17; P.line(g, ex - 1.20 * s + rx, b - s * .33 + ry, ex + .16 * s + rx, b - s * .33 + ry, s * .075, "#d9dde6"); P.line(g, ex + .16 * s + rx, b - s * .33 + ry, ex + 1.0 * s, b - s * .48, s * .05, "#aab0be"); return { x: ex + 1.12 * s, y: b - s * 1.95 };
  }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (miss > 0) miss -= dt; lit *= Math.exp(-dt * .5); const q = now(), G = geo(), x0 = at(G, shown);
      if (phase === "come") { const t = U.ease(U.clamp(pt / 1.25, 0, 1)); view = { from: U.lerp(from.from, q.from, t), to: U.lerp(from.to, q.to, t) }; const goal = q.do === "read" ? q.target : q.from + (q.to - q.from) * .06; v = shown = view.from + (view.to - view.from) * U.lerp(step ? (from.v - from.from) / (from.to - from.from) : -.35, (goal - q.from) / (q.to - q.from), t); if (pt > 1.25) { v = shown = goal; ask(); } }
      else shown += (v - shown) * (1 - Math.exp(-dt * 11));
      const dx = at(G, shown) - x0; spin += phase === "come" ? dx + dt * G.u * 2 * (pt < 1.1 ? 1 : 0) : dx;
      if (Math.random() < dt * (Math.abs(dx) > .3 || phase === "come" ? 16 : 3.5)) puffs.push({ x: at(G, shown) - G.u * .41, y: G.y - G.u * 1.24, t: 0, r: U.rand(.10, .16), s: U.rand(-6, 6) }); for (const p of puffs) { p.t += dt; p.x += (-16 + p.s) * dt; p.y -= G.u * (.55 - .16 * p.t) * dt; } while (puffs.length && puffs[0].t > 2.4) puffs.shift();
      if (phase === "yes") { if (!q.lit && pt > .1) { q.lit = true; sparks.burst(at(G, q.target), G.y, 24, GOLD, 200); } if (pt > (q.guess ? 3.2 : 2.6)) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) host.win(num(1000) + "  " + num(2000) + "  " + num(3000)); } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, u, y } = G; g.clearRect(0, 0, W, H); const w = phase === "come" && step ? U.ease(U.clamp(pt / 1.25, 0, 1)) : 1, pan = .5 + .07 * Math.sin((step + w) * 1.9); P.cover(g, pics.day, W, H, W > H ? pan : pan, .1, 1.04);
      bridge(g, G); const span = view.to - view.from, y1 = y + deck.edge * .10, big = deck.edge * .84; g.lineCap = "butt";
      for (const [p, a] of from && phase === "come" && step ? [[plan[step - 1], 1 - w], [q, w]] : [[q, 1]]) { if (a < .02) continue; g.save(); g.globalAlpha = a; const n0 = Math.ceil((view.from - span * .1 - p.from) / p.tick), n1 = Math.floor((view.to + span * .1 - p.from) / p.tick); if (n1 - n0 < 140) for (let i = n0; i <= n1; i++) { const n = p.from + i * p.tick; if (n < 0) continue; const b = n % p.big === 0, m = n % (p.big / 2) === 0, x = at(G, n); if (x < -60 || x > W + 60) continue; P.line(g, x, y1, x, y1 + big * (b ? 1 : m ? .66 : .42), b ? 4 : m ? 3 : 2, "#1b2450"); if (b) { const z = Math.max(16, Math.min(24, u * .36)), s = num(n); g.font = "800 " + z + "px " + MT.FONT; const tw = Math.max(z * 1.6, s.length * z * .60 + 14); g.fillStyle = "#0a1b47"; const yy = y1 + big + z * .95; g.beginPath(); g.roundRect ? g.roundRect(x - tw / 2, yy - z * .78, tw, z * 1.5, z * .5) : g.rect(x - tw / 2, yy - z * .78, tw, z * 1.5); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(s, x, yy); } } g.restore(); }
      for (const k of [0, .07]) P.line(g, 0, y - u * (.02 + k), W, y - u * (.02 + k), u * .035, k ? "#eef2fa" : "#5b6070");
      const x = at(G, shown); train(g, G, x); for (const p of puffs) { const k = p.t / 2.4, r = u * (p.r + .55 * k); P.glow(g, p.x, p.y, r * 1.6, "250,250,255", .55 * (1 - k) * Math.min(1, p.t * 8)); }

      /* the pointer at the nose of the train */
      const hot = phase === "yes" ? "#8bd450" : miss > 0 ? "#ff5d73" : "#ffb81c", y0 = y - u * 1.75; if (phase !== "come") { P.line(g, x, y0, x, y1 + big * .5, 3.5, hot); g.fillStyle = hot; g.beginPath(); g.moveTo(x, y1 + big * .62); g.lineTo(x - 9, y1 - 3); g.lineTo(x + 9, y1 - 3); g.fill(); g.beginPath(); g.arc(x, y0, 8, 0, 7); g.fill(); }
      if (phase === "yes") P.tag(g, num(q.target), U.clamp(x, 60, W - 60), y0 - 26, Math.max(26, u * .5), "#fff3c4", "rgba(8,16,50,.85)"); else if (miss > 0 && wrongAt !== null) P.tag(g, "?", x, y0 - 24, 28, "#ffd0d6", "rgba(90,6,24,.8)");
      if (phase === "play" && q.do === "go" && !touched && step === 0) { const c = (pt % 2.8) / 2.8; P.finger(g, x - u + (W * .30) * U.ease(U.clamp((c - .2) / .5, 0, 1)), y - u * .5, c > .14 && c < .78, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      const q = now(); if (phase !== "play" || q.do !== "go") { grab = null; return; } const G = geo(); if (type === "down") { if (py < 70) return; const x = at(G, v); grab = { d: px < x + G.u * .4 && px > x - G.u * 5 && Math.abs(py - G.y) < G.u * 2 ? x - px : 0 }; host.sound("tap"); } if (type === "up" || type === "cancel") { grab = null; return; } if (!grab) return; if (type === "down" && grab.d) return;
      touched = true; miss = 0; const o = Math.floor(v / q.tick); v = val(G, px + grab.d); if (Math.floor(v / q.tick) !== o) host.sound("tick");
    },
    key(c) { const q = now(); if (phase !== "play" || q.do !== "go" || !/^Arrow/.test(c)) return; touched = true; const s = (q.to - q.from) / (c === "ArrowUp" || c === "ArrowDown" ? 20 : 200); v = U.clamp(v + (c === "ArrowRight" || c === "ArrowUp" ? s : -s), q.from, q.to); },
    late() {}, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, moving: phase !== "play", v, target: q.target, tol: q.tol, right: num(q.target), nose: { x: at(G, shown), y: G.y - G.u * .5 }, goal: { x: at(G, q.target), y: G.y - G.u * .5 }, off: { x: at(G, q.target + (q.target > (q.from + q.to) / 2 ? -1 : 1) * (q.to - q.from) * .2), y: G.y - G.u * .5 }, u: G.u, px: (G.x1 - G.x0) * q.tol / (q.to - q.from) }; }
  };
};
