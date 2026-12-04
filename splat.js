/* splat.js · scene «splat» (Gaussian splatting) nel formato .spz di Scaniverse: tante macchie sfumate, con colore, forma e trasparenza, che insieme sembrano una foto in 3D.
   Tre parti: FORMATO (leggere il file: pure funzioni, si provano in Node), ALLEGGERIMENTO (togliere il superfluo e, se serve, diradare, cosi' il file sta nello spazio e il telefono non soffre),
   VISTA (WebGL2: ogni macchia e' un rettangolo disegnato dal piu' lontano al piu' vicino; il riordino lo fa un «worker» a parte per non bloccare lo schermo).
   Si guarda «da dentro» (joystick, giroscopio, trascinare) o «da fuori» (girando intorno). Niente rete, niente dati: si legge solo il file che gli si da'. */
(function (root) {
"use strict";
const SH0 = 0.28209479177387814, MAX_SPLAT = 2500000, MAX_RAW = 260 * 1048576, TARGET = 12 * 1048576;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ================= gzip ================= */
async function flusso(u8, Cls, formato) { const s = new Blob([u8]).stream().pipeThrough(new Cls(formato)); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function gunzip(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (u.length < 4) throw new Error("FORMATO");
  if (u[0] !== 0x1f || u[1] !== 0x8b) return u;                                                                  // gia' non compresso
  const isz = new DataView(u.buffer, u.byteOffset + u.byteLength - 4, 4).getUint32(0, true);                     // dimensione da aperto, scritta in fondo al file: si controlla PRIMA di aprire
  if (isz > MAX_RAW) throw new Error("GRANDE");
  if (typeof DecompressionStream === "undefined") throw new Error("BROWSER");
  return flusso(u, DecompressionStream, "gzip");
}
async function gzip(u8) { if (typeof CompressionStream === "undefined") throw new Error("BROWSER"); return flusso(u8, CompressionStream, "gzip"); }

/* ================= formato SPZ (versioni 2 e 3) ================= */
function leggi(raw) {
  if (!raw || raw.byteLength < 16) throw new Error("FORMATO");
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (dv.getUint32(0, true) !== 0x5053474e) throw new Error("FORMATO");                    // «NGSP»
  const ver = dv.getUint32(4, true), n = dv.getUint32(8, true), sh = raw[12], frac = raw[13], flags = raw[14];
  if (ver !== 2 && ver !== 3) throw new Error("FORMATO");
  if (n > MAX_SPLAT) throw new Error("GRANDE");
  if (!n || sh > 3) throw new Error("FORMATO");
  const rb = ver === 3 ? 4 : 3, nsh = [0, 9, 24, 45][sh], tot = 16 + n * (9 + 1 + 3 + 3 + rb + nsh);
  if (raw.byteLength < tot) throw new Error("FORMATO");
  let o = 16; const parte = l => { const a = raw.subarray(o, o + l); o += l; return a; };
  return { ver, n, sh, frac, flags, rb, nsh, pos: parte(n * 9), alpha: parte(n), col: parte(n * 3), sc: parte(n * 3), rot: parte(n * rb), shd: raw.subarray(o, o + n * nsh) };
}
function posizioni(d) {
  const n = d.n, p = new Float32Array(n * 3), s = 1 / Math.pow(2, d.frac), b = d.pos;
  for (let i = 0, k = 0; i < n * 3; i++, k += 3) { let v = b[k] | (b[k + 1] << 8) | (b[k + 2] << 16); if (v & 0x800000) v |= ~0xffffff; p[i] = v * s; }
  return p;
}
function scale(d) { const a = new Float32Array(d.n * 3), b = d.sc; for (let i = 0; i < a.length; i++) a[i] = Math.exp(b[i] / 16 - 10); return a; }
function quaternioni(d) {                                    // x, y, z, w
  const n = d.n, q = new Float32Array(n * 4), r = d.rot;
  if (d.ver === 3) {
    const k = Math.SQRT1_2 / 511;
    for (let i = 0; i < n; i++) {
      let c = (r[i * 4] | (r[i * 4 + 1] << 8) | (r[i * 4 + 2] << 16) | (r[i * 4 + 3] << 24)) >>> 0; const il = c >>> 30; let ss = 0;
      for (let j = 3; j >= 0; j--) if (j !== il) { const mag = c & 511, neg = (c >>> 9) & 1; c = c >>> 10; const x = k * mag * (neg ? -1 : 1); q[i * 4 + j] = x; ss += x * x; }
      q[i * 4 + il] = Math.sqrt(Math.max(0, 1 - ss));
    }
  } else for (let i = 0; i < n; i++) { const x = r[i * 3] / 127.5 - 1, y = r[i * 3 + 1] / 127.5 - 1, z = r[i * 3 + 2] / 127.5 - 1; q[i * 4] = x; q[i * 4 + 1] = y; q[i * 4 + 2] = z; q[i * 4 + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); }
  return q;
}
const LUT = (() => { const t = new Uint8Array(256); for (let b = 0; b < 256; b++) t[b] = Math.round(clamp(0.5 + SH0 * ((b / 255 - 0.5) / 0.15), 0, 1) * 255); return t; })();   // dal colore «di base» al colore RGB

/* Una scena in una texture: 2 texel da 16 byte per macchia (posizione, colore, scala, rotazione a 8 bit). 1024 macchie per riga. */
function texture(d) {
  const n = d.n, righe = Math.ceil(n / 1024), buf = new ArrayBuffer(righe * 2048 * 16), f = new Float32Array(buf), u = new Uint32Array(buf);
  const p = posizioni(d), s = scale(d), q = quaternioni(d), c = d.col, al = d.alpha, qb = v => Math.round(clamp(v, -1, 1) * 127) & 255;
  for (let i = 0; i < n; i++) {
    const w = i * 8; f[w] = p[i * 3]; f[w + 1] = p[i * 3 + 1]; f[w + 2] = p[i * 3 + 2];
    u[w + 3] = (LUT[c[i * 3]] | (LUT[c[i * 3 + 1]] << 8) | (LUT[c[i * 3 + 2]] << 16) | (al[i] << 24)) >>> 0;
    f[w + 4] = s[i * 3]; f[w + 5] = s[i * 3 + 1]; f[w + 6] = s[i * 3 + 2];
    u[w + 7] = (qb(q[i * 4]) | (qb(q[i * 4 + 1]) << 8) | (qb(q[i * 4 + 2]) << 16) | (qb(q[i * 4 + 3]) << 24)) >>> 0;
  }
  return { dati: u, righe, pos: p, n };
}
/* misure della scena (senza gli sfondi enormi): centro, ingombro, punto di partenza */
function misure(pos, n, sc, alpha) {
  const idx = []; for (let i = 0; i < n; i++) { const m = Math.max(sc[i * 3], sc[i * 3 + 1], sc[i * 3 + 2]); if (m < 0.3 && alpha[i] > 76) idx.push(i); }
  const base = idx.length > n * 0.05 ? idx : Array.from({ length: n }, (_, i) => i), perc = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
  const mn = [0, 0, 0], mx = [0, 0, 0], ct = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const a = Float32Array.from(base, i => pos[i * 3 + k]).sort(); mn[k] = perc(a, 0.01); mx[k] = perc(a, 0.99); ct[k] = perc(a, 0.5); }
  const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, dentro = [0, 1, 2].every(k => 0 >= mn[k] - 0.25 * (mx[k] - mn[k]) && 0 <= mx[k] + 0.25 * (mx[k] - mn[k]));
  const s0 = dentro ? [0, 0, 0] : ct.slice(), par = libero(pos, base, s0, diag);
  return { mn, mx, ct, diag, partenza: par.p, yaw: par.yaw, usati: base.length };
}
/* Il punto di partenza: l'origine del file (li' c'era chi ha scansionato) se intorno c'e' spazio libero, altrimenti il punto libero piu' vicino; poi si guarda dove c'e' piu' scena. */
function libero(pos, base, s0, diag) {
  const passo = Math.max(1, Math.floor(base.length / 50000)), cam = []; for (let k = 0; k < base.length; k += passo) cam.push(base[k]);
  const r = Math.max(0.35, diag * 0.012), r2 = r * r, ok = (x, z) => { for (const i of cam) { const dx = pos[i * 3] - x, dy = pos[i * 3 + 1] - s0[1], dz = pos[i * 3 + 2] - z; if (dx * dx + dz * dz + dy * dy < r2 && Math.abs(dy) < 1.2) return false; } return true; };
  let p = [s0[0], s0[1], s0[2]];
  if (!ok(p[0], p[2])) {
    const st = r * 0.6, cand = []; const R = Math.ceil(diag * 0.4 / st);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) cand.push([s0[0] + a * st, s0[2] + b * st, a * a + b * b]);
    cand.sort((u, v) => u[2] - v[2]); for (const c of cand) if (ok(c[0], c[1])) { p = [c[0], s0[1], c[1]]; break; }
  }
  let yaw = 0, best = -1;
  for (let k = 0; k < 8; k++) {
    const y = k * Math.PI / 4, fx = Math.sin(y), fz = -Math.cos(y); let c = 0;
    for (const i of cam) { const dx = pos[i * 3] - p[0], dz = pos[i * 3 + 2] - p[2], d = Math.hypot(dx, dz); if (d < 1.2 || d > diag * 0.6) continue; if ((dx * fx + dz * fz) / d > 0.82) c++; }
    if (c > best) { best = c; yaw = y; }
  }
  return { p, yaw };
}

/* ================= alleggerimento ================= */
const hash = i => (Math.imul(i, 2654435761) >>> 0) / 4294967296;
/* scrive un SPZ nuovo con le sole macchie indicate, senza le sfumature di colore (SH); «boost» ingrandisce un po' le rimaste, per coprire i buchi lasciati da quelle tolte */
function scrivi(d, idx, boost) {
  const m = idx.length, rb = d.rb, out = new Uint8Array(16 + m * (9 + 1 + 3 + 3 + rb)), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x5053474e, true); dv.setUint32(4, d.ver, true); dv.setUint32(8, m, true); out[12] = 0; out[13] = d.frac; out[14] = d.flags; out[15] = 0;
  let o = 16; const pos = o, al = (o += m * 9), col = (o += m), sc = (o += m * 3), rot = (o += m * 3);
  for (let k = 0; k < m; k++) {
    const i = idx[k];
    for (let j = 0; j < 9; j++) out[pos + k * 9 + j] = d.pos[i * 9 + j];
    out[al + k] = d.alpha[i];
    for (let j = 0; j < 3; j++) { out[col + k * 3 + j] = d.col[i * 3 + j]; out[sc + k * 3 + j] = clamp(d.sc[i * 3 + j] + boost, 0, 255); }
    for (let j = 0; j < rb; j++) out[rot + k * rb + j] = d.rot[i * rb + j];
  }
  return out;
}
/* d = leggi(...). Toglie le macchie invisibili e le sfumature di colore; se il file compresso e' ancora sopra «target» ne toglie una parte (a caso ma sempre le stesse) e ingrandisce le altre. */
async function alleggerisci(d, opz) {
  opz = opz || {}; const target = opz.target || TARGET, minA = opz.minAlpha == null ? 6 : opz.minAlpha; let frac = 1, ris = null;
  for (let giro = 0; giro < 5; giro++) {
    const idx = new Uint32Array(d.n); let m = 0;
    for (let i = 0; i < d.n; i++) { if (d.alpha[i] < minA) continue; if (frac < 1 && hash(i) >= frac) continue; idx[m++] = i; }
    const raw = scrivi(d, idx.subarray(0, m), frac < 1 ? Math.round(16 * Math.log(Math.pow(frac, -0.5))) : 0), gz = await gzip(raw);
    ris = { buf: gz, n: m, da: d.n, frazione: frac, giri: giro + 1 };
    if (gz.byteLength <= target) break;
    frac = Math.max(0.04, frac * target / gz.byteLength * 0.92);
  }
  return ris;
}

/* ================= riordino (anche dentro un worker) ================= */
/* mette gli indici in ordine dal piu' lontano al piu' vicino; dir = verso della profondita' (3 numeri). Smistamento a 65536 «cassetti»: veloce anche con centinaia di migliaia di macchie. */
function ordina(pos, n, dir, out, cnt, depth) {
  const dx = dir[0], dy = dir[1], dz = dir[2]; let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < n; i++) { const d = dx * pos[i * 3] + dy * pos[i * 3 + 1] + dz * pos[i * 3 + 2]; depth[i] = d; if (d < mn) mn = d; if (d > mx) mx = d; }
  const k = 65535 / ((mx - mn) || 1); cnt.fill(0);
  for (let i = 0; i < n; i++) { const b = 65535 - ((depth[i] - mn) * k | 0); depth[i] = b; cnt[b]++; }
  let s = 0; for (let b = 0; b < 65536; b++) { const c = cnt[b]; cnt[b] = s; s += c; }
  for (let i = 0; i < n; i++) out[cnt[depth[i]]++] = i;
  return out;
}
const SRC_WORKER = "const ordina=" + ordina.toString() + ";let pos,n,cnt,depth;onmessage=e=>{const m=e.data;if(m.pos){pos=m.pos;n=m.n;cnt=new Uint32Array(65536);depth=new Float32Array(n);return;}const o=m.out;ordina(pos,n,m.dir,o,cnt,depth);postMessage({out:o,id:m.id},[o.buffer]);};";

/* ================= matrici (colonna per colonna, come WebGL) ================= */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const prospettiva = (fov, asp, N, F) => { const f = 1 / Math.tan(fov / 2); return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F), 0]); };
function direzioni(yaw, pitch) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return { f: [sy * cp, sp, -cy * cp], r: [cy, 0, sy], u: [-sy * sp, cp, cy * sp] }; }
function vista(p, yaw, pitch) {
  const { f, r, u } = direzioni(yaw, pitch), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, p), -d(u, p), d(f, p), 1]);
}
function ruotaX(passi, c) { const a = passi * Math.PI / 2, co = Math.round(Math.cos(a)), si = Math.round(Math.sin(a)); const R = [1, 0, 0, 0, 0, co, si, 0, 0, -si, co, 0, 0, 0, 0, 1]; const o = new Float32Array(R);
  o[12] = c[0] - (R[0] * c[0] + R[4] * c[1] + R[8] * c[2]); o[13] = c[1] - (R[1] * c[0] + R[5] * c[1] + R[9] * c[2]); o[14] = c[2] - (R[2] * c[0] + R[6] * c[1] + R[10] * c[2]); return o; }
const applica = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
function dirDispositivo(a, b, g) {
  const G = Math.PI / 180; a *= G; b *= G; g *= G; const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const x = -ca * sg - sa * sb * cg, y = -sa * sg + ca * sb * cg, z = -cb * cg; return { heading: Math.atan2(x, y), pitch: Math.asin(clamp(z, -1, 1)) };
}
const diffAng = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

/* ================= vista WebGL2 ================= */
const VS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D uT; uniform mat4 uV, uP; uniform vec2 uVp, uF;
in vec2 aC; in uint aI; out vec4 vC; out vec2 vP;
float sb(uint v, int s) { int b = int((v >> uint(s)) & 255u); return float(b > 127 ? b - 256 : b) / 127.0; }
void main() {
  ivec2 tc = ivec2(int(aI & 1023u) * 2, int(aI >> 10));
  uvec4 a = texelFetch(uT, tc, 0), b = texelFetch(uT, tc + ivec2(1, 0), 0);
  vec4 c = uV * vec4(uintBitsToFloat(a.xyz), 1.0), cl = uP * c;
  if (c.z > -0.05 || abs(cl.x) > 1.3 * cl.w || abs(cl.y) > 1.3 * cl.w) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec3 s = uintBitsToFloat(b.xyz);
  vec4 q = normalize(vec4(sb(b.w, 0), sb(b.w, 8), sb(b.w, 16), sb(b.w, 24)));
  float x = q.x, y = q.y, z = q.z, w = q.w;
  mat3 R = mat3(1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y + w * z), 2.0 * (x * z - w * y), 2.0 * (x * y - w * z), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z + w * x), 2.0 * (x * z + w * y), 2.0 * (y * z - w * x), 1.0 - 2.0 * (x * x + y * y));
  mat3 M = mat3(R[0] * s.x, R[1] * s.y, R[2] * s.z), W = mat3(uV);
  float d = -c.z, inv = 1.0 / d;
  vec3 t1 = vec3(uF.x * inv, 0.0, uF.x * c.x * inv * inv) * W, t2 = vec3(0.0, uF.y * inv, uF.y * c.y * inv * inv) * W;
  vec3 u1 = vec3(dot(M[0], t1), dot(M[1], t1), dot(M[2], t1)), u2 = vec3(dot(M[0], t2), dot(M[1], t2), dot(M[2], t2));
  float A = dot(u1, u1) + 0.3, B = dot(u1, u2), C = dot(u2, u2) + 0.3;
  float mid = 0.5 * (A + C), rad = length(vec2(0.5 * (A - C), B)), l1 = mid + rad, l2 = max(mid - rad, 0.1);
  vec2 v1 = abs(B) < 1e-6 ? (A >= C ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) : normalize(vec2(B, l1 - A));
  vec2 ma = min(sqrt(2.0 * l1), 1024.0) * v1, mi = min(sqrt(2.0 * l2), 1024.0) * vec2(v1.y, -v1.x);
  vC = vec4(float(a.w & 255u), float((a.w >> 8) & 255u), float((a.w >> 16) & 255u), float(a.w >> 24)) / 255.0; vP = aC;
  gl_Position = vec4(cl.xy / cl.w + (aC.x * ma + aC.y * mi) * 2.0 / uVp, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float; in vec4 vC; in vec2 vP; out vec4 o;
void main() { float A = -dot(vP, vP); if (A < -4.0) discard; float a = exp(A) * vC.a; if (a < 0.0039) discard; o = vec4(vC.rgb, a); }`;

function crea(host, opz) {
  opz = opz || {}; const doc = root.document, cv = doc.createElement("canvas"); cv.className = "v3-canvas sp-cv"; cv.style.touchAction = "none"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", opz.etichetta || "Scena 3D");
  const gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) throw new Error("WEBGL");
  host.appendChild(cv);
  const compila = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { if (root.console) root.console.log("shader", gl.getShaderInfoLog(x)); throw new Error("WEBGL"); } return x; };
  const prog = gl.createProgram(); gl.attachShader(prog, compila(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compila(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("WEBGL"); gl.useProgram(prog);
  const U = {}; for (const k of ["uT", "uV", "uP", "uVp", "uF"]) U[k] = gl.getUniformLocation(prog, k);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-2, -2, 2, -2, -2, 2, 2, 2]), gl.STATIC_DRAW);
  const aC = gl.getAttribLocation(prog, "aC"); gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 2, gl.FLOAT, false, 0, 0);
  const bi = gl.createBuffer(), aI = gl.getAttribLocation(prog, "aI"); gl.bindBuffer(gl.ARRAY_BUFFER, bi); gl.enableVertexAttribArray(aI); gl.vertexAttribIPointer(aI, 1, gl.UNSIGNED_INT, 0, 0); gl.vertexAttribDivisor(aI, 1);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.clearColor(0.07, 0.07, 0.08, 1);
  const tex = gl.createTexture();
  let vivo = true, N = 0, S = null, mis = null, worker = null, posCopia = null, bufLiberi = [], ordinando = false, ultimaDir = null, inviata = null, numId = 0, frame = 0, inizio = false, giroOn = false, giroH = null;
  let U_ = "dentro", d = 0, mm = ruotaX(0, [0, 0, 0]), lim = null; const cam = { p: [0, 0, 0], yaw: 0, pitch: 0, fov: 70 * Math.PI / 180 }, orb = { r: 5, yaw: 0.6, pitch: 0.25 };
  let autoRot = false, joyM = [0, 0], joyG = [0, 0], tickId = 0, tUlt = 0, scalaRes = 1, tMuovi = 0, fps = [];
  const dprBase = () => Math.min(root.devicePixelRatio || 1, 1.5);
  function dimensioni(scalaPx) { const w = Math.max(2, host.clientWidth), h = Math.max(2, host.clientHeight), s = dprBase() * scalaPx; const cw = Math.round(w * s), ch = Math.round(h * s); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } return [cw, ch]; }
  const posOcchi = () => U_ === "fuori" ? (() => { const { f } = direzioni(orb.yaw, orb.pitch), t = applica(mm, mis.ct); return [t[0] - f[0] * orb.r, t[1] - f[1] * orb.r, t[2] - f[2] * orb.r]; })() : cam.p;
  const angoli = () => U_ === "fuori" ? [orb.yaw, orb.pitch] : [cam.yaw, cam.pitch];
  const matrici = (w, h) => { const [yw, pt] = angoli(), V = mul(vista(posOcchi(), yw, pt), mm); return { V, P: prospettiva(cam.fov, w / h, Math.max(mis ? mis.diag * 0.0008 : 0.01, 0.01), mis ? mis.diag * 40 : 500) }; };
  function limiti() { const c = [], mn = mis.mn, mx = mis.mx, m = mis.diag * 0.12; for (const x of [mn[0], mx[0]]) for (const y of [mn[1], mx[1]]) for (const z of [mn[2], mx[2]]) c.push(applica(mm, [x, y, z])); lim = { mn: [0, 1, 2].map(k => Math.min(...c.map(p => p[k])) - m), mx: [0, 1, 2].map(k => Math.max(...c.map(p => p[k])) + m) }; }
  const dentroLim = () => { if (lim) for (let k = 0; k < 3; k++) cam.p[k] = clamp(cam.p[k], lim.mn[k], lim.mx[k]); };
  function carica(idx) { gl.bindBuffer(gl.ARRAY_BUFFER, bi); gl.bufferData(gl.ARRAY_BUFFER, idx, gl.DYNAMIC_DRAW); }
  function riordina(V, sincrono) {
    if (!N) return; const dir = [-V[2], -V[6], -V[10]];
    if (ultimaDir && Math.abs(dir[0] - ultimaDir[0]) + Math.abs(dir[1] - ultimaDir[1]) + Math.abs(dir[2] - ultimaDir[2]) < 0.004 && !sincrono) return;
    if (sincrono || !worker) { const out = bufLiberi.pop() || new Uint32Array(N); ordina(posCopia, N, dir, out, new Uint32Array(65536), new Float32Array(N)); carica(out); bufLiberi.push(out); ultimaDir = dir; return; }
    if (ordinando) { inviata = dir; return; }
    ordinando = true; ultimaDir = dir; const out = bufLiberi.pop() || new Uint32Array(N); worker.postMessage({ dir, out, id: ++numId }, [out.buffer]);
  }
  function disegna(o) {
    frame = 0; if (!vivo || !S) return; const t0 = performance.now(), sc = o && o.scala != null ? o.scala : (tMuovi > t0 ? scalaRes : 1), [w, h] = o && o.dim ? o.dim : dimensioni(sc);
    const { V, P } = matrici(w, h); riordina(V, o && o.sincrono);
    gl.bindVertexArray(vao); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uT, 0);
    gl.uniformMatrix4fv(U.uV, false, V); gl.uniformMatrix4fv(U.uP, false, P); gl.uniform2f(U.uVp, w, h); gl.uniform2f(U.uF, P[0] * w / 2, P[5] * h / 2);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    if (!o && tMuovi > t0) { gl.finish(); const dt = performance.now() - t0; fps.push(dt); if (fps.length > 8) fps.shift(); const m = fps.reduce((a, b) => a + b, 0) / fps.length; if (fps.length >= 4) { if (m > 55) scalaRes = Math.max(0.45, scalaRes - 0.1); else if (m < 22) scalaRes = Math.min(1, scalaRes + 0.05); } }
  }
  const richiedi = muovi => { if (muovi) tMuovi = performance.now() + 260; if (!frame && vivo) frame = root.requestAnimationFrame(() => disegna()); if (muovi) { clearTimeout(richiedi.t); richiedi.t = setTimeout(() => { if (vivo) richiedi(false); }, 300); } };
  const tocca = () => { if (!inizio) { inizio = true; if (opz.suInizio) opz.suInizio(); } };
  /* ---- movimento continuo: joystick, giro automatico ---- */
  function tick(t) {
    tickId = 0; if (!vivo) return; const dt = Math.min(0.05, tUlt ? (t - tUlt) / 1000 : 0.016); tUlt = t; let attivo = false;
    if (U_ === "dentro") {
      if (joyG[0] || joyG[1]) { cam.yaw += joyG[0] * 1.5 * dt; cam.pitch = clamp(cam.pitch + joyG[1] * 1.2 * dt, -1.5, 1.5); attivo = true; }
      if (joyM[0] || joyM[1]) { const { f, r } = direzioni(cam.yaw, 0), v = Math.max(0.6, Math.min(4, mis.diag * 0.12)) * dt; cam.p[0] += (f[0] * joyM[1] + r[0] * joyM[0]) * v; cam.p[2] += (f[2] * joyM[1] + r[2] * joyM[0]) * v; dentroLim(); attivo = true; }
    } else if (autoRot) { orb.yaw += 0.35 * dt; attivo = true; }
    if (attivo) { richiedi(true); tickId = root.requestAnimationFrame(tick); } else tUlt = 0;
  }
  const avviaTick = () => { if (!tickId && vivo) { tUlt = 0; tickId = root.requestAnimationFrame(tick); } };
  /* ---- dita ---- */
  const dita = new Map(); let dist0 = 0;
  const avanza = dm => { const { f } = direzioni(cam.yaw, cam.pitch); for (let k = 0; k < 3; k++) cam.p[k] += f[k] * dm; dentroLim(); richiedi(true); };
  cv.addEventListener("pointerdown", e => { tocca(); dita.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (dita.size === 2) { const [a, b] = [...dita.values()]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); } });
  cv.addEventListener("pointermove", e => {
    const p = dita.get(e.pointerId); if (!p || !S) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (dita.size === 1) { const k = cam.fov / Math.max(1, cv.clientHeight); if (U_ === "dentro") { cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k, -1.5, 1.5); } else { orb.yaw -= dx * k * 1.2; orb.pitch = clamp(orb.pitch + dy * k * 1.2, -1.4, 1.4); autoRot = false; } richiedi(true); }
    else if (dita.size === 2) { const [a, b] = [...dita.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (dist0 > 0 && dd > 0) { if (U_ === "dentro") avanza((dd - dist0) / 200 * Math.max(0.5, mis.diag * 0.1)); else { orb.r = clamp(orb.r * dist0 / dd, mis.diag * 0.05, mis.diag * 3); richiedi(true); } } dist0 = dd; }
  });
  const fine = e => { dita.delete(e.pointerId); dist0 = 0; richiedi(false); };
  cv.addEventListener("pointerup", fine); cv.addEventListener("pointercancel", fine);
  cv.addEventListener("wheel", e => { if (!S) return; e.preventDefault(); tocca(); if (U_ === "dentro") avanza(-e.deltaY * 0.004 * Math.max(0.5, mis.diag * 0.1)); else { orb.r = clamp(orb.r * Math.exp(e.deltaY * 0.0012), mis.diag * 0.05, mis.diag * 3); richiedi(true); } }, { passive: false });
  /* ---- partenza ---- */
  function partenza() { cam.p = applica(mm, mis.partenza); cam.yaw = mis.yaw || 0; cam.pitch = 0; cam.fov = 70 * Math.PI / 180; dentroLim(); }
  function giroFuori() { orb.r = mis.diag * 0.9; orb.yaw = 0.6; orb.pitch = 0.25; }
  async function caricaSpz(buf) {
    const raw = await gunzip(buf), dati = leggi(raw), t = texture(dati);
    mis = misure(t.pos, t.n, scale(dati), dati.alpha); N = t.n; posCopia = t.pos;
    if (t.righe > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error("GRANDE");
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, 2048, t.righe, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, t.dati);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("WEBGL");
    S = { n: N }; bufLiberi = [new Uint32Array(N), new Uint32Array(N)]; mm = ruotaX(0, mis.ct); limiti(); partenza(); giroFuori();
    try {
      worker = new root.Worker(root.URL.createObjectURL(new root.Blob([SRC_WORKER], { type: "text/javascript" }))); worker.postMessage({ pos: posCopia.slice(), n: N });
      worker.onmessage = e => { ordinando = false; carica(e.data.out); bufLiberi.push(e.data.out); if (inviata) { inviata = null; ultimaDir = null; } richiedi(false); };
      worker.onerror = () => { try { worker.terminate(); } catch (x) {} worker = null; ordinando = false; };
    } catch (x) { worker = null; }
    disegna({ sincrono: true, scala: 1 }); richiedi(false);
    return { punti: false, splat: true, vertici: N, triangoli: 0, texture: 0, texMax: 0, memoriaMB: Math.round(N * 40 / 1048576), scena: "stanza", interno: 1, bytes: 0, diag: mis.diag, usati: mis.usati, versione: dati.ver, sh: dati.sh };
  }
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); if (vivo && opz.suPerso) opz.suPerso(); });
  /* ---- l'API, come quella del visore 3D normale ---- */
  return {
    caricaSpz, canvas: cv,
    vista(n) { if (!S) return U_; if (n === "dentro" || n === "fuori") { U_ = n; autoRot = false; if (n === "dentro") partenza(); else giroFuori(); richiedi(true); } return U_; },
    stato: () => ({ vista: U_, fov: Math.round(cam.fov * 180 / Math.PI), yaw: Math.round(cam.yaw * 180 / Math.PI), pitch: Math.round(cam.pitch * 180 / Math.PI), pos: cam.p.map(x => Math.round(x * 100) / 100), n: N, risoluzione: Math.round(scalaRes * 100), gyro: giroOn, ordinamento: worker ? "worker" : "diretto" }),
    joy(quale, x, y) { if (quale === "m") joyM = [x, y]; else joyG = [x, y]; if (x || y) avviaTick(); },
    altezza(dy) { if (U_ !== "dentro" || !mis) return; cam.p[1] += dy * mis.diag * 0.5; dentroLim(); richiedi(true); },
    zoom(dx) { cam.fov = clamp(cam.fov * Math.exp(-dx * 1.2), 25 * Math.PI / 180, 110 * Math.PI / 180); richiedi(true); },
    reset() { if (!S) return; if (U_ === "dentro") partenza(); else giroFuori(); richiedi(true); },
    gira() { if (U_ !== "fuori") return false; autoRot = !autoRot; if (autoRot) avviaTick(); return autoRot; },
    luce() { return false; },
    ruota() { d = (d + 1) % 4; mm = ruotaX(d, mis.ct); limiti(); if (U_ === "dentro") partenza(); richiedi(true); return d; },
    vai(o) { if (!S || !o) return; if (o.yaw != null) cam.yaw = o.yaw; if (o.pitch != null) cam.pitch = o.pitch; if (o.fov != null) cam.fov = o.fov; if (o.p) cam.p = o.p.slice(); if (o.orb) Object.assign(orb, o.orb); richiedi(false); },
    async giroscopio(on) {
      if (on === false || (on === undefined && giroOn)) { if (giroH) root.removeEventListener("deviceorientation", giroH, true); giroH = null; giroOn = false; return false; }
      if (U_ !== "dentro") return false; if (giroOn) return true;
      const DOE = root.DeviceOrientationEvent; if (typeof DOE === "undefined") throw new Error("GIRO_NO");
      if (typeof DOE.requestPermission === "function") { let r; try { r = await DOE.requestPermission(); } catch (x) { throw new Error("GIRO_PERMESSO"); } if (r !== "granted") throw new Error("GIRO_PERMESSO"); }
      let off = null; giroOn = true;
      giroH = e => { if (e.alpha == null || e.beta == null) return; const q = dirDispositivo(e.alpha, e.beta, e.gamma || 0); if (!off) off = { y: cam.yaw - q.heading }; cam.yaw += diffAng(q.heading + off.y, cam.yaw) * 0.4; cam.pitch += (clamp(q.pitch, -1.5, 1.5) - cam.pitch) * 0.4; tocca(); richiedi(true); };
      root.addEventListener("deviceorientation", giroH, true); return true;
    },
    anteprima(lato) {
      if (!S) return null; const v0 = { vista: U_, p: cam.p.slice(), yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov }; U_ = "dentro"; partenza();
      cv.width = lato; cv.height = lato; disegna({ sincrono: true, scala: 1, dim: [lato, lato] }); const url = cv.toDataURL("image/jpeg", 0.82);
      U_ = v0.vista; Object.assign(cam, { p: v0.p, yaw: v0.yaw, pitch: v0.pitch, fov: v0.fov }); richiedi(false); return url;
    },
    disegnaOra: o => disegna(o || { sincrono: true, scala: 1 }),
    ultimo: () => ({ ctx: !gl.isContextLost(), n: N }),
    dispose() {
      vivo = false; if (frame) root.cancelAnimationFrame(frame); if (tickId) root.cancelAnimationFrame(tickId); clearTimeout(richiedi.t);
      if (giroH) root.removeEventListener("deviceorientation", giroH, true); if (worker) { try { worker.terminate(); } catch (x) {} worker = null; }
      try { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch (x) {} cv.remove(); S = null; posCopia = null; bufLiberi = [];
    }
  };
}
const API = { libero, leggi, posizioni, scale, quaternioni, texture, misure, scrivi, alleggerisci, ordina, gunzip, gzip, crea, mul, prospettiva, vista, direzioni, ruotaX, applica, dirDispositivo, diffAng, hash, TARGET, MAX_SPLAT, SRC_WORKER, LUT };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Splat = API;
})(typeof window !== "undefined" ? window : globalThis);
