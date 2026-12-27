/* Tiger watch: compare a table with its bar graph, find the bar that is wrong and put it right. */
MT.games.tigers = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), num = P.num;
  let step = -1, phase = "", pt = 0, time = 0, have = [], show = [], grab = null, dead = false, bad = -1, badT = 0, lit = [], joy = 0, press = -1;

  const plan = (() => {
    const Y = ["2006", "2010", "2014", "2018", "2022"], T = [1400, 1700, 2200, 3000, 3700], opt = (v, d) => { const o = new Set([v]); for (const x of d) if (o.size < 3 && x > 0) o.add(x); return U.shuffle([...o]).map(num); };
    const w = pick([0, 1, 2, 3]), off = T.slice(); off[w] = T[w] + (w === 3 ? -1000 : pick([900, 1000, 1100])); const g = ri(1, 3), N = U.shuffle([10, 15, 20, 25, 30, 35]).slice(0, 4), two = U.shuffle([0, 1, 2, 3]).slice(0, 2), off2 = N.slice(); two.forEach(i => { off2[i] = N[i] + (N[i] > 20 ? -pick([10, 15]) : pick([10, 15])); });
    const tig = { x: Y, v: T, line: 500, max: 4000, tol: 100, head: ["Year", "Tigers"] };
    return [
      { ...tig, do: "find", w, on: off, secs: 45, ask: "The table is right. One bar does not match it. Tap that bar." },
      { ...tig, do: "fix", w: [w], on: off, secs: 45, q: "Now pull the bar of " + Y[w] + " to the right height." },
      { ...tig, do: "ask", on: T, about: [2, 3], q: "When did the number grow most?", right: "2014\u201318", options: ["2010\u201314", "2014\u201318", "2018\u201322"], hint: v => "In " + v + " it grew by " + (v[3] === "0" ? "500" : "700") + ". Look for a taller step.", secs: 45, ok: "3,000 \u2212 2,200 = 800, the tallest step." },
      { x: ["Deer", "Boar", "Monkey", "Peacock"], v: N, line: 5, max: 40, tol: 1, head: ["Animal", "Seen"], do: "fix", w: two, on: off2, find: true, secs: 80, q: "A day in the forest. Two bars are wrong. Find them and put them right." },
      { ...tig, do: "ask", on: T, hide: g, about: [g], q: "One number is gone. How many tigers in " + Y[g] + "?", right: num(T[g]), options: opt(T[g], U.shuffle([T[g] + 500, T[g] - 500, T[g] + 1000])), hint: () => "Go from the top of the bar straight to the scale. Between two lines there are 500.", secs: 45, ok: "The bar of " + Y[g] + " ends at " + num(T[g]) + "." },
      { ...tig, do: "ask", on: T, about: [0, 4], q: "How many more tigers were there in 2022 than in 2006?", right: "2,300", options: opt(2300, U.shuffle([5100, 2700, 1300])), hint: v => v === "5,100" ? "That is both numbers together. How many more means subtract." : "3,700 take away 1,400.", secs: 50, ok: "3,700 \u2212 1,400 = 2,300 more tigers. Good news!" }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, panel = side ? 96 : Math.min(196, H * .27), peek = side || wide ? 0 : Math.min(74, H * .075), top = (side ? 60 : 118) + peek, bot = H - panel - (side ? 5 : 12), bw = side ? Math.min(W - 216, 660) : wide ? Math.min(W - 320, 820) : W - 12, bx = side ? 206 : wide ? (W - bw) / 2 - 60 : 6, th = side ? 46 : wide ? 76 : 70, lab = side ? 62 : wide ? 88 : 60, x0 = bx + lab, n = q.v.length, right = bx + bw - (side ? 12 : 16), y1 = top + (side ? 14 : 20), y0 = bot - th - (side ? 6 : 10), cw = (right - x0) / n;
    return { W, H, side, wide, panel, peek, top, bot, bx, bw, th, x0, right, y0, y1, n, cw, w: Math.min(cw * .62, 96), x: i => x0 + (i + .5) * cw, y: v => y0 - (y0 - y1) * v / q.max };
  }

  /* ---- the steps ---- */
  function begin(again) { const q = now(); pt = 0; bad = -1; grab = null; lit = []; phase = "come"; host.pips(plan.length, step); host.toast(""); host.eq(q.do === "find" ? "Which bar is wrong?" : q.do === "fix" ? "Put it right" : "Read the graph"); const same = have.length === q.on.length && (step === 1 || step === 5 || step === 2 && !again); have = q.on.slice(); show = same ? show : q.v.map(() => 0); if (!same) host.sound("whoosh"); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.do === "find") { host.toast(q.ask, false, 0); host.clock.start(q.secs, late); return; }
    if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => { lit = q.about; shine(); yes(q.ok); }, q.secs);
    host.task(q.q, "Done", () => { const G = geo(), tol = Math.max(q.tol, 7 * q.max / (G.y0 - G.y1)), i = q.v.findIndex((v, k) => Math.abs(v - have[k]) > tol); bad = q.find ? -1 : i; badT = 3; if (i < 0) return ""; const left = q.v.filter((v, k) => Math.abs(v - have[k]) > tol).length; return q.find && left > 1 ? "There are still " + left + " bars that do not match the table." : q.x[i] + " should be " + num(q.v[i]) + ". The bar shows about " + num(Math.round(have[i] / q.tol) * q.tol) + "."; }, () => { have = q.v.slice(); lit = q.w; shine(); yes("Now every bar matches the table."); }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; joy = 1; host.toast(t, false, 0); }
  function shine() { const G = geo(), q = now(); lit.forEach(i => { for (let k = -1; k < 2; k++) sparks.burst(G.x(i) + k * G.w * .4, G.y(q.v[i]), 7, GOLD, 170); }); }

  /* ---- drawing ---- */
  function board(g, x, y, w, h) { const im = pics.board, n = Math.max(1, Math.round(h / (w * im.height / im.width))), hh = h / n; g.fillStyle = "rgba(0,0,0,.36)"; P.round(g, x + 3, y + 10, w, h, 10); g.fill(); for (let i = 0; i < n; i++) g.drawImage(im, x, y + i * hh, w, hh + .6); }
  function tiger(g, x, y, s) { const im = pics.tiger, b = MT.calm ? 0 : Math.sin(time * 1.3) * s * .012 - Math.abs(Math.sin(joy * 9)) * joy * s * .07, a = MT.calm ? 0 : Math.sin(time * .7) * .03 + Math.sin(joy * 14) * .05 * joy; g.save(); g.translate(x, y + b + s * .5); g.rotate(a); g.drawImage(im, -s / 2, -s, s, s); g.restore(); }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); joy = Math.max(0, joy - dt * .6); if ((badT -= dt) <= 0) bad = -1; const q = now(), M = q.max; show = show.map((v, i) => v + U.clamp(have[i] - v, -dt * M * 3, dt * M * (phase === "come" ? 1.3 : 3))); if (phase === "come" && pt > (step === 1 || step === 5 ? .4 : .9) && show.every((v, i) => Math.abs(v - have[i]) < M * .002)) ask();
      if (phase === "yes" && pt > (q.do === "find" ? 1.9 : 2.8)) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win("3,700 \u2212 1,400 = 2,300"); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.day, W, H, G.wide ? .5 : .82, .2); if (!MT.calm) P.add(g, () => { for (let i = 0; i < 14; i++) { const t = time * .05 + i * .37, x = ((i * .618 + t * .3) % 1) * W, y = H * (.25 + .5 * ((i * .37 + Math.sin(t * 2 + i) * .05 + 1) % 1)); P.glow(g, x, y, 5 + i % 4 * 2, "255,236,170", .30 + .2 * Math.sin(time * 1.6 + i * 2)); } });
      if (G.peek) { const s = Math.min(150, W * .36); tiger(g, W * .77, G.top - G.peek * .92 + s * .47, s); } else { const s = G.side ? Math.min(176, G.bot - G.top - 24) : Math.min(330, (G.bot - G.top) * .72); const x = G.side ? 108 : G.bx + G.bw + s * .30; g.fillStyle = "rgba(2,8,2,.35)"; g.beginPath(); g.ellipse(x, G.bot - 2, s * .42, s * .06, 0, 0, 7); g.fill(); tiger(g, x, G.bot - s * .47, s); }
      board(g, G.bx, G.top, G.bw, G.bot - G.top); g.fillStyle = "rgba(14,8,4,.42)"; P.round(g, G.x0 - 6, G.y1 - 8, G.right - G.x0 + 12, G.y0 - G.y1 + 10, 6); g.fill();
      /* the scale */
      const nl = q.max / q.line, u = (G.y0 - G.y1) / nl, every = u < 17 ? 2 : 1, fz = Math.min(G.side ? 12.5 : 17, u * every * .72); g.textAlign = "right"; g.textBaseline = "middle"; for (let i = 0; i <= nl; i++) { const y = G.y0 - i * u, m = i % every === 0; P.line(g, G.x0 - 4, y, G.right, y, m ? 1.4 : .7, "rgba(255,240,208," + (m ? .42 : .22) + ")"); if (m) { g.font = "800 " + fz + "px " + MT.FONT; g.fillStyle = "#fff0d2"; g.fillText(num(i * q.line), G.x0 - 9, y + 1); } } P.line(g, G.x0 - 2, G.y0, G.x0 - 2, G.y1 - 6, 2.6, "#fff0d2");
      const fur = pics.bar; for (let i = 0; i < G.n; i++) {
        const y = G.y(show[i]), h = G.y0 - y, x = G.x(i) - G.w / 2, act = grab && grab.i === i || press === i, hot = lit.includes(i); if (h < 1) continue; if (hot) P.add(g, () => P.glow(g, G.x(i), y + h * .3, Math.max(G.w, h * .7), GOLD, .32)); g.fillStyle = "rgba(0,0,0,.38)"; g.fillRect(x + 5, y + 5, G.w, h - 5); const sh = Math.min(fur.height, h * fur.width / G.w); g.drawImage(fur, 0, i % 2 ? 0 : fur.height - sh, fur.width, sh, x, y, G.w, h);
        const f = g.createLinearGradient(x, 0, x + G.w, 0); f.addColorStop(0, "rgba(255,244,210,.20)"); f.addColorStop(.3, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(20,8,0,.42)"); g.fillStyle = f; g.fillRect(x, y, G.w, h); g.fillStyle = act ? "#ffd35e" : "rgba(255,243,214,.92)"; g.fillRect(x - 2, y - 1.5, G.w + 4, 3); if (bad === i || hot || act) { g.lineWidth = 3.5; g.strokeStyle = bad === i ? "#ff5d73" : "#ffd35e"; g.strokeRect(x - 3, y - 3, G.w + 6, h + 4); }
        if (grab && grab.i === i) { g.setLineDash([6, 5]); P.line(g, G.x0, y, x, y, 2, "#ffd35e"); g.setLineDash([]); }
      }
      /* the table */
      const ty = G.y0 + (G.side ? 5 : 8), th = G.th - 2, hx = G.bx + 7, tw = G.right + 4 - hx; P.plate(g, hx, ty, tw, th, 8, .90); P.line(g, hx + 6, ty + th * .46, hx + tw - 6, ty + th * .46, 1.2, "rgba(214,226,255,.32)"); g.textBaseline = "middle"; const z = Math.min(th * .33, G.cw * (q.v.length > 4 ? .275 : .225)); g.textAlign = "center"; g.fillStyle = "#c9d6f7"; g.font = "800 " + Math.min(z * .82, (G.x0 - hx) * .285) + "px " + MT.FONT; g.fillText(q.head[0], (hx + G.x0) / 2, ty + th * .25); g.fillText(q.head[1], (hx + G.x0) / 2, ty + th * .74);
      for (let i = 0; i < G.n; i++) { const x = G.x(i), hid = q.hide === i && phase !== "yes"; P.line(g, x - G.cw / 2, ty + 5, x - G.cw / 2, ty + th - 5, 1, "rgba(214,226,255,.25)"); g.font = "800 " + z + "px " + MT.FONT; g.fillStyle = "#e9eefc"; g.fillText(q.x[i], x, ty + th * .25); if (q.hide === i) { g.fillStyle = hid ? "rgba(255,184,28," + (.78 + .2 * Math.sin(time * 4)) + ")" : "#8bd450"; P.round(g, x - G.cw * .42, ty + th * .52, G.cw * .84, th * .42, 6); g.fill(); } g.fillStyle = q.hide === i ? "#0a1b47" : "#ffd98a"; g.font = "800 " + z * 1.12 + "px " + MT.FONT; g.fillText(hid ? "?" : num(q.v[i]), x, ty + th * .75); }
      if (step === 1 && phase === "play" && Math.abs(have[q.w[0]] - q.on[q.w[0]]) < 1 && pt > .7) { const i = q.w[0], c = (pt % 2.2) / 2.2, t = U.ease(U.clamp((c - .2) / .5, 0, 1)), d = q.v[i] < q.on[i] ? 1 : -1; P.finger(g, G.x(i), G.y(q.on[i]) + d * t * 46, c > .15 && c < .8, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { grab = null; press = -1; return; } if (phase !== "play") return; const G = geo(), q = now(), i = Math.floor((px - G.x0) / G.cw);
      if (type === "move") { if (grab) { const v = U.clamp(grab.v + (grab.y - py) / (G.y0 - G.y1) * q.max, 0, q.max); if (Math.floor(v / q.line) !== Math.floor(have[grab.i] / q.line)) host.sound("tick"); have[grab.i] = v; show[grab.i] = v; if (bad === grab.i) bad = -1; } return; }
      if (type !== "down" || i < 0 || i >= G.n || py < G.y1 - 24 || py > G.bot) return;
      if (q.do === "find") { press = i; if (i === q.w) { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); lit = [i]; sparks.burst(G.x(i), G.y(have[i]), 16, GOLD, 190); yes(q.x[i] + " should be " + num(q.v[i]) + ". The bar shows about " + num(q.on[i]) + "."); } else { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.6; host.toast("Oops! " + q.x[i] + " is " + num(q.v[i]) + ", and the bar ends right there.", true, 0); } return; }
      if (q.do === "fix") { if (!q.find && i !== q.w[0]) { host.toast(""); return; } host.sound("pick"); grab = { i, y: py, v: have[i] }; }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, v: q.v, on: q.on, have, w: q.w, right: q.right || "", tol: q.tol, moving: phase !== "play", bars: q.v.map((v, i) => ({ x: G.x(i), from: G.y(have[i]), to: G.y(v), mid: (G.y0 + G.y(have[i])) / 2 })), per: q.max / (G.y0 - G.y1), cw: G.cw, h: G.y0 - G.y1, bot: G.bot, limit: G.H - G.panel, max: q.max }; }
  };
};
