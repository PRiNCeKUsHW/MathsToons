/* Loading animation, less than a second. A light runs round the ring, the bulb in the logo switches on and its light opens
   the logo. Then the maths symbols fly out to their places and the kids jump in.
   On a slow network the light keeps running round until the logo has arrived.
   Everything here is a small picture that is painted once and then only moved about: on a first visit many
   graphics cards need seconds to get ready for masks, gradients and lines, but none for pictures. */
MT.splash = function (canvas, onReady) {
  const U = MT.util, cast = MT.cast, root = canvas.parentElement, TAU = Math.PI * 2;
  const LAP = .62, READY = .8; // seconds: the burst comes after one lap of the light, then the Play button
  const BULB = [.44, -.18]; // where the bulb is in the logo, in parts of its radius
  let t = 0, lap = 0, last = 0, raf = 0, step = 0, px = 0, py = 0, mx = 0, my = 0, playY = 0, loaded = false, sparks = [];
  const part = (a, d) => U.clamp((t - a) / d, 0, 1), out = k => 1 - Math.pow(1 - k, 3), image = file => { const im = new Image(); im.src = "img/" + file; return im; }, here = () => { loaded = true; };
  const LIGHT = image("light.webp"), logo = image("logo.webp"); const ready = logo.decode().then(here, here); // LIGHT: the running light with its tail, its head is on top

  /* A picture painted by the processor; 0, 0 is its middle and h is half of its size. put() draws it anywhere: r is its radius there, a how solid it is. */
  const sheet = (S, paint) => { const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = S; g.translate(S / 2, S / 2); g.lineCap = g.lineJoin = "round"; paint(g, S / 2); return c; };
  const later = [], soon = (S, paint) => { let c; const get = () => c || (c = sheet(S, paint)); later.push(get); return get; }; // painted one by one while the light runs its first lap
  function put(g, im, x, y, r, a, angle, stretch) {
    if (a < .004 || r <= 0) return; g.globalAlpha = Math.min(1, a); if (!angle && !stretch) return g.drawImage(im, x - r, y - r, r * 2, r * 2);
    const w = r * (stretch || 1); g.save(); g.translate(x, y); g.rotate(angle); g.drawImage(im, -w, -r, w * 2, r * 2); g.restore();
  }

  /* ---- maths symbols, chunky like the ones in the logo ---- */
  const SHAPE = {
    plus: [.6, g => { g.moveTo(-.66, 0); g.lineTo(.66, 0); g.moveTo(0, -.66); g.lineTo(0, .66); }],
    minus: [.6, g => { g.moveTo(-.66, 0); g.lineTo(.66, 0); }],
    times: [.56, g => { g.moveTo(-.52, -.52); g.lineTo(.52, .52); g.moveTo(.52, -.52); g.lineTo(-.52, .52); }],
    div: [.46, g => { g.moveTo(-.7, 0); g.lineTo(.7, 0); g.moveTo(0, -.68); g.lineTo(0, -.679); g.moveTo(0, .68); g.lineTo(0, .679); }],
    equal: [.44, g => { g.moveTo(-.6, -.34); g.lineTo(.6, -.34); g.moveTo(-.6, .34); g.lineTo(.6, .34); }],
    pi: [.32, g => { g.moveTo(-.82, -.38); g.quadraticCurveTo(-.66, -.64, -.3, -.62); g.lineTo(.82, -.62); g.moveTo(-.3, -.6); g.quadraticCurveTo(-.3, .3, -.58, .72); g.moveTo(.36, -.6); g.lineTo(.36, .36); g.quadraticCurveTo(.38, .78, .74, .62); }],
    root: [.27, g => { g.moveTo(-.86, .06); g.lineTo(-.56, -.04); g.lineTo(-.24, .7); g.lineTo(.2, -.7); g.lineTo(.88, -.7); }],
    triangle: [.27, g => { g.moveTo(0, -.72); g.lineTo(.78, .6); g.lineTo(-.78, .6); g.closePath(); }],
    percent: [.24, g => { g.moveTo(.46, -.7); g.lineTo(-.46, .7); for (const s of [-1, 1]) { g.moveTo(s * .54 + .2, s * .42); g.arc(s * .54, s * .42, .2, 0, 6.3); } }],
    infinity: [.28, g => { g.moveTo(0, 0); g.bezierCurveTo(.34, -.62, .95, -.52, .95, 0); g.bezierCurveTo(.95, .52, .34, .62, 0, 0); g.bezierCurveTo(-.34, -.62, -.95, -.52, -.95, 0); g.bezierCurveTo(-.95, .52, -.34, .62, 0, 0); }]
  };
  const HUE = { blue: ["#4d95ff", "#1c4fc9", "#a9d0ff"], yellow: ["#facc15", "#b97e00", "#fff0a3"], orange: ["#ff8a2b", "#b8430a", "#ffc793"], green: ["#3ddb74", "#12803a", "#a8f5c1"], pink: ["#ff5fa2", "#b01560", "#ffb8d7"], purple: ["#b79bff", "#6733cf", "#e0d3ff"] };
  // x, y (parts of the screen), size, symbol, colour, depth
  const WIDE = [[.07, .13, 1.2, "pi", "yellow", 1], [.2, .1, .8, "times", "pink", .6], [.135, .275, .8, "plus", "blue", .8], [.238, .385, .6, "percent", "purple", .4], [.29, .23, .66, "minus", "orange", .5],
    [.93, .13, 1.15, "div", "green", 1], [.8, .1, .8, "equal", "orange", .6], [.895, .275, .85, "root", "blue", .8], [.795, .235, .62, "infinity", "pink", .4], [.71, .23, .62, "triangle", "yellow", .5], [.335, .86, .55, "plus", "green", .4], [.665, .86, .55, "times", "purple", .4]];
  const TALL = [[.12, .06, 1.15, "pi", "yellow", 1], [.37, .034, .7, "times", "pink", .5], [.64, .036, .72, "equal", "orange", .5], [.88, .062, 1.1, "div", "green", 1], [.09, .5, .95, "plus", "blue", .8], [.91, .5, .9, "root", "purple", .8],
    [.07, .15, .55, "percent", "purple", .4], [.94, .155, .55, "minus", "pink", .4], [.1, .6, .6, "triangle", "orange", .5], [.9, .605, .66, "infinity", "yellow", .5]];
  const made = {}, symbol = (name, hue) => made[name + hue] || (made[name + hue] = soon(200, (g, h) => {
    const [w, path] = SHAPE[name], [main, dark, light] = HUE[hue], z = h * .78, face = g.createLinearGradient(0, -h * .72, 0, h * .72); face.addColorStop(0, light); face.addColorStop(.45, main); face.addColorStop(1, dark);
    const pass = (dy, lw, col) => { g.save(); g.translate(0, dy * h * 2); g.scale(z, z); g.beginPath(); path(g); g.restore(); g.lineWidth = lw * z; g.strokeStyle = col; g.stroke(); };
    pass(.05, w + .24, "#0f172a"); pass(-.015, w + .24, "#0f172a"); for (let i = 5; i > 0; i--) pass(-.015 + i * .012, w, dark); pass(-.015, w, face); g.globalAlpha = .55; pass(-.042, w * .18, "#fff");
  }));

  /* ---- chalk drawings at the back ---- */
  const CHALK = {
    corner: g => { g.moveTo(-1, 1); g.lineTo(-1, -1); g.lineTo(1, 1); g.closePath(); g.moveTo(-1, .74); g.lineTo(-.74, .74); g.lineTo(-.74, 1); },
    bars: g => { g.moveTo(-1, -1); g.lineTo(-1, 1); g.lineTo(1.1, 1); for (let i = 0; i < 4; i++) g.rect(-.8 + i * .46, .85 - (i + 1) * .4, .3, (i + 1) * .4); },
    cube: g => { g.rect(-1, -.5, 1.4, 1.4); g.moveTo(-1, -.5); g.lineTo(-.4, -1); g.lineTo(1, -1); g.lineTo(.4, -.5); g.moveTo(1, -1); g.lineTo(1, .4); g.lineTo(.4, .9); },
    pie: g => { g.arc(0, 0, 1, 0, 6.3); g.moveTo(0, -1); g.lineTo(0, 0); g.lineTo(.94, .34); },
    curve: g => { g.moveTo(-1, -1); g.lineTo(-1, 1); g.lineTo(1.1, 1); g.moveTo(-.85, -.7); g.quadraticCurveTo(0, 2.1, .85, -.7); }
  };
  const BACK = { wide: [["corner", .13, .23, 1.2], ["bars", .87, .24, 1.2], ["cube", .36, .1, .6], ["pie", .635, .1, .55], ["curve", .3, .62, .9], ["corner", .7, .64, .8]], tall: [["corner", .2, .13, 1], ["bars", .8, .12, 1], ["pie", .24, .57, .75], ["cube", .77, .565, .8], ["curve", .5, .78, .8]] };
  for (const k in CHALK) { const path = CHALK[k]; CHALK[k] = sheet(220, (g, h) => { const z = h / 1.25; g.scale(z, z); g.lineWidth = 3.2 / z; g.strokeStyle = "#d6e4ff"; g.beginPath(); path(g); g.stroke(); }); }
  const STAR = sheet(48, (g, h) => { g.fillStyle = "#cfe0ff"; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(0, 0, h, 0); g.quadraticCurveTo(0, 0, 0, h); g.quadraticCurveTo(0, 0, -h, 0); g.quadraticCurveTo(0, 0, 0, -h); g.fill(); });
  const STARS = Array.from({ length: 34 }, () => [Math.random(), Math.random() * .8, U.rand(2.2, 6), U.rand(0, 6.3)]);
  const HAZE = Array.from({ length: 18 }, (_, i) => [Math.random(), Math.random(), U.rand(.02, .075), U.rand(.3, 1), i % 5]); // lights far away, out of focus

  /* ---- light ---- */
  const disc = (S, stops) => sheet(S, (g, h) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, h); stops.forEach(([at, col]) => f.addColorStop(at, "rgba(" + col + ")")); g.fillStyle = f; g.fillRect(-h, -h, h * 2, h * 2); });
  const glow = (rgb, core) => disc(128, [[0, core + ",1"], [.16, rgb + ",.72"], [.42, rgb + ",.22"], [1, rgb + ",0"]]);
  const WARM = glow("255,206,84", "255,250,224"), COOL = glow("96,160,255", "150,196,255"), WHITE = glow("255,255,255", "255,255,255"), GLOWS = [WARM, WARM, glow("255,130,170", "255,235,242"), glow("120,230,160", "236,255,242"), COOL];
  const DARK = disc(256, [[0, "11,29,82,0"], [.07, "11,29,82,0"], [.19, "11,29,82,1"], [.68, "11,29,82,1"], [1, "11,29,82,0"]]); // the night round the bulb, with a hole for its light
  const RING = soon(512, (g, h) => { g.strokeStyle = "#ffe08a"; for (const [w, a] of [[.13, .1], [.08, .16], [.045, .35], [.016, 1]]) { g.globalAlpha = a; g.lineWidth = h * w; g.beginPath(); g.arc(0, 0, h * .9, 0, TAU); g.stroke(); } });
  const RAYS = soon(384, (g, h) => { // uneven, soft-edged beams
    const n = 240; g.fillStyle = "#fff"; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = Math.sin(a * 7 + 1) * .5 + Math.sin(a * 11 + 2.3) * .32 + Math.sin(a * 17 + .7) * .22; if (v <= 0) continue; g.globalAlpha = Math.min(1, v * v * 1.3); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, h, a, a + TAU / n * 1.3); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = "destination-in"; g.drawImage(disc(256, [[0, "0,0,0,1"], [.45, "0,0,0,.5"], [1, "0,0,0,0"]]), -h, -h, h * 2, h * 2);
  });

  /* ---- what happens when ---- */
  const STORY = [
    [LAP - .16, () => { cast.scene("splash", ["tara", "boy"]); for (const k of [cast.tara, cast.boy]) k.pose("cheer").mood("excited"); }],
    [LAP - .1, () => root.classList.add("day")], // the sky, in the style sheet
    [LAP, () => { if (!MT.calm) for (let i = 0; i < 60; i++) sparks.push({ a: U.rand(0, TAU), d: 1, v: U.rand(1.6, 5.2), s: U.rand(.5, 1.3), c: i % GLOWS.length, l: U.rand(.45, .95), t: 0 }); }],
    [READY, () => onReady()],
    [2.4, () => { cast.tara.pose("wave").mood("happy"); cast.boy.pose("point").mood("happy"); }]
  ];
  const BLINK = [[0, 0], [.05, .7], [.1, .3], [.2, 1]]; // the bulb: one blink, then on
  const lamp = () => { for (let i = 1; i < BLINK.length; i++) if (t < BLINK[i][0]) { const [a, x] = BLINK[i - 1], [b, y] = BLINK[i]; return U.lerp(x, y, (t - a) / (b - a)); } return 1; };

  function draw(dt) {
    const { g, W, H } = MT.fit(canvas), st = MT.stage(), { x: cx, y: cy, r: ring } = st.ring, base = st.wide ? Math.min(W, H) * .062 : Math.min(W * .066, H * .032), far = Math.max(W, H);
    const day = U.ease(part(LAP - .1, .42)), open = U.ease(part(.2, .5)), burst = part(LAP, .5), fade = 1 - burst; mx += (px - mx) * Math.min(1, dt * 4); my += (py - my) * Math.min(1, dt * 4);
    const lx = cx + mx * 8, ly = cy + my * 8 + Math.sin(t * 1.3) * ring * .012 * day, bx = lx + BULB[0] * ring, by = ly + BULB[1] * ring; g.clearRect(0, 0, W, H);

    g.globalCompositeOperation = "lighter";
    HAZE.forEach(([x, y, r, z, c], i) => put(g, GLOWS[c], x * W + mx * 40 * z, (((y - t * .012 * z) % 1 + 1) % 1) * H + my * 40 * z, r * far, (.05 + .05 * Math.sin(t * .8 + i * 2)) * (.3 + .7 * day)));
    if (day) { put(g, RAYS(), cx, cy, far * 1.05, .28 * day, t * .05 + 1); put(g, RAYS(), cx, cy, far * 1.3, .2 * day, 1.3 - t * .034); } put(g, COOL, cx, cy, ring * 2.3, .5 * day);
    g.globalCompositeOperation = "source-over";
    for (const [x, y, r, a] of STARS) put(g, STAR, x * W + mx * 6, y * H + my * 6, r, (.35 + .65 * Math.abs(Math.sin(t * 1.4 + a))) * (.28 + .42 * day));
    for (const [k, x, y, s] of st.wide ? BACK.wide : BACK.tall) put(g, CHALK[k], x * W + mx * 10, y * H + my * 10, s * base * 1.875, .05 + .15 * day);

    (st.wide ? WIDE : TALL).forEach(([x, y, s, name, hue, z], i) => { // out of the logo to their places
      const q = part(LAP - .05 + i * .012, .62); if (q <= 0) return; const e = out(q), X = x * W + mx * 26 * z + Math.sin(t * .9 + i * 2) * 5, Y = y * H + my * 26 * z + Math.cos(t * 1.2 + i) * 7, a = Math.atan2(Y - cy, X - cx), sx = cx + Math.cos(a) * ring * .6, sy = cy + Math.sin(a) * ring * .6, r = base * s * 1.28 * Math.max(0, U.back(Math.min(1, q * 1.2))), im = symbol(name, hue)();
      const at = (e, solid) => put(g, im, U.lerp(sx, X, e), U.lerp(sy, Y, e) - Math.sin(e * Math.PI) * ring * .14, r, solid, Math.sin(t * .8 + i * 1.3) * .16 + (i % 2 ? 1 : -1) * (1 - e) * 3.4);
      if (e < .97) { at(Math.max(0, e - .16), .16); at(Math.max(0, e - .08), .32); } at(e, 1);
    });

    if (loaded && logo.naturalWidth) { put(g, logo, lx, ly, ring * (.9 + .1 * U.back(part(.2, .6))), .1 + .9 * lamp()); put(g, DARK, bx, by, ring * 2.2 * U.lerp(1, 5.5, open), .92 * (1 - open)); }
    if (t < LAP && LIGHT.naturalWidth) put(g, LIGHT, lx, ly, ring * 1.2, 1, lap / LAP * TAU);

    g.globalCompositeOperation = "lighter";
    if (burst < 1) {
      put(g, WARM, bx, by, ring * U.lerp(.75, 1.5, open), lamp() * .75 * fade);
      if (t >= LAP) { put(g, RING(), lx, ly, ring * .985 / .9, fade); put(g, RING(), cx, cy, ring * (1 + out(burst) * 1.5) / .9, fade * fade * .75); put(g, WARM, cx, cy, ring * 2.9, fade * fade * .95); }
    }
    sparks = sparks.filter(p => (p.t += dt) < p.l); for (const p of sparks) { const k = 1 - p.t / p.l; p.d += p.v * dt * (.25 + k * .75); put(g, GLOWS[p.c], cx + Math.cos(p.a) * p.d * ring, cy + Math.sin(p.a) * p.d * ring + p.t * p.t * ring * .5, ring * .035 * p.s, k, p.a, 1 + p.v * k * 1.5); }
    if (t > 1.25 && !MT.calm) { // now and then a shine runs over the logo, and the ring twinkles
      const k = (t - 1.25) % 4.6 / .7, d = U.lerp(-1, 1, k); if (k < 1) put(g, WHITE, lx + Math.cos(.42) * d * ring * .95, ly + Math.sin(.42) * d * ring * .95, ring * .2, .6, .42 + TAU / 4, Math.sqrt(1 - d * d) * 4.7 + .01);
      for (let i = 0; i < 3; i++) { const c = t * .5 + i / 3, a = Math.floor(c) * 2.4 + i * 2.1, r = Math.sin(c % 1 * Math.PI) * ring * .017; for (const w of [0, TAU / 4]) put(g, WARM, lx + Math.cos(a) * ring * .985, ly + Math.sin(a) * ring * .985, r, 1, w, 7.5); }
    }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const h = st.wide ? 0 : Math.min(H * .3, W * .62), y = (cy + ring * 1.04 + H - h) / 2; if (Math.abs(y - playY) > .5) { playY = y; root.style.setProperty("--play-y", y + "px"); }
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000 || 0, .1); last = now; lap += dt;
    if (loaded || lap > 5) t += dt; // the bulb waits for the logo on a slow network, but not for ever
    while (step < STORY.length && t >= STORY[step][0]) STORY[step++][1]();
    draw(dt); if (later.length) later.shift()(); raf = requestAnimationFrame(loop);
  }
  const move = e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; };
  window.addEventListener("pointermove", move); for (const s of MT.stage().wide ? WIDE : TALL) symbol(s[3], s[4]);
  if (MT.calm) t = 1.2;
  raf = requestAnimationFrame(now => { // take over from the light that the style sheet draws, at the angle where it is now
    const a = root.getAnimations && root.getAnimations({ subtree: true })[0]; lap = a ? (a.currentTime || 0) / 1000 % LAP : 0; last = now; root.classList.add("ready"); loop(now);
  });
  return { loaded: ready, stop() { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); } };
};
