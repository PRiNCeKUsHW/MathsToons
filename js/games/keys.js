/* Angle keys: the key with the same angle opens the lock. A round bronze door in an old vault.
   A key is two arms on a ring. How long the arms are does not matter, only how far they are turned apart. */
MT.games.keys = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, D = P.D, LIGHT = "120,226,255", GOLD = "255,206,110", RED = "255,88,104", sparks = new P.Sparks(), R = (a, b) => Math.round(U.rand(a, b));
  let step = -1, phase = "", pt = 0, time = 0, keys = [], lock = null, hold = null, busy = null, turn = 0, turnTo = 0, rolling = false, lit = [], help = false, dead = false, dark = null, size = "";

  /* ---- where things are: the door is one unit, everything else is measured by it ---- */
  function geo() {
    const W = host.W, H = host.H, wide = W > H * 1.05, side = wide && H < 561; let r, cx, cy, tw, tx, ty, torch;
    if (wide) {
      const top = side ? 10 : 126, low = side ? 92 : 156; r = Math.min((H - top - low) / 2, W * .19); cy = top + r; cx = side ? W * .385 : W * .355; const x0 = cx + r * 1.44; tw = Math.min(W - x0 - (side ? 6 : 26), r * 2.5, 620); tx = x0 + (W - x0) / 2 - (side ? 0 : 6); ty = side ? cy + r * .42 : cy + r * .34;
      torch = [[cx - r * (side ? 1.76 : 1.66), cy - r * (side ? .02 : .16), r * .46], side ? [x0 + 26, cy - r * .42, r * .40] : [tx, ty - tw * .175 - r * .42, r * .46]];
    } else { tw = Math.min(W - 14, 580); const th = tw * .3475; ty = H - 104 - th / 2; const y1 = ty - th / 2 - 4; r = Math.min(W * .445, (y1 - 120) / 2.12); cx = W / 2; tx = W / 2; cy = (120 + y1) / 2; torch = [[Math.max(26, cx - r * 1.32), cy - r * .84, r * .33], [Math.min(W - 26, cx + r * 1.32), cy - r * .84, r * .33]]; }
    const u = tw / 4.144; return { W, H, wide, side, r, cx, cy, tw, tx, ty, th: tw * .3475, dr: u * .575, dish: i => ({ x: tx + (i - 1) * 1.28 * u, y: ty }), torch, L: r * .57, w: r * .088 };
  }

  /* ---- the questions ---- */
  const plan = (() => { const a = R(46, 58), b = R(108, 122), c = R(64, 76), e = R(28, 38), names = U.shuffle([["A", "O", "B"], ["P", "Q", "R"], ["L", "M", "N"], ["X", "Y", "Z"]])[0]; return [
    { do: "fit", lock: 90, from: 0, keys: [[90, .86, .86, 0], [45, .86, .86, 0], [135, .86, .86, 0]], show: true, secs: 30 },
    { do: "fit", lock: a, from: 10 * R(1, 17), keys: [[a, .62, .70], [a + 32, .80, .74], [a - 28, .96, .94]], secs: 25 },
    { do: "fit", lock: b, from: 10 * R(1, 17), keys: [[b, .66, .72], [b + 32, .70, .64], [b - 32, .94, .88]], secs: 25 },
    { do: "fit", lock: c, from: 10 * R(1, 17), keys: [[c, .66, .62], [c + 17, .74, .68], [c - 17, .96, .96]], secs: 25 },
    { do: "order", keys: [[e, .98, .98], [e + R(24, 32), .80, .80], [e + R(58, 76), .62, .62]], secs: 30 },
    { do: "name", lock: 10 * R(5, 13), from: 10 * R(1, 17), names, secs: 25 }]; })();
  const now = () => plan[step] || {};

  /* ---- keys and the lock are painted once, then only moved ---- */
  const paint = (px, f) => { const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"); c.width = c.height = Math.ceil(px * 2 * d); const g = c.getContext("2d"); g.scale(d, d); g.translate(px, px); g.lineCap = "round"; g.lineJoin = "round"; f(g); c.half = px; return c; };
  const vee = (g, k, l1, l2) => { const a = P.at(0, 0, l1, k.from), b = P.at(0, 0, l2, k.from + k.deg); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(0, 0); g.lineTo(b.x, b.y); };
  function makeKey(k, G) {
    const w = G.w, l1 = k.l1 * G.L, l2 = k.l2 * G.L, px = Math.max(l1, l2) + w * 3; // round golden bars: light in the middle, so that they look right however they are turned
    k.pic = paint(px, g => {
      vee(g, k, l1, l2); for (const [s, c] of [[1.16, "#3d2206"], [1, "#8c5a14"], [.80, "#c4841f"], [.60, "#e8ab36"], [.36, "#ffd873"], [.14, "#fff5cc"]]) { g.lineWidth = w * s; g.strokeStyle = c; g.stroke(); }
      for (const [l, a] of [[l1, k.from], [l2, k.from + k.deg]]) { const u = P.at(0, 0, 1, a); for (const t of [.30, .345, .90]) { const x = u.x * l * t, y = u.y * l * t, s = w * .62; g.lineWidth = w * .16; g.strokeStyle = "#5f390b"; g.beginPath(); g.moveTo(x - u.y * s, y + u.x * s); g.lineTo(x + u.y * s, y - u.x * s); g.stroke(); g.lineWidth = w * .07; g.strokeStyle = "#ffe9a8"; g.stroke(); } }
      const f = g.createRadialGradient(-w * .35, -w * .4, w * .1, 0, 0, w * 1.15); f.addColorStop(0, "#fff3c0"); f.addColorStop(.45, "#e3a530"); f.addColorStop(1, "#6b420c"); g.fillStyle = "#3d2206"; g.beginPath(); g.arc(0, 0, w * 1.2, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(0, 0, w * 1.08, 0, 7); g.fill();
      const j = g.createRadialGradient(-w * .18, -w * .2, 0, 0, 0, w * .56); j.addColorStop(0, "#ffc2d6"); j.addColorStop(.35, "#e02a62"); j.addColorStop(1, "#5c0a26"); g.fillStyle = "#3d2206"; g.beginPath(); g.arc(0, 0, w * .62, 0, 7); g.fill(); g.fillStyle = j; g.beginPath(); g.arc(0, 0, w * .54, 0, 7); g.fill();
    });
    k.shade = paint(px + 26, g => { g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 9; g.shadowOffsetX = 4000; g.translate(-4000 / (g.getTransform ? g.getTransform().a : 1), 0); vee(g, k, l1, l2); g.lineWidth = w; g.stroke(); g.beginPath(); g.arc(0, 0, w * 1.1, 0, 7); g.fill(); });
    const a = P.at(0, 0, l1, k.from), b = P.at(0, 0, l2, k.from + k.deg), x = [0, a.x, b.x], y = [0, a.y, b.y], mx = (Math.max(...x) + Math.min(...x)) / 2, my = (Math.max(...y) + Math.min(...y)) / 2; k.mid = { x: mx, y: my }; k.reach = Math.max(...x.map((q, i) => Math.hypot(q - mx, y[i] - my))) + w * .9;
  }
  function makeLock(q, G) {
    const w = G.w * 1.42, l = q.do === "order" ? [G.L, 0] : [G.L, G.L], k = { from: q.from || 0, deg: q.lock || 0 }, way = g => { vee(g, k, l[0], l[1]); };
    return paint(G.L + w * 2.4, g => { const hole = (s, c) => { g.strokeStyle = c; g.fillStyle = c; way(g); g.lineWidth = w + s; g.stroke(); g.beginPath(); g.arc(0, 0, w * .92 + s / 2, 0, 7); g.fill(); };
      g.save(); g.translate(0, 1.6); hole(5, "rgba(255,214,150,.60)"); g.restore(); g.save(); g.translate(0, -1.4); hole(5, "rgba(18,7,2,.95)"); g.restore(); hole(1.5, "#0b2b3c"); hole(-1.5, "#2f9cc4"); hole(-w * .26, "#7fdcf5"); hole(-w * .56, "#dcfaff"); });
  }
  const lockMid = () => { const q = now(), G = geo(); if (q.do === "order") return { x: G.L * .5, y: -G.L * .30 }; const a = P.at(0, 0, G.L, q.from), b = P.at(0, 0, G.L, q.from + q.lock), x = [0, a.x, b.x], y = [0, a.y, b.y]; return { x: (Math.max(...x) + Math.min(...x)) / 2, y: (Math.max(...y) + Math.min(...y)) / 2 }; };
  const vertex = () => { const G = geo(), m = lockMid(); return { x: G.cx - m.x, y: G.cy - m.y }; };
  function build() { // paint again when the screen changes
    const G = geo(); size = G.W + "x" + G.H; keys.forEach(k => makeKey(k, G)); lock = now().do ? makeLock(now(), G) : null; keys.forEach(k => { if (k.at === "tray" || k.at === "back") { k.at = "tray"; Object.assign(k, rest(k)); } else if (k.at === "in") Object.assign(k, seat(k)); });
    const c = document.createElement("canvas"); c.width = Math.ceil(G.W / 4); c.height = Math.ceil(G.H / 4); const g = c.getContext("2d"); g.scale(.25, .25); g.fillStyle = "rgba(7,4,12,.88)"; g.fillRect(0, 0, G.W, G.H); g.globalCompositeOperation = "destination-out";
    for (const [x, y, s, a] of [...G.torch.map(t => [t[0], t[1] - t[2] * .8, G.r * 2.3, .92]), [G.cx, G.cy, G.r * 2.0, .52], [G.tx, G.ty, G.tw * .62, .5]]) { const f = g.createRadialGradient(x, y, 0, x, y, s); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, "rgba(0,0,0," + a * Math.pow(1 - i / 8, 1.7) + ")"); g.fillStyle = f; g.fillRect(0, 0, G.W, G.H); } dark = c;
  }
  const rest = k => { const G = geo(), d = G.dish(k.i), s = Math.min(1, G.dr * .97 / k.reach); return { x: d.x - k.mid.x * s, y: d.y - k.mid.y * s, rot: 0, s, up: 0 }; };
  const seat = k => { const v = vertex(), q = now(); return { x: v.x, y: v.y, rot: (((q.from || 0) - k.from + 540) % 360) - 180, s: 1, up: 0 }; };

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); pt = 0; hold = busy = null; host.pips(plan.length, step); help = !!q.show || !!again;
    if (q.keys && !(again && keys.length)) keys = U.shuffle(q.keys).map((k, i) => ({ i, deg: k[0], l1: k[1], l2: k[2], from: k[3] === undefined ? (360 + 15 * R(0, 23)) % 360 : k[3], at: "tray" }));
    else keys.forEach(k => { k.at = "tray"; k.out = false; }); if (!q.keys) keys = [];
    build(); keys.forEach(k => Object.assign(k, rest(k)));
    if (q.do === "fit") { phase = "pick"; host.eq("Which key fits?"); host.toast(step === 0 ? "Tap the key with the same angle as the lock." : step === 1 ? "Look at the angle, not at how long the arms are." : "Find the key with the same angle.", false, 0); host.clock.start(q.secs, late); }
    else if (q.do === "order") { phase = "pick"; host.eq("Smallest angle first"); host.toast("Tap the keys from the smallest angle to the largest.", false, 0); host.clock.start(q.secs, late); }
    else { phase = "ask"; host.eq(""); const [a, o, b] = q.names, name = (...n) => "{ang " + n.join("") + "}"; host.ask("Name this angle. Its corner, the vertex, goes in the middle.", U.shuffle([name(a, o, b), name(o, a, b), name(a, b, o)]), name(a, o, b), () => "The corner is at " + o + ". So " + o + " is the middle letter.", () => { host.toast("The vertex " + o + " is in the middle.", false, 0); done(); }, q.secs); }
  }
  function next() { step++; begin(); }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; hold = busy = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function done() { const G = geo(); phase = "yes"; pt = 0; rolling = false; lit.push(((6 - Math.round(turnTo / 60)) % 6 + 6) % 6); sparks.burst(G.cx, G.cy - G.r * .895, 18, LIGHT, 190); }
  function good(text) { const used = host.clock.stop(); host.sound("right"); host.say(used < .4 ? "fast" : "good"); host.toast(text, false, 0); done(); }
  function bad(text) { host.mistake(); host.sound("wrong"); host.say("oops"); host.toast(text, true, 0); }

  function send(k, to, secs, then) { busy = { k, a: { x: k.x, y: k.y, rot: k.rot, s: k.s, up: k.up }, b: to, t: 0, secs, then }; }
  function choose(k) {
    const q = now(); if (k.out || k.at === "in") return; host.sound("pick");
    if (q.do === "order") { const least = Math.min(...keys.filter(j => j.at !== "in").map(j => j.deg)); if (k.deg !== least) { k.shake = 1; k.at = "tray"; send(k, rest(k), .2, () => {}); bad("Oops! Another key has a smaller angle."); return; }
      k.at = "fly"; send(k, seat(k), .55, () => { k.at = "in"; host.sound("clack"); if (keys.every(j => j.at === "in")) good("One on top of the other, you can see which angle is larger."); }); return; }
    k.at = "fly"; phase = "fly"; send(k, seat(k), .60, () => { k.at = "in"; host.sound("clack"); pt = 0; if (k.deg === q.lock) { good(k.l1 < .8 ? "Both arms fit. Short arms, same angle!" : "Both arms fit. The angles are equal!"); } else { phase = "test"; bad(k.deg > q.lock ? "Oops! This key opens too wide." : "Oops! This key does not open wide enough."); } });
  }

  /* ---- drawing ---- */
  function drawKey(g, k, G) {
    const s = k.s, up = k.up || 0, x = k.x + (k.shake > 0 ? Math.sin(k.shake * 30) * 6 * k.shake : 0), sh = k.shade.half, h = k.pic.half; g.save(); g.globalAlpha = k.out ? .30 : 1; g.translate(x + (2 + up * 9) * s, k.y + (3 + up * 15) * s); g.rotate(-k.rot * D); g.scale(s, s); g.save(); g.globalAlpha *= k.at === "in" ? .35 : .8 - up * .3; g.drawImage(k.shade, -sh, -sh, sh * 2, sh * 2); g.restore(); g.restore();
    g.save(); g.globalAlpha = k.out ? .34 : 1; g.translate(x, k.y); g.rotate(-k.rot * D); g.scale(s * (1 + up * .06), s * (1 + up * .06)); g.drawImage(k.pic, -h, -h, h * 2, h * 2); g.restore();
  }
  function onDoor(g, G, f) { g.save(); g.translate(G.cx, G.cy); g.rotate((turn - turnTo) * D); g.translate(-G.cx, -G.cy); f(); g.restore(); }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); const G = geo(); if (size !== G.W + "x" + G.H) { hold = busy = null; keys.forEach(k => { if (k.at === "fly") k.at = "tray"; }); if (phase === "fly") phase = "pick"; build(); }
      keys.forEach(k => { if (k.shake > 0) k.shake = Math.max(0, k.shake - dt * 2.2); });
      if (hold) { const k = hold.k, f = 1 - Math.exp(-dt * 22); if (hold.far) { k.x += (hold.x - hold.dx * 1 - k.x) * f; k.y += (hold.y - hold.dy * 1 - k.y) * f; k.s += (1 - k.s) * f * .5; k.up += (1 - k.up) * f; } }
      if (busy) { const b = busy; b.t += dt / b.secs; const t = U.ease(Math.min(1, b.t)), m = Math.sin(Math.min(1, b.t) * Math.PI) * .9; for (const n of ["x", "y", "s"]) b.k[n] = U.lerp(b.a[n], b.b[n], t); b.k.rot = b.a.rot + ((((b.b.rot - b.a.rot) % 360) + 540) % 360 - 180) * t; b.k.up = U.lerp(b.a.up, 0, t) + (b.secs > .3 ? m : 0); if (b.t >= 1) { busy = null; b.k.up = 0; b.then(); } }
      if (phase === "test" && pt > 2.0) { const k = keys.find(j => j.at === "in"); k.at = "back"; k.out = true; phase = "pick"; send(k, rest(k), .5, () => { k.at = "tray"; }); }
      if (phase === "yes") { if (pt > 1.25 && !rolling) { rolling = true; if (step === plan.length - 1) { phase = "open"; pt = 0; host.sound("roll", 0); host.toast("The door is open!", false, 0); return; } turnTo += 60; host.sound("roll", 0); } if (pt > 1.25) { turn = U.lerp(turnTo - 60, turnTo, U.ease(U.clamp((pt - 1.25) / .85, 0, 1))); if (pt > 2.15) { turn = turnTo; next(); } } }
      if (phase === "open") { if (pt < 1.7 && Math.random() < dt * 14) sparks.burst(G.cx + U.rand(-.7, .7) * G.r, G.cy + U.rand(-.5, .7) * G.r, 3, GOLD, 120); if (pt > 3.0) { phase = "end"; if (!dead) host.win("Same turn, same angle"); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, r, cx, cy } = G, S = r * 7.4, roll = phase === "open" || phase === "end" ? U.ease(U.clamp((phase === "end" ? 9 : pt - .25) / 1.7, 0, 1)) : 0; g.clearRect(0, 0, W, H);
      for (let i = -2; i <= 2; i++) { const x = cx - S / 2 + i * S; if (x > W || x + S < 0) continue; g.save(); g.translate(x + S / 2, cy - S / 2); if (i % 2) g.scale(-1, 1); g.drawImage(pics.wall, -S / 2, 0, S + .6, S); g.restore(); }
      const f1 = MT.calm ? .5 : .5 + .3 * Math.sin(time * 9.1) * Math.sin(time * 3.7) + .2 * Math.sin(time * 15.3); g.save(); g.globalAlpha = (.94 + .06 * (1 - f1)) * (1 - .35 * roll); g.imageSmoothingEnabled = true; g.drawImage(dark, 0, 0, W, H); g.restore();
      if (roll > 0) { g.save(); g.beginPath(); g.arc(cx, cy, r * 1.055, 0, 7); g.clip(); g.drawImage(pics.room, cx - r * 1.1, cy - r * 1.1, r * 2.2, r * 2.2); const v = g.createRadialGradient(cx, cy, r * .6, cx, cy, r * 1.06); v.addColorStop(0, "rgba(20,8,0,0)"); v.addColorStop(1, "rgba(20,8,0,.75)"); g.fillStyle = v; g.fillRect(cx - r * 1.1, cy - r * 1.1, r * 2.2, r * 2.2); g.restore(); }
      G.torch.forEach(([x, y, s], i) => { g.drawImage(pics.torch, x - s, y - s, s * 2, s * 2); const n = MT.calm ? 3 : Math.floor(time * 22 + i * 9) % 24, fw = s * .78, fh = fw * 1.5; P.add(g, () => { P.glow(g, x, y - s * 1.0, r * (.95 + .10 * f1), "255,140,50", .42 + .10 * f1); g.drawImage(pics.flame, (n % 6) * 112 + .5, Math.floor(n / 6) * 168 + .5, 111, 167, x - fw / 2, y - s * .50 - fh, fw, fh); g.drawImage(pics.flame, ((n + 7) % 24 % 6) * 112 + .5, Math.floor((n + 7) % 24 / 6) * 168 + .5, 111, 167, x - fw * .36, y - s * .52 - fh * .76, fw * .72, fh * .76); }); });

      /* the door with its lock */
      const dx = roll * r * 2.55 * (G.wide ? -1 : 1), rx = cx + dx; g.save(); g.translate(rx + 5 + roll * 12, cy + 9 + roll * 6); g.globalAlpha = .55; g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, r * 1.01, 0, 7); g.fill(); g.restore();
      g.save(); g.translate(rx, cy); g.rotate((turn % 360) * D + dx / r); g.drawImage(pics.door, -r * 1.03, -r * 1.03, r * 2.06, r * 2.06);
      lit.forEach(j => { const p = P.at(0, 0, r * .895, 90 - j * 60), beat = .85 + .15 * Math.sin(time * 3 + j); g.fillStyle = "#c9f6ff"; g.beginPath(); g.arc(p.x, p.y, r * .040, 0, 7); g.fill(); P.add(g, () => { P.glow(g, p.x, p.y, r * .20 * beat, LIGHT, .95); }); }); g.restore();
      if (lock && phase !== "open" && phase !== "end") onDoor(g, G, () => {
        const v = vertex(), a = phase === "yes" ? U.clamp((1.75 - pt) / .4, 0, 1) : U.clamp(pt / .4 + (phase === "pick" || phase === "ask" ? 0 : 1), 0, 1), h = lock.half, beat = .82 + .18 * Math.sin(time * 2.3), mid = { x: G.cx, y: G.cy }; g.save(); g.globalAlpha = a; P.add(g, () => { P.glow(g, mid.x, mid.y, r * .95, LIGHT, .30 * beat * a); P.glow(g, v.x, v.y, r * .42, LIGHT, .42 * beat * a); }); g.globalAlpha = a; g.drawImage(lock, v.x - h, v.y - h, h * 2, h * 2); g.restore();
        keys.filter(k => k.at === "in").sort((m, n) => n.l1 - m.l1).forEach(k => { if (a > 0) { g.save(); g.globalAlpha = a; if (phase === "yes" && pt > 1.3 && pt < 1.75 || a === 1) drawKey(g, k, G); g.restore(); } });
        const inside = keys.filter(k => k.at === "in"); if (a === 1 && q.do === "fit") {
          if (phase === "test" && inside[0]) { const k = inside[0], e = Math.min(1, pt * 3), lo = Math.min(k.deg, q.lock), hi = Math.max(k.deg, q.lock); P.wedge(g, v.x, v.y, r * .22, q.from, q.from + q.lock, LIGHT, e, r * .020); P.wedge(g, v.x, v.y, r * .44, q.from + lo, q.from + hi, RED, e * (.75 + .25 * Math.sin(time * 9)), r * .024); }
          else if (phase === "yes") P.wedge(g, v.x, v.y, r * .27, q.from, q.from + q.lock * U.ease(Math.min(1, pt * 2.2)), GOLD, 1, r * .024);
          else if (help && phase === "pick" && !busy) P.wedge(g, v.x, v.y, r * .24, q.from, q.from + q.lock * U.ease(U.clamp((pt % 3.2) * 1.1, 0, 1)), LIGHT, .85, r * .018);
        }
        if (q.do === "order") inside.sort((m, n) => m.deg - n.deg).forEach((k, i) => { P.wedge(g, v.x, v.y, r * (.20 + i * .085), 0, k.deg, ["140,226,90", "255,206,90", "255,120,150"][i], a, r * .018); });
        if (q.do === "name") { P.wedge(g, v.x, v.y, r * .22, q.from, q.from + q.lock, phase === "yes" ? GOLD : LIGHT, .9 * a, r * .020); const z = Math.max(20, r * .15), A = P.at(v.x, v.y, G.L * .98, q.from), B = P.at(v.x, v.y, G.L * .98, q.from + q.lock), out = (p, d) => { const x = p.x - v.x, y = p.y - v.y; return x * Math.cos((q.from + q.lock / 2) * D) - y * Math.sin((q.from + q.lock / 2) * D); }, O = P.at(v.x, v.y, z * 1.25, q.from + q.lock / 2 + 180);
          const LA = P.at(A.x, A.y, z * .98, q.from - 62), LB = P.at(B.x, B.y, z * .98, q.from + q.lock + 62); g.globalAlpha = a; P.tag(g, q.names[0], LA.x, LA.y, z, "#fff", "rgba(24,10,2,.9)"); P.tag(g, q.names[1], O.x, O.y, z * 1.15, phase === "yes" ? "#ffdc82" : "#bff3ff", "rgba(24,10,2,.9)"); P.tag(g, q.names[2], LB.x, LB.y, z, "#fff", "rgba(24,10,2,.9)"); g.globalAlpha = 1; }
      });
      if (roll > 0) P.add(g, () => { P.glow(g, cx, cy, r * 2.2, "255,180,70", .34 * roll); });

      /* the tray */
      if (keys.length) { g.save(); const s = G.tw; g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.roundRect ? g.roundRect(G.tx - s * .474, G.ty - G.th * .43 + 8, s * .955, G.th * .90, 10) : g.rect(G.tx - s * .474, G.ty - G.th * .43 + 8, s * .955, G.th * .90); g.fill(); g.drawImage(pics.tray, G.tx - s / 2, G.ty - G.th / 2, s, G.th); g.restore(); }
      keys.filter(k => k.at === "tray" || k.at === "back").forEach(k => drawKey(g, k, G)); keys.filter(k => k.at === "fly" || k.at === "hold").forEach(k => drawKey(g, k, G));
      if (phase === "pick" && step === 0 && !busy && !hold && help) { const k = keys.find(j => j.deg === q.lock), t = (pt % 2.6) / 2.6, d = G.dish(k.i); if (!k.out) P.finger(g, d.x + G.dr * .35, d.y + G.dr * .35, t > .45 && t < .62, Math.min(1, t * 6, (1 - t) * 5) * .9); }
      sparks.draw(g); const v = g.createLinearGradient(0, H - 130, 0, H); v.addColorStop(0, "rgba(5,3,10,0)"); v.addColorStop(1, "rgba(5,3,10,.55)"); g.fillStyle = v; g.fillRect(0, H - 130, W, 130);
    },
    pointer(type, x, y) {
      if (type === "down") { if (phase !== "pick" || busy) return; const G = geo(), k = keys.find(j => { const d = G.dish(j.i); return j.at === "tray" && !j.out && Math.hypot(d.x - x, d.y - y) < G.dr * 1.12; }); if (k) { hold = { k, x, y, x0: x, y0: y, dx: x - k.x, dy: y - k.y, far: false }; host.sound("tap"); } }
      else if (type === "move" && hold) { hold.x = x; hold.y = y; if (!hold.far && Math.hypot(x - hold.x0, y - hold.y0) > 9) { hold.far = true; hold.k.at = "hold"; } }
      else if (type === "cancel" && hold) { const k = hold.k; hold = null; k.at = "tray"; send(k, rest(k), .25, () => {}); }
      else if (type === "up" && hold) { const k = hold.k, G = geo(), far = hold.far; hold = null; if (!far || Math.hypot(x - G.cx, y - G.cy) < G.r * 1.3) choose(k); else { k.at = "tray"; send(k, rest(k), .25, () => {}); } }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, moving: !!busy, lock: q.lock, deg: keys.map(k => k.deg), keys: keys.map(k => ({ ...G.dish(k.i), deg: k.deg, at: k.at, out: !!k.out, fits: k.reach * k.s <= G.dr * 1.02 })), door: { x: G.cx, y: G.cy, r: G.r }, right: q.names ? "{ang " + q.names.join("") + "}" : null, name: q.names && q.names.join("") }; }
  };
};
