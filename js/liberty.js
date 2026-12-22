/* Topo do site: a Estátua da Liberdade no lugar da foto e um avião 3D que sobe por trás dela
   puxando a bandeira dos EUA, em ciclo. WebGL puro (sem bibliotecas). Se o WebGL faltar ou falhar,
   ou se a pessoa pediu menos movimento, fica a estátua parada (a imagem do HTML). */
(function () {
  "use strict";
  const fig = document.getElementById("liberty");
  if (!fig) return;
  const canvas = fig.querySelector(".lib-gl"), still = fig.querySelector(".lib-still");
  const TEST = /[?&]libtest\b/.test(location.search);
  const off = () => { if (canvas && canvas.parentNode) canvas.remove(); fig.classList.remove("gl-on"); };
  let reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (!canvas || !still || (reduce && !TEST)) { off(); return; }

  let gl = null;
  try { gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: TEST }); } catch (e) {}
  if (!gl) { off(); return; }
  let dead = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); off(); });

  /* ---------- utilidades ---------- */
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - x, 3);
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
    // estátua: quadro com textura (alfa pré-multiplicado) e um brilho que atravessa
    SPR = prog(
      `attribute vec2 aQ;uniform mat4 uM,uV,uP;varying vec2 vT;void main(){vT=vec2(aQ.x+.5,.5-aQ.y);gl_Position=uP*uV*uM*vec4(aQ,0.,1.);}`,
      `precision mediump float;varying vec2 vT;uniform sampler2D uTex;uniform float uA,uG;
       void main(){vec4 c=texture2D(uTex,vT);if(c.a<.004)discard;float g=exp(-pow((vT.x*.7+vT.y*.55)-uG,2.)*90.)*.3;
       c.rgb=c.rgb+vec3(1.)*g*c.a;gl_FragColor=c*uA;}`
    );
  } catch (e) { off(); return; }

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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("texture");
    return t;
  }
  function flagCanvas() { // bandeira dos EUA em formato de faixa: cantão com 50 estrelas e 13 listras
    const W = 2048, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    const red = "#B22234", white = "#FFFFFF", blue = "#3C3B6E", sh = H / 13;
    for (let k = 0; k < 13; k++) { x.fillStyle = k % 2 ? white : red; x.fillRect(0, k * sh, W, Math.ceil(sh)); }
    const cw = 300, ch = sh * 7; x.fillStyle = blue; x.fillRect(0, 0, cw, ch);
    const star = (cx, cy, r) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
    x.fillStyle = white; const gx = cw / 12, gy = ch / 10;
    for (let row = 0; row < 9; row++) { const n = row % 2 ? 5 : 6; for (let k = 0; k < n; k++) star(gx * (row % 2 ? 2 + k * 2 : 1 + k * 2), gy * (row + 1), gy * 0.42); }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,.06)"); g.addColorStop(.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.08)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    return c;
  }
  let flagTex = null, statueTex = null;
  try { flagTex = tex(flagCanvas(), true); } catch (e) { off(); return; }

  /* ---------- câmera fixa: o plano z=0 coincide com a página, então a estátua cai exatamente sobre a imagem ---------- */
  const FOV = (35 * Math.PI) / 180, CAMZ = 10, EYE = [0, 0, CAMZ], V = T4(0, 0, -CAMZ);
  let W = 1, H = 1, cw = 1, ch = 1, asp = 1, P = persp(FOV, 1, 0.1, 100);
  const hH = (z) => (CAMZ - z) * Math.tan(FOV / 2), hW = (z) => hH(z) * asp;
  const S = { x: 0, y: 0, h: 1, w: 1 }; // estátua em NDC do canvas: centro, altura e largura
  let Hs = 300; // altura da estátua em px CSS
  function layout() {
    cw = Math.max(1, canvas.clientWidth); ch = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.round(cw * dpr); H = Math.round(ch * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    asp = cw / ch; P = persp(FOV, asp, 0.1, 100);
    // posição da imagem da estátua (caixa de layout, sem as transformações de animação)
    Hs = still.offsetHeight || ch * 0.6;
    const sw = still.offsetWidth || Hs * (307 / 752);
    const cx = still.offsetLeft + sw / 2 - canvas.offsetLeft, cy = still.offsetTop + Hs / 2 - canvas.offsetTop;
    S.x = (cx / cw) * 2 - 1; S.y = 1 - (cy / ch) * 2; S.h = (Hs / ch) * 2; S.w = (sw / cw) * 2;
    dirty = true;
  }

  // trajetória em unidades da estátua (u para a direita, v para cima; a estátua vai de v=-0.5 a v=0.5) + profundidade
  const CP = [[-1.15, -0.88, -0.7], [-0.5, -0.34, -1.3], [0.04, 0.06, -2.0], [1.2, 0.74, -3.2]];
  function bez(s) {
    if (s < 0) { const d = V3.sub(CP[1], CP[0]); return V3.add(CP[0], V3.mul(d, 3 * s)); }
    if (s > 1) { const d = V3.sub(CP[3], CP[2]); return V3.add(CP[3], V3.mul(d, 3 * (s - 1))); }
    const u = 1 - s; return [0, 1, 2].map((k) => u * u * u * CP[0][k] + 3 * u * u * s * CP[1][k] + 3 * u * s * s * CP[2][k] + s * s * s * CP[3][k]);
  }
  const hx = () => S.h * (ch / cw); // altura da estátua medida em unidades de NDC horizontal
  function world(s) { const f = bez(s), z = f[2]; return [(S.x + f[0] * hx()) * hW(z), (S.y + f[1] * S.h) * hH(z), z]; }
  function tangent(s) { return V3.norm(V3.sub(world(s + 0.004), world(s - 0.004))); }
  const planeScale = () => { const z = -1.7, pxPerUnit = (ch / 2) / hH(z); return (0.27 * Hs) / pxPerUnit / 1.05; };

  /* ---------- desenho ---------- */
  const attribs = (...locs) => { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); locs.forEach((l) => l >= 0 && gl.enableVertexAttribArray(l)); };
  function drawLit(meshName, M, color, spec, gloss) {
    const m = MESH[meshName]; gl.uniformMatrix4fv(LIT.u.uM, false, M); gl.uniformMatrix3fv(LIT.u.uNm, false, nmat(M));
    gl.uniform3fv(LIT.u.uC, hex(color)); gl.uniform1f(LIT.u.uS, spec); gl.uniform1f(LIT.u.uG, gloss); gl.uniform1f(LIT.u.uA, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.vertexAttribPointer(LIT.a.aP, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(LIT.a.aN, 3, gl.FLOAT, false, 24, 12);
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
  const PLANE_L = PLANE.map(([m, p, s, rx, ry, rz, c, sp, g]) => [m, mul4(T4(p[0], p[1], p[2]), mul4(RY(ry), mul4(RX(rx), mul4(RZ(rz), S4(s[0], s[1], s[2]))))), c, sp, g]);
  function cable(a, b, thick) { // cabo de reboque entre a cauda e a faixa
    const d = V3.sub(b, a), len = Math.hypot(d[0], d[1], d[2]) || 1e-4, f = V3.norm(d);
    let r = V3.cross([0, 0, 1], f); if (Math.hypot(r[0], r[1], r[2]) < 1e-3) r = [1, 0, 0]; r = V3.norm(r); const u = V3.cross(f, r);
    drawLit("box", mul4(basis(r, u, f, V3.mul(V3.add(a, b), 0.5)), S4(thick, thick, len / 2)), "#2A2F5C", 0.3, 20);
  }
  function buildRibbon(sHead, t, len, width, ampK) {
    let p = 0; const mids = [], sides = [];
    for (let k = 0; k <= NSEG; k++) {
      const f = k / NSEG, s = sHead - len * f, c = world(s), T = tangent(s);
      const toCam = V3.norm(V3.sub(EYE, c)); let side = V3.norm(V3.cross(T, toCam)); let nrm = V3.norm(V3.cross(side, T));
      const tw = 0.55 * f * Math.sin(t * 2.1 + f * 5.2) + 0.18 * Math.sin(t * 1.3);
      const sd = V3.add(V3.mul(side, Math.cos(tw)), V3.mul(nrm, Math.sin(tw))); nrm = V3.norm(V3.cross(sd, T)); side = sd;
      const amp = ampK * Math.pow(f, 0.85) * cl(f * 12);
      const wave = amp * Math.sin(f * Math.PI * 2 * 2.3 - t * 8.4) + amp * 0.35 * Math.sin(f * Math.PI * 2 * 5.1 - t * 13.0);
      mids.push(V3.add(c, V3.mul(nrm, wave))); sides.push(side);
    }
    for (let k = 0; k <= NSEG; k++) {
      const f = k / NSEG, w = width * (1 - 0.12 * f), mid = mids[k], side = sides[k];
      const along = V3.sub(mids[Math.min(NSEG, k + 1)], mids[Math.max(0, k - 1)]); const n = V3.norm(V3.cross(side, along));
      for (const sgn of [-1, 1]) { const q = V3.add(mid, V3.mul(side, (sgn * w) / 2));
        ribPos.set([q[0], q[1], q[2], n[0], n[1], n[2], f, sgn < 0 ? 0 : 1], p); p += 8; }
    }
    return mids[0];
  }

  // tempo: a estátua surge junto com a janela do topo; o avião passa a cada CYCLE segundos
  const RISE0 = 1.25, RISE1 = 2.75, FIRST = 2.2, PASS = 6.0, CYCLE = 9.5;
  function passAt(T) { if (T < FIRST) return -1; const k = (T - FIRST) % CYCLE; return k < PASS ? k / PASS : -1; }
  let dirty = true, lastStatic = false;

  function draw(T) {
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);

    // avião + bandeira (por trás da estátua)
    const x = passAt(T);
    if (x >= 0) {
      const sp = lerp(-0.12, 1.72, Math.pow(x, 1.06));
      const ps = planeScale();
      const pos = world(sp), F = tangent(sp), toCam = V3.norm(V3.sub(EYE, pos));
      let up = V3.norm(V3.sub(toCam, V3.mul(F, V3.dot(toCam, F)))); let r = V3.norm(V3.cross(up, F));
      const roll = 0.32 + 0.1 * Math.sin(T * 1.7); const r2 = V3.add(V3.mul(r, Math.cos(roll)), V3.mul(up, Math.sin(roll))); up = V3.norm(V3.cross(F, r2)); r = r2;
      const PM = mul4(basis(r, up, F, pos), S4(ps, ps, ps));
      gl.useProgram(RIB.p); gl.uniformMatrix4fv(RIB.u.uV, false, V); gl.uniformMatrix4fv(RIB.u.uP, false, P); gl.uniform3fv(RIB.u.uE, EYE); gl.uniform1f(RIB.u.uA, 1);
      const head = buildRibbon(sp - 0.085, T, 0.52, 0.5 * ps, 0.15 * ps);
      attribs(RIB.a.aP, RIB.a.aN, RIB.a.aT); gl.bindBuffer(gl.ARRAY_BUFFER, ribBuf); gl.bufferData(gl.ARRAY_BUFFER, ribPos, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(RIB.a.aP, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(RIB.a.aN, 3, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(RIB.a.aT, 2, gl.FLOAT, false, 32, 24);
      gl.bindTexture(gl.TEXTURE_2D, flagTex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribIbuf);
      gl.drawElements(gl.TRIANGLES, NSEG * 6, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(LIT.p); gl.uniformMatrix4fv(LIT.u.uV, false, V); gl.uniformMatrix4fv(LIT.u.uP, false, P); gl.uniform3fv(LIT.u.uE, EYE);
      attribs(LIT.a.aP, LIT.a.aN);
      for (const [m, L, c, s2, g] of PLANE_L) drawLit(m, mul4(PM, L), c, s2, g);
      cable(V3.add(pos, V3.mul(F, -0.49 * ps)), head, 0.004 * ps);
    }

    // estátua por cima, no lugar exato da imagem
    if (statueTex) {
      const rise = eo(seg(T, RISE0, RISE1));
      const hw = hW(0), hh = hH(0);
      const sx = S.x * hw, sy = (S.y - (1 - rise) * S.h * 0.08) * hh;
      const sc = lerp(0.96, 1, rise);
      const glintT = x >= 0 ? x : 2; // o brilho atravessa a estátua enquanto o avião passa
      gl.useProgram(SPR.p); gl.uniformMatrix4fv(SPR.u.uV, false, V); gl.uniformMatrix4fv(SPR.u.uP, false, P);
      attribs(SPR.a.aQ); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(SPR.a.aQ, 2, gl.FLOAT, false, 0, 0);
      gl.depthMask(false);
      gl.bindTexture(gl.TEXTURE_2D, statueTex);
      gl.uniformMatrix4fv(SPR.u.uM, false, mul4(T4(sx, sy, 0), S4(S.w * hw * sc, S.h * hh * sc, 1)));
      gl.uniform1f(SPR.u.uA, rise); gl.uniform1f(SPR.u.uG, lerp(-0.5, 1.7, seg(glintT, 0.15, 0.85)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
    }
    return x;
  }

  // relógio próprio: só anda com o topo visível e a aba aberta (sem saltos ao voltar)
  let raf = 0, visible = true, last = 0, clock = performance.now() / 1000;
  function loop(now) {
    raf = 0; if (dead) return;
    const n = now / 1000; if (last) clock += Math.min(0.1, n - last); last = n;
    const animating = clock < RISE1 + 0.05 || passAt(clock) >= 0 || passAt(clock - 0.05) >= 0;
    if (animating || dirty || !lastStatic) { draw(clock); dirty = false; lastStatic = !animating; }
    if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!TEST && !raf && !dead && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
  document.addEventListener("visibilitychange", wake);
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; wake(); }, { rootMargin: "80px" }).observe(fig);
  if ("ResizeObserver" in window) new ResizeObserver(() => { if (!statueTex) return; layout(); if (!raf && !TEST) draw(clock); }).observe(fig);
  addEventListener("resize", () => { if (!statueTex) return; layout(); wake(); });

  // começa quando a imagem da estátua estiver pronta; antes disso fica só a imagem do HTML
  const go = () => {
    if (dead) return;
    try { statueTex = tex(still, false); } catch (e) { statueTex = null; }
    if (!statueTex) { off(); return; }
    layout(); fig.classList.add("gl-on");
    if (TEST) { window.__libDraw = (T) => { layout(); const x = draw(T); return { x, w: W, h: H, S: { ...S }, Hs }; }; return; }
    wake();
  };
  if (still.complete && still.naturalWidth) go();
  else { still.addEventListener("load", go, { once: true }); still.addEventListener("error", off, { once: true }); }
})();
