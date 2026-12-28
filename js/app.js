/* Screens and the play loop. The address decides the screen:
   #/          classes
   #/6         chapters of class 6
   #/6/1       levels of chapter 1
   #/6/1/sq    play a level
   Add ?all to the address to open every level (for testing). */
(function () {
  const VER = (document.currentScript.src.match(/\?.*/) || [""])[0], U = MT.util, $ = id => document.getElementById(id), ALL = !MT.locks || /[?&]all\b/.test(location.search);
  const ICON = {
    back: '<path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill="currentColor"/>',
    sound: '<path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/><path d="M17.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    small: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    mute: '<path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/><path d="m17 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
  };
  const svg = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + "</svg>";
  const star = on => '<svg viewBox="0 0 24 24" aria-hidden="true" class="' + (on ? "on" : "") + '"><path d="M12 2.2 15 8.600l7 .9-5.100 4.800 1.300 6.900L12 17.800l-6.200 3.400 1.300-6.900L2 9.500l7-.9z" stroke-linejoin="round" stroke-width="1.600" fill="' + (on ? "#ffb81c" : "#b6c3e6") + '" stroke="' + (on ? "#c07c00" : "#b6c3e6") + '"/></svg>';
  const stars = n => star(n > 0) + star(n > 1) + star(n > 2);
  const key = (c, ch, l) => c.id + "." + ch.id + "." + l.id;
  const starCount = (c, ch) => (ch.levels || []).reduce((s, l) => s + MT.save.stars(key(c, ch, l)), 0);
  const chapterOpen = (c, i) => ALL || i === 0 || (!!c.chapters[i - 1].levels && starCount(c, c.chapters[i - 1]) >= c.chapters[i - 1].starsToPass);
  const go = h => { location.hash = h; };
  let up = "#/", play = null, star3 = null, room = null, stage = null, turn = 0;
  const helper = new MT.Character("bulb"); $("hint-bulb").append(helper.el);

  /* maths signs in a text: {seg AB} {ray AB} {line AB} {ang AOB} */
  const SIGN = { seg: "line segment ", ray: "ray ", line: "line ", ang: "angle " };
  function rich(e, t) {
    e.textContent = ""; String(t).split(/(\{\w+ \w+\})/).forEach(p => { const m = p.match(/^\{(\w+) (\w+)\}$/); if (!m) { e.append(p); return; }
      const s = document.createElement("span"); s.className = "sign " + m[1]; s.setAttribute("role", "img"); s.setAttribute("aria-label", SIGN[m[1]] + m[2].split("").join(" ")); s.innerHTML = (m[1] === "ang" ? '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M12.500 1.800 2.500 12h12" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>' : m[1] === "line" ? "<i></i>" : "") + m[2]; e.append(s); });
  }

  /* ---- classes ---- */
  MT.classes.forEach(c => {
    const b = document.createElement("button"); b.className = "class-pick"; b.disabled = !c.open; b.setAttribute("aria-label", "Class " + c.id + (c.open ? "" : ", coming soon"));
    b.innerHTML = '<span class="marble" data-state="' + (c.open ? "open" : "soon") + '">' + (c.open ? '<span class="eyes"><i></i><i></i></span>' : "") + c.id + "</span>" + (c.open ? "" : "<small>Coming soon</small>");
    b.onclick = () => { MT.sound("tap"); go("#/" + c.id); }; $("class-row").append(b);
  });
  window.addEventListener("pointermove", e => { // the big marble looks at your finger
    const eyes = document.querySelector(".eyes"); if (!eyes || $("classes").hidden) return; const r = eyes.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2, m = Math.hypot(dx, dy) || 1, f = Math.min(1, m / 120) * 46;
    eyes.style.setProperty("--ex", dx / m * f + "%"); eyes.style.setProperty("--ey", dy / m * f + "%");
  });

  /* ---- the marble run, used for chapters and for levels ---- */
  function run(title, back, stops) {
    up = back; $("map-title").textContent = title; const box = $("run"), GAP = 150, TOP = 80, H = TOP + GAP * (stops.length - 1) + 90, X = i => i % 2 ? 77 : 23;
    const path = n => { let d = "M" + X(0) + " " + TOP; for (let i = 1; i < n; i++) { const y = TOP + GAP * i; d += " C" + X(i - 1) + " " + (y - GAP * .35) + " " + X(i) + " " + (y - GAP * .65) + " " + X(i) + " " + y; } return d; };
    const upto = stops.findIndex(s => s.state !== "done"), now = stops.findIndex(s => s.state === "open");
    box.style.height = H + "px";
    box.innerHTML = '<svg class="track" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + path(stops.length) + '" fill="none" stroke="#0b2468" stroke-width="26" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      (upto !== 0 ? '<path d="' + path(upto < 0 ? stops.length : upto + 1) + '" fill="none" stroke="#8bd450" stroke-width="10" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' : "") + "</svg>";
    stops.forEach((s, i) => {
      const b = document.createElement("button"), shut = s.state === "soon" || s.state === "locked"; b.className = "stop " + (i % 2 ? "right" : "left"); b.style.left = X(i) + "%"; b.style.top = TOP + GAP * i + "px"; b.disabled = shut;
      if (i === now) b.dataset.now = "";
      b.innerHTML = '<span class="marble" data-state="' + s.state + '">' + (s.state === "locked" ? svg("lock") : i + 1) + '</span><span class="stop-label">' + s.title + (s.note ? "<small>" + s.note + "</small>" : "") + (s.stars ? '<br><span class="stop-stars" role="img" aria-label="' + s.stars + ' of 3 stars">' + stars(s.stars) + "</span>" : "") + "</span>";
      b.onclick = () => { MT.sound("tap"); go(s.to); }; box.append(b);
    });
    $("map").scrollTop = now > 2 ? TOP + GAP * now - innerHeight / 2 : 0;
  }
  const levelOpen = (c, ch, i) => ALL || i === 0 || MT.save.stars(key(c, ch, ch.levels[i - 1])) > 0;

  /* ---- who comes to the result card ---- */
  function cheer(n) {
    if (star3) MT.cast.drop(star3); star3 = new MT.Character(n === 2 ? "tara" : "boy"); star3.pose(n === 1 ? "shrug" : "cheer").mood(n === 3 ? "excited" : n === 2 ? "happy" : "curious").hop();
    $("result-char").replaceChildren(star3.el); MT.cast.add(star3);
  }
  $("result").addEventListener("close", () => { if (star3) { MT.cast.drop(star3); star3 = null; } });

  /* ---- the place of a level: one file with its pictures, fetched when it is needed ---- */
  const waiting = {};
  const script = file => waiting[file] || (waiting[file] = new Promise((ok, bad) => { const s = document.createElement("script"); s.src = file + VER; s.onload = ok; s.onerror = () => { delete waiting[file]; s.remove(); bad(Error("no " + file)); }; document.head.append(s); }));
  const fetchPlace = name => script("js/places/" + name + ".js");
  const fetchGame = l => Promise.all([MT.games[l.game] || script("js/games/" + l.game + ".js"), !l.front || MT.Stage || script("js/stage.js")]);

  /* ---- play ---- */
  async function startLevel(c, ch, i) {
    const level = ch.levels[i], canvas = $("play-canvas"), mine = ++turn; let mistakes = 0, toastTimer = 0, thinking = 0, oopsKid = null, oopsGo = null;
    up = "#/" + c.id + "/" + ch.id; ["ask", "hint", "oops", "clock", "equation"].forEach(id => { $(id).hidden = true; }); $("equation").textContent = ""; $("pips").innerHTML = "";
    $("loading").textContent = level.front ? "Getting the place ready" : "Getting the marbles ready"; const wait = setTimeout(() => { $("loading").hidden = false; }, 250); let world;
    try {
      await fetchGame(level);
      if (level.front) world = stage || (stage = MT.Stage());
      else { if (!room) { room = /[?&]flat\b/.test(location.search) ? null : MT.World($("world-canvas")); if (!room) { await script("js/flat.js").catch(() => {}); room = MT.FlatWorld(canvas); } else room.back = () => { room = null; render(); }; } world = room; }
      await fetchPlace(level.place); await world.place(MT.places[level.place]);
    } catch (e) { clearTimeout(wait); if (mine === turn) { const f = MT.fit(canvas); f.g.clearRect(0, 0, f.W, f.H); $("world-canvas").hidden = true; $("loading").hidden = false; $("loading").textContent = "This place did not load. Check the internet and open the level again."; } return; }
    clearTimeout(wait); $("loading").hidden = true; if (mine !== turn) return; $("world-canvas").hidden = !!level.front; $("play").classList.toggle("front", !!level.front); MT.air(MT.places[level.place]); MT.say("start");
    const first = MT.fit(canvas);
    /* the clock for one question; stop() says how much of the time was used (0 to 1) */
    const clock = { left: 0, total: 1, on: false, get part() { return 1 - clock.left / clock.total; },
      start(s, late) { clock.left = clock.total = s; clock.on = true; clock.said = false; clock.late = late; clock.n = clock.p = -1; $("clock").hidden = false; clock.show(); },
      stop() { const p = clock.on ? clock.part : 0; clock.on = false; $("clock").hidden = true; return p; },
      show() { const n = Math.ceil(clock.left), p = Math.round(100 * clock.part); if (n !== clock.n) { clock.n = n; $("clock-num").textContent = n; $("clock").classList.toggle("low", n <= 5); } if (p !== clock.p) { clock.p = p; $("clock").querySelector(".left").style.strokeDashoffset = p; } },
      update(dt) { if (!clock.on) return; clock.left -= dt; thinking += dt; if (clock.left <= 5 && !clock.said) { clock.said = true; MT.say("hurry"); } if (clock.left <= 0) { clock.left = 0; clock.stop(); (clock.late || game.late)(); } else clock.show(); } };
    const host = { W: first.W, H: first.H, sound: MT.sound, roll: MT.roll, world, clock, say: MT.say,
      eq(t) { rich($("equation"), t); $("equation").hidden = !t; },
      /* what went wrong, and a button to try the same question again */
      oops(title, text, go, late) {
        host.toast(""); const who = MT.say(late ? "late" : "oops"); oopsKid = new MT.Character(who); oopsKid.pose("shrug").mood("curious"); $("oops-char").replaceChildren(oopsKid.el); MT.cast.add(oopsKid);
        $("oops-title").textContent = title; rich($("oops-text"), text); oopsGo = () => { if (!oopsGo) return; oopsGo = null; $("oops").hidden = true; MT.cast.drop(oopsKid); MT.sound("tap"); $("oops-again").blur(); go(); }; $("oops-again").onclick = () => oopsGo && oopsGo(); $("oops").hidden = false; if (matchMedia("(hover: hover)").matches) $("oops-again").focus({ focusVisible: false });
      },
      pips(n, now) { $("pips").innerHTML = Array.from({ length: n }, (_, k) => '<i class="' + (k < now ? "on" : k === now ? "now" : "") + '"></i>').join(""); $("pips").setAttribute("aria-label", "Step " + Math.min(now + 1, n) + " of " + n); },
      toast(t, bad, ms) {
        clearTimeout(toastTimer); const e = $("hint"), hide = () => { e.hidden = true; MT.cast.drop(helper); }; hide(); rich($("toast"), t || ""); if (!t) return;
        $("toast").className = "toast" + (bad ? " bad" : ""); helper.pose(bad ? "think" : "point").mood(bad ? "hmm" : "happy").hop(); void e.offsetWidth; e.hidden = false; MT.cast.add(helper); if (ms) toastTimer = setTimeout(hide, ms);
      },
      mistake() { mistakes++; },
      /* a question with answers to choose from; hint(v) says why v is wrong */
      ask(q, options, right, hint, ok, secs) { panel(q, options, v => v === right ? "" : hint(v), ok, secs, true); },
      /* a question that is answered by hand: set something, then press the one button. check() gives nothing when it is right, or what is wrong */
      task(q, label, check, ok, secs) { panel(q, [label], check, ok, secs); },
      win(eq) {
        const n = mistakes === 0 ? 3 : mistakes < 3 ? 2 : 1, last = i === ch.levels.length - 1, before = starCount(c, ch); MT.save.setStars(key(c, ch, level), n); host.toast("");
        const secs = Math.max(1, Math.round(thinking)), fresh = MT.save.setBest(key(c, ch, level), secs), best = MT.save.best(key(c, ch, level)); $("result-time").textContent = "Your time: " + secs + " s. " + (fresh ? "New best time!" : best < secs ? "Best time: " + best + " s." : ""); if (!last) { fetchPlace(ch.levels[i + 1].place).catch(() => {}); fetchGame(ch.levels[i + 1]).catch(() => {}); }
        $("stars").innerHTML = stars(n); $("stars").setAttribute("aria-label", n + " of 3 stars"); $("result-title").textContent = ["", "You did it!", "Well played!", "Perfect!"][n];
        const got = starCount(c, ch), need = ALL ? 0 : ch.starsToPass - got, after = c.chapters[c.chapters.indexOf(ch) + 1];
        const opened = !ALL && before < ch.starsToPass && need <= 0 && after ? (after.levels ? after.title + " is open now!" : "That is enough stars for the next chapter. It is coming soon.") : "";
        $("result-goal").textContent = (n < 3 ? "Play again with no mistakes for 3 stars. " : "") + (need <= 0 ? opened : ch.levels.length * 3 < ch.starsToPass ? "More levels are on the way." : need + (need === 1 ? " more star" : " more stars") + " to open the next chapter.");
        const retry = n < 3 && last && need > 0; $("result-next").className = "btn" + (retry ? "" : " btn-main"); $("result-again").className = "btn" + (retry ? " btn-main" : "");
        rich($("result-equation"), eq); $("result-why").textContent = level.why; $("result-next").textContent = last ? "See the map" : "Next level";
        $("result-next").onclick = () => { $("result").close(); go(last ? up : up + "/" + ch.levels[i + 1].id); }; $("result-again").onclick = () => { $("result").close(); render(); };
        cheer(n); $("result").showModal(); MT.roll(0); MT.sound("win"); MT.say(n === 3 ? "three" : "done");
      } };
    function panel(q, options, check, ok, secs, once) {
      host.toast(""); clock.start(secs, () => { mistakes++; $("ask").hidden = true; MT.sound("wrong"); host.oops("Time's up!", "Have one more go.", () => panel(q, options, check, ok, secs, once), true); });
      const box = $("ask-options"); rich($("ask-text"), q); box.innerHTML = ""; box.classList.toggle("words", options.some(v => String(v).length > 4 && !/^\{/.test(v))); $("ask").hidden = false;
      options.forEach(v => { const b = document.createElement("button"); b.className = "btn btn-main"; rich(b, v);
        b.onclick = () => { const bad = check(v); if (!bad) { const used = clock.stop(); MT.sound("right"); MT.say(used < .4 ? "fast" : "good"); $("ask").hidden = true; ok(); } else { mistakes++; MT.sound("wrong"); MT.say("oops"); if (once) { b.disabled = true; b.className = "btn no"; } rich($("ask-text"), "Oops! " + bad); } }; box.append(b); });
    }
    const game = MT.games[level.game](host, level); let last = performance.now(), raf = 0, slow = 0, seen = 0;
    const paint = () => { const f = MT.fit(canvas, world.front ? world.scale : 1); host.W = f.W; host.H = f.H; game.draw(f.g); };
    const tick = dt => { clock.update(dt); game.update(dt); };
    function loop(now) {
      const real = (now - last) / 1000, dt = U.clamp(real, 0, .05); last = now; host.W = canvas.clientWidth; host.H = canvas.clientHeight; for (let k = Math.max(1, Math.ceil(dt / .017)), j = 0; j < k; j++) tick(dt / k); paint(); raf = requestAnimationFrame(loop);
      if (real < .2 && !world.steady) { slow += real; if (++seen === 50) { // a slower phone gets a slightly softer picture, but only if that really helps
        const ms = slow / seen, was = world.tried; slow = seen = 0; if (was && ms > was.ms * .93) { world.scale = was.scale; world.steady = true; } else if (ms > .026 && world.scale > .5) { world.tried = { ms, scale: world.scale }; world.scale *= .8; } else world.tried = null; } }
    }
    const xy = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
    canvas.onpointerdown = e => { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ } game.pointer("down", ...xy(e)); };
    canvas.onpointermove = e => game.pointer("move", ...xy(e)); canvas.onpointerup = e => game.pointer("up", ...xy(e)); canvas.onpointercancel = e => level.front ? game.pointer("cancel", 0, 0) : canvas.onpointerup(e); // a call or a gesture of the phone broke the stroke off: that is no answer
    raf = requestAnimationFrame(loop);
    play = { game, host, step(s) { for (let t = 0; t < s; t += 1 / 60) tick(1 / 60); paint(); }, again() { if (oopsGo) oopsGo(); }, stop() { game.stop(); canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null; cancelAnimationFrame(raf); clearTimeout(toastTimer); MT.roll(0); if (oopsKid) MT.cast.drop(oopsKid); } }; MT.now = play;
  }
  window.addEventListener("keydown", e => {
    if ($("play").hidden || $("result").open || e.target.closest("button")) return;
    if (/^Arrow|^Enter$|^ $/.test(e.key) && play) { e.preventDefault(); play.game.key(e.key); }
  });

  /* ---- which screen ---- */
  function render() {
    turn++; if (play) { play.stop(); play = null; } if ($("result").open) $("result").close();
    let p = location.hash.replace(/^#\/?/, "").split("/"), c = MT.classes.find(k => k.open && k.id == p[0]), ch = c && c.chapters.find(k => k.levels && k.id == p[1]), li = ch ? ch.levels.findIndex(l => l.id === p[2]) : -1;
    if (ch && !chapterOpen(c, c.chapters.indexOf(ch))) { ch = null; li = -1; }
    const show = li >= 0 && levelOpen(c, ch, li) ? "play" : c ? "map" : "classes";
    ["splash", "classes", "map", "play"].forEach(id => { $(id).hidden = id !== show; });
    if (show === "classes") { MT.cast.tara.pose("wave").mood("happy"); MT.cast.boy.pose("point").mood("excited"); MT.cast.scene("classes", ["tara", "boy"]); } else MT.cast.scene(null);
    if (show !== "play") MT.air(null); if (show === "play") { document.activeElement.blur(); startLevel(c, ch, li); }
    else if (ch) run(ch.title, "#/" + c.id, ch.levels.map((l, i) => { const s = MT.save.stars(key(c, ch, l)); return { title: l.title, stars: s, state: s ? "done" : levelOpen(c, ch, i) ? "open" : "locked", to: "#/" + c.id + "/" + ch.id + "/" + l.id }; }));
    else if (c) run("Class " + c.id + " maths", "#/", c.chapters.map((k, i) => {
      const before = c.chapters[i - 1];
      if (!chapterOpen(c, i)) return { title: k.title, state: "locked", note: before.levels ? "Get " + before.starsToPass + " stars in " + before.title + " to open" : "" };
      if (!k.levels) return { title: k.title, state: "soon", note: "Coming soon" };
      const n = starCount(c, k); return { title: k.title, state: n >= k.starsToPass ? "done" : "open", note: n + " of " + k.levels.length * 3 + " stars", to: "#/" + c.id + "/" + k.id };
    }));
  }
  const paintMute = () => document.querySelectorAll(".js-mute").forEach(b => { b.innerHTML = svg(MT.save.mute ? "mute" : "sound"); b.setAttribute("aria-label", MT.save.mute ? "Turn sound on" : "Turn sound off"); });
  document.querySelectorAll(".js-mute").forEach(b => { b.onclick = () => { MT.mute(!MT.save.mute); paintMute(); MT.sound("tap"); b.blur(); }; }); paintMute();
  for (const id of ["map-back", "play-back"]) { $(id).innerHTML = svg("back"); $(id).onclick = () => { MT.sound("tap"); go(up); }; }
  $("result").addEventListener("cancel", () => go(up));
  if (document.fullscreenEnabled) { const b = $("play-full"), show = () => { const on = !!document.fullscreenElement; b.innerHTML = svg(on ? "small" : "full"); b.setAttribute("aria-label", on ? "Leave full screen" : "Full screen"); }; b.hidden = false; show(); document.addEventListener("fullscreenchange", show); b.onclick = () => { b.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }; }

  const sounds = () => ["fx", "voices"].forEach(f => script("js/sounds/" + f + ".js").catch(() => {})); // after the logo, so that they do not hold it up on a slow network
  const intro = MT.splash($("splash-canvas"), () => { sounds(); $("splash-play").hidden = false; if (matchMedia("(hover: hover)").matches) $("splash-play").focus({ focusVisible: false }); });
  intro.loaded.then(sounds);
  $("splash-play").onclick = () => { intro.stop(); MT.sound("pick"); window.addEventListener("hashchange", render); render(); };
})();
