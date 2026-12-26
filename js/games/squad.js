/* Marble squad: pick the pouch that has exactly the marbles the wall still needs.
   Distances are in track widths, as in world.js: x right, y up, z away from the eye. */
MT.squadShape = function (mode, n) {
  const h = [];
  if (mode === "triangle") for (let r = 0; r < n; r++) for (let j = 0; j <= r; j++) h.push({ x: j - r / 2, y: (r - n + 1) * .87, g: r });
  else if (mode === "hexagon") { const k = n - 1;
    for (let r = -k; r <= k; r++) for (let q = -k; q <= k; q++) if (Math.abs(q + r) <= k) h.push({ x: q + r / 2, y: (r - k) * .87, g: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) }); }
  else for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h.push({ x: i - (n - 1) / 2, y: -j, g: mode === "team" ? (i + j < n - 1 ? 0 : 1) : Math.max(i, j) });
  const top = Math.max.apply(null, h.map(o => o.g));
  h.forEach(o => { o.isNew = o.g === top; });
  h.sort((a, b) => a.g - b.g);
  return h;
};

/* How big the things beside the track are */
MT.SIDE = { pot: .38, top: .24, grass: .30, castle: .50, shell: .24, star: .27, mushroom: .34, acorns: .24, diya: .27, marigold: .26, lota: .32 };

MT.games.squad = function (host, level) {
  const U = MT.util, W = host.world, mode = level.mode, LANES = [-.33, 0, .33], GOLD = 2.39996, CZ = 1.42;
  // on a wide screen everything is bigger, so the pouches stand lower and leave every hole in sight
  const wide = () => host.W > host.H * 1.3, far = () => wide() ? 3.5 : 3.3, bagGap = () => wide() ? 1.3 : 1.0, bagSize = () => wide() ? .23 : .27;
  const sizes = mode === "hexagon" ? [2, 3, 4, 5] : [2, 3, 4, 5, 6], team = mode === "team", tri = n => n * (n + 1) / 2, ease = U.ease;
  let idx = 0, phase = "come", pt = 0, time = 0, v = 0, miles = 0, sx = 0, target = 0, camX = 0, shake = 0, dead = false;
  let gate = null, marbles = [], bags = [], bz = 9, aim = -1, picked = null, missing = 0, reveal = false, filled = 0, clicks = 0, lastTick = 0;
  let chunks = [], dust = [], notes = [], side = [], motes = [];
  const parts = [1], colour = h => (team ? h.g + idx : h.g) % 8;

  /* ---- the wall ---- */
  function makeGate(z) {
    const n = sizes[idx], holes = MT.squadShape(mode, n), rowH = mode === "square" || team ? 1 : .87;
    holes.forEach(h => { h.row = Math.round(-h.y / rowH); h.ci = colour(h); h.fresh = h.isNew; h.fill = false; });
    const w = Math.max.apply(null, holes.map(h => h.x)) * 2 + 1, top = Math.max.apply(null, holes.map(h => h.row)) * rowH + 1, need = holes.filter(h => h.isNew).length;
    if (gate) W.forget(gate);
    gate = { n, holes, need, have: holes.length - need, hidden: idx >= 3, z, cell: Math.min(.17, .92 / (w + .5), .90 / (top + .9)), rowH, slab: [(w + .8) / 2, top + .98], solid: 0, glow: 0, warn: 0, tex: null };
    gate.thick = .5 * gate.cell; gate.r = gate.cell * .425; gate.open = gate.hidden ? 0 : 1; W.holes(holes, gate);
  }
  const holeAt = h => [h.x * gate.cell, (1.10 + h.row * gate.rowH) * gate.cell, gate.z];
  function equation(done) {
    const total = gate.holes.length;
    if (team) host.eq(gate.have + " + " + (done ? gate.need : "?") + " = " + total);
    else host.eq(parts.concat(done ? [] : ["?"]).join(" + ") + " = " + total);
  }

  /* ---- marbles ---- */
  const spin = () => { const a = [0, 0, 0, 0].map(() => U.rand(-1, 1)), l = Math.hypot(...a) || 1; return a.map(k => k / l); };
  const marble = (x, y, z, c, r) => ({ x, y, z, vx: 0, vy: 0, vz: 0, r, c, q: spin(), a: 1, glow: 0, how: "free", isNew: false, hop: null });
  function roll(m, dx, dz) { // turn the marble as far as it really rolled
    const l = Math.hypot(dx, dz); if (l < 1e-6) return; const h = l / m.r / 2, s = Math.sin(h), w = Math.cos(h), x = dz / l * s, z = -dx / l * s, q = m.q;
    m.q = [w * q[0] + x * q[3] - z * q[1], w * q[1] - x * q[2] + z * q[0], w * q[2] + x * q[1] + z * q[3], w * q[3] - x * q[0] - z * q[2]];
  }
  const free = () => marbles.filter(m => m.how === "free");
  function slot(i, n) { const c = gate.r * 1.14, d = Math.sqrt(i + (n > 1 ? .35 : 0)) * c, a = i * GOLD; return [Math.cos(a) * d * 1.18, CZ + Math.sin(a) * d * .80]; }
  const front = n => CZ + Math.sqrt(n) * gate.r * .92 + gate.r;
  const nearZ = () => Math.max(1.96, front(Math.max(gate.holes.length, marbles.length)) + .10);

  function setBags(z) {
    const k = gate.need, wrong = team ? [tri(gate.n - 1), tri(gate.n + 1)] : U.shuffle(mode === "hexagon" ? [-6, 6, -2, 3] : [-2, -1, 1, 2]).map(d => k + d).filter(d => d > 0).slice(0, 2);
    bags = U.shuffle([k].concat(wrong)).map((n, i) => ({ v: n, lane: i, lift: 0, fade: 0, out: 0, spill: 0, n: 0 })); bz = z; aim = -1; picked = null;
  }
  function begin() { // the question is on
    phase = "run"; pt = 0; lastTick = 9; const first = idx === 0; host.clock.start((first ? 25 : gate.hidden || team ? 20 : 15) + extra);
    if (gate.hidden && !reveal) host.toast("The new holes are covered. What comes next?", false, 3600);
  }
  function choose(i) {
    if ((phase !== "run" && phase !== "come") || !bags[i] || bags[i].fade < .5) return;
    picked = bags[i]; target = LANES[i]; aim = i; fastAnswer = host.clock.stop(); phase = "go"; pt = 0; host.sound("pick"); host.toast("");
  }
  let fastAnswer = 1, extra = 0;

  function arrive() { // every marble finds its hole
    phase = "fill"; pt = 0; filled = 0; reveal = true; missing = gate.need - picked.v; bags = []; const byX = (a, b) => a.x - b.x; let k = 0;
    gate.holes.forEach(h => { h.fill = false; }); const groups = [...new Set(gate.holes.map(h => h.g))], news = marbles.filter(m => m.isNew).sort(byX), olds = marbles.filter(m => !m.isNew && m.how === "free");
    for (const g of groups) {
      const hs = gate.holes.filter(h => h.g === g).sort((a, b) => a.row - b.row || a.x - b.x), ms = hs[0].isNew ? news : olds.filter(m => m.g === g).sort(byX);
      hs.forEach((h, i) => { const m = ms[i]; if (m) { m.taken = true; m.hop = { h, t: -(k++) * Math.min(.05, 1.1 / marbles.length), from: null }; m.how = "hop"; } });
    }
    news.filter(m => !m.taken).forEach((m, i) => { m.how = "hop"; m.hop = { h: null, t: -(k++) * .05, from: null, to: [U.clamp((i - 1) * .16, -.4, .4) + U.rand(-.05, .05), gate.cell * U.rand(1, 2), gate.z - m.r] }; }); // no hole left for this one
    marbles.forEach(m => { m.taken = false; }); arrive.end = k * Math.min(.05, 1.1 / marbles.length) + .62;
  }
  function settle(m, h) { h.fill = true; m.how = "fix"; W.fillHoles(gate, gate.holes); if (m.isNew) host.sound("fill", filled++ * 8 / Math.max(8, picked.v) | 0); else if (clicks++ % 2 === 0) host.sound("clack", clicks); }
  const drop = (m, push) => { m.how = "free"; m.hop = null; m.vx = U.rand(-.5, .5) * push; m.vz = -U.rand(.3, 1) * push; m.vy = U.rand(0, 1.2) * push; m.glow = 0; };

  function smash() {
    const c = gate.cell, w = gate.slab[0], h = gate.slab[1], nx = Math.max(4, Math.round(w * 2 / 1.15)), ny = Math.max(3, Math.round(h / 1.15)), sw = 2 * w / nx, sh = h / ny;
    const piece = (cx, cy, a, b, d, power) => { const P = []; for (let i = 0; i < 8; i++) P.push([(i & 1 ? 1 : -1) * a * U.rand(.62, 1.05), (i & 2 ? 1 : -1) * b * U.rand(.62, 1.05), (i & 4 ? 1 : -1) * d * U.rand(.7, 1.05)]);
      const f = cx / w, up = cy / h, ax = spin(); chunks.push({ x: cx * c, y: Math.max(cy * c, .02), z: gate.z + gate.thick * U.rand(.1, .9), vx: (f * 1.1 + U.rand(-.5, .5)) * power, vy: U.rand(.2, 1.5) * power + up, vz: U.rand(-1.0, 1.3) * power, q: [0, 0, 0, 1], ax: [ax[0], ax[1], ax[2]], w: U.rand(2, 9), P, u: [(cx - a) * .22 + .4, cy * .22], s: Math.max(a, b) * c, t: 0 }); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = -w + (i + .5) * sw, cy = (j + .5) * sh; if (Math.random() < .5) { piece(cx - sw * .25, cy, sw * .26, sh * .5, .24, 1); piece(cx + sw * .25, cy, sw * .26, sh * .5, .24, 1); } else { piece(cx, cy - sh * .25, sw * .5, sh * .26, .24, 1); piece(cx, cy + sh * .25, sw * .5, sh * .26, .24, 1); } }
    for (let i = 0; i < (MT.calm ? 0 : 46); i++) piece(U.rand(-w, w), U.rand(.2, h), U.rand(.05, .13), U.rand(.05, .13), .08, 1.7);
    for (let i = 0; i < 22; i++) dust.push({ x: U.rand(-w, w) * c, y: U.rand(.05, h) * c, z: gate.z + U.rand(-.1, .15), vx: U.rand(-.4, .4), vy: U.rand(.05, .4), s: U.rand(.10, .22), t: 0, l: U.rand(.7, 1.6), k: Math.random() });
    marbles.forEach(m => drop(m, 1)); shake = 1; host.sound("smash"); W.forget(gate); gate.tex = null; gate.gone = true;
  }

  function next() {
    idx++; extra = 0;
    if (idx >= sizes.length) { phase = "end"; pt = 0; if (!dead) host.win(team ? "15 + 21 = 36" : parts.join(" + ") + " = " + gate.holes.length); return; }
    makeGate(8.2); reveal = false; setBags(8.2 - bagGap()); phase = "come"; pt = 0; equation(false); host.pips(sizes.length, idx);
    // whoever fits in the new wall comes along; in "team up" that is only the new triangle
    const keep = team ? marbles.filter(m => m.isNew) : marbles; marbles.forEach(m => { if (!keep.includes(m)) { m.how = "out"; m.vx = (m.x < 0 ? -1 : 1) * U.rand(.7, 1.3); } });
    keep.forEach(m => { m.isNew = false; if (team) m.g = 0; });
  }
  function again() { // back off from the wall and try the same one once more
    host.toast(""); phase = "back"; pt = 0; gate.warn = 0; notes = []; gate.holes.forEach(h => { h.fill = false; }); W.fillHoles(gate, gate.holes);
    marbles.forEach(m => { if (m.isNew) { m.how = "out"; m.vx = (m.x < 0 ? -1 : 1) * U.rand(.8, 1.4); m.vy = 0; m.hop = null; } else if (m.how !== "free") drop(m, .5); }); target = 0;
  }
  function oops() {
    host.mistake(); const m = Math.abs(missing), one = m === 1; phase = "miss"; pt = 0; shake = .35; host.sound("wrong"); gate.warn = missing > 0 ? 1 : 0;
    host.oops("Oops!", missing > 0 ? m + (one ? " hole is" : " holes are") + " still empty. You picked " + picked.v + "." : m + (one ? " marble is" : " marbles are") + " left over. You picked " + picked.v + ".", again);
  }

  /* ---- time goes by ---- */
  function update(dt) {
    if (!gate) return; time += dt; pt += dt; shake = Math.max(0, shake - dt * 2.2); const soft = k => 1 - Math.exp(-dt * k);
    const n = marbles.length;
    if (phase === "come") { const left = gate.z - far(); v += (Math.min(3.4, left * 2.7 + .05) - v) * soft(9); if (left < .05) begin(); }
    else if (phase === "run") { v += (U.clamp((gate.z - (far() - .30 * Math.pow(host.clock.part, 1.5))) * 3, 0, .5) - v) * soft(6); }
    else if (phase === "go") { v += (2.4 - v) * soft(4.5); if (bz <= front(n) + .16) { phase = "pour"; pt = 0; target = 0; host.sound("pour"); } }
    else if (phase === "pour") {
      const left = gate.z - nearZ(); v += (Math.min(1.9, left * 3.4 + .02) - v) * soft(8); const gap = Math.min(.05, .55 / picked.v);
      while (picked.n < picked.v && pt > .10 + picked.n * gap) { const m = marble(LANES[picked.lane] + U.rand(-.03, .03), .20, Math.max(bz, 1.7), colour({ g: gate.holes[gate.holes.length - 1].g }), gate.r); m.isNew = true; m.g = gate.holes[gate.holes.length - 1].g; m.vx = U.rand(-.7, .7) - LANES[picked.lane] * .7; m.vy = U.rand(.5, 1.3); m.vz = -U.rand(.2, 1.1); marbles.push(m); picked.n++; }
      picked.spill = U.clamp(pt / .35, 0, 1); picked.out = U.clamp((pt - .45 - picked.v * gap) / .3, 0, 1); gate.open += ((left < .7 ? 1 : gate.open) - gate.open) * soft(10);
      if (left < .03 && picked.n >= picked.v && pt > .9) arrive();
    } else if (phase === "fill") { v *= 1 - soft(12); gate.open += (1 - gate.open) * soft(10);
      if (pt > arrive.end) { if (missing === 0) right(); else oops(); } }
    else if (phase === "show") { v = 0; const g = [...new Set(gate.holes.map(h => h.g))]; marbles.forEach(m => { if (m.hop) { const k = pt - g.indexOf(m.hop.h.g) * .2; m.glow = k > 0 ? Math.exp(-k * 2.6) * 1.1 : 0; } }); if (pt > 1.15 + g.length * .2) { smash(); phase = "smash"; pt = 0; notes = []; host.pips(sizes.length, idx + 1); } }
    else if (phase === "smash") { v += (1.5 - v) * soft(3); if (pt > .85) next(); }
    else if (phase === "miss" || phase === "late") { v *= 1 - soft(10); if (gate.warn) gate.warn = .65 + .35 * Math.sin(pt * 8); }
    else if (phase === "back") { const t = U.clamp(pt / .95, 0, 1), to = far() + .02; v = -(to - gate.z) * 5.5; if (!bags.length && pt > .45) { setBags(Math.max(gate.z - bagGap(), front(n) + .4)); } if (bags.length) bz = gate.z - bagGap(); if (gate.hidden) gate.open = 1; if (t >= 1 && to - gate.z < .03) begin(); }
    else v *= 1 - soft(3);

    const go = v * dt; host.roll(marbles.some(m => m.how === "free") ? Math.abs(v) / 2.8 : 0); miles += go; gate.z -= go; bz -= go; gate.solid = U.clamp(gate.solid + dt * 1.6, 0, 1);
    sx += (target - sx) * soft(6); camX += (sx * .30 - camX) * soft(5);
    bags.forEach((b, i) => { b.fade = U.clamp(b.fade + dt * 2.2, 0, 1); b.lift += ((aim === i && phase === "run" ? 1 : 0) - b.lift) * soft(12); });
    if (phase === "go" || phase === "pour") bags.forEach(b => { if (b !== picked && bz < 1.6) b.gone = true; });

    /* marbles: springs, gravity and bumps */
    const fr = free(), size = gate.r; fr.forEach((m, i) => {
      m.r += (size - m.r) * soft(3); m.vy -= 9 * dt; m.y += m.vy * dt; const ground = m.y <= m.r;
      if (ground) { m.y = m.r; if (m.vy < -.7) { m.vy *= -.36; if (clicks++ % 3 === 0) host.sound("clack", clicks); } else m.vy = 0; }
      if (m.y < m.r * 1.3) { const s = slot(i, fr.length), k = phase === "smash" ? 9 : 24, c = phase === "smash" ? 3.4 : 7.5; m.vx += ((s[0] + sx - m.x) * k - m.vx * c) * dt; m.vz += ((s[1] + .012 * Math.sin(time * 1.7 + i * 2) - m.z) * k - m.vz * c) * dt; }
      m.x += m.vx * dt; m.z += m.vz * dt; roll(m, m.vx * dt, (m.vz + v) * dt);
    });
    for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) {
      const a = fr[i], b = fr[j], dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, min = (a.r + b.r) * .985, d2 = dx * dx + dz * dz + dy * dy; if (d2 >= min * min || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), p = (min - d) * .5 / d, rel = ((b.vx - a.vx) * dx + (b.vz - a.vz) * dz) / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; if (rel < 0) { const k = rel * .55 / d; a.vx += dx * k; a.vz += dz * k; b.vx -= dx * k; b.vz -= dz * k; if (rel < -.55 && time - lastClack > .05) { lastClack = time; host.sound("clack", clicks++); } }
    }
    marbles.forEach(m => {
      if (m.how === "out") { m.y = Math.max(m.r, m.y - dt * 1.5); m.vz += (-.3 - m.vz) * soft(2); m.x += m.vx * dt; m.z += (m.vz - v) * dt; roll(m, m.vx * dt, m.vz * dt); if (Math.abs(m.x) > .75) m.a -= dt * 2.5; }
      if (m.how === "hop") { const h = m.hop, to = h.h ? holeAt(h.h) : h.to; h.t += dt; if (h.t >= 0) { if (!h.from) h.from = [m.x, m.y, m.z]; const t = Math.min(1, h.t / .42), e = t * t * (3 - 2 * t), f = h.from; m.x = U.lerp(f[0], to[0], e); m.z = U.lerp(f[2], to[2], e); m.y = U.lerp(f[1], to[1], t) + .52 * Math.max(.12, to[1]) * 4 * t * (1 - t) * .55; m.r += (size - m.r) * soft(8); roll(m, dt * 1.2, dt * 2.2); if (t >= 1) { if (h.h) settle(m, h.h); else { m.how = "free"; m.hop = null; m.vz = -1.1; m.vx = U.rand(-.4, .4); m.vy = .4; host.sound("clack", 1); } } } }
      if (m.how === "fix") { const p = holeAt(m.hop.h); m.x = p[0]; m.y = p[1]; m.z = p[2]; }
    });
    marbles = marbles.filter(m => m.a > 0 && m.z > .5);

    /* the wall in pieces, dust, things beside the track */
    chunks.forEach(c => { c.t += dt; c.vy -= 8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += (c.vz - v) * dt; const lo = c.s * .55; if (c.y < lo) { c.y = lo; if (c.vy < -.5) { c.vy *= -.32; c.w *= .6; } else { c.vy = 0; c.w *= 1 - soft(7); } c.vx *= 1 - soft(3.2); c.vz *= 1 - soft(3.2); }
      const h = c.w * dt / 2, s = Math.sin(h), w = Math.cos(h), a = c.ax, q = c.q; c.q = [w * q[0] + s * (a[0] * q[3] + a[1] * q[2] - a[2] * q[1]), w * q[1] + s * (a[1] * q[3] + a[2] * q[0] - a[0] * q[2]), w * q[2] + s * (a[2] * q[3] + a[0] * q[1] - a[1] * q[0]), w * q[3] - s * (a[0] * q[0] + a[1] * q[1] + a[2] * q[2])]; });
    chunks = chunks.filter(c => c.z > .62 && c.t < 3.2);
    dust.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z -= v * dt; p.vx *= 1 - soft(1.5); p.vy *= 1 - soft(1.2); p.s += dt * .16; }); dust = dust.filter(p => p.t < p.l && p.z > .8);
    side.forEach(s => { s.z -= go; if (s.z < .92) place(s, s.z + 7.4); else if (s.z > 8.6) place(s, s.z - 7.4); });
    if (phase === "run" && host.clock.left < 5 && Math.ceil(host.clock.left) < lastTick) { lastTick = Math.ceil(host.clock.left); host.sound("tick"); }
  }
  let lastClack = 0;
  function right() {
    if (!team) parts.push(gate.need); equation(true); phase = "show"; pt = 0; host.sound("right"); if (fastAnswer < .4) { host.say("fast"); host.toast("Super fast!", false, 1500); } else host.say("good");
    const by = {}; gate.holes.forEach(h => { by[h.g] = (by[h.g] || 0) + 1; }); // a number on every group, so the pattern can be read
    notes = Object.keys(by).map((g, i) => { const hs = gate.holes.filter(h => h.g == g); let h; if (mode === "triangle") h = hs.reduce((a, b) => b.x > a.x ? b : a); else if (mode === "hexagon") h = hs.reduce((a, b) => b.x > a.x ? b : a); else if (team) h = hs.reduce((a, b) => { const w = o => Math.hypot(o.x - (g == 0 ? -1 : 1) * gate.n * .17, o.row - (gate.n - 1) / 2 + (g == 0 ? 1 : -1) * gate.n * .17); return w(b) < w(a) ? b : a; }); else h = hs.reduce((a, b) => b.x + b.row > a.x + a.row ? b : a); return { h, t: i * .2, s: by[g] }; });
  }
  function place(s, z) { const k = Math.random() * W.at.side.length | 0, name = W.at.side[k]; s.k = k; s.size = MT.SIDE[name] * U.rand(.85, 1.12); s.name = name; s.z = z; s.left = !s.left; s.x = (s.left ? -1 : 1) * (.60 + s.size * .42 + Math.random() * .34); s.flip = Math.random() < .5; return s; }

  /* ---- the picture ---- */
  function view() { const H = host.H, w = host.W, j = MT.calm ? 0 : shake * shake; return { W: w, H, road: Math.min(w * .92, H * (wide() ? .76 : .64)) * (1 + .02 * U.clamp(v, 0, 2.4)), hor: H * .34 + Math.sin(time * 71) * j * 6, y: H * .80 + Math.sin(time * 71) * j * 6, x: camX + Math.cos(time * 59) * j * .012, time }; }
  const row = m => [m.x, m.y, m.z, m.r, m.c, m.a, m.glow, m.q[0], m.q[1], m.q[2], m.q[3]];
  const FACES = [[0, 1, 3, 2], [5, 4, 6, 7], [4, 0, 2, 6], [1, 5, 7, 3], [2, 3, 7, 6], [4, 5, 1, 0]];
  function rocks() {
    const out = new Float32Array(chunks.length * 36 * 7), c = gateCell; let o = 0;
    for (const k of chunks) { const [x, y, z, w] = k.q, fade = U.clamp((3.2 - k.t) * 2, 0, 1) * U.clamp((k.z - .62) * 5, 0, 1);
      const pts = k.P.map(p => { const a = p[0], b = p[1], d = p[2], tx = 2 * (y * d - z * b), ty = 2 * (z * a - x * d), tz = 2 * (x * b - y * a); return [k.x + (a + w * tx + y * tz - z * ty) * c, k.y + (b + w * ty + z * tx - x * tz) * c, k.z + (d + w * tz + x * ty - y * tx) * c, k.u[0] + a * .22, k.u[1] + b * .22, d * .22]; });
      for (const f of FACES) for (const i of [0, 1, 2, 0, 2, 3]) { const p = pts[f[i]]; out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2]; out[o++] = p[3]; out[o++] = p[4]; out[o++] = p[5]; out[o++] = fade; } }
    return out;
  }
  let gateCell = .15;
  function draw(g) {
    if (!gate) return; if (!gate.gone) gateCell = gate.cell; const V = view(); g.clearRect(0, 0, V.W, V.H); W.begin(V); const K = 1 / 1.5;
    W.ground({ map: [0, -(miles * K % 1), K, 0], track: [.33, .07, W.at.track || 0, (W.at.track || 0) * 1.3], gate: gate.gone || gate.solid < .5 ? null : gate });
    const near = []; const thing = s => { const t = s.size, a = U.clamp((8.3 - s.z) * .8, 0, 1), n = W.at.side.length, e = .5 / 256 / n, x0 = s.k / n + e, x1 = (s.k + 1) / n - e; W.sprite(W.tex.side, s.x, s.z, t * 1.6, t * 1.6, { y: -.46 * t, rect: [s.flip ? x1 : x0, .002, s.flip ? x0 : x1, .998], tint: [1, 1, 1, a], soft: s.z < 1.45 ? (1.45 - s.z) * 7 : -.5 });
      if (s.name === "diya") W.puffs([[s.x + (s.flip ? -.42 : .42) * t, .43 * t, s.z, (1.15 + .10 * Math.sin(time * 11 + s.x * 40) + .06 * Math.sin(time * 27)) * t, -1, .55 * a, 0]], 2); };
    side.slice().sort((a, b) => b.z - a.z).forEach(s => { if (s.z < 1.35) near.push(s); else thing(s); });
    if (chunks.length) W.marbles(chunks.filter(c => c.s > .03).map(c => [c.x, Math.min(c.y, .3), c.z, c.s * 1.05, 0, .8 * U.clamp((3.2 - c.t) * 2, 0, 1), 0, 0, 0, 0, 1]), true, 0);
    W.marbles(marbles.filter(m => m.how !== "fix" && m.y < .6).map(row), true);
    if (!gate.gone) W.wall(gate); const back = marbles.slice().sort((a, b) => b.z - a.z); W.marbles(back.filter(m => m.z > bz && bags.length).map(row));
    for (const b of bags) if (!b.gone && b.out < 1 && bz > 1.0) { const s = bagSize() * (1 + .10 * b.lift) * (1 - .25 * b.spill), y = -.16 * s + b.lift * .02; W.sprite(W.tex.bag, LANES[b.lane] + (b.spill ? 0 : 0), bz, s * 1.32, s * 1.32, { y, turn: b.spill * (LANES[b.lane] > 0 ? 1 : -1) * .9, tint: [1 + .12 * b.lift, 1 + .12 * b.lift, 1 + .12 * b.lift, b.fade * (1 - b.out)] }); }
    if (chunks.length) W.rocks(rocks());
    W.marbles(back.filter(m => !(m.z > bz && bags.length)).map(row));
    if (dust.length) W.puffs(dust.sort((a, b) => b.z - a.z).map(p => [p.x, p.y, p.z, p.s, -1, .42 * (1 - p.t / p.l) * Math.min(1, p.t * 12), p.k]), 0);
    near.sort((a, b) => b.z - a.z).forEach(thing);
    motes.forEach(m => { m.x += .02 * Math.sin(time * .5 + m.k * 9) * .016; }); W.puffs(motes.map(m => [m.x + .10 * Math.sin(time * .23 + m.k * 20), m.y + .08 * Math.sin(time * .31 + m.k * 33), m.z, m.s, -1, .10 + .07 * Math.sin(time * .7 + m.k * 50), 0]), 1);
    W.veil(); paint(g, V);
  }
  function paint(g, V) { // numbers on the pouches and on the finished groups
    if (bz > 1.05) for (const b of bags) { if (b.gone || b.spill || b.fade < .3) continue; const s = bagSize() * (1 + .10 * b.lift), p = W.px([LANES[b.lane], .245 * s + b.lift * .02, bz]), f = s * p.k; g.globalAlpha = U.clamp(b.fade * 2 - .6, 0, 1);
      if (team) { let n = 0; while (tri(n) < b.v) n++; const r = f * .048 * Math.min(1, 4.4 / n); g.fillStyle = MT.COLORS[(1 + idx) % 8]; g.strokeStyle = "#0a1b4766"; g.lineWidth = Math.max(.6, r * .18); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { g.beginPath(); g.arc(p.x + (j - i / 2) * r * 2.15, p.y - f * .02 + (i - n + 1) * r * 1.88 - r, r, 0, 7); g.fill(); g.stroke(); } MT.text(g, "+" + b.v, p.x, p.y + f * .115, f * .27, "#0a1b47"); }
      else MT.text(g, "+" + b.v, p.x, p.y + f * .01, f * .43, "#0a1b47"); g.globalAlpha = 1; }
    if (phase === "show") for (const q of notes) { const t = pt - q.t; if (t < 0) continue; const h = holeAt(q.h), p = W.px([h[0], h[1], h[2] - gate.r]), f = gate.cell * p.k * (team ? 1.5 : .74) * U.back(U.clamp(t / .28, 0, 1)); if (f < 1) continue; g.font = "800 " + f + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = f * .30; g.strokeStyle = "#0a1b47"; g.strokeText(q.s, p.x, p.y + f * .06); g.fillStyle = "#fff"; g.fillText(q.s, p.x, p.y + f * .06); }
  }

  /* ---- start ---- */
  makeGate(6.4); setBags(6.4 - bagGap()); marbles = gate.holes.filter(h => !h.isNew).map((h, i) => { const m = marble(U.rand(-.1, .1), gate.r, .9 - i * .1, h.ci, gate.r); m.g = h.g; return m; }); v = 2.6;
  for (let i = 0; i < 10; i++) side.push(place({ left: i % 2 === 0 }, 1.25 + i * .74));
  for (let i = 0; i < 9; i++) motes.push({ x: U.rand(-.8, .8), y: U.rand(.35, 1.3), z: U.rand(1.7, 4), s: U.rand(.006, .022), k: Math.random() });
  equation(false); host.pips(sizes.length, 0); host.toast(team ? "Pick the triangle that turns yours into a square." : "Tap the pouch that fills every empty hole.", false, 4600);

  const laneAt = x => { let b = 0, bd = 1e9; LANES.forEach((l, i) => { const d = Math.abs(W.px([l, 0, Math.max(bz, 1.6)]).x - x); if (d < bd) { bd = d; b = i; } }); return b; };
  return {
    update, draw,
    pointer(type, x, y) { if ((phase !== "run" && phase !== "come") || !W.view) return; if (type === "move" && aim < 0) return; const i = laneAt(x); if (type === "up") { if (aim >= 0) choose(i); aim = phase === "run" || phase === "come" ? -1 : aim; } else aim = i; },
    key(k) { if (phase !== "run") return; if (k === "ArrowLeft") aim = aim < 0 ? 0 : Math.max(0, aim - 1); else if (k === "ArrowRight") aim = aim < 0 ? 2 : Math.min(2, aim + 1); else if (aim < 0) aim = 1; else choose(aim); },
    late() { if (phase !== "run") return; phase = "late"; pt = 0; aim = -1; extra = Math.min(15, extra + 5); host.mistake(); host.sound("wrong"); host.oops("Time's up!", "How many marbles does the wall still need?", () => { host.toast(""); phase = "back"; pt = .5; }, true); },
    stop() { dead = true; if (gate) W.forget(gate); },
    get state() { return { phase, idx, need: gate.need, have: gate.have, picks: bags, squad: marbles.length, lanes: LANES.map(l => W.view ? W.px([l, 0, Math.max(bz, 1.6)]).x : 0), y: host.H * .7, gz: gate.z, bz, v }; }
  };
};
