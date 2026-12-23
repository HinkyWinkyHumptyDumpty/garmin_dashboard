/* Dreiklang · Berechnungen
   Jede Kennzahl ist eine sichtbare Berechnung auf deinen Garmin-Daten.
   Die Herleitung jeder Formel steht auf der Seite „Methodik“. */

/* Wettkampf-Katalog: Sportarten und Distanzen mit Abschnitten und Intensitätsbändern.
   band: Schwimmen = Anteil am CSS-Tempo (Becken), Rad = IF (NP / FTP), Laufen = Anteil am Tempo der Referenzschwelle (ref).
   taper/spitze in Tagen, aufbau in Wochen, erholung = Übergangstage nach dem Rennen. */
var TF_DISTANZEN = {
  tri: { name: 'Triathlon', items: {
    sprint: { name: 'Sprint', lang: 'Sprintdistanz', legs: [{ typ: 'swim', km: 0.75, band: [0.98, 1.03], neo: true }, { typ: 't1', s: 90 }, { typ: 'bike', km: 20, band: [0.92, 1.0] }, { typ: 't2', s: 60 }, { typ: 'run', km: 5, ref: 'vt2', band: [0.98, 1.03] }], taper: 7, spitze: 7, aufbau: 6, erholung: 5 },
    od: { name: 'Olympisch', lang: 'Olympische Distanz', legs: [{ typ: 'swim', km: 1.5, band: [0.96, 1.01], neo: true }, { typ: 't1', s: 120 }, { typ: 'bike', km: 40, band: [0.85, 0.92] }, { typ: 't2', s: 75 }, { typ: 'run', km: 10, ref: 'vt2', band: [0.95, 1.0] }], taper: 10, spitze: 10, aufbau: 6, erholung: 7 },
    md: { name: 'Mitteldistanz', lang: 'Mitteldistanz (70.3)', legs: [{ typ: 'swim', km: 1.9, band: [0.94, 1.0], neo: true }, { typ: 't1', s: 150 }, { typ: 'bike', km: 90, band: [0.75, 0.82] }, { typ: 't2', s: 90 }, { typ: 'run', km: 21.0975, ref: 'vt1', band: [0.98, 1.06] }], taper: 12, spitze: 14, aufbau: 8, erholung: 10 },
    ld: { name: 'Langdistanz', lang: 'Langdistanz (Ironman)', legs: [{ typ: 'swim', km: 3.8, band: [0.9, 0.97], neo: true }, { typ: 't1', s: 240 }, { typ: 'bike', km: 180, band: 'profil' }, { typ: 't2', s: 150 }, { typ: 'run', km: 42.195, ref: 'vt1', band: [0.9, 1.0] }], taper: 17, spitze: 14, aufbau: 8, erholung: 14 },
  } },
  lauf: { name: 'Laufen', items: {
    '5k': { name: '5 km', lang: '5-km-Lauf', legs: [{ typ: 'run', km: 5, ref: 'vt2', band: [1.04, 1.09] }], taper: 5, spitze: 7, aufbau: 6, erholung: 4 },
    '10k': { name: '10 km', lang: '10-km-Lauf', legs: [{ typ: 'run', km: 10, ref: 'vt2', band: [1.0, 1.04] }], taper: 7, spitze: 7, aufbau: 6, erholung: 5 },
    hm: { name: 'Halbmarathon', lang: 'Halbmarathon', legs: [{ typ: 'run', km: 21.0975, ref: 'vt2', band: [0.95, 0.99] }], taper: 10, spitze: 10, aufbau: 8, erholung: 7 },
    m: { name: 'Marathon', lang: 'Marathon', legs: [{ typ: 'run', km: 42.195, ref: 'vt2', band: [0.88, 0.93] }], taper: 17, spitze: 14, aufbau: 8, erholung: 14 },
  } },
  rad: { name: 'Rad', items: {
    ezf20: { name: 'EZF 20 km', lang: 'Einzelzeitfahren 20 km', legs: [{ typ: 'bike', km: 20, band: [1.0, 1.06] }], taper: 5, spitze: 7, aufbau: 6, erholung: 4 },
    ezf40: { name: 'EZF 40 km', lang: 'Einzelzeitfahren 40 km', legs: [{ typ: 'bike', km: 40, band: [0.95, 1.01] }], taper: 7, spitze: 7, aufbau: 6, erholung: 5 },
    r90: { name: '90 km', lang: 'Radrennen 90 km', legs: [{ typ: 'bike', km: 90, band: [0.85, 0.9] }], taper: 7, spitze: 10, aufbau: 8, erholung: 6 },
    r180: { name: '180 km', lang: 'Radmarathon 180 km', legs: [{ typ: 'bike', km: 180, band: [0.75, 0.82] }], taper: 10, spitze: 14, aufbau: 8, erholung: 8 },
  } },
  schwimmen: { name: 'Schwimmen', items: {
    s400: { name: '400 m', lang: '400 m Becken', legs: [{ typ: 'swim', km: 0.4, band: [1.02, 1.07], neo: false }], taper: 7, spitze: 7, aufbau: 6, erholung: 3 },
    s1500: { name: '1.500 m', lang: '1.500 m Becken', legs: [{ typ: 'swim', km: 1.5, band: [0.98, 1.02], neo: false }], taper: 7, spitze: 7, aufbau: 6, erholung: 4 },
    ow38: { name: '3,8 km Freiwasser', lang: '3,8 km Freiwasser', legs: [{ typ: 'swim', km: 3.8, band: [0.92, 0.97], neo: true }], taper: 7, spitze: 10, aufbau: 6, erholung: 5 },
    ow5: { name: '5 km Freiwasser', lang: '5 km Freiwasser', legs: [{ typ: 'swim', km: 5, band: [0.9, 0.95], neo: true }], taper: 7, spitze: 10, aufbau: 6, erholung: 5 },
  } },
  mehr: { name: 'Weitere', items: {
    du_s: { name: 'Duathlon Sprint', lang: 'Duathlon Sprint (5 · 20 · 2,5)', legs: [{ typ: 'run', km: 5, ref: 'vt2', band: [0.98, 1.03] }, { typ: 't1', s: 60 }, { typ: 'bike', km: 20, band: [0.9, 0.97] }, { typ: 't2', s: 50 }, { typ: 'run', km: 2.5, ref: 'vt2', band: [0.97, 1.02] }], taper: 7, spitze: 7, aufbau: 6, erholung: 5 },
    du_std: { name: 'Duathlon Standard', lang: 'Duathlon Standard (10 · 40 · 5)', legs: [{ typ: 'run', km: 10, ref: 'vt2', band: [0.95, 1.0] }, { typ: 't1', s: 75 }, { typ: 'bike', km: 40, band: [0.84, 0.9] }, { typ: 't2', s: 60 }, { typ: 'run', km: 5, ref: 'vt2', band: [0.94, 0.99] }], taper: 10, spitze: 10, aufbau: 6, erholung: 7 },
    aqua: { name: 'Aquathlon', lang: 'Aquathlon (1 · 5)', legs: [{ typ: 'swim', km: 1, band: [0.98, 1.03], neo: false }, { typ: 't1', s: 75 }, { typ: 'run', km: 5, ref: 'vt2', band: [1.0, 1.05] }], taper: 7, spitze: 7, aufbau: 6, erholung: 4 },
    swimrun: { name: 'Swim & Run', lang: 'Swim & Run (1,5 · 10)', legs: [{ typ: 'swim', km: 1.5, band: [0.95, 1.0], neo: true }, { typ: 't1', s: 90 }, { typ: 'run', km: 10, ref: 'vt2', band: [0.95, 1.0] }], taper: 7, spitze: 7, aufbau: 6, erholung: 5 },
  } },
};
// Fitness-Alter: Wirkung der Lebensstil-Faktoren in Lebensjahren (Stützpunkte, linear dazwischen) – auch für die Tipps auf der Seite
var TF_FA = {
  ruhepuls: [[40, -2.5], [65, 0], [95, 3]],
  intensitaet: [[0, 2], [75, 1], [150, -0.5], [300, -1.5], [600, -2]],
  schlaf: [[5, 2], [6, 1], [7, 0], [7.5, -0.5], [9, -0.5], [10, 0.5]],
  rhythmus: [[15, -0.5], [30, -0.3], [60, 0.3], [90, 1], [120, 1.5]],
  schritte: [[2000, 1.5], [5000, 0.8], [7500, 0], [10000, -0.5], [15000, -0.8]],
  fett_w: [[15, 0], [30, 0], [35, 1], [40, 2], [45, 3]],
  fett_m: [[6, 0], [20, 0], [25, 1], [30, 2], [35, 3]],
  bmi: [[17, 1], [18.5, 0], [25, 0], [30, 1.5], [35, 3]],
  hrv: [[-0.6, 1], [-0.3, 0.5], [0, 0], [0.3, -0.5], [0.6, -1]],
};
function tfKurve(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][1] + ((x - pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1])) / (pts[i][0] - pts[i - 1][0]); return pts[pts.length - 1][1]; }
if (typeof module === 'object' && module && module.exports) module.exports.TF_DISTANZEN = TF_DISTANZEN; // für die Tests auf dem Server
function tfDistanz(sport, id) { // Eintrag aus dem Katalog oder null
  const s = TF_DISTANZEN[sport];
  return s && s.items[id] ? Object.assign({ sport, id }, s.items[id]) : null;
}

/* Version 16: eigene Einheiten aus dem Trainingsplan (rechner.plan.extra). Abgehakt und ohne Aufzeichnung der Uhr zählen
   sie mit einer geschätzten TSS wie im Plan: Ausdauer und andere Sportarten IF² × 100 je Stunde (locker 0,65 · mittel 0,78 ·
   hart 0,88), Kraft 30/45/60 je Stunde, Pilates & Yoga 15 je Stunde. Hat die Uhr am selben Tag dieselbe Sportart
   aufgezeichnet (mindestens die halbe Dauer, höchstens 15 min nötig), zählt nur die Messung. */
/* Version 47: Sportart einer Garmin-Einheit → Gruppe der App. Bekannte Schlüssel stehen in der Tabelle; neue oder seltene
   (virtual_run, indoor_running, e_bike_fitness, cyclocross …) werden am Namen erkannt – so bleibt keine Lauf-, Rad- oder
   Schwimmeinheit als „Sonstiges“ liegen und der Trainingsplan hakt sie ab. */
var TF_GARMIN = { lap_swimming: 'swim', open_water_swimming: 'swim', cycling: 'bike', indoor_cycling: 'bike', virtual_ride: 'bike', road_biking: 'bike', gravel_cycling: 'bike', mountain_biking: 'bike', running: 'run', treadmill_running: 'run', trail_running: 'run', track_running: 'run', strength_training: 'kraft', hiit: 'kraft', transition_v2: 'wechsel' };
function tfGarminSport(t) {
  if (TF_GARMIN[t]) return TF_GARMIN[t];
  const s = String(t || '').toLowerCase();
  if (!s || /moto/.test(s)) return 'other';
  if (/swim/.test(s)) return 'swim';
  if (/cycling|biking|bike|_ride|bmx|cyclocross/.test(s)) return 'bike';
  if (/run/.test(s)) return 'run';
  if (/strength|hiit/.test(s)) return 'kraft';
  return 'other';
}
var TF_EIGEN = {
  IF: { locker: 0.65, mittel: 0.78, hart: 0.88 }, KRAFT: { locker: 30, mittel: 45, hart: 60 },
  KRAFT_RPE: 7.5, // Version 61: TSS je Stunde und Punkt Anstrengung (Session-RPE ÷ 8) – 4, 6 und 8 von 10 ergeben die 30, 45 und 60 von oben
  SPORT: { laufen: 'run', rad: 'bike', schwimmen: 'swim', kraft: 'kraft', mobil: 'other', andere: 'other' },
  UHR: { laufen: 'run', rad: 'bike', schwimmen: 'swim', kraft: 'kraft', andere: 'other' },
  // Version 47: was die Uhr außerdem als dieselbe Einheit aufzeichnet – Kraft als „Cardio“ oder „Fitnessgerät“, Pilates & Yoga als Yoga, Pilates, Mobility, Atemübung
  AUCH: { kraft: /^(indoor_cardio|cardio|cardio_training|fitness_equipment|functional_strength_training|crossfit)$/, mobil: /yoga|pilates|mobility|breathwork|stretch|flexib|barre/ },
  NAME: { laufen: 'Laufen', rad: 'Rad', schwimmen: 'Schwimmen', kraft: 'Kraft' },
};
function tfEigenBein(name) { // Anteil der Last auf Beinen und Stützapparat für andere Sportarten (grob) – wie im Plan
  const n = String(name || '').toLowerCase();
  return /fu(ß|ss)ball|tennis|padel|squash|basket|handball|volley|badminton|wander|berg|trail|ski|langlauf|seil|tanz/.test(n) ? 0.7 : /spazier|geh|walk/.test(n) ? 0.4 : /kletter|boulder|ruder|kajak|kanu|sup/.test(n) ? 0.2 : 0.5;
}
function tfEigeneZeilen(rows, eigene) {
  const E = TF_EIGEN, heute = new Date().toLocaleDateString('sv-SE');
  const L = (Array.isArray(eigene) ? eigene : []).filter((x) => x && x.f === 1 && /^\d{4}-\d\d-\d\d$/.test(x.d || '') && x.d <= heute && E.SPORT[x.sport] && E.IF[x.art] && +x.min >= 5 && +x.min <= 600);
  if (!L.length) return rows;
  const hm = (m) => Math.floor(m / 60) + ':' + String(Math.round(m) % 60).padStart(2, '0');
  const neu = L.filter((x) => {
    const g = E.UHR[x.sport], auch = E.AUCH[x.sport]; if (!g && !auch) return true;
    const m = rows.filter((b) => b.date === x.d && ((g && b.sport === g) || (auch && auch.test(String(b.type || ''))))).reduce((s, b) => s + (+b.min || 0), 0);
    return !(m >= Math.min(15, x.min * 0.5));
  }).map((x) => {
    const min = Math.round(+x.min), h = min / 60, iF = x.sport === 'kraft' || x.sport === 'mobil' ? null : E.IF[x.art];
    const tss = x.sport === 'kraft' ? h * E.KRAFT[x.art] : x.sport === 'mobil' ? h * 15 : h * iF * iF * 100;
    const name = typeof x.name === 'string' ? x.name.slice(0, 40) : '';
    const art = x.sport === 'mobil' ? (x.schwer === 'yoga' ? 'Yoga' : 'Pilates') : x.sport === 'andere' ? name || 'Sonstiges' : E.NAME[x.sport];
    const row = { id: 'eigen:' + x.id, date: x.d, datum: x.d.slice(8, 10) + '.' + x.d.slice(5, 7) + '.', sport: E.SPORT[x.sport], sportart: art, type: 'eigen', name, dauer: hm(min), min, km: null, km_txt: '–', tss: Math.round(tss), if: iF, if_txt: iF == null ? '–' : iF.toFixed(2).replace('.', ','), methode: 'geschätzt (eigene Einheit)', hf: null, np: null, ftp: null, eigen: true };
    if (x.sport === 'mobil') row.bein_anteil = 0;
    else if (x.sport === 'andere') row.bein_anteil = tfEigenBein(name);
    return row;
  });
  return neu.length ? rows.concat(neu).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) : rows;
}
dash.calc('eigene', { // Ersatz, falls der Datensatz fehlt – im Browser kommt er live aus dem Plan, auf dem Server aus lib/daten.js
  title: 'Eigene Einheiten',
  description: 'Selbst eingetragene Einheiten aus dem Trainingsplan.',
  inputs: [],
  fn: () => [],
});

/* ---------- Version 61: Korrekturen je Einheit und Gym-Protokoll ----------
   Laufband (aus „korrektur“ im Speicher der App, Datensatz „korrekturen“): Garmin-Typ treadmill_running/indoor_running
   oder von Hand markiert (band 1 – band 0 hebt den Garmin-Typ auf) → laufband: 1. Mit der Distanz vom Display (km) stimmen
   Kilometer und Tempo (band_km: 1); die Werte der Uhr bleiben in uhr_dist_m und uhr_speed. Ohne Distanz gilt das Tempo am
   Handgelenk als unsicher – Tempo-Vergleiche lassen den Lauf dann aus. sl und sh: Stufen (km/h) für locker und Hauptteil.
   shim.js (Browser) und lib/rechnen.js (Server) wenden das auf „garmin_einheiten“ an – jede Berechnung liest die korrigierten Zeilen. */
var TF_BAND_TYP = /^(treadmill_running|indoor_running)$/;
var TF_BAND_MAX = 25 / 3.6; // m/s – schneller läuft kein Laufband im Gym
function tfKorrMap(K) { const M = {}; (Array.isArray(K) ? K : []).forEach((k) => { if (k && k.id != null) M[String(k.id)] = k; }); return M; }
function tfKorrigiert(E, K) {
  if (!Array.isArray(E)) return E;
  const M = tfKorrMap(K);
  let neu = false;
  const L = E.map((e) => {
    if (!e || e.is_parent || tfGarminSport(e.type) !== 'run') return e;
    const k = M[String(e.id)], band = k && (k.band === 0 || k.band === 1) ? k.band === 1 : TF_BAND_TYP.test(e.type || '');
    if (!band) return e;
    const r = Object.assign({}, e, { laufband: 1 }); neu = true;
    const s = +e.moving_s || +e.dur_s, smax = Math.max(s || 0, +e.elapsed_s || 0); /* schneller als 25 km/h im Schnitt: vertippt, die Uhr bleibt */
    if (k && +k.km >= 0.2 && +k.km <= 80 && !(smax > 0 && (+k.km * 1000) / smax > TF_BAND_MAX)) {
      r.uhr_dist_m = e.dist_m; r.uhr_speed = e.speed; r.dist_m = Math.round(+k.km * 1000); r.band_km = 1;
      if (s > 0) { r.speed = +(r.dist_m / s).toFixed(3); r.gap_speed = r.speed; }
    }
    if (k && +k.sl >= 3 && +k.sl <= 30) r.band_sl = +k.sl;
    if (k && +k.sh >= 3 && +k.sh <= 30) r.band_sh = +k.sh;
    return r;
  });
  return neu ? L : E;
}
const tfTempoSicher = (e) => !(e && e.laufband && !e.band_km); // Laufband ohne Distanz vom Display: Tempo nur geschätzt
/* Gym der App (Datensatz „gym_buch“ aus dem Speicher des Gyms): je Workout Tag, Titel, Ende (at), Minuten vom ersten bis zum
   letzten Satz (dau, sonst die geplanten), dazu Cardio danach und die Anstrengung (r, 1–10). */
function tfGymSitzungen(buch) {
  return (Array.isArray(buch) ? buch : []).map((g, k) => {
    if (!g || !/^\d{4}-\d\d-\d\d$/.test(g.d || '')) return null;
    const cardio = Array.isArray(g.c) && +g.c[1] > 0 && +g.c[1] <= 120 ? +g.c[1] : 0;
    const basis = +g.dau >= 5 ? +g.dau : +g.min >= 5 ? +g.min : 0; if (!basis) return null;
    const at = /^\d\d:\d\d$/.test(g.at || '') ? g.at : null;
    return { d: g.d, t: typeof g.t === 'string' ? g.t.slice(0, 40) : '', at, min: Math.min(300, Math.round(basis + cardio)), gemessen: +g.dau >= 5, r: +g.r >= 1 && +g.r <= 10 ? Math.round(+g.r) : null, k, id: 'eigen:gym:' + g.d + ':' + (at ? at.replace(':', '') : 'n' + k) };
  }).filter(Boolean);
}
// Je Tag: Krafteinheit der Uhr ↔ Gym-Workout mit dem nächsten Ende (höchstens 2 h daneben; je eins am Tag gehört immer zusammen)
function tfKraftPaare(U, GB) {
  const P = new Map(), frei = new Set(GB.map((g) => g.k)), tage = {};
  U.forEach((e) => { (tage[e.date] = tage[e.date] || []).push(e); });
  const ende = (e) => { const t = /T(\d\d):(\d\d)/.exec(e.start || ''); return t ? +t[1] * 60 + +t[2] + Math.round(Math.max(+e.dur_s || 0, +e.elapsed_s || 0) / 60) : null; };
  const um = (g) => (g.at ? +g.at.slice(0, 2) * 60 + +g.at.slice(3, 5) : null);
  Object.keys(tage).forEach((d) => {
    const L = tage[d], G = GB.filter((g) => g.d === d); if (!G.length) return;
    if (L.length === 1 && G.length === 1) { P.set(String(L[0].id), G[0]); frei.delete(G[0].k); return; }
    const kand = [];
    L.forEach((e) => G.forEach((g) => { const x = ende(e), y = um(g); if (x != null && y != null && Math.abs(x - y) <= 120) kand.push([Math.abs(x - y), e, g]); }));
    kand.sort((x, y) => x[0] - y[0]).forEach(([, e, g]) => { if (P.has(String(e.id)) || !frei.has(g.k)) return; P.set(String(e.id), g); frei.delete(g.k); });
  });
  return { P, frei };
}
dash.calc('gym_buch', { // Ersatz, falls der Datensatz fehlt – im Browser kommt er live aus dem Gym, auf dem Server aus lib/daten.js
  title: 'Gym-Protokoll', description: 'Workouts aus dem Gym der App.', inputs: [], fn: () => [],
});
dash.calc('korrekturen', { // Ersatz, falls der Datensatz fehlt – im Browser live aus dem Speicher der App, auf dem Server aus lib/daten.js
  title: 'Korrekturen je Einheit', description: 'Laufband, Zeit im Gym und Anstrengung – von Hand je Einheit.', inputs: [], fn: () => [],
});

dash.calc('belastung', {
  title: 'Belastung je Einheit (TSS)',
  description: 'TSS je Einheit: Leistung beim Rad, Tempo zur CSS beim Schwimmen, sonst Herzfrequenz nach Banister-TRIMP (hrTSS) – jeweils mit den Schwellen, die am Tag der Einheit galten. Kraft: die ganze Zeit im Gym mit Pausen × Anstrengung (Session-RPE ÷ 8), mindestens der Wert aus dem Puls. Eigene Einheiten aus dem Plan und Workouts aus dem Gym der App zählen mit einer Schätzung aus Dauer und Intensität, wenn die Uhr sie nicht aufgezeichnet hat.',
  inputs: ['garmin_einheiten', 'athlet', 'garmin_hf_zonen', 'garmin_tage', 'eigene', 'gym_buch', 'korrekturen'],
  fn: (garmin_einheiten, athlet, garmin_hf_zonen, garmin_tage, eigene, gym_buch, korrekturen) => {
    const a0 = athlet[0];
    // Version 13: Schwellen mit Gültigkeitsdatum – jede Einheit rechnet mit den Werten, die an ihrem Tag galten.
    // Der letzte Eintrag im Verlauf und alles danach nutzt die aktuellen Profilwerte.
    const SV = (Array.isArray(a0.schwellen) ? a0.schwellen : []).filter((x) => x && x.ab && x.w).slice().sort((x, y) => (x.ab < y.ab ? -1 : 1));
    const schwelleAm = (d) => { let k = -1; for (let i = 0; i < SV.length; i++) if (SV[i].ab <= d) k = i; return k < 0 || k === SV.length - 1 ? a0 : Object.assign({}, a0, SV[k].w); };
    const rhr = garmin_tage.map((d) => +d.rhr).filter((v) => v > 0).slice(-90).sort((x, y) => x - y);
    const rest = rhr.length ? rhr[rhr.length >> 1] : 60; // Ruhepuls: Median der letzten 90 Werte
    let a = a0;
    const trimp = (hr, min) => { const x = Math.min(1, Math.max(0, (hr - rest) / (a.hf_max - rest))); return min * x * 0.64 * Math.exp(1.92 * x); };
    const floors = {};
    garmin_hf_zonen.forEach((z) => { floors[z.sport] = [z.z1, z.z2, z.z3, z.z4, z.z5, z.hf_max].map(Number); });
    const mids = (k) => { const f = floors[k] || floors.DEFAULT; return f ? [0, 1, 2, 3, 4].map((i) => (f[i] + f[i + 1]) / 2) : null; }; // ohne Garmin-Pulszonen: Ø-Puls
    const hm = (s) => { const m = Math.round(s / 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    /* Version 61: Kraft – für die Belastung zählt die ganze Zeit im Gym mit den Pausen. In „Bewegung“ (moving) zählt die Uhr
       bei Kraft nur die Sätze; Gesamtzeit (dur) und verstrichene Zeit (elapsed, falls pausiert) sind länger. Länger noch, wenn
       das Gym der App das Workout protokolliert hat (erster bis letzter Satz, dazu Cardio) – und von Hand eingetragen gilt vor
       allem. TSS = Stunden × 7,5 × Anstrengung (Session-RPE nach Foster ÷ 8; ohne Angabe 6 von 10), mindestens der Wert aus dem Puls. */
    const KM = tfKorrMap(korrekturen), GB = tfGymSitzungen(gym_buch), kraftTss = (h, r) => h * TF_EIGEN.KRAFT_RPE * (r || 6);
    const E = garmin_einheiten.filter((e) => !e.is_parent && e.type !== 'incident_detected' && +e.dur_s > 0);
    const PAAR = tfKraftPaare(E.filter((e) => tfGarminSport(e.type) === 'kraft' || TF_EIGEN.AUCH.kraft.test(String(e.type || ''))), GB); // als Cardio oder Fitnessgerät aufgezeichnet: nimmt das Gym-Workout auch auf (zählt nicht doppelt)
    const kraftWerte = (id, s0, g) => { // → { s (Sekunden im Gym), quelle, rpe }
      const k = KM[String(id)] || {}; let s = s0, quelle = 'uhr';
      if (g && g.min * 60 > s) { s = g.min * 60; quelle = 'gym'; }
      if (+k.gym >= 5 && +k.gym <= 300) { s = Math.round(+k.gym) * 60; quelle = 'eingetragen'; }
      const rpe = +k.rpe >= 1 && +k.rpe <= 10 ? Math.round(+k.rpe) : g && g.r ? g.r : null;
      return { s: Math.min(5 * 3600, s), quelle, rpe, rpeQ: +k.rpe >= 1 && +k.rpe <= 10 ? 'eingetragen' : g && g.r ? 'gym' : null };
    };
    const rows = E.map((e) => {
      a = schwelleAm(e.date);
      const sport = tfGarminSport(e.type), kraft = sport === 'kraft', bew = +e.moving_s || +e.dur_s;
      const KW = kraft ? kraftWerte(e.id, Math.max(+e.dur_s || 0, +e.elapsed_s > 0 && +e.elapsed_s <= 5 * 3600 ? +e.elapsed_s : 0, bew), PAAR.P.get(String(e.id))) : null;
      const sec = kraft ? KW.s : bew, h = sec / 3600, hs = kraft ? +e.dur_s || bew : sec; // Puls: über die Zeit, in der die Uhr lief
      const v = +e.dist_m / sec, vCss = 100 / a.css_s_100m;
      const zt = [e.z1_s, e.z2_s, e.z3_s, e.z4_s, e.z5_s].map((t) => +t || 0), zSum = zt.reduce((s, t) => s + t, 0);
      let tss = 0, iF = null, methode = 'ohne Messwerte';
      if (sport === 'bike' && +e.np_w > 0) { iF = e.np_w / a.ftp_ref_w; tss = h * iF * iF * 100; methode = 'Leistung'; }
      else if (sport === 'swim' && v > 0 && v < vCss * 1.15) { iF = v / vCss; tss = h * iF ** 3 * 100; methode = 'Tempo/CSS'; }
      else if (+e.avg_hr > 0) {
        const key = { bike: 'CYCLING', run: 'RUNNING', swim: 'SWIMMING' }[sport] || 'DEFAULT';
        const lthr = sport === 'run' ? a.lthr_lauf : a.lthr_rad, m = mids(key), byZone = !!m && zSum > 0.5 * hs;
        const t = byZone ? zt.reduce((s, z, i) => s + trimp(m[i], z / 60), 0) : trimp(+e.avg_hr, hs / 60);
        tss = (t / trimp(lthr, 60)) * 100; iF = Math.sqrt(tss / 100 / (hs / 3600)); methode = byZone ? 'HF-Zonen' : 'Ø-HF';
      }
      if (kraft) { const tk = kraftTss(h, KW.rpe); if (tk >= tss) { tss = tk; iF = Math.sqrt(tss / 100 / h); methode = 'Gym-Zeit × Anstrengung'; } }
      const km = +e.dist_m > 0 ? +(e.dist_m / 1000).toFixed(1) : null;
      const row = { id: e.id, date: e.date, datum: e.date.slice(8, 10) + '.' + e.date.slice(5, 7) + '.', sport, sportart: { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen', kraft: 'Kraft', wechsel: 'Wechsel' }[sport] || 'Sonstiges', type: e.type, name: e.name || '', dauer: hm(sec), min: Math.round(sec / 60), km, km_txt: km == null ? '–' : km.toFixed(1).replace('.', ','), tss: Math.round(tss), if: iF == null ? null : +iF.toFixed(2), if_txt: iF == null ? '–' : iF.toFixed(2).replace('.', ','), methode, hf: +e.avg_hr || null, np: +e.np_w || null, ftp: sport === 'bike' ? a.ftp_ref_w : null };
      if (kraft) Object.assign(row, { gym_quelle: KW.quelle, rpe: KW.rpe, rpe_quelle: KW.rpeQ, aktiv_min: bew < sec - 120 ? Math.round(bew / 60) : null });
      if (e.laufband) Object.assign(row, { laufband: 1, band_km: e.band_km ? 1 : 0 });
      return row;
    });
    const mitEigen = tfEigeneZeilen(rows, eigene);
    // Workouts aus dem Gym der App ohne Aufzeichnung der Uhr – außer, an dem Tag steht schon eine eigene Krafteinheit
    const eigenKraft = new Set(mitEigen.filter((b) => b.sport === 'kraft' && String(b.id).indexOf('eigen:') === 0).map((b) => b.date));
    const heute = new Date().toLocaleDateString('sv-SE');
    const gym = GB.filter((g) => PAAR.frei.has(g.k) && !eigenKraft.has(g.d) && g.d <= heute).map((g) => {
      const KW = kraftWerte(g.id, g.min * 60, null), rpe = KW.rpe || g.r, s = KW.s, h = s / 3600, tss = kraftTss(h, rpe), iF = Math.sqrt(tss / 100 / h);
      return { id: g.id, date: g.d, datum: g.d.slice(8, 10) + '.' + g.d.slice(5, 7) + '.', sport: 'kraft', sportart: 'Kraft', type: 'gym', name: g.t, dauer: hm(s), min: Math.round(s / 60), km: null, km_txt: '–', tss: Math.round(tss), if: +iF.toFixed(2), if_txt: iF.toFixed(2).replace('.', ','), methode: 'Gym-Zeit × Anstrengung', hf: null, np: null, ftp: null, gym_quelle: KW.quelle === 'eingetragen' ? 'eingetragen' : 'gym', rpe, rpe_quelle: KW.rpeQ || (g.r ? 'gym' : null), aktiv_min: null };
    });
    return gym.length ? mitEigen.concat(gym).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0)) : mitEigen;
  },
});

dash.calc('pmc', {
  title: 'Fitness, Ermüdung, Form',
  description: 'Banister-Modell: Fitness = 42-Tage-, Ermüdung = 7-Tage-Mittel der Tagesbelastung (exponentiell); Form = Fitness − Ermüdung des Vortags; ACWR = 7 : 28 Tage.',
  inputs: ['belastung', 'garmin_tage'],
  fn: (belastung, garmin_tage) => {
    const day = {};
    belastung.forEach((b) => { day[b.date] = (day[b.date] || 0) + (+b.tss || 0); });
    const all = garmin_tage.map((d) => d.date).concat(belastung.map((b) => b.date)).filter(Boolean).sort();
    const dates = [];
    for (let t = Date.parse(all[0]); t <= Date.parse(all[all.length - 1]); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));
    const seed = dates.slice(0, 42).reduce((s, d) => s + (day[d] || 0), 0) / Math.min(42, dates.length); // Startwert
    const kC = 1 - Math.exp(-1 / 42), kA = 1 - Math.exp(-1 / 7), l7 = 2 / 8, l28 = 2 / 29;
    let ctl = seed, atl = seed, e7 = seed, e28 = seed;
    const out = [];
    dates.forEach((d, i) => {
      const tss = day[d] || 0, tsb = ctl - atl;
      ctl += kC * (tss - ctl); atl += kA * (tss - atl); e7 += l7 * (tss - e7); e28 += l28 * (tss - e28);
      out.push({ date: d, tss: Math.round(tss), ctl: +ctl.toFixed(1), atl: +atl.toFixed(1), tsb: +tsb.toFixed(1), acwr: e28 >= 10 ? +(e7 / e28).toFixed(2) : null, rampe: i >= 7 ? +(ctl - out[i - 7].ctl).toFixed(1) : null });
    });
    return out;
  },
});

dash.calc('befinden', {
  title: 'Befinden je Tag',
  description: 'Morgen-Check-in mit fünf Fragen (1–5) nach McLean et al. 2010; Summe gegen deine Norm der letzten 28 Einträge, dazu Schmerz und Krankheitsgefühl.',
  inputs: ['checkins'],
  fn: (checkins) => {
    const ITEMS = ['schlaf', 'energie', 'muskeln', 'stress', 'stimmung'];
    const ORT = { schienbein: 'Schienbein', knie: 'Knie', achilles: 'Achillessehne', fuss: 'Fuß', huefte: 'Hüfte', ruecken: 'Rücken', schulter: 'Schulter', sonstiges: 'anderswo' };
    const LAUF = ['schienbein', 'knie', 'achilles', 'fuss', 'huefte'];
    const sumOf = (c) => ITEMS.reduce((s, k) => s + +c[k], 0);
    const R = checkins.filter((c) => c && c.date && ITEMS.every((k) => +c[k] >= 1 && +c[k] <= 5)).sort((x, y) => (x.date < y.date ? -1 : 1));
    const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const sd = (v) => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    return R.map((c, i) => {
      const sum = sumOf(c), prev = R.slice(Math.max(0, i - 28), i).map(sumOf), base = prev.length >= 7;
      const m = base ? mean(prev) : 17, s = base ? Math.max(sd(prev), 1.5) : 3.5; // ohne Basis: 17 von 25 = neutral
      const z = Math.max(-3, Math.min(3, (sum - m) / s));
      const schmerz = Math.max(0, Math.min(10, Math.round(+c.schmerz || 0))), ort = ORT[c.schmerz_ort] ? c.schmerz_ort : null;
      const w7 = R.slice(Math.max(0, i - 6), i + 1).filter((x) => Date.parse(c.date) - Date.parse(x.date) < 7 * 864e5).map(sumOf);
      return {
        date: c.date, datum: c.date.slice(8, 10) + '.' + c.date.slice(5, 7) + '.', summe: sum, pct: Math.round((100 * (sum - 5)) / 20), z: +z.toFixed(2), basis: base ? +m.toFixed(1) : null, streuung: base ? +s.toFixed(2) : null, basis_n: prev.length, schnitt7: +mean(w7).toFixed(1),
        schlaf: +c.schlaf, energie: +c.energie, muskeln: +c.muskeln, stress: +c.stress, stimmung: +c.stimmung, schmerz, schmerz_ort: ort, ort_txt: ort ? ORT[ort] : '', krank: !!c.krank, notiz: c.notiz || '',
        lauf_stopp: schmerz >= 3 && LAUF.includes(ort), pause: schmerz >= 5,
        puls: +c.puls >= 30 ? +c.puls : null, schlaf_h: +c.schlaf_h >= 2 ? +c.schlaf_h : null, // ohne Uhr: von Hand eingetragen
      };
    });
  },
});

dash.calc('gefuehl', {
  title: 'Tune nach Gefühl',
  description: 'Ohne Uhr: dein Befinden aus dem Check-in gegen dein eigenes Normal (Gewicht 0,6), dazu Ruhepuls gegen deine Einträge der letzten Wochen und Schlafdauer gegen deinen Bedarf (je 0,2), wenn du sie einträgst. Score 1–99 mit denselben Grenzen bei Krankheitsgefühl, starkem Schmerz und sehr kurzem Schlaf wie Tune mit Uhr.',
  inputs: ['befinden', 'athlet'],
  fn: (befinden, athlet) => {
    const a = athlet[0], need = (a.schlafbedarf_min || 480) / 60;
    const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const sd = (v) => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const Phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
    const cl = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    return befinden.map((b, i) => {
      const vor = befinden.slice(Math.max(0, i - 30), i).filter((x) => Date.parse(b.date) - Date.parse(x.date) <= 60 * 864e5).map((x) => x.puls).filter((v) => v > 0);
      let zP = null, pulsBasis = null;
      if (b.puls && vor.length >= 5) { pulsBasis = mean(vor); zP = cl((pulsBasis - b.puls) / Math.max(sd(vor), 2), -3, 3); } // niedriger Puls = positiv
      const perf = b.schlaf_h ? b.schlaf_h / need : null, zS = perf == null ? null : cl((perf - 0.85) / 0.15, -3, 2);
      const parts = [[b.z, 0.6, 'Befinden'], [zP, 0.2, 'Ruhepuls'], [zS, 0.2, 'Schlaf']].filter((p) => p[0] != null);
      const W = parts.reduce((s, p) => s + p[1], 0), z = parts.reduce((s, p) => s + p[0] * p[1], 0) / W, spread = Math.sqrt(parts.reduce((s, p) => s + (p[1] / W) ** 2, 0));
      let score = cl(Math.round(100 * Phi(z / spread)), 1, 99), grund = '';
      const cap = b.krank || b.schmerz >= 7 ? 33 : perf == null ? 100 : perf < 0.5 ? 33 : perf < 0.65 ? 66 : 100;
      const schwach = parts.reduce((m, p) => (p[0] < m[0] ? p : m));
      if (score > cap) { score = cap; grund = b.krank ? 'Krankheitsgefühl' : b.schmerz >= 7 ? 'Schmerz' : 'Schlaf'; } else if (schwach[0] < -0.5) grund = schwach[2];
      const ampel = score >= 67 ? 'gruen' : score >= 34 ? 'gelb' : 'rot';
      return {
        date: b.date, datum: b.datum, score, ampel, label: { gruen: 'Bereit', gelb: 'Moderat', rot: 'Erholen' }[ampel], grund: grund ? 'Begrenzt durch ' + grund : '',
        summe: b.summe, basis: b.basis, basis_n: b.basis_n, z_befinden: b.z, puls: b.puls, puls_basis: pulsBasis == null ? null : +pulsBasis.toFixed(1), z_puls: zP == null ? null : +zP.toFixed(2),
        schlaf_h: b.schlaf_h, schlaf_pct: perf == null ? null : Math.round(100 * perf), z_schlaf: zS == null ? null : +zS.toFixed(2), krank: b.krank, schmerz: b.schmerz,
      };
    });
  },
});

/* Version 29: Tune als reine Funktion – dieselbe Rechnung für den Wert, seine exakte Zerlegung in Punkte, den Vergleich
   mit gestern und den Spielraum durch fehlende Werte. Eingang je Nacht (Zeile tune_in): h = HRV (0,7 × Nacht + 0,3 ×
   7-Tage-Schnitt), r = Ruhepuls, s = Schlaf, b = Befinden – jeweils in Streuungen gegen dein Normal, null = fehlt –,
   cap = absolute Grenze (33 bei Krankheitsgefühl, starkem Schmerz, auffälliger Atmung oder < 50 % Schlaf; 66 bei < 65 %).
   Weil Tune keine Summe ist (Normalverteilungskurve und Grenzen), teilt die Zerlegung die Punkte nach Shapley auf: jeder
   Wert wird in allen Reihenfolgen dazugenommen und sein Zuwachs gemittelt – die Beiträge ergeben genau den Tune
   (Shapley 1953; Lundberg & Lee, NeurIPS 2017). */
const TF_TUNE = (() => {
  const W = { h: 0.4, r: 0.2, s: 0.2, b: 0.2 }, K = ['h', 'r', 's', 'b'];
  const phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const da = (x) => x != null && isFinite(x);
  function roh(z, minTeile = 2) { // Wert ohne Grenzen, nicht gerundet – null ohne HRV oder mit weniger als zwei Werten
    const k = K.filter((x) => da(z[x]));
    if (!da(z.h) || k.length < minTeile) return null;
    const S = k.reduce((a, x) => a + W[x], 0), m = k.reduce((a, x) => a + W[x] * z[x], 0) / S, sp = Math.sqrt(k.reduce((a, x) => a + (W[x] / S) ** 2, 0));
    return 100 * phi(m / sp);
  }
  const deckel = (t) => (t && da(t.cap) ? t.cap : 100);
  const grenzen = (x, cap) => Math.min(cap, Math.min(99, Math.max(1, x)));
  function wert(t) { const x = roh(t || {}); return x == null ? null : Math.min(deckel(t), Math.min(99, Math.max(1, Math.round(x)))); } // wie seit Version 1: runden, dann deckeln
  function shapley(spieler, v) { // exakt, für bis zu 6 Spieler
    const n = spieler.length, fak = [1, 1, 2, 6, 24, 120, 720], memo = new Map();
    const bits = (m) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
    const w = (m) => { if (!memo.has(m)) memo.set(m, v(spieler.filter((_, i) => m & (1 << i)))); return memo.get(m); };
    return spieler.map((_, i) => { let a = 0; for (let m = 0; m < 1 << n; m++) { if (m & (1 << i)) continue; const k = bits(m); a += ((fak[k] * fak[n - k - 1]) / fak[n]) * (w(m | (1 << i)) - w(m)); } return a; });
  }
  function ganz(werte, ziel) { // auf ganze Punkte runden, sodass die Summe genau stimmt (größte Reste)
    const f = werte.map(Math.floor); let rest = ziel - f.reduce((a, x) => a + x, 0);
    const ord = werte.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
    for (let j = 0; rest > 0 && ord.length; j = (j + 1) % ord.length, rest--) f[ord[j][1]]++;
    for (let j = ord.length - 1; rest < 0 && ord.length; j = (j - 1 + ord.length) % ord.length, rest++) f[ord[j][1]]--;
    return f;
  }
  // Tune = 50 (dein normaler Tag) + Beiträge der Werte + Grenze – alles in Tune-Punkten, die Summe geht genau auf
  function zerlege(t) {
    const w = wert(t); if (w == null) return null;
    const k = K.filter((x) => da(t[x])), S = k.reduce((a, x) => a + W[x], 0), sp = Math.sqrt(k.reduce((a, x) => a + (W[x] / S) ** 2, 0));
    const v = (T) => 100 * phi(T.reduce((a, x) => a + W[x] * t[x], 0) / S / sp);
    const ph = shapley(k, v), r = v(k), d = grenzen(r, deckel(t)) - r, g = ganz(ph.concat([d]), w - 50);
    return { wert: w, roh: r, teile: k.map((x, i) => ({ k: x, p: g[i], genau: ph[i], gewicht: W[x] / S })), deckel: { p: g[k.length], genau: d, cap: deckel(t), grund: t.grund || null, greift: Math.round(r) > deckel(t) } };
  }
  // Veränderung von Tag a zu Tag b, exakt aufgeteilt – auch ein fehlender Wert und eine geänderte Grenze bekommen ihren Anteil
  function vergleiche(a, b) {
    const wa = wert(a), wb = wert(b); if (wa == null || wb == null) return null;
    const sp = K.filter((x) => (da(a[x]) || da(b[x])) && a[x] !== b[x]);
    if (deckel(a) !== deckel(b)) sp.push('cap');
    const f = (T) => { const z = {}; K.forEach((x) => { z[x] = T.includes(x) ? b[x] : a[x]; }); const x = roh(z, 1); return grenzen(x == null ? 50 : x, T.includes('cap') ? deckel(b) : deckel(a)); };
    const ph = sp.length ? shapley(sp, f) : [], g = ganz(ph, wb - wa);
    return { von: wa, nach: wb, d: wb - wa, teile: sp.map((x, i) => ({ k: x, p: g[i], genau: ph[i], fehlt: x !== 'cap' && !da(b[x]) && da(a[x]), neu: x !== 'cap' && da(b[x]) && !da(a[x]) })) };
  }
  // Was fehlende Werte noch ändern könnten: jeder fehlende Wert einmal eine übliche Streuung darunter und darüber
  function spielraum(t, breite = 1) {
    const w = wert(t); if (w == null) return null;
    const fehlt = ['r', 's', 'b'].filter((x) => !da(t[x])), hp = !!t.hp; let lo = w, hi = w; // Version 58: hp – die HRV der Nacht fehlt, der 7-Tage-Schnitt steht dafür
    const n = fehlt.length + (hp ? 1 : 0);
    for (let m = 0; m < 1 << n; m++) { const z = Object.assign({}, t); fehlt.forEach((x, i) => { z[x] = m & (1 << i) ? breite : -breite; }); if (hp) z.h = t.h + (m & (1 << fehlt.length) ? 0.7 : -0.7) * breite; const v = wert(z); if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    return { wert: w, lo, hi, fehlt: hp ? fehlt.concat(['h']) : fehlt };
  }
  return { W, phi, roh, wert, zerlege, vergleiche, spielraum, shapley, ganz };
})();
if (typeof window === 'object' && window) window.tfTune = TF_TUNE;
if (typeof module === 'object' && module && module.exports) module.exports.TF_TUNE = TF_TUNE;

/* =====================================================================
   Version 63 · Zyklus – eine Rechnung für Browser und Server
   Grundlage ist, was du einträgst: der erste Tag jeder Periode, Blutung und Beschwerden je Tag. Die Phasen sind
   Schätzungen aus dem Kalender: Den Eisprung legt ein Kalender nicht fest – die zweite Zyklushälfte dauert im Mittel
   12 bis 14 Tage, streut aber von 7 bis 17 (Bull et al., npj Digit Med 2019). Deshalb zählt die Rechnung rückwärts von
   der nächsten Periode (LUT Tage) und spricht von „erster“ und „zweiter Zyklushälfte“.
   Für Tune zählt deine eigene Kurve: Bei vielen liegt der Ruhepuls in der zweiten Hälfte höher und die HRV tiefer
   (Sims et al., BMJ Open Sport Exerc Med 2021; Shilaih et al., Sci Rep 2017). Wie viel das bei dir ist, misst die
   Rechnung an deinen Nächten aus mindestens zwei Zyklen – nie an Durchschnittswerten anderer.
   ===================================================================== */
const TF_ZYKLUS = (() => {
  const DAY = 864e5, D = /^\d{4}-\d\d-\d\d$/, LUT = 14, L_MIN = 15, L_MAX = 60, NORM = [24, 38];
  const SYM = ['krampf', 'ruecken', 'kopf', 'muede', 'stimmung', 'brust', 'bauch'];
  const t = (d) => Math.round(Date.parse(d) / DAY), iso = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  const mean = (v) => v.reduce((a, x) => a + x, 0) / v.length;
  const med = (v) => { const a = v.slice().sort((x, y) => x - y), m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : null; };
  const stufe = (x) => (x === 1 || x === 2 || x === 3 ? x : 0);
  // Erste Tage der Periode: eingetragen oder aus der Blutung erkannt (erster Blutungstag nach mindestens 10 Tagen ohne).
  // Was näher als 10 Tage beieinanderliegt, ist eine Periode – der frühere Tag gilt.
  function startsAus(fest, bl) {
    const tage = Object.keys(bl || {}).sort(), erk = [];
    tage.forEach((d, i) => { if (i === 0 || t(d) - t(tage[i - 1]) >= 10) erk.push(d); });
    const out = [];
    Array.from(new Set((fest || []).concat(erk))).sort().forEach((d) => { if (!out.length || t(d) - t(out[out.length - 1]) >= 10) out.push(d); });
    return out.slice(-40);
  }
  // Eingabe prüfen → { an, modus, starts, bl, zw, sym, laenge, tune, plan } oder null
  // zw: Schmier- oder Zwischenblutung – zählt nie als Beginn einer Periode (sonst würde ein einzelner Tag einen Zyklus teilen)
  function sauber(z) {
    if (!z || typeof z !== 'object' || Array.isArray(z)) return null;
    if (z._sauber) return z;
    const bl = {}, sym = {}, zw = {};
    if (z.bl && typeof z.bl === 'object') Object.keys(z.bl).filter((d) => D.test(d) && stufe(z.bl[d])).sort().slice(-220).forEach((d) => { bl[d] = stufe(z.bl[d]); });
    if (z.zw && typeof z.zw === 'object') Object.keys(z.zw).filter((d) => D.test(d) && z.zw[d] && !bl[d]).sort().slice(-220).forEach((d) => { zw[d] = 1; });
    if (z.sym && typeof z.sym === 'object') Object.keys(z.sym).filter((d) => D.test(d) && z.sym[d] && typeof z.sym[d] === 'object').sort().slice(-220).forEach((d) => { const o = {}; SYM.forEach((k) => { if (stufe(z.sym[d][k])) o[k] = stufe(z.sym[d][k]); }); if (Object.keys(o).length) sym[d] = o; });
    const fest = (Array.isArray(z.starts) ? z.starts : []).filter((d) => typeof d === 'string' && D.test(d));
    return { _sauber: true, an: z.an === true, modus: z.modus === 'hormon' ? 'hormon' : 'natur', starts: startsAus(fest, bl), bl, zw, sym,
      laenge: Number.isInteger(z.laenge) && z.laenge >= 21 && z.laenge <= 45 ? z.laenge : null, tune: z.tune !== false, plan: z.plan !== false };
  }
  const zyklen = (starts) => starts.map((s0, i) => ({ start: s0, len: i + 1 < starts.length ? t(starts[i + 1]) - t(s0) : null }));
  // Prognose aus den letzten bis zu sechs Längen. Längen außerhalb von 15 bis 60 Tagen zählen nicht – dort fehlt meist ein Eintrag.
  function prognose(z) {
    if (!z || !z.starts.length) return null;
    const L = zyklen(z.starts).map((c) => c.len).filter((l) => l != null && l >= L_MIN && l <= L_MAX).slice(-6);
    const len = L.length ? Math.round(med(L)) : z.laenge || 28, lo = Math.min(len, L.length >= 2 ? Math.min(...L) : len - 3), hi = Math.max(len, L.length >= 2 ? Math.max(...L) : len + 3);
    const letzter = z.starts[z.starts.length - 1], n0 = t(letzter);
    return { len, lo, hi, n: L.length, laengen: L, letzter, naechst: iso(n0 + len), von: iso(n0 + lo), bis: iso(n0 + hi), streuung: L.length >= 2 ? Math.max(...L) - Math.min(...L) : null };
  }
  // Tage mit Blutung ab dem ersten Tag (ohne Lücke); ohne Einträge: wie in deinen anderen Zyklen (Median der letzten sechs mit Einträgen), sonst 5
  function blutung(z, start) {
    const zaehl = (s0) => { let n = 0; while (z.bl[iso(t(s0) + n)]) n++; return n; };
    const n = zaehl(start); if (n) return n;
    const andere = z.starts.filter((s0) => s0 !== start).map(zaehl).filter((x) => x > 0).slice(-6);
    return andere.length ? Math.round(med(andere)) : 5;
  }
  // Wo ein Tag im Zyklus liegt → { tag, start, len, fertig, lut, phase, bis } oder null (vor dem ersten Eintrag, oder zu lange nichts eingetragen)
  // phase: periode · erste · zweite · vor (die fünf Tage vor der erwarteten Periode) · offen (überfällig) · hormon (hormonelle Verhütung: keine Phasen)
  function lage(z, datum, P) {
    if (!z || !z.starts.length || !D.test(datum || '')) return null;
    const n = t(datum), S = z.starts; let i = -1;
    for (let j = 0; j < S.length; j++) if (t(S[j]) <= n) i = j;
    if (i < 0) return null;
    P = P || prognose(z);
    const s0 = t(S[i]), fertig = i + 1 < S.length, len = fertig ? t(S[i + 1]) - s0 : P.len, tag = n - s0 + 1;
    if (!fertig && tag > P.hi + 60) return null;
    const lutAb = len >= LUT + 7 ? len - LUT + 1 : Math.ceil(len / 2) + 1; // erster Tag der zweiten Hälfte
    const periode = !!z.bl[datum] || tag <= blutung(z, S[i]);
    const spaet = !fertig && tag > len + 7; // mehr als eine Woche überfällig: keine Phase mehr schätzen
    const lut = z.modus === 'natur' && !periode && tag >= lutAb && !spaet;
    const phase = periode ? 'periode' : z.modus === 'hormon' ? 'hormon' : spaet ? 'offen' : tag < lutAb ? 'erste' : len - tag < 5 ? 'vor' : 'zweite';
    return { tag, start: S[i], len, fertig, lut, phase, bis: fertig ? null : len - tag + 1 };
  }
  // Deine Verschiebung der zweiten gegen die erste Zyklushälfte, aus den Nächten [{ date, ln, rhr }] abgeschlossener Zyklen
  // (21–45 Tage, je Hälfte mindestens 5 Nächte, mindestens 2 Zyklen; Median, begrenzt auf ±0,3 ln und ±6 Schläge) → { ln, rhr, n, p } oder null
  function verschiebung(z, naechte) {
    if (!z || z.modus !== 'natur') return null;
    const Z = zyklen(z.starts).filter((c) => c.len != null && c.len >= 21 && c.len <= 45).slice(-8), dL = [], dR = [];
    const N = (naechte || []).filter((x) => x && D.test(x.date || '')).map((x) => ({ n: t(x.date), ln: x.ln, rhr: x.rhr }));
    const m = (A, k) => { const v = A.map((x) => x[k]).filter((y) => y != null && isFinite(y)); return v.length >= 5 ? mean(v) : null; };
    Z.forEach((c) => {
      const a = t(c.start), b = a + c.len, g = b - LUT, eins = N.filter((x) => x.n >= a && x.n < g), zwei = N.filter((x) => x.n >= g && x.n < b);
      const l1 = m(eins, 'ln'), l2 = m(zwei, 'ln'), r1 = m(eins, 'rhr'), r2 = m(zwei, 'rhr');
      if (l1 != null && l2 != null) dL.push(l2 - l1);
      if (r1 != null && r2 != null) dR.push(r2 - r1);
    });
    if (dL.length < 2 && dR.length < 2) return null;
    const P = prognose(z), kap = (x, g) => Math.max(-g, Math.min(g, x));
    return { ln: dL.length >= 2 ? kap(med(dL), 0.3) : 0, rhr: dR.length >= 2 ? kap(med(dR), 6) : 0, n: Math.max(dL.length, dR.length), p: Math.max(0.3, Math.min(0.7, LUT / (P ? P.len : 28))) };
  }
  // Für die Erholungs-Rechnung: Lage jeder Nacht und – wenn deine Kurve bekannt ist – die erwartete Abweichung von deiner Basis.
  // Die Basis mischt beide Hälften im Verhältnis p : (1 − p); eine Nacht der zweiten Hälfte liegt deshalb (1 − p) · Verschiebung darüber, eine der ersten p · Verschiebung darunter.
  function fuerNaechte(roh, naechte) {
    const z = sauber(roh); if (!z || !z.an || !z.starts.length) return null;
    const P = prognose(z), V = z.tune ? verschiebung(z, naechte) : null, L = new Map(), E = new Map();
    (naechte || []).forEach((x) => {
      const l = lage(z, x.date, P); if (!l) return;
      L.set(x.date, l);
      if (V && (V.ln || V.rhr) && l.phase !== 'offen' && l.phase !== 'hormon') E.set(x.date, l.lut ? { ln: (1 - V.p) * V.ln, rhr: (1 - V.p) * V.rhr } : { ln: -V.p * V.ln, rhr: -V.p * V.rhr });
    });
    return { z, P, V, L, E };
  }
  // Beschwerden eines Tages → { liste: [[art, stufe]], max, summe, stark, mittel }
  function beschwerden(z, datum) {
    const s0 = (z && z.sym[datum]) || {}, liste = SYM.filter((k) => s0[k]).map((k) => [k, s0[k]]);
    const max = liste.reduce((a, x) => Math.max(a, x[1]), 0), summe = liste.reduce((a, x) => a + x[1], 0);
    return { liste, max, summe, stark: max >= 3 || summe >= 6, mittel: max >= 2 || summe >= 3 };
  }
  // Dein Muster um den Beginn der Periode (rel 0 = erster Tag, −3 … +4): in wie vielen der letzten sechs Zyklen mit Einträgen der Tag stark oder spürbar war
  function muster(z) {
    if (!z) return [];
    const S = z.starts.slice(-6).filter((s0) => { for (let r = -3; r <= 4; r++) if (z.sym[iso(t(s0) + r)]) return true; return false; });
    const out = [];
    for (let rel = -3; rel <= 4; rel++) { let stark = 0, mittel = 0; S.forEach((s0) => { const b = beschwerden(z, iso(t(s0) + rel)); if (b.stark) stark++; else if (b.mittel) mittel++; }); out.push({ rel, n: S.length, stark, mittel }); }
    return out;
  }
  // Tage der nächsten Periode, an denen du erfahrungsgemäß starke Beschwerden hast (mindestens 2 Zyklen, in mindestens der Hälfte stark)
  function schwereTage(z, P) {
    P = P || prognose(z); if (!P) return [];
    return muster(z).filter((m) => m.n >= 2 && m.stark >= 2 && m.stark / m.n >= 0.5).map((m) => ({ datum: iso(t(P.naechst) + m.rel), rel: m.rel, stark: m.stark, n: m.n }));
  }
  // Was ärztlich abgeklärt gehört (FIGO: normal 24–38 Tage, kürzester und längster Zyklus höchstens 7–9 Tage auseinander, Blutung bis 8 Tage; drei Monate ohne Periode)
  function hinweise(z, heute) {
    const H = [], P = prognose(z); if (!z || !P) return H;
    const L3 = P.laengen.slice(-3);
    if (z.modus === 'natur') {
      const seit = t(heute) - t(P.letzter);
      if (seit >= 90) H.push({ id: 'aus', tage: seit });
      else if (L3.filter((l) => l > NORM[1]).length >= 2 || seit > NORM[1] + 7) H.push({ id: 'selten', tage: seit });
      if (L3.filter((l) => l < NORM[0]).length >= 2) H.push({ id: 'haeufig' });
      if (P.laengen.length >= 4 && P.streuung > 9) H.push({ id: 'unregel', tage: P.streuung });
    }
    const lang = z.starts.slice(-3).map((s0) => { let n = 0; while (z.bl[iso(t(s0) + n)]) n++; return n; }).filter((n) => n > 8);
    if (lang.length) H.push({ id: 'lang', tage: Math.max(...lang) });
    // Zwischenblutungen zählen zu den Blutungsstörungen (Jain, Munro & Critchley, Int J Gynaecol Obstet 2023): in zwei der letzten drei Zyklen eingetragen
    const S3 = z.starts.slice(-3), ZW = Object.keys(z.zw || {}).map(t);
    const zwZ = S3.filter((s0, i) => { const von = t(s0), bis = i + 1 < S3.length ? t(S3[i + 1]) : t(heute) + 1; return ZW.some((n) => n >= von && n < bis); }).length;
    if (zwZ >= 2) H.push({ id: 'zwischen', n: zwZ });
    return H;
  }
  return { sauber, startsAus, zyklen, prognose, blutung, lage, verschiebung, fuerNaechte, beschwerden, muster, schwereTage, hinweise, SYM, LUT, NORM, iso, tagNr: t };
})();
if (typeof window === 'object' && window) window.tfZyklus = TF_ZYKLUS;
if (typeof module === 'object' && module && module.exports) module.exports.TF_ZYKLUS = TF_ZYKLUS;

/* ---------- Version 63: Fitness-Konto in Worten – der Stand eines Tages für die Seite „Fitness & Form“ ----------
   Am Morgen gilt der Stand vom Vorabend. Form ist Fitness minus Müdigkeit am Morgen, vor dem Training – genau das
   TSB des Tages. Gezeigt wird alles auf eine Stelle gerundet, und die Form ist die Differenz der gezeigten Zahlen:
   So geht die Rechnung auf dem Bildschirm auf. „danach“ ist der Stand am Abend, also der Start von morgen.
   Zonen wie in formWort (alltag-motor.js): ab +15 sehr frisch, ab +5 frisch, ab −10 ausgeglichen, ab −25 hart trainiert. */
const TF_KONTO = (() => {
  const r1 = (x) => Math.round(x * 10) / 10;
  const ZONEN = [[-40, -25, 'sehr müde'], [-25, -10, 'hart trainiert'], [-10, 5, 'ausgeglichen'], [5, 15, 'frisch'], [15, 30, 'sehr frisch']];
  const zone = (t) => (t >= 15 ? 4 : t >= 5 ? 3 : t >= -10 ? 2 : t >= -25 ? 1 : 0);
  const lage = (form) => Math.max(0, Math.min(1, (form + 40) / 70)); // Platz auf der Skala von −40 bis +30
  // rows: [{ date, tss, ctl, atl, acwr, rampe }] aufsteigend → Stand am Morgen von datum und danach
  function stand(rows, datum) {
    if (!Array.isArray(rows) || rows.length < 2) return null;
    let i = rows.findIndex((r) => r.date === datum);
    if (i < 0) i = rows.length - 1;
    if (i < 1) return null;
    const h = rows[i], v = rows[i - 1], teil = (ctl, atl) => { const f = r1(+ctl || 0), m = r1(+atl || 0), form = r1(f - m); return { f, m, form, zone: zone(form) }; };
    return { datum: h.date, morgen: teil(v.ctl, v.atl), danach: teil(h.ctl, h.atl), tss: Math.round(+h.tss || 0), rampe: h.rampe == null ? null : r1(h.rampe), acwr: h.acwr == null ? null : +h.acwr, halten: Math.round((+v.ctl || 0) * 7) };
  }
  // Aufbau in 7 Tagen: 0 sinkt · 1 hält · 2 baut behutsam auf · 3 baut auf (3 bis 7 vertragen die meisten gut) · 4 sehr schnell
  const aufbau = (r) => (r == null ? null : r < -1 ? 0 : r <= 1 ? 1 : r < 3 ? 2 : r <= 7 ? 3 : 4);
  // Woche gegen die vier davor (ACWR): 0 Entlastung · 1 günstig · 2 etwas mehr · 3 Spitze
  const sprung = (a) => (a == null ? null : a < 0.8 ? 0 : a <= 1.3 ? 1 : a <= 1.5 ? 2 : 3);
  return { stand, zone, lage, aufbau, sprung, ZONEN };
})();
if (typeof window === 'object' && window) window.tfKonto = TF_KONTO;
if (typeof module === 'object' && module && module.exports) module.exports.TF_KONTO = TF_KONTO;
dash.calc('zyklus', { // Ersatz, falls der Datensatz fehlt – im Browser live aus dem Speicher der App, auf dem Server aus lib/daten.js
  title: 'Zyklus', description: 'Erster Tag jeder Periode, Blutung und Beschwerden – von Hand eingetragen.', inputs: [], fn: () => [],
});

dash.calc('erholung', {
  title: 'Erholung je Nacht',
  description: 'HRV (ln RMSSD), Ruhepuls, Schlafleistung und Befinden je gegen deine eigene Basis – daraus Tune (1–99) mit absoluten Grenzen bei sehr kurzem Schlaf, Infektzeichen und starkem Schmerz.',
  inputs: ['garmin_tage', 'athlet', 'befinden', 'zyklus'],
  fn: (garmin_tage, athlet, befinden, zyklus) => {
    const a = athlet[0];
    const BF = new Map(befinden.map((b) => [b.date, b]));
    const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const sd = (v) => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const r = (x, n = 0) => (x == null || !isFinite(x) ? null : +x.toFixed(n));
    const hm = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    const clock = (s) => { if (!s) return null; const h = +s.slice(11, 13) + +s.slice(14, 16) / 60; return h < 12 ? h + 24 : h; };
    const sgn = (x, u = '') => (x == null ? null : (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x) + u);
    const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const V = garmin_tage.map((d) => {
      const sh = +d.sleep_s / 3600, ok = sh >= 3 && sh <= 13; // Nächte < 3 h oder > 13 h: Messfehler
      const need = (+d.sleep_need_min || a.schlafbedarf_min) / 60;
      return { d, t: Date.parse(d.date) / 864e5, ln: +d.hrv > 0 ? Math.log(+d.hrv) : null, rhr: +d.rhr > 0 && ok ? +d.rhr : null, resp: +d.sleep_resp > 0 && ok ? +d.sleep_resp : null, sh: ok ? sh : null, need, perf: ok ? sh / need : null };
    });
    /* Version 63: Zyklus. Kennt die App deine Kurve (zweite gegen erste Zyklushälfte, aus mindestens zwei Zyklen), vergleicht Tune
       HRV und Ruhepuls mit dem, was in dieser Hälfte bei dir normal ist: lnZ und rhrZ sind die Werte ohne den erwarteten Anteil.
       Ohne Zyklus-Daten sind sie gleich den Messwerten – die Rechnung bleibt dann, wie sie war. Angezeigt werden immer die Messwerte. */
    const ZY = TF_ZYKLUS.fuerNaechte((zyklus || [])[0], V.map((x) => ({ date: x.d.date, ln: x.ln, rhr: x.rhr })));
    const zyAn = !!(ZY && ZY.E.size);
    V.forEach((x) => { const e = zyAn ? ZY.E.get(x.d.date) : null; x.zyE = e || null; x.zy = ZY ? ZY.L.get(x.d.date) || null : null; x.lnZ = x.ln == null ? null : x.ln - (e ? e.ln : 0); x.rhrZ = x.rhr == null ? null : x.rhr - (e ? e.rhr : 0); });
    const base = (i, k) => { // letzte 60 gültige Nächte vor heute, höchstens 120 Tage zurück
      const v = []; let von = null, bis = null;
      for (let j = i - 1; j >= 0 && v.length < 60 && V[i].t - V[j].t <= 120; j--) if (V[j][k] != null) { v.push(V[j][k]); von = V[j].d.date; bis = bis || V[j].d.date; }
      return v.length >= 14 ? { m: mean(v), s: Math.max(sd(v), 1e-6), n: v.length, von, bis } : { n: v.length };
    };
    const last7 = (i, k) => { const v = []; for (let j = i; j >= 0 && V[i].t - V[j].t < 7; j--) if (V[j][k] != null) v.push(V[j][k]); return v; };
    return V.map((x, i) => {
      const d = x.d, bh = base(i, 'ln'), br = base(i, 'rhr'), bp = base(i, 'resp'), bs = base(i, 'perf');
      const w = last7(i, 'ln'), ln7 = w.length >= 3 ? mean(w) : null, rw = last7(i, 'rhr'), rhr7 = rw.length >= 3 ? mean(rw) : null, sw = last7(i, 'sh');
      const debt = V.slice(Math.max(0, i - 7), i + 1).filter((y) => x.t - y.t < 7 && y.sh != null).reduce((s, y) => s + Math.max(0, y.need - y.sh), 0);
      const bhZ = zyAn ? base(i, 'lnZ') : bh, brZ = zyAn ? base(i, 'rhrZ') : br; // Version 63: Basis und Wochenschnitt ohne den Zyklus-Anteil
      const wZ = zyAn ? last7(i, 'lnZ') : w, ln7Z = wZ.length >= 3 ? mean(wZ) : null, rwZ = zyAn ? last7(i, 'rhrZ') : rw, rhr7Z = rwZ.length >= 3 ? mean(rwZ) : null;
      const zH = bhZ.m != null && x.lnZ != null ? (x.lnZ - bhZ.m) / bhZ.s : null;
      const zH7 = bhZ.m != null && ln7Z != null ? (ln7Z - bhZ.m) / bhZ.s : null;
      const zR = brZ.m != null && x.rhrZ != null ? (brZ.m - x.rhrZ) / brZ.s : null; // positiv = niedriger Puls
      const zR7 = brZ.m != null && rhr7Z != null ? (rhr7Z - brZ.m) / brZ.s : null; // positiv = höherer Puls
      const perf = x.perf; // Schlaf gegen dein eigenes Schlafniveau; ohne Basis: 85 % des Bedarfs = neutral
      const zS = perf == null ? null : Math.max(-3, Math.min(2, bs.m != null ? (perf - bs.m) / bs.s : (perf - 0.85) / 0.15));
      // Version 58: Fehlt die HRV der Nacht (Uhr zu locker, Messung abgebrochen), steht der 7-Tage-Schnitt der Nächte davor dafür ein –
      // so rechnen Plews et al. (Sports Med 2013) ohnehin lieber mit dem Wochenschnitt. Tune gibt es dann trotzdem, gekennzeichnet und weniger sicher.
      const hrvErsatz = zH == null && zH7 != null;
      const zHRV = zH == null ? (hrvErsatz ? zH7 : null) : zH7 == null ? zH : 0.7 * zH + 0.3 * zH7;
      const bf = BF.get(d.date), zB = bf ? bf.z : null;
      // Gewichte 0,4 / 0,2 / 0,2 / 0,2 – ohne Check-in ergibt die Normierung wieder 0,5 / 0,25 / 0,25
      const parts = [[zHRV, 0.4, 'HRV'], [zR, 0.2, 'Ruhepuls'], [zS, 0.2, 'Schlaf'], [zB, 0.2, 'Befinden']].filter((p) => p[0] != null);
      const respUp = bp.m != null && x.resp != null && x.resp - bp.m >= 1 && (x.resp - bp.m) / bp.s >= 2;
      let score = null, grund = '', tuneIn = null;
      if (zHRV != null && parts.length >= 2) { // Version 29: dieselbe Rechnung wie TF_TUNE – der Eingang steht in der Zeile (tune_in)
        const krank = bf && bf.krank, weh = bf && bf.schmerz >= 7;
        const cap = respUp || krank || weh ? 33 : perf == null ? 100 : perf < 0.5 ? 33 : perf < 0.65 ? 66 : 100; // absolute Grenzen
        tuneIn = { h: zHRV, r: zR, s: zS, b: zB, cap, grund: krank ? 'krank' : weh ? 'schmerz' : respUp ? 'atem' : cap < 100 ? 'schlaf' : null };
        if (hrvErsatz) tuneIn.hp = 1; // Version 58: HRV aus dem 7-Tage-Schnitt – der Spielraum rechnet die fehlende Nacht mit
        score = TF_TUNE.wert(tuneIn);
        const weakest = parts.reduce((m, p) => (p[0] < m[0] ? p : m));
        if (Math.min(99, Math.max(1, Math.round(TF_TUNE.roh(tuneIn)))) > cap) grund = krank ? 'Krankheitsgefühl' : weh ? 'Schmerz' : respUp ? 'Atemfrequenz' : 'Schlaf';
        else if (weakest[0] < -0.5) grund = weakest[2];
      }
      const ampel = score == null ? 'kalibrierung' : score >= 67 ? 'gruen' : score >= 34 ? 'gelb' : 'rot';
      const quad = zH7 == null || zR7 == null ? null : Math.abs(zH7) < 0.5 && Math.abs(zR7) < 0.5 ? 'normal' : zH7 >= 0 && zR7 <= 0 ? 'erholt' : zH7 < 0 && zR7 > 0 ? 'ermuedet' : zH7 < 0 ? 'saettigung' : 'uneindeutig';
      const st = clock(d.sleep_start); let en = clock(d.sleep_end);
      if (st != null && en != null && en < st) en += 24;
      const inBed = (+d.sleep_s || 0) + (+d.awake_s || 0), sh = x.sh, ph = sh != null && (+d.deep_s > 0 || +d.light_s > 0 || +d.rem_s > 0); // Version 70.1: Nächte ohne Phasen (manche Uhren, von Hand eingetragen) – keine 100 % Effizienz und kein „NaN“
      const hrvDelta = bh.m != null && +d.hrv > 0 ? Math.round(100 * (+d.hrv / Math.exp(bh.m) - 1)) : null;
      const rhrDelta = br.m != null && x.rhr != null ? Math.round(x.rhr - br.m) : null;
      return {
        date: d.date, datum: d.date.slice(8, 10) + '.' + d.date.slice(5, 7) + '.', wtag: WT[new Date(d.date).getUTCDay()],
        score, ampel, label: { gruen: 'Bereit', gelb: 'Moderat', rot: 'Erholen', kalibrierung: 'Kalibrierung' }[ampel], grund: grund ? 'Begrenzt durch ' + grund : '',
        hrv: +d.hrv || null, hrv7: ln7 == null ? null : r(Math.exp(ln7)), hrv_basis: bh.m == null ? null : r(Math.exp(bh.m)),
        hrv_lo: bh.m == null ? null : r(Math.exp(bh.m - 0.5 * bh.s)), hrv_hi: bh.m == null ? null : r(Math.exp(bh.m + 0.5 * bh.s)),
        hrv_cv7: w.length >= 3 ? r((100 * sd(w)) / mean(w), 1) : null, hrv_delta_pct: hrvDelta, hrv_delta_txt: sgn(hrvDelta, ' %'), z_hrv: r(zH, 2), z_hrv7: r(zH7, 2),
        rhr: x.rhr, rhr7: r(rhr7, 1), rhr_basis: br.m == null ? null : r(br.m, 1), rhr_lo: br.m == null ? null : r(br.m - 0.5 * br.s, 1), rhr_hi: br.m == null ? null : r(br.m + 0.5 * br.s, 1),
        rhr_delta: rhrDelta, rhr_delta_txt: sgn(rhrDelta), z_rhr: r(zR, 2), z_rhr7: r(zR7, 2),
        atem: x.resp, atem_basis: bp.m == null ? null : r(bp.m, 1), atem_delta: bp.m != null && x.resp != null ? r(x.resp - bp.m, 1) : null, atem_alarm: respUp,
        schlaf_h: sh == null ? null : r(sh, 2), schlaf_hm: sh == null ? null : hm(sh), schlaf7_h: sw.length >= 3 ? r(mean(sw), 2) : null, bedarf_h: r(x.need, 2), bedarf_hm: hm(x.need),
        leistung_pct: perf == null ? null : Math.round(100 * perf), z_schlaf: r(zS, 2), schuld7_h: r(debt, 1), schuld7_hm: hm(debt),
        tief_h: ph ? r((+d.deep_s || 0) / 3600, 2) : null, leicht_h: ph ? r((+d.light_s || 0) / 3600, 2) : null, rem_h: ph ? r((+d.rem_s || 0) / 3600, 2) : null, wach_h: sh != null && d.awake_s != null ? r(+d.awake_s / 3600, 2) : null,
        tief_pct: ph && sh ? Math.round((100 * (+d.deep_s || 0)) / d.sleep_s) : null, rem_pct: ph && sh ? Math.round((100 * (+d.rem_s || 0)) / d.sleep_s) : null, effizienz_pct: sh && inBed && d.awake_s != null ? Math.round((100 * d.sleep_s) / inBed) : null,
        start_h: sh == null ? null : r(st, 2), ende_h: sh == null ? null : r(en, 2), einschlaf: sh == null || !d.sleep_start ? null : String(d.sleep_start).slice(11, 16), aufwach: sh == null || !d.sleep_end ? null : String(d.sleep_end).slice(11, 16), /* manche Uhren liefern die Dauer ohne Uhrzeiten */
        schlafscore: +d.sleep_score || null, quadrant: quad, basis_n: bh.n, basis_von: bh.von || null, basis_bis: bh.bis || null,
        befinden_pct: bf ? bf.pct : null, z_befinden: bf ? bf.z : null, befinden_summe: bf ? bf.summe : null, befinden_basis: bf ? bf.basis != null : null, befinden_n: bf ? bf.basis_n : null,
        hrv_ersatz: hrvErsatz && score != null, // Version 58: Tune mit dem 7-Tage-Schnitt der HRV, die Nacht selbst fehlt
        tune_in: tuneIn, krank: !!(bf && bf.krank), schmerz: bf ? bf.schmerz : null, rhr_basis_n: br.n, schlaf_basis_n: bs.n, roh_schlaf_h: +d.sleep_s > 0 ? r(+d.sleep_s / 3600, 2) : null, // Version 29: für Zerlegung und Datenqualität
        // Version 63: Lage im Zyklus und, was Tune für diese Nacht herausgerechnet hat (HRV in Prozent, Ruhepuls in Schlägen; null = nichts angepasst)
        zy_tag: x.zy ? x.zy.tag : null, zy_phase: x.zy ? x.zy.phase : null, zy_bis: x.zy ? x.zy.bis : null,
        zy_hrv_pct: x.zyE ? r(100 * (Math.exp(x.zyE.ln) - 1), 1) : null, zy_rhr: x.zyE ? r(x.zyE.rhr, 1) : null, zy_n: zyAn && ZY.V ? ZY.V.n : null,
      };
    });
  },
});

dash.calc('heute', {
  title: 'Heute',
  description: 'Die letzte Nacht mit Daten: Tune, seine Treiber, Trainingsstand und Empfehlung für den Tag.',
  inputs: ['erholung', 'pmc', 'belastung', 'athlet', 'befinden'],
  fn: (erholung, pmc, belastung, athlet, befinden) => {
    const a = athlet[0];
    if (!erholung.length || !pmc.length) return [];
    const e = [...erholung].reverse().find((r) => r.hrv != null || r.schlaf_h != null) || erholung[erholung.length - 1];
    const p = pmc.find((r) => r.date === e.date) || pmc[pmc.length - 1];
    const ck = befinden.find((b) => b.date === e.date) || [...befinden].reverse().find((b) => b.date > e.date) || null; // Check-in zur Nacht oder ein neuerer
    const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    const TAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    const dd = new Date(e.date), de = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + '.';
    const sgn = (x) => (x == null ? '–' : (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toString().replace('.', ','));
    const lastTrain = belastung.filter((b) => b.tss > 0 && b.date <= e.date).map((b) => b.date).sort().pop() || null;
    const pause = lastTrain ? Math.round((Date.parse(e.date) - Date.parse(lastTrain)) / 864e5) : null;
    const peak = pmc.filter((r) => r.date <= e.date).reduce((m, r) => (r.ctl > m.ctl ? r : m), pmc[0]);
    const aufbau = pause != null && pause >= 14, rampe = aufbau ? 3 : 5; // CTL-Punkte pro Woche
    let titel, lo, hi;
    if (e.ampel === 'rot' || (ck && (ck.krank || ck.pause))) { titel = 'Erholung priorisieren'; lo = 0; hi = Math.max(15, Math.round(p.ctl * 0.5)); }
    else if (e.ampel === 'gruen') { titel = aufbau ? 'Aufbauen, locker bis moderat' : 'Bereit für Qualität'; lo = Math.round(p.ctl); hi = Math.round(p.ctl + 6 * rampe); }
    else { titel = 'Locker bewegen'; lo = 0; hi = Math.max(30, Math.round(p.ctl + 3 * rampe)); }
    const schmerz = !ck ? '' : ck.pause ? 'Schmerz ' + ck.schmerz + '/10' + (ck.ort_txt ? ' (' + ck.ort_txt + ')' : '') + ': Training pausieren und ärztlich abklären lassen.' : ck.lauf_stopp ? 'Kein Laufen heute – Schmerz ' + ck.schmerz + '/10 am ' + ck.ort_txt + '. Rad und Schwimmen nur, wenn sie schmerzfrei bleiben.' : '';
    const teile = [];
    if (e.z_hrv != null) teile.push(e.z_hrv >= 0.5 ? 'HRV über deiner Basis' : e.z_hrv <= -0.5 ? 'HRV unter deiner Basis' : 'HRV im Normalbereich');
    if (e.z_rhr != null) teile.push(e.z_rhr >= 0.5 ? 'Ruhepuls niedrig' : e.z_rhr <= -0.5 ? 'Ruhepuls erhöht' : 'Ruhepuls normal');
    const [bremse, verb] = ck && ck.krank ? ['dein Krankheitsgefühl', 'bremst'] : ck && ck.pause ? ['deine Schmerzen', 'bremsen'] : e.atem_alarm ? ['die erhöhte Atemfrequenz', 'bremst'] : e.leistung_pct != null && e.leistung_pct < 85 ? [e.schlaf_hm + ' h Schlaf', 'bremsen'] : ['', ''];
    const satz = (teile.length ? teile.join(', ') : 'Noch zu wenige Nächte für eine Basis') + (bremse ? ' – aber ' + bremse + ' ' + verb + '.' : '.') + ' Empfehlung: ' + titel + '.';
    const basisAlt = e.basis_bis ? Math.round((Date.parse(e.date) - Date.parse(e.basis_bis)) / 864e5) : null;
    return [{
      date: e.date, datum: e.datum, titel_datum: TAG[dd.getUTCDay()] + ', ' + dd.getUTCDate() + '. ' + MON[dd.getUTCMonth()], stand: 'Garmin · Daten bis ' + e.datum, satz,
      score: e.score, ampel: e.ampel, label: e.label, grund: e.grund,
      hrv: e.hrv, hrv_basis: e.hrv_basis, hrv_delta_txt: e.hrv_delta_txt, z_hrv: e.z_hrv, rhr: e.rhr, rhr_basis: e.rhr_basis, rhr_delta_txt: e.rhr_delta_txt, z_rhr: e.z_rhr,
      schlaf_hm: e.schlaf_hm, bedarf_hm: e.bedarf_hm, leistung_pct: e.leistung_pct, z_schlaf: e.z_schlaf, schuld7_hm: e.schuld7_hm, schuld7_h: e.schuld7_h,
      atem: e.atem, atem_basis: e.atem_basis, atem_alarm: e.atem_alarm, atem_txt: e.atem == null ? '–' : e.atem.toFixed(1).replace('.', ','), atem_basis_txt: e.atem_basis == null ? '–' : e.atem_basis.toFixed(1).replace('.', ','), rhr_basis_txt: e.rhr_basis == null ? '–' : e.rhr_basis.toFixed(1).replace('.', ','), basis_n: e.basis_n, basis_bis: e.basis_bis ? de(e.basis_bis) : null, basis_alt_tage: basisAlt,
      ctl: Math.round(p.ctl), atl: Math.round(p.atl), tsb: Math.round(p.tsb), tsb_txt: sgn(Math.round(p.tsb)), acwr_txt: p.acwr == null ? '–' : p.acwr.toFixed(2).replace('.', ','), acwr_hinweis: p.acwr == null ? 'zu wenig Belastung für einen Wert' : p.acwr > 1.5 ? 'über 1,5: Belastungsspitze' : p.acwr < 0.8 ? 'unter 0,8: Entlastung' : '0,8–1,3: günstiger Bereich', rampe_txt: p.rampe == null ? '–' : sgn(p.rampe),
      ctl_peak: Math.round(peak.ctl), ctl_peak_datum: de(peak.date), pause_tage: pause, letzte_einheit: lastTrain ? de(lastTrain) : null,
      empfehlung: titel, rahmen: (lo > 0 ? lo + '–' + hi : 'bis ' + hi) + ' TSS', rahmen_min: '≈ ' + Math.round((hi / 42.25) * 60) + ' min locker',
      zone: 'Puls unter ' + a.vt1_hf, intensitaet: ck && ck.krank ? 'Krankheitsgefühl: heute kein intensives Training – bei Fieber oder Beschwerden unterhalb des Halses gar keins.' : e.ampel === 'gruen' && !aufbau && !(ck && ck.pause) ? 'Intervalle möglich, wenn sich die Beine frisch anfühlen.' : 'Unter VT1 bleiben, keine Intervalle.',
      aufbau: aufbau ? 'Wiedereinstieg nach ' + pause + ' Tagen ohne Training: Fitness höchstens um ' + rampe + ' Punkte pro Woche steigern, Laufumfang höchstens ' + a.lauf_rampe_max_pct + ' % pro Woche.' : '',
      zy_tag: e.zy_tag, zy_phase: e.zy_phase, zy_bis: e.zy_bis, zy_hrv_pct: e.zy_hrv_pct, zy_rhr: e.zy_rhr, zy_n: e.zy_n, // Version 63
      schmerz_hinweis: schmerz, checkin_datum: ck ? ck.datum : null, checkin_date: ck ? ck.date : null, befinden_pct: ck ? ck.pct : null, z_befinden: ck ? ck.z : null, befinden_summe: ck ? ck.summe : null,
    }];
  },
});

dash.calc('wochen', {
  title: 'Wochenbilanz',
  description: 'Je Kalenderwoche (Mo–So): Stunden je Sportart, TSS, Monotonie und Strain nach Foster sowie Intensitätsverteilung.',
  inputs: ['belastung', 'garmin_einheiten', 'pmc'],
  fn: (belastung, garmin_einheiten, pmc) => {
    const zt = {};
    garmin_einheiten.forEach((e) => { zt[e.id] = [e.z1_s, e.z2_s, e.z3_s, e.z4_s, e.z5_s].map((v) => +v || 0); });
    const monday = (d) => { const t = Date.parse(d), wd = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - wd * 864e5).toISOString().slice(0, 10); };
    const kw = (m) => { const t = new Date(Date.parse(m) + 3 * 864e5); return Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 / 7) + 1; };
    const W = {};
    pmc.forEach((r) => { const w = monday(r.date); (W[w] = W[w] || { tage: [], swim: 0, bike: 0, run: 0, other: 0, z: [0, 0, 0] }).tage.push(r.tss); });
    belastung.forEach((b) => {
      const w = W[monday(b.date)]; if (!w) return;
      w[['swim', 'bike', 'run'].includes(b.sport) ? b.sport : 'other'] += b.min / 60;
      const z = zt[b.id]; if (z) { w.z[0] += z[0] + z[1] + z[2]; w.z[1] += z[3]; w.z[2] += z[4]; }
    });
    return Object.keys(W).sort().map((m) => {
      const w = W[m], n = w.tage.length, sum = w.tage.reduce((s, x) => s + x, 0), mu = sum / n;
      const sd = Math.sqrt(w.tage.reduce((s, x) => s + (x - mu) ** 2, 0) / n), zs = w.z[0] + w.z[1] + w.z[2];
      const mono = n === 7 && sd > 0 && sum > 0 ? +(mu / sd).toFixed(2) : null;
      return { woche: m, kw: 'KW ' + kw(m), schwimmen_h: +w.swim.toFixed(2), rad_h: +w.bike.toFixed(2), lauf_h: +w.run.toFixed(2), sonst_h: +w.other.toFixed(2), gesamt_h: +(w.swim + w.bike + w.run + w.other).toFixed(1), tss: Math.round(sum), monotonie: mono, strain: mono ? Math.round(sum * mono) : null, z1_pct: zs ? Math.round((100 * w.z[0]) / zs) : null, z2_pct: zs ? Math.round((100 * w.z[1]) / zs) : null, z3_pct: zs ? Math.round((100 * w.z[2]) / zs) : null };
    });
  },
});

dash.calc('intensitaet', {
  title: 'Intensitätsverteilung',
  description: 'Zeit in Herzfrequenzzonen im 3-Zonen-Modell (VT1/VT2) und Polarisierungs-Index nach Treff et al. 2019, bis zur letzten Einheit.',
  inputs: ['garmin_einheiten', 'athlet'],
  fn: (garmin_einheiten, athlet) => {
    const E = garmin_einheiten.filter((e) => !e.is_parent && e.type !== 'incident_detected');
    if (!E.length) return [];
    const last = E.map((e) => e.date).sort().pop();
    const de = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + '.';
    return [['4w', '4 Wochen', 28], ['8w', '8 Wochen', 56], ['12w', '12 Wochen', 84], ['saison', '12 Monate', 365]].map(([id, name, n]) => {
      const von = new Date(Date.parse(last) - (n - 1) * 864e5).toISOString().slice(0, 10), z = [0, 0, 0];
      E.filter((e) => e.date >= von).forEach((e) => { z[0] += (+e.z1_s || 0) + (+e.z2_s || 0) + (+e.z3_s || 0); z[1] += +e.z4_s || 0; z[2] += +e.z5_s || 0; });
      const s = z[0] + z[1] + z[2], f = z.map((v) => (s ? v / s : 0));
      const pi = s && f[2] > 0 ? Math.log10((f[0] / Math.max(f[1], 0.01)) * f[2] * 100) : null;
      const typ = !s ? 'keine Daten' : f[0] > f[2] && f[2] > f[1] && pi > 2 ? 'polarisiert' : f[0] > f[1] && f[1] > f[2] ? 'pyramidal' : f[1] >= f[0] ? 'schwellenbetont' : 'gemischt';
      return { id, fenster: name, zeitraum: de(von) + '–' + de(last), stunden: +(s / 3600).toFixed(1), z1_pct: Math.round(100 * f[0]), z2_pct: Math.round(100 * f[1]), z3_pct: Math.round(100 * f[2]), pi: pi == null ? null : +pi.toFixed(2), pi_txt: pi == null ? '–' : pi.toFixed(2).replace('.', ','), typ };
    });
  },
});

dash.calc('leistung', {
  title: 'Leistungskurve',
  description: 'Beste Durchschnittsleistung je Dauer über alle Radeinheiten (Mean-Maximal-Power) und dein Watt pro Kilo beim Referenzgewicht.',
  inputs: ['garmin_einheiten', 'athlet'],
  fn: (garmin_einheiten, athlet) => {
    const a = athlet[0];
    const lab = (s) => (s < 60 ? s + ' s' : s < 3600 ? s / 60 + ' min' : s / 3600 + ' h');
    return [1, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600, 7200].map((s) => {
      let w = 0, date = null;
      garmin_einheiten.forEach((e) => { const v = +e['p' + s]; if (v > w && e.type !== 'incident_detected') { w = v; date = e.date; } });
      return { sek: s, dauer: lab(s), watt: w || null, wkg: w ? (w / a.gewicht_ref_kg).toFixed(2).replace('.', ',') : null, datum: date ? date.slice(8, 10) + '.' + date.slice(5, 7) + '.' + date.slice(2, 4) : null };
    });
  },
});

dash.calc('ftp', {
  title: 'FTP-Schätzungen',
  description: 'Schwellenleistung aus deinen Bestwerten (95 % von 20 min, 60-min-Wert, Critical Power) neben deinen Profilwerten.',
  inputs: ['leistung', 'athlet'],
  fn: (leistung, athlet) => {
    const a = athlet[0], b = (s) => (leistung.find((r) => r.sek === s) || {}).watt || 0;
    const kg = (w) => (w / a.gewicht_ref_kg).toFixed(2).replace('.', ',');
    const pts = [300, 600, 1200].filter((s) => b(s) > 0).map((s) => [s, b(s) * s]); // Arbeit-Zeit-Regression
    let cp = null, wPrime = null;
    if (pts.length === 3) {
      const mt = pts.reduce((s, p) => s + p[0], 0) / 3, mw = pts.reduce((s, p) => s + p[1], 0) / 3;
      cp = pts.reduce((s, p) => s + (p[0] - mt) * (p[1] - mw), 0) / pts.reduce((s, p) => s + (p[0] - mt) ** 2, 0);
      wPrime = mw - cp * mt;
    }
    const rows = [
      { id: 'p20', methode: '95 % des 20-min-Bestwerts', watt: Math.round(0.95 * b(1200)), hinweis: '20 min: ' + b(1200) + ' W' },
      { id: 'p60', methode: 'Bester 60-min-Wert', watt: b(3600), hinweis: 'so lange schon gehalten – Untergrenze' },
      { id: 'cp', methode: 'Critical Power (5/10/20 min)', watt: cp ? Math.round(cp) : null, hinweis: cp && cp < b(3600) ? 'nicht valide: kurze Bestwerte waren keine Maximaltests' : cp ? 'W′ ' + Math.round(wPrime / 1000) + ' kJ' : 'zu wenige Bestwerte' },
      { id: 'ref', methode: 'Referenz (Profil)', watt: a.ftp_ref_w, hinweis: 'Arbeitswert für Watt-Vorgaben' },
      { id: 'genannt', methode: 'Genannt, unbestätigt', watt: a.ftp_genannt_w, hinweis: 'noch nicht durch Felddaten gedeckt' },
    ];
    return rows.map((r) => ({ ...r, wkg: r.watt ? kg(r.watt) : null }));
  },
});

dash.calc('lauf', {
  title: 'Laufökonomie',
  description: 'Je Lauf ab 2 km: Schrittfrequenz, Schrittlänge, Bodenkontakt und Effizienz (steigungsbereinigtes Tempo pro Herzschlag).',
  inputs: ['garmin_einheiten'],
  fn: (garmin_einheiten) => {
    const R = garmin_einheiten
      .filter((e) => ['running', 'treadmill_running', 'trail_running', 'indoor_running'].includes(e.type) && tfTempoSicher(e) && +e.dist_m >= 2000 && +e.speed > 1.5 && +e.speed < 6) // Version 61: Laufband nur mit Distanz vom Display
      .map((e) => {
        const v = +e.gap_speed || +e.speed, p = Math.round(1000 / +e.speed);
        return { id: e.id, date: e.date, datum: e.date.slice(8, 10) + '.' + e.date.slice(5, 7) + '.', km: +(e.dist_m / 1000).toFixed(1), tempo: Math.floor(p / 60) + ':' + String(p % 60).padStart(2, '0'), tempo_s: p, kadenz: +e.run_cad ? Math.round(+e.run_cad) : null, schritt_m: +e.step_cm ? +(e.step_cm / 100).toFixed(2) : null, bodenkontakt_ms: +e.gct_ms ? Math.round(+e.gct_ms) : null, hf: +e.avg_hr || null, ef: +e.avg_hr > 0 ? +((v * 60) / e.avg_hr).toFixed(2) : null };
      });
    const med = (v) => { const s = v.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
    return R.map((r, i) => ({ ...r, kadenz_trend: med(R.slice(Math.max(0, i - 6), i + 1).map((x) => x.kadenz)), ef_trend: med(R.slice(Math.max(0, i - 6), i + 1).map((x) => x.ef)) })); // Median der letzten 7 Läufe
  },
});

dash.calc('rad', {
  title: 'Rad-Effizienz',
  description: 'Je Radeinheit ab 30 min mit Leistung und Puls: Normalized Power pro Herzschlag (Effizienzfaktor).',
  inputs: ['garmin_einheiten'],
  fn: (garmin_einheiten) => {
    const R = garmin_einheiten
      .filter((e) => ['cycling', 'indoor_cycling', 'virtual_ride', 'road_biking'].includes(e.type) && +e.np_w > 0 && +e.avg_hr >= 80 && +e.dur_s >= 1800) // Puls < 80: Sensorfehler
      .map((e) => ({ id: e.id, date: e.date, datum: e.date.slice(8, 10) + '.' + e.date.slice(5, 7) + '.', min: Math.round(+e.dur_s / 60), np: +e.np_w, hf: +e.avg_hr, ef: +(e.np_w / e.avg_hr).toFixed(2) }));
    const med = (v) => { const s = v.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
    return R.map((r, i) => ({ ...r, ef_trend: med(R.slice(Math.max(0, i - 6), i + 1).map((x) => x.ef)) })); // Median der letzten 7 Fahrten
  },
});

dash.calc('ziele', {
  title: 'Zielzeiten',
  description: 'Deine Split-Ziele aus dem Profil als Zeiten und Tempi, dazu Rad-Korridor und Kohlenhydratziel.',
  inputs: ['athlet'],
  fn: (athlet) => {
    const a = athlet[0];
    const hm = (m) => { const x = Math.round(m); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
    const pace = (s) => { const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
    return [{ schwimmen: hm(a.ziel_schwimmen_min), t1: hm(a.ziel_t1_min), rad: hm(a.ziel_rad_min), t2: hm(a.ziel_t2_min), wechsel: hm(a.ziel_t1_min + a.ziel_t2_min), lauf: hm(a.ziel_lauf_min), gesamt: hm(a.ziel_gesamt_min), schwimm_tempo: pace((a.ziel_schwimmen_min * 60) / (a.rennen_schwimmen_km * 10)) + ' /100 m', rad_kmh: (a.rennen_rad_km / (a.ziel_rad_min / 60)).toFixed(1).replace('.', ',') + ' km/h', lauf_tempo: pace((a.ziel_lauf_min * 60) / a.rennen_lauf_km) + ' /km', kh: a.kh_g_h_min + '–' + a.kh_g_h_max + ' g/h', korridor: Math.round(a.rad_if_min * 100) + '–' + Math.round(a.rad_if_max * 100) + ' % FTP' }];
  },
});

dash.calc('schlafmuster', {
  title: 'Schlafrhythmus',
  description: 'Über deine letzten 14 und 28 Nächte mit Daten: Dauer, Bedarf, Regelmäßigkeit (Standardabweichung) und Social Jetlag nach Wittmann et al. 2006.',
  inputs: ['erholung'],
  fn: (erholung) => {
    const N = erholung.filter((r) => r.schlaf_h != null);
    const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
    const sd = (v) => { const m = mean(v); return v.length > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)) : null; };
    const hm = (h) => { if (h == null) return null; const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    const uhr = (h) => (h == null ? null : hm(((h % 24) + 24) % 24));
    const de = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + '.';
    return [14, 28].map((n) => {
      const R = N.slice(-n), dur = mean(R.map((r) => r.schlaf_h)), need = mean(R.map((r) => r.bedarf_h));
      const U = R.filter((r) => r.start_h != null && r.ende_h != null); /* Nächte mit Uhrzeiten – manche Uhren liefern nur die Dauer */
      const mid = (r) => (r.start_h + r.ende_h) / 2, frei = U.filter((r) => ['Sa', 'So'].includes(r.wtag)), werk = U.filter((r) => !['Sa', 'So'].includes(r.wtag));
      const sjl = frei.length >= 2 && werk.length >= 3 ? Math.abs(mean(frei.map(mid)) - mean(werk.map(mid))) : null;
      return { id: String(n), naechte: R.length, zeitraum: R.length ? de(R[0].date) + '–' + de(R[R.length - 1].date) : '–', schlaf_hm: hm(dur), bedarf_hm: hm(need), defizit_h: dur == null ? null : +Math.max(0, need - dur).toFixed(2), defizit_hm: dur == null ? null : hm(Math.max(0, need - dur)), leistung_pct: dur ? Math.round((100 * dur) / need) : null, einschlaf: uhr(mean(U.map((r) => r.start_h))), aufwach: uhr(mean(U.map((r) => r.ende_h))), einschlaf_h: U.length ? +mean(U.map((r) => r.start_h)).toFixed(2) : null, aufwach_h: U.length ? +mean(U.map((r) => r.ende_h)).toFixed(2) : null, sd_einschlaf_min: U.length > 1 ? Math.round(60 * sd(U.map((r) => r.start_h))) : null, sd_aufwach_min: U.length > 1 ? Math.round(60 * sd(U.map((r) => r.ende_h))) : null, social_jetlag_h: sjl == null ? null : +sjl.toFixed(2), social_jetlag_hm: hm(sjl), effizienz_pct: Math.round(mean(R.map((r) => r.effizienz_pct).filter((v) => v != null)) || 0) || null, tief_pct: Math.round(mean(R.map((r) => r.tief_pct).filter((v) => v != null)) || 0) || null, rem_pct: Math.round(mean(R.map((r) => r.rem_pct).filter((v) => v != null)) || 0) || null };
    });
  },
});

dash.calc('einheiten_check', {
  title: 'Einheiten-Check',
  description: 'Je Rad- und Laufeinheit aus den Sekundendaten: Intensität im 3-Zonen-Modell, Normalized Power, Variabilität, Decoupling und ein Befund, ob der Reiz zur Einheit passt.',
  inputs: ['analysen', 'belastung', 'fueling'],
  fn: (analysen, belastung, fueling) => {
    const B = new Map(belastung.map((b) => [b.id, b])), F = new Map(fueling.map((x) => [x.id, x]));
    const f = (x, n = 1) => (x == null ? '–' : x.toFixed(n).replace('.', ','));
    return analysen.filter((a) => !a.leer).map((a) => {
      const b = B.get(a.id) || {}, fu = F.get(a.id);
      const kenn = a.sport === 'rad' && a.np ? 'NP ' + a.np + ' W · IF ' + f(a.if, 2) + ' · VI ' + f(a.vi, 2) : a.z1_pct + ' % unter VT1' + (a.schnell_min ? ' · ' + a.schnell_min + ' min schnell' : '');
      return Object.assign({}, a, {
        datum: a.date.slice(8, 10) + '.' + a.date.slice(5, 7) + '.', sportart: a.sport === 'rad' ? 'Rad' : 'Laufen', dauer: b.dauer || Math.floor(a.min / 60) + ':' + String(a.min % 60).padStart(2, '0'), tss: b.tss != null ? b.tss : a.tss,
        kenn, dec_txt: a.decoupling_pct == null ? '–' : (a.decoupling_pct <= 0 ? '≤ 0' : f(a.decoupling_pct)) + ' %', kh_g_h: fu && fu.g_h != null ? fu.g_h : null,
        typ_txt: { qualitaet: 'Qualität', renntempo: 'Renntempo', grauzone: 'Grauzone', locker: a.ego ? 'Locker + Spitzen' : 'Locker', gemischt: 'Gemischt' }[a.typ] || a.typ,
      });
    }).sort((x, y) => ((x.start || x.date) < (y.start || y.date) ? 1 : -1));
  },
});

dash.calc('lauf_wochen', {
  title: 'Laufkilometer je Woche',
  description: 'Laufkilometer je Kalenderwoche (Mo–So) der letzten 16 Wochen, einschließlich der Laufabschnitte von Wettkämpfen.',
  inputs: ['garmin_einheiten'],
  fn: (garmin_einheiten) => {
    const RUN = ['running', 'treadmill_running', 'trail_running'], DAY = 864e5;
    const today = new Date().toLocaleDateString('sv-SE'), t = Date.parse(today), mon = t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
    const iso = (x) => new Date(x).toISOString().slice(0, 10);
    const kw = (m) => { const d = new Date(Date.parse(m) + 3 * DAY); return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY / 7) + 1; };
    const runs = garmin_einheiten.filter((e) => RUN.includes(e.type) && !e.is_parent && +e.dist_m > 0);
    const out = [];
    for (let k = 15; k >= 0; k--) {
      const von = iso(mon - k * 7 * DAY), bis = iso(mon - k * 7 * DAY + 6 * DAY), R = runs.filter((e) => e.date >= von && e.date <= bis);
      out.push({ woche: von, kw: 'KW ' + kw(von), km: +(R.reduce((s, e) => s + +e.dist_m, 0) / 1000).toFixed(1), laeufe: R.length, laengster: +(Math.max(0, ...R.map((e) => +e.dist_m)) / 1000).toFixed(1), aktuell: k === 0 });
    }
    return out;
  },
});

dash.calc('laufwaechter', {
  title: 'Lauf-Belastungswächter',
  description: 'Laufkilometer der Woche gegen deinen 4-Wochen-Schnitt und die Steigerungsgrenze aus dem Profil, dazu Schmerzsignale aus dem Check-in und die Schrittfrequenz – als Ampel gegen Überlastung.',
  inputs: ['lauf_wochen', 'garmin_einheiten', 'befinden', 'athlet', 'lauf'],
  fn: (lauf_wochen, garmin_einheiten, befinden, athlet, lauf) => {
    const a = athlet[0], DAY = 864e5, RUN = ['running', 'treadmill_running', 'trail_running'], ORTE = ['schienbein', 'knie', 'achilles', 'fuss', 'huefte'];
    const today = new Date().toLocaleDateString('sv-SE'), t = Date.parse(today), iso = (x) => new Date(x).toISOString().slice(0, 10);
    const f = (x, n = 0) => (x == null ? '–' : x.toFixed(n).replace('.', ','));
    const W = lauf_wochen, cur = W[W.length - 1], prev4 = W.slice(-5, -1), chronic = prev4.reduce((s, w) => s + w.km, 0) / 4;
    const base = W.slice(0, -5), baseKm = base.length ? base.reduce((s, w) => s + w.km, 0) / base.length : 0;
    const runs = garmin_einheiten.filter((e) => RUN.includes(e.type) && !e.is_parent && +e.dist_m > 0);
    const km7 = runs.filter((e) => e.date > iso(t - 7 * DAY) && e.date <= today).reduce((s, e) => s + +e.dist_m, 0) / 1000;
    const ramp = a.lauf_rampe_max_pct / 100, neu = chronic < 8;
    const budget = neu ? Math.max(10, 0.5 * baseKm) : chronic * (1 + ramp), ratio = chronic >= 8 ? km7 / chronic : null;
    // Schmerz an Laufstrukturen in den letzten 7 Tagen (Check-in)
    const P = befinden.filter((b) => b.date > iso(t - 7 * DAY) && b.schmerz > 0 && ORTE.includes(b.schmerz_ort));
    const pmax = P.reduce((m, b) => (b.schmerz > m.schmerz ? b : m), { schmerz: 0 });
    // Laufen an aufeinanderfolgenden Tagen bis heute
    const tage = new Set(runs.map((e) => e.date)); let folge = 0;
    for (let d = tage.has(today) ? t : t - DAY; tage.has(iso(d)); d -= DAY) folge++;
    const K = lauf.filter((r) => r.kadenz).slice(-5).map((r) => r.kadenz).sort((x, y) => x - y), kad = K.length ? K[K.length >> 1] : null;
    let ampel = 'gruen', titel, text;
    if (pmax.schmerz >= 3) { ampel = 'rot'; titel = 'Laufpause'; text = 'Schmerz ' + pmax.schmerz + '/10 am ' + pmax.ort_txt + ' (' + pmax.datum + '). Erst wieder laufen, wenn der Alltag schmerzfrei ist – Rad und Schwimmen halten die Fitness.'; }
    else if (ratio != null && ratio > 1.3) { ampel = 'rot'; titel = 'Steigerung zu steil'; text = 'Letzte 7 Tage ' + f(km7, 1) + ' km = +' + Math.round(100 * (ratio - 1)) + ' % zu deinem 4-Wochen-Schnitt (' + f(chronic, 1) + ' km). In einer großen Studie gingen Steigerungen über 30 % mit mehr Laufverletzungen einher.'; }
    else if (cur.km > budget * 1.15) { ampel = 'rot'; titel = 'Wochenbudget überschritten'; text = 'Diese Woche ' + f(cur.km, 1) + ' km bei einem Budget von ' + f(budget) + ' km.'; }
    else if (pmax.schmerz > 0 || (ratio != null && ratio > 1 + ramp) || cur.km > budget || folge >= 3 || (kad && kad < a.kadenz_ziel_spm - 5)) {
      ampel = 'gelb';
      titel = pmax.schmerz > 0 ? 'Leichtes Schmerzsignal' : ratio != null && ratio > 1 + ramp ? 'Steigerung über ' + a.lauf_rampe_max_pct + ' %' : cur.km > budget ? 'Budget erreicht' : folge >= 3 ? folge + ' Lauftage am Stück' : 'Schrittfrequenz niedrig';
      text = pmax.schmerz > 0 ? 'Schmerz ' + pmax.schmerz + '/10 am ' + pmax.ort_txt + ' in den letzten 7 Tagen – Umfang halten, nicht steigern, auf weichem Untergrund laufen.' : ratio != null && ratio > 1 + ramp ? 'Letzte 7 Tage ' + f(km7, 1) + ' km = +' + Math.round(100 * (ratio - 1)) + ' % zum 4-Wochen-Schnitt. Den Rest der Woche lieber aufs Rad verlagern.' : cur.km > budget ? 'Diese Woche ' + f(cur.km, 1) + ' von ' + f(budget) + ' km – für heute reicht es.' : folge >= 3 ? 'Knochen und Sehnen erholen sich langsamer als die Ausdauer: ein Tag ohne Laufen entlastet das Schienbein.' : 'Median deiner letzten ' + K.length + ' Läufe: ' + kad + ' statt ' + a.kadenz_ziel_spm + ' Schritte/min – kürzere, schnellere Schritte senken die Stoßbelastung.';
    } else { titel = neu ? 'Wiedereinstieg' : 'Laufbelastung im Rahmen'; text = neu ? 'Nach der Pause mit höchstens ' + f(budget) + ' km pro Woche starten (halber früherer Schnitt) und danach um ' + a.lauf_rampe_max_pct + ' % pro Woche steigern.' : 'Diese Woche ' + f(cur.km, 1) + ' von ' + f(budget) + ' km. Der 4-Wochen-Schnitt liegt bei ' + f(chronic, 1) + ' km.'; }
    const pause = ampel === 'rot' && pmax.schmerz >= 3, rest = ampel === 'rot' ? 0 : Math.max(0, Math.round(budget - cur.km));
    return [{ ampel, titel, text, modus: neu ? 'wiedereinstieg' : 'normal', kachel_wert: pause ? 'Pause' : String(rest), kachel_u: pause ? '' : 'km', kachel_sub: pause ? 'Schmerzsignal im Check-in' : ampel === 'rot' ? titel : 'noch frei diese Woche', woche_km: cur.km, woche_txt: f(cur.km, 1), budget_km: Math.round(budget), rest_km: Math.max(0, Math.round(budget - cur.km)), chronic_km: +chronic.toFixed(1), chronic_txt: f(chronic, 1), km7: +km7.toFixed(1), km7_txt: f(km7, 1), ratio: ratio == null ? null : +ratio.toFixed(2), ratio_txt: ratio == null ? '–' : (ratio >= 1 ? '+' : '−') + Math.abs(Math.round(100 * (ratio - 1))) + ' %', kadenz: kad, kadenz_ziel: a.kadenz_ziel_spm, folgetage: folge, schmerz_max: pmax.schmerz, ramp_pct: a.lauf_rampe_max_pct }];
  },
});

dash.calc('gewicht', {
  title: 'Gewicht',
  description: 'Gewichtseinträge aus Garmin Connect mit 7-Tage-Mittel und Abstand zum Referenzgewicht der Trainingsphase.',
  inputs: ['garmin_gewicht', 'athlet'],
  fn: (garmin_gewicht, athlet) => {
    const a = athlet[0], R = garmin_gewicht.filter((r) => +r.kg > 30 && r.date).sort((x, y) => (x.date < y.date ? -1 : 1));
    return R.map((r) => {
      const w = R.filter((x) => x.date <= r.date && Date.parse(r.date) - Date.parse(x.date) < 7 * 864e5).map((x) => +x.kg), m = w.reduce((s, x) => s + x, 0) / w.length;
      return { date: r.date, datum: r.date.slice(8, 10) + '.' + r.date.slice(5, 7) + '.' + r.date.slice(2, 4), kg: +r.kg, mittel7: +m.toFixed(1), fett_pct: r.fett_pct == null ? null : +r.fett_pct, diff_ref: +(m - a.gewicht_ref_kg).toFixed(1) };
    });
  },
});

dash.calc('gewicht_stand', {
  title: 'Gewicht & W/kg',
  description: 'Letzte Messung, 7-Tage-Mittel und welche Watt pro Kilo daraus folgen – alle W/kg im Dashboard rechnen mit dem Referenzgewicht.',
  inputs: ['gewicht', 'athlet', 'ftp'],
  fn: (gewicht, athlet, ftp) => {
    const a = athlet[0], last = gewicht[gewicht.length - 1], today = new Date().toISOString().slice(0, 10);
    const f = (x, n = 1) => (x == null ? '–' : x.toFixed(n).replace('.', ','));
    const alt = last ? Math.round((Date.parse(today) - Date.parse(last.date)) / 864e5) : null;
    const frisch = alt != null && alt <= 14, diff = last ? last.mittel7 - a.gewicht_ref_kg : null;
    const p20 = (ftp.find((x) => x.id === 'p20') || {}).watt;
    const hinweis = !last ? 'Noch keine Gewichtseinträge in Garmin Connect.' : !frisch ? 'Letzte Messung vor ' + alt + ' Tagen – W/kg rechnen mit dem Referenzgewicht ' + a.gewicht_ref_kg + ' kg.' : Math.abs(diff) >= 1.5 ? 'Dein 7-Tage-Mittel liegt ' + f(Math.abs(diff)) + ' kg ' + (diff > 0 ? 'über' : 'unter') + ' der Referenz – W/kg bleiben bei ' + a.gewicht_ref_kg + ' kg, damit sich Werte nicht mischen.' : 'Gewicht nahe deiner Referenz von ' + a.gewicht_ref_kg + ' kg.';
    const status = !last ? 'keine' : !frisch ? 'alt' : Math.abs(diff) >= 1.5 ? 'abweichung' : 'ok';
    return [{ status, letzte_kg: last ? f(last.kg) : '–', letzte_datum: last ? last.datum : '–', tage_her: alt, frisch, mittel7: last ? f(last.mittel7) : '–', ref_kg: a.gewicht_ref_kg, diff_txt: diff == null ? '–' : (diff > 0 ? '+' : diff < 0 ? '−' : '±') + f(Math.abs(diff)) + ' kg', wkg_ref: f(a.ftp_ref_w / a.gewicht_ref_kg, 2), wkg_ist: last ? f(a.ftp_ref_w / last.mittel7, 2) : '–', wkg_daten: p20 ? f(p20 / a.gewicht_ref_kg, 2) : '–', hinweis, messungen: gewicht.length }];
  },
});

dash.calc('ernaehrung', {
  title: 'Ernährung je Tag',
  description: 'Protokollierte Mahlzeiten aus Garmin Connect: Kohlenhydrate und Eiweiß pro Kilo Referenzgewicht gegen die Spannen, die zum Trainingsumfang des Tages passen.',
  inputs: ['garmin_ernaehrung', 'belastung', 'athlet'],
  fn: (garmin_ernaehrung, belastung, athlet) => {
    const a = athlet[0], kg = a.gewicht_ref_kg, h = {};
    belastung.forEach((b) => { h[b.date] = (h[b.date] || 0) + b.min / 60; });
    const f = (x) => x.toFixed(1).replace('.', ',');
    return garmin_ernaehrung.filter((r) => r.eintraege > 0).sort((x, y) => (x.date < y.date ? -1 : 1)).map((r) => {
      const th = h[r.date] || 0, [lo, hi] = th < 0.5 ? [3, 5] : th < 1.5 ? [5, 7] : th < 3.5 ? [6, 10] : [8, 12]; // g/kg/Tag nach Burke et al. 2011
      const khkg = r.kh_g / kg, ekg = r.eiweiss_g / kg;
      return { date: r.date, datum: r.date.slice(8, 10) + '.' + r.date.slice(5, 7) + '.', kcal: r.kcal, kh_g: r.kh_g, kh_gkg: +khkg.toFixed(1), kh_txt: f(khkg), eiweiss_g: r.eiweiss_g, eiweiss_gkg: +ekg.toFixed(1), eiweiss_txt: f(ekg), fett_g: r.fett_g, training_h: +th.toFixed(1), kh_lo: lo, kh_hi: hi, kh_ziel: lo + '–' + hi + ' g/kg', kh_lage: khkg < lo ? 'unter' : khkg > hi ? 'über' : 'im', eiweiss_lage: ekg < 1.2 ? 'unter' : ekg > 2 ? 'über' : 'im', eintraege: r.eintraege };
    });
  },
});

dash.calc('fueling', {
  title: 'Fueling lange Einheiten',
  description: 'Kohlenhydrate pro Stunde in Radeinheiten ab 90 min und Läufen ab 75 min – aus Garmin-Ernährungseinträgen im Zeitfenster der Einheit oder deinem Eintrag.',
  inputs: ['belastung', 'garmin_einheiten', 'garmin_ernaehrung', 'fueling_log', 'athlet'],
  fn: (belastung, garmin_einheiten, garmin_ernaehrung, fueling_log, athlet) => {
    const a = athlet[0], E = new Map(garmin_einheiten.map((e) => [e.id, e])), M = new Map(fueling_log.map((r) => [String(r.id), r]));
    const timed = []; garmin_ernaehrung.forEach((r) => (r.zeiten || []).forEach(([t, g]) => timed.push([Date.parse(t + ':00Z'), +g])));
    return belastung.filter((b) => !b.eigen && ((b.sport === 'bike' && b.min >= 90) || (b.sport === 'run' && b.min >= 75))).slice(-24).reverse().map((b) => {
      const e = E.get(b.id) || {}, man = M.get(String(b.id)), h = b.min / 60;
      let g = null, quelle = null;
      if (man && +man.kh_g >= 0) { g = +man.kh_g; quelle = 'eingetragen'; }
      else if (e.start && timed.length) {
        const t0 = Date.parse(e.start + ':00Z') - 15 * 60e3, t1 = t0 + (+e.dur_s || b.min * 60) * 1000 + 30 * 60e3;
        const s = timed.filter(([t]) => t >= t0 && t <= t1).reduce((x, [, v]) => x + v, 0);
        if (s > 0) { g = s; quelle = 'Garmin'; }
      }
      const [lo, hi] = b.sport === 'bike' ? [a.kh_g_h_min, a.kh_g_h_max] : [60, 90];
      const gh = g == null ? null : Math.round(g / h), sw = +e.schweiss_ml > 0 ? Math.round(+e.schweiss_ml / h) : null;
      return { id: b.id, date: b.date, datum: b.datum, sport: b.sport, sportart: b.sportart, dauer: b.dauer, min: b.min, kh_g: g, quelle: quelle || 'fehlt', g_h: gh, g_h_txt: gh == null ? '–' : gh + ' g/h', ziel: lo + '–' + hi + ' g/h', lo, hi, lage: gh == null ? 'fehlt' : gh < lo ? 'unter' : gh > hi ? 'über' : 'im', schweiss_ml_h: sw, schweiss_txt: sw == null ? '–' : '≈ ' + (Math.round(sw / 50) * 50) + ' ml/h' };
    });
  },
});

dash.calc('schwimmen', {
  title: 'Schwimmeinheiten',
  description: 'Je Schwimmeinheit: Tempo pro 100 m (Bewegungszeit), Anteil an deiner CSS, SWOLF, Zugfrequenz, Strecke pro Zug und Stroke-Index nach Costill et al. 1985.',
  inputs: ['garmin_einheiten', 'athlet'],
  fn: (garmin_einheiten, athlet) => {
    const a = athlet[0], css = a.css_s_100m;
    const mmss = (s) => { if (s == null || !isFinite(s)) return '–'; const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
    const f = (x, n = 1) => (x == null ? '–' : x.toFixed(n).replace('.', ','));
    return garmin_einheiten.filter((e) => ['lap_swimming', 'open_water_swimming', 'swimming'].includes(e.type) && +e.dist_m >= 200 && (+e.moving_s || +e.dur_s) >= 60).map((e) => {
      const sec = +e.moving_s || +e.dur_s, v = +e.dist_m / sec, pace = 100 / v, pool = +e.pool_m > 0 ? (+e.pool_m > 100 ? +e.pool_m / 100 : +e.pool_m) : null;
      const freiwasser = e.type === 'open_water_swimming' || (!pool && !!e.parent_id), plaus = pace > css / 1.15;
      const pct = Math.round((100 * css) / pace), cad = +e.swim_cad || null, dps = cad ? (v * 60) / cad : +e.zug_m || null;
      const zone = !plaus ? 'unplausibel' : pct < 90 ? 'locker' : pct < 97 ? 'Ausdauer' : pct <= 103 ? 'Schwelle' : 'schnell';
      return {
        id: e.id, date: e.date, datum: e.date.slice(8, 10) + '.' + e.date.slice(5, 7) + '.', art: freiwasser ? 'Freiwasser' : pool ? 'Becken ' + pool + ' m' : 'Becken', freiwasser, bahn_m: pool, m: Math.round(+e.dist_m), km: +(e.dist_m / 1000).toFixed(2), km_txt: f(e.dist_m / 1000, 1),
        dauer: sec >= 3600 ? mmss(sec / 60) + ' h' : Math.round(sec / 60) + ' min', pace_s: +pace.toFixed(1), pace_txt: mmss(pace), css_pct: pct, zone, plausibel: plaus,
        swolf: pool && +e.swolf > 0 ? Math.round(+e.swolf) : null, zuege_min: cad ? Math.round(cad) : null, dps_m: dps ? +dps.toFixed(2) : null, dps_txt: dps ? f(dps, 2) : '–', si: dps ? +(v * dps).toFixed(2) : null, si_txt: dps ? f(v * dps, 2) : '–',
        hf: +e.avg_hr || null, fs100: +e.fs100 > 0 ? mmss(+e.fs100) : '–', fs400: +e.fs400 > 0 ? mmss(+e.fs400) : '–', multisport: !!e.parent_id,
      };
    }).sort((x, y) => (x.date < y.date ? -1 : 1));
  },
});

dash.calc('schwimm_wochen', {
  title: 'Schwimmumfang je Woche',
  description: 'Kilometer, Einheiten und mittleres Tempo (Median der plausiblen Einheiten) je Kalenderwoche.',
  inputs: ['schwimmen', 'athlet'],
  fn: (schwimmen, athlet) => {
    const css = athlet[0].css_s_100m, W = {};
    const monday = (d) => { const t = Date.parse(d), wd = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - wd * 864e5).toISOString().slice(0, 10); };
    const kw = (m) => { const t = new Date(Date.parse(m) + 3 * 864e5); return Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 / 7) + 1; };
    schwimmen.forEach((s) => { const w = monday(s.date); (W[w] = W[w] || { km: 0, n: 0, p: [] }); W[w].km += s.km; W[w].n++; if (s.plausibel) W[w].p.push(s.pace_s); });
    const mmss = (x) => Math.floor(x / 60) + ':' + String(Math.round(x % 60)).padStart(2, '0');
    return Object.keys(W).sort().map((m) => { const w = W[m], p = w.p.sort((x, y) => x - y), med = p.length ? p[p.length >> 1] : null; return { woche: m, kw: 'KW ' + kw(m), km: +w.km.toFixed(1), einheiten: w.n, pace_s: med, pace_txt: med ? mmss(med) : '–', css_pct: med ? Math.round((100 * css) / med) : null }; });
  },
});

dash.calc('css', {
  title: 'CSS-Tests',
  description: 'Critical Swim Speed aus deinen Testzeiten über 400 m und 200 m: CSS = 200 m / (T400 − T200).',
  inputs: ['css_tests', 'athlet'],
  fn: (css_tests, athlet) => {
    const mmss = (s) => { const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
    return css_tests.filter((t) => +t.t400_s > +t.t200_s && +t.t200_s > 60).sort((x, y) => (x.date < y.date ? -1 : 1)).map((t) => {
      const v = 200 / (t.t400_s - t.t200_s), s = 100 / v;
      return { date: t.date, datum: t.date.slice(8, 10) + '.' + t.date.slice(5, 7) + '.' + t.date.slice(2, 4), t400_txt: mmss(t.t400_s), t200_txt: mmss(t.t200_s), css_s: +s.toFixed(1), css_txt: mmss(s) + ' /100 m', aktiv: Math.abs(s - athlet[0].css_s_100m) < 0.6 };
    });
  },
});

dash.calc('rad_bedarf', {
  title: 'Watt für den Ziel-Split',
  description: 'Leistung, die das Modell nach Martin et al. 1998 für deine Rad-Zielzeit braucht, je CdA – und welcher FTP-Anteil das wäre.',
  inputs: ['athlet', 'ftp'],
  fn: (athlet, ftp) => {
    const a = athlet[0], g = 9.81, m = a.gewicht_ref_kg + a.rad_kg, v = (a.rennen_rad_km * 1000) / (a.ziel_rad_min * 60);
    const daten = (ftp.find((f) => f.id === 'p20') || {}).watt;
    return [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32].map((c) => {
      const P = (0.5 * a.luftdichte * (c / 100) * v ** 3 + a.crr * m * g * v) / a.antrieb_eta;
      return { cda: c / 100, cda_txt: (c / 100).toFixed(2).replace('.', ','), watt: Math.round(P), kmh: (v * 3.6).toFixed(1).replace('.', ','), ref_pct: Math.round((100 * P) / a.ftp_ref_w), daten_pct: daten ? Math.round((100 * P) / daten) : null, genannt_pct: Math.round((100 * P) / a.ftp_genannt_w) };
    });
  },
});

dash.calc('rennen', {
  title: 'Wettkämpfe & Koppeleinheiten',
  description: 'Multisport-Einheiten mit ihren Abschnitten: Gesamtzeit und Zeit je Disziplin.',
  inputs: ['garmin_einheiten'],
  fn: (garmin_einheiten) => {
    const hm = (s) => { if (!s) return '–'; const m = Math.round(s / 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    const kind = { open_water_swimming: 's', lap_swimming: 's', cycling: 'b', running: 'r', transition_v2: 't' };
    return garmin_einheiten.filter((e) => e.is_parent).map((p) => {
      const leg = { s: 0, b: 0, r: 0, t: 0 }, km = { s: 0, b: 0, r: 0 }, wechsel = [];
      let bike = null;
      garmin_einheiten.filter((c) => c.parent_id === p.id).sort((x, y) => ((x.start || '') < (y.start || '') ? -1 : 1)).forEach((c) => {
        const k = kind[c.type]; if (!k) return;
        leg[k] += +c.dur_s || 0;
        if (k === 't') wechsel.push(+c.dur_s || 0); else km[k] += (+c.dist_m || 0) / 1000;
        if (k === 'b' && (!bike || +c.dur_s > +bike.dur_s)) bike = c;
      });
      return {
        id: p.id, date: p.date, datum: p.date.slice(8, 10) + '.' + p.date.slice(5, 7) + '.' + p.date.slice(2, 4), name: p.name || 'Multisport', ort: (p.name || 'Multisport').replace(/\s*Multisport\s*$/i, '') || 'Multisport', jahr: p.date.slice(0, 4),
        gesamt: hm(+p.dur_s), km_txt: +p.dist_m > 0 ? (p.dist_m / 1000).toFixed(1).replace('.', ',') : '–', schwimmen: hm(leg.s), rad: hm(leg.b), lauf: hm(leg.r), wechsel: hm(leg.t),
        gesamt_s: +p.dur_s || 0, schwimmen_s: leg.s, rad_s: leg.b, lauf_s: leg.r, t1_s: wechsel[0] || 0, t2_s: wechsel.slice(1).reduce((s, x) => s + x, 0), schwimm_km: +km.s.toFixed(2), rad_km: +km.b.toFixed(1), lauf_km: +km.r.toFixed(2),
        rad_hm: bike && +bike.elev_m > 0 ? Math.round(+bike.elev_m) : null, rad_avg_w: bike && +bike.avg_w > 0 ? +bike.avg_w : null, rad_np_w: bike && +bike.np_w > 0 ? +bike.np_w : null,
      };
    }).sort((x, y) => (x.date < y.date ? 1 : -1));
  },
});

/* ===== Belastung je Disziplin, interne Last, HRV-Korridor ===== */
dash.calc('pmc_disziplin', {
  title: 'Belastung je Disziplin',
  description: 'Banister-Modell getrennt für Schwimmen, Rad, Laufen und Kraft: Fitness (CTL, 42 Tage), Ermüdung (ATL, 7 Tage), Form (TSB) und ACWR – exponentiell gewichtet 7 : 28 Tage nach Williams et al. 2017, dazu entkoppelt (7 Tage gegen die 28 Tage davor).',
  inputs: ['belastung', 'garmin_tage'],
  fn: (belastung, garmin_tage) => {
    const D = ['swim', 'bike', 'run', 'kraft', 'other'], day = {};
    belastung.forEach((b) => { if (b.sport === 'wechsel') return; const k = D.includes(b.sport) ? b.sport : 'other', t = (day[b.date] = day[b.date] || {}); t[k] = (t[k] || 0) + (+b.tss || 0); });
    const all = garmin_tage.map((d) => d.date).concat(belastung.map((b) => b.date)).filter(Boolean).sort();
    if (!all.length) return [];
    const dates = [];
    for (let t = Date.parse(all[0]); t <= Date.parse(all[all.length - 1]); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));
    const tssOf = (d, k) => (k === 'gesamt' ? D.reduce((x, j) => x + ((day[d] || {})[j] || 0), 0) : (day[d] || {})[k] || 0);
    const kC = 1 - Math.exp(-1 / 42), kA = 1 - Math.exp(-1 / 7), l7 = 2 / 8, l28 = 2 / 29, K = D.concat(['gesamt']), st = {};
    K.forEach((k) => { const seed = dates.slice(0, 42).reduce((s, d) => s + tssOf(d, k), 0) / Math.min(42, dates.length); st[k] = { ctl: seed, atl: seed, e7: seed, e28: seed, h: [], c: [] }; });
    return dates.map((d) => {
      const row = { date: d };
      K.forEach((k) => {
        const s = st[k], tss = tssOf(d, k), tsb = s.ctl - s.atl, min = k === 'gesamt' ? 10 : 4;
        s.ctl += kC * (tss - s.ctl); s.atl += kA * (tss - s.atl); s.e7 += l7 * (tss - s.e7); s.e28 += l28 * (tss - s.e28);
        s.h.push(tss); s.c.push(s.ctl);
        const n = s.h.length, a7 = s.h.slice(Math.max(0, n - 7)).reduce((x, y) => x + y, 0) / 7;
        const c28 = n >= 35 ? s.h.slice(n - 35, n - 7).reduce((x, y) => x + y, 0) / 28 : null;
        const p = k === 'gesamt' ? '' : k + '_';
        row[p + 'tss'] = Math.round(tss); row[p + 'ctl'] = +s.ctl.toFixed(1); row[p + 'atl'] = +s.atl.toFixed(1); row[p + 'tsb'] = +tsb.toFixed(1);
        row[p + 'acwr'] = s.e28 >= min ? +(s.e7 / s.e28).toFixed(2) : null;
        row[p + 'acwr_r'] = c28 != null && c28 >= min ? +(a7 / c28).toFixed(2) : null;
        row[p + 'rampe'] = n > 7 ? +(s.ctl - s.c[n - 8]).toFixed(1) : null;
      });
      return row;
    });
  },
});

dash.calc('hrv_korridor', {
  title: 'HRV-Korridor (7 Tage)',
  description: '7-Tage-Schnitt der nächtlichen HRV (ln RMSSD) gegen deinen Normalbereich (Mittel ± 0,5 SD der letzten 60 Nächte), gelesen zusammen mit dem Ruhepuls und der Trainingslast: sympathische Überlastung, parasympathische Sättigung oder parasympathische Dominanz bis hin zur Hyperaktivität bei Overreaching.',
  inputs: ['erholung', 'pmc_disziplin', 'befinden'],
  fn: (erholung, pmc, befinden) => {
    const P = new Map(pmc.map((r) => [r.date, r])), BF = befinden.slice().sort((x, y) => (x.date < y.date ? -1 : 1));
    const bf3 = (d) => { const v = BF.filter((b) => b.date <= d && Date.parse(d) - Date.parse(b.date) < 3 * 864e5 && b.basis != null).map((b) => b.z); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const TXT = {
      normal: ['Im Normalbereich', 'HRV und Ruhepuls liegen im 7-Tage-Schnitt in deinem Korridor – das autonome Nervensystem verarbeitet die Belastung.'],
      puls: ['Ruhepuls erhöht', 'Die HRV liegt noch im Korridor, aber der Ruhepuls ist im 7-Tage-Schnitt erhöht – oft das erste Zeichen von Ermüdung, Hitze, Alkohol oder einem beginnenden Infekt.'],
      sympathisch: ['Sympathische Überlastung', 'HRV unter dem Korridor bei nicht gesunkenem Ruhepuls: Der Sympathikus dominiert. Das passt zu unverarbeiteter Trainingslast, Schlafmangel, Stress oder einem Infekt.'],
      saettigung: ['Parasympathische Sättigung', 'HRV unter dem Korridor, obwohl der Ruhepuls niedrig ist: Bei sehr niedrigem Puls kann die gemessene Variabilität nicht weiter steigen. Typisch für hohe Umfänge und gute Fitness – unbedenklich, solange Leistung und Befinden stimmen.'],
      parasympathisch: ['Parasympathisch erholt', 'HRV über dem Korridor bei niedrigem Ruhepuls: hohe Vagusaktivität – das Muster guter Erholung.'],
      hyper: ['Parasympathische Hyperaktivität?', 'HRV über dem Korridor bei niedrigem Ruhepuls – aber unter hoher Trainingslast und mit sinkendem Befinden. So kann funktionelles Overreaching aussehen: Der Körper bremst. 2–3 lockere Tage, dann neu bewerten.'],
      unklar: ['Uneindeutig', 'HRV über dem Korridor, Ruhepuls aber erhöht – kein klares Muster. Ein paar Nächte abwarten.'],
    };
    let streak = { k: null, n: 0 };
    const cvs = [];
    return erholung.map((e) => {
      const zH = e.z_hrv7, zR = e.z_rhr7, p = P.get(e.date) || {}, b = bf3(e.date);
      const last = p.acwr != null && (p.acwr > 1.3 || p.tsb < -20);
      let k = null;
      if (zH != null && zR != null) {
        if (zH < -0.5) k = zR >= 0 ? 'sympathisch' : 'saettigung';
        else if (zH > 0.5) k = zR <= 0 ? (last && ((b != null && b <= -0.5) || p.tsb < -25) ? 'hyper' : 'parasympathisch') : 'unklar';
        else k = zR > 1 ? 'puls' : 'normal';
      }
      streak = k && k === streak.k ? { k, n: streak.n + 1 } : { k, n: k ? 1 : 0 };
      if (e.hrv_cv7 != null) cvs.push(e.hrv_cv7);
      const ref = cvs.slice(-61, -1).sort((x, y) => x - y), cvMed = ref.length >= 14 ? ref[ref.length >> 1] : null;
      const [titel, text] = k ? TXT[k] : ['Basis entsteht', 'Für den Korridor braucht die App mindestens 14 Nächte mit HRV.'];
      return {
        date: e.date, datum: e.datum, hrv: e.hrv, hrv7: e.hrv7, lo: e.hrv_lo, hi: e.hrv_hi, basis: e.hrv_basis, z_hrv7: zH, z_rhr7: zR, rhr7: e.rhr7, rhr_basis: e.rhr_basis,
        klasse: k, titel, text, tage: streak.n, cv7: e.hrv_cv7, cv_basis: cvMed, cv_hoch: cvMed != null && e.hrv_cv7 != null && e.hrv_cv7 > Math.max(4, 1.5 * cvMed),
        last_hoch: last, acwr: p.acwr == null ? null : p.acwr, tsb: p.tsb == null ? null : p.tsb, befinden_z: b == null ? null : +b.toFixed(2),
      };
    });
  },
});

dash.calc('last_bilanz', {
  title: 'Interne gegen externe Last',
  description: 'Externe Last = geleistete Trainingsarbeit (ACWR und Form, je Disziplin). Interne Last = Reaktion des Körpers: HRV und Ruhepuls im 7-Tage-Schnitt sowie Schlaf gegen deine Basis. Hohe externe bei ruhiger interner Last spricht für muskulär-periphere Ermüdung, hohe interne Last für systemische (autonome) Ermüdung.',
  inputs: ['pmc_disziplin', 'erholung', 'hrv_korridor'],
  fn: (pmc, erholung, korr) => {
    const E = new Map(erholung.map((e) => [e.date, e])), K = new Map(korr.map((k) => [k.date, k]));
    const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const NAME = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen', kraft: 'Kraft' };
    const sleep = []; // z_schlaf der letzten 7 Nächte
    return pmc.map((p) => {
      const e = E.get(p.date), k = K.get(p.date);
      if (e && e.z_schlaf != null) sleep.push([p.date, e.z_schlaf]);
      while (sleep.length && Date.parse(p.date) - Date.parse(sleep[0][0]) >= 7 * 864e5) sleep.shift();
      const parts = [];
      if (e && e.z_hrv7 != null) parts.push(-e.z_hrv7);
      if (e && e.z_rhr7 != null) parts.push(e.z_rhr7);
      if (sleep.length >= 3) parts.push(-mean(sleep.map((x) => x[1])) * 0.7);
      const intern = parts.length >= 2 ? Math.max(-3, Math.min(3, mean(parts))) : null; // + = mehr innere Belastung
      const ext = p.acwr; // 1 = gewohnte Last
      const extZ = ext == null ? null : Math.max(-3, Math.min(3, (ext - 1) / 0.2));
      const disz = ['swim', 'bike', 'run', 'kraft'].map((d) => ({ d, acwr: p[d + '_acwr'], atl: p[d + '_atl'] || 0 })).filter((x) => x.acwr != null && x.atl >= 3);
      const top = disz.slice().sort((a, b) => b.acwr - a.acwr)[0] || null;
      const hoch = ext != null && (ext > 1.3 || p.tsb < -25), niedrig = ext != null && ext < 0.8;
      let typ = null;
      if (intern != null && ext != null) {
        if (hoch && intern >= 0.6) typ = 'systemisch';
        else if (hoch) typ = 'muskulaer';
        else if (intern >= 0.75) typ = 'ausserhalb';
        else if (intern <= -0.5 && !hoch) typ = 'frisch';
        else typ = 'balance';
      }
      const lokal = top && top.acwr > 1.4 ? top : null;
      const T = {
        systemisch: ['Systemische Ermüdung', 'Hohe Trainingslast, und sie kommt innen an: HRV, Ruhepuls oder Schlaf weichen deutlich ab. Jetzt erholen – Intensität streichen, Umfang senken, früh schlafen.'],
        muskulaer: ['Ermüdung eher muskulär', 'Die Trainingslast liegt über deinem Gewohnten, das Nervensystem bleibt aber ruhig. Die Ermüdung sitzt eher in Muskeln, Sehnen und Speichern als im System' + (lokal ? ' – vor allem durch ' + NAME[lokal.d] + ' (ACWR ' + lokal.acwr.toFixed(2).replace('.', ',') + ').' : '.') + ' Andere Disziplinen locker sind möglich.'],
        ausserhalb: ['Innere Last ohne Trainingsgrund', 'HRV, Ruhepuls oder Schlaf zeigen Belastung, obwohl das Training im Rahmen ist – Stress, Schlafmangel, Reisen, Alkohol oder ein Infekt? Heute eher locker.'],
        frisch: ['Frisch', 'Trainingslast im Rahmen und der Körper ist gut erholt – Spielraum für Qualität oder einen Belastungsschritt.'],
        balance: ['Im Gleichgewicht', 'Trainingslast und Reaktion des Körpers passen zusammen.'],
      };
      const [titel, text] = typ ? T[typ] : ['Noch zu wenig Daten', 'Für den Vergleich braucht die App Trainingslast und HRV mit Basis.'];
      return { date: p.date, ext, ext_z: extZ == null ? null : +extZ.toFixed(2), intern: intern == null ? null : +intern.toFixed(2), tsb: p.tsb, typ, titel, text, treiber: top ? top.d : null, treiber_txt: top ? NAME[top.d] : null, treiber_acwr: top ? top.acwr : null, lokal: lokal ? lokal.d : null, para: k ? k.klasse : null };
    });
  },
});

/* ===== VO2max-Schätzung und Fitness-Alter ===== */
dash.calc('vo2max', {
  title: 'VO2max-Schätzung je Einheit',
  description: 'Läufe ab 20 min und Radeinheiten ab 30 min mit gleichmäßigem Puls: Sauerstoffbedarf aus Tempo bzw. Leistung (ACSM-Gleichungen), geteilt durch den Anteil der Herzfrequenzreserve (Swain & Leutholtz 1997).',
  inputs: ['garmin_einheiten', 'garmin_tage', 'athlet'],
  fn: (E, T, athlet) => {
    const a = athlet[0], max = a.hf_max;
    const R = T.filter((d) => +d.rhr > 25 && +d.rhr < 110).map((d) => [d.date, +d.rhr]).sort((x, y) => (x[0] < y[0] ? -1 : 1));
    const rest = (date) => { const v = R.filter(([d]) => d <= date && Date.parse(date) - Date.parse(d) < 30 * 864e5).map((x) => x[1]).sort((x, y) => x - y); return v.length >= 5 ? v[v.length >> 1] : null; };
    const RUN = ['running', 'treadmill_running', 'track_running'], BIKE = ['cycling', 'road_biking', 'indoor_cycling', 'virtual_ride', 'gravel_cycling'];
    const out = [];
    E.forEach((e) => {
      if (e.is_parent || !(+e.avg_hr > 0)) return;
      const run = RUN.includes(e.type), bike = BIKE.includes(e.type);
      if (!run && !bike) return;
      const sec = +e.moving_s || +e.dur_s, r = rest(e.date);
      if (!r || !(max > r + 40)) return;
      const hrr = (+e.avg_hr - r) / (max - r);
      let vo2 = null;
      if (run) {
        const v = (+e.gap_speed || +e.speed) * 60; // m/min
        if (sec < 1200 || !(v >= 134 && v <= 400) || hrr < 0.6 || hrr > 0.9) return;
        vo2 = 3.5 + (0.2 * v) / hrr; // VO2R = 0,2·v, VO2max = 3,5 + VO2R / %HRR
      } else {
        const w = +e.avg_w;
        if (sec < 1800 || !(w > 60) || hrr < 0.55 || hrr > 0.9) return;
        vo2 = 3.5 + ((10.8 * w) / a.gewicht_ref_kg + 3.5) / hrr; // ACSM Rad: VO2 = 10,8·W/kg + 7
      }
      if (vo2 >= 20 && vo2 <= 90) out.push({ id: e.id, date: e.date, sport: run ? 'run' : 'bike', vo2: +vo2.toFixed(1), hrr_pct: Math.round(100 * hrr), ruhepuls: r });
    });
    return out.sort((x, y) => (x.date < y.date ? -1 : 1));
  },
});

dash.calc('fitness_alter', {
  title: 'Fitness-Alter',
  description: 'Dein Alter, verschoben um die Wirkung deiner Messwerte auf das Sterberisiko – umgerechnet in Lebensjahre (das Risiko verdoppelt sich etwa alle 8 Jahre): VO2max gegen den Schnitt deiner Altersgruppe (HUNT3), Ruhepuls, Intensitätsminuten, Schlafdauer und -regelmäßigkeit, Schritte, Körperfett bzw. BMI und HRV. Wöchentlich über 12 Monate, dazu das Alterungstempo.',
  inputs: ['vo2max', 'garmin_tage', 'garmin_gewicht', 'erholung', 'athlet'],
  fn: (V, T, G, E, athlet) => {
    const a = athlet[0];
    if (!a.geburtsjahr || !a.geschlecht) return [{ status: 'profil' }];
    const DAY = 864e5, sex = a.geschlecht;
    const NORM = { m: [[25, 54], [35, 49], [45, 47], [55, 42], [65, 39], [75, 34]], w: [[25, 43], [35, 40], [45, 38], [55, 34], [65, 31], [75, 27]] };
    const tab = sex === 'd' ? NORM.m.map(([x, y], i) => [x, (y + NORM.w[i][1]) / 2]) : NORM[sex] || NORM.m;
    const norm = (age) => { // Mittelwert der Altersgruppe, linear zwischen den Gruppenmitten
      if (age <= tab[0][0]) return tab[0][1] + ((tab[0][0] - age) * (tab[0][1] - tab[1][1])) / 10;
      for (let i = 1; i < tab.length; i++) if (age <= tab[i][0]) return tab[i - 1][1] + ((age - tab[i - 1][0]) * (tab[i][1] - tab[i - 1][1])) / 10;
      const n = tab.length - 1; return tab[n][1] - ((age - tab[n][0]) * (tab[n - 1][1] - tab[n][1])) / 10;
    };
    const alterFuer = (vo2) => { let lo = -40, hi = 120; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (norm(m) > vo2) lo = m; else hi = m; } return (lo + hi) / 2; };
    const kurve = tfKurve, K = TF_FA;
    const med = (v) => { const s = v.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
    const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
    const sd = (v) => { const m = mean(v); return v.length > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)) : null; };
    // Rad-Schätzungen liegen meist unter Lauf-Werten (weniger aktive Muskelmasse) – persönlicher Faktor aus beiden, sonst 7 %
    const runV = V.filter((v) => v.sport === 'run').map((v) => v.vo2), bikeV = V.filter((v) => v.sport === 'bike').map((v) => v.vo2);
    const fakt = runV.length >= 5 && bikeV.length >= 5 ? Math.min(1.2, Math.max(1, med(runV) / med(bikeV))) : 1.07;
    const wert = (v) => (v.sport === 'bike' ? v.vo2 * fakt : v.vo2);
    const geb = Date.UTC(a.geburtsjahr, 6, 1);
    const last = [T.length ? T[T.length - 1].date : null, E.length ? E[E.length - 1].date : null].filter(Boolean).sort().pop();
    if (!last) return [{ status: 'daten' }];
    const im = (x) => (x == null ? null : +x);
    const rows = [];
    for (let w = 51; w >= 0; w--) {
      const D = new Date(Date.parse(last) - w * 7 * DAY).toISOString().slice(0, 10), tD = Date.parse(D), inWin = (d, n) => d <= D && tD - Date.parse(d) < n * DAY;
      const alter = (tD - geb) / (365.25 * DAY);
      if (alter < 10) continue;
      const T30 = T.filter((d) => inWin(d.date, 30)), E30 = E.filter((e) => inWin(e.date, 30));
      const rhr = med(T30.map((d) => (+d.rhr > 25 ? +d.rhr : null)));
      const v90 = V.filter((v) => inWin(v.date, 90)), alt = V.filter((v) => v.date <= D && tD - Date.parse(v.date) < 365 * DAY);
      let vo2 = null, quelle = null;
      // ohne neue Einheiten sinkt die VO2max: ab 2 Wochen Pause rund 0,25 % pro Tag, höchstens 15 % (Mujika & Padilla 2000)
      const abbau = (letzte) => 1 - Math.min(0.15, Math.max(0, (tD - Date.parse(letzte)) / DAY - 14) * 0.0025);
      if (v90.length >= 3) { const f = abbau(v90[v90.length - 1].date); vo2 = med(v90.map(wert)) * f; quelle = f < 1 ? 'pause' : 'training'; }
      else if (alt.length >= 3) { vo2 = med(alt.slice(-5).map(wert)) * abbau(alt[alt.length - 1].date); quelle = 'pause'; }
      else if (rhr && a.hf_max) { vo2 = (15.3 * a.hf_max) / rhr; quelle = 'puls'; }
      if (vo2 == null) continue;
      const T28 = T.filter((d) => inWin(d.date, 28) && (im(d.im_moderate) != null || im(d.im_vigorous) != null));
      const imWoche = T28.length >= 14 ? (T28.reduce((s, d) => s + (+d.im_moderate || 0) + 2 * (+d.im_vigorous || 0), 0) / T28.length) * 7 : null;
      const nS = E30.map((e) => e.schlaf_h).filter((x) => x != null), sh = nS.length >= 10 ? mean(nS) : null, starts = E30.map((e) => e.start_h).filter((x) => x != null);
      const schlafSd = starts.length >= 10 ? sd(starts) * 60 : null;
      const st = T30.map((d) => +d.steps).filter((x) => x > 1500), schritte = st.length >= 10 ? mean(st) : null;
      const hrvs = E30.map((e) => e.hrv).filter((x) => x > 0), hrv = hrvs.length >= 10 ? Math.exp(mean(hrvs.map(Math.log))) : null;
      const g = G.filter((x) => x.date <= D && tD - Date.parse(x.date) < 120 * DAY && +x.kg > 30).sort((x, y) => (x.date < y.date ? -1 : 1)).pop();
      const fett = g && +g.fett_pct > 3 ? +g.fett_pct : null, bmi = g && a.groesse_cm ? +g.kg / (a.groesse_cm / 100) ** 2 : a.groesse_cm ? a.gewicht_ref_kg / (a.groesse_cm / 100) ** 2 : null;
      const basis = alterFuer(vo2), met = (vo2 - norm(alter)) / 3.5;
      const F = [];
      // 1 MET mehr Fitness ≈ 13 % weniger Sterberisiko (Kodama 2009) ≈ 1,6 Lebensjahre
      F.push({ id: 'vo2', name: 'VO2max', wert: vo2, txt: vo2.toFixed(1).replace('.', ',') + ' ml/kg/min', jahre: Math.max(-10, Math.min(10, -1.6 * met)), quelle });
      if (rhr) F.push({ id: 'ruhepuls', name: 'Ruhepuls', wert: rhr, txt: Math.round(rhr) + ' bpm', jahre: kurve(K.ruhepuls, rhr) });
      if (imWoche != null) F.push({ id: 'intensitaet', name: 'Intensitätsminuten', wert: imWoche, txt: Math.round(imWoche) + ' min/Woche', jahre: kurve(K.intensitaet, imWoche) });
      if (sh != null) F.push({ id: 'schlaf', name: 'Schlafdauer', wert: sh, txt: String(Math.floor(sh)) + ':' + String(Math.round((sh % 1) * 60)).padStart(2, '0') + ' h', jahre: kurve(K.schlaf, sh) });
      if (schlafSd != null) F.push({ id: 'rhythmus', name: 'Schlafrhythmus', wert: schlafSd, txt: '± ' + Math.round(schlafSd) + ' min', jahre: kurve(K.rhythmus, schlafSd) });
      if (schritte != null) F.push({ id: 'schritte', name: 'Schritte', wert: schritte, txt: String(Math.round(schritte / 100) * 100).replace(/\B(?=(\d{3})+$)/g, '.') + ' pro Tag', jahre: kurve(K.schritte, schritte) });
      if (fett != null) F.push({ id: 'koerper', name: 'Körperfett', wert: fett, txt: fett.toFixed(1).replace('.', ',') + ' %', jahre: kurve(sex === 'w' ? K.fett_w : K.fett_m, fett) });
      else if (bmi != null) F.push({ id: 'koerper', name: 'BMI', wert: bmi, txt: bmi.toFixed(1).replace('.', ','), jahre: kurve(K.bmi, bmi) });
      if (hrv != null) { const soll = Math.log(78) - 0.025 * (Math.max(20, alter) - 20), diff = Math.log(hrv) - soll; F.push({ id: 'hrv', name: 'HRV', wert: hrv, txt: Math.round(hrv) + ' ms', jahre: kurve(K.hrv, diff), diff: +diff.toFixed(2) }); }
      const vo2J = F[0].jahre, leben = Math.max(-6, Math.min(6, F.slice(1).reduce((s, f) => s + (f.jahre || 0), 0))), summe = vo2J + leben;
      const fa = Math.max(Math.min(12, alter - 4), Math.min(alter + 25, alter + summe));
      const sdNorm = sex === 'w' ? 6.5 : 7.5, z = (vo2 - norm(alter)) / sdNorm;
      rows.push({ date: D, alter: +alter.toFixed(1), fitness_alter: +fa.toFixed(1), diff: +(fa - alter).toFixed(1), vo2: +vo2.toFixed(1), vo2_quelle: quelle, vo2_basis_alter: +basis.toFixed(1), vo2_norm: +norm(alter).toFixed(1), vo2_z: +z.toFixed(2), vo2_jahre: +vo2J.toFixed(2), leben_jahre: +leben.toFixed(2), faktoren: F.map((f) => Object.assign({}, f, { jahre: f.jahre == null ? null : +f.jahre.toFixed(2), wert: +(+f.wert).toFixed(2) })), summe: +summe.toFixed(2), rad_faktor: +fakt.toFixed(2), status: 'ok' });
    }
    if (!rows.length) return [{ status: 'daten' }];
    // Alterungstempo: Steigung des Fitness-Alters über die letzten 26 Wochen (Jahre pro Kalenderjahr)
    const R = rows.slice(-26);
    if (R.length >= 8) {
      const xs = R.map((r) => Date.parse(r.date) / (365.25 * DAY)), ys = R.map((r) => r.fitness_alter), mx = mean(xs), my = mean(ys);
      const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
      rows[rows.length - 1].tempo = +Math.max(-3, Math.min(3, slope)).toFixed(2);
    }
    return rows;
  },
});

/* ===== Saison: Countdown, Trainingsphase, Empfehlungen ===== */
dash.calc('saison', {
  title: 'Saison & Trainingsphase',
  description: 'Nächstes A-Rennen mit Countdown und Trainingsphase rückwärts vom Renntag – Übergang, Grundlage, Aufbau, Spitze, Tapering – nach Friel; Tapering-Länge nach Distanz (Bosquet et al. 2007); CTL-Prognose und Ziel-Form für den Renntag.',
  inputs: ['wettkaempfe', 'pmc', 'athlet'],
  fn: (W, pmc, athlet) => {
    const DAY = 864e5, today = new Date().toLocaleDateString('sv-SE'), t0 = Date.parse(today);
    const iso = (t) => new Date(t).toISOString().slice(0, 10), tage = (d) => Math.round((Date.parse(d) - t0) / DAY);
    const de = (d) => d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(2, 4);
    const info = (r) => { const k = tfDistanz(r.sport, r.distanz) || { name: r.distanz, lang: r.distanz, taper: 10, spitze: 10, aufbau: 6, erholung: 7, legs: [] }; return Object.assign({}, r, { kat: k, in_tagen: tage(r.datum), datum_txt: de(r.datum), art: (TF_DISTANZEN[r.sport] || {}).name + ' · ' + k.name }); };
    const R = W.map(info).sort((x, y) => (x.datum < y.datum ? -1 : 1));
    const kommend = R.filter((r) => r.in_tagen >= 0), vorbei = R.filter((r) => r.in_tagen < 0).reverse();
    const ziel = kommend.find((r) => r.prio === 'A') || null, naechstes = kommend[0] || null;
    const letztesA = vorbei.find((r) => r.prio === 'A') || null;
    const P = pmc.length ? pmc[pmc.length - 1] : { ctl: 0, atl: 0, tsb: 0 }, ctl = P.ctl;
    const lang = (k) => (k.legs || []).reduce((s, l) => s + (l.typ === 'bike' ? l.km / 30 : l.typ === 'run' ? l.km / 12 : l.typ === 'swim' ? l.km / 3.5 : 0), 0) >= 3.5; // Renndauer grob ≥ 3,5 h
    const out = { status: 'ok', heute: today, ctl: Math.round(ctl), tsb: Math.round(P.tsb), anzahl: R.length };
    // Übergang nach dem letzten A-Rennen hat Vorrang
    if (letztesA && -letztesA.in_tagen <= letztesA.kat.erholung) {
      Object.assign(out, { phase: 'uebergang', phase_txt: 'Übergang', phase_sub: 'Erholung nach ' + letztesA.name, phase_tag: -letztesA.in_tagen, phase_tage: letztesA.kat.erholung });
    }
    if (!ziel && !out.phase) Object.assign(out, { phase: naechstes ? 'ohne_a' : 'offen', phase_txt: naechstes ? 'Ohne A-Rennen' : 'Kein Ziel', phase_sub: naechstes ? 'Trage ein Hauptrennen (A) ein, dann plant die App rückwärts.' : 'Lege ein Rennen an – dann zählt die App die Tage und plant die Phasen.' });
    if (ziel) {
      const k = ziel.kat, d = ziel.in_tagen, taper = k.taper, spitze = k.spitze, aufbau = k.aufbau * 7, grund = 12 * 7;
      const g = [ // Phasen rückwärts vom Renntag
        ['rennwoche', 'Rennwoche', Math.min(7, taper)],
        ['taper', 'Tapering', Math.max(0, taper - 7)],
        ['spitze', 'Spitze', spitze],
        ['aufbau', 'Aufbau', aufbau],
        ['grundlage', 'Grundlage', grund],
      ];
      let ende = Date.parse(ziel.datum), phasen = [];
      g.forEach(([id, name, n]) => { if (n <= 0) return; const start = ende - n * DAY; phasen.push({ id, name, von: iso(start), bis: iso(ende - DAY), tage: n }); ende = start; });
      const vorStart = Math.min(t0, ende - 8 * 7 * DAY);
      if (ende > vorStart) phasen.push({ id: 'vorbereitung', name: 'Vorbereitung', von: iso(vorStart), bis: iso(ende - DAY), tage: Math.round((ende - vorStart) / DAY) });
      phasen = phasen.reverse();
      phasen.push({ id: 'rennen', name: 'Rennen', von: ziel.datum, bis: ziel.datum, tage: 1 }, { id: 'uebergang', name: 'Übergang', von: iso(Date.parse(ziel.datum) + DAY), bis: iso(Date.parse(ziel.datum) + k.erholung * DAY), tage: k.erholung });
      const akt = d === 0 ? phasen.find((p) => p.id === 'rennen') : phasen.find((p) => p.von <= today && p.bis >= today) || phasen[0];
      const tagIn = Math.round((t0 - Date.parse(akt.von)) / DAY) + 1;
      let sub = '';
      if (akt.id === 'aufbau') sub = tagIn <= akt.tage / 2 ? 'Aufbau 1' : 'Aufbau 2';
      if (akt.id === 'grundlage') sub = 'Grundlage ' + Math.min(3, Math.ceil(tagIn / 28));
      const woche = Math.ceil(tagIn / 7), entlastung = ['aufbau', 'grundlage'].includes(akt.id) && woche % 4 === 0;
      if (!out.phase) Object.assign(out, { phase: akt.id, phase_txt: sub || akt.name, phase_sub: (entlastung ? 'Entlastungswoche · ' : '') + 'Woche ' + woche + ' von ' + Math.ceil(akt.tage / 7), phase_tag: tagIn, phase_tage: akt.tage, entlastung });
      // CTL: Steigerung je Woche nach Phase, Tapering senkt die CTL um rund 10 %
      const RAMPE = { vorbereitung: [2, 4], grundlage: [3, 5], aufbau: [4, 7], spitze: [0, 3], taper: [-6, -3], rennwoche: [-6, -3], rennen: [0, 0], uebergang: [-8, -4] };
      const bisTaper = Math.max(0, (Date.parse(ziel.datum) - taper * DAY - t0) / (7 * DAY));
      const mitte = (p) => (RAMPE[p][0] + RAMPE[p][1]) / 2;
      let proj = ctl, w = 0;
      for (const ph of phasen) { if (ph.id === 'rennen' || ph.id === 'uebergang') break; const s = Math.max(Date.parse(ph.von), t0), e2 = Math.min(Date.parse(ph.bis) + DAY, Date.parse(ziel.datum)); if (e2 <= s) continue; const wk = (e2 - s) / (7 * DAY); w += wk; proj += ['taper', 'rennwoche'].includes(ph.id) ? 0 : mitte(ph.id) * wk; }
      const rennCtl = Math.round(proj * (taper >= 10 ? 0.9 : 0.94)), tsbZiel = ziel.prio === 'A' ? (lang(k) ? [15, 25] : [5, 15]) : [5, 10];
      // Wochenpunkte der CTL-Prognose: Mitte und Spanne der Rampe je Phase, im Tapering auf die Renn-CTL
      const prog = [{ date: today, ctl: Math.round(ctl), lo: Math.round(ctl), hi: Math.round(ctl) }], tTaper = Date.parse(ziel.datum) - taper * DAY;
      let pc = ctl, pl = ctl, pu = ctl;
      for (let t = t0; t < tTaper;) {
        const step = Math.min(7 * DAY, tTaper - t), ph = phasen.find((x) => Date.parse(x.von) <= t && Date.parse(x.bis) + DAY > t), id = ph && RAMPE[ph.id] ? ph.id : 'vorbereitung', f = step / (7 * DAY);
        pc += mitte(id) * f; pl += RAMPE[id][0] * f; pu += RAMPE[id][1] * f; t += step;
        prog.push({ date: iso(t), ctl: Math.round(pc), lo: Math.round(pl), hi: Math.round(pu) });
      }
      if (d > 0) { const ff = taper >= 10 ? 0.9 : 0.94; prog.push({ date: ziel.datum, ctl: Math.round(pc * ff), lo: Math.round(pl * ff), hi: Math.round(pu * ff) }); }
      Object.assign(out, {
        ziel_id: ziel.id, ziel_name: ziel.name, ziel_datum: ziel.datum, ziel_datum_txt: ziel.datum_txt, ziel_art: ziel.art, ziel_prio: ziel.prio, ziel_tage: d, ziel_wochen: Math.floor(d / 7), ziel_resttage: d % 7, ziel_sport: ziel.sport, ziel_distanz: ziel.distanz, ziel_s: ziel.ziel_s || null,
        taper_ab: iso(Date.parse(ziel.datum) - taper * DAY), taper_tage: taper, rampe_lo: RAMPE[out.phase] ? RAMPE[out.phase][0] : 0, rampe_hi: RAMPE[out.phase] ? RAMPE[out.phase][1] : 0,
        ctl_prognose: d > 0 ? prog[prog.length - 1].ctl : rennCtl, tsb_ziel_lo: tsbZiel[0], tsb_ziel_hi: tsbZiel[1], wochen_bis_taper: +bisTaper.toFixed(1), phasen, lang: lang(k), projektion: prog,
      });
    }
    // Empfehlungen je Phase
    const kh = athlet[0] ? athlet[0].kh_g_h_min + '–' + athlet[0].kh_g_h_max + ' g/h' : '';
    const L = out.lang;
    const E = {
      vorbereitung: [['Allgemein fit werden', 'Regelmäßig und locker: Technik, Beweglichkeit, Kraft 2–3× pro Woche. Noch keine harten Blöcke.'], ['Kraft aufbauen', 'Jetzt ist die beste Zeit für Grundkraft und Muskelaufbau – im Aufbau bleibt dafür weniger Platz.']],
      grundlage: [['Aerobe Basis', 'Rund 80–90 % der Zeit locker unter VT1. Umfang schrittweise steigern – die Fitness (CTL) um 3–5 Punkte pro Woche.'], ['Maximalkraft', 'Schwere Kraft (3–6 Wdh.) 2× pro Woche verbessert die Ökonomie in Lauf und Rad, ohne Masse aufzubauen.'], ['Jede 4. Woche entlasten', 'Etwa 30–40 % weniger Umfang, damit sich die Anpassung festigt.']],
      aufbau: [['Renntempo üben', L ? 'Lange Einheiten mit Abschnitten im Renntempo, Koppeleinheiten Rad–Lauf.' : 'Intervalle an und über der Schwelle, rennspezifische Einheiten.'], ['Verpflegung trainieren', L ? 'In langen Einheiten die Rennmenge üben (' + kh + ') – der Darm gewöhnt sich nur im Training.' : 'Nüchtern-Spielereien vermeiden – mit Kohlenhydraten trainieren.'], ['Kraft erhalten', 'Kraft 1× pro Woche reicht, um sie zu halten.']],
      spitze: [['Generalprobe', L ? 'Eine Rennsimulation mit Ausrüstung, Pacing und Verpflegung – möglichst 3–5 Wochen vor dem Rennen.' : 'Ein Test im Renntempo über einen Teil der Distanz.'], ['Umfang hoch, Qualität hoch', 'Die letzten harten Wochen – danach beginnt das Tapering.']],
      taper: [['Umfang runter, Intensität halten', 'Wochenumfang um 40–60 % senken, die Intensität beibehalten und weiter regelmäßig trainieren. So sinkt die Ermüdung schneller als die Fitness.'], ['Kraft pausieren', 'Schwere Krafteinheiten etwa 10 Tage vor dem Rennen beenden.']],
      rennwoche: [['Frisch werden', 'Kurze Einheiten mit ein paar Steigerungen im Renntempo, viel Schlaf, Kohlenhydrate in den letzten 1–2 Tagen erhöhen.'], ['Nichts Neues', 'Kein neues Material, keine neue Verpflegung, keine neuen Schuhe.']],
      rennen: [['Renntag', 'Pacing nach Plan – der Rennrechner zeigt dir Watt, Tempo und Verpflegung.']],
      uebergang: [['Erholen', 'Ein bis zwei Wochen locker und ohne Plan – Bewegung nach Lust. Erst danach neu planen.']],
      ohne_a: [['Ein Hauptziel setzen', 'Mit einem A-Rennen kann die App die Phasen rückwärts planen. B- und C-Rennen ordnen sich dann ein.']],
      offen: [['Ein Rennen eintragen', 'Wettkampf mit Datum und Priorität anlegen – A für das Saisonhighlight, B für wichtige Tests, C für Trainingsrennen.']],
    };
    out.empfehlungen = (E[out.phase] || []).map(([titel, text]) => ({ titel, text }));
    // B- und C-Rennen vor dem Ziel
    const zwischen = kommend.filter((r) => r.prio !== 'A' && (!ziel || r.datum < ziel.datum)).slice(0, 3);
    out.zwischen = zwischen.map((r) => ({ name: r.name, datum_txt: r.datum_txt, in_tagen: r.in_tagen, prio: r.prio, art: r.art, hinweis: r.prio === 'B' ? 'Mini-Tapering: 3–5 Tage vorher Umfang halbieren, danach 2–4 Tage locker.' : 'Durchtrainieren: nur der Tag davor locker.' }));
    out.naechstes = naechstes ? { name: naechstes.name, in_tagen: naechstes.in_tagen, prio: naechstes.prio, datum_txt: naechstes.datum_txt, art: naechstes.art } : null;
    out.liste = R.map((r) => ({ id: r.id, name: r.name, datum: r.datum, datum_txt: r.datum_txt, sport: r.sport, distanz: r.distanz, prio: r.prio, art: r.art, in_tagen: r.in_tagen, ziel_s: r.ziel_s || null, notiz: r.notiz || '', liga: r.liga || null, strecke: r.strecke || null })); // Version 27: liga (Renntag aus dem Liga-Modus), strecke
    return [out];
  },
});

dash.calc('erkenntnisse', {
  title: 'Erkenntnisse',
  description: 'Regeln mit Literaturbezug, angewandt auf deine aktuellen Werte; sortiert nach Dringlichkeit.',
  inputs: ['heute', 'erholung', 'pmc', 'wochen', 'intensitaet', 'schlafmuster', 'ftp', 'lauf', 'rad_bedarf', 'athlet', 'befinden', 'gewicht_stand', 'fueling', 'schwimmen', 'ernaehrung', 'rennen', 'einheiten_check', 'laufwaechter', 'hrv_korridor', 'last_bilanz', 'pmc_disziplin', 'saison'],
  fn: (heute, erholung, pmc, wochen, intensitaet, schlafmuster, ftp, lauf, rad_bedarf, athlet, befinden, gewicht_stand, fueling, schwimmen, ernaehrung, rennen, einheiten_check, laufwaechter, hrv_korridor, last_bilanz, pmc_disziplin, saison) => {
    const h = heute[0], a = athlet[0], out = [];
    if (!h) return [];
    const add = (id, ton, bereich, titel, text, quelle) => out.push({ id, ton, bereich, titel, text, quelle });
    const f = (x, n = 1) => x.toFixed(n).replace('.', ',');
    // HRV-Korridor (7 Tage) und interne gegen externe Last – zur letzten Nacht
    const kr = hrv_korridor.slice().reverse().find((r) => r.klasse && r.date <= h.date && Date.parse(h.date) - Date.parse(r.date) <= 3 * 864e5);
    if (kr && kr.klasse && kr.klasse !== 'normal') {
      const ton = { sympathisch: kr.tage >= 3 ? 'kritisch' : 'achtung', saettigung: kr.last_hoch && kr.befinden_z != null && kr.befinden_z <= -0.5 ? 'achtung' : 'neutral', hyper: 'achtung', parasympathisch: 'gut', puls: 'achtung', unklar: 'neutral' }[kr.klasse];
      add('korridor', ton, 'erholung', 'HRV-Korridor: ' + kr.titel + (kr.tage > 1 ? ' (seit ' + kr.tage + ' Tagen)' : ''), 'Der 7-Tage-Schnitt deiner HRV liegt bei ' + kr.hrv7 + ' ms (Korridor ' + kr.lo + '–' + kr.hi + ' ms), der Ruhepuls bei ' + f(kr.rhr7) + ' bpm (Basis ' + f(kr.rhr_basis) + '). ' + kr.text, 'Plews et al., Sports Med 2013 · Le Meur et al., Med Sci Sports Exerc 2013');
    }
    const lb = last_bilanz.find((r) => r.date === h.date);
    if (lb && lb.typ && lb.typ !== 'balance') add('lastbilanz', { systemisch: 'kritisch', muskulaer: 'achtung', ausserhalb: 'achtung', frisch: 'gut' }[lb.typ], 'training', 'Belastung: ' + lb.titel, lb.text, 'Impellizzeri et al., IJSPP 2019 · Halson, Sports Med 2014');
    const pd = pmc_disziplin.find((r) => r.date === h.date) || pmc_disziplin[pmc_disziplin.length - 1];
    if (pd) [['run', 'Laufen', 'Knochen und Sehnen passen sich langsamer an als die Ausdauer.'], ['bike', 'Rad', ''], ['swim', 'Schwimmen', 'Achte auf die Schultern.']].forEach(([d, n, t]) => {
      const v = pd[d + '_acwr'];
      if (v != null && v > 1.5 && pd[d + '_atl'] >= 5) add('acwr_' + d, d === 'run' ? 'kritisch' : 'achtung', 'training', n + ': Belastungsspitze (ACWR ' + f(v, 2) + ')', 'Die letzten 7 Tage im ' + n + ' liegen deutlich über deinen letzten 4 Wochen. Sprünge über 1,5 gingen in Studien mit mehr Verletzungen einher. ' + t, 'Gabbett, Br J Sports Med 2016 · Williams et al., Br J Sports Med 2017');
    });
    const sz = saison[0];
    if (sz && sz.ziel_name && sz.ziel_tage <= 21 && sz.ziel_tage > 0) add('saison', 'neutral', 'rennen', sz.ziel_name + ' in ' + sz.ziel_tage + ' Tagen', 'Phase: ' + sz.phase_txt + '. ' + (sz.empfehlungen[0] ? sz.empfehlungen[0].text : ''), 'Bosquet et al., Med Sci Sports Exerc 2007');
    // Lauf-Belastungswächter
    const lw = laufwaechter[0];
    if (lw && lw.ampel !== 'gruen') add('laufwaechter', lw.ampel === 'rot' ? 'kritisch' : 'achtung', 'training', 'Laufen: ' + lw.titel, lw.text, lw.titel.indexOf('Schritt') >= 0 ? 'Heiderscheit et al., Med Sci Sports Exerc 2011' : 'Nielsen et al., J Orthop Sports Phys Ther 2014 · Moen et al., Sports Med 2009');
    // Einheiten-Check: Grauzone, Spitzen in lockeren Einheiten, Decoupling langer Einheiten (4 Wochen bis zur letzten Einheit)
    if (einheiten_check.length) {
      const bis = einheiten_check[0].date, von = new Date(Date.parse(bis) - 27 * 864e5).toISOString().slice(0, 10), E4 = einheiten_check.filter((e) => e.date >= von);
      const grau = E4.filter((e) => e.typ === 'grauzone'), ego = E4.filter((e) => e.ego), drift = E4.filter((e) => e.decoupling_pct >= 8 && e.min >= 75);
      if (grau.length >= 2) add('grauzone', 'achtung', 'training', 'Grauzone: ' + grau.length + ' von ' + E4.length + ' Einheiten', 'In den 4 Wochen bis ' + E4[0].datum + ' lag bei ' + grau.length + ' Einheiten der Großteil zwischen den Schwellen (' + grau.slice(0, 3).map((e) => e.datum + ' ' + e.sportart).join(', ') + '). Zu hart für Grundlage, zu locker für einen Intervallreiz – die Erholung leidet, ohne dass Qualität entsteht.', 'Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014');
      if (ego.length >= 2) add('ego', 'achtung', 'training', 'Lockere Einheiten mit Spitzen', ego.length + ' lockere Einheiten mit kurzen harten Phasen (' + ego.slice(0, 3).map((e) => e.datum + ' ' + e.sportart).join(', ') + '). Locker heißt locker: Spitzen kosten Erholung und bringen keinen Trainingsreiz.', 'Seiler, IJSPP 2010');
      if (drift.length) add('decoupling', 'achtung', 'training', 'Puls driftet in langen Einheiten', drift.slice(0, 3).map((e) => e.datum + ' ' + e.sportart + ' ' + e.dec_txt).join(', ') + '. Steigt der Puls bei gleicher Leistung um mehr als 5 %, fehlt für diese Dauer noch aerobe Grundlage – oder es war zu heiß bzw. zu wenig Fueling.', 'Friel, The Triathlete’s Training Bible 2016');
      const stabil = E4.filter((e) => e.decoupling_pct != null && e.decoupling_pct < 5 && e.min >= 90);
      if (!drift.length && stabil.length) add('decoupling_gut', 'gut', 'training', 'Stabile Grundlage', stabil.slice(0, 3).map((e) => e.datum + ' ' + e.sportart + ' ' + e.dauer + ' h, Decoupling ' + e.dec_txt).join(' · ') + ' – Puls und Leistung laufen kaum auseinander.', 'Friel, The Triathlete’s Training Bible 2016');
    }
    // Letzte Langdistanz: Rad-Intensität gegen den Korridor
    const LD = rennen.find((r) => r.rad_km >= 150 && r.lauf_km >= 35 && (r.rad_np_w || r.rad_avg_w));
    if (LD) {
      const np = LD.rad_np_w || LD.rad_avg_w, ifr = np / a.ftp_ref_w, hi = a.rad_if_max, fd = (ftp.find((x) => x.id === 'p20') || {}).watt;
      const zl = Math.floor(a.ziel_lauf_min / 60) + ':' + String(a.ziel_lauf_min % 60).padStart(2, '0');
      add('rennen_if', ifr > hi + 0.005 ? 'achtung' : 'gut', 'leistung', LD.ort + ' ' + LD.jahr + ': Rad mit IF ' + f(ifr, 2),
        'Rad ' + LD.rad + ' h mit ' + (LD.rad_np_w ? 'NP ' : 'Ø ') + np + ' W' + (LD.rad_hm ? ' über ' + LD.rad_hm.toLocaleString('de-DE') + ' Höhenmeter' : '') + ' = ' + Math.round(ifr * 100) + ' % deiner Referenz-FTP' + (fd ? ' (' + Math.round((100 * np) / fd) + ' % der Daten-FTP)' : '') + (ifr > hi + 0.005 ? ' – dein Korridor endet bei ' + Math.round(hi * 100) + ' %.' : ' – im Korridor.') + ' Danach Marathon in ' + LD.lauf + ' h (Ziel ' + zl + ' h).' + (ifr > hi + 0.005 ? ' Genau diese Kombination soll der Korridor verhindern: Der Marathon wird auf dem Rad entschieden.' : ''),
        'Allen & Coggan 2010');
    }
    // Befinden & Schmerz
    if (h.schmerz_hinweis)
      add('schmerz', 'kritisch', 'heute', 'Schmerzsignal ernst nehmen', h.schmerz_hinweis + ' Schienbeinschmerz kann der Anfang einer Knochenstress-Reaktion sein – weniger Laufbelastung ist dann die wirksamste Maßnahme. Schmerz bis 5/10 gilt nur in der Sehnen-Reha als tolerierbar, und nur, wenn er bis zum nächsten Morgen abklingt.', 'Moen et al., Sports Med 2009 · Silbernagel et al., Am J Sports Med 2007');
    const B3 = befinden.slice(-3);
    if (B3.length === 3 && B3.every((b) => b.basis != null) && B3.reduce((s, b) => s + b.z, 0) / 3 <= -1)
      add('befinden', 'achtung', 'befinden', 'Befinden seit Tagen unter deinem Normal', 'Deine letzten drei Check-ins liegen im Schnitt deutlich unter deiner Norm (' + B3.map((b) => b.summe).join(', ') + ' von 25 Punkten). Subjektive Werte reagieren oft früher auf zu viel Belastung als HRV oder Ruhepuls.', 'Saw et al., Br J Sports Med 2016');
    else if (befinden.length && befinden.length < 7)
      add('befinden_basis', 'neutral', 'befinden', 'Befinden: Basis entsteht', 'Noch ' + (7 - befinden.length) + ' Check-ins, dann vergleicht die App dein Befinden mit deinem eigenen Normal statt mit der Skalenmitte.', 'McLean et al., IJSPP 2010');
    // Gewicht, Ernährung, Fueling
    const g = gewicht_stand[0];
    if (g && g.status !== 'ok')
      add('gewicht', g.status === 'abweichung' ? 'achtung' : 'neutral', 'koerper',
        g.status === 'abweichung' ? 'Gewicht: ' + g.mittel7 + ' kg statt ' + g.ref_kg + ' kg' : g.status === 'alt' ? 'Gewicht seit ' + g.tage_her + ' Tagen nicht gemessen' : 'Noch kein Gewicht in Garmin',
        g.hinweis + (g.status === 'abweichung' ? ' Mit aktuellem Gewicht wären es ' + g.wkg_ist + ' statt ' + g.wkg_ref + ' W/kg.' : ' Wiege dich am besten morgens nach dem Aufstehen – mit Garmin-Waage oder als Eintrag in Garmin Connect.'), 'Allen & Coggan 2010');
    const F1 = fueling.find((r) => r.sport === 'bike');
    if (F1 && F1.lage === 'fehlt')
      add('fueling_fehlt', 'neutral', 'ernaehrung', 'Fueling der letzten langen Ausfahrt fehlt', F1.datum + ', ' + F1.dauer + ' h Rad: keine Kohlenhydrate erfasst. Trag sie in Garmin Connect ein oder direkt hier – erst mit g/h lässt sich der Renn-Plan prüfen.', 'Jeukendrup, Sports Med 2014');
    else if (F1 && F1.lage === 'unter')
      add('fueling', 'achtung', 'ernaehrung', 'Fueling unter Ziel: ' + F1.g_h_txt, F1.datum + ', ' + F1.dauer + ' h Rad mit ' + F1.kh_g + ' g Kohlenhydraten. Dein Ziel sind ' + F1.ziel + ' – der Darm lässt sich auf hohe Mengen trainieren, aber nur im Training.', 'Jeukendrup, Sports Med 2014');
    else if (F1 && F1.lage !== 'fehlt')
      add('fueling', 'gut', 'ernaehrung', 'Fueling im Ziel: ' + F1.g_h_txt, F1.datum + ', ' + F1.dauer + ' h Rad – so trainierst du den Darm für das Rennen.', 'Jeukendrup, Sports Med 2014');
    const E14 = ernaehrung.filter((r) => Date.parse(r.date) >= Date.now() - 14 * 864e5);
    if (E14.length >= 3) {
      const unter = E14.filter((r) => r.kh_lage === 'unter').length;
      if (unter >= Math.ceil(E14.length / 2)) add('kh', 'achtung', 'ernaehrung', 'Oft zu wenig Kohlenhydrate', 'An ' + unter + ' von ' + E14.length + ' protokollierten Tagen lagst du unter der Spanne für deinen Trainingsumfang. Zu wenig Energie bremst Anpassung und erhöht das Verletzungsrisiko.', 'Burke et al., J Sports Sci 2011 · Mountjoy et al., Br J Sports Med 2018');
    }
    // Schwimmen
    const mmssS = (s) => { const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
    const P10 = schwimmen.filter((s) => s.plausibel && !s.freiwasser && s.m >= 1000).slice(-10);
    if (P10.length >= 5) {
      const med = P10.map((s) => s.pace_s).sort((x, y) => x - y)[P10.length >> 1];
      if (med < a.css_s_100m - 1)
        add('css_alt', 'achtung', 'schwimmen', 'Deine CSS ist wahrscheinlich zu langsam angesetzt', 'Deine letzten ' + P10.length + ' Beckeneinheiten ab 1 km liegen im Median bei ' + mmssS(med) + ' /100 m (Bewegungszeit) – schneller als deine CSS von ' + mmssS(a.css_s_100m) + '. Über ganze Einheiten schwimmt man normalerweise nicht schneller als an der Schwelle. Ein CSS-Test (400 m und 200 m) bringt Klarheit; bis dahin überschätzen Schwimm-TSS und Rennrechner deine Intensität.', 'Wakayoshi et al., Eur J Appl Physiol 1992 · Ginn 1993');
    }
    const S28 = schwimmen.filter((s) => s.plausibel && !s.freiwasser && Date.parse(s.date) >= Date.parse(h.date) - 28 * 864e5);
    if (S28.length >= 2) {
      const p = S28.map((s) => s.pace_s).sort((x, y) => x - y)[S28.length >> 1], pct = Math.round((100 * a.css_s_100m) / p);
      const mmss = (s) => { const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };
      const ziel = (a.ziel_schwimmen_min * 60) / (a.rennen_schwimmen_km * 10);
      add('schwimmen', pct >= 90 ? 'neutral' : 'achtung', 'schwimmen', 'Schwimmtempo: ' + mmss(p) + ' /100 m', 'Median deiner ' + S28.length + ' Beckeneinheiten der letzten 4 Wochen (Bewegungszeit) = ' + pct + ' % deiner CSS von ' + mmss(a.css_s_100m) + '.' + ((a.standard || []).includes('ziel_schwimmen_min') ? '' : ' Für ' + Math.floor(a.ziel_schwimmen_min / 60) + ':' + String(a.ziel_schwimmen_min % 60).padStart(2, '0') + ' h auf ' + String(a.rennen_schwimmen_km).replace('.', ',') + ' km brauchst du ' + mmss(ziel) + ' /100 m im Rennen – mit Neoprenanzug etwas leichter als im Becken.'), 'Wakayoshi et al., Eur J Appl Physiol 1992 · Ginn 1993');
    }
    // Schlaf
    if (h.leistung_pct != null && h.leistung_pct < 85)
      add('schlaf_heute', h.leistung_pct < 70 ? 'kritisch' : 'achtung', 'heute', 'Schlaf begrenzt deine Erholung', 'Letzte Nacht ' + h.schlaf_hm + ' h – ' + h.leistung_pct + ' % deines Bedarfs von ' + h.bedarf_hm + ' h. Zu kurzer Schlaf drückt vor allem die Leistung in langen, gleichmäßigen Einheiten und lässt Belastung schwerer wirken.', 'Fullagar et al., Sports Med 2015');
    const s28 = schlafmuster.find((s) => s.id === '28');
    if (s28 && s28.defizit_h >= 0.5)
      add('schlaf_chronisch', 'achtung', 'schlaf', 'Dein größter Hebel: mehr Schlaf', 'Im Schnitt ' + s28.schlaf_hm + ' h in deinen letzten ' + s28.naechte + ' Nächten – ' + s28.defizit_hm + ' h unter Bedarf, jede Nacht. Als Athleten ihre Zeit im Bett auf rund 10 h verlängerten, wurden Sprints schneller und Würfe präziser; chronischer Mangel summiert sich dagegen unbemerkt.', 'Mah et al., Sleep 2011 · Van Dongen et al., Sleep 2003');
    if (s28 && s28.sd_einschlaf_min >= 60)
      add('schlaf_rhythmus', 'achtung', 'schlaf', 'Unregelmäßige Einschlafzeit', 'Deine Einschlafzeit schwankt um ± ' + s28.sd_einschlaf_min + ' min (Ø ' + s28.einschlaf + ' Uhr). Feste Zeiten stabilisieren die innere Uhr; unregelmäßiger Schlaf geht mit schlechterer Leistung einher.', 'Phillips et al., Sci Rep 2017 · Walsh et al., Br J Sports Med 2021');
    if (s28 && s28.social_jetlag_h >= 1)
      add('jetlag', 'achtung', 'schlaf', 'Social Jetlag: ' + s28.social_jetlag_hm + ' h', 'Am Wochenende verschiebt sich die Mitte deines Schlafs um ' + s28.social_jetlag_hm + ' h – als würdest du jede Woche eine Zeitzone wechseln.', 'Wittmann et al., Chronobiol Int 2006');
    // Autonomes System
    if (h.atem_alarm)
      add('atem', 'kritisch', 'heute', 'Atemfrequenz erhöht', 'Letzte Nacht ' + f(h.atem) + ' Atemzüge/min statt üblich ' + f(h.atem_basis) + '. Ein Anstieg zeigt sich oft Tage vor Infekt-Symptomen – heute nur locker und auf den Körper hören.', 'Miller et al., PLoS One 2020');
    if (h.z_hrv != null && h.z_rhr != null) {
      const gut = h.z_hrv >= 0.5 && h.z_rhr >= 0, schlecht = h.z_hrv <= -0.5 && h.z_rhr <= -0.5;
      add('autonom', gut ? 'gut' : schlecht ? 'kritisch' : 'neutral', 'heute', gut ? 'Nervensystem gut erholt' : schlecht ? 'Zeichen von Ermüdung' : 'Nervensystem im Normalbereich', 'HRV ' + String(h.hrv).replace('.', ',') + ' ms (' + h.hrv_delta_txt + ' zur Basis von ' + h.hrv_basis + ' ms), Ruhepuls ' + h.rhr + ' (' + h.rhr_delta_txt + '). ' + (gut ? 'Hohe Vagusaktivität bei niedrigem Puls ist das Muster guter Erholung.' : schlecht ? 'Tiefe HRV bei erhöhtem Puls deutet auf unverarbeitete Belastung, Stress oder einen Infekt.' : 'Beide Werte liegen nahe deiner Norm.'), 'Buchheit, Front Physiol 2014');
    }
    if (h.basis_alt_tage != null && h.basis_alt_tage > 14)
      add('basis', 'neutral', 'erholung', 'Basis stammt aus der Zeit vor der Pause', 'Deine Vergleichswerte reichen nur bis zum ' + h.basis_bis + ' Mit jeder Nacht mit Uhr wird die Basis aktueller – für ein verlässliches Bild brauchst du mindestens 3 gültige Nächte pro Woche.', 'Plews et al., IJSPP 2014');
    // Training
    if (h.pause_tage != null && h.pause_tage >= 14)
      add('aufbau', 'achtung', 'training', 'Wiedereinstieg mit Bedacht', 'Seit ' + h.pause_tage + ' Tagen ohne Einheit: deine Fitness (CTL) fiel von ' + h.ctl_peak + ' (' + h.ctl_peak_datum + ') auf ' + h.ctl + '. Steigere sie um höchstens 3–5 Punkte pro Woche – Belastungssprünge auf niedriger Grundlage gehen mit mehr Verletzungen einher.', 'Gabbett, Br J Sports Med 2016');
    const tid = intensitaet.find((i) => i.id === '8w');
    if (tid && tid.stunden > 0)
      add('verteilung', tid.typ === 'polarisiert' || tid.z1_pct >= 75 ? 'gut' : 'achtung', 'training', 'Intensität: ' + tid.typ, 'In den 8 Wochen bis zur letzten Einheit: Z1 ' + tid.z1_pct + ' %, Z2 ' + tid.z2_pct + ' %, Z3 ' + tid.z3_pct + ' % (PI ' + tid.pi_txt + '). Spitzen-Ausdauerathleten verbringen rund 80 % der Zeit unter VT1; polarisiertes Training verbesserte VO2peak und Zeitfahrleistung stärker als Schwellentraining.', 'Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014');
    const mono = wochen.filter((w) => w.monotonie != null && w.tss > 0).slice(-8).reduce((m, w) => (w.monotonie > (m ? m.monotonie : 0) ? w : m), null);
    if (mono && mono.monotonie > 2)
      add('monotonie', 'achtung', 'training', 'Zu gleichförmige Woche', mono.kw + ': Monotonie ' + f(mono.monotonie, 2) + ' (Strain ' + mono.strain + '). Gleich harte Tage ohne Kontrast gingen in Studien gehäuft Infekten und Übertraining voraus.', 'Foster, Med Sci Sports Exerc 1998');
    // Leistung
    const p20 = ftp.find((x) => x.id === 'p20'), p60 = ftp.find((x) => x.id === 'p60');
    if (p20 && p20.watt)
      add('ftp', p20.watt < a.ftp_ref_w ? 'achtung' : 'gut', 'leistung', 'FTP-Realitätscheck: ≈ ' + p20.watt + ' W', 'Aus deinen Bestwerten folgen ≈ ' + p20.watt + ' W (' + p20.wkg + ' W/kg bei ' + a.gewicht_ref_kg + ' kg); dein bester 60-min-Wert liegt bei ' + p60.watt + ' W. Deine Referenz sind ' + a.ftp_ref_w + ' W. Trainingsbestwerte sind keine Tests – ein 20-min-Test klärt die Lücke, bevor du Renn-Watt festlegst.', 'Allen & Coggan 2010');
    const L = lauf.filter((r) => r.kadenz).slice(-10), lwKad = lw && lw.ampel !== 'gruen' && lw.titel.indexOf('Schritt') >= 0; // Version 53: nicht doppelt, wenn der Laufwächter die Schrittfrequenz schon nennt
    if (L.length >= 3 && !lwKad) {
      const k = L.map((r) => r.kadenz).sort((x, y) => x - y)[L.length >> 1];
      add('kadenz', k >= a.kadenz_ziel_spm ? 'gut' : 'achtung', 'leistung', 'Schrittfrequenz ' + k + ' statt ' + a.kadenz_ziel_spm, 'Median deiner letzten ' + L.length + ' Läufe: ' + k + ' Schritte/min. 5–10 % mehr Schritte senken die Belastung an Knie und Hüfte' + (a.groesse_cm >= 185 ? ' – bei ' + a.groesse_cm + ' cm Körpergröße ein wichtiger Schutzhebel.' : '.'), 'Heiderscheit et al., Med Sci Sports Exerc 2011');
    }
    const bed = rad_bedarf.find((r) => Math.abs(r.cda - a.cda_m2) < 1e-6);
    if (bed) {
      const hi = Math.round(a.rad_if_max * 100);
      add('radziel', bed.ref_pct > hi ? 'kritisch' : bed.daten_pct > hi ? 'achtung' : 'gut', 'leistung', 'Rad-Ziel: ' + bed.watt + ' W für ' + Math.floor(a.ziel_rad_min / 60) + ':' + String(a.ziel_rad_min % 60).padStart(2, '0') + ' h', 'Flach und windstill bei CdA ' + bed.cda_txt + ' m²: ' + bed.watt + ' W (' + bed.kmh + ' km/h) = ' + bed.ref_pct + ' % deiner Referenz-FTP, ' + bed.daten_pct + ' % der Daten-FTP. Dein Korridor endet bei ' + hi + ' % – jeder Hundertstel CdA weniger senkt den Bedarf um rund ' + Math.round(bed.watt - (rad_bedarf.find((r) => Math.abs(r.cda - a.cda_m2 + 0.01) < 1e-6) || bed).watt) + ' W.', 'Martin et al., J Appl Biomech 1998');
    }
    const rank = { kritisch: 0, achtung: 1, gut: 2, neutral: 3 };
    return out.sort((x, y) => rank[x.ton] - rank[y.ton]).map((r, i) => ({ ...r, rang: i + 1 }));
  },
});

dash.calc('morgen_push', {
  title: 'Morgen-Push',
  description: 'Text der Mitteilung am Morgen: Tune mit seinen Treibern, die Empfehlung, die Laufampel und – falls noch offen – die Erinnerung an den Check-in.',
  inputs: ['heute', 'laufwaechter', 'checkins', 'saison'],
  fn: (heute, laufwaechter, checkins, saison) => {
    const h = heute[0], today = new Date().toLocaleDateString('sv-SE'), ck = checkins.some((c) => c.date === today), lw = laufwaechter[0];
    if (!h) return [{ titel: 'Dreiklang', text: 'Noch keine Daten aus Garmin.', url: '/#heute', checkin: !ck, aktuell: false, date: null }];
    const aktuell = h.date === today;
    const teile = [h.hrv != null ? 'HRV ' + String(h.hrv).replace('.', ',') + ' ms' /* Version 68: Komma wie überall in der App */ : '', h.rhr != null ? 'Ruhepuls ' + h.rhr : '', h.schlaf_hm ? 'Schlaf ' + h.schlaf_hm + ' h' : ''].filter(Boolean);
    // Version 68: in Teilen – mit einem Plan ersetzt der Server die allgemeine Empfehlung durch die Einheit des Tages (alltag-motor.js → morgenTraining)
    const werte = (aktuell ? '' : 'Noch ohne die letzte Nacht, Stand ' + h.datum + ': ') + (teile.length ? teile.join(' · ') + '. ' : ''), emp = h.empfehlung + ' (' + h.rahmen + ').';
    let rest = '';
    if (lw && lw.ampel !== 'gruen') rest += ' Laufen: ' + lw.titel + '.';
    const sz = saison && saison[0];
    if (sz && sz.ziel_name && sz.ziel_tage > 0 && sz.ziel_tage <= 120) rest += ' Noch ' + sz.ziel_tage + ' Tage bis ' + sz.ziel_name + ' (' + sz.phase_txt + ').';
    if (!ck) rest += ' Noch kein Check-in – dauert 20 Sekunden.';
    return [{ titel: h.score == null ? 'Tune: Basis entsteht' : 'Tune ' + h.score + ' · ' + h.label, text: werte + emp + rest, werte, emp, rest, ampel: h.ampel, score: h.score, url: ck ? '/#heute' : '/#befinden', checkin: !ck, aktuell, date: h.date }];
  },
});

// Version 61: für lib/rechnen.js – dieselbe Korrektur der Einheiten auf dem Server (im Browser gibt es kein module)
if (typeof module === 'object' && module && module.exports) module.exports.tfKorrigiert = tfKorrigiert;
