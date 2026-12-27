/* Honest peaks: the highest mountains of seven continents, and pictures that try to fool you. */
MT.games.peaks = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], num = P.num, LET = "abcd";
  const M = { Everest: 8848, Aconcagua: 6962, Denali: 6194, Kilimanjaro: 5895, Elbrus: 5642, Vinson: 4892, Kosciuszko: 2228 };
  let step = -1, phase = "", pt = 0, time = 0, have = [], start = 0, grab = null, dead = false, bad = -1, badT = 0, lit = [], rise = 0, press = -1, moved = false;

  const plan = (() => {
    const set = n => U.shuffle(n), opt = (v, d) => U.shuffle([v, ...d]).map(num), miss = pick(["Denali", "Kilimanjaro", "Aconcagua"]), a = set(["Everest", "Kosciuszko", "Elbrus", miss]), lie = pick([["Kosciuszko", 5200], ["Vinson", 7600], ["Elbrus", 7900]]), b = set(["Everest", "Denali", "Aconcagua", lie[0]]);
    const c = set(["Denali", "Kilimanjaro", "Elbrus"]), d = set(["Kilimanjaro", "Denali", "Aconcagua"]), e = set(["Everest", "Aconcagua", "Vinson"]), fool = { wide: () => ({ n: c, wide: pick(["Elbrus", "Kilimanjaro"]) }) }, w = fool.wide();
    const two = U.shuffle([{ n: c, fair: true }, { ...w, why: w.wide + " is drawn wider here, so it looks bigger." }]);
    const three = U.shuffle([{ n: e, fair: true }, { n: e, start: 4000, why: "Here the scale starts at 4,000, so Vinson looks tiny." }, pick([{ n: e, wide: "Aconcagua", why: "Here Aconcagua is drawn wider than the others." }, { n: e, false: { Vinson: 7400 }, why: "Vinson is 4,892 m, but here it is as high as Aconcagua." }])]);
    return [
      { do: "pull", n: a, w: a.indexOf(miss), secs: 45, q: miss + " is " + num(M[miss]) + " m high. Pull it up to the right height." },
      { do: "wrong", n: b, w: b.indexOf(lie[0]), false: { [lie[0]]: lie[1] }, secs: 45, ask: "One mountain is drawn at the wrong height. Compare with the numbers and tap it." },
      { do: "card", cards: two, secs: 45, ask: "The same three mountains twice. Tap the picture that is fair." },
      { do: "scale", n: d, start: 5000, secs: 60, q: "Aconcagua looks twice as tall as Kilimanjaro. But this scale starts at 5,000! Pull the start down to 0." },
      { do: "card", cards: three, secs: 60, ask: "Only one is fair. Check the scale, width and height." },
      { do: "ask", n: set(["Everest", "Kosciuszko", "Denali", "Vinson"]), about: ["Everest", "Kosciuszko"], q: "How much higher is Everest than Kosciuszko?", right: "6,620", options: opt(6620, [6420, 11076]), hint: v => v === "11,076" ? "That is both together. How much higher means subtract." : "8,848 take away 2,228. Take care with the hundreds.", secs: 60, ok: "8,848 \u2212 2,228 = 6,620 m" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, card = q.do === "card", panel = side ? 96 : Math.min(196, H * .27), top = side ? 82 : 118, bot = card ? H - (side ? 104 : 118) : H - panel - (side ? 5 : 12); let boxes;
    if (card) { const n = q.cards.length, g = 10, row = side || wide, tw = Math.min(W - 16, wide && !side ? 1240 : 900), w = row ? Math.min((tw - g * (n - 1)) / n, side ? 400 : 560) : W - 16, h = row ? Math.min(bot - top, w * .86) : (bot - top - g * (n - 1)) / n, x0 = (W - (row ? w * n + g * (n - 1) : w)) / 2, y0 = row ? top + (bot - top - h) / 2 : top; boxes = q.cards.map((c, i) => ({ x: row ? x0 + i * (w + g) : x0, y: row ? y0 : y0 + i * (h + g), w, h })); }
    else { const w = side ? Math.min(W - 24, 720) : Math.min(W - 12, 860); boxes = [{ x: side ? Math.max(12, (W - w) / 2) : (W - w) / 2, y: top, w, h: bot - top }]; }
    return { W, H, side, wide, panel, top, bot, boxes };
  }
  /* one picture chart in a box */
  function frame(b, c, small) { const n = c.n.length, lab = small ? Math.min(60, b.w * .15) : Math.max(70, Math.min(76, b.w * .145)), foot = small ? Math.min(54, b.h * .25) : Math.min(62, b.h * .22), x0 = b.x + lab + 4, right = b.x + b.w - 8, y0 = b.y + b.h - foot, y1 = b.y + (small ? 12 : 22), cw = (right - x0) / (n + .34), s = c.start || 0, max = 9000; return { n, x0, right, y0, y1, cw, foot, s, max, x: i => x0 + (i + .67) * cw, y: v => y0 - (y0 - y1) * U.clamp((v - s) / (max - s), 0, 1.02), per: (max - s) / (y0 - y1) }; }

  /* ---- the steps ---- */
  function begin() { const q = now(); pt = 0; bad = -1; grab = null; lit = []; press = -1; rise = 0; moved = false; phase = "come"; host.pips(plan.length, step); host.toast(""); host.eq(q.do === "pull" ? "Raise the mountain" : q.do === "wrong" ? "Which height is wrong?" : q.do === "card" ? "Which picture is fair?" : q.do === "scale" ? "A trick with the scale" : "Compare the peaks"); start = q.start || 0; have = (q.n || []).map((k, i) => q.do === "pull" && i === q.w ? 300 : q.false && q.false[k] || M[k]); host.sound("whoosh"); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.ask) { host.toast(q.ask, false, 0); host.clock.start(q.secs, late); return; } if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => { lit = q.about.map(k => q.n.indexOf(k)); shine(); yes(q.ok); }, q.secs);
    if (q.do === "scale") return host.task(q.q, "Done", () => start > 0 ? "The scale still starts at " + num(start) + ". Pull the yellow handle down to 0." : "", () => { lit = q.n.map((_, i) => i); shine(); yes("Now you see it: 6,962 m and 5,895 m are not so different."); }, q.secs);
    host.task(q.q, "Done", () => { const G = geo(), f = frame(G.boxes[0], q), v = M[q.n[q.w]], d = have[q.w] - v; if (Math.abs(d) <= Math.max(180, 7 * f.per)) return ""; bad = q.w; badT = 3; return q.n[q.w] + " is " + num(v) + " m. You show about " + num(Math.round(have[q.w] / 100) * 100) + "."; }, () => { have[q.w] = M[q.n[q.w]]; lit = [q.w]; shine(); yes(q.n[q.w] + " stands at " + num(M[q.n[q.w]]) + " m."); }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function shine() { const G = geo(), q = now(), f = frame(G.boxes[0], { n: q.n, start }); lit.forEach(i => sparks.burst(f.x(i), f.y(have[i]), 14, GOLD, 190)); }
  function right(t) { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); yes(t); }
  function wrong(i, t) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 2; host.toast("Oops! " + t, true, 0); }

  /* ---- drawing ---- */
  function chart(g, b, c, vals, small, up, mark) {
    const f = frame(b, c, small), H = f.y0 - f.y1; P.plate(g, b.x, b.y, b.w, b.h, small ? 14 : 18, .62); if (mark) { g.lineWidth = 4; g.strokeStyle = mark; g.stroke(); }
    const span = f.max - f.s, line = span > 5000 ? 1000 : 500, px = line / f.per, every = px < (small ? 13 : 17) ? 2 : 1, fz = Math.min(16, px * every * (small ? .72 : .8), (f.x0 - b.x) * .30); g.textAlign = "right"; g.textBaseline = "middle"; for (let v = Math.ceil(f.s / line) * line, k = Math.round(v / line); v <= f.max; v += line, k++) { const y = f.y(v), m = k % every === 0; P.line(g, f.x0 - 3, y, f.right, y, m ? 1.2 : .6, "rgba(214,228,255," + (m ? .34 : .18) + ")"); if (m && (Math.abs(v - f.s) > line * .5 || v === f.s)) { g.font = "800 " + fz + "px " + MT.FONT; g.fillStyle = "#e6eeff"; g.fillText(num(v), f.x0 - 7 - (c.handle && v === f.s ? 12 : 0), y + 1); } }
    if (f.s % line) { g.font = "800 " + fz + "px " + MT.FONT; g.fillStyle = "#ffd35e"; g.fillText(num(f.s), f.x0 - 7, f.y0 + 1); }
    const w0 = Math.min(f.cw * 1.42, H * 1.15), order = vals.map((v, i) => i).sort((a, z) => vals[z] - vals[a]); g.save(); g.beginPath(); g.rect(f.x0 - 2, b.y + 2, b.x + b.w - f.x0, f.y0 - b.y - 1); g.clip();
    for (const i of order) { const k = c.n[i], h = (f.y0 - f.y(vals[i])) * up, im = pics["peak" + LET[Object.keys(M).indexOf(k) % 4]], w = w0 * (c.wide === k ? 1.75 : 1), x = f.x(i), fh = h / .9615, hot = !small && lit.includes(i); if (h < 2) continue; if (hot) P.add(g, () => P.glow(g, x, f.y0 - h * .7, Math.max(w * .7, h * .6), GOLD, .5)); g.drawImage(im, x - w / 2 * 1.03, f.y0 - h - fh * .0192, w * 1.03, fh); }
    g.restore(); for (const i of order) { const y = f.y0 - (f.y0 - f.y(vals[i])) * up, x = f.x(i), fs = small ? 9 : 15, red = !small && bad === i, hot = !small && (lit.includes(i) || grab && grab.i === i || c.pull === i); P.line(g, x, y, x, y - fs * 1.5, small ? 1.5 : 2.2, "#fff"); g.fillStyle = red ? "#ff5d73" : hot ? "#ffd35e" : "#ec3b7a"; const wv = MT.calm ? 0 : Math.sin(time * 5 + i) * fs * .10; g.beginPath(); g.moveTo(x, y - fs * 1.5); g.quadraticCurveTo(x + fs * .5, y - fs * 1.5 + wv, x + fs, y - fs * 1.15 + wv); g.lineTo(x, y - fs * .75); g.fill(); if (red || hot && !lit.includes(i)) { g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeStyle = red ? "#ff5d73" : "#ffd35e"; g.beginPath(); g.moveTo(f.x0, y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); } }
    P.line(g, f.x0 - 3, f.y0, f.right, f.y0, 2.2, "#e6eeff"); P.line(g, f.x0 - 3, f.y0, f.x0 - 3, f.y1 - 4, 2.2, "#e6eeff"); const z = Math.min(f.foot * .36, f.cw * .20, small ? 17 : 19); g.textAlign = "center"; for (let i = 0; i < f.n; i++) { const hot = !small && lit.includes(i); g.font = "800 " + z * (small ? .92 : .95) + "px " + MT.FONT; g.fillStyle = "#cfdcff"; g.fillText(c.n[i], f.x(i), f.y0 + f.foot * .30, f.cw - 4); g.font = "800 " + z * 1.12 + "px " + MT.FONT; g.fillStyle = hot ? "#fff" : "#ffd98a"; g.fillText(num(M[c.n[i]]) + (small ? "" : " m"), f.x(i), f.y0 + f.foot * .72, f.cw - 4); }
    return f;
  }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if ((badT -= dt) <= 0) bad = -1; rise = Math.min(1, rise + dt / .9); if (phase === "come" && pt > 1.1) ask(); const q = now();
      if (phase === "yes" && q.do === "wrong" && pt > .35) { const v = M[q.n[q.w]], d = v - have[q.w]; have[q.w] += U.clamp(d, -dt * 6000, dt * 6000); }
      if (phase === "yes" && pt > (q.do === "ask" ? 2.6 : 3)) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(q.ok); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G, up = U.back(rise); g.clearRect(0, 0, W, H); P.cover(g, pics.day, W, H, G.wide ? .5 : .12, .3, 1 + (MT.calm ? 0 : .012 + .012 * Math.sin(time * .15)));
      if (!MT.calm) { g.fillStyle = "#fff"; for (let i = 0; i < 34; i++) { const s = 1 + i % 3 * .7, x = ((i * .618 + time * (.012 + .008 * (i % 4)) + .02 * Math.sin(time * .8 + i)) % 1) * (W + 20) - 10, y = ((i * .377 + time * (.030 + .015 * (i % 3))) % 1) * H; g.globalAlpha = .35 + .15 * (i % 3); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } g.globalAlpha = 1; }
      if (q.do === "card") q.cards.forEach((c, i) => { const won = phase === "yes" && c.fair, b = G.boxes[i], z = press === i ? .985 : 1; g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(z, z); g.translate(-b.x - b.w / 2, -b.y - b.h / 2); if (phase === "yes" && !won) g.globalAlpha = .45; chart(g, b, c, c.n.map(k => c.false && c.false[k] || M[k]), true, Math.min(1, up), won ? "#ffd35e" : bad === i ? "#ff5d73" : null); g.restore(); });
      else { const f = chart(g, G.boxes[0], { n: q.n, start, handle: q.do === "scale" && phase !== "yes", pull: q.do === "pull" && phase === "play" ? q.w : -1 }, have, false, Math.min(1.04, up), null);
        if (q.do === "scale" && phase !== "yes") { const y = f.y0, x = f.x0 - 3, r = G.side ? 13 : 16; P.add(g, () => P.glow(g, x, y, r * 2.4, GOLD, .5 + .2 * Math.sin(time * 4))); g.fillStyle = "#ffb81c"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#0a1b47"; g.beginPath(); g.moveTo(x - r * .45, y - r * .2); g.lineTo(x + r * .45, y - r * .2); g.lineTo(x, y + r * .5); g.fill(); }
        if (phase === "play" && !moved && pt > .6 && (q.do === "pull" || q.do === "scale")) { const c = (pt % 2.4) / 2.4, t = U.ease(U.clamp((c - .2) / .5, 0, 1)); if (q.do === "pull") P.finger(g, f.x(q.w), f.y(300) - 8 - t * (f.y0 - f.y1) * .4, c > .15 && c < .8, Math.min(1, c * 8, (1 - c) * 6)); else P.finger(g, f.x0 + 12, f.y0 + t * 44, c > .15 && c < .8, Math.min(1, c * 8, (1 - c) * 6)); }
      }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { const i = press; press = -1; grab = null; if (type === "up" && i >= 0 && phase === "play" && now().do === "card") { const q = now(), c = q.cards[i]; if (c.fair) { const b = geo().boxes[i]; sparks.burst(b.x + b.w / 2, b.y + b.h / 2, 24, GOLD, 260); right("Yes! Same width, right heights, scale from 0."); } else wrong(i, c.why); } return; }
      if (phase !== "play") return; const G = geo(), q = now();
      if (type === "move") { if (!grab) return; if (q.do === "scale") { const v = U.clamp(Math.round((5000 - (py - grab.y) * 5000 / 90) / 500) * 500, 0, 5000); if (v !== start) { start = v; moved = true; host.sound("tick"); } } else { have[grab.i] = U.clamp(grab.v + (grab.y - py) * grab.per, 150, 9000); moved = true; if (bad === grab.i) bad = -1; const k = Math.floor(have[grab.i] / 1000); if (k !== grab.k) { grab.k = k; host.sound("fill", Math.min(7, k)); } } return; }
      if (type !== "down") return; if (q.do === "card") { press = G.boxes.findIndex(b => px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h); if (press >= 0) host.sound("tap"); return; }
      const f = frame(G.boxes[0], { n: q.n, start }), i = Math.floor((px - f.x0) / f.cw - .17);
      if (q.do === "scale") { if (py > f.y0 - 70 && py < f.y0 + 46) { grab = { y: py - (5000 - start) * 90 / 5000 }; host.sound("pick"); } return; }
      if (i < 0 || i >= f.n || py < f.y1 - 26 || py > f.y0 + f.foot) return; if (q.do === "pull" && i === q.w) { host.sound("pick"); grab = { i, y: py, v: have[i], per: f.per, k: 0 }; return; }
      if (q.do === "wrong") { if (i === q.w) { lit = [i]; right(q.n[i] + " is " + num(M[q.n[i]]) + " m, not about " + num(Math.round(have[i] / 100) * 100) + "."); sparks.burst(f.x(i), f.y(have[i]), 18, GOLD, 200); } else wrong(i, q.n[i] + " is " + num(M[q.n[i]]) + " m, and it is drawn right there."); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(), f = q.n && frame(G.boxes[0], { n: q.n, start }); return { phase, step, do: q.do, n: q.n || [], w: q.w, false: q.false, cards: (q.cards || []).map(c => ({ fair: !!c.fair, start: c.start || 0, wide: c.wide || "", false: c.false || null })), boxes: G.boxes, right: q.right || "", start, moving: phase !== "play", cols: f ? q.n.map((k, i) => ({ x: f.x(i), from: f.y(have[i]), to: f.y(M[k]), mid: (f.y0 + f.y(have[i])) / 2 })) : [], x0: f ? f.x0 : 0, y0: f ? f.y0 : 0, cw: f ? f.cw : 0, h: f ? f.y0 - f.y1 : 0, bot: G.bot, limit: q.do === "card" ? G.H : G.H - G.panel }; }
  };
};
