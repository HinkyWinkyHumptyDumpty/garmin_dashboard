// Prüft die Rechnungen aus public/alltag-motor.js offline: node scripts/test-alltag.js
const path = require('path');
const M = require(path.join(__dirname, '..', 'public', 'alltag-motor.js'));
let fehler = 0;
const pruefe = (n, ok, info) => { console.log((ok ? 'ok     ' : 'FEHLER ') + n + (ok || info == null ? '' : ' – ' + JSON.stringify(info).slice(0, 240))); if (!ok) fehler++; };
const nah = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-9);

// Ziele
pruefe('Wasser: Mann ohne Training 2,0 l', M.wasserZiel({ geschlecht: 'm' }).ml === 2000);
pruefe('Wasser: Frau, 90 min, 1,2 l/h → 1,6 + 1,8 l', M.wasserZiel({ geschlecht: 'w', trainingMin: 90, schweissLh: 1.2 }).ml === 3400, M.wasserZiel({ geschlecht: 'w', trainingMin: 90, schweissLh: 1.2 }));
pruefe('Wasser: eigenes Ziel gilt', M.wasserZiel({ geschlecht: 'm', eigen: 2700, trainingMin: 120 }).ml === 2700);
pruefe('Eiweiß: Alltag 0,8 g/kg', M.proteinZiel({ gewicht: 80, modus: 'alltag' }).g === 65);
pruefe('Eiweiß: ab 65 Jahren 1,0 g/kg', M.proteinZiel({ gewicht: 70, modus: 'alltag', alter: 70 }).g === 70);
pruefe('Eiweiß: Sport 1,6 g/kg', M.proteinZiel({ gewicht: 80, modus: 'performance' }).g === 130);

// Schrittziel
const st = {}; for (let i = 1; i <= 28; i++) st[M.plus('2026-10-29', -i)] = 7000 + (i % 5) * 300;
const sz = M.schrittZiel({ basis: 8000, dyn: true, datum: '2026-10-29', schritte: (d) => st[d] || 0 });
pruefe('Schrittziel dynamisch: Median + 500, auf 500 gerundet', sz.art === 'dynamisch' && sz.ziel === 8000, sz);
pruefe('Schrittziel an roten Tagen kleiner', M.schrittZiel({ basis: 8000, dyn: true, datum: '2026-10-29', schritte: (d) => st[d] || 0, ampel: 'rot' }).ziel === 6500);
pruefe('Schrittziel fest ohne Option', M.schrittZiel({ basis: 9000, dyn: false }).ziel === 9000);
pruefe('Schrittziel: zu wenige Tage → fest', M.schrittZiel({ basis: 9000, dyn: true, datum: '2026-10-29', schritte: () => 0 }).art === 'fest');

// Zeitfenster
const f = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480 });
pruefe('Schlafenszeit 22:15 bei 6:30 Uhr und 8 h', M.uhrzeit(f.bett) === '22:15', M.uhrzeit(f.bett));
pruefe('Koffein-Stopp 8,8 h vorher → 13:15', M.uhrzeit(f.koffein) === '13:15', M.uhrzeit(f.koffein));
pruefe('Letzte große Mahlzeit 19:15, Licht dimmen 21:15', M.uhrzeit(f.essen) === '19:15' && M.uhrzeit(f.dimmen) === '21:15', [M.uhrzeit(f.essen), M.uhrzeit(f.dimmen)]);
const fr = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, ampel: 'rot' });
pruefe('Roter Tag: 30 min früher ins Bett', fr.bett === f.bett - 30, [fr.bett, f.bett]);
const fn = M.tagesFenster({ aufwachMin: 9 * 60, schlafbedarfMin: 540 });
pruefe('Spät auf: Schlafenszeit nach Mitternacht bleibt in Ordnung', M.uhrzeit(fn.bett) === '23:45' && fn.bett < 1440 + 60, [M.uhrzeit(fn.bett), fn.bett]);
// Version 19: eigene Bett- und Schlafenszeit
pruefe('Automatisch: Schlafen 15 min nach dem Bett, kein Vorschlag', f.eigen === false && f.schlafen === f.bett + 15 && f.tipp === null, f);
const fe = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, bettMin: 22 * 60 + 40, schlafenMin: 23 * 60 + 10 });
pruefe('Eigene Zeiten bleiben genau (22:40 / 23:10)', fe.eigen && M.uhrzeit(fe.bett) === '22:40' && M.uhrzeit(fe.schlafen) === '23:10', [fe.bett, fe.schlafen]);
pruefe('Eigene Zeiten: Koffein und Essen nach dem Einschlafen, Dimmen vor dem Bett', M.uhrzeit(fe.koffein) === '14:00' && M.uhrzeit(fe.essen) === '19:45' && M.uhrzeit(fe.dimmen) === '21:30', [M.uhrzeit(fe.koffein), M.uhrzeit(fe.essen), M.uhrzeit(fe.dimmen)]);
const fe2 = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, bettMin: 22 * 60 + 40 });
pruefe('Nur Bettzeit: Schlafen 15 min später', fe2.schlafen === fe2.bett + 15);
const fe3 = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, schlafenMin: 1440 + 30 });
pruefe('Nur Schlafenszeit nach Mitternacht (0:30): Bett 0:15', M.uhrzeit(fe3.bett) === '00:15' && fe3.bett === 1440 + 15, [fe3.bett, fe3.schlafen]);
const fer = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, ampel: 'rot', bettMin: 23 * 60, schlafenMin: 23 * 60 + 15 });
pruefe('Roter Tag: eigene Zeit bleibt, Vorschlag 21:45', fer.bett === 23 * 60 && M.uhrzeit(fer.tipp) === '21:45', [fer.bett, fer.tipp]);
const fer2 = M.tagesFenster({ aufwachMin: 6 * 60 + 30, schlafbedarfMin: 480, ampel: 'rot', bettMin: 21 * 60 + 30 });
pruefe('Roter Tag, Bett schon früh genug: kein Vorschlag', fer2.tipp === null, fer2.tipp);
pruefe('Ungültige eigene Zeit (15 Uhr) → automatisch', M.tagesFenster({ aufwachMin: 390, bettMin: 900 }).eigen === false);
pruefe('Tagestyp: grün = Fokus-Tag', M.tagesTyp({ ampel: 'gruen', schlafMin: 470 }).id === 'fokus');
pruefe('Tagestyp: grün, aber kurze Nacht = normal', M.tagesTyp({ ampel: 'gruen', schlafMin: 330 }).id === 'normal');
pruefe('Tagestyp: krank = Schon-Tag', M.tagesTyp({ ampel: 'gruen', krank: true }).id === 'schon');

// Kohlenhydrate
pruefe('KH: Ruhetag 3–5 g/kg', M.khBedarf({ einheiten: [], gewicht: 80 }).g.join() === '240,400');
pruefe('KH: 60 min → 5–7 g/kg', M.khBedarf({ einheiten: [{ sport: 'laufen', min: 60 }], gewicht: 80 }).stufe === 'moderat');
pruefe('KH: 3 h → 6–10 g/kg', M.khBedarf({ einheiten: [{ sport: 'rad', min: 180 }], gewicht: 80 }).g.join() === '480,800');
pruefe('KH: 5 h → 8–12 g/kg', M.khBedarf({ einheiten: [{ sport: 'rad', min: 240 }, { sport: 'laufen', min: 60 }], gewicht: 80 }).stufe === 'sehr_hoch');
pruefe('KH: Yoga zählt nicht als Trainingslast', M.khBedarf({ einheiten: [{ sport: 'mobil', min: 60 }], gewicht: 80 }).stufe === 'leicht');
pruefe('Schlüsseleinheit: 4 h Rad', M.schluessel({ sport: 'rad', typ: 'lang', min: 240, hart: 2 }) === 'lang');
pruefe('Schlüsseleinheit: 45 min locker nicht', M.schluessel({ sport: 'laufen', typ: 'locker', min: 45, hart: 0 }) === null);
const br = M.briefing({ einheit: { sport: 'rad', typ: 'lang', min: 240, hart: 2 }, gewicht: 80, khMin: 90, khMax: 120 });
pruefe('Briefing: unterwegs 105 g/h, Flasche 60 g (33 + 27)', br.unterwegs.ziel === 105 && br.unterwegs.flasche.malto === 33 && br.unterwegs.flasche.frukt === 27 && br.unterwegs.rest === 45, br.unterwegs);
pruefe('Briefing: Frühstück 1–2 g/kg', br.frueh.g.join() === '80,160');

// Beine
const log = [{ d: '2026-10-28', z: 'kraft', s: { quad: 4, gesaess: 3, beinbeuger: 2, brust: 3 } }];
const i1 = M.interferenz({ gym: log, datum: '2026-10-29', einheiten: [{ sport: 'laufen', typ: 'vo2', hart: 2, min: 50 }] });
pruefe('Interferenz: 9 Beinsätze gestern + Intervalle heute → Warnung', i1 && i1.stufe === 'warnung' && i1.saetze === 9, i1);
pruefe('Interferenz: lockerer Lauf → nichts', M.interferenz({ gym: log, datum: '2026-10-29', einheiten: [{ sport: 'laufen', typ: 'locker', hart: 0, min: 40 }] }) === null);
pruefe('Interferenz: leichte Einheit (RPE 4, stabil) → nichts', M.interferenz({ gym: [{ d: '2026-10-28', z: 'stabil', r: 4, s: { quad: 6, gesaess: 4 } }], datum: '2026-10-29', einheiten: [{ sport: 'laufen', typ: 'schwelle', hart: 2, min: 50 }] }) === null);
pruefe('Interferenz: vorgestern sehr schwer (≥ 12) → noch Warnung', !!M.interferenz({ gym: [{ d: '2026-10-27', z: 'kraft', r: 9, s: { quad: 6, gesaess: 4 } }], datum: '2026-10-29', einheiten: [{ sport: 'laufen', typ: 'schwelle', hart: 2, min: 50 }] }));

// Schweiß
const sr = M.schweissRate({ min: 60, vor: 80, nach: 79.2, ml: 500 });
pruefe('Schweißrate 0,8 kg + 0,5 l in 1 h = 1,3 l/h', nah(sr.lh, 1.3, 0.001), sr);
pruefe('Schweißrate unplausibel → ok=false', M.schweissRate({ min: 60, vor: 80, nach: 75, ml: 0 }).ok === false);
const sp = M.schweissProfil([{ d: '2026-07-01', b: 'hitze', min: 60, vor: 80, nach: 78.8, ml: 500 }, { d: '2026-10-01', b: 'rolle', min: 60, vor: 80, nach: 79.4, ml: 600 }]);
pruefe('Schweißprofil je Bedingung', sp.je.hitze.lh === 1.7 && sp.je.rolle.lh === 1.2, sp.je);

// Material
const ein = [
  { id: 1, date: '2026-10-01', start: '2026-10-01 07:00', type: 'road_biking', dist_m: 100000 },
  { id: 2, date: '2026-10-05', start: '2026-10-05 18:00', type: 'virtual_ride', dist_m: 40000 },
  { id: 3, date: '2026-10-10', start: '2026-10-10 18:00', type: 'indoor_cycling', dist_m: 0, dur_s: 3600 },
  { id: 4, date: '2026-10-12', start: '2026-10-12 08:00', type: 'running', dist_m: 12000 },
  { id: 5, date: '2026-10-13', start: '2026-10-13 08:00', type: 'trail_running', dist_m: 8000 },
  { id: 6, date: '2026-10-14', start: '2026-10-14 08:00', type: 'running', dist_m: 21100 },
];
const mat = { items: [
  { id: 'tt', art: 'rad', name: 'Zeitfahrrad', wo: 'beides', seit: '2026-01-01', ziel: 300, wachs: '2026-10-05T12:00' },
  { id: 'rr', art: 'rad', name: 'Rennrad', wo: 'draussen', seit: '2026-01-01', std: true },
  { id: 'sh', art: 'schuh', name: 'Daily', wo: 'strasse', seit: '2026-09-01', km0: 300, ziel: 700 },
  { id: 'tr', art: 'schuh', name: 'Trail', wo: 'trail', seit: '2026-09-01' },
], zu: { 6: 'tr' } };
const ms = M.materialStand({ material: mat, einheiten: ein, heute: '2026-10-29' });
const by = Object.fromEntries(ms.items.map((x) => [x.id, x]));
pruefe('Material: Standard-Rad bekommt die Ausfahrt draußen', by.rr.km === 100 && by.tt.kmDraussen === 0, [by.rr.km, by.tt.kmDraussen]);
pruefe('Material: Rolle aufs Rad für „beides“, ohne Strecke ~30 km/h', by.tt.kmRolle === 70 && by.tt.geschaetzt, by.tt);
pruefe('Material: km seit Wachsen ab Zeitpunkt', by.tt.kmWachs === 70, by.tt.kmWachs);
pruefe('Material: Schuh mit Start-km, Zuordnung von Hand', by.sh.km === 312 && by.tr.km === 29, [by.sh.km, by.tr.km]);

// Vergleich
const v = M.vergleich([10, 12, 11, 13, 12, 11, 12, 13], [8, 9, 8, 10, 9, 9, 8, 10]);
pruefe('Vergleich: klarer Unterschied erkannt', v.klar && nah(v.diff, 2.875, 1e-9), v);
const v2 = M.vergleich([10, 12, 9, 13, 8, 11], [11, 9, 12, 10, 12, 9]);
pruefe('Vergleich: Rauschen ist nicht klar', !v2.klar, v2);
const mo = M.mitOhne({ tage: ['a', 'b', 'c', 'd'], hat: (d) => (d === 'd' ? null : d !== 'c'), wert: (d) => ({ a: 1, b: 2, c: 3 }[d]), min: 1 });
pruefe('Mit/ohne: unbekannte Tage fallen raus', mo.n1 === 2 && mo.n2 === 1, mo);

// Woche
const wb = M.wochenBilanz({ montag: '2026-10-26', bis: '2026-11-01',
  einheiten: [{ date: '2026-10-26', type: 'running', dur_s: 3600, moving_s: 3500, dist_m: 10000 }, { date: '2026-10-27', type: 'strength_training', dur_s: 2700 }, { date: '2026-10-19', type: 'running', dur_s: 3600 }],
  gym: [{ d: '2026-10-27', min: 45, s: { quad: 3, brust: 3 } }, { d: '2026-10-29', min: 40, s: { ruecken: 4 } }],
  flow: [{ d: '2026-10-28', min: 20 }],
  tage: [{ date: '2026-10-26', sleep_s: 7.5 * 3600, steps: 9000 }, { date: '2026-10-27', sleep_s: 6.5 * 3600, steps: 7000 }],
  checkins: [{ date: '2026-10-26', schlaf: 4, energie: 4, muskeln: 3, stress: 4, stimmung: 4 }, { date: '2026-10-20', schlaf: 3, energie: 3, muskeln: 3, stress: 3, stimmung: 3 }],
  tagebuch: [{ date: '2026-10-26', w: 2100 }, { date: '2026-10-27', w: 1500 }], wasserZiel: 2000, plan: { '2026-10-26': [1, 1], '2026-10-27': [2, 1] } });
pruefe('Woche: Uhr + App ohne Doppelzählung (Kraft am 27.)', wb.einheiten === 4 && wb.app === 2, wb);
pruefe('Woche: Schlaf, Schritte, Check-in, Wasser, Plan', wb.schlaf_h === 7 && wb.schritte === 8000 && wb.befinden === 19 && wb.befinden_vor === 15 && wb.wasser_tage === 1 && wb.plan.join() === '3,2', wb);
pruefe('Woche: Text für die Mitteilung', /Einheiten/.test(M.wochenText(wb).text), M.wochenText(wb));

/* ===================== Version 9 ===================== */
// Statistik: p-Werte und Benjamini-Hochberg gegen Tabellenwerte
pruefe('p-Wert: t = 2,228 bei 10 FG ≈ 0,05', nah(M.pWert(2.228, 10), 0.05, 2e-4), M.pWert(2.228, 10));
pruefe('p-Wert: t = 12,706 bei 1 FG ≈ 0,05', nah(M.pWert(12.706, 1), 0.05, 2e-4), M.pWert(12.706, 1));
pruefe('p-Wert: große Stichprobe wie Normalverteilung (1,96 → 0,05)', nah(M.pWert(1.96, 1e6), 0.05, 2e-4));
pruefe('p-Wert: t = 0 → 1', M.pWert(0, 8) === 1);
const q = M.bhQ([0.01, 0.04, 0.03, 0.5]);
pruefe('Benjamini-Hochberg: q-Werte', nah(q[0], 0.04, 1e-12) && nah(q[1], 0.04 * 4 / 3, 1e-12) && nah(q[2], 0.04 * 4 / 3, 1e-12) && nah(q[3], 0.5, 1e-12), q);
const wt = M.welch([5, 6, 7, 6, 5, 6, 7, 6], [4, 5, 4, 5, 4, 5, 4, 5]);
pruefe('Welch: Mittelwerte, Effektgröße positiv', nah(wt.m1, 6, 1e-12) && nah(wt.m2, 4.5, 1e-12) && wt.g > 1 && wt.p < 0.01, wt);

// Was dich beeinflusst: spätes Koffein senkt den Tiefschlaf der folgenden Nacht (künstliche Daten)
let seed = 42;
const zufall = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const rausch = (sd) => (zufall() + zufall() + zufall() - 1.5) * sd * 2; // ungefähr normalverteilt
const H9 = '2026-10-29', tb9 = [], er9 = [], ck9 = [];
for (let i = 120; i >= 1; i--) {
  const d = M.plus(H9, -i), spaet = zufall() < 0.45;
  tb9.push({ date: d, w: 1800 + Math.round(zufall() * 600), p: 100, k: spaet ? ['08:00', '17:30'] : ['08:15'] });
  er9.push({ date: M.plus(d, 1), tief_h: +((spaet ? 0.85 : 1.0) + rausch(0.1)).toFixed(2), schlaf_h: +(7.5 + rausch(0.4)).toFixed(2), hrv: Math.round(60 + rausch(6)), rhr: Math.round(50 + rausch(2)), score: Math.round(60 + rausch(12)) });
  if (zufall() < 0.7) ck9.push({ date: d, schlaf: 4, energie: 3 + (zufall() < 0.5 ? 1 : 0), muskeln: 4, stress: 3 + (zufall() < 0.5 ? 1 : 0), stimmung: 4 });
}
const ef9 = M.einfluss({ heute: H9, tagebuch: tb9, erholung: er9, checkins: ck9, koffeinStopp: 16 * 60 + 45, wasserZiel: 2000 });
const tief = ef9.funde.find((f) => f.faktor === 'koffein_spaet' && f.ziel === 'tief');
pruefe('Einfluss: spätes Koffein → weniger Tiefschlaf gefunden', !!tief && !tief.gut && tief.diff < 0, ef9.funde.map((f) => f.faktor + '>' + f.ziel));
pruefe('Einfluss: kein Fund im reinen Rauschen (HRV)', !ef9.funde.some((f) => f.faktor === 'koffein_spaet' && f.ziel === 'hrv'), ef9.funde.map((f) => [f.faktor, f.ziel, f.q]));
pruefe('Einfluss: Falschfunde begrenzt (höchstens 1 außer dem echten)', ef9.funde.filter((f) => !(f.faktor === 'koffein_spaet' && f.ziel === 'tief')).length <= 1, ef9.funde.map((f) => [f.faktor, f.ziel, f.q]));
pruefe('Einfluss: Satz in Klartext', tief && /^Nach Tagen mit Koffein nach 16:45 war am nächsten Morgen dein Tiefschlaf im Schnitt kürzer: \d+ min statt \d+ min \(−\d+ %\)\.$/.test(M.einflussText(tief)), tief && M.einflussText(tief));
pruefe('Einfluss: gleicher Fragebogen am Folgetag wird nicht gegen sich selbst getestet', !ef9.funde.concat([]).some((f) => f.faktor === 'stress_morgen' && f.ziel === 'stress'));
const leer = M.einfluss({ heute: H9 });
pruefe('Einfluss: ohne Daten keine Tests, kein Absturz', leer.getestet === 0 && leer.funde.length === 0 && leer.tage === 0, leer);
const wenig = M.einfluss({ heute: H9, tagebuch: tb9.slice(-12), erholung: er9.slice(-12), koffeinStopp: 1005 });
pruefe('Einfluss: unter 8 Tagen je Gruppe kein Test', !wenig.funde.length, wenig.getestet);

// Frühwarnung
const norm = (d, x) => Object.assign({ date: d, rhr: 50, rhr_basis: 50, z_rhr: 0, z_hrv: 0, hrv_delta_pct: 0, atem_delta: 0 }, x || {});
const reihe = (letzte) => { const r = []; for (let i = 10; i >= 0; i--) { const d = M.plus(H9, -i); r.push(norm(d, letzte[i])); } return r; };
pruefe('Frühwarnung: alles normal → nichts', M.fruehwarnung({ heute: H9, erholung: reihe({}) }).stufe === null);
const fw3 = M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 57, z_rhr: -2.5, z_hrv: -1.8, hrv_delta_pct: -22, atem_delta: 1.3 } }) });
pruefe('Frühwarnung: Puls + HRV + Atmung in einer Nacht → Warnung', fw3.stufe === 'warnung' && fw3.signale.join() === 'puls,hrv,atem' && fw3.werte.puls === 7, fw3);
pruefe('Frühwarnung: Verlauf merkt sich den Tag', fw3.verlauf[H9] === 'warnung');
pruefe('Frühwarnung: zwei Zeichen in einer Nacht → Achtung', M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 56, z_hrv: -1.7 } }) }).stufe === 'achtung');
pruefe('Frühwarnung: zwei Zeichen zwei Nächte nacheinander → Warnung', M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 56, z_hrv: -1.7 }, 1: { rhr: 55, atem_delta: 1.1 } }) }).stufe === 'warnung');
pruefe('Frühwarnung: dasselbe Zeichen drei Nächte → Achtung', M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 55 }, 1: { rhr: 56 }, 2: { rhr: 55 } }) }).stufe === 'achtung');
pruefe('Frühwarnung: ein Zeichen allein → nichts', M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 58 } }) }).stufe === null);
pruefe('Frühwarnung: kleine Streuung – z allein reicht nicht unter +3 bpm', M.fruehwarnung({ heute: H9, erholung: reihe({ 0: { rhr: 52, z_rhr: -2, z_hrv: -1.6 } }) }).signale.join() === 'hrv');
pruefe('Frühwarnung: „krank“ im Check-in → sofort Warnung', M.fruehwarnung({ heute: H9, erholung: reihe({}), checkins: [{ date: H9, krank: true }] }).stufe === 'warnung');
pruefe('Frühwarnung: heute noch keine Daten → letzte Nacht zählt', M.fruehwarnung({ heute: M.plus(H9, 1), erholung: reihe({ 0: { rhr: 57, z_hrv: -1.8, atem_delta: 1.2 } }) }).stufe === 'warnung');
const gf = [0, 1, 2].map((i) => ({ date: M.plus(H9, -i), puls: 58, puls_basis: 52 }));
pruefe('Frühwarnung ohne Uhr: Ruhepuls von Hand 3 Tage erhöht → Achtung', M.fruehwarnung({ heute: H9, gefuehl: gf }).stufe === 'achtung');

// Social Jetlag
const sj = [];
for (let i = 1; i <= 28; i++) { const d = M.plus(H9, -i), frei = M.wtag(d) >= 5; sj.push({ date: d, start_h: frei ? 25.5 : 23, ende_h: frei ? 33.5 : 30.5 }); }
const sjl = M.socialJetlag({ heute: H9, erholung: sj });
pruefe('Social Jetlag: Schlafmitte frei gegen Werktag', sjl && nah(sjl.sjl_h, 2.75, 1e-9) && sjl.werkAuf === 390 && sjl.freiAuf === 570 && sjl.freiBett === 90 && sjl.werkBett === 1380, sjl);
pruefe('Social Jetlag: zu wenig Nächte → nichts', M.socialJetlag({ heute: H9, erholung: sj.slice(0, 5) }) === null);

// Termin-Plan: Prüfung um 8 Uhr, sonst Aufstehen 7:00 → am Termintag 6:00, zwei Schritte à 30 min
const tp = (h) => M.terminPlan({ heute: h, termin: { d: '2026-11-03', t: '08:00', art: 'pruefung', n: 'Statistik' }, aufMin: 420, bedarfMin: 480 });
const t5 = tp('2026-10-29');
pruefe('Termin: 5 Tage vorher – Plan mit Start in 4 Tagen', t5.k === 5 && t5.schritte === 2 && t5.phase === 'vorher' && /in 4 Tagen jeden Tag 30 Minuten früher aufstehen – am Termintag um 6:00/.test(t5.tipps[0][1]), t5);
const t2 = tp('2026-11-01');
pruefe('Termin: 2 Tage vorher – Bett 22:15, morgen 06:30', t2.phase === 'kurz' && t2.bettHeute === 1335 && t2.tipps.some((x) => /22:15 ins Bett, morgen um 6:30/.test(x[1])), t2);
const t1 = tp('2026-11-02');
pruefe('Termin: Vortag – Bett 21:45, Wecker 06:00', t1.bettHeute === 1305 && t1.tipps.some((x) => /21:45 ins Bett \(Wecker 6:00\)/.test(x[1])), t1.tipps);
const t0 = tp('2026-11-03');
pruefe('Termin: am Tag selbst – kurz bewegen vor der Prüfung', t0.phase === 'heute' && t0.tipps.some((x) => /zügig gehen/.test(x[1])), t0.tipps);
pruefe('Termin: vorbei oder zu weit weg → nichts', tp('2026-11-04') === null && M.terminPlan({ heute: H9, termin: { d: '2027-03-01', art: 'tour' } }) === null);
pruefe('Termin: mehr als 7 Tage → nur Countdown', M.terminPlan({ heute: H9, termin: { d: '2026-11-20', art: 'tour' } }).phase === 'spaeter');
const kurzfr = ['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'].map((h) => M.terminPlan({ heute: h, termin: { d: '2026-11-01', t: '06:30', art: 'pruefung', e: '2026-10-29' }, aufMin: 414, bedarfMin: 480 }).aufHeute);
pruefe('Termin kurzfristig eingetragen: größere Schritte ab morgen, am Termintag der Wecker', kurzfr.join() === '414,364,314,270', kurzfr);
pruefe('Termin kurzfristig: Tipp nennt die Schrittweite', /jeden Tag 50 Minuten früher/i.test(M.terminPlan({ heute: '2026-10-29', termin: { d: '2026-11-01', t: '06:30', art: 'pruefung', e: '2026-10-29' }, aufMin: 414 }).tipps[0][1]));
pruefe('Termin: ohne Uhrzeit keine Verschiebung', M.terminPlan({ heute: H9, termin: { d: '2026-11-01', art: 'praesentation' }, aufMin: 420 }).schritte === 0);

// Wetter
const wz = { hourly: { time: [], temperature_2m: [], apparent_temperature: [], precipitation_probability: [], cloud_cover: [], uv_index: [] } };
for (let h = 0; h < 48; h++) {
  const tag = h < 24 ? H9 : M.plus(H9, 1), std = h % 24;
  wz.hourly.time.push(tag + 'T' + String(std).padStart(2, '0') + ':00');
  wz.hourly.temperature_2m.push(14 + 14 * Math.sin(Math.PI * Math.max(0, std - 6) / 16));
  wz.hourly.apparent_temperature.push(14 + 15 * Math.sin(Math.PI * Math.max(0, std - 6) / 16));
  wz.hourly.precipitation_probability.push(std >= 15 ? 70 : 10);
  wz.hourly.cloud_cover.push(std < 12 ? 20 : 80);
  wz.hourly.uv_index.push(std >= 11 && std <= 15 ? 6.4 : 1);
}
const wt9 = M.wetterTipps(wz, { heute: H9, aufMin: 420 });
pruefe('Wetter: sonniger Morgen, Regen ab 15 Uhr, Hitze, UV 6', wt9 && /sonnig/.test(wt9.tipps[0][1]) && wt9.regenAb === 15 && wt9.hitze && wt9.tipps.some((x) => /UV-Index 6: zwischen 11 und 16 Uhr/.test(x[1])), wt9);
pruefe('Wetter: Chips Temperatur, Regen, UV', wt9.chips.map((c) => c[1]).join(' | ') === '11–28 °C | Regen ab 15 Uhr | UV 6', wt9.chips);
const kalt = JSON.parse(JSON.stringify(wz)); kalt.hourly.temperature_2m = kalt.hourly.temperature_2m.map((t) => t - 15); kalt.hourly.apparent_temperature = kalt.hourly.apparent_temperature.map((t) => t - 18);
const wk = M.wetterTipps(kalt, { heute: H9, aufMin: 420 });
pruefe('Wetter: Frost-Hinweis, keine Hitze', wk.tipps.some((x) => /Frost/.test(x[1])) && !wk.hitze, wk.tipps);
pruefe('Wetter: keine Daten für heute → nichts', M.wetterTipps(wz, { heute: '2026-12-01' }) === null && M.wetterTipps(null, { heute: H9 }) === null);

// Fokus-Block und Grundlagen-Trend
pruefe('Fokus-Block nach Tagestyp', M.fokusBlock('fokus').arbeit === 50 && M.fokusBlock('normal').runden === 3 && M.fokusBlock('schon').arbeit === 25);
const lr = [];
for (let i = 0; i < 6; i++) lr.push({ date: M.plus(H9, -3 - 6 * i), ef: 1.1, tempo_s: 330 }, { date: M.plus(H9, -45 - 6 * i), ef: 1.0, tempo_s: 345 });
const et = M.efTrend(lr, H9, 'lauf');
pruefe('Grundlagen-Trend Lauf: +10 % → 33 s/km schneller bei gleichem Puls', et && et.pct === 10 && et.sek === 33, et);
const rr = [];
for (let i = 0; i < 5; i++) rr.push({ date: M.plus(H9, -2 - 7 * i), ef: 1.6, np: 210 }, { date: M.plus(H9, -50 - 6 * i), ef: 1.5, np: 200 });
const er = M.efTrend(rr, H9, 'rad');
pruefe('Grundlagen-Trend Rad: +6,7 % → 13 W mehr bei gleichem Puls', er && er.pct === 6.7 && er.watt === 13, er);
pruefe('Grundlagen-Trend: zu wenig Einheiten → nichts', M.efTrend(lr.slice(0, 5), H9, 'lauf') === null);

// ---------- Version 10 ----------
{
const H10 = '2026-11-04';
pruefe('Check-in-Tags: zehn Ursachen, gute Gegenrichtung wo sinnvoll', M.CK_TAGS.length === 10 && M.CK_TAGS.find((t) => t[0] === 'alkohol')[2] === 'Kein Alkohol');
// Trend: 4 Wochen gegen das Halbjahr
const tr = []; for (let i = 0; i < 182; i++) tr.push({ date: M.plus(H10, -i), v: i < 28 ? 52 + (i % 3) : 56 + (i % 3) });
const t1 = M.trend(tr, H10);
pruefe('Trend: Ruhepuls 4 bpm niedriger → Pfeil nach unten', t1 && t1.richtung === -1 && nah(t1.diff, -4, 0.2), t1);
const t2 = M.trend(tr.map((x) => ({ date: x.date, v: 60 + (x.date.charCodeAt(9) % 3) })), H10);
pruefe('Trend: nur übliches Auf und Ab → stabil', t2 && t2.richtung === 0, t2);
pruefe('Trend: zu wenige Werte → nichts', M.trend(tr.slice(0, 20), H10) === null);
// Zeitraum gegen den gleich langen davor
const z1 = M.zeitraum(tr, H10, 30);
pruefe('Zeitraum 30 Tage: Vergleich mit den 30 davor', z1 && z1.b != null && z1.richtung === -1, z1);
const z2 = M.zeitraum(tr.slice(0, 33), H10, 30);
pruefe('Zeitraum: zu wenig davor → nur Schnitt', z2 && z2.b == null && z2.richtung === undefined, z2);
pruefe('Wochen-Summen nach Montag', M.wochen([{ date: '2026-11-02', v: 2 }, { date: '2026-11-08', v: 3 }, { date: '2026-11-09', v: 1 }]).get('2026-11-02') === 5);
// Momente und Bilanz
const ein = []; for (let i = 0; i < 70; i++) if (i % 2 === 0) ein.push({ date: M.plus(H10, -i), min: 50, km: 9, kat: 'lauf' });
const mo = M.momente({ heute: H10, einheiten: ein, tagesform: [], schritte: [] });
pruefe('Rückblick: in der ersten Novemberwoche steht der Oktober bereit', mo.length && mo[0].story === '2026-10', mo.map((x) => x.id));
const bi = M.bilanz({ von: '2026-10-01', bis: '2026-10-31', einheiten: ein, tagesform: [{ date: '2026-10-05', v: 70 }, { date: '2026-10-06', v: 60 }], schritte: [], hrv: [], rhr: [], quests: 12, kraft: [{ name: 'Kniebeuge', vorher: 100, nachher: 108 }] });
pruefe('Monatsbilanz: Einheiten, Kilometer, Dreiklang, Quests, Kraft', bi.einheiten === ein.filter((e) => e.date.slice(0, 7) === '2026-10').length && bi.km === bi.einheiten * 9 && bi.tagesform === 65 && bi.quests === 12 && bi.kraft.length === 1, bi);
// Nachmittagstief
const n1 = M.nachmittagstief({ jetztMin: 14 * 60, schlafH: 6.5, bedarfH: 8, bettMin: 23 * 60 });
pruefe('14 Uhr, 1,5 h Schlaf zu wenig → Power-Nap', n1 && n1.art === 'nap', n1);
pruefe('16 Uhr → kein Nickerchen mehr, lieber gehen', M.nachmittagstief({ jetztMin: 16 * 60, schlafH: 6, bedarfH: 8, bettMin: 23 * 60 }).art === 'gehen');
pruefe('Genug geschlafen → gehen', M.nachmittagstief({ jetztMin: 14 * 60, schlafH: 8, bedarfH: 8, bettMin: 23 * 60 }).art === 'gehen');
pruefe('Vormittags kein Nachmittagstief', M.nachmittagstief({ jetztMin: 11 * 60 }) === null);
pruefe('Früh ins Bett (20:30) → kein Nap um 14:30', M.nachmittagstief({ jetztMin: 14 * 60 + 30, schlafH: 6, bedarfH: 8, bettMin: 20 * 60 + 30 }).art === 'gehen');
// Pause und Wiedereinstieg
pruefe('Pause krank: Tag 3', M.rueckkehr({ seit: '2026-11-02', art: 'krank' }, H10).phase === 'pause' && M.rueckkehr({ seit: '2026-11-02', art: 'krank' }, H10).tage === 3);
pruefe('Angeschlagen: eigene Phase', M.rueckkehr({ seit: '2026-11-03', art: 'angeschlagen' }, H10).phase === 'angeschlagen');
const r0 = M.rueckkehr({ seit: '2026-11-01', art: 'krank', gesund: H10 }, H10), r3 = M.rueckkehr({ seit: '2026-11-01', art: 'krank', gesund: '2026-11-01' }, H10);
pruefe('Gesund heute → Stufe 1 (höchstens 20 min)', r0.phase === 'rueckkehr' && r0.stufe === 0 && r0.max === 20, r0);
pruefe('Drei Tage gesund → Stufe 3', r3.stufe === 2, r3);
pruefe('Beschwerden zurück → eine Stufe zurück', M.rueckkehr({ seit: '2026-11-01', art: 'krank', gesund: '2026-11-01', zurueck: 1 }, H10).stufe === 1);
pruefe('Nach 7 Tagen: geschafft', M.rueckkehr({ seit: '2026-10-20', art: 'krank', gesund: '2026-10-25' }, H10).phase === 'fertig');
// Mini-Experiment: deutlicher Unterschied nur bei großem Effekt
const ER = [], start = '2026-10-21';
for (let i = -16; i <= 8; i++) { const d = M.plus(start, i); ER.push({ date: d, schlaf_h: i >= 1 && i <= 7 ? 7.9 + (i % 2) * 0.1 : 6.9 + (Math.abs(i) % 3) * 0.1, hrv: 50 + ((i + 20) % 4), rhr: 55, score: 60 }); }
const ex = M.experimentVergleich({ start, tage: [0, 1, 2, 3, 4, 5, 6].map((i) => M.plus(start, i)), erholung: ER, checkins: [] });
const exS = ex.find((x) => x.id === 'schlaf'), exH = ex.find((x) => x.id === 'hrv'), exB = ex.find((x) => x.id === 'befinden');
pruefe('Experiment: 1 h mehr Schlaf → deutlich besser', exS && exS.deutlich && exS.gut, exS);
pruefe('Experiment: HRV gleich → kein klarer Unterschied', exH && !exH.deutlich, exH);
pruefe('Experiment: ohne Check-ins → zu wenig Daten', exB && exB.zuWenig, exB);
pruefe('Experiment: ohne Tage → nichts', M.experimentVergleich({ start, tage: [] }) === null);
// Ursachen-Tags im Einfluss: Alkohol am Abend → niedrigere HRV am Morgen; Top 3 nennt die gute Gegenrichtung
const ckT = [], erT = [];
for (let i = 1; i <= 60; i++) {
  const d = M.plus(H10, -i), alk = i % 3 === 0; // Tag d: Alkohol → Check-in am Morgen danach
  ckT.push({ date: M.plus(d, 1), schlaf: 4, energie: 4, muskeln: 4, stress: 4, stimmung: 4, tags: alk ? ['alkohol'] : ['draussen'] });
  erT.push({ date: M.plus(d, 1), hrv: alk ? 40 + (i % 4) : 55 + (i % 4), rhr: 55, schlaf_h: 7.5, score: 65 });
}
const ef = M.einfluss({ heute: H10, erholung: erT, checkins: ckT, tage: [], tagebuch: [], einheiten: [], gym: [], flow: [], stack: [] });
const fa = ef.funde.find((f) => f.faktor === 'tag:alkohol' && f.ziel === 'hrv');
pruefe('Einfluss: Tag „Alkohol“ → HRV niedriger erkannt', fa && !fa.gut, ef.funde.map((f) => [f.faktor, f.ziel, f.gut]).slice(0, 6));
const t3 = M.top3(ef, 3);
pruefe('Top 3: nennt „Kein Alkohol“ statt „Alkohol“', t3.some((x) => x.label === 'Kein Alkohol'), t3.map((x) => x.label));
pruefe('Top 3: höchstens drei, je Gewohnheit einmal', t3.length <= 3 && new Set(t3.map((x) => x.faktor)).size === t3.length);
pruefe('Top 3: leer ohne Funde', M.top3({ funde: [] }).length === 0 && M.top3(null).length === 0);
// Push im Pause-Modus
const P = require(path.join(__dirname, '..', 'lib', 'push.js'));
pruefe('Push: krank → kein Training', /kein Training/.test(P.pauseZeile({ seit: '2026-11-02', art: 'krank' }, H10)));
pruefe('Push: Wiedereinstieg Stufe 2 von 4', P.pauseZeile({ seit: '2026-11-01', art: 'krank', gesund: '2026-11-03' }, H10) === 'Wiedereinstieg Stufe 2 von 4: heute höchstens 30 Minuten, locker.');
pruefe('Push: ohne Pause nichts', P.pauseZeile({ alt: [] }, H10) === '' && P.pauseZeile(null, H10) === '' && P.pauseZeile({ seit: 'gestern', art: 'krank' }, H10) === '');
}

// ---------- Version 52: Kraft-Effekt – was schwere Bein-Sätze für Rad und Laufen erwarten lassen ----------
{
  const S = (n, o) => Array.from({ length: n }, () => Object.assign({ w: [1, 1], kg: 100, wdh: 5 }, o || {}));
  const a4 = M.kraftAnteil(S(4)), a2 = M.kraftAnteil(S(2)), a8 = M.kraftAnteil(S(8));
  pruefe('Kraft: vier schwere Bein-Sätze sind eine volle Einheit', a4.rad === 1 && a4.lauf === 1 && a4.n === 4, a4);
  pruefe('Kraft: zwei schwere Sätze sind eine halbe, acht nicht mehr als eine ganze', a2.rad === 0.5 && a8.rad === 1 && a8.satzRad === 8, [a2, a8]);
  pruefe('Kraft: 9–12 Wiederholungen zählen zu 70 %, 13–20 zu 40 %, mehr zu 20 %', nah(M.kraftAnteil(S(4, { wdh: 10 })).rad, 0.7) && nah(M.kraftAnteil(S(4, { wdh: 15 })).rad, 0.4) && nah(M.kraftAnteil(S(4, { wdh: 25 })).rad, 0.2));
  pruefe('Kraft: ohne Gewicht zählt ein Satz zu 30 %', nah(M.kraftAnteil(S(4, { kg: 0 })).lauf, 0.3) && nah(M.kraftAnteil(S(4, { kg: null })).lauf, 0.3));
  const sp = M.kraftAnteil(S(4, { w: [0.3, 1], kg: 0, wdh: 10, sprung: true }));
  pruefe('Kraft: Sprünge zählen fürs Laufen voll, fürs Rad zu 30 %', sp.lauf === 1 && nah(sp.rad, 0.3), sp);
  const leerA = M.kraftAnteil([{ w: [1, 1], kg: 100, wdh: 0 }, null, { kg: 100, wdh: 5 }]);
  pruefe('Kraft: Sätze ohne Wiederholungen oder ohne Bein-Gewicht zählen nicht', leerA.n === 0 && leerA.rad === 0 && M.kraftAnteil(null).n === 0, leerA);

  const H = '2026-11-12', mo = (i) => M.plus(M.montag(H), -7 * i); // i Wochen vor der laufenden
  const bau = (n, o) => Array.from({ length: n }, (_, k) => Object.assign({ mo: mo(n - 1 - k), rad: 2, lauf: 2, idx: 1 + 0.25 * ((k + 1) / n) }, o || {})); // n Wochen, je zwei volle Einheiten, Kraft steigt auf +25 %
  const E10 = M.kraftEffekt({ wochen: bau(10), heute: H });
  pruefe('Kraft-Effekt: zehn Wochen, zweimal pro Woche, +25 % Kraft → Laufen etwa 3,8 %, Rad etwa 2,5 %', nah(E10.effekt.lauf.m, 0.0379, 0.0005) && nah(E10.effekt.rad.m, 0.0253, 0.0005), E10.effekt);
  pruefe('Kraft-Effekt: Regelmäßigkeit nach zehn Wochen 72 %', nah(E10.reiz.lauf, 1 - Math.pow(0.88, 10), 1e-6) && E10.reiz.rad === E10.reiz.lauf, E10.reiz);
  pruefe('Kraft-Effekt: Spanne halb bis anderthalbfach', nah(E10.effekt.lauf.lo, E10.effekt.lauf.m / 2) && nah(E10.effekt.lauf.hi, E10.effekt.lauf.m * 1.5), E10.effekt.lauf);
  pruefe('Kraft-Effekt: Zuwachs und Index stimmen', nah(E10.zuwachs, 0.25) && nah(E10.index, 1.25) && E10.n === 10 && E10.ruht === 0, [E10.zuwachs, E10.index, E10.n, E10.ruht]);
  const Emax = M.kraftEffekt({ wochen: bau(60, { idx: 2 }), heute: H });
  pruefe('Kraft-Effekt: nie über der Kappe – 6 % Laufen, 4 % Rad, Spanne höchstens 8 % und 6 %', Emax.effekt.lauf.m <= 0.06 && Emax.effekt.rad.m <= 0.04 && Emax.effekt.lauf.hi <= 0.08 + 1e-12 && Emax.effekt.rad.hi <= 0.06 + 1e-12 && Emax.effekt.lauf.m > 0.055, Emax.effekt);
  const Eflach = M.kraftEffekt({ wochen: bau(10, { idx: 1 }), heute: H });
  pruefe('Kraft-Effekt: ohne Kraftzuwachs kein Effekt – auch bei hoher Regelmäßigkeit', Eflach.effekt.lauf.m === 0 && Eflach.effekt.rad.m === 0 && Eflach.reiz.lauf > 0.7, Eflach);
  const Eohne = M.kraftEffekt({ wochen: bau(10, { idx: null }), heute: H });
  pruefe('Kraft-Effekt: ohne Startwert (noch kein Index) kein Effekt', Eohne.effekt.lauf.m === 0 && Eohne.index === 1, Eohne.effekt);
  // Halten: danach 13 Wochen nur noch eine Einheit pro Woche
  const halten = bau(10).map((w, k) => Object.assign({}, w, { mo: mo(22 - k) })).concat(Array.from({ length: 13 }, (_, k) => ({ mo: mo(12 - k), rad: 1, lauf: 1, idx: 1.25 })));
  const Eh = M.kraftEffekt({ wochen: halten, heute: H });
  pruefe('Kraft-Effekt: eine Einheit pro Woche hält, was aufgebaut ist', Eh.reiz.lauf >= E10.reiz.lauf && Eh.effekt.lauf.m >= E10.effekt.lauf.m - 1e-9, [Eh.reiz.lauf, E10.reiz.lauf]);
  // Pause: acht Wochen nichts
  const pause = bau(10).map((w, k) => Object.assign({}, w, { mo: mo(18 - k) }));
  const Ep = M.kraftEffekt({ wochen: pause, heute: H });
  pruefe('Kraft-Effekt: nach acht Wochen Pause ist das meiste weg', Ep.reiz.lauf < E10.reiz.lauf * 0.32 && Ep.reiz.lauf > 0 && Ep.ruht === 9 && Ep.effekt.lauf.m < E10.effekt.lauf.m * 0.5, [Ep.reiz.lauf, Ep.ruht, Ep.effekt.lauf.m]);
  // Die laufende Woche baut nicht ab: Montagmorgen ohne Einheit steht derselbe Wert wie Sonntagabend
  const bisLetzte = bau(10).map((w, k) => Object.assign({}, w, { mo: mo(10 - k) }));
  const Em = M.kraftEffekt({ wochen: bisLetzte, heute: H });
  pruefe('Kraft-Effekt: die laufende Woche baut noch nicht ab', nah(Em.reiz.lauf, E10.reiz.lauf, 1e-9) && Em.ruht === 1, [Em.reiz.lauf, E10.reiz.lauf, Em.ruht]);
  // Seit dem letzten Test: nur was danach dazukam, zählt in der Prognose
  const Et = M.kraftEffekt({ wochen: bau(10), heute: H, seit: { rad: mo(4), lauf: mo(4) } });
  pruefe('Kraft-Effekt: nach einem Test zählt nur der Zuwachs seitdem', Et.seit.lauf.m > 0 && Et.seit.lauf.m < Et.effekt.lauf.m && nah(Et.seit.lauf.m + Et.seit.lauf.davor, Et.effekt.lauf.m, 1e-9), Et.seit);
  pruefe('Kraft-Effekt: ohne bekannten Test zählt alles', nah(E10.seit.lauf.m, E10.effekt.lauf.m) && E10.seit.lauf.davor === 0 && nah(M.kraftEffekt({ wochen: bau(10), heute: H, seit: { rad: '2025-01-01', lauf: '2025-01-01' } }).seit.rad.m, E10.effekt.rad.m), E10.seit);
  const Eheute = M.kraftEffekt({ wochen: bau(10), heute: H, seit: { rad: H, lauf: H } });
  pruefe('Kraft-Effekt: Test in dieser Woche → fast nichts mehr in der Prognose', Eheute.seit.lauf.m < E10.effekt.lauf.m * 0.2 && Eheute.seit.lauf.m >= 0, Eheute.seit.lauf);
  // Der Index zählt zwölf Wochen: ein alter Höchststand ohne neue Werte verfällt
  const alt = [{ mo: mo(20), rad: 2, lauf: 2, idx: 1.3 }].concat(Array.from({ length: 6 }, (_, k) => ({ mo: mo(5 - k), rad: 2, lauf: 2, idx: 1.05 })));
  const Ea = M.kraftEffekt({ wochen: alt, heute: H });
  pruefe('Kraft-Effekt: es zählt der höchste Stand der letzten zwölf Wochen', nah(Ea.index, 1.05), Ea.index);
  const leerE = M.kraftEffekt({ wochen: [], heute: H });
  pruefe('Kraft-Effekt: ohne Einheiten nichts – und ungültige Eingaben stören nicht', leerE.n === 0 && leerE.effekt.lauf.m === 0 && M.kraftEffekt(null).n === 0 && M.kraftEffekt({ wochen: [{ mo: 'x', rad: 2 }, null], heute: H }).n === 0 && M.kraftEffekt({ wochen: bau(3), heute: 'heute' }).n === 0);
  pruefe('Kraft-Effekt: Wochen in der Zukunft zählen nicht', M.kraftEffekt({ wochen: [{ mo: M.plus(M.montag(H), 7), rad: 2, lauf: 2, idx: 1.2 }], heute: H }).n === 0);
  pruefe('Kraft-Effekt: die letzten zwölf Wochen für die Anzeige', E10.wochen.length === 10 && Emax.wochen.length === 12 && Emax.wochen[11].mo === M.montag(H));
}

// ---------- Version 53: Warum diese Einheit und Deine Entwicklung ----------
{
  const fs = require('fs');
  // Jede Einheit aus der Trainingsbibliothek (und was nur der Plan baut) hat ein Warum mit bekannten Merkmalen
  const bib = fs.readFileSync(path.join(__dirname, '..', 'public', 'bibliothek.js'), 'utf8');
  const paare = []; let sp = null;
  bib.split('\n').forEach((z) => { const k = /^\s*\['(laufen|rad|schwimmen|kraft|mobil)', '/.exec(z); if (k) sp = k[1]; if (sp) for (const m of z.matchAll(/\['([a-z_0-9]+)', \d+, [012], '/g)) paare.push([sp, m[1]]); });
  let sk = null; bib.split('\n').forEach((z) => { const k = /^    (laufen|rad|schwimmen): \[$/.exec(z); if (k) sk = k[1]; const m = sk && / pt: '([a-z_0-9]+)'/.exec(z); if (m) paare.push([sk, m[1]]); }); // Version 70: Trainingsarten des Katalogs
  const vp = /const VON_PLAN = \{([\s\S]*?)\n  \};/.exec(bib)[1]; vp.split('\n').forEach((z) => { const k = /^\s*(laufen|rad|schwimmen): \{/.exec(z); if (k) for (const m of z.slice(z.indexOf('{') + 1).matchAll(/([a-z_0-9]+): '/g)) paare.push([k[1], m[1]]); }); // und alles, was der Plan baut
  const ARTEN = ['locker', 'lang', 'qual', 'regeneration', 'koppel', 'opener', 'test', 'rennen', 'technik', 'kraft', 'mobil'];
  const fehlt = paare.filter(([a, b]) => { const T = M.warumTyp(a, b); return !T.bekannt || !T.kern || !T.marker.length || T.marker.length > 4 || !ARTEN.includes(T.art) || T.marker.some((m) => !M.MARKER[m.id] || !(m.stufe >= 1 && m.stufe <= 3)); });
  pruefe('Warum: jede Einheit der Bibliothek und des Plans hat Kern, 1–4 Merkmale und eine Dauer-Art', paare.length >= 60 && !fehlt.length, { n: paare.length, fehlt });
  pruefe('Warum: unbekannte Typen fallen auf locker zurück, ohne Fehler', M.warumTyp('laufen', 'gibtsnicht').art === 'locker' && M.warumTyp('laufen', 'gibtsnicht').bekannt === false);
  pruefe('Warum: harte Minuten aus dem Ablauf', M.hartMin(['15 min einlaufen', '4 × 4 min hart']) === 16 && M.hartMin(['2 × 20 min Tempo']) === 40 && M.hartMin(['25 min am Stück']) === 25 && M.hartMin(['6 × 1,5 min']) === 9 && M.hartMin(['locker']) === null);
  const basis = { sport: 'laufen', typ: 'locker', min: 30, hart: 0, woche: { nr: 3, N: 35, phaseName: 'Vorbereitung', phaseText: 'Grundlage.', min: 195, vorMin: 185, sportMin: 30, nSport: 1, hart: [] }, grenzen: { minmin: 30, sessmax: 75 }, nachbarn: {} };
  const W1 = M.warumEinheit(basis);
  pruefe('Warum: der einzige Lauf auf der kürzesten Länge sagt das so', /dein einziger Lauf/.test(W1.dauer.satz) && /kürzeste Länge/.test(W1.dauer.satz) && /Unter 30 min/.test(W1.dauer.kuerzer), W1.dauer);
  pruefe('Warum: bei einem lockeren Lauf unter einer Stunde fragt das Blatt „Warum nicht eine Stunde?“', W1.dauer.fragen.laenger === 'Warum nicht eine Stunde?' && /Mehr gibt dein Wochenumfang gerade nicht her/.test(W1.dauer.laenger), W1.dauer);
  const W2 = M.warumEinheit(Object.assign({}, basis, { sprung60: { pct: 33, text: '33 % länger als dein längster Lauf der letzten 30 Tage (45 min am 3. Nov.).', quelle: 'Frandsen et al., Br J Sports Med 2025' } }));
  pruefe('Warum: eine Stunde wäre ein Sprung über den längsten Lauf – mit Studie', /^Eine Stunde wäre 33 % länger/.test(W2.dauer.laenger) && W2.quellen.includes('Frandsen et al., Br J Sports Med 2025'), W2.dauer.laenger);
  const W3 = M.warumEinheit(Object.assign({}, basis, { min: 45, woche: Object.assign({}, basis.woche, { sportMin: 175, nSport: 3, langMin: 90 }) }));
  pruefe('Warum: mehrere Läufe – die lange Einheit und die übrigen', /der Rest verteilt sich auf 2 weitere Einheiten/.test(W3.dauer.satz) && /schon ihre lange Einheit \(1:30 h\)/.test(W3.dauer.laenger), W3.dauer);
  const lang = M.warumEinheit({ sport: 'laufen', typ: 'lang', min: 65, lang: true, leicht: true, woche: { nr: 20, N: 35, phaseName: 'Grundlage', min: 370, vorMin: 580, sportMin: 100, nSport: 2 }, grenzen: { langCap: 105, langCap0: 150, capGrund: 'rennen' }, rennName: 'Ironman', verlauf: [{ nr: 19, min: 65 }, { nr: 20, min: 65, ist: true, leicht: true }], nachbarn: {} });
  pruefe('Warum: langer Lauf – „Warum nicht 40 Minuten?“ und die Obergrenze der Entlastungswoche', lang.dauer.fragen.kuerzer === 'Warum nicht 40 Minuten?' && /1:45 h statt 2:30 h/.test(lang.dauer.satz) && /so lang wie letzte Woche/.test(lang.dauer.satz) && /65 % deiner Laufzeit/.test(lang.dauer.satz), lang.dauer.satz);
  const radLang = M.warumEinheit({ sport: 'rad', typ: 'lang', min: 150, lang: true, woche: { sportMin: 240, nSport: 2 }, grenzen: { langCap: 330, capGrund: 'ziel' }, nachbarn: {} });
  pruefe('Warum: lange Fahrt – „Warum nicht eine Stunde?“', radLang.dauer.fragen.kuerzer === 'Warum nicht eine Stunde?' && /Radzeit/.test(radLang.dauer.satz), radLang.dauer);
  const q = M.warumEinheit({ sport: 'rad', typ: 'sweetspot', min: 80, hart: 2, q: true, bau: ['15 min einfahren', '3 × 15 min Sweet Spot', '10 min ausfahren'], woche: {}, grenzen: { qmin: 60 }, nachbarn: {} });
  const summe = q.dauer.teile.reduce((a, t) => a + t.m, 0);
  pruefe('Warum: harte Einheit – Rahmen und Hauptteil ergeben die Dauer, auf dem Rad heißt es Einfahren', summe === 80 && q.dauer.teile[0].t === 'Einfahren' && /davon etwa 45 min hart/.test(q.dauer.teile[1].t) && q.dauer.fragen.laenger === 'Warum nicht mehr harte Minuten?', q.dauer.teile);
  const reg = M.warumEinheit({ sport: 'rad', typ: 'regeneration', min: 60, woche: {}, grenzen: {}, nachbarn: {} });
  pruefe('Warum: Regeneration nennt die geplante Länge statt einer festen Grenze', /1:00 h/.test(reg.dauer.satz) && !/45 Minuten/.test(reg.dauer.satz), reg.dauer.satz);
  const wo = M.warumWoche({ woche: { nr: 22, N: 35, phaseName: 'Grundlage', phaseText: 'Viel locker.', min: 635, vorMin: 455, vorLeicht: true, vor2Min: 575, hart: [] }, nachbarn: {}, hart: 0 });
  pruefe('Warum: nach einer Entlastungswoche vergleicht die Woche mit der letzten vollen', /\+10 % zur letzten vollen Woche/.test(wo.fokus), wo.fokus);
  const mod = M.warumWoche({ woche: { nr: 5, N: 35, phaseName: 'Grundlage', min: 300 }, nachbarn: { vor: { lang: true }, nach: { hart: true, titel: 'Schwelle' } }, hart: 1, typ: 'tempo' });
  pruefe('Warum: zügige Einheit nach der langen heißt nicht „locker“', /zügig, aber nicht hart/.test(mod.nachbarn) && !/: locker/.test(mod.nachbarn), mod.nachbarn);
  const ren = M.warumRennen({ sport: 'laufen', typ: 'lauf_abc', rennen: { name: 'Ironman', tage: 90, legs: [{ typ: 'swim', km: 3.8, t: 3900 }, { typ: 'bike', km: 180, t: 17100 }, { typ: 'run', km: 42.195, t: 11160 }] } }, M.warumTyp('laufen', 'lauf_abc'));
  pruefe('Warum: Lauftechnik im Rennen – rund so viele Schritte', /rund 31\.000 Schritte/.test(ren.satz), ren.satz);

  // Deine Entwicklung: Stand, Vergleich, Schwellen
  const H = '2026-11-14', tag = (n) => M.plus(H, -n);
  const reihe = (von, bis, schritt, f) => { const P = []; for (let d = von; d >= bis; d -= schritt) P.push({ date: tag(d), v: f(d) }); return P; };
  const P1 = reihe(400, 0, 4, (d) => 700 + d * 0.2); // ein Jahr: weniger Herzschläge pro km, je näher an heute
  const m1 = M.metrik(P1, H, { id: 'lauf', gut: -1, pct: 2 });
  pruefe('Entwicklung: Stand aus den letzten sechs Wochen, Vergleich vor 3, 6 und 12 Monaten', m1 && !m1.jetzt.duenn && m1.jetzt.n >= 10 && m1.vergleich[3] && m1.vergleich[6] && m1.vergleich[12], m1 && m1.jetzt);
  pruefe('Entwicklung: weniger Schläge heißt besser (Richtung +1)', m1.vergleich[12].richtung === 1 && m1.vergleich[12].diff < 0, m1.vergleich[12]);
  const m2 = M.metrik(reihe(400, 0, 4, () => 700), H, { id: 'lauf', gut: -1, pct: 2 });
  pruefe('Entwicklung: unter 2 % gilt als stabil', m2.vergleich[3].richtung === 0);
  const m3 = M.metrik(reihe(300, 120, 5, () => 650), H, { id: 'lauf', gut: -1, pct: 2 });
  pruefe('Entwicklung: länger keine Einheit – der letzte Stand ohne Vergleich', m3 && m3.jetzt.alt === true && !Object.keys(m3.vergleich).length, m3 && m3.jetzt);
  pruefe('Entwicklung: dasselbe Datum n Monate früher, am Monatsende gekappt', M.monateZurueck('2026-05-31', 3) === '2026-02-28' && M.monateZurueck('2026-01-15', 1) === '2025-12-15' && M.monateZurueck('2026-11-14', 12) === '2025-11-14');
  const a = { hf_max: 195, vt1_hf: 150 }, run = (o) => Object.assign({ id: 'r', date: tag(3), type: 'running', dist_m: 8000, moving_s: 2700, avg_hr: 140, speed: 3, z1_s: 1500, z2_s: 1000, z3_s: 200, z4_s: 0, z5_s: 0 }, o);
  const LP = M.laufPunkte([run({}), run({ id: 'hart', z4_s: 800, z5_s: 200 }), run({ id: 'kurz', moving_s: 900 }), run({ id: 'puls', avg_hr: 160 }), run({ id: 'gap', gap_speed: 3.2 }), run({ id: 'rad', type: 'cycling' })], a);
  pruefe('Entwicklung: nur lockere Läufe ab 20 min unter der Schwelle (+5), steigungsbereinigt', LP.map((p) => p.id).join(',') === 'r,gap' && nah(LP[0].v, (140 * 1000) / (60 * 3), 1e-9) && nah(LP[1].v, (140 * 1000) / (60 * 3.2), 1e-9), LP);
  const SP = M.schwimmPunkte([{ id: 's1', date: tag(5), type: 'lap_swimming', dist_m: 2000, moving_s: 2400, pool_m: 2500, zuege_laenge: 18 }, { id: 's2', date: tag(9), type: 'lap_swimming', dist_m: 1500, moving_s: 1800, pool_m: 5000, zuege_laenge: 36 }, { id: 's3', date: tag(12), type: 'lap_swimming', dist_m: 1800, moving_s: 2160, pool_m: 2500, zuege_laenge: 17 }]);
  pruefe('Entwicklung: Beckenlänge in Zentimetern, nur die übliche Bahn, Züge auf 25 m', SP.length === 2 && SP.every((p) => p.bahn === 25) && SP[0].zuege === 18 && nah(SP[0].v, 120), SP);
  const ein = (d, typ, min) => ({ date: tag(d), type: typ, moving_s: min * 60 });
  const E = []; for (let w = 0; w < 6; w++) { E.push(ein(w * 7 + 1, 'running', 40), ein(w * 7 + 3, 'cycling', 60)); } for (let w = 9; w < 20; w++) E.push(ein(w * 7 + 2, 'running', 45), ein(w * 7 + 4, 'lap_swimming', 50));
  const RG = M.regelmaessig(E, H);
  pruefe('Entwicklung: Wochen in Folge und die letzte Pause', RG.wochen >= 5 && RG.wochen <= 6 && RG.pause && RG.pause.wochen >= 2 && RG.aktiv52 >= 16, RG);
  pruefe('Entwicklung: die Anpassungsuhr ist nach Wochen geordnet und belegt', M.ANPASSUNG.length >= 5 && M.ANPASSUNG.every((x, i, L) => !i || x.ab >= L[i - 1].ab) && M.ANPASSUNG.every((x) => x.quelle && x.titel && x.text), M.ANPASSUNG.map((x) => x.ab));
  pruefe('Entwicklung: der Text zur Pause behauptet nichts über den Wiedereinstieg', !/Wiedereinstieg/.test(M.ANPASSUNG_PAUSE.text) && /Mujika/.test(M.ANPASSUNG_PAUSE.quelle));
  const EW = { lauf: Object.assign({}, m1, { ref: 145, tempo: { jetzt: 330, 3: 340, 6: 345, 12: 360 } }), marker: {}, training: { schlaege: 2.3e6, stunden: 281 } };
  const F = M.entwicklungFakten(EW, { nf: (x, d) => String(d ? x.toFixed(d) : Math.round(x)).replace('.', ','), mmss: (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') }, 12);
  const fk = F.find((x) => x.id === 'lauf_km'), ft = F.find((x) => x.id === 'tempo_puls');
  pruefe('Entwicklung: Fakten – ein Kilometer kostet weniger, mit Marathon-Rechnung', fk && fk.ton === 'gut' && /weniger als vor einem Jahr/.test(fk.text) && /Marathon/.test(fk.text), fk);
  pruefe('Entwicklung: Fakten – Tempo bei gleichem Puls, ohne Zeilenumbruch vor /km', ft && /5:30\u00a0\/km/.test(ft.text) && /6:00\u00a0\/km/.test(ft.text), ft && ft.text);
  pruefe('Entwicklung: Fakten – Herzschläge im Training', F.some((x) => x.id === 'herz_training' && /2,3 Millionen/.test(x.text)));
  const EWx = M.entwicklung({ einheiten: [], tage: [], vo2: [], pmc: [], athlet: a, heute: H, entkopplung: reihe(200, 0, 7, (d) => 3 + d / 20).map((p, i) => Object.assign(p, { id: 'k' + i })) });
  pruefe('Entwicklung: Puls-Drift kommt im Browser aus den Analysen der Einheiten', EWx.marker.entkopplung && EWx.marker.entkopplung.jetzt && EWx.marker.entkopplung.vergleich[3].richtung === 1, EWx.marker.entkopplung && EWx.marker.entkopplung.vergleich);
}


// ---------- Version 62: Verlauf einer Einheit, Lauftechnik, Zielzeiten – mit erfundenen Messreihen ----------
{
  const V = M.verlauf, TK = M.technik, ZZ = M.zielzeit;
  // Ein Lauf wie von der Uhr: 10 min einlaufen, 5 × (4 min schnell, 2 min traben), 8 min auslaufen – jede Sekunde ein Messpunkt
  const KEYS = ['sumDuration', 'sumDistance', 'directSpeed', 'directHeartRate', 'directDoubleCadence', 'directGroundContactTime', 'directVerticalOscillation', 'directStrideLength', 'directElevation'];
  const lauf = (teile, hoehe) => { // teile: [[Sekunden, m/s, Puls, Schritte, Bodenkontakt]]
    const rows = []; let t = 0, d = 0, hr = teile[0][2];
    teile.forEach(([sek, v, ziel, kad, gct]) => { for (let i = 0; i < sek; i++) { t++; d += v; hr += (ziel - hr) * 0.03; rows.push({ metrics: [t, d, v + 0.04 * Math.sin(t / 7), Math.round(hr), kad + (t % 3) - 1, gct + (t % 5) - 2, 85 + (t % 4), (v / (kad / 60)) * 1000, hoehe ? hoehe(d) : 120 + 0.3 * Math.sin(d / 180)] }); } });
    return { metricDescriptors: KEYS.map((key, metricsIndex) => ({ key, metricsIndex })), activityDetailMetrics: rows };
  };
  const IV = [[600, 3.0, 138, 164, 262]]; for (let k = 0; k < 5; k++) IV.push([240, 4.2 - 0.03 * k, 172, 178, 228], [120, 2.6, 150, 160, 270]); IV.push([480, 2.9, 140, 163, 264]);
  const S = V.auswerten(lauf(IV), { sport: 'lauf' });
  const reps = S && S.ab ? S.ab.teile.filter((t) => t.typ === 'int') : [];
  pruefe('Verlauf: fünf Intervalle erkannt, je etwa 4 Minuten', reps.length === 5 && reps.every((t) => Math.abs(t.bis - t.von - 240) <= 20), S && S.ab && { art: S.ab.art, text: S.ab.text, n: reps.length, typen: S.ab.teile.map((t) => t.typ + ':' + Math.round(t.bis - t.von)) });
  pruefe('Verlauf: Einlaufen vor und Auslaufen nach den Intervallen', !!S && S.ab.teile[0].typ !== 'int' && S.ab.teile[S.ab.teile.length - 1].typ !== 'int' && S.ab.teile[0].von < 60);
  pruefe('Verlauf: jede Wiederholung mit Tempo, Puls, Schrittfrequenz und Bodenkontakt', reps.every((t) => t.p > 230 && t.p < 250 && t.hf > 150 && t.kad >= 176 && t.kad <= 180 && t.gct >= 224 && t.gct <= 232), reps[0]);
  pruefe('Verlauf: Kilometer lückenlos, Strecke stimmt', !!S && S.kmSchritt === 1 && S.km.length >= 9 && Math.abs(S.ganz.m - IV.reduce((a, t) => a + t[0] * t[1], 0)) < 30, S && { km: S.km.length, m: S.ganz.m });
  pruefe('Verlauf: verdichtet auf höchstens 800 Fächer, Zeit und Strecke wachsen', !!S && S.x.n <= 800 && S.x.t.length === S.x.n && S.x.t.every((x, i, L) => !i || x > L[i - 1]) && S.x.d.every((x, i, L) => !i || x >= L[i - 1]), S && S.x.n);
  pruefe('Verlauf: Technik je Tempo nur aus gleichmäßigem Laufen (Fächer mit Zeit und Schrittfrequenz)', !!S && Array.isArray(S.tb) && S.tb.length >= 2 && S.tb.every((r) => r[1] > 0 && r[2] > 150), S && S.tb);
  const X = V.reiheVonX(S), b = X && V.bereich(X, reps[1].von, reps[1].bis, { sport: 'lauf' });
  pruefe('Verlauf: ein eigener Bereich aus dem verdichteten Verlauf trifft das Intervall', !!b && Math.abs(b.p - reps[1].p) < 6 && Math.abs(b.s - (reps[1].bis - reps[1].von)) < 12, b && { p: b.p, s: b.s, soll: reps[1].p });
  const VS = V.vorschlaege(S, 'lauf');
  pruefe('Verlauf: Vorschläge für eigene Bereiche – alle Intervalle, höchstens sechs, innerhalb der Einheit', VS.length >= 2 && VS.length <= 6 && VS.some((v) => /Intervalle/.test(v.name)) && VS.every((v) => v.von >= 0 && v.bis > v.von && v.bis <= S.x.t[S.x.n - 1] + 1), VS.map((v) => v.name));
  const a62 = { vt1_pace_s_km: 300, vt2_pace_s_km: 250, vt1_hf: 152, vt2_hf: 172, hf_max: 190, gewicht_ref_kg: 75, ftp_ref_w: 260, css_s_100m: 100, cda_m2: 0.3, kadenz_ziel_spm: 172, groesse_cm: 180 };
  const EK = V.erkenntnisse(S, { sport: 'lauf', a: a62, C: {}, ziele: [{ name: '10 km', pace: 240 }] });
  pruefe('Erkenntnisse: das Wichtigste zuerst, jede mit Titel, Text und Ton', EK.length >= 2 && EK.every((e, i, L) => e.titel && e.text && ['gut', 'hinweis', 'achtung', 'neutral'].includes(e.ton) && (!i || e.prio >= L[i - 1].prio)), EK.map((e) => e.id + ':' + e.prio));
  pruefe('Erkenntnisse: die Intervalle werden bewertet und mit dem Zieltempo verglichen', EK.some((e) => /^iv/.test(e.id)) && EK.some((e) => /Zieltempo für 10 km/.test(e.text)), EK.filter((e) => /^iv/.test(e.id)).map((e) => e.text.slice(0, 160)));
  pruefe('Erkenntnisse: kein Berg-Hinweis auf flacher Strecke', !EK.some((e) => e.id === 'bergauf' || e.id === 'anstieg'), EK.map((e) => e.id));
  // Ein welliger Dauerlauf: 2 km flach, 1,2 km mit 5 % bergauf, 1,2 km mit 5 % bergab, 2 km flach
  const berg = (d) => 100 + (d < 2000 ? 0 : d < 3200 ? (d - 2000) * 0.05 : d < 4400 ? 60 - (d - 3200) * 0.05 : 0);
  const SB = V.auswerten(lauf([[667, 3.0, 140, 166, 258], [480, 2.5, 160, 168, 262], [343, 3.5, 146, 170, 250], [667, 3.0, 142, 166, 258]], berg), { sport: 'lauf', elev_m: 60, elev_ab: 60 });
  pruefe('Steigung: ein Anstieg mit rund 60 Höhenmetern und 5 % – der flache Anlauf zählt nicht mit', !!SB && SB.an.length === 1 && Math.abs(SB.an[0].hm - 60) <= 10 && SB.an[0].st >= 4 && SB.an[0].st <= 6 && SB.an[0].von > 500 && SB.an[0].m < 1400, SB && SB.an);
  pruefe('Steigung: bergauf langsamer als flach, bergab schneller – mit Zeit je Fach', !!SB && !!SB.st && (() => { const F = SB.st, fl = F.find((x) => x.name === 'flach'), auf = F.find((x) => x.name === 'bergauf'), ab = F.find((x) => x.name === 'bergab'); return !!fl && !!auf && !!ab && auf.p > fl.p + 40 && ab.p < fl.p - 30 && auf.s > 400 && ab.s > 280 && fl.s > 1200; })(), SB && SB.st && SB.st.map((x) => x.name + ':' + x.s + 's:' + x.p));

  // Lauftechnik: Profil aus Tempo-Tabellen, Schwerpunkt, Hinweise für die Einheit
  const tag62 = (n) => M.plus('2026-11-30', -n);
  const check = (n, kad, gct, o) => Object.assign({ id: 'c' + n, date: tag62(n), sport: 'lauf', min: 50, tb: [[9, 1500, kad, gct, 88, 1050, 84, 142, 250], [6, 420, kad + 6, gct - 16, 86, 1180, 73, 158, 290]] }, o);
  const CH = [2, 6, 10, 15, 20, 26, 33, 40, 47, 54, 61, 70].map((n) => check(n, 160, 268));
  const PR = TK.profil(CH, a62, '2026-11-30');
  pruefe('Lauftechnik: Profil aus zwölf Wochen – lockeres Tempo mit Schrittfrequenz und Bodenkontakt', !!PR && PR.laeufe === 12 && PR.locker && PR.locker.kad === 160 && PR.locker.gct === 268 && PR.fach.length === 2 && PR.hatDyn, PR && { n: PR.laeufe, locker: PR.locker });
  pruefe('Lauftechnik: Laufband und alte Läufe bleiben außen vor', TK.profil(CH.concat([check(3, 190, 200, { id: 'band', typ_garmin: 'treadmill_running' }), check(100, 190, 200, { id: 'alt' })]), a62, '2026-11-30').locker.kad === 160);
  const FK = TK.fokus(PR, a62);
  pruefe('Lauftechnik: zwölf Schritte unter dem Ziel → Schwerpunkt Schrittfrequenz, Zwischenziel höchstens 5 % mehr', FK.id === 'frequenz' && FK.auto && FK.zielKad[0] === 165 && FK.zielKad[1] === 168 && FK.zielKad[1] <= 172 && !!FK.warum && !!FK.rennen && !!FK.quelle, FK);
  pruefe('Lauftechnik: passt die Schrittfrequenz, heißt der Schwerpunkt Erhalten', TK.fokus(TK.profil(CH.map((c, i) => check(i * 5 + 2, 171, 250)), a62, '2026-11-30'), a62).id === 'erhalten');
  pruefe('Lauftechnik: langer Bodenkontakt wird Schwerpunkt, wenn die Frequenz passt', TK.fokus(TK.profil(CH.map((c, i) => check(i * 5 + 2, 171, 284)), a62, '2026-11-30'), a62).id === 'bodenkontakt');
  const lang62 = CH.map((c, i) => check(i * 5 + 2, 171, 250, i < 3 ? { min: 95, er: { gct: [250, 262], kad: [171, 167] } } : {}));
  pruefe('Lauftechnik: am Ende langer Läufe 12 ms länger am Boden → „Wenn es lang wird“', TK.fokus(TK.profil(lang62, a62, '2026-11-30'), a62).id === 'ermuedung');
  pruefe('Lauftechnik: der eigene Schwerpunkt gilt vor dem automatischen', (() => { const f = TK.fokus(PR, a62, 'erhalten'); return f.id === 'erhalten' && !f.auto && f.vorschlag === 'frequenz'; })());
  pruefe('Lauftechnik: ohne Läufe die Grundlagen – ehrlich, ohne erfundene Zahl', (() => { const f = TK.fokus(null, a62); return f.id === 'grundlagen' && f.zielKad == null && /keine ausgewerteten Läufe/.test(f.befund); })());
  const EH = TK.einheit(FK, { sport: 'laufen', typ: 'locker', min: 50, hart: 0 }), EHh = TK.einheit(FK, { sport: 'laufen', typ: 'schwelle', min: 60, hart: 2 });
  pruefe('Lauftechnik: jede Laufeinheit bekommt Aufwärmen und Hinweise – der Ruhetag nicht', !!EH && EH.aufwaermen.length >= 2 && EH.aufwaermen.every((u) => u.n && u.d && u.w) && EH.achten.length >= 1 && !!EHh && EHh.klasse === 'hart' && TK.einheit(FK, { sport: 'laufen', typ: 'regeneration', min: 30 }) === null, EH && { n: EH.aufwaermen.length, achten: EH.achten });

  // Zielzeiten
  if (typeof dash === 'undefined') { global.dash = { calc: () => {} }; global.window = global; } // calcs.js meldet seine Rechnungen bei dash an – hier zählt nur der Katalog der Distanzen
  const KAT = require(path.join(__dirname, '..', 'public', 'calcs.js')).TF_DISTANZEN, zehn = KAT.lauf.items['10k'], ld = KAT.tri.items.ld;
  const B1 = ZZ.bewerten({ item: zehn, a: a62, ziel_s: 2400, wochen: 16, niveau: 'fortgeschritten' }), B2 = ZZ.bewerten({ item: zehn, a: a62, ziel_s: 2700, wochen: 16, niveau: 'fortgeschritten' }), B3 = ZZ.bewerten({ item: zehn, a: a62, ziel_s: 2000, wochen: 16, niveau: 'fortgeschritten' });
  pruefe('Zielzeiten: 10 km aus dem Schwellentempo – Stand, Spanne und Lücke', !!B1 && nah(B1.stand.s, (250 / 1.02) * 10, 0.5) && B1.stand.schnell < B1.stand.s && B1.stand.s < B1.stand.langsam && nah(B1.luecke_s, B1.stand.s - 2400, 1e-6), B1 && B1.stand);
  pruefe('Zielzeiten: was fehlt – der Faktor bringt genau die Zielzeit', nah(B1.zielTeile.reduce((s, l) => s + l.s, 0), 2400, 1) && nah(B1.werte.lauf.ziel, 250 / B1.x, 1e-6) && B1.x > 1 && B1.x < 1.04, B1 && { x: B1.x, werte: B1.werte });
  pruefe('Zielzeiten: langsamer als heute ist schon drin, viel schneller außer Reichweite', B2.machbar.stufe === 'drin' && B3.machbar.stufe === 'ausser' && ['knapp', 'realistisch', 'ehrgeizig'].includes(B1.machbar.stufe), [B2.machbar.stufe, B1.machbar.stufe, B3.machbar.stufe]);
  pruefe('Zielzeiten: mehr Wochen machen dasselbe Ziel nie schwerer', (() => { const R = ['drin', 'knapp', 'realistisch', 'ehrgeizig', 'sehr', 'ausser'], st = (w) => R.indexOf(ZZ.bewerten({ item: zehn, a: a62, ziel_s: 2330, wochen: w, niveau: 'fortgeschritten' }).machbar.stufe); return st(40) <= st(12) && st(12) <= st(3); })());
  const BL = ZZ.bewerten({ item: ld, a: a62, ziel_s: 11 * 3600, wochen: 30, niveau: 'fortgeschritten' });
  pruefe('Zielzeiten: Langdistanz – alle drei Disziplinen, Hebel sortiert, Aerodynamik dabei', !!BL && !!BL.werte.css && !!BL.werte.ftp && !!BL.werte.lauf && BL.hebel.length === 4 && BL.hebel.every((h, i, L) => h.s > 0 && (!i || h.s <= L[i - 1].s)) && BL.hebel.some((h) => h.typ === 'cda'), BL && BL.hebel);
  pruefe('Zielzeiten: fehlt ein Wert, sagt die Rechnung welcher', (() => { const r = ZZ.bewerten({ item: ld, a: { vt1_pace_s_km: 300, vt2_pace_s_km: 250 }, ziel_s: 40000 }); return !!r && Array.isArray(r.fehlt) && r.fehlt.length === 2 && /CSS/.test(r.fehlt.join()) && /FTP/.test(r.fehlt.join()); })());
  const LT = ZZ.lauftempi({ lauf_10k: { s: 2400 }, tri_ld: { s: 11 * 3600 } }, KAT, a62);
  pruefe('Zielzeiten: Zieltempi fürs Laufen – 10 km direkt, Langdistanz aus dem Laufabschnitt', LT.length === 2 && nah(LT.find((x) => x.key === 'lauf_10k').pace, 240, 1e-9) && LT.find((x) => x.key === 'tri_ld').pace > 300, LT);
}

// Version 63: Zyklus – Modell und zyklusbewusster Tune, mit erfundenen Nächten
{
  delete require.cache[require.resolve(path.join(__dirname, '..', 'public', 'calcs.js'))]; // oben lief calcs.js mit einem Platzhalter für dash
  const { rechne } = require(path.join(__dirname, '..', 'lib', 'rechnen.js')), { profilFuer } = require(path.join(__dirname, '..', 'lib', 'profil.js'));
  rechne({ garmin_tage: [], checkins: [], garmin_einheiten: [], garmin_hf_zonen: [], athlet: [profilFuer({}, {})], eigene: [], korrekturen: [], gym_buch: [], zyklus: [] }, ['erholung']);
  const Z = require(path.join(__dirname, '..', 'public', 'calcs.js')).TF_ZYKLUS, iso = Z.iso, tn = Z.tagNr;
  // 1) Eingabe
  pruefe('Zyklus: Unsinn wird verworfen', Z.sauber(null) === null && Z.sauber([1]) === null && Z.sauber({ an: true, starts: ['gestern', 5, '2026-13-99x'], bl: { x: 9 }, sym: { '2026-11-01': { fieber: 3, krampf: 7 } } }).starts.length === 0);
  const z0 = Z.sauber({ an: true, starts: ['2026-08-04', '2026-09-01'], bl: { '2026-09-29': 2, '2026-09-30': 3, '2026-10-01': 1, '2026-10-28': 2, '2026-10-27': 1 }, sym: { '2026-09-29': { krampf: 3 }, '2026-10-27': { krampf: 2, muede: 2 } } });
  pruefe('Zyklus: der erste Blutungstag nach zehn Tagen Pause ist ein neuer Beginn', JSON.stringify(z0.starts) === JSON.stringify(['2026-08-04', '2026-09-01', '2026-09-29', '2026-10-27']), z0.starts);
  pruefe('Zyklus: zwei Einträge näher als zehn Tage sind eine Periode – der frühere gilt', JSON.stringify(Z.startsAus(['2026-09-03', '2026-09-01', '2026-09-08'], {})) === JSON.stringify(['2026-09-01']));
  // 2) Prognose
  const P0 = Z.prognose(z0);
  pruefe('Zyklus: Prognose aus dem Median der Längen, mit Spanne', P0.len === 28 && P0.n === 3 && P0.naechst === '2026-11-24' && P0.von === '2026-11-24' && P0.bis === '2026-11-24' && P0.streuung === 0, P0);
  const z1 = Z.sauber({ an: true, starts: ['2026-07-01', '2026-07-27', '2026-08-28', '2026-09-26'] }), P1 = Z.prognose(z1);
  pruefe('Zyklus: unregelmäßig – das Fenster reicht vom kürzesten zum längsten Zyklus', P1.len === 29 && P1.lo === 26 && P1.hi === 32 && P1.von === iso(tn('2026-09-26') + 26) && P1.bis === iso(tn('2026-09-26') + 32) && P1.streuung === 6, P1);
  const P2 = Z.prognose(Z.sauber({ an: true, starts: ['2026-11-10'], laenge: 30 }));
  pruefe('Zyklus: ein einziger Eintrag – deine Angabe zählt, das Fenster ist ±3 Tage', P2.len === 30 && P2.n === 0 && P2.lo === 27 && P2.hi === 33, P2);
  pruefe('Zyklus: eine Lücke von 70 Tagen zählt nicht als Zykluslänge', Z.prognose(Z.sauber({ an: true, starts: ['2026-05-01', '2026-07-10', '2026-08-07', '2026-09-04'] })).laengen.join() === '28,28');
  // 3) Lage
  const L = (d) => Z.lage(z0, d);
  pruefe('Zyklus: Tag 1 ist Periode, Tag 10 erste Hälfte, Tag 20 zweite Hälfte, Tag 26 die Tage davor', L('2026-09-29').phase === 'periode' && L('2026-09-29').tag === 1 && L('2026-10-08').phase === 'erste' && L('2026-10-18').phase === 'zweite' && L('2026-10-18').lut && L('2026-10-24').phase === 'vor', [L('2026-09-29'), L('2026-10-08'), L('2026-10-18'), L('2026-10-24')]);
  pruefe('Zyklus: die Periode dauert, solange Blutung eingetragen ist', L('2026-10-01').phase === 'periode' && L('2026-10-02').phase === 'erste');
  pruefe('Zyklus: ohne Blutungs-Einträge gilt die Dauer aus früheren Zyklen', Z.blutung(z0, '2026-09-01') === 3 && Z.lage(z0, '2026-09-03').phase === 'periode' && Z.lage(z0, '2026-09-04').phase === 'erste');
  pruefe('Zyklus: laufender Zyklus – Tage bis zur nächsten Periode', L('2026-11-10').tag === 15 && L('2026-11-10').bis === 14 && L('2026-11-10').lut && !L('2026-11-10').fertig, L('2026-11-10'));
  pruefe('Zyklus: mehr als eine Woche überfällig – keine Phase mehr geschätzt', L('2026-12-05').phase === 'offen' && !L('2026-12-05').lut && L('2026-12-05').bis < 0, L('2026-12-05'));
  pruefe('Zyklus: vor dem ersten Eintrag und lange danach gibt es keine Lage', L('2026-08-01') === null && L('2027-03-01') === null);
  const zh = Z.sauber({ an: true, modus: 'hormon', starts: ['2026-09-29', '2026-10-27'] });
  pruefe('Zyklus: hormonelle Verhütung – keine Phasen, keine zweite Hälfte', Z.lage(zh, '2026-10-20').phase === 'hormon' && !Z.lage(zh, '2026-10-20').lut && Z.verschiebung(zh, []) === null);
  // 4) Nächte erfinden: 28-Tage-Zyklen, in der zweiten Hälfte Ruhepuls +3 und HRV −10 %
  let saat = 7; const zufall = () => { saat = (saat * 1103515245 + 12345) % 2147483648; return saat / 2147483648 - 0.5; };
  const starts = []; for (let k = 0; k < 6; k++) starts.push(iso(tn('2026-06-02') + 28 * k)); // bis 20.10.
  const zy = { an: true, modus: 'natur', starts };
  const zs = Z.sauber(zy), tage = [];
  for (let n = tn('2026-06-02'); n <= tn('2026-11-10'); n++) {
    const d = iso(n), l = Z.lage(zs, d), lut = !!(l && l.lut), ende = new Date(n * 864e5 + 6 * 3600e3).toISOString().slice(0, 19), start = new Date(n * 864e5 - 2 * 3600e3).toISOString().slice(0, 19);
    tage.push({ date: d, hrv: Math.round(10 * Math.exp(Math.log(60) + (lut ? -0.105 : 0) + 0.4 * zufall())) / 10, rhr: Math.round(10 * (50 + (lut ? 3 : 0) + 5 * zufall())) / 10, sleep_s: 8 * 3600, sleep_need_min: 480, deep_s: 5400, light_s: 16200, rem_s: 7200, awake_s: 1200, sleep_start: start, sleep_end: ende, sleep_resp: 14, sleep_score: 80 });
  }
  const V = Z.verschiebung(zs, tage.map((x) => ({ date: x.date, ln: Math.log(x.hrv), rhr: x.rhr })));
  pruefe('Zyklus: deine Verschiebung wird aus den Nächten gefunden (Ruhepuls +3, HRV −10 %)', !!V && V.n >= 4 && nah(V.rhr, 3, 0.7) && nah(V.ln, -0.105, 0.05) && nah(V.p, 0.5, 1e-9), V);
  pruefe('Zyklus: ein einziger Zyklus reicht nicht für eine Verschiebung', Z.verschiebung(Z.sauber({ an: true, starts: starts.slice(0, 2) }), tage.map((x) => ({ date: x.date, ln: Math.log(x.hrv), rhr: x.rhr }))) === null);
  const basis = { checkins: [], garmin_einheiten: [], garmin_hf_zonen: [], eigene: [], korrekturen: [], gym_buch: [] };
  const mit = (zyk) => { const ds = Object.assign({}, basis, { garmin_tage: tage, zyklus: zyk }); ds.athlet = [profilFuer(ds, {})]; return rechne(ds, ['erholung', 'heute']); };
  const ohne = mit([]), an = mit([zy]), aus = mit([Object.assign({}, zy, { tune: false })]), hormon = mit([Object.assign({}, zy, { modus: 'hormon' })]);
  const lutT = new Set(tage.filter((x) => { const l = Z.lage(zs, x.date); return l && l.lut; }).map((x) => x.date));
  const schnitt = (R, nurLut) => { const v = R.erholung.filter((r) => r.score != null && r.date >= '2026-07-01' && lutT.has(r.date) === nurLut).map((r) => r.score); return v.reduce((a, x) => a + x, 0) / v.length; };
  const paar = (nurLut) => { const v = an.erholung.map((r, i) => (r.score != null && ohne.erholung[i].score != null && r.date >= '2026-07-01' && lutT.has(r.date) === nurLut ? r.score - ohne.erholung[i].score : null)).filter((x) => x != null); return v.reduce((a, x) => a + x, 0) / v.length; };
  const dOhne = schnitt(ohne, true) - schnitt(ohne, false), dAn = schnitt(an, true) - schnitt(an, false);
  pruefe('Tune ohne Zyklus-Daten: die zweite Hälfte sieht schlechter erholt aus', dOhne < -12, dOhne);
  pruefe('Tune mit Zyklus: der Unterschied zwischen den Hälften verschwindet fast', Math.abs(dAn) < 6 && Math.abs(dAn) < Math.abs(dOhne) / 4, [dOhne, dAn, V]);
  pruefe('Tune mit Zyklus: Nächte der zweiten Hälfte steigen, die der ersten sinken – jede gegen ihre eigene Hälfte gemessen', paar(true) > 8 && paar(false) < -8, [paar(true), paar(false)]);
  const zeile = an.erholung.find((r) => r.date === '2026-11-05'), zeile1 = an.erholung.find((r) => r.date === '2026-10-25'); // 5.11. = Tag 17 (zweite Hälfte), 25.10. = Tag 6
  pruefe('Tune mit Zyklus: die Zeile nennt Lage und herausgerechneten Anteil', !!zeile && zeile.zy_phase === 'zweite' && zeile.zy_tag === 17 && nah(zeile.zy_rhr, 1.5, 0.4) && zeile.zy_hrv_pct < -2 && zeile.zy_hrv_pct > -9 && zeile.zy_n >= 4 && zeile1.zy_phase === 'erste' && nah(zeile1.zy_rhr, -1.5, 0.4), zeile && [zeile.zy_phase, zeile.zy_tag, zeile.zy_rhr, zeile.zy_hrv_pct, zeile.zy_n, zeile1.zy_phase, zeile1.zy_rhr]);
  pruefe('Tune mit Zyklus: angezeigt bleiben die Messwerte', zeile.hrv === ohne.erholung.find((r) => r.date === '2026-11-05').hrv && zeile.rhr === ohne.erholung.find((r) => r.date === '2026-11-05').rhr && Math.abs(zeile.rhr_basis - ohne.erholung.find((r) => r.date === '2026-11-05').rhr_basis) < 0.6);
  { // eine Nacht mit Schlafdauer, aber ohne Ein- und Aufwachzeit (manche Uhren liefern sie nicht) darf die Rechnung nicht abbrechen
    const lueckig = tage.map((x, i) => (i >= tage.length - 3 ? Object.assign({}, x, { sleep_start: null, sleep_end: null }) : x));
    const ds = Object.assign({}, basis, { garmin_tage: lueckig, zyklus: [] }); ds.athlet = [profilFuer(ds, {})];
    const R = rechne(ds, ['erholung']).erholung || [], l = R[R.length - 1] || {}, v = R[R.length - 5] || {};
    pruefe('Tune: Nacht ohne Ein- und Aufwachzeit – der Wert steht trotzdem, die Uhrzeiten bleiben leer', R.length === tage.length && l.score != null && l.schlaf_h === 8 && l.einschlaf === null && l.aufwach === null && l.start_h === null && /^\d\d:\d\d$/.test(v.einschlaf || ''), [R.length, l.score, l.schlaf_h, l.einschlaf, v.einschlaf]);
    const leer = tage.map((x) => Object.assign({}, x, { sleep_start: null, sleep_end: null })), dl = Object.assign({}, basis, { garmin_tage: leer, zyklus: [] }); dl.athlet = [profilFuer(dl, {})];
    const m0 = (rechne(dl, ['schlafmuster']).schlafmuster || []).find((x) => x.id === '14') || {}, m1 = (rechne(ds, ['schlafmuster']).schlafmuster || []).find((x) => x.id === '14') || {};
    pruefe('Schlafrhythmus: ohne Uhrzeiten keine erfundene Einschlafzeit und kein Social Jetlag – Dauer und Bedarf bleiben', m0.naechte === 14 && m0.schlaf_hm === '8:00' && m0.einschlaf === null && m0.aufwach === null && m0.einschlaf_h === null && m0.sd_einschlaf_min === null && m0.social_jetlag_h === null, m0);
    pruefe('Schlafrhythmus: fehlen die Uhrzeiten nur in einzelnen Nächten, zählen die übrigen', m1.naechte === 14 && m1.einschlaf === '22:00' && m1.aufwach === '6:00' && m1.sd_einschlaf_min === 0, [m1.einschlaf, m1.aufwach, m1.sd_einschlaf_min]);
  }
  pruefe('Tune: „an den Zyklus anpassen“ aus – gerechnet wie ohne, die Lage steht trotzdem da', aus.erholung.every((r, i) => r.score === ohne.erholung[i].score) && aus.erholung.find((r) => r.date === '2026-11-05').zy_phase === 'zweite' && aus.erholung.find((r) => r.date === '2026-11-05').zy_rhr === null);
  pruefe('Tune: hormonelle Verhütung – nichts wird herausgerechnet', hormon.erholung.every((r, i) => r.score === ohne.erholung[i].score) && hormon.erholung.find((r) => r.date === '2026-11-05').zy_phase === 'hormon');
  pruefe('Tune: ohne Zyklus-Datensatz bleibt jede Zeile, wie sie war', (() => { const ds = Object.assign({}, basis, { garmin_tage: tage }); ds.athlet = [profilFuer(ds, {})]; const R = rechne(ds, ['erholung']); return R.erholung.every((r, i) => r.score === ohne.erholung[i].score && r.z_hrv === ohne.erholung[i].z_hrv && r.zy_phase === null); })());
  pruefe('Heute: Lage im Zyklus kommt mit', an.heute[0].zy_phase === 'zweite' && an.heute[0].zy_tag === 22 && an.heute[0].zy_bis === 7 && ohne.heute[0].zy_phase === null, an.heute[0] && [an.heute[0].zy_phase, an.heute[0].zy_tag, an.heute[0].zy_bis]);
  // 5) Beschwerden und Muster
  const sym = {}; starts.slice(1).forEach((s0, k) => { sym[s0] = { krampf: 3, muede: 2 }; sym[iso(tn(s0) + 1)] = k % 2 ? { krampf: 3 } : { krampf: 1 }; sym[iso(tn(s0) - 1)] = { stimmung: 2 }; });
  const zm = Z.sauber(Object.assign({}, zy, { sym })), B1 = Z.beschwerden(zm, starts[1]), B2 = Z.beschwerden(zm, iso(tn(starts[1]) - 1)), B3 = Z.beschwerden(zm, '2026-07-15');
  pruefe('Beschwerden: stark ab einer 3 oder Summe 6, spürbar ab einer 2', B1.stark && B1.max === 3 && B1.summe === 5 && !B2.stark && B2.mittel && !B3.mittel && B3.liste.length === 0 && Z.beschwerden(Z.sauber({ an: true, starts, sym: { '2026-07-01': { kopf: 2, muede: 2, bauch: 2 } } }), '2026-07-01').stark, [B1, B2, B3]);
  const MU = Z.muster(zm), m0 = MU.find((m) => m.rel === 0), m1 = MU.find((m) => m.rel === 1), mV = MU.find((m) => m.rel === -1);
  pruefe('Muster: Tag 1 in allen fünf Zyklen stark, Tag 2 in zwei, der Tag davor spürbar', m0.n === 5 && m0.stark === 5 && m1.stark === 2 && mV.stark === 0 && mV.mittel === 5, MU);
  const ST = Z.schwereTage(zm);
  pruefe('Schwere Tage: nur, was in mindestens der Hälfte der Zyklen stark war – am erwarteten Beginn', ST.length === 1 && ST[0].rel === 0 && ST[0].datum === iso(tn(starts[5]) + 28), ST);
  pruefe('Schwere Tage: ohne Muster keine Vorhersage', Z.schwereTage(zs).length === 0 && Z.muster(zs).every((m) => m.n === 0));
  // 6) Was abgeklärt gehört
  const ids = (z, h) => Z.hinweise(Z.sauber(z), h).map((x) => x.id).join();
  pruefe('Hinweise: regelmäßiger Zyklus – nichts', ids(zy, '2026-11-01') === '');
  pruefe('Hinweise: 90 Tage ohne Periode', ids(zy, iso(tn(starts[5]) + 91)) === 'aus' && ids(zy, iso(tn(starts[5]) + 50)) === 'selten');
  pruefe('Hinweise: Zyklen über 38 Tage sind selten, unter 24 Tage häufig', ids({ an: true, starts: ['2026-06-01', '2026-07-12', '2026-08-22', '2026-10-02'] }, '2026-10-10') === 'selten' && ids({ an: true, starts: ['2026-08-01', '2026-08-22', '2026-09-12', '2026-10-03'] }, '2026-10-10') === 'haeufig');
  pruefe('Hinweise: kürzester und längster Zyklus mehr als neun Tage auseinander', ids({ an: true, starts: ['2026-05-01', '2026-05-25', '2026-06-28', '2026-07-24', '2026-08-28'] }, '2026-09-01') === 'unregel', ids({ an: true, starts: ['2026-05-01', '2026-05-25', '2026-06-28', '2026-07-24', '2026-08-28'] }, '2026-09-01'));
  const blLang = {}; for (let k = 0; k < 10; k++) blLang[iso(tn(starts[5]) + k)] = 2;
  pruefe('Hinweise: Blutung länger als acht Tage', ids(Object.assign({}, zy, { bl: blLang }), '2026-11-01') === 'lang');
  pruefe('Hinweise: hormonelle Verhütung – ausbleibende Blutung ist kein Hinweis', ids({ an: true, modus: 'hormon', starts: ['2026-06-01'] }, '2026-11-01') === '');
  // 7) Schmierblutung: zählt nie als Beginn einer Periode
  const mitte = iso(tn(starts[4]) + 14), zwEin = Z.sauber(Object.assign({}, zy, { zw: { [mitte]: 1 } })), alsBl = Z.sauber(Object.assign({}, zy, { bl: { [mitte]: 1 } }));
  pruefe('Schmierblutung: teilt keinen Zyklus – als Blutung eingetragen täte derselbe Tag es', zwEin.starts.join() === Z.sauber(zy).starts.join() && Z.prognose(zwEin).len === 28 && alsBl.starts.length === zwEin.starts.length + 1, [zwEin.starts.length, alsBl.starts.length]);
  pruefe('Schmierblutung: ein Tag ist Periode oder Schmierblutung – die Periode gilt; Unsinn fällt heraus', Object.keys(Z.sauber({ an: true, starts, bl: { [starts[5]]: 2 }, zw: { [starts[5]]: 1, [mitte]: 1, quatsch: 1, '2026-13-99x': 1 } }).zw).join() === mitte);
  const zw2 = { [iso(tn(starts[3]) + 13)]: 1, [iso(tn(starts[4]) + 15)]: 1 };
  pruefe('Hinweise: Schmierblutung in zwei der letzten drei Zyklen – einmal ist keiner', ids(Object.assign({}, zy, { zw: zw2 }), '2026-11-01') === 'zwischen' && ids(Object.assign({}, zy, { zw: { [mitte]: 1 } }), '2026-11-01') === '' && Z.hinweise(Z.sauber(Object.assign({}, zy, { zw: zw2 })), '2026-11-01')[0].n === 2);
}

// ---------- Version 63: Fitness-Konto in Worten (Seite „Fitness & Form“) – mit erfundenen Zahlen ----------
{
  delete require.cache[require.resolve(path.join(__dirname, '..', 'public', 'calcs.js'))];
  const K = require(path.join(__dirname, '..', 'public', 'calcs.js')).TF_KONTO;
  pruefe('Fitness-Konto: Rechner ist da', !!K && typeof K.stand === 'function');
  const rows = [{ date: '2026-03-01', tss: 50, ctl: 40.04, atl: 45.06 }, { date: '2026-03-02', tss: 60, ctl: 40.52, atl: 47.14, rampe: 2.4, acwr: 1.1 }, { date: '2026-03-03', tss: 0, ctl: 39.56, atl: 40.87, rampe: -1.4, acwr: 0.7 }];
  const S = K.stand(rows, '2026-03-02');
  pruefe('Fitness-Konto: Stand am Morgen ist der vom Vorabend, danach der vom Abend', S.morgen.f === 40 && S.morgen.m === 45.1 && S.danach.f === 40.5 && S.danach.m === 47.1 && S.tss === 60, S);
  pruefe('Fitness-Konto: Die Form ist die Differenz der gezeigten Zahlen – die Rechnung geht auf dem Bildschirm auf', S.morgen.form === -5.1 && S.danach.form === -6.6 && Math.abs(S.morgen.f - S.morgen.m - S.morgen.form) < 1e-9);
  pruefe('Fitness-Konto: Zum Halten sieben Tage mal der Fitness-Stand', S.halten === 280 && S.rampe === 2.4 && S.acwr === 1.1);
  pruefe('Fitness-Konto: ohne Zeile für den Tag gilt die letzte; ohne Vortag gibt es keinen Stand', K.stand(rows, '2026-04-01').datum === '2026-03-03' && K.stand(rows, '2026-03-01') === null && K.stand([rows[0]], '2026-03-01') === null && K.stand(null, 'x') === null);
  pruefe('Fitness-Konto: Zonen wie in der übrigen App (−25, −10, +5, +15)', [-30, -25, -10.1, -10, 4.9, 5, 14.9, 15].map(K.zone).join() === '0,1,1,2,2,3,3,4' && K.ZONEN.length === 5 && K.ZONEN[2][2] === 'ausgeglichen');
  pruefe('Fitness-Konto: Platz auf der Skala bleibt zwischen 0 und 1', K.lage(-80) === 0 && K.lage(60) === 1 && Math.abs(K.lage(-5) - 0.5) < 1e-9);
  pruefe('Fitness-Konto: Aufbau – sinkt, hält, behutsam, baut auf, sehr schnell', [-3, -1, 1, 2, 3, 7, 7.1, null].map(K.aufbau).join() === '0,1,1,2,3,3,4,');
  pruefe('Fitness-Konto: Woche gegen die vier davor – Entlastung, günstig, etwas mehr, Spitze', [0.5, 0.8, 1.3, 1.31, 1.5, 1.51, null].map(K.sprung).join() === '0,1,1,2,2,3,');
}

// Version 64: „Was ist neu“ – die Liste passt zur README und zur App, und jedes Konto sieht nur, was es noch nicht kennt
{
  const fs = require('fs'), lies = (...t) => fs.readFileSync(path.join(__dirname, '..', ...t), 'utf8');
  const N = require(path.join(__dirname, '..', 'public', 'tutorial.js'));
  const readme = lies('README.md'), app = lies('public', 'app.js'), html = lies('public', 'index.html'), css = lies('public', 'styles.css');
  const vReadme = +((readme.match(/^## Neu in dieser Version \((\d+)\)/m) || [])[1] || 0);
  pruefe('Was ist neu: die Nummer der Version stimmt mit der README überein', N.NEU_STAND === vReadme && vReadme > N.NEU_BASIS, [N.NEU_STAND, vReadme]);
  const V = N.NEU.map((x) => x.v), P = N.NEU.reduce((a, x) => a.concat(x.punkte), []);
  pruefe('Was ist neu: Versionen stehen neueste zuerst, keine doppelt, keine über dem Stand', V.every((v, i) => Number.isInteger(v) && v > N.NEU_BASIS && v <= N.NEU_STAND && (i === 0 || v < V[i - 1])) && N.NEU.every((x) => /^[A-ZÄÖÜ][a-zäöü]+ \d{4}$/.test(N.neuWann(x.wann)) && x.punkte.length >= 1) && N.neuWann('2026-12') === 'Dezember 2026' && N.neuWann('2026-13') === '' && N.neuWann(null) === '', V);
  pruefe('Was ist neu: die aktuelle Version steht in der Liste', V[0] === N.NEU_STAND, V[0]);
  const routen = new Set(Array.from(app.slice(app.indexOf('const ROUTEN = {'), app.indexOf('const ZUSATZ_ROUTEN')).matchAll(/^\s+'?([a-z0-9/_-]+)'?:\s*\{\s*seite:/gm)).map((m) => m[1]));
  const schlecht = P.filter((p) => !/^[a-z]+$/.test(p.id) || !p.titel || !p.text || /[.!]$/.test(p.titel) || /[.!]$/.test(p.text) || p.titel.length > 28 || p.text.length > 80 || !html.includes('<symbol id="' + p.icon + '"') || !css.includes('--tf-' + p.farbe + ':') || !(p.ziel === null || routen.has(p.ziel))).map((p) => p.id);
  pruefe('Was ist neu: jeder Punkt hat Titel und einen Satz ohne Punkt am Ende, ein Symbol der App und ein Ziel, das es gibt', routen.size > 50 && routen.has('wissen/neu') && !schlecht.length && new Set(P.map((p) => p.id)).size === P.length, [routen.size, schlecht]);
  const ich = { fokus: 'performance', sport: ['schwimmen', 'rad', 'laufen', 'gym'], zyklus: false };
  const S = N.neuSeit(N.NEU_BASIS, ich, 5), ids = (x) => x.blatt.map((p) => p.id).join();
  pruefe('Was ist neu: von Version 60 kommend – die fünf wichtigsten, neueste Version zuerst, ohne den Zyklus (Profil männlich ohne Tracking)', ids(S) === 'kapitel,intervalle,ausdauer,schwellen,editor' && S.n === 39 && S.blatt[0].v === 71 && S.versionen.map((x) => x.v).join() === '71,70,69,68,67,66,65,64,63,62,61', [ids(S), S.n]);
  pruefe('Was ist neu: wo die App den Zyklus zeigt, steht er im Blatt', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { zyklus: true }), 36)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax,partner,zyklus,konto,regler,verlauf' && ids(N.neuSeit(62, Object.assign({}, ich, { zyklus: true }), 32)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax,partner');
  pruefe('Was ist neu: Fokus „Alltag & Energie“ – keine Renn- und Trainingszahlen', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { fokus: 'alltag' }), 34)) === 'kapitel,intervalle,ausdauer,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,weiss,stile,push,probe,darm,uebernehmen,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,wetter,partner,regler,gym,band'); // Version 67: „Dein Training heute“ gibt es im Alltag ohne Plan nicht
  pruefe('Was ist neu: ohne Laufen keine Lauf-Punkte', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { sport: ['rad', 'gym'] }), 39)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax,partner,konto,regler,verlauf,ziele,gym');
  pruefe('Was ist neu: nur was nach dem gesehenen Stand kam', ids(N.neuSeit(69, ich, 13)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken' && ids(N.neuSeit(68, ich, 16)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile' && ids(N.neuSeit(66, ich, 23)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios' && ids(N.neuSeit(65, ich, 28)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil' && ids(N.neuSeit(64, ich, 32)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax' && ids(N.neuSeit(62, ich, 39)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax,partner,konto' && ids(N.neuSeit(61, ich, 39)) === 'kapitel,intervalle,ausdauer,schwellen,editor,katalog,drucken,jahr,liste,strecke,ernaehrung,rennplan,weiss,stile,schmerz,push,probe,darm,uebernehmen,heute,nachher,rueckblick,ios,gesicht,bereiche,ebenen,profil,fazit,te,wetter,vomax,partner,konto,regler,verlauf,technik,ziele');
  const s63 = N.neuSeit(63, ich, 5), s65 = N.neuSeit(N.NEU_STAND, ich, 5), v64 = s63.versionen.find((x) => x.v === 64);
  const v67 = s63.versionen.find((x) => x.v === 67);
  pruefe('Was ist neu: ein leiser Punkt (Version 64, „Aufgeräumt“ in 67) kommt nicht ins Blatt – auf der Seite steht er trotzdem', !s63.blatt.some((p) => p.v === 64 || p.id === 'aufgeraeumt') && s63.versionen.length === 8 && !!v64 && v64.punkte[0].leise === true && !!v67 && v67.punkte.some((p) => p.id === 'aufgeraeumt' && p.leise === true) && s65.blatt.length === 0 && s65.versionen.length === 0, [ids(s63), s63.versionen.length]);
  pruefe('Was ist neu: die Seite zeigt alles, ohne Grenze', N.neuSeit(0, ich, 0).blatt.length === 39 && N.neuSeit(0, { zyklus: true }, 0).blatt.length === 40 && N.neuSeit(0, null, 0).versionen.length === N.NEU.length);
  const jetzt = Date.parse('2026-12-01T12:00:00Z'), L = (o) => JSON.stringify(N.neuLage(Object.assign({ jetzt }, o)));
  pruefe('Was ist neu: der höhere Stand aus Konto und Gerät gilt', L({ konto: 62, geraet: 64, angelegt: '2026-01-01T00:00:00Z' }) === '{"gesehen":64}' && L({ konto: 63, geraet: null, angelegt: undefined }) === '{"gesehen":63}' && L({ konto: '64', geraet: 'x' }) === '{"gesehen":64}');
  pruefe('Was ist neu: ein Konto von früher ohne gemerkten Stand sieht alles seit Version 60', L({ konto: null, geraet: null, angelegt: '2026-10-01T08:00:00Z' }) === '{"gesehen":' + N.NEU_BASIS + '}' && L({ angelegt: null }) === '{"gesehen":' + N.NEU_BASIS + '}');
  pruefe('Was ist neu: ein gerade angelegtes Konto bekommt nichts gezeigt', L({ angelegt: '2026-12-01T11:30:00Z' }) === '{"frisch":true}' && L({ angelegt: '2026-11-30T12:00:01Z' }) === '{"frisch":true}' && L({ angelegt: '2026-11-30T11:59:59Z' }) === '{"gesehen":' + N.NEU_BASIS + '}');
  pruefe('Was ist neu: solange das Konto noch unbekannt ist, wartet die App', L({ konto: null, geraet: null, angelegt: undefined }) === '{"warten":true}' && L({}) === '{"warten":true}');
  pruefe('Was ist neu: der Server merkt sich den Stand und nennt das Anlage-Datum', /TIEF = new Set\(\[[^\]]*'neu'[^\]]*\]\)/.test(lies('lib', 'api', 'rechner.js')) && /angelegt: ctx \? ctx\.nutzer\.angelegt/.test(lies('lib', 'api', 'login.js')) && /angelegt: ctx\.nutzer\.angelegt/.test(lies('lib', 'api', 'data.js')) && /'partner', 'angelegt'\]/.test(lies('public', 'shim.js')));
}

// Version 65: Deutung einer Einheit – Trainingseffekt, Wetter und seine Wirkung, Uhrzeit, Balance, Strecke, Schwimmen, Kraft,
// Fazit und die VO2max nach einer Pause. Alle Zahlen sind ausgedacht.
{
  const D = M.deutung, ids = (L) => L.map((x) => x.id).join(), gleich = (a, b) => JSON.stringify(Object.keys(a).sort().map((k) => [k, a[k]])) === JSON.stringify(Object.keys(b).sort().map((k) => [k, b[k]]));
  // Trainingseffekt
  const s32 = D.teStufe(3.2);
  pruefe('Trainingseffekt: 3,2 ist „verbessernd“ im unteren Drittel – knapp über „erhaltend“', s32.id === 'verbessernd' && s32.lage === 0.2 && s32.drittel === 'unten' && D.teLage(s32) === 'unteres Drittel – knapp über „erhaltend“', s32);
  pruefe('Trainingseffekt: sechs Stufen von 0 bis 5; Werte darüber zählen als 5', [0.4, 1.2, 2.6, 3.9, 4.5, 5, 7].map((x) => D.teStufe(x).id).join() === 'kein,gering,erhaltend,verbessernd,stark,ueber,ueber' && D.teStufe(3.5).drittel === 'mitte' && D.teStufe(3.9).drittel === 'oben' && D.teStufe(null) === null && D.teStufe('') === null && D.TE_STUFEN.length === 6);
  pruefe('Trainingseffekt: Lage in Worten – Mitte, oben, Ende der Skala; „kein Nutzen“ ohne Lage', D.teLage(D.teStufe(3.5)) === 'Mitte des Bands' && D.teLage(D.teStufe(3.9)) === 'oberes Drittel – nah an „stark verbessernd“' && D.teLage(D.teStufe(5)) === 'am oberen Ende der Skala' && D.teLage(D.teStufe(0.5)) === '' && D.teLage(null) === '');
  pruefe('Trainingseffekt: Garmins Meldungen in Worten', D.teMeldung('IMPROVING_AEROBIC_BASE_8').text === 'verbessert deine aerobe Grundlage' && D.teMeldung('HIGHLY_IMPROVING_VO2_MAX_3').text === 'verbessert deine VO2max stark' && D.teMeldung('NO_ANAEROBIC_BENEFIT_0').text === 'kein anaerober Nutzen' && D.teMeldung('MAINTAINING_LACTATE_THRESHOLD_2').text === 'erhält deine Laktatschwelle' && D.teMeldung('OVERREACHING_1').text === 'überlastend' && D.teMeldung('MINOR_AEROBIC_BENEFIT_15').text === 'geringer aerober Nutzen' && D.teMeldung('QUATSCH') === null && D.teMeldung(null) === null);
  pruefe('Trainingseffekt: Hauptnutzen mit Kanal – Grundlage niedrig aerob, VO2max hoch aerob, Sprint anaerob', D.teEtikett('aerobic_base').kanal === 'niedrig' && D.teEtikett('VO2MAX').kanal === 'hoch' && D.teEtikett('SPRINT').id === 'sprint' && D.teEtikett('SPEED').kanal === 'anaerob' && D.teEtikett('x') === null && D.TE_KANAL.hoch === 'hoch aerob');
  const hist = [2.4, 2.6, 2.8, 3.0, 3.4, 2.2].map((a) => ({ aer: a, reiz: 'grundlage' }));
  const t1 = D.teDeutung({ aer: 3.2, ana: 0.3, label: 'AEROBIC_BASE', msgA: 'IMPROVING_AEROBIC_BASE_8', msgB: 'NO_ANAEROBIC_BENEFIT_0', min: 55, reiz: 'grundlage', plan: 'locker', hist, zurueck: 3, warm: true });
  pruefe('Trainingseffekt: lockere Einheit mit 3,2 drei Wochen nach einer Pause – „ein größerer Reiz“, kein Fehler; die Wärme steht als Hinweis dabei', t1.passt === 'drueber' && t1.knapp === false && t1.urteil.ton === 'neutral' && t1.urteil.titel === 'Nach der Pause ein größerer Reiz' && t1.urteil.text.includes('sind 2,0 bis 2,9 üblich') && t1.urteil.text.includes('seit 3 Wochen wieder im Training') && t1.erwartet.aus === 'plan' && t1.hinweise.length === 1 && t1.hinweise[0].startsWith('Es war warm'), [t1.passt, t1.urteil, t1.hinweise]);
  const tu = (o) => { const t = D.teDeutung(o); return [t.passt, t.knapp, t.urteil.ton, t.urteil.titel, t.hinweise.length].join('|'); };
  pruefe('Trainingseffekt: bis zwei Zehntel neben dem Rahmen ist „knapp daneben“ und kein Urteil – 3,0 und 3,1 bei locker, 2,9 bei Tempo, 1,9 bei locker', tu({ aer: 3.0, plan: 'locker' }) === 'drueber|true|neutral|Knapp über dem üblichen Rahmen|0' && tu({ aer: 3.1, plan: 'locker' }) === 'drueber|true|neutral|Knapp über dem üblichen Rahmen|0' && tu({ aer: 2.9, plan: 'tempo' }) === 'drunter|true|neutral|Knapp unter dem üblichen Rahmen|0' && tu({ aer: 1.9, plan: 'locker' }) === 'drunter|true|neutral|Knapp unter dem üblichen Rahmen|0' && tu({ aer: 3.0, plan: 'locker', zurueck: 5 }) === 'drueber|true|neutral|Knapp über dem üblichen Rahmen|1', [tu({ aer: 3.0, plan: 'locker' }), tu({ aer: 2.9, plan: 'tempo' })]);
  pruefe('Trainingseffekt: ohne Pause ist eine lockere Einheit mit 3,3 „fordernder als üblich“; weit über dem Rahmen auch kurz nach einer Pause – dann mit dem Hinweis dazu', tu({ aer: 3.3, plan: 'locker' }) === 'drueber|false|hinweis|Fordernder als für die Einheit üblich|0' && tu({ aer: 3.3, plan: 'locker', zurueck: 12 }) === 'drueber|false|hinweis|Fordernder als für die Einheit üblich|0' && tu({ aer: 4.2, plan: 'locker', zurueck: 2 }) === 'drueber|false|hinweis|Fordernder als für die Einheit üblich|1' && tu({ aer: 3.9, plan: 'locker', zurueck: 1 }) === 'drueber|false|neutral|Nach der Pause ein größerer Reiz|0' && D.teDeutung({ aer: 3.9, plan: 'locker', zurueck: 1 }).urteil.text.includes('seit einer Woche'), [tu({ aer: 3.3, plan: 'locker' }), tu({ aer: 4.2, plan: 'locker', zurueck: 2 })]);
  pruefe('Trainingseffekt: Garmins Angaben und der Vergleich mit den eigenen Einheiten', t1.garmin.etikett.name === 'Grundlage' && t1.garmin.kanal === 'niedrig aerob' && t1.garmin.a === 'verbessert deine aerobe Grundlage' && t1.vergleich.n === 6 && t1.vergleich.darunter === 5 && t1.vergleich.anteil === 83 && t1.vergleich.median === 2.7 && t1.vergleich.gleiche.n === 6 && t1.baender.join() === '0,0,4,2,0,0', [t1.garmin, t1.vergleich, t1.baender]);
  const t2 = D.teDeutung({ aer: 2.6, ana: 0, min: 150, reiz: 'lang' });
  pruefe('Trainingseffekt: lange lockere Einheit mit 2,6 – im Rahmen, ohne Plan heißt es „passt zur Einheit“, mit dem Hinweis zur Dauer', t2.passt === 'drin' && t2.urteil.ton === 'gut' && t2.urteil.titel === 'Wirkung passt zur Einheit' && t2.erwartet.aus === 'reiz' && t2.hinweise.length === 1 && t2.hinweise[0].includes('wächst der Wert nur langsam') && t2.vergleich === null && t2.garmin === null, t2.urteil);
  const t3 = D.teDeutung({ aer: 2.4, ana: 1.0, plan: 'vo2', reiz: 'grundlage', min: 50 }), t4 = D.teDeutung({ aer: 5, ana: 2, plan: 'schwelle', min: 70 }), t5 = D.teDeutung({ aer: 3.6, ana: 0.4, plan: 'tempo', min: 60 }), t6 = D.teDeutung({ aer: 4.6, plan: 'tempo', min: 60 }), t7 = D.teDeutung({ aer: 1.4, plan: 'locker', min: 30 });
  pruefe('Trainingseffekt: der Plan geht vor dem gemessenen Reiz – VO2max-Intervalle mit 2,4 sind „Reiz kleiner als üblich“', t3.erwartet.reiz === 'vo2' && t3.passt === 'drunter' && t3.urteil.ton === 'hinweis' && t3.urteil.titel === 'Reiz kleiner als üblich', t3.urteil);
  const t3o = D.teDeutung({ aer: 2.7, reiz: 'tempo', min: 80 });
  pruefe('Trainingseffekt: ohne Plan ist ein kleinerer Wert kein Fehler – Zonen und Puls sind zwei Maßstäbe', t3o.erwartet.aus === 'reiz' && t3o.passt === 'drunter' && t3o.urteil.ton === 'neutral' && t3o.urteil.titel === 'Laut Uhr ein kleinerer Reiz' && t3o.urteil.text.includes('Deine Zonen zeigen mehr als dein Puls'), t3o.urteil);
  pruefe('Trainingseffekt: 5,0 ist überlastend; Tempo mit 3,6 „wie geplant“, mit 4,6 „am oberen Rand“; locker mit 1,4 „sehr locker“', t4.urteil.ton === 'achtung' && t4.urteil.titel === 'Überlastend laut Uhr' && t5.urteil.titel === 'Wirkung wie geplant' && t5.passt === 'drin' && t6.urteil.titel === 'Am oberen Rand' && t6.urteil.ton === 'neutral' && t7.urteil.titel === 'Sehr locker' && t7.urteil.ton === 'neutral', [t4.urteil.titel, t5.urteil.titel, t6.urteil.titel, t7.urteil.titel]);
  pruefe('Trainingseffekt: ohne Werte keine Deutung; anaerobe Spitzen an einem lockeren Tag werden genannt', D.teDeutung({}) === null && D.teDeutung(null) === null && D.teDeutung({ aer: 2.5, ana: 1.6, plan: 'locker' }).hinweise[0].startsWith('Anaerob 1,6') && D.teDeutung({ aer: 3.8, ana: 1.6, plan: 'schwelle' }).hinweise.length === 0);
  const tb = D.teBilanz([{ aer: 2.5, label: 'AEROBIC_BASE' }, { aer: 3.4, label: 'TEMPO' }, { aer: 4.1, label: 'VO2MAX' }, { aer: 1.2, label: 'RECOVERY' }, { aer: null }, { aer: 3.0 }]);
  pruefe('Trainingseffekt: Bilanz über mehrere Einheiten – Stufen und Kanäle', tb.n === 5 && tb.baender.join() === '0,1,1,2,1,0' && tb.mitEtikett === 4 && tb.anteil.niedrig === 50 && tb.anteil.hoch === 50 && tb.anteil.anaerob === 0 && D.teBilanz([]).anteil === null, tb);
  pruefe('Trainingseffekt: jeder Plan-Typ mit Rahmen kennt Namen und Grenzen', Object.values(D.PLAN_REIZ).every((r) => { const s = D.teSoll(r); return s && s.von < s.bis && s.name; }) && D.teSoll('nix') === null && D.PLAN_REIZ.locker === 'grundlage' && D.PLAN_REIZ.sweetspot === 'schwelle');

  // Wetter: Rechenwerte
  pruefe('Wetter: Feuchtkugel nach Stull – 20 °C und 50 % ergeben 13,7 °C', nah(D.feuchtkugel(20, 50), 13.7, 0.01), D.feuchtkugel(20, 50));
  pruefe('Wetter: Luftdichte – 15 °C, 1013,25 hPa, trocken = 1,225 kg/m³; feuchte und warme Luft ist leichter, kalte schwerer', nah(D.luftdichte(15, 1013.25, 0), 1.225, 0.0005) && D.luftdichte(15, 1013.25, 100) < D.luftdichte(15, 1013.25, 0) && D.luftdichte(30, 1000, 60) < 1.15 && D.luftdichte(0, 1013.25, 0) > 1.29 && D.luftdichte(null) === null, D.luftdichte(15, 1013.25, 0));
  const hw = D.hitzeLauf({ t: 25, rh: 60 }), hk = D.hitzeLauf({ t: 0, rh: 80 }), ho = D.hitzeLauf({ t: 10, rh: 70 });
  pruefe('Wetter: Laufen bei 25 °C und 60 % – WBGT 21,2 °C im Schatten, rund 2,5 % Tempo; 10 °C ist optimal, 0 °C kostet wieder', hw.wbgt === 21.2 && hw.pct === 2.5 && hw.lage === 'warm' && ho.lage === 'optimal' && ho.pct === 0 && hk.lage === 'kalt' && hk.pct > 2 && D.hitzeLauf({ t: 25 }) === null && D.hitzeLauf(null) === null, [hw, ho, hk]);
  pruefe('Wetter: Himmelsrichtung und Windstärke in Worten', [0, 44, 46, 359, -90, 225].map(D.richtung).join() === 'Nord,Nordost,Nordost,Nord,West,Südwest' && [3, 15, 25, 70].map(D.windWort).join() === 'kaum Wind,schwache Brise,mäßiger Wind,Sturm' && D.RICHTUNG_KURZ.length === 8 && D.uhr(310) === '05:10' && D.uhr(1280) === '21:20');

  // Wetter: aus einer nachgestellten Antwort des Wetterdienstes (Stundenwerte in UTC)
  const zeit = ['2026-06-10T06:00', '2026-06-10T07:00', '2026-06-10T08:00', '2026-06-10T09:00', '2026-06-10T10:00', '2026-06-10T11:00'];
  const om = { elevation: 340, hourly: { time: zeit, temperature_2m: [14, 16, 18, 20, 22, 23], relative_humidity_2m: [80, 70, 60, 50, 45, 40], dew_point_2m: [10.6, 10.5, 10.1, 9.3, 9.5, 8.8], apparent_temperature: [13, 15, 17, 19, 21, 22], precipitation: [0, 0, 0.4, 0.2, 0, 0], weather_code: [1, 2, 61, 61, 2, 1], cloud_cover: [20, 40, 90, 80, 40, 20],
    wind_speed_10m: [10, 12, 20, 20, 16, 14], wind_direction_10m: [350, 350, 10, 10, 20, 30], wind_gusts_10m: [18, 22, 38, 36, 30, 26], shortwave_radiation: [50, 150, 200, 300, 500, 600], surface_pressure: [975, 975, 974, 974, 973, 973], is_day: [1, 1, 1, 1, 1, 1] }, daily: { time: ['2026-06-10'], sunrise: ['2026-06-10T03:10'], sunset: ['2026-06-10T19:20'] } };
  const t0 = Date.parse('2026-06-10T07:30:00Z'), t1e = Date.parse('2026-06-10T09:00:00Z'), wx = D.wetterAus(om, { t0, t1: t1e, tz: 120, hoehe: 345 });
  pruefe('Wetter: Einheit von 07:30 bis 09:00 UTC – Temperatur gemittelt (18,5 °C), am Start 17, am Ende 20 °C', !!wx && wx.v === 1 && wx.t === 18.5 && wx.ta === 17 && wx.te === 20 && wx.tf === 17.5 && wx.rh === 58 && wx.p === 974, wx);
  pruefe('Wetter: Niederschlag anteilig summiert (0,2 + 0,2 mm), Böen als Höchstwert, Wind über den Vektor gemittelt (350° und 10° ergeben Nord)', !!wx && wx.r === 0.4 && wx.wb === 38 && nah(wx.w, 19.2, 0.11) && (wx.wr <= 12 || wx.wr >= 355) && wx.c === 61, wx && [wx.r, wx.wb, wx.w, wx.wr]);
  pruefe('Wetter: Sonnenauf- und -untergang in Ortszeit (UTC + 2 h), nichts im Dunkeln, Höhe der Einheit, vier Stunden um die Einheit', !!wx && wx.auf === 310 && wx.unter === 1280 && wx.dunkel === 0 && wx.h === 345 && wx.st.length === 4 && wx.st[0].join() === '-30,16,12,350,0' && wx.st[1].join() === '30,18,20,10,0.4', wx && [wx.auf, wx.unter, wx.dunkel, wx.h, wx.st]);
  pruefe('Wetter: deckt die Antwort die Einheit nicht ab, gibt es kein Wetter', D.wetterAus(om, { t0: Date.parse('2026-06-10T05:00:00Z'), t1: t1e }) === null && D.wetterAus(om, { t0, t1: Date.parse('2026-06-10T12:00:00Z') }) === null && D.wetterAus(null, { t0, t1: t1e }) === null && D.wetterAus({ hourly: { time: [] } }, { t0, t1: t1e }) === null && D.wetterAus(om, { t0: t1e, t1: t0 }) === null);
  const ww = D.wetterWort(wx);
  pruefe('Wetter: in Worten – 19 °C, leichter Regen, schwache Brise aus Nord, Böen, Verlauf', ww.temp === '19 °C' && ww.himmel === 'leichter Regen' && ww.nass === '0,4 mm Niederschlag' && ww.wind === 'schwache Brise aus Nord, 19 km/h' && ww.boeen === 'Böen bis 38 km/h' && ww.verlauf === 'von 17 auf 20 °C' && ww.kurz === '19 °C · Wind 19 km/h N · nass' && ww.gefuehlt === null && D.wetterWort(null) === null && D.wetterWort({ t: 4, tf: 0, w: 3, r: 0 }).gefuehlt === 'gefühlt 0 °C', ww);
  // Was der Server annimmt
  const sauber = D.wetterSauber(wx);
  pruefe('Wetter: der Server nimmt das Ergebnis unverändert an', !!sauber && gleich(sauber, wx), sauber);
  pruefe('Wetter: der Server lehnt ab, was nicht passt – Wert außerhalb, falsche Version, Text statt Zahl, ohne Temperatur, kaputte Stunden', D.wetterSauber(Object.assign({}, wx, { t: 99 })) === null && D.wetterSauber(Object.assign({}, wx, { v: 2 })) === null && D.wetterSauber(Object.assign({}, wx, { rh: '50' })) === null && D.wetterSauber({ v: 1 }) === null && D.wetterSauber(Object.assign({}, wx, { st: [[1, 2, 3]] })) === null && D.wetterSauber(Object.assign({}, wx, { st: new Array(17).fill([0, 10, 5, 90, 0]) })) === null && D.wetterSauber(null) === null && D.wetterSauber([1]) === null && D.wetterSauber('x') === null);
  const fremd = D.wetterSauber(Object.assign({}, wx, { fremd: 'x', lat: 49.02, lon: 12.1, ort: 'Irgendwo' }));
  pruefe('Wetter: unbekannte Felder (auch Koordinaten und Ort) werden nicht gespeichert', !!fremd && !('fremd' in fremd) && !('lat' in fremd) && !('lon' in fremd) && !('ort' in fremd), fremd && Object.keys(fremd));
  // Welche Abfragen es braucht
  const jetzt = Date.parse('2026-06-12T12:00:00Z'), TAG = 864e5;
  const G = D.wetterGruppen([{ id: 'a', lat: 49.0234, lon: 12.0961, hoehe: 345, t0, t1: t1e }, { id: 'b', lat: 49.0412, lon: 12.1049, hoehe: 352, t0: t0 - 3 * TAG, t1: t1e - 3 * TAG }, { id: 'c', lat: 47.2, lon: 11.4, hoehe: 900, t0: t0 - 200 * TAG, t1: t1e - 200 * TAG }, { id: 'd', lat: 95, lon: 0, t0, t1: t1e }, { id: 'e', lat: 49, lon: 12.1, t0: jetzt + 1000, t1: jetzt + 5000 }, { id: 'f', lat: 49, lon: 12.1, t0: t1e, t1: t0 }], jetzt);
  pruefe('Wetter: zwei Einheiten derselben Gegend teilen sich eine Abfrage; eine alte fragt ihren Tag einzeln; Unmögliches fällt weg', G.length === 2 && G[0].art === 'neu' && G[0].ids.join() === 'a,b' && G[0].lat === 49 && G[0].lon === 12.1 && G[0].hoehe === 350 && G[0].tage === 7 && G[1].art === 'alt' && G[1].ids.join() === 'c' && G[1].von === '2025-11-22' && G[1].bis === '2025-11-22', G);
  const spaet = D.wetterGruppen([{ id: 'n', lat: 49, lon: 12.1, t0: Date.parse('2025-11-22T22:40:00Z'), t1: Date.parse('2025-11-22T23:40:00Z') }], jetzt)[0];
  pruefe('Wetter: eine alte Einheit bis kurz vor Mitternacht fragt den Folgetag mit ab – die Stunde nach dem Ende gehört dazu', spaet.art === 'alt' && spaet.von === '2025-11-22' && spaet.bis === '2025-11-23' && spaet.hoehe === null && !D.wetterUrl(spaet).includes('elevation'), spaet);
  const U = G.map(D.wetterUrl);
  pruefe('Wetter: die Abfrage nennt nur den auf 0,1 Grad gerundeten Punkt, die Höhe und den Zeitraum', U[0].startsWith('https://api.open-meteo.com/v1/forecast?latitude=49.0&longitude=12.1&elevation=350&hourly=') && U[0].endsWith('&daily=sunrise,sunset&timezone=GMT&past_days=7&forecast_days=2') && U[1].startsWith('https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=47.2&longitude=11.4&elevation=900&') && U[1].endsWith('&start_date=2025-11-22&end_date=2025-11-22') && !/49\.02|12\.09|49\.04/.test(U.join()) && D.WX_STD.every((k) => U[0].includes(k)), U);

  // Wind auf der Strecke: erste Hälfte nach Norden, zweite nach Süden, Wind aus Nord mit 20 km/h
  const kurs = { q: [[1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0]], d: [1, 1, 1, 1] }, nord = { v: 1, t: 15, rh: 60, w: 20, wr: 0, p: 1000 }, W = D.windAuf(kurs, nord, 120);
  pruefe('Wind: Wendepunktstrecke – die Hälfte von vorn, die Hälfte von hinten, erste Hälfte gegen den Wind', !!W && W.gegen === 0.5 && W.rueck === 0.5 && W.seite === 0 && W.komp === 0 && W.h1 === 20 && W.h2 === -20 && W.vq.join() === '20,20,-20,-20' && W.zellen.length === 4, W);
  pruefe('Wind: ohne Kurs, ohne Wetter oder ohne Dauer keine Rechnung; Seitenwind zählt als Seite', D.windAuf(null, nord, 60) === null && D.windAuf(kurs, null, 60) === null && D.windAuf(kurs, nord, 0) === null && D.windAuf({ q: [[1, 0, 0, 0, 0, 0, 0, 0]] }, nord, 60) === null && D.windAuf(kurs, Object.assign({}, nord, { wr: 90 }), 120).seite === 1);
  const ath = { cda_m2: 0.25, gewicht_ref_kg: 75, rad_kg: 9 }, rw = D.radWind({ p: 200, a: ath, zellen: W.zellen, km: 80, rho: 1.2 }), nurGegen = D.radWind({ p: 200, a: ath, zellen: [{ anteil: 1, h: 20 }], km: 40, rho: 1.2 }), nurRueck = D.radWind({ p: 200, a: ath, zellen: [{ anteil: 1, h: -20 }], km: 40, rho: 1.2 });
  pruefe('Wind auf dem Rad: 200 W bei 0,25 m² CdA sind in der Ebene rund 36,9 km/h', nah(rw.kmh0, 36.9, 0.05) && rw.cda === 0.25, rw);
  pruefe('Wind auf dem Rad: Gegenwind kostet mehr, als Rückenwind zurückgibt – hin und zurück bleibt ein Verlust', nurGegen.sek > 0 && nurRueck.sek < 0 && nurGegen.sek > -nurRueck.sek && rw.sek > 120 && rw.sek < 240 && rw.kmh < rw.kmh0 && D.radWind({ p: 20, a: ath, zellen: W.zellen, km: 80 }) === null && D.radWind({ p: 200, a: ath, zellen: [], km: 80 }) === null, [Math.round(nurGegen.sek), Math.round(nurRueck.sek), Math.round(rw.sek)]);
  const ld = D.radLuft({ p: 200, a: Object.assign({ luftdichte: 1.2 }, ath), rho: 1.28, km: 180 });
  pruefe('Luftdichte auf dem Rad: dichte Luft (1,28 statt 1,20) bremst bei 200 W um rund 0,7 km/h – auf 180 km rund 6 Minuten', nah(ld.diff, -0.74, 0.03) && nah(ld.min, 5.95, 0.2) && ld.rhoRef === 1.2 && D.radLuft({ p: 200, a: ath, rho: 1.1, km: 180 }).diff > 0 && D.radLuft({ p: 20, rho: 1.2 }) === null, ld);
  const lw = D.laufWind({ v: 3.5, kg: 70, zellen: W.zellen });
  pruefe('Wind beim Laufen: gegen den Wind rund 5 % mehr Aufwand, über die ganze Strecke bleiben rund 1,4 %; ohne Wind nichts', nah(lw.gegen, 4.98, 0.05) && nah(lw.netto, 1.42, 0.05) && D.laufWind({ v: 3.5, kg: 70, zellen: [{ anteil: 1, h: 0 }] }).netto === 0 && D.laufWind({ v: 1, zellen: W.zellen }) === null, lw);
  pruefe('Wind: zwischen zwei Stunden wird über den Vektor gemittelt', D.windBei({ w: 10, wr: 90 }, 30).d === 90 && nah(D.windBei({ st: [[0, 15, 10, 350, 0], [60, 16, 20, 10, 0]] }, 30).s, 15) && D.windBei({ st: [[0, 15, 10, 350, 0], [60, 16, 20, 10, 0]] }, 30).d < 10 && D.windBei({}, 5) === null);

  // Was das Wetter mit der Einheit gemacht hat
  const wl = D.wetterWirkung({ sport: 'run', wx: { v: 1, t: 25, rh: 60, td: 16.7, w: 20, wr: 0, wb: 32, sr: 450, r: 0 }, wind: W, a: { gewicht_ref_kg: 70 }, v: 3.5, km: 12 });
  pruefe('Wirkung beim Laufen: Wärme (rund 2,5 %, 7 Sekunden pro Kilometer, Taupunkt, Sonne) und Wind mit seiner Verteilung', ids(wl) === 'hitze,wind' && wl[0].ton === 'achtung' && wl[0].text.includes('etwa 2,5 %') && wl[0].text.includes('rund 7 Sekunden pro Kilometer') && wl[0].text.includes('Taupunkt 17 °C') && wl[0].text.includes('gerechnet ist der Schatten') && wl[1].titel === 'Wind: 50 % der Strecke von vorn' && wl[1].text.includes('Erste Hälfte gegen den Wind') && wl[1].text.includes('rund 1,4 % mehr Aufwand') && wl.every((x) => x.quelle), wl.map((x) => [x.id, x.ton, x.titel]));
  const wr = D.wetterWirkung({ sport: 'bike', wx: { v: 1, t: 8, rh: 70, w: 20, wr: 0, wb: 48, p: 1010, r: 2.4, c: 61, dunkel: 25, auf: 480, unter: 1000 }, wind: W, a: ath, p: 200, km: 80, bezugKm: 180 });
  pruefe('Wirkung auf dem Rad: Wind in Minuten, Böen, dichte Luft auf die Zielstrecke gerechnet, Nässe und Dunkelheit', ids(wr) === 'wind,boeen,luft,nass,dunkel' && wr[0].ton === 'hinweis' && /rund 2,\d Minuten gekostet/.test(wr[0].text) && wr[0].text.includes('0,25 m² CdA') && wr[1].titel === 'Böen bis 48 km/h' && wr[2].titel === 'Dichte Luft bremst' && wr[2].text.includes('Auf 180 km') && wr[3].titel === 'Nass: 2,4 mm Niederschlag' && wr[4].titel === '25 Minuten im Dunkeln' && wr[4].text.includes('Sonnenaufgang 08:00'), wr.map((x) => [x.id, x.titel]));
  pruefe('Wirkung: ideale Bedingungen werden genannt, ohne Wetter gibt es nichts, im Freiwasser zählt starker Wind', ids(D.wetterWirkung({ sport: 'run', wx: { v: 1, t: 12, rh: 60, w: 5 }, v: 3.3 })) === 'ideal' && D.wetterWirkung({ sport: 'run' }).length === 0 && D.wetterWirkung(null).length === 0 && ids(D.wetterWirkung({ sport: 'swim', wx: { t: 18, w: 25, wr: 270 } })) === 'wind' && ids(D.wetterWirkung({ sport: 'bike', wx: { t: 29, rh: 50, td: 17.4, w: 4 }, p: 180 })).includes('hitze'));

  // Uhrzeit
  const frueh = ['06:30', '06:45', '07:00', '06:40', '06:50', '07:10', '06:35', '18:00'].map((s) => ({ start: s })), zwei = ['06:30', '06:45', '07:00', '06:40', '18:00', '18:15', '17:50', '18:30'].map((s) => ({ start: s }));
  const z1 = D.tageszeit({ start: '06:45', min: 60, hist: frueh, wach: '06:00' }), z2 = D.tageszeit({ start: '18:10', min: 45, hist: frueh }), z3 = D.tageszeit({ start: '18:10', min: 45, hist: zwei });
  pruefe('Uhrzeit: die gewohnte Zeit wird erkannt – mit den Minuten seit dem Aufwachen', z1.wort === 'früh am Morgen' && z1.gewohnt.text === 'deine übliche Zeit' && z1.wach === 45 && z1.ende === 465, z1);
  pruefe('Uhrzeit: eine ungewohnte Zeit nennt den Abstand und die häufigste Startzeit', z2.wort === 'am frühen Abend' && z2.gewohnt.text === '11 Stunden später als meist – am häufigsten startest du gegen 06:45 Uhr' && z2.wach === undefined, z2.gewohnt);
  pruefe('Uhrzeit: wer morgens und abends trainiert, hat zwei übliche Zeiten', z3.gewohnt.text === 'eine deiner üblichen Zeiten' && z3.gewohnt.anteil === 50, z3.gewohnt);
  const efH = [].concat(['06:30', '06:45', '07:00', '06:40', '06:50', '07:10'].map((s, i) => ({ start: s, ef: 1.5 + 0.01 * (i % 3) })), ['17:00', '17:30', '18:00', '18:15', '17:45', '18:30'].map((s, i) => ({ start: s, ef: 1.6 + 0.01 * (i % 3) }))), z4 = D.tageszeit({ start: '18:00', min: 45, hist: efH });
  pruefe('Uhrzeit: früh gegen spät – erst ab je fünf lockeren Einheiten, hier abends rund 6,6 % effizienter', !!z4.vergleich && z4.vergleich.n1 === 6 && z4.vergleich.n2 === 6 && nah(z4.vergleich.pct, 6.6, 0.11) && z4.vergleich.klar === true && z3.vergleich === undefined, z4.vergleich);
  pruefe('Uhrzeit: über Mitternacht, ohne Verlauf und ohne Start', D.tageszeit({ start: '23:30', min: 60 }).ende === 30 && D.tageszeit({ start: '23:30', min: 60 }).fenster === 'nachts' && D.tageszeit({ start: '23:30', min: 60 }).gewohnt === undefined && D.tageszeit({ start: null }) === null && D.tageszeit({ start: '12:30', min: 30 }).wort === 'am Mittag');

  // Links und rechts
  pruefe('Balance beim Laufen: Garmins Stufen – bis 50,7 ausgeglichen, bis 52,2 leicht, darüber deutlich einseitig', [50.3, 50.7, 51.5, 52.2, 53, 49.2, 47.5].map((x) => D.balanceLauf(x).stufe).join() === 'gut,gut,maessig,maessig,deutlich,maessig,deutlich' && D.balanceLauf(53).seite === 'links' && D.balanceLauf(47.5).seite === 'rechts' && D.balanceLauf(47.5).rechts === 52.5 && D.balanceLauf(53).text.includes('abklären') && D.balanceLauf(39) === null && D.balanceLauf(null) === null);
  pruefe('Balance auf dem Rad: bis 2 Punkte neben der Mitte ausgeglichen, bis 5 leicht, darüber deutlich', [50, 52, 52.4, 55, 56, 44].map((x) => D.balanceRad(x).stufe).join() === 'gut,gut,maessig,maessig,deutlich,deutlich' && D.balanceRad(56).text.startsWith('56 / 44: links klar stärker') && D.balanceRad(44).seite === 'rechts' && D.balanceRad(56).text.includes('abklären') && D.balanceRad(29) === null && D.balanceRad(71) === null);
  const bv = D.balanceVerlauf({ l: 50.8, a: 50.2, e: 51.1, lo: 50.9, hi: 50.1 }, false), bvr = D.balanceVerlauf({ l: 52, a: 52, e: 52.5, lo: 51, hi: 54 }, true);
  pruefe('Balance im Verlauf: beim Laufen zählt eine Verschiebung ab 0,6 Punkten, auf dem Rad ab 1,5', bv.length === 2 && bv[0].includes('wandert sie nach links (50,2 → 51,1 % links)') && bv[1].startsWith('Im schnellen Tempo läufst du gleichmäßiger') && bvr[0].startsWith('Vom ersten zum letzten Drittel bleibt sie stabil') && bvr[1].startsWith('Bei hoher Leistung wird der Unterschied größer') && D.balanceVerlauf(null).length === 0, [bv, bvr]);

  // Gleiche Strecke
  const e0 = { id: 1, lat: 49.02, lon: 12.1, dist_m: 10000, elev_m: 80 };
  pruefe('Gleiche Strecke: gleiche Gegend, Länge auf 3 % und ähnliche Höhenmeter – sonst nicht', D.gleicheStrecke(e0, [e0, { id: 2, lat: 49.021, lon: 12.105, dist_m: 10200, elev_m: 90 }, { id: 3, lat: 49.02, lon: 12.1, dist_m: 10400, elev_m: 80 }, { id: 4, lat: 49.05, lon: 12.1, dist_m: 10000, elev_m: 80 }, { id: 5, lat: 49.02, lon: 12.1, dist_m: 10000, elev_m: 140 }, { id: 6, dist_m: 10000 }]).map((x) => x.id).join() === '2' && D.gleicheStrecke({ id: 1, dist_m: 10000 }, [e0]).length === 0 && D.gleicheStrecke(e0, null).length === 0);

  // Schwimmen
  pruefe('Schwimmen: Garmin liefert die Beckenlänge in Zentimetern (2500 → 25 m)', D.becken({ pool_m: 2500 }) === 25 && D.becken({ pool_m: 25 }) === 25 && D.becken({ pool_m: 5000 }) === 50 && D.becken({ pool_m: 0 }) === null && D.becken({}) === null && D.becken(null) === null);
  const hs = [1, 2, 3, 4].map((i) => ({ dist_m: 2000, pool_m: 2500, swolf: 40, zuege_laenge: 18, fs400: 400 + i }));
  const sw = D.schwimmen({ G: { dist_m: 2500, moving_s: 2500, dur_s: 2900, pool_m: 2500, swolf: 37, zuege_laenge: 16.5, fs400: 392 }, a: { css_s_100m: 100 }, hist: hs, zielKm: 3.8 });
  pruefe('Schwimmen: Kennzahlen – 1:40 /100 m, 1,52 m pro Zug, 14 % Pause', sw.werte.p100 === 100 && sw.werte.pool === 25 && sw.werte.zug_m === 1.52 && sw.werte.pause_pct === 14 && sw.werte.im_wasser_min === 42 && sw.werte.gesamt_min === 48, sw.werte);
  pruefe('Schwimmen: Erkenntnisse – an der CSS, effizienter als zuletzt, schnellste 400 m, weniger Züge, kurze Pausen, auf 3,8 km gerechnet', ids(sw.erkenntnisse) === 'tempo,swolf,schnell,zuege,pause,strecke' && sw.erkenntnisse[0].titel === 'An deiner CSS' && sw.erkenntnisse[0].text.includes('genau deine CSS (1:40 /100 m)') && sw.erkenntnisse[1].text.startsWith('SWOLF 37 statt 40') && sw.erkenntnisse[5].text.includes('3,8 km in 1:03 h') && sw.erkenntnisse[5].text.includes('66 % der Strecke'), sw.erkenntnisse.map((x) => [x.id, x.titel]));
  const sw2 = D.schwimmen({ G: { dist_m: 1500, moving_s: 1800, dur_s: 3000, pool_m: 5000, swolf: 44, zuege_laenge: 20 }, a: { css_s_100m: 100 }, hist: hs }), sw3 = D.schwimmen({ G: { dist_m: 1900, moving_s: 2000, dur_s: 2010, temp_min: 14, temp_max: 15 }, zielKm: 1.9 });
  pruefe('Schwimmen: locker mit langen Pausen im 50-m-Becken – der Vergleich nimmt nur Einheiten im gleichen Becken', ids(sw2.erkenntnisse) === 'tempo,pause' && sw2.erkenntnisse[0].titel === 'Locker oder Technik' && sw2.erkenntnisse[1].titel === 'Viel Zeit am Beckenrand' && sw2.werte.pool === 50 && sw2.werte.pause_pct === 40, sw2.erkenntnisse.map((x) => x.titel));
  pruefe('Schwimmen: Freiwasser mit kaltem Wasser – Warnung unter 16 °C; ohne Werte keine Erkenntnisse', ids(sw3.erkenntnisse) === 'wasser,strecke' && sw3.erkenntnisse[0].ton === 'hinweis' && sw3.erkenntnisse[0].text.includes('nie allein schwimmen') && D.schwimmen({ G: {} }).erkenntnisse.length === 0 && D.schwimmen(null).erkenntnisse.length === 0, sw3.erkenntnisse.map((x) => x.titel));

  // Kraft
  const kr = D.kraft({ G: { saetze: [['SQUAT', 4, 32, 80, 2560, 240], ['DEADLIFT', 3, 15, 100, 1500, 180], ['PULL_UP', 3, 24, 0, 0, 150], ['PLANK', 3, 3, 0, 0, 180], ['UNKNOWN', 2, 20, 0, 0, 90]], saetze_n: 15, wdh_n: 94 }, min: 60, aktiv: 14, morgen: { titel: 'Schwellenlauf', hart: true } });
  pruefe('Kraft: erkannte Übungen mit Namen und Region, Sätze je Region', kr.uebungen.map((u) => u.name).join() === 'Kniebeugen,Kreuzheben,Klimmzüge,Unterarmstütz,Nicht erkannt' && kr.regionen.beine === 7 && kr.regionen.oben === 3 && kr.regionen.rumpf === 3 && kr.regionen.sonst === 2 && kr.saetze === 15 && kr.wdh === 94, [kr.regionen, kr.saetze]);
  pruefe('Kraft: schwere Beine vor einer harten Einheit am nächsten Tag stehen oben – mit Tipp und Quelle', ids(kr.erkenntnisse) === 'beine,umfang' && kr.erkenntnisse[0].titel === 'Schwere Beine vor Schwellenlauf' && kr.erkenntnisse[0].ton === 'hinweis' && !!kr.erkenntnisse[0].tipp && !!kr.erkenntnisse[0].quelle && kr.erkenntnisse[1].text.includes('In Sätzen 14 von 60 Minuten'), kr.erkenntnisse.map((x) => [x.id, x.titel]));
  const kr2 = D.kraft({ G: { saetze: [['UNKNOWN', 6, 60, 0, 0, 300], ['CURL', 2, 20, 0, 0, 60]] }, min: 40 });
  pruefe('Kraft: nicht erkannte Übungen und fehlende Gewichte werden genannt; unbekannte Kategorien bekommen einen lesbaren Namen', ids(kr2.erkenntnisse) === 'umfang,erkannt,gewicht' && kr2.saetze === 8 && D.kraft({}).erkenntnisse.length === 0 && D.kraftName('FARMERS_WALK').join() === 'Farmers walk,sonst' && D.kraftName('SQUAT').join() === 'Kniebeugen,beine' && Object.values(D.KRAFT_KAT).every(([n, r]) => n && D.REGION[r]), kr2.erkenntnisse.map((x) => x.id));

  // Fazit
  const f1 = D.fazit({ sport: 'run', min: 70, reiz: 'grundlage', plan: { titel: 'Lockerer Lauf', dauer: 'passt', reiz: 'passt', r: 1 }, C: { typ: 'locker', z1_pct: 92, decoupling_pct: 2.1, rpe: 3 }, te: D.teDeutung({ aer: 2.6, ana: 0.2, plan: 'locker', min: 70 }), eff: { d: 2.4, art: 'run' }, morgen: { stufe: 0 }, ziel: { lang: true, name: 'Langdistanz am See' }, tempi: [{ name: 'Langdistanz am See', pace: 265 }], pace: 330, a: {} });
  pruefe('Fazit: lockerer Lauf wie geplant – „Saubere Einheit“, sechs Punkte richtig, nichts zu verbessern', f1.kopf.titel === 'Saubere Einheit' && f1.kopf.ton === 'gut' && f1.kopf.text === '6 × richtig gemacht' && ids(f1.gut) === 'plan,locker,drift,morgen,eff,te' && f1.schlecht.length === 0 && f1.naechstes.length === 0, [f1.kopf, ids(f1.gut)]);
  pruefe('Fazit: fürs Rennen – der Bezug zum Ziel und der Abstand zum Zieltempo (65 Sekunden pro Kilometer)', ids(f1.rennen) === 'reiz,zieltempo' && f1.rennen[0].titel === 'Für Langdistanz am See' && f1.rennen[1].titel === '65 Sekunden pro Kilometer langsamer als dein Zieltempo' && f1.rennen[1].text.includes('4:25 /km'), f1.rennen.map((x) => x.titel));
  pruefe('Fazit: „So beibehalten“ nennt, was gut war – jede Gewohnheit nur einmal', ids(f1.behalten) === 'plan,locker,drift,morgen' && new Set(f1.behalten.map((x) => x.text)).size === 4, f1.behalten.map((x) => x.text));
  const wirk = [{ id: 'hitze', ton: 'achtung', titel: 'Warm: 29 °C' }, { id: 'wind', ton: 'hinweis', titel: 'Wind: 40 % von vorn, 30 % von hinten' }];
  const f2 = D.fazit({ sport: 'bike', min: 240, reiz: 'lang', leistung: true, plan: null, C: { typ: 'locker', z1_pct: 70, vi: 1.13, if: 0.66, decoupling_pct: 9.4, aufbau: 'gleichmaessig', korr: { s: 5400, lang: 1500, drueber: 900 } }, wirk, kh: { lage: 'unter', g_h: 55, lo: 90, hi: 120 }, eff: { d: -3.2, art: 'bike' }, frisch: true, ziel: { lang: true }, a: { rad_if_min: 0.65, rad_if_max: 0.72 } });
  pruefe('Fazit: lange Ausfahrt mit zu wenig Kohlenhydraten, unruhiger Leistung und Puls-Drift – „Mehrere Baustellen“', f2.kopf.titel === 'Mehrere Baustellen' && f2.kopf.ton === 'achtung' && ids(f2.schlecht) === 'kh,vi,drift,eff' && f2.schlecht[0].text === '55 g pro Stunde – dein Ziel sind 90 bis 120 g pro Stunde.' && ids(f2.gut) === 'locker', [f2.kopf, ids(f2.schlecht)]);
  pruefe('Fazit: aus jedem Punkt mit Tipp wird ein „Nächstes Mal“; die Bedingungen stehen als Zusammenhang dabei', ids(f2.naechstes) === 'kh,vi,drift' && f2.naechstes[2].text.startsWith('Bei Wärme früher trinken') && f2.schlecht[2].text.includes('Es war warm') && f2.schlecht[3].text.includes('Die Bedingungen erklären einen Teil') && f2.kontext.map((x) => x.id).join() === 'hitze,wind', [ids(f2.naechstes), f2.kontext]);
  pruefe('Fazit: der Rennkorridor (65 bis 72 % der FTP) steht bei „fürs Rennen“; was fehlt, wird genannt', ids(f2.rennen) === 'reiz,korr' && f2.rennen[1].titel === '1:30 h im Rennkorridor' && f2.rennen[1].text.includes('zwischen 65 und 72 % deiner FTP') && f2.rennen[1].text.includes('Darüber: 15 min') && ids(f2.fehlt) === 'morgen,rpe', [f2.rennen.map((x) => x.titel), ids(f2.fehlt)]);
  const f2r = D.fazit({ sport: 'bike', min: 80, reiz: 'tempo', leistung: true, C: { typ: 'gemischt', vi: 1.26, roll_pct: 19, aufbau: 'gleichmaessig' }, te: t3o, ziel: {} });
  pruefe('Fazit: hohe VI mit viel Rollen – der Grund steht dabei, der Tipp passt dazu; ein kleinerer Trainingseffekt ohne Plan zählt nicht als Fehler', ids(f2r.schlecht) === 'vi' && f2r.schlecht[0].text === 'VI 1,26: Die Leistung schwankte stark – auch, weil du 19 % der Zeit ohne Druck gerollt bist.' && f2r.naechstes[0].text.startsWith('Bergab und im Flachen weitertreten') && f2.schlecht[1].text.endsWith('Jede Spitze kostet mehr, als sie an Tempo bringt.'), [ids(f2r.schlecht), f2r.schlecht[0] && f2r.schlecht[0].text]);
  const basis = { sport: 'run', min: 50, reiz: 'grundlage', plan: { titel: '5 × 1000 m', dauer: 'passt', reiz: 'lockerer', r: 1 }, C: { typ: 'locker', z1_pct: 88, rpe: 4 }, te: D.teDeutung({ aer: 2.4, ana: 0.1, plan: 'vo2', min: 50 }), ziel: {} }, f3 = D.fazit(basis), f3b = D.fazit(Object.assign({}, basis, { vor: { tune: 38 } }));
  pruefe('Fazit: harte Einheit geplant, locker gelaufen – „Reiz verfehlt“, ohne Lob fürs Lockerbleiben und ohne doppelten Punkt', f3.kopf.titel === 'Reiz verfehlt' && f3.kopf.ton === 'hinweis' && ids(f3.schlecht) === 'plan_locker' && f3.gut.length === 0 && ids(f3.naechstes) === 'plan_locker', [f3.kopf, ids(f3.schlecht), ids(f3.gut)]);
  pruefe('Fazit: bei niedrigem Tune am Morgen war das Herausnehmen richtig', ids(f3b.gut) === 'plan_raus,locker' && f3b.gut[0].text.includes('Tune von 38 %') && f3b.schlecht.length === 0 && f3b.kopf.ton === 'gut', [f3b.kopf, ids(f3b.gut), ids(f3b.schlecht)]);
  const f4 = D.fazit({ sport: 'run', min: 45, reiz: 'grundlage', plan: { titel: 'Locker', dauer: 'passt', reiz: 'spitzen', r: 1 }, C: { typ: 'locker', ego: true, text: 'Im Kern locker, aber 6 Minuten über der Schwelle. Der Rest zählt nicht.', z1_pct: 80 }, te: D.teDeutung({ aer: 3.4, ana: 2.2, plan: 'locker', min: 45 }), bal: D.balanceLauf(53.1), marken: ['Schnellste 5 km seit 12 Wochen', 'Längster Lauf seit 8 Wochen', 'Dritte'], ziel: {} });
  pruefe('Fazit: Spitzen an einem lockeren Tag – einmal genannt (nicht zusätzlich über den Trainingseffekt), dazu Balance und höchstens zwei Bestmarken', ids(f4.schlecht) === 'ego,balance' && f4.schlecht[0].text === 'Im Kern locker, aber 6 Minuten über der Schwelle.' && ids(f4.gut) === 'marke0,marke1' && f4.schlecht[1].tipp.includes('ärztlich abklären'), [ids(f4.schlecht), ids(f4.gut)]);
  const lockerC = { typ: 'locker', z1_pct: 95, rpe: 3 }, f5a = D.fazit({ sport: 'run', min: 55, reiz: 'grundlage', C: lockerC, te: D.teDeutung({ aer: 3.6, plan: 'locker', min: 55 }), ziel: {} }), f5b = D.fazit({ sport: 'run', min: 55, reiz: 'grundlage', C: lockerC, te: D.teDeutung({ aer: 3.3, plan: 'locker', min: 55, zurueck: 5 }), ziel: {} }), f5c = D.fazit({ sport: 'run', min: 55, reiz: 'grundlage', C: lockerC, te: D.teDeutung({ aer: 3.1, plan: 'locker', min: 55 }), ziel: {} });
  pruefe('Fazit: locker nach den Zonen, aber die Uhr sieht deutlich mehr – beides steht da, mit dem Rat, die Schwellen zu prüfen', ids(f5a.gut) === 'locker' && ids(f5a.schlecht) === 'te' && f5a.schlecht[0].text.endsWith('Nach deinen Zonen war sie locker – die Uhr sieht mehr.') && f5a.naechstes[0].text.startsWith('Sieht die Uhr bei lockeren Einheiten öfter mehr als deine Zonen: Schwellen prüfen'), [ids(f5a.gut), ids(f5a.schlecht)]);
  pruefe('Fazit: wenige Wochen nach einer Pause oder knapp über dem Rahmen ist ein höherer Trainingseffekt kein Fehler', f5b.schlecht.length === 0 && ids(f5b.gut) === 'locker' && f5c.schlecht.length === 0 && f5b.kopf.ton === 'gut' && f5c.kopf.ton === 'gut', [ids(f5b.schlecht), ids(f5c.schlecht)]);
  const fw = D.fazit({ sport: 'run', min: 60, reiz: 'grundlage', C: lockerC, morgen: { stufe: 0 }, koerper: { vor: { n: 3, ort: 'Schienbein', lauf: true }, danach: { n: 4, ort: 'Schienbein', lauf: true } }, ziel: {} }), fv = D.fazit({ sport: 'bike', min: 60, reiz: 'grundlage', C: lockerC, koerper: { vor: { n: 4, ort: 'Schulter', lauf: false }, danach: null }, ziel: {} });
  pruefe('Fazit: Schmerz aus dem Check-in am Morgen danach steht oben bei „nicht rund“ – mit dem Rat, auszuweichen und es ärztlich abklären zu lassen', fw.schlecht[0].id === 'schmerz' && fw.schlecht[0].titel === 'Schmerz am Morgen danach' && fw.schlecht[0].text === 'Im Check-in notiert: 4 von 10, Schienbein. Am Morgen der Einheit waren es 3 von 10.' && fw.naechstes[0].text.includes('aufs Rad oder ins Wasser') && fw.naechstes[0].text.includes('ärztlich abklären') && ids(fw.gut) === 'locker,morgen' && !ids(fw.behalten).includes('morgen'), [ids(fw.schlecht), fw.schlecht[0] && fw.schlecht[0].text, ids(fw.behalten)]);
  const fwOhne = D.fazit({ sport: 'run', min: 60, reiz: 'grundlage', C: lockerC, morgen: { stufe: 0 }, ziel: {} }), mo = (f) => f.gut.find((x) => x.id === 'morgen');
  pruefe('Fazit: mit Schmerz am Morgen danach heißt es „Kreislauf erholt“ statt „Gut verkraftet“ – HRV und Ruhepuls sagen nichts über Sehnen und Knochen', mo(fw).titel === 'Kreislauf erholt' && mo(fw).text === 'Am Morgen danach waren HRV und Ruhepuls unauffällig. Sie zeigen die Erholung von Kreislauf und Nervensystem – nicht die von Muskeln, Sehnen und Knochen.' && mo(fwOhne).titel === 'Gut verkraftet' && mo(fwOhne).text === 'Am Morgen danach waren HRV und Ruhepuls unauffällig.' && ids(fwOhne.behalten).includes('morgen'), [mo(fw), mo(fwOhne), ids(fwOhne.behalten)]);
  pruefe('Fazit: mit Schmerz gestartet – genannt, auch wenn die Stelle nicht zum Sport gehört; ohne Eintrag kein Punkt', ids(fv.schlecht) === 'schmerz' && fv.schlecht[0].titel === 'Mit Schmerz gestartet' && fv.schlecht[0].text === 'Im Check-in am Morgen notiert: 4 von 10, Schulter.' && fv.naechstes[0].text.includes('ärztlich abklären') && !ids(f1.schlecht).includes('schmerz') && !ids(D.fazit({ sport: 'run', koerper: { vor: null, danach: null } }).schlecht).includes('schmerz'), [ids(fv.schlecht), fv.schlecht[0] && fv.schlecht[0].text]);
  const fw5 = D.fazit({ sport: 'run', min: 60, reiz: 'grundlage', C: lockerC, koerper: { vor: null, danach: { n: 6, ort: 'Knie', lauf: true } }, ziel: {} }), fv5 = D.fazit({ sport: 'bike', min: 60, reiz: 'grundlage', C: lockerC, koerper: { vor: { n: 5, ort: 'Rücken', lauf: false }, danach: null }, ziel: {} });
  pruefe('Fazit: ab 5 von 10 gilt wie im Check-in – Training pausieren und ärztlich abklären lassen', fw5.naechstes[0].id === 'schmerz' && fw5.naechstes[0].text === 'Ab 5 von 10: Training pausieren und ärztlich abklären lassen.' && fv5.naechstes[0].text === 'Ab 5 von 10 nicht trainieren: pausieren und ärztlich abklären lassen.' && fw5.kopf.ton !== 'gut' && fv5.kopf.ton !== 'gut', [fw5.naechstes[0], fv5.naechstes[0], fw5.kopf, fv5.kopf]);
  pruefe('Fazit: mit Schmerz am Morgen danach (oder ab 5 schon am Morgen der Einheit) heißt die Kopfzeile „Schmerz geht vor“ – nie „Gut“ oder „Saubere Einheit“', fw.kopf.titel === 'Schmerz geht vor' && fw.kopf.ton === 'hinweis' && fw5.kopf.titel === 'Schmerz geht vor' && fw5.kopf.ton === 'achtung' && fv5.kopf.titel === 'Schmerz geht vor' && fv5.kopf.ton === 'achtung' && fv.kopf.titel !== 'Schmerz geht vor' && fv.kopf.ton !== 'gut' && f1.kopf.titel === 'Saubere Einheit', [fw.kopf, fw5.kopf, fv5.kopf, fv.kopf]);
  const mk = ['Längster Lauf seit 3 Monaten', 'Härtester Lauf seit 3 Monaten', 'Schnellster Kilometer seit 6 Wochen'], fm0 = D.fazit({ sport: 'run', min: 110, reiz: 'lang', C: lockerC, marken: mk, ziel: {} }), fm1 = D.fazit({ sport: 'run', min: 110, reiz: 'lang', C: lockerC, marken: mk, koerper: { vor: null, danach: { n: 4, ort: 'Schienbein', lauf: true } }, ziel: {} }), fm5 = D.fazit({ sport: 'run', min: 110, reiz: 'lang', C: lockerC, marken: mk, koerper: { vor: null, danach: { n: 7, ort: 'Schienbein', lauf: true } }, ziel: {} });
  pruefe('Fazit: längster und härtester Lauf seit Monaten sind mit Schmerz am Morgen danach kein Lob – sie stehen als Zusammenhang beim Schmerz, mit dem Rat zu kleineren Schritten', ids(fm0.gut) === 'locker,marke0,marke1' && fm0.gut[1].titel === mk[0] && ids(fm1.gut) === 'locker,marke0' && fm1.gut[1].titel === mk[2] && fm1.schlecht[0].text === 'Im Check-in notiert: 4 von 10, Schienbein. Die Belastung war ungewohnt hoch: längster und härtester Lauf seit 3 Monaten.' && D.fazit({ sport: 'run', min: 110, marken: ['Längster Lauf seit 3 Monaten', 'Härtester Lauf seit 8 Wochen', 'Weitester Lauf seit 3 Monaten'], koerper: { danach: { n: 3, ort: 'Knie', lauf: true } }, ziel: {} }).schlecht[0].text === 'Im Check-in notiert: 3 von 10, Knie. Die Belastung war ungewohnt hoch: längster und weitester Lauf seit 3 Monaten, härtester Lauf seit 8 Wochen.' && fm1.naechstes[0].text.endsWith('ärztlich abklären. Den Umfang danach in kleineren Schritten steigern.') && fm5.naechstes[0].text === 'Ab 5 von 10: Training pausieren und ärztlich abklären lassen.' && fm5.schlecht[0].text.endsWith('längster und härtester Lauf seit 3 Monaten.'), [ids(fm0.gut), ids(fm1.gut), fm1.schlecht[0].text, fm1.naechstes[0].text]);
  const ortFall = (sport, ort, lauf) => D.fazit({ sport, min: 60, reiz: 'grundlage', C: lockerC, koerper: { vor: null, danach: { n: 4, ort, lauf } }, ziel: {} }).naechstes[0].text;
  pruefe('Fazit: der Rat zum Schmerz passt zu Stelle und Sportart – Schulter nach dem Lauf schickt nicht ins Wasser, Knie nach der Ausfahrt nicht aufs Rad', ortFall('run', 'Knie', true) === 'Schmerz nach dem Laufen ist ein Signal: die nächste Laufeinheit aufs Rad oder ins Wasser legen – nur, wenn es dort schmerzfrei bleibt. Bleibt er oder nimmt er zu: ärztlich abklären.' && ortFall('run', '', false) === ortFall('run', 'Knie', true) && ortFall('run', 'Schulter', false) === 'Die Stelle entlasten. Bleibt der Schmerz oder nimmt er zu: ärztlich abklären.' && ortFall('bike', 'Knie', true) === 'Die Stelle entlasten und vorerst nicht laufen. Bleibt der Schmerz oder nimmt er zu: ärztlich abklären.' && ortFall('swim', 'Schulter', false) === ortFall('run', 'Schulter', false), [ortFall('run', 'Knie', true), ortFall('run', 'Schulter', false), ortFall('bike', 'Knie', true)]);
  const tech = { id: 'ermuedung', ton: 'hinweis', prio: 3, titel: 'Technik lässt zum Ende nach', text: 'Bodenkontakt länger.', tipp: 'Ab der Hälfte alle 10 Minuten kurz auf schnelle, leichte Schritte achten. Dazu Kraft für Waden und Hüfte: Schweres Krafttraining verbessert die Laufökonomie.' }, tipp = (f) => (f.naechstes.find((x) => x.id === 'ermuedung') || {}).text;
  const ft0 = D.fazit({ sport: 'run', min: 90, erk: [tech], ziel: {} }), ft1 = D.fazit({ sport: 'run', min: 90, erk: [tech], koerper: { vor: null, danach: { n: 4, ort: 'Schienbein', lauf: true } }, ziel: {} }), ft2 = D.fazit({ sport: 'run', min: 90, erk: [tech], koerper: { vor: { n: 4, ort: 'Schulter', lauf: false }, danach: null }, ziel: {} }), ft3 = D.fazit({ sport: 'run', min: 90, erk: [tech], koerper: { vor: null, danach: { n: 6, ort: '', lauf: false } }, ziel: {} });
  pruefe('Fazit: mit Schmerz am Bein (oder ohne Angabe der Stelle) rät es nicht zu schwerem Krafttraining – der Hinweis zur Technik bleibt', tipp(ft0).endsWith('Schweres Krafttraining verbessert die Laufökonomie.') && tipp(ft1) === 'Ab der Hälfte alle 10 Minuten kurz auf schnelle, leichte Schritte achten.' && tipp(ft2) === tipp(ft0) && tipp(ft3) === tipp(ft1) && ft1.naechstes[0].id === 'schmerz', [tipp(ft0), tipp(ft1), tipp(ft2), tipp(ft3)]);
  const f6 = D.fazit({ sport: 'swim', min: 48, erk: sw.erkenntnisse, ziel: { lang: true, name: 'Langdistanz am See' } }), f7 = D.fazit({ sport: 'kraft', min: 60, erk: kr.erkenntnisse });
  pruefe('Fazit: Schwimmen und Kraft nehmen ihre Erkenntnisse auf – die Hochrechnung steht bei „fürs Rennen“', ids(f6.gut) === 'tempo,swolf,schnell,zuege,pause' && ids(f6.rennen) === 'reiz,strecke' && f6.kopf.titel === 'Saubere Einheit' && ids(f7.schlecht) === 'beine' && f7.naechstes[0].text.startsWith('Leg schwere Beine') && f7.rennen[0].text.startsWith('Kraft macht jeden Schritt'), [ids(f6.gut), ids(f6.rennen), ids(f7.schlecht)]);
  const f8 = D.fazit({ sport: 'bike', min: 180, reiz: 'renntempo', leistung: true, C: { typ: 'renntempo', if: 0.69, vi: 1.03, decoupling_pct: 3.1, aufbau: 'gleichmaessig', korr: { s: 7200, lang: 3600, drueber: 300 }, rpe: 5 }, kh: { lage: 'im', g_h: 95, lo: 90, hi: 120 }, ziel: { lang: true }, a: { rad_if_min: 0.65, rad_if_max: 0.72 } });
  pruefe('Fazit: Renntempo auf dem Rad – im Korridor gefahren, Verpflegung im Ziel, Puls stabil', ids(f8.gut) === 'korridor,kh,drift' && f8.gut[0].text === 'IF 0,69 bei VI 1,03 – gleichmäßig im Bereich deines Rennens.' && f8.gut[1].text.startsWith('95 g Kohlenhydrate pro Stunde') && f8.rennen[1].titel === '2:00 h im Rennkorridor' && ids(f8.behalten) === 'korridor,kh,drift', [ids(f8.gut), f8.rennen.map((x) => x.titel)]);
  const f9 = D.fazit({ sport: 'bike', min: 200, reiz: 'lang', C: { typ: 'locker', z1_pct: 85 }, kh: { lage: 'fehlt', g_h: null, lo: 90, hi: 120 }, ziel: {} }), f0 = D.fazit(null);
  pruefe('Fazit: ohne eingetragene Kohlenhydrate bleibt die Frage offen – mit dem Ziel in Gramm pro Stunde; ohne Angaben bleibt ein neutraler Kopf', ids(f9.fehlt) === 'kh' && f9.fehlt[0].text.includes('90 bis 120 g pro Stunde') && f9.kopf.text.includes('1 × fehlt noch etwas') && f0.kopf.titel === 'Solide Einheit' && f0.gut.length === 0 && ids(f0.rennen) === 'reiz', [ids(f9.fehlt), f0.kopf]);

  // VO2max nach einer Pause: 20 Wochen bis heute, fünf davon fast ohne Training
  const heute = '2026-12-02', mo0 = M.montag(heute), E = [], P = [];
  for (let w = 20; w >= 1; w--) {
    const mo = M.plus(mo0, -7 * w), pause = w >= 8 && w <= 12;
    if (pause) { if (w === 10) E.push({ date: M.plus(mo, 2), sport: 'run', min: 25, z1_s: 1500 }); continue; }
    [[1, 'run', 50], [3, 'bike', 90], [5, 'run', 70]].forEach(([t, sport, min], i) => { const date = M.plus(mo, t); E.push({ date, sport, min, z1_s: min * 36, z2_s: min * 18, z3_s: min * 4.8, z4_s: min * 1.2, z5_s: 0, label: 'AEROBIC_BASE' }); P.push({ date, vo2: w < 8 ? (w >= 6 ? 50 + (7 - w) : 55.5 + (i % 2) * 0.4) : 56 + (i % 3) * 0.5 }); });
  }
  E.push({ date: '2026-12-01', sport: 'kraft', min: 60 });
  const pa = D.pausen(E, heute);
  pruefe('Pause: fünf Wochen mit weniger als einer Stunde Ausdauer – ein kurzer Lauf dazwischen unterbricht sie nicht, Kraft zählt nicht', pa.length === 1 && pa[0].von === '2026-09-07' && pa[0].bis === '2026-10-11' && pa[0].wochen === 5 && !pa[0].offen, pa);
  pruefe('Pause: hält sie noch an, ist sie als offen markiert; ohne Einheiten oder ohne Datum gibt es keine', D.pausen(E.filter((e) => e.date < '2026-09-07'), heute)[0].offen === true && D.pausen([], heute).length === 0 && D.pausen(E, null).length === 0 && D.pausen(E.filter((e) => e.date >= '2026-10-12'), heute).length === 0);
  // Pause von Donnerstag (1.10.) bis Mittwoch (4.11.): nur vier Kalenderwochen sind leer, trainingsfrei waren 35 Tage
  const EP = []; for (let d = '2026-08-17'; d < heute; d = M.plus(d, 1)) if (d < '2026-10-01' || d > '2026-11-04') EP.push({ date: d, sport: 'run', min: 50 });
  const pp = D.pausen(EP, heute)[0];
  pruefe('Pause: gezählt werden die trainingsfreien Tage – 35 Tage von Donnerstag bis Mittwoch sind fünf Wochen, auch wenn nur vier Kalenderwochen leer waren', !!pp && pp.wochen === 5 && pp.von === '2026-10-05' && pp.bis === '2026-11-01' && pp.frei_von === '2026-10-01' && pp.frei_bis === '2026-11-04' && pa[0].frei_von <= pa[0].von && pa[0].frei_bis >= pa[0].bis, pp);
  const V = D.vo2Erklaerung({ punkte: P, einheiten: E, heute }), text = (id) => (V.saetze.find((s) => s.id === id) || {}).text || '';
  pruefe('VO2max nach der Pause: Stand davor, erste Einheiten danach und jetzt – 98 % des alten Stands nach 7 Wochen', V.pause.wochen === 5 && V.zurueck === 7 && V.vor === 56.5 && V.tief === 50 && V.jetzt === 55.5 && V.anteil === 98 && V.n === 21 && V.z5_min === 0 && V.locker_pct === 90 && V.hart_n === 0, [V.vor, V.tief, V.jetzt, V.anteil, V.n]);
  pruefe('VO2max nach der Pause: sechs Sätze in fester Reihenfolge – der Anstieg kommt aus der Grundlage', V.saetze.map((s) => s.id).join() === 'was,pause,kurz,warum,grenzen,vorsicht' && text('pause').includes('Vor der Pause lag die Schätzung bei 56,5, in den ersten Einheiten danach bei 50,0, jetzt bei 55,5 – 98 % des alten Stands.') && text('pause').includes('keine Minute in Zone 5') && text('pause').endsWith('Der Anstieg kommt also aus der Grundlage – nicht aus harten Intervallen.') && text('kurz').includes('Blutvolumen') && V.saetze.find((s) => s.id === 'warum').titel === 'Warum sie ohne harte Intervalle steigt', V.saetze.map((s) => s.id));
  pruefe('VO2max: jede Erklärung mit Studienbezug nennt ihre Quelle', V.saetze.filter((s) => s.id !== 'pause').every((s) => s.quelle && s.quelle.length > 10) && text('warum').includes('rund 7 %') && text('grenzen').includes('Schwelle') && text('vorsicht').includes('Kühles Wetter'));
  const V0 = D.vo2Erklaerung({ punkte: P.filter((p) => p.date >= '2026-10-12'), einheiten: E.filter((e) => e.date >= '2026-10-12'), heute });
  pruefe('VO2max ohne Pause: vier allgemeine Sätze, kein Abschnitt zur Pause', V0.pause === null && V0.jetzt === 55.5 && V0.saetze.map((s) => s.id).join() === 'was,warum,grenzen,vorsicht' && V0.saetze[1].titel === 'Wovon sie fällt und steigt' && D.vo2Erklaerung({}).saetze.length === 4 && D.vo2Erklaerung(null).jetzt === null, V0.saetze.map((s) => s.id));
}

// Version 71: Garmins Originaldatei lesen, Intervalle auswerten, Schwellen schätzen, Ausdauerwert – alles mit erfundenen Einheiten
{
  const zlib = require('zlib'), F = require('../lib/fit.js'), AN = require('../lib/analyse.js'), I = M.intervall, AU = M.ausdauer;
  const text = (x) => String(x || '').replace(/\u200b/g, '');
  // Kleiner Schreiber für FIT-Dateien: je Zeile [Nachricht, { Feldnummer: [Bytes, Typ, Wert] }]
  const fit = (Z) => {
    const T = []; Z.forEach(([nr, feld]) => { const K = Object.keys(feld).map(Number), d = Buffer.alloc(1 + K.reduce((s, k) => s + feld[k][0], 0)); let p = 1; K.forEach((k) => { const [n, typ, w] = feld[k]; if (typ === 7) d.write(w, p, 'utf8'); else d.writeUIntLE(w, p, n); p += n; }); T.push(Buffer.from([0x40, 0, 0, nr & 255, nr >> 8, K.length].concat(...K.map((k) => [k, feld[k][0], feld[k][1]]))), d); });
    const b = Buffer.concat(T), kopf = Buffer.alloc(14); kopf[0] = 14; kopf[1] = 0x20; kopf.writeUInt32LE(b.length, 4); kopf.write('.FIT', 8, 'latin1'); return Buffer.concat([kopf, b, Buffer.alloc(2)]);
  };
  const zip = (name, b) => { const k = zlib.deflateRawSync(b), n = Buffer.from(name), l = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(k.length, 18); l.writeUInt32LE(b.length, 22); l.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(k.length, 20); c.writeUInt32LE(b.length, 24); c.writeUInt16LE(n.length, 28); const vor = Buffer.concat([l, n, k]); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 8); e.writeUInt16LE(1, 10); e.writeUInt32LE(46 + n.length, 12); e.writeUInt32LE(vor.length, 16); return Buffer.concat([vor, c, n, e]); };
  const u32 = (x) => [4, 0x86, Math.round(x)], u16 = (x) => [2, 0x84, Math.round(x)], u8 = (x) => [1, 0x02, Math.round(x)], en = (x) => [1, 0x00, x], T0 = 1150000000, ROLLE = { aktiv: 0, ein: 2, aus: 3, pause: 4 };
  // Teile einer Einheit: { s Sekunden, v m/s oder w Watt, hf Zielpuls, r Rolle, k Schritt } → Verlauf im Zwei-Sekunden-Takt und Runden
  const bauen = (T, rad) => {
    const rows = [], R = []; let t = 0, d = 0, h = 100, saat = 7; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647 - 0.5; };
    T.forEach((q) => { const t0 = t, d0 = d; for (let i = 0; i < Math.round(q.s / 2); i++) { const v = rad ? 9 : (q.v + ((q.ve || q.v) - q.v) * (i / (q.s / 2))) * (1 + z() * 0.03), w = rad ? q.w * (1 + z() * 0.08) : null; t += 2; d += v * 2; h += (q.hf - h) / 16; rows.push({ metrics: [t, t, d, v, v, Math.round(h), rad ? Math.round(w) : 300] }); } R.push({ s: t - t0, m: d - d0, r: q.r, k: q.k }); });
    return { det: { metricDescriptors: ['sumDuration', 'sumElapsedDuration', 'sumDistance', 'directSpeed', 'directGradeAdjustedSpeed', 'directHeartRate', 'directPower'].map((key, metricsIndex) => ({ key, metricsIndex })), activityDetailMetrics: rows }, R, t, d };
  };
  const datei = (R, S, extra) => { let t = 0; const Z = [[0, { 0: en(4) }], [26, { 4: en(1), 6: u16(S.length), 8: [10, 7, '5 x 1000 m'] }]]; S.forEach((s, i) => Z.push([27, Object.assign({ 254: u16(i) }, s)])); R.forEach((r, i) => { Z.push([19, { 254: u16(i), 2: u32(T0 + t), 253: u32(T0 + t + r.s), 7: u32(r.s * 1000), 8: u32(r.s * 1000), 9: u32(r.m * 100), 15: u8(150), 23: en(ROLLE[r.r] == null ? 0 : ROLLE[r.r]), 71: u16(r.k || 0) }]); t += r.s; }); Z.push([18, { 253: u32(T0 + t), 2: u32(T0), 5: en(1), 7: u32(t * 1000), 8: u32(t * 1000) }]); return fit(Z.concat(extra || [])); };
  const a = { ftp_ref_w: 270, vt1_hf: 148, vt2_hf: 170, vt1_pace_s_km: 300, vt2_pace_s_km: 255, hf_max: 188, css_s_100m: 100, rad_if_min: 0.65, rad_if_max: 0.72, gewicht_ref_kg: 76 };
  const lauf = (V, hf) => [{ s: 900, v: 2.95, hf: 136, r: 'ein', k: 0 }].concat(...V.map((v, i) => [{ s: Math.round(1000 / v / 2) * 2, v, hf: (hf || 176) + i * 2, r: 'aktiv', k: 1 }, i < V.length - 1 ? { s: 150, v: 2.35, hf: 128, r: 'pause', k: 2 } : { s: 600, v: 2.75, hf: 138, r: 'aus', k: 4 }]));
  const SCHR = [{ 1: en(0), 2: u32(900000), 3: en(2), 7: en(2) }, { 1: en(1), 2: u32(100000), 3: en(0), 4: u32(0), 5: u32(4000), 6: u32(4132), 7: en(0) }, { 1: en(0), 2: u32(150000), 3: en(2), 7: en(4) }, { 1: en(6), 2: u32(1), 3: en(2), 4: u32(5) }, { 1: en(0), 2: u32(600000), 3: en(2), 7: en(3) }]; // Ziel 4,000–4,132 m/s: 4:10 bis 4:02 pro Kilometer
  const zeile = (X, typ, o) => Object.assign({ id: '71', date: '2026-12-22', start: '2026-12-22T18:00', type: typ, dur_s: X.t, moving_s: X.t, dist_m: X.d }, o || {});
  const werte = (X, r, o) => I.auswerten(Object.assign({ sport: r.analyse.sport, S: r.serie, C: r.analyse, G: { te_aer: 4.1, te_ana: 2 }, a, soll: null, frueher: [], vo2: [], vo2q: 'garmin', date: '2026-12-22' }, o || {}));

  const XG = bauen(lauf([4.07, 4.06, 4.05, 4.05, 4.07])), DG = datei(XG.R, SCHR), LG = F.lese(DG);
  pruefe('Originaldatei: Runden mit Rolle, Workout mit Ziel – im ZIP genauso', LG && LG.runden.length === 11 && LG.runden.map((r) => r.rolle).join() === 'ein,aktiv,pause,aktiv,pause,aktiv,pause,aktiv,pause,aktiv,aus' && LG.workout === '5 x 1000 m' && LG.schritte[1].ziel.art === 'v' && nah(LG.schritte[1].ziel.von, 4, 0.01) && JSON.stringify(F.lese(zip('71_ACTIVITY.fit', DG))) === JSON.stringify(LG), LG && [LG.workout, LG.schritte && LG.schritte[1], LG.runden.length]);
  let ab = 0, saat = 3; const zz = () => { saat = (saat * 48271) % 2147483647; return saat / 2147483647; };
  for (let i = 0; i < 400; i++) { const b = Buffer.from(DG); for (let k = 0; k < 6; k++) b[Math.floor(zz() * b.length)] = Math.floor(zz() * 256); try { F.lese(b); F.lese(b.subarray(0, Math.floor(zz() * b.length))); } catch (e) { ab++; } }
  pruefe('Originaldatei: 400 beschädigte Dateien und Unsinn – nie ein Absturz', ab === 0 && [Buffer.alloc(0), Buffer.from('nichts'), Buffer.from('PK\x03\x04'), Buffer.alloc(4000, 7)].every((x) => F.lese(x) === null), ab);
  const rG = AN.analysiere(zeile(XG, 'running'), XG.det, a, null, LG), G = werte(XG, rG);
  pruefe('Intervalle: 5 × 1 km im Ziel – sauber, 5 von 5, VO2max-Reiz', G && G.haupt.n === 5 && G.A.treffer === 5 && G.A.titel === 'Sauber ausgeführt' && G.A.punkte >= 95 && G.art === 'vo2' && /VO2max/.test(G.B.titel) && G.haupt.bandQ === 'uhr' && rG.analyse.iv.s[0].n === 5, G && [G.A.titel, G.A.punkte, G.art, G.haupt.n]);
  const rO = AN.analysiere(zeile(XG, 'running'), XG.det, a, null, null), O = werte(XG, rO);
  pruefe('Intervalle: ohne Originaldatei am Verlauf erkannt, ohne Zielbewertung', O && O.haupt.n === 5 && O.A.ohneVorgabe && O.A.titel === 'Gleichmäßig durchgezogen' && !/Zielbereich/.test(O.A.text), O && [O.haupt.n, O.A.titel]);
  const XF = bauen(lauf([4.24, 4.15, 4.02, 3.88, 3.78])), rF = AN.analysiere(zeile(XF, 'running'), XF.det, a, null, F.lese(datei(XF.R, SCHR))), Y = werte(XF, rF);
  pruefe('Intervalle: eingebrochen – „Zu schnell angefangen“, wenige Punkte, nächstes Mal ruhiger', Y && Y.A.titel === 'Zu schnell angefangen' && Y.A.punkte < 75 && Y.N.titel === 'Ruhiger anfangen', Y && [Y.A.titel, Y.A.punkte, Y.N.titel]);
  const XL = bauen(lauf([3.86, 3.85, 3.86, 3.85, 3.86])), L0 = werte(XL, AN.analysiere(zeile(XL, 'running'), XL.det, a, null, F.lese(datei(XL.R, SCHR))));
  pruefe('Intervalle: gleichmäßig, aber alle zu langsam – höchstens 55 Punkte', L0 && L0.A.treffer === 0 && L0.A.punkte <= 55 && L0.A.titel === 'Langsamer als vorgegeben', L0 && [L0.A.treffer, L0.A.punkte, L0.A.titel]);
  // Pyramide 600–800–1.200–800–600 m: Kürzere dürfen schneller sein
  const PY = [[600, 4.35], [800, 4.27], [1200, 4.17], [800, 4.27], [600, 4.35]], XP = bauen([{ s: 900, v: 2.9, hf: 136 }].concat(...PY.map(([m, v], i) => [{ s: Math.round(m / v / 2) * 2, v, hf: 176 }, { s: i < 4 ? 120 : 600, v: 2.3, hf: 130 }]))), P1 = werte(XP, AN.analysiere(zeile(XP, 'running'), XP.det, a, null, null));
  pruefe('Intervalle: Pyramide erkannt und auf gleiche Länge umgerechnet', P1 && P1.haupt.bau === 'pyramide' && text(P1.haupt.text) === 'Pyramide 600–800–1.200–800–600 m' && P1.A.titel === 'Gut abgestuft' && P1.haupt.cv < 2, P1 && [P1.haupt.bau, text(P1.haupt.text), P1.A.titel, P1.haupt.cv]);
  // Steigerungen: GPS misst 100 Meter zu grob für Punkte
  const XS = bauen([{ s: 2400, v: 3, hf: 138 }].concat(...[6.4, 5.9, 6.6, 6.0, 6.5, 6.1, 6.3, 5.8].map((v) => [{ s: 16, v, hf: 158 }, { s: 60, v: 1.9, hf: 140 }]), [{ s: 300, v: 2.8, hf: 138 }])), rS = AN.analysiere(zeile(XS, 'running'), XS.det, a, null, null), S1 = werte(XS, rS);
  pruefe('Intervalle: kurze Antritte bekommen keine Punkte, weil GPS dort zu grob misst', !S1 || (S1.haupt.s < 45 && S1.A.punkte === null && S1.A.titel === 'Kurz und schnell'), S1 && [S1.haupt.s, S1.A.punkte, S1.A.titel]);
  const XR = bauen([{ s: 900, w: 160, hf: 124, r: 'ein' }].concat(...[284, 283, 281, 280].map((w, i) => [{ s: 480, w, hf: 166 + 2 * i, r: 'aktiv' }, { s: i < 3 ? 240 : 600, w: 130, hf: 122, r: i < 3 ? 'pause' : 'aus' }])), true), rR = AN.analysiere(zeile(XR, 'cycling', { p300: 288, p1200: 254 }), XR.det, a, null, null), B = werte(XR, rR);
  pruefe('Intervalle: Rad 4 × 8 min mit Watt, Vorgabe aus dem Plan', B && B.haupt.n === 4 && nah(B.haupt.w, 282, 3) && (() => { const Q = werte(XR, rR, { soll: { quelle: 'plan', saetze: [{ n: 4, s: 480, ziel: { art: 'w0', von: 275, bis: 290 }, art: 'schwelle' }] } }); return Q.haupt.bandQ === 'plan' && Q.A.treffer === 4; })(), B && [B.haupt.n, B.haupt.w]);
  // Ruhige Stücke: nur sie sagen etwas über Puls und Tempo
  const XT = bauen([{ s: 1200, v: 3.2, hf: 142 }, { s: 1200, v: 3.8, hf: 164 }, { s: 60, v: 5.2, hf: 172 }, { s: 900, v: 3.0, hf: 140 }]), rT = AN.analysiere(zeile(XT, 'running'), XT.det, a, null, null), SG = rT.analyse.sg;
  pruefe('Ruhige Stücke: gleichmäßige Abschnitte mit ihrem Puls, der kurze Antritt fehlt', Array.isArray(SG) && SG.length === 3 && nah(SG[0][1], 1000 / 3.8, 4) && nah(SG[0][2], 164, 2) && SG.every((x) => x[1] > 240), SG);
  // Ausdauer: 26 Wochen eines erfundenen Athleten
  const heute = '2026-12-22', E = [], AL = [], PM = [], V2 = []; for (let i = 181; i >= 0; i--) {
    const d = M.plus(heute, -i), w = i % 7; PM.push({ date: d, ctl: 60 - i * 0.08 }); if (i % 7 === 0) V2.push({ date: d, lauf: 57 - i * 0.012, rad: 55 - i * 0.012 });
    if (w === 2) { E.push({ id: 'r' + i, date: d, type: 'cycling', moving_s: 10800, dur_s: 10800, p300: 300, p1200: 262 }); AL.push({ id: 'r' + i, date: d, sport: 'rad', decoupling_pct: 3.5, sg: [[1200, 205, 142], [1200, 190, 136], [900, 240, 156]] }); }
    if (w === 4) { E.push({ id: 'l' + i, date: d, type: 'running', moving_s: 5400, dur_s: 5400 }); AL.push({ id: 'l' + i, date: d, sport: 'lauf', decoupling_pct: 4, sg: [[1200, 330, 141], [1200, 325, 143]], be: { 3000: 975, 5000: 1640 }, bh: { 3000: 143, 5000: 143 } }); }
    if (w === 6) { E.push({ id: 's' + i, date: d, type: 'running', moving_s: 3600, dur_s: 3600 }); AL.push({ id: 's' + i, date: d, sport: 'lauf', sg: [[1080, 272, 162]] }); }
  }
  const o = { heute, athlet: a, einheiten: E, analysen: AL, schwimm: [], css: [], vo2g: V2, vo2s: [], pmc: PM }, X = AU.stand(o, 26), leer = AU.stand({ heute, athlet: a, einheiten: [], analysen: [], schwimm: [], css: [], vo2g: [], vo2s: [], pmc: [] }, 26);
  pruefe('Ausdauerwert: zwischen 0 und 100 mit vier Teilen; ohne Daten keiner', X.jetzt.wert > 45 && X.jetzt.wert < 75 && X.teile.every((t) => t.p >= 0 && t.p <= 100) && X.stufe === AU.stufe(X.jetzt.wert) && leer.jetzt.wert === null, [X.jetzt.wert, X.teile.map((t) => t.p), leer.jetzt.wert]);
  pruefe('Schwellen: Tempo und Watt nahe am Schwellenpuls, nie über das hinaus, was Puls und Bestleistung hergeben', X.jetzt.lauf.p > 240 && X.jetzt.lauf.p < 268 && X.jetzt.rad.w > 245 && X.jetzt.rad.w < 290 && X.jetzt.lauf.best === null, [X.jetzt.lauf.p, X.jetzt.rad.w, X.jetzt.lauf.best]);
  const spr = X.reihe.map((r) => r.wert).filter((v) => v != null), ZU = AU.stand(Object.assign({}, o, { css: [{ date: '2026-12-15', css_s: 118 }] }), 26), sz = ZU.reihe.map((r) => r.wert).filter((v) => v != null);
  pruefe('Ausdauerwert: keine Sprünge von Woche zu Woche – auch nicht, wenn eine Sportart neu dazukommt', spr.length >= 13 && spr.every((v, i) => !i || Math.abs(v - spr[i - 1]) < 5) && sz.every((v, i) => !i || Math.abs(v - sz[i - 1]) < 5), [spr.map(Math.round), sz.map(Math.round)]);
  const hart = AU.stand(Object.assign({}, o, { analysen: AL.concat([{ id: 'x', date: '2026-12-20', sport: 'lauf', be: { 5000: 1150 }, bh: { 5000: 178 } }]) }), 4), alt = AU.stand(Object.assign({}, o, { analysen: AL.filter((q) => q.sport === 'rad').concat([{ id: 'x', date: '2026-07-10', sport: 'lauf', be: { 5000: 1150 }, bh: { 5000: 178 } }]) }), 4);
  pruefe('Schwellen: ein hartes 5-km-Stück zählt, verliert ohne neuen Beleg langsam an Gewicht und gilt dann als unsicher', hart.jetzt.lauf.best && hart.jetzt.lauf.best.m === 5000 && hart.jetzt.lauf.unsicher === false && alt.jetzt.lauf && alt.jetzt.lauf.unsicher === true && alt.jetzt.lauf.p > hart.jetzt.lauf.best.p + 15, [hart.jetzt.lauf, alt.jetzt.lauf]);
}

// Version 71: Intervalle auf dem Rad erkennen – ohne Workout auf der Uhr (Zwift, Lap-Taste oder gar keine Runden), draußen mit Rollen, und nichts erfinden
{
  const V = M.verlauf; let s = 23; const z = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, g = () => Math.sqrt(-2 * Math.log(z() + 1e-9)) * Math.cos(6.2831853 * z());
  const KEY = ['sumDuration', 'sumElapsedDuration', 'sumDistance', 'directSpeed', 'directHeartRate', 'directPower', 'directElevation'], at = { ftp_ref_w: 270, vt1_hf: 148, vt2_hf: 170, hf_max: 188, rad_if_min: 0.65, rad_if_max: 0.72, gewicht_ref_kg: 76 }, O = { sport: 'rad', ftp: 270, hart: 210, vt1: 148, vt2: 170, hfmax: 188 };
  const fahrt = (T, o) => { o = o || {}; const rows = []; let u = 0, d = 0, ar = 0, roll = 0; T.forEach(([sek, w0]) => { for (let i = 0; i < sek; i++) { u++; ar = 0.97 * ar + 0.24 * g(); if (roll <= 0 && z() < (o.roll || 0)) roll = 3 + z() * 7; if (roll > 0) roll--; const w = roll > 0 ? 0 : Math.max(0, w0 * (1 + ar * (o.schwank || 0.02)) * (1 + 0.06 * g())), v = 8 + (w0 - 170) / 80; d += v; rows.push([u, u, d, v, Math.round(118 + w0 / 7), Math.round(w), 100]); } }); const k = Math.max(1, Math.ceil(rows.length / 3600)); return { metricDescriptors: KEY.map((key, metricsIndex) => ({ key, metricsIndex })), activityDetailMetrics: rows.filter((_, i) => i % k === 0).map((metrics) => ({ metrics })) }; };
  const satz = (n, x, p) => Array.from({ length: n }, (_, i) => (i < n - 1 ? [x, p] : [x])).flat(), E = [900, 165], A = [600, 130], R = 135, text = (X) => String(X.ab && X.ab.text).replace(/\u200b/g, '');
  const runden = (T) => { let u = 0; return { runden: T.map(([sek]) => { const r = { von: u, bis: u + sek, s: sek, rolle: 'aktiv', ausloeser: 1 }; u += sek; return r; }), schritte: [] }; };
  const ein = (X) => M.intervall.auswerten({ sport: 'rad', S: { ver: 7, x: X.x, ab: X.ab, ganz: X.ganz }, C: {}, G: {}, a: at, soll: null, frueher: [], vo2: [], date: '2026-12-22' });
  const B = { zwanzig: [E, ...satz(2, [1200, 262], [300, R]), A], kurz: [E, ...satz(10, [30, 310], [15, 120]), [180, R], ...satz(10, [30, 310], [15, 120]), A], acht: [E, ...satz(4, [480, 280], [180, R]), A], pyramide: [E, [60, 320], [120, R], [120, 305], [120, R], [180, 290], [120, R], [240, 280], [120, R], [180, 288], [120, R], [120, 300], [120, R], [60, 325], A], ou: [E, ...satz(3, null, [300, R]).flatMap((x) => (x ? [x] : [[60, 283], [120, 248], [60, 283], [120, 248], [60, 283], [120, 248]])), A] };
  const ohne = Object.fromEntries(Object.entries(B).map(([k, T]) => [k, V.auswerten(fahrt(T), O)])), mit = Object.fromEntries(Object.entries(B).map(([k, T]) => [k, V.auswerten(fahrt(T), Object.assign({ uhr: runden(T) }, O))]));
  pruefe('Rad ohne Workout: 2 × 20, 30/15 in Serien und 4 × 8 am Verlauf erkannt', text(ohne.zwanzig) === '2 × 20 min' && text(ohne.kurz) === '2 × (10 × 30 s)' && text(ohne.acht) === '4 × 8 min', [text(ohne.zwanzig), text(ohne.kurz), text(ohne.acht)]);
  pruefe('Rad mit Runden ohne Rolle (Zwift): dieselben Einheiten, Over-Under als Block', text(mit.zwanzig) === '2 × 20 min' && text(mit.kurz) === '2 × (10 × 30 s)' && text(mit.acht) === '4 × 8 min' && text(mit.ou) === '3 × 9 min Over-Under' && mit.kurz.ab.quelle === 'runden', [text(mit.zwanzig), text(mit.kurz), text(mit.acht), text(mit.ou)]);
  const teils = V.auswerten(fahrt(B.acht), Object.assign({ uhr: { runden: [[0, 900], [900, 1380], [1380, 1560], [1560, 2040], [2040, 3960]].map(([von, bis]) => ({ von, bis, s: bis - von, rolle: 'aktiv', ausloeser: 0 })), schritte: [] } }, O)), grob = V.auswerten(fahrt(B.acht), Object.assign({ uhr: { runden: [[0, 900], [900, 3360], [3360, 3960]].map(([von, bis]) => ({ von, bis, s: bis - von, rolle: 'aktiv', ausloeser: 0 })), schritte: [] } }, O));
  pruefe('Rad: Lap-Taste nur bei den ersten Intervallen oder nur um den ganzen Hauptteil – es bleiben 4 × 8 min', text(teils) === '4 × 8 min' && text(grob) === '4 × 8 min', [text(teils), text(grob)]);
  const p1 = ein(ohne.pyramide), p2 = ein(mit.pyramide); pruefe('Rad: die Pyramide heißt Pyramide – mit und ohne Runden', [p1, p2].every((q) => q && q.text.replace(/\u200b/g, '') === 'Pyramide 1–2–3–4–3–2–1 min'), [p1 && p1.text, p2 && p2.text]);
  const dr = V.auswerten(fahrt(B.acht, { schwank: 0.08, roll: 1 / 150 }), O), dz = V.auswerten(fahrt(B.zwanzig, { schwank: 0.08, roll: 1 / 150 }), O); pruefe('Rad draußen: kurzes Rollen zerteilt kein Intervall', text(dr) === '4 × 8 min' && text(dz) === '2 × 20 min', [text(dr), text(dz)]);
  let falsch = 0; for (let q = 0; q < 12; q++) { const T = []; let rest = 5400; while (rest > 0) { const d = Math.round(40 + z() * 420); T.push([d, 110 + z() * 170]); rest -= d; } const X = V.auswerten(fahrt(T, { schwank: 0.12, roll: 1 / 90 }), O); if (X.ab.art === 'intervalle') falsch++; }
  pruefe('Rad: eine wellige Fahrt ohne Aufbau wird nicht zum Intervalltraining', falsch <= 1, falsch);
  const halt = V.auswerten(fahrt([[1500, 180], [120, 0], [1500, 180]]), O); pruefe('Rad: zwei Hälften mit einem Halt dazwischen sind keine Intervalle', halt.ab.art !== 'intervalle', halt.ab);
  const lang = V.auswerten(fahrt([[2400, 176], [1500, 187], [480, 130], [1500, 186], [900, 172]]), O), S = { ver: 7, x: lang.x, ab: lang.ab }, soll = (von, bis) => [{ n: 2, s: 1500, ziel: { art: 'ftp', von, bis }, art: 'renn', fenster: [[2400, 3900], [4500, 6000]] }];
  const gut = V.mitPlan(S, soll(66, 74), { sport: 'rad', a: at }), nein = V.mitPlan(S, soll(88, 94), { sport: 'rad', a: at });
  pruefe('Renntempo zwischen lockeren Stunden: mit dem Plan gefunden – ein ganz anderer Plan wird nicht darübergelegt', lang.ab.art !== 'intervalle' && gut && gut.text === '2 × 25 min' && gut.quelle === 'plan' && gut.teile.filter((q) => q.typ === 'int').every((q) => q.w > 178) && nein === null, [lang.ab.art, gut && gut.text, nein && nein.text]);
  pruefe('Mit dem Plan: passt der erkannte Aufbau, bleibt er', V.mitPlan({ ver: 7, x: ohne.acht.x, ab: ohne.acht.ab }, [{ n: 4, s: 480, ziel: null, fenster: [] }], { sport: 'rad', a: at }) === null);
}

// Version 71: Schwimmen – gleiche Länge heißt noch nicht gleicher Satz; Pyramide mit eigenen Zielen; der geplante Satz steht vorn
{
  const V = M.verlauf, becken = (ST) => { const bahnen = []; let u = 0; ST.forEach(([m, p, pause]) => { for (let i = 0; i < m / 25; i++) { const s = +((p / 100) * 25 + (i % 2 ? 0.2 : -0.2)).toFixed(2); bahnen.push({ von: u, s, aktiv: true, zuege: 16, stil: 'kraul' }); u += s; } if (pause) { bahnen.push({ von: u, s: pause, aktiv: false }); u += pause; } }); return V.schwimmAus({ becken: 25, bahnen, puls: [] }, { css: 100, hfmax: 188 }); };
  const mal = (n, x) => Array.from({ length: n }, () => x), at = { css_s_100m: 100, hf_max: 188 }, z = (von, bis) => ({ art: 'w0', von, bis }), wert = (X, saetze) => M.intervall.auswerten({ sport: 'schwimm', S: { ver: 7, x: X.x, ab: X.ab, ganz: X.ganz }, C: {}, G: {}, a: at, soll: saetze ? { quelle: 'plan', saetze } : null, frueher: [], vo2: [], date: '2026-12-22' });
  const w = becken([[300, 112, 20], ...mal(8, null).flatMap(() => [[50, 94, 5], [50, 114, 10]]), [200, 120, 0]]), e = becken([[400, 112, 40], ...mal(5, [400, 102, 40]), [200, 120, 0]]), s = becken([[300, 112, 20], ...mal(3, null).flatMap(() => [[100, 100, 15], [100, 100.4, 15], [100, 99.8, 15], [100, 100.2, 60]]), [200, 120, 0]]);
  pruefe('Schwimmen: 50 schnell, 50 locker im Wechsel – die schnellen sind die Intervalle, die lockeren die Pause', w.ab.text === '8 × 50 m' && w.ab.teile.filter((t) => t.typ === 'int').every((t) => t.p100 < 96) && w.ab.teile.some((t) => t.typ === 'pause' && t.aktiv === 50), w.ab.text);
  pruefe('Schwimmen: 400 m einschwimmen gehört nicht zu 5 × 400 m; Serien heißen Serien', e.ab.text === '5 × 400 m' && s.ab.text === '3 × (4 × 100 m)', [e.ab.text, s.ab.text]);
  const py = wert(becken([[300, 112, 20], [100, 98, 20], [200, 101, 20], [300, 102.5, 20], [200, 101, 20], [100, 98, 60], [200, 120, 0]]), [{ n: 5, s: 202, m: 200, frei: true, ziel: null, ziele: [z(97, 99), z(100, 102), z(101, 104), z(100, 102), z(97, 99)], art: 'schwelle' }]);
  pruefe('Schwimmen: die Pyramide – jede Länge gegen ihr eigenes Ziel', py && py.text.replace(/\u200b/g, '') === 'Pyramide 100–200–300–200–100 m' && py.A.treffer === 5 && /je nach Länge/.test(py.A.bandTxt), py && [py.text, py.A.treffer, py.A.bandTxt]);
  const pa = wert(becken([[300, 112, 20], ...mal(5, [100, 112, 20]), ...mal(4, [100, 106, 30]), [200, 120, 0]]), [{ n: 4, s: 106, m: 100, ziel: z(104, 109), art: 'tempo' }]);
  pruefe('Schwimmen: zwei Sätze gleicher Länge – der geplante steht vorn und bekommt das Ziel', pa && pa.haupt.n === 4 && pa.haupt.band && pa.A.treffer === 4, pa && [pa.haupt.n, pa.A.titel]);
}

console.log(fehler ? fehler + ' FEHLER' : 'Alles ok');
process.exit(fehler ? 1 : 0);
