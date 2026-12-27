/* Levels that are seen straight from the front, so every angle on the screen is true.
   MT.Stage keeps the pictures of a place; MT.draw has the pens that all these levels share.
   Angles are in degrees, anticlockwise, 0 points to the right. */
(function () {
  const D = Math.PI / 180, TAU = Math.PI * 2, U = MT.util;
  const picture = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = bad; i.src = src; });

  MT.Stage = function () {
    const S = { front: true, pics: {}, scale: 1, at: null,
      async place(p) { const names = Object.keys(p.pictures), all = await Promise.all(names.map(n => picture(p.pictures[n]))); S.pics = {}; names.forEach((n, i) => { S.pics[n] = all[i]; }); S.at = p; return true; } };
    return S;
  };

  const lights = {}, strips = {};
  function strip(rgb) { // the light of a beam from side to side, painted once per colour
    if (strips[rgb]) return strips[rgb]; const c = document.createElement("canvas"); c.width = 4; c.height = 128; const g = c.getContext("2d"); for (let y = 0; y < 128; y++) { const d = Math.abs(y - 63.5) / 64; g.fillStyle = "rgba(" + rgb + "," + (.30 * Math.pow(1 - d, 2.4) + .85 * Math.exp(-d * d * 90)).toFixed(4) + ")"; g.fillRect(0, y, 4, 1); } return strips[rgb] = c;
  }
  function light(rgb) { // a soft round light, painted once per colour
    if (lights[rgb]) return lights[rgb]; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++) { const t = i / 12; f.addColorStop(t, "rgba(" + rgb + "," + (Math.pow(1 - t, 2.6) * (1 - .15 * t)).toFixed(4) + ")"); } g.fillStyle = f; g.fillRect(0, 0, 128, 128); return lights[rgb] = c;
  }
  const P = MT.draw = {
    D, TAU,
    at: (x, y, r, a) => ({ x: x + Math.cos(a * D) * r, y: y - Math.sin(a * D) * r }),
    /* the angle of a point seen from x, y: 0 to 360 */
    angle: (x, y, px, py) => (Math.atan2(y - py, px - x) / D + 360) % 360,
    /* everything drawn inside adds light */
    add(g, f) { g.save(); g.globalCompositeOperation = "lighter"; f(); g.restore(); },
    glow(g, x, y, r, rgb, a) { if (a <= .003 || r <= 0) return; const was = g.globalAlpha; g.globalAlpha = Math.min(1, a); g.drawImage(light(rgb), x - r, y - r, r * 2, r * 2); g.globalAlpha = was; },
    line(g, x0, y0, x1, y1, w, c) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); },
    /* a line made of light */
    ray(g, x0, y0, x1, y1, w, rgb, a) { const l = Math.hypot(x1 - x0, y1 - y0); if (l < .5) return; P.add(g, () => { g.save(); g.globalAlpha = Math.min(1, a); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.drawImage(strip(rgb), 0, 0, 4, 128, 0, -w * 6, l, w * 12); g.restore(); g.lineCap = "round"; P.line(g, x0, y0, x1, y1, w * .85, "rgba(255,253,240," + .95 * Math.min(1, a) + ")"); }); },
    head(g, x, y, dir, s, c) { const a = P.at(x, y, s, dir), b = P.at(x, y, s, dir + 140), d = P.at(x, y, s, dir - 140), m = P.at(x, y, s * .25, dir + 180); g.fillStyle = c; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(m.x, m.y); g.lineTo(d.x, d.y); g.fill(); },
    /* the opening of an angle, from one arm to the other */
    wedge(g, x, y, r, from, to, rgb, a, w) {
      g.save(); g.fillStyle = "rgba(" + rgb + "," + .22 * a + ")"; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -from * D, -to * D, true); g.fill(); g.lineCap = "round";
      for (const [k, b] of [[3.4, .14], [2, .28], [1, 1]]) { g.lineWidth = (w || 4) * k; g.strokeStyle = "rgba(" + rgb + "," + b * a + ")"; g.beginPath(); g.arc(x, y, r, -from * D, -to * D, true); g.stroke(); } g.restore();
    },
    /* the small square of a right angle */
    corner(g, x, y, r, from, rgb, a, w) { const p = P.at(x, y, r, from), q = P.at(x, y, r, from + 90), m = P.at(x, y, r * 1.4142, from + 45); g.save(); g.lineJoin = "round"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(m.x, m.y); g.lineTo(q.x, q.y); for (const [k, b] of [[3, .2], [1, 1]]) { g.lineWidth = (w || 4) * k; g.strokeStyle = "rgba(" + rgb + "," + b * a + ")"; g.stroke(); } g.restore(); },
    /* words on a picture: a dark edge keeps them readable on any ground */
    tag(g, s, x, y, size, c, edge) { g.font = "800 " + size + "px " + MT.FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * .30; g.strokeStyle = edge || "rgba(6,12,34,.62)"; g.strokeText(s, x, y + size * .06); g.fillStyle = c || "#fff"; g.fillText(s, x, y + size * .06); },
    /* a box with round corners: only the path */
    round(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); else g.rect(x, y, w, h); },
    /* a dark plate with light on its upper edge, to put numbers on */
    plate(g, x, y, w, h, r, a) { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, "rgba(22,34,72," + a + ")"); f.addColorStop(1, "rgba(7,13,36," + a + ")"); g.fillStyle = "rgba(0,0,0,.22)"; P.round(g, x + 1, y + 5, w, h, r); g.fill(); g.fillStyle = f; P.round(g, x, y, w, h, r); g.fill(); g.lineWidth = 1.5; g.strokeStyle = "rgba(190,212,255,.20)"; g.stroke(); },
    num: n => String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,"),
    /* fills the screen; ax, ay (0 to 1) say which part stays when something has to be cut off */
    cover(g, im, W, H, ax, ay, zoom) { const k = Math.max(W / im.width, H / im.height) * (zoom || 1), w = im.width * k, h = im.height * k, x = (W - w) * (ax === undefined ? .5 : ax), y = (H - h) * (ay === undefined ? .5 : ay); g.drawImage(im, x, y, w, h); return { x, y, k, w, h }; },
    /* the part of the screen that no bar covers; low: room kept for the question */
    area(host, low) { const W = host.W, H = host.H, side = H < 561 && W > H; return side ? { side, x: 0, y: 12, w: W, h: H - 12 - (low ? 96 : 20) } : { side, x: 0, y: 122, w: W, h: H - 122 - (low ? Math.min(196, H * .27) : 30) }; },
    /* a finger that shows what to do */
    finger(g, x, y, down, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(255,255,255," + (down ? .92 : .5) + ")"; g.strokeStyle = "rgba(10,27,71,.55)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, down ? 15 : 19, 0, 7); g.fill(); g.stroke(); if (down) { g.strokeStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(x, y, 25, 0, 7); g.stroke(); } g.restore(); }
  };
  /* sparks that fly off when something is right */
  P.Sparks = class {
    constructor() { this.a = []; }
    burst(x, y, n, rgb, power) { if (MT.calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const t = U.rand(0, TAU), v = U.rand(.2, 1) * power; this.a.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, r: U.rand(4, 11), c: rgb, t: 0, l: U.rand(.5, 1.1) }); } }
    update(dt) { for (const p of this.a) { p.t += dt; p.vx *= Math.exp(-dt * 2.2); p.vy = p.vy * Math.exp(-dt * 2.2) + 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.a = this.a.filter(p => p.t < p.l); }
    draw(g) { if (this.a.length) P.add(g, () => { for (const p of this.a) { const k = 1 - p.t / p.l; P.glow(g, p.x, p.y, p.r * (1 + k), p.c, k); P.glow(g, p.x, p.y, p.r * .5, "255,255,255", k); } }); }
  };
})();
