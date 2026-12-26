/* Snowflake maker: every line grows a bump and becomes 4 lines. 3, 12, 48, 192. */
MT.games.snowflake = function (host) {
  const U = MT.util, S = host.world, bits = new MT.Bits(), snow = [], glints = Array.from({ length: 7 }, () => ({ k: Math.random(), n: Math.random(), r: U.rand(.6, 1.2) }));
  let edges = [], round = 0, phase = "grow", pt = 0, time = 0, spin = 0, holding = false, dead = false;
  const P = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; return { x: Math.cos(a), y: Math.sin(a) }; });
  edges = P.map((p, i) => ({ a: p, b: P[(i + 1) % 3], t: 0, on: false }));
  for (let i = 0; i < 90; i++) { const z = 1.2 + 5 * Math.pow(Math.random(), 1.4); snow.push({ x: U.rand(-.55, .55) * z * 1.6, y: U.rand(0, 1.9), z, s: U.rand(.006, .014) * (z < 1.9 ? .8 : 1.2), v: U.rand(.10, .22), k: Math.random() }); }
  const flake = f => [f.x, f.y, f.z, f.s, 6, .55, 0];
  const view = () => ({ x: host.W / 2, y: host.H * .47, k: Math.min(host.W * .42, host.H * .29) });
  const lines = () => edges.reduce((s, e) => s + (e.on ? 4 : 1), 0);
  function pts(e, h) { const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, p1 = { x: e.a.x + dx / 3, y: e.a.y + dy / 3 }, p2 = { x: e.a.x + dx * 2 / 3, y: e.a.y + dy * 2 / 3 };
    return [e.a, p1, { x: e.a.x + dx / 2 + dy * .2887 * h, y: e.a.y + dy / 2 - dx * .2887 * h }, p2, e.b]; }
  function grow(e) {
    if (e.on) return; e.on = true; host.sound("ice", edges.indexOf(e)); host.eq(lines() + " lines");
    const v = view(), q = pts(e, 1)[2]; if (round < 2) bits.burst(v.x + q.x * v.k, v.y + q.y * v.k, 7, ["#fff", "#8fe3f5"], 190, 4);
  }
  function hit(x, y) {
    if (phase !== "grow") return; const v = view(), X = (x - v.x) / v.k, Y = (y - v.y) / v.k; let best = null, bd = 30 / v.k;
    for (const e of edges) { if (e.on) continue; const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, t = U.clamp(((X - e.a.x) * dx + (Y - e.a.y) * dy) / (dx * dx + dy * dy), 0, 1), q = Math.hypot(X - e.a.x - t * dx, Y - e.a.y - t * dy); if (q < bd) { bd = q; best = e; } }
    if (best) { grow(best); if (round === 2) edges.forEach(e => { if (!e.on && Math.hypot((e.a.x + e.b.x) / 2 - X, (e.a.y + e.b.y) / 2 - Y) < 34 / v.k) grow(e); }); }
  }
  const TIP = ["Tap each pink line.", "Slide over the pink lines.", "Slide all around the edge."];
  function begin() { phase = "grow"; pt = 0; host.pips(3, round); host.eq(edges.length + " lines"); host.toast(TIP[round], false, 0); }
  begin();
  return {
    update(dt) {
      time += dt; pt += dt; bits.update(dt); snow.forEach(f => { f.y -= f.v * dt; f.x += Math.sin(time * .8 + f.k * 30) * .05 * dt; if (f.y < 0) f.y += 1.9; });
      edges.forEach(e => { if (e.on) e.t = Math.min(1, e.t + dt * 3.2); });
      if (phase === "grow") {
        const left = edges.filter(e => !e.on);
        if (round === 2 && left.length && left.length < 16 && pt > .05) { pt = 0; grow(left[0]); } // help with the last tiny ones
        if (edges.every(e => e.t >= 1)) {
          const was = edges.length; edges = [].concat.apply([], edges.map(e => { const p = pts(e, 1); return [0, 1, 2, 3].map(i => ({ a: p[i], b: p[i + 1], t: 0, on: false })); }));
          host.eq(was + " × 4 = " + edges.length); host.toast(""); host.sound("right"); round++; host.pips(3, round); phase = "count"; pt = 0;
        }
      } else if (phase === "count" && pt > 1.5) {
        if (round === 3) { phase = "end"; if (!dead) host.win("3, 12, 48, 192"); return; }
        phase = "ask"; const n = edges.length, right = n * 4;
        host.ask("Now every line grows a bump. How many lines will there be?", round === 1 ? [24, 36, 48] : [96, 144, 192], right,
          () => "Look at one line: it turns into 4. So " + n + " lines, 4 times.", begin, round === 1 ? 20 : 30);
      }
      if (phase === "count" || phase === "end") spin += dt * .5; else spin *= Math.exp(-dt * 6);
    },
    draw(g) {
      const w = host.W, H = host.H, v = view(), road = Math.min(w * .92, H * .64); g.clearRect(0, 0, w, H);
      S.begin({ W: w, H, road, hor: H * .34, y: H * .80, x: Math.sin(time * .2) * .04, time }); S.ground({ map: [0, .1, 1 / 1.5, 0], track: [.33, .07, 0, 0], gate: null });
      S.puffs([[0, .02, 1.9, .75, 3, .30, 0]], 2); S.puffs(snow.filter(f => f.z > 1.9).map(flake), 1); S.veil();
      // the crystal: the night behind it, seen upside down through the ice, with a bright edge on every side
      const lw = [.075, .052, .036, .024][round], tilt = Math.sin(spin) * .5, path = new Path2D(), dirs = [];
      edges.forEach((e, i) => { const p = e.on ? pts(e, U.back(e.t)) : [e.a, e.b]; p.forEach((q, j) => { if (i + j === 0) path.moveTo(q.x, q.y); else path.lineTo(q.x, q.y); if (j) dirs.push([p[j - 1], q]); }); }); path.closePath();
      g.save(); g.translate(v.x, v.y + Math.sin(time * .9) * 4); g.rotate(tilt); g.scale(v.k, v.k); g.lineJoin = g.lineCap = "round";
      for (const [k, al] of [[.34, .05], [.22, .07], [.12, .10]]) { g.strokeStyle = "rgba(150,205,255," + al + ")"; g.lineWidth = k; g.stroke(path); }
      g.save(); g.clip(path); if (S.pics && S.pics.back) { g.save(); g.rotate(Math.PI - tilt); g.globalAlpha = .95; g.drawImage(S.pics.back, 620, 60, 800, 388, -2.1, -1.05, 4.2, 2.1); g.restore(); }
      const f = g.createLinearGradient(-.9, -1, .8, 1); f.addColorStop(0, "rgba(240,250,255,.72)"); f.addColorStop(.42, "rgba(170,215,250,.36)"); f.addColorStop(.6, "rgba(225,243,255,.60)"); f.addColorStop(1, "rgba(120,175,235,.42)"); g.fillStyle = f; g.fill(path);
      g.lineWidth = .010; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.strokeStyle = i % 2 ? "rgba(255,255,255,.34)" : "rgba(20,60,130,.20)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 1.3, Math.sin(a) * 1.3); g.stroke(); }
      const L = Math.cos(tilt) * -.55 + Math.sin(tilt) * -.83, M = Math.sin(tilt) * .55 + Math.cos(tilt) * -.83; g.lineCap = "butt"; g.lineWidth = lw * 2;
      for (const [p, q] of dirs) { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, k = (dy * L - dx * M) / l; g.strokeStyle = k > 0 ? "rgba(255,255,255," + (.22 + .70 * k).toFixed(2) + ")" : "rgba(18,58,130," + (.16 - .46 * k).toFixed(2) + ")"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
      g.restore(); g.lineCap = "round"; g.lineWidth = lw * .28; g.strokeStyle = "rgba(255,255,255,.95)"; g.stroke(path);
      if (phase === "grow") { const beat = .5 + .5 * Math.sin(time * 5); for (const [k, c] of [[3.2, "rgba(255,70,140," + (.16 + .14 * beat).toFixed(2) + ")"], [1.5, "#ff3f8b"], [.5, "#ffd9e8"]]) { g.strokeStyle = c; g.lineWidth = lw * .62 * k; g.beginPath(); edges.forEach(e => { if (!e.on) { g.moveTo(e.a.x, e.a.y); g.lineTo(e.b.x, e.b.y); } }); g.stroke(); } if (round < 2) for (const e of edges) if (!e.on) for (const q of [e.a, e.b]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(q.x, q.y, lw * .62, 0, 7); g.fill(); } }
      glints.forEach((s, i) => { const t = (time * .55 + s.k) % 1, e = edges[(s.n * edges.length) | 0], q = e && (e.on ? pts(e, 1)[2] : e.a); if (!q || t > .5) return; const r = .13 * Math.sin(t * 2 * Math.PI) * s.r; g.fillStyle = "#fff"; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 - tilt, k = j % 2 ? r * .13 : r; g[j ? "lineTo" : "moveTo"](q.x + Math.cos(a) * k, q.y + Math.sin(a) * k); } g.fill(); });
      g.restore(); bits.draw(g); g.fillStyle = "#fff"; for (const s of snow) if (s.z <= 1.9) { const p = S.px([s.x, s.y, s.z]); g.globalAlpha = .55; g.beginPath(); g.arc(p.x, p.y, s.s * p.k, 0, 7); g.fill(); } g.globalAlpha = 1;
    },
    pointer(type, x, y) { if (type === "down") holding = true; if (type === "up") { holding = false; return; } if (holding) hit(x, y); },
    key(k) { if ((k === " " || k === "Enter") && phase === "grow") { const e = edges.find(q => !q.on); if (e) grow(e); } },
    late() {}, stop() { dead = true; },
    get state() { const v = view(); return { phase, round, lines: lines(), left: edges.filter(e => !e.on).map(e => ({ x: v.x + (e.a.x + e.b.x) / 2 * v.k, y: v.y + (e.a.y + e.b.y) / 2 * v.k })) }; }
  };
};
