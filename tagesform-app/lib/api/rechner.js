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

module.exports = handler(async (req, res, ctx) => {
  const store = ctx.db; // Speicherbereich des angemeldeten Nutzers
  if (req.method !== 'POST') return send(res, 405, { fehler: 'Methode nicht erlaubt.' });
  const b = await body(req), out = {};
  for (const [k, o] of Object.entries(b)) {
    if (Object.prototype.hasOwnProperty.call(SCHALTER, k)) { if (typeof o === 'boolean') out[k] = o; continue; }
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
  const cur = Object.assign(vorher, out);
  for (const k of TIEF) if (cur[k] === null) delete cur[k]; // null = löschen
  for (const [k, std] of Object.entries(SCHALTER)) if (cur[k] === std || typeof cur[k] !== 'boolean') delete cur[k]; // Standard = nicht gespeichert
  if (JSON.stringify(cur).length > 160000) return send(res, 400, { fehler: 'Zu viele Angaben – bitte alte Einträge löschen.' });
  await store.set('rechner', cur);
  send(res, 200, Object.assign({ ok: true }, 'spiel' in out ? { spiel: cur.spiel || null } : {}));
});
