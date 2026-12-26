/* Marble run: name the angle at the joint, or turn a rail to make one, and the marble rolls on. A toymaker's wall.
   The marble runs in a groove down the middle of every rail, so its way and the arms of the angle are the same lines.
   One rail is one unit long. A direction is an angle in degrees; rails always go down, from 200 to 340. */
MT.games.marblerun = function (host) {
  const U = MT.util, P = MT.draw, D = P.D, pics = host.world.pics, GOLD = "255,206,96", PINK = "255,120,170", GREEN = "150,232,110", sparks = new P.Sparks(), LOW = 196, HIGH = 344;
  const NAME = { acute: "Acute", right: "Right", obtuse: "Obtuse", straight: "Straight", reflex: "Reflex" }, MEANS = { acute: "Smaller than a right angle: acute.", right: "A square corner is a right angle.", obtuse: "Wider than a right angle: obtuse.", straight: "Both rails lie on one line: a straight angle.", reflex: "More than a straight angle: reflex." };
  let step = -1, phase = "roll", pt = 0, time = 0, joints = [{ x: 0, y: 0 }], dirs = [], ball = { i: 0, s: .12, v: 0, turn: 0 }, cam = null, tool = 0, square = 0, grab = null, touched = false, dead = false, spin = 0, dark = null, size = "", drop = null, snap = null;

  /* ---- directions and kinds ---- */
  const diff = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180, inner = k => Math.abs(diff(dirs[k] - 180, dirs[k + 1])), kindOf = t => Math.abs(t - 90) < 1 ? "right" : t < 90 ? "acute" : t > 179 ? "straight" : "obtuse";
  const SIZE = { acute: [40, 72], right: [90, 90], obtuse: [108, 148], straight: [180, 180], reflex: [105, 158] };
  function pick(from, kind, want) { // a rail that makes this kind of angle with the one before
    let best = null; for (let n = 0; n < 80; n++) { const d = ((from - 180 + (Math.random() < .5 ? 1 : -1) * U.rand(...SIZE[kind])) % 360 + 360) % 360; if (d < 199.5 || d > 340.5) continue; if (!want) return d; const v = want(d); if (!best || v > best.v) best = { d, v }; } return best && best.d;
  }
  const flat = d => Math.min(d - 180, 360 - d), order = U.shuffle(["acute", "obtuse"]);
  for (let n = 0; n < 4000; n++) { const a = U.rand(205, 335), b = pick(a, "right"), c = b && pick(b, order[0]), d = c && pick(c, order[1]); if (d && [-1, 1].some(q => { const e = ((d - 180 + q * 90) % 360 + 360) % 360; return e > 208 && e < 332; })) { dirs = [a, b, c, d]; break; } }
  const plan = [
    { do: "name", kind: "right", ask: "The square fits this corner exactly. What kind of angle is it?", options: ["Acute", "Right", "Obtuse"], secs: 25, square: true },
    { do: "name", kind: order[0], ask: "Smaller than the square is acute, wider is obtuse. Which is this?", options: ["Acute", "Right", "Obtuse"], secs: 20 },
    { do: "name", kind: order[1], ask: "What kind of angle is this?", options: ["Acute", "Right", "Obtuse"], secs: 15 },
    { do: "turn", kind: "right", secs: 40 },
    { do: "name", kind: "reflex", ask: "More than a straight line is a reflex angle. What is the marked angle?", options: ["Acute", "Obtuse", "Reflex"], secs: 25 },
    { do: "turn", kind: "acute", secs: 35 },
    { do: "name", kind: "straight", ask: "What kind of angle is this?", options: ["Obtuse", "Straight", "Reflex"], secs: 15 }
  ];
  const now = () => plan[step] || {}, end = (p, d) => ({ x: p.x + Math.cos(d * D), y: p.y - Math.sin(d * D) });
  const lay = () => { joints.length = 1; dirs.forEach((d, i) => joints.push(end(joints[i], d))); };

  /* ---- the eye: it frames the joint with both of its rails ---- */
  function view() {
    const W = host.W, H = host.H, side = H < 561 && W > H, A = P.area(host, true), q = now(), k = Math.max(0, Math.min(step, plan.length - 1)); let pts;
    if (step < 0) pts = [joints[0], joints[1]]; else if (phase === "end" || phase === "drop" || step >= plan.length) { const e = joints[joints.length - 1]; pts = [joints[joints.length - 2], e, { x: e.x - .35, y: e.y + .95 }, { x: e.x + .35, y: e.y + .95 }]; }
    else { const j = joints[k + 1]; pts = [joints[k], j]; if (q.do === "turn") pts.push({ x: j.x - .92, y: j.y + .55 }, { x: j.x + .92, y: j.y + .95 }); else pts.push(joints[k + 2]); }
    const x0 = Math.min(...pts.map(p => p.x)) - .20, x1 = Math.max(...pts.map(p => p.x)) + .20, y0 = Math.min(...pts.map(p => p.y)) - .16, y1 = Math.max(...pts.map(p => p.y)) + .18, L = Math.min(A.w / (x1 - x0), (A.h - (side ? 22 : 0)) / (y1 - y0), 430); return { L, x: (x0 + x1) / 2, y: (y0 + y1) / 2, sx: W / 2 + (side ? 20 : 0), sy: A.y + (side ? 22 : 0) + (A.h - (side ? 22 : 0)) / 2 };
  }
  const at = p => ({ x: cam.sx + (p.x - cam.x) * cam.L, y: cam.sy + (p.y - cam.y) * cam.L });

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(), k = step; pt = 0; phase = q.do; grab = null; snap = null; tool = q.square || again && q.do === "name" ? 1 : 0; host.pips(plan.length, step);
    if (q.do === "name") { host.eq(""); host.ask(q.ask, q.options, NAME[q.kind], v => { tool = 1; return hint(v); }, () => { host.toast(MEANS[q.kind], false, 0); phase = "yes"; pt = 0; const p = at(joints[k + 1]); sparks.burst(p.x, p.y, 16, GOLD, 200); }, q.secs); }
    else {
      const back = dirs[k] - 180; if (dirs.length === k + 1 || again) { dirs.length = k + 1; let d = dirs[k]; if (q.kind === "obtuse") { d = null; for (const s of [-1, 1]) for (let t = 74; t > 44 && d === null; t -= 4) { const e = ((back + s * t) % 360 + 360) % 360; if (e >= LOW && e <= HIGH) d = e; } if (d === null) d = dirs[k]; } dirs.push(U.clamp(d, LOW, HIGH)); lay(); }
      touched = false; host.eq(NAME[q.kind] + " angle"); host.task("Turn the rail to make " + (q.kind === "right" ? "a right angle." : q.kind === "acute" ? "an acute angle." : "an obtuse angle."), "Let it roll", check, () => { host.toast(MEANS[q.kind], false, 0); phase = "yes"; pt = 0; const p = at(joints[k + 1]); sparks.burst(p.x, p.y, 16, GOLD, 200); }, q.secs);
    }
  }
  function hint(v) {
    const k = now().kind; if (k === "straight") return "The two rails lie on one straight line."; if (k === "reflex") return "The marked angle is more than a straight line."; if (k === "right") return v === "Acute" ? "Acute is smaller than the square corner." : "Obtuse is wider than the square corner.";
    return k === "acute" ? "This corner is smaller than the square." : "This corner is wider than the square.";
  }
  function check() {
    const q = now(), k = step, t = inner(k), to = u => { const s = diff(dirs[k] - 180, dirs[k + 1]) < 0 ? -1 : 1; snap = { a: dirs[k + 1], b: ((dirs[k] - 180 + s * u) % 360 + 360) % 360, t: 0 }; }; tool = 1;
    if (q.kind === "right") { if (Math.abs(t - 90) <= 7) { to(90); return ""; } return t < 90 ? "This is smaller than the square. Open it more." : t > 172 ? "This is a straight line. Bend it to a square corner." : "This is wider than the square. Close it a little."; }
    if (q.kind === "acute") { if (t < 89) { if (t > 80) to(80); return ""; } return t < 97 ? "This is a right angle. Acute is smaller." : t > 172 ? "This is a straight line. Acute is smaller than the square." : "This is wider than the square. Acute is smaller."; }
    if (t > 91 && t < 178) { if (t < 100) to(100); else if (t > 165) to(165); return ""; } return t <= 91 ? t > 83 ? "This is a right angle. Obtuse is wider." : "This is smaller than the square. Obtuse is wider." : "This is a straight line. Bend it a little.";
  }
  function onward() { // rails for the next questions
    if (snap) { dirs[dirs.length - 1] = snap.b; snap = null; } const k = step + 1, q = plan[k]; if (!q) return;
    if (k === 4 && dirs.length === 5) { const d = pick(dirs[4], "reflex", e => -flat(e)); dirs.push(d); const f = flat(d) < 33 && Math.random() < .5; plan[5].kind = f ? "acute" : "obtuse"; } else if (k === 6 && dirs.length === 7) dirs.push(dirs[6]); lay();
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; grab = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };

  /* ---- drawing ---- */
  const shine = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); let f = g.createRadialGradient(64, 64, 20, 64, 64, 63); f.addColorStop(0, "rgba(0,0,20,0)"); f.addColorStop(.72, "rgba(0,0,20,.10)"); f.addColorStop(1, "rgba(0,0,20,.62)"); g.fillStyle = f; g.beginPath(); g.arc(64, 64, 62.5, 0, 7); g.fill(); f = g.createRadialGradient(66, 92, 4, 66, 92, 36); f.addColorStop(0, "rgba(255,240,210,.50)"); f.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = f; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); f = g.createRadialGradient(44, 38, 1, 44, 38, 19); f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(.35, "rgba(255,255,255,.75)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.beginPath(); g.arc(44, 38, 19, 0, 7); g.fill(); return c; })();
  function shade() { const W = host.W, H = host.H, c = document.createElement("canvas"); size = W + "x" + H; c.width = Math.ceil(W / 4); c.height = Math.ceil(H / 4); const g = c.getContext("2d"); g.scale(.25, .25); g.fillStyle = "rgba(14,6,2,.72)"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "destination-out"; for (const [x, y, s, a] of [[W * .42, H * .36, Math.max(W * .62, H * .52), .98], [W * .1, 0, H * .7, .5]]) { const f = g.createRadialGradient(x, y, 0, x, y, s); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, "rgba(0,0,0," + a * Math.pow(1 - i / 8, 1.3) + ")"); g.fillStyle = f; g.fillRect(0, 0, W, H); } dark = c; }
  function rail(g, i, hot) { const a = at(joints[i]), L = cam.L, d = dirs[i], flip = d < 270; g.save(); if (flip) { const b = at(joints[i + 1]); g.translate(b.x, b.y); g.rotate(-(d - 180) * D); } else { g.translate(a.x, a.y); g.rotate(-d * D); } g.drawImage(pics.rail, 0, -L * .1, L, L * .2); if (hot) { g.globalCompositeOperation = "lighter"; g.globalAlpha = .10 + .08 * Math.sin(time * 5); g.fillStyle = "#ffd27a"; g.fillRect(0, -L * .08, L, L * .16); } g.restore(); }
  function setSquare(g, k, a) { // a steel square in the corner: one leg on the upper rail
    const p = at(joints[k + 1]), L = cam.L, l = L * .60, w = L * .085, back = dirs[k] - 180, s = diff(back, dirs[k + 1]) < 0 ? -1 : 1; g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(-back * D); g.scale(1, -s); g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.lineTo(l, w); g.lineTo(w, w); g.lineTo(w, l); g.lineTo(0, l); g.closePath();
    g.save(); g.translate(3, 5 * -s); g.fillStyle = "rgba(0,0,0,.35)"; g.fill(); g.restore(); const f = g.createLinearGradient(0, 0, l * .8, l * .8); f.addColorStop(0, "#f4f8fc"); f.addColorStop(.18, "#aebccb"); f.addColorStop(.4, "#dfe8f0"); f.addColorStop(.7, "#8fa0b2"); f.addColorStop(1, "#d5dfe8"); g.fillStyle = f; g.fill(); g.lineWidth = 1.4; g.strokeStyle = "#2c3b4c"; g.stroke(); g.lineWidth = 1; g.strokeStyle = "rgba(24,36,52,.85)"; g.beginPath(); for (let i = 3; i < 19; i++) { const x = l * i / 19, h = w * (i % 5 ? .28 : .5); g.moveTo(x, w); g.lineTo(x, w - h); g.moveTo(w, x); g.lineTo(w - h, x); } g.stroke(); g.restore();
  }

  lay(); cam = view(); host.eq(""); host.pips(plan.length, 0); host.toast("The marble stops at every corner.", false, 0);
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (size !== host.W + "x" + host.H) { shade(); cam = view(); }
      const v = view(), f = 1 - Math.exp(-dt * (phase === "roll" ? 2.6 : 5)); for (const n of ["L", "x", "y", "sx", "sy"]) cam[n] += (v[n] - cam[n]) * f; square += ((tool && (phase === "name" || phase === "turn" || phase === "yes" || phase === "oops") ? 1 : 0) - square) * Math.min(1, dt * 7);
      if (snap) { snap.t = Math.min(1, snap.t + dt * 2.6); dirs[dirs.length - 1] = snap.a + diff(snap.a, snap.b) * U.ease(snap.t); lay(); }
      if (phase === "yes" && pt > 1.5) { onward(); phase = "roll"; pt = 0; ball.i = step + 1; ball.s = 0; ball.v = .10; tool = 0; host.toast(""); step++; }
      if (phase === "roll") { // it speeds up on a steep rail and slowly on a flat one
        const d = dirs[ball.i]; ball.v += 2.5 * Math.sin(-d * D) * dt; const m = Math.min(ball.v * dt, 1 - ball.s); ball.s += m; ball.turn += m * (Math.cos(d * D) < 0 ? -1 : 1) / .062; spin += m * 2.2; host.roll(Math.min(1, ball.v * .5));
        if (ball.s >= 1) { host.roll(0); if (step >= plan.length) { phase = "drop"; pt = 0; const e = joints[joints.length - 1]; drop = { x: e.x, y: e.y, vx: Math.cos(d * D) * .45, vy: .35, in: false }; } else { host.sound("clack"); if (step < 0) step = 0; begin(); } }
      }
      if (phase === "drop") { if (!drop.in) { drop.vy += 4.4 * dt; drop.x += drop.vx * dt; drop.y += drop.vy * dt; ball.turn += dt * 8; const e = joints[joints.length - 1]; if (drop.y > e.y + .40) { drop.in = true; pt = 0; host.sound("clack"); const p = at(drop); sparks.burst(p.x, p.y, 26, GOLD, 260); host.toast("Into the pot!", false, 0); } } else if (pt > 1.5) { phase = "end"; if (!dead) host.win("Acute  Right  Obtuse  Straight  Reflex"); } }
    },
    draw(g) {
      const W = host.W, H = host.H, L = cam.L, q = now(), k = step; g.clearRect(0, 0, W, H);
      { const s = Math.max(520, L * 1.9), o = at({ x: 0, y: 0 }), mod = (a, b) => (a % b + b) % b, x0 = mod(o.x, s * 2) - s * 2, y0 = mod(o.y, s * 2) - s * 2; for (let i = 0; i * s + x0 < W; i++) for (let j = 0; j * s + y0 < H; j++) { const x = x0 + i * s, y = y0 + j * s; if (x + s < 0 || y + s < 0) continue; g.save(); g.translate(x + (i % 2 ? s : 0), y + (j % 2 ? s : 0)); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(pics.board, 0, 0, s + .7, s + .7); g.restore(); } }
      const n = joints.length, seen = p => p.x > -L * 1.2 && p.x < W + L * 1.2 && p.y > -L * 1.2 && p.y < H + L * 1.2;
      for (let i = 1; i < n; i++) { if (i + 1 >= n && i < n - 1) continue; const back = dirs[i - 1] - 180, on = dirs[i] === undefined ? back + 180 : dirs[i], a = back + diff(back, on) / 2 + 180, c = P.at(joints[i].x, joints[i].y, i === 5 ? .98 : .66, a), p = at(c), r = L * (.26 + .06 * (i % 3)); if (!seen(p) || i === n - 1) continue; g.save(); g.globalAlpha = .42; g.fillStyle = "#000"; g.beginPath(); g.arc(p.x + L * .02, p.y + L * .045, r * .92, 0, 7); g.fill(); g.restore(); g.save(); g.translate(p.x, p.y); g.rotate(spin * (i % 2 ? 1 : -1) + i); g.drawImage(pics["gear" + "abc"[i % 3]], -r, -r, r * 2, r * 2); g.restore(); }
      g.lineCap = "round"; for (let i = 0; i < dirs.length; i++) { const a = at(joints[i]), b = at(joints[i + 1]); if (!seen(a) && !seen(b)) continue; for (const [w, o] of [[.22, .10], [.18, .16], [.15, .22]]) P.line(g, a.x + L * .015, a.y + L * .045, b.x + L * .015, b.y + L * .045, L * w, "rgba(0,0,0," + o + ")"); }
      for (let i = 0; i < dirs.length; i++) if (seen(at(joints[i])) || seen(at(joints[i + 1]))) rail(g, i, q.do === "turn" && phase === "turn" && i === k + 1 && !touched);
      if (step >= plan.length - 1) { const e = joints[n - 1], p = at({ x: e.x + Math.cos(dirs[n - 2] * D) * .12, y: e.y + .60 }), s = L * .78; g.save(); g.globalAlpha = .4; g.fillStyle = "#000"; g.beginPath(); g.ellipse(p.x + L * .04, p.y + L * .09, s * .43, s * .36, 0, 0, 7); g.fill(); g.restore(); g.drawImage(pics.pot, p.x - s / 2, p.y - s * .40, s, s * .971); }
      for (let i = 0; i < n; i++) { if (i === n - 1 && step >= plan.length - 1) continue; const p = at(joints[i]), r = L * .17; if (!seen(p)) continue; g.save(); g.globalAlpha = .35; g.fillStyle = "#000"; g.beginPath(); g.arc(p.x + L * .012, p.y + L * .03, r * .92, 0, 7); g.fill(); g.restore(); g.drawImage(pics.disc, p.x - r, p.y - r, r * 2, r * 2); }
      g.drawImage(dark, 0, 0, W, H);
      const live = phase === "name" || phase === "turn" || phase === "yes" || phase === "oops"; if (live && k < plan.length && dirs[k + 1] !== undefined) {
        if (square > .02) setSquare(g, k, square * .94); const p = at(joints[k + 1]), back = dirs[k] - 180, d = diff(back, dirs[k + 1]), t = Math.abs(d), won = phase === "yes", e = U.ease(U.clamp(phase === "name" && !tool ? pt * 2.2 : 1, 0, 1)), rgb = won ? GREEN : q.kind === "reflex" ? PINK : GOLD; let from = d < 0 ? back + d : back, to = from + t; if (q.kind === "reflex") { from = to; to = from + 360 - t; }
        const A = P.at(p.x, p.y, L * .95, back), B = P.at(p.x, p.y, L * .95, dirs[k + 1]), O = P.at(p.x, p.y, L * .10, back), Q = P.at(p.x, p.y, L * .10, dirs[k + 1]); g.save(); g.lineCap = "round"; for (const [a, b] of [[O, A], [Q, B]]) { P.line(g, a.x, a.y, b.x, b.y, L * .020, "rgba(" + rgb + ",.28)"); P.line(g, a.x, a.y, b.x, b.y, L * .008, "rgba(" + rgb + ",.95)"); } g.restore();
        const r = L * (q.kind === "reflex" ? .25 : .30); if (won && q.kind === "right" && !snap) P.corner(g, p.x, p.y, L * .22, from, rgb, 1, L * .016); else P.wedge(g, p.x, p.y, r, from, from + (to - from) * e, rgb, 1, L * .018);
        const m = P.at(p.x, p.y, L * (q.kind === "reflex" ? .42 : t < 60 ? .50 : .45), (from + to) / 2); P.tag(g, won ? NAME[q.kind] : phase === "turn" ? "" : "?", m.x, m.y, Math.max(18, L * (won ? .095 : .13)), won ? "#dcffc4" : "#fff", "rgba(30,14,4,.85)");
        if (phase === "turn") { const h = P.at(p.x, p.y, L, dirs[k + 1]), b = 1 + .06 * Math.sin(time * 5); g.fillStyle = "rgba(255,184,28,.96)"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, Math.max(17, L * .075) * b, 0, 7); g.fill(); g.stroke(); g.lineWidth = 3; g.strokeStyle = "#0a1b47"; g.lineCap = "round"; const s = Math.max(17, L * .075) * .5; for (const w of [-1, 1]) { const u = P.at(h.x, h.y, s, dirs[k + 1] + 90 * w), l = P.at(u.x, u.y, s * .55, dirs[k + 1] + 90 * w + 145), z = P.at(u.x, u.y, s * .55, dirs[k + 1] + 90 * w - 145); g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(u.x, u.y); g.lineTo(z.x, z.y); g.stroke(); }
          if (!touched && step === 3) { const c = (pt % 2.8) / 2.8, s = dirs[k + 1] < 270 ? 1 : -1, f = P.at(p.x, p.y, L, dirs[k + 1] + s * 46 * U.ease(U.clamp((c - .2) / .5, 0, 1))); P.finger(g, f.x, f.y, c > .14 && c < .78, Math.min(1, c * 8, (1 - c) * 6) * .95); } }
      }
      if (!(drop && drop.in)) { // the marble turns as far as it rolls; its shine stays where it is
        const w = drop ? drop : phase === "roll" ? { x: U.lerp(joints[ball.i].x, joints[ball.i + 1].x, ball.s), y: U.lerp(joints[ball.i].y, joints[ball.i + 1].y, ball.s) } : joints[Math.min(step + 1, n - 1)], p = at(w), r = L * .064; g.save(); g.globalAlpha = .45; g.fillStyle = "#000"; g.beginPath(); g.ellipse(p.x + r * .18, p.y + r * .42, r * 1.02, r * .92, 0, 0, 7); g.fill(); g.restore(); g.save(); g.translate(p.x, p.y); g.rotate(ball.turn); g.drawImage(pics.marble, -r * 1.02, -r * 1.02, r * 2.04, r * 2.04); g.restore(); g.drawImage(shine, p.x - r, p.y - r, r * 2, r * 2);
      }
      sparks.draw(g);
    },
    pointer(type, x, y) {
      if (phase !== "turn") { grab = null; return; } const k = step, p = at(joints[k + 1]), a = P.angle(p.x, p.y, x, y), r = Math.hypot(x - p.x, y - p.y);
      if (type === "down") { const d = Math.abs(diff(a, dirs[k + 1])); if (r > cam.L * .12 && r < cam.L * 1.35 && (d < 24 || r * Math.sin(Math.min(d, 90) * D) < 44)) { grab = { off: diff(a, dirs[k + 1]) }; touched = true; host.sound("tap"); } }
      else if (type === "move" && grab) { let d = ((a + grab.off) % 360 + 360) % 360; if (d < 90) d += 360; const was = dirs[k + 1]; dirs[k + 1] = U.clamp(d, LOW, HIGH); if (Math.floor(was / 6) !== Math.floor(dirs[k + 1] / 6)) host.sound("tick"); lay(); } else grab = null;
    },
    key(c) { if (phase !== "turn" || !/^Arrow/.test(c)) return; touched = true; const k = step; dirs[k + 1] = U.clamp(dirs[k + 1] + (c === "ArrowRight" || c === "ArrowUp" ? 3 : -3), LOW, HIGH); lay(); },
    late, stop() { dead = true; host.roll(0); },
    get state() { const q = now(), k = step, j = joints[k + 1]; return { phase, step, do: q.do, kind: q.kind, right: NAME[q.kind], moving: phase === "roll" || phase === "drop" || !!snap, L: cam.L, joint: j && at(j), dirs: dirs.slice(), back: dirs[k] - 180, dir: dirs[k + 1], inner: dirs[k + 1] === undefined ? null : inner(k), low: LOW, high: HIGH }; }
  };
};
