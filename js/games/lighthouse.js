/* Lighthouse: turn the light to an angle in degrees. Balloons are lost in the dark, and the angle says where they are. */
MT.games.lighthouse = function (host) {
  const U = MT.util, P = MT.draw, D = P.D, pics = host.world.pics, GOLD = "255,210,104", BEAM = "255,238,190", RED = "255,104,116", sparks = new P.Sparks();
  const PIC = { w: 1600, h: 1000, sky: 722, moon: 453 }; // the picture of the sea: where its skyline and its moon are
  let step = -1, phase = "", pt = 0, time = 0, aim = 22, shown = 22, on = 0, miss = 0, found = [], grab = false, touched = false, dead = false, stars = null, spin = 0, scale = 1;

  const plan = (() => { const a = Math.random() < .5 ? [90, 60, 130, 25, 155] : [90, 120, 50, 155, 25], half = a[3] > 90 ? 135 : 45; return [
    { do: "aim", to: 90, tick: 10, label: 30, live: true, tol: 4, secs: 40, yes: "90° is a quarter turn: a right angle." },
    { do: "aim", to: a[1], tick: 10, label: 30, tol: 4, secs: 30, yes: a[1] < 90 ? a[1] + "° is less than 90°." : a[1] + "° is more than 90°." },
    { do: "aim", to: a[2], tick: 10, label: 90, tol: 4, secs: 30, yes: "Every small mark is 10°." },
    { do: "aim", to: half === 45 ? 30 : 150, tick: 30, label: 90, tol: 6, secs: 25, yes: "Every mark is 30° now." },
    { do: "guess", to: a[4], tol: 12, secs: 25 },
    { do: "round", secs: 25 }
  ]; })();
  const knob = R => Math.max(15, R * .062);
  const free = at => { // where the number of the angle has the most room between the balloons
    let best = at / 2, room = -1; for (let a = 13; a <= Math.max(13, at - 8); a += 4) { const n = Math.min(40, ...found.map(i => Math.abs(plan[i].to - a))) - Math.abs(a - at / 2) * .04; if (n > room) { room = n; best = a; } } return best; };
  const now = () => plan[step] || {}, LOOK = "abcde";

  function geo() {
    const W = host.W, H = host.H, side = H < 561 && W > H, A = P.area(host, true), wide = W > H * 1.05, R = Math.min(W * .5 - (wide ? 60 : 30), A.h * (side ? .66 : wide ? .62 : .60)), x = W / 2, y = A.y + R + (side ? 26 : 40), rest = A.y + A.h - y, u = Math.max(Math.min(rest / 1.74, R * .92), R * .36), sea = y + u * 1.22;
    const k = Math.max(sea / PIC.sky, W / PIC.w * 1.03), px = U.clamp(W * (wide ? .20 : .22) - PIC.moon * k, W + 8 - PIC.w * k, -8); return { W, H, side, wide, R, x, y, u, sea, k, px };
  }
  const spot = i => { const G = geo(), p = P.at(G.x, G.y, G.R * [.80, .74, .82, .72, .80][i], plan[i].to); return { x: p.x + Math.sin(time * .5 + i * 2) * 2.5, y: p.y + Math.sin(time * .8 + i) * 3 }; };

  /* ---- the steps ---- */
  function begin() {
    const q = now(); pt = 0; on = 0; miss = 0; grab = false; host.pips(plan.length, step);
    if (q.do === "round") { phase = "ask"; spin = 0; host.eq(""); host.ask("The light goes all the way round. How many degrees is one full turn?", ["90°", "180°", "360°"], "360°", v => v === "90°" ? "90° is only a quarter of the way round." : "180° is only half of the way round.", () => { host.toast("One full turn is 360°.", false, 0); phase = "yes"; pt = 0; }, q.secs); return; }
    phase = "aim"; touched = false; host.eq(q.do === "guess" ? "No marks: guess " + q.to + "°" : "Balloon at " + q.to + "°"); if (step === 0) shown = aim = 22;
    host.task(q.do === "guess" ? "The marks are gone. Turn the light to about " + q.to + "°." : step === 0 ? "A balloon is lost in the dark. Turn the light to " + q.to + "°." : "Turn the light to " + q.to + "°.", "Light on", check, () => { phase = "yes"; pt = 0; found.push(step); host.sound("whoosh"); }, q.secs);
  }
  function next() { step++; begin(); }
  function check() {
    const q = now(), a = Math.round(aim), d = a - q.to; on = 1; if (Math.abs(d) <= q.tol) { host.toast(q.do === "guess" ? d ? "You turned to " + a + "°. Only " + Math.abs(d) + "° off!" : "Exactly " + a + "°. Wow!" : q.yes, false, 0); aim = q.to; return ""; }
    miss = 1.7; return "Nobody at " + a + "°. Turn it " + (Math.abs(d) < 16 ? "a little " : "") + (d > 0 ? "back." : "further.");
  }

  /* ---- drawing ---- */
  const cone = (() => { // the beam, painted once: bright near the lamp, soft at its sides
    const w = 512, h = 160, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData ? g.createImageData(w, h) : null; if (!im || !im.data) return c; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = x / w, s = (y - h / 2 + .5) / (h / 2), v = .055 + .80 * t, e = Math.abs(s) / v, a = Math.max(0, Math.exp(-e * e * 2.2) * .62 + Math.exp(-e * e * 16) * .30) * Math.pow(1 - t, .75) * (1 - U.clamp((Math.abs(s) - .82) / .18, 0, 1)) * Math.min(1, t * 40), i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 240; im.data[i + 2] = 198; im.data[i + 3] = a * 255; } g.putImageData(im, 0, 0); return c;
  })();
  function beam(g, G, a, power, len) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, power); g.translate(G.x, G.y); g.rotate(-a * D); const h = len * .20; g.drawImage(cone, 0, -h / 2, len, h); g.restore(); P.add(g, () => { P.glow(g, G.x, G.y, G.u * (.42 + .5 * power), BEAM, .85); P.glow(g, G.x, G.y, G.u * .14, "255,255,255", 1); }); }
  function sky(g, G) {
    const { k, px, sea, W, H } = G; g.drawImage(pics.night, 0, 0, PIC.w, PIC.sky, px, sea - PIC.sky * k, PIC.w * k, PIC.sky * k + 1);
    const key = W + "x" + H; if (!stars || stars.key !== key) { const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"); c.width = Math.ceil(W * d); c.height = Math.ceil(sea * d); const q = c.getContext("2d"); q.scale(d, d); let z = 77; const r = () => (z = (z * 16807) % 2147483647) / 2147483647, mx = px + PIC.moon * k, my = sea - (PIC.sky - 436) * k; for (let i = 0; i < Math.min(420, W * sea / 1100); i++) { const x = r() * W, y = r() * sea, b = Math.pow(r(), 5), a = (.10 + .75 * b) * (1 - Math.pow(y / sea, 2)) * U.clamp((Math.hypot(x - mx, y - my) - 60) / 200, 0, 1); if (a < .03) continue; q.globalAlpha = a; q.fillStyle = b > .5 ? "#fff" : "#c8d8ff"; q.beginPath(); q.arc(x, y, .4 + b, 0, 7); q.fill(); } stars = { key, c }; } g.drawImage(stars.c, 0, 0, W, sea);
    const n = 30, sh = PIC.h - PIC.sky, ky = Math.max((H - sea) / sh, k * .7); for (let i = 0; i < n; i++) { const a = sh * Math.pow(i / n, 1.35), b = sh * Math.pow((i + 1) / n, 1.35), y = sea + a * ky; if (y > H) break; const off = MT.calm ? 0 : Math.sin(time * 1.25 + i * .8) * (.25 + 5 * i / n) + Math.sin(time * .7 - i * .5) * 3.2 * i / n; g.drawImage(pics.night, 0, PIC.sky + a, PIC.w, Math.min(b - a + .6, sh - a), px + off, y, PIC.w * k, (b - a) * ky + 1.2); }
  }
  function marks(g, G, q, a) { // a half circle of degrees in the sky
    if (a <= .01) return; const { x, y, R } = G; g.save(); g.globalAlpha = a; g.lineCap = "round"; g.lineWidth = 1.6; g.strokeStyle = "rgba(214,228,255,.62)"; g.beginPath(); g.arc(x, y, R, Math.PI, TAU_); g.stroke();
    for (let t = 0; t <= 180; t += 10) { const big = t % 90 === 0, mid = t % 30 === 0; if (!mid && q.tick > 10) continue; const s = big ? 17 : mid ? 13 : 8, i = P.at(x, y, R - s, t), o = P.at(x, y, R, t); P.line(g, i.x, i.y, o.x, o.y, mid ? 3 : 2, mid ? "rgba(255,255,255,.95)" : "rgba(220,232,255,.75)"); if (t % (q.label || 90) === 0) { const p = P.at(x, y, R + knob(R) + (G.side ? 9 : 12), t); P.tag(g, t + "°", U.clamp(p.x, 17, G.W - 17), t % 180 ? p.y : y + knob(R) + 14, G.R < 200 ? 15 : 18, "#eaf1ff"); } } g.restore();
  }
  const TAU_ = Math.PI * 2, PICY = .152; // where the lamp sits in the picture of the tower

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); shown += (aim - shown) * (1 - Math.exp(-dt * (phase === "yes" ? 7 : 26))); if (miss > 0) { miss -= dt; if (miss <= 0) on = 0; } const q = now(), f = geo();
      if (phase === "yes") { if (q.do !== "round") { on = 1; if (pt > .35 && !q.lit) { q.lit = true; const p = spot(step); sparks.burst(p.x, p.y, 22, GOLD, 170); } if (pt > 2.5) next(); } else if (pt > 3.2) { phase = "end"; if (!dead) host.win("One full turn = 360°"); } else if (Math.random() < dt * 9) { const p = spot(found[U.rand(0, found.length) | 0]); sparks.burst(p.x + U.rand(-20, 20), p.y + U.rand(-20, 20), 5, GOLD, 120); } }
      if (q.do === "round") { spin = phase === "yes" ? 360 : Math.min(360, (pt % 4.2) * 125); shown = aim = spin % 360; } scale = f.R;
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, R, x, y, u } = G; g.clearRect(0, 0, W, H); sky(g, G);
      const show = q.do === "guess" ? phase === "yes" ? U.clamp(pt * 1.6, 0, 1) : U.clamp(1 - pt * 1.4, 0, 1) : 1; marks(g, G, q.do === "guess" ? { tick: 10, label: 30 } : q.do === "round" ? { tick: 10, label: 90 } : q, show);

      const full = Math.hypot(W, H), hot = phase === "yes" || miss > 0 || q.do === "round", t = phase === "yes" && q.do !== "round" ? 1 + .5 * Math.exp(-pt * 5) : 1; beam(g, G, shown, hot ? t : .34, hot ? full : R * 1.5);

      found.forEach(i => { // balloons that were found keep their burners on
        const p = spot(i), a = i === step && phase === "yes" ? U.clamp((pt - .25) * 2.2, 0, 1) : 1, s = R * .50, f = .5 + .5 * Math.sin(time * 9 + i * 2) * Math.sin(time * 3.3 + i); g.save(); g.globalAlpha = a; g.drawImage(pics["balloon" + LOOK[i]], p.x - s / 2, p.y - s * .38, s, s); g.restore(); P.add(g, () => { P.glow(g, p.x, p.y + s * .10, s * .50, "255,170,80", (.16 + .10 * f) * a); P.glow(g, p.x, p.y + s * .39, s * .13, "255,190,110", (.5 + .4 * f) * a); }); });

      const at = spin >= 359 || q.do === "round" ? spin : shown, r = Math.max(R * .27, u * .38), rgb = miss > 0 ? RED : GOLD; g.save(); g.setLineDash && g.setLineDash([7, 7]); P.line(g, x + u * .16, y, x + R, y, 2, "rgba(255,255,255,.75)"); g.setLineDash && g.setLineDash([]); g.restore(); if (at > .5) P.wedge(g, x, y, r, 0, Math.min(359.9, at), rgb, 1, Math.max(2.6, R * .016));

      { const s = u * 2.3, f = (time % 4) / 4; g.drawImage(pics.tower, x - s / 2, y - s * PICY, s, s); // foam at the foot of the rock
        const wy = y + u * 1.70; g.save(); g.lineCap = "round"; for (let i = 0; i < 3; i++) { const z = (f + i / 3) % 1; g.globalAlpha = .34 * Math.sin(z * Math.PI); g.strokeStyle = "#dfeaff"; g.lineWidth = 2.4 - z; g.beginPath(); g.ellipse(x, wy + 3, u * (1.02 + z * .16), u * (.10 + z * .05), 0, .15, Math.PI - .15); g.stroke(); } g.restore(); }
      P.add(g, () => { P.glow(g, x, y, u * .30, BEAM, .9); P.glow(g, x, y, u * .11, "255,255,255", 1); });

      const n = phase === "yes" || miss > 0 || q.live || q.do === "round"; if (n && at > 3) { const m = P.at(x, y, r + Math.max(24, R * .13), free(Math.min(at, 180))); P.tag(g, Math.round(at) + "°", m.x, m.y, Math.max(22, R * .115), miss > 0 ? "#ffd0d6" : "#ffe9ae"); }
      if (phase === "aim") { const h = P.at(x, y, R, shown), b = 1 + .07 * Math.sin(time * 4.5), z = knob(R) * b; P.add(g, () => P.glow(g, h.x, h.y, z * 3.4, GOLD, .7)); g.fillStyle = "#ffb81c"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, z, 0, 7); g.fill(); g.stroke();
        if (!touched && step === 0) { const c = (pt % 2.8) / 2.8, f = P.at(x, y, R, shown + 42 * U.ease(U.clamp((c - .2) / .5, 0, 1))); P.finger(g, f.x + 4, f.y + 6, c > .14 && c < .78, Math.min(1, c * 8, (1 - c) * 6) * .95); } }
      sparks.draw(g); const v = g.createLinearGradient(0, H - 150, 0, H); v.addColorStop(0, "rgba(2,5,16,0)"); v.addColorStop(1, "rgba(2,5,16,.6)"); g.fillStyle = v; g.fillRect(0, H - 150, W, 150);
    },
    pointer(type, px, py) {
      if (phase !== "aim") { grab = false; return; } const G = geo(); if (type === "down") { if (py > G.y + G.u * .8 && Math.abs(px - G.x) < G.u) return; grab = true; } if (type === "up" || type === "cancel") { grab = false; return; } if (!grab || Math.hypot(px - G.x, py - G.y) < G.R * .10) return;
      if (type === "down") host.sound("tap"); touched = true; let a = P.angle(G.x, G.y, px, py); if (a > 180) a = a > 270 ? 0 : 180; if (Math.floor(a / 10) !== Math.floor(aim / 10)) host.sound("tick"); aim = a; if (miss > 0) { miss = 0; on = 0; }
    },
    key(c) { if (phase !== "aim" || !/^Arrow/.test(c)) return; touched = true; aim = U.clamp(Math.round(aim) + (c === "ArrowLeft" ? 1 : c === "ArrowRight" ? -1 : c === "ArrowUp" ? 5 : -5), 0, 180); },
    late() {}, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, to: q.to, tol: q.tol, aim, x: G.x, y: G.y, R: G.R, u: G.u, moving: phase === "yes" || phase === "end", right: "360°", spots: found.map(spot) }; }
  };
};
