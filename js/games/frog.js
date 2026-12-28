/* Frog leap: a jump size lands on a number when it divides that number. Factors, common factors, safe pairs. */
MT.games.frog = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], gcd = (a, b) => b ? gcd(b, a % b) : a;
  let step = -1, phase = "", pt = 0, time = 0, dead = false, run = null, pos = 0, trail = [], got = [], sel = [], bad = -1, badT = 0, back = 0, T = [], ripples = [], press = -1;

  const plan = (() => {
    const s = l => U.shuffle(l), a = pick([[18, [6, 4, 5, 7]], [20, [5, 3, 6, 8]], [24, [6, 5, 7, 9]], [21, [7, 4, 5, 6]]]), b = pick([[12, [1, 2, 3, 4, 5, 6, 8, 12]], [18, [1, 2, 3, 4, 6, 8, 9, 18]], [20, [1, 2, 3, 4, 5, 8, 10, 20]]]);
    const c = pick([[14, 35, [7, 2, 5, 4]], [15, 21, [3, 5, 7, 2]], [16, 28, [4, 8, 7, 3]], [18, 30, [6, 9, 5, 4]]]), d = pick([[12, 18, 6, [6, 3, 9]], [16, 24, 8, [8, 4, 6]], [20, 30, 10, [10, 5, 4]], [12, 30, 6, [6, 3, 5]]]);
    const e = s([pick([[4, 9], [8, 15], [9, 16], [4, 15]]), pick([[12, 26], [10, 15], [6, 15]]), pick([[9, 21], [8, 14], [15, 20]])]), f = pick([[24, 36, [1, 2, 3, 4, 5, 6, 8, 9, 12]], [20, 30, [1, 2, 3, 4, 5, 6, 10, 15]], [16, 24, [1, 2, 3, 4, 6, 8, 12, 16]]]);
    const fit = (l, ...t) => l.map((k, i) => t.every(v => v % k === 0) ? i : -1).filter(i => i >= 0), S = (l) => s(l), g = S(a[1]), h = S(c[2]), all = b[1].filter(k => b[0] % k === 0), com = f[2].filter(k => f[0] % k === 0 && f[1] % k === 0);
    return [
      { do: "one", T: [a[0]], chips: g, w: fit(g, a[0]), secs: 40, say: "The treasure is on " + a[0] + ". Tap a jump that lands right on it.", eq: "Which jump lands on " + a[0] + "?" },
      { do: "many", T: [b[0]], chips: b[1], w: fit(b[1], b[0]), secs: 70, q: "Tap every jump that lands on " + b[0] + ".", ok: "The factors of " + b[0] + ": " + all.join(", ") + ".", show: pick(all.filter(k => k > 2 && k < 7)), eq: "Factors of " + b[0] },
      { do: "one", T: [c[0], c[1]], chips: h, w: fit(h, c[0], c[1]), secs: 45, say: "Two treasures now, and one jump size for both.", eq: "Land on " + c[0] + " and " + c[1] },
      { do: "ask", T: [d[0], d[1]], q: "What is the longest jump that lands on both " + d[0] + " and " + d[1] + "?", right: String(d[2]), options: s(d[3]).map(String), hint: v => d[0] % v === 0 && d[1] % v === 0 ? v + " does land on both, but a longer jump does too." : v + " does not divide " + (d[0] % v ? d[0] : d[1]) + ".", secs: 50, show: d[2], ok: d[0] + " = " + d[0] / d[2] + " \u00d7 " + d[2] + " and " + d[1] + " = " + d[1] / d[2] + " \u00d7 " + d[2] + ".", eq: "The longest jump for both" },
      { do: "pair", T: [], pairs: e, w: [e.findIndex(p => gcd(...p) === 1)], secs: 50, say: "Hide two treasures. No jump except 1 may reach both! Which pair is safe?", eq: "Find the safe pair" },
      { do: "many", T: [f[0], f[1]], chips: f[2], w: fit(f[2], f[0], f[1]), secs: 90, q: "Tap every jump that lands on both " + f[0] + " and " + f[1] + ".", ok: "The common factors: " + com.join(", ") + ".", show: com[com.length - 1], eq: "Common factors" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, task = q.do === "many" || q.do === "ask", low = task ? H - (side ? 98 : Math.min(196, H * .27)) - 4 : H - (side ? 10 : 118), n = (q.chips || q.pairs || []).length, top = side ? 84 : 122;
    const x0c = side && !task ? 304 : 6, cw = W - 6 - x0c, two = !side && !wide && n > 5, rows = n ? two ? 2 : 1 : 0, per = Math.ceil(n / Math.max(1, rows)), pair = q.do === "pair", w = n ? Math.min(cw / per, pair ? 210 : wide && !side ? 130 : 104) : 0, h = pair ? Math.min(w * .62, side ? 62 : 86) : w * .56, chips = Array.from({ length: n }, (_, i) => { const r = Math.floor(i / per), m = r === rows - 1 ? n - per * (rows - 1) : per; return { x: x0c + cw / 2 + (i % per - (m - 1) / 2) * w, y: low - h / 2 - 4 - (rows - 1 - r) * h * 1.02, w: w * .95, h: h * .96 }; });
    const free = low - rows * h * 1.02 - 6, last = T.length ? Math.max(...T) : 27, most = q.chips ? Math.max(...q.chips.map(k => Math.ceil(last / k) * k)) : last + 2, max = Math.max(last + 1.5, Math.min(most, last * 1.45) + 1), x0 = wide ? Math.max(50, W * .08) : 36, u = (W - x0 * 2) / max; let y = Math.max(top + (side ? 62 : 120), free - (side ? 26 : wide ? 60 : 50) - (task || pair || side ? 0 : H * .06)); let s = 0; if (side && !task) y = Math.min(y, H - 160); s = Math.min(side ? 58 : wide ? 110 : 78, (y - top) * .75);
    return { W, H, side, wide, low, top, chips, x0, u, y, s, max, X: v => x0 + v * u, chest: s * .62 };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(); pt = 0; phase = "come"; run = null; trail = []; got = []; sel = []; bad = -1; T = q.T.slice(); back = 0; host.pips(plan.length, step); host.eq(q.eq); host.toast(""); host.sound("whoosh"); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.say) { host.toast(q.say, false, 0); host.clock.start(q.secs, late); return; } if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => go(q.show, () => yes(q.ok)), q.secs);
    host.task(q.q, "Done", () => { const x = sel.find(i => !q.w.includes(i)); if (x !== undefined) { bad = x; badT = 3; const k = q.chips[x], t = T.find(t => t % k); return k + " \u00d7 " + Math.floor(t / k) + " = " + k * Math.floor(t / k) + ", then " + k * Math.ceil(t / k) + ". It jumps over " + t + "."; } const l = q.w.length - sel.length; return l ? "Good so far, but " + (l === 1 ? "one jump is" : l + " jumps are") + " missing." : ""; }, () => { sel = q.w.slice(); go(q.show, () => yes(q.ok)); }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function go(k, end) { phase = "run"; trail = []; got = []; pos = 0; const n = Math.ceil(Math.max(...T) / k); run = { k, n, i: 0, t: -.35, d: U.clamp(2.7 / n, .15, .46), end }; }
  function landed() { const G = geo(); trail.push(pos); host.sound("fill", trail.length % 8); ripples.push({ x: G.X(pos), t: 0 }); T.forEach((t, i) => { if (t === pos && !got.includes(i)) { got.push(i); host.sound("ice", i); sparks.burst(G.X(t), G.y - G.chest * .7, 16, GOLD, 190); } }); }
  function choose(i) {
    const q = now(), k = q.chips ? q.chips[i] : 0; host.clock.stop(); host.toast(""); if (q.do === "pair") { const p = q.pairs[i], d = gcd(...p); T = p.slice(); sel = [i]; go(d === 1 ? pick([2, 3].filter(k => p.some(v => v % k === 0))) || 2 : d, () => { if (d === 1) { good(); yes("Only a jump of 1 reaches both. " + p[0] + " and " + p[1] + " are co-prime."); } else slip(i, "A jump of " + d + " takes both treasures. Not safe!"); }); return; }
    sel = [i]; go(k, () => { if (q.w.includes(i)) { good(); yes(T.map(t => t / k + " \u00d7 " + k + " = " + t).join(" and ") + "."); } else { const t = T.find(t => t % k); slip(i, "A jump of " + k + " goes from " + k * Math.floor(t / k) + " to " + k * Math.ceil(t / k) + ". It misses " + t + "."); } });
  }
  function good() { host.sound("right"); host.say("good"); }
  function slip(i, t) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 2.4; phase = "back"; pt = 0; host.toast("Oops! " + t, true, 0); }

  /* ---- drawing ---- */
  function chest(g, x, y, s, open) { const im = pics.chest, h = s * im.height / im.width; if (open) P.add(g, () => P.glow(g, x, y - h * .5, s * 1.1, GOLD, .7 + .15 * Math.sin(time * 5))); g.drawImage(im, x - s / 2, y - h, s, h); }
  function pad(g, x, y, w) { const im = pics.pad, h = w * im.height / im.width; g.drawImage(im, x - w / 2, y - h / 2, w, h); }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) bad = -1; for (const r of ripples) r.t += dt; ripples = ripples.filter(r => r.t < 1.2);
      if (phase === "come" && pt > .7) ask();
      if (run) { run.t += dt / run.d; while (run && run.t >= 1) { run.t -= 1; run.i++; pos = run.i * run.k; landed(); if (run.i >= run.n) { const e = run.end; run = null; e(); } } }
      if (phase === "back" && pt > 2.6) { const q = now(); trail = []; got = []; pos = 0; sel = []; T = q.T.slice(); phase = "play"; host.toast(q.say, false, 0); host.clock.start(q.secs, late); ripples.push({ x: geo().X(0), t: 0 }); }
      if (phase === "yes" && pt > 2.8) { if (step + 1 < plan.length) { step++; pos = 0; begin(); } else { phase = "end"; if (!dead) host.win(now().ok.replace("The common factors: ", "").replace(".", "")); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, y, s, u } = G, im = pics.dawn, k = Math.max(W / im.width, H / im.height) * 1.10, w = im.width * k, h = im.height * k; g.clearRect(0, 0, W, H); g.drawImage(im, (W - w) * (G.wide ? .5 : .66), U.clamp(y - h * .60, H - h, 0), w, h);
      if (!MT.calm) P.add(g, () => { for (let i = 0; i < 12; i++) { const t = time * .04 + i * .37; P.glow(g, ((i * .618 + t * .35) % 1) * W, H * (.25 + .4 * ((i * .37 + Math.sin(t * 3 + i) * .05 + 1) % 1)), 4 + i % 3 * 2, "255,240,180", .3 + .2 * Math.sin(time * 1.4 + i)); } });
      /* the number line on the water */
      g.lineCap = "round"; P.line(g, G.X(0), y + 1, G.X(G.max) - 4, y + 1, G.side ? 5 : 7, "rgba(4,18,14,.45)"); P.line(g, G.X(0), y, G.X(G.max) - 4, y, G.side ? 2.5 : 3.5, "rgba(236,255,226,.88)"); for (let v = 0; v <= G.max; v++) P.line(g, G.X(v), y - (v % 5 ? 4 : 8), G.X(v), y + (v % 5 ? 4 : 8), 1.8, "rgba(236,255,226,.8)");
      for (const r of ripples) { const a = 1 - r.t / 1.2; g.lineWidth = 2; g.strokeStyle = "rgba(226,255,240," + a * .7 + ")"; g.beginPath(); g.ellipse(r.x, y + 3, s * (.25 + r.t * .7), s * (.07 + r.t * .18), 0, 0, 7); g.stroke(); }
      const pw = Math.min(s * .95, Math.max(20, u * 5)); pad(g, G.X(0), y + 2, pw);
      if (trail.length || run) { const kk = run ? run.k : trail[0], up = Math.min(s * .95, 14 + kk * u * .42); g.setLineDash([5, 6]); g.lineWidth = 2.4; g.strokeStyle = "rgba(255,226,130,.9)"; for (const v of trail) { g.beginPath(); g.moveTo(G.X(v - kk), y - 6); g.quadraticCurveTo(G.X(v - kk / 2), y - 6 - up * 2, G.X(v), y - 6); g.stroke(); } g.setLineDash([]); }
      const fz = G.side ? 14 : G.wide ? 20 : 15, ly = y + (G.side ? 17 : G.wide ? 32 : 26), kk = trail[0] || 0, every = kk ? Math.max(1, Math.ceil(fz * 1.75 / (kk * u))) : 1; trail.forEach((v, i) => { if (!T.includes(v)) { pad(g, G.X(v), y + 2, Math.min(pw * .8, kk * u * .9)); if ((i + 1) % every === 0 && T.every(t => Math.abs(t - v) * u > fz * 1.8) && v * u > fz * 1.3) P.tag(g, v, G.X(v), ly, fz, "#fff"); } });
      P.tag(g, 0, G.X(0), ly, fz + 1, "#fff"); T.forEach((t, i) => { const o = got.includes(i), up = phase === "come" ? U.back(U.clamp(pt * 2.4 - i * .3, 0, 1)) : 1; pad(g, G.X(t), y + 2, G.chest * 1.35); chest(g, G.X(t), y + G.chest * .14, G.chest * up, o); P.tag(g, t, G.X(t), ly + 3, fz * 1.4, o ? "#ffe27a" : "#fff"); });
      /* the frog */
      let fx = G.X(pos), fy = y + s * .10, im2 = pics.sit, rot = 0, sz = s; if (run && run.t > 0) { const t = run.t, up = Math.min(s * .95, 14 + run.k * u * .42), jump = run.d > .19; fx = G.X(pos + run.k * t); fy -= Math.sin(t * Math.PI) * up; if (jump) { im2 = pics.leap; rot = (t - .5) * .75; sz = s * 1.18; } } else if (!MT.calm) sz *= 1 + .012 * Math.sin(time * 3);
      const on = T.includes(pos) && !run ? G.chest * .62 : 0; g.save(); g.translate(fx, fy - on - sz * .42); g.rotate(rot); g.drawImage(im2, -sz / 2, -sz / 2, sz, sz); g.restore();
      /* the jumps to choose from */
      if (q.chips) { const a = G.chips[0], xs = G.chips.map(c => c.x), z = G.chips[G.chips.length - 1], x0 = Math.min(...xs) - a.w / 2 - 6, x1 = Math.max(...xs) + a.w / 2 + 6; P.plate(g, x0, a.y - a.h / 2 - 5, x1 - x0, z.y - a.y + a.h + 10, 18, .62); }
      G.chips.forEach((c, i) => {
        const o = sel.includes(i), z = (press === i ? .95 : 1) * (phase === "come" ? U.back(U.clamp(pt * 2.5 - i * .1, 0, 1)) : 1), right = phase === "yes" && q.w.includes(i); g.save(); g.translate(c.x, c.y); g.scale(z, z); if (o || right) P.add(g, () => { g.save(); g.scale(1, .62); P.glow(g, 0, 0, c.w * .68, GOLD, .75); g.restore(); });
        if (q.do === "pair") { P.plate(g, -c.w / 2, -c.h / 2, c.w, c.h, 16, .88); g.lineWidth = 3; if (o || bad === i) { g.strokeStyle = bad === i ? "#ff5d73" : "#ffd35e"; g.stroke(); } const p = q.pairs[i], e = Math.min(c.w * .23, c.h * .46); [0, 1].forEach(j => { const x = (j - .5) * c.w * .48; g.drawImage(pics.chest, x - e / 2, -c.h * .42, e, e * pics.chest.height / pics.chest.width); P.tag(g, p[j], x, c.h * .24, c.h * .36, "#ffe9b0"); }); }
        else { pad(g, 0, 0, c.w); if (o || bad === i) { g.lineWidth = 4; g.strokeStyle = bad === i ? "#ff5d73" : "#ffd35e"; g.beginPath(); g.ellipse(0, 0, c.w * .49, c.w * .23, 0, 0, 7); g.stroke(); } P.tag(g, q.chips[i], 0, -1, c.w * .32, "#fff", "rgba(4,34,12,.8)"); } g.restore();
      });
      sparks.draw(g);
    },
    pointer(type, px, py) {
      const G = geo(), q = now(), i = G.chips.findIndex(c => Math.abs(px - c.x) < c.w / 2 && Math.abs(py - c.y) < Math.max(c.h / 2, 22)); if (type === "up" || type === "cancel") { const p = press; press = -1; if (type === "up" && p >= 0 && p === i && phase === "play") { if (q.do === "many") { sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]; bad = -1; host.sound("pick"); } else choose(i); } return; }
      if (type === "down" && phase === "play" && i >= 0) { press = i; host.sound("tap"); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, T, w: q.w || [], sel, chips: G.chips, k: q.chips || [], pairs: q.pairs || [], right: q.right || "", moving: phase !== "play", y: G.y, top: G.top, s: G.s, u: G.u, low: G.low }; }
  };
};
