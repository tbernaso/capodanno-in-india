/* fake-supabase.cjs · finto server Supabase per le prove: accesso con ruoli (token JWT con app_metadata), tabelle, spazio file, contenuti riservati
   e le stesse regole di sicurezza di supabase-setup-v2.sql (l'ospite legge solo i ricordi, le spunte e i loro file, e non scrive niente). */
"use strict";
const http = require("node:http");
const b64u = o => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
function crea() {
  const S = { utenti: { "viaggio@example.com": { pw: "password-lunga-123", ruolo: "" }, "ospite@example.com": { pw: "password-ospite-456", ruolo: "ospite" } },
    t: { voci: new Map(), registro: new Map(), impostazioni: new Map(), media: new Map(), riservato: new Map(), documenti: new Map() }, file: new Map(),
    access: new Set(), refresh: new Set(), tokUtente: new Map(), refUtente: new Map(), n: 0, tick: 0, richieste: [], giu: false, e500: 0, rifiutaRefresh: false, rifiutaId: new Set(), senzaRiservato: false, mediaVecchio: false, fileMax: 0, senzaDocumenti: false, docNoGrant: false, docRifiuta: 0, docNoDelete: false, url: "" };
  const ts = () => new Date(1798000000000 + (++S.tick) * 1000).toISOString().replace("Z", "123+00:00");
  const json = (res, st, o) => { res.writeHead(st, { "Content-Type": "application/json" }); res.end(o == null ? "" : JSON.stringify(o)); };
  const emetti = email => {
    const n = ++S.n, u = S.utenti[email] || { ruolo: "" };
    const a = b64u({ alg: "HS256", typ: "JWT" }) + "." + b64u({ sub: "u-" + email, email, role: "authenticated", jti: n, app_metadata: u.ruolo ? { ruolo: u.ruolo } : {} }) + ".firma", r = "ref-" + n;
    S.access.add(a); S.refresh.add(r); S.tokUtente.set(a, email); S.refUtente.set(r, email);
    return { access_token: a, refresh_token: r, expires_in: 3600, token_type: "bearer", user: { email } };
  };
  const vietato = (res, storage) => json(res, 403, storage ? { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" } : { code: "42501", message: "new row violates row-level security policy" });
  function instrada(req, res, u, p, corpo) {
    if (p === "/auth/v1/token") {
      const g = u.searchParams.get("grant_type"), b = JSON.parse(corpo.toString() || "{}");
      if (g === "password") { const ut = S.utenti[b.email]; return ut && ut.pw === b.password ? json(res, 200, emetti(b.email)) : json(res, 400, { error: "invalid_grant", error_code: "invalid_credentials", msg: "Invalid login credentials" }); }
      if (g === "refresh_token") { if (S.rifiutaRefresh || !S.refresh.has(b.refresh_token)) return json(res, 400, { error: "invalid_grant" }); const em = S.refUtente.get(b.refresh_token); S.refresh.delete(b.refresh_token); return json(res, 200, emetti(em || "viaggio@example.com")); }
      return json(res, 400, { error: "unsupported_grant_type" });
    }
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!req.headers.apikey || !m || !S.access.has(m[1])) return json(res, 401, { message: "JWT expired", code: "PGRST301" });
    const email = S.tokUtente.get(m[1]), ospite = !!(S.utenti[email] && S.utenti[email].ruolo === "ospite");
    const memIds = () => new Set([...S.t.voci.values()].filter(v => v.kind === "memory").map(v => v.id));
    if (p.startsWith("/rest/v1/")) {
      const tab = p.split("/")[3], T = S.t[tab]; if (!T) return json(res, 404, { message: "no table" });
      if (tab === "documenti" && S.docNoGrant) return json(res, 403, { code: "42501", message: "permission denied for table documenti" });
      if (tab === "documenti" && S.senzaDocumenti) return json(res, 404, { code: "PGRST205", message: "Could not find the table 'public.documenti' in the schema cache" });
      if (tab === "riservato" && S.senzaRiservato) return json(res, 404, { code: "PGRST205", message: "Could not find the table 'public.riservato' in the schema cache" });
      if (req.method === "GET") {
        let r = [...T.values()];
        for (const [k, v] of u.searchParams) {
          if (["select", "order", "limit"].includes(k)) continue;
          const f = /^(eq|gt|in)\.(.*)$/.exec(v); if (!f) continue;
          if (f[1] === "eq") r = r.filter(x => String(x[k]) === f[2]);
          else if (f[1] === "gt") r = r.filter(x => String(x[k]) > f[2]);
          else { const l = f[2].replace(/^\(|\)$/g, "").split(","); r = r.filter(x => l.includes(String(x[k]))); }
        }
        if (ospite) {                                        // stesse regole di supabase-setup-v2.sql
          if (tab === "voci") r = r.filter(x => x.kind === "memory");
          else if (tab === "registro" || tab === "riservato" || tab === "documenti") r = [];
          else if (tab === "impostazioni") r = r.filter(x => String(x.k).startsWith("visto:"));
          else if (tab === "media") { const ids = memIds(); r = r.filter(x => ids.has(x.ref)); }
        }
        r.sort((a, b) => String(a.server_at || a.updated_at).localeCompare(String(b.server_at || b.updated_at)));
        const lim = +u.searchParams.get("limit"); if (lim) r = r.slice(0, lim);
        return json(res, 200, r);
      }
      if (req.method === "POST") {
        if (ospite || tab === "riservato") return vietato(res, false);                                  // l'ospite non scrive; il Kit non si scrive dall'app
        const rows = JSON.parse(corpo.toString()), prefer = req.headers.prefer || "", chiave = tab === "impostazioni" ? "k" : "id";
        if (tab === "documenti") for (const r of rows) if (!r.id || !r.nome || !Array.isArray(r.persone) || !r.persone.length || !["application/pdf", "image/jpeg", "image/png"].includes(r.mime) || !(r.bytes > 0 && r.bytes <= 20971520)) return json(res, 400, { code: "23514", message: "violates check constraint" });
        if (tab === "media") for (const r of rows) if (!["foto", "audio"].concat(S.mediaVecchio ? [] : ["modello"]).concat(S.senzaVideo ? [] : ["video"]).includes(r.tipo)) return json(res, 400, { code: "23514", message: "new row for relation \"media\" violates check constraint \"media_tipo_check\"" });
        for (const r of rows) if (tab === "voci" && (!r.id || !["expense", "settlement", "memory"].includes(r.kind) || !(r.version >= 1) || S.rifiutaId.has(r.id))) return json(res, 400, { code: "23514", message: "violates check constraint" });
        for (const r of rows) {
          const old = T.get(r[chiave]);
          if (!old) { T.set(r[chiave], Object.assign({ deleted: false }, r, { server_at: ts() })); continue; }
          if (prefer.includes("ignore-duplicates")) continue;
          if (!prefer.includes("merge-duplicates")) return json(res, 409, { code: "23505", message: "duplicate key" });
          const vince = tab === "voci" ? (r.version > old.version || (r.version === old.version && r.updated_at > old.updated_at)) : tab === "documenti" ? (!old.eliminato && (r.eliminato === true || r.updated_at > old.updated_at)) : r.updated_at > old.updated_at;
          if (vince) T.set(r[chiave], Object.assign({ deleted: false }, r, { server_at: ts() }));
        }
        return json(res, 201, null);
      }
    }
    if (p.startsWith("/storage/v1/object/")) {
      if (req.method === "POST" && p.startsWith("/storage/v1/object/documenti/")) {
        if (ospite) return vietato(res, true);
        const k = decodeURIComponent(p.slice("/storage/v1/object/documenti/".length));
        if (S.docRifiuta > 0) { S.docRifiuta--; return json(res, 413, { statusCode: "413", error: "Payload too large", message: "The object exceeded the maximum allowed size" }); }
        if (!["application/pdf", "image/jpeg", "image/png"].includes(req.headers["content-type"])) return json(res, 415, { statusCode: "415", error: "invalid_mime_type", message: "mime type not supported" });
        if (S.file.has("documenti/" + k)) return json(res, 400, { statusCode: "409", error: "Duplicate", message: "The resource already exists" });
        S.file.set("documenti/" + k, { buf: corpo, tipo: req.headers["content-type"] }); return json(res, 200, { Key: "documenti/" + k });
      }
      if (req.method === "DELETE" && p.startsWith("/storage/v1/object/documenti/")) {
        if (ospite) return vietato(res, true);
        const k = decodeURIComponent(p.slice("/storage/v1/object/documenti/".length));
        if (S.docNoDelete || !S.file.has("documenti/" + k)) return json(res, 404, { statusCode: "404", error: "not_found", message: "Object not found" });     // senza la regola nello script SQL, Supabase risponde cosi'
        S.file.delete("documenti/" + k); return json(res, 200, { message: "Successfully deleted" });
      }
      if (req.method === "GET" && p.startsWith("/storage/v1/object/authenticated/documenti/")) {
        const k = decodeURIComponent(p.slice("/storage/v1/object/authenticated/documenti/".length)), f = S.file.get("documenti/" + k);
        if (!f || ospite) return json(res, 400, { statusCode: "404", error: "not_found", message: "Object not found" });
        res.writeHead(200, { "Content-Type": f.tipo }); return res.end(f.buf);
      }
      if (req.method === "POST" && p.startsWith("/storage/v1/object/media/")) {
        if (ospite) return vietato(res, true);
        const k = decodeURIComponent(p.slice("/storage/v1/object/media/".length));
        if (S.fileMax && corpo.length > S.fileMax) return json(res, 413, { statusCode: "413", error: "Payload too large", message: "The object exceeded the maximum allowed size" });
        if (S.file.has(k)) return json(res, 400, { statusCode: "409", error: "Duplicate", message: "The resource already exists" });
        S.file.set(k, { buf: corpo, tipo: req.headers["content-type"] }); return json(res, 200, { Key: "media/" + k });
      }
      if (req.method === "GET" && p.startsWith("/storage/v1/object/authenticated/media/")) {
        const k = decodeURIComponent(p.slice("/storage/v1/object/authenticated/media/".length)), f = S.file.get(k), id = k.split("/")[1], riga = S.t.media.get(id);
        if (!f || (ospite && !(riga && memIds().has(riga.ref)))) return json(res, 400, { statusCode: "404", error: "not_found", message: "Object not found" });
        res.writeHead(200, { "Content-Type": f.tipo }); return res.end(f.buf);
      }
    }
    return json(res, 404, { message: "not found" });
  }
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*"); res.setHeader("Access-Control-Allow-Headers", "apikey, authorization, content-type, prefer, x-upsert, accept, x-client-info"); res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    const chunks = []; req.on("data", c => chunks.push(c));
    req.on("end", () => {
      const corpo = Buffer.concat(chunks), u = new URL(req.url, "http://x"), p = u.pathname;
      if (p === "/__ctl") {      // solo per le prove: spegne/accende il server, simula errori, legge i conteggi
        for (const [k, v] of u.searchParams) { if (k === "giu") S.giu = v === "1"; else if (k === "e500") S.e500 = +v; else if (k === "rifiuta") S.rifiutaId.add(v); else if (k === "docrifiuta") S.docRifiuta = +v; else if (k === "perdona") S.rifiutaId.clear(); else if (k === "scadi") S.access.clear(); else if (k === "kit") S.t.riservato.set("k-voli", { id: "k-voli", data: { id: "k-voli", titolo: "Voli", valore: "", voci: [["Arrivo a Delhi", "26/12 alle 03:15"], ["Partenza da Delhi", "10/01 alle 13:45"]], nota: "Bagaglio: 15 kg in stiva." }, updated_at: "2026-12-01T00:00:01Z" }); }
        return json(res, 200, { voci: S.t.voci.size, registro: S.t.registro.size, media: S.t.media.size, file: S.file.size, impostazioni: S.t.impostazioni.size, riservato: S.t.riservato.size, documenti: S.t.documenti.size, giu: S.giu, richieste: S.richieste.length });
      }
      S.richieste.push({ m: req.method, p, q: u.search });
      if (S.giu) { req.socket.destroy(); return; }
      if (S.e500 > 0) { S.e500--; return json(res, 500, { message: "boom" }); }
      try { instrada(req, res, u, p, corpo); } catch (e) { json(res, 500, { message: String(e) }); }
    });
  });
  return new Promise(ok => server.listen(0, "127.0.0.1", () => { S.url = "http://127.0.0.1:" + server.address().port; ok({ S, url: S.url, chiudi: () => new Promise(r => { server.closeAllConnections && server.closeAllConnections(); server.close(r); }), scadiAccessi: () => S.access.clear() }); }));
}
module.exports = { crea };
