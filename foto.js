
/* foto.js · compressione delle foto prima del salvataggio.
   Lato lungo al massimo 2000 px (mai ingrandita), JPEG a qualita' 70%; se resta sopra 700 KB scende a 60, 50, 40.
   Legge l'orientamento EXIF (foto scattata in verticale resta verticale).
   v74: opz = { max, limite } (la foto a 360° usa max 4096 px e limite 1,5 MB). Se dopo le 4 qualita' resta sopra 1,9 MB (il tetto dell'archivio) la foto si rimpicciolisce ancora. */
(function (root) {
  "use strict";
  const MAX = 2000, QUALITA = [0.7, 0.6, 0.5, 0.4], LIMITE = 700 * 1024, T_BITMAP = 25000, T_APRI = 90000;
  const PREFIX = "data:image/jpeg;base64,", THUMB = 320;
  class ErroreFoto extends Error { constructor(m) { super(m); this.name = "ErroreFoto"; } }
  async function apriImmagine(file) {
    if (root.createImageBitmap) {
      try {
        const p = createImageBitmap(file, { imageOrientation: "from-image" }); let tm, tardi = false;
        const b = await Promise.race([p, new Promise((_, rj) => { tm = setTimeout(() => { tardi = true; rj(new Error("lenta")); }, T_BITMAP); })]).finally(() => { clearTimeout(tm); if (tardi) p.then(x => x.close(), () => {}); });
        return { src: b, w: b.width, h: b.height, chiudi: () => { try { b.close(); } catch {} } };
      } catch (e) { /* Safari piu' vecchi: si usa l'elemento img, che applica da solo l'orientamento */ }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url;
      if (img.decode) await img.decode(); else await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      return { src: img, w: img.naturalWidth, h: img.naturalHeight, chiudi: () => URL.revokeObjectURL(url) };
    } catch (e) { URL.revokeObjectURL(url); throw e; }
  }
  /* v180 · RAW (NEF, DNG, CR3, ARW...): dentro il file c'e' gia' un JPEG pronto, di solito a piena grandezza. Si prende il piu' grande:
     e' molto piu' leggero da aprire del RAW. I JPEG "senza perdita" o a piu' di 8 bit sono i dati del sensore e si saltano. */
  const RAW = /\.(dng|nef|nrw|cr2|cr3|arw|raf|orf|rw2|pef|srw)$/i;
  function jpegInterno(u) {
    let meglio = null;
    for (let i = u.indexOf(255); i >= 0 && i < u.length - 4; i = u.indexOf(255, i + 1)) {
      if (u[i + 1] !== 216 || u[i + 2] !== 255) continue;
      let j = i + 2, area = 0, exif = false, sos = false;
      while (j + 4 <= u.length && u[j] === 255) {
        const m = u[j + 1]; if (m === 255) { j++; continue; }
        const l = (u[j + 2] << 8) | u[j + 3]; if (l < 2) break;
        if (m === 225 && u[j + 4] === 69 && u[j + 5] === 120) exif = true;
        if (m >= 192 && m <= 194 && u[j + 4] === 8) area = ((u[j + 5] << 8) | u[j + 6]) * ((u[j + 7] << 8) | u[j + 8]);
        j += 2 + l; if (m === 218) { sos = true; break; }
      }
      if (!sos) continue;
      let f = u.indexOf(255, j); while (f >= 0 && u[f + 1] !== 217) f = u.indexOf(255, f + 1);
      if (f < 0) continue;
      if (area && (!meglio || area > meglio.area)) meglio = { da: i, a: f + 2, area, exif };
      i = f + 1;
    }
    return meglio;
  }
  // il verso della foto sta nell'intestazione TIFF del RAW (etichetta 274), spesso non nel JPEG interno
  function versoTiff(u) {
    try {
      const le = u[0] === 73 && u[1] === 73; if (!le && !(u[0] === 77 && u[1] === 77)) return 1;
      const d = new DataView(u.buffer, u.byteOffset, u.byteLength), o = d.getUint32(4, le), n = d.getUint16(o, le);
      for (let k = 0; k < n; k++) { const e = o + 2 + k * 12; if (d.getUint16(e, le) === 274) return d.getUint16(e + 8, le); }
    } catch (e) { /* intestazione insolita: la foto resta com'e' */ }
    return 1;
  }
  async function daRaw(file) {
    const u = new Uint8Array(await file.arrayBuffer()), p = jpegInterno(u);
    if (!p || p.area < 640 * 480) return null;
    let parti = [u.subarray(p.da, p.a)];
    const v = versoTiff(u);
    if (!p.exif && v > 1 && v <= 8) {          // si scrive il verso nel JPEG: poi lo applica il browser, come per ogni foto
      const app1 = new Uint8Array([255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, v, 0, 0, 0, 0, 0, 0]);
      parti = [u.subarray(p.da, p.da + 2), app1, u.subarray(p.da + 2, p.a)];
    }
    return new Blob(parti, { type: "image/jpeg" });
  }
  async function apriFoto(file) {
    if (RAW.test(file.name || "") || /dng|raw/i.test(file.type || "")) {
      let j = null; try { j = await daRaw(file); } catch (e) { j = null; }
      if (j) try { return await apriImmagine(j); } catch (e) { /* si prova con il file com'e' */ }
    }
    return apriImmagine(file);
  }
  // ritaglio quadrato centrato, THUMB x THUMB, JPEG qualita' 60: circa 15-35 KB
  function quadrata(src, lato) {
    const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
    if (!sw || !sh) return null;
    const s = Math.min(sw, sh), sx = (sw - s) / 2, sy = (sh - s) / 2;
    const t = document.createElement("canvas"); t.width = lato; t.height = lato;
    const x = t.getContext("2d"); if (!x) return null;
    x.fillStyle = "#fff"; x.fillRect(0, 0, lato, lato); x.drawImage(src, sx, sy, s, s, 0, 0, lato, lato);
    const d = t.toDataURL("image/jpeg", 0.6); t.width = 0; t.height = 0;
    return d.startsWith(PREFIX) ? d : null;
  }
  // per le foto salvate con la versione precedente: la miniatura si ricava dalla foto gia' ridotta
  async function miniaturaDa(data) {
    const img = new Image(); img.src = data;
    if (img.decode) await img.decode(); else await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    return quadrata(img, THUMB);
  }
  const byteDi = d => Math.floor((d.length - PREFIX.length) * 3 / 4) - (d.endsWith("==") ? 2 : d.endsWith("=") ? 1 : 0);
  async function comprimi(file, opz) {
    const max = (opz && opz.max) || MAX, limite = (opz && opz.limite) || LIMITE, TETTO = 1.9 * 1024 * 1024;
    if (!file) throw new ErroreFoto("Nessuna foto scelta.");
    /* v180: nessun limite di peso sull'originale: si riduce sempre. Se non si apre, il messaggio dice formato e peso. */
    let im, tm;
    try { im = await Promise.race([apriFoto(file), new Promise((_, rj) => { tm = setTimeout(() => rj(new Error("tempo")), T_APRI); })]); }
    catch (e) {
      const tipo = String(file.name || "").split(".").pop().toUpperCase().slice(0, 5) || "?", peso = Math.max(1, Math.round((file.size || 0) / 1048576));
      throw new ErroreFoto(`Non riesco ad aprire questa foto (${tipo}, ${peso} MB). Fai uno screenshot della foto e carica quello.`);
    } finally { clearTimeout(tm); }
    try {
      if (!im.w || !im.h) throw new ErroreFoto("La foto sembra vuota. Provane un’altra.");
      const AREA = 12e6, k = Math.min(1, max / Math.max(im.w, im.h), Math.sqrt(AREA / (im.w * im.h)));   // mai oltre 12 milioni di pixel: sull'iPhone una superficie piu' grande non si disegna
      let w = Math.max(1, Math.round(im.w * k)), h = Math.max(1, Math.round(im.h * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d"); if (!ctx) throw new ErroreFoto("Questo telefono non riesce a ridurre la foto.");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.drawImage(im.src, 0, 0, w, h);
      let data = "", q = QUALITA[0];
      for (const qq of QUALITA) {
        q = qq; data = c.toDataURL("image/jpeg", qq);
        if (!data.startsWith(PREFIX)) throw new ErroreFoto("Questo telefono non riesce a comprimere la foto.");
        if (byteDi(data) <= limite) break;
      }
      for (let g = 0; g < 4 && byteDi(data) > TETTO; g++) {      // ancora troppo pesante: si rimpicciolisce un po' alla volta
        w = Math.max(1, Math.round(w * 0.8)); h = Math.max(1, Math.round(h * 0.8)); c.width = w; c.height = h;
        const c2 = c.getContext("2d"); c2.fillStyle = "#fff"; c2.fillRect(0, 0, w, h); c2.drawImage(im.src, 0, 0, w, h); data = c.toDataURL("image/jpeg", QUALITA[QUALITA.length - 1]);
      }
      let thumb = null; try { thumb = quadrata(c, THUMB); } catch (e) { thumb = null; }   // se non riesce, la crea l'archivio piu' tardi
      c.width = 0; c.height = 0;   // libera la memoria (su iPhone i canvas grandi pesano)
      return { data, w, h, bytes: byteDi(data), q, origW: im.w, origH: im.h, thumb };
    } finally { im.chiudi(); }
  }
  root.Foto = { comprimi, miniaturaDa, MAX, THUMB, LIMITE, PREFIX, byteDi, ErroreFoto };
})(typeof window !== "undefined" ? window : globalThis);
