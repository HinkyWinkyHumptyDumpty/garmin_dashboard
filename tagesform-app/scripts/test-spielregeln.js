// Spielregeln: mit erfundenen Daten (Versionen 8 bis 10) – node scripts/test-spielregeln.js
// und mit echten Daten – node scripts/test-spielregeln.js <ordner-mit-datasets> (dann nur dieser Teil)
// Version 67: vorher drei Dateien, Version 71: dazu test-spiel.js – zusammengelegt, damit das Paket unter 99 Dateien bleibt
// (GitHub nimmt beim Hochladen im Browser höchstens 100 auf einmal). Jeder Teil läuft in seinem eigenen Bereich.
const path = require('path');
const M = require(path.join(__dirname, '..', 'public', 'spiel-motor.js'));
let fehler = 0;
const pruefe = (n, ok, info) => { console.log((ok ? 'ok     ' : 'FEHLER ') + n + (ok || info == null ? '' : ' – ' + JSON.stringify(info).slice(0, 260))); if (!ok) fehler++; };
const plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/* ====================================================================================================
   Mit echten Daten: garmin_tage.json und garmin_einheiten.json (wie bei test-calcs.js), wahlweise checkins.json und athlet.json.
   XP sinken nie, schrittweise = in einem Rutsch, nach dem Löschen alter Daten bleiben XP, Quests sind fest je Tag, Kraft aus App
   und Uhr am selben Tag zählt nicht doppelt, Level-Grenzen und Trophy Road vollständig.
   ==================================================================================================== */
const dir = process.argv[2];
if (dir) (function () {
  const fs = require('fs'), lies = (n, d) => { const f = path.join(dir, n + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d; };
  const tage = lies('garmin_tage', []), einheiten = lies('garmin_einheiten', []), checkins = lies('checkins', []), athlet = (lies('athlet', [{}]) || [{}])[0] || {};
  const ende = tage.map((r) => r.date).sort().pop();
  if (!ende) { console.log('Keine Tageswerte gefunden.'); process.exit(2); }
  const E = (heute, spiel, extra) => Object.assign({ heute, garmin: true, tage: tage.filter((r) => r.date <= heute), einheiten: einheiten.filter((e) => e.date <= heute), checkins: checkins.filter((c) => c.date <= heute), gym: [], flow: [], plan: null, planWochen: null, ampel: {}, profil: { schritte_ziel: athlet.schritte_ziel || 8000, schlafbedarf_min: athlet.schlafbedarf_min || 480, sportarten: athlet.sportarten }, spiel, extra: {} }, extra || {});

  // 1) Tag für Tag über 120 Tage: XP sinken nie
  const von = plus(ende, -120);
  let sp = {}, vor = null, sank = [];
  const t0 = Date.now();
  for (let d = von; d <= ende; d = plus(d, 1)) { const r = M.berechne(E(d, sp)); sp = r.spiel; if (vor && r.xp < vor.xp) sank.push(d); vor = r; }
  console.log('120 Tage in ' + (Date.now() - t0) + ' ms · Ende: ' + vor.xp + ' XP, Level ' + vor.level.nr + ' (' + vor.level.stufe.name + '), ' + Object.keys(sp.tr).length + ' Trophäen');
  pruefe('XP sinken nie', !sank.length, sank.slice(0, 5));
  // 2) Schrittweise = in einem Rutsch
  const rutsch = M.berechne(E(ende, { start: von }));
  pruefe('Schrittweise gleich wie in einem Rutsch', rutsch.xp === vor.xp, [rutsch.xp, vor.xp]);
  // 3) Alte Daten gelöscht: abgeschlossene Monate halten die XP
  const kurz = E(ende, sp); kurz.tage = kurz.tage.filter((r) => r.date >= plus(ende, -45)); kurz.einheiten = kurz.einheiten.filter((e) => e.date >= plus(ende, -45));
  pruefe('XP bleiben nach Löschen alter Daten', M.berechne(kurz).xp === vor.xp, M.berechne(kurz).xp);
  // 4) Quests fest je Tag
  const q = (d) => M.berechne(E(d, { start: von })).quests.heute.map((x) => x.id).join();
  pruefe('Quests je Tag gleich', q(plus(ende, -3)) === q(plus(ende, -3)));
  // 5) Kraft doppelt
  const k = einheiten.find((e) => e.type === 'strength_training');
  if (k) {
    const a = M.berechne(E(k.date, { start: k.date })), b = M.berechne(E(k.date, { start: k.date }, { gym: [{ d: k.date, t: 'Test', min: 60 }] }));
    pruefe('Gym-Eintrag am Krafttag nur als Bonus', a.heuteTeile.bewegung === b.heuteTeile.bewegung && b.heuteTeile.app === 10, [a.heuteTeile, b.heuteTeile]);
  }
  // 6) Level und Trophy Road
  pruefe('Level-Grenzen', M.levelAus(0).nr === 1 && M.levelAus(249).nr === 1 && M.levelAus(250).nr === 2 && M.levelAus(M.xpFuer(70)).nr === 70, null);
  pruefe('Jedes Level ab 2 hat eine Belohnung', M.ROAD.slice(1).every((r) => r.belohnungen.length > 0), null);
  pruefe('Trophäen-IDs eindeutig', new Set(M.TR.map((t) => t.id)).size === M.TR.length, null);
  console.log(fehler ? fehler + ' FEHLER' : 'Alles ok');
  process.exit(fehler ? 1 : 0);
})();

/* ====================================================================================================
   Prüft die Spielregeln aus Version 8 mit erfundenen Daten: node scripts/test-spielregeln.js
   Gesundheits-Quests (Trinken, Eiweiß, Kurz-Routinen), „klug erholt“ an roten Tagen, dynamisches Schrittziel,
   Schlaf aus dem Check-in ohne Uhr – und dass XP dabei nie sinken und schrittweise gleich bleiben wie in einem Rutsch.
   ==================================================================================================== */
console.log('— Version 8 —');
(function () {
  const zufall = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();

  // 90 Tage bis 3 Wochen nach dem Stichtag
  const ende = plus(M.V8, 21), von = plus(ende, -90);
  const tage = [], einheiten = [], checkins = [], tagebuch = [], ampel = {}, flow = [], gym = [];
  for (let d = von, i = 0; d <= ende; d = plus(d, 1), i++) {
    tage.push({ date: d, steps: 6000 + Math.round(zufall() * 6000), sleep_s: Math.round((6.5 + zufall() * 2) * 3600), sleep_start: d + ' 23:10', sleep_score: 80 });
    if (i % 2 === 0) einheiten.push({ id: 1000 + i, date: d, type: 'running', dur_s: 3000, moving_s: 3000, dist_m: 9000, start: d + ' 07:30', z1_s: 600, z2_s: 1200, z3_s: 600, z4_s: 400, z5_s: 200 });
    if (i % 3 !== 0) checkins.push({ date: d, schlaf: 4, energie: 4, muskeln: 3, stress: 4, stimmung: 4 });
    if (d >= plus(M.V8, -10)) tagebuch.push({ date: d, w: i % 4 ? 2200 : 1200, p: 120 + (i % 3) * 20 });
    if (d >= M.V8 && i % 5 === 0) flow.push({ d, t: 'Box-Atmung', min: 5, stil: 'routine' });
    ampel[d] = i % 7 === 3 ? 'rot' : 'gruen';
  }
  const E = (heute, spiel, extra) => Object.assign({
    heute, garmin: true, tage: tage.filter((r) => r.date <= heute), einheiten: einheiten.filter((e) => e.date <= heute), checkins: checkins.filter((c) => c.date <= heute),
    gym, flow: flow.filter((f) => f.d <= heute), plan: null, planWochen: null, ampel, tagebuch: tagebuch.filter((r) => r.date <= heute), ziele: { wasser: 2000, protein: 130, wasserAm: {} },
    profil: { schritte_ziel: 8000, schlafbedarf_min: 480, sportarten: ['laufen'], schritte_dyn: 1 }, spiel, extra: {},
  }, extra || {});

  // 1) Tag für Tag: XP sinken nie
  let sp = {}, vor = null; const sank = [];
  for (let d = plus(von, 40); d <= ende; d = plus(d, 1)) { const r = M.berechne(E(d, sp)); sp = r.spiel; if (vor && r.xp < vor.xp) sank.push(d); vor = r; }
  pruefe('XP sinken nie (mit Regeln aus Version 8)', !sank.length, sank.slice(0, 5));
  pruefe('Schrittweise gleich wie in einem Rutsch', M.berechne(E(ende, { start: plus(von, 40) })).xp === vor.xp, [M.berechne(E(ende, { start: plus(von, 40) })).xp, vor.xp]);

  // 2) Roter Tag nach dem Stichtag: harte Minuten bringen keine XP, Ruhe bringt „klug erholt“
  const rot = Object.keys(ampel).filter((d) => d > M.V8 && d < ende && ampel[d] === 'rot');
  const lauf = rot.find((d) => einheiten.some((e) => e.date === d)), ruhe = rot.find((d) => !einheiten.some((e) => e.date === d));
  if (lauf) {
    const r = M.berechne(E(plus(lauf, 1), { start: von })), t = r.verlauf.find((v) => v.datum === lauf);
    const app = flow.filter((f) => f.d === lauf).reduce((x, f) => x + f.min, 0); // Kurz-Routinen zählen mit
    pruefe('Roter Tag mit hartem Lauf: die 10 harten Minuten zählen nicht, kein Bonus', t && t.teile.bewegung === 50 + app - 10 && t.teile.klug === 0, t && t.teile);
  }
  if (ruhe) {
    const r = M.berechne(E(plus(ruhe, 1), { start: von })), t = r.verlauf.find((v) => v.datum === ruhe);
    pruefe('Roter Ruhetag: +20 XP „klug erholt“', t && t.teile.klug === 20, t && t.teile);
  }
  const vorV8 = Object.keys(ampel).filter((d) => d < M.V8 && d >= plus(von, 35) && ampel[d] === 'rot' && einheiten.some((e) => e.date === d))[0];
  if (vorV8) {
    const r = M.berechne(E(plus(vorV8, 1), { start: von })), t = r.verlauf.find((v) => v.datum === vorV8);
    pruefe('Vor dem Stichtag gelten die alten Regeln (volle Minuten)', t && t.teile.bewegung === 50, t && t.teile);
  }

  // 3) Gesundheits-Quests
  const qTage = []; for (let d = plus(M.V8, 1); d <= ende; d = plus(d, 1)) qTage.push(...M.berechne(E(d, { start: von })).quests.heute.map((q) => q.id));
  pruefe('Trink- oder Eiweiß-Quest taucht auf, weil notiert wird', qTage.includes('wasser') || qTage.includes('protein'), [...new Set(qTage)]);
  const ohneNotiz = []; for (let d = plus(M.V8, 1); d <= ende; d = plus(d, 1)) ohneNotiz.push(...M.berechne(E(d, { start: von }, { tagebuch: [] })).quests.heute.map((q) => q.id));
  pruefe('Ohne Notizen keine Trink- und Eiweiß-Quests', !ohneNotiz.includes('wasser') && !ohneNotiz.includes('protein'), [...new Set(ohneNotiz)]);
  const w = M.berechne(E(ende, { start: von })).quests.woche.map((q) => q.id);
  pruefe('Wochenquests nach dem Stichtag aus dem neuen Pool möglich', w.length === 3, w);
  const neuePool = new Set(); for (let k = 0; k < 3; k++) M.berechne(E(plus(ende, -7 * k), { start: von })).quests.woche.forEach((q) => neuePool.add(q.id));
  console.log('       Wochenquests der letzten Wochen:', [...neuePool].join(', '));

  // 4) Trophäen aus Version 8
  const R = M.berechne(E(ende, { start: von }));
  const tr = (id) => R.trophaeen.find((t) => t.id === id);
  pruefe('Trophäe „Gut versorgt“ (7 Tage Trinkziel in Folge) richtig bewertet', tr('wasser_7') && (tr('wasser_7').erreicht ? true : tr('wasser_7').wert < 7), tr('wasser_7'));
  pruefe('Trophäe „Kurze Pause“ nach der ersten Routine', tr('routine_1') && !!tr('routine_1').erreicht, tr('routine_1'));
  pruefe('Trophäe „Morgenmensch“ ohne Serie nicht vergeben', tr('checkin_serie7') && !tr('checkin_serie7').erreicht, tr('checkin_serie7'));

  // 5) Dynamisches Schrittziel
  pruefe('Dynamisches Schrittziel liegt zwischen 5.000 und 12.000', R.ziel >= 5000 && R.ziel <= 12000 && R.ziel % 500 === 0, R.ziel);
  pruefe('Festes Ziel ohne Option', M.berechne(E(ende, { start: von }, { profil: { schritte_ziel: 8000, schlafbedarf_min: 480, sportarten: ['laufen'] } })).ziel === 8000);

  // 6) Ohne Uhr: Schlaf aus dem Check-in zählt
  const ck = checkins.map((c) => Object.assign({}, c, { schlaf_h: 7.5 }));
  const O = M.berechne({ heute: ende, garmin: false, tage: [], einheiten: [], checkins: ck, gym: [], flow, plan: null, planWochen: null, ampel: {}, tagebuch, ziele: { wasser: 2000, protein: 130 }, profil: { schritte_ziel: 8000, schlafbedarf_min: 480 }, spiel: { start: von }, extra: {} });
  const os = O.verlauf.find((v) => v.datum === ck[ck.length - 1].date);
  pruefe('Ohne Uhr: Schlaf von Hand bringt Schlaf-XP', os && os.teile.schlaf === 10, os && os.teile);
})();

/* ====================================================================================================
   Prüft den Streak-Schutz aus Version 9 mit erfundenen Daten: node scripts/test-spielregeln.js
   Krank („Ich fühle mich krank“ im Check-in) oder Schutzmodus aus der Frühwarnung an mindestens zwei Tagen einer Woche:
   Die Wochenserie reißt nicht. Vor dem Stichtag gilt das nicht, und XP sinken nie.
   ==================================================================================================== */
console.log('— Version 9 —');
(function () {
  // Acht Wochen mit je vier Läufen à 50 Minuten (Wochenziel 150 min), außer in den „kranken“ Wochen
  const start = plus(M.V9, -56), ende = plus(M.V9, 13);
  function daten(kranke, opts) {
    opts = opts || {};
    const tage = [], einheiten = [], checkins = [];
    for (let d = start, i = 0; d <= ende; d = plus(d, 1), i++) {
      const woche = Math.floor(i / 7), krankeWoche = kranke.includes(woche), lauf = !krankeWoche && [0, 2, 4, 5].includes(i % 7);
      tage.push({ date: d, steps: 7000, sleep_s: 7.5 * 3600, sleep_start: d + ' 23:00', sleep_score: 80, im_moderate: lauf ? 50 : 0, im_vigorous: 0 });
      if (lauf) einheiten.push({ id: 5000 + i, date: d, type: 'running', dur_s: 3000, moving_s: 3000, dist_m: 9000, start: d + ' 07:30', z1_s: 900, z2_s: 2100, z3_s: 0, z4_s: 0, z5_s: 0 });
      const krankTag = krankeWoche && (i % 7) < (opts.krankTage == null ? 3 : opts.krankTage);
      checkins.push({ date: d, schlaf: 4, energie: 4, muskeln: 4, stress: 4, stimmung: 4, krank: !!(krankTag && !opts.nurSchutz) });
    }
    return { tage, einheiten, checkins };
  }
  const E = (heute, D, extra) => Object.assign({
    heute, garmin: true, tage: D.tage.filter((r) => r.date <= heute), einheiten: D.einheiten.filter((e) => e.date <= heute), checkins: D.checkins.filter((c) => c.date <= heute),
    gym: [], flow: [], plan: null, planWochen: null, ampel: {}, tagebuch: [], ziele: { wasser: 0, protein: 0, wasserAm: {} },
    profil: { schritte_ziel: 8000, schlafbedarf_min: 480, sportarten: ['laufen'], schritte_dyn: 0 }, spiel: { start: start }, extra: {},
  }, extra || {});
  const wocheV9 = 8; // Woche ab dem Stichtag (Montag)
  const amEnde = plus(M.V9, 13); // Sonntag der Woche nach der kranken Woche

  // 1) Ohne Krankheit: neun Wochen am Stück
  const voll = M.berechne(E(amEnde, daten([])));
  pruefe('Ohne Pause: Serie über alle Wochen', voll.quests.serie === 10, voll.quests.serie);

  // 2) Krank in der Stichtag-Woche (3 Tage „krank“): Serie läuft weiter, die kranke Woche zählt nur nicht mit
  const k = M.berechne(E(amEnde, daten([wocheV9])));
  pruefe('Krank (3 Tage) ab Stichtag: Serie reißt nicht', k.quests.serie === 9, k.quests.serie);
  const kMitte = M.berechne(E(plus(M.V9, 6), daten([wocheV9])));
  pruefe('In der kranken Woche selbst: Serie bleibt sichtbar und geschützt', kMitte.quests.serie === 8 && kMitte.quests.schutz && kMitte.quests.schutzTage === 3, kMitte.quests);

  // 3) Nur ein kranker Tag reicht nicht
  const k1 = M.berechne(E(amEnde, daten([wocheV9], { krankTage: 1 })));
  pruefe('Nur 1 Tag krank: Serie beginnt neu', k1.quests.serie === 1, k1.quests.serie);

  // 4) Vor dem Stichtag gibt es keinen Schutz
  const alt = M.berechne(E(plus(M.V9, -1), daten([wocheV9 - 1])));
  pruefe('Woche vor dem Stichtag: kein Schutz', alt.quests.serie === 0 && !alt.quests.schutz, [alt.quests.serie, alt.quests.schutz]);
  const alt2 = M.berechne(E(amEnde, daten([wocheV9 - 1])));
  pruefe('Danach beginnt die Serie neu (nichts rückwirkend)', alt2.quests.serie === 2, alt2.quests.serie);

  // 5) Schutzmodus aus der Frühwarnung (E.schutz) wirkt wie „krank“
  const fwTage = [M.V9, plus(M.V9, 1)];
  const s = M.berechne(E(amEnde, daten([wocheV9], { nurSchutz: true }), { schutz: fwTage }));
  pruefe('Schutzmodus an 2 Tagen (Frühwarnung): Serie reißt nicht', s.quests.serie === 9, s.quests.serie);
  const s0 = M.berechne(E(amEnde, daten([wocheV9], { nurSchutz: true })));
  pruefe('Ohne Schutz-Tage: Serie beginnt neu', s0.quests.serie === 1, s0.quests.serie);
  pruefe('Ungültige Schutz-Daten werden ignoriert', M.berechne(E(amEnde, daten([wocheV9], { nurSchutz: true }), { schutz: ['gestern', null, 5, '2030-01-01'] })).quests.serie === 1);

  // 6) XP vor dem Stichtag bleiben gleich, XP sinken nie, schrittweise = in einem Rutsch
  const D = daten([wocheV9]);
  const xpVor = (r) => r.verlauf.filter((v) => v.datum < M.V9).reduce((x, v) => x + v.summe, 0);
  pruefe('XP vor dem Stichtag unverändert', xpVor(M.berechne(E(amEnde, D))) === xpVor(M.berechne(E(amEnde, daten([])))), [xpVor(M.berechne(E(amEnde, D))), xpVor(M.berechne(E(amEnde, daten([]))))]);
  let sp = { start }, vor = null; const sank = [];
  for (let d = plus(start, 20); d <= amEnde; d = plus(d, 1)) { const r = M.berechne(E(d, D, { spiel: sp })); sp = r.spiel; if (vor && r.xp < vor.xp) sank.push(d); vor = r; }
  pruefe('XP sinken nie (mit Streak-Schutz)', !sank.length, sank.slice(0, 5));
  pruefe('Schrittweise gleich wie in einem Rutsch', M.berechne(E(amEnde, D, { spiel: { start } })).xp === vor.xp, [M.berechne(E(amEnde, D, { spiel: { start } })).xp, vor.xp]);
  const bonusOhne = M.berechne(E(amEnde, daten([wocheV9], { krankTage: 0 }))), bonusMit = M.berechne(E(amEnde, D));
  pruefe('Serienbonus nach der kranken Woche höher als ohne Schutz', bonusMit.xp > bonusOhne.xp, [bonusMit.xp, bonusOhne.xp]);
})();

/* ====================================================================================================
   Prüft die Spielregeln aus Version 10 mit erfundenen Daten: node scripts/test-spielregeln.js
   Mini-Experimente: Jeder erledigte Tag ab dem Stichtag bringt XP. Vor dem Stichtag ändert sich nichts, XP sinken nie.
   Pause-Modus: Pausentage zählen als geschützte Tage (Streak-Schutz) und – bei Krankheit – als rote Tage mit Erholungs-Quests.
   ==================================================================================================== */
console.log('— Version 10 —');
(function () {
  const start = plus(M.V10, -40), ende = plus(M.V10, 10);
  const tage = [], einheiten = [], checkins = [];
  for (let d = start, i = 0; d <= ende; d = plus(d, 1), i++) {
    const lauf = [0, 2, 4].includes(i % 7);
    tage.push({ date: d, steps: 8200, sleep_s: 7.4 * 3600, sleep_start: d + ' 23:00', sleep_score: 78, im_moderate: lauf ? 45 : 10, im_vigorous: 0 });
    if (lauf) einheiten.push({ id: 9000 + i, date: d, type: 'running', dur_s: 2700, moving_s: 2700, dist_m: 8000, start: d + ' 07:30', z1_s: 900, z2_s: 1800, z3_s: 0, z4_s: 0, z5_s: 0 });
    checkins.push({ date: d, schlaf: 4, energie: 4, muskeln: 4, stress: 4, stimmung: 4, krank: false });
  }
  const E = (heute, extra) => Object.assign({
    heute, garmin: true, tage: tage.filter((r) => r.date <= heute), einheiten: einheiten.filter((e) => e.date <= heute), checkins: checkins.filter((c) => c.date <= heute),
    gym: [], flow: [], plan: null, planWochen: null, ampel: {}, tagebuch: [], ziele: { wasser: 0, protein: 0, wasserAm: {} },
    profil: { schritte_ziel: 8000, schlafbedarf_min: 480, sportarten: ['laufen'], schritte_dyn: 0 }, spiel: { start }, extra: {},
  }, extra || {});
  const tagXp = (r, d) => { const v = r.verlauf.find((x) => x.datum === d); return v ? v.summe : null; };

  // 1) Experiment-Tage bringen ab dem Stichtag je EXP_XP
  const heute = plus(M.V10, 3);
  const ohne = M.berechne(E(heute));
  const expTage = [plus(M.V10, -2), plus(M.V10, -1), M.V10, plus(M.V10, 1), plus(M.V10, 3)];
  const mit = M.berechne(E(heute, { experiment: expTage }));
  pruefe('XP-Wert je Experiment-Tag ist 15', M.EXP_XP === 15);
  pruefe('Stichtag: +15 XP', tagXp(mit, M.V10) - tagXp(ohne, M.V10) === M.EXP_XP, [tagXp(mit, M.V10), tagXp(ohne, M.V10)]);
  pruefe('Heute: +15 XP und Teil „exp“', mit.heuteXp - ohne.heuteXp === M.EXP_XP && mit.heuteTeile.exp === M.EXP_XP, [mit.heuteXp, ohne.heuteXp, mit.heuteTeile]);
  pruefe('Vor dem Stichtag: keine XP (nichts rückwirkend)', tagXp(mit, plus(M.V10, -1)) === tagXp(ohne, plus(M.V10, -1)), [tagXp(mit, plus(M.V10, -1)), tagXp(ohne, plus(M.V10, -1))]);
  pruefe('Gesamt: genau 3 Tage × 15 XP mehr', mit.xp - ohne.xp === 3 * M.EXP_XP, [mit.xp, ohne.xp]);
  pruefe('Tage in der Zukunft zählen nicht', M.berechne(E(heute, { experiment: [plus(heute, 1)] })).xp === ohne.xp);
  pruefe('Ungültige Daten werden ignoriert', M.berechne(E(heute, { experiment: ['morgen', null, 7, {}, '2026-13-45x'] })).xp === ohne.xp);

  // 2) Ohne Experiment bleibt alles wie in Version 9 (gleicher Stand, gleiche XP)
  const v9 = M.berechne(E(heute, { experiment: [] }));
  pruefe('Leeres Experiment = wie bisher', v9.xp === ohne.xp && M.kanon(v9.spiel) === M.kanon(ohne.spiel));

  // 3) Pause-Modus: geschützte Tage halten die Wochenserie, rote Tage geben Erholungs-Quests
  const pauseTage = [plus(M.V10, 1), plus(M.V10, 2), plus(M.V10, 3)];
  const ampel = Object.fromEntries(pauseTage.map((d) => [d, 'rot']));
  const p = M.berechne(E(plus(M.V10, 3), { schutz: pauseTage, ampel }));
  const ids = p.quests.heute.map((q) => q.id);
  pruefe('Pause (krank): Erholungs-Quests statt Training', ids.includes('spaziergang') && ids.includes('erholung'), ids);
  pruefe('Pause: Woche ist geschützt', p.quests.schutz === true && p.quests.schutzTage >= 2, p.quests);
})();

console.log(fehler ? fehler + ' FEHLER' : 'Alles ok');
process.exit(fehler ? 1 : 0);
