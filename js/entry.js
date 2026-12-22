/* Abertura 3D: a Estátua da Liberdade, um avião subindo por trás dela e a bandeira dos EUA
   tremulando como rastro. WebGL puro (sem bibliotecas), com saída segura em qualquer falha. */
(function () {
  "use strict";
  const root = document.documentElement;
  const el = document.getElementById("entry");
  let finished = false, resolveDone;
  window.__jcEntry = new Promise((r) => (resolveDone = r));
  window.__jcEntryStarted = true;

  function finish(fast) {
    if (finished) return;
    finished = true;
    try { sessionStorage.setItem("jc_entry", "1"); } catch (e) {}
    root.classList.remove("entry-lock", "entry-hold");
    resolveDone(true);
    if (!el) { root.classList.remove("entry-play"); return; }
    el.classList.add("out");
    setTimeout(() => { root.classList.remove("entry-play"); el.remove(); }, fast ? 380 : 950);
  }
  if (!el || !root.classList.contains("entry-play")) { finished = true; root.classList.remove("entry-hold"); if (el) el.remove(); resolveDone(false); return; }
  root.classList.add("entry-lock");

  const canvas = el.querySelector("canvas");
  let gl = null;
  try { gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); } catch (e) {}
  if (!gl) { finish(true); return; }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); finish(true); });

  const skip = el.querySelector(".entry-skip");
  if (skip) skip.addEventListener("click", () => finish(true));
  el.addEventListener("pointerdown", (e) => { if (e.target !== skip) finish(true); });
  addEventListener("keydown", (e) => { if (!finished && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) finish(true); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(true); });

  /* ---------- utilidades ---------- */
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - x, 3);
  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, x) => a + (b - a) * x;
  const V3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  };
  function mul4(a, b) { const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  const T4 = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const S4 = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const basis = (r, u, f, p) => new Float32Array([r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, f[0], f[1], f[2], 0, p[0], p[1], p[2], 1]);
  function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); }
  function nmat(m) {
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1;
    return new Float32Array([A / det, B / det, C / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det, (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det]);
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

  /* ---------- shaders ---------- */
  function prog(vs, fs) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  }
  let LIT, RIB, SPR;
  try {
    // peças do avião: luz principal, contraluz e brilho especular
    LIT = prog(
      `attribute vec3 aP;attribute vec3 aN;uniform mat4 uM,uV,uP;uniform mat3 uNm;varying vec3 vN;varying vec3 vW;
       void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=normalize(uNm*aN);gl_Position=uP*uV*w;}`,
      `precision mediump float;varying vec3 vN;varying vec3 vW;uniform vec3 uC;uniform float uS,uG,uA;uniform vec3 uE;
       void main(){vec3 n=normalize(vN);vec3 v=normalize(uE-vW);vec3 L1=normalize(vec3(-.45,.8,.55)),L2=normalize(vec3(.7,-.35,.3));
       float d=max(dot(n,L1),0.)*.85+max(dot(n,L2),0.)*.22;vec3 h=normalize(L1+v);float sp=pow(max(dot(n,h),0.),uG)*uS;
       float rim=pow(1.-max(dot(n,v),0.),3.)*.45;vec3 col=uC*(.34+.66*d)+sp+rim*vec3(.85,.92,1.);gl_FragColor=vec4(col*uA,uA);}`
    );
    // bandeira: tecido acetinado, frente e verso iluminados, ponta some aos poucos
    RIB = prog(
      `attribute vec3 aP;attribute vec3 aN;attribute vec2 aT;uniform mat4 uV,uP;varying vec3 vN;varying vec2 vT;varying vec3 vW;
       void main(){vN=aN;vT=aT;vW=aP;gl_Position=uP*uV*vec4(aP,1.);}`,
      `precision mediump float;varying vec3 vN;varying vec2 vT;varying vec3 vW;uniform sampler2D uTex;uniform vec3 uE;uniform float uA;
       void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uE-vW);vec3 L=normalize(vec3(-.4,.75,.6));
       float d=.5+.5*dot(n,L);vec3 h=normalize(L+v);float sp=pow(max(dot(n,h),0.),24.)*.38+pow(max(dot(n,h),0.),6.)*.08;
       vec3 base=texture2D(uTex,vT).rgb;vec3 col=base*(.42+.7*d)+sp;
       float a=smoothstep(1.,.78,vT.x)*smoothstep(0.,.012,vT.x)*uA;gl_FragColor=vec4(col*a,a);}`
    );
    // estátua e nuvens: quadros com textura (alfa pré-multiplicado) e brilho que atravessa
    SPR = prog(
      `attribute vec2 aQ;uniform mat4 uM,uV,uP;varying vec2 vT;void main(){vT=vec2(aQ.x+.5,.5-aQ.y);gl_Position=uP*uV*uM*vec4(aQ,0.,1.);}`,
      `precision mediump float;varying vec2 vT;uniform sampler2D uTex;uniform float uA,uG;uniform vec3 uTint;
       void main(){vec4 c=texture2D(uTex,vT);if(c.a<.004)discard;float g=exp(-pow((vT.x*.7+vT.y*.55)-uG,2.)*90.)*.32;
       c.rgb=c.rgb*uTint+vec3(1.)*g*c.a;gl_FragColor=c*uA;}`
    );
  } catch (e) { finish(true); return; }

  /* ---------- malhas ---------- */
  function sphere(a, o) { const v = [], i = []; for (let y = 0; y <= a; y++) { const th = (y / a) * Math.PI; for (let x = 0; x <= o; x++) { const ph = (x / o) * 2 * Math.PI; const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph); v.push(nx, ny, nz, nx, ny, nz); } }
    for (let y = 0; y < a; y++) for (let x = 0; x < o; x++) { const p = y * (o + 1) + x, q = p + o + 1; i.push(p, q, p + 1, q, q + 1, p + 1); } return { v, i }; }
  function rbox(e) { // caixa arredondada (superelipsoide) de meia-largura 1
    const s = sphere(20, 40), v = [], pw = (a, k) => Math.sign(a) * Math.pow(Math.abs(a), k);
    for (let k = 0; k < s.v.length; k += 6) { const nx = s.v[k], ny = s.v[k + 1], nz = s.v[k + 2]; const gx = pw(nx, 2 - e), gy = pw(ny, 2 - e), gz = pw(nz, 2 - e), L = Math.hypot(gx, gy, gz) || 1;
      v.push(pw(nx, e), pw(ny, e), pw(nz, e), gx / L, gy / L, gz / L); } return { v, i: s.i }; }
  function upload(d) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.v), gl.STATIC_DRAW);
    const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d.i), gl.STATIC_DRAW); return { b, i, n: d.i.length }; }
  const MESH = { sph: upload(sphere(24, 40)), box: upload(rbox(0.3)) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
  const NSEG = 110, ribPos = new Float32Array((NSEG + 1) * 2 * 8), ribBuf = gl.createBuffer();
  const ribIdx = []; for (let k = 0; k < NSEG; k++) { const a = k * 2; ribIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const ribIbuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribIbuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ribIdx), gl.STATIC_DRAW);

  /* ---------- texturas ---------- */
  function tex(src, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
  }
  function flagCanvas() { // bandeira dos EUA desenhada no formato de faixa: cantão com 50 estrelas e 13 listras
    const W = 2048, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    const red = "#B22234", white = "#FFFFFF", blue = "#3C3B6E", sh = H / 13;
    for (let k = 0; k < 13; k++) { x.fillStyle = k % 2 ? white : red; x.fillRect(0, k * sh, W, Math.ceil(sh)); }
    const cw = 300, ch = sh * 7; x.fillStyle = blue; x.fillRect(0, 0, cw, ch);
    const star = (cx, cy, r) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
    x.fillStyle = white; const gx = cw / 12, gy = ch / 10;
    for (let row = 0; row < 9; row++) { const n = row % 2 ? 5 : 6; for (let k = 0; k < n; k++) star(gx * (row % 2 ? 2 + k * 2 : 1 + k * 2), gy * (row + 1), gy * 0.42); }
    // textura de tecido muito sutil
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,.06)"); g.addColorStop(.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.08)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    return c;
  }
  function cloudCanvas(seed) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let k = 0; k < 16; k++) { const cx = 60 + rnd() * 136, cy = 110 + rnd() * 60 - k * 1.2, r = 28 + rnd() * 46;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(.6, "rgba(250,252,255,.28)"); g.addColorStop(1, "rgba(240,246,253,0)");
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    return c;
  }
  const flagTex = tex(flagCanvas(), true);
  const cloudTex = [tex(cloudCanvas(7), false), tex(cloudCanvas(42), false), tex(cloudCanvas(1234), false)];
  let statueTex = null, statueAR = 307 / 752;

  /* ---------- câmera e layout ---------- */
  const FOV = (35 * Math.PI) / 180, CAMZ = 10, EYE = [0, 0, CAMZ];
  let W = 1, H = 1, asp = 1, P = persp(FOV, 1, 0.1, 100), V = T4(0, 0, -CAMZ), halfH0 = CAMZ * Math.tan(FOV / 2);
  const hH = (z) => (CAMZ - z) * Math.tan(FOV / 2), hW = (z) => hH(z) * asp;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, Math.round(innerWidth * dpr)); H = Math.max(1, Math.round(innerHeight * dpr));
    canvas.width = W; canvas.height = H; asp = innerWidth / Math.max(1, innerHeight); P = persp(FOV, asp, 0.1, 100);
  }
  resize(); addEventListener("resize", resize);
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  addEventListener("pointermove", (e) => { tmx = (e.clientX / innerWidth - 0.5) * 2; tmy = (e.clientY / innerHeight - 0.5) * 2; });

  // trajetória do avião (frações da tela + profundidade): sobe de baixo-esquerda para cima-direita, por trás da estátua
  const CP = [[-0.78, -1.4, -1.6], [-0.32, -0.42, -2.3], [0.22, 0.38, -3.7], [0.92, 1.55, -6.6]];
  function bez(s) {
    if (s < 0) { const d = V3.sub(CP[1], CP[0]); return V3.add(CP[0], V3.mul(d, 3 * s)); }
    if (s > 1) { const d = V3.sub(CP[3], CP[2]); return V3.add(CP[3], V3.mul(d, 3 * (s - 1))); }
    const u = 1 - s; return [0, 1, 2].map((k) => u * u * u * CP[0][k] + 3 * u * u * s * CP[1][k] + 3 * u * s * s * CP[2][k] + s * s * s * CP[3][k]);
  }
  function world(s) { const f = bez(s); const z = f[2], k = asp < 1 ? 0.8 : 1; return [f[0] * hW(z) * k, f[1] * hH(z), z]; }
  function tangent(s) { return V3.norm(V3.sub(world(s + 0.004), world(s - 0.004))); }

  /* ---------- desenho ---------- */
  const attribs = (...locs) => { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); locs.forEach((l) => l >= 0 && gl.enableVertexAttribArray(l)); };
  function drawLit(meshName, M, color, spec, gloss, alpha) {
    const m = MESH[meshName]; gl.uniformMatrix4fv(LIT.u.uM, false, M); gl.uniformMatrix3fv(LIT.u.uNm, false, nmat(M));
    gl.uniform3fv(LIT.u.uC, hex(color)); gl.uniform1f(LIT.u.uS, spec); gl.uniform1f(LIT.u.uG, gloss); gl.uniform1f(LIT.u.uA, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(LIT.a.aP, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(LIT.a.aP);
    gl.vertexAttribPointer(LIT.a.aN, 3, gl.FLOAT, false, 24, 12); gl.enableVertexAttribArray(LIT.a.aN);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  }
  // avião montado com peças: fuselagem, cabine, asas enflechadas, motores, profundores e leme
  const PLANE = [
    ["sph", [0, 0, 0.02], [0.088, 0.088, 0.47], 0, 0, 0, "#FAFBFD", 0.9, 70],
    ["sph", [0, 0.012, -0.36], [0.064, 0.07, 0.2], 0, 0, 0, "#F3F5F9", 0.8, 60],
    ["sph", [0, 0.046, 0.36], [0.056, 0.034, 0.085], 0, 0, 0, "#141B5C", 1.4, 120],
    ["sph", [0, -0.05, 0.04], [0.07, 0.035, 0.36], 0, 0, 0, "#141B5C", 0.6, 50],
    ["box", [0.25, -0.03, 0.0], [0.25, 0.011, 0.075], 0, 0.42, 0.07, "#F7F8FB", 0.7, 50],
    ["box", [-0.25, -0.03, 0.0], [0.25, 0.011, 0.075], 0, -0.42, -0.07, "#F7F8FB", 0.7, 50],
    ["box", [0.475, 0.012, -0.105], [0.006, 0.032, 0.03], 0, 0.42, 0, "#E2232B", 0.9, 60],
    ["box", [-0.475, 0.012, -0.105], [0.006, 0.032, 0.03], 0, -0.42, 0, "#E2232B", 0.9, 60],
    ["sph", [0.17, -0.072, 0.1], [0.036, 0.036, 0.095], 0, 0, 0, "#141B5C", 1.1, 90],
    ["sph", [-0.17, -0.072, 0.1], [0.036, 0.036, 0.095], 0, 0, 0, "#141B5C", 1.1, 90],
    ["box", [0.095, 0.012, -0.42], [0.095, 0.008, 0.045], 0, 0.5, 0, "#F7F8FB", 0.7, 50],
    ["box", [-0.095, 0.012, -0.42], [0.095, 0.008, 0.045], 0, -0.5, 0, "#F7F8FB", 0.7, 50],
    ["box", [0, 0.11, -0.44], [0.008, 0.1, 0.06], -0.55, 0, 0, "#E2232B", 1.0, 70],
  ];
  function drawPlane(PM) {
    for (const [m, p, s, rx, ry, rz, c, sp, g] of PLANE) {
      const L = mul4(T4(p[0], p[1], p[2]), mul4(RY(ry), mul4(RX(rx), mul4(RZ(rz), S4(s[0], s[1], s[2])))));
      drawLit(m, mul4(PM, L), c, sp, g, 1);
    }
  }
  function cable(a, b) { // cabo de reboque entre a cauda e a faixa
    const d = V3.sub(b, a), len = Math.hypot(d[0], d[1], d[2]) || 1e-4, f = V3.norm(d);
    let r = V3.cross([0, 0, 1], f); if (Math.hypot(r[0], r[1], r[2]) < 1e-3) r = [1, 0, 0]; r = V3.norm(r); const u = V3.cross(f, r);
    drawLit("box", mul4(basis(r, u, f, V3.mul(V3.add(a, b), 0.5)), S4(0.0045, 0.0045, len / 2)), "#2A2F5C", 0.3, 20, 1);
  }
  function buildRibbon(sHead, t, len, width) {
    let p = 0; const mids = [], sides = [];
    for (let k = 0; k <= NSEG; k++) {
      const f = k / NSEG, s = sHead - len * f, c = world(s), T = tangent(s);
      const toCam = V3.norm(V3.sub(EYE, c)); let side = V3.norm(V3.cross(T, toCam)); let nrm = V3.norm(V3.cross(side, T));
      const tw = 0.55 * f * Math.sin(t * 2.1 + f * 5.2) + 0.18 * Math.sin(t * 1.3);
      const sd = V3.add(V3.mul(side, Math.cos(tw)), V3.mul(nrm, Math.sin(tw))); nrm = V3.norm(V3.cross(sd, T)); side = sd;
      const amp = (asp > 1 ? 0.22 : 0.17) * Math.pow(f, 0.85) * cl(f * 12);
      const wave = amp * Math.sin(f * Math.PI * 2 * 2.3 - t * 8.4) + amp * 0.35 * Math.sin(f * Math.PI * 2 * 5.1 - t * 13.0);
      const mid = V3.add(c, V3.mul(nrm, wave)); mids.push(mid); sides.push(side);
    }
    for (let k = 0; k <= NSEG; k++) {
      const f = k / NSEG, w = width * (1 - 0.12 * f), mid = mids[k], side = sides[k];
      const along = V3.sub(mids[Math.min(NSEG, k + 1)], mids[Math.max(0, k - 1)]); const n = V3.norm(V3.cross(side, along));
      for (const sgn of [-1, 1]) { const q = V3.add(mid, V3.mul(side, (sgn * w) / 2));
        ribPos.set([q[0], q[1], q[2], n[0], n[1], n[2], f, sgn < 0 ? 0 : 1], p); p += 8; }
    }
    return mids[0];
  }
  const CLOUDS = [ // x, y (fração da tela), z, tamanho, textura, opacidade, deriva
    [-0.85, 0.55, -7, 7.5, 0, 0.75, 0.018], [0.7, 0.72, -6, 6.5, 1, 0.7, -0.015], [0.2, -0.05, -5.2, 5.2, 2, 0.45, 0.02],
    [-0.55, -0.62, 1.2, 4.6, 1, 0.9, 0.012], [0.6, -0.78, 1.6, 5.2, 0, 0.95, -0.01], [0.0, -0.92, 2.4, 6.4, 2, 1.0, 0.008],
    [0.85, 0.2, -2.6, 3.6, 0, 0.55, -0.02],
  ];
  function drawSprite(texId, M, alpha, glint, tint) {
    gl.bindTexture(gl.TEXTURE_2D, texId); gl.uniformMatrix4fv(SPR.u.uM, false, M); gl.uniform1f(SPR.u.uA, alpha); gl.uniform1f(SPR.u.uG, glint); gl.uniform3fv(SPR.u.uTint, tint || [1, 1, 1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const DUR = 4.1; let t0 = 0, raf = 0;
  const TEST = /[?&]entrytest\b/.test(location.search);
  function draw(t) {
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    const camX = Math.sin(t * 0.4) * 0.06 + mx * 0.18, camY = 0.06 - my * 0.1;
    V = mul4(RX(-my * 0.012), mul4(RY(mx * 0.02), T4(-camX, -camY, -CAMZ))); EYE[0] = camX; EYE[1] = camY;
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);

    // nuvens do fundo
    const sprites = [];
    CLOUDS.forEach((c, i) => { const z = c[2]; const x = (c[0] + c[6] * t) * hW(z) * (asp < 1 ? 1.25 : 1), y = c[1] * hH(z);
      sprites.push({ z, i, x, y, s: c[3] * (asp < 1 ? 0.8 : 1), tx: cloudTex[c[4]], a: c[5] * eo(seg(t, 0.05 + i * 0.05, 1.1 + i * 0.05)) }); });
    const drawClouds = (pred) => {
      gl.useProgram(SPR.p); gl.uniformMatrix4fv(SPR.u.uV, false, V); gl.uniformMatrix4fv(SPR.u.uP, false, P);
      attribs(SPR.a.aQ); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(SPR.a.aQ, 2, gl.FLOAT, false, 0, 0);
      gl.depthMask(false);
      sprites.filter(pred).sort((a, b) => a.z - b.z).forEach((c) => drawSprite(c.tx, mul4(T4(c.x, c.y, c.z), S4(c.s, c.s * 0.62, 1)), c.a, -9));
      gl.depthMask(true);
    };
    drawClouds((c) => c.z < -4.5);

    // avião + bandeira
    const sp = Math.pow(cl((t - 0.5) / 2.85, 0, 1.4), 1.12);
    if (t > 0.45) {
      const pos = world(sp), F = tangent(sp), toCam = V3.norm(V3.sub(EYE, pos));
      let up = V3.norm(V3.sub(toCam, V3.mul(F, V3.dot(toCam, F)))); let r = V3.norm(V3.cross(up, F));
      const roll = 0.32 + 0.1 * Math.sin(t * 1.7); const r2 = V3.add(V3.mul(r, Math.cos(roll)), V3.mul(up, Math.sin(roll))); up = V3.norm(V3.cross(F, r2)); r = r2;
      const ps = asp > 1 ? 1.55 : 1.05; const PM = mul4(basis(r, up, F, pos), S4(ps, ps, ps));
      gl.useProgram(RIB.p); gl.uniformMatrix4fv(RIB.u.uV, false, V); gl.uniformMatrix4fv(RIB.u.uP, false, P); gl.uniform3fv(RIB.u.uE, EYE); gl.uniform1f(RIB.u.uA, 1);
      const head = buildRibbon(sp - (asp > 1 ? 0.07 : 0.055), t, 0.5, asp > 1 ? 0.7 : 0.52);
      attribs(RIB.a.aP, RIB.a.aN, RIB.a.aT); gl.bindBuffer(gl.ARRAY_BUFFER, ribBuf); gl.bufferData(gl.ARRAY_BUFFER, ribPos, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(RIB.a.aP, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(RIB.a.aP);
      gl.vertexAttribPointer(RIB.a.aN, 3, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(RIB.a.aN);
      gl.vertexAttribPointer(RIB.a.aT, 2, gl.FLOAT, false, 32, 24); gl.enableVertexAttribArray(RIB.a.aT);
      gl.bindTexture(gl.TEXTURE_2D, flagTex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribIbuf);
      gl.drawElements(gl.TRIANGLES, NSEG * 6, gl.UNSIGNED_SHORT, 0);
      attribs(LIT.a.aP, LIT.a.aN);
      gl.useProgram(LIT.p); gl.uniformMatrix4fv(LIT.u.uV, false, V); gl.uniformMatrix4fv(LIT.u.uP, false, P); gl.uniform3fv(LIT.u.uE, EYE);
      drawPlane(PM);
      const tail = V3.add(pos, V3.mul(F, -0.49 * ps)); cable(tail, head);
    }

    drawClouds((c) => c.z >= -4.5 && c.z < 0);
    // estátua (sempre à frente do avião) com brilho que passa
    if (statueTex) {
      const z = 0, hh = hH(z), ww = hW(z);
      let Hs = 2 * hh * 0.9; if (Hs * statueAR > 2 * ww * 0.72) Hs = (2 * ww * 0.72) / statueAR;
      const rise = eo(seg(t, 0, 1.25)), bottom = -hh * 1.03 + (2 * hh * 0.9 - Hs) * 0.35;
      const sc = lerp(0.95, 1, rise) * (1 + 0.006 * Math.sin(t * 1.4));
      const cy = bottom + Hs / 2 - (1 - rise) * Hs * 0.18;
      gl.useProgram(SPR.p); gl.uniformMatrix4fv(SPR.u.uV, false, V); gl.uniformMatrix4fv(SPR.u.uP, false, P);
      attribs(SPR.a.aQ); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(SPR.a.aQ, 2, gl.FLOAT, false, 0, 0);
      gl.depthMask(false);
      drawSprite(statueTex, mul4(T4(mx * -0.05, cy, z), S4(Hs * statueAR * sc, Hs * sc, 1)), cl(seg(t, 0, 0.7)), lerp(-0.4, 1.6, seg(t, 0.5, 2.1)), [1.08, 1.08, 1.1]);
      gl.depthMask(true);
    }
    // nuvens da frente (névoa na base e uma nuvem que o avião atravessa)
    drawClouds((c) => c.z >= 0);

  }
  function loop(now) {
    if (finished) return;
    if (!t0) t0 = now; const t = (now - t0) / 1000;
    draw(t);
    if (t > DUR) { finish(false); return; }
    raf = requestAnimationFrame(loop);
  }

  // começa quando a estátua carrega (com limite de espera)
  const img = new Image();
  let started = false;
  const start = () => { if (started || finished) return; started = true; el.classList.add("on"); if (TEST) { window.__entryDraw = (t) => { mx = tmx = 0; my = tmy = 0; draw(t); return { statue: !!statueTex, ar: statueAR, w: W, h: H }; }; return; } raf = requestAnimationFrame(loop); };
  img.onload = () => { try { statueAR = img.naturalWidth / img.naturalHeight; statueTex = tex(img, false); } catch (e) { statueTex = null; } if (!statueTex) { finish(true); return; } start(); };
  img.onerror = () => finish(true);
  img.src = el.getAttribute("data-statue") || "assets/statue.webp";
  if (!TEST) { setTimeout(() => { if (!started) finish(true); }, 2600); setTimeout(() => finish(false), 9000); } // trava de segurança
})();
