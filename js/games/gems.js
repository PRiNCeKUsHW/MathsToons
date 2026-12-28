/* Gem cutter: cut a number into factors until only primes are left. */
MT.games.gems = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], small = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return i; return n; }, primes = n => { const l = []; while (n > 1) { const p = small(n); l.push(p); n /= p; } return l; }, prod = a => a.reduce((x, y) => x * y, 1), times = a => a.join(" \u00d7 ");
  const PIC = { 2: "gema", 3: "gemb", 5: "gemc", 7: "gemd", 11: "geme" }, RGB = { 2: "255,70,80", 3: "80,140,255", 5: "60,220,120", 7: "255,180,50", 11: "190,100,255" };
  let step = -1, phase = "", pt = 0, time = 0, dead = false, big = [], tray = [], sel = 0, cut = null, bad = -1, badT = 0, press = -1, spin = 0;

  const plan = (() => {
    const s = l => U.shuffle(l), a = pick([12, 20, 18, 28]), b = pick([[72, [6, 12], [8, 9]], [60, [6, 10], [4, 15]], [36, [4, 9], [6, 6]], [48, [6, 8], [4, 12]]]), c = pick([[2, 3, 3, 11], [2, 2, 3, 7], [2, 3, 5, 5], [3, 3, 5, 7]]), d = pick([[168, 12, 9, 10], [90, 18, 4, 14], [84, 12, 8, 9], [60, 20, 8, 9], [150, 30, 4, 9]]), e = pick([84, 90, 126, 140, 150]), N = prod(c);
    const lack = (o, n) => { const l = primes(o), m = primes(n), p = l.find(p => l.filter(x => x === p).length > m.filter(x => x === p).length), k = m.filter(x => x === p).length; return o + " = " + times(l) + ", but " + n + " has " + (k ? "only " + (k === 1 ? "one " : k + " times ") + p : "no " + p) + "."; };
    return [
      { do: "cut", n: a, big: [a], wheels: [2, 3, 5], secs: 45, say: "Every wheel cuts out its number. Which wheel fits " + a + "? Cut until only primes are left.", eq: "Cut " + a + " into primes" },
      { do: "cut", n: b[0], big: b[1], wheels: [2, 3, 5, 7], secs: 60, say: b[0] + " = " + times(b[1]) + ". Tap a gem, then a wheel. Cut both into primes.", eq: "Cut " + b[0] + " = " + times(b[1]) },
      { do: "cut", n: b[0], big: b[2], wheels: [2, 3, 5, 7], secs: 60, say: "The same " + b[0] + ", but now it starts as " + times(b[2]) + ". Will other primes come out?", eq: "Cut " + b[0] + " = " + times(b[2]), ok: "The same primes again: " + times(primes(b[0])) + ". It is always so!" },
      { do: "ask", tray: c, q: "Which number was cut into these primes?", right: String(N), options: s([N, N / c[0], c.reduce((x, y) => x + y)]).map(String), hint: v => +v === N / c[0] ? "Nearly. One " + c[0] + " is missing." : "That is the sum. Multiply the primes instead.", secs: 60, ok: times(c) + " = " + N, eq: "Put it together again" },
      { do: "ask", tray: primes(d[0]), n: d[0], q: d[0] + " was cut into these primes. Which number divides " + d[0] + "?", right: String(d[1]), options: s(d.slice(1)).map(String), hint: v => lack(+v, d[0]), secs: 60, ok: d[1] + " = " + times(primes(d[1])) + ". All its primes are in " + d[0] + ".", eq: "Look for the factor" },
      { do: "cut", n: e, big: [e], wheels: [2, 3, 5, 7], secs: 60, say: "The big one! Cut " + e + " until only primes are left.", eq: "Cut " + e + " into primes" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, ask = q.do === "ask", top = side ? 60 : 122, low = ask ? H - (side ? 98 : Math.min(196, H * .27)) - 8 : H - (side ? 6 : 118), wh = (q.wheels || []).length, x0 = side ? 304 : 6, cw = W - 6 - x0, b = Math.min(cw / 4.15, wide && !side ? 112 : side ? 78 : 88, side ? 99 : (low - top) * .22), wheels = (q.wheels || []).map((v, i) => ({ v, x: x0 + cw / 2 + (i - (wh - 1) / 2) * Math.min(b * 1.12, cw / wh), y: low - b / 2, s: b }));
    const n = ask ? q.tray.length : Math.max(5, primes(q.n).length), t = ask ? Math.min(120, (Math.min(W, 900) - 20) / n / 1.12, (low - top) * .6) : Math.min(side ? 46 : wide ? 74 : 60, (W - 20) / 6.4), ty = ask ? (top + low) / 2 : side ? H - 148 : low - b - t / 2 - (wide ? 22 : 26), ey = ask ? 0 : ty - t / 2 - (side ? 18 : 28), area = ey - 18 - top, s = Math.min(area * .96, W * .44, 250);
    return { W, H, side, wide, ask, top, low, wheels, b, t, ty, ey, s, by: top + area / 2, tx: (i, k) => W / 2 + (i - (k - 1) / 2) * t * 1.12, bx: (i, k) => W / 2 + (i - (k - 1) / 2) * Math.min(s * 1.15, W * .48) };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(), G = geo(); pt = 0; phase = "come"; cut = null; sel = 0; bad = -1; press = -1; big = (q.big || []).map((v, i, l) => ({ v, x: G.bx(i, l.length), y: G.by, s: 0 })); tray = (q.tray || []).map((v, i, l) => ({ v, x: G.tx(i, l.length), y: G.ty, s: 0 })); host.pips(plan.length, step); host.eq(q.eq); host.toast(""); host.sound("whoosh"); }
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "cut") { host.toast(q.say, false, 0); host.clock.start(q.secs, late); return; } host.ask(q.q, q.options, q.right, q.hint, () => { const G = geo(); tray.forEach(t => sparks.burst(t.x, t.y, 7, RGB[t.v], 160)); yes(q.ok); }, q.secs); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function use(i) {
    const q = now(), p = q.wheels[i], c = big[sel]; if (!c || cut) return; const fits = c.v % p === 0; cut = { i, p, t: 0, fits, x: c.x, y: c.y }; host.sound(fits ? "laser" : "clack", i);
    if (!fits) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.8; host.toast("Oops! " + c.v + " \u00f7 " + p + " = " + Math.floor(c.v / p) + ", remainder " + c.v % p + ". This wheel does not fit.", true, 0); }
  }
  function split() {
    const q = now(), c = big[sel], p = cut.p, r = c.v / p; sparks.burst(c.x, c.y, 22, RGB[p], 260); sparks.burst(c.x, c.y, 10, "255,255,255", 180); host.sound("ice", tray.length); const put = v => { tray.push({ v, x: c.x, y: c.y, s: c.s * .7 }); }; put(p); if (r === small(r)) { put(r); big.splice(sel, 1); sel = 0; } else c.v = r; tray.sort((a, b) => a.v - b.v); host.toast(big.length ? c.v === r && r > 1 ? p + " is prime. " + r + " can still be cut." : "Now the other gem." : "", false, 0);
    if (!big.length) { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); yes(q.ok || q.n + " = " + times(primes(q.n))); }
  }

  /* ---- drawing ---- */
  function stone(g, x, y, s, v, hot) { if (s < 2) return; const p = PIC[v]; g.fillStyle = "rgba(0,0,0,.40)"; g.beginPath(); g.ellipse(x + s * .03, y + s * .47, s * .40, s * .09, 0, 0, 7); g.fill(); P.add(g, () => P.glow(g, x, y, s * .85, p ? RGB[v] : "170,205,255", (hot ? .55 : .26) + .05 * Math.sin(time * 2 + x))); g.drawImage(pics[p || "gemx"], x - s / 2, y - s / 2, s, s); if (!MT.calm) { const a = (time * .5 + x * .013) % 2; if (a < .5) P.add(g, () => P.glow(g, x - s * .22 + a * s * .5, y - s * .25, s * .20 * Math.sin(a * 2 * Math.PI), "255,255,255", .9)); } g.font = "800 " + s * (v > 99 ? .36 : .44) + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = s * .10; g.strokeStyle = "rgba(8,10,30,.82)"; g.strokeText(v, x, y + s * .03); g.fillStyle = "#fff"; g.fillText(v, x, y + s * .03); }
  function wheel(g, x, y, s, v, a, red) { g.fillStyle = "rgba(0,0,0,.42)"; g.beginPath(); g.arc(x + s * .03, y + s * .06, s * .49, 0, 7); g.fill(); g.save(); g.translate(x, y); g.rotate(a); g.drawImage(pics.wheel, -s / 2, -s / 2, s, s); g.restore(); if (red) { g.lineWidth = 4; g.strokeStyle = "#ff5d73"; g.beginPath(); g.arc(x, y, s * .52, 0, 7); g.stroke(); } g.font = "800 " + s * .40 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe9b0"; g.fillText(v, x, y + s * .03); }

  const W0 = () => host.W;
  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) bad = -1; const G = geo(), k = 1 - Math.exp(-dt * 7); big.forEach((c, i) => { c.x += (G.bx(i, big.length) - c.x) * k; c.y += (G.by - c.y) * k; c.s += (G.s * (i === sel || big.length === 1 ? 1 : .84) - c.s) * k; }); const up = phase === "yes" && !G.ask && pt > .5, ts = up ? Math.min(G.s * .8, (Math.min(W0(), 900) - 20) / tray.length / 1.1) : G.t; tray.forEach((c, i) => { c.x += ((up ? W0() / 2 + (i - (tray.length - 1) / 2) * ts * 1.1 : G.tx(i, tray.length)) - c.x) * k; c.y += ((up ? G.by : G.ty) - c.y) * k; c.s += (ts - c.s) * k; });
      if (phase === "come" && pt > .9) ask(); if (cut) { cut.t += dt / (cut.fits ? .62 : .45); spin += dt * 16; if (cut.fits && !cut.done && cut.t >= .72) { cut.done = true; split(); } if (cut.t >= 1) cut = null; }
      if (phase === "yes" && !cut && pt > 2.9) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(now().n + " = " + times(primes(now().n))); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.room, W, H - (G.ask ? G.side ? 60 : 110 : 0), .5, G.side ? .75 : .5); if (!MT.calm) P.add(g, () => { for (let i = 0; i < 12; i++) { const t = time * .05 + i * .39; P.glow(g, ((i * .618 + t * .3) % 1) * W, H * ((i * .377 + t * .2) % 1), 3 + i % 3 * 2, "255,220,150", .28); } });
      if (!G.ask) { const w = Math.min(W - 12, G.t * 1.12 * 5.6), l = [...tray.map(t => t.v), ...big.map(b => b.v)]; P.plate(g, W / 2 - w / 2, G.ty - G.t * .60, w, G.t * 1.2, G.t * .3, .66); const t = tray.length || q.big.length > 1 ? q.n + " = " + times(l) : String(q.n); P.tag(g, t, W / 2, G.ey, Math.min(G.side ? 19 : 28, W / t.length * 1.5), "#ffe9b0"); }
      big.forEach((c, i) => { const on = i === sel, sh = cut && on && !cut.done ? Math.sin(time * 70) * (cut.t > .3 ? 2.5 : 0) : 0; if (on && big.length > 1 && phase === "play") { g.lineWidth = 4; g.strokeStyle = "#ffd35e"; g.beginPath(); g.arc(c.x, c.y, c.s * .52, 0, 7); g.stroke(); } stone(g, c.x + sh, c.y, c.s, c.v, on); }); tray.forEach(t => stone(g, t.x, t.y, t.s, t.v, phase === "yes"));
      G.wheels.forEach((w, i) => { if (cut && cut.i === i) return; const up = step === 0 && phase === "come" ? U.back(U.clamp(pt * 2 - i * .15, 0, 1)) : 1; if (up > 0) wheel(g, w.x, w.y, w.s * up * (press === i ? .94 : 1), w.v, i * .4, bad === i); });
      if (cut) { const w = G.wheels[cut.i], c = cut, t = c.fits ? c.t < .35 ? U.ease(c.t / .35) : c.t > .75 ? 1 - U.ease((c.t - .75) / .25) : 1 : Math.sin(c.t * Math.PI) * .55, tx = c.x, ty = c.y + G.s * .46, x = U.lerp(w.x, tx, t), y = U.lerp(w.y, ty, t); wheel(g, x, y, w.s, w.v, spin, !c.fits); if (c.fits && t > .98) P.add(g, () => { for (let i = 0; i < 5; i++) P.glow(g, x + (Math.random() - .5) * 30, y - w.s * .45 + (Math.random() - .5) * 20, 12 + Math.random() * 16, GOLD, .9); }); }
      if (step === 0 && phase === "play" && !tray.length && !cut && pt > 1) { const w = G.wheels[0], c = (time % 1.1) / 1.1; P.finger(g, w.x + w.s * .2, w.y + w.s * .25, c > .4 && c < .75, 1); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      const G = geo(), i = G.wheels.findIndex(w => Math.hypot(px - w.x, py - w.y) < w.s * .54); if (type === "up" || type === "cancel") { const p = press; press = -1; if (type === "up" && p >= 0 && p === i && phase === "play") use(i); return; } if (type !== "down" || phase !== "play" || cut) return; if (i >= 0) { press = i; host.sound("tap"); return; }
      const b = big.findIndex(c => Math.hypot(px - c.x, py - c.y) < c.s * .54); if (b >= 0 && b !== sel) { sel = b; host.sound("pick"); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(), c = big[sel]; return { phase, step, do: q.do, n: q.n || 0, moving: phase !== "play" || !!cut, big: big.map(b => ({ v: b.v, x: b.x, y: b.y, s: G.s })), tray: tray.map(t => t.v), sel, wheels: G.wheels, fit: c ? G.wheels.findIndex(w => c.v % w.v === 0) : -1, miss: c ? G.wheels.findIndex(w => c.v % w.v) : -1, right: q.right || "", options: q.options || [], s: G.s, t: G.t, ty: G.ty, low: G.low }; }
  };
};
