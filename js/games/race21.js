/* Race to 21: you and the robot move one coin by 1, 2 or 3 stones. Whoever lands on the last stone wins the treasure. */
MT.games.race21 = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,206,96", BLUE = "96,206,255", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0);
  let step = -1, phase = "", pt = 0, time = 0, at = 0, coin = 0, hops = [], who = "you", press = null, dead = false, help = false, moves = [], wait = 0, cheer = 0; const rings = [];

  const plan = [
    { do: "play", goal: 21, from: 18, secs: 25, title: "Land on 21", ask: "The coin is on 18. Jump 1, 2 or 3 stones. Who lands on 21 wins!" },
    { do: "play", goal: 21, from: pick([14, 15]), secs: 45, title: "Trap the robot", ask: "Leave the coin where the robot cannot reach 21, but you can next time.", tip: "Land on 17. From 17 the robot can only reach 18, 19 or 20." },
    { do: "play", goal: 21, from: pick([10, 11]), secs: 60, title: "Plan further back", ask: "17 is a secret stone. Which stone lets you reach 17 every time?", tip: "Land on 13, then 17, then 21. Each is 4 more." },
    { do: "ask", goal: 21, from: 1, secs: 35, title: "The secret stones", q: "21, 17, 13, 9, 5, ... Which secret stone comes first?", right: "1", options: U.shuffle(["1", "2", "3"]), hint: v => "Go back 4 from 5. That is not " + v + "." },
    { do: "play", goal: 21, from: 0, secs: 100, title: "Race to 21", ask: "The whole race! You go first.", tip: "The secret stones are 1, 5, 9, 13, 17 and 21." },
    { do: "play", goal: 22, from: 0, secs: 110, title: "New race: to 22", ask: "Now the treasure is on 22. The secret stones move too!", tip: "Go back 4 at a time from 22: 18, 14, 10, 6, 2." }
  ], now = () => plan[step], secret = n => (now().goal - n) % 4 === 0 && n > 0;

  function geo() {
    const W = host.W, H = host.H, A = P.area(host, true), side = A.side, wide = W > H * 1.05, cols = side || wide ? 8 : 4, rows = side || wide ? 3 : 6, z = side ? 30 : Math.min(38, W * .088), py = side ? H - 44 : H - (wide ? 158 : 164), top = side ? 64 : wide ? 104 : 116, bot = side ? H - 98 : py - z - 10, ch = (bot - top) / rows, cw = Math.min((Math.min(W, 1180) - (side || wide ? 60 : 8)) / cols, ch * 1.75), r = Math.min(cw * .49, ch * .49), cx = side ? W * .64 : W / 2;
    const cells = Array.from({ length: now().goal + 1 }, (_, n) => { const y = Math.floor(n / cols), i = n % cols, x = y % 2 ? cols - 1 - i : i; return { x: W / 2 + (x - (cols - 1) / 2) * cw + Math.sin(n * 2.4) * cw * .02, y: top + (y + .5) * ch + (Math.sin(n * 1.7) * .5) * ch * .06 }; });
    return { W, H, side, wide, r, cw, ch, z, cells, top, bot, robot: { x: cx - z * 5.0, y: py - z * .1, s: z * 2.5 }, pads: [1, 2, 3].map((n, i) => ({ n, x: cx + (i - 1) * z * 2.35 + z * .4, y: py })) };
  }

  /* ---- the steps ---- */
  function begin(again) {
    const q = now(); pt = 0; press = null; hops = []; moves = []; who = "you"; at = coin = q.from; wait = 0; phase = "play"; help = again === true && !!q.tip; host.pips(plan.length, step); host.eq(q.title); if (!again) host.sound("pour");
    if (q.do === "ask") host.ask(q.q, q.options, q.right, q.hint, () => { phase = "yes"; pt = 0; host.toast("Yes! Take 1 first, and you can win every time.", false, 0); }, q.secs); else { host.toast(help ? q.tip : q.ask, false, 0); host.clock.start(q.secs, late); }
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; press = null; hops = []; coin = at; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function jump(n, by) { const q = now(); n = Math.min(n, q.goal - at); hops = Array.from({ length: n }, (_, i) => at + i + 1); at += n; moves.push({ n: at, by }); who = by; phase = "hop"; pt = 0; host.toast(by === "you" ? "You: +" + n : "Robot: +" + n, false, 0); }
  function landed() {
    const q = now(); if (at === q.goal) {
      if (who === "you") { const f = host.clock.stop(); host.sound("right"); host.say(f < .5 ? "fast" : "good"); phase = "yes"; pt = 0; cheer = 1; host.toast("You reached " + q.goal + " first!", false, 0); }
      else { host.clock.stop(); host.mistake(); host.sound("wrong"); host.say("oops"); phase = "lost"; pt = 0; host.toast("Oops! The robot reached " + q.goal + " first.", true, 0); } return;
    }
    if (who === "you") { phase = "robot"; pt = 0; wait = .75; host.toast(secret(at) && at > 8 ? "Hmm... " + at + " is a hard one for the robot!" : "The robot is thinking...", false, 0); } else { phase = "play"; pt = 0; host.toast("Your turn. The coin is on " + at + ".", false, 0); }
  }
  /* the robot takes a secret stone when it can; early in the long races it does not look that far ahead */
  function robot() { const q = now(), k = (q.goal - at) % 4; jump(k && (at >= 8 || q.from > 5) ? k : at < 5 && q.from < 5 ? pick(k ? [1, 2, 3].filter(n => n !== k) : [1, 2, 3]) : k && Math.random() < .5 ? k : ri(1, 3), "robot"); }
  const next = () => { step++; begin(); };

  /* ---- drawing ---- */
  let deck = null; function river(g, G) { // the bed, the stones and the leaves, painted once for each screen size and race
    const { W, H, r, cells } = G, key = W + "x" + H + "x" + cells.length; if (!deck || deck.key !== key) {
      const d = Math.min(window.devicePixelRatio || 1, 2), c = document.createElement("canvas"); c.width = Math.ceil(W * d); c.height = Math.ceil(H * d); const q = c.getContext("2d"); q.scale(d, d); P.cover(q, pics.bed, W, H, .5, .5); const v = q.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "rgba(3,40,54,.58)"); v.addColorStop(.35, "rgba(4,58,66,.30)"); v.addColorStop(1, "rgba(3,30,46,.68)"); q.fillStyle = v; q.fillRect(0, 0, W, H);
      cells.forEach((p, n) => { q.save(); q.translate(p.x + r * .14, p.y + r * .24); q.scale(1, .92); P.glow(q, 0, 0, r * 1.35, "2,22,30", .85); q.restore(); }); cells.forEach((p, n) => { q.save(); q.translate(p.x, p.y); q.rotate(Math.sin(n * 12.9) * .35 + (n % 2 ? Math.PI * 0 : 0)); q.scale(n % 3 === 1 ? -1 : 1, 1); const s = r * 1.12 * 1.08; q.drawImage(pics.stone, -s, -s, 2 * s, 2 * s); q.restore(); });
      const l = Math.min(W, H) * (W > H ? .52 : .40), leaf = (x, y, sx, sy, k) => { q.save(); q.translate(x, y); q.scale(sx * k, sy * k); q.drawImage(pics.leaf, 0, -l * .667, l, l * .667); q.restore(); }; if (W > H) { leaf(-l * .06, H + 6, 1, 1, .9); leaf(W + l * .06, H + 6, -1, 1, 1); } else { leaf(-l * .10, H + 4, 1, 1, .8); leaf(W + l * .10, H + 4, -1, 1, .9); } deck = { key, c };
    } g.drawImage(deck.c, 0, 0, W, H);
    g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (let i = 0; i < 34; i++) { const t = (i * .618) % 1, y = H * t, l = 26 + 46 * ((i * .37) % 1), x = ((i * 173.3 + time * (16 + 20 * ((i * .23) % 1))) % (W + 220)) - 110; if (cells.some(p => Math.abs(p.y - y) < r * .95 && x + l > p.x - r && x < p.x + r)) continue; g.globalAlpha = .10 + .10 * Math.sin(time * 1.4 + i * 2); if (g.globalAlpha < .02) continue; g.strokeStyle = "#bff5ee"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + 7 * Math.sin(time * 1.1 + i), x + l, y); g.stroke(); } g.restore();
  }
  function coinAt(G) { const c = G.cells, i = Math.floor(coin), f = coin - i, a = c[i], b = c[Math.min(c.length - 1, i + 1)]; return { x: U.lerp(a.x, b.x, f), y: U.lerp(a.y, b.y, f) - G.r * .16 - Math.sin(f * Math.PI) * G.r * .9, up: Math.sin(f * Math.PI) }; }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); cheer *= Math.exp(-dt * .5); for (const r of rings) r.t += dt; while (rings.length && rings[0].t > 1.2) rings.shift();
      if (phase === "hop") { const o = Math.floor(coin + 1e-6); coin = Math.min(at, coin + dt * 3.1); if (Math.floor(coin + 1e-6) > o) { const G = geo(), p = G.cells[Math.floor(coin + 1e-6)]; rings.push({ x: p.x, y: p.y, t: 0 }); host.sound("tick"); } if (coin >= at - 1e-6) { coin = at; landed(); } }
      else if (phase === "robot" && pt > wait) robot();
      else if (phase === "lost" && pt > 2.0) { phase = "oops"; host.oops("The robot won this time", now().tip || "Jump from 18 to 21: that is 3 stones.", () => begin(true)); }
      else if (phase === "yes") { const q = now(); if (!q.lit && pt > .1) { q.lit = true; const G = geo(), p = G.cells[q.do === "ask" ? 1 : q.goal]; sparks.burst(p.x, p.y, 34, GOLD, 240); } if (pt > 2.6) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) host.win("2   6   10   14   18   22"); } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, r, z, cells } = G; g.clearRect(0, 0, W, H); river(g, G); const mine = phase === "play" && q.do === "play", show = help || q.do === "ask" || phase === "yes";
      for (const k of rings) { const t = k.t / 1.2; g.lineWidth = 2.5; g.strokeStyle = "rgba(214,255,248," + .55 * (1 - t) + ")"; g.beginPath(); g.arc(k.x, k.y, r * (1 + .5 * t), 0, 7); g.stroke(); }
      cells.forEach((p, n) => {
        const m = moves.find(m => m.n === n), can = mine && n > at && n <= at + 3, s = show && secret(n) && (n > 1 || q.do !== "ask" || phase === "yes"); if (s) P.add(g, () => P.glow(g, p.x, p.y, r * 1.3, GOLD, .42 + .12 * Math.sin(time * 3 + n))); if (can) { g.lineWidth = 4; g.strokeStyle = "rgba(" + GOLD + "," + (.65 + .35 * Math.sin(time * 5)) + ")"; g.beginPath(); g.arc(p.x, p.y, r * .92, 0, 7); g.stroke(); }
        if (m && n !== at) { g.lineWidth = 4; g.strokeStyle = "rgba(" + (m.by === "you" ? GOLD : BLUE) + ",.95)"; g.beginPath(); g.arc(p.x, p.y, r * .80, 0, 7); g.stroke(); }
        if (n === q.goal && !(phase === "yes" && q.do === "play" && at === n)) { const c = r * 1.25; g.drawImage(pics.chest, p.x - c * .62, p.y - c * .72, c * 1.25, c); P.tag(g, String(n), p.x, p.y + r * .52, Math.max(17, r * .50), "#ffe08a", "rgba(8,20,40,.9)"); return; }
        if (n === 0) { P.tag(g, "Start", p.x, p.y, Math.max(12, r * .40), "#fff", "rgba(8,20,40,.8)"); return; } const k = Math.max(19, r * .66); g.font = "800 " + k + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,255,255,.65)"; g.fillText(n, p.x, p.y + k * .10); g.fillStyle = s ? "#a33a00" : n < at ? "rgba(20,34,60,.72)" : "#14223c"; g.fillText(n, p.x, p.y + k * .06);
      });
      const c = coinAt(G), cr = r * .56, on = q.do === "play"; if (on) { P.glow(g, c.x + 3, c.y + r * .42 + c.up * r * .8, cr * 1.2, "4,14,20", .55); P.add(g, () => P.glow(g, c.x, c.y, r * 1.2, GOLD, .32)); g.drawImage(pics.coin, c.x - cr * 1.1, c.y - cr * 1.1, cr * 2.2, cr * 2.2); if (at > 0 && phase !== "hop") P.tag(g, String(at), c.x, c.y - cr * 1.25, Math.max(17, r * .5), "#fff3c4", "rgba(8,20,40,.9)"); }

      const R = G.robot, think = phase === "robot" || phase === "hop" && who === "robot", b = MT.calm ? 0 : think ? Math.abs(Math.sin(time * 6)) * R.s * .07 : Math.sin(time * 1.6) * R.s * .015, sad = phase === "yes" && on; if (on || phase === "yes") { P.glow(g, R.x, R.y + R.s * .5, R.s * .5, "2,14,20", .6); if (think) P.add(g, () => P.glow(g, R.x, R.y, R.s * .8, BLUE, .4)); g.save(); g.translate(R.x, R.y - b); if (sad) g.rotate(-.12); g.drawImage(pics.robot, -R.s * .5, -R.s * .57, R.s, R.s * 1.138); g.restore(); }
      if (on && phase !== "yes" && phase !== "end") G.pads.forEach((p, i) => { const ok = mine && at + p.n <= q.goal, d = press === i ? 3 : 0; g.save(); g.globalAlpha = ok ? 1 : .38; g.fillStyle = "#b87400"; g.beginPath(); g.arc(p.x, p.y + 5, z, 0, 7); g.fill(); g.fillStyle = press === i ? "#ffd35e" : "#ffb81c"; g.beginPath(); g.arc(p.x, p.y + d, z, 0, 7); g.fill(); g.font = "800 " + z * .92 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#0a1b47"; g.fillText("+" + p.n, p.x, p.y + d + z * .06); g.restore(); });
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { const i = press; press = null; if (type === "up" && i !== null && phase === "play") jump(i + 1, "you"); return; } const q = now(); if (type !== "down" || phase !== "play" || q.do !== "play") return; const G = geo(); let i = G.pads.findIndex(p => Math.hypot(px - p.x, py - p.y) < G.z * 1.12); if (i < 0) { const n = G.cells.findIndex((p, n) => n > at && n <= at + 3 && Math.hypot(px - p.x, py - p.y) < G.r); if (n > 0) i = n - at - 1; } if (i >= 0 && at + i + 1 <= q.goal) { press = i; host.sound("tap"); }
    },
    key(c) { const m = /^(?:Digit|Numpad)([123])$/.exec(c), q = now(); if (m && phase === "play" && q.do === "play" && at + +m[1] <= q.goal) jump(+m[1], "you"); },
    late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, goal: q.goal, at, moving: phase !== "play", r: G.r, cells: G.cells, top: G.cells[0].y - G.r, low: Math.max(...G.cells.map(c => c.y)) + G.r, pads: G.pads, right: q.right || "" }; }
  };
};
