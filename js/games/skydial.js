/* Sky dial: read an angle on a half circle with two rows of numbers. The telescope points to a light in the sky; the right angle shows which planet it is. */
MT.games.skydial = function (host) {
  const U = MT.util, P = MT.draw, D = P.D, pics = host.world.pics, GOLD = "255,206,96", LEAF = "150,232,96", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0];
  const NAMES = ["Venus", "Mars", "Jupiter", "Neptune", "Saturn"], LOOK = ["venus", "mars", "jupiter", "neptune", "saturn"];
  const PIC = { w: 1600, h: 1000, shore: 672, peaks: 552 }, ROW = { in: .765, out: .895 }, LENS = .86; // the evening picture, and where things are on the dial (1 = its edge)
  let step = -1, phase = "", pt = 0, time = 0, tel = 90, telFrom = 90, telTo = 90, arm = 0, armFrom = 0, armTo = 0, guide = -1, grab = false, touched = false, dead = false, dial = null, stars = null;
  const found = [];

  /* five planets, each in its own part of the sky. dir is counted from the right, to is what the child has to read */
  const plan = (() => {
    const tens = [30, 40, 50, 60, 70, 110, 120, 130, 140, 150], lists = [[40, 50, 60, 70], tens, tens, [25, 35, 55, 65, 115, 125, 145, 155], [35, 45, 65, 75, 105, 115, 135]];
    const line = (base, choose) => { // one planet after the other, each with room around it; nothing when the sky is too full
      const q = []; for (let i = 0; i < 5; i++) { const c = lists[i].map(v => ({ do: i === 4 ? "turn" : "read", base: base[i], dir: base[i] ? 180 - v : v, to: v, planet: i, secs: i === 4 ? 40 : 30 })).filter(n => q.every(o => Math.abs(o.dir - n.dir) >= 17) && !(i === 2 && q[1].to === n.to)); if (!c.length) return null; q.push(choose(c, i)); }
      const pairs = []; for (const m of q) for (const n of q) { const w = n.dir - m.dir; if (w >= 35 && w <= 110 && w !== 90) pairs.push({ do: "between", base: m.dir, dir: n.dir, to: w, a: m.planet, b: n.planet, secs: 40 }); } if (!pairs.length) return null; q.push(pick(pairs)); return q; };
    for (let n = 0; n < 200; n++) { const q = line([0, 0, 180, pick([0, 180]), pick([0, 180])], pick); if (q) return q; }
    const sure = [60, 130, 150, 155, 75]; return line([0, 0, 180, 0, 180], (c, i) => c.find(n => n.to === sure[i]));
  })();
  const now = () => plan[step] || {}, deg = v => v + "°", RED = "#ff5a4c";

  function geo() {
    const W = host.W, H = host.H, A = P.area(host, true), side = A.side, wide = W > H * 1.05, R = Math.min(W * .5 - (wide ? 40 : 5), A.h * (side ? .86 : wide ? .74 : .56)) / 1.07, spare = A.h - R * 1.75, x = W / 2, y = A.y + R * 1.06 + (side ? 2 : 6 + Math.max(0, spare) * .22);
    const foot = U.clamp(A.y + A.h - 34, y + R * .575, y + R * 1.14), k = Math.max(W / PIC.w * 1.02, y / (PIC.shore - 120) , (H - y) / 560), shore = y + (PIC.shore - PIC.peaks) * k; return { W, H, side, wide, R, x, y, foot, k, shore };
  }
  const spot = (G, i) => { const p = P.at(G.x, G.y, G.R * .475, plan[i].dir); return { x: p.x, y: p.y + (MT.calm ? 0 : Math.sin(time * .7 + i * 1.7) * 1.2) }; };

  /* ---- the steps ---- */
  function begin() {
    const q = now(); pt = 0; guide = -1; grab = false; touched = false; phase = "move"; host.pips(plan.length, step); telFrom = tel; telTo = q.do === "turn" ? tel : q.dir; armFrom = arm; armTo = q.base; host.eq(""); if (step) host.sound("whoosh", .5);
  }
  function ask() {
    const q = now(); pt = 0;
    if (q.do === "turn") { phase = "turn"; host.eq(NAMES[q.planet] + " is at " + deg(q.to)); host.task("Turn the telescope to " + deg(q.to) + ". Count from the arm.", "Look", check, () => done(), q.secs); return; }
    phase = "ask"; let o;
    if (q.do === "between") { const lo = Math.min(q.base, q.dir), hi = Math.max(q.base, q.dir); o = [hi, 180 - lo, q.to + 10, q.to - 10].filter((v, i, l) => v !== q.to && v > 0 && v <= 180 && l.indexOf(v) === i).slice(0, 2); host.eq(NAMES[q.a] + " to " + NAMES[q.b]); }
    else { o = step === 0 ? U.shuffle([10, -10, 20, -20]).slice(0, 2).map(v => q.to + v) : [180 - q.to, q.to + pick([10, -10])]; host.eq("Find the angle"); if (step === 1) guide = 0; }
    host.ask(["Count from 0 up to the red line. How many degrees?", "Two rows now! Use the row that has 0 at the arm.", "The arm lies on the left now. How many degrees?", "The red line is between two numbers. How many degrees?", "", "No line is at 0 now. How wide is the angle between them?"][step],
      [q.to, ...o].sort((a, b) => a - b).map(deg), deg(q.to), v => wrong(parseInt(v, 10)), () => done(), q.secs);
  }
  function wrong(v) {
    const q = now(); if (q.do === "between") return v === Math.max(q.base, q.dir) || v === 180 - Math.min(q.base, q.dir) ? "That is counted from 0. Subtract the two numbers." : "Subtract the smaller number from the bigger one.";
    guide = 0; if (v === 180 - q.to) return "That is the other row. Start at the 0 where the arm is."; return "Not quite. Count up along the row, then look through the lens.";
  }
  const read = () => now().base ? 180 - tel : tel;
  function check() {
    const q = now(), a = Math.round(read()), d = a - q.to; if (Math.abs(d) <= 3) { telTo = tel = q.dir; return ""; } guide = -1;
    if (Math.abs(180 - a - q.to) <= 4) return "That is " + deg(q.to) + " on the other row. Start at the 0 where the arm is."; return "Only stars at " + deg(a) + ". Turn it " + (d > 0 ? "back." : "further.");
  }
  function done() {
    const q = now(); phase = "yes"; pt = 0; guide = -1; tel = telTo = q.dir;
    if (q.do === "between") { const lo = Math.min(q.base, q.dir), hi = Math.max(q.base, q.dir); host.toast(deg(hi) + " − " + deg(lo) + " = " + deg(q.to), false, 0); return; }
    host.sound("fill"); host.toast(deg(q.to) + ". There is " + NAMES[q.planet] + "!", false, 0); found.push(q.planet);
  }

  /* ---- drawing ---- */
  function engraved(G) { // the stone dial with its marks and numbers, painted once per size
    const dpr = Math.min(window.devicePixelRatio || 1, 3), s = Math.min(dpr * 1.5, 2200 / (G.R * 2.2)), one = step < 1, key = [G.R | 0, s.toFixed(2), one].join(); if (dial && dial.key === key) return dial;
    const c = document.createElement("canvas"), w = 2.2 * G.R, h = w / 1.8; c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext("2d"); g.scale(c.width / w, c.height / h); g.imageSmoothingQuality = "high"; g.drawImage(pics.ring, 0, 0, w, h);
    const R = G.R, x = 1.1 * R, y = h / 2 + .44 * R, cut = (r0, r1, a, wd, col) => { const p = P.at(x, y, R * r0, a), q = P.at(x, y, R * r1, a); P.line(g, p.x + wd * .5, p.y + wd * .6, q.x + wd * .5, q.y + wd * .6, wd, "rgba(255,250,238,.55)"); P.line(g, p.x, p.y, q.x, q.y, wd, col); };
    for (let a = 0; a <= 180; a++) { const ten = a % 10 === 0, five = a % 5 === 0; if (!five && R * s < 260) continue; cut(.995 - (ten ? .056 : five ? .040 : .022), .995, a, R * (ten ? .0088 : five ? .0064 : .0032), ten ? "#2b2320" : "rgba(43,35,32,.86)"); if (five) cut(.657, .657 + (ten ? .040 : .024), a, R * (ten ? .0075 : .005), "rgba(43,35,32,.86)"); }
    g.strokeStyle = "rgba(60,46,40,.35)"; g.lineWidth = R * .004; g.beginPath(); g.arc(x, y, R * .829, Math.PI, 0); g.stroke(); g.textAlign = "center"; g.textBaseline = "middle";
    for (let a = 0; a <= 180; a += 10) for (const [r, v, col, size, dim] of [[ROW.out, 180 - a, "#16318c", .074, one], [ROW.in, a, "#a5200c", .070, false]]) { const p = P.at(x, y, R * r, a); g.save(); g.translate(p.x, p.y); g.rotate((90 - a) * D); g.globalAlpha = dim ? .13 : 1; g.font = "800 " + (R * size) + "px " + MT.FONT; g.fillStyle = "rgba(255,250,238,.7)"; g.fillText(v, R * .003, R * .009); g.fillStyle = col; g.fillText(v, 0, R * .005); g.restore(); }
    return dial = { key, c, w, h };
  }
  function evening(g, G) {
    const { W, H, k, shore } = G, x = -(PIC.w * k - W) * .16, y = shore - PIC.shore * k; g.drawImage(pics.dusk, x, y, PIC.w * k, PIC.h * k); const end = y + PIC.h * k; if (end < H) { g.fillStyle = "#0b0a1c"; g.fillRect(0, end - 1, W, H - end + 1); }
    const key = W + "x" + H; if (!stars || stars.key !== key) { const d = Math.min(window.devicePixelRatio || 1, 2), h = G.y, c = document.createElement("canvas"); c.width = Math.ceil(W * d); c.height = Math.ceil(h * d); const q = c.getContext("2d"); q.scale(d, d); let z = 91; const r = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < Math.min(260, W * h / 2000); i++) { const px = r() * W, py = r() * h, b = Math.pow(r(), 5), a = (.10 + .7 * b) * Math.pow(1 - py / h, 1.1); if (a < .04) continue; q.globalAlpha = a; q.fillStyle = "#fff"; q.beginPath(); q.arc(px, py, .4 + b * .8, 0, 7); q.fill(); } stars = { key, c, h }; } g.drawImage(stars.c, 0, 0, W, stars.h);
  }
  function terrace(g, G) { // a parapet with a pillar on it; the pillar is as long as there is room for
    const { W, H, R, x, y, foot } = G, u = Math.max(R * .95, 165), im = pics.wall, px = im.width / 2, sx = px * .1, sw = px * 1.2, tw = u * 1.2, n = Math.ceil((W / 2 + tw / 2) / tw), th = Math.min(im.height, (H - foot) / u * px);
    if (th > 1) { for (let i = -n; i <= n; i++) { const left = x + (i - .5) * tw; if (left > W || left + tw < 0) continue; g.save(); g.translate(left, foot); if (i & 1) { g.translate(tw, 0); g.scale(-1, 1); } g.drawImage(im, sx, 0, sw, th, -.4, 0, tw + .8, th / px * u); g.restore(); } const f = g.createLinearGradient(0, foot, 0, H); f.addColorStop(0, "rgba(16,10,34,.18)"); f.addColorStop(1, "rgba(10,7,26,.78)"); g.fillStyle = f; g.fillRect(0, foot, W, H - foot); }
    const p = pics.post, q = p.height / 1.08, top = v => (-.08 - v) * q, w = p.width / q * R, all = foot - (y + R * .12), a = .21, b = .245, mid = Math.max(0, all / R - a - b), part = (v0, len, at) => g.drawImage(p, 0, top(v0), p.width, len * q, x - w / 2, at, w, len * R + .7); g.fillStyle = "rgba(20,8,30,.45)"; g.beginPath(); g.ellipse(x + R * .06, foot + R * .02, R * .36, R * .035, 0, 0, 7); g.fill(); part(-.12, a, y + R * .12); if (mid > .002) part(-.33, Math.min(mid, .565), y + R * (.12 + a)); part(-.895, b, foot - R * b);
  }
  function pointer(g, G, a) { // the brass arm
    const { x, y, R } = G; g.save(); g.translate(x, y); g.rotate(-a * D); if (a > 90) g.scale(1, -1); const w = R * .021, l = R * .655, f = g.createLinearGradient(0, -w, 0, w); f.addColorStop(0, "#fff0b8"); f.addColorStop(.4, "#e8ab3e"); f.addColorStop(1, "#7a4310"); g.fillStyle = "rgba(20,8,30,.35)"; g.fillRect(0, -w * .5, l * .94, w * 2.1); g.fillStyle = f; g.strokeStyle = "rgba(52,24,6,.8)"; g.lineWidth = Math.max(1, R * .005); g.beginPath(); g.moveTo(0, -w); g.lineTo(l * .88, -w * .72); g.lineTo(l * .88, -w * 2); g.lineTo(l, 0); g.lineTo(l * .88, w * 2); g.lineTo(l * .88, w * .72); g.lineTo(0, w); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function redLine(g, G, a, from) { // bright on the sky; on the stone it only tints, so the numbers under it stay readable
    const { x, y, R } = G, w = Math.max(2, R * .012), s = P.at(x, y, R * from, a), m = P.at(x, y, R * .645, a), e = P.at(x, y, R * .998, a); g.lineCap = "butt"; if (from < .64) P.line(g, s.x, s.y, m.x, m.y, w, RED); g.save(); g.globalCompositeOperation = "multiply"; P.line(g, m.x, m.y, e.x, e.y, w * 1.15, "#ff6a58"); g.restore();
  }
  function lens(g, G, a) {
    const { x, y, R } = G, d = engraved(G), p = P.at(x, y, R * LENS, a), r = Math.max(36, R * .235), z = 1.5; g.save(); g.fillStyle = "rgba(14,6,26,.38)"; g.beginPath(); g.arc(p.x + r * .06, p.y + r * .12, r * 1.08, 0, 7); g.fill(); g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.save(); g.clip(); g.fillStyle = "#33253a"; g.fillRect(p.x - r, p.y - r, r * 2, r * 2); g.translate(p.x, p.y); g.scale(z, z); g.translate(-p.x, -p.y); g.drawImage(d.c, x - d.w / 2, y - d.h / 2 - R * .44, d.w, d.h); redLine(g, { x, y, R }, a, .645); g.restore();
    const f = g.createRadialGradient(p.x - r * .35, p.y - r * .5, r * .1, p.x, p.y, r); f.addColorStop(0, "rgba(255,255,255,.30)"); f.addColorStop(.45, "rgba(255,255,255,.03)"); f.addColorStop(.86, "rgba(30,14,40,.0)"); f.addColorStop(1, "rgba(30,14,40,.42)"); g.fillStyle = f; g.fill(); const w = Math.max(3.5, R * .024), b = g.createLinearGradient(p.x - r, p.y - r, p.x + r, p.y + r); b.addColorStop(0, "#fff3c4"); b.addColorStop(.35, "#dfa13a"); b.addColorStop(.7, "#8c5216"); b.addColorStop(1, "#e9b557"); g.strokeStyle = "rgba(38,16,6,.85)"; g.lineWidth = w + 2; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); g.strokeStyle = b; g.lineWidth = w; g.stroke(); g.restore();
  }
  function planet(g, i, px, py, size, a) { const im = pics[LOOK[i]], h = size, w = h * im.width / im.height; g.globalAlpha = a; g.drawImage(im, px - w / 2, py - h / 2, w, h); g.globalAlpha = 1; }
  function view(g, G, i, t) { // what the telescope sees: grows out of the light in the sky and goes back to it
    const o = U.back(U.clamp((t - .15) / .5, 0, 1)) * (1 - U.ease(U.clamp((t - 2.45) / .4, 0, 1))); if (o <= .01) return; const { x, y, R } = G, s = spot(G, i), r = Math.max(74, R * .47) * o, k = Math.min(1, o), cx = U.lerp(s.x, x, k), cy = U.lerp(s.y, y - R * .53, k);
    g.save(); g.fillStyle = "rgba(6,3,16,.5)"; g.beginPath(); g.arc(cx + r * .03, cy + r * .06, r * 1.07, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.save(); g.clip(); const f = g.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, "#101a3c"); f.addColorStop(1, "#03040d"); g.fillStyle = f; g.fillRect(cx - r, cy - r, r * 2, r * 2); let z = 13 + i; const n = () => (z = (z * 16807) % 2147483647) / 2147483647; g.fillStyle = "#fff"; for (let q = 0; q < 40; q++) { g.globalAlpha = .15 + .7 * n(); g.fillRect(cx + (n() * 2 - 1) * r, cy + (n() * 2 - 1) * r, 1.4, 1.4); } g.globalAlpha = 1;
    planet(g, i, cx + (MT.calm ? 0 : Math.sin(time * .8) * r * .015), cy - r * .12, r * (i === 4 ? 1.18 : 1.04), 1); P.tag(g, NAMES[i], cx, cy + r * .70, Math.max(16, r * .21), "#ffe9ae"); g.restore(); const b = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); b.addColorStop(0, "#fff3c4"); b.addColorStop(.35, "#dfa13a"); b.addColorStop(.7, "#8c5216"); b.addColorStop(1, "#e9b557"); g.strokeStyle = "rgba(38,16,6,.9)"; g.lineWidth = r * .085 + 2; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.strokeStyle = b; g.lineWidth = r * .085; g.stroke(); g.restore();
  }

  step = 0; begin();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); if (guide >= 0) guide += dt; const q = now();
      if (phase === "move") { const k = U.ease(U.clamp(pt / 1.15, 0, 1)); tel = U.lerp(telFrom, telTo, k); arm = U.lerp(armFrom, armTo, k); if (pt > (step ? 1.2 : .7)) { tel = telTo; arm = armTo; ask(); } }
      else if (phase === "yes") { const p = geo(), s = q.do === "between" ? P.at(p.x, p.y, p.R * .4, (q.base + q.dir) / 2) : { x: p.x, y: p.y - p.R * .53 }; if (!q.lit && pt > .4) { q.lit = true; sparks.burst(s.x, s.y, 26, GOLD, 210); } if (pt > (q.do === "between" ? 2.8 : 3)) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(deg(Math.max(q.base, q.dir)) + " − " + deg(Math.min(q.base, q.dir)) + " = " + deg(q.to)); } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, R, x, y } = G; g.clearRect(0, 0, W, H); evening(g, G); terrace(g, G); const d = engraved(G); g.drawImage(d.c, x - d.w / 2, y - d.h / 2 - R * .44, d.w, d.h);
      const both = q.do === "between", lo = Math.min(arm, tel), hi = Math.max(arm, tel), ok = phase === "yes" || phase === "end";
      if (phase !== "move") P.wedge(g, x, y, R * .375, lo, hi, ok ? LEAF : GOLD, 1, Math.max(3, R * .017));
      pointer(g, G, arm); if (both || phase !== "move") redLine(g, G, arm, both ? .36 : .66);
      if (q.do !== "turn" || phase !== "move") redLine(g, G, tel, .30);

      const s = R * .62, im = pics.scope, w = s, h = s * im.height / im.width; g.save(); g.translate(x, y); g.rotate(-tel * D); if (tel > 90) g.scale(1, -1); g.drawImage(im, -.385 * s, -h / 2 - .010 * s, w, h); g.restore();

      if (guide >= 0 && !both) { const r = q.base ? ROW.out : ROW.in, k = U.ease(U.clamp(guide / 1.3, 0, 1)), a = U.lerp(q.base, tel, k), z = 1 - U.clamp((guide - 3.4) / .8, 0, 1); if (z > 0) { const f = Math.min(q.base, a), t = Math.max(q.base, a); g.save(); g.globalCompositeOperation = "multiply"; g.strokeStyle = "rgba(255,196,60," + .85 * z + ")"; g.lineWidth = R * .115; g.beginPath(); g.arc(x, y, R * r, -f * D, -t * D, true); g.stroke(); g.restore(); const o = P.at(x, y, R * r, q.base), b = .5 + .5 * Math.sin(time * 7); g.strokeStyle = "rgba(255,120,40," + z * (.6 + .4 * b) + ")"; g.lineWidth = Math.max(2, R * .013); g.beginPath(); g.arc(o.x, o.y, R * (.062 + .008 * b), 0, 7); g.stroke(); } }

      for (const i of found) { const p = spot(G, i), t = i === q.planet && phase === "yes" ? U.clamp((pt - 2.5) / .35, 0, 1) : 1; const mine = !both || i === q.a || i === q.b; if (t > 0) { P.add(g, () => P.glow(g, p.x, p.y, R * .13, "255,240,210", (mine ? .30 : .05) * t)); planet(g, i, p.x, p.y, R * (i === 4 ? .17 : .125), mine ? t : .22); }
        if (both && mine && phase !== "move") { const n = P.at(x, y, R * .475, plan[i].dir + (i === q.b ? 1 : -1) * (plan[i].dir > 60 && plan[i].dir < 120 ? 21 : 15)), z = Math.max(12.5, R * .058); P.tag(g, NAMES[i], n.x, n.y, z, "#fff"); } }
      if (q.do === "read" && !found.includes(q.planet) || phase === "yes" && q.do !== "between" && pt < 2.5) { const p = spot(G, q.planet), b = .8 + .2 * Math.sin(time * 5.3), t = phase === "move" ? U.clamp(pt * 1.5, 0, 1) : 1; P.add(g, () => { P.glow(g, p.x, p.y, R * .16 * b, "255,236,200", .75 * t); P.glow(g, p.x, p.y, R * .05, "255,255,255", t); }); const l = R * .075 * b * t; P.line(g, p.x - l, p.y, p.x + l, p.y, 1.4, "rgba(255,248,230,.75)"); P.line(g, p.x, p.y - l, p.x, p.y + l, 1.4, "rgba(255,248,230,.75)"); }

      if (phase === "ask" || phase === "turn" || both && ok) { lens(g, G, tel); if (both) lens(g, G, arm); }
      if (phase === "turn") { const p = P.at(x, y, R * .475, tel), b = 1 + .07 * Math.sin(time * 4.5), z = Math.max(14, R * .062) * b; P.add(g, () => P.glow(g, p.x, p.y, z * 3, GOLD, .7)); g.fillStyle = "#ffb81c"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, z, 0, 7); g.fill(); g.stroke(); if (!touched) { const c = (pt % 2.8) / 2.8, f = P.at(x, y, R * .475, tel + (tel > 90 ? -40 : 40) * U.ease(U.clamp((c - .2) / .5, 0, 1))); P.finger(g, f.x + 4, f.y + 6, c > .14 && c < .78, Math.min(1, c * 8, (1 - c) * 6) * .95); } }
      if (ok && hi - lo > 30) { const m = P.at(x, y, R * (both ? .52 : .24), (lo + hi) / 2); if (both) P.tag(g, deg(q.to), m.x, m.y, Math.max(22, R * .13), "#d9ffb8"); }
      if (phase === "yes" && !both) view(g, G, q.planet, pt); sparks.draw(g);
    },
    pointer(type, px, py) {
      if (phase !== "turn") { grab = false; return; } if (type === "up") { if (grab) { const n = Math.round(tel / 5) * 5; if (Math.abs(n - tel) < 1.7) tel = n; } grab = false; return; } if (type === "cancel") { grab = false; return; }
      const { x, y, R } = geo(); if (type === "down") { if (py > y + R * .30) return; grab = true; host.sound("tap"); } if (!grab || Math.hypot(px - x, py - y) < R * .09) return; touched = true; let a = P.angle(x, y, px, py); if (a > 180) a = a > 270 ? 0 : 180; if (Math.floor(a / 10) !== Math.floor(tel / 10)) host.sound("tick"); tel = telTo = a;
    },
    key(c) { if (phase !== "turn" || !/^Arrow/.test(c)) return; touched = true; tel = telTo = U.clamp(Math.round(tel) + (c === "ArrowLeft" ? 1 : c === "ArrowRight" ? -1 : c === "ArrowUp" ? 5 : -5), 0, 180); },
    late() {}, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, base: q.base, dir: q.dir, to: q.to, tel, arm, right: deg(q.to), x: G.x, y: G.y, R: G.R, foot: G.foot, dirs: plan.slice(0, 5).map(p => p.dir), moving: phase === "move" || phase === "yes" || phase === "end" }; }
  };
};
