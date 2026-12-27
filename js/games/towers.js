/* Beacon towers: a tower burns when its number is bigger than every number next to it. */
MT.games.towers = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,196,96", RED = "255,86,96", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0);
  let step = -1, phase = "", pt = 0, time = 0, tw = [], miss = null, hold = null, dead = false;

  /* ---- the questions ---- */
  const near = (q, i) => { const c = i % q.cols, r = i / q.cols | 0, o = []; if (c) o.push(i - 1); if (c < q.cols - 1) o.push(i + 1); if (r) o.push(i - q.cols); if (r < q.rows - 1) o.push(i + q.cols); return o; };
  const peaks = (q, n) => n.map((v, i) => near(q, i).every(k => n[k] < v)), count = a => a.filter(Boolean).length;
  function field(cols, rows, lo, hi, least, most, ok) { // numbers that lie close together, so that a quick look at the first digit is not enough
    const q = { cols, rows }; for (let t = 0; ; t++) { const base = [ri(lo, hi), ri(lo, hi), ri(lo, hi)], n = []; while (n.length < cols * rows) { const v = Math.random() < .45 ? U.clamp(pick(base) + ri(-9, 9) * pick([1, 10, Math.max(1, Math.round((hi - lo) / 90))]), lo, hi) : ri(lo, hi); if (!n.includes(v)) n.push(v); } const c = count(peaks(q, n)); if (c >= least && c <= most && (t > 400 || !ok || ok(n))) return n; }
  }
  const plan = (() => {
    const b = ri(420, 760), c = b + pick([-1, 1]) * ri(12, 60), hi = Math.max(b, c), lo = Math.min(b, c), fits = hi + ri(4, 18), a = [ri(120, 240), b, fits, c, ri(250, 380)], s = U.shuffle([ri(110, 290), ri(300, 480), ri(490, 640), ri(650, 800), ri(810, 980)]).sort((x, y) => x - y);
    return [
      { do: "light", cols: 5, rows: 1, nums: field(5, 1, 110, 980, 2, 2, n => n[0] < n[1] && n[4] < n[3]), secs: 45, title: "Bigger than both sides", ask: "A tower burns if its number beats both neighbours. Tap those towers." },
      { do: "light", cols: 6, rows: 1, nums: field(6, 1, 1100, 9800, 2, 3, n => n[0] > n[1] || n[5] > n[4]), secs: 45, title: "Look at the ends too", ask: "A tower at the end has only one neighbour to beat." },
      { do: "fit", cols: 5, rows: 1, nums: a, at: 2, secs: 30, title: "This tower must burn", options: U.shuffle([fits, U.clamp(ri(lo + 2, hi - 2), lo + 1, hi - 1), lo - ri(5, 60)]).map(String) },
      { do: "light", cols: 3, rows: 3, nums: field(3, 3, 1100, 9800, 2, 4), secs: 60, title: "Up and down count too", ask: "Now the towers above and below are neighbours as well." },
      { do: "light", cols: 4, rows: 3, nums: field(4, 3, 1100, 9800, 3, 4), secs: 75, title: "The whole castle", ask: "Light every tower that beats all its neighbours." },
      { do: "swap", cols: 5, rows: 1, nums: [s[0], s[1], s[3], s[4], s[2]], goal: 3, secs: 70, title: "Make 3 fires burn" }
    ];
  })();
  const now = () => plan[step];

  /* ---- where things are ---- */
  function geo() {
    const W = host.W, H = host.H, q = now(), A = P.area(host, true), side = A.side, gap = q.rows > 1 ? side ? 1.72 : 1.95 : 0, need = q.rows > 1 ? .55 + gap * (q.rows - 1) + 1.42 : side ? 2.2 : 2.6, u = Math.min((Math.min(W, 1180) - 14) / q.cols / 1.14, A.h / need, 132), cw = Math.min(u * (q.rows > 1 ? 1.62 : 1.42), (W - 14) / q.cols), tall = gap * (q.rows - 1);
    let y = q.rows > 1 ? A.y + (A.h - need * u) * .5 + .62 * u : Math.max(A.y + .8 * u, A.y + A.h * (side ? 1.2 : .99) - 3.86 * u); return { W, H, side, u, cw, gap: gap * u, y, tall: tall * u, x0: W / 2 - cw * (q.cols - 1) / 2 };
  }
  const spot = (G, i) => { const q = now(); return { x: G.x0 + (i % q.cols) * G.cw, y: G.y + (i / q.cols | 0) * G.gap }; }; // the rim of the fire bowl
  const plate = (G, i) => { const p = spot(G, i); return { x: p.x, y: p.y + G.u * 1.12 }; };

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); pt = 0; miss = hold = null; host.pips(plan.length, step); host.eq(q.title); tw = q.nums.map((v, i) => ({ v, on: q.do === "fit" ? i !== q.at && peaks(q, q.nums)[i] : false, f: 0, dx: 0, dy: 0, hide: q.do === "fit" && i === q.at })); phase = "play";
    if (q.do === "light") host.task(q.ask, "Done", check, yes, q.secs);
    else if (q.do === "fit") { const m = Math.max(q.nums[1], q.nums[3]); host.ask("Which number beats both " + q.nums[1] + " and " + q.nums[3] + "?", q.options, String(q.nums[2]), v => v + " is smaller than " + m + ".", () => { tw[2].hide = false; tw[2].on = true; yes(); }, q.secs); }
    else { host.toast("Tap two towers to swap them. How can 3 of them burn?", false, 0); host.clock.start(q.secs, late); burn(); }
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; hold = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function burn() { const q = now(), p = peaks(q, tw.map(t => t.v)); let n = 0; tw.forEach((t, i) => { if (p[i] && !t.on) n++; t.on = p[i]; }); if (n) host.sound("fill", n * 2); return count(p); }
  function check() {
    const q = now(), n = tw.map(t => t.v), p = peaks(q, n), bad = tw.findIndex((t, i) => t.on && !p[i]);
    if (bad >= 0) { const k = near(q, bad).filter(j => n[j] > n[bad]).sort((a, b) => n[b] - n[a])[0]; miss = { a: bad, b: k, t: 3 }; tw[bad].on = false; return n[bad] + " is smaller than " + n[k] + " next to it."; }
    const left = tw.filter((t, i) => p[i] && !t.on).length; return left ? left === 1 ? "One more tower should burn." : left + " more towers should burn." : "";
  }
  function yes() { const q = now(), l = tw.filter(t => t.on).map(t => t.v); phase = "yes"; pt = 0; miss = null; host.sound("whoosh"); host.toast(q.do === "swap" ? "Big, small, big, small, big!" : q.do === "fit" ? q.nums[2] + " beats " + q.nums[1] + " and " + q.nums[3] + "." : l.length > 3 ? "Every fire is right!" : l.slice(0, -1).join(", ") + " and " + l[l.length - 1] + (l.length === 2 ? " beat their neighbours." : " burn."), false, 0); }
  function next() { step++; begin(); }

  function swap(a, b) {
    const G = geo(), p = spot(G, a), q = spot(G, b), t = tw[a]; tw[a] = tw[b]; tw[b] = t; tw[b].dx += p.x - q.x; tw[a].dx += q.x - p.x; tw[b].up = 1; host.sound("clack"); if (burn() >= now().goal) { host.clock.stop(); host.sound("right"); host.say("good"); yes(); }
  }

  /* ---- drawing ---- */
  function fire(g, x, y, u, f, i) { if (f < .02) return; const n = MT.calm ? 3 : Math.floor(time * 22 + i * 9) % 24, m = (n + 7) % 24, w = u * .62 * (.6 + .4 * f), h = w * 1.5 * f, b = .5 + .5 * Math.sin(time * 11 + i * 3) * Math.sin(time * 4.1 + i); P.add(g, () => { P.glow(g, x, y - u * .2, u * (1.15 + .12 * b), "255,140,50", .55 * f); g.globalAlpha = 1; g.drawImage(pics.flame, (n % 6) * 112 + .5, (n / 6 | 0) * 168 + .5, 111, 167, x - w / 2, y - h * .93, w, h); g.drawImage(pics.flame, (m % 6) * 112 + .5, (m / 6 | 0) * 168 + .5, 111, 167, x - w * .37, y - h * .72, w * .74, h * .76); }); }
  function tower(g, G, i, rise) {
    const t = tw[i], p = spot(G, i), u = G.u, x = p.x + t.dx, y = p.y + rise - (t.up || 0) * u * .16, top = y - .10 * u, row = now().rows > 1; // the picture is 1.2 u wide and 4 u high
    g.drawImage(pics.tower, x - .6 * u, top, 1.2 * u, 4 * u); if (t.f > .02) P.add(g, () => { P.glow(g, x, y + u * .35, u * .85, "255,150,60", .42 * t.f); });
    if (!t.hide) fire(g, x, y + u * .05, u, t.f, i); const m = { x, y: y + u * 1.12 }, s = String(t.v), sel = hold && hold.i === i; let k = u * (s.length > 3 ? .285 : .36);
    if (row) { k = u * .37; const w = u * 1.02, h = u * .46; g.fillStyle = "rgba(12,14,30,.94)"; g.strokeStyle = t.on ? "#ffc65c" : "rgba(226,190,130,.75)"; g.lineWidth = Math.max(1.6, u * .028); g.beginPath(); g.roundRect ? g.roundRect(m.x - w / 2, m.y - h / 2, w, h, u * .09) : g.rect(m.x - w / 2, m.y - h / 2, w, h); g.fill(); g.stroke(); }
    if (sel || miss && (miss.a === i || miss.b === i)) { const c = sel ? GOLD : RED, a = .6 + .4 * Math.sin(time * 9), w = u * 1.06, h = u * .56; g.lineWidth = 4; g.strokeStyle = "rgba(" + c + "," + a + ")"; g.beginPath(); g.roundRect ? g.roundRect(m.x - w / 2, m.y - h / 2, w, h, u * .12) : g.rect(m.x - w / 2, m.y - h / 2, w, h); g.stroke(); }
    g.font = "800 " + k + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = t.hide ? "#ffd35e" : t.on ? "#ffe2a0" : "#f4f1ea"; g.fillText(t.hide ? "?" : s, m.x, m.y + k * .06);
  }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); for (const t of tw) { t.f += ((t.on ? 1 : 0) - t.f) * (1 - Math.exp(-dt * 7)); t.dx *= Math.exp(-dt * 9); t.up = (t.up || 0) * Math.exp(-dt * 6); } if (miss && (miss.t -= dt) < 0) miss = null;
      if (phase === "yes") { if (!now().lit && pt > .15) { now().lit = true; const G = geo(); tw.forEach((t, i) => { if (t.on) { const p = spot(G, i); sparks.burst(p.x, p.y - G.u * .3, 12, GOLD, 190); } }); } if (pt > (now().do === "light" ? 2.4 : 2.8)) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) host.win("Big  small  big  small  big"); } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, u } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.dusk, W, H, .5, W > H ? .7 : 1);
      if (q.rows === 1) { const y = G.y + 3.8 * u; for (let i = 0; i < tw.length; i++) { const p = spot(G, i); g.save(); g.translate(p.x, y); g.scale(1, .20); P.glow(g, 0, 0, u * 1.1, "8,6,18", .9); g.restore(); } }
      const rise = phase === "play" && pt < .7 ? (1 - U.ease(U.clamp(pt / .65, 0, 1))) * Math.min(260, H * .4) : 0;
      if (q.rows > 1) for (let r = 0; r < q.rows; r++) { for (let c = 0; c < q.cols; c++) tower(g, G, r * q.cols + c, rise); if (r < q.rows - 1) for (let c = 0; c < q.cols; c++) { const p = spot(G, (r + 1) * q.cols + c); g.save(); g.translate(p.x, p.y + rise - u * .1); g.scale(1, .75); P.glow(g, 0, 0, u * .95, "14,10,30", .95); g.restore(); } } else tw.map((t, i) => i).sort((a, b) => (tw[a].up || 0) - (tw[b].up || 0)).forEach(i => tower(g, G, i, rise));
      sparks.draw(g); const low = Math.min(190, H * .22), v = g.createLinearGradient(0, H - low, 0, H); v.addColorStop(0, "rgba(8,6,20,0)"); v.addColorStop(1, "rgba(8,6,20,.75)"); g.fillStyle = v; g.fillRect(0, H - low, W, low);
    },
    pointer(type, px, py) {
      const q = now(); if (phase !== "play" || type !== "down" || q.do === "fit") return; const G = geo(), i = tw.findIndex((t, k) => { const p = plate(G, k); return Math.abs(px - p.x) < G.cw / 2 && (q.rows > 1 ? py > p.y - G.gap * .62 && py < p.y + G.gap * .38 : py > p.y - G.u * 1.9 && py < p.y + G.u * 2.7); }); if (i < 0) return;
      if (q.do === "light") { tw[i].on = !tw[i].on; host.sound(tw[i].on ? "fill" : "tap", i); miss = null; return; } if (!hold) { hold = { i }; host.sound("pick"); } else if (hold.i === i) { hold = null; host.sound("tap"); } else { const a = hold.i; hold = null; swap(a, i); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, cols: q.cols, rows: q.rows, u: G.u, moving: phase !== "play" || pt < .7, nums: tw.map(t => t.v), on: tw.map(t => t.on), peaks: peaks(q, tw.map(t => t.v)), right: q.do === "fit" ? String(q.nums[2]) : "", spots: tw.map((t, i) => plate(G, i)) }; }
  };
};
