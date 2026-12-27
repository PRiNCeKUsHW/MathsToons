/* Night skyline: the houses of a street are the bars of a graph. */
MT.games.skyline = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), num = P.num, ABC = "ABCD", LET = "abcd";
  let step = -1, phase = "", pt = 0, time = 0, have = [], show = [], grab = null, dead = false, bad = -1, touched = false, lit = [];

  const plan = (() => {
    const near = (v, d) => { const o = new Set([v]); for (const x of d) if (o.size < 3 && x > 0) o.add(x); return U.shuffle([...o]).map(num); }, some = (n, a, b) => { const p = []; for (let i = a; i <= b; i++) p.push(i); return U.shuffle(p).slice(0, n); };
    const a = some(3, 2, 6), b = some(4, 2, 8), i = ri(0, 3), k = pick([3, 4, 5, 6]), c = some(4, 2, 8), j = ri(0, 3), s = pick([{ k: 100, no: [20, 1000], m: [3, 9, 6.5, 4.5] }, { k: 50, no: [10, 500], m: [4, 10, 7.5, 2.5] }, { k: 200, no: [50, 2000], m: [2.5, 9, 6, 7.5] }]), m = U.shuffle(s.m), hi = m.indexOf(Math.max(...m)), lo = m.indexOf(Math.min(...m)), d = (m[hi] - m[lo]) * s.k, top = Math.max(...m) * s.k;
    return [
      { do: "build", k: 200, v: a, max: 7, secs: 60, q: "One floor is 200 people. Pull each tower up to its number." },
      { do: "ask", k: 200, v: b, max: 9, about: [i], q: "How many people live in tower " + ABC[i] + "?", right: b[i] * 200, options: near(b[i] * 200, [b[i], (b[i] + 1) * 200, (b[i] - 1) * 200]), hint: v => v === b[i] ? "That is the number of floors. One floor is 200." : "Go from the top of tower " + ABC[i] + " straight to the scale on the left.", secs: 35, ok: b[i] + " floors \u00d7 200 = " + num(b[i] * 200) },
      { do: "scale", k: k, v: c, max: 9, about: [j], q: c[j] * k + " people live in tower " + ABC[j] + ". How many live on one floor?", right: k, options: near(k, U.shuffle([k + 1, k - 1, c[j]]).concat(k + 2)), hint: () => "Tower " + ABC[j] + " has " + c[j] + " floors. Share " + c[j] * k + " among them.", secs: 45, ok: c[j] * k + " \u00f7 " + c[j] + " = " + k + ". Now the scale is known." },
      { do: "choose", k: s.k, v: m, max: 10, q: "There is room for 10 floors. How many people should one floor stand for?", right: s.k, options: near(s.k, s.no), hint: v => { v = +v.replace(",", ""); return v < s.k ? num(top) + " would need " + num(Math.ceil(top / v)) + " floors. There is room for 10." : "Even " + num(top) + " would not fill one floor. You could not tell them apart."; }, secs: 50, ok: "One floor is " + s.k + ". Even " + num(top) + " fits, and you can see the difference." },
      { do: "build", k: s.k, v: m, max: 10, half: true, secs: 90, q: "Build them. Half a floor is " + s.k / 2 + "." },
      { do: "ask", k: s.k, v: m, max: 10, about: [hi, lo], q: "How many more people live in tower " + ABC[hi] + " than in tower " + ABC[lo] + "?", right: d, options: near(d, [m[hi] * s.k, d + s.k, d - s.k]), hint: () => "Tower " + ABC[hi] + " has " + num(m[hi] * s.k) + ", tower " + ABC[lo] + " has " + num(m[lo] * s.k) + ". Subtract.", secs: 50, ok: num(m[hi] * s.k) + " \u2212 " + num(m[lo] * s.k) + " = " + num(d), eq: true }
    ];
  })(), now = () => plan[step], known = () => { const q = now(); return !(q.do === "scale" || q.do === "choose") || phase === "yes"; };

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, panel = side ? 96 : Math.min(196, H * .27), ph = side ? 36 : 50, y0 = H - panel - ph - (side ? 6 : 14), top = side ? 58 : 122, u = Math.min((y0 - top) / (q.max + .9), 60), n = q.v.length, lab = side ? 48 : wide ? 70 : 50, tw = Math.min(W - 16, wide ? Math.max(560, u * 15) : 560), x0 = side ? Math.max(266, (W - tw) / 2 + lab) : (W - tw) / 2 + lab, cw = ((side ? Math.min(W - 12, x0 + 540) : W / 2 + tw / 2) - x0) / n, bw = Math.min(cw * .84, u * 2.9, 170);
    return { W, H, side, wide, panel, y0, u, n, x0, cw, bw, ph, right: x0 + cw * n, x: i => x0 + (i + .5) * cw, max: q.max };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(), build = q.do === "build"; pt = 0; bad = -1; grab = null; lit = []; phase = "come"; host.pips(plan.length, step); host.toast(""); host.eq(build ? "Build the skyline" : q.do === "ask" ? "Read the skyline" : q.do === "scale" ? "How big is one floor?" : "Choose the scale"); have = build || q.do === "choose" ? q.v.map(() => 0) : q.v.slice(); show = step === 5 ? q.v.slice() : q.v.map(() => 0); if (step !== 5) host.sound("whoosh"); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.do !== "build") return host.ask(q.q, q.options, num(q.right), q.hint, () => { lit = q.about || []; shine(); yes(q.ok); }, q.secs);
    host.task(q.q, "Done", () => { const i = q.v.findIndex((v, k) => v !== have[k]); bad = i; return i < 0 ? "" : "Tower " + ABC[i] + " needs " + num(q.v[i] * q.k) + ", but " + (have[i] ? "it shows " + num(have[i] * q.k) + "." : "it is not built yet."); }, () => { lit = q.v.map((_, i) => i); shine(); yes("The whole street is right!"); }, q.secs);
  }
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function shine() { const G = geo(); lit.forEach(i => { for (let k = -1; k < 2; k++) sparks.burst(G.x(i) + k * G.bw * .4, G.y0 - have[i] * G.u, 7, GOLD, 170); }); }
  function put(i, v) { const q = now(), s = q.half ? .5 : 1; v = U.clamp(Math.round(v / s) * s, 0, q.max); if (v === have[i]) return; host.sound(v > have[i] ? "fill" : "tick", Math.floor(v)); have[i] = v; touched = true; if (bad === i) bad = -1; }

  /* ---- drawing ---- */
  function house(g, G, i, v) {
    if (v <= .02) return; const im = pics["house" + LET[i]], ro = pics["roof" + LET[i]], w = G.bw, h = v * G.u, x = G.x(i) - w / 2, top = G.y0 - h, fl = im.height / 12, hot = lit.includes(i); if (hot) P.add(g, () => P.glow(g, G.x(i), top + h * .4, Math.max(w, h * .7), GOLD, .30));
    g.fillStyle = "rgba(2,4,14,.45)"; g.fillRect(x + 5, top + 4, w, h - 4); g.drawImage(im, 0, im.height - v * fl, im.width, v * fl, x, top, w, h);
    const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, "rgba(160,190,255,.16)"); f.addColorStop(.25, "rgba(10,14,40,0)"); f.addColorStop(1, "rgba(4,6,24,.42)"); g.fillStyle = f; g.fillRect(x, top, w, h); const rw = w * 2.8125 / 2.63, rh = rw * ro.height / ro.width; g.drawImage(ro, x + w / 2 - rw / 2, top - rh * .9667 + 2, rw, rh);
    P.add(g, () => { g.fillStyle = "rgba(255,206,120," + (hot || grab && grab.i === i ? .95 : .55) + ")"; g.fillRect(x - 2, top - 1, w + 4, 2.5); }); if (bad === i) { g.lineWidth = 3.5; g.strokeStyle = "#ff5d73"; g.strokeRect(x - 3, top - 3, w + 6, h + 5); }
  }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); show = show.map((v, i) => v + U.clamp(have[i] - v, -dt * 22, dt * (phase === "come" ? 11 : 22))); if (phase === "come" && pt > .8 && show.every((v, i) => Math.abs(v - have[i]) < .01)) ask();
      if (phase === "yes" && pt > 2.8) { const q = now(); if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(q.ok); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, y0, u } = G, im = pics.night, hz = y0 - Math.max(10, H * .035); g.clearRect(0, 0, W, H); const k = Math.max(W / im.width, hz / (im.height * .782), (H - hz) / (im.height * .218) * .5); g.drawImage(im, (W - im.width * k) * (G.wide ? .5 : .16), hz - im.height * .782 * k, im.width * k, im.height * k); g.fillStyle = "rgba(6,8,30,.42)"; g.fillRect(0, 0, W, H);
      /* the scale */
      const every = u < 24 && q.max > 7 ? 2 : 1, fz = Math.min(G.side ? 13 : 17, u * every * .62); g.textAlign = "right"; g.textBaseline = "middle"; g.font = "800 " + fz + "px " + MT.FONT; for (let i = 0; i <= q.max; i++) { const y = y0 - i * u, main = i % every === 0; P.line(g, G.x0 - 4, y, G.right, y, main ? 1.3 : .7, "rgba(200,216,255," + (main ? .40 : .20) + ")"); } P.line(g, G.x0 - 4, y0, G.x0 - 4, y0 - (q.max + .3) * u, 2.4, "#dfe8ff");
      for (let i = 0; i < G.n; i++) { if (grab && grab.i === i) { g.fillStyle = "rgba(255,226,150,.10)"; g.fillRect(G.x(i) - G.cw / 2, y0 - q.max * u, G.cw, q.max * u); } house(g, G, i, show[i]); }
      if (grab || phase === "yes") (grab ? [grab.i] : lit).forEach(i => { const y = y0 - have[i] * u; g.setLineDash([6, 5]); P.line(g, G.x0 - 4, y, G.x(i) - G.bw / 2, y, 2, "#ffd35e"); g.setLineDash([]); });
      /* the quay with the name plates */
      const Q = pics.quay, qh = H - y0 + 14, kq = Math.max(W / Q.width, qh / Q.height, .5); g.drawImage(Q, 0, 0, Math.min(Q.width, W / kq), Math.min(Q.height, qh / kq), 0, y0 - 1, Math.min(Q.width * kq, W), Math.min(Q.height * kq, qh));
      { const f = g.createLinearGradient(0, y0 - 1, 0, y0 + 26); f.addColorStop(0, "rgba(255,214,140,.40)"); f.addColorStop(1, "rgba(255,214,140,0)"); g.fillStyle = f; g.fillRect(0, y0 - 1, W, 27); }
      g.textAlign = "right"; g.textBaseline = "middle"; g.font = "800 " + fz + "px " + MT.FONT; for (let i = 0; i <= q.max; i++) { const y = y0 - i * u, main = i % every === 0 || i === 1 && !known(); if (main && (known() || i === 0)) { const t = num(i * q.k); g.lineWidth = fz * .28; g.lineJoin = "round"; g.strokeStyle = "rgba(5,8,28,.80)"; g.strokeText(t, G.x0 - 9, y + 1); g.fillStyle = "#dfe8ff"; g.fillText(t, G.x0 - 9, y + 1); } else if (i === 1 && !known()) { g.font = "800 " + Math.max(fz, 17) + "px " + MT.FONT; g.fillStyle = "#ffd35e"; g.fillText("?", G.x0 - 12, y + 1); } }
      for (let i = 0; i < G.n; i++) { const two = q.do === "build" || q.do === "choose", w = Math.min(G.cw - 6, 150), h = G.ph, x = G.x(i), y = y0 + (G.side ? 5 : 10); P.plate(g, x - w / 2, y, w, h, 10, .90); if (lit.includes(i) || bad === i) { g.lineWidth = 3; g.strokeStyle = bad === i ? "#ff5d73" : "#ffd35e"; g.stroke(); } g.textAlign = "center"; g.textBaseline = "middle"; if (!two) { g.font = "800 " + h * .56 + "px " + MT.FONT; g.fillStyle = "#fff"; g.fillText(ABC[i], x, y + h * .54); } else if (G.side) { g.font = "800 " + h * .50 + "px " + MT.FONT; g.fillStyle = "#ffd98a"; g.fillText(ABC[i] + ": " + num(q.v[i] * q.k), x, y + h * .54); } else { g.font = "800 " + h * .32 + "px " + MT.FONT; g.fillStyle = "#c9d6f7"; g.fillText(ABC[i], x, y + h * .27); g.font = "800 " + Math.min(h * .44, w * .30) + "px " + MT.FONT; g.fillStyle = "#ffd98a"; g.fillText(num(q.v[i] * q.k), x, y + h * .70); } }
      if (step === 0 && phase === "play" && !touched && pt > .6) { const c = (pt % 2.6) / 2.6, t = U.ease(U.clamp((c - .2) / .5, 0, 1)); P.finger(g, G.x(0), y0 - u * (.3 + (q.v[0] - .3) * t), c > .15 && c < .8, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { grab = null; return; } if (phase !== "play" || now().do !== "build") return; const G = geo(), q = now(), s = q.half ? .5 : 1;
      if (type === "down") { const i = Math.floor((px - G.x0) / G.cw); if (i < 0 || i >= G.n || py > G.y0 + G.ph || py < G.y0 - (q.max + 1.4) * G.u) return; put(i, (G.y0 - py) / G.u); grab = { i, y: py, v: have[i] }; } // small floors: the finger moves at least 13 px for one step
      else if (type === "move" && grab) put(grab.i, grab.v + (grab.y - py) / Math.max(G.u * s, 13) * s);
    },
    key() {}, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, v: q.v, have, k: q.k, right: num(q.right || 0), moving: phase !== "play", tops: q.v.map((v, i) => ({ x: G.x(i), y: G.y0 - v * G.u, low: G.y0 - 4 })), u: G.u, cw: G.cw, bw: G.bw, max: q.max, roof: G.y0 - Math.max(...q.v) * G.u - G.bw * .5, end: G.y0 + G.ph + 5, bottom: G.H - G.panel, x0: G.x0 }; }
  };
};
