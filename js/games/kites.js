/* Kite market: a picture chart on strings. One kite stands for many. */
MT.games.kites = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), COL = "abcde", DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], FULL = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
  let step = -1, phase = "", pt = 0, time = 0, have = [], show = [], grab = -1, dead = false, bad = -1, wind = 0, last = -1, touched = false;

  const plan = (() => {
    const near = (v, d) => { const o = new Set([v]); for (const x of d) if (o.size < 3 && x > 0) o.add(x); return U.shuffle([...o]).map(String); }, days = (n, f) => DAYS.slice(f, f + n);
    const a = U.shuffle([ri(1, 2), ri(3, 4), 5]), b = U.shuffle([pick([1.5, 2.5]), pick([3.5, 4.5]), ri(2, 5)]); let c; do { c = [ri(3, 9) / 2, ri(3, 9) / 2, ri(3, 9) / 2, ri(3, 9) / 2]; } while (new Set(c).size < 4 || !c.some(v => v % 1)); const h = pick(c.map((v, i) => v % 1 ? i : -1).filter(i => i >= 0));
    const K = pick([{ k: 6, m: [3, 6, 2, 4], no: [5, 10] }, { k: 7, m: [4, 2, 6, 5], no: [5, 4] }, { k: 8, m: [3, 4, 2, 5], no: [10, 5] }, { k: 6, m: [5, 3, 2, 6], no: [10, 4] }]), m = U.shuffle(K.m), n = m.map(v => v * K.k), hi = m.indexOf(Math.max(...m)), lo = m.indexOf(Math.min(...m)), D = (m[hi] - m[lo]) * K.k, dk = days(4, 3);
    return [
      { do: "hang", key: 100, v: a, d: days(3, 0), max: 5, secs: 60, q: "One kite is 100. Slide along each string to hang the right number." },
      { do: "hang", key: 100, v: b, d: days(3, 3), max: 5, secs: 70, q: "Now some orders need half a kite. Half of 100 is 50." },
      { do: "ask", key: 100, v: c, d: days(4, 3), max: 5, q: "How many kites were sold on " + FULL[days(4, 3)[h]] + "?", right: c[h] * 100, options: near(c[h] * 100, U.shuffle([Math.ceil(c[h]) * 100, Math.floor(c[h]) * 100, c[h] * 10])), about: [h], hint: () => Math.floor(c[h]) + " whole kites are " + Math.floor(c[h]) * 100 + ". The half one adds 50.", secs: 35, ok: Math.floor(c[h]) * 100 + " + 50 = " + c[h] * 100 },
      { do: "key", key: 0, v: m, d: dk, n, max: 6, q: "One kite stands for how many, if every order must fit without cutting a kite?", right: K.k, options: near(K.k, K.no), hint: v => { const x = n.find(q => q % (+v)); return "You cannot make " + x + " out of " + v + "s without cutting a kite."; }, secs: 60, ok: "Yes. " + n.join(", ") + ": all are made of " + K.k + "s." },
      { do: "hang", key: K.k, v: m, d: dk, max: 6, secs: 90, q: "Hang the kites with your key: one kite is " + K.k + "." },
      { do: "ask", key: K.k, v: m, d: dk, max: 6, q: "How many more on " + FULL[dk[hi]] + " than on " + FULL[dk[lo]] + "?", right: D, options: near(D, [m[hi] - m[lo], D + K.k, D - K.k]), about: [hi, lo], hint: v => +v === m[hi] - m[lo] ? "That many kites more. But each kite stands for " + K.k + "." : "Count the extra kites, then multiply by " + K.k + ".", secs: 50, ok: (m[hi] - m[lo]) + " kites more: " + (m[hi] - m[lo]) + " \u00d7 " + K.k + " = " + D }
    ];
  })(), now = () => plan[step], amount = (q, i) => q.n ? q.n[i] : q.v[i] * q.key;

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, panel = side ? 96 : Math.min(196, H * .27), keyH = side ? 40 : wide ? 52 : 46, top = side ? 80 : wide ? 118 : 116 + keyH + 8, n = q.v.length, RH = Math.min((H - panel - top - 6) / n, side ? 80 : 150), y0 = top + (H - panel - top - n * RH) / 2, tw = Math.min(W - 20, wide ? 900 : 640), left = (W - tw) / 2, lab = side ? 92 : wide ? 132 : 84, x0 = left + lab + 10, slot = (left + tw - 8 - x0) / q.max, size = Math.min(slot * 1.05, RH * .92);
    return { W, H, side, wide, RH, y0, left, lab, x0, slot, size, n, panel, right: left + tw, key: side ? { x: W * .57, y: 32, h: 40 } : wide ? { x: W - Math.max(110, (W - tw) / 2 + 80), y: 86, h: 52 } : { x: W / 2, y: 114 + keyH / 2, h: keyH }, line: i => y0 + i * RH + RH * .10 };
  }

  /* ---- the steps ---- */
  function begin() {
    const q = now(); pt = 0; bad = -1; grab = -1; phase = "come"; host.pips(plan.length, step); host.toast(""); host.eq(q.do === "hang" ? "Hang the orders" : q.do === "key" ? "Choose the key" : "Read the kites"); have = q.do === "hang" || q.do === "key" ? q.v.map(() => 0) : q.v.slice(); show = q.v.map(() => 0); host.sound("whoosh");
  }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.do !== "hang") return host.ask(q.q, q.options, String(q.right), q.hint, () => { if (q.do === "key") q.key = q.right; shine(q.about); yes(q.ok); }, q.secs);
    host.task(q.q, "Done", () => { const i = q.v.findIndex((v, k) => v !== have[k]); bad = i; return i < 0 ? "" : FULL[q.d[i]] + " ordered " + amount(q, i) + ", but " + (have[i] ? "you hung " + have[i] * q.key : "the string is empty") + "."; }, () => { shine(); yes(q.v.map((_, i) => q.d[i] + " " + amount(q, i)).join(", ") + ". All right!"); }, q.secs);
  }
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); wind = 1; }
  function shine(rows) { const G = geo(); have.forEach((v, i) => { if (rows && !rows.includes(i)) return; for (let k = 0; k < v; k++) sparks.burst(G.x0 + (k + .5) * G.slot, G.line(i) + G.size * .5, 5, GOLD, 130); }); }
  function set(px) { const G = geo(), q = now(), whole = step === 0 || step === 4, raw = (px - G.x0) / G.slot, v = U.clamp(whole ? Math.ceil(raw - .12) : Math.ceil(raw * 2 - .2) / 2, 0, q.max); if (v !== have[grab]) { if (v > have[grab]) host.sound("fill", Math.floor(v)); else host.sound("tick"); have[grab] = v; touched = true; if (bad === grab) bad = -1; } }

  /* ---- drawing ---- */
  const sag = (G, x) => { const t = (x - G.x0 + 14) / (G.right - G.x0 + 20); return 4 * t * (1 - t) * G.RH * .085; };
  function kite(g, im, x, y, s, part, a, sway) { // hangs from its top; part .5 is the left half
    g.save(); g.translate(x, y); g.rotate(sway); g.globalAlpha = a; const w = s * 1.16; g.save(); if (part < 1) { g.beginPath(); g.rect(-w / 2, -s, w * part, s * 3); g.clip(); } g.drawImage(im, -w / 2, -s * .070, w, w); g.restore(); if (part < 1) { g.globalAlpha = a * .8; g.setLineDash([4, 4]); g.lineWidth = 1.8; g.strokeStyle = "#fff6e0"; const r = s * .455; g.beginPath(); g.moveTo(0, s * .055); g.lineTo(r, s * .055 + r); g.lineTo(0, s * .055 + r * 2); g.stroke(); g.setLineDash([]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, s * .05); g.lineTo(0, s * .055 + r * 2); g.stroke(); } g.restore();
  }
  function pole(g, x, y0, y1, w) { const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, "#f0b45e"); f.addColorStop(.35, "#a8682c"); f.addColorStop(1, "#3a1c12"); g.fillStyle = f; P.round(g, x - w / 2, y0, w, y1 - y0, w / 2); g.fill(); g.fillStyle = "rgba(40,18,8,.55)"; for (let y = y0 + 24; y < y1; y += 58) g.fillRect(x - w / 2 - 1, y, w + 2, 3); }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); wind = Math.max(0, wind - dt * .5); show = show.map((v, i) => v + U.clamp(have[i] - v, -dt * 16, dt * (phase === "come" ? 9 : 16)));
      if (phase === "come" && pt > .9 && show.every((v, i) => Math.abs(v - have[i]) < .01)) ask();
      if (phase === "yes" && now().do === "key" && pt > .5) have = now().v.slice();
      if (phase === "yes" && pt > (now().do === "key" ? 3.2 : 2.7)) { const q = now(); if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win((q.right / q.key) + " \u00d7 " + q.key + " = " + q.right); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.dusk, W, H, G.wide ? .5 : .30, .85);
      g.fillStyle = "rgba(30,10,40,.20)"; g.fillRect(0, 0, W, H); const pb = H; pole(g, G.x0 - 9, G.y0 - 12, pb, G.side ? 7 : 10); pole(g, G.right + 2, G.y0 - 12, pb, G.side ? 7 : 10);
      for (let i = 0; i < G.n; i++) {
        const y = G.line(i), hot = phase === "yes" && (!q.about || q.about.includes(i)), im = pics["kite" + COL[i]], act = grab === i; if (act) { g.fillStyle = "rgba(255,236,190,.14)"; P.round(g, G.x0 - 4, y - G.RH * .06, G.right - G.x0 + 4, G.RH * .96, 12); g.fill(); }
        g.beginPath(); for (let k = 0; k <= 24; k++) { const x = G.x0 - 9 + (G.right + 11 - G.x0) * k / 24; g.lineTo(x, y + sag(G, x)); } g.lineWidth = 3.4; g.strokeStyle = "rgba(40,16,20,.55)"; g.stroke(); g.lineWidth = 1.7; g.strokeStyle = "#ffe6bd"; g.stroke();
        for (let k = 0; k < q.max; k++) { const x = G.x0 + (k + .5) * G.slot, yy = y + sag(G, x); if (q.do === "hang" && show[i] <= k) { g.fillStyle = "rgba(255,240,210,.5)"; g.beginPath(); g.arc(x, yy, 3, 0, 7); g.fill(); } const p = U.clamp(show[i] - k, 0, 1); if (p <= .02) continue; const part = have[i] - k === .5 ? .5 : 1, grow = U.back(Math.min(1, part === .5 ? p * 2 : p)), sw = MT.calm ? 0 : (Math.sin(time * 1.5 + k * .8 + i * 1.7) * .045 + Math.sin(time * 2.7 + k + i) * .02) * (1 + wind * 2.5); if (hot) P.add(g, () => P.glow(g, x, yy + G.size * .5, G.size * .85, GOLD, .30)); kite(g, im, x, yy, G.size * Math.max(.05, grow), part, 1, sw); }
        const lh = Math.min(G.RH * .74, q.do === "ask" ? 46 : 62), ly = y + G.RH * .40 - lh / 2, lx = G.left, two = q.do !== "ask"; P.plate(g, lx, ly, G.lab - 6, lh, 11, .86); if (hot || bad === i || act) { g.lineWidth = 3; g.strokeStyle = bad === i ? "#ff5d73" : "#ffd35e"; g.stroke(); }
        g.textAlign = "center"; g.textBaseline = "middle"; const c = lx + (G.lab - 6) / 2, z = Math.min(lh * (two ? .42 : .52), G.lab * .30); g.font = "800 " + z * (two ? .82 : 1) + "px " + MT.FONT; g.fillStyle = two ? "#c9d6f7" : "#fff"; g.fillText(q.d[i], c, two ? ly + lh * .29 : ly + lh * .54); if (two) { g.font = "800 " + z * 1.12 + "px " + MT.FONT; g.fillStyle = "#ffd98a"; g.fillText(amount(q, i), c, ly + lh * .72); }
      }
      { const k = G.key, h = k.h, s = q.key ? "= " + q.key : "= ?", z = h * .62, w = h * 1.25 + z * (.42 + s.length * .52); P.plate(g, k.x - w / 2, k.y - h / 2, w, h, h * .35, .90); if (q.do === "key") { g.lineWidth = 3; g.strokeStyle = "rgba(255,211,94," + (.6 + .4 * Math.sin(time * 4)) + ")"; g.stroke(); } g.drawImage(pics.kitea, k.x - w / 2 + h * .12, k.y - h * .46, h * .96, h * .96); g.font = "800 " + z + "px " + MT.FONT; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(s, k.x - w / 2 + h * 1.15, k.y + z * .06); }
      if (step === 0 && phase === "play" && !touched && pt > .6) { const c = (pt % 2.6) / 2.6, t = U.ease(U.clamp((c - .2) / .5, 0, 1)); P.finger(g, G.x0 + G.slot * (.2 + (q.v[0] - .5) * t), G.line(0) + G.size * .55, c > .15 && c < .8, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) { if (type === "up" || type === "cancel") { grab = -1; return; } if (phase !== "play" || now().do !== "hang") return; const G = geo(); if (type === "down") { const i = Math.floor((py - G.y0) / G.RH); if (i < 0 || i >= G.n || px < G.left) return; grab = i; if (px > G.x0 - 12) set(px); } else if (type === "move" && grab >= 0) set(px); },
    key() {}, stop() { dead = true; },
    get state() { const G = geo(), q = now(), whole = step === 0 || step === 4; return { phase, step, do: q.do, v: q.v, have, n: q.v.map((_, i) => amount(q, i)), key: q.key, right: String(q.right), moving: phase !== "play", rows: q.v.map((v, i) => ({ y: G.line(i) + G.RH * .45, x: G.x0 + (v - (whole ? .5 : .25)) * G.slot, zero: G.x0 + 3 })), slot: G.slot, RH: G.RH, size: G.size, top: G.y0, low: G.y0 + G.n * G.RH, bottom: G.H - G.panel, max: q.max }; }
  };
};
