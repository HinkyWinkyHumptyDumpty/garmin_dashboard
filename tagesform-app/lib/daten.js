// Lädt alle Datensätze eines Nutzers aus seinem Speicherbereich – für /api/data und den Morgen-Push.
const { profilFuer } = require('./profil');
const { METHODEN } = require('./methoden');

/* Version 61: Korrekturen je Einheit (rechner.korrektur: { <id>: { d, band, km, sl, sh, gym, rpe } }) als Liste, und die
   Workouts aus dem Gym der App (rechner.gym.buch) mit den Feldern, die die Kraft-Belastung braucht. calcs.js prüft jeden Wert. */
function korrekturListe(k) {
  if (!k || typeof k !== 'object' || Array.isArray(k)) return [];
  return Object.entries(k).filter(([id, x]) => /^[\w:.-]{1,48}$/.test(id) && x && typeof x === 'object').slice(-300).map(([id, x]) => Object.assign({}, x, { id }));
}
function gymBuch(g) {
  const B = g && Array.isArray(g.buch) ? g.buch : [];
  return B.filter((e) => e && typeof e === 'object' && /^\d{4}-\d\d-\d\d$/.test(e.d || '')).slice(-40).map((e) => ({ d: e.d, t: e.t, at: e.at, dau: e.dau, min: e.min, r: e.r, c: e.c }));
}

async function laden(db) {
  const keys = ['data:garmin_tage', 'data:garmin_einheiten', 'data:garmin_gewicht', 'data:garmin_ernaehrung', 'data:garmin_hf_zonen', 'data:stand', 'data:fehler', 'profil', 'rechner', 'avatar', 'data:protokoll', 'data:garmin_geraete', 'data:garmin_vo2'];
  const [tage, einheiten, gewicht, ernaehrung, zonen, stand, fehler, profil, rechner, avatar, protokoll, geraete, vo2] = await db.mget(keys);
  const [checkins, css, fueling, analysen, wettkampf, tagebuch, tipps, wetter] = await Promise.all([db.hgetall('checkin'), db.hgetall('css'), db.hgetall('fueling'), db.hgetall('analyse'), db.hgetall('wettkampf'), db.hgetall('tagebuch'), db.hgetall('coach:tipps'), db.hgetall('wetter')]);
  const seit = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10);
  const datasets = {
    garmin_tage: tage || [], garmin_einheiten: einheiten || [], garmin_gewicht: gewicht || [], garmin_ernaehrung: ernaehrung || [], garmin_hf_zonen: zonen || [],
    garmin_geraete: Array.isArray(geraete) ? geraete : [], // Version 69: Gerätenamen für „Garmin [Gerät]“
    methoden: METHODEN, checkins: Object.values(checkins), css_tests: Object.values(css), fueling_log: Object.values(fueling),
    garmin_vo2: Array.isArray(vo2) ? vo2 : [], // Version 71: Garmins VO2max je Tag
    analysen: Object.values(analysen).filter((x) => !x.leer && x.sport !== 'schwimm' && x.date >= seit), analysen_schwimm: Object.values(analysen).filter((x) => !x.leer && x.sport === 'schwimm' && x.date >= seit), // Version 71: Schwimmen getrennt – die Rechnungen für Rad und Laufen bleiben, wie sie sind
    wettkaempfe: Object.values(wettkampf).sort((x, y) => (x.datum < y.datum ? -1 : 1)),
    tagebuch: Object.values(tagebuch).filter((x) => x && x.date).sort((x, y) => (x.date < y.date ? -1 : 1)), // „Heute notiert“: Wasser, Eiweiß, Koffein, eigener Stack
  };
  datasets.wetter = Object.entries(wetter || {}).filter(([id, x]) => /^\d{1,20}$/.test(id) && x && typeof x === 'object').map(([id, x]) => Object.assign({ id }, x)); // Version 65: Wetter je Einheit (die App fragt Open-Meteo, hier liegt das Ergebnis)
  datasets.coach_tipps = Object.values(tipps || {}).filter((t) => t && t.id).sort((x, y) => (String(x.at) < String(y.at) ? 1 : -1)).slice(0, 100); // Version 59: Tipps vom Coach, neueste zuerst
  datasets.athlet = [profilFuer(datasets, profil)];
  const plan = rechner && rechner.plan; // Version 16: eigene Einheiten aus dem Plan zählen in der Belastung mit (calcs.js prüft jeden Eintrag)
  datasets.eigene = plan && Array.isArray(plan.extra) ? plan.extra.filter((x) => x && typeof x === 'object').slice(-60) : [];
  datasets.korrekturen = korrekturListe(rechner && rechner.korrektur); // Version 61: Laufband, Zeit im Gym, Anstrengung – je Einheit
  datasets.gym_buch = gymBuch(rechner && rechner.gym); // Version 61: Workouts aus dem Gym der App (für die Kraft-Belastung)
  datasets.zyklus = rechner && rechner.zyklus && typeof rechner.zyklus === 'object' && rechner.zyklus.an === true ? [rechner.zyklus] : []; // Version 63: Zyklus-Tracking (calcs.js prüft jeden Wert)
  return { stand: stand || null, fehler: fehler && (!stand || fehler.at > stand.at) ? fehler : null, protokoll: Array.isArray(protokoll) ? protokoll.slice(0, 20) : [], rechner: rechner || {}, avatar: typeof avatar === 'string' ? avatar : null, datasets }; // Version 28: Abruf-Protokoll
}

/* ---------- Version 59: was ein Coach sieht ----------
   Nur die freigegebenen Bereiche; alles andere kommt als leere Liste (die App rechnet dann wie ohne Daten). Immer dabei:
   das Athletenprofil (Schwellen, Zonen, Ziele, Referenzgewicht für W/kg) – ohne es lässt sich nichts auswerten.
   Vom Rechner-Speicher nur Plan & Rennen (und Pause-Modus mit Erholung, Laborwerte und Stack mit Körper);
   Spielstand, Favoriten und Merkliste nie. Von den Tipps nur die eigenen. */
const BEREICH = { garmin_tage: 'erholung', checkins: 'erholung', garmin_einheiten: 'training', garmin_hf_zonen: 'training', garmin_geraete: 'training', css_tests: 'training', fueling_log: 'training', analysen: 'training', analysen_schwimm: 'training', garmin_vo2: 'training', eigene: 'training', korrekturen: 'training', gym_buch: 'training', wetter: 'training', wettkaempfe: 'plan', garmin_gewicht: 'koerper', garmin_ernaehrung: 'koerper', tagebuch: 'koerper', zyklus: 'koerper' }; // Version 63: Zyklus nur mit „Körper & Ernährung“
const R_BEREICH = { pause: 'erholung', sanft: 'erholung', korrektur: 'training', nachher: 'training', morgen: 'plan', darm: 'training', technik: 'training', ziele: 'plan', plan: 'plan', baukasten: 'plan', gym: 'plan', flow: 'plan', regeneration: 'plan', renntag: 'plan', liga: 'plan', felder: 'plan', material: 'plan', schweiss: 'plan', kalender: 'plan', sport: 'plan', dist: 'plan', ld: 'plan', md: 'plan', strecke: 'plan', labor: 'koerper', alltag: 'koerper', zyklus: 'koerper', ernaehrung: 'koerper' }; // Version 69: Makro-Ziele – Jahresgespräch, Gedächtnis, Checkliste, Stil und Geräte bleiben beim Athleten
const IMMER = new Set(['methoden', 'athlet']); // immer dabei: die Methodik (fest) und das Athletenprofil – ein neuer Datensatz ohne Bereich bleibt beim Athleten
const { SCHLUESSEL } = require('./distanzen');
function fuerCoach(d, rechte, coachUid) {
  const ds = {};
  Object.keys(d.datasets || {}).forEach((k) => { const b = BEREICH[k]; ds[k] = IMMER.has(k) || (b && rechte[b]) ? d.datasets[k] : []; }); // ohne Bereich: nur, was IMMER nennt
  ds.coach_tipps = (d.datasets.coach_tipps || []).filter((t) => t.von === coachUid);
  // Version 65: der Startpunkt einer Einheit bleibt beim Athleten – der Coach sieht Ort, Höhe und Wetter, aber keine Koordinaten
  if (Array.isArray(ds.garmin_einheiten)) ds.garmin_einheiten = ds.garmin_einheiten.map((e) => { if (!e || (e.lat == null && e.lon == null)) return e; const k = Object.assign({}, e); delete k.lat; delete k.lon; return k; });
  const r = {};
  Object.keys(d.rechner || {}).forEach((k) => { const b = R_BEREICH[k] || (SCHLUESSEL.has(k) ? 'plan' : null); if (b && rechte[b]) r[k] = d.rechner[k]; });
  return { stand: d.stand, fehler: null, protokoll: [], rechner: r, avatar: d.avatar, datasets: ds };
}
// Die Daten eines Athleten für seinen Coach – oder null ohne Zugriff
async function fuerCoachLaden(coachUid, athletUid) {
  const store = require('./store'), nutzer = require('./nutzer');
  const z = await nutzer.coachZugriff(coachUid, athletUid), a = z ? await nutzer.laden(athletUid) : null;
  if (!z || !a) return null;
  const d = fuerCoach(await laden(store.fuer(athletUid)), z.rechte, coachUid);
  return Object.assign(d, { athlet_uid: athletUid, athlet_name: await nutzer.nameVon(a), rechte: z.rechte, seit: z.seit || null });
}
// Die Athleten eines Coaches mit ihrer Lage auf einen Blick: Tune, Datenstand, Hinweise, Woche, nächstes Rennen, Tipps
async function coachListe(coach) {
  const store = require('./store'), { rechne } = require('./rechnen');
  const athl = (await store.fuer(coach.uid).hgetall('athleten')) || {}, out = [];
  const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
  for (const uid of Object.keys(athl)) {
    const D = await fuerCoachLaden(coach.uid, uid);
    if (!D) { await store.fuer(coach.uid).hdel('athleten', uid); continue; } // beendet oder gelöscht
    let R = {};
    try { R = rechne(D.datasets, ['heute', 'erkenntnisse', 'wochen']); } catch (e) { try { R = rechne(D.datasets, ['heute']); } catch (e2) { R = {}; } }
    const mo = new Date(Date.parse(heute) - ((new Date(heute).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    const h = (R.heute || [])[0] || null, T = D.datasets.garmin_tage || [], w = (R.wochen || []).find((x) => x.woche === mo) || null; // die laufende Woche
    const ton = {}; (R.erkenntnisse || []).forEach((x) => { ton[x.ton] = (ton[x.ton] || 0) + 1; });
    const rn = (D.datasets.wettkaempfe || []).filter((x) => x && x.datum >= heute).sort((x, y) => (x.datum < y.datum ? -1 : 1))[0] || null;
    const tipps = D.datasets.coach_tipps || [];
    out.push({
      uid, name: D.athlet_name, seit: D.seit, rechte: D.rechte, avatar: typeof D.avatar === 'string' && D.avatar.length <= 72000 ? D.avatar : null,
      stand: D.stand ? D.stand.at || null : null, nacht: T.length ? T[T.length - 1].date : null,
      tune: h ? { score: h.score, ampel: h.ampel, label: h.label, date: h.date, empfehlung: h.empfehlung } : null,
      hinweise: { kritisch: ton.kritisch || 0, achtung: ton.achtung || 0 },
      woche: D.rechte.training ? { woche: mo, h: w ? w.gesamt_h : 0, tss: w ? w.tss : 0 } : null,
      rennen: rn ? { name: String(rn.name || 'Rennen').slice(0, 60), datum: rn.datum } : null,
      tipps: { n: tipps.length, ungelesen: tipps.filter((t) => !t.gelesen).length, antworten: tipps.filter((t) => t.antwort && !t.antwort.gesehen).length },
    });
  }
  const ich = await store.fuer(coach.uid).get('profil'); // der eigene Name – so sehen ihn seine Athleten
  return { athleten: out.sort((x, y) => String(x.name).localeCompare(String(y.name), 'de')), name: ich && typeof ich.name === 'string' && ich.name ? ich.name : null };
}

/* ---------- Version 63: was ein Partner sieht ----------
   Ein kleiner Stand, auf dem Server gerechnet – nur aus den Bereichen, die die Person für diese Verbindung freigegeben hat.
   Rohdaten, Check-ins, Plan, Körperwerte und alles andere verlassen das Konto nicht.
   tune: Zahl, Zustand, Tag · erholung: Schlafdauer, HRV und Ruhepuls mit Einordnung zur eigenen Basis ·
   training: die Aktivitäten der letzten 7 Tage (Sportart, Name, Dauer, Strecke) · zyklus: Tag, Phase, erwartete Periode, Beschwerden heute. */
const SPORT_NAME = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen', kraft: 'Kraft', other: 'Training' };
function sportVon(t) { const s = String(t || '').toLowerCase(); return /swim/.test(s) ? 'swim' : /cycling|biking|bike|_ride|bmx/.test(s) ? 'bike' : /run/.test(s) ? 'run' : /strength|hiit/.test(s) ? 'kraft' : 'other'; }
const lageWort = (z) => (z == null ? null : z >= 0.5 ? 'gut' : z <= -0.5 ? 'schwach' : 'normal'); // gegen die eigene Basis, wie in der App
async function partnerStand(uid, teilt, heute) {
  const store = require('./store'), { rechne, zyklusModell } = require('./rechnen');
  const d = await laden(store.fuer(uid)), ds = d.datasets, out = { stand: d.stand ? d.stand.at || null : null };
  let h = null;
  if (teilt.tune || teilt.erholung) { try { h = (rechne(ds, ['heute']).heute || [])[0] || null; } catch (e) { h = null; } }
  if (teilt.tune) out.tune = h && h.score != null ? { score: h.score, ampel: h.ampel, label: h.label, date: h.date } : { score: null, ampel: null, label: null, date: h ? h.date : null };
  if (teilt.erholung) out.erholung = h ? { date: h.date, schlaf_hm: h.schlaf_hm || null, schlaf_pct: h.leistung_pct == null ? null : h.leistung_pct, hrv: h.hrv || null, hrv_lage: lageWort(h.z_hrv), rhr: h.rhr || null, rhr_lage: lageWort(h.z_rhr) } : null;
  if (teilt.training) {
    const ab = new Date(Date.parse(heute) - 6 * 864e5).toISOString().slice(0, 10);
    const E = (ds.garmin_einheiten || []).filter((e) => e && e.date >= ab && e.date <= heute && !e.parent_id && +e.dur_s >= 300).sort((x, y) => (String(x.start || x.date) < String(y.start || y.date) ? 1 : -1));
    out.training = { n: E.length, min: Math.round(E.reduce((a, e) => a + (+e.dur_s || 0), 0) / 60), liste: E.slice(0, 8).map((e) => { const sp = sportVon(e.type); return { id: String(e.id), date: e.date, sport: sp, name: String(e.name || SPORT_NAME[sp]).slice(0, 60), min: Math.round((+e.dur_s || 0) / 60), km: +e.dist_m >= 300 ? Math.round(+e.dist_m / 100) / 10 : null }; }) };
  }
  if (teilt.zyklus) {
    const Z = zyklusModell(), z = Z ? Z.sauber(d.rechner && d.rechner.zyklus) : null, l = z && z.an ? Z.lage(z, heute) : null, P = z && z.an ? Z.prognose(z) : null;
    const b = l ? Z.beschwerden(z, heute) : null;
    out.zyklus = l ? { tag: l.tag, phase: l.phase, bis: l.bis, von: P.von, bis_datum: P.bis, beschwerden: b.stark ? 'stark' : b.mittel ? 'spuerbar' : null } : null;
  }
  return out;
}
// Alles für die Seite „Partner“: wen ich sehe (mit Stand und meinen Reaktionen), was ich zeige, was bei mir angekommen ist
async function partnerUebersicht(n) {
  const nutzer = require('./nutzer');
  const L = await nutzer.partnerListe(n), heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()), namen = {};
  const partner = [];
  for (const p of L.partner) {
    namen[p.uid] = p.name;
    let stand = null; try { stand = await partnerStand(p.uid, p.zeigt, heute); } catch (e) { stand = null; }
    const meine = (await nutzer.reaktionenBei(p.uid, n.uid)).slice(0, 60).map((r) => ({ id: r.id, art: r.art, text: r.text || null, at: r.at, bezug: r.bezug }));
    partner.push({ uid: p.uid, name: p.name, seit: p.seit, teilt: p.teilt, zeigt: p.zeigt, stand, meine });
  }
  const bekommen = (await nutzer.reaktionenBei(n.uid)).filter((r) => namen[r.von]).slice(0, 60).map((r) => ({ id: r.id, von: r.von, von_name: namen[r.von], art: r.art, text: r.text || null, at: r.at, bezug: r.bezug, neu: !r.gesehen }));
  return { heute, partner, einladung: L.einladung, max: L.max, bekommen, neu: bekommen.filter((r) => r.neu).length };
}

module.exports = { laden, fuerCoach, fuerCoachLaden, coachListe, partnerStand, partnerUebersicht };
