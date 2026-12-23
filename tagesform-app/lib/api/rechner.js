// Eingaben des Rennrechners geräteübergreifend merken.
// POST { sport, dist: { tri: 'ld', … }, tri_ld: {…}, lauf_10k: {…}, … } – ältere Form { ld, md, strecke } bleibt lesbar.
// Dazu { plan }, { gym }, { flow }: Einstellungen von Trainingsplan, Gym und Pilates/Yoga, { spiel }: Spielstand (null löscht),
// { alltag }: eigener Stack und Tagesziele, { material }: Räder und Laufschuhe, { schweiss }: Schweißraten-Tests,
// { labor }: Laborwerte, { renntag }: Packliste, { start }: Favoriten der Startseite, { wissen }: Merkliste und Mini-Experimente,
// { pause }: Pause-Modus (krank oder angeschlagen), { sanft }: sanfte Woche nach einer Pause (Version 11),
// { liga }: gewählte Liga, Stellenwert und abgewählte Renntage (Version 27).
// { felder }: Ergebnislisten für „Welcher Platz?“ – je Rennen Jahr, Anzahl und 60 Stützpunkte der Zielzeiten, keine Namen (Version 47).
// { korrektur }: je Einheit Laufband (band, km, Stufen sl/sh) sowie Zeit im Gym und Anstrengung (gym, rpe) – Version 61.
// { ziele }: deine Zielzeiten je Distanz ({ lauf_10k: { s, bis }, tri_ld: … }), { technik }: Schwerpunkt der Lauftechnik ({ f }) – Version 62.
// { zyklus }: Zyklus-Tracking ({ an, modus, starts: [Datum], bl: { Datum: 1–3 }, zw: { Datum: 1 }, sym: { Datum: { art: 1–3 } }, laenge, tune, plan }) – Version 63.
// { neu }: bis zu welcher Version dieses Konto „Was ist neu“ gesehen hat ({ v }) – Version 64.
// { wx }: Wetter zu deinen Einheiten ({ an: true | false, seit }) – Version 65.
// { nachher }: der Check nach der Einheit ({ <Einheit>: { d, g: Gefühl 1–10, s: Schmerz 0–2, o: wo, kh: g pro Stunde, at } oder { d, skip: 1 }) – Version 67.
// { baukasten }: bearbeitete Einheiten des Plans und eigene Vorlagen aus dem Trainingskatalog – Version 70, siehe unten.
const { send, body, handler } = require('../http');
const { DISTANZEN, gueltig, SCHLUESSEL } = require('../distanzen');

const SPORT = Object.keys(DISTANZEN);
const WERT = (v) => (typeof v === 'number' ? isFinite(v) : typeof v === 'string' ? v.length <= 24 : typeof v === 'boolean');
// Trainingsplan, Gym, Pilates/Yoga, Spielstand und die Listen aus Version 8: verschachtelte Einstellungen – begrenzt in Tiefe und Größe
// Version 10: start (Favoriten der Startseite), wissen (Merkliste, Mini-Experimente), pause (Pause-Modus) · Version 11: sanft
const TIEF = new Set(['plan', 'gym', 'flow', 'spiel', 'alltag', 'material', 'schweiss', 'labor', 'renntag', 'start', 'wissen', 'pause', 'sanft', 'kalender', 'regeneration', 'liga', 'felder', 'korrektur', 'ziele', 'technik', 'zyklus', 'neu', 'wx', 'nachher', 'morgen', 'darm', 'jahr', 'gedaechtnis', 'liste', 'ernaehrung', 'stil', 'bildschirme', 'geraete']); // kalender: Version 21 (Beginnzeiten, Erinnerung) · regeneration: Version 23 (Verlauf der markierten Stellen)
// Version 68: { morgen }: was der Plan an den nächsten Tagen vorhat – die App legt es ab, damit der Morgen-Push dasselbe sagt
// wie „Dein Training heute“ ({ v, at, tage: { <Datum>: { t, m, sp, g, y, r, … } } }) · { darm }: dein Übungsziel für
// Kohlenhydrate in langen Einheiten ({ ziel: g/h, ab: Montag }).
// Schalter (true/false): push_abend (Abend-Erinnerung, Version 24 – bis Version 67 nahm der Server den Wert nicht an),
// push_nachher (Version 68: „Wie lief’s?“ nach der Einheit, ohne Eintrag an). Gespeichert wird nur, was vom Standard abweicht.
const SCHALTER = { push_abend: false, push_nachher: true };
// Version 69: { jahr }: das Jahresgespräch (Antworten, Stand), { gedaechtnis }: was du Dreiklang über dich gesagt hast (deine
// Worte, je Eintrag Datum und Herkunft), { liste }: deine Tages-Checkliste, { ernaehrung }: Makro-Ziele, { stil }: Stil, Farben
// und Ort, { bildschirme }: was Heute zeigt, { geraete }: deine Geräte, wenn Garmin sie nicht nennt. Bei jahr und gedaechtnis
// dürfen Texte 160 Zeichen lang sein (deine eigenen Worte), sonst bleibt es bei 60.
const LANG = { jahr: 160, gedaechtnis: 160 };
function sauber(v, tiefe, max) {
  const m = max || 60;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return isFinite(v) ? v : undefined;
  if (typeof v === 'string') return v.length <= m ? v : undefined;
  if (tiefe >= 4 || typeof v !== 'object') return undefined;
  if (Array.isArray(v)) return v.slice(0, 60).map((x) => sauber(x, tiefe + 1, m)).filter((x) => x !== undefined);
  const o = {};
  for (const [k, x] of Object.entries(v).slice(0, 400)) { if (!/^[a-zA-Z0-9_:#.-]{1,40}$/.test(k)) continue; const y = sauber(x, tiefe + 1, m); if (y !== undefined) o[k] = y; }
  return o;
}

// Spielstand von mehreren Geräten zusammenführen: früherer Start, abgeschlossene Monate bleiben, Trophäen mit dem
// frühesten Datum, gelesene Begriffe vereinigt, gefeiertes Level als Maximum, die Auswahl (Profilbild, Banner …) vom Absender
const TAG = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
function spielMischen(alt, neu) {
  if (!alt || typeof alt !== 'object' || !neu || typeof neu !== 'object') return neu;
  const m = Object.assign({}, alt, neu);
  if (TAG(alt.start) && TAG(neu.start)) m.start = alt.start < neu.start ? alt.start : neu.start;
  m.monate = Object.assign({}, neu.monate || {}, alt.monate || {});
  m.tr = Object.assign({}, alt.tr || {});
  Object.entries(neu.tr || {}).forEach(([k, v]) => { if (TAG(v) && (!TAG(m.tr[k]) || v < m.tr[k])) m.tr[k] = v; });
  const gl = [...(Array.isArray(alt.gelesen) ? alt.gelesen : []), ...(Array.isArray(neu.gelesen) ? neu.gelesen : [])];
  m.gelesen = [...new Set(gl.filter((x) => typeof x === 'string'))].slice(-60);
  const tage = Object.assign({}, alt.tage || {});
  Object.entries(neu.tage || {}).forEach(([k, v]) => { tage[k] = [...new Set(String(tage[k] || '') + String(v || ''))].join('').slice(0, 10); });
  m.tage = Object.fromEntries(Object.entries(tage).sort().slice(-60));
  const ga = alt.gesehen || {}, gn = neu.gesehen || {};
  m.gesehen = Object.assign({}, ga, gn, { lvl: Math.max(+ga.lvl || 1, +gn.lvl || 1) });
  m.wahl = neu.wahl !== undefined ? neu.wahl : alt.wahl;
  // Version 10: Auszeichnungen beider Geräte zusammen, je Kennung einmal, die 60 neuesten
  if (Array.isArray(alt.aus) || Array.isArray(neu.aus)) {
    const je = new Map();
    [...(Array.isArray(alt.aus) ? alt.aus : []), ...(Array.isArray(neu.aus) ? neu.aus : [])].forEach((x) => { if (x && typeof x.id === 'string' && !je.has(x.id)) je.set(x.id, x); });
    m.aus = [...je.values()].sort((a, b) => String(a.d).localeCompare(String(b.d))).slice(-60);
  }
  return m;
}

/* ---------- Version 70: { baukasten } – bearbeitete Einheiten und eigene Vorlagen (public/bibliothek.js) ----------
   { v: 1, l: [Vorlage], e: { '<Datum>#<Sport>#<Typ>': Einheit }, x: [[Kennung, Zeit]] }. Eine Einheit besteht aus Blöcken; jeder Wert
   wird hier auf denselben Bereich geprüft wie in der App. Was nicht passt, fällt weg oder rückt an die Grenze – nie geht die ganze
   Eingabe verloren. Mehrere Geräte: Je Kennung gilt der neueste Stand (at, Zeit in ms); Gelöschtes steht in x und bleibt gelöscht,
   bis es neu gespeichert wird. Vorlagen und Einheiten sind getrennt – eine Änderung an der einen lässt die andere unberührt. */
const BK = { vorlagen: 40, einheiten: 80, bloecke: 24, weg: 120, tage: 60, gross: 90000 };
const BK_GRENZE = { w: [1, 60], s: [1, 12], sp: [0, 1800], m: [10, 300000], d: [5, 43200], p: [0, 1800], np: [0, 1800], pv: [30, 120], g: [1, 25], c: [30, 230], cb: [30, 230], h: [60, 230] };
const BK_ZIEL = { pace: [120, 900], watt: [30, 2000], ftp: [30, 250], css: [-30, 60], p100: [40, 300], puls: [60, 230], rpe: [1, 10] };
const BK_ROLLE = ['ein', 'haupt', 'technik', 'locker', 'aus'], BK_PAUSE = ['steh', 'geh', 'trab', 'roll', 'locker', 'tempo'], BK_STIL = ['kraul', 'ruecken', 'brust', 'delfin', 'lagen', 'frei'], BK_HILFE = ['pull', 'paddles', 'brett', 'flossen', 'schnorchel'];
const BK_ID = /^[a-z0-9]{8}$/, BK_KEY = /^\d{4}-\d\d-\d\d#[a-zA-Z0-9_:#.-]{1,29}$/;
const zahlVon = (x) => (typeof x === 'number' && isFinite(x) ? x : null), klemme = (x, G) => Math.round(Math.max(G[0], Math.min(G[1], x)));
const textVon = (t, max, zeilen) => (typeof t === 'string' ? t.replace(zeilen ? /[\u0000-\u0009\u000b-\u001f\u007f]+/g : /[\u0000-\u001f\u007f]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max) : ''); // zeilen: Umbrüche bleiben (Notiz)
function bkBlock(B) {
  if (!B || typeof B !== 'object' || Array.isArray(B)) return null;
  const o = { k: BK_ROLLE.includes(B.k) ? B.k : 'haupt' };
  for (const [k, G] of Object.entries(BK_GRENZE)) { const v = zahlVon(B[k]); if (v != null) o[k] = klemme(v, G); }
  if (o.m) delete o.d; else if (!o.d) return null; // ein Block ohne Strecke und ohne Zeit sagt nichts
  o.z = B.z === 'r' ? 'r' : klemme(zahlVon(B.z) || 2, [1, 6]);
  if (BK_ZIEL[B.a] && zahlVon(B.v) != null) { o.a = B.a; o.v = klemme(B.v, BK_ZIEL[B.a]); if (zahlVon(B.b) != null) o.b = klemme(B.b, BK_ZIEL[B.a]); }
  if (BK_PAUSE.includes(B.pa)) o.pa = B.pa;
  if (BK_STIL.includes(B.st)) o.st = B.st;
  if (Array.isArray(B.hm)) { const L = [...new Set(B.hm.filter((x) => BK_HILFE.includes(x)))]; if (L.length) o.hm = L; }
  if (Array.isArray(B.u)) { const L = [...new Set(B.u.filter((x) => typeof x === 'string' && /^[a-z0-9_]{2,24}$/.test(x)))].slice(0, 4); if (L.length) o.u = L; }
  const x = textVon(B.x, 120); if (x) o.x = x;
  if (B.l === 1) o.l = 1;
  return o;
}
function bkEinheit(E) {
  if (!E || typeof E !== 'object' || !['laufen', 'rad', 'schwimmen'].includes(E.sp) || !BK_ID.test(E.id || '') || !Array.isArray(E.b)) return null;
  const b = E.b.slice(0, BK.bloecke).map(bkBlock).filter(Boolean); if (!b.length) return null;
  const o = { id: E.id, sp: E.sp, b, at: klemme(zahlVon(E.at) || 0, [0, Date.now() + 864e5]) };
  if (typeof E.art === 'string' && /^[a-z0-9_]{2,24}$/.test(E.art)) o.art = E.art;
  if (typeof E.form === 'string' && /^[a-z0-9_]{1,24}$/.test(E.form)) o.form = E.form;
  if (zahlVon(E.niv) != null) o.niv = klemme(E.niv, [0, 3]);
  const t = textVon(E.t, 60), n = textVon(E.n, 300, true); if (t) o.t = t; if (n) o.n = n;
  return o;
}
function bkSauber(o) {
  const e = {}, X = new Map();
  Object.keys(o.e && typeof o.e === 'object' && !Array.isArray(o.e) ? o.e : {}).slice(0, 200).forEach((k) => { if (!BK_KEY.test(k)) return; const y = bkEinheit(o.e[k]); if (y) e[k] = y; });
  (Array.isArray(o.x) ? o.x : []).slice(-300).forEach((z) => { if (Array.isArray(z) && (BK_ID.test(z[0] || '') || BK_KEY.test(z[0] || '')) && zahlVon(z[1]) != null) X.set(z[0], klemme(z[1], [0, Date.now() + 864e5])); });
  return { v: 1, l: (Array.isArray(o.l) ? o.l : []).slice(0, 100).map(bkEinheit).filter(Boolean), e, x: [...X] };
}
function bkMischen(alt, neu) {
  const A = alt && typeof alt === 'object' ? bkSauber(alt) : { l: [], e: {}, x: [] }, weg = new Map(), L = new Map(), E = new Map();
  A.x.concat(neu.x).forEach(([k, t]) => { if (!(weg.get(k) >= t)) weg.set(k, t); });
  const dazu = (M, k, y) => { const da = M.get(k); if (!(weg.get(k) >= y.at) && (!da || y.at >= da.at)) M.set(k, y); };
  A.l.concat(neu.l).forEach((y) => dazu(L, y.id, y));
  [A.e, neu.e].forEach((e) => Object.keys(e).forEach((k) => dazu(E, k, e[k])));
  const ab = new Date(Date.now() - BK.tage * 864e5).toISOString().slice(0, 10), alteZeit = Date.now() - 90 * 864e5;
  return { v: 1, l: [...L.values()].sort((x, y) => y.at - x.at).slice(0, BK.vorlagen), e: Object.fromEntries([...E].filter(([k]) => k.slice(0, 10) >= ab).sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(-BK.einheiten)),
    x: [...weg].filter(([k, t]) => t > alteZeit && !L.has(k) && !E.has(k)).sort((x, y) => x[1] - y[1]).slice(-BK.weg) };
}

module.exports = handler(async (req, res, ctx) => {
  const store = ctx.db; // Speicherbereich des angemeldeten Nutzers
  if (req.method !== 'POST') return send(res, 405, { fehler: 'Methode nicht erlaubt.' });
  const b = await body(req), out = {};
  let baukasten; // Version 70: geprüft und mit eigener Größengrenze
  for (const [k, o] of Object.entries(b)) {
    if (Object.prototype.hasOwnProperty.call(SCHALTER, k)) { if (typeof o === 'boolean') out[k] = o; continue; }
    if (k === 'baukasten') { if (o === null) baukasten = null; else if (o && typeof o === 'object' && !Array.isArray(o)) baukasten = bkSauber(o); continue; } // Version 70
    if (TIEF.has(k)) { if (o === null) out[k] = null; else if (o && typeof o === 'object' && !Array.isArray(o)) out[k] = sauber(o, 0, LANG[k]); continue; }
    if (!(k === 'ld' || k === 'md' || SCHLUESSEL.has(k)) || !o || typeof o !== 'object' || Array.isArray(o)) continue;
    out[k] = {};
    for (const [f, v] of Object.entries(o)) if (/^[a-z_0-9]{1,24}$/.test(f) && WERT(v)) out[k][f] = v;
  }
  if (SPORT.includes(b.sport)) out.sport = b.sport;
  if (b.dist && typeof b.dist === 'object') {
    out.dist = {};
    for (const s of SPORT) if (gueltig(s, b.dist[s])) out.dist[s] = b.dist[s];
  }
  if (b.strecke === 'ld' || b.strecke === 'md') out.strecke = b.strecke;
  if (JSON.stringify(out).length > 60000) return send(res, 400, { fehler: 'Zu viele Angaben.' }); // Version 47: Gym trägt jetzt auch die Protokolle der letzten 24 Workouts
  const vorher = (await store.get('rechner')) || {};
  if (out.spiel) out.spiel = spielMischen(vorher.spiel, out.spiel);
  if (baukasten !== undefined) {
    out.baukasten = baukasten && bkMischen(vorher.baukasten, baukasten);
    if (JSON.stringify(out.baukasten).length > BK.gross) return send(res, 400, { fehler: 'Zu viele eigene Einheiten und Vorlagen – lösch zuerst Vorlagen, die du nicht mehr brauchst.' });
  }
  const cur = Object.assign(vorher, out);
  if (cur.baukasten === null) delete cur.baukasten;
  for (const k of TIEF) if (cur[k] === null) delete cur[k]; // null = löschen
  for (const [k, std] of Object.entries(SCHALTER)) if (cur[k] === std || typeof cur[k] !== 'boolean') delete cur[k]; // Standard = nicht gespeichert
  if (JSON.stringify(cur).length > 250000) return send(res, 400, { fehler: 'Zu viele Angaben – bitte alte Einträge löschen.' });
  await store.set('rechner', cur);
  send(res, 200, Object.assign({ ok: true }, 'spiel' in out ? { spiel: cur.spiel || null } : {}, 'baukasten' in out ? { baukasten: cur.baukasten || null } : {}));
});
