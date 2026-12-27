/* Harbour crane: load the ship to an exact number. */
MT.games.crane = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), num = n => String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,"), sum = a => a.reduce((x, y) => x + y, 0), MAX = 9;
  let step = -1, phase = "", pt = 0, time = 0, load = [], gone = [], bad = 0, press = null, dead = false, ship = 0, sail = 0, drop = null;

  const many = (w, c) => w.flatMap((v, i) => Array(c[i]).fill(v)), plan = (() => {
    const A = [1000, 500, 100], B = [25000, 13000, 1500, 400], C = pick([[8000, 5000, 3000, 1000], [9000, 6000, 4000, 1000], [7000, 5000, 2000, 1000]]), D = [40000, 12000, 7000, 300];
    const s1 = many(A, [ri(1, 2), 1, ri(1, 2)]), s2 = many(B, pick([[1, 1, 0, 2], [1, 0, 2, 1], [1, 1, 1, 0], [0, 2, 1, 1], [1, 1, 1, 1], [2, 0, 1, 1]])), on = many(B, pick([[1, 0, 2, 1], [0, 1, 2, 1], [1, 0, 1, 2], [0, 2, 1, 1], [1, 1, 0, 2]]));
    let c; do { c = [pick(C), pick(C), pick(C)]; } while (c[0] === c[1] && c[1] === c[2] || new Set(c).size < 2); const o = U.shuffle(many(D, pick([[1, 1, 1, 1], [1, 0, 2, 1], [0, 2, 1, 2], [1, 1, 0, 2], [1, 2, 1, 1]]))), x = pick(o), s6 = many(D, pick([[1, 1, 0, 2], [1, 0, 2, 1], [2, 1, 0, 1], [1, 1, 1, 1], [1, 0, 1, 3]])), S = sum(on);
    return [
      { do: "load", w: A, sol: s1, secs: 45, ask: "Tap the containers. Load exactly " + num(sum(s1)) + "." },
      { do: "load", w: B, sol: s2, secs: 70, ask: "Now big ones. Too much? Tap a box on the ship to take it off." },
      { do: "sum", w: B, on, secs: 50, options: U.shuffle([S, S + pick([1000, -1000, 100]), S + pick([10000, -900, 1100])]) },
      { do: "load", w: C, sol: c, n: 3, secs: 70, ask: "Use exactly 3 containers." },
      { do: "off", w: D, on: o, x, secs: 50, ask: "The ship is too heavy. Tap the one container that must come off." },
      { do: "load", w: D, sol: s6, secs: 80, ask: "Last ship! Start with the biggest container." }
    ].map(q => ({ ...q, T: q.do === "off" ? sum(q.on) - q.x : sum(q.sol || q.on) }));
  })(), now = () => plan[step], total = () => sum(load.map(b => b.v)), kind = v => now().w.indexOf(v);

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, S = side ? Math.min(W / 7.6, H * .22) : wide ? Math.min(W / 7.6, H * .215) : Math.min(W / 5.1, H * .15), wy = side ? H * .64 : wide ? H * .58 : H * .555, x = side || wide ? W / 2 : W / 2 + S * .12, n = q.w.length;
    const pw = side ? Math.min(118, (W * .60) / n) : Math.min(170, (W - 16) / n), cx = side ? W * .655 : W / 2, py = side ? H - 48 : wide ? H - 162 : H - 158;
    return { W, H, side, wide, S, wy, x, cw: 1.14 * S, u: 1.14 * S / 2.36, pw, pads: q.do === "load" ? q.w.map((v, i) => ({ v, x: cx + (i - (n - 1) / 2) * pw, y: py })) : [] };
  }
  const sink = () => Math.min(1.15, total() / now().T) * .10, tilt = () => MT.calm ? 0 : Math.sin(time * .9) * .006, base = G => G.wy + G.S * (ship - .10) + (MT.calm ? 0 : Math.sin(time * 1.2) * G.S * .012), shipX = G => G.x + sail * G.W * 1.3;
  const slot = (G, i) => ({ x: shipX(G) + (i % 3 - 1) * G.cw, y: base(G) + G.S * .275 - G.S * .01 - (Math.floor(i / 3) + .5) * G.u * 1.06 - G.S * .60 }); // base: the middle line of the ship picture lies .60 S lower than the water

  /* ---- the steps ---- */
  const box = (v, t) => ({ v, t, dx: 0, dy: 0 });
  function begin(again) {
    const q = now(); pt = 0; bad = 0; press = drop = null; gone = []; phase = "come"; host.pips(plan.length, step); host.eq(q.do === "sum" ? "How much is on the ship?" : q.do === "off" ? "It should be " + num(q.T) : "Load exactly " + num(q.T)); host.toast(""); load = (q.on || []).map(v => box(v, 1)); ship = sink(); if (again) sail = 0; else { sail = 1; host.sound("whoosh"); }
  }
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "sum") host.ask(q.on.map(num).join(" + ") + " = ?", q.options.map(num), num(q.T), v => "Add the big ones first: " + num(sum(q.on.slice(0, 2))) + ", then the small ones.", () => yes("Yes, " + num(q.T) + " in all."), q.secs); else { host.toast(q.ask, false, 0); host.clock.start(q.secs, late); } }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; press = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function yes(t) { phase = "yes"; pt = 0; host.toast(t, false, 0); }
  function done() { const f = host.clock.stop(), q = now(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); yes((q.do === "off" ? "Without " + num(q.x) + " it is " : load.map(b => num(b.v)).join(" + ") + " = ") + num(q.T) + (q.do === "off" ? "." : "")); }
  function add(i) { const q = now(); if (load.length >= MAX) { host.sound("wrong"); host.toast("The ship is full. Tap a box on it to take it off.", true, 0); return; } load.push(box(q.w[i], 0)); host.sound("whoosh"); if (total() >= q.T) { phase = "land"; pt = 0; } }
  function landed() { const q = now(), s = total(); if (s === q.T && (!q.n || load.length === q.n)) return done(); if (s === q.T) { phase = "play"; host.sound("wrong"); host.toast("Right number, but that is " + load.length + " containers. Find " + q.n + ".", true, 0); return; } host.mistake(); host.sound("wrong"); host.say("oops"); phase = "bad"; bad = 2.6; host.toast("Oops! That makes " + num(s) + ". It is " + num(s - q.T) + " too much.", true, 0); }
  function off(i) {
    const q = now(), b = load[i], G = geo(), p = slot(G, i); if (q.do === "off" && b.v !== q.x) { host.mistake(); host.sound("wrong"); host.say("oops"); phase = "bad"; bad = 2.6; drop = b; host.toast("Oops! Without " + num(b.v) + " it is " + num(total() - b.v) + ", not " + num(q.T) + ".", true, 0); return; }
    const old = load.map((_, k) => slot(G, k)); load.splice(i, 1); load.forEach((c, k) => { if (k >= i) { const a = old[k + 1], z = slot(G, k); c.dx += a.x - z.x; c.dy += a.y - z.y; } }); gone.push({ v: b.v, x: p.x, y: p.y, t: 0 }); host.sound("pick"); if (q.do === "off") done();
  }
  const next = () => { step++; begin(); };

  /* ---- drawing ---- */
  function cont(g, G, v, x, y, u, hot) { const k = kind(v); g.drawImage(pics["box" + "abcd"[k]], x - 1.24 * u, y - .62 * u, 2.48 * u, 1.24 * u); const s = num(v), z = Math.min(u * .62, u * 3.5 / s.length); g.fillStyle = "rgba(8,16,44,.80)"; const w = s.length * z * .56 + z * .5; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - z * .60, w, z * 1.2, z * .25) : g.rect(x - w / 2, y - z * .60, w, z * 1.2); g.fill(); g.font = "800 " + z + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(s, x, y + z * .06); if (hot) { g.lineWidth = 3.5; g.strokeStyle = hot; g.strokeRect(x - 1.17 * u, y - .55 * u, 2.34 * u, 1.1 * u); } }
  function hook(g, x, y, u) { const c = y - .81 * u; for (const k of [-.10, .10]) P.line(g, x + k * u, -4, x + k * u, c - .22 * u, Math.max(1.4, u * .035), "#1b2333"); g.drawImage(pics.hook, x - 1.15 * u, c - .46 * u, 2.3 * u, .92 * u); }
  function sea(g, G, y0) { const { W, H } = G, hz = G.wy - G.S * .34, k = Math.max(W / 1500 * 1.02, hz / 636, (H - hz) / 302); g.drawImage(pics.day, W / 2 - 750 * k, hz - 638 * k, 1500 * k, 940 * k); }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); const G = geo(); ship += (sink() - ship) * (1 - Math.exp(-dt * 3)); if (phase === "come") { sail = Math.max(0, 1 - pt / 1.5); sail = sail * sail; if (pt >= 1.5 || !sail) { sail = 0; ask(); } }
      load.forEach((b, i) => { if (b.t < 1) { b.t += dt / .75; if (b.t >= 1) { b.t = 1; host.sound("clack"); const p = slot(G, i); sparks.burst(p.x, p.y + G.u * .5, 5, "230,236,250", 70); } } b.dx *= Math.exp(-dt * 9); b.dy *= Math.exp(-dt * 9); b.up = Math.max(0, (b.up || 0) - dt); }); for (const o of gone) o.t += dt; while (gone.length && gone[0].t > 1) gone.shift();
      if (phase === "land" && load.every(b => b.t >= 1) && pt > .8) landed();
      if (phase === "bad" && (bad -= dt) <= 0) { phase = "play"; drop = null; host.toast(now().ask, false, 0); if (now().do === "load") off(load.length - 1); }
      if (phase === "yes") { const q = now(); if (!q.lit && pt > .15) { q.lit = true; load.forEach((b, i) => { const p = slot(G, i); sparks.burst(p.x, p.y, 8, GOLD, 170); }); } if (pt > 2.5) { if (!q.horn) { q.horn = true; host.sound("whoosh"); } if (step + 1 < plan.length) sail = -Math.pow((pt - 2.5) / 1.1, 2); if (pt > 3.6 || step + 1 >= plan.length) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) host.win(load.map(b => num(b.v)).join(" + ") + " = " + num(q.T)); } } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, S, u, wy } = G; g.clearRect(0, 0, W, H); sea(g, G); const sx = shipX(G), sy = base(G), cy = sy - S * .60 + S * .0;
      g.save(); g.translate(sx, wy); g.rotate(tilt()); g.translate(-sx, -wy); g.drawImage(pics.ship, sx - 2.995 * S, cy - S, 5.99 * S, 2 * S);
      load.forEach((b, i) => { if (b.t < 1) return; const p = slot(G, i); cont(g, G, b.v, p.x + b.dx, p.y + b.dy, u, drop === b ? "#ff5d73" : phase === "yes" ? "#ffd35e" : phase === "bad" && !drop && i === load.length - 1 ? "#ff5d73" : null); }); g.restore();
      /* the water in front of the hull */
      const top = wy + S * .085, L = g.createLinearGradient(0, top - 3, 0, H); L.addColorStop(0, "rgba(16,58,98,.55)"); L.addColorStop(.12, "rgba(12,46,84,.93)"); L.addColorStop(1, "rgba(5,20,48,.98)"); g.fillStyle = L; g.beginPath(); g.moveTo(0, H); g.lineTo(0, top); for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, top + (MT.calm ? 0 : Math.sin(x * .021 + time * 1.3) * 2.2 + Math.sin(x * .053 - time * 1.9) * 1.3)); g.lineTo(W, H); g.fill();
      g.save(); g.lineCap = "round"; for (let i = 0; i < 46; i++) { const t = (i * .618) % 1, y = top + 5 + (H - top) * Math.pow(t, 1.5), l = 10 + 70 * t, x = ((i * 211.7 + time * (6 + 14 * t) * (i % 2 ? 1 : -1)) % (W + 200) + W + 200) % (W + 200) - 100; g.globalAlpha = (.16 + .13 * Math.sin(time * 1.5 + i)) * (1 - .4 * t); P.line(g, x, y, x + l, y + Math.sin(time + i) * 1.5, 1 + 1.6 * t, "#b9dcf5"); } g.restore();
      if (Math.abs(sail) < .8) { g.save(); g.globalAlpha = .55; for (let i = 0; i < 9; i++) { const x = sx - 2.72 * S + i * .68 * S; P.line(g, x, top + 1 + Math.sin(time * 2 + i) * 1.2, x + .5 * S, top + 1 + Math.sin(time * 2 + i + 1) * 1.2, 2.2, "#eaf6ff"); } g.restore(); }

      load.forEach((b, i) => { if (b.t >= 1) return; const p = slot(G, i), t = U.ease(U.clamp(b.t, 0, 1)), y = U.lerp(-u * 1.2, p.y, t); cont(g, G, b.v, p.x, y, u); hook(g, p.x, y, u); }); for (const o of gone) { const y = U.lerp(o.y, -u * 1.6, o.t * o.t); cont(g, G, o.v, o.x, y, u); hook(g, o.x, y, u); }
      if (q.do !== "sum" && sail === 0) { const w = Math.min(230, W * .5), h = 15, x = (G.side ? W / 2 : W / 2) - w / 2, y = G.side ? 78 : 128, f = Math.min(1.12, total() / q.T), over = f > 1.0001; g.fillStyle = "rgba(6,18,48,.72)"; g.beginPath(); g.roundRect ? g.roundRect(x - 5, y - 5, w + 10, h + 10, 12) : g.rect(x - 5, y - 5, w + 10, h + 10); g.fill(); g.fillStyle = over ? "#ff5d73" : f === 1 ? "#8bd450" : "#ffb81c"; g.beginPath(); g.roundRect ? g.roundRect(x, y, Math.max(2, w * f / 1.12), h, 7) : g.rect(x, y, w * f / 1.12, h); g.fill(); const m = x + w / 1.12; P.line(g, m, y - 5, m, y + h + 5, 3, "#fff"); }
      if (G.pads.length && (phase === "play" || phase === "land" || phase === "bad")) G.pads.forEach((p, i) => { const v = G.pw / 2.62; g.save(); g.globalAlpha = phase === "play" ? 1 : .5; g.fillStyle = "rgba(4,14,38,.45)"; g.beginPath(); g.ellipse(p.x, p.y + v * .58, v * 1.15, v * .16, 0, 0, 7); g.fill(); cont(g, G, p.v, p.x, p.y - (press === i ? 4 : 0), v, press === i ? "#ffd35e" : null); g.restore(); });
      if (step === 0 && phase === "play" && !load.length && pt > .8) { const c = (pt % 2) / 2, p = G.pads[0]; P.finger(g, p.x + 10, p.y + 14, c > .3 && c < .6, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { const i = press; press = null; if (type === "up" && i !== null && phase === "play") add(i); return; } if (type !== "down" || phase !== "play" || now().do === "sum") return; const G = geo(), i = G.pads.findIndex(p => Math.abs(px - p.x) < G.pw * .49 && Math.abs(py - p.y) < Math.max(30, G.pw * .27)); if (i >= 0) { press = i; host.sound("tap"); return; }
      const k = load.findIndex((b, i) => { const p = slot(G, i); return b.t >= 1 && Math.abs(px - p.x) < G.cw * .5 && Math.abs(py - p.y) < G.u * .54; }); if (k >= 0) off(k);
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, n: q.n || 0, T: q.T, w: q.w, sol: q.sol || [], x: q.x || 0, on: load.map(b => b.v), moving: phase !== "play" || load.some(b => b.t < 1), pads: G.pads, pw: G.pw, cw: G.cw, u: G.u, slots: load.map((_, i) => slot(G, i)), top: slot(G, 8).y - G.u * .6, deck: slot(G, 0).y + G.u * .55, right: num(q.T) }; }
  };
};
