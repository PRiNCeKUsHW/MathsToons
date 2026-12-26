/* Brings the characters to life: arms, blinking, looking, talking.
   MT.Character is one character. MT.cast is the stage at the bottom of the screen. */
(function () {
  const U = MT.util;
  // left shoulder, left elbow, right shoulder, right elbow, head tilt (degrees)
  const KID = { idle: [10, -10, -10, 10, 0], raise: [10, -10, -165, -10, -4], wave: [10, -10, -146, -18, 5], point: [115, 14, -10, 10, -5], cheer: [150, 22, -150, -22, 0], shrug: [42, 100, -42, -100, 6] };
  const BULB = { idle: [30, -30], point: [30, -150], cheer: [150, -150], think: [30, -100] };
  const JOINTS = {
    boy: { "102 398": 0, "102 486": 1, "298 398": 2, "298 486": 3, "200 320": 4 },
    tara: { "102 394": 0, "102 484": 1, "298 394": 2, "298 484": 3, "200 310": 4 }
  };
  let uid = 0;

  MT.Character = class {
    constructor(who, flip) {
      const id = "b" + (++uid) + "-";
      this.who = who; this.flip = !!flip; this.p = "idle"; this.face = "happy"; this.shown = "happy"; this.talking = false; this.lx = this.ly = 0; this.hopAt = -9; this.glow = 1; this.seed = uid * 1.7;
      this.el = document.createElement("div"); this.el.className = "char"; this.el.setAttribute("aria-hidden", "true"); this.el.innerHTML = MT.DRAWINGS[who].replace(/bulb-(?=glass|glow)/g, id);
      const svg = this.svg = this.el.firstElementChild; if (flip) svg.style.transform = "scaleX(-1)";
      this.faces = {};
      svg.querySelectorAll("[data-face]").forEach(g => {
        this.faces[g.dataset.face] = { g, eyes: [...g.querySelectorAll("g[transform]")].filter(e => /^translate\(0 \d+\) scale/.test(e.getAttribute("transform")))
          .map(e => ({ e, y: /\d+(?=\))/.exec(e.getAttribute("transform"))[0], pupils: [...e.querySelectorAll("circle")].slice(who === "bulb" ? 1 : 0) })) };
      });
      if (who === "bulb") {
        this.arms = [[62, 210], [238, 210]].map(([x, y]) => { const path = svg.querySelector('path[d^="M ' + x + " " + y + '"]'); return { x, y, path, hand: path.nextElementSibling }; });
        this.fingers = [...this.arms[1].hand.querySelectorAll("rect")]; this.halo = svg.querySelector('circle[fill^="url"]'); this.rays = [...svg.querySelectorAll("g[transform]")].find(g => / 150 140\)/.test(g.getAttribute("transform")));
      } else {
        this.rig = []; svg.querySelectorAll("g[transform]").forEach(g => { const m = /^rotate\(\S+ (\d+ \d+)\)(.*)$/.exec(g.getAttribute("transform")); if (m && m[1] in JOINTS[who]) this.rig.push({ g, i: JOINTS[who][m[1]], at: m[1], rest: m[2] }); });
        this.fingers = this.rig.filter(r => r.i === 0).reduce((a, r) => a.concat([...r.g.querySelectorAll("rect")]), []); this.body = svg.querySelector("g");
      }
      this.c = this.goal().slice(); this.v = this.c.map(() => 0); this.pose("idle");
    }
    goal() { return (this.who === "bulb" ? BULB : KID)[this.p]; }
    pose(p) { this.p = p; this.fingers.forEach(f => { f.style.display = p === "point" ? "" : "none"; }); return this; }
    mood(m) { this.face = m; return this; }
    hop() { this.hopAt = null; return this; }
    lookAt(x, y) { const r = this.svg.getBoundingClientRect(); if (!r.width) return; const dx = x - r.x - r.width / 2, dy = y - r.y - r.height * .4, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / (r.height * .6)); this.wx = dx / d * f * (this.flip ? -1 : 1); this.wy = dy / d * f; }
    show(face) { if (face === this.shown) return; this.faces[this.shown].g.style.display = "none"; this.faces[face].g.style.display = ""; this.shown = face; }
    /** How high the character is off the ground right now, as a part of its height. */
    lift(t) { if (this.hopAt === null) this.hopAt = t; const k = (t - this.hopAt) / .42; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * .09 : 0; }
    tick(t, dt) {
      const goal = this.goal(), c = this.c, s = t + this.seed;
      goal.forEach((g, i) => {
        let to = g;
        if (!MT.calm) { if (this.p === "cheer") to += Math.sin(s * 11 + i) * (i < 4 ? 9 : 4); else if (this.p === "wave" && i === 3) to += Math.sin(s * 10) * 24; else to += Math.sin(s * 1.7 + i) * 2; }
        if (MT.calm) { c[i] = to; return; }
        this.v[i] += ((to - c[i]) * 170 - this.v[i] * 17) * dt; c[i] += this.v[i] * dt;
      });
      if (this.who === "bulb") {
        this.arms.forEach((a, i) => { const r = c[i] * Math.PI / 180, ex = a.x - Math.sin(r) * 70, ey = a.y + Math.cos(r) * 70;
          a.path.setAttribute("d", "M " + a.x + " " + a.y + " Q " + ((a.x + ex) / 2 + Math.cos(r) * 10) + " " + (a.y + ey) / 2 + " " + ex + " " + ey); a.hand.setAttribute("transform", "translate(" + ex + " " + ey + ") rotate(" + c[i] + ")"); });
        this.halo.setAttribute("r", 150 * this.glow * (1 + Math.sin(s * 3) * .04)); this.rays.setAttribute("transform", "rotate(" + Math.sin(s * .9) * 7 + " 150 140) translate(150 140) scale(" + (1 + (this.glow - 1) * .4) + ") translate(-150 -140)");
      } else {
        for (const r of this.rig) r.g.setAttribute("transform", "rotate(" + c[r.i].toFixed(2) + " " + r.at + ")" + r.rest);
        this.body.setAttribute("transform", "translate(0 " + (Math.sin(s * 1.6) * 1.6).toFixed(2) + ")");
      }
      this.show(this.talking && Math.sin(t * 24) > -.2 ? "talk" : this.face);
      const beat = (s * 30) % 118, blink = beat < 2 ? beat / 2 : beat < 5 ? 1 : beat < 7 ? 1 - (beat - 5) / 2 : 0, k = 1 - Math.exp(-dt * 9);
      this.lx += ((this.wx || 0) - this.lx) * k; this.ly += ((this.wy || 0) - this.ly) * k;
      const reach = this.who === "tara" ? 4.5 : 6;
      for (const e of this.faces[this.shown].eyes) { e.e.setAttribute("transform", "translate(0 " + e.y + ") scale(1 " + (1 - blink * .92) + ") translate(0 -" + e.y + ")"); const m = "translate(" + (this.lx * reach).toFixed(2) + " " + (this.ly * reach * .8).toFixed(2) + ")"; e.pupils.forEach(p => p.setAttribute("transform", m)); }
    }
  };

  /* ---- where things stand. The same numbers place the logo, the kids and the button. ---- */
  MT.stage = function () {
    const W = window.innerWidth, H = window.innerHeight, wide = W > H * 1.15;
    return { W, H, wide, ring: { x: W / 2, y: H * (wide ? .4 : .31), r: wide ? Math.min(W * .3, H * .32) : Math.min(W * .42, H * .245) } };
  };
  const SCENES = {
    splash({ W, H, wide, ring }) {
      const h = wide ? Math.min(H * .58, W * .3) : Math.min(H * .3, W * .62), x = wide ? Math.max(h * .37 + 6, W * .15) : W * .25;
      return { tara: { x, y: 0, h }, boy: { x: W - x, y: 0, h }, bulb: { x: ring.x, y: H - ring.y - ring.r * .86, h: ring.r * 1.55 } };
    },
    classes({ W, H, wide }) {
      const h = wide ? Math.min(H * .46, W * .2) : Math.min(H * .21, W * .5), x = wide ? Math.max(h * .37 + 6, W * .1) : W * .23;
      return { tara: { x, y: 0, h }, boy: { x: W - x, y: 0, h }, bulb: { x: W / 2, y: 0, h } };
    }
  };
  const box = document.getElementById("cast"), say = document.getElementById("say"), all = {}, extra = new Set();
  for (const who of ["tara", "boy", "bulb"]) { const ch = new MT.Character(who, who === "tara"); all[who] = { ch, on: false, x: null, y: 0, s: 0, vx: 0, vy: 0, vs: 0 }; box.append(ch.el); }
  let scene = null, raf = 0, last = 0, t = 0, speaker = null;

  function frame(now) {
    const dt = Math.min((now - last) / 1000 || 0, .033); last = now; t += dt; let busy = extra.size > 0;
    const alive = scene || Object.values(all).some(a => a.on || a.shown), st = alive && MT.stage(), P = alive && SCENES[scene || "classes"](st);
    if (alive) for (const who in all) {
      const a = all[who], p = P[who], pop = who === "bulb", goalY = a.on || pop ? p.y : -p.h * 1.15, goalS = pop ? (a.on ? 1 : 0) : 1;
      if (a.x === null) { a.x = p.x; a.y = pop ? p.y : -p.h * 1.15; a.h = p.h; a.s = goalS === 1 && !pop ? 1 : 0; }
      const spring = (v, val, goal, k, c) => { a[v] += ((goal - a[val]) * k - a[v] * c) * dt; a[val] += a[v] * dt; };
      if (MT.calm) { a.x = p.x; a.y = goalY; a.s = goalS; a.h = p.h; }
      else { spring("vx", "x", p.x, 90, 15); spring("vy", "y", goalY, a.on ? 130 : 70, a.on ? 14 : 16); spring("vs", "s", goalS, pop && !a.on ? 260 : 190, pop && !a.on ? 32 : 15); a.h += (p.h - a.h) * (1 - Math.exp(-dt * 9)); }
      const seen = pop ? a.s > .02 : a.y > -p.h * 1.1; a.ch.el.style.visibility = seen ? "visible" : "hidden"; a.shown = seen; if (!seen && !a.on) continue;
      busy = true; const w = p.h * 5 / 7; if (a.px !== p.h) { a.px = p.h; a.ch.el.style.height = p.h + "px"; a.ch.el.style.width = w + "px"; }
      a.ch.tick(t, dt);
      const up = a.y + a.ch.lift(t) * p.h - (pop ? 0 : p.h * .012);
      a.ch.el.style.transform = "translate(" + (a.x - w / 2).toFixed(1) + "px," + (-up).toFixed(1) + "px) scale(" + Math.max(0, a.s * a.h / p.h).toFixed(3) + ")";
    }
    if (alive && speaker) { // the speech bubble stays above the one who talks
      const p = P[speaker], w = p.h * 5 / 7, left = speaker === "tara", edge = Math.max(10, st.wide ? p.x - w / 2 : 10), far = st.W - p.x - w / 2;
      say.style.left = left ? edge + "px" : ""; say.style.right = left ? "" : Math.max(10, st.wide ? far : 10) + "px"; say.style.bottom = p.h * 1.04 + 16 + "px"; say.style.maxWidth = st.wide ? st.W * .32 + "px" : st.W - 20 + "px";
    }
    extra.forEach(c => { c.tick(t, dt); const l = c.lift(t); c.el.style.transform = l ? "translateY(" + (-l * c.el.clientHeight).toFixed(1) + "px)" : ""; });
    raf = busy || scene ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  window.addEventListener("pointermove", e => MT.cast.look(e.clientX, e.clientY));

  MT.cast = {
    tara: all.tara.ch, boy: all.boy.ch, bulb: all.bulb.ch,
    /** Which scene the stage is in, and who is on it. No scene: everyone leaves. */
    scene(name, who) { scene = name; for (const k in all) all[k].on = !!name && who.includes(k); if (!name) MT.cast.say(null); wake(); },
    enter(k) { all[k].on = true; wake(); }, leave(k) { all[k].on = false; wake(); },
    look(x, y) { for (const k in all) if (all[k].on) all[k].ch.lookAt(x, y); extra.forEach(c => c.lookAt(x, y)); },
    say(who, text) { if (speaker) all[speaker].ch.talking = false; speaker = who; say.hidden = true; if (!who) return; all[who].ch.talking = true; all[who].ch.hop(); say.textContent = text; say.className = "bubble from-" + who; void say.offsetWidth; say.hidden = false; wake(); },
    hush() { if (speaker) all[speaker].ch.talking = false; },
    add(c) { extra.add(c); wake(); }, drop(c) { extra.delete(c); }
  };
})();
