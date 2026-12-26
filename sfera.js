/* sfera.js · foto sferica a 360° (formato «equirettangolare»: larga il doppio dell'altezza). La si guarda «da dentro»: ci si gira col dito, si pizzica per ingrandire, oppure si usa il giroscopio.
   Nessuna libreria: un rettangolo a tutto schermo con un piccolo programma WebGL che fa la proiezione. Se WebGL non c'e' (o si perde) si disegna a pixel con lo stesso calcolo: piu' piccolo e piu' lento.
   Due parti: MATEMATICA (pura, si prova in Node) e VISTA (solo nel browser). Conserva solo la foto: niente rete, niente dati privati. */
(function (root) {
"use strict";
const PI = Math.PI, GRAD = PI / 180;
const LIM = { fovMin: 25 * GRAD, fovMax: 100 * GRAD, fovIni: 75 * GRAD, pitchMax: 88 * GRAD };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- matematica ---------- */
/* Direzione (x destra, y su, z avanti) del punto (nx, ny) dello schermo: nx, ny da -1 a 1, ny positivo = in alto; asp = larghezza/altezza; fov = campo visivo verticale; yaw verso destra, pitch verso l'alto. */
function raggio(nx, ny, asp, fov, yaw, pitch) {
  const t = Math.tan(fov / 2), x = nx * t * asp, y = ny * t, z = 1;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), y1 = y * cp + z * sp, z1 = -y * sp + z * cp;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy, n = Math.hypot(x2, y1, z2);
  return [x2 / n, y1 / n, z2 / n];
}
/* Punto della foto (u da sinistra, v dall'alto, da 0 a 1) visto in quella direzione. vspan = quanti radianti copre la foto in verticale (180° per una sfera intera). */
function uv(d, vspan) {
  const lon = Math.atan2(d[0], d[2]), lat = Math.asin(clamp(d[1], -1, 1));
  return { u: lon / (2 * PI) + 0.5, v: 0.5 - lat / vspan, fuori: Math.abs(lat) > vspan / 2 };
}
/* Una sfera intera e' larga il doppio dell'altezza. Piu' larga (es. 3:1) copre meno di 180° in verticale; piu' stretta non e' una sfera: si mostra lo stesso ma deformata. */
function copertura(w, h) { const r = w / h; return { rapporto: r, vspan: r >= 2 ? Math.min(PI, 2 * PI / r) : PI, ok: r >= 1.9 }; }
/* Dove guarda il retro del telefono (come una finestra), dai tre angoli del giroscopio (gradi): heading in senso orario dal nord, pitch verso l'alto. */
function dirDispositivo(a, b, g) {
  a *= GRAD; b *= GRAD; g *= GRAD; const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const x = -ca * sg - sa * sb * cg, y = -sa * sg + ca * sb * cg, z = -cb * cg;
  return { heading: Math.atan2(x, y), pitch: Math.asin(clamp(z, -1, 1)) };
}
const diffAng = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
/* disegno a pixel (ripiego senza WebGL): src e out sono RGBA (Uint8ClampedArray) */
function rendiCPU(src, sw, sh, out, ow, oh, yaw, pitch, fov, vspan) {
  const asp = ow / oh;
  for (let j = 0; j < oh; j++) {
    const ny = 1 - 2 * (j + 0.5) / oh;
    for (let i = 0; i < ow; i++) {
      const q = uv(raggio(2 * (i + 0.5) / ow - 1, ny, asp, fov, yaw, pitch), vspan), o = (j * ow + i) * 4;
      if (q.fuori) { out[o] = out[o + 1] = out[o + 2] = 24; out[o + 3] = 255; continue; }
      const sx = clamp(Math.floor(q.u * sw), 0, sw - 1), sy = clamp(Math.floor(q.v * sh), 0, sh - 1), s = (sy * sw + sx) * 4;
      out[o] = src[s]; out[o + 1] = src[s + 1]; out[o + 2] = src[s + 2]; out[o + 3] = 255;
    }
  }
}

/* ---------- vista (browser) ---------- */
const VS = "attribute vec2 a; varying vec2 p; void main(){ p = a; gl_Position = vec4(a, 0.0, 1.0); }";
const FS = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
  + "uniform sampler2D t; uniform float asp, tf, yaw, pitch, vsp; varying vec2 p;\n"
  + "void main(){ vec3 d = vec3(p.x * tf * asp, p.y * tf, 1.0);\n"
  + " float cp = cos(pitch), sp = sin(pitch); d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);\n"
  + " float cy = cos(yaw), sy = sin(yaw); d = normalize(vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy));\n"
  + " float lat = asin(clamp(d.y, -1.0, 1.0)); if (abs(lat) > vsp * 0.5) { gl_FragColor = vec4(0.094, 0.094, 0.094, 1.0); return; }\n"
  + " gl_FragColor = vec4(texture2D(t, vec2(atan(d.x, d.z) / 6.2831853 + 0.5, 0.5 - lat / vsp)).rgb, 1.0); }";
function caricaImg(src) { return new Promise((res, rej) => { const im = new root.Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("immagine")); im.src = src; }); }

/* Apre la foto (indirizzo «data:image/jpeg;base64,…») dentro host. opz: { suInizio }. Restituisce { backend, haGiroscopio, vai, centra, stato, giroscopio, disegna, dispose }. */
async function apri(host, src, opz) {
  opz = opz || {}; const doc = root.document, img = await caricaImg(src), W = img.naturalWidth, H = img.naturalHeight;
  if (!W || !H) throw new Error("vuota");
  const cop = copertura(W, H), st = { yaw: 0, pitch: 0, fov: LIM.fovIni };
  let cv = null, gl = null, prog = null, loc = null, cpu = null, vivo = true, frame = 0, inizio = false, backend = "";
  const dim = () => ({ w: host.clientWidth, h: host.clientHeight });      // misure «di layout»: non cambiano durante l'animazione di apertura della pagina
  const ridim = () => {
    const r = dim(); if (!r.w || !r.h || !cv) return false;
    const dpr = Math.min(root.devicePixelRatio || 1, 2);
    if (backend === "webgl") { cv.width = Math.round(r.w * dpr); cv.height = Math.round(r.h * dpr); }
    else { const s = Math.min(1, 360 / r.w); cv.width = Math.max(40, Math.round(r.w * s / 1.5)); cv.height = Math.max(40, Math.round(r.h * s / 1.5)); cpu.dati = cv.getContext("2d").createImageData(cv.width, cv.height); }
    return true;
  };
  function nuovoCanvas() { if (cv) cv.remove(); cv = doc.createElement("canvas"); cv.className = "sf-cv"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Foto a 360°: trascina per girarti"); host.appendChild(cv); }
  function avviaGL() {
    nuovoCanvas(); gl = null;
    try { gl = cv.getContext("webgl2", { alpha: false, antialias: false }) || cv.getContext("webgl", { alpha: false, antialias: false }) || cv.getContext("experimental-webgl"); } catch { gl = null; }
    if (!gl) return false;
    try {
      const sh = (tipo, cod) => { const s = gl.createShader(tipo); gl.shaderSource(s, cod); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader"); return s; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link"); gl.useProgram(prog);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      loc = {}; for (const n of ["t", "asp", "tf", "yaw", "pitch", "vsp"]) loc[n] = gl.getUniformLocation(prog, n);
      let sorg = img; const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (W > mx || H > mx) { const k = Math.min(mx / W, mx / H), c = doc.createElement("canvas"); c.width = Math.floor(W * k); c.height = Math.floor(H * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); sorg = c; }
      const t = gl.createTexture(), w2 = typeof root.WebGL2RenderingContext !== "undefined" && gl instanceof root.WebGL2RenderingContext;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w2 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorg);
      if (gl.getError() !== gl.NO_ERROR) throw new Error("texture");
    } catch (e) { gl = null; return false; }
    cv.addEventListener("webglcontextlost", ev => { ev.preventDefault(); avviaCPU(); richiedi(); });
    backend = "webgl"; return true;
  }
  function avviaCPU() {
    gl = null; backend = "cpu"; nuovoCanvas();
    if (!cpu) { const c = doc.createElement("canvas"), k = Math.min(1, 2048 / W); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height); cpu = { w: c.width, h: c.height, px: x.getImageData(0, 0, c.width, c.height).data, dati: null }; }
    ridim();
  }
  function disegna() {
    frame = 0; if (!vivo || !cv || !cv.width) return;
    if (backend === "webgl") {
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform1i(loc.t, 0); gl.uniform1f(loc.asp, cv.width / cv.height); gl.uniform1f(loc.tf, Math.tan(st.fov / 2));
      gl.uniform1f(loc.yaw, st.yaw); gl.uniform1f(loc.pitch, st.pitch); gl.uniform1f(loc.vsp, cop.vspan); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (cpu && cpu.dati) { rendiCPU(cpu.px, cpu.w, cpu.h, cpu.dati.data, cv.width, cv.height, st.yaw, st.pitch, st.fov, cop.vspan); cv.getContext("2d").putImageData(cpu.dati, 0, 0); }
  }
  const richiedi = () => { if (!frame && vivo) frame = root.requestAnimationFrame(disegna); };
  const limita = () => { st.pitch = clamp(st.pitch, -LIM.pitchMax, LIM.pitchMax); st.fov = clamp(st.fov, LIM.fovMin, LIM.fovMax); st.yaw = ((st.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; };
  const tocca = () => { if (!inizio) { inizio = true; if (opz.suInizio) opz.suInizio(); } };
  if (!avviaGL()) avviaCPU();
  ridim(); disegna();
  let ro = null; const sulResize = () => { if (ridim()) richiedi(); };
  if (root.ResizeObserver) { ro = new root.ResizeObserver(sulResize); ro.observe(host); } root.addEventListener("resize", sulResize); root.addEventListener("orientationchange", sulResize);

  /* gesti: un dito = girarsi, due dita = zoom, rotella = zoom, frecce = girarsi */
  const dita = new Map(); let vy = 0, vp = 0, tAnim = 0, ultimo = 0, distPrima = 0, off = { y: 0, p: 0 }, giro = null;
  const alt = () => host.clientHeight || 1;
  const soloX = !!opz.soloOrizzontale; let asse = "", x0 = 0, y0 = 0;   // nel feed: un dito in verticale scorre la pagina e la foto resta ferma
  const gira = (dy, dp) => { st.yaw += dy; st.pitch += dp; if (giro) { off.y += dy; off.p += dp; } limita(); richiedi(); };
  host.addEventListener("pointerdown", e => { tocca(); dita.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { host.setPointerCapture(e.pointerId); } catch {} vy = vp = 0; root.cancelAnimationFrame(tAnim); ultimo = e.timeStamp; asse = ""; x0 = e.clientX; y0 = e.clientY; if (dita.size === 2) { const [p, q] = [...dita.values()]; distPrima = Math.hypot(p.x - q.x, p.y - q.y); } });
  host.addEventListener("pointermove", e => {
    const p = dita.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (soloX) {
      if (!asse && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) asse = Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0) ? "x" : "y";
      if (asse === "x") { const k = st.fov / alt(), dt = Math.max(1, e.timeStamp - ultimo); ultimo = e.timeStamp; gira(-dx * k, 0); vy = -dx * k / dt * 16; vp = 0; }
      return;
    }
    if (dita.size === 1) { const k = st.fov / alt(), dt = Math.max(1, e.timeStamp - ultimo); ultimo = e.timeStamp; gira(-dx * k, dy * k); vy = -dx * k / dt * 16; vp = dy * k / dt * 16; }
    else if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (distPrima > 0 && d > 0) { st.fov = clamp(st.fov * distPrima / d, LIM.fovMin, LIM.fovMax); richiedi(); } distPrima = d; }
  });
  const fine = e => {
    dita.delete(e.pointerId); distPrima = 0;
    if (soloX && e.type === "pointercancel") { vy = vp = 0; return; }
    if (!dita.size && (Math.abs(vy) > 0.002 || Math.abs(vp) > 0.002)) { const passo = () => { vy *= 0.94; vp *= 0.94; gira(vy, vp); if (vivo && (Math.abs(vy) > 0.0004 || Math.abs(vp) > 0.0004)) tAnim = root.requestAnimationFrame(passo); }; tAnim = root.requestAnimationFrame(passo); }
  };
  host.addEventListener("pointerup", fine); host.addEventListener("pointercancel", fine);
  host.addEventListener("wheel", e => { e.preventDefault(); tocca(); st.fov = clamp(st.fov * Math.exp(e.deltaY * 0.0012), LIM.fovMin, LIM.fovMax); richiedi(); }, { passive: false });
  host.tabIndex = 0;
  host.addEventListener("keydown", e => { const k = st.fov * 0.08, m = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, k], ArrowDown: [0, -k] }[e.key]; if (m) { e.preventDefault(); tocca(); gira(m[0], m[1]); } });

  /* giroscopio: il telefono e' una finestra sulla foto; trascinando si sposta solo il punto di partenza */
  const spegni = () => { if (giro) { root.removeEventListener("deviceorientation", giro.ev, true); clearTimeout(giro.t); giro = null; } off = { y: 0, p: 0 }; };
  function giroscopio(on) {
    if (!on) { spegni(); return Promise.resolve("spento"); }
    const DOE = root.DeviceOrientationEvent; if (!DOE) return Promise.resolve("assente");
    const avvia = () => new Promise(res => {
      spegni(); const g = giro = { cal: false, ultimo: null, t: setTimeout(() => { if (giro === g && !g.cal) { spegni(); res("assente"); } }, 1500) };
      g.ev = e => {
        if (giro !== g || e.alpha == null || e.beta == null) return; const q = dirDispositivo(e.alpha, e.beta, e.gamma || 0); g.ultimo = q; tocca();
        if (!g.cal) { g.cal = true; clearTimeout(g.t); off.y = st.yaw - q.heading; off.p = 0; res("ok"); }
        st.yaw += diffAng(q.heading + off.y, st.yaw) * 0.4; st.pitch += (q.pitch + off.p - st.pitch) * 0.4; limita(); richiedi();
      };
      root.addEventListener("deviceorientation", g.ev, true);
    });
    if (typeof DOE.requestPermission === "function") return DOE.requestPermission().then(r => r === "granted" ? avvia() : "negato", () => "negato");   // va chiamato subito, dentro il tocco
    return avvia();
  }
  return {
    get backend() { return backend; }, haGiroscopio: !!root.DeviceOrientationEvent, giroscopio, disegna: () => { disegna(); }, get canvas() { return cv; }, get copertura() { return cop; },
    stato: () => Object.assign({}, st), vai(yaw, pitch, fov) { if (yaw != null) st.yaw = yaw; if (pitch != null) st.pitch = pitch; if (fov != null) st.fov = fov; limita(); richiedi(); },
    centra() { st.yaw = 0; st.pitch = 0; st.fov = LIM.fovIni; if (giro && giro.ultimo) { off.y = -giro.ultimo.heading; off.p = -giro.ultimo.pitch; } richiedi(); },
    forzaCPU() { avviaCPU(); richiedi(); },
    dispose() {
      vivo = false; spegni(); root.cancelAnimationFrame(frame); root.cancelAnimationFrame(tAnim); if (ro) ro.disconnect(); root.removeEventListener("resize", sulResize); root.removeEventListener("orientationchange", sulResize);
      try { if (gl) { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } } catch {}
      if (cv) cv.remove(); cv = gl = cpu = null;
    }
  };
}
const API = { raggio, uv, copertura, dirDispositivo, diffAng, rendiCPU, apri, LIM };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Sfera = API;
})(typeof window !== "undefined" ? window : globalThis);
