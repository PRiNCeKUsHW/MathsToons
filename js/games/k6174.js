/* The 6174 machine: biggest number minus smallest number, again and again. Four digits that are not all the same end at 6174. */
MT.games.k6174 = function (host) {
  const U = MT.util, P = MT.draw, pics = host.world.pics, GOLD = "255,206,110", RED = "255,96,110", sparks = new P.Sparks(), pick = a => a[Math.random() * a.length | 0], four = n => String(n).padStart(4, "0"), up = n => [...four(n)].sort().join(""), down = n => [...up(n)].reverse().join(""), turnOf = n => +down(n) - +up(n);
  let step = -1, phase = "", pt = 0, time = 0, part = 0, bad = null, press = null, dead = false, spin = 0, run = 0;
  const R = { in: null, big: null, small: null, out: null }; // four rows of drums

  /* a start that needs exactly three rounds, with no 0 on the way */
  const chain = (() => { for (;;) { const n = +U.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).join(""), a = turnOf(n), b = turnOf(a); if (a !== 6174 && b !== 6174 && turnOf(b) === 6174 && !/0/.test("" + a + b) && a > 999 && b > 999 && down(n) !== String(n)) return [n, a, b, 6174]; } })();
  const same = ri => String(ri).repeat(4), plan = [
    { do: "fill", round: 0, parts: ["big"], secs: 35, title: "Make the biggest number" },
    { do: "fill", round: 0, parts: ["small"], secs: 35, title: "Now the smallest" },
    { do: "minus", round: 0, secs: 60, title: "Biggest take away smallest" },
    { do: "fill", round: 1, parts: ["big", "small"], secs: 50, title: "Round 2: do it again" },
    { do: "minus", round: 2, secs: 60, title: "Round 3: what comes out?" },
    { do: "odd", round: 3, secs: 40, title: "Which one gets stuck?" }
  ], now = () => plan[step], num = n => String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,");

  const row = (s, gap) => ({ d: [...String(s)].map((c, i) => ({ c, from: "", t: gap ? 1 : 0, wait: i * .09 })) }), blank = () => row("????", true);
  const want = () => now().parts[part] === "big" ? down(chain[now().round]) : up(chain[now().round]), cur = () => R[now().parts[part]], at = () => cur().d.findIndex(d => d.c === "?");
  /* which of the four digits is already used */
  function used() { const q = now(), u = [0, 0, 0, 0].map(() => false); if (q.do !== "fill" || !R.in) return u; const d = [...four(chain[q.round])]; for (const x of cur().d) if (x.c !== "?") { const i = d.findIndex((c, k) => c === x.c && !u[k]); if (i >= 0) u[i] = true; } return u; }

  function geo() {
    const W = host.W, H = host.H, A = P.area(host, true), side = A.side, cols = side || W > H * 1.05; let w, h, X, Y; if (side) { const k = Math.max(0, 66 - A.y); A.y += k; A.h -= k - 6; }
    if (cols) { h = Math.min(A.h / 2.24, 168); w = Math.min(h * .8, (Math.min(W, 1240) - 90) / 9.4); h = w / .8; const l = W / 2 - w * 2.55, r = W / 2 + w * 2.55, t = A.y + (A.h - h * 2.14) / 2 + h / 2; X = { in: l, out: l, big: r, small: r }; Y = { in: t, out: t + h * 1.14, big: t, small: t + h * 1.14 }; }
    else { h = Math.min(A.h / 4.62, 128); w = Math.min(h * .8, (W - 74) / 4.3); h = Math.min(h, w / .8); const t = A.y + (A.h - h * 4.5) / 2 + h * .5; X = { in: W / 2 + 14, big: W / 2 + 14, small: W / 2 + 14, out: W / 2 + 14 }; Y = { in: t, big: t + h * 1.17, small: t + h * 2.32, out: t + h * 3.49 }; }
    return { W, H, side, cols, w, h, X, Y, x: (k, i) => X[k] + (i - 1.5) * w * 1.03 };
  }

  /* ---- the steps ---- */
  function load(round) { R.in = row(four(chain[round])); R.big = blank(); R.small = blank(); R.out = null; host.sound("clack"); }
  function begin(again) {
    const q = now(); pt = 0; bad = null; press = null; part = 0; phase = "play"; host.pips(plan.length, step); host.eq(q.title);
    if (q.do === "fill") { if (q.parts[0] === "big") load(q.round); else R.small = blank(); tell(); host.clock.start(q.secs, late); }
    else if (q.do === "minus") {
      const n = chain[q.round], B = +down(n), S = +up(n), v = B - S; if (!R.in || q.round === 2 && !again) { load(q.round); R.big = row(down(n)); R.small = row(up(n)); } if (!R.out) R.out = blank(); const w = U.shuffle([v + 10, v - 10, v + 100, v - 100, v + 90, v - 90].filter(x => x > 999 && x < 9999)).slice(0, 2);
      host.ask(num(B) + " \u2212 " + num(S) + " = ?", U.shuffle([v, ...w]).map(num), num(v), t => { const x = +t.replace(/,/g, ""); return "Add back: " + num(S) + " + " + num(x) + " = " + num(S + x) + ", not " + num(B) + "."; }, () => { R.out = row(v); go(v === 6174 ? "6174! Put it in again and you get 6174 again." : v + " comes out. It goes in again."); }, q.secs);
    } else {
      R.in = row("6174"); R.big = row("7641"); R.small = row("1467"); R.out = row("6174"); const d = ri(2, 9), s = same(d), o = [s, s.slice(0, 3) + (d - 1), pick(["1000", "2025", "3087", "5005", "1234"])];
      host.ask("Almost every number ends at 6174. Which one never does?", U.shuffle(o), s, v => v + ": " + down(v) + " \u2212 " + up(v) + " = " + turnOf(+v) + ". It goes on to 6174.", () => { R.in = row(s); R.big = row(s); R.small = row(s); R.out = row("0000"); go(s + " \u2212 " + s + " = 0. All its digits are the same!"); }, q.secs);
    }
  }
  const ri = (a, b) => a + (Math.random() * (b - a + 1) | 0);
  const tell = () => { const q = now(); host.toast(q.parts[part] === "big" ? step ? "Biggest number first: tap the digits in order." : "Use all four digits. Tap them in order to make the biggest number." : step === 1 ? "Same digits. Now make the smallest number." : "And now the smallest number.", false, 0); };
  const late = () => { host.mistake(); host.sound("wrong"); phase = "oops"; press = null; host.oops("Time's up!", "Have one more go.", () => begin(true), true); };
  function go(t) { phase = "yes"; pt = 0; run = 1; host.sound("roll"); host.toast(t, false, 0); }
  function put(i) {
    const q = now(), c = four(chain[q.round])[i], k = at(), w = want(), r = cur(); if (k < 0 || used()[i]) return;
    if (c !== w[k]) { host.mistake(); host.sound("wrong"); host.say("oops"); bad = { k, i, t: 2.2, c }; phase = "bad"; const b = q.parts[part] === "big"; host.toast("Oops! " + w[k] + " is " + (b ? "bigger" : "smaller") + " than " + c + ". The " + (b ? "biggest" : "smallest") + " digit left goes first.", true, 0); return; }
    r.d[k] = { c, from: "?", t: 0, wait: 0 }; host.sound("tick"); if (at() >= 0) return; if (part + 1 < q.parts.length) { part++; host.sound("right"); tell(); return; }
    const f = host.clock.stop(); host.sound("right"); host.say(f < .4 ? "fast" : "good"); const n = chain[q.round]; if (q.parts.length > 1) { R.out = row(turnOf(n)); R.out.d.forEach(d => { d.wait += .7; }); go(num(+down(n)) + " \u2212 " + num(+up(n)) + " = " + num(turnOf(n)) + ". Once more!"); } else { phase = "yes"; pt = 0; run = .4; host.toast((q.parts[0] === "big" ? "Biggest: " : "Smallest: ") + num(+w) + ".", false, 0); }
  }
  const next = () => { step++; begin(); };

  /* ---- drawing ---- */
  let back = null; function gears(g, G) { const { W, H, cols } = G, a = spin, s = Math.min(W, H); const put = (im, x, y, r, t) => { g.save(); g.translate(x, y); g.rotate(t); g.drawImage(im, -r, -r, r * 2, r * 2); g.restore(); }; g.save(); g.globalAlpha = .9; put(pics.geara, cols ? W * .035 : W * .02, H * .58, s * .20, a); put(pics.gearb, cols ? W * .965 : W * .98, H * .34, s * .17, -a * 1.2); put(pics.gearc, cols ? W * .985 : W, H * .60, s * .12, a * 1.7); put(pics.gearb, cols ? W * .02 : 0, H * .27, s * .12, -a * 1.7 + .2); g.restore(); }
  function drum(g, x, y, w, h, d, hot, dim) {
    g.drawImage(pics.drum, x - w / 2, y - h / 2, w, h); const t = U.clamp(d.t, 0, 1), k = U.ease(t), cy = y + h * .012, hh = h * .36; if (hot) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = hot; g.fillRect(x - w * .285, y - h * .378, w * .57, h * .756); g.restore(); }
    g.save(); g.beginPath(); g.rect(x - w * .29, y - h * .378, w * .58, h * .756); g.clip(); g.font = "800 " + h * .56 + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; const say = (c, o) => { if (!c) return; const s = Math.cos(U.clamp(o / hh, -1, 1) * 1.45); if (s < .05) return; g.save(); g.translate(x, cy + o); g.scale(1, s); g.globalAlpha = dim ? .25 : 1; g.fillStyle = c === "?" ? "#c2410c" : "#1b2450"; g.fillText(c, 0, h * .03); g.restore(); };
    if (t < 1) { const n = MT.calm ? 1 : 5, z = k * n, i = Math.floor(z), f = z - i, c = j => j <= 0 ? d.from : j >= n ? d.c : String((+d.c + n - j) % 10 || 0); say(c(i), f * hh * 1.25); say(c(i + 1), (f - 1) * hh * 1.25); } else say(d.c, 0); g.restore();
  }

  next();
  return {
    update(dt) {
      time += dt; pt += dt; sparks.update(dt); run = Math.max(0, run - dt * .45); if (!MT.calm) spin += dt * (.10 + 3.2 * run); for (const k in R) if (R[k]) for (const d of R[k].d) { if (d.wait > 0) d.wait -= dt; else if (d.t < 1) d.t = Math.min(1, d.t + dt * 1.7); }
      if (bad && (bad.t -= dt) <= 0) { bad = null; if (phase === "bad") { phase = "play"; tell(); } }
      if (phase === "yes") { const q = now(), only = q.do === "fill" && q.parts.length < 2; if (!q.lit && pt > (only ? .1 : .9)) { q.lit = true; const G = geo(), k = only ? q.parts[0] : "out"; for (let i = 0; i < 4; i++) sparks.burst(G.x(k, i), G.Y[k] - G.h * .4, 8, GOLD, 170); if (!only) host.sound("fill", 6); } if (pt > (only ? 1.7 : step === 5 || step === 4 ? 4.0 : 3.4)) { if (step + 1 < plan.length) next(); else { phase = "end"; if (!dead) host.win("7641 \u2212 1467 = 6174"); } } }
    },
    draw(g) {
      const G = geo(), q = now(), { W, H, w, h, cols } = G; g.clearRect(0, 0, W, H); P.cover(g, pics.wall, W, H, .5, .5); gears(g, G); const u = used(), act = phase === "play" || phase === "bad";
      const v = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .25, W / 2, H * .45, Math.max(W, H) * .75); v.addColorStop(0, "rgba(4,10,20,0)"); v.addColorStop(1, "rgba(4,8,18,.72)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const z = Math.max(13, Math.min(20, h * .17)), name = { in: "Digits", big: "Biggest", small: "Smallest", out: "Comes out" };
      for (const k of ["in", "big", "small", "out"]) { const r = R[k] || (k === "out" ? blank() : null); if (!r) continue; const y = G.Y[k], x0 = G.x(k, 0) - w * .55, pw = w * 4.2; g.fillStyle = "rgba(3,12,22,.55)"; g.beginPath(); const X = x0 - (cols ? 8 : 28), WW = pw + (cols ? 16 : 34); g.roundRect ? g.roundRect(X, y - h * .55, WW, h * 1.10, 14) : g.rect(X, y - h * .55, WW, h * 1.10); g.fill();
        const on = q.do === "fill" && act && q.parts[part] === k; r.d.forEach((d, i) => { const wrong = bad && (on && bad.k === i || k === "in" && bad.i === i), here = on && i === at(); drum(g, G.x(k, i), y - (k === "in" && press === i ? 3 : 0), w, h, d, wrong ? "rgba(255,120,130," + (.65 + .35 * Math.sin(time * 10)) + ")" : here ? "rgba(255,206,96," + (.75 + .25 * Math.sin(time * 5)) + ")" : k === "in" && q.do === "fill" && act && !u[i] ? "#ffe9b0" : phase === "yes" && k === "out" && pt > .9 ? "#ffd77a" : null, k === "in" && u[i]); });
        g.save(); g.fillStyle = "#ffe2a4"; g.font = "800 " + z + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; if (cols && w > 60) { g.translate(k === "in" || k === "out" ? X - z * .8 : X + WW + z * .8, y); g.rotate(k === "in" || k === "out" ? -Math.PI / 2 : Math.PI / 2); } else if (cols) { g.translate(k === "in" || k === "out" ? X - z * .7 : X + WW + z * .7, y); g.rotate(k === "in" || k === "out" ? -Math.PI / 2 : Math.PI / 2); } else { g.translate(X + 14, y); g.rotate(-Math.PI / 2); } g.fillText(name[k], 0, 0); g.restore();
        if (k === "small" && !(cols)) P.tag(g, "\u2212", W - 16, y, 30, "#ffd77a", "rgba(8,16,40,.8)"); if (k === "small" && cols) P.tag(g, "\u2212", X - 4, y - h * .57, 40, "#ffd77a", "rgba(8,16,40,.8)"); if (k === "out" && !cols) P.tag(g, "=", W - 16, y, 30, "#ffd77a", "rgba(8,16,40,.8)"); }
      if (step === 0 && phase === "play" && !R.big.d.some(d => d.c !== "?") && pt > 1.2) { const i = [...four(chain[0])].indexOf(want()[0]), c = (pt % 2) / 2; P.finger(g, G.x("in", i) + w * .1, G.Y.in + h * .2, c > .3 && c < .6, Math.min(1, c * 8, (1 - c) * 6)); }
      sparks.draw(g);
    },
    pointer(type, px, py) {
      if (type === "up" || type === "cancel") { const i = press; press = null; if (type === "up" && i !== null && phase === "play" && now().do === "fill") put(i); return; } if (type !== "down" || phase !== "play" || now().do !== "fill") return; const G = geo(), i = [0, 1, 2, 3].findIndex(i => Math.abs(px - G.x("in", i)) < G.w * .52 && Math.abs(py - G.Y.in) < G.h * .56); if (i >= 0 && !used()[i]) { press = i; host.sound("tap"); }
    },
    key() {}, late, stop() { dead = true; },
    get state() { const G = geo(), q = now(); return { phase, step, do: q.do, chain, moving: phase !== "play", w: G.w, h: G.h, top: G.Y.in - G.h * .55, low: G.Y.out + G.h * .55, left: G.x("in", 0) - G.w * .5, rightmost: G.x("big", 3) + G.w * .5, digits: q.do === "fill" ? [...four(chain[q.round])] : [], used: used(), need: q.do === "fill" && at() >= 0 ? want()[at()] : "", pads: [0, 1, 2, 3].map(i => ({ x: G.x("in", i), y: G.Y.in })), right: q.do === "minus" ? num(turnOf(chain[q.round])) : "" }; }
  };
};
