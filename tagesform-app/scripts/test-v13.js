// Prüft die Rechnungen der Version 13 offline: node scripts/test-v13.js
// Geplante Last, Beine gegen Kreislauf, Formprognose, Überlastungs-Wächter, Glykogen im Rennen und Lag 2 in „Was dich beeinflusst“.
const path = require('path');
const M = require(path.join(__dirname, '..', 'public', 'alltag-motor.js'));
let fehler = 0;
const pruefe = (n, ok, info) => { console.log((ok ? 'ok     ' : 'FEHLER ') + n + (ok || info == null ? '' : ' – ' + JSON.stringify(info).slice(0, 260))); if (!ok) fehler++; };
const H = '2026-11-04';

// Geplante Last je Einheit
const vo2 = M.einheitLast({ sport: 'laufen', typ: 'vo2', min: 60 });
pruefe('Last: 60 min Lauf-Intervalle ≈ 71 TSS, ganz Beine', vo2.tss === 71 && vo2.bein === 71 && vo2.kreis === 71, vo2);
const rad = M.einheitLast({ sport: 'rad', typ: 'lang', min: 240 });
pruefe('Last: lange Ausfahrt – Beine nur 15 %', rad.tss === 185 && rad.bein === Math.round(185 * 0.15), rad);
const spez = M.einheitLast({ sport: 'rad', typ: 'lang', min: 240 }, { spez: true });
pruefe('Last: lange Ausfahrt mit Renntempo ist mehr', spez.tss > rad.tss, spez);
const sw = M.einheitLast({ sport: 'schwimmen', typ: 'css', min: 50 });
pruefe('Last: Schwimmen belastet die Beine nicht', sw.bein === 0 && sw.tss > 0, sw);
const kr = M.einheitLast({ sport: 'kraft', typ: 'kraft_lauf', min: 35 }, { kraftZiel: 'kraft' }), krO = M.einheitLast({ sport: 'kraft', typ: 'kraft_oben', min: 35 }, { kraftZiel: 'kraft' }), krS = M.einheitLast({ sport: 'kraft', typ: 'kraft_lauf', min: 35 }, { kraftZiel: 'stabil' });
pruefe('Last: Kraft für die Beine > Oberkörper, Stabilität leichter', kr.bein > krO.bein && krS.bein < kr.bein && krS.tss < kr.tss, [kr, krO, krS]);
pruefe('Last: leere Einheit ist 0', M.einheitLast(null).tss === 0 && M.einheitLast({ sport: 'laufen', typ: 'locker', min: 0 }).tss === 0);
const renn = M.einheitLast({ sport: 'rad', typ: 'rennen', min: 540 }, { beinAnteil: 0.38 });
pruefe('Last: Langdistanz-Rennen mit Bein-Anteil', renn.if === 0.7 && renn.bein === Math.round(renn.tss * 0.38), renn);

// Beine gegen Kreislauf
const bel = [], gym = [];
for (let i = 0; i < 120; i++) { const d = M.plus(H, -i); if (i % 2 === 0) bel.push({ date: d, sport: 'bike', tss: 70 }); if (i % 3 === 0) bel.push({ date: d, sport: 'run', tss: 40 }); }
const ruhig = M.lastKanaele({ heute: H, belastung: bel, gym });
pruefe('Kanäle: gleichmäßiges Training → beide um 1', Math.abs(ruhig.jetzt.bein_acwr - 1) < 0.25 && Math.abs(ruhig.jetzt.kreis_acwr - 1) < 0.25 && ruhig.deutung.art === 'ok', ruhig.jetzt);
const mehrLauf = bel.map((b) => (b.sport === 'run' && b.date > M.plus(H, -8) ? Object.assign({}, b, { tss: 110 }) : b)).concat([{ date: M.plus(H, -1), sport: 'run', tss: 90 }, { date: M.plus(H, -4), sport: 'run', tss: 90 }]);
const sprung = M.lastKanaele({ heute: H, belastung: mehrLauf, gym });
pruefe('Kanäle: mehr Laufen → Beine springen, Kreislauf weniger', sprung.jetzt.bein_acwr > 1.3 && sprung.jetzt.bein_acwr - sprung.jetzt.kreis_acwr >= 0.15 && sprung.deutung.art === 'bein', sprung.jetzt);
const mitGym = M.lastKanaele({ heute: H, belastung: bel, gym: [{ d: M.plus(H, -1), s: { quad: 6, gesaess: 4, waden: 2 }, z: 'kraft', r: 7 }] });
pruefe('Kanäle: schwerer Beintag zählt nur für die Beine', mitGym.rows.find((r) => r.date === M.plus(H, -1)).bein - ruhig.rows.find((r) => r.date === M.plus(H, -1)).bein === 48 && mitGym.rows.find((r) => r.date === M.plus(H, -1)).kreis === ruhig.rows.find((r) => r.date === M.plus(H, -1)).kreis);
const mitPlan = M.lastKanaele({ heute: H, belastung: bel, gym, plan: [{ date: M.plus(H, 1), bein: 60, kreis: 60 }, { date: M.plus(H, 3), bein: 0, kreis: 120 }] });
pruefe('Kanäle: geplante Tage hängen gestrichelt dran', mitPlan.rows.filter((r) => r.geplant).length === 3 && mitPlan.jetzt.date === H, mitPlan.rows.slice(-4));
pruefe('Kanäle: Garmin-Kraft ohne Gym-Eintrag zur Hälfte', M.lastKanaele({ heute: H, belastung: [{ date: H, sport: 'kraft', tss: 40 }] }).rows.pop().bein === 20);
pruefe('Kanäle: leer ohne Absturz', M.lastKanaele({ heute: H }).jetzt.bein_acwr === null && M.lastKanaele({ heute: H }).deutung === null);

// Formprognose
const P = M.formPrognose({ start: { date: H, ctl: 70, atl: 80 }, last: { [M.plus(H, 1)]: 100 }, bis: M.plus(H, 4) });
pruefe('Prognose: Form = Fitness − Ermüdung des Vortags; nach dem harten Tag erst tiefer, dann frischer', P.length === 4 && P[0].tsb === -10 && P[1].tsb < P[0].tsb && P[3].tsb > P[1].tsb, P);
const P2 = M.formPrognose({ start: { date: H, ctl: 70, atl: 80 }, last: { [M.plus(H, 3)]: 100 }, bis: M.plus(H, 4) });
pruefe('Prognose: harte Einheit später → frischer am Tag danach … aber müder am Ende', P2[1].tsb > P[1].tsb && P2[3].tsb < P[3].tsb, [P, P2]);
pruefe('Prognose: ohne Start leer', M.formPrognose({}).length === 0 && M.formPrognose(null).length === 0);

// Überlastungs-Wächter
const er = []; for (let i = 30; i >= 0; i--) er.push({ date: M.plus(H, -i), score: 75 });
er[er.length - 4].score = 78; er[er.length - 3].score = 70; er[er.length - 2].score = 63; er[er.length - 1].score = 55;
const pmc = []; for (let i = 40; i >= 0; i--) pmc.push({ date: M.plus(H, -i), tss: i < 7 ? 120 : 60, acwr: i === 0 ? 1.35 : 1.0, tsb: -12 });
const ue = M.ueberlastung({ heute: H, erholung: er, pmc });
pruefe('Überlastung: 3 Tage fallend bei hoher Last', ue && ue.abfall === 23 && ue.werte.join() === '78,70,63,55' && ue.acwr === 1.35, ue);
pruefe('Überlastung: bei normaler Last kein Alarm', M.ueberlastung({ heute: H, erholung: er, pmc: pmc.map((r) => Object.assign({}, r, { tss: 60, acwr: 1.0, tsb: -5 })) }) === null);
const er2 = er.map((r) => Object.assign({}, r)); er2[er2.length - 2].score = 71; // nicht durchgehend fallend
pruefe('Überlastung: nicht drei Tage in Folge → nichts', M.ueberlastung({ heute: H, erholung: er2, pmc }) === null);
const er3 = er.map((r) => Object.assign({}, r)); er3[er3.length - 1].score = 69; er3[er3.length - 2].score = 72; er3[er3.length - 3].score = 76; er3[er3.length - 4].score = 78;
pruefe('Überlastung: weniger als 10 Punkte → nichts', M.ueberlastung({ heute: H, erholung: er3, pmc }) === null);
pruefe('Überlastung: alter Stand (vorgestern) → nichts', M.ueberlastung({ heute: M.plus(H, 2), erholung: er, pmc }) === null);
pruefe('Überlastung: leer ohne Absturz', M.ueberlastung({ heute: H }) === null);

// Glykogen im Rennen
const A = [{ typ: 'swim', sek: 3480, kcalH: 720, intens: 0.78 }, { typ: 't1', sek: 180, kcalH: 400, intens: 0.5 }, { typ: 'bike', sek: 17100, kcalH: 810, intens: 0.72 }, { typ: 't2', sek: 120, kcalH: 400, intens: 0.5 }, { typ: 'run', sek: 11160, kcalH: 1090, intens: 0.78 }];
const ohne = M.rennVerlauf({ abschnitte: A, kg: 80 });
const mit = M.rennVerlauf({ abschnitte: A, kg: 80, raten: [{ von: 61, bis: 346, gh: 90 }], aufnahme: [360, 390, 420, 450, 480, 510].map((t) => ({ t, g: 30 })) });
pruefe('Glykogen: Speicher 7 g/kg + 90 g', ohne.start === 650 && ohne.T === 534);
pruefe('Glykogen: ohne Essen früh unter 25 %', ohne.unter25 != null && ohne.unter25 < 300, { u: ohne.unter25 });
pruefe('Glykogen: mit 90 g/h auf dem Rad deutlich später knapp', mit.unter25 == null || mit.unter25 > ohne.unter25 + 120, { mit: mit.unter25, ohne: ohne.unter25 });
pruefe('Glykogen: nie unter 0 und Kurve fällt nie steiler als der Verbrauch', mit.punkte.every((p) => p.glyk >= 0) && mit.punkte.every((p, i) => !i || mit.punkte[i - 1].glyk - p.glyk <= 4), mit.tief);
pruefe('Glykogen: höchstens 90 g/h verwertet', mit.ende.verwertet <= mit.ende.gegessen && mit.ende.verwertet <= 90 * (534 / 60) + 1, mit.ende);
pruefe('Glykogen: Kohlenhydrat-Anteil steigt mit der Intensität', M.khAnteil(0.55) < M.khAnteil(0.72) && M.khAnteil(0.72) < M.khAnteil(0.9) && M.khAnteil(2) === 0.9 && M.khAnteil(0.1) === 0.3);
pruefe('Glykogen: leer ohne Absturz', M.rennVerlauf({ abschnitte: [] }).punkte.length >= 1);

// Was dich beeinflusst: Lag 2 – harte Tage drücken die HRV erst zwei Nächte später
const H2 = '2026-10-29', erL = [], ein = [];
for (let i = 1; i <= 100; i++) {
  const d = M.plus(H2, -i), hart = i % 3 === 0;
  if (hart) ein.push({ date: d, dur_s: 3600, moving_s: 3600, z4_s: 1500, z5_s: 300 });
  else ein.push({ date: d, dur_s: 2400, moving_s: 2400, z4_s: 0, z5_s: 0 });
}
const hartAm = new Set(ein.filter((e) => e.z4_s > 0).map((e) => e.date));
for (let i = 0; i <= 100; i++) { const d = M.plus(H2, -i), vor2 = M.plus(d, -2); erL.push({ date: d, hrv: (hartAm.has(vor2) ? 48 : 60) + ((i * 7) % 5) - 2, rhr: 50, schlaf_h: 7.5 }); }
const ef = M.einfluss({ heute: H2, erholung: erL, einheiten: ein, tage: ein.map((e) => ({ date: e.date })) });
const lag2 = ef.funde.find((f) => f.faktor === 'hart' && f.ziel === 'hrv');
pruefe('Lag 2: harte Tage → HRV zwei Nächte später niedriger', lag2 && lag2.lag === 2 && lag2.diff < 0, ef.funde.map((f) => [f.faktor, f.ziel, f.lag, Math.round(f.g * 100) / 100]));
pruefe('Lag 2: Satz sagt „zwei Nächte später“', lag2 && /zwei Nächte später deine HRV/.test(M.einflussText(lag2)), lag2 && M.einflussText(lag2));
pruefe('Lag 2: Koffein wird nicht verzögert getestet', !ef.funde.some((f) => /koffein/.test(f.faktor) && f.lag === 2));

// Version 69: die Prüfungen der Version 16 (vorher scripts/test-v16.js) laufen hier mit – eine Datei weniger im Paket
const fehler13 = fehler;
{
  // Prüft die Rechnungen der Version 16 offline: node scripts/test-v16.js
  // Eigene Einheiten in der Belastung (Schätzung, Abgleich mit der Uhr, Beine) und die Leistungsprognose zum Renntag.
  const path = require('path');
  const M = require(path.join(__dirname, '..', 'public', 'alltag-motor.js'));
  const { rechne } = require(path.join(__dirname, '..', 'lib', 'rechnen.js'));
  let fehler = 0;
  const pruefe = (n, ok, info) => { console.log((ok ? 'ok     ' : 'FEHLER ') + n + (ok || info == null ? '' : ' – ' + JSON.stringify(info).slice(0, 300))); if (!ok) fehler++; };
  const heute = new Date().toLocaleDateString('sv-SE'), tag = (n) => M.plus(heute, n);

  /* ---------- Eigene Einheiten in der Belastung ---------- */
  const lauf = { id: 'g1', is_parent: false, date: tag(-2), start: tag(-2) + 'T07:00', type: 'running', dur_s: 2700, moving_s: 2700, dist_m: 8000, avg_hr: 145, z1_s: 0, z2_s: 0, z3_s: 2700, z4_s: 0, z5_s: 0 };
  const athlet = [{ ftp_ref_w: 250, css_s_100m: 110, hf_max: 190, lthr_lauf: 172, lthr_rad: 165, schwellen: [] }];
  const basis = { garmin_einheiten: [lauf], athlet, garmin_hf_zonen: [], garmin_tage: [{ date: tag(-30), rhr: 50 }, { date: heute, rhr: 50 }] };
  const eigene = [
    { id: 'kraft01', d: tag(-1), sport: 'kraft', art: 'mittel', min: 45, schwer: 'ganz', f: 1 }, // abgehakt → zählt
    { id: 'tennis1', d: tag(-3), sport: 'andere', art: 'hart', min: 60, name: 'Tennis', f: 1 }, // andere Sportart → zählt mit Bein-Anteil
    { id: 'lauf001', d: tag(-2), sport: 'laufen', art: 'locker', min: 40, f: 1 }, // die Uhr hat den Lauf → nur die Messung zählt
    { id: 'yoga001', d: tag(-4), sport: 'mobil', art: 'locker', min: 60, schwer: 'yoga', f: 1 }, // Pilates & Yoga: 15 je Stunde, Beine 0
    { id: 'offen01', d: tag(-1), sport: 'rad', art: 'hart', min: 90 }, // nicht abgehakt → zählt nicht
    { id: 'morgen1', d: tag(1), sport: 'rad', art: 'hart', min: 90, f: 1 }, // Zukunft → zählt nicht
    { id: 'kaputt', d: 'gestern', sport: 'kraft', art: 'mittel', min: 45, f: 1 }, // ungültig → zählt nicht
  ];
  const ohne = rechne(basis, ['belastung']).belastung, mit = rechne(Object.assign({}, basis, { eigene }), ['belastung', 'pmc']);
  const E = mit.belastung.filter((b) => b.eigen);
  pruefe('Belastung: ohne Datensatz „eigene“ wie bisher (nur die Uhr)', ohne.length === 1 && ohne[0].id === 'g1', ohne);
  pruefe('Belastung: drei eigene Einheiten zählen (Kraft, Tennis, Yoga)', E.length === 3 && ['eigen:kraft01', 'eigen:tennis1', 'eigen:yoga001'].every((id) => E.some((b) => b.id === id)), E.map((b) => b.id));
  const k = E.find((b) => b.id === 'eigen:kraft01'), t = E.find((b) => b.id === 'eigen:tennis1'), y = E.find((b) => b.id === 'eigen:yoga001');
  pruefe('Kraft 45 min mittel ≈ 34 TSS', k && k.tss === 34 && k.sport === 'kraft', k);
  pruefe('Tennis 60 min hart ≈ 77 TSS, Beine 70 %', t && t.tss === 77 && t.bein_anteil === 0.7 && t.sportart === 'Tennis' && t.sport === 'other', t);
  pruefe('Yoga 60 min = 15 TSS, Beine 0', y && y.tss === 15 && y.bein_anteil === 0 && y.sportart === 'Yoga', y);
  pruefe('Lauf, den die Uhr aufgezeichnet hat, zählt nur einmal', mit.belastung.filter((b) => b.date === tag(-2)).length === 1, mit.belastung.filter((b) => b.date === tag(-2)));
  pruefe('Belastung bleibt nach Datum sortiert', mit.belastung.every((b, i, L) => i === 0 || L[i - 1].date <= b.date));
  const tssTag = (P, d) => (P.find((r) => r.date === d) || {}).tss;
  pruefe('Fitness & Form: die eigene Kraft-Einheit steckt in der Tageslast', tssTag(mit.pmc, tag(-1)) === 34, mit.pmc.slice(-3));

  // Beine gegen Kreislauf: eigene Einheiten bringen ihren Bein-Anteil mit
  const B = [{ date: tag(-1), sport: 'other', tss: 100, bein_anteil: 0 }, { date: tag(-2), sport: 'other', tss: 100 }];
  const kan = M.lastKanaele({ heute, belastung: B, gym: [], tage: 10 }).rows;
  const zeile = (d) => kan.find((r) => r.date === d) || {};
  pruefe('Kanäle: Yoga (Anteil 0) belastet die Beine nicht, Sonstiges zur Hälfte', zeile(tag(-1)).bein === 0 && zeile(tag(-2)).bein === 50 && zeile(tag(-1)).kreis === 100, [zeile(tag(-1)), zeile(tag(-2))]);

  /* ---------- Leistungsprognose ---------- */
  const start = '2026-09-07', ende = '2027-06-06';
  const P = (o) => M.leistungsPrognose(Object.assign({ niveau: 'fortgeschritten', start, ende, heute: '2026-11-05', treue: null, werte: { ftp: { jetzt: 280 }, lauf: { jetzt: 270, tempo: true }, css: { jetzt: 100, tempo: true } } }, o));
  const p = P({});
  pruefe('Prognose: Spanne mit oben ≥ unten, FTP steigt', p.werte.ftp.ziel[0] > 280 && p.werte.ftp.ziel[1] > p.werte.ftp.ziel[0], p.werte.ftp);
  pruefe('Prognose: Tempo-Werte werden kleiner (schneller)', p.werte.lauf.ziel[1] < p.werte.lauf.ziel[0] && p.werte.lauf.ziel[0] < 270 && p.werte.css.ziel[1] < 100, [p.werte.lauf.ziel, p.werte.css.ziel]);
  const ein = P({ niveau: 'einsteiger' }), amb = P({ niveau: 'ambitioniert' });
  pruefe('Prognose: Einsteiger gewinnen mehr als Ambitionierte', ein.werte.ftp.ziel[1] > p.werte.ftp.ziel[1] && p.werte.ftp.ziel[1] > amb.werte.ftp.ziel[1], [ein.werte.ftp.ziel, p.werte.ftp.ziel, amb.werte.ftp.ziel]);
  const treu = P({ treue: 0.5 });
  pruefe('Prognose: wenig Plan-Treue senkt nur das untere Ende', treu.werte.ftp.ziel[0] < p.werte.ftp.ziel[0] && Math.abs(treu.werte.ftp.ziel[1] - p.werte.ftp.ziel[1]) < 1e-9, [treu.werte.ftp.ziel, p.werte.ftp.ziel]);
  const spaet = P({ heute: '2027-06-10' }); // nach Beginn des Taperings
  pruefe('Prognose: im Tapering kommt nichts mehr dazu', spaet.werte.ftp.ziel[0] === 280 && spaet.werte.ftp.ziel[1] === 280, spaet.werte.ftp.ziel);
  const frueh = P({ heute: '2026-09-07' }), mitte = P({ heute: '2027-01-15' });
  pruefe('Prognose: abnehmender Ertrag – später bleibt weniger Zuwachs', frueh.werte.ftp.gewinn[1] > mitte.werte.ftp.gewinn[1] && mitte.werte.ftp.gewinn[1] > 0, [frueh.werte.ftp.gewinn, mitte.werte.ftp.gewinn]);
  const test = P({ werte: { ftp: { jetzt: 290, basis: 270, seit: '2026-10-20' } }, tests: { ftp: '2026-12-14' } });
  pruefe('Prognose: neuer Test nach Planstart wird eingeordnet', test.werte.ftp.stand && ['drueber', 'im', 'drunter'].includes(test.werte.ftp.stand.lage), test.werte.ftp.stand);
  pruefe('Prognose: +20 W in sechs Wochen liegen über dem Erwarteten', test.werte.ftp.stand.lage === 'drueber', test.werte.ftp.stand);
  pruefe('Prognose: Zwischenziel für den nächsten Test', test.werte.ftp.test && test.werte.ftp.test.datum === '2026-12-14' && test.werte.ftp.test.wert[0] > 290 && test.werte.ftp.test.wert[0] < test.werte.ftp.ziel[0], test.werte.ftp.test);
  pruefe('Prognose: ungültige Eingaben → null', M.leistungsPrognose(null) === null && M.leistungsPrognose({ start: 'x', ende, heute }) === null);
  fehler += 0;
  if (fehler || fehler13) { console.log('\n' + (fehler + fehler13) + ' FEHLER'); process.exit(1); }
}
console.log('\nAlles in Ordnung.');
