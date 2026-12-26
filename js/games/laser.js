/* Laser web: join every light to every other light, one new light at a time. A city roof at night. */
MT.games.laser = function (host) {
  const U = MT.util, W = host.world, LAST = 6, Z = 1.84, SIZE = .085;
  let lights = [], beams = [], flares = [], phase = "", pt = 0, time = 0, flash = 0, dead = false;
  const total = n => n * (n - 1) / 2, sum = n => Array.from({ length: n - 1 }, (_, i) => i + 1).join(" + ");
  const sky = Array.from({ length: 14 }, () => ({ x: U.rand(-1, 1), y: U.rand(.1, 1.5), z: U.rand(2, 5), s: U.rand(.01, .035), k: Math.random(), c: Math.random() * 8 | 0 }));

  /* The lights stand in an upright ring over the wet floor. All sizes follow the screen, the numbers are track widths. */
  function geo() {
    const H = host.H, w = host.W, road = Math.min(w * .92, H * .64), k = road * MT.World.Z0 / Z, hor = H * .34, floor = hor + H * .46 * MT.World.Z0 / Z, top = H < 560 && w > H ? 22 : 136, r = SIZE * k, R = Math.min(w * .37, (floor - top - 2 * r) / 2);
    return { road, k, hor, R, cy: floor - r - R, eye: H * .46 / road };
  }
  function spot(i) { const G = geo(), n = lights.length, a = -Math.PI / 2 + (i - n + 1) * 2 * Math.PI / n, q = n === 1 ? 0 : G.R; return { x: Math.cos(a) * q / G.k, y: G.eye - (G.cy + Math.sin(a) * q - G.hor) / G.k }; }
  const light = (x, y) => ({ x, y, joined: false, on: 0, q: [U.rand(-1, 1), .3, .2, .6] });

  function arrive() { lights.push(light(0, 2.4)); lights.forEach(t => { t.joined = false; }); phase = "arrive"; pt = 0; host.pips(LAST, lights.length - 2); host.sound("whoosh"); }
  function ready() {
    const n = lights.length;
    if (n < 4) { phase = "link"; host.toast(n === 2 ? "Tap the other light to fire a laser." : "Join the new light to both old ones.", false, 0); return; }
    phase = "ask"; const last = n === LAST + 1, right = last ? total(n) : n - 1;
    host.ask(last ? "Light 7 comes on! How many lasers in the whole web now?" : "Light " + n + " comes on. How many new lasers does it need?",
      last ? [18, 21, 28] : U.shuffle([n - 2, n - 1, n]), right,
      v => last ? "Not " + v + ". There were 15, and light 7 joins 6 more lights." : v < right ? "Then " + (right - v) + " light is left out." : "Only " + right + " lights to join.",
      () => { phase = last ? "auto" : "link"; pt = 0; if (!last) host.toast("Yes! Now tap all " + right + " lights.", false, 0); }, last ? 25 : 15);
  }
  function fire(i) {
    const n = lights.length; if (lights[i].joined || i === n - 1) return;
    lights[i].joined = true; beams.push({ a: i, b: n - 1, c: n - 2, t: 0 }); host.sound("laser", beams.length); host.eq(beams.length + (beams.length === 1 ? " laser" : " lasers")); flares.push({ i, c: (n - 2) % 8, t: 0 });
    if (beams.length === total(n)) { phase = "done"; pt = 0; flash = 1; host.toast(""); host.eq(sum(n) + (n > 2 ? " = " + total(n) : " laser")); host.sound("right"); host.pips(LAST, n - 1); }
  }
  { const p = (lights.push(light(0, 0)), spot(0)); lights[0].x = p.x; lights[0].y = p.y; } arrive(); host.eq("");

  return {
    update(dt) {
      time += dt; pt += dt; flash = Math.max(0, flash - dt * 1.1); const k = 1 - Math.exp(-dt * 6);
      lights.forEach((t, i) => { const p = spot(i), n = lights.length - 1; t.x += (p.x - t.x) * k; t.y += (p.y - t.y) * k; const want = phase === "link" && !t.joined && i < n ? .55 + .45 * Math.sin(time * 5) : t.joined || i === n ? .8 : .3; t.on += (want + flash - t.on) * (1 - Math.exp(-dt * 12)); });
      beams.forEach(b => { b.t = Math.min(1, b.t + dt * 5); }); flares.forEach(f => { f.t += dt * 2.4; }); flares = flares.filter(f => f.t < 1);
      if (phase === "arrive" && pt > .9) ready();
      if (phase === "auto" && pt > .22) { pt = 0; const i = lights.findIndex((t, j) => !t.joined && j < lights.length - 1); if (i >= 0) fire(i); }
      if (phase === "done" && pt > 1.6) { if (lights.length > LAST) { phase = "end"; if (!dead) host.win(sum(7) + " = 21"); } else arrive(); }
    },
    draw(g) {
      const G = geo(), V = { W: host.W, H: host.H, road: G.road, hor: G.hor, y: host.H * .80, x: Math.sin(time * .22) * .03, time }, n = lights.length - 1; g.clearRect(0, 0, V.W, V.H); W.begin(V);
      W.ground({ map: [0, .2, 1 / 1.5, 0], track: [.33, .07, 0, 0], gate: null });
      const at = (t, up) => [t.x, t.y * up, Z], line = (b, up, w, a, core) => { const A = lights[b.b], B = lights[b.a], c = W.lin(MT.COLORS[b.c % 8]), q = { x: U.lerp(A.x, B.x, b.t), y: U.lerp(A.y, B.y, b.t) }; W.beam(at(A, up), at(q, up), w, [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, a], core); };
      // the wet floor mirrors everything, softly
      beams.forEach(b => line(b, -1, .075, .20 + .08 * flash, 6)); W.puffs(lights.map((t, i) => [t.x, -t.y, Z, SIZE * 3.4, i === n ? 1 : 0, .30 * (.4 + Math.min(.9, t.on)), 0]), 2);
      for (const s of [-1, 1]) { W.sprite(W.tex.side, s * .74, 2.7, .62, .62, { y: -.18, rect: [.002, .002, .998, .998] }); W.puffs([[s * .74, .395, 2.7, .30, s < 0 ? 3 : 5, .55 + .12 * Math.sin(time * 2 + s), 0]], 2); }
      beams.forEach(b => line(b, 1, .030 + .025 * flash, .75 + .35 * flash, 60));
      W.puffs(lights.map((t, i) => [t.x, t.y, Z, SIZE * (3.1 + 1.6 * flash), i === n ? 1 : 0, .34 + .70 * t.on, 0]), 2); flares.forEach(f => { const t = lights[f.i]; W.puffs([[t.x, t.y, Z, SIZE * (2 + 5 * f.t), f.c, 1.3 * (1 - f.t), 0]], 2); });
      W.marbles(lights.map((t, i) => { const a = time * .5 + i, l = Math.hypot(.3, 1) || 1, s = Math.sin(a / 2) / l; return [t.x, t.y, Z, SIZE * (1 + .10 * flash), i === n ? 1 : 0, 1, .16 + .46 * t.on, .3 * s, s, 0, Math.cos(a / 2)]; }));
      W.puffs(sky.map(m => [m.x + .1 * Math.sin(time * .15 + m.k * 20), m.y + .06 * Math.sin(time * .2 + m.k * 30), m.z, m.s, m.c, .07 + .05 * Math.sin(time * .6 + m.k * 40), 0]), 1); W.veil();
      if (phase === "link") lights.forEach((t, i) => { if (t.joined || i === n) return; const p = W.px(at(t, 1)), r = SIZE * p.k * (1.45 + .10 * Math.sin(time * 5)); g.globalAlpha = .85; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); g.globalAlpha = 1; });
    },
    pointer(type, x, y) {
      if (type !== "down" || phase !== "link") return; let best = -1, bd = Math.max(46, SIZE * geo().k * 1.9);
      lights.forEach((t, i) => { const p = W.px([t.x, t.y, Z]), q = Math.hypot(p.x - x, p.y - y); if (q < bd && i < lights.length - 1) { bd = q; best = i; } }); if (best >= 0) fire(best);
    },
    key(k) { if ((k === " " || k === "Enter") && phase === "link") { const i = lights.findIndex((t, j) => !t.joined && j < lights.length - 1); if (i >= 0) fire(i); } },
    late() {}, stop() { dead = true; },
    get state() { return { phase, towers: lights.map(t => { const p = W.view ? W.px([t.x, t.y, Z]) : { x: 0, y: 0 }; return { x: p.x, y: p.y, joined: t.joined }; }), beams: beams.length }; }
  };
};
