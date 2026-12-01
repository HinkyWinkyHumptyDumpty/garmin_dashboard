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
  [['laufen', 'koppel'], ['rad', 'kadenz_q']].forEach((x) => paare.push(x)); // das Rennen selbst hat kein i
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
  pruefe('Was ist neu: von Version 60 kommend – die fünf wichtigsten, neueste Version zuerst, ohne den Zyklus (Profil männlich ohne Tracking)', ids(S) === 'partner,konto,regler,verlauf,technik' && S.n === 8 && S.blatt[0].v === 63 && S.versionen.map((x) => x.v).join() === '64,63,62,61', [ids(S), S.n]);
  pruefe('Was ist neu: wo die App den Zyklus zeigt, steht er im Blatt', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { zyklus: true }), 5)) === 'partner,zyklus,konto,regler,verlauf');
  pruefe('Was ist neu: Fokus „Alltag & Energie“ – keine Renn- und Trainingszahlen', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { fokus: 'alltag' }), 9)) === 'partner,regler,gym,band');
  pruefe('Was ist neu: ohne Laufen keine Lauf-Punkte', ids(N.neuSeit(N.NEU_BASIS, Object.assign({}, ich, { sport: ['rad', 'gym'] }), 9)) === 'partner,konto,regler,verlauf,ziele,gym');
  pruefe('Was ist neu: nur was nach dem gesehenen Stand kam', ids(N.neuSeit(62, ich, 5)) === 'partner,konto' && ids(N.neuSeit(61, ich, 9)) === 'partner,konto,regler,verlauf,technik,ziele');
  const s63 = N.neuSeit(63, ich, 5), s64 = N.neuSeit(N.NEU_STAND, ich, 5);
  pruefe('Was ist neu: ein Update ohne Punkt fürs Blatt zeigt nichts – auf der Seite steht es trotzdem', s63.blatt.length === 0 && s63.versionen.length === 1 && s63.versionen[0].punkte[0].leise === true && s64.blatt.length === 0 && s64.versionen.length === 0);
  pruefe('Was ist neu: die Seite zeigt alles, ohne Grenze', N.neuSeit(0, ich, 0).blatt.length === 8 && N.neuSeit(0, { zyklus: true }, 0).blatt.length === 9 && N.neuSeit(0, null, 0).versionen.length === N.NEU.length);
  const jetzt = Date.parse('2026-12-01T12:00:00Z'), L = (o) => JSON.stringify(N.neuLage(Object.assign({ jetzt }, o)));
  pruefe('Was ist neu: der höhere Stand aus Konto und Gerät gilt', L({ konto: 62, geraet: 64, angelegt: '2026-01-01T00:00:00Z' }) === '{"gesehen":64}' && L({ konto: 63, geraet: null, angelegt: undefined }) === '{"gesehen":63}' && L({ konto: '64', geraet: 'x' }) === '{"gesehen":64}');
  pruefe('Was ist neu: ein Konto von früher ohne gemerkten Stand sieht alles seit Version 60', L({ konto: null, geraet: null, angelegt: '2026-10-01T08:00:00Z' }) === '{"gesehen":' + N.NEU_BASIS + '}' && L({ angelegt: null }) === '{"gesehen":' + N.NEU_BASIS + '}');
  pruefe('Was ist neu: ein gerade angelegtes Konto bekommt nichts gezeigt', L({ angelegt: '2026-12-01T11:30:00Z' }) === '{"frisch":true}' && L({ angelegt: '2026-11-30T12:00:01Z' }) === '{"frisch":true}' && L({ angelegt: '2026-11-30T11:59:59Z' }) === '{"gesehen":' + N.NEU_BASIS + '}');
  pruefe('Was ist neu: solange das Konto noch unbekannt ist, wartet die App', L({ konto: null, geraet: null, angelegt: undefined }) === '{"warten":true}' && L({}) === '{"warten":true}');
  pruefe('Was ist neu: der Server merkt sich den Stand und nennt das Anlage-Datum', /TIEF = new Set\(\[[^\]]*'neu'[^\]]*\]\)/.test(lies('api', 'rechner.js')) && /angelegt: ctx \? ctx\.nutzer\.angelegt/.test(lies('api', 'login.js')) && /angelegt: ctx\.nutzer\.angelegt/.test(lies('api', 'data.js')) && /'partner', 'angelegt'\]/.test(lies('public', 'shim.js')));
}

console.log(fehler ? fehler + ' FEHLER' : 'Alles ok');
process.exit(fehler ? 1 : 0);
