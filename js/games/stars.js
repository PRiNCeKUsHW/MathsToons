/* Star lines: join two stars to make a line segment, a ray or a line. A desert at night.
   The stroke itself decides: stop on a star and the light ends there, go past it and the light never ends. */
MT.games.stars = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,200,92", BLUE = "120,185,255", NAMES = "ABCDE", sparks = new P.Sparks();
  let stars = [], step = -1, phase = "", pt = 0, time = 0, stroke = null, made = null, help = false, dead = false, form = 0, layer = null, meteor = { t: -4, x: .7, y: .1, d: -1 }, pick = null;
  const plan = (() => { const two = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) two.push([i, j]); const q = U.shuffle(two), last = Math.random() < .5 ? "line" : "seg";
    return [{ do: "pick", p: q[0] }, { do: "draw", kind: "seg", p: q[1], show: true }, { do: "draw", kind: "ray", p: q[2], show: true }, { do: "draw", kind: "line", p: q[3], show: true }, { do: "draw", kind: "ray", p: q[4].slice().reverse() }, { do: "one", p: q[5] }, { do: "two", p: q[5] }, { do: "draw", kind: last, p: q[6] }]; })();

  /* everything is measured from the skyline */
  function geo() {
    const W = host.W, H = host.H, side = H < 561 && W > H, hor = H - (side ? 108 : U.clamp(H * .285, 150, 262)), m = side ? 74 : U.clamp(W * .11, 38, 150), im = pics.ground, k = Math.max(W / im.width, (H - hor) / (im.height * .828) * (side ? 1.55 : 1.12)), gw = im.width * k;
    return { W, H, side, hor, k, gw, gx: U.clamp(W * (W < 600 ? .22 : .30) - .357 * gw, W - gw, 0), gy: hor - .172 * im.height * k, x0: m, x1: W - m, y0: side ? 44 : 158, y1: hor - im.width * k * (W < 600 ? .040 : .062) - (side ? 22 : 40), top: side ? 14 : 84, low: hor + 12, near: Math.min(W * .27, side ? 118 : 190) };
  }
  const spot = s => { const G = geo(); return { x: U.lerp(G.x0, G.x1, s.u), y: U.lerp(G.y0, G.y1, s.v) }; };
  const star = i => { const s = stars[i], p = spot(s); if (s.t >= 1 || !s.from) return p; const k = U.ease(s.t); return { x: U.lerp(s.from.x, p.x, k), y: U.lerp(s.from.y, p.y, k) }; };
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  /* how far the light still goes from q, coming from p, until it leaves the sky (all: under the bars too) */
  function out(p, q, m, all) { const G = geo(), hi = all ? m : G.top, l = far(p, q) || 1, x = (q.x - p.x) / l, y = (q.y - p.y) / l; m = m === undefined ? 14 : m; const t = Math.max(0, Math.min(x > 0 ? (G.W - m - q.x) / x : x < 0 ? (m - q.x) / x : 1e9, y > 0 ? (G.low - q.y) / y : y < 0 ? (hi - q.y) / y : 1e9)); return { x: q.x + x * t, y: q.y + y * t, t, ux: x, uy: y }; }
  const beside = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = U.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

  /* is there room past star p to let go: enough sky, and no button there */
  const room = (p, o) => { const G = geo(), x = p.x + o.ux * 78, y = p.y + o.uy * 78; return o.t > 92 && !(y < 76 && (x < 84 || x > G.W - 215)); };

  /* a new sky for every question: open sky behind a star to let go there, and no third star in the way */
  function field(st) {
    const G = geo(), [i, j] = st.p, long = st.do === "draw" && st.kind !== "seg" || st.do === "two"; let best = null; form = G.W / G.H;
    for (let n = 0; n < 700; n++) {
      const k = 1 - n / 1000, q = []; for (let t = 0; q.length < 5 && t < 50; t++) { const c = { u: Math.random(), v: Math.random() }, p = spot(c); if (G.side && p.y < 118 && (p.x < 330 || p.x > G.W - 210) || q.some(o => far(o.p, p) < G.near * k)) continue; c.p = p; q.push(c); }
      if (q.length < 5) continue; const a = q[i].p, b = q[j].p, on = out(a, b), back = out(b, a); if (far(a, b) < G.near * (st.do === "pick" ? 1.95 : 1.15) * k) continue; if (st.do === "draw" && st.kind !== "seg" && !(room(b, on) && (st.kind === "ray" || room(a, back)))) continue;
      const free = Math.min(...[0, 1, 2, 3, 4].filter(m => m !== i && m !== j).map(m => beside(q[m].p, long && st.kind !== "ray" ? back : a, long ? on : b))); if (!best || free > best.free) best = { q, free }; if (free > 58) break;
    }
    const was = stars.length ? [0, 1, 2, 3, 4].map(star) : null; stars = (best ? best.q : stars).map((c, m) => ({ u: c.u, v: c.v, from: was && was[m], t: was ? 0 : 1, k: m * 1.7 }));
  }

  /* ---- the steps ---- */
  const now = () => plan[step] || {}, sign = (kind, p) => "{" + kind + " " + NAMES[p[0]] + NAMES[p[1]] + "}", SAY = { seg: "Line segment ", ray: "Ray ", line: "Line " };
  function begin(again) {
    const s = now(), a = NAMES[s.p[0]], b = NAMES[s.p[1]]; pt = 0; made = null; stroke = null; pick = null; host.pips(plan.length, step); help = !!s.show || !!again; if (!again && s.do !== "two") field(s);
    if (s.do === "pick") { phase = "pick"; host.eq("From " + a + " to " + b); host.toast("Three lights fly from " + a + " to " + b + ". Tap the shortest way.", false, 0); pick = { ways: null, rgb: U.shuffle(["120,225,255", "255,200,92", "255,130,190"]), t: 0, bad: [] }; host.clock.start(25, late); }
    else if (s.do === "draw") {
      phase = "draw"; host.eq(SAY[s.kind] + sign(s.kind, s.p)); host.clock.start(s.show ? 30 : 20, late);
      host.toast(s.kind === "seg" ? "Slide from star " + a + " to star " + b + "." : s.kind === "ray" ? "Start on star " + a + ", slide past " + b + " and let go in the open sky." : "Start in the open sky, slide through " + a + " and " + b + ", and out again.", false, 0); if (!help) host.toast("Draw " + { seg: "line segment ", ray: "ray ", line: "line " }[s.kind] + sign(s.kind, s.p) + ".", false, 0);
    } else if (s.do === "one") { phase = "ask"; host.eq(""); host.ask("Star " + a + " is one point. How many lines can go through it?", ["1", "2", "Endless"], "Endless", () => "Turn the line a little, and there is one more. And one more.", () => right("You can always turn it a little more."), 20); }
    else { phase = "ask"; host.eq(""); host.ask("How many lines can go through both " + a + " and " + b + "?", U.shuffle(["1", "2", "Endless"]), "1", v => v === "2" ? "A second line would lie right on top of the first one." : "Turn it a little, and it misses star " + b + ".", () => right("Two points fix exactly one line."), 20); }
  }
  function next() { step++; if (step === plan.length) { phase = "end"; if (!dead) host.win(sign("seg", [0, 1]) + "  " + sign("ray", [0, 1]) + "  " + sign("line", [0, 1])); return; } begin(); }
  function right(text) { phase = "yes"; pt = 0; host.toast(text, false, 0); }
  const late = () => { host.mistake(); host.sound("wrong"); stroke = null; phase = "oops"; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function good(text) { const used = host.clock.stop(); host.sound("right"); host.say(used < .4 ? "fast" : "good"); right(text); }
  function wrong(text) { host.clock.stop(); host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Oops!", text, () => begin(true)); }

  /* three ways between two stars, as long rows of points */
  function roads() {
    const s = now(), a = star(s.p[0]), b = star(s.p[1]), d = far(a, b), nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d, G = geo(), Z = [0, .25, .17, .31, 0]; let best = null;
    const row = f => { const q = []; for (let i = 0; i <= 60; i++) { const t = i / 60, h = f(t) * d; q.push({ x: U.lerp(a.x, b.x, t) + nx * h, y: U.lerp(a.y, b.y, t) + ny * h, s: 0 }); if (i) q[i].s = q[i - 1].s + far(q[i], q[i - 1]); } return q; };
    for (const k of [1, .85, .7, .5]) for (const up of [1, -1]) { // the bent ways go to the side with more room
      if (best && best.free >= 0) break; const ways = [row(() => 0), row(t => up * k * .92 * t * (1 - t)), row(t => { const n = Math.min(3, t * 4 | 0); return -up * k * U.lerp(Z[n], Z[n + 1], t * 4 - n); })];
      const free = Math.min(...ways.flat().map(q => Math.min(q.x - 14, G.W - 14 - q.x, q.y - (G.side ? 14 : 122), G.hor - q.y))); if (!best || free > best.free) best = { ways, free };
    }
    pick.ways = best.ways;
  }
  const along = (w, s) => { let i = 1; while (i < w.length - 1 && w[i].s < s) i++; const p = w[i - 1], q = w[i], t = U.clamp((s - p.s) / (q.s - p.s || 1), 0, 1); return { x: U.lerp(p.x, q.x, t), y: U.lerp(p.y, q.y, t) }; };
  function choose(x, y) {
    if (!pick.ways) return; const s = now(), a = star(s.p[0]), b = star(s.p[1]); if (Math.hypot(x - a.x, y - a.y) < 34 || Math.hypot(x - b.x, y - b.y) < 34) { host.toast("Tap in the middle of a way.", false, 0); return; }
    let best = -1, bd = 46; pick.ways.forEach((w, i) => { const d = Math.min(...w.map(q => Math.hypot(q.x - x, q.y - y))); if (d < bd) { bd = d; best = i; } }); if (best < 0 || pick.bad.includes(best)) return;
    if (best === 0) { pick.t = 0; made = { kind: "seg", p: s.p, t: 0 }; good("Yes! The shortest way is the line segment " + sign("seg", s.p) + "."); } else { pick.bad.push(best); host.mistake(); host.sound("wrong"); host.say("oops"); host.toast("Oops! That way bends, so it is longer. Look for the straight one.", true, 0); }
  }

  /* ---- the stroke: which stars it met, and whether it began and ended on them ---- */
  function meet(x, y, r) { let best = -1, bd = r; for (let i = 0; i < 5; i++) { const p = star(i), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } } return best; }
  function shape() { // what the light would be if the finger let go now
    const p2 = now().p, both = p2.every(i => stroke.met.includes(i)), m = both ? stroke.met.filter(i => p2.includes(i)) : stroke.met; if (!m.length) return null; const a = m[0], b = m[m.length - 1], open = stroke.first !== a; if (a === b) return { a, b: -1, open };   // a third star on the way does not count
    const p = star(b), end = Math.hypot(stroke.x - p.x, stroke.y - p.y) < 40; return { a, b, open, end, kind: open ? end ? "back" : "line" : end ? "seg" : "ray" };
  }
  function finish() {
    const s = now(), h = shape(); stroke = null; if (!h || h.b < 0) { if (h || pt > .4) host.toast("The light has to go through two stars: " + NAMES[s.p[0]] + " and " + NAMES[s.p[1]] + ".", false, 0); return; }
    let kind = h.kind, p = [h.a, h.b]; if (kind === "back") { kind = "ray"; p.reverse(); } made = { kind, p, t: 0 }; const [a, b] = s.p.map(i => NAMES[i]), same = p.slice().sort().join() === s.p.slice().sort().join();
    if (kind === s.kind && same && (kind !== "ray" || p[0] === s.p[0])) { [p[0], p[1]].forEach(i => { const q = star(i); sparks.burst(q.x, q.y, 14, GOLD, 210); }); good(kind === "seg" ? "It stops at both stars, so it has two ends." : kind === "ray" ? "It starts at " + a + " and never stops." : "It goes on for ever, both ways."); return; }
    made.bad = true; const was = sign(kind, p), want = sign(s.kind, s.p);
    wrong(!same ? "That joins " + NAMES[p[0]] + " and " + NAMES[p[1]] + ". Look for stars " + a + " and " + b + "." : s.kind === "seg" ? "A line segment stops at both stars. Begin on one and let go on the other." : s.kind === "line" ? "A line has no ends. Begin outside, and let go outside." :
      kind === "seg" ? "That light stops at " + b + ". A ray goes on past " + b + "." : kind === "line" ? "That goes on both ways. A ray starts on a star." : "That is ray " + was + ". Ray " + want + " starts at " + a + ".");
  }

  /* ---- drawing ---- */
  const rim = (() => { // the height of the dunes, read once from their picture
    const n = 256, im = pics.ground, h = Math.round(n * im.height / im.width), c = document.createElement("canvas"), row = []; c.width = n; c.height = h; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(im, 0, 0, n, h); const d = (q.getImageData(0, 0, n, h) || {}).data;
    for (let x = 0; x < n; x++) { let y = 0; while (d && y < h * .3 && d[(y * n + x) * 4 + 3] < 128) y++; row.push(d ? y / h : .172); } return x => { const G = geo(); return G.gy + row[U.clamp(Math.round((x - G.gx) / G.gw * n), 0, n - 1)] * im.height * G.k; };
  })();
  const tip = (p, q) => { const G = geo(), e = out(p, q, 24, true); if (e.uy > 0) { let t = 0; while (t < e.t && q.y + e.uy * t < rim(q.x + e.ux * t) - 16) t += 3; return { x: q.x + e.ux * t, y: q.y + e.uy * t }; } return e.y < 76 && (e.x < 84 || e.x > G.W - 215) ? out(p, q, 26) : e; }; // where the arrow sits: at the edge, but not under a button
  function light(p, kind, a, rgb, grow, w) { // one finished light between two stars
    const A = star(p[0]), B = star(p[1]), G = geo(), E = out(A, B, -30, true), F = out(B, A, -30, true), on = kind !== "seg", back = kind === "line", k = grow === undefined ? 1 : grow; w = w || (G.W < 500 ? 3 : 3.8); return (g => {
      const e = on ? { x: U.lerp(B.x, E.x, k), y: U.lerp(B.y, E.y, k) } : B, f = back ? { x: U.lerp(A.x, F.x, k), y: U.lerp(A.y, F.y, k) } : A; P.ray(g, f.x, f.y, e.x, e.y, w, rgb, a);
      const dir = P.angle(A.x, A.y, B.x, B.y), S = w * 4.4; if (on && k > .8) { const q = tip(A, B); P.head(g, q.x, q.y, dir, S, "rgba(255,250,232," + a + ")"); } if (back && k > .8) { const q = tip(B, A); P.head(g, q.x, q.y, dir + 180, S, "rgba(255,250,232," + a + ")"); }
      if (on && !MT.calm && k >= 1) P.add(g, () => { for (let i = 0; i < 4; i++) { const t = (time * .32 + i / 4) % 1, z = Math.sin(t * Math.PI); P.glow(g, U.lerp(B.x, E.x, t), U.lerp(B.y, E.y, t), w * 5, "255,255,240", .9 * z * a); if (back) P.glow(g, U.lerp(A.x, F.x, t), U.lerp(A.y, F.y, t), w * 5, "255,255,240", .9 * z * a); } });
    });
  }
  function sky(g, G) { // hundreds of small stars, painted once
    const d = Math.min(window.devicePixelRatio || 1, 2), key = G.W + "x" + (G.hor | 0) + "x" + d; if (!layer || layer.key !== key) {
      const c = document.createElement("canvas"); c.width = Math.ceil(G.W * d); c.height = Math.ceil((G.hor + 10) * d); const q = c.getContext("2d"); q.scale(d, d); let z = 9; const r = () => (z = (z * 16807) % 2147483647) / 2147483647, n = Math.min(900, G.W * G.hor / 620);
      for (let i = 0; i < n; i++) { const y = r() * G.hor, b = Math.pow(r(), 5), low = 1 - .85 * Math.pow(y / G.hor, 3); q.globalAlpha = (.18 + .82 * b) * low; q.fillStyle = ["#fff", "#cfe0ff", "#ffe6c4"][r() * 3 | 0]; q.beginPath(); q.arc(r() * G.W, y, .45 + 1.0 * b, 0, 7); q.fill(); }
      layer = { c, key, w: Array.from({ length: 26 }, () => ({ x: r(), y: r() * .8, k: r() * 6, s: .6 + r() })) };
    }
    g.drawImage(layer.c, 0, 0, G.W, G.hor + 10); if (!MT.calm) P.add(g, () => layer.w.forEach(s => P.glow(g, s.x * G.W, s.y * G.hor, 7 * s.s, "210,225,255", .25 + .5 * Math.pow(.5 + .5 * Math.sin(time * (1 + s.s) + s.k), 3))));
  }
  function dot(g, i, hot) {
    const p = star(i), s = stars[i], G = geo(), r = G.W < 500 ? 4.6 : 5.6, beat = .85 + .15 * Math.sin(time * 2.2 + s.k), rgb = hot ? GOLD : BLUE;
    P.add(g, () => { P.glow(g, p.x, p.y, r * 9 * beat, rgb, hot ? .95 : .7); P.glow(g, p.x, p.y, r * 3.4, "255,255,255", .9); g.globalAlpha = .75 * beat; for (const a of [0, 90]) { const m = P.at(p.x, p.y, r * 5.2 * beat, a), n = P.at(p.x, p.y, r * 5.2 * beat, a + 180); P.line(g, m.x, m.y, n.x, n.y, 1.1, "rgba(255,255,255,.6)"); } });
    g.fillStyle = "#fff"; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); const z = G.W < 500 ? 22 : 27; P.tag(g, NAMES[i], p.x, p.y + z * 1.3, z);
  }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (made) made.t += dt; stars.forEach(s => { s.t = Math.min(1, s.t + dt * 1.25); }); if (pick && !pick.ways && stars[0].t >= 1) roads(); if (pick && pick.ways) pick.t += dt; meteor.t += dt; if (meteor.t > 1.1) meteor = { t: -U.rand(5, 11), x: U.rand(.1, .8), y: U.rand(.04, .3), d: Math.random() < .5 ? -1 : 1 };
      const G = geo(), f = G.W / G.H; if (form && (f / form > 1.35 || form / f > 1.35)) { stroke = null; field(now()); if (pick) pick.ways = null; if (phase === "yes" && made) made.t = -1; } // the phone was turned: new stars, same question
      if (phase === "yes" && pt > 2.1) { made = null; next(); }
    },
    draw(g) {
      const G = geo(), s = now(), hot = phase === "draw" || phase === "ask" || phase === "pick" || phase === "yes" ? s.do === "one" ? [s.p[0]] : s.p || [] : []; g.clearRect(0, 0, G.W, G.H);
      { const im = pics.sky, k = Math.max(G.W / im.width, (G.hor + 26) / im.height), w = im.width * k; g.drawImage(im, (G.W - w) * .5, G.hor + 26 - im.height * k, w, im.height * k); } sky(g, G);
      if (!MT.calm && meteor.t > 0) { const t = meteor.t / 1.1, x = (meteor.x + meteor.d * t * .28) * G.W, y = (meteor.y + t * .13) * G.H, L = 90 * Math.sin(t * Math.PI); P.add(g, () => { const f = g.createLinearGradient(x, y, x - meteor.d * L, y - L * .42); f.addColorStop(0, "rgba(255,255,255," + .85 * Math.sin(t * Math.PI) + ")"); f.addColorStop(1, "rgba(160,200,255,0)"); P.line(g, x, y, x - meteor.d * L, y - L * .42, 1.8, f); }); }
      if (pick && pick.ways && (phase === "pick" || phase === "yes" || phase === "oops")) pick.ways.forEach((w, i) => { // three ways, and a light that flies along each at the same speed
        const gone = pick.bad.includes(i) || phase === "yes" && i, a = gone ? .16 : .62, S = Math.max(...pick.ways.map(q => q[60].s)), v = S / 2.6, d = Math.min(w[60].s, (pick.t % 4) * v), p = along(w, d); g.save(); g.lineCap = g.lineJoin = "round"; for (const [k, b] of [[10, .12], [4, .32], [1.8, .9]]) { g.lineWidth = k; g.strokeStyle = "rgba(" + pick.rgb[i] + "," + a * b + ")"; g.beginPath(); w.forEach((q, j) => { if (j) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.stroke(); } g.restore();
        if (!gone) P.add(g, () => { for (let j = 0; j < 7; j++) { const q = along(w, Math.max(0, d - j * 7)); P.glow(g, q.x, q.y, 15 - j, pick.rgb[i], .7 * (1 - j / 7)); } P.glow(g, p.x, p.y, 20, "255,255,255", .95); }); });
      if (s.do === "one" && (phase === "ask" || phase === "yes")) { const A = star(s.p[0]), n = Math.min(24, Math.floor(pt * 1.6) + 1), R = Math.hypot(G.W, G.H); for (let i = 0; i < n; i++) { const a = 20 + i * 180 * .6180, q = P.at(A.x, A.y, R, a), m = P.at(A.x, A.y, R, a + 180), newest = i === n - 1; P.ray(g, m.x, m.y, q.x, q.y, newest ? 2.6 : 1.5, newest ? GOLD : BLUE, newest ? .9 : .34); } }
      if (s.do === "two" && (phase === "ask" || phase === "yes")) { const A = star(s.p[0]), B = star(s.p[1]), R = Math.hypot(G.W, G.H), a = P.angle(A.x, A.y, B.x, B.y), hit = phase === "yes" ? 0 : 26 * Math.sin(pt * .9), q = P.at(A.x, A.y, R, a + hit), m = P.at(A.x, A.y, R, a + hit + 180), on = Math.max(0, 1 - Math.abs(hit) / 2.4); P.ray(g, m.x, m.y, q.x, q.y, 2.4 + 1.6 * on, on > .3 ? GOLD : BLUE, .5 + .5 * on); }
      if (made && made.t >= 0) light(made.p, made.kind, made.bad ? .8 : 1, made.bad ? "255,96,110" : GOLD, Math.min(1, made.t * 3.4))(g);
      if (stroke) { const h = shape(); if (!h) P.ray(g, stroke.x0, stroke.y0, stroke.x, stroke.y, 1.6, BLUE, .55); else { const A = star(h.a); if (h.b < 0) { const t = { x: stroke.x, y: stroke.y }, F = far(A, t) > 12 ? out(t, A, -30, true) : A, f = h.open ? F : A; P.ray(g, f.x, f.y, t.x, t.y, 2.8, GOLD, .9); } else light(h.kind === "back" ? [h.b, h.a] : [h.a, h.b], h.kind === "back" ? "ray" : h.kind, .95, GOLD)(g); } P.add(g, () => P.glow(g, stroke.x, stroke.y, 34, GOLD, .7)); }
      for (let i = 0; i < 5; i++) dot(g, i, hot.includes(i)); sparks.draw(g);
      { // the ground; geo() keeps the tent in the picture on every screen
        const im = pics.ground, k = G.k, w = G.gw, tent = .357 * w, x = G.gx, y = G.gy; g.drawImage(im, x, y, w, im.height * k);
        const f = MT.calm ? .5 : .5 + .25 * Math.sin(time * 7.3) * Math.sin(time * 3.1) + .15 * Math.sin(time * 12.7); P.add(g, () => { P.glow(g, x + tent, y + im.height * k * .43, w * .105, "255,150,60", .20 + .13 * f); P.glow(g, x + w * .5345, y + im.height * k * .387, w * .030, "255,190,110", .42 + .3 * f); });
        const v = g.createLinearGradient(0, G.H - 150, 0, G.H); v.addColorStop(0, "rgba(8,8,24,0)"); v.addColorStop(1, "rgba(8,8,24,.42)"); g.fillStyle = v; g.fillRect(0, G.H - 150, G.W, 150);
      }
      if (phase === "draw" && help && !stroke && stars[0].t >= 1) { // a finger shows the way, again and again
        const A = star(s.p[0]), B = star(s.p[1]), d = far(A, B), l = Math.min(66, out(A, B).t - 8), m = Math.min(66, out(B, A).t - 8), x = (B.x - A.x) / d, y = (B.y - A.y) / d, a0 = s.kind === "line" ? -m : 0, a1 = d + (s.kind === "seg" ? 0 : l), T = 2.6, t = (pt % T) / T, q = U.lerp(a0, a1, U.ease(U.clamp((t - .16) / .56, 0, 1))), v = Math.min(1, t * 9, (1 - t) * 6); P.finger(g, A.x + x * q, A.y + y * q, t > .12 && t < .78, v * .95);
      }
    },
    pointer(type, x, y) {
      if (phase === "pick") { if (type === "down") choose(x, y); return; } if (phase !== "draw") return;
      if (type === "down") { const i = meet(x, y, 44); stroke = { x0: x, y0: y, x, y, first: i, met: i < 0 ? [] : [i] }; made = null; if (i >= 0) host.sound("fill", 0); }
      else if (type === "move" && stroke) { const n = Math.max(1, Math.ceil(Math.hypot(x - stroke.x, y - stroke.y) / 14)), fx = stroke.x, fy = stroke.y; for (let k = 1; k <= n; k++) { const i = meet(U.lerp(fx, x, k / n), U.lerp(fy, y, k / n), 34); if (i >= 0 && !stroke.met.includes(i)) { stroke.met.push(i); host.sound("fill", stroke.met.length * 2); } } stroke.x = x; stroke.y = y; }
      else if (type === "cancel") stroke = null;
      else if (type === "up" && stroke) { stroke.x = x; stroke.y = y; finish(); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const s = now(), moving = stars[0].t < 1, A = s.p && star(s.p[0]), B = s.p && star(s.p[1]); return { phase, step, moving, do: s.do, kind: s.kind, a: A, b: B, on: A && out(A, B), back: A && out(B, A), ways: pick && pick.ways.map(w => w[30]), stars: stars.map((q, i) => star(i)), right: s.do === "one" ? "Endless" : s.do === "two" ? "1" : null }; }
  };
};
