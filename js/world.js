/* The place where the marbles roll. A small renderer written for this game, so no 3D engine has to be downloaded.
   Scenery, ground and stone are pictures made beforehand (js/places); glass, light and shadows are worked out live.

   World units: the track is 1 wide, x goes right, y up, z away from the eye. The marbles rest near z = MT.World.Z0. */
(function () {
  const Z0 = 1.6;
  const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec4 uCam; uniform vec3 uEye; uniform vec2 uRes; uniform vec3 uSun, uSunC, uSky, uFloor; uniform sampler2D uBack; uniform vec3 uPal[8];`;
  const VS = HEAD + `
vec4 clip(vec3 p) { return vec4((p.x - uEye.x) * uCam.x, (p.y - uCam.w) * uCam.y + uCam.z * p.z, 0., p.z); }`;
  const FS = HEAD + `
out vec4 o; const float HR = ${(372 / 448).toFixed(5)};
vec3 enc(vec3 c) { c = max(c, 0.); c = mix(c, 1. - exp(-c * 1.35), smoothstep(.55, 1.6, c)); return pow(c, vec3(1. / 2.2)); }
vec3 ray(vec2 px) { vec2 n = px / uRes * 2. - 1.; return vec3(n.x / uCam.x, (n.y - uCam.z) / uCam.y, 1.); }
vec3 env(vec3 d, float lod) {
  vec2 uv = vec2(.5 + clamp(d.x / (abs(d.z) + .22), -1.35, 1.35) / 2.8564, HR - clamp(d.y / (length(d.xz) + .18), 0., .5) * 1.6004);
  return mix(uFloor * (.42 + .75 * exp(min(d.y, 0.) * 3.)), textureLod(uBack, uv, lod).rgb, smoothstep(-.07, .07, d.y));
}`;
  /* The stone wall: its holes sit on a grid, and a tiny picture tells every point which hole is nearest */
  const HOLES = `
uniform sampler2D uHoles; uniform vec4 uGate, uSlab; uniform vec2 uGrid; uniform float uOpen;   // gate: z, cell, thickness, row height. slab: half width, height, corner, hole size
struct Hole { vec2 d; float on, fresh, fill; int ci; };
Hole hole(vec2 p) {
  vec4 t = textureLod(uHoles, vec2(p.x / uGrid.x + .5, p.y / uGrid.y), 0.) * 255.; Hole h; int b = int(t.b + .5); h.on = float(b & 1); h.fresh = float((b >> 1) & 1); h.ci = b >> 2; h.fill = t.a / 255.;
  h.d = p - vec2((t.r - 128.) * .5, 1.10 + t.g * uGate.w); if (h.fresh > .5) h.on *= step(.01, uOpen); return h;
}
float slab(vec2 p) { vec2 q = abs(p - vec2(0., uSlab.y * .5 - .5)) - vec2(uSlab.x, uSlab.y * .5 + .5) + uSlab.z; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uSlab.z; }`;

  const P = {
    back: [`in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`,
      `uniform float uLift; void main() { vec3 d = ray(gl_FragCoord.xy); vec2 uv = vec2(.5 + (d.x + uEye.x * .06) / 2.8564, HR - (d.y + uLift) * 1.6004); o = vec4(enc(texture(uBack, uv).rgb), 1.); }`],

    ground: [`in vec2 a; void main() { gl_Position = vec4(a.x, mix(-1., uCam.z, a.y * .5 + .5), 0., 1.); }`, HOLES + `
uniform sampler2D uGround; uniform vec4 uMap; uniform vec4 uTrack; uniform vec3 uShade; uniform float uWet;
vec3 through(vec3 p) {   // how much sun gets past the wall: none through stone, all through a hole, coloured through a marble
  if (uGate.z <= 0. || uSun.z < .05) return vec3(1.); float k = (uGate.x - p.z) / uSun.z; if (k < 0.) return vec3(1.); vec2 q = (p.xy + uSun.xy * k) / uGate.y, q2 = q + uSun.xy / uSun.z * uGate.z / uGate.y * .45;
  float w = .05 + k * .16, s = min(slab(q), slab(q2)); if (s > w) return vec3(1.); Hole h = hole(q); float r = max(length(h.d), length(h.d + (q2 - q))), size = uSlab.w * mix(1., uOpen, h.fresh);
  float open = h.on * smoothstep(w * .8, -w * .8, r - size); vec3 c = mix(vec3(1.), uPal[h.ci] * (1.5 + 2.2 * smoothstep(.40, .0, r)), h.fill); return mix(open * c, vec3(1.), smoothstep(-w, w, s));
}
void main() {
  vec3 d = ray(gl_FragCoord.xy); float Z = uCam.w / max(-d.y, 1e-4), X = uEye.x + d.x * Z; vec2 uv = vec2(X, -Z) * uMap.z + uMap.xy;
  float soft = clamp((Z - 2.3) * .95, 0., 5.) + clamp((1.30 - Z) * 5., 0., 1.5), low = textureLod(uGround, uv * .113 + .5, 5.).g / uFloor.g;
  vec3 c = mix(texture(uGround, uv, soft - .35).rgb, texture(uGround, uv * .77 + vec2(.37, .61), soft - .35).rgb, smoothstep(.86, 1.14, low)); c *= .86 + .14 * low;
  float g = 0., s = 0.; for (int i = -1; i < 2; i++) { float t = (X - float(i) * uTrack.x) / uTrack.y, e = exp(-t * t); g += e; s += t * e; } float near = smoothstep(6., 2.4, Z); c *= 1. - (uTrack.z * g - uTrack.w * s) * near;   // shallow tracks in the ground
  c *= mix(uShade, vec3(1.), through(vec3(X, 0., Z)));
  if (uWet > 0.) { vec3 r = env(vec3(d.x, -d.y, 1.), 2.8); float w = 1. - texture(uGround, uv, soft).a; c = mix(c, r, clamp(uWet * (.10 + 1.2 * w) * (.30 + .70 * pow(1. - min(-d.y * 1.1, 1.), 3.)), 0., 1.)); }
  vec3 far = textureLod(uBack, vec2(.5 + clamp((d.x + uEye.x * .06) / 2.8564, -.5, .5), HR + .035), 4.).rgb; c = mix(c, far, 1. - exp(-pow(max(Z - 1.9, 0.) / 7.5, 1.25))); c *= 1. - .22 * smoothstep(1.5, 1.05, Z); o = vec4(enc(c), 1.) * smoothstep(40., 11., Z);
}`],

    shade: [`in vec2 a; in vec3 iP; in vec4 iR; out vec2 v; flat out float vS; flat out vec3 vC; void main() {
  float se = max(uSun.y, .16), co = sqrt(1. - se * se) / se, r = iR.x, up = iP.y / r; vec2 L = -normalize(uSun.xz + 1e-4), M = vec2(-L.y, L.x); float far = up * co + 1. / se + .5;
  v = vec2(mix(-1.7, far, a.x * .5 + .5), a.y * 1.7); vec2 q = iP.xz + (L * v.x + M * v.y) * r; vS = iR.z; vC = uPal[int(iR.y)]; gl_Position = clip(vec3(q.x, 0., q.y)); }`,
      `in vec2 v; flat in float vS; flat in vec3 vC; uniform float uCaus; void main() {
  float se = max(uSun.y, .16), co = sqrt(1. - se * se) / se, d = length(vec2((v.x - co) * se, v.y)); float sh = smoothstep(1.16, .66, d) * .62, ao = exp(-dot(v, v) * 1.25) * .62;
  float w = .20 + .10 * max(v.x, 0.), c = exp(-pow(v.y / w, 2.)) * smoothstep(.15, 1.1, v.x) * smoothstep(co + 1. / se, co, v.x); c += .5 * exp(-pow((d - .80) / .12, 2.)) * smoothstep(.4, 1.6, v.x);
  o = vec4(enc(mix(vC, vec3(1.), .28) * uSunC * c * uCaus * .50) * .80, 1. - (1. - sh) * (1. - ao)) * vS; }`],

    marble: [`in vec2 a; in vec3 iP; in vec4 iR; in vec4 iQ; out vec2 vA; flat out vec3 vP; flat out vec4 vR, vQ; void main() { vA = a * 1.06; vP = iP; vR = iR; vQ = iQ; gl_Position = clip(iP + vec3(vA * iR.x, 0.)); }`, `
in vec2 vA; flat in vec3 vP; flat in vec4 vR, vQ;   // vR: size, colour, opacity, glow
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(cross(v, q.xyz) + q.w * v, q.xyz); }
void main() {
  vec3 D = normalize(vP - vec3(uEye.x, uCam.w, 0.)), X = normalize(vec3(D.z, 0., -D.x)), Y = cross(D, X); float r = vR.x, q = length(vA), px = fwidth(q);
  float cover = smoothstep(1., 1. - px * 1.5, q); if (cover <= 0.) discard; float h = sqrt(max(1. - q * q, .0004)); vec3 N = normalize(X * vA.x + Y * vA.y - D * h);
  int ci = int(vR.y + .5); vec3 tint = uPal[ci], A = normalize(uSun);
  vec3 T = refract(D, N, .66); float len = -2. * dot(T, N); vec3 Q = N + T * len, E = refract(T, -Q, 1.5); if (dot(E, E) < .1) E = reflect(T, -Q);   // in at one side of the glass, out at the other
  float ground = clamp(.55 + .6 * Q.y + (vP.y / r - 1.) * .3, 0., 1.); vec3 col = env(E, 2.6) * mix(.45, 1.08, ground) * exp(-(1. - tint) * len * .85);
  // ribbons of coloured glass twisted inside, seen through the curved surface
  vec3 l0 = turn(vQ, N), l1 = turn(vQ, Q), sl = turn(vQ, A); vec4 acc = vec4(0.); float jit = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  for (int i = 0; i < 14; i++) {
    vec3 p = mix(l0, l1, (float(i) + jit) / 14.); float rho = length(p.xz), th = atan(p.z, p.x) + p.y * 1.9 + rho * .8, v = abs(sin(th * 1.5)) * rho;
    float k = smoothstep(.17, .05, v) * smoothstep(.80, .60, rho) * smoothstep(.90, .60, abs(p.y)); if (k < .01) continue;
    vec3 side = cos(th * 1.5) > 0. ? tint : mix(tint, vec3(1., .97, .9), .22); vec3 rc = mix(vec3(.95, .93, .88), side, smoothstep(.02, .20, rho)); float lit = .5 + .5 * dot(p, sl) / (length(p) + .05);
    rc *= uSky * .62 + uSunC * (.10 + .85 * lit * lit); acc += (1. - acc.a) * vec4(rc, 1.) * k * .42;
  }
  col = mix(col, acc.rgb / max(acc.a, .001), acc.a * .95);
  float s = max(dot(E, A), 0.); col += mix(tint, vec3(1.), .25) * uSunC * (pow(s, 6.) * .50 + pow(s, 80.) * 1.6);   // sunlight gathered by the glass
  vec3 R = reflect(D, N); float m = max(dot(R, A), 0.), fr = .055 + .945 * pow(1. - h, 4.); col = mix(col, env(R, 2.2) * 1.15, fr) + uSunC * (pow(m, 900.) * 12. + pow(m, 60.) * .18);
  col *= mix(.40, 1., smoothstep(-1.05, -.30, N.y + max(vP.y / r - 1., 0.) * .7)); col += tint * vR.w * (.35 + .65 * h);
  o = vec4(enc(col), 1.) * cover * vR.z;
}`],

    wall: [`in vec3 a; in vec2 b; out vec2 v; void main() { v = b; gl_Position = clip(a); }`, HOLES + `
in vec2 v; uniform sampler2D uWall; uniform float uTop, uSolid, uGlow, uWarn; uniform vec4 uWallMap;
void main() {
  float px = max(fwidth(v.x), fwidth(v.y)); vec3 st = texture(uWall, v * uWallMap.z + uWallMap.xy).rgb, wide = textureLod(uWall, v * uWallMap.z + uWallMap.xy, 5.).rgb; float grain = st.g / max(wide.g, .02);
  if (uTop > .5) { o = vec4(enc(st * (uSky * .8 + uSunC * 1.25)), 1.) * uSolid; return; }
  float sd = slab(v) - (grain - 1.) * .030; if (sd > px) discard; Hole h = hole(v); float R = uSlab.w * mix(1., uOpen, h.fresh), r = length(h.d) + (grain - 1.) * .008; vec2 n = h.d / max(r, .001);
  vec3 c = st * mix(.50, 1., smoothstep(-.05, 1.1, v.y)); c *= 1. + smoothstep(-.13, -.02, sd) * mix(-.25, .75, smoothstep(uSlab.y - .5, uSlab.y - .1, v.y));   // worn edges catch the sky
  vec3 deep = vec3(0.); float solid = 1.;
  if (h.on > .5) {
    float rim = smoothstep(R + .075, R + .01, r); c *= 1. + rim * (.06 - n.y * .55);
    float ring = smoothstep(px, -px, abs(r - R - .030) - .024) * smoothstep(.62, .98, grain + .12); vec3 paint = h.fresh > .5 ? mix(vec3(.92), vec3(1.6, .06, .05), uWarn * (1. - h.fill)) : uPal[h.ci] * 1.15; c = mix(c, paint * (.55 + .45 * grain) + (uGlow + uWarn * h.fresh * (1. - h.fill)) * paint, ring * (h.fresh > .5 ? uOpen : 1.) * .92);
    vec3 d = ray(gl_FragCoord.xy); vec2 m = d.xy; float A = dot(m, m), B = dot(h.d, m), t = (-B + sqrt(max(B * B - A * (dot(h.d, h.d) - R * R), 0.))) / max(A, 1e-4), T = uGate.z / uGate.y;   // look down the hole to its side or out of the back
    vec2 w = (h.d + m * t) / R; float f = clamp(t / T, 0., 1.), lit = max(dot(vec3(-w, 0.), uSun), 0.) * smoothstep(.15, .9, f); deep = wide * (.10 + .42 * f * f) + wide * uSunC * lit * 1.3;
    float in_ = smoothstep(px, -px, r - R), back = smoothstep(-.02, .02, 1. - t / T); c = mix(c, mix(wide * .05, deep, back), in_); solid = mix(1., max(back, .72), in_);
  }
  o = vec4(enc(c), 1.) * smoothstep(px, -px, sd) * solid * uSolid;
}`],

    sprite: [`in vec2 a; uniform vec4 uBox, uRect; uniform vec3 uTurn; out vec2 v; void main() { v = vec2(mix(uRect.x, uRect.z, a.x * .5 + .5), mix(uRect.w, uRect.y, a.y * .5 + .5)); vec2 p = vec2(a.x, a.y * .5 + .5) * uBox.zw; p = vec2(p.x * uTurn.x - p.y * uTurn.y, p.x * uTurn.y + p.y * uTurn.x);
  gl_Position = clip(vec3(uBox.x + p.x, uTurn.z + p.y, uBox.y)); }`,
      `in vec2 v; uniform sampler2D uTex; uniform vec4 uTint; uniform float uSoft; void main() { vec4 t = texture(uTex, v, uSoft); vec3 c = pow(t.rgb / max(t.a, .004), vec3(2.2)); o = vec4(enc(c * uTint.rgb), 1.) * t.a * uTint.a; }`],

    lying: [`in vec3 a; in vec2 b; out vec2 v; void main() { v = b; gl_Position = clip(a); }`,
      `in vec2 v; uniform sampler2D uTex; uniform vec4 uTint; uniform float uSoft; void main() { vec4 t = texture(uTex, v, uSoft); vec3 c = pow(t.rgb / max(t.a, .004), vec3(2.2)); o = vec4(enc(c * uTint.rgb), 1.) * t.a * uTint.a; }`],

    rock: [`in vec3 a; in vec3 b; in float c; out vec3 v, w; out float f; void main() { v = b; w = a; f = c; gl_Position = clip(a); gl_Position.z = (a.z * .1 - 1.) * a.z * .9; }`,
      `in vec3 v, w; in float f; uniform sampler2D uWall; void main() { vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (n.z > 0.) n = -n; vec3 st = texture(uWall, v.xy + v.z * .7).rgb;
  o = vec4(enc(st * (uSky * (.55 + .45 * n.y) + uSunC * max(dot(n, uSun), 0.) * 1.5 + .12)), 1.) * f; }`],

    puff: [`in vec2 a; in vec3 iP; in vec4 iR; out vec2 v; flat out vec4 vR; void main() { v = a; vR = iR; gl_Position = clip(iP + vec3(a * iR.x, 0.)); }`,
      `in vec2 v; flat in vec4 vR; uniform sampler2D uWall; uniform float uDisc; void main() { float d = length(v); if (d > 1.) discard; vec3 c = vR.y < 0. ? uSunC : uPal[int(vR.y)]; if (uDisc > 1.5) { o = vec4((vR.y < 0. ? vec3(1., .58, .22) : c) * exp(-d * d * 5.) * vR.z * (1. - d), 0.); return; }
  if (uDisc > .5) { o = vec4(enc(c) * vR.z * (.65 + .35 * smoothstep(.6, .95, d)) * smoothstep(1., .9, d), 0.); return; }
  float n = textureLod(uWall, v * .16 + vR.w, 2.).g / max(textureLod(uWall, vec2(.5), 9.).g, .02); float a = smoothstep(1., .1, d + (n - 1.) * .55) * vR.z; o = vec4(enc(mix(uFloor, vec3(dot(uFloor, vec3(.33))), .35) * (uSky * .7 + uSunC * .75)), 1.) * a; }`],

    beam: [`in vec3 a; in vec2 b; out vec2 v; void main() { v = b; gl_Position = clip(a); }`,
      `in vec2 v; uniform vec4 uTint; uniform float uCore; void main() { float d = abs(v.y), g = exp(-d * d * 7.) * .55 + exp(-d * d * uCore) * 1.5; vec3 c = mix(uTint.rgb, vec3(1.), exp(-d * d * uCore * 2.2) * .85); o = vec4(c * g * uTint.a * smoothstep(1., .55, d), 0.); }`],

    veil: [`in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`, `uniform vec4 uTint; void main() { vec2 q = gl_FragCoord.xy / uRes * 2. - 1.; float v = dot(q * vec2(.62, .60), q * vec2(.62, .60)); o = vec4(uTint.rgb * uTint.a, clamp(v * v * .62 + uTint.a, 0., 1.)); }`]
  };

  MT.World = function (canvas) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return null;
    const progs = {}, tex = {}, quad = gl.createBuffer(), dyn = gl.createBuffer(), inst = gl.createBuffer(), aniso = gl.getExtension("EXT_texture_filter_anisotropic"); let place = null, unit = 0, now = null, lost = false;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; }, { once: true }); canvas.addEventListener("webglcontextrestored", () => { if (W.back) W.back(); }, { once: true });
    function start(name) { const [v, f] = P[name], p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS + v], [gl.FRAGMENT_SHADER, FS + f]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); progs[name] = { p, sh, u: {}, a: {}, vao: gl.createVertexArray() }; }
    Object.keys(P).forEach(start);   // all asked for at once, so the graphics card can build them side by side
    function use(name) {
      const q = progs[name]; if (!q.ok) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw Error(name + ": " + (gl.getShaderInfoLog(q.sh[0]) || "") + (gl.getShaderInfoLog(q.sh[1]) || "") + gl.getProgramInfoLog(q.p)); q.ok = true;
        for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(q.p, i).name; q.u[n.replace("[0]", "")] = gl.getUniformLocation(q.p, n); } for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_ATTRIBUTES) - 1; i >= 0; i--) { const n = gl.getActiveAttrib(q.p, i).name; q.a[n] = gl.getAttribLocation(q.p, n); } }
      gl.useProgram(q.p); gl.bindVertexArray(q.vao); now = q; unit = 0;
      set("uCam", W.cam); set("uEye", W.eye); set("uRes", [canvas.width, canvas.height]); set("uSun", place.sun); set("uSunC", place.sunC); set("uSky", place.sky); set("uFloor", place.floor); if (q.u.uPal) gl.uniform3fv(q.u.uPal, W.pal); bind("uBack", tex.back); return q;
    }
    function set(n, v) { const l = now.u[n]; if (l === undefined) return; if (typeof v === "number") gl.uniform1f(l, v); else gl["uniform" + v.length + "f"](l, ...v); }
    function bind(n, t) { if (now.u[n] === undefined || !t) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(now.u[n], unit++); }
    function attr(n, size, stride, off, div) { const l = now.a[n]; if (l === undefined) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(l, div || 0); }
    const corners = () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr("a", 2, 2, 0); };
    function texture(src, opt) {
      opt = opt || {}; const t = opt.into || gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !opt.data);
      if (opt.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, opt.w, opt.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, opt.flat ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      const near = opt.data ? gl.NEAREST : gl.LINEAR, wrap = opt.tile ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.data ? near : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      if (!opt.data) gl.generateMipmap(gl.TEXTURE_2D); if (opt.tile && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
    }
    const picture = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
    const lin = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2));

    const W = {
      gl, tex, texture, lin, cam: [1, 1, 0, 1], eye: [0, 0, 0], pal: new Float32Array(24), scale: 1,
      palette(list) { list.forEach((c, i) => W.pal.set(lin(c), i * 3)); },
      async place(p) {
        const names = Object.keys(p.pictures), imgs = await Promise.all(names.map(n => picture(p.pictures[n]))); if (lost) return false; place = p; Object.keys(tex).forEach(n => { gl.deleteTexture(tex[n]); delete tex[n]; }); W.pics = {}; names.forEach((n, i) => { W.pics[n] = imgs[i]; tex[n] = texture(imgs[i], { tile: n === "ground" || n === "wall", flat: n === "side" || n === "bag" }); });
        return true;
      },
      get ready() { return !!place && !lost; }, get at() { return place; },
      /* view: horizon and track size in CSS pixels; height of the eye follows from them */
      begin(v) {
        const d = Math.min(window.devicePixelRatio || 1, 2) * W.scale, w = Math.max(2, Math.round(v.W * d)), h = Math.max(2, Math.round(v.H * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const f = v.road * Z0; W.f = f; W.view = v; W.cam = [2 * f / v.W, 2 * f / v.H, 1 - 2 * v.hor / v.H, (v.y - v.hor) / v.road]; W.eye = [v.x || 0, v.time || 0, 0]; gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        use("back"); set("uLift", v.lift || 0); corners(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      px(p) { const v = W.view, k = W.f / p[2]; return { x: v.W / 2 + (p[0] - W.eye[0]) * k, y: v.hor + (W.cam[3] - p[1]) * k, k }; },
      ground(g) { use("ground"); bind("uGround", tex.ground); set("uMap", g.map); set("uTrack", g.track); set("uShade", place.shade); set("uWet", place.wet || 0); gate(g.gate); corners(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      /* list of [x, y, z, size, colour, opacity, glow, qx, qy, qz, qw] */
      marbles(list, shadows, caustic) {
        if (!list.length) return; const a = new Float32Array(list.length * 11); list.forEach((m, i) => a.set(m, i * 11)); use(shadows ? "shade" : "marble"); if (shadows) set("uCaus", caustic !== undefined ? caustic : place.caustic === undefined ? 1 : place.caustic); corners(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); attr("iP", 3, 11, 0, 1); attr("iR", 4, 11, 3, 1); attr("iQ", 4, 11, 7, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
      },
      wall(g) {
        const c = g.cell, w = g.slab[0] * c, h = g.slab[1] * c, z = g.z, t = z + g.thick, e = .10 * c; use("wall"); bind("uWall", tex.wall); gate(g); set("uGlow", g.glow || 0); set("uWarn", g.warn || 0); set("uSolid", g.solid === undefined ? 1 : g.solid); set("uWallMap", [.13 * g.slab[1], .4, g.grain || .22, 0]); gl.bindBuffer(gl.ARRAY_BUFFER, dyn);
        const face = (q, top) => { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW); attr("a", 3, 5, 0); attr("b", 2, 5, 3); set("uTop", top); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, k = g.slab[0] - .10;
        face([-w + e, h, z, -k, 0, w - e, h, z, k, 0, -w + e, h, t, -k, g.thick / c, w - e, h, t, k, g.thick / c], 1); const W2 = g.slab[0] + .2, H2 = g.slab[1] + .2; face([-W2 * c, 0, z, -W2, 0, W2 * c, 0, z, W2, 0, -W2 * c, H2 * c, z, -W2, H2, W2 * c, H2 * c, z, W2, H2], 0);
      },
      sprite(t, x, z, w, h, o) { o = o || {}; use("sprite"); bind("uTex", t); set("uBox", [x, z, w / 2, h]); set("uRect", o.rect || [0, 0, 1, 1]); set("uTint", o.tint || [1, 1, 1, 1]); set("uSoft", o.soft || 0); set("uTurn", [Math.cos(o.turn || 0), Math.sin(o.turn || 0), o.y || 0]); corners(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      lying(t, pts, rect, tint, soft) { use("lying"); bind("uTex", t); set("uTint", tint || [1, 1, 1, 1]); set("uSoft", soft || 0); const r = rect; gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...pts[0], r[0], r[3], ...pts[1], r[2], r[3], ...pts[2], r[0], r[1], ...pts[3], r[2], r[1]]), gl.DYNAMIC_DRAW); attr("a", 3, 5, 0); attr("b", 2, 5, 3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      rocks(a) { if (!a.length) return; use("rock"); bind("uWall", tex.wall); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); attr("a", 3, 7, 0); attr("b", 3, 7, 3); attr("c", 1, 7, 6); gl.drawArrays(gl.TRIANGLES, 0, a.length / 7); gl.disable(gl.DEPTH_TEST); },
      /* list of [x, y, z, size, colour (-1 sun), opacity, seed]; discs are out-of-focus lights, the rest is dust */
      puffs(list, discs) { if (!list.length) return; const a = new Float32Array(list.length * 7); list.forEach((m, i) => a.set(m, i * 7)); use("puff"); bind("uWall", tex.wall || tex.ground); set("uDisc", +discs || 0); corners(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); attr("iP", 3, 7, 0, 1); attr("iR", 4, 7, 3, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length); },
      /* a glowing beam between two points, w wide on screen */
      beam(p, q, w, tint, core) { use("beam"); set("uTint", tint); set("uCore", core || 90); const A = W.px(p), B = W.px(q), l = Math.hypot(B.x - A.x, B.y - A.y) || 1, nx = -(B.y - A.y) / l, ny = -(B.x - A.x) / l, k = (s, c, S) => [c[0] + nx * w * s, c[1] + ny * w * s, c[2]]; gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...k(-1, p, A), 0, -1, ...k(1, p, A), 0, 1, ...k(-1, q, B), 1, -1, ...k(1, q, B), 1, 1]), gl.DYNAMIC_DRAW); attr("a", 3, 5, 0); attr("b", 2, 5, 3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      veil(tint) { use("veil"); set("uTint", tint || [0, 0, 0, 0]); corners(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
      /* holes: [{x, row, ci, fresh, fill}] into a small picture that the wall and the ground both read */
      holes(list, g) {
        const n = 96, d = g.data = new Uint8Array(n * n * 4), own = g.own = new Uint8Array(n * n), gw = g.slab[0] * 2 + 1, gh = g.slab[1] + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * gw, y = (j + .5) / n * gh; let b = 0, bi = 0, bd = 1e9; for (let k = 0; k < list.length; k++) { const h = list[k], q = (h.x - x) * (h.x - x) + (1.10 + h.row * g.rowH - y) * (1.10 + h.row * g.rowH - y); if (q < bd) { bd = q; b = h; bi = k; } } own[j * n + i] = bi; d.set([128 + b.x * 2, b.row, 1 | (b.fresh ? 2 : 0) | b.ci << 2, b.fill ? 255 : 0], (j * n + i) * 4); }
        g.grid = [gw, gh]; g.tex = texture(d, { data: true, w: n, h: n, into: g.tex });
      },
      fillHoles(g, list) { for (let i = 0; i < g.own.length; i++) g.data[i * 4 + 3] = list[g.own[i]].fill ? 255 : 0; texture(g.data, { data: true, w: 96, h: 96, into: g.tex }); },
      forget(g) { if (g && g.tex) { gl.deleteTexture(g.tex); g.tex = null; } }
    };
    function gate(g) { if (!g || !g.tex) { set("uGate", [0, 1, 0, 1]); set("uSlab", [1, 1, .1, .4]); set("uGrid", [1, 1]); set("uOpen", 0); return; } bind("uHoles", g.tex); set("uGate", [g.z, g.cell, g.thick, g.rowH]); set("uSlab", [g.slab[0], g.slab[1], .16, .438]); set("uGrid", g.grid); set("uOpen", g.open); }
    W.palette(MT.COLORS); return W;
  };
  MT.World.Z0 = Z0;
})();
