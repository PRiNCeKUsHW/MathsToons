/* The same places drawn without WebGL 2, for old browsers. The light is simpler, the game is the same. */
MT.FlatWorld = function (canvas) {
  const g = canvas.getContext("2d"), Z0 = MT.World.Z0, css = (c, a) => "rgba(" + [0, 1, 2].map(i => Math.round(255 * Math.pow(Math.min(1, Math.max(0, c[i])), 1 / 2.2))).join() + "," + a + ")", lin = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2));
  let place = null, soft = null, stone = [150, 130, 110];
  const picture = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
  const glow = (x, y, r, c, a) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, css(c, a)); f.addColorStop(1, css(c, 0)); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const W = {
    flat: true, tex: {}, pics: {}, scale: 1, lin, eye: [0, 0, 0], palette() {}, holes(list, h) { h.tex = true; }, fillHoles() {}, forget(h) { if (h) h.tex = null; },
    async place(p) {
      const names = Object.keys(p.pictures), imgs = await Promise.all(names.map(n => picture(p.pictures[n]))); W.tex = {}; W.pics = {}; names.forEach((n, i) => { W.tex[n] = W.pics[n] = imgs[i]; }); place = p;
      soft = document.createElement("canvas"); soft.width = soft.height = 64; const q = soft.getContext("2d"); q.drawImage(W.pics.ground, 0, 0, 64, 64); // for the far ground
      if (W.pics.wall) { const c = document.createElement("canvas"); c.width = c.height = 1; const k = c.getContext("2d"); k.drawImage(W.pics.wall, 0, 0, 1, 1); stone = [...k.getImageData(0, 0, 1, 1).data].slice(0, 3); } return true;
    },
    get at() { return place; },
    px(p) { const v = W.view, k = W.f / p[2]; return { x: v.W / 2 + (p[0] - W.eye[0]) * k, y: v.hor + (W.h - p[1]) * k, k }; },
    begin(v) {
      W.f = v.road * Z0; W.view = v; W.h = (v.y - v.hor) / v.road; W.eye = [v.x || 0, v.time || 0, 0]; const b = W.pics.back, w = 2.8564 * W.f, h = w * b.height / b.width;
      g.drawImage(b, v.W / 2 - w / 2 - W.eye[0] * .06 * W.f, v.hor - h * 372 / 448, w, h);
    },
    ground(o) { // one thin strip after the other, as wide as it looks from here
      const v = W.view, t = W.pics.ground, S = 3, size = 1 / o.map[2]; g.fillStyle = css(place.floor, 1); g.fillRect(0, v.hor, v.W, W.h * W.f / 9 + 3);
      for (let y = v.hor; y < v.H; y += S) {
        const z = W.h * W.f / (y + S / 2 - v.hor); if (z > 9) continue; const k = W.f / z, w = size * k, u = (((z + o.map[1] * -size) / size) % 1 + 1) % 1, far = z > 3.2, p = far ? soft : t, n = p.height;
        let x = v.W / 2 - W.eye[0] * k; x -= Math.ceil(x / w) * w; for (; x < v.W; x += w) g.drawImage(p, 0, Math.min(n - 1, (1 - u) * n), p.width, 1, x, y, w + 1, S + 1);
      }
      const top = g.createLinearGradient(0, v.hor, 0, v.hor + (v.H - v.hor) * .34); top.addColorStop(0, css(place.floor, 1)); top.addColorStop(1, css(place.floor, 0)); g.fillStyle = top; g.fillRect(0, v.hor, v.W, (v.H - v.hor) * .34);
    },
    marbles(list, shadows) {
      for (const m of list) {
        if (shadows) { const s = place.sun, l = (m[1] + m[3] * .4) / s[1], p = W.px([m[0] - s[0] * l, 0, m[2] - s[2] * l]), r = m[3] * p.k; g.fillStyle = "rgba(20,12,16," + .34 * m[5] + ")"; g.beginPath(); g.ellipse(p.x, p.y, r * 1.1, r * .42, 0, 0, 7); g.fill(); continue; }
        const p = W.px(m), r = m[3] * p.k; g.globalAlpha = m[5]; MT.marble(g, p.x, p.y, r, m[4]); g.globalAlpha = 1; if (m[6] > .02) { g.globalCompositeOperation = "lighter"; glow(p.x, p.y, r * 1.5, lin(MT.COLORS[m[4] % 8]), Math.min(.8, m[6] * .6)); g.globalCompositeOperation = "source-over"; }
      }
    },
    wall(o) {
      const c = o.cell, a = W.px([-o.slab[0] * c, o.slab[1] * c, o.z]), b = W.px([o.slab[0] * c, 0, o.z]), w = b.x - a.x, h = b.y - a.y, k = c * a.k; g.save(); g.globalAlpha = o.solid === undefined ? 1 : o.solid;
      g.save(); g.beginPath(); if (g.roundRect) g.roundRect(a.x, a.y, w, h, k * .16); else g.rect(a.x, a.y, w, h); g.clip(); g.drawImage(W.pics.wall, a.x, a.y, w, w); const f = g.createLinearGradient(0, a.y, 0, b.y); f.addColorStop(0, "rgba(255,255,255,.12)"); f.addColorStop(1, "rgba(0,0,0,.35)"); g.fillStyle = f; g.fillRect(a.x, a.y, w, h); g.restore();
      for (const q of o.holes) { const r = k * .438 * (q.fresh ? o.open : 1); if (r < 1) continue; const p = W.px([q.x * c, (1.10 + q.row * o.rowH) * c, o.z]); g.fillStyle = "rgba(24,16,14,.82)"; g.strokeStyle = q.fresh ? o.warn && !q.fill ? "#ff4a3d" : "#fff" : MT.COLORS[q.ci]; g.lineWidth = k * .06; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); g.stroke(); } g.restore();
    },
    sprite(t, x, z, w, h, o) {
      if (!t) return; o = o || {}; const p = W.px([x, o.y || 0, z]), r = o.rect || [0, 0, 1, 1], x0 = Math.min(r[0], r[2]), W1 = w * p.k, H1 = h * p.k; g.save(); g.globalAlpha = Math.min(1, o.tint ? o.tint[3] : 1); g.translate(p.x, p.y); g.rotate(-(o.turn || 0)); if (r[0] > r[2]) g.scale(-1, 1);
      g.drawImage(t, x0 * t.width, r[1] * t.height, Math.abs(r[2] - r[0]) * t.width, (r[3] - r[1]) * t.height, -W1 / 2, -H1, W1, H1); g.restore();
    },
    puffs(list, kind) {
      if (kind) g.globalCompositeOperation = "lighter";
      for (const m of list) { const p = W.px(m), r = m[3] * p.k; if (kind === 1) { g.fillStyle = css(m[4] < 0 ? place.sunC : lin(MT.COLORS[m[4] % 8]), m[5]); g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); } else glow(p.x, p.y, r, kind ? m[4] < 0 ? [1, .58, .22] : lin(MT.COLORS[m[4] % 8]) : place.floor.map(c => c * 1.4 + .1), Math.min(1, m[5])); }
      g.globalCompositeOperation = "source-over";
    },
    beam(p, q, w, tint) { const A = W.px(p), B = W.px(q); g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (const [k, a] of [[1, .22], [.34, .8], [.10, 1]]) { g.strokeStyle = k < .2 ? "rgba(255,255,255," + Math.min(1, tint[3]) + ")" : css(tint, Math.min(1, a * tint[3])); g.lineWidth = w * A.k * k * 1.2; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); } g.restore(); },
    rocks(a) { // two triangles make one side of a piece
      for (let i = 0; i < a.length; i += 42) { const P = [0, 1, 2, 5].map(j => { const o = i + j * 7; return [a[o], a[o + 1], a[o + 2]]; }), s = P.map(p => W.px(p)); if ((s[1].x - s[0].x) * (s[2].y - s[0].y) - (s[1].y - s[0].y) * (s[2].x - s[0].x) < 0) continue;
        const u = [0, 1, 2].map(j => P[1][j] - P[0][j]), v = [0, 1, 2].map(j => P[2][j] - P[0][j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, e = .55 + .5 * Math.abs(n[1] / l) + .15 * n[0] / l;
        g.globalAlpha = a[i + 6]; g.fillStyle = "rgb(" + stone.map(c => Math.min(255, c * e) | 0).join() + ")"; g.beginPath(); s.forEach((p, j) => { if (j) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.fill(); } g.globalAlpha = 1;
    },
    veil() { const v = W.view, f = g.createRadialGradient(v.W / 2, v.H / 2, Math.min(v.W, v.H) * .45, v.W / 2, v.H / 2, Math.hypot(v.W, v.H) * .56); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,.42)"); g.fillStyle = f; g.fillRect(0, 0, v.W, v.H); }
  };
  return W;
};
