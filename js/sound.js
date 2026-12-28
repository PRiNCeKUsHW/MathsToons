/* Sound: short effects, spoken lines and the quiet air of every place.
   They are small MP3 files kept as text (js/sounds, js/places), so the game also runs by double-click. */
(function () {
  const U = MT.util, bufs = {}, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, AIR = 7.2, ROLL = 2.5; // lengths of the loops in seconds; a place can give its own as airLen
  let ac = null, reader = null, master, bus, talk = null, air = null, want = null, rolling = null, rolled = 0, lastLine = "", lastClack = 0, lastFill = 0, beat = 0;

  function decode(text) {
    if (text.endsWith(".mp3")) return Off ? fetch(text).then(r => { if (!r.ok) throw Error("no " + text); return r.arrayBuffer(); }).then(b => new Promise((ok, bad) => { reader = reader || new Off(1, 1, 44100); reader.decodeAudioData(b, ok, bad); })) : Promise.reject(); // a plain sound file
    const b = atob(text), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return new Promise((ok, bad) => { if (!Off) return bad(); reader = reader || new Off(1, 1, 44100); reader.decodeAudioData(a.buffer, ok, bad); });
  }
  /* the files in js/sounds call this with { name: text } */
  MT.clips = list => { for (const n in list) decode(list[n]).then(b => { bufs[n] = b; }, () => { /* the game goes on without this sound */ }); };

  /* a browser lets sound start only after a tap or a key */
  function wake() {
    if (MT.save.mute) return false;
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A();
      const limit = ac.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 10; limit.attack.value = .002; limit.release.value = .14;
      master = ac.createGain(); master.gain.value = .85; bus = ac.createGain(); bus.connect(master); master.connect(limit); limit.connect(ac.destination); settle();
    }
    if (ac.state !== "running") ac.resume();
    return true;
  }
  function play(name, vol, rate, wait, to) {
    const b = bufs[name]; if (!b) return null; const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(to || bus); s.start(ac.currentTime + (wait || 0)); return { s, g };
  }
  function loop(b, len, vol, fade) { // the clips carry a little spare sound on both sides, so the join cannot be heard
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + len; g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, fade); s.connect(g); g.connect(bus); s.start(0, .1); return { s, g };
  }

  const STEPS = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52]; // notes that always sound good together
  /* a drum made of a falling tone and a short slap: 0 is the deep one, 1 the high one */
  let slap = null;
  function drum(i) {
    const t = ac.currentTime, v = ac.createGain(), o = ac.createOscillator(), f = i ? 236 : 104; v.connect(bus); o.type = "sine"; o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .045); o.frequency.exponentialRampToValueAtTime(f * .82, t + .5); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(i ? .62 : .95, t + .003); v.gain.exponentialRampToValueAtTime(.001, t + (i ? .32 : .62)); o.connect(v); o.start(t); o.stop(t + .7);
    if (!slap) { slap = ac.createBuffer(1, ac.sampleRate * .06 | 0, ac.sampleRate); const d = slap.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-k / d.length * 7); }
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), w = ac.createGain(); s.buffer = slap; b.type = "bandpass"; b.frequency.value = i ? 2100 : 900; b.Q.value = .8; w.gain.value = i ? .55 : .42; s.connect(b); b.connect(w); w.connect(bus); s.start(t);
  }
  const FX = {
    drum,
    tap: () => play("tap", .55),
    pick: () => play("pick", .85),
    clack(i) { if (ac.currentTime - lastClack < .028) return; lastClack = ac.currentTime; play("clack" + (1 + i % 3), U.rand(.18, .46), U.rand(.9, 1.12)); },
    pour: () => play("pour", .85),
    fill(i) { if (ac.currentTime - lastFill < .045) return; lastFill = ac.currentTime; play("fill", .50, STEPS[Math.min(i, 7)]); },
    smash: () => play("smash", .85, U.rand(.94, 1.06)),
    right: () => play("right", .75),
    wrong: () => play("wrong", .8),
    tick: () => play("tick" + (1 + beat++ % 2), .5),
    laser: i => play("laser", .6, 1 + (i % 6) * .05),
    ice: i => play("ice" + (1 + i % 3), .55, U.rand(.97, 1.03)),
    whoosh: () => play("whoosh", .7),
    win: () => play("win", .85)
  };
  MT.sound = (name, i) => { if (FX[name] && wake()) FX[name](i || 0); };

  /* ---- the kids speak ---- */
  const LINES = { good: ["boy_good1", "tara_good1", "boy_good2", "tara_good2"] }, WAIT = { good: .30, fast: .30, oops: .28, late: .28, three: .95, done: .95, start: .15 };
  ["fast", "hurry", "oops", "late", "three", "done", "start"].forEach(k => { LINES[k] = ["boy_" + k, "tara_" + k]; });
  /* plays one line of this kind and tells who said it: "boy" or "tara" */
  MT.say = kind => {
    const list = LINES[kind].filter(n => n !== lastLine), name = lastLine = list[Math.random() * list.length | 0];
    if (wake() && bufs[name]) {
      const t = ac.currentTime, from = t + (WAIT[kind] || 0), to = from + bufs[name].duration;
      if (talk && talk.to > t) { talk.g.gain.setTargetAtTime(0, t, .03); talk.s.stop(t + .15); }
      talk = play(name, 1.3, 1, from - t, master); talk.to = to;
      bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(.45, Math.max(0, from - .05), .05); bus.gain.setTargetAtTime(1, to, .25); // everything else steps back for a moment
    }
    return name.split("_")[0];
  };

  /* ---- the air of a place; MT.air(null) fades it out ---- */
  function settle() {
    if (!ac) return; const t = ac.currentTime;
    if (air && air.of !== want) { air.g.gain.cancelScheduledValues(t); air.g.gain.setTargetAtTime(0, t, .25); air.s.stop(t + 1.5); air = null; }
    if (!air && want && want.airClip) { air = loop(want.airClip, want.airLen || AIR, .26, .7); air.of = want; }
  }
  MT.air = place => { want = place; if (place && place.air) { const a = place.air; delete place.air; decode(a).then(b => { place.airClip = b; settle(); }, () => {}); } settle(); };

  /* ---- marbles rolling on the ground: 0 is still, 1 is fast ---- */
  MT.roll = v => {
    v = Math.round(U.clamp(v, 0, 1) * 16) / 16; if (v === rolled || !ac || !bufs.roll || MT.save.mute) return; rolled = v; if (!rolling) rolling = loop(bufs.roll, ROLL, 0, .1);
    const t = ac.currentTime; rolling.g.gain.setTargetAtTime(v * .34, t, .07); rolling.s.playbackRate.setTargetAtTime(.72 + v * .5, t, .10);
  };

  MT.mute = on => {
    MT.save.mute = on;
    if (!on) { if (wake()) { master.gain.cancelScheduledValues(0); master.gain.setTargetAtTime(.85, ac.currentTime, .05); settle(); } }
    else if (ac) { master.gain.setTargetAtTime(0, ac.currentTime, .02); setTimeout(() => { if (MT.save.mute) ac.suspend(); }, 160); }
  };
  document.addEventListener("visibilitychange", () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (!MT.save.mute) ac.resume(); });
  /* for tests: how loud it is right now */
  MT.meter = () => { if (!ac) return null; if (!MT.meter.a) { MT.meter.a = ac.createAnalyser(); MT.meter.a.fftSize = 8192; master.connect(MT.meter.a); } const d = new Float32Array(8192); MT.meter.a.getFloatTimeDomainData(d); let s = 0, p = 0; for (const x of d) { s += x * x; p = Math.max(p, Math.abs(x)); } return { rms: Math.sqrt(s / d.length), peak: p, state: ac.state, clips: Object.keys(bufs).length }; };
})();
