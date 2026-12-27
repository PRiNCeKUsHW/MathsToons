/* Shoe shop: put sizes in order, then read what the order tells. */
MT.games.shoes = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), sum = a => a.reduce((x, y) => x + y, 0), COL = "abcde";
  let step = -1, phase = "", pt = 0, time = 0, list = [], sel = -1, press = null, dead = false, bad = {}, chosen = new Set(), glow = [], last = [];

  const group = (kinds, counts) => kinds.flatMap((v, i) => Array(counts[i]).fill(v)), near = (v, d) => { const o = new Set([v]); for (const x of U.shuffle(d)) if (o.size < 3 && v + x > 0) o.add(v + x); return U.shuffle([...o]).map(String); }, sorted = a => a.slice().sort((x, y) => x - y);
  const plan = (() => {
    const mess = a => { let b, t = 0; do { b = U.shuffle(a); t++; } while (t < 80 && b.filter((v, i) => v !== sorted(a)[i]).length < Math.min(4, a.length - 2)); return b; };
    const s1 = ri(2, 4), a = group([s1, s1 + 1, s1 + 2, s1 + 3], pick([[1, 2, 2, 1], [2, 1, 2, 1], [1, 2, 1, 2], [1, 1, 2, 2]])), cut = s1 + 1, more = a.filter(v => v > cut).length;
    const s2 = ri(3, 4), n2 = pick([[1, 2, 4, 1, 1], [2, 1, 1, 4, 1], [1, 4, 1, 2, 1], [1, 1, 2, 4, 1], [2, 1, 4, 1, 1]]), b = group([0, 1, 2, 3, 4].map(i => s2 + i), n2), mode = s2 + n2.indexOf(4);
    const n3 = [ri(2, 5), ri(4, 8), ri(3, 7), ri(1, 4)], gap = ri(1, 2), all = sum(n3), s3 = ri(3, 5), c = mess(group([4, 5, 6, 7, 8], pick([[2, 2, 2, 1, 2], [1, 3, 2, 2, 1], [2, 1, 3, 1, 2], [2, 2, 1, 3, 1]]))), lim = pick([5, 6]);
    return [
      { do: "sort", v: mess(a), secs: 60, ask: "Smallest first, row by row. Tap two pairs to swap them." },
      { do: "ask", v: sorted(a), hit: v => v > cut, q: "How many pairs are bigger than size " + cut + "?", right: more, options: near(more, [-1, 1, 2, a.filter(v => v >= cut).length - more]), hint: v => +v === a.filter(v => v >= cut).length ? "Size " + cut + " itself is not bigger than " + cut + "." : "Look where size " + cut + " ends. Count everything after it.", secs: 35, ok: "Yes, " + more + " pairs come after size " + cut + "." },
      { do: "sort", v: mess(b), secs: 90, ask: "Nine pairs now. Which size comes first?" },
      { do: "ask", v: sorted(b), hit: v => v === mode, q: "Which size comes most often?", right: mode, options: near(mode, [-1, 1, 2, -2].filter(d => mode + d >= s2 && mode + d <= s2 + 4)), hint: v => "Size " + v + " is there " + b.filter(x => x === +v).length + (b.filter(x => x === +v).length === 1 ? " time." : " times.") + " Another one beats it.", secs: 35, ok: "Size " + mode + " comes 4 times. The shop should buy more of these." },
      { do: "table", v: [], sizes: n3.map((_, i) => s3 + i), n: n3, gap, q: "There are " + all + " pairs in all. How many are size " + (s3 + gap) + "?", right: n3[gap], options: near(n3[gap], [-1, 1, 2, -2]), hint: () => "Add " + n3.filter((_, i) => i !== gap).join(" + ") + ", then see what is missing to " + all + ".", secs: 60, ok: n3.join(" + ") + " = " + all },
      { do: "tap", v: c, lim, hit: v => v > lim, secs: 45, ask: "A team needs shoes bigger than size " + lim + ". Tap them all.", ok: c.filter(v => v > lim).length + " pairs are bigger than size " + lim + "." }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, panel = q.do === "sort" || q.do === "tap" ? (side ? 0 : 118) : side ? 96 : Math.min(196, H * .27), top = side ? 58 : 122, x0 = side && !(q.do === "ask" || q.do === "table") ? 12 : 10, w = W - 20, n = Math.max(1, list.length), RH = 1.62; let best = null;
    for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c); if (c * r - n >= c || (n === 6 && c === 4) || (n === 9 && (c === 4 || c === 6 || c === 7 || c === 8))) continue; const free = side && !panel ? 96 : 0, m = Math.min(w / c / 2.16, (H - top - panel - free - 8) / r / RH, wide ? 116 : 92); if (!best || m > best.m) best = { m, c, r }; }
    const { m, c, r } = best, hh = r * RH * m, mid = top + (H - top - panel - (side && !panel ? 96 : 0)) / 2, y0 = mid - hh / 2;
    return { W, H, side, wide, m, c, r, top, bottom: H - panel, spot: i => { const row = Math.floor(i / c); return { x: W / 2 + (i % c - (c - 1) / 2) * 2.16 * m, y: y0 + (row + 1) * RH * m - .20 * m }; }, row: k => y0 + (k + 1) * RH * m - .20 * m };
  }

  /* ---- the steps ---- */
  function begin() {
    const q = now(); pt = 0; sel = -1; press = null; bad = {}; glow = []; chosen = new Set(); phase = "come"; host.pips(plan.length, step); host.toast(""); host.eq(q.do === "sort" ? "Put the sizes in order" : q.do === "tap" ? "Bigger than " + q.lim : q.do === "table" ? "The stock list" : "Read the shelves");
    if (q.do === "ask" && last.length === q.v.length && last.every((s, i) => s.v === q.v[i])) list = last; else { let c = ri(0, 4); list = q.v.map(v => ({ v, c: c = (c + ri(1, 4)) % 5, dx: 0, dy: 0, z: 0, in: 1 })); host.sound("whoosh"); }
  }
  function ask() { const q = now(); phase = "play"; pt = 0; if (q.do === "sort" || q.do === "tap") { host.toast(q.ask, false, 0); host.clock.start(q.secs, late); } else host.ask(q.q, q.options, String(q.right), q.hint, () => { glow = list.map((s, i) => q.hit && q.hit(s.v) ? i : -1).filter(i => i >= 0); shine(); yes(q.ok); }, q.secs); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; sel = -1; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; host.toast(t, false, 0); }
  function shine() { const G = geo(); glow.forEach(i => { const p = G.spot(i); sparks.burst(p.x, p.y - .8 * G.m, 9, GOLD, 170); }); }
  function done(t) { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); yes(t); }
  function tap(i) {
    const q = now(), G = geo(); if (q.do === "tap") { if (chosen.has(i)) return; const s = list[i]; if (!q.hit(s.v)) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = { i, t: 1.2 }; host.toast("Oops! " + s.v + " is not bigger than " + q.lim + ".", true, 2200); return; } chosen.add(i); host.sound("fill", chosen.size - 1); const p = G.spot(i); sparks.burst(p.x, p.y - .8 * G.m, 8, GOLD, 150); if (chosen.size === list.filter(s => q.hit(s.v)).length) { glow = [...chosen]; done(q.ok); } return; }
    if (sel < 0) { sel = i; host.sound("pick"); return; } if (sel === i) { sel = -1; host.sound("tap"); return; }
    const a = G.spot(sel), b = G.spot(i), A = list[sel], B = list[i]; list[sel] = B; list[i] = A; A.dx += a.x - b.x; A.dy += a.y - b.y; B.dx += b.x - a.x; B.dy += b.y - a.y; A.z = B.z = 1; sel = -1; host.sound("whoosh");
    if (list.every((s, k) => !k || list[k - 1].v <= s.v)) { last = list; glow = list.map((_, k) => k); const v = list.map(s => s.v); setTimeout(() => { if (!dead) shine(); }, 350); done(v.join(", ")); }
  }

  /* ---- drawing ---- */
  function pair(g, G, s, i) {
    const p = G.spot(i), m = G.m, on = sel === i, q = now(), up = (on ? .10 + (MT.calm ? 0 : .02 * Math.sin(time * 6)) : 0) * m, x = p.x + s.dx, drop = s.in > 0 ? (1 - U.back(U.clamp(1 - s.in, 0, 1))) * -G.H * .7 : 0, y = p.y + s.dy - up + drop - Math.sin(Math.min(1, s.z) * Math.PI) * .18 * m, hot = glow.includes(i) || chosen.has(i), red = bad.i === i;
    g.fillStyle = "rgba(12,5,2," + (on ? .30 : .48) + ")"; g.beginPath(); g.ellipse(p.x + s.dx + .05 * m, p.y + s.dy + drop + .02 * m, 1.0 * m, .10 * m, 0, 0, 7); g.fill();
    if (hot || on) P.add(g, () => P.glow(g, x, y - .7 * m, 1.55 * m, GOLD, on ? .42 : .36));
    const bw = 2 * .36 * m * pics.box.width / pics.box.height, bh = .72 * m, sh = 1.04 * m, sw = sh * pics.shoea.width / pics.shoea.height; g.drawImage(pics.box, x - bw / 2, y - .565 * m, bw, bh); g.fillStyle = "rgba(40,16,4,.34)"; g.beginPath(); g.ellipse(x + .02 * m, y - .545 * m, .86 * m, .060 * m, 0, 0, 7); g.fill(); g.drawImage(pics["shoe" + COL[s.c]], x - sw / 2 - .02 * m, y - 1.455 * m, sw, sh);
    const lw = 1.04 * m, lh = .43 * m, ly = y - .255 * m; g.fillStyle = red ? "#ff5d73" : hot ? "#ffd35e" : "#f7f3ea"; P.round(g, x - lw / 2, ly - lh / 2, lw, lh, .05 * m); g.fill(); g.font = "800 " + .42 * m + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = red ? "#fff" : "#0a1b47"; g.fillText(s.v, x, ly + .025 * m);
    if (on) { g.lineWidth = 3.5; g.strokeStyle = "#ffd35e"; P.round(g, x - .99 * m, y - .57 * m, 1.98 * m, .60 * m, 6); g.stroke(); }
  }
  function table(g, G) {
    const q = now(), n = q.n.length, w = Math.min(G.W - 24, 560), h = Math.min(w / 1.749, G.bottom - G.top - 16), ww = Math.min(w, h * 1.749), x = G.W / 2 - ww / 2, y = (G.top + G.bottom) / 2 - h / 2; g.fillStyle = "rgba(0,0,0,.4)"; P.round(g, x + 3, y + 10, ww, h, 14); g.fill(); g.drawImage(pics.slate, x, y, ww, h);
    const x0 = x + ww * .08, x1 = x + ww * .92, c0 = ww * .20, cw = (x1 - x0 - c0) / n, ya = y + h * .32, yb = y + h * .67, z = Math.min(h * .19, cw * .72); g.textBaseline = "middle"; g.fillStyle = "#e9eefc"; g.textAlign = "left"; g.font = "800 " + z * .72 + "px " + MT.FONT; g.fillText("Size", x0, ya); g.fillText("Pairs", x0, yb); P.line(g, x0, (ya + yb) / 2, x1, (ya + yb) / 2, 2, "rgba(233,238,252,.45)");
    g.textAlign = "center"; q.sizes.forEach((s, i) => { const cx = x0 + c0 + cw * (i + .5); P.line(g, cx - cw / 2, y + h * .17, cx - cw / 2, y + h * .83, 2, "rgba(233,238,252,.28)"); g.font = "800 " + z + "px " + MT.FONT; g.fillStyle = "#ffd98a"; g.fillText(s, cx, ya + z * .06); const hid = i === q.gap && phase !== "yes"; if (i === q.gap) { g.fillStyle = hid ? "rgba(255,184,28," + (.75 + .2 * Math.sin(time * 4)) + ")" : "#8bd450"; P.round(g, cx - cw * .40, yb - z * .72, cw * .8, z * 1.44, 8); g.fill(); } g.fillStyle = i === q.gap ? "#0a1b47" : "#fff"; g.fillText(hid ? "?" : q.n[i], cx, yb + z * .06); });
  }

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (bad.t && (bad.t -= dt) <= 0) bad = {}; list.forEach((s, i) => { const k = Math.exp(-dt * 8); s.dx *= k; s.dy *= k; s.z = Math.max(0, s.z - dt * 2.4); if (s.in > 0 && pt > i * .045) { s.in = Math.max(0, s.in - dt / .5); if (!s.in) host.sound("clack", i); } });
      if (phase === "come" && pt > .5 && list.every(s => !s.in)) ask();
      if (phase === "yes" && pt > (now().do === "sort" ? 2.4 : 2.6)) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(sorted(now().v).join(", ")); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, m } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.wall, W, H, .5, .15);
      if (q.do === "table") { g.fillStyle = "rgba(10,5,2,.35)"; g.fillRect(0, 0, W, H); table(g, G); } else {
        const sw = Math.max(G.c * 2.16 * m + .5 * m, Math.min(W * 1.02, G.c * 2.16 * m + 1.4 * m)), sh = m * .64; for (let k = 0; k < G.r; k++) { const y = G.row(k); g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(W / 2 - sw / 2 + 6, y + .06 * m, sw - 12, .34 * m); g.drawImage(pics.shelf, W / 2 - sw / 2, y - .235 * m, sw, sh); P.add(g, () => { g.save(); g.translate(W / 2, y + .16 * m); g.scale(1, .16); P.glow(g, 0, 0, sw * .5, "255,190,100", .55); g.restore(); }); }
        list.forEach((s, i) => { if (s.z <= 0 && sel !== i) pair(g, G, s, i); }); list.forEach((s, i) => { if (s.z > 0 || sel === i) pair(g, G, s, i); });
        if (step === 0 && phase === "play" && pt > .9) { const s = sorted(q.v), a = list.findIndex((x, i) => x.v !== s[i]), b = list.findIndex((x, i) => i > a && x.v === s[a]); if (a >= 0 && b >= 0 && pt < 14) { const i = sel < 0 ? b : a, p = G.spot(i), t = (pt % 1.8) / 1.8; if (sel !== i) P.finger(g, p.x + .3 * m, p.y - .2 * m, t > .4 && t < .7, Math.min(1, t * 6, (1 - t) * 5)); } }
      }
      sparks.draw(g);
    },
    pointer(type, px, py) { if (type !== "down" || phase !== "play" || (now().do !== "sort" && now().do !== "tap")) return; const G = geo(), i = list.findIndex((s, k) => { const p = G.spot(k); return Math.abs(px - p.x) < 1.06 * G.m && py < p.y + .22 * G.m && py > p.y - 1.4 * G.m; }); if (i >= 0) tap(i); },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, v: list.map(s => s.v), hits: q.do === "tap" ? list.map(s => q.hit(s.v)) : [], chosen: [...chosen], right: String(q.right), moving: phase !== "play" || list.some(s => s.z > .2), spots: list.map((_, i) => { const p = G.spot(i); return { x: p.x, y: p.y - .5 * G.m }; }), m: G.m, top: G.row(0) - 1.40 * G.m, low: G.row(G.r - 1) + .25 * G.m, bottom: G.bottom, sel, n: q.n || [], gap: q.gap }; }
  };
};
