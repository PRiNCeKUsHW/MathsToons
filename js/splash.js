/* Loading animation. 36 marbles make a triangle, then a square (both are 36).
   The bulb gets the idea, and the MathsToons logo opens inside a ring of the same marbles. */
MT.splash = function (canvas, onReady) {
  const U = MT.util, N = 36, M = [], cast = MT.cast, bits = new MT.Bits(), logo = new Image(), root = canvas.parentElement; logo.src = "img/logo.webp";
  const OUT = 4.7, LOGO = 5.7, INK = "#0f172a";
  let t = 0, last = 0, raf = 0, step = 0, spin = 0, px = 0, py = 0, mx = 0, my = 0, playY = 0;
  for (let r = 0, i = 0; r < 8; r++) for (let j = 0; j <= r; j++, i++) M.push({ i, tx: j - r / 2, ty: (r - 3.5) * .87, row: r, c: r % 6, sx: i % 6 - 2.5, sy: (i / 6 | 0) - 2.5 });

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
  const HUE = { blue: ["#4d95ff", "#1c4fc9"], yellow: ["#facc15", "#b97e00"], orange: ["#ff8a2b", "#b8430a"], green: ["#3ddb74", "#12803a"], pink: ["#ff5fa2", "#b01560"], purple: ["#b79bff", "#6733cf"] };
  // x, y (parts of the screen), size, symbol, colour, depth
  const WIDE = [[.07, .13, 1.2, "pi", "yellow", 1], [.2, .1, .8, "times", "pink", .6], [.135, .275, .8, "plus", "blue", .8], [.238, .385, .6, "percent", "purple", .4], [.29, .23, .66, "minus", "orange", .5],
    [.93, .13, 1.15, "div", "green", 1], [.8, .1, .8, "equal", "orange", .6], [.895, .275, .85, "root", "blue", .8], [.795, .235, .62, "infinity", "pink", .4], [.71, .23, .62, "triangle", "yellow", .5], [.335, .86, .55, "plus", "green", .4], [.665, .86, .55, "times", "purple", .4]];
  const TALL = [[.12, .06, 1.15, "pi", "yellow", 1], [.37, .034, .7, "times", "pink", .5], [.64, .036, .72, "equal", "orange", .5], [.88, .062, 1.1, "div", "green", 1], [.09, .5, .95, "plus", "blue", .8], [.91, .5, .9, "root", "purple", .8],
    [.07, .15, .55, "percent", "purple", .4], [.94, .155, .55, "minus", "pink", .4], [.1, .6, .6, "triangle", "orange", .5], [.9, .605, .66, "infinity", "yellow", .5]];
  const sprites = {};
  function sprite(name, hue) {
    const k = name + hue; if (sprites[k]) return sprites[k]; const S = 200, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), [w, path] = SHAPE[name], [main, dark] = HUE[hue];
    const pass = (dy, lw, col) => { g.save(); g.translate(S / 2, S / 2 + dy * S); g.scale(S * .39, S * .39); g.beginPath(); path(g); g.restore(); g.lineWidth = lw * S * .39; g.strokeStyle = col; g.stroke(); };
    g.lineCap = g.lineJoin = "round"; pass(.045, w + .24, INK); pass(-.015, w + .24, INK); pass(.04, w, dark); pass(-.015, w, main); g.globalAlpha = .4; pass(-.04, w * .22, "#fff"); return sprites[k] = c;
  }
  /* ---- chalk drawings at the back ---- */
  const CHALK = {
    corner: g => { g.moveTo(-1, 1); g.lineTo(-1, -1); g.lineTo(1, 1); g.closePath(); g.moveTo(-1, .74); g.lineTo(-.74, .74); g.lineTo(-.74, 1); },
    bars: g => { g.moveTo(-1, -1); g.lineTo(-1, 1); g.lineTo(1.1, 1); for (let i = 0; i < 4; i++) g.rect(-.8 + i * .46, .85 - (i + 1) * .4, .3, (i + 1) * .4); },
    cube: g => { g.rect(-1, -.5, 1.4, 1.4); g.moveTo(-1, -.5); g.lineTo(-.4, -1); g.lineTo(1, -1); g.lineTo(.4, -.5); g.moveTo(1, -1); g.lineTo(1, .4); g.lineTo(.4, .9); },
    pie: g => { g.arc(0, 0, 1, 0, 6.3); g.moveTo(0, -1); g.lineTo(0, 0); g.lineTo(.94, .34); },
    curve: g => { g.moveTo(-1, -1); g.lineTo(-1, 1); g.lineTo(1.1, 1); g.moveTo(-.85, -.7); g.quadraticCurveTo(0, 2.1, .85, -.7); }
  };
  const BACK = { wide: [["corner", .13, .23, 1.2], ["bars", .87, .24, 1.2], ["cube", .36, .1, .6], ["pie", .635, .1, .55], ["curve", .3, .62, .9], ["corner", .7, .64, .8]], tall: [["corner", .2, .13, 1], ["bars", .8, .12, 1], ["pie", .24, .57, .75], ["cube", .77, .565, .8], ["curve", .5, .78, .8]] };
  const STARS = Array.from({ length: 34 }, () => [Math.random(), Math.random() * .8, U.rand(1.2, 3.4), U.rand(0, 6.3)]);

  /* ---- what the kids do, and when ---- */
  const kids = () => cast.scene("splash", ["tara", "boy"]);
  const STORY = [
    [.05, () => { kids(); cast.tara.pose("idle").mood("curious"); cast.boy.pose("raise").mood("excited"); }],
    [1.25, () => { cast.boy.pose("point"); cast.say("boy", "1 + 2 + 3 + … + 8 = 36"); }],
    [2.75, () => { cast.say(null); cast.boy.pose("idle").mood("curious"); cast.tara.mood("excited").pose("raise"); }],
    [3.3, () => { cast.tara.pose("point"); cast.say("tara", "6 × 6 = 36"); }],
    [4.6, () => { cast.say(null); cast.tara.pose("idle").mood("curious"); }],
    [OUT + .2, () => { cast.bulb.pose("cheer").mood("wow"); cast.bulb.glow = 1.35; cast.enter("bulb"); }],
    [LOGO, () => { kids(); const { ring } = MT.stage(); for (const k of [cast.tara, cast.boy]) k.pose("cheer").mood("excited").hop(); if (!MT.calm) bits.burst(ring.x, ring.y, 90, ["#facc15", "#ff8a2b", "#4d95ff", "#ff5fa2", "#3ddb74", "#fff"], Math.min(1000, ring.r * 5), Math.max(5, ring.r * .04)); }],
    [LOGO + .55, () => onReady()],
    [LOGO + 1.9, () => { cast.tara.pose("wave").mood("happy"); cast.boy.pose("point").mood("happy"); }]
  ];

  function draw(dt) {
    const { g, W, H } = MT.fit(canvas), st = MT.stage(), { x: cx, y: cy, r: ring } = st.ring, u = Math.min(W / 9.2, ring / 4), R = u * .49, rr = Math.PI * ring / N * .97, base = st.wide ? Math.min(W, H) * .062 : Math.min(W * .066, H * .032);
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .72); bg.addColorStop(0, "#2f6fe8"); bg.addColorStop(.5, "#1a409f"); bg.addColorStop(1, "#0d2461"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    mx += (px - mx) * Math.min(1, dt * 4); my += (py - my) * Math.min(1, dt * 4);

    for (const [x, y, r, a] of STARS) { const k = .35 + .65 * Math.abs(Math.sin(t * 1.4 + a)), X = x * W + mx * 6, Y = y * H + my * 6; g.globalAlpha = k * .7; g.fillStyle = "#cfe0ff"; g.beginPath(); g.moveTo(X, Y - r * 1.8); g.quadraticCurveTo(X, Y, X + r * 1.8, Y); g.quadraticCurveTo(X, Y, X, Y + r * 1.8); g.quadraticCurveTo(X, Y, X - r * 1.8, Y); g.quadraticCurveTo(X, Y, X, Y - r * 1.8); g.fill(); }
    g.globalAlpha = .2; g.strokeStyle = "#d6e4ff"; g.lineCap = g.lineJoin = "round";
    (st.wide ? BACK.wide : BACK.tall).forEach(([k, x, y, s], i) => { // drawn as if with chalk
      const p = U.clamp((t - i * .12) / 1.1, 0, 1), z = s * base * 1.5; if (p <= 0) return; g.save(); g.translate(x * W + mx * 10, y * H + my * 10); g.scale(z, z); g.lineWidth = 3 / z; g.setLineDash([9 * p, 9]); g.beginPath(); CHALK[k](g); g.stroke(); g.restore(); });
    g.globalAlpha = 1;

    const open = U.clamp((t - LOGO) / .5, 0, 1);
    if (open > 0) { // light rays behind the logo
      g.save(); g.translate(cx, cy); g.rotate(spin * .5); g.globalAlpha = .15 * open; g.fillStyle = "#ffe27a"; const L = Math.max(W, H); for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(L, -L * .1); g.lineTo(L, L * .1); g.fill(); } g.restore();
      if (logo.complete && logo.naturalWidth) { const s = Math.max(0, (ring - rr * 1.1) * U.back(open)); g.drawImage(logo, cx - s, cy - s, s * 2, s * 2); }
    }
    (st.wide ? WIDE : TALL).forEach(([x, y, s, name, hue, z], i) => {
      const inn = U.clamp((t - .25 - i * .09) / .45, 0, 1); if (inn <= 0) return; const party = U.clamp((t - LOGO) / .8, 0, 1), k = base * s * 1.28 * Math.max(0, U.back(inn)) * (1 + Math.sin(party * Math.PI) * .45);
      g.save(); g.translate(x * W + mx * 26 * z + Math.sin(t * .9 + i * 2) * 5, y * H + my * 26 * z + Math.cos(t * 1.2 + i) * 7); g.rotate(Math.sin(t * .8 + i * 1.3) * .16 + (i % 2 ? 1 : -1) * U.ease(party) * 6.2832); g.drawImage(sprite(name, hue), -k, -k, k * 2, k * 2); g.restore();
    });
    M.forEach(m => {
      const drop = U.clamp((t - .15 - m.row * .12 - (m.i % 3) * .025) / .42, 0, 1), land = t - .57 - m.row * .12, hop = land > 0 && land < .45 ? Math.abs(Math.sin(land * 14)) * u * .14 * (1 - land / .45) : 0;
      let x = cx + m.tx * u, y = U.lerp(-u * 2, cy + m.ty * u, drop * drop) - hop, r = R;
      const q = U.ease(U.clamp((t - 2.7 - m.i * .006) / .5, 0, 1)); x = U.lerp(x, cx + m.sx * u, q); y = U.lerp(y, cy + m.sy * u, q);
      const b = U.ease(U.clamp((t - OUT) / .7, 0, 1)); if (b > 0) { const a = m.i / N * 6.2832 + spin - (1 - b) * 2.2; x = U.lerp(x, cx + Math.cos(a) * ring, b); y = U.lerp(y, cy + Math.sin(a) * ring, b); r = U.lerp(R, rr, b); }
      MT.marble(g, x, y, r, m.c);
    });
    const flash = 1 - U.clamp((t - LOGO) / .4, 0, 1); if (t > LOGO && flash > 0) { const f = g.createRadialGradient(cx, cy, 0, cx, cy, ring * 1.6); f.addColorStop(0, "rgba(255,250,220," + flash + ")"); f.addColorStop(1, "rgba(255,240,160,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H); }
    bits.draw(g);
    const h = st.wide ? 0 : Math.min(H * .3, W * .62), y = st.wide ? (cy + ring + rr + H) / 2 : (cy + ring + rr + H - h) / 2; if (Math.abs(y - playY) > .5) { playY = y; root.style.setProperty("--play-y", y + "px"); }
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000 || 0, .05); last = now;
    if (!(t > LOGO - .1 && t < LOGO && !logo.complete)) t += dt; // wait for the logo on a slow network
    while (step < STORY.length && t >= STORY[step][0]) STORY[step++][1]();
    if (t < LOGO) { const { ring } = MT.stage(); cast.look(ring.x, ring.y); }
    if (t > OUT && !MT.calm) spin += dt * .16; bits.update(dt); draw(dt); raf = requestAnimationFrame(loop);
  }
  const skip = () => { if (t < LOGO - .1) { cast.say(null); step = STORY.findIndex(s => s[0] === LOGO); t = LOGO - .1; } };
  const move = e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; };
  root.addEventListener("pointerdown", skip); window.addEventListener("pointermove", move);
  if (MT.calm) { skip(); t = LOGO + .8; }
  raf = requestAnimationFrame(loop);
  return { stop() { cancelAnimationFrame(raf); root.removeEventListener("pointerdown", skip); window.removeEventListener("pointermove", move); cast.say(null); }, seek(s) { t = s; } };
};
