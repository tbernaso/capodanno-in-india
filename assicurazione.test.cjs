const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), D = require(A + "sos-dati.js"), S = require(A + "sos.js");
test("v87 assicurazione: dati dal documento Amex (importi, numero, passi); il numero e' chiamabile; nessun dato non verificato", () => {
  const a = D.assicurazione; assert.equal(a.tel, "+39 06 72282"); assert.ok(S.telHref(a.tel)); assert.equal(S.telHref(a.tel), "tel:+39672282".replace("+39672282", "+390672282"));
  const t = JSON.stringify(a); for (const x of ["5.000.000", "1.500", "150.000", "10.000", "12 ore", "200 €", "400 €", "3.000", "750", "75.000", "425.000", "1.000.000", "25.000", "30 giorni", "48 ore", "80 anni", "4 ore"]) assert.ok(t.includes(x), "manca " + x);
  assert.equal(a.coperture.length, 7); assert.equal(a.passi.length, 8); assert.equal(a.chi.length, 4);
  for (const no of ["42115311", "954 476", "42115560", "tropical", "vaccin", "Chubb", "Gap Year", "02 27095"]) assert.ok(!t.includes(no), "dato non verificato nell'app: " + no);
  assert.ok(/Elefante|elefante/.test(a.attivita.escluse.join(" ")) && /cammello/i.test(a.attivita.coperte.join(" ")) && /jeep/i.test(a.attivita.chiedere.join(" ")));
});
test("v87 assicurazione: la pagina SOS ha la sezione (dopo i contatti del tour, prima degli ospedali), testi con esc(), e Amex non e' nel kit pubblico", () => {
  const js = src("sos.js"); assert.ok(js.includes("function htmlAssicurazione") && js.includes("${htmlTour()}${htmlAssicurazione(DATI.assicurazione)}${htmlAssicurazione(DATI.assicurazioneGiuditta)}${htmlOspedali()}${htmlAmbasciata()}"));
  const h = js.slice(js.indexOf("function htmlAssicurazione"), js.indexOf("function htmlTour")); assert.ok(!/\$\{(a|x|t|d)\.(stato|chi_nota|fonte|tel|sinistri)\}/.test(h), "interpolazione senza esc()"); assert.ok(h.includes('num(telHref(a.tel), a.tel, "Assistenza e spese mediche")'));
  const pd = src("piano-dati.js"); assert.ok(!/42115311|Chubb|tropicali/.test(pd));
});

test("v88 assicurazione di Giuditta: dati dalle condizioni 05/2026, numero chiamabile, nessuna compagnia ne' codice nei file pubblici, Davide e Tommaso non coperti", () => {
  const g = D.assicurazioneGiuditta; assert.equal(g.tel, "+39 02 23695862"); assert.ok(S.telHref(g.tel));
  const t = JSON.stringify(g); for (const x of ["1.000.000", "25.000", "2.000", "1.000 €", "200 €", "100 €", "6 ore", "2.250", "150 €", "500 €", "24 ore", "10 giorni", "30 giorni", "25/12/2026", "11/01/2027"]) assert.ok(t.includes(x), "manca " + x);
  assert.equal(g.coperture.length, 7); assert.equal(g.passi.length, 8); assert.ok(/Davide/.test(g.chi.join(" ")) && /annullamento/i.test(g.esclusioni.join(" ")));
  for (const f of ["sos-dati.js", "sos.js", "piano-dati.js"]) assert.ok(!/allianz|globy|awp|ita\.(medico|sinistri|assistenza)|26609/i.test(src(f)), "compagnia o contatto non pubblico in " + f);
  assert.ok(/Davide non ha ancora una polizza/.test(src("piano-dati.js")));
  assert.ok(/pagato il volo di andata/.test(JSON.stringify(D.assicurazione)));
});
