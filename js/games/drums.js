/* Festival drums: numbers go by on lanterns; each drum plays on the multiples of its own number. */
MT.games.drums = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,214,110", RGB = ["255,86,60", "90,160,255"], NAME = ["red", "blue"], sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0];
  let step = -1, phase = "", pt = 0, time = 0, at = 0, bt = 0, hit = [0, 0], done = [], hold = 0, kick = [0, 0], flash = [0, 0], dead = false, sel = [], bad = -1, badT = 0, roll = 0, first = true, ground = 0;

  const plan = (() => {
    const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), opt = l => U.shuffle(l).map(String), two = pick([{ k: [4, 6], l: run(8, 24) }, { k: [2, 5], l: run(6, 20) }]);
    const c = pick([[2, 7, [14, 28, 42], [21, 12, 35, 16, 49]], [3, 4, [12, 24, 36], [16, 9, 21, 32, 20]], [2, 9, [18, 36, 54], [27, 16, 45, 28, 9]]]), m = U.shuffle([...c[2], ...U.shuffle(c[3]).slice(0, 3)]);
    const e = pick([[6, 8, 24, 48, 14], [4, 10, 20, 40, 14], [6, 9, 18, 54, 15], [8, 12, 24, 96, 20]]), n = v => " is not a multiple of ";
    return [
      { do: "play", k: [3], l: run(1, 12), T: 1.45, say: "The red drum plays on every multiple of 3." },
      { do: "play", k: [3, 5], l: run(1, 16), T: 1.6, say: "Red for multiples of 3, blue for multiples of 5. Both? Then play both!" },
      { do: "ask", k: [3, 5], q: "Both drums played on 15. When do they play together again?", right: "30", options: opt([20, 25, 30]), hint: v => v + n(v) + "3. Both 3 and 5 must fit.", secs: 45, ok: "30 is a multiple of 3 and of 5." },
      { do: "play", k: two.k, l: two.l, T: 1.6, say: "New numbers on the drums: " + two.k[0] + " and " + two.k[1] + "." },
      { do: "pick", k: [c[0], c[1]], n: m, w: m.map((x, i) => c[2].includes(x) ? i : -1).filter(i => i >= 0), secs: 70, q: "Tap every lantern that makes both drums play." },
      { do: "ask", k: [e[0], e[1]], q: "Red plays on " + e[0] + ", " + 2 * e[0] + " \u2026 and blue on " + e[1] + ", " + 2 * e[1] + " \u2026 Where do they first play together?", right: String(e[2]), options: opt([e[2], e[3], e[4]]), hint: v => +v === e[3] ? "They do meet at " + v + ", but they met before that." : v + " is " + e[0] + " + " + e[1] + ". Count in " + e[0] + "s and in " + e[1] + "s instead.", secs: 60, ok: e[2] + " = " + e[2] / e[0] + " \u00d7 " + e[0] + " = " + e[2] / e[1] + " \u00d7 " + e[1] + ", the first common multiple." }
    ];
  })(), now = () => plan[step], need = (i, d) => { const q = now(); return i < q.l.length && d < q.k.length && q.l[i] % q.k[d] === 0; };

  function geo() {
    const W = host.W, H = host.H, q = now(), side = H < 561 && W > H, wide = W > H * 1.05, panel = q.do === "play" ? (side ? 12 : 122) : side ? 98 : Math.min(196, H * .27) + 6, low = H - panel, top = side ? 82 : 122, free = low - top, n = q.k.length;
    const d = side ? Math.min(free * .56, 170) : Math.min(wide ? 300 : W * .47, free * (q.do === "pick" ? .36 : .46)), lamp = side ? Math.min(free * .40, 92) : Math.min(wide ? 150 : W * .29, free * .30), x = side && q.do === "play" ? (300 + W - 8) / 2 : W / 2, gap = side ? d * 1.12 : wide ? d * 1.2 : W * .49;
    const drums = q.k.map((_, i) => ({ x: x + (i - (n - 1) / 2) * gap, y: low - d / 2, s: d })), y = top + lamp * .56 + (side ? 0 : Math.max(0, (free - d - lamp * 1.2) * .42)); let grid = [];
    if (q.do === "pick") { const cols = side || wide ? 6 : 3, s = Math.min(lamp, (Math.min(W, 1100) - 16) / cols / 1.06, (free - d) / (6 / cols) * .98); grid = q.n.map((_, i) => ({ x: W / 2 + (i % cols - (cols - 1) / 2) * s * 1.06, y: top + s * .52 + Math.floor(i / cols) * s + Math.max(0, free - d - s * 6 / cols) * .4, s })); }
    return { W, H, side, wide, low, top, d, lamp, y, drums, grid, gap: lamp * 1.12 };
  }

  /* ---- the steps ---- */
  function begin() { const q = now(); pt = 0; phase = "come"; at = 0; bt = 0; hit = [0, 0]; done = []; hold = 0; sel = []; bad = -1; roll = 0; host.pips(plan.length, step); host.eq(q.do === "play" ? (q.k.length > 1 ? "Multiples of " + q.k.join(" and ") : "Multiples of " + q.k[0]) : q.do === "pick" ? "Common multiples" : "Both drums together"); if (q.do === "play") host.toast(q.say, false, 0); else host.toast(""); }
  function ask() {
    const q = now(); phase = "play"; pt = 0; if (q.do === "play") { host.sound("tick"); return; } if (q.do === "ask") return host.ask(q.q, q.options, q.right, q.hint, () => { beatBoth(); yes(q.ok); }, q.secs);
    host.task(q.q, "Done", () => { const x = sel.find(i => !q.w.includes(i)); if (x !== undefined) { bad = x; badT = 3; const k = q.k.find(k => q.n[x] % k); return q.n[x] + " is not a multiple of " + k + "."; } const l = q.w.length - sel.length; return l ? "Good so far, but " + (l === 1 ? "one lantern is" : l + " lanterns are") + " missing." : ""; }, () => { sel = q.w.slice(); beatBoth(); yes(q.w.map(i => q.n[i]).sort((a, b) => a - b).join(", ") + " are common multiples of " + q.k[0] + " and " + q.k[1] + "."); }, q.secs);
  }
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; host.oops("Time's up!", "Have one more go.", begin, true); };
  function yes(t) { phase = "yes"; pt = 0; bad = -1; host.toast(t, false, 0); }
  function strike(d) { kick[d] = 1; host.sound("drum", d); }
  function beatBoth() { roll = 1.3; }
  function slip(t, d) { host.mistake(); host.sound("wrong"); host.say("oops"); hold = 2.3; bt = 0; hit = [0, 0]; flash = [0, 1].map(i => d.includes(i) ? 2.3 : 0); bad = at; host.toast("Oops! " + t, true, 0); }
  function tap(d) {
    const q = now(); strike(d); first = false; if (phase !== "play" || q.do !== "play" || hold > 0) return; const n = q.l[at], next = bt > .80 && !need(at, d) && need(at + 1, d);
    if (next) { hit[d] = 2; return; } if (need(at, d)) { if (!hit[d]) { hit[d] = 1; const G = geo(); sparks.burst(G.W / 2, G.y, 8, RGB[d], 170); host.sound("fill", at % 8); } return; }
    slip(n + " is not a multiple of " + q.k[d] + ".", []);
  }

  /* ---- drawing ---- */
  function lamp(g, x, y, s, kind, t, a, hot) { if (a <= 0) return; g.save(); g.globalAlpha = a; P.add(g, () => P.glow(g, x, y, s * (hot ? 1.25 : .85), kind === "r" ? RGB[0] : kind === "b" ? RGB[1] : "255,196,100", hot ? .55 : .26)); const sw = MT.calm ? 0 : Math.sin(time * 1.4 + x * .01) * .025; g.translate(x, y - s * .5); g.rotate(sw); g.drawImage(pics["lamp" + kind], -s / 2, 0, s, s); g.translate(0, s * .5); if (t !== "") { const l = String(t).length; g.font = "800 " + s * (l > 2 ? .30 : .40) + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = s * .06; g.strokeStyle = "rgba(255,244,214,.75)"; g.strokeText(t, 0, s * .035); g.fillStyle = "#1a1030"; g.fillText(t, 0, s * .035); } g.restore(); }
  const kindOf = v => { const k = now().k, a = v % k[0] === 0, b = k[1] && v % k[1] === 0; return a && b ? "g" : a ? "r" : b ? "b" : "n"; };

  step++; begin();
  return {
    update(dt) {
      { const G = geo(), t = now().do === "play" ? 0 : G.H - G.low - (G.side ? 14 : 30); ground += (Math.max(0, t) - ground) * Math.min(1, dt * 5); } time += dt; pt += dt; sparks.update(dt); kick = kick.map(k => Math.max(0, k - dt * 4.5)); flash = flash.map(k => Math.max(0, k - dt)); if (phase !== "play" || now().do !== "play") { if ((badT -= dt) <= 0) bad = -1; } const q = now();
      if (roll > 0) { const a = Math.floor(roll / .32); roll -= dt; if (roll > 0 && Math.floor(roll / .32) !== a) { strike(0); strike(1); } }
      if (phase === "come" && pt > (q.do === "play" ? 2.2 : .8)) ask();
      if (phase === "play" && q.do === "play") {
        if (hold > 0) { if ((hold -= dt) <= 0) { bad = -1; host.toast(q.say, false, 0); } }
        else if ((bt += dt / q.T) >= 1) { const miss = [0, 1].filter(d => need(at, d) && !hit[d]); if (miss.length) { const n = q.l[at]; slip(n + " = " + miss.map(d => n / q.k[d] + " \u00d7 " + q.k[d]).join(" = ") + ". Play the " + miss.map(d => NAME[d]).join(" and the ") + " drum.", miss); } else { done[at] = kindOf(q.l[at]); hit = hit.map(h => h === 2 ? 1 : 0); at++; bt = 0; if (at >= q.l.length) { host.sound("right"); host.say("good"); beatBoth(); const c = q.k.length > 1 ? q.l.filter(v => v % q.k[0] === 0 && v % q.k[1] === 0) : []; yes(c.length ? "Both drums played on " + c.join(" and ") + "." : "3, 6, 9, 12: the multiples of 3."); } else host.sound("tick"); } }
      }
      if (phase === "yes" && pt > 2.7) { if (step + 1 < plan.length) { step++; begin(); } else { phase = "end"; if (!dead) host.win(q.ok.split(",")[0]); } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.stage, W, H - ground, .5, G.side ? .8 : .5);
      if (!MT.calm) P.add(g, () => { for (let i = 0; i < 12; i++) { const t = time * .06 + i * .41; P.glow(g, ((i * .618 + t * .4) % 1) * W, H * (1 - (t + i * .13) % 1), 4 + i % 3 * 2, "255,190,90", .32); } });
      if (q.do === "play") { // the lanterns on their line
        const e = hold > 0 ? 0 : U.ease(U.clamp((bt - .80) / .20, 0, 1)), pos = (phase === "yes" ? q.l.length - 1 : at + e) - (phase === "come" ? 3 * (1 - U.ease(Math.min(1, pt / 1.6))) : 0), n = Math.ceil(W / G.gap / 2) + 1; P.line(g, 0, G.y - G.lamp * .5, W, G.y - G.lamp * .5, 2, "rgba(40,24,14,.8)");
        for (let i = Math.max(0, Math.floor(pos) - n); i <= Math.min(q.l.length - 1, Math.ceil(pos) + n); i++) { const o = i - pos, c = Math.max(0, 1 - Math.abs(o)), x = W / 2 + o * G.gap + Math.sign(o) * Math.min(1, Math.abs(o)) * G.lamp * .16, cur = i === at && phase === "play", k = done[i] || (cur && hit[0] && hit[1] ? "g" : cur && hit[0] ? "r" : cur && hit[1] ? "b" : "n"); lamp(g, x, G.y, G.lamp * (.86 + .32 * c), k, q.l[i], 1, c > .5 || k !== "n"); if (cur && hold > 0) { g.lineWidth = 4; g.strokeStyle = "#ff5d73"; g.beginPath(); g.arc(x, G.y, G.lamp * .60, 0, 7); g.stroke(); } }
        if (phase === "play" && hold <= 0) { g.lineCap = "round"; g.lineWidth = 5; g.strokeStyle = "rgba(255,240,200,.20)"; g.beginPath(); g.arc(W / 2, G.y, G.lamp * .66, 0, 7); g.stroke(); g.strokeStyle = "#ffd35e"; g.beginPath(); g.arc(W / 2, G.y, G.lamp * .66, -Math.PI / 2, -Math.PI / 2 + P.TAU * (1 - bt)); g.stroke(); }
      } else if (q.do === "pick") G.grid.forEach((c, i) => { const on = sel.includes(i), up = U.back(U.clamp(pt * 2.2 - (phase === "come" ? i * .12 : -1), 0, 1)); lamp(g, c.x, c.y, c.s * (on ? 1.04 : .94) * (phase === "come" ? up : 1), on ? "g" : "n", q.n[i], 1, on); if (bad === i) { g.lineWidth = 4; g.strokeStyle = "#ff5d73"; g.beginPath(); g.arc(c.x, c.y, c.s * .50, 0, 7); g.stroke(); } });
      else { const ok = phase === "yes", a = step === 2 ? [15] : []; const n = a.length + 1; a.forEach((v, i) => lamp(g, W / 2 + (i - (n - 1) / 2) * G.lamp * 1.25, G.y, G.lamp, "g", v, 1, true)); lamp(g, W / 2 + (n - 1) / 2 * G.lamp * 1.25, G.y, G.lamp * 1.12, ok ? "g" : "n", ok ? q.right : "?", 1, ok); }
      G.drums.forEach((d, i) => {
        const im = pics[NAME[i]], k = kick[i], s = d.s, sy = 1 - .055 * k, up = phase === "come" && step === 0 ? U.back(U.clamp(pt * 1.5 - i * .2, 0, 1)) : 1; g.fillStyle = "rgba(10,4,0,.45)"; g.beginPath(); g.ellipse(d.x, d.y + s * .43, s * .47, s * .10, 0, 0, 7); g.fill(); g.save(); g.translate(d.x, d.y + s * .5); g.scale(up * (1 + .03 * k), up * sy); g.drawImage(im, -s / 2, -s, s, s); g.restore();
        if (k > 0) P.add(g, () => { g.save(); g.translate(d.x, d.y - s * .315); g.scale(1, .42); P.glow(g, 0, 0, s * (.62 + .3 * (1 - k)), RGB[i], k); P.glow(g, 0, 0, s * .4, "255,240,200", k * .8); g.restore(); });
        if (flash[i] > 0) P.add(g, () => P.glow(g, d.x, d.y, s * .8, GOLD, .45 + .4 * Math.sin(time * 12)));
        const r = s * .185; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(d.x, d.y + s * .16 + 3, r, 0, 7); g.fill(); g.fillStyle = "#fff4d8"; g.beginPath(); g.arc(d.x, d.y + s * .16, r, 0, 7); g.fill(); g.lineWidth = r * .16; g.strokeStyle = "#e0a43a"; g.stroke(); g.font = "800 " + r * 1.35 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a1030"; g.fillText(q.k[i], d.x, d.y + s * .16 + r * .10);
      });
      if (step === 0 && first && phase === "play" && need(at, 0) && hold <= 0) { const d = G.drums[0], c = (time % .8) / .8; P.finger(g, d.x + d.s * .12, d.y - d.s * .26, c > .4, 1); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type !== "down" || phase === "end" || phase === "oops") return; const G = geo(), q = now(); if (q.do === "pick" && phase === "play") { const i = G.grid.findIndex(c => Math.hypot(px - c.x, py - c.y) < c.s * .52); if (i >= 0) { sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]; bad = -1; host.sound("pick"); return; } }
      const d = G.drums.findIndex(d => Math.abs(px - d.x) < d.s * .52 && Math.abs(py - d.y) < d.s * .54); if (d >= 0) tap(d);
    },
    key(k) { if (k === "ArrowLeft") tap(0); else if (k === "ArrowRight" && now().k.length > 1) tap(1); }, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, k: q.k, n: q.do === "play" ? q.l[at] : q.n || 0, at, bt, hold, hit, w: q.w || [], sel, right: q.right || "", moving: phase !== "play", drums: G.drums, grid: G.grid, lamp: G.lamp, y: G.y, low: G.low, need: q.do === "play" ? [need(at, 0), need(at, 1)] : [] }; }
  };
};
