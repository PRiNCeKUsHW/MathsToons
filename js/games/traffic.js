/* Traffic count: a mark for every vehicle, bundles of five, then read the marks. */
MT.games.traffic = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), sum = a => a.reduce((x, y) => x + y, 0);
  /* s: half the height of the picture in metres, y: its middle above the road, len: length of the vehicle */
  const KIND = { car: { s: .90, y: .66, len: 3.4, one: "car", many: "cars", top: 1.35 }, bus: { s: 1.50, y: 1.32, len: 5.6, one: "bus", many: "buses", top: 2.7 }, truck: { s: 1.55, y: 1.36, len: 5.0, one: "truck", many: "trucks", top: 2.7 }, tuk: { s: 1.14, y: .88, len: 2.6, one: "tuk-tuk", many: "tuk-tuks", top: 1.75 } };
  let step = -1, phase = "", pt = 0, time = 0, count = [], queue = [], road = [], since = 9, lane = 0, flying = [], bump = [], press = null, lift = 0, dead = false, glow = -1, bad = -1, badT = 0, said = 0;

  const plan = (() => {
    const a = [ri(6, 7), ri(2, 4)], ks = U.shuffle(["car", "bus", "truck", "tuk"]); let b; do { b = [ri(2, 7), ri(1, 5), ri(1, 5), ri(1, 5)]; } while (sum(b) < 12 || sum(b) > 14 || new Set(b).size < 3 || Math.max(...b) < 6);
    b = U.shuffle(b); const hi = b.indexOf(Math.max(...b)), lo = b.indexOf(Math.min(...b)), more = b[hi] - b[lo], near = (v, d) => { const o = new Set([v]); for (const x of U.shuffle(d)) if (o.size < 3 && v + x > 0) o.add(v + x); return U.shuffle([...o]).map(String); };
    const want = pick([13, 14, 16, 17, 18]), five = Math.floor(want / 5), c = U.shuffle([want, want + pick([-1, 1]), want + 5, want - 5]), d = [ri(11, 14), ri(6, 9), ri(3, 5), ri(8, 12)], all = sum(d);
    return [
      { do: "count", kinds: ["car", "bus"], n: a, T: 5.4, gap: .55 },
      { do: "ask", kinds: ["car", "bus"], n: a, about: 0, q: "How many cars went by?", right: a[0], options: near(a[0], [-1, 1, 2, -2]), hint: () => "A crossed bundle is 5. Then count on.", secs: 30, ok: a[0] > 5 ? "One bundle and " + (a[0] - 5) + " more: " + a[0] + "." : "Yes, " + a[0] + "." },
      { do: "count", kinds: ks, n: b, T: 4.6, gap: .30, two: true },
      { do: "ask", kinds: ks, n: b, about: [hi, lo], q: "How many more " + KIND[ks[hi]].many + " than " + KIND[ks[lo]].many + "?", right: more, options: near(more, [-1, 1, 2, -2]), hint: () => b[hi] + " " + KIND[ks[hi]].many + " and " + b[lo] + " " + KIND[ks[lo]][b[lo] === 1 ? "one" : "many"] + ". Subtract.", secs: 40, ok: b[hi] + " \u2212 " + b[lo] + " = " + more },
      { do: "pick", kinds: ks, n: c, right: c.indexOf(want), want, secs: 40, ok: five + " bundles make " + five * 5 + ", and " + (want - five * 5) + " more: " + want + "." },
      { do: "ask", kinds: ks, n: d, about: null, q: "The whole morning: how many vehicles in all?", right: all, options: near(all, [-5, 5, 10, -1, 1]), hint: () => "Add the four boards: " + d.join(" + ") + ".", secs: 70, ok: d.join(" + ") + " = " + all }
    ];
  })(), now = () => plan[step];

  function geo() {
    const W = host.W, H = host.H, side = H < 561 && W > H, wide = W > H * 1.05, im = pics.street, k = Math.max(W / im.width, H / im.height), x = (W - im.width * k) / 2, y = 0, m = k * im.height / 16, n = now().kinds.length;
    const roadTop = im.height * k * .418, far = im.height * k * .478, near = im.height * k * .570, A = 640 / 366; let cells;
    const grid = (cx, top, w, h, cols) => { const rows = Math.ceil(n / cols), gap = side ? 7 : 10, cw = Math.min((w - gap * (cols - 1)) / cols, ((h - gap * (rows - 1)) / rows) * A), ch = cw / A, x0 = cx - (cw * cols + gap * (cols - 1)) / 2, y0 = top + (h - ch * rows - gap * (rows - 1)) / 2; return Array.from({ length: n }, (_, i) => ({ x: x0 + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), w: cw, h: ch })); };
    const best = (...a) => { const p = grid(...a, n), q = grid(...a, 2); return p[0].w >= q[0].w ? p : q; }, low = side ? best(W - 12 - (W - 330) / 2, near + 10, W - 330, H - near - 18) : wide ? grid(W / 2, near + 14, Math.min(W - 40, 1100), H - near - 126, n) : grid(W / 2, near + 14, W - 24, H - near - 130, 2);
    const panel = side ? 96 : Math.min(196, H * .27), high = side ? grid(W / 2, 66, W - 30, H - panel - 76, n) : wide ? grid(W / 2, 128, Math.min(W - 40, 900), H - panel - 146, n > 2 ? 2 : n) : grid(W / 2, 120, W - 24, H - panel - 140, n > 2 ? 2 : 1);
    const t = U.ease(lift); cells = low.map((a, i) => { const b = high[i]; return { x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t), w: U.lerp(a.w, b.w, t), h: U.lerp(a.h, b.h, t) }; });
    return { W, H, side, wide, k, x, y, m, far, near, roadTop, cells, im };
  }
  const v = G => (G.W + 6 * G.m) / now().T, laneY = (G, l) => l ? G.near : G.far, dir = l => l ? 1 : -1;

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); pt = 0; press = null; glow = bad = -1; road = []; flying = []; bump = q.kinds.map(() => 0); host.pips(plan.length, step); host.toast(""); phase = "come";
    if (q.do === "count") { count = q.kinds.map(() => 0); let l = q.kinds.flatMap((_, i) => Array(q.n[i]).fill(i)), t = 0; do { l = U.shuffle(l); t++; } while (t < 60 && l.some((c, i) => i > 1 && c === l[i - 1] && c === l[i - 2])); queue = l; since = 9; lane = 1; host.eq("Count the traffic"); }
    else { count = q.n.slice(); host.eq(q.do === "pick" ? "Which board shows " + q.want + "?" : "Read the marks"); }
  }
  function ask() {
    const q = now(); phase = "play"; pt = 0;
    if (q.do === "count") host.toast(step ? "Four kinds now. One mark for each vehicle." : "One mark for each: tap the car or its board.", false, 0);
    else if (q.do === "pick") { host.toast("Count in fives. Tap the right board.", false, 0); host.clock.start(q.secs, late); }
    else host.ask(q.q, q.options, String(q.right), q.hint, () => yes(q.ok), q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", () => { begin(true); }, true); };
  function yes(t) { phase = "yes"; pt = 0; host.toast(t, false, 0); const G = geo(), a = now().about, l = now().do === "pick" ? [now().right] : a === null ? [0, 1, 2, 3] : [].concat(a === undefined ? G.cells.map((_, i) => i) : a); l.forEach(i => { const c = G.cells[i]; if (c) sparks.burst(c.x + c.w / 2, c.y + c.h / 2, 12, GOLD, 200); }); glow = -2; now().lit = l; }
  function mark(c) { // this vehicle is counted now
    const G = geo(), i = c.i, k = KIND[now().kinds[i]]; c.done = time; flying.push({ i, x: c.x, y: laneY(G, c.l) - k.top * G.m * .6, t: 0, n: count[i] }); count[i]++; host.sound("fill", (count[i] - 1) % 5); if (count[i] === 5 || count[i] === 10) said = i + 1;
  }
  function tapKind(i) {
    const G = geo(), c = road.filter(c => c.i === i && !c.done && c.x > -c.len / 2 && c.x < G.W + c.len / 2).sort((a, b) => a.t - b.t).pop(); press = { i, t: .18 };
    if (c) mark(c); else { host.mistake(); host.sound("wrong"); bad = i; badT = 1.2; host.toast("Oops! There is no new " + KIND[now().kinds[i]].one + " on the road.", true, 1900); }
  }

  /* ---- drawing ---- */
  function vehicle(g, G, name, x, y, m, left, a) {
    const k = KIND[name], im = pics[name], h = 2 * k.s * m, w = h * im.width / im.height, cy = y - (k.y * .98 + .14) * m; g.save(); g.translate(x, 0); if (left) g.scale(-1, 1); if (a !== undefined) g.globalAlpha = a; g.drawImage(im, -w / 2, cy - h / 2, w, h); g.restore();
  }
  function marks(g, c, n, i, seen) { // chalk marks, every fifth one lies across
    const x0 = c.x + c.w * .085, x1 = c.x + c.w * .925, y0 = c.y + c.h * .46, h = c.h * .38, groups = Math.max(2, Math.ceil(n / 5)), gw = Math.min((x1 - x0) / groups, c.w * .40), d = gw * .185, w = Math.max(2, c.h * .034);
    g.save(); g.lineCap = "round"; for (let j = 0; j < n; j++) { const q = Math.floor(j / 5), r = j % 5, u = h1(j * 7 + i * 31) - .5, v2 = h1(j * 13 + i * 17) - .5, x = x0 + q * gw + d * .4, f = j === n - 1 ? seen : 1; if (f <= 0) break; for (const [o, al] of [[0, .92], [w * .32, .30]]) { g.lineWidth = w * (al > .5 ? 1 : .5); g.strokeStyle = r === 4 ? "rgba(255,214,110," + al + ")" : "rgba(244,246,240," + al + ")"; g.beginPath(); if (r === 4) { const xa = x - d * .55, ya = y0 + h * .84, xb = x + d * 3.6, yb = y0 + h * .14; g.moveTo(xa, ya + o); g.lineTo(xa + (xb - xa) * f, ya + (yb - ya) * f + o); } else { const xa = x + r * d + u * d * .12 + o; g.moveTo(xa, y0 + v2 * 3); g.lineTo(xa + v2 * d * .3, y0 + h * f + u * 3); } g.stroke(); } } g.restore();
  }
  const h1 = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

  step++; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (press && press.t !== undefined && (press.t -= dt) <= 0) press = null; if ((badT -= dt) <= 0) bad = -1; bump = bump.map(b => Math.max(0, b - dt * 3)); const q = now(), G = geo(), want = q.do === "count" ? 0 : 1; lift += U.clamp(want - lift, -dt * 1.7, dt * 1.7);
      for (const f of flying) { f.t += dt / .42; if (f.t >= 1) { bump[f.i] = 1; const c = G.cells[f.i]; if (said === f.i + 1 && (f.n + 1) % 5 === 0) { said = 0; host.sound("pick"); sparks.burst(c.x + c.w * .3, c.y + c.h * .65, 14, GOLD, 190); } } } flying = flying.filter(f => f.t < 1);
      if (phase === "come" && pt > (q.do === "count" ? .5 : .75) && Math.abs(lift - want) < .01) ask();
      if (phase === "play" && q.do === "count") {
        const V = v(G); since += dt; for (const c of road) { c.x += dir(c.l) * V * dt; c.t += dt; }
        const l = q.two ? 1 - lane : 1, last = road.filter(c => c.l === l).sort((a, b) => b.t - a.t).pop(), next = queue[0], len = next === undefined ? 0 : KIND[q.kinds[next]].len * G.m, clear = !last || (dir(l) > 0 ? last.x - last.len / 2 : G.W - last.x - last.len / 2) > .5 * G.m;
        if (next !== undefined && clear && since > q.gap + (last ? .1 : 0) && (q.two || !last || last.t > .1)) { queue.shift(); lane = l; since = 0; road.push({ i: next, l, len, x: dir(l) > 0 ? -len / 2 : G.W + len / 2, t: 0, done: 0 }); }
        const gone = road.filter(c => dir(c.l) > 0 ? c.x > G.W + c.len / 2 + 4 : c.x < -c.len / 2 - 4); if (gone.length) { road = road.filter(c => !gone.includes(c)); for (const c of gone) if (!c.done) { host.mistake(); host.sound("wrong"); host.say("oops"); queue.push(c.i); bad = c.i; badT = 1.5; host.toast("Oops! A " + KIND[q.kinds[c.i]].one + " went by without a mark. It comes again.", true, 2600); } }
        if (!queue.length && !road.length && !flying.length) { host.sound("right"); host.say("good"); yes("All " + sum(q.n) + " counted. Every fifth mark closes a bundle."); }
      }
      if (phase === "yes" && pt > 2.3) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(q.n.join(" + ") + " = " + q.right); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, m } = G; g.clearRect(0, 0, W, H); g.drawImage(G.im, G.x, G.y, G.im.width * G.k, G.im.height * G.k);
      const y1 = G.y + G.im.height * G.k; if (y1 < H) { g.fillStyle = "#12131d"; g.fillRect(0, y1 - 1, W, H - y1 + 1); }
      if (!MT.calm) P.add(g, () => { for (let i = -2; i <= 2; i++) P.glow(g, W / 2 + (i * 6.4 + 3.2) * m, G.im.height * G.k * .152, 1.7 * m, "255,190,96", .30 + .03 * Math.sin(time * 1.7 + i * 2)); });
      for (const c of road.slice().sort((a, b) => a.l - b.l)) {
        const name = q.kinds[c.i], k = KIND[name], y = laneY(G, c.l), d = dir(c.l), bob = MT.calm ? 0 : Math.sin(c.t * 11 + c.i) * m * .010;
        g.save(); g.beginPath(); g.rect(0, 0, W, G.im.height * G.k * .597); g.clip(); g.translate(0, y * 2 + .06 * m); g.scale(1, -1); vehicle(g, G, name, c.x, y, m, d < 0, .20); g.restore(); // the wet road shows it upside down
        g.fillStyle = "rgba(3,4,10,.62)"; g.beginPath(); g.ellipse(c.x, y - .02 * m, c.len * .50, .17 * m, 0, 0, 7); g.fill();
        P.add(g, () => { const f = c.x + d * c.len * .5; g.save(); g.translate(f + d * 1.5 * m, y + .02 * m); g.scale(1, .22); P.glow(g, 0, 0, 2.3 * m, "255,226,170", .50); g.restore(); g.save(); g.translate(c.x - d * c.len * .56, y + .02 * m); g.scale(1, .28); P.glow(g, 0, 0, 1.0 * m, "255,50,30", .50); g.restore(); });
        vehicle(g, G, name, c.x, y + bob, m, d < 0);
        P.add(g, () => { P.glow(g, c.x + d * c.len * .47, y - (name === "tuk" ? .78 : .66) * m, .85 * m, "255,232,180", .75); P.glow(g, c.x - d * c.len * .48, y - .75 * m, .42 * m, "255,60,36", .45); });
        if (c.done) { const t = Math.min(1, (time - c.done) / .3), r = U.back(t) * Math.max(11, .30 * m), ty = y - (k.top + .35) * m; g.fillStyle = "#8bd450"; g.beginPath(); g.arc(c.x, ty, r, 0, 7); g.fill(); g.lineCap = g.lineJoin = "round"; g.lineWidth = r * .30; g.strokeStyle = "#0a2a10"; g.beginPath(); g.moveTo(c.x - r * .42, ty + r * .02); g.lineTo(c.x - r * .08, ty + r * .36); g.lineTo(c.x + r * .46, ty - r * .34); g.stroke(); }
      }
      if (lift > 0) { g.fillStyle = "rgba(5,8,24," + .50 * U.ease(lift) + ")"; g.fillRect(0, 0, W, H); }
      G.cells.forEach((c, i) => {
        const k = KIND[q.kinds[i]], on = press && press.i === i, z = 1 + .035 * (bump[i] || 0) - (on ? .03 : 0), hot = phase === "yes" && (q.lit || []).includes(i), fly = flying.filter(f => f.i === i).length; g.save(); g.translate(c.x + c.w / 2, c.y + c.h / 2); g.scale(z, z); g.translate(-c.x - c.w / 2, -c.y - c.h / 2);
        g.fillStyle = "rgba(0,0,0,.38)"; P.round(g, c.x + 2, c.y + 7, c.w, c.h, 10); g.fill(); g.drawImage(pics.slate, c.x, c.y, c.w, c.h); if (hot || bad === i) { g.lineWidth = 4; g.strokeStyle = hot ? "#ffd35e" : "#ff5d73"; P.round(g, c.x + 1, c.y + 1, c.w - 2, c.h - 2, 9); g.stroke(); }
        const im = Math.min(c.h * .30 / (k.top + .1), c.w * .36 / k.len), base = c.y + c.h * .41; vehicle(g, G, q.kinds[i], c.x + c.w * .08 + k.len * im / 2, base, im, false); g.font = "800 " + Math.max(12, c.h * .155) + "px " + MT.FONT; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#e9eefc"; const s = k.many[0].toUpperCase() + k.many.slice(1); g.fillText(s, c.x + c.w * .92, c.y + c.h * .27);
        marks(g, c, (count[i] || 0) - fly, i, 1); g.restore();
      });
      for (const f of flying) { const c = G.cells[f.i], t = U.ease(Math.min(1, f.t)), tx = c.x + c.w * (.15 + .08 * (f.n % 10)), ty = c.y + c.h * .66, x = U.lerp(f.x, tx, t), y = U.lerp(f.y, ty, t) - Math.sin(t * Math.PI) * 40; P.add(g, () => { P.glow(g, x, y, 26, GOLD, .9); }); g.lineCap = "round"; P.line(g, x, y - 9, x, y + 9, 4, "#fff"); }
      if (step === 0 && phase === "play" && !count[0] && !count[1] && road[0] && road[0].x > road[0].len * .3) { const c = road[0], a = (time % 1.1) / 1.1; P.finger(g, c.x + 8, laneY(G, c.l) - .5 * m, a > .35 && a < .7, Math.min(1, a * 6, (1 - a) * 5)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type !== "down" || phase !== "play") return; const G = geo(), q = now(), i = G.cells.findIndex(c => px > c.x && px < c.x + c.w && py > c.y && py < c.y + c.h);
      if (q.do === "pick") { if (i < 0) return; press = { i, t: .18 }; if (i === q.right) { const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); yes(q.ok); } else { host.mistake(); host.sound("wrong"); host.say("oops"); bad = i; badT = 1.4; host.toast("Oops! That board shows " + q.n[i] + ". Look for " + q.want + ".", true, 0); } return; }
      if (q.do !== "count") return; if (i >= 0) return tapKind(i);
      const c = road.filter(c => !c.done && Math.abs(px - c.x) < c.len / 2 + 12 && py < laneY(G, c.l) + 14 && py > laneY(G, c.l) - KIND[q.kinds[c.i]].top * G.m - 14).sort((a, b) => b.l - a.l)[0]; if (c) mark(c);
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, n: q.n, count, right: String(q.right), kinds: q.kinds, cells: G.cells, near: G.near, moving: phase !== "play", road: road.map(c => ({ i: c.i, x: c.x, y: laneY(G, c.l) - .5 * G.m, done: !!c.done, len: c.len })), m: G.m }; }
  };
};
