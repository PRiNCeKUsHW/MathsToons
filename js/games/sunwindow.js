/* Sun window: the right piece of glass fills the gap. Angles that share a corner add up: 90 degrees in a right angle, 180 on a line, 360 all the way round. */
MT.games.sunwindow = function (host) {
  const U = MT.util, P = MT.draw, D = P.D, pics = host.world.pics, GOLD = "255,214,110", RED = "255,86,96", WHITE = "255,248,232", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], deg = v => v + "°";
  const INK = { ruby: [214, 22, 46], amber: [250, 168, 26], cobalt: [28, 82, 222], sea: [16, 168, 172], leaf: [44, 160, 66], plum: [142, 54, 204], rose: [242, 82, 138], sky: [92, 180, 242] };
  let step = 0, phase = "", pt = 0, time = 0, tiles = [], hold = null, busy = null, copies = 0, copyAt = 0, size = "", hall = null, glass = null, over = null, light = null, power = 0, dead = false; const past = [];

  /* ---- the questions: what is in the window already, the gap, and three pieces to choose from ---- */
  const plan = (() => {
    const two = (v, ...near) => U.shuffle(near.filter((n, i) => n >= 15 && n <= 165 && n !== v && near.indexOf(n) === i)).slice(0, 2), flip = () => Math.random() < .5, q = (s, i) => Array.from({ length: s.length / 2 }, (_, k) => ({ size: s[k * 2], ink: s[k * 2 + 1], quiet: i }));
    const a = pick([100, 110, 120, 125, 130, 135, 140]), b = pick([25, 35, 40, 55, 65]), c = pick([[150, 60], [140, 75], [130, 85], [160, 65], [120, 95]]), n = pick([5, 6, 8, 9, 10]), h = pick([2, 4, 5]), d = pick([[120, 110], [90, 140], [100, 120], [130, 90], [95, 125]]), corner = pick([0, 90, 180, 270]), f1 = flip(), f2 = flip(), c3 = 360 - c[0] - c[1], left = 360 - d[0] - d[1];
    const lay = (from, list) => list.map(p => { const r = { ...p, from }; from += p.size; return r; }), part = 360 / n, shares = [30, 36, 40, 45, 60, 72, 90], at = shares.indexOf(part);
    return [
      { total: 180, bars: 1, gap: { from: f1 ? a : 0, size: 180 - a }, n: 1, ink: "amber", panes: lay(180, q([60, "cobalt", 60, "sea", 60, "cobalt"], true)).concat(lay(f1 ? 0 : 180 - a, q([a, "ruby"]))), wrong: two(180 - a, 190 - a, 170 - a, 200 - a), secs: 40, title: deg(a) + " + ? = 180°", say: "Tap the piece that fills the gap. The bar is a straight line: 180°.", yes: deg(a) + " + " + deg(180 - a) + " = 180°" },
      { total: 90, bars: 2, corner, gap: { from: corner + (f2 ? b : 0), size: 90 - b }, n: 1, ink: "leaf", panes: lay(corner + 90, q([45, "plum", 45, "rose", 45, "cobalt", 45, "sky", 45, "rose", 45, "plum"], true)).concat(lay(corner + (f2 ? 0 : 90 - b), q([b, "amber"]))), wrong: two(90 - b, 100 - b, 80 - b, 110 - b), secs: 35, title: "Fill the right angle", say: "The two bars make a right angle: 90°. Which piece fits?", yes: deg(b) + " + " + deg(90 - b) + " = 90°" },
      (f => ({ total: 360, gap: { from: f + c[0] + c[1], size: c3 }, n: 1, ink: "sea", panes: lay(f, q([c[0], "plum", c[1], "amber"])), wrong: two(c3, c3 + 10, c3 - 10, c3 - 20), secs: 40, title: "Fill the circle", say: "All the way round is 360°. Which piece is missing?", yes: deg(c[0]) + " + " + deg(c[1]) + " + " + deg(c3) + " = 360°" }))(15 * (Math.random() * 24 | 0)),
      { total: 360, gap: { from: 90, size: 360 }, n, inks: ["ruby", "amber", "cobalt", "sea", "plum"].slice(0, { 6: 3, 8: 4, 9: 3 }[n] || 5), ink: "ruby", panes: [], wrong: two(part, shares[at - 1] || 20, shares[at + 1] || 60, shares[at + 2] || 45), secs: 35, title: n + " equal pieces", say: n + " equal pieces fill the whole window. How big is one?", yes: n + " × " + deg(part) + " = 360°" },
      { total: 360, clock: h, gap: { from: 90 - 30 * h, size: 30 * h }, n: 1, ink: "rose", panes: lay(90, q(Array.from({ length: 12 - h }, (_, i) => [30, i % 2 ? "cobalt" : "sky"]).flat(), true)), wrong: two(30 * h, 30 * h - 30, 30 * h + (h === 5 ? -10 : 30), h === 2 ? 45 : 30 * h - 15), secs: 40, title: h + " o'clock", say: "This clock has 12 equal parts. Fill the gap between the hands.", yes: h + " × 30° = " + deg(30 * h) },
      (f => ({ total: 360, gap: { from: f + d[0] + d[1], size: left }, n: 2, inks: ["amber", "plum"], ink: "amber", panes: lay(f, q([d[0], "cobalt", d[1], "leaf"])), wrong: [left > 160 ? left / 2 + 20 : left, left / 2 + pick([10, -10])], secs: 45, title: "Two equal pieces", say: "Two equal pieces fill this gap. How big is one?", yes: "2 × " + deg(left / 2) + " = " + deg(left) }))(15 * (Math.random() * 24 | 0))
    ];
  })();
  const now = () => plan[step], right = q => q.gap.size / q.n;

  function geo() {
    const W = host.W, H = host.H, wide = W > H * 1.05, side = wide && H < 561; let ro, x, y, tw, tx, ty, low;
    if (wide) { const top = side ? 8 : 130, foot = side ? 88 : 150; ro = Math.min((H - top - foot) / 2, W * (side ? .172 : .195)); y = top + ro; x = side ? W * .435 : W * .36; const x0 = x + ro * 1.3; tw = Math.min(W - x0 - (side ? 10 : 34), ro * 2.7, 640); tx = x0 + (W - x0) / 2; ty = side ? y + ro * .36 : y + ro * .20; low = H; }
    else { tw = Math.min(W - 14, 600, H * .55); const th = tw * .3478; ty = H - 104 - th / 2; low = ty - th / 2 - 4; const room = low - 122; ro = Math.min(W * .455, room * (W > H * .6 ? .41 : .385)); x = W / 2; tx = W / 2; y = 122 + ro + Math.max(0, room - ro * 2 - ro * .62) * .3; }
    const u = tw / 4.144, R = ro / 1.24, floor = y + ro * 1.07, span = Math.max(24, Math.min(low - floor, R * 1.1)); return { W, H, wide, side, R, ro, x, y, tw, tx, ty, th: tw * .3478, u, floor, pool: { x: x - R * (wide ? .95 : .10), y: floor + span * .50, rx: R * 1.12, ry: Math.min(span * .43, R * .40) }, bay: W * 1.08 + ro, dish: i => ({ x: tx + (i - 1) * 1.28 * u, y: ty }) };
  }

  /* ---- glass: every pane is painted once with its grain and its lead ---- */
  const rgb = (c, k, a) => "rgba(" + c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join() + "," + (a === undefined ? 1 : a) + ")";
  const sheet = (half, f) => { const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"); c.width = c.height = Math.ceil(half * 2 * d); const g = c.getContext("2d"); g.scale(d, d); g.translate(half, half); g.lineCap = "round"; g.lineJoin = "round"; f(g); c.half = half; return c; };
  const fan = (g, r, from, deg_) => { g.beginPath(); if (deg_ < 359.9) g.moveTo(0, 0); g.arc(0, 0, r, -from * D, -(from + deg_) * D, true); g.closePath(); };
  function pane(g, R, from, deg_, ink, quiet) {
    const c = INK[ink], f = g.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, rgb(c, -.42)); f.addColorStop(.28, rgb(c, -.10)); f.addColorStop(.62, rgb(c, .16)); f.addColorStop(1, rgb(c, -.24)); g.save(); fan(g, R, from, deg_); g.fillStyle = f; g.fill(); g.clip();
    const n = Math.max(1, Math.round(deg_ / 30)), w = deg_ / n; g.lineWidth = R * .009;
    for (let i = 0; i < n; i++) { const m = from + (i + .5) * w, p = P.at(0, 0, R * .30, m), t = P.at(0, 0, R * .775, m), s = Math.min(.17, w * .0052) * R, k = P.at(0, 0, R * .54, m), ox = Math.sin(m * D) * s, oy = Math.cos(m * D) * s; g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(k.x + ox * 1.5, k.y + oy * 1.5, t.x, t.y); g.quadraticCurveTo(k.x - ox * 1.5, k.y - oy * 1.5, p.x, p.y); g.fillStyle = rgb(c, .46, .62); g.fill(); g.strokeStyle = "rgba(16,14,30,.50)"; g.stroke(); const o = P.at(0, 0, R * .885, m); g.beginPath(); g.arc(o.x, o.y, R * Math.min(.056, w * .0026), 0, 7); g.fillStyle = "rgba(255,236,170,.88)"; g.fill(); g.stroke(); }
    g.strokeStyle = "rgba(16,14,30,.55)"; for (const r of [.24, .80, .97]) { g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.stroke(); } if (quiet) { g.fillStyle = "rgba(14,16,44,.42)"; g.fillRect(-R, -R, R * 2, R * 2); } g.restore();
  }
  function grain(g, half, R) { // the grain of the glass, only where there is glass
    const c = document.createElement("canvas"); c.width = g.canvas.width; c.height = g.canvas.height; const q = c.getContext("2d"), d = c.width / (half * 2); if (!pics.glass) return; q.drawImage(pics.glass, 0, 0, c.width, c.height); q.globalCompositeOperation = "destination-in"; q.drawImage(g.canvas, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "multiply"; g.globalAlpha = .85; g.drawImage(c, 0, 0); g.globalCompositeOperation = "lighter"; g.globalAlpha = .13; g.drawImage(c, 0, 0); g.restore();
  }
  function lead(g, R, a) { const p = P.at(0, 0, R, a), w = R * .030; P.line(g, 0, 0, p.x, p.y, w, "#14141f"); g.save(); g.translate(-w * .14, -w * .16); P.line(g, 0, 0, p.x, p.y, w * .26, "rgba(150,156,182,.75)"); g.restore(); }
  function stain(q, R, all) { // the window as it is; all: with the gap filled
    const list = q.panes.slice(); if (all) for (let i = 0; i < q.n; i++) list.push({ from: q.gap.from + i * right(q), size: right(q), ink: (q.inks || [q.ink])[i % (q.inks || [1]).length] });
    return sheet(R * 1.02, g => { list.forEach(p => pane(g, R, p.from, p.size, p.ink, p.quiet && !all)); grain(g, R * 1.02, R); list.forEach(p => { lead(g, R, p.from); lead(g, R, p.from + p.size); }); if (list.length) { g.fillStyle = "#1a1a28"; g.beginPath(); g.arc(0, 0, R * .042, 0, 7); g.fill(); g.fillStyle = "rgba(170,176,200,.7)"; g.beginPath(); g.arc(-R * .010, -R * .012, R * .014, 0, 7); g.fill(); } });
  }
  const look = (k, i) => { const q = now(), j = (i || 0) % (q.inks || [q.ink]).length; return k.pics[j] || (k.pics[j] = k.paint((q.inks || [q.ink])[j])); };
  function piece(k, R) { // the pane points upwards on the tray; the other colours of equal pieces are painted when they are needed
    k.paint = ink => sheet(R * 1.04, g => { pane(g, R, 90 - k.deg / 2, k.deg, ink); grain(g, R * 1.04, R); fan(g, R * .985, 90 - k.deg / 2, k.deg); g.lineWidth = R * .026; g.strokeStyle = "#14141f"; g.stroke(); g.save(); g.translate(-R * .004, -R * .005); g.lineWidth = R * .007; g.strokeStyle = "rgba(160,166,192,.75)"; g.stroke(); g.restore(); });
    k.pics = []; look(k, 0); k.shade = sheet(R * 1.04 + 24, g => { const s = g.getTransform ? g.getTransform().a : 1; g.shadowColor = "rgba(0,0,0,.85)"; g.shadowBlur = 10; g.shadowOffsetX = 5000; g.translate(-5000 / s, 0); fan(g, R, 90 - k.deg / 2, k.deg); g.fill(); });
  }
  function ornaments(q, R) { // clock numbers with hands, or the marks of equal parts
    if (!q.clock && q.n < 3) return null; return sheet(R * 1.30, g => {
      if (q.clock) { for (let i = 1; i <= 12; i++) { const p = P.at(0, 0, R * 1.118, 90 - i * 30), r = R * .092, f = g.createRadialGradient(p.x - r * .3, p.y - r * .4, 0, p.x, p.y, r); f.addColorStop(0, "#8a6a3a"); f.addColorStop(1, "#2c1d0c"); g.fillStyle = "#120b04"; g.beginPath(); g.arc(p.x, p.y, r * 1.1, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); g.font = "800 " + R * .115 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe9b4"; g.fillText(i, p.x, p.y + R * .008); }
        for (const [a, l, w] of [[90, .80, .034], [90 - 30 * q.clock, .60, .046]]) { g.save(); g.rotate(-a * D); g.beginPath(); g.moveTo(-R * .12, -R * w * .6); g.lineTo(R * l * .72, -R * w); g.lineTo(R * l, 0); g.lineTo(R * l * .72, R * w); g.lineTo(-R * .12, R * w * .6); g.closePath(); const f = g.createLinearGradient(0, -R * w, 0, R * w); f.addColorStop(0, "#ffe7a4"); f.addColorStop(.5, "#d99a34"); f.addColorStop(1, "#6d420f"); g.fillStyle = f; g.fill(); g.lineWidth = R * .010; g.strokeStyle = "#1c1006"; g.stroke(); g.restore(); } g.fillStyle = "#1c1006"; g.beginPath(); g.arc(0, 0, R * .070, 0, 7); g.fill(); g.fillStyle = "#e9b048"; g.beginPath(); g.arc(0, 0, R * .052, 0, 7); g.fill(); }
      else for (let i = 0; i < q.n; i++) { const a = q.gap.from + i * 360 / q.n, t = P.at(0, 0, R * 1.005, a), l = P.at(0, 0, R * 1.075, a - 2.6), m = P.at(0, 0, R * 1.075, a + 2.6); g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(l.x, l.y); g.lineTo(m.x, m.y); g.closePath(); g.fillStyle = "#ffc94f"; g.fill(); g.lineWidth = R * .008; g.strokeStyle = "#3a2206"; g.stroke(); } });
  }

  /* ---- the hall and the light that falls through the window ---- */
  function build() {
    const G = geo(), q = now(), R = G.R; size = G.W + "x" + G.H; tiles.forEach(k => piece(k, R)); glass = stain(q, R, false); over = ornaments(q, R);
    const u = R * 2.34, d = Math.min(window.devicePixelRatio || 1, 2, 2048 / (u * 2)), c = document.createElement("canvas"); c.width = Math.ceil(u * 2 * d); c.height = Math.ceil(G.H * d); const g = c.getContext("2d"); g.scale(d, d);
    for (let i = 0; i < 2; i++) { g.save(); g.translate(i * u, 0); if (i) { g.translate(u, 0); g.scale(-1, 1); } for (let y = G.floor - u; y > -u; y -= u) g.drawImage(pics.wall, -.4, y, u + .8, u + .5); g.drawImage(pics.floor, -.4, G.floor, u + .8, Math.max(1, G.H - G.floor)); g.drawImage(pics.bar, 0, G.floor - R * .11, u + .5, R * .14); g.restore(); }
    let f = g.createLinearGradient(0, 0, 0, G.floor); f.addColorStop(0, "rgba(12,8,20,.72)"); f.addColorStop(.5, "rgba(14,9,18,.46)"); f.addColorStop(1, "rgba(12,8,18,.52)"); g.fillStyle = f; g.fillRect(0, 0, u * 2, G.floor); f = g.createLinearGradient(0, G.floor, 0, G.H); f.addColorStop(0, "rgba(8,6,16,.20)"); f.addColorStop(1, "rgba(8,6,16,.62)"); g.fillStyle = f; g.fillRect(0, G.floor, u * 2, G.H - G.floor); hall = { c, w: u * 2, h: G.H }; light = null;
    tiles.forEach(k => { if (k.at !== "in") { k.at = "tray"; Object.assign(k, rest(k)); } else Object.assign(k, seat(k, 0)); });
  }
  const tiny = (n, f) => { const c = document.createElement("canvas"); c.width = c.height = n; f(c.getContext("2d")); return c; };
  /* the colours of a window without any edges: made very small, then faded out to the sides */
  const haze = (src, sx, sy, sw) => { const dot = tiny(9, g => g.drawImage(src, sx, sy, sw, sw, 0, 0, 9, 9)); return tiny(40, g => { g.drawImage(dot, 0, 0, 40, 40); g.globalCompositeOperation = "destination-in"; const f = g.createRadialGradient(20, 20, 3, 20, 20, 20); f.addColorStop(0, "#000"); f.addColorStop(.45, "rgba(0,0,0,.62)"); f.addColorStop(.75, "rgba(0,0,0,.18)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, 40, 40); }); };
  function shine(G) { // a small picture of the window, drawn again and again on its way to the floor: soft shafts of coloured light
    const q = now(), R = G.R, k = tiles.find(j => j.at === "in"), big = tiny(112, a => { a.beginPath(); a.arc(56, 56, 55, 0, 7); a.clip(); a.fillStyle = "#fff3d8"; a.fillRect(0, 0, 112, 112); a.drawImage(glass, -1, -1, 114, 114); if (k) for (let i = 0; i < copies; i++) { a.save(); a.translate(56, 56); a.rotate(-seat(k, i).rot * D); a.drawImage(look(k, i), -57, -57, 114, 114); a.restore(); } if (q.bars) { a.fillStyle = "#15131c"; a.fillRect(0, 53, 112, 6); if (q.bars > 1) a.fillRect(53, 0, 6, 112); } }), m = tiny(56, a => a.drawImage(big, 0, 0, 56, 56));
    const S = R * 5, n = 256, z = n / S, o = { x: G.x - R * 2.5, y: G.y - R * 1.25 }, N = 26, put = (g, x, y, rx, ry) => g.drawImage(m, (x - rx - o.x) * z, (y - ry - o.y) * z, rx * 2 * z, ry * 2 * z);
    const c = tiny(n, g => { g.globalCompositeOperation = "lighter"; for (let i = 6; i < N; i++) { const t = i / N; g.globalAlpha = .056 * (1 - .45 * t); put(g, U.lerp(G.x, G.pool.x, t), U.lerp(G.y, G.pool.y, t), U.lerp(R * .98, G.pool.rx, t), U.lerp(R * .98, G.pool.ry, t)); } g.globalAlpha = .085; for (const dx of [-2.4, -.8, .8, 2.4]) for (const dy of [-1.3, 0, 1.3]) put(g, G.pool.x + dx / z, G.pool.y + dy / z, G.pool.rx, G.pool.ry); });
    light = { c, x: o.x, y: o.y, s: S, halo: haze(big, 0, 0, 112) };
  }

  /* ---- pieces ---- */
  const small = G => Math.min(G.u * .80, ...tiles.map(k => G.u * 1.06 / (2 * Math.sin(Math.min(180, k.deg) / 2 * D))));
  const rest = k => { const G = geo(), d = G.dish(k.i), r = small(G); return { x: d.x, y: d.y - G.u * .12 + r / 2, rot: 0, s: r / G.R, up: 0 }; };
  const seat = (k, i) => { const G = geo(), q = now(); return { x: G.x, y: G.y, rot: q.gap.from + (i + .5) * k.deg - 90, s: 1, up: 0 }; };
  function send(k, to, secs, then) { busy = { k, a: { x: k.x, y: k.y, rot: k.rot, s: k.s, up: k.up }, b: to, t: 0, secs, then }; }

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); hold = busy = null; copies = 0; host.pips(plan.length, step); if (!again || !tiles.length) tiles = U.shuffle([right(q), ...q.wrong]).map((v, i) => ({ i, deg: v, at: "tray" })); else tiles.forEach(k => { k.at = "tray"; k.out = false; });
    build(); tiles.forEach(k => Object.assign(k, rest(k))); pt = 0; if (again) ask(); else { phase = "pan"; power = .15; host.eq(""); host.toast(""); if (step) host.sound("whoosh", .5); }
  }
  function ask() { const q = now(); phase = "pick"; pt = 0; host.eq(q.title); host.toast(q.say, false, 0); host.clock.start(q.secs, late); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; hold = busy = null; copies = 0; light = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function choose(k) { if (k.out || k.at === "in") return; host.sound("pick"); k.at = "fly"; phase = "fly"; send(k, seat(k, 0), .62, () => { k.at = "in"; copies = 1; copyAt = 0; light = null; host.sound("clack"); pt = 0; phase = "fill"; }); }
  function judge(k) { // every piece is in: does it fit?
    const q = now(), sum = q.n * k.deg, d = sum - q.gap.size; pt = 0; if (!d) { const used = host.clock.stop(); phase = "yes"; host.sound("right"); host.say(used < .4 ? "fast" : "good"); host.toast(q.yes, false, 0); const c = stain(q, Math.min(130, geo().R), true); past[step] = { c, halo: haze(c, 0, 0, c.width) }; return; }
    phase = "test"; host.mistake(); host.sound("wrong"); host.say("oops"); host.toast(q.n > 1 ? "Oops! " + q.n + " pieces of " + deg(k.deg) + " make " + deg(sum) + (d > 0 ? ", too much." : ", not enough.") : d < 0 ? "Oops! There is still a gap of " + deg(-d) + "." : "Oops! This piece is " + deg(d) + " too wide.", true, 0);
  }

  /* ---- drawing ---- */
  function tile(g, k, i) { const h = look(k, 0).half, s = k.s * (1 + (k.up || 0) * .05), up = k.up || 0; if (k.at !== "in") { const z = k.shade.half; g.save(); g.globalAlpha = (k.out ? .16 : .60) - up * .2; g.translate(k.x + 3 + up * 10, k.y + 4 + up * 18); g.rotate(-k.rot * D); g.scale(k.s, k.s); g.drawImage(k.shade, -z, -z, z * 2, z * 2); g.restore(); } const p = i ? seat(k, i) : k; g.save(); g.globalAlpha = k.out ? .28 : 1; g.translate(p.x, p.y); g.rotate(-p.rot * D); g.scale(s, s); g.drawImage(look(k, i), -h, -h, h * 2, h * 2); g.restore(); }
  function ringOf(g, x, y, R) { g.drawImage(pics.rose, x - R * 1.28, y - R * 1.28, R * 2.56, R * 2.56); }
  function bars(g, q, x, y, R) { if (!q.bars) return; const w = R * .115, one = () => { g.fillStyle = "rgba(4,4,14,.45)"; g.fillRect(-R, -w * .30, R * 2, w * 1.0); g.drawImage(pics.bar, -R * 1.02, -w / 2, R * 2.04, w); }; g.save(); g.translate(x, y); if (q.bars > 1) { g.save(); g.rotate(Math.PI / 2); one(); g.restore(); } one(); g.restore(); }
  function back(g, G, dx) { const n = Math.ceil(G.W / hall.w) + 1, x0 = ((G.x - hall.w / 4 + dx) % hall.w + hall.w) % hall.w - hall.w; for (let i = 0; i <= n; i++) { const x = x0 + i * hall.w; if (x < G.W && x + hall.w > 0) g.drawImage(hall.c, x, 0, hall.w + .6, hall.h); } }
  function daylight(g, x, y, R) { g.save(); g.beginPath(); g.arc(x, y, R * 1.02, 0, 7); g.clip(); const s = R * 2.7, t = MT.calm ? 0 : Math.sin(time * .045) * R * .28; g.drawImage(pics.day, x - s / 2 + t, y - s / 2, s, s); g.restore(); }
  function sector(g, x, y, r, from, d, rgb_, a) { g.save(); g.translate(x, y); fan(g, r, from, d); g.fillStyle = "rgba(" + rgb_ + "," + a * (rgb_ === RED ? .50 : .10) + ")"; g.fill(); g.lineJoin = "round"; for (const [w, b] of [[9, .25], [3.5, 1]]) { g.lineWidth = w; g.strokeStyle = "rgba(" + rgb_ + "," + a * b + ")"; g.stroke(); } g.restore(); }
  const mote = Array.from({ length: 26 }, () => ({ t: Math.random(), a: U.rand(-.8, .8), v: U.rand(.012, .035), p: U.rand(0, 6), r: U.rand(1.6, 3.6) }));

  function grand(g, G) { // the end: the whole hall with all its windows
    const { W, H } = G, top = G.side ? 8 : 74, foot = G.side ? 62 : 112; let best = null; for (const n of [2, 3, 6]) { const m = 6 / n, r = Math.min(W / n / 2.86, (H - top - foot) / m / 2.72); if (!best || r > best.r) best = { n, m, r }; } const { n, m, r } = best, cw = Math.min(W / n, r * 3.3), ch = Math.min((H - top - foot) / m, r * 3), x0 = W / 2 - cw * (n - 1) / 2, y0 = top + (H - top - foot - ch * m) / 2 + ch / 2;
    back(g, G, 0); for (let i = 0; i < 6; i++) { const x = x0 + (i % n) * cw, y = y0 + Math.floor(i / n) * ch, on = U.clamp((pt - .5 - i * .16) * 2.6, 0, 1), c = past[i], h = r * 1.02, o = plan[i]; if (!c) continue; if (on > 0) P.add(g, () => P.glow(g, x, y, r * 2.4, WHITE, .24 * on)); g.drawImage(c.c, x - h, y - h, h * 2, h * 2); bars(g, o, x, y, r); if (on < 1) { g.fillStyle = "rgba(6,8,26," + .72 * (1 - on) + ")"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } ringOf(g, x, y, r); if (on > 0) P.add(g, () => { g.globalAlpha = .85 * on; const b = r * 1.9; g.drawImage(c.halo, x - b, y - b, b * 2, b * 2); }); }
  }

  begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); const G = geo(), q = now(); if (size !== G.W + "x" + G.H) { hold = busy = null; if (phase === "fly") phase = "pick"; tiles.forEach(k => { if (k.at === "fly" || k.at === "hold") k.at = "tray"; }); build(); }
      if (phase !== "end" && phase !== "grand") power += ((phase === "yes" ? 1 : phase === "pan" ? .25 : .50) - power) * (1 - Math.exp(-dt * 2.6)); for (const m of mote) { m.t += dt * m.v; if (m.t > 1) { m.t = 0; m.a = U.rand(-.8, .8); } }
      if (hold && hold.far) { const k = hold.k, f = 1 - Math.exp(-dt * 22); k.x += (hold.x - k.x) * f; k.y += (hold.y + G.R * k.s * .5 - k.y) * f; k.s += (Math.max(k.s0 * 1.35, .62) - k.s) * f * .5; k.up += (1 - k.up) * f; }
      if (busy) { const b = busy; b.t += dt / b.secs; const t = U.ease(Math.min(1, b.t)); for (const n of ["x", "y", "s"]) b.k[n] = U.lerp(b.a[n], b.b[n], t); b.k.rot = b.a.rot + ((((b.b.rot - b.a.rot) % 360) + 540) % 360 - 180) * t; b.k.up = U.lerp(b.a.up, 0, t) + (b.secs > .3 ? Math.sin(Math.min(1, b.t) * Math.PI) * .9 : 0); if (b.t >= 1) { busy = null; b.k.up = 0; b.then(); } }
      if (phase === "pan" && pt > (step ? 1.15 : .5)) ask();
      if (phase === "fill") { const k = tiles.find(j => j.at === "in"); copyAt += dt; if (copyAt > .13) { copyAt = 0; if (copies < q.n && copies * k.deg <= q.gap.size) { copies++; light = null; host.sound("tick"); } else judge(k); } }
      if (phase === "test" && pt > 2.5) { const k = tiles.find(j => j.at === "in"); k.at = "back"; k.out = true; copies = 0; light = null; phase = "pick"; send(k, rest(k), .5, () => { k.at = "tray"; }); }
      if (phase === "yes") { if (!q.lit && pt > .1) { q.lit = true; const a = q.gap.from + q.gap.size / 2; for (let i = 0; i < 5; i++) { const p = P.at(G.x, G.y, G.R * U.rand(.4, .95), a + U.rand(-.5, .5) * Math.min(q.gap.size, 300)); sparks.burst(p.x, p.y, 6, GOLD, 160); } } if (pt > 3.0) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "grand"; pt = 0; host.eq(""); host.toast("The hall is full of light!", false, 0); host.sound("fill"); } } }
      if (phase === "grand" && pt > 3.9) { phase = "end"; if (!dead) host.win("180° + 180° = 360°"); }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, R } = G; g.clearRect(0, 0, W, H); if (phase === "end" || phase === "grand" && pt > .3) { grand(g, G); if (phase === "grand" && pt < .7) { g.fillStyle = "rgba(4,5,16," + (1 - (pt - .3) / .4) + ")"; g.fillRect(0, 0, W, H); } sparks.draw(g); return; }
      if (!light) shine(G); const dx = phase === "pan" && step ? (1 - U.ease(U.clamp(pt / 1.1, 0, 1))) * G.bay : 0, x = G.x + dx, y = G.y, k = tiles.find(j => j.at === "in"); back(g, G, dx - step * G.bay);
      if (dx > 0 && past[step - 1]) { const x1 = x - G.bay, h = R * 1.02; g.drawImage(past[step - 1].c, x1 - h, y - h, h * 2, h * 2); bars(g, plan[step - 1], x1, y, R); ringOf(g, x1, y, R); }
      P.add(g, () => { P.glow(g, x, y, R * 2.9, "255,226,186", .16 + .34 * power); g.globalAlpha = Math.min(1, 1.15 * power); const b = R * 1.9; g.drawImage(light.halo, x - b, y - b, b * 2, b * 2); g.globalAlpha = 1; }); daylight(g, x, y, R); const h = glass.half; g.drawImage(glass, x - h, y - h, h * 2, h * 2);
      if (phase !== "pan" && !k && q.gap.size < 359) sector(g, x, y, R * .985, q.gap.from, q.gap.size, GOLD, .50 + .22 * Math.sin(time * 4));
      if (k) for (let i = 0; i < copies; i++) tile(g, k, i); bars(g, q, x, y, R);
      if (phase === "test") { const e = Math.min(1, pt * 3) * (.72 + .28 * Math.sin(time * 9)), sum = copies * k.deg, off = sum - q.gap.size, lo = Math.min(sum, q.gap.size), w = Math.min(Math.abs(off), 359); sector(g, x, y, R * .985, q.gap.from + lo, w, RED, e); if (q.n === 1) { const p = P.at(x, y, R * (w < 25 ? .80 : .62), q.gap.from + lo + w / 2); P.tag(g, deg(w), p.x, p.y, Math.max(19, R * .13), "#fff", "rgba(120,6,24,.95)"); } }
      if (q.bars > 1 && phase !== "pan") P.corner(g, x, y, R * .19, q.corner, GOLD, .95, Math.max(2.4, R * .016)); ringOf(g, x, y, R); if (over) g.drawImage(over, x - over.half, y - over.half, over.half * 2, over.half * 2);

      const beat = MT.calm ? 1 : .95 + .05 * Math.sin(time * .9); P.add(g, () => { g.globalAlpha = Math.min(1, power * beat); g.drawImage(light.c, light.x + dx, light.y, light.s, light.s); g.globalAlpha = .16 * power; const b = R * 1.5; g.drawImage(light.halo, x - b, y - b, b * 2, b * 2); g.globalAlpha = 1; if (!dx) for (const m of mote) { const mx = U.lerp(G.x + m.a * R, G.pool.x + m.a * G.pool.rx, m.t) + Math.sin(time * .5 + m.p) * 7, my = U.lerp(G.y + Math.sin(m.p) * R * .7, G.pool.y, m.t); P.glow(g, mx, my, m.r * 1.8, WHITE, power * .75 * Math.sin(m.t * Math.PI) * (.6 + .4 * Math.sin(time * 1.7 + m.p))); } });

      const z = Math.max(17, R * .135), a = phase === "pan" ? U.clamp((pt - (step ? .8 : .2)) * 3, 0, 1) : 1; if (a > 0) { g.save(); g.globalAlpha = a; for (const p of q.panes) if (!p.quiet) { const m = P.at(x, y, R * (p.size < 40 ? .70 : .56), p.from + p.size / 2); P.tag(g, deg(p.size), m.x, m.y, z, "#fff", "rgba(8,8,30,.85)"); }
        if (phase === "yes" && q.n * right(q) === q.gap.size) for (let i = 0; i < q.n; i++) { const m = P.at(x, y, R * (right(q) < 40 ? .72 : .56), q.gap.from + (i + .5) * right(q)); P.tag(g, deg(right(q)), m.x, m.y, z * (q.n > 6 ? .72 : 1), "#fff3c4", "rgba(8,8,30,.85)"); } else if (!k) { const m = q.gap.size > 359 ? { x, y } : P.at(x, y, R * .60, q.gap.from + q.gap.size / 2); P.tag(g, "?", m.x, m.y, z * 1.7, "#ffd35e", "rgba(20,24,60,.85)"); } g.restore(); }

      /* the tray with the three pieces */
      const s = G.tw; g.fillStyle = "rgba(0,0,0,.42)"; g.beginPath(); g.roundRect ? g.roundRect(G.tx - s * .474, G.ty - G.th * .43 + 9, s * .952, G.th * .90, 10) : g.rect(G.tx - s * .474, G.ty - G.th * .43 + 9, s * .952, G.th * .90); g.fill(); g.drawImage(pics.tray, G.tx - s / 2, G.ty - G.th / 2, s, G.th);
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 " + G.u * .29 + "px " + MT.FONT; if (phase !== "pan" || pt > (step ? .5 : 0)) { for (const t of tiles) { const d = G.dish(t.i); g.fillStyle = t.out ? "rgba(26,36,84,.35)" : "#1a2454"; g.fillText(deg(t.deg), d.x + G.u * .02, d.y + G.u * .43); } tiles.filter(t => t.at === "tray" || t.at === "back").forEach(t => tile(g, t, 0)); tiles.filter(t => t.at === "fly" || t.at === "hold").forEach(t => tile(g, t, 0)); }
      sparks.draw(g); const v = g.createLinearGradient(0, H - 120, 0, H); v.addColorStop(0, "rgba(4,5,16,0)"); v.addColorStop(1, "rgba(4,5,16,.5)"); g.fillStyle = v; g.fillRect(0, H - 120, W, 120); if (phase === "grand") { g.fillStyle = "rgba(4,5,16," + Math.min(1, pt / .3) + ")"; g.fillRect(0, 0, W, H); }
    },
    pointer(type, px, py) {
      if (type === "down") { if (phase !== "pick" || busy) return; const G = geo(), k = tiles.find(j => { const d = G.dish(j.i); return j.at === "tray" && !j.out && Math.abs(d.x - px) < G.u * .63 && Math.abs(d.y - py) < G.u * .68; }); if (k) { hold = { k, x: px, y: py, x0: px, y0: py, far: false }; k.s0 = k.s; host.sound("tap"); } }
      else if (type === "move" && hold) { hold.x = px; hold.y = py; if (!hold.far && Math.hypot(px - hold.x0, py - hold.y0) > 9) { hold.far = true; hold.k.at = "hold"; } }
      else if ((type === "up" || type === "cancel") && hold) { const k = hold.k, G = geo(), go = type === "up" && (!hold.far || Math.hypot(px - G.x, py - G.y) < G.R * 1.35); hold = null; if (go) choose(k); else { k.at = "tray"; send(k, rest(k), .25, () => {}); } }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: "fit", moving: !!busy || phase === "fill", n: q.n, gap: q.gap, panes: q.panes.map(p => ({ from: p.from, size: p.size, quiet: !!p.quiet })), total: q.total, clock: q.clock || 0, right: right(q), window: { x: G.x, y: G.y, r: G.R, out: G.ro }, floor: G.floor, tray: { x: G.tx, y: G.ty, w: G.tw, h: G.th }, tiles: tiles.map(k => ({ ...G.dish(k.i), deg: k.deg, at: k.at, out: !!k.out })) }; }
  };
};
