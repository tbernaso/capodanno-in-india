
/* foto.js · compressione delle foto prima del salvataggio.
   Lato lungo al massimo 2000 px (mai ingrandita), JPEG a qualita' 70%; se resta sopra 700 KB scende a 60, 50, 40.
   Legge l'orientamento EXIF (foto scattata in verticale resta verticale). */
(function (root) {
  "use strict";
  const MAX = 2000, QUALITA = [0.7, 0.6, 0.5, 0.4], LIMITE = 700 * 1024, MAX_FILE = 60 * 1024 * 1024;
  const PREFIX = "data:image/jpeg;base64,", THUMB = 320;
  class ErroreFoto extends Error { constructor(m) { super(m); this.name = "ErroreFoto"; } }
  async function apriImmagine(file) {
    if (root.createImageBitmap) {
      try {
        const b = await createImageBitmap(file, { imageOrientation: "from-image" });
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
    const max = (opz && opz.max) || MAX;
    if (!file) throw new ErroreFoto("Nessuna foto scelta.");
    if (file.size > MAX_FILE) throw new ErroreFoto("La foto è troppo grande: scegline una più piccola.");
    let im;
    try { im = await apriImmagine(file); } catch (e) { throw new ErroreFoto("Non riesco a leggere questa foto. Provane un’altra o scattala di nuovo."); }
    try {
      if (!im.w || !im.h) throw new ErroreFoto("La foto sembra vuota. Provane un’altra.");
      const k = Math.min(1, max / Math.max(im.w, im.h));
      const w = Math.max(1, Math.round(im.w * k)), h = Math.max(1, Math.round(im.h * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d"); if (!ctx) throw new ErroreFoto("Questo telefono non riesce a ridurre la foto.");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.drawImage(im.src, 0, 0, w, h);
      let data = "", q = QUALITA[0];
      for (const qq of QUALITA) {
        q = qq; data = c.toDataURL("image/jpeg", qq);
        if (!data.startsWith(PREFIX)) throw new ErroreFoto("Questo telefono non riesce a comprimere la foto.");
        if (byteDi(data) <= LIMITE) break;
      }
      let thumb = null; try { thumb = quadrata(c, THUMB); } catch (e) { thumb = null; }   // se non riesce, la crea l'archivio piu' tardi
      c.width = 0; c.height = 0;   // libera la memoria (su iPhone i canvas grandi pesano)
      return { data, w, h, bytes: byteDi(data), q, origW: im.w, origH: im.h, thumb };
    } finally { im.chiudi(); }
  }
  root.Foto = { comprimi, miniaturaDa, MAX, THUMB, LIMITE, PREFIX, byteDi, ErroreFoto };
})(typeof window !== "undefined" ? window : globalThis);
