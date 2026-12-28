/* Baggage belt: is the number on the case divisible by 5, by 4, by 8? The last digits tell. */
MT.games.bags = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), num = P.num, CASES = ["casea", "caseb", "casec", "cased"], TAIL = { 2: 1, 5: 1, 10: 1, 4: 2, 8: 3 };
  let step = -1, phase = "", pt = 0, time = 0, dead = false, at = 0, slide = 0, roll = 0, go = null, sel = [], bad = -1, badT = 0, press = -1, stamp = 0, shown = false;

  const plan = (() => {
    const s = l => U.shuffle(l), mix = (k, yes, no) => { let l; do { l = s([...yes, ...no]); } while (l[0] % k); return l; };
    const some = (yes, no) => { const o = []; while (o.length < yes + no) { const v = ri(56, 494) * 2; if ((v % 4 === 0) === (o.length < yes) && !o.some(x => x % 100 === v % 100)) o.push(v); } return o; };
    const four = mix(4, [ri(12, 98) * 100 + pick([12, 16, 24, 28]), ri(12, 98) * 100 + pick([32, 36, 44, 48]), ri(12, 98) * 100 + pick([60, 64, 72, 80])], [ri(12, 98) * 100 + pick([14, 22, 34]), ri(12, 98) * 100 + pick([42, 54, 66])]);
    const eight = mix(8, [ri(1, 9) * 1000 + pick([16, 24, 32, 40]), ri(1, 9) * 1000 + pick([48, 56, 64, 72])], [ri(1, 9) * 1000 + pick([12, 20, 28, 36]), ri(1, 9) * 1000 + pick([42, 50, 58, 66])]);
    const p4 = s(some(3, 3)), g = pick([3420, 5136, 2350, 4060, 7300, 6248]), gates = [2, 4, 5, 8, 10];
    const f = pick([[73, 6, [4, 8]], [92, 4, [6, 2]], [51, 6, [4, 8]], [65, 2, [4, 8]], [87, 6, [4, 0]]]);
    return [
      { do: "sort", k: 5, n: mix(5, [ri(10, 98) * 10 + 5, ri(10, 98) * 10, ri(100, 980) * 10 + 5], [ri(10, 98) * 10 + pick([2, 4, 8]), ri(10, 98) * 10 + pick([1, 3, 7])]), secs: 40, say: "Does 5 divide the number? Look only at the last digit: 0 or 5.", eq: "Divisible by 5?" },
      { do: "sort", k: 4, n: four, secs: 60, say: "Now 4. The last two digits decide. Take " + num(four[0]) + ": does 4 divide " + four[0] % 100 + "?", eq: "Divisible by 4?" },
      { do: "sort", k: 8, n: eight, secs: 70, say: "For 8 the last three digits decide. " + num(eight[0]) + " ends in 0" + eight[0] % 1000 + ". Is that divisible by 8?", eq: "Divisible by 8?" },
      { do: "pick", k: 4, n: p4, w: p4.map((v, i) => v % 4 ? -1 : i).filter(i => i >= 0), secs: 80, q: "Tap every suitcase that 4 divides.", ok: "Right: their last two digits are multiples of 4.", eq: "Cases for gate 4" },
      { do: "gates", n: [g], gates, w: gates.map((k, i) => g % k ? -1 : i).filter(i => i >= 0), secs: 80, q: "Tap every gate whose number divides " + num(g) + ".", ok: num(g) + " goes through " + gates.filter(k => g % k === 0).join(", ") + ".", eq: "Which gates fit?" },
      { do: "ask", n: [f[0] + "?"], q: "Which last digit makes this number divisible by 4?", right: String(f[1]), options: s([f[1], ...f[2]]).map(String), hint: v => { const t = f[0] % 10 * 10 + +v; return "The last two digits would be " + t + ", and " + t + " \u00f7 4 leaves " + t % 4 + "."; }, secs: 50, full: f[0] * 10 + f[1], ok: f[0] % 10 * 10 + f[1] + " = " + (f[0] % 10 * 10 + f[1]) / 4 + " \u00d7 4, so 4 divides " + (f[0] * 10 + f[1]) + ".", eq: "The missing digit" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, task = q.do !== "sort", low = task ? H - (side ? 98 : Math.min(196, H * .27)) - 6 : H - (side ? 8 : 118), top = side ? 62 : 122; let btn = [], cells = [], gates = [], c;
    if (q.do === "sort") { const x0 = side ? 304 : wide ? W / 2 - 300 : 8, w = side ? W - 312 : wide ? 600 : W - 16, h = side ? 70 : wide ? 88 : Math.min(92, (low - top) * .20); btn = [0, 1].map(i => ({ x: x0 + w * (.25 + .5 * i), y: low - h / 2, w: w * .5 - 8, h })); const beltY = low - h - (side ? 26 : wide ? 34 : 46), s = Math.min(W * .56, (beltY - top) * (side ? .92 : .86), 300); c = { x: W / 2, y: beltY, s }; }
    else if (q.do === "pick") { const cols = side || wide ? 6 : 3, rows = 6 / cols, rh = (low - top) / rows, s = Math.min((Math.min(W, 1200) - 10) / cols * .97, rh * .80, 210); cells = q.n.map((_, i) => ({ x: W / 2 + (i % cols - (cols - 1) / 2) * s * 1.03, y: top + rh * (Math.floor(i / cols) + .5) + s * .50 + Math.min(0, (rh - s * 1.25) / 2) * .5, s })); c = { x: W / 2, y: cells[0].y, s }; }
    else { const gs = q.do === "gates" ? Math.min((W - 14) / 5 * .95, side ? 62 : wide ? 100 : 78) : 0, beltY = low - gs - (gs ? (side ? 22 : 34) : side ? 20 : 34), s = Math.min(W * .56, (beltY - top) * .88, 290); c = { x: W / 2, y: beltY, s }; if (gs) gates = q.gates.map((_, i) => ({ x: W / 2 + (i - 2) * gs * 1.05, y: low - gs / 2, s: gs })); }
    return { W, H, side, wide, low, top, btn, cells, gates, c, bh: Math.max(side ? 46 : 60, c.s * .40) };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(); pt = 0; phase = "come"; at = 0; slide = 1; go = null; sel = []; bad = -1; press = -1; stamp = 0; shown = false; host.pips(plan.length, step); host.eq(q.eq); host.toast(""); host.sound("whoosh"); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.do === "sort") { host.toast(q.say, false, 0); host.clock.start(q.secs, late); return; } if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => { shown = true; stamp = 1; const G = geo(); sparks.burst(G.c.x, G.c.y - G.c.s * .5, 20, GOLD, 230); yes(q.ok); }, q.secs);
    const rest = (n, k) => { const t = n % 10 ** TAIL[k]; return k + " does not divide " + num(n) + ": it ends in " + String(t).padStart(TAIL[k], "0") + ", and that leaves " + t % k + "."; };
    host.task(q.q, "Done", () => { const x = sel.find(i => !q.w.includes(i)); if (x !== undefined) { bad = x; badT = 3; return q.do === "pick" ? rest(q.n[x], q.k) : rest(q.n[0], q.gates[x]); } const l = q.w.length - sel.length, a = q.do === "pick" ? "suitcase" : "gate"; return l ? "Good so far, but " + (l === 1 ? "one " + a + " is" : l + " " + a + "s are") + " missing." : ""; }, () => { sel = q.w.slice(); const G = geo(); (q.do === "pick" ? G.cells : G.gates).forEach((c, i) => { if (q.w.includes(i)) sparks.burst(c.x, q.do === "pick" ? c.y - c.s * .4 : c.y, 10, GOLD, 180); }); yes(q.ok); }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  const tail = (n, k) => String(n % 10 ** TAIL[k]).padStart(TAIL[k], "0");
  function answer(i) { // 0 is no, 1 is yes
    const q = now(), n = q.n[at], fits = n % q.k === 0, t = n % 10 ** TAIL[q.k]; if (go || slide > .02) return;
    if ((i === 1) === fits) { go = { dir: i ? 1 : -1, t: 0 }; stamp = 1; host.sound("fill", at + 2); const G = geo(); sparks.burst(G.c.x, G.c.y - G.c.s * .45, 10, i ? "139,220,80" : GOLD, 180); if (at + 1 < q.n.length) host.toast(q.k === 5 ? num(n) + (fits ? " ends in " + t + ": yes." : " ends in " + t + ": no.") : t + " \u00f7 " + q.k + (fits ? " = " + t / q.k + ": yes." : " leaves " + t % q.k + ": no."), false, 0); return; }
    host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.6; stamp = 1; host.toast("Oops! " + num(n) + " ends in " + tail(n, q.k) + ". " + (q.k === 5 ? (fits ? "0 and 5 are fine for 5." : "Only 0 or 5 would fit.") : t + " \u00f7 " + q.k + (fits ? " = " + t / q.k + ", nothing left." : " leaves " + t % q.k + ".")), true, 0);
  }

  /* ---- drawing ---- */
  function belt(g, W, y, h) { const im = pics.belt, w = h * 2, o = ((roll * h % w) + w) % w; for (let x = o - w; x < W; x += w) g.drawImage(im, x, y - h * .36, w + 1, h); const d = h; g.save(); g.beginPath(); g.rect(0, y - h * .20, W, h * .42); g.clip(); for (let x = ((roll * h) % d + d) % d - d; x < W + d; x += d) P.line(g, x + h * .10, y - h * .22, x - h * .02, y + h * .24, 2, "rgba(150,156,176,.20)"); g.restore(); }
  function bag(g, x, y, s, i, text, k, hot, o) { // y: where it stands
    g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(x, y - s * .01, s * .46, s * .055, 0, 0, 7); g.fill(); const cy = y - s * .435; g.drawImage(pics[CASES[i % 4]], x - s / 2, cy - s / 2, s, s); const t = String(text), w = s * .74, h = s * .30, ly = cy + s * .035;
    g.fillStyle = "rgba(0,0,0,.28)"; P.round(g, x - w / 2 + 1, ly - h / 2 + 3, w, h, s * .05); g.fill(); g.fillStyle = "#fffdf4"; P.round(g, x - w / 2, ly - h / 2, w, h, s * .05); g.fill(); g.fillStyle = "#ffb81c"; P.round(g, x - w / 2, ly - h / 2, w * .055, h, s * .02); g.fill(); g.fillRect(x + w / 2 - w * .10, ly - h / 2 + h * .15, w * .02, h * .7); g.fillRect(x + w / 2 - w * .065, ly - h / 2 + h * .15, w * .03, h * .7);
    let fz = Math.min(h * .92, w * .84 / t.length * 1.62); g.font = "800 " + fz + "px " + MT.FONT; g.textBaseline = "middle"; g.textAlign = "left"; const tw = g.measureText(t).width; if (tw > w * .78) { fz *= w * .78 / tw; g.font = "800 " + fz + "px " + MT.FONT; } const all = g.measureText(t).width, x0 = x - all / 2 - w * .015, cut = hot && k ? Math.max(0, cutAt(t, TAIL[k])) : t.length, a = t.slice(0, cut), b = t.slice(cut); g.fillStyle = hot && k ? "rgba(10,27,71,.42)" : "#0a1b47"; g.fillText(a, x0, ly + fz * .07); g.fillStyle = "#d81b60"; g.fillText(b, x0 + g.measureText(a).width, ly + fz * .07);
    if (o) { g.lineWidth = 4; g.strokeStyle = o === 2 ? "#ff5d73" : "#ffd35e"; P.round(g, x - s * .50, cy - s * .35, s, s * .73, s * .10); g.stroke(); }
  }
  const cutAt = (t, n) => { let i = t.length; while (n && i > 0) { i--; if (t[i] !== ",") n--; } return i; };
  function tick(g, x, y, r, ok) { g.fillStyle = ok ? "#8bd450" : "#ff5d73"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineCap = g.lineJoin = "round"; g.lineWidth = r * .30; g.strokeStyle = ok ? "#0a2a10" : "#fff"; g.beginPath(); if (ok) { g.moveTo(x - r * .42, y + r * .02); g.lineTo(x - r * .08, y + r * .36); g.lineTo(x + r * .46, y - r * .34); } else { g.moveTo(x - r * .34, y - r * .34); g.lineTo(x + r * .34, y + r * .34); g.moveTo(x + r * .34, y - r * .34); g.lineTo(x - r * .34, y + r * .34); } g.stroke(); }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) { bad = -1; if (phase === "play" && !go && now().do === "sort") stamp = Math.max(0, stamp - dt * 4); } const q = now(), old = slide; if (!go) { slide = Math.max(0, slide - dt / .55); roll += (old - slide) * 3; }
      if (phase === "come" && slide <= 0 && pt > .8) ask();
      if (go) { go.t += dt / .75; roll += go.dir * dt * 3.2; if (go.t >= 1) { go = null; stamp = 0; if (at + 1 < q.n.length) { at++; slide = 1; } else { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); at++; yes(q.k === 5 ? "All sorted. For 5, only the last digit counts." : q.k === 4 ? "All sorted. For 4, only the last two digits count." : "All sorted. For 8, only the last three digits count."); } } }
      if (phase === "yes" && pt > 2.8) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(now().full + " = " + now().full / 4 + " \u00d7 4"); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, c } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.hall, W, H, G.wide ? .5 : .56, G.side ? .45 : .5, 1.02); const sh = g.createLinearGradient(0, H * .5, 0, H); sh.addColorStop(0, "rgba(10,8,24,0)"); sh.addColorStop(1, "rgba(10,8,24,.62)"); g.fillStyle = sh; g.fillRect(0, H * .5, W, H * .5);
      if (!MT.calm) P.add(g, () => { for (let i = 0; i < 12; i++) { const t = time * .05 + i * .39; P.glow(g, ((i * .618 + t * .3) % 1) * W, H * ((i * .377 + 1 - t * .12 + 40) % 1), 3 + i % 3 * 2, "255,214,150", .30); } });
      if (q.do === "pick") { [...new Set(G.cells.map(c => c.y))].forEach(y => belt(g, W, y, G.bh)); const o = U.ease(slide) * W; G.cells.forEach((b, i) => bag(g, b.x - o, b.y, b.s * (press === i ? .96 : 1), i, num(q.n[i]), q.k, phase === "yes" && q.w.includes(i) || bad === i, bad === i ? 2 : sel.includes(i) ? 1 : 0)); }
      else {
        belt(g, W, c.y, G.bh); const gap = Math.max(c.s * 1.12, W * .62); for (let i = q.n.length - 1; i >= at; i--) { const o = i - at, x = c.x - (o + U.ease(slide)) * gap + (o === 0 && go ? go.dir * U.ease(go.t) * (W / 2 + c.s * .6) : 0); if (o && go && go.dir < 0) continue; if (x < -c.s || x > W + c.s) continue; bag(g, x, c.y, c.s * (o ? .92 : 1), i + step, q.do === "ask" ? (shown ? num(q.full) : q.n[0]) : num(q.n[i]), q.k || (q.do === "ask" ? 4 : 0), o === 0 && stamp > .5 && q.do !== "gates", 0); if (o === 0 && go) tick(g, x + c.s * .40, c.y - c.s * .82, c.s * .11 * U.back(Math.min(1, go.t * 4)), go.dir > 0); }
        if (q.do === "sort") { const r = 5, n = q.n.length; for (let i = 0; i < n; i++) { g.fillStyle = i < at ? "#8bd450" : i === at ? "#ffd35e" : "rgba(255,255,255,.35)"; g.beginPath(); g.arc(G.btn[0].x / 2 + G.btn[1].x / 2 + (i - (n - 1) / 2) * 18, G.btn[0].y - G.btn[0].h / 2 - 11, r, 0, 7); g.fill(); } }
      }
      G.btn.forEach((b, i) => { const p = press === i ? 3 : 0, off = phase !== "play" ? .55 : 1; g.globalAlpha = off; g.fillStyle = i ? "#2f7d1f" : "#8e1f38"; P.round(g, b.x - b.w / 2, b.y - b.h / 2 + 5, b.w, b.h - 5, 18); g.fill(); g.fillStyle = i ? "#6cc23a" : "#e0405e"; P.round(g, b.x - b.w / 2, b.y - b.h / 2 + p, b.w, b.h - 7, 18); g.fill(); g.fillStyle = "rgba(255,255,255,.18)"; P.round(g, b.x - b.w / 2 + 4, b.y - b.h / 2 + 3 + p, b.w - 8, (b.h - 7) * .42, 14); g.fill(); if (bad === i) { g.lineWidth = 4; g.strokeStyle = "#fff"; P.round(g, b.x - b.w / 2, b.y - b.h / 2 + p, b.w, b.h - 7, 18); g.stroke(); } const t = i ? "Yes" : "No", f = Math.min(b.h * .42, 34); g.font = "800 " + f + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(t, b.x + f * .55, b.y + p); tick(g, b.x - f * .75, b.y - 3 + p, f * .46, !!i); g.globalAlpha = 1; });
      G.gates.forEach((b, i) => { const on = sel.includes(i), s = b.s * (press === i ? .94 : 1), x = b.x - s / 2, y = b.y - s / 2; if (on) P.add(g, () => P.glow(g, b.x, b.y, s * .95, GOLD, .7)); g.fillStyle = "rgba(0,0,0,.4)"; P.round(g, x + 1, y + 4, s, s, s * .16); g.fill(); g.fillStyle = on ? "#ffb81c" : "#141a30"; P.round(g, x, y, s, s, s * .16); g.fill(); g.lineWidth = 3; g.strokeStyle = bad === i ? "#ff5d73" : on ? "#fff2c4" : "#ffb81c"; g.stroke(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = on ? "#0a1b47" : "#ffb81c"; g.font = "800 " + s * .22 + "px " + MT.FONT; g.fillText("Gate", b.x, b.y - s * .27); g.font = "800 " + s * .50 + "px " + MT.FONT; g.fillText(q.gates[i], b.x, b.y + s * .14); });
      sparks.draw(g);
    },
    pointer(type, px, py) {
      const G = geo(), q = now(), i = q.do === "sort" ? G.btn.findIndex(b => Math.abs(px - b.x) < b.w / 2 && Math.abs(py - b.y) < b.h / 2) : q.do === "pick" ? G.cells.findIndex(c => Math.abs(px - c.x) < c.s / 2 && py < c.y && py > c.y - c.s * .9) : G.gates.findIndex(c => Math.abs(px - c.x) < c.s * .52 && Math.abs(py - c.y) < c.s * .52);
      if (type === "down") { press = phase === "play" ? i : -1; if (press >= 0) host.sound("tap"); return; } if (type === "move") return; const p = press; press = -1; if (type !== "up" || p < 0 || p !== i || phase !== "play") return;
      if (q.do === "sort") answer(i); else { sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]; bad = -1; host.sound("pick"); }
    },
    key(k) { if (phase === "play" && now().do === "sort") { if (k === "ArrowLeft") answer(0); else if (k === "ArrowRight") answer(1); } }, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, k: q.k || 0, n: q.n, at, moving: phase !== "play" || !!go || slide > .02, btn: G.btn, cells: G.cells, gates: G.gates, gk: q.gates || [], w: q.w || [], sel, right: q.right || "", c: G.c, top: G.top, low: G.low, bh: G.bh, say: q.say || "" }; }
  };
};
