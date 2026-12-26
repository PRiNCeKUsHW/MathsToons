/* Shared tools: saving, marbles and small maths helpers. */
(function () {
  const U = MT.util = {
    lerp: (a, b, t) => a + (b - a) * t,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    ease: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
    rand: (a, b) => a + Math.random() * (b - a),
    shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };
  MT.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  MT.FONT = '"Baloo 2", "Nunito", "Trebuchet MS", sans-serif';

  /* ---- saving (stays in this browser) ---- */
  const KEY = "mathstoons.v1";
  let data = { stars: {}, best: {}, mute: false };
  try { data = Object.assign(data, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* private mode: play without saving */ }
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* same */ } };
  MT.save = {
    stars: id => data.stars[id] || 0,
    setStars(id, n) { if (n > (data.stars[id] || 0)) { data.stars[id] = n; write(); } },
    /* best time in seconds; says whether this one is a new best */
    best: id => data.best[id] || 0,
    setBest(id, s) { const was = data.best[id]; if (was && was <= s) return false; data.best[id] = s; write(); return !!was; },
    get mute() { return data.mute; },
    set mute(v) { data.mute = v; write(); }
  };

  /* ---- marbles, drawn once per colour and then reused ---- */
  MT.COLORS = ["#ffb81c", "#ec3b7a", "#8bd450", "#35b8f0", "#ff7a2f", "#b48cff", "#f6f9ff", "#19c9a5"];
  const DARK = ["#a86200", "#8d0f43", "#3c8212", "#0a5f94", "#a33a00", "#5a36b0", "#8ea6dd", "#047a63"];
  const cache = {};
  function sprite(ci, eyes) {
    const k = ci + (eyes ? "e" : "");
    if (cache[k]) return cache[k];
    const S = 128, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), R = S / 2 - 1;
    const base = g.createRadialGradient(S * .4, S * .34, R * .1, S / 2, S / 2, R);
    base.addColorStop(0, MT.COLORS[ci]); base.addColorStop(.55, MT.COLORS[ci]); base.addColorStop(1, DARK[ci]);
    g.fillStyle = base; g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.fill();
    g.save(); g.clip(); g.globalAlpha = .28; g.strokeStyle = "#fff"; g.lineWidth = S * .1; g.lineCap = "round";
    g.beginPath(); g.moveTo(S * .08, S * .74); g.bezierCurveTo(S * .4, S * .98, S * .58, S * .5, S * .98, S * .72); g.stroke(); g.restore();
    g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(S * .3, S * .2, S * .1, S * .055, -.6, 0, 7); g.fill();
    if (eyes) for (const x of [.36, .64]) {
      g.fillStyle = "#fff"; g.beginPath(); g.arc(S * x, S * .46, S * .135, 0, 7); g.fill();
      g.fillStyle = "#0a1b47"; g.beginPath(); g.arc(S * x, S * .44, S * .068, 0, 7); g.fill();
    }
    return cache[k] = c;
  }
  MT.marble = (g, x, y, r, ci, eyes) => { if (r > .3) g.drawImage(sprite(ci % MT.COLORS.length, eyes), x - r, y - r, r * 2, r * 2); };

  /* ---- canvas sized for the real screen pixels ---- */
  MT.fit = function (canvas, softer) {
    const d = Math.min(window.devicePixelRatio || 1, 2) * (softer || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const g = canvas.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  };
  MT.text = function (g, s, x, y, size, color, align) {
    g.font = "800 " + size + "px " + MT.FONT; g.textAlign = align || "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(s, x, y + size * .06);
  };

  /* ---- sparks and broken pieces ---- */
  MT.Bits = class {
    constructor() { this.a = []; }
    burst(x, y, n, colors, power, size) {
      for (let i = 0; i < n; i++) { const t = U.rand(0, 6.28), v = U.rand(.25, 1) * power;
        this.a.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - power * .35, r: U.rand(.4, 1) * size, c: colors[i % colors.length], a: U.rand(0, 6), w: U.rand(-9, 9), t: 0, l: U.rand(.6, 1.2) }); }
    }
    update(dt) { for (const p of this.a) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; } this.a = this.a.filter(p => p.t < p.l); }
    draw(g) { for (const p of this.a) { g.save(); g.globalAlpha = 1 - Math.pow(p.t / p.l, 3); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4); g.restore(); } }
  };
})();
