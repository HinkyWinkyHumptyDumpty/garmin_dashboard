/* Dreiklang · Trainingskatalog, Editor und Druckansicht (Version 70 – bis Version 69: Trainingsbibliothek)
   Eine Einheit besteht aus Blöcken. Jeder Block sagt, was zu tun ist: wie oft, wie weit oder wie lange, wie schnell, mit
   welcher Pause. Daraus entstehen Dauer, Strecke, Belastung, die Form im Diagramm, der Text im Plan, die Zwift-Datei und
   das Blatt zum Ausdrucken – alles aus derselben Quelle.
   · Katalog: Trainingsarten je Sportart, jede mit Vorlagen in vier Stufen. Kraft, Pilates & Yoga wie bisher aus dem Plan.
   · Editor: jede Einheit – aus dem Katalog, aus dem Plan oder eine eigene – Block für Block ändern; die Trainingsart lässt
     sich in der Einheit wechseln und bringt passende Startwerte mit.
   · Gespeichert wird in rechner.baukasten = { v, l: [Vorlagen], e: { <Schlüssel im Plan>: Einheit }, x: [[Kennung, Zeit]] }:
     Vorlagen und Einheiten getrennt, jede mit eigener Kopie der Blöcke – eine Änderung wirkt nie auf eine andere.
     lib/api/rechner.js prüft jeden Wert noch einmal und führt den Stand mehrerer Geräte zusammen.
   Ein Block (kurze Schlüssel, weil hunderte davon gespeichert werden):
     k  Rolle: ein · haupt · technik · locker · aus        w  Wiederholungen     s  Serien      sp Serienpause (s)
     m  Meter je Wiederholung  oder  d  Sekunden            z  Intensität: 1–6 oder 'r' (Renntempo)
     a  eigener Zielwert: pace (s/km) · watt · ftp (%) · css (s je 100 m gegen die CSS) · p100 (s/100 m) · puls · rpe, dazu v und b (von, bis)
     p  Pause (s)   pa Art der Pause: steh · geh · trab · roll · locker · tempo (dann pv = % FTP)   np Pause nach dem Block
     c, cb  Tritt- oder Schrittfrequenz von–bis   h  Puls höchstens   g  Steigung (%)   st Schwimmstil   hm Hilfsmittel   u Übungen
     x  Text
     l  1 = Laufteil in einer Radeinheit (Koppeltraining) */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { $, $$, el, nf, iso, hmin, mmss, rowsOf, localDate, DAY, svgIco, frage } = T.ui;
  const A = () => dash.app;
  const sicher = (fn, sonst) => { try { return fn(); } catch (e) { console.error(e); return sonst === undefined ? null : sonst; } };
  const kopie = (o) => JSON.parse(JSON.stringify(o));
  const zwischen = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const zahl = (x) => (x === '' || x == null || !isFinite(+x) ? null : +x);
  const AUSDAUER = ['laufen', 'rad', 'schwimmen'];
  const SPORT = { laufen: ['Laufen', 'i-run', 'mint'], rad: ['Rad', 'i-bike', 'orange'], schwimmen: ['Schwimmen', 'i-swim', 'blue'], kraft: ['Kraft', 'i-dumbbell', 'purple'], mobil: ['Yoga', 'i-lotus', 'teal'] };
  const NIV = ['Anfänger', 'Fortgeschritten', 'Ambitioniert', 'Wettkampf'];
  const ZIEL = { regeneration: 'Regeneration', grundlage: 'Grundlagenausdauer', schwelle: 'Schwellenleistung', vo2max: 'VO2max', kraft: 'Kraftausdauer', technik: 'Technik', tempo: 'Geschwindigkeit', wettkampf: 'Wettkampfvorbereitung' };
  const ROLLE = {
    laufen: { ein: 'Einlaufen', haupt: 'Hauptteil', technik: 'Technik', locker: 'Locker', aus: 'Auslaufen' },
    rad: { ein: 'Einfahren', haupt: 'Hauptteil', technik: 'Technik', locker: 'Locker', aus: 'Ausfahren' },
    schwimmen: { ein: 'Einschwimmen', haupt: 'Hauptteil', technik: 'Technik', locker: 'Locker', aus: 'Ausschwimmen' },
  };
  const PAUSE = { steh: ['Stehen', 'stehen'], geh: ['Gehen', 'gehen'], trab: ['Traben', 'traben'], roll: ['Locker rollen', 'locker rollen'], locker: ['Locker schwimmen', 'locker schwimmen'], tempo: ['Mit Tempo', 'weiterfahren'] };
  const PAUSE_FUER = { laufen: ['trab', 'geh', 'steh'], rad: ['roll', 'tempo', 'steh'], schwimmen: ['steh', 'locker'] };
  const STIL = { kraul: 'Kraul', ruecken: 'Rücken', brust: 'Brust', delfin: 'Delfin', lagen: 'Lagen', frei: 'Freie Wahl' };
  const HILFE = { pull: 'Pull Buoy', paddles: 'Paddles', brett: 'Brett', flossen: 'Flossen', schnorchel: 'Schnorchel' };
  const ZFARBE = { 1: 'gray', 2: 'green', 3: 'yellow', 4: 'orange', 5: 'red', 6: 'purple', r: 'pink' };
  const ZWORT = { 1: 'sehr locker', 2: 'locker', 3: 'zügig', 4: 'an der Schwelle', 5: 'hart', 6: 'sehr schnell', r: 'im Renntempo' };
  const ZNAME = (z, sp) => (z === 'r' ? 'Renntempo' : z === 6 ? (sp === 'laufen' ? 'Zone 6 · Schnelligkeit' : sp === 'rad' ? 'Zone 6 · Anaerob' : 'Zone 6 · Sprint') : 'Zone ' + z);
  const zonenFuer = () => [1, 2, 3, 4, 5, 6, 'r'];

  /* ---------- Übungen: Name, Anleitung für das Blatt am Beckenrand, an der Bahn oder auf der Rolle ---------- */
  const UEBUNG = {
    schwimmen: {
      abschlag: ['Abschlagschwimmen', 'Eine Hand wartet vorn, bis die andere sie berührt. Lang werden, dann erst ziehen.'],
      einarmig: ['Einarmig', 'Ein Arm zieht, der andere bleibt vorn liegen. Bei der Hälfte wechseln, zum ziehenden Arm atmen.'],
      faust: ['Faustschwimmen', 'Mit geschlossener Faust ziehen. Der Unterarm muss Wasser fassen – Ellbogen hoch.'],
      zip: ['Reißverschluss', 'Der Daumen gleitet beim Vorholen an der Seite hoch bis zur Achsel. Hoher Ellbogen, lockere Hand.'],
      finger: ['Fingerspitzen schleifen', 'Beim Vorholen ziehen die Fingerspitzen durchs Wasser. Der Ellbogen führt.'],
      seitlage: ['Seitlage', 'Auf der Seite liegen, unterer Arm vorn, ruhig mit den Beinen schlagen. Blick zum Boden, zum Atmen drehen.'],
      sechs_eins: ['Sechs Schläge, ein Zug', 'Sechs Beinschläge in Seitlage, ein Armzug, sechs auf der anderen Seite. Die Hüfte dreht mit.'],
      wasserfassen: ['Wasser fassen', 'Arme vorn, Hände in kleinen liegenden Achten bewegen. Spüre den Druck auf der Handfläche.'],
      gleiten: ['Abstoßen und gleiten', 'Kräftig abstoßen, Arme gestreckt über dem Kopf, gleiten bis fast zum Stillstand, dann losschwimmen.'],
      zugzahl: ['Züge zählen', 'Züge pro Bahn zählen. Auf der nächsten Bahn mit einem Zug weniger ankommen, ohne langsamer zu werden.'],
      beine_brett: ['Beine mit Brett', 'Kleiner, schneller Schlag aus der Hüfte. Fußgelenke locker, Knie kaum gebeugt.'],
      beine_seite: ['Beine in Seitlage', 'Unterer Arm vorn, oberer am Körper. Nach jeder Bahn die Seite wechseln.'],
      atmung3: ['Dreieratmung', 'Alle drei Züge atmen, also abwechselnd links und rechts. Im Wasser stetig ausatmen.'],
      ausatmen: ['Ausatmen üben', 'Im Wasser durchgehend ausblasen, zum Einatmen nur den Kopf mit der Drehung mitnehmen.'],
      seite: ['Seite wechseln', 'Eine Bahn nur links atmen, die nächste nur rechts. Für Wellen und Sonne im Freiwasser.'],
      orientieren: ['Orientieren', 'Alle sechs bis acht Züge die Augen kurz über Wasser, Ziel suchen, dann zur Seite atmen.'],
      start: ['Startspurt', 'Die ersten 25 m schnell wie im Gedränge, danach ins eigene Tempo finden.'],
      boje: ['Wende an der Boje', 'Eng um den Punkt schwimmen, zwei Rückenzüge oder kurze Kraulzüge, danach drei kräftige Züge.'],
    },
    laufen: {
      fussgelenk: ['Fußgelenksarbeit', 'Kleine, schnelle Schritte. Der Fuß rollt über den Ballen, die Ferse setzt kurz auf.'],
      skipping: ['Skipping', 'Knie bis auf halbe Höhe, kurzer Bodenkontakt, die Arme schwingen mit.'],
      kniehebe: ['Kniehebelauf', 'Knie bis zur Waagrechten, Oberkörper aufrecht, wenig Raumgewinn.'],
      anfersen: ['Anfersen', 'Die Ferse geht zum Gesäß, das Knie bleibt unter der Hüfte. Schnell, nicht hoch.'],
      hopser: ['Hopserlauf', 'Abdrücken, Knie hoch, auf demselben Bein landen. Locker und federnd.'],
      sprunglauf: ['Sprunglauf', 'Lange, kräftige Schritte mit Flugphase. Nur, wenn Waden und Achillessehnen beschwerdefrei sind.'],
      steigerung: ['Steigerungslauf', 'Locker anlaufen, bis fast zum Sprint schneller werden, austrudeln lassen. Schultern locker.'],
    },
    rad: {
      schnell: ['Schnelle Beine', 'Kleiner Gang, Trittfrequenz so hoch, dass du gerade nicht im Sattel hüpfst.'],
      einbein: ['Einbeinig', 'Ein Fuß ausgeklickt, mit dem anderen rund treten. Nur auf der Rolle.'],
      schwer: ['Schwerer Gang', 'Im Sitzen, ruhiger Oberkörper, Druck über die ganze Kurbelumdrehung. Bei Knieschmerzen aufhören.'],
      aero: ['Aero-Position', 'Kopf tief, Schultern schmal, Unterarme und Nacken locker. Erst aufrichten, wenn der Block vorbei ist.'],
      wiege: ['Wiegetritt', 'Ein bis zwei Gänge schwerer schalten, aufstehen, das Rad pendelt unter dir.'],
      verpflegen: ['Verpflegen im Tempo', 'Essen und trinken, ohne die Position zu verlassen – wie im Rennen.'],
    },
  };
  const uebungName = (sp, id) => (UEBUNG[sp] && UEBUNG[sp][id] ? UEBUNG[sp][id][0] : '');

  /* ---------- Deine Werte: Schwellen, Zonen, Renntempo ----------
     Lauftempo je Zone wie bei den Laufband-Stufen im Plan: sehr locker = Tempo der ersten Schwelle + 60 s/km, locker + 30,
     zügig zwischen beiden Schwellen, Schwelle = Schwellentempo, hart = 8 % schneller (I-Tempo nach Daniels). Zone 6 ist sein
     R-Tempo: noch einmal 6 s je 400 m schneller. Rad: Zonen nach Coggan in Prozent der FTP. Schwimmen: Abstand zur CSS.
     Puls: die fünf Zonen deiner Uhr, sonst die Skala von Olympiatoppen (Prozent der maximalen Herzfrequenz). */
  const FTPZ = { 1: [45, 55], 2: [56, 75], 3: [76, 90], 4: [91, 105], 5: [106, 120], 6: [121, 150] };
  const CSSZ = { 1: [16, 22], 2: [10, 15], 3: [4, 9], 4: [-1, 2], 5: [-6, -3], 6: [-14, -8], r: [3, 6] };
  const HFZ = { 1: [0.55, 0.72], 2: [0.72, 0.82], 3: [0.82, 0.87], 4: [0.87, 0.92], 5: [0.92, 1] };
  const IFZ = { laufen: { 1: 0.6, 2: 0.68, 3: 0.82, 4: 0.95, 5: 1.05, 6: 1.15 }, rad: { 1: 0.5, 2: 0.65, 3: 0.83, 4: 0.97, 5: 1.12, 6: 1.3 }, schwimmen: { 1: 0.58, 2: 0.66, 3: 0.8, 4: 0.95, 5: 1.05, 6: 1.15, r: 0.85 } };
  function werte() {
    const a = (rowsOf('athlet') || [])[0] || {}, std = new Set(a.standard || []), GZ = sicher(() => A().raw('garmin_hf_zonen'), []) || [];
    const W = { vt1: +a.vt1_pace_s_km || 330, vt2: +a.vt2_pace_s_km || 285, css: +a.css_s_100m || 120, ftp: +a.ftp_ref_w || 0, hfmax: +a.hf_max || 0, gz: {}, kg: +a.gewicht_ref_kg || 0, khMin: +a.kh_g_h_min || 0, khMax: +a.kh_g_h_max || 0,
      echt: { laufen: !!a.vt2_pace_s_km && !std.has('vt1_pace_s_km') && !std.has('vt2_pace_s_km'), rad: !!a.ftp_ref_w && !std.has('ftp_ref_w'), schwimmen: !!a.css_s_100m && !std.has('css_s_100m') }, kmh: radTempo() };
    [['laufen', 'RUNNING'], ['rad', 'CYCLING'], ['schwimmen', 'SWIMMING']].forEach(([sp, n]) => { const z = GZ.find((x) => x.sport === n) || GZ.find((x) => x.sport === 'DEFAULT'); if (z && z.z1 && z.z5) W.gz[sp] = z; });
    const PL = sicher(() => window.tfPlan && tfPlan.planJetzt && tfPlan.planJetzt()), LD = window.tfDistanz ? tfDistanz('tri', 'ld') : null;
    const bein = (typ) => { const L = PL && PL.item && PL.item.legs ? PL.item.legs.find((l) => l.typ === typ) : null; return L || (LD && LD.legs ? LD.legs.find((l) => l.typ === typ) : null); };
    const rb = bein('bike'), rl = bein('run'), band = rb && Array.isArray(rb.band) ? rb.band : [a.rad_if_min || 0.65, a.rad_if_max || 0.75];
    W.renn = { rad: band.map((x) => Math.round(x * 100)), laufen: rl && Array.isArray(rl.band) ? [(rl.ref === 'vt1' ? W.vt1 : W.vt2) / rl.band[1], (rl.ref === 'vt1' ? W.vt1 : W.vt2) / rl.band[0]] : [(W.vt1 + W.vt2) / 2, W.vt1], schwimmen: [W.css + 3, W.css + 6] };
    return W;
  }
  function radTempo() { // km/h deiner letzten Ausfahrten – nur, um Strecke und Zeit ineinander umzurechnen
    const L = (rowsOf('belastung') || []).filter((b) => b && b.sport === 'bike' && +b.km >= 15 && +b.min >= 30).slice(-20).map((b) => (+b.km / +b.min) * 60).filter((v) => v > 15 && v < 45).sort((x, y) => x - y);
    return L.length >= 3 ? L[Math.floor(L.length / 2)] : 28;
  }
  const paceZ = (z, W) => (z === 'r' ? (W.renn.laufen[0] + W.renn.laufen[1]) / 2 : { 1: W.vt1 + 60, 2: W.vt1 + 30, 3: (W.vt1 + W.vt2) / 2, 4: W.vt2, 5: W.vt2 / 1.08, 6: W.vt2 / 1.08 - 15 }[z] || W.vt1 + 30);
  const pulsZ = (z, sp, W) => { // [von, bis] oder null
    if (z === 'r' || z === 6) return null;
    const g = W.gz[sp]; if (g) return [g['z' + z], z < 5 ? g['z' + (z + 1)] - 1 : g.max || W.hfmax || g.z5 + 10];
    return W.hfmax ? HFZ[z].map((f) => Math.round(f * W.hfmax)) : null;
  };
  const mitte = (B) => (B.v == null ? null : B.b == null ? +B.v : (+B.v + +B.b) / 2);
  const sportVon = (B, sp) => (B.l ? 'laufen' : sp);

  /* Welche Zone trifft ein eigener Zielwert? */
  function zoneVon(a, v, sp, W) {
    if (v == null) return null;
    if (a === 'pace') { for (const z of [1, 2, 3, 4, 5]) if (v >= (paceZ(z, W) + paceZ(z + 1, W)) / 2) return z; return 6; }
    if (a === 'watt') return W.ftp ? zoneVon('ftp', (v / W.ftp) * 100, sp, W) : null;
    if (a === 'ftp') return v < 56 ? 1 : v < 76 ? 2 : v < 91 ? 3 : v < 106 ? 4 : v < 121 ? 5 : 6;
    if (a === 'p100') return zoneVon('css', v - W.css, sp, W);
    if (a === 'css') return v >= 16 ? 1 : v >= 9.5 ? 2 : v >= 3.5 ? 3 : v >= -2 ? 4 : v >= -7 ? 5 : 6;
    if (a === 'puls') { for (const z of [5, 4, 3, 2]) { const p = pulsZ(z, sp, W); if (p && v >= p[0]) return z; } return 1; }
    if (a === 'rpe') return v <= 2 ? 1 : v <= 3 ? 2 : v <= 5 ? 3 : v <= 7 ? 4 : v <= 9 ? 5 : 6;
    return null;
  }
  const LANGSAM = { beine_brett: 45, beine_seite: 45, seitlage: 40, wasserfassen: 60, einarmig: 25, faust: 20, abschlag: 18, sechs_eins: 25, zip: 15, finger: 15, gleiten: 10, zugzahl: 12 };
  /* Sekunden je Meter – genau, wenn ein Tempo gesetzt ist, sonst geschätzt aus deinen Schwellen */
  function jeMeter(B, sport, W) {
    const sp = sportVon(B, sport), v = mitte(B);
    if (sp === 'laufen') return (B.a === 'pace' && v ? v : paceZ(B.z, W) * (B.g ? 1 + B.g * 0.04 : 1)) / 1000;
    if (sp === 'schwimmen') {
      if (B.a === 'p100' && v) return v / 100;
      if (B.a === 'css' && v != null) return (W.css + v) / 100;
      const zu = Array.isArray(B.u) && B.u.length ? B.u.reduce((x, u) => x + (LANGSAM[u] || 0), 0) / B.u.length : 0, stil = { brust: 25, ruecken: 12, delfin: 10, lagen: 12 }[B.st] || 0;
      return (W.css + (CSSZ[B.z] ? (CSSZ[B.z][0] + CSSZ[B.z][1]) / 2 : 12) + zu + stil) / 100;
    }
    return 3.6 / (W.kmh * Math.pow(intensitaet(B, sport, W) / 0.65, 1 / 3) * (B.g ? Math.max(0.3, 1 - B.g * 0.09) : 1));
  }
  /* Intensität eines Blocks als Anteil der Schwelle (IF) – je Zone so gewählt, dass eine Einheit hier so viel zählt wie dieselbe im Plan */
  function intensitaet(B, sport, W) {
    const sp = sportVon(B, sport), v = mitte(B), Z = IFZ[sp];
    if (sp === 'rad') {
      if (B.a === 'ftp' && v) return v / 100;
      if (B.a === 'watt' && v && W.ftp) return v / W.ftp;
      if (B.z === 'r') return (W.renn.rad[0] + W.renn.rad[1]) / 200;
      return Z[B.z] || Z[2];
    }
    if (sp === 'laufen' && (B.z === 'r' || (B.a === 'pace' && v))) { // zwischen den Zonen gerade verbinden
      const x = B.a === 'pace' && v ? v : paceZ('r', W);
      for (let z = 1; z < 6; z++) { const p = paceZ(z, W), q = paceZ(z + 1, W); if (x >= p) return Z[1]; if (x >= q) return Z[z] + ((p - x) / (p - q)) * (Z[z + 1] - Z[z]); }
      return Z[6];
    }
    return Z[B.z] || Z[2];
  }
  const PAUSE_IF = { steh: 0.35, geh: 0.45, trab: 0.58, roll: 0.5, locker: 0.5 };
  /* Was eine Einheit zusammen ergibt: Sekunden, Meter, Belastung (TSS), mittlere Intensität, Zeit je Zone */
  function summe(E, W) {
    W = W || werte();
    const R = { s: 0, m: 0, tss: 0, zonen: {}, bloecke: [], lauf_s: 0 };
    (E.b || []).forEach((B) => {
      const w = B.w || 1, se = B.s || 1, je = jeMeter(B, E.sp, W), s1 = B.m ? B.m * je : B.d || 0, m1 = B.m || (B.d ? B.d / je : 0), f = intensitaet(B, E.sp, W), n = w * se;
      const nP = B.p ? (B.pa === 'tempo' ? n : Math.max(0, w - 1) * se) : 0, pS = nP * (B.p || 0), pF = B.pa === 'tempo' ? (B.pv || 85) / 100 : PAUSE_IF[B.pa] || 0.45;
      const sP = Math.max(0, se - 1) * (B.sp || 0) + (B.np || 0), arbeit = s1 * n, alles = arbeit + pS + sP;
      const mP = E.sp === 'laufen' || B.l ? (B.pa === 'trab' ? (pS + sP) / (paceZ(1, W) / 1000) : B.pa === 'geh' ? (pS + sP) * 1.5 : 0) : E.sp === 'rad' && B.pa !== 'steh' ? ((pS + sP) * W.kmh * 0.9) / 3.6 : 0;
      R.s += alles; R.m += m1 * n + mP; if (B.l) R.lauf_s += alles;
      R.tss += (arbeit * f * f + pS * pF * pF + sP * 0.45 * 0.45) / 36;
      const z = B.z || 2; R.zonen[z] = (R.zonen[z] || 0) + arbeit;
      if (nP) { const y = B.pa === 'tempo' ? zoneVon('ftp', B.pv || 85, 'rad', W) : B.pa === 'trab' || B.pa === 'roll' ? 1 : null; if (y) R.zonen[y] = (R.zonen[y] || 0) + pS; }
      R.bloecke.push({ s: alles, arbeit, m: m1 * n, s1, m1, n, f });
    });
    R.if = R.s ? Math.sqrt((R.tss * 36) / R.s) : 0; R.tss = Math.round(R.tss); R.min = Math.max(1, Math.round(R.s / 60));
    return R;
  }
  /* Wie hart ist die Einheit? 0 locker · 1 mittel · 2 hart – nach der Zeit in den oberen Zonen */
  function haerte(E, S) {
    const z = S.zonen, oben = (z[5] || 0) + (z[6] || 0), schwelle = z[4] || 0;
    if (oben >= 240 || schwelle >= 480 || oben + schwelle >= 480) return 2;
    return (z[3] || 0) >= 480 || (z.r || 0) >= 480 || schwelle > 60 || oben > 185 ? 1 : 0;
  }

  /* ---------- Text ---------- */
  // nur für die Anzeige: „8 %“ und „1:50–1:55“ brechen nicht auseinander, ein Punkt beginnt keine Zeile
  const nb = (t) => String(t).replace(/(\d) (min|h|km|m|s|bpm|W|%|g)(?=[\s.,;:·–)/]|$)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2').replace(/ · /g, '\u00a0· ');
  const zeitTxt = (s) => { s = Math.round(s); return s >= 7200 || (s >= 5400 && s % 900 === 0) ? hmin(s) + ' h' : s % 60 === 0 ? s / 60 + ' min' : s < 100 ? s + ' s' : mmss(s) + ' min'; };
  const meterTxt = (m, sp) => (sp === 'schwimmen' || m < 5000 ? nf(m) + ' m' : nf(m / 1000, m % 1000 ? 1 : 0) + ' km');
  const dauerTxt = (min) => (min >= 60 ? hmin(min * 60) + ' h' : min + ' min');
  const streckeTxt = (m, sp) => (sp === 'schwimmen' ? nf(Math.round(m / 25) * 25) + ' m' : nf(m / 1000, m < 100000 ? 1 : 0) + ' km');
  const laenge = (B, sp) => (B.m ? meterTxt(B.m, sportVon(B, sp)) : zeitTxt(B.d || 0));
  const menge = (B, sp) => (B.s > 1 ? B.s + ' × (' : '') + (B.w > 1 ? B.w + ' × ' : '') + laenge(B, sp) + (B.s > 1 ? ')' : '');
  const vonBis = (v, b, f, einheit) => (b == null || f(b) === f(v) ? f(v) : f(v) + '–' + f(b)) + einheit;
  /* Zielbereich in deinen Zahlen → { kurz, lang } */
  function zielTxt(B, sport, W) {
    const sp = sportVon(B, sport), rund = (x) => String(Math.round(x)), P = B.a !== 'puls' ? pulsZ(B.z, sp, W) : null, puls = P && B.z !== 5 ? P[0] + '–' + P[1] + ' bpm' : P ? 'über ' + P[0] + ' bpm' : '';
    if (B.a === 'pace' && B.v) return { kurz: vonBis(Math.min(B.v, B.b || B.v), B.b == null ? null : Math.max(B.v, B.b), mmss, '/km'), lang: '' };
    if (B.a === 'p100' && B.v) return { kurz: vonBis(Math.min(B.v, B.b || B.v), B.b == null ? null : Math.max(B.v, B.b), mmss, '/100 m'), lang: '' };
    if (B.a === 'css' && B.v != null) { const x = B.b == null ? B.v : Math.min(B.v, B.b), y = B.b == null ? null : Math.max(B.v, B.b), n = (q) => (q === 0 ? 'CSS' : 'CSS ' + (q > 0 ? '+ ' : '− ') + Math.abs(q) + ' s'); return { kurz: vonBis(W.css + x, y == null ? null : W.css + y, mmss, '/100 m'), lang: n(x) + (y != null && y !== x ? ' bis ' + n(y) : '') }; }
    if (B.a === 'watt' && B.v) return { kurz: vonBis(B.v, B.b, rund, ' W'), lang: W.ftp ? vonBis((B.v / W.ftp) * 100, B.b == null ? null : (B.b / W.ftp) * 100, rund, ' % FTP') : '' };
    if (B.a === 'ftp' && B.v) return { kurz: W.ftp ? vonBis((B.v * W.ftp) / 100, B.b == null ? null : (B.b * W.ftp) / 100, rund, ' W') : vonBis(B.v, B.b, rund, ' % FTP'), lang: W.ftp ? vonBis(B.v, B.b, rund, ' % FTP') : '' };
    if (B.a === 'puls' && B.v) return { kurz: vonBis(B.v, B.b, rund, ' bpm'), lang: '' };
    if (B.a === 'rpe' && B.v) return { kurz: 'Anstrengung ' + vonBis(B.v, B.b, rund, '') + ' von 10', lang: '' };
    if (sp === 'laufen') { const p = B.z === 'r' ? vonBis(W.renn.laufen[0], W.renn.laufen[1], mmss, '/km') : (B.z <= 3 ? 'etwa ' : '') + mmss(paceZ(B.z, W)) + '/km'; return B.g ? { kurz: 'nach Gefühl', lang: puls } : B.z <= 3 && puls ? { kurz: puls, lang: p } : { kurz: p, lang: B.z === 4 ? puls : '' }; }
    if (sp === 'schwimmen') { const c = CSSZ[B.z]; return B.z === 6 ? { kurz: 'so schnell wie sauber möglich', lang: '' } : B.z === 1 ? { kurz: 'ruhig, nach Gefühl', lang: '' } : { kurz: B.z === 4 ? mmss(W.css) + '/100 m' : vonBis(W.css + c[0], W.css + c[1], mmss, '/100 m'), lang: B.z === 4 ? 'CSS' : '' }; }
    const f = B.z === 'r' ? W.renn.rad : FTPZ[B.z] || FTPZ[2];
    return W.ftp ? { kurz: B.z === 1 ? 'unter ' + Math.round((W.ftp * 56) / 100) + ' W' : vonBis((f[0] * W.ftp) / 100, (f[1] * W.ftp) / 100, rund, ' W'), lang: B.z === 1 ? 'unter 56 % FTP' : f[0] + '–' + f[1] + ' % FTP' } : { kurz: B.z === 1 ? 'unter 56 % FTP' : f[0] + '–' + f[1] + ' % FTP', lang: puls };
  }
  /* Version 71: dieselbe Vorgabe in Zahlen – gegen sie misst die Intervall-Analyse, was du wirklich gelaufen, gefahren oder geschwommen bist.
     w0: schon in s/km, Watt oder s/100 m · ftp: Prozent · hf: Schläge. Bergauf, nach Gefühl und im Sprint gibt es kein Ziel in Zahlen. */
  function zielZahlen(B, sport, W) {
    const sp = sportVon(B, sport), v = B.v == null ? null : +B.v, b = B.b == null ? v : +B.b, eng = (x, f) => (v === b ? { von: x * (1 - f), bis: x * (1 + f) } : null), z = (von, bis, art) => ({ art: art || 'w0', von: Math.min(von, bis), bis: Math.max(von, bis) });
    if (B.a === 'rpe' || B.g) return null; if (B.a === 'puls' && v) return z(v === b ? v - 3 : v, v === b ? v + 3 : b, 'hf');
    if ((B.a === 'pace' && sp === 'laufen') || (B.a === 'p100' && sp === 'schwimmen')) { const e = eng(v, 0.015); return e ? z(e.von, e.bis) : z(v, b); }
    if (B.a === 'css' && v != null) { const e = eng(W.css + v, 0.015); return e ? z(e.von, e.bis) : z(W.css + v, W.css + b); }
    if (B.a === 'watt' && v) { const e = eng(v, 0.025); return e ? z(e.von, e.bis, 'w') : z(v, b, 'w'); }
    if (B.a === 'ftp' && v) return v === b ? z(v - 3, v + 3, 'ftp') : z(v, b, 'ftp');
    if (sp === 'laufen') { if (B.z === 'r') return z(W.renn.laufen[0], W.renn.laufen[1]); if (B.z === 6 || B.z < 3) return null; if (B.z === 3) return z(W.vt2 * 1.02, W.vt1); const p = paceZ(B.z, W); return z(p * 0.975, p * 1.02); }
    if (sp === 'schwimmen') { const c = CSSZ[B.z]; return B.z === 6 || (B.z !== 'r' && B.z < 3) || !c ? null : z(W.css + c[0], W.css + c[1]); }
    const f = B.z === 'r' ? W.renn.rad : B.z === 6 || B.z < 3 ? null : FTPZ[B.z]; return f ? z(f[0], f[1], 'ftp') : null;
  }
  /* Eine Einheit als geplante Sätze: [{ n, s | m, ziel, p, art, text }] – nur, was über locker liegt; einzelne Blöcke ab fünf Minuten */
  function soll(E) {
    if (!E || !Array.isArray(E.b)) return []; const W = werte(), out = []; let uhr = 0, K = [];
    // Pyramide oder Leiter: drei und mehr verschieden lange Stücke hintereinander gehören zusammen, jedes mit seinem eigenen Ziel
    const mitte3 = (L) => L.slice().sort((x, y) => x - y)[L.length >> 1], kette = () => { const Q = K; K = []; if (Q.length >= 3 && new Set(Q.map((x) => x.m || x.s)).size > 1) { const Z = Q.map((x) => x.ziel), z0 = JSON.stringify(Z[0]), arten = Q.map((x) => x.art), art = arten.slice().sort((x, y) => arten.filter((v) => v === y).length - arten.filter((v) => v === x).length)[0]; out.push({ n: Q.length, s: mitte3(Q.map((x) => x.s)), m: Q.every((x) => x.m) ? mitte3(Q.map((x) => x.m)) : null, ziel: Z.every((z) => JSON.stringify(z) === z0) ? Z[0] : null, ziele: Z.every(Boolean) ? Z : null, p: null, art, berg: Q.some((x) => x.berg), frei: true, text: Q.length + ' Stücke, ' + Q.map((x) => x.text).join(' – '), fenster: Q.map((x) => x.fenster[0]) }); } else out.push(...Q.filter((x) => x.s >= 300)); };
    E.b.forEach((B) => {
      const nw = B.w || 1, ns = B.s || 1, ds = B.d || (B.m || 0) * jeMeter(B, E.sp, W), ou = B.pa === 'tempo' && nw > 1 && B.p > 0, runde = ou ? nw * (ds + B.p) : nw * ds + (nw - 1) * (B.p || 0), ab = uhr; uhr += ns * runde + (ns - 1) * (B.sp || 0) + (B.np || 0); // wann der Block im Plan beginnt
      const fenster = []; for (let q = 0; q < ns; q++) { const von = ab + q * (runde + (B.sp || 0)); if (ou) fenster.push([Math.round(von), Math.round(von + runde)]); else for (let j = 0; j < nw; j++) { const a = von + j * (ds + (B.p || 0)); fenster.push([Math.round(a), Math.round(a + ds)]); } }
      if (ou && B.a === 'ftp' && mitte(B)) { kette(); const m = (mitte(B) * ds + (B.pv || 85) * B.p) / (ds + B.p); out.push({ n: ns, s: Math.round(runde), m: null, ziel: { art: 'ftp', von: Math.round(m - 3), bis: Math.round(m + 3) }, p: B.sp || null, art: 'schwelle', berg: false, ou: true, text: (ns > 1 ? ns + ' × ' : '') + zeitTxt(runde) + ' Over-Under', fenster }); return; } // über und unter der Schwelle im Wechsel: ein Block mit dem Mittel beider Ziele
      if (B.l || B.k === 'ein' || B.k === 'aus' || !(B.z === 'r' || B.z >= 3)) { kette(); return; } const n = (B.w || 1) * (B.s || 1), s1 = B.d || (B.m || 0) * jeMeter(B, E.sp, W);
      const ss = B.a === 'ftp' && mitte(B) >= 84 && mitte(B) <= 95, X = { n, s: B.d || Math.round(s1), m: B.m || null, ziel: zielZahlen(B, E.sp, W), p: B.w > 1 && B.p ? B.p : null, art: ss ? 'sweetspot' : { 3: 'tempo', 4: 'schwelle', 5: 'vo2', 6: 'sprint', r: 'renn' }[B.z] || null, berg: !!B.g, text: menge(B, E.sp), fenster };
      if (n === 1 && B.k === 'haupt') { K.push(X); return; } kette(); if (n > 1 || s1 >= 300) out.push(X);
    }); kette();
    return out;
  }
  const pauseTxt = (B, sport) => { // „2 min traben“ · „20 s Pause“ · „2 min bei 92 % FTP“
    if (!B.p || (!(B.w > 1) && B.pa !== 'tempo')) return '';
    const t = zeitTxt(B.p); if (B.pa === 'tempo') return t + ' bei ' + (B.pv || 85) + ' % FTP';
    return sportVon(B, sport) === 'schwimmen' && B.pa !== 'locker' ? t + ' Pause' : t + ' ' + (PAUSE[B.pa] || PAUSE.steh)[1];
  };
  const uebungen = (B, sport) => (B.u || []).map((u) => uebungName(sportVon(B, sport), u)).filter(Boolean);
  const zusatzTxt = (B, sport) => [B.st && B.st !== 'kraul' ? STIL[B.st] : null, (B.hm || []).filter((h) => !uebungen(B, sport).some((u) => u.includes(HILFE[h]))).map((h) => HILFE[h]).join(' und ') || null, B.c ? vonBis(B.c, B.cb, String, sportVon(B, sport) === 'rad' ? ' U/min' : ' Schritte/min') : null, B.g ? B.g + ' % Steigung' : null, B.h ? 'Puls höchstens ' + B.h : null].filter(Boolean);
  /* Ein Block als Zeile im Plan: „6 × 1.000 m hart (4:10/km), dazwischen 2 min traben“ */
  function zeile(B, sport, W) {
    const sp = sportVon(B, sport), U = uebungen(B, sport), Zi = zielTxt(B, sport, W), zus = zusatzTxt(B, sport), n = B.w > 1 || B.s > 1;
    const L = (B.s > 1 ? B.s + ' Serien: ' : '') + (B.w > 1 ? B.w + ' × ' : '') + laenge(B, sport);
    const wort = B.a === 'rpe' && B.v >= 9 ? (B.v >= 10 ? 'voll' : 'fast voll') : B.a === 'ftp' && B.v >= 86 && B.v <= 95 && (B.b || B.v) <= 95 ? 'im Sweet Spot' : B.a === 'ftp' && B.v > 100 && B.v <= 110 && B.z === 4 ? 'knapp über der Schwelle' : ZWORT[B.z] || 'locker';
    let t;
    if ((B.k === 'ein' || B.k === 'aus') && !n) t = L + ' ' + ROLLE[sp][B.k].toLowerCase();
    else t = L + ' ' + (U.length && B.k !== 'haupt' ? U.join(', ') : [wort].concat(U).join(' · '));
    if (B.l) t = 'Danach laufen: ' + t;
    if (zus.length) t += ' · ' + zus.join(' · ');
    if (B.k === 'haupt' || B.a || (n && B.z !== 1 && !U.length)) t += ' (' + Zi.kurz + ')';
    const p = pauseTxt(B, sport); if (p) t += B.pa === 'tempo' ? ', dazu jeweils ' + p : sp === 'schwimmen' && B.pa !== 'locker' ? ', ' + p : ', dazwischen ' + p;
    if (B.s > 1 && B.sp) t += ' – Serienpause ' + zeitTxt(B.sp);
    if (B.np) t += ', danach ' + zeitTxt(B.np) + ' Pause';
    if (B.x) t += ' – ' + B.x;
    return t;
  }

  /* =====================================================================
     Katalog
     Je Trainingsart: id, n Name, g Gruppe, z Trainingsziel, i Intensität (0 locker · 1 mittel · 2 hart), pt der passende Typ im
     Trainingsplan (für Belastung, Auswertung und Hinweise), k ein Satz, w wozu, q Quelle, wi Begriff im Wissen, t Tipp,
     f Vorlagen [Kennung, Name, Blöcke, Satz dazu]. Steht in einem Block eine Liste mit vier Werten, gehört je einer zu
     Anfänger, Fortgeschritten, Ambitioniert und Wettkampf; ab/bis: der Block kommt erst ab oder nur bis zu dieser Stufe.
     dm sind Minuten. Die Umfänge folgen den genannten Quellen und bleiben in den unteren Stufen deutlich darunter.
     ===================================================================== */
  const GRUPPE = {
    laufen: [['basis', 'Locker und lang'], ['zonen', 'Nach Zonen'], ['tempo', 'Schwelle und Tempo'], ['vo2', 'Intervalle und VO2max'], ['technik', 'Berg und Technik'], ['rennen', 'Rennen und Test']],
    rad: [['basis', 'Locker und lang'], ['zonen', 'Nach Zonen'], ['tempo', 'Schwelle und Tempo'], ['vo2', 'VO2max und Sprint'], ['technik', 'Kraft, Kadenz und Position'], ['rennen', 'Rennen und Test']],
    schwimmen: [['basis', 'Locker und Grundlage'], ['zonen', 'Nach Zonen'], ['tempo', 'CSS und Schwelle'], ['vo2', 'VO2max und Sprint'], ['technik', 'Technik'], ['rennen', 'Rennen, Freiwasser und Test']],
  };
  const ein = (dm, o) => Object.assign({ k: 'ein', dm, z: 2 }, o), aus = (dm, o) => Object.assign({ k: 'aus', dm, z: 1 }, o);
  const hp = (o) => Object.assign({ k: 'haupt' }, o), lo = (o) => Object.assign({ k: 'locker', z: 2 }, o), te = (o) => Object.assign({ k: 'technik', z: 2 }, o);
  const Q = { seiler: 'Seiler, IJSPP 2010', olt: 'Olympiatoppen, Intensity Scale 2024', dan: 'Daniels, Daniels’ Running Formula 2014', cog: 'Allen & Coggan, Training and Racing with a Power Meter 2019', css: 'Wakayoshi et al., Eur J Appl Physiol 1992', dek: 'Dekerle et al., J Sci Med Sport 2010', mag: 'Maglischo, Swimming Fastest 2003', tou: 'Toussaint & Beek, Sports Med 1992', hel: 'Helgerud et al., Med Sci Sports Exerc 2007', buc: 'Buchheit & Laursen, Sports Med 2013', ron: 'Rønnestad et al., Scand J Med Sci Sports 2020', se13: 'Seiler et al., Scand J Med Sci Sports 2013', bar: 'Barnes et al., IJSPP 2013', oek: 'Moore, Sports Med 2016 · Barnes & Kilding, Sports Med 2015', pat: 'Paton & Hopkins, J Strength Cond Res 2005', kad: 'Hansen & Rønnestad, Sports Med 2017', kop: 'Millet & Vleck, Br J Sports Med 2000', reg: 'Van Hooren & Peake, Sports Med 2018', jeu: 'Jeukendrup, Sports Med 2014' };
  const q = (...k) => k.map((x) => Q[x]).join(' · ');
  const KATALOG = {
    laufen: [
      { id: 'regeneration', n: 'Regenerationslauf', g: 'basis', z: 'regeneration', i: 0, pt: 'regeneration', k: 'Kurz, flach und ganz ruhig', q: q('reg'), wi: 'aktive_erholung',
        w: 'Bewegung am Tag nach einer harten oder langen Einheit, ohne neuen Reiz. Belegt ist kaum, dass du dadurch schneller erholt bist – ein freier Tag ist genauso richtig.',
        f: [['kurz', 'Am Stück', [hp({ dm: [20, 25, 30, 35], z: 1 })]], ['gehen', 'Mit Gehpausen', [hp({ w: [4, 5, 5, 6], dm: [4, 4, 5, 5], z: 1, p: 60, pa: 'geh' })], 'Weniger Stöße für Schienbeine und Sehnen']] },
      { id: 'locker', n: 'Lockerer Dauerlauf', g: 'basis', z: 'grundlage', i: 0, pt: 'locker', k: 'Gleichmäßig, in ganzen Sätzen reden geht', q: q('seiler'), wi: 'zone2',
        w: 'Baut die Ausdauer deiner Muskeln auf, ohne dich zu ermüden. Bei Ausdauersportlern der Spitze sind etwa 80 % der Einheiten so locker.',
        f: [['dauer', 'Gleichmäßig', [hp({ dm: [30, 45, 60, 75], z: 2 })]],
          ['steigerungen', 'Mit Steigerungen', [hp({ dm: [22, 32, 42, 55], z: 2 }), te({ w: [4, 5, 6, 8], d: 20, z: 6, p: 60, pa: 'geh', u: ['steigerung'] }), aus([3, 5, 5, 5])], 'Kurze Steigerungen halten die Beine schnell, ohne müde zu machen']] },
      { id: 'long', n: 'Long Run', g: 'basis', z: 'grundlage', i: 0, pt: 'lang', k: 'Der längste Lauf der Woche', q: q('dan', 'jeu'), wi: 'lange_einheit',
        w: 'Gewöhnt Muskeln, Sehnen und Stoffwechsel an lange Dauer. Daniels begrenzt ihn auf ein Viertel der Wochenkilometer und 150 Minuten – danach steigt vor allem die Belastung, kaum noch der Nutzen.',
        f: [['ruhig', 'Gleichmäßig locker', [hp({ dm: [60, 90, 120, 150], z: 2 })]],
          ['ende', 'Mit zügigem Ende', [hp({ dm: [50, 70, 90, 110], z: 2 }), hp({ dm: [10, 15, 20, 30], z: 3 }), aus(5)], 'Auf müden Beinen noch einmal schneller werden'],
          ['renn', 'Mit Renntempo', [lo({ dm: [30, 35, 45, 50] }), hp({ w: [2, 2, 3, 3], dm: [8, 15, 15, 20], z: 'r', p: 300, pa: 'trab' }), lo({ dm: [10, 15, 15, 15] })], 'Für die Wochen vor dem Rennen']] },
      { id: 'laufgehen', n: 'Laufen und Gehen', g: 'basis', z: 'grundlage', i: 0, pt: 'laufgehen', k: 'Einstieg oder Rückkehr nach einer Pause', q: 'Nielsen et al., J Orthop Sports Phys Ther 2014', wi: 'wiedereinstieg_laufen',
        w: 'Gehpausen schonen Sehnen und Knochen, die sich langsamer anpassen als Herz und Lunge. Von Woche zu Woche werden die Laufabschnitte länger.',
        f: [['wechsel', 'Im Wechsel', [ein(5, { z: 1, x: 'zügig gehen' }), hp({ w: [8, 6, 5, 4], dm: [2, 4, 6, 9], z: 2, p: [90, 60, 60, 60], pa: 'geh' }), aus(5, { x: 'gehen' })]]] },
      { id: 'zone1', n: 'Zone-1-Lauf', g: 'zonen', z: 'regeneration', i: 0, pt: 'regeneration', k: 'Sehr leicht, 55 bis 72 % der maximalen Herzfrequenz', q: q('olt'), wi: 'zonen',
        w: 'So ruhig, dass du kaum tiefer atmest. Sinnvoll, um Minuten auf den Beinen zu sammeln, wenn der Körper noch müde ist.',
        f: [['puls', 'Nach Puls', [hp({ dm: [25, 35, 45, 60], z: 1 })]]] },
      { id: 'zone2', n: 'Zone-2-Lauf', g: 'zonen', z: 'grundlage', i: 0, pt: 'locker', k: 'Grundlage mit Blick auf den Puls', q: q('seiler', 'olt'), wi: 'zone2',
        w: 'Der größte Teil deiner Laufkilometer. Steigt der Puls bei gleichem Tempo im Lauf der Einheit deutlich an, fehlt noch Grundlage – oder es war zu schnell.',
        f: [['puls', 'Am Stück', [hp({ dm: [35, 50, 70, 90], z: 2 })]],
          ['drift', 'Drei Blöcke mit Pulsvergleich', [hp({ w: 3, dm: [12, 16, 22, 28], z: 2, p: 120, pa: 'geh', x: 'Puls am Ende jedes Blocks vergleichen' })], 'Zeigt, wie stabil deine Grundlage ist']] },
      { id: 'zone3', n: 'Zone-3-Lauf', g: 'zonen', z: 'schwelle', i: 1, pt: 'progressiv', k: 'Zügig, aber noch kontrolliert', q: q('olt'), wi: 'zone3',
        w: 'Zwischen locker und Schwelle: Du sammelst viel zügige Zeit bei überschaubarer Ermüdung. Sparsam einsetzen – zu viel davon macht müde, ohne den Reiz harter Einheiten zu setzen.',
        f: [['bloecke', 'In Blöcken', [ein([10, 10, 15, 15]), hp({ w: [2, 2, 3, 3], dm: [8, 12, 12, 15], z: 3, p: [120, 120, 120, 180], pa: 'trab' }), aus([5, 10, 10, 10])]],
          ['stueck', 'Am Stück', [ein([10, 10, 15, 15]), hp({ dm: [15, 20, 30, 40], z: 3 }), aus([5, 10, 10, 10])]]] },
      { id: 'zone4', n: 'Zone-4-Lauf', g: 'zonen', z: 'schwelle', i: 2, pt: 'schwelle', k: 'Blöcke an der Schwelle, nach Puls', q: q('olt'), wi: 'schwellentraining',
        w: 'Blöcke von 3 bis 10 Minuten mit etwa halb so langer Pause. Der Puls braucht ein, zwei Minuten, bis er oben ist – nicht am Anfang überziehen.',
        f: [['bloecke', 'Kurze Blöcke', [ein([12, 12, 15, 15]), hp({ w: [3, 4, 4, 5], dm: [4, 5, 6, 6], z: 4, p: [120, 150, 180, 180], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'zone5', n: 'Zone-5-Lauf', g: 'zonen', z: 'vo2max', i: 2, pt: 'vo2', k: 'Über 92 % der maximalen Herzfrequenz', q: q('olt', 'buc'), wi: 'vo2max',
        w: 'Entscheidend sind die Minuten nahe deiner maximalen Sauerstoffaufnahme. Lieber eine Wiederholung weniger als am Ende langsamer werden.',
        f: [['bloecke', 'Zwei bis vier Minuten', [ein([12, 15, 15, 15]), hp({ w: [4, 4, 5, 5], dm: [2, 3, 3, 4], z: 5, p: [120, 150, 150, 180], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'progressiv', n: 'Progressiver Dauerlauf', g: 'tempo', z: 'schwelle', i: 1, pt: 'progressiv', k: 'Locker beginnen, zügig enden', q: 'Esteve-Lanao et al., J Strength Cond Res 2007 · ' + Q.seiler, wi: 'progressionslauf',
        w: 'Du lernst, auf müden Beinen schneller zu werden – und dein Tempo von Anfang an einzuteilen.',
        f: [['drei', 'In drei Stufen', [lo({ dm: [15, 20, 25, 30] }), hp({ dm: [10, 15, 20, 25], z: 3 }), hp({ dm: [5, 8, 10, 15], z: 4 }), aus(5)]],
          ['haelfte', 'Zweite Hälfte schneller', [lo({ dm: [18, 25, 30, 35] }), hp({ dm: [18, 25, 30, 35], z: 3 })]]] },
      { id: 'tempo', n: 'Tempodauerlauf', g: 'tempo', z: 'schwelle', i: 2, pt: 'schwelle', k: 'Am Stück im Schwellentempo', q: q('dan'), wi: 'schwellentraining',
        w: 'Hebt das Tempo, das du etwa eine Stunde halten könntest. Rund 20 Minuten am Stück genügen – wer mehr will, teilt in Cruise Intervals auf.',
        f: [['klassisch', '20 Minuten an der Schwelle', [ein([12, 15, 15, 15]), hp({ dm: [10, 15, 20, 20], z: 4 }), aus([8, 10, 10, 10])]],
          ['lang', 'Länger, etwas ruhiger', [ein([10, 12, 15, 15]), hp({ dm: [20, 25, 35, 45], z: 3, x: 'oberes Ende der Zone' }), aus([5, 8, 10, 10])]]] },
      { id: 'cruise', n: 'Cruise Intervals', g: 'tempo', z: 'schwelle', i: 2, pt: 'cruise', k: 'Schwellentempo mit sehr kurzen Pausen', q: q('dan', 'seiler'), wi: 'cruise_intervalle',
        w: 'Etwa eine Minute Pause auf fünf Minuten Laufen: So kommst du auf mehr Zeit im Schwellentempo als am Stück. Höchstens 30 Minuten oder 10 % deiner Wochenkilometer.',
        f: [['km', '1.000 Meter', [ein([12, 15, 15, 15]), hp({ w: [3, 4, 5, 6], m: 1000, z: 4, p: 60, pa: 'trab' }), aus([8, 10, 10, 10])]],
          ['meile', '1.600 Meter', [ein([12, 15, 15, 15]), hp({ w: [2, 3, 4, 4], m: 1600, z: 4, p: 60, pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'schwelle', n: 'Schwellenintervalle', g: 'tempo', z: 'schwelle', i: 2, pt: 'schwelle', k: 'Längere Blöcke im Schwellentempo', q: q('dan', 'seiler'), wi: 'schwellentraining',
        w: 'Lange Blöcke mit kurzer Trabpause. Das Tempo bleibt vom ersten bis zum letzten Block gleich – wird der letzte langsamer, war der erste zu schnell.',
        f: [['drei', 'Drei Blöcke', [ein([12, 15, 15, 15]), hp({ w: 3, dm: [5, 8, 10, 10], z: 4, p: [90, 120, 120, 120], pa: 'trab' }), aus([8, 10, 10, 10])]],
          ['zwei', 'Zwei lange Blöcke', [ein([12, 15, 15, 15]), hp({ w: 2, dm: [8, 10, 12, 15], z: 4, p: [120, 120, 150, 180], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'wechsel', n: 'Wechseltempo', g: 'tempo', z: 'wettkampf', i: 2, pt: 'tempowechsel', k: 'Renntempo und locker im Wechsel, ohne Pause', q: q('seiler') + ' · Laursen & Jenkins, Sports Med 2002', wi: 'tempowechsel',
        w: 'Der Körper lernt, sich im Laufen zu erholen. Das Renntempo fühlt sich danach leichter an.',
        f: [['wechsel', 'Drei Minuten, zwei Minuten', [ein([12, 12, 15, 15]), hp({ w: [5, 6, 8, 9], dm: 3, z: 'r', p: 120, pa: 'trab' }), aus([6, 8, 10, 10])]]] },
      { id: 'vo2', n: 'VO2max-Intervalle', g: 'vo2', z: 'vo2max', i: 2, pt: 'vo2', k: 'Drei bis vier Minuten hart', q: q('hel', 'dan'), wi: 'vo2max',
        w: 'Vergrößert den Motor: die maximale Sauerstoffaufnahme. In der Studie von Helgerud stieg sie mit 4 × 4 Minuten stärker als mit lockeren Läufen gleicher Gesamtarbeit.',
        t: 'Höchstens 8 % deiner Wochenkilometer in diesem Tempo, nie mehr als 10 km (Daniels).',
        f: [['vier', '4 × 4 Minuten', [ein([12, 12, 15, 15]), hp({ w: [3, 4, 4, 5], dm: 4, z: 5, p: 180, pa: 'trab' }), aus([8, 10, 10, 10])]],
          ['drei', '3-Minuten-Intervalle', [ein([12, 12, 15, 15]), hp({ w: [3, 4, 5, 6], dm: 3, z: 5, p: [180, 150, 150, 120], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'm400', n: '400-Meter-Intervalle', g: 'vo2', z: 'tempo', i: 2, pt: 'vo2', k: 'Eine Runde schnell, kurze Trabpause', q: q('dan'), wi: 'intervalle',
        w: 'Kurze Strecken, sauberer Schritt: Du sammelst schnelle Minuten, bevor die Beine schwer werden.',
        f: [['i', 'Kurze Pause', [ein([12, 15, 15, 15]), hp({ w: [6, 8, 10, 12], m: 400, z: 5, p: [90, 90, 75, 75], pa: 'trab' }), aus([8, 10, 10, 10])]],
          ['r', 'Schneller, lange Pause', [ein([15, 15, 15, 20]), hp({ w: [4, 5, 6, 8], m: 400, z: 6, p: 180, pa: 'trab' }), aus([8, 10, 10, 10])], 'Für Schnelligkeit und Laufökonomie: Pause zwei- bis dreimal so lang wie der Lauf']] },
      { id: 'm800', n: '800-Meter-Intervalle', g: 'vo2', z: 'vo2max', i: 2, pt: 'vo2', k: 'Zwei Runden hart, gleich lang traben', q: q('dan'), wi: 'intervalle',
        w: 'Lang genug, damit Atmung und Puls nach oben kommen, kurz genug für ein gleichmäßiges Tempo.',
        f: [['klassisch', 'Klassisch', [ein([12, 15, 15, 15]), hp({ w: [3, 4, 5, 6], m: 800, z: 5, p: [180, 180, 165, 150], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'm1000', n: '1.000-Meter-Intervalle', g: 'vo2', z: 'vo2max', i: 2, pt: 'vo2', k: 'Der Klassiker für 5 und 10 km', q: q('dan'), wi: 'intervalle',
        w: 'Drei bis fünf Minuten hart: genau der Bereich, in dem die Sauerstoffaufnahme an ihr Maximum kommt.',
        t: 'Höchstens 8 % deiner Wochenkilometer in diesem Tempo, nie mehr als 10 km (Daniels).',
        f: [['klassisch', 'Klassisch', [ein([12, 15, 15, 15]), hp({ w: [3, 4, 5, 6], m: 1000, z: 5, p: [180, 180, 150, 120], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'm2000', n: '2.000-Meter-Intervalle', g: 'vo2', z: 'schwelle', i: 2, pt: 'cruise', k: 'Lange Wiederholungen im Schwellentempo', q: q('dan'), wi: 'cruise_intervalle',
        w: 'Verbindet Tempo und Ausdauer – gut für 10 km bis Halbmarathon und für den Lauf im Triathlon.',
        f: [['klassisch', 'Klassisch', [ein([12, 15, 15, 15]), hp({ w: [2, 2, 3, 4], m: 2000, z: 4, p: 120, pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'fahrtspiel', n: 'Fahrtspiel', g: 'vo2', z: 'tempo', i: 1, pt: 'fahrtspiel', k: 'Tempo wechseln nach Lust und Gelände', q: '', wi: 'intervalle',
        w: 'Schnelleres Laufen ohne Druck durch Uhr oder Bahn. Die Methode kommt aus Schweden; Fartlek heißt Geschwindigkeitsspiel.',
        f: [['minuten', 'Eine Minute zügig, zwei locker', [ein(10), hp({ w: [6, 8, 10, 12], dm: 1, z: 4, p: 120, pa: 'trab' }), aus([5, 8, 10, 10])]],
          ['treppe', '1–2–3–2–1 Minuten', [ein([10, 12, 15, 15]), hp({ dm: 1, z: 4, np: 60, pa: 'trab' }), hp({ dm: 2, z: 4, np: 120, pa: 'trab' }), hp({ dm: 3, z: 4, np: 120, pa: 'trab' }), hp({ dm: 3, z: 4, np: 120, pa: 'trab', ab: 2 }), hp({ dm: 2, z: 4, np: 120, pa: 'trab' }), hp({ dm: 1, z: 5 }), aus([8, 10, 10, 10])]],
          ['gelaende', 'Nach Gelände', [ein(10), hp({ dm: [15, 20, 30, 40], z: 3, x: 'bergauf kräftig, bergab locker, auf der Ebene nach Gefühl' }), aus(8)]]] },
      { id: 'berg', n: 'Bergintervalle', g: 'technik', z: 'kraft', i: 2, pt: 'huegel', k: 'Bergauf hart, bergab ruhig', q: q('bar') + ' · Barnes & Kilding, Sports Med 2015', wi: 'huegellauf',
        w: 'Bergauf arbeitest du hart bei kleiner Aufprallkraft. Nach sechs Wochen Bergintervallen liefen Läufer in einer Studie 5 km etwa 2 % schneller – unabhängig davon, ob die Anstiege kurz oder lang waren.',
        t: 'Bergab locker bleiben: Die Stöße beim schnellen Bergablaufen belasten Schienbeine und Oberschenkel am meisten.',
        f: [['kurz', 'Kurze Anstiege', [ein([12, 15, 15, 15]), hp({ w: [6, 8, 10, 12], d: 45, z: 5, g: 6, p: [105, 105, 100, 90], pa: 'trab', x: 'bergab zurück' }), aus([8, 10, 10, 10])]],
          ['lang', 'Lange Anstiege', [ein([12, 15, 15, 15]), hp({ w: [3, 4, 5, 5], dm: [2, 2, 3, 4], z: 4, g: 5, p: [150, 150, 180, 210], pa: 'trab', x: 'bergab zurück' }), aus([8, 10, 10, 10])]],
          ['sprint', 'Bergsprints', [hp({ dm: [20, 30, 35, 40], z: 2 }), hp({ w: [4, 6, 8, 10], d: 10, z: 6, g: 8, p: 120, pa: 'geh', x: 'zurückgehen, voll erholen' }), aus(5)], 'Zehn Sekunden steil, fast ohne Ermüdung']] },
      { id: 'abc', n: 'Lauf-ABC und Technik', g: 'technik', z: 'technik', i: 0, pt: 'lauf_abc', k: 'Übungen für Fußaufsatz, Frequenz und Abdruck', q: q('oek'), wi: 'lauftechnik',
        w: 'Kurze, saubere Übungen vor müden Beinen. Lieber weniger Bahnen und dafür genau.',
        f: [['klassisch', 'Fünf Übungen', [ein([12, 15, 15, 20]), te({ w: 2, m: [20, 30, 30, 40], z: 3, p: 30, pa: 'geh', u: ['fussgelenk'] }), te({ w: 2, m: [20, 30, 30, 40], z: 3, p: 30, pa: 'geh', u: ['skipping'] }), te({ w: 2, m: [20, 30, 30, 40], z: 3, p: 30, pa: 'geh', u: ['anfersen'] }), te({ w: 2, m: [20, 20, 30, 30], z: 4, p: 45, pa: 'geh', u: ['kniehebe'] }), te({ w: 2, m: [20, 30, 30, 40], z: 3, p: 30, pa: 'geh', u: ['hopser'] }), te({ w: [3, 4, 5, 6], m: 80, z: 6, p: 60, pa: 'geh', u: ['steigerung'] }), aus([10, 15, 20, 25], { z: 2 })]],
          ['kurz', 'Kurz vor einer harten Einheit', [ein(12), te({ w: 2, m: 30, z: 3, p: 30, pa: 'geh', u: ['skipping'] }), te({ w: 2, m: 30, z: 3, p: 30, pa: 'geh', u: ['anfersen'] }), te({ w: 2, m: 30, z: 3, p: 30, pa: 'geh', u: ['hopser'] }), te({ w: [2, 3, 3, 4], m: 80, z: 6, p: 60, pa: 'geh', u: ['steigerung'] })], 'Danach beginnt deine Haupteinheit']] },
      { id: 'wettkampf', n: 'Wettkampfsimulation', g: 'rennen', z: 'wettkampf', i: 2, pt: 'renntempo', k: 'Üben, was am Renntag zählt', q: q('dan'), wi: 'pacing',
        w: 'Blöcke im Tempo deines nächsten Rennens. Du lernst, wie es sich anfühlt – auch, wie langsam die ersten Kilometer sein müssen.',
        t: 'Mit Rennschuhen, Rennkleidung und dem Gel, das du im Rennen nimmst.',
        f: [['bloecke', 'Blöcke nach Zeit', [ein([12, 15, 15, 15]), hp({ w: [2, 2, 3, 3], dm: [8, 15, 15, 20], z: 'r', p: [120, 180, 180, 240], pa: 'trab' }), aus([8, 10, 10, 10])]],
          ['strecke', 'Blöcke nach Strecke', [ein([12, 15, 15, 15]), hp({ w: [2, 3, 3, 4], m: [1000, 1600, 3000, 3000], z: 'r', p: [120, 120, 180, 180], pa: 'trab' }), aus([8, 10, 10, 10])]]] },
      { id: 'koppellauf', n: 'Koppellauf', g: 'rennen', z: 'wettkampf', i: 1, pt: 'koppel', k: 'Direkt nach dem Rad loslaufen', q: q('kop'), wi: 'koppeltraining',
        w: 'Gewöhnt die Beine an den Wechsel vom Treten zum Laufen. Die ersten Minuten fühlen sich immer seltsam an – das ist normal.',
        f: [['kurz', 'Kurz im Renntempo', [hp({ dm: [8, 10, 15, 20], z: 'r', x: 'kurze, schnelle Schritte' }), lo({ dm: [5, 5, 10, 10] })]]] },
      { id: 'opener', n: 'Kurz vor dem Rennen', g: 'rennen', z: 'wettkampf', i: 0, pt: 'opener', k: 'Weckt die Beine ein, zwei Tage vorher', q: 'Bosquet et al., Med Sci Sports Exerc 2007', wi: 'tapering',
        w: 'Wenig Umfang, ein paar schnelle Schritte. Fit wirst du jetzt nicht mehr – nur wach.',
        f: [['kurz', 'Mit kurzen Antritten', [hp({ dm: [15, 18, 20, 22], z: 2 }), te({ w: 4, d: 15, z: 6, p: 75, pa: 'geh', u: ['steigerung'] }), aus(3)]]] },
      { id: 'test', n: '5-km-Test', g: 'rennen', z: 'wettkampf', i: 2, pt: 'test', k: 'Zeigt, was du gewonnen hast', q: q('dan'), wi: 'leistungstest',
        w: 'Flache Strecke, gleichmäßiges Tempo, volle Anstrengung. Mit dem Ergebnis passt du deine Schwellen im Profil an.',
        f: [['fuenf', '5 km', [ein(15, { x: 'mit drei Steigerungen' }), hp({ m: 5000, z: 5, a: 'rpe', v: 9, x: 'ersten Kilometer bewusst bremsen' }), aus(10)]]] },
    ],
    rad: [
      { id: 'regeneration', n: 'Regenerationsfahrt', g: 'basis', z: 'regeneration', i: 0, pt: 'regeneration', k: 'Kleiner Gang, flach, ohne Antritte', q: q('reg'), wi: 'aktive_erholung',
        w: 'Bewegung ohne neue Ermüdung nach einem harten Tag. Wenn du dich danach nicht besser fühlst als vorher, war es zu viel.',
        f: [['rollen', 'Locker rollen', [hp({ dm: [30, 40, 45, 60], z: 1, c: 85, cb: 95 })]]] },
      { id: 'grundlage', n: 'Grundlagenausdauer', g: 'basis', z: 'grundlage', i: 0, pt: 'locker', k: 'Ruhig beginnen, oben in der Zone enden', q: q('seiler'), wi: 'zone2',
        w: 'Der größte Teil deiner Radstunden. Wer ruhig beginnt und die zweite Hälfte etwas kräftiger fährt, hält Technik und Trinkrhythmus auch müde.',
        f: [['steigend', 'Zwei Hälften', [hp({ dm: [30, 45, 60, 75], z: 2, a: 'ftp', v: 56, b: 65 }), hp({ dm: [30, 45, 60, 75], z: 2, a: 'ftp', v: 66, b: 75 })]],
          ['tempo', 'Mit Tempo-Anteil', [lo({ dm: [25, 35, 45, 55] }), hp({ w: [2, 3, 3, 4], dm: [6, 8, 10, 12], z: 3, p: [240, 300, 300, 300], pa: 'roll' }), lo({ dm: [15, 20, 30, 35] })]]] },
      { id: 'long', n: 'Long Ride', g: 'basis', z: 'grundlage', i: 0, pt: 'lang', k: 'Die lange Ausfahrt mit Verpflegung', q: q('jeu', 'seiler'), wi: 'lange_einheit',
        w: 'Ausdauer, Sitzposition und Magen trainieren zusammen. Hier übst du die Verpflegung, die du im Rennen brauchst.',
        f: [['ruhig', 'Gleichmäßig', [hp({ dm: [120, 180, 240, 300], z: 2, u: ['verpflegen'] })]],
          ['renn', 'Mit Renntempo-Blöcken', [lo({ dm: [40, 50, 60, 75] }), hp({ w: [2, 2, 3, 3], dm: [15, 25, 30, 45], z: 'r', p: [480, 600, 600, 600], pa: 'roll', u: ['verpflegen'] }), lo({ dm: [25, 30, 40, 45] })], 'In der Rennposition, mit der Verpflegung vom Renntag'],
          ['huegel', 'Hügelig', [lo({ dm: [30, 40, 45, 60] }), hp({ w: [3, 4, 5, 6], dm: [5, 6, 8, 8], z: 3, g: 5, p: [600, 600, 720, 900], pa: 'roll', x: 'bergauf ruhig bleiben' }), lo({ dm: [25, 40, 60, 70] })]]] },
      { id: 'zone1', n: 'Zone-1-Ausfahrt', g: 'zonen', z: 'regeneration', i: 0, pt: 'regeneration', k: 'Unter 56 % der FTP', q: q('cog'), wi: 'zonen',
        w: 'So wenig Druck, dass die Kette gerade gespannt bleibt. Zeit im Sattel ohne Trainingsreiz – etwa nach einem langen Rennen.',
        f: [['ruhig', 'Ganz ruhig', [hp({ dm: [40, 55, 70, 90], z: 1 })]]] },
      { id: 'zone2', n: 'Zone-2-Ausfahrt', g: 'zonen', z: 'grundlage', i: 0, pt: 'locker', k: '56 bis 75 % der FTP', q: q('cog', 'seiler'), wi: 'zone2',
        w: 'Gleichmäßig, auch an Anstiegen und nach Kreuzungen. Kurze Spitzen über die Zone hinaus machen die Fahrt anstrengender, als der Schnitt zeigt.',
        f: [['gleich', 'Am Stück', [hp({ dm: [60, 90, 120, 150], z: 2, c: 85, cb: 95 })]]] },
      { id: 'zone3', n: 'Zone-3-Training', g: 'zonen', z: 'schwelle', i: 1, pt: 'tempo', k: '76 bis 90 % der FTP', q: q('cog', 'olt'), wi: 'zone3',
        w: 'Zügig, aber nicht hart. Hebt die Dauerleistung und ist am nächsten Tag kaum zu spüren.',
        f: [['bloecke', 'In Blöcken', [ein([12, 15, 15, 20]), hp({ w: [2, 2, 3, 3], dm: [10, 15, 15, 20], z: 3, p: [240, 300, 300, 300], pa: 'roll' }), aus([8, 10, 10, 15])]]] },
      { id: 'zone4', n: 'Zone-4-Training', g: 'zonen', z: 'schwelle', i: 2, pt: 'schwelle', k: '91 bis 105 % der FTP', q: q('cog', 'olt'), wi: 'ftp',
        w: 'Blöcke von 5 bis 8 Minuten mit etwa halb so langer Pause – mehr Zeit an der Schwelle, als am Stück möglich wäre.',
        f: [['bloecke', 'Kurze Blöcke', [ein([12, 15, 20, 20]), hp({ w: [3, 4, 5, 5], dm: [5, 6, 6, 8], z: 4, p: [180, 180, 180, 240], pa: 'roll' }), aus([10, 10, 10, 15])]]] },
      { id: 'zone5', n: 'Zone-5-Training', g: 'zonen', z: 'vo2max', i: 2, pt: 'vo2', k: '106 bis 120 % der FTP', q: q('cog', 'buc'), wi: 'vo2max',
        w: 'Kurz und hart. Die letzten Wiederholungen zählen am meisten – dafür müssen die ersten kontrolliert sein.',
        f: [['bloecke', 'Zwei bis vier Minuten', [ein([12, 15, 20, 20]), hp({ w: [4, 5, 5, 6], dm: [2, 3, 3, 4], z: 5, p: [120, 180, 180, 240], pa: 'roll' }), aus([10, 10, 10, 15])]]] },
      { id: 'sweetspot', n: 'Sweet Spot', g: 'tempo', z: 'schwelle', i: 2, pt: 'sweetspot', k: '88 bis 94 % der FTP', q: q('cog'), wi: 'sweetspot',
        w: 'Knapp unter der Schwelle: viel Wirkung je Stunde bei weniger Ermüdung als an der Schwelle. Gut, wenn die Zeit knapp ist.',
        f: [['drei', 'Drei Blöcke', [ein([15, 20, 20, 20]), hp({ w: 3, dm: [8, 12, 15, 20], z: 4, a: 'ftp', v: 88, b: 94, p: [240, 300, 300, 300], pa: 'roll' }), aus([10, 10, 15, 15])]],
          ['zwei', 'Zwei lange Blöcke', [ein([15, 20, 20, 20]), hp({ w: 2, dm: [12, 18, 25, 30], z: 4, a: 'ftp', v: 88, b: 94, p: [300, 300, 420, 480], pa: 'roll' }), aus([10, 10, 15, 15])]]] },
      { id: 'schwelle', n: 'Schwellentraining', g: 'tempo', z: 'schwelle', i: 2, pt: 'schwelle', k: 'Blöcke bei 95 bis 105 % der FTP', q: q('cog', 'se13'), wi: 'ftp',
        w: 'Hebt die Leistung, die du etwa eine Stunde halten kannst. 4 × 8 Minuten waren in einer Studie mit Freizeitradsportlern wirksamer als 4 × 4 oder 4 × 16 Minuten.',
        f: [['acht', '4 × 8 Minuten', [ein([15, 20, 20, 20]), hp({ w: [3, 3, 4, 4], dm: [5, 8, 8, 8], z: 4, a: 'ftp', v: 100, b: 105, p: [150, 180, 180, 120], pa: 'roll' }), aus([10, 10, 15, 15])]],
          ['zwanzig', '2 × 20 Minuten', [ein([15, 20, 20, 20]), hp({ w: 2, dm: [10, 12, 16, 20], z: 4, a: 'ftp', v: 95, b: 100, p: 300, pa: 'roll' }), aus([10, 10, 15, 15])]]] },
      { id: 'overunder', n: 'Over-Under-Intervalle', g: 'tempo', z: 'schwelle', i: 2, pt: 'ueber_unter', k: 'Knapp unter und über der Schwelle im Wechsel', q: q('se13') + ' · Laursen & Jenkins, Sports Med 2002', wi: 'over_under',
        w: 'Über der Schwelle sammelt sich Laktat, knapp darunter lernt der Körper, es bei hoher Leistung wieder abzubauen – wie an Wellen und Anstiegen im Rennen.',
        f: [['klassisch', '2 Minuten unter, 1 Minute über', [ein([15, 20, 20, 20]), hp({ s: [2, 3, 3, 4], w: [2, 3, 4, 4], dm: 1, z: 4, a: 'ftp', v: 103, b: 106, p: 120, pa: 'tempo', pv: 92, sp: 300 }), aus([10, 10, 15, 15])]]] },
      { id: 'intervall', n: 'Intervalltraining', g: 'tempo', z: 'schwelle', i: 2, pt: 'schwelle', k: 'Einfache Vorlage zum Selbstbauen', q: '', wi: 'intervalle',
        w: 'Ein Hauptteil, den du frei einstellst: Anzahl, Dauer, Watt, Pause, Serien.',
        f: [['frei', 'Gleich lange Intervalle', [ein([12, 15, 15, 20]), hp({ w: [4, 5, 6, 6], dm: [3, 4, 4, 5], z: 4, p: [180, 180, 180, 180], pa: 'roll' }), aus([8, 10, 10, 15])]],
          ['treppe', '1–2–3–4–3–2–1 Minuten', [ein(15), hp({ dm: 1, z: 5, np: 60, pa: 'roll' }), hp({ dm: 2, z: 5, np: 120, pa: 'roll' }), hp({ dm: 3, z: 4, np: 180, pa: 'roll' }), hp({ dm: 4, z: 4, np: 180, pa: 'roll', ab: 1 }), hp({ dm: 3, z: 4, np: 180, pa: 'roll', ab: 2 }), hp({ dm: 2, z: 5, np: 120, pa: 'roll' }), hp({ dm: 1, z: 5 }), aus(10)]]] },
      { id: 'vo2', n: 'VO2max-Intervalle', g: 'vo2', z: 'vo2max', i: 2, pt: 'vo2', k: 'Lang mit Pause oder 30/15 am Stück', q: q('ron', 'hel'), wi: 'vo2max',
        w: 'Vergrößert den Motor. In einer Studie mit Radsportlern der Spitze brachten 30 Sekunden hart, 15 Sekunden locker mehr als gleich anstrengende 5-Minuten-Intervalle.',
        f: [['r3015', '30/15 in Serien', [ein([15, 20, 20, 20]), hp({ s: [2, 2, 3, 3], w: [8, 10, 11, 13], d: 30, z: 5, p: 15, pa: 'roll', sp: 180, x: 'alle Serien gleich stark' }), aus([10, 10, 15, 15])]],
          ['lang', 'Vier bis fünf Minuten', [ein([15, 20, 20, 20]), hp({ w: [3, 4, 4, 5], dm: [3, 4, 5, 5], z: 5, a: 'ftp', v: 106, b: 115, p: [180, 180, 150, 150], pa: 'roll' }), aus([10, 10, 15, 15])]]] },
      { id: 'anaerob', n: 'Anaerobe Intervalle', g: 'vo2', z: 'tempo', i: 2, pt: 'vo2', k: 'Eine Minute weit über der Schwelle', q: q('cog', 'buc'), wi: 'intervalle',
        w: 'Für kurze Anstiege, Positionskämpfe und Endspurts. Für die Langdistanz ist das Beiwerk, kein Schwerpunkt.',
        f: [['minute', '1-Minuten-Intervalle', [ein([15, 20, 20, 20]), hp({ w: [4, 5, 6, 8], d: [45, 60, 60, 60], z: 6, p: [180, 180, 180, 210], pa: 'roll' }), aus([10, 15, 15, 15])]]] },
      { id: 'sprint', n: 'Sprintintervalle', g: 'vo2', z: 'tempo', i: 2, pt: 'sprint', k: 'Zehn bis fünfzehn Sekunden alles', q: q('pat', 'cog'), wi: 'intervalle',
        w: 'Volle Antritte mit langer Pause schulen Kraft und Schnelligkeit der Muskeln. Ohne lange Pause wird daraus ein anderes Training.',
        f: [['antritte', 'Antritte aus dem Rollen', [ein([15, 20, 20, 25]), hp({ w: [4, 6, 8, 10], d: [10, 10, 12, 15], z: 6, a: 'rpe', v: 10, p: [180, 210, 240, 240], pa: 'roll' }), aus([10, 10, 15, 15])]]] },
      { id: 'kadenz', n: 'Kadenztraining', g: 'technik', z: 'technik', i: 0, pt: 'kadenz', k: 'Hohe und niedrige Trittfrequenz üben', q: q('kad'), wi: 'trittfrequenz',
        w: 'Übt einen runden Tritt außerhalb deiner gewohnten Trittfrequenz. Im Rennen fährst du trotzdem mit der Frequenz, die sich für dich richtig anfühlt.',
        f: [['schnell', 'Schnelle Beine', [lo({ dm: [15, 25, 30, 35] }), te({ w: [4, 6, 8, 10], dm: 1, z: 2, c: 105, cb: 120, p: 120, pa: 'roll', u: ['schnell'] }), lo({ dm: [10, 15, 15, 20] })]],
          ['einbein', 'Einbeinig auf der Rolle', [ein([10, 12, 15, 15]), te({ w: [6, 8, 10, 12], d: 30, z: 2, p: 45, pa: 'roll', u: ['einbein'], x: 'Beine abwechselnd' }), lo({ dm: [15, 20, 25, 30] })]],
          ['treppe', 'Treppe 80 bis 110', [ein(10), hp({ dm: [3, 4, 5, 6], z: 2, c: 80, cb: 80 }), hp({ dm: [3, 4, 5, 6], z: 2, c: 90, cb: 90 }), hp({ dm: [3, 4, 5, 6], z: 2, c: 100, cb: 100 }), hp({ dm: [3, 4, 5, 6], z: 2, c: 110, cb: 110 }), aus(8)]]] },
      { id: 'kraftausdauer', n: 'Kraftausdauer', g: 'technik', z: 'kraft', i: 2, pt: 'berg', k: 'Schwerer Gang, 50 bis 65 Umdrehungen', q: q('pat') + ' · Rønnestad & Mujika, Scand J Med Sci Sports 2014', wi: 'kraftausdauer',
        w: 'Mehr Kraft je Kurbelumdrehung bei gleicher Leistung – wie an langen Anstiegen und bei Gegenwind. Ersetzt kein Krafttraining im Gym.',
        t: 'Bei Knieschmerzen abbrechen und mit höherer Trittfrequenz weiterfahren.',
        f: [['klassisch', 'Am Berg oder mit schwerem Gang', [ein([15, 20, 20, 20]), hp({ w: [3, 4, 4, 5], dm: [4, 5, 8, 8], z: 3, a: 'ftp', v: 80, b: 90, c: 50, cb: 65, p: [240, 240, 240, 240], pa: 'roll', u: ['schwer'] }), aus([10, 10, 15, 15])]]] },
      { id: 'berg', n: 'Bergintervalle', g: 'technik', z: 'kraft', i: 2, pt: 'schwelle', k: 'Anstiege im Schwellenbereich oder kurz und steil', q: q('se13', 'cog'), wi: 'kraftausdauer',
        w: 'Am Berg hältst du hohe Leistung leichter als in der Ebene. Bergab rollst du zurück – das gibt die Pause vor.',
        f: [['lang', 'Lange Anstiege', [ein([15, 20, 20, 20]), hp({ w: [3, 4, 4, 5], dm: [4, 5, 7, 8], z: 4, g: 5, p: [240, 270, 300, 300], pa: 'roll', x: 'bergab zurückrollen' }), aus([10, 10, 15, 15])]],
          ['steil', 'Kurz und steil', [ein([15, 20, 20, 20]), hp({ w: [5, 6, 8, 10], d: [60, 75, 90, 90], z: 5, g: 8, p: [180, 180, 180, 180], pa: 'roll', u: ['wiege'] }), aus([10, 10, 15, 15])]]] },
      { id: 'aero', n: 'Aero-Position-Training', g: 'technik', z: 'wettkampf', i: 1, pt: 'aero', k: 'Die Position halten, auch wenn es unbequem wird', q: 'Faria et al., Sports Med 2005', wi: 'cda',
        w: 'Auf dem Zeitfahrrad entscheidet der Luftwiderstand. Watt, die du durch eine tiefe Position sparst, musst du nicht treten – aber nur, wenn du sie stundenlang halten kannst.',
        f: [['halten', 'Blöcke in Position', [ein([12, 15, 15, 20]), hp({ w: [3, 3, 4, 4], dm: [6, 12, 15, 20], z: 3, a: 'ftp', v: 72, b: 82, p: [180, 180, 180, 240], pa: 'roll', u: ['aero'] }), aus([10, 10, 10, 15])]]] },
      { id: 'zeitfahren', n: 'Zeitfahrtraining', g: 'rennen', z: 'wettkampf', i: 2, pt: 'renntempo', k: 'Gleichmäßig hart in Rennposition', q: 'Abbiss & Laursen, Sports Med 2008', wi: 'pacing',
        w: 'Übt das Einteilen: Die ersten zwei Minuten bewusst bremsen, am Ende noch etwas übrig haben. Wer zu schnell beginnt, verliert hinten mehr, als er vorn gewinnt.',
        f: [['bloecke', 'Zwei bis drei Blöcke', [ein([15, 20, 20, 25]), hp({ w: [2, 2, 2, 3], dm: [8, 10, 15, 15], z: 4, a: 'ftp', v: 95, b: 102, p: 300, pa: 'roll', u: ['aero'] }), aus([10, 15, 15, 15])]]] },
      { id: 'wettkampf', n: 'Wettkampfsimulation', g: 'rennen', z: 'wettkampf', i: 1, pt: 'renntempo', k: 'Renntempo mit Rennverpflegung', q: 'Abbiss & Laursen, Sports Med 2008 · ' + Q.jeu, wi: 'pacing',
        w: 'Du fährst die Leistung, die du im Rennen treten willst, in der Position und mit der Verpflegung vom Renntag. Fühlt es sich leicht an, stimmt es.',
        t: 'Verpflegung ab der ersten halben Stunde, in kleinen Schlucken.',
        f: [['bloecke', 'Blöcke', [ein([15, 20, 20, 25]), hp({ w: [2, 2, 2, 3], dm: [15, 25, 40, 45], z: 'r', p: [300, 480, 600, 600], pa: 'roll', u: ['aero', 'verpflegen'] }), aus([10, 15, 15, 15])]],
          ['stueck', 'Generalprobe am Stück', [ein([15, 20, 20, 20]), hp({ dm: [40, 60, 90, 120], z: 'r', u: ['aero', 'verpflegen'] }), aus([10, 10, 15, 15])]]] },
      { id: 'koppel', n: 'Koppeltraining', g: 'rennen', z: 'wettkampf', i: 1, pt: 'renntempo', k: 'Rad und danach gleich laufen', q: q('kop'), wi: 'koppeltraining',
        w: 'Übt den Wechsel und den Laufschritt mit Radbeinen. Kurz genügt: Es geht um die Umstellung, nicht um viele Laufkilometer.',
        t: 'Laufschuhe, Mütze und Gel bereitlegen. Zwischen Absteigen und Loslaufen höchstens drei Minuten.',
        f: [['klassisch', 'Rad, dann Lauf', [lo({ dm: [40, 50, 60, 90] }), hp({ dm: [10, 15, 25, 30], z: 'r', u: ['aero'], np: 120, pa: 'steh', x: 'dann Schuhe wechseln' }), hp({ l: 1, dm: [8, 12, 20, 25], z: 'r', x: 'kurze, schnelle Schritte' })]],
          ['mehrfach', 'Zweimal wechseln', [ein([12, 15, 15, 15]), hp({ dm: [12, 15, 20, 25], z: 'r', np: 120, pa: 'steh' }), hp({ l: 1, dm: [6, 8, 10, 12], z: 'r', np: 120, pa: 'steh' }), hp({ dm: [12, 15, 20, 25], z: 'r', np: 120, pa: 'steh' }), hp({ l: 1, dm: [6, 8, 10, 12], z: 'r' })]]] },
      { id: 'opener', n: 'Kurz vor dem Rennen', g: 'rennen', z: 'wettkampf', i: 0, pt: 'opener', k: 'Weckt die Beine ein, zwei Tage vorher', q: 'Bosquet et al., Med Sci Sports Exerc 2007', wi: 'tapering',
        w: 'Wenig Umfang, ein paar zügige Minuten. Prüf dabei Schaltung, Bremsen und Reifen.',
        f: [['kurz', 'Mit kurzen Antritten', [hp({ dm: [20, 25, 30, 35], z: 2 }), hp({ w: 3, dm: 1, z: 4, p: 120, pa: 'roll' }), aus(5)]]] },
      { id: 'test', n: '20-Minuten-Test', g: 'rennen', z: 'wettkampf', i: 2, pt: 'test', k: '95 % der Durchschnittsleistung sind deine FTP', q: q('cog'), wi: 'ftp',
        w: 'Immer unter gleichen Bedingungen: gleiche Rolle oder Strecke, ausgeruht. Gleichmäßig fahren, nicht vorn überziehen.',
        f: [['zwanzig', '20 Minuten', [ein(17, { x: 'davon 3 × 1 min zügig' }), hp({ dm: 20, z: 4, a: 'rpe', v: 10, x: 'so gleichmäßig und hart wie möglich' }), aus(15)]]] },
    ],
    schwimmen: [
      { id: 'locker', n: 'Lockeres Schwimmen', g: 'basis', z: 'grundlage', i: 0, pt: 'locker', k: 'Ruhig, lange Züge', q: q('mag'), wi: 'schwimmtechnik',
        w: 'Zeit im Wasser ohne Druck. Achte auf eine Sache je Bahn: Wasserlage, Ausatmen oder den hohen Ellbogen.',
        f: [['ruhig', 'Gleiche Strecken', [ein(null, { m: 200 }), hp({ w: [4, 4, 5, 5], m: [150, 200, 300, 400], z: 2, p: [30, 20, 20, 20], pa: 'steh' }), aus(null, { m: 100 })]],
          ['wechsel', 'Kraul und Rücken', [ein(null, { m: 200 }), hp({ w: [4, 6, 8, 10], m: 100, z: 2, p: 20, pa: 'steh' }), hp({ w: [4, 4, 6, 6], m: 50, z: 1, st: 'ruecken', p: 20, pa: 'steh' }), aus(null, { m: 100 })], 'Rücken öffnet die Schultern']] },
      { id: 'regeneration', n: 'Regenerationsschwimmen', g: 'basis', z: 'regeneration', i: 0, pt: 'locker', k: 'Kurz, ganz ruhig, Stile mischen', q: q('reg'), wi: 'aktive_erholung',
        w: 'Entlastet die Beine nach einem harten Lauf- oder Radtag. Belegt ist kaum, dass du dadurch schneller erholt bist – es soll sich nur gut anfühlen.',
        f: [['gemischt', 'Gemischt', [hp({ w: [4, 5, 6, 6], m: 100, z: 1, st: 'frei', p: 20, pa: 'steh' }), hp({ w: 4, m: 50, z: 1, hm: ['pull'], p: 20, pa: 'steh' }), aus(null, { m: 100 })]]] },
      { id: 'grundlage', n: 'Grundlagenausdauer', g: 'basis', z: 'grundlage', i: 0, pt: 'ausdauer', k: 'Lange Strecken in ruhigem Tempo', q: q('mag', 'seiler'), wi: 'zone2',
        w: 'Gewöhnt dich an lange, gleichmäßige Strecken. Der letzte Hunderter soll so aussehen wie der erste.',
        f: [['lang', 'Lange Wiederholungen', [ein(null, { m: [200, 300, 300, 400] }), hp({ w: [3, 4, 4, 5], m: [200, 300, 400, 400], z: 2, p: 30, pa: 'steh' }), aus(null, { m: [100, 200, 200, 200] })]],
          ['pull', 'Im Wechsel mit Pull Buoy', [ein(null, { m: [200, 300, 300, 400] }), hp({ w: [2, 3, 3, 4], m: [200, 200, 300, 300], z: 2, p: 20, pa: 'steh' }), hp({ w: [2, 3, 3, 4], m: [200, 200, 300, 300], z: 2, hm: ['pull'], p: 20, pa: 'steh' }), aus(null, { m: [100, 200, 200, 200] })]]] },
      { id: 'zone1', n: 'Zone-1-Schwimmen', g: 'zonen', z: 'regeneration', i: 0, pt: 'locker', k: 'Langsamer als locker, nur Technik im Kopf', q: q('olt'), wi: 'zonen',
        w: 'So langsam, dass jeder Zug bewusst sein kann. Die beste Gelegenheit, an der Wasserlage zu arbeiten.',
        f: [['ruhig', 'Kurze Strecken', [hp({ w: [4, 5, 6, 8], m: [100, 150, 200, 200], z: 1, p: 20, pa: 'steh' })]]] },
      { id: 'zone2', n: 'Zone-2-Schwimmen', g: 'zonen', z: 'grundlage', i: 0, pt: 'ausdauer', k: 'CSS plus 10 bis 15 Sekunden', q: q('css', 'olt'), wi: 'zone2',
        w: 'Dein Dauertempo. Halte es mit der Uhr am Beckenrand: gleiche Zeiten je 100 m, vom Anfang bis zum Ende.',
        f: [['lang', 'Lange Strecken', [ein(null, { m: [200, 200, 300, 400] }), hp({ w: [2, 3, 3, 3], m: [300, 400, 600, 800], z: 2, p: 30, pa: 'steh' }), aus(null, { m: [100, 200, 200, 200] })]]] },
      { id: 'css', n: 'CSS-Training', g: 'tempo', z: 'schwelle', i: 2, pt: 'css', k: 'Hunderter im Schwellentempo, kurze Pause', q: q('css', 'dek'), wi: 'css',
        w: 'Die CSS ist das Tempo, das du rund 25 Minuten durchhältst. Mit kurzen Pausen sammelst du dort mehr Strecke als am Stück.',
        f: [['hunderter', 'Hunderter', [ein(null, { m: [200, 300, 400, 400] }), te({ w: 4, m: 50, z: 2, p: 15, pa: 'steh', u: ['abschlag'] }), hp({ w: [6, 8, 12, 16], m: 100, z: 4, a: 'css', v: 0, p: [20, 20, 15, 15], pa: 'steh' }), aus(null, { m: 200 })]],
          ['serien', 'Serien zu vier Hundertern', [ein(null, { m: [200, 300, 400, 400] }), hp({ s: [2, 3, 4, 5], w: 4, m: 100, z: 4, a: 'css', v: 0, p: 10, pa: 'steh', sp: 60 }), aus(null, { m: 200 })]]] },
      { id: 'css_lang', n: 'CSS-Intervalle', g: 'tempo', z: 'schwelle', i: 2, pt: 'css', k: 'Zweihunderter und Vierhunderter an der CSS', q: q('dek', 'css'), wi: 'css',
        w: 'Längere Wiederholungen zeigen, ob dein CSS-Wert stimmt: Gehen die letzten nicht mehr auf, ist er zu schnell angesetzt.',
        f: [['zwei', 'Zweihunderter', [ein(null, { m: [200, 300, 400, 400] }), hp({ w: [3, 4, 6, 8], m: 200, z: 4, a: 'css', v: 0, b: 2, p: 20, pa: 'steh' }), aus(null, { m: 200 })]],
          ['vier', 'Vierhunderter', [ein(null, { m: [200, 300, 400, 400] }), hp({ w: [2, 2, 3, 5], m: [300, 400, 400, 400], z: 4, a: 'css', v: 1, b: 3, p: 40, pa: 'steh' }), aus(null, { m: 200 })]]] },
      { id: 'schwelle', n: 'Schwellentraining', g: 'tempo', z: 'schwelle', i: 2, pt: 'css', k: 'Lange Strecken knapp unter der CSS', q: q('dek', 'mag'), wi: 'css',
        w: 'Etwas langsamer als die CSS, dafür länger am Stück – das kommt dem Rennen über 1,9 und 3,8 km am nächsten.',
        f: [['lang', 'Fünfhunderter', [ein(null, { m: [200, 300, 400, 400] }), hp({ w: [2, 2, 3, 4], m: [300, 400, 500, 500], z: 4, a: 'css', v: 2, b: 4, p: 45, pa: 'steh' }), aus(null, { m: 200 })]],
          ['treppe', '200–300–400–300–200', [ein(null, { m: [200, 300, 400, 400] }), hp({ m: 200, z: 4, a: 'css', v: 1, b: 3, np: 30, pa: 'steh' }), hp({ m: 300, z: 4, a: 'css', v: 1, b: 3, np: 30, pa: 'steh' }), hp({ m: 400, z: 4, a: 'css', v: 2, b: 4, np: 30, pa: 'steh', ab: 1 }), hp({ m: 300, z: 4, a: 'css', v: 1, b: 3, np: 30, pa: 'steh', ab: 2 }), hp({ m: 200, z: 4, a: 'css', v: 0, b: 2 }), aus(null, { m: 200 })]]] },
      { id: 'pyramide', n: 'Pyramidentraining', g: 'tempo', z: 'schwelle', i: 2, pt: 'pyramide', k: 'Strecken hoch und wieder herunter', q: q('css'), wi: 'css',
        w: 'Die langen Strecken fordern dich, die kurzen halten das Tempo sauber. Weniger eintönig als nur Hunderter.',
        f: [['hoch', 'Hoch und runter', [ein(null, { m: [200, 300, 300, 400] }), hp({ m: [50, 100, 100, 100], z: 4, a: 'css', v: 0, np: 20, pa: 'steh' }), hp({ m: [100, 200, 200, 200], z: 4, a: 'css', v: 0, b: 2, np: 20, pa: 'steh' }), hp({ m: [150, 300, 300, 300], z: 4, a: 'css', v: 1, b: 3, np: 20, pa: 'steh' }), hp({ m: 400, z: 4, a: 'css', v: 1, b: 3, np: 30, pa: 'steh', ab: 2 }), hp({ m: 300, z: 4, a: 'css', v: 1, b: 3, np: 20, pa: 'steh', ab: 2 }), hp({ m: [100, 200, 200, 200], z: 4, a: 'css', v: 0, b: 2, np: 20, pa: 'steh' }), hp({ m: [50, 100, 100, 100], z: 4, a: 'css', v: -2, b: 0 }), aus(null, { m: 200 })]]] },
      { id: 'intervall', n: 'Intervalltraining', g: 'tempo', z: 'grundlage', i: 1, pt: 'css', k: 'Einfache Vorlage zum Selbstbauen', q: '', wi: 'intervalle',
        w: 'Ein Hauptteil, den du frei einstellst: Anzahl, Strecke, Tempo, Pause, Stil und Hilfsmittel.',
        f: [['frei', 'Gleiche Strecken', [ein(null, { m: [200, 300, 300, 400] }), hp({ w: [6, 8, 10, 12], m: 100, z: 3, p: 20, pa: 'steh' }), aus(null, { m: 200 })]]] },
      { id: 'wechsel', n: 'Tempowechsel', g: 'tempo', z: 'tempo', i: 2, pt: 'tempowechsel', k: 'Schnell und locker ohne lange Pause', q: q('seiler'), wi: 'tempowechsel',
        w: 'Nach einem Spurt wieder ins Tempo finden – im Rennen passiert genau das an jeder Boje.',
        f: [['fuenfzig', '50 schnell, 50 locker', [ein(null, { m: [200, 300, 300, 400] }), hp({ w: [6, 8, 12, 16], m: 50, z: 5, p: 5, pa: 'steh', x: 'danach je 50 m locker weiter' }), lo({ w: [6, 8, 12, 16], m: 50, z: 2, p: 10, pa: 'steh', x: 'im Wechsel mit den schnellen 50 m' }), aus(null, { m: 200 })]]] },
      { id: 'vo2', n: 'VO2max-Training', g: 'vo2', z: 'vo2max', i: 2, pt: 'sprint', k: 'Schneller als die CSS, mit Pause', q: q('mag', 'buc'), wi: 'vo2max',
        w: 'Hebt das Tempo nach oben, das deine CSS später mitzieht. Hör auf, wenn die Züge kürzer werden.',
        f: [['hunderter', 'Hunderter', [ein(null, { m: [300, 300, 400, 400] }), hp({ w: [4, 6, 8, 10], m: 100, z: 5, p: [60, 60, 50, 45], pa: 'steh' }), aus(null, { m: 200 })]],
          ['fuenfziger', 'Fünfziger', [ein(null, { m: [300, 300, 400, 400] }), hp({ w: [8, 10, 14, 20], m: 50, z: 5, p: 30, pa: 'steh' }), aus(null, { m: 200 })]]] },
      { id: 'sprint', n: 'Sprinttraining', g: 'vo2', z: 'tempo', i: 2, pt: 'sprint', k: 'Kurz, voll, lange Pause', q: q('mag'), wi: 'intervalle',
        w: 'Kraft und Frequenz im Zug. Für den Triathlon vor allem nützlich, um am Start wegzukommen.',
        f: [['kurz', 'Fünfundzwanziger', [ein(null, { m: [300, 400, 400, 500] }), hp({ w: [6, 8, 10, 12], m: 25, z: 6, p: [45, 45, 40, 40], pa: 'steh' }), lo({ w: 4, m: 100, z: 2, p: 20, pa: 'steh' }), aus(null, { m: 200 })]]] },
      { id: 'technik', n: 'Techniktraining', g: 'technik', z: 'technik', i: 0, pt: 'technik', k: 'Übungen für einen langen, sauberen Zug', q: q('mag', 'tou'), wi: 'schwimmtechnik',
        w: 'Im Wasser entscheidet die Technik mehr als die Kraft. Nach jeder Übung ein paar Bahnen normal schwimmen und das Gefühl mitnehmen.',
        f: [['zug', 'Vier Kraulübungen', [ein(null, { m: [200, 300, 300, 400] }), te({ w: [2, 4, 4, 4], m: 50, p: 15, pa: 'steh', u: ['abschlag'] }), te({ w: [2, 4, 4, 4], m: 50, p: 15, pa: 'steh', u: ['faust'] }), te({ w: [2, 2, 4, 4], m: 50, p: 20, pa: 'steh', u: ['einarmig'] }), te({ w: [2, 2, 4, 4], m: 50, p: 15, pa: 'steh', u: ['zip'] }), hp({ w: [2, 4, 5, 6], m: [100, 100, 200, 200], z: 2, p: 20, pa: 'steh', x: 'das Gefühl aus den Übungen mitnehmen' }), aus(null, { m: [100, 100, 200, 200] })]],
          ['fassen', 'Wasser fassen', [ein(null, { m: [200, 300, 300, 400] }), te({ w: 4, m: 25, z: 1, p: 20, pa: 'steh', u: ['wasserfassen'] }), te({ w: [4, 4, 6, 6], m: 50, p: 15, pa: 'steh', u: ['faust'] }), te({ w: [4, 4, 6, 6], m: 50, p: 15, pa: 'steh', u: ['zugzahl'] }), hp({ w: [2, 4, 5, 6], m: [100, 100, 200, 200], z: 2, p: 20, pa: 'steh' }), aus(null, { m: [100, 100, 200, 200] })]]] },
      { id: 'beine', n: 'Beinarbeit', g: 'technik', z: 'technik', i: 0, pt: 'beine', k: 'Ruhiger Beinschlag für die Wasserlage', q: q('mag', 'tou'), wi: 'schwimmtechnik',
        w: 'Der Beinschlag bringt beim Triathlon wenig Vortrieb, hält aber die Hüfte oben. Klein und locker statt kräftig.',
        f: [['brett', 'Brett und Seitlage', [ein(null, { m: [200, 300, 300, 400] }), te({ w: [4, 6, 8, 10], m: 50, p: 20, pa: 'steh', hm: ['brett'], u: ['beine_brett'] }), te({ w: [2, 4, 6, 6], m: 50, p: 20, pa: 'steh', hm: ['flossen'], u: ['beine_seite'] }), hp({ w: [2, 3, 4, 5], m: [100, 200, 200, 200], z: 2, p: 20, pa: 'steh', x: 'Hüfte an der Oberfläche halten' }), aus(null, { m: [100, 100, 200, 200] })]]] },
      { id: 'arme', n: 'Armzugtraining', g: 'technik', z: 'kraft', i: 1, pt: 'zugkraft', k: 'Pull Buoy und Paddles', q: q('tou') + ' · Crowley et al., Sports Med 2017', wi: 'zugkraft',
        w: 'Ohne Beinschlag arbeiten die Arme allein, Paddles zeigen dir, wo der Druck im Zug fehlt.',
        t: 'Bei Schulterschmerzen die Paddles weglassen. Kleine Paddles genügen.',
        f: [['pull', 'Pull mit Paddles', [ein(null, { m: [200, 300, 300, 400] }), hp({ w: [4, 5, 5, 6], m: 100, z: 2, hm: ['pull'], p: 20, pa: 'steh' }), hp({ w: [2, 4, 5, 6], m: [100, 100, 200, 200], z: 3, hm: ['pull', 'paddles'], p: 30, pa: 'steh' }), te({ w: 4, m: 50, p: 15, pa: 'steh', u: ['zugzahl'], x: 'ohne Hilfsmittel' }), aus(null, { m: [100, 200, 200, 200] })]]] },
      { id: 'lage', n: 'Wasserlage und Gleitphase', g: 'technik', z: 'technik', i: 0, pt: 'technik', k: 'Weniger Widerstand, mehr Weg je Zug', q: q('tou', 'mag'), wi: 'schwimmtechnik',
        w: 'Jeder Zentimeter, den die Beine absinken, kostet Kraft. Eine flache Lage macht dich schneller, ohne dass du härter ziehst.',
        f: [['lage', 'Gleiten, Seitlage, Züge zählen', [ein(null, { m: [200, 200, 300, 300] }), te({ w: 4, m: 25, z: 1, p: 20, pa: 'steh', u: ['gleiten'] }), te({ w: [2, 4, 4, 6], m: 50, p: 20, pa: 'steh', u: ['seitlage'], hm: ['flossen'] }), te({ w: [2, 4, 4, 6], m: 50, p: 20, pa: 'steh', u: ['sechs_eins'] }), te({ w: [4, 4, 6, 8], m: 50, p: 15, pa: 'steh', u: ['zugzahl'] }), hp({ w: [2, 3, 4, 5], m: [100, 200, 200, 200], z: 2, p: 20, pa: 'steh' }), aus(null, { m: [100, 100, 200, 200] })]]] },
      { id: 'atmung', n: 'Atmungstraining', g: 'technik', z: 'technik', i: 0, pt: 'technik', k: 'Beidseitig atmen, ruhig ausatmen', q: q('mag'), wi: 'schwimmtechnik',
        w: 'Wer zu beiden Seiten atmen kann, ist im Freiwasser freier: Wellen, Sonne und Gegner kommen selten von der richtigen Seite.',
        t: 'Nicht die Luft anhalten und nie allein tauchen: Unter Wasser kannst du ohne Vorwarnung bewusstlos werden.',
        f: [['beide', 'Beide Seiten', [ein(null, { m: [200, 300, 300, 400] }), te({ w: 4, m: 25, z: 1, p: 20, pa: 'steh', u: ['ausatmen'] }), te({ w: [4, 6, 8, 8], m: 50, p: 20, pa: 'steh', u: ['atmung3'] }), te({ w: [2, 3, 4, 6], m: 100, p: 20, pa: 'steh', u: ['seite'] }), hp({ w: [2, 3, 4, 4], m: [100, 200, 200, 300], z: 2, p: 20, pa: 'steh', x: 'Dreieratmung, solange sie ruhig bleibt' }), aus(null, { m: [100, 100, 200, 200] })]]] },
      { id: 'wettkampf', n: 'Wettkampfspezifisches Schwimmen', g: 'rennen', z: 'wettkampf', i: 2, pt: 'rennsim', k: 'Schneller Start, dann Renntempo', q: 'Chatard & Wilson, Med Sci Sports Exerc 2003 · ' + Q.css, wi: 'freiwasser',
        w: 'Am Start ist das Tempo hoch, danach musst du ins eigene finden. Wer das übt, steigt mit Reserven aufs Rad.',
        f: [['start', 'Start und Renntempo', [ein(null, { m: [300, 400, 400, 400] }), hp({ w: [4, 4, 6, 8], m: 50, z: 5, p: 10, pa: 'steh', u: ['start'], np: 60 }), hp({ w: [2, 3, 3, 4], m: [300, 300, 400, 500], z: 'r', p: 30, pa: 'steh', u: ['orientieren'] }), aus(null, { m: 200 })]],
          ['dauer', 'Lange Stücke im Renntempo', [ein(null, { m: [200, 300, 400, 400] }), hp({ w: [2, 2, 2, 3], m: [400, 600, 900, 1000], z: 'r', p: 45, pa: 'steh' }), aus(null, { m: 200 })]]] },
      { id: 'freiwasser', n: 'Freiwassertraining', g: 'rennen', z: 'wettkampf', i: 1, pt: 'freiwasser', k: 'Orientieren, Start und Boje', q: 'Chatard & Wilson, Med Sci Sports Exerc 2003 · Tipton & Bradford, Extrem Physiol Med 2014', wi: 'freiwasser',
        w: 'Im See gibt es keine Linie am Boden. Geradeaus zu schwimmen spart Strecke – und im Wasserschatten kostet dasselbe Tempo weniger Kraft.',
        t: 'Nie allein, mit Boje und heller Kappe. In kaltem Wasser erst Gesicht und Nacken anfeuchten und ruhig hineingehen.',
        f: [['orientieren', 'Orientieren und Bojen', [ein(5), hp({ w: [4, 6, 8, 10], dm: 2, z: 3, p: 30, pa: 'locker', u: ['orientieren'] }), te({ w: [2, 3, 4, 4], m: 50, z: 5, p: 45, pa: 'locker', u: ['boje'] }), hp({ dm: [5, 8, 12, 20], z: 2, u: ['orientieren'] }), aus(3)]],
          ['stueck', 'Am Stück', [hp({ dm: [15, 25, 40, 60], z: 2, u: ['orientieren'] })]]] },
      { id: 'opener', n: 'Kurz vor dem Rennen', g: 'rennen', z: 'wettkampf', i: 0, pt: 'opener', k: 'Wassergefühl holen, nicht müde werden', q: 'Bosquet et al., Med Sci Sports Exerc 2007', wi: 'tapering',
        w: 'Ein paar lockere Bahnen und wenige schnelle Züge. Wenn möglich mit dem Neoprenanzug, den du im Rennen trägst.',
        f: [['kurz', 'Mit vier schnellen Bahnen', [hp({ m: [500, 600, 800, 1000], z: 2 }), hp({ w: 4, m: 50, z: 5, p: 45, pa: 'steh' }), aus(null, { m: 100 })]]] },
      { id: 'test', n: 'CSS-Test', g: 'rennen', z: 'wettkampf', i: 2, pt: 'test', k: '400 m und 200 m auf Zeit', q: q('css'), wi: 'css',
        w: 'Aus beiden Zeiten berechnet Dreiklang deine CSS. Trag sie danach unter Training, Schwimmen ein.',
        f: [['beide', '400 und 200 Meter', [ein(null, { m: 400, x: 'davon 4 × 50 m steigernd', np: 120, pa: 'steh' }), hp({ m: 400, z: 5, a: 'rpe', v: 10, np: 480, pa: 'locker', x: 'so schnell, wie es gleichmäßig geht' }), hp({ m: 200, z: 6, a: 'rpe', v: 10 }), aus(null, { m: 200 })]]] },
    ],
  };
  const ART = {}; // 'laufen.m1000' → Trainingsart
  AUSDAUER.forEach((sp) => KATALOG[sp].forEach((x) => { x.sp = sp; ART[sp + '.' + x.id] = x; }));
  const artVon = (sp, id) => ART[sp + '.' + id] || null;
  const ANZAHL_ARTEN = Object.keys(ART).length, ANZAHL_VORLAGEN = Object.values(ART).reduce((n, x) => n + x.f.length, 0);
  // Welche Trainingsart entspricht einem Typ im Plan?
  const VON_PLAN = {
    laufen: { locker: 'locker', steiger: 'locker', laufgehen: 'laufgehen', fahrtspiel: 'fahrtspiel', schwelle: 'schwelle', vo2: 'vo2', renntempo: 'wettkampf', lang: 'long', koppel: 'koppellauf', opener: 'opener', test: 'test', regeneration: 'regeneration', lauf_abc: 'abc', progressiv: 'progressiv', huegel: 'berg', cruise: 'cruise', tempowechsel: 'wechsel', lang_renn: 'long', lang_progressiv: 'long' },
    rad: { locker: 'zone2', regeneration: 'regeneration', kadenz: 'kadenz', kadenz_q: 'kadenz', tempo: 'zone3', sweetspot: 'sweetspot', berg: 'kraftausdauer', schwelle: 'schwelle', ueber_unter: 'overunder', vo2: 'vo2', sprint: 'sprint', renntempo: 'wettkampf', aero: 'aero', lang: 'long', lang_berg: 'long', lang_renn: 'long', opener: 'opener', test: 'test' },
    schwimmen: { technik: 'technik', locker: 'locker', css: 'css', ausdauer: 'grundlage', lang: 'zone2', sprint: 'vo2', opener: 'opener', test: 'test', zugkraft: 'arme', freiwasser: 'freiwasser', beine: 'beine', pyramide: 'pyramide', rennsim: 'wettkampf', tempowechsel: 'wechsel' },
  };
  const artFuerPlan = (sport, typ, min) => (VON_PLAN[sport] && VON_PLAN[sport][typ]) || { laufen: 'locker', rad: 'zone2', schwimmen: 'locker' }[sport] || null;

  /* ---------- Vorlage → Blöcke ---------- */
  const neueId = () => { let x = ''; while (x.length < 8) x += Math.random().toString(36).slice(2); return x.slice(0, 8); };
  function bloeckeAus(L, niv) {
    return L.filter((B) => (B.ab == null || niv >= B.ab) && (B.bis == null || niv <= B.bis)).map((B) => {
      const o = {};
      Object.keys(B).forEach((k) => { if (k === 'ab' || k === 'bis') return; let v = B[k]; if (Array.isArray(v) && k !== 'u' && k !== 'hm') v = v[niv]; if (v == null) return; if (k === 'dm') o.d = Math.round(v * 60); else o[k] = Array.isArray(v) ? v.slice() : v; });
      return blockSauber(o);
    });
  }
  function ausKatalog(art, form, niv) { // → neue Einheit
    const f = art.f.find((x) => x[0] === form) || art.f[0];
    return { sp: art.sp, art: art.id, form: f[0], niv, b: bloeckeAus(f[2], niv) };
  }
  function meineStufe() { // deine Stufe: zuletzt gewählt, sonst aus dem Plan
    const m = sicher(() => localStorage.getItem('tf:stufe')); if (m != null && NIV[+m]) return +m;
    const PL = sicher(() => window.tfPlan && tfPlan.planJetzt && tfPlan.planJetzt()); if (!PL) return 1;
    return PL.profi ? 3 : zwischen(PL.niv == null ? 1 : PL.niv, 0, 2);
  }

  /* ---------- Prüfen und aufräumen – dieselben Grenzen wie auf dem Server (lib/api/rechner.js) ---------- */
  const GRENZE = { w: [1, 60], s: [1, 12], sp: [0, 1800], m: [10, 300000], d: [5, 43200], p: [0, 1800], np: [0, 1800], pv: [30, 120], g: [1, 25], c: [30, 230], cb: [30, 230], h: [60, 230] };
  const ZIELGRENZE = { pace: [120, 900], watt: [30, 2000], ftp: [30, 250], css: [-30, 60], p100: [40, 300], puls: [60, 230], rpe: [1, 10] };
  const ZIEL_FUER = { laufen: ['pace', 'puls', 'rpe'], rad: ['ftp', 'watt', 'puls', 'rpe'], schwimmen: ['css', 'p100', 'rpe'] };
  const BLOECKE_MAX = 24;
  function blockSauber(B) {
    const o = { k: ['ein', 'haupt', 'technik', 'locker', 'aus'].includes(B.k) ? B.k : 'haupt' };
    Object.keys(GRENZE).forEach((k) => { const v = zahl(B[k]); if (v == null) return; const G = GRENZE[k], x = Math.round(zwischen(v, G[0], G[1])); if ((k === 'w' || k === 's') && x === 1) return; if ((k === 'p' || k === 'np' || k === 'sp') && x === 0) return; o[k] = x; });
    if (o.m) delete o.d; else if (!o.d) o.d = 600;
    o.z = B.z === 'r' ? 'r' : zwischen(Math.round(zahl(B.z) || 2), 1, 6);
    if (ZIELGRENZE[B.a] && zahl(B.v) != null) { const G = ZIELGRENZE[B.a], r = (x) => Math.round(zwischen(x, G[0], G[1])); o.a = B.a; o.v = r(+B.v); if (zahl(B.b) != null && r(+B.b) !== o.v) o.b = r(+B.b); }
    if (PAUSE[B.pa] && (o.p || o.np || o.sp)) o.pa = B.pa;
    if (o.pa !== 'tempo') delete o.pv; else if (!o.pv) o.pv = 85;
    if (!o.s) delete o.sp;
    if (o.cb && (!o.c || o.cb < o.c)) { const x = o.c || o.cb; o.c = o.c ? Math.min(o.c, o.cb) : x; o.cb = Math.max(x, o.cb); } if (o.cb === o.c && o.c) delete o.cb;
    if (STIL[B.st]) o.st = B.st;
    if (Array.isArray(B.hm)) { const L = [...new Set(B.hm.filter((h) => HILFE[h]))]; if (L.length) o.hm = L; }
    if (Array.isArray(B.u)) { const L = [...new Set(B.u.filter((u) => /^[a-z0-9_]{2,24}$/.test(u)))].slice(0, 4); if (L.length) o.u = L; }
    if (typeof B.x === 'string' && B.x.trim()) o.x = B.x.trim().replace(/\s+/g, ' ').slice(0, 120);
    if (B.l) o.l = 1;
    return o;
  }
  function einheitSauber(E) {
    if (!E || typeof E !== 'object' || !AUSDAUER.includes(E.sp) || !Array.isArray(E.b) || !E.b.length) return null;
    const o = { id: /^[a-z0-9]{8}$/.test(E.id || '') ? E.id : neueId(), sp: E.sp, art: artVon(E.sp, E.art) ? E.art : KATALOG[E.sp][0].id, b: E.b.slice(0, BLOECKE_MAX).map(blockSauber), at: Math.round(zahl(E.at) || Date.now()) };
    if (typeof E.t === 'string' && E.t.trim()) o.t = E.t.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (typeof E.n === 'string' && E.n.trim()) o.n = E.n.trim().replace(/[ \t]+/g, ' ').slice(0, 300);
    if (zahl(E.niv) != null && NIV[E.niv]) o.niv = +E.niv;
    if (typeof E.form === 'string' && /^[a-z0-9_]{1,24}$/.test(E.form)) o.form = E.form;
    if (E.sp !== 'rad') o.b.forEach((B) => { delete B.l; });
    return o;
  }
  const titelVon = (E) => E.t || (artVon(E.sp, E.art) || {}).n || SPORT[E.sp][0];
  /* Der Hauptteil in Kurzform: „6 × 1.000 m“ */
  function kern(E) {
    const W = werte(), L = E.b.filter((B) => B.k === 'haupt'), M = L.length ? L : E.b;
    const top = M.slice().sort((x, y) => intensitaet(y, E.sp, W) - intensitaet(x, E.sp, W) || (y.w || 1) - (x.w || 1))[0];
    if (!top) return ''; const gleich = M.filter((B) => B.m && !(B.w > 1) && B.z === top.z);
    if (gleich.length >= 4 && E.sp === 'schwimmen') return gleich.map((B) => B.m).join('–') + ' m';
    return menge(top, E.sp).replace(/[()]/g, '');
  }

  /* =====================================================================
     Aus dem Plan: der Text einer geplanten Einheit wird zu Blöcken
     Der Plan beschreibt seine Einheiten in Sätzen („3 × 10 min an der Schwelle, dazwischen 2 min traben“). Damit du genau
     das bearbeitest, was dort steht, liest zeileLesen() jede Zeile. Was sich nicht als Zahl lesen lässt, bleibt als Text am
     Block stehen – es geht nichts verloren.
     ===================================================================== */
  const N = (t) => +String(t).replace(',', '.');
  function pauseLesen(t, len) { // → { p, pa }
    let m = /(?:dazwischen|je|,|–)\s*(\d+)(?:–(\d+))?\s*s\s*(Pause|locker|gehen|traben)?/.exec(t), s = m ? (m[2] ? (N(m[1]) + N(m[2])) / 2 : N(m[1])) : null;
    if (s == null) { m = /dazwischen\s*(\d+(?:,\d+)?)(?:[–-](\d+(?:,\d+)?))?\s*min/.exec(t) || /,\s*(\d+(?:,\d+)?)\s*min\s*(?:locker|gehen)/.exec(t) || /–\s*(\d+(?:,\d+)?)\s*min\s*normal/.exec(t); if (m) s = (m[2] ? (N(m[1]) + N(m[2])) / 2 : N(m[1])) * 60; }
    if (s == null && /gleich lang/.test(t)) s = len;
    if (s == null && /voll erholen/.test(t)) s = 90;
    return { p: s ? Math.round(s) : 0, pa: /gehen/.test(t) ? 'geh' : /Pause/.test(t) ? 'steh' : 'trab' };
  }
  function zeileLesen(t, s, D, i, n) { // eine Zeile → { B } oder { B: [Blöcke] } oder { x: Text } oder { rest: true }
    const sp = s.sport, art = D.art || 'locker', W = werte();
    const hart = { locker: 2, mittel: 3, sweetspot: 4, schwelle: 4, hart: 5, renn: 'r', test: 5 }[art] || 2;
    const nachsatz = (re) => { const r = t.replace(re, '').replace(/^[\s,–:·-]+/, '').trim(); return r && r.length > 2 ? r : null; };
    // Wie hart es wird, steht vorn, vor dem ersten Komma oder Strich. Dahinter kommen Pausen und Hinweise: „60 min locker, die ersten Minuten mit
    // kurzen, schnellen Schritten“ ist ein lockerer Lauf, „4 × 5 min … im Sweet Spot, dazwischen 4 min locker“ ein harter Block (Version 70.1).
    const vorn = t.split(/,\s|\s–\s|\s\(/)[0], deckel = (z) => (art === 'schwelle' && z === 5 ? 4 : z); // „Leichter“ begrenzt harte Blöcke auf die Schwelle
    const zone = () => deckel(/sehr locker|ganz locker/.test(vorn) ? 1 : /unter der Schwelle|an der Schwelle|CSS/.test(vorn) ? 4 : /Renntempo/.test(vorn) ? 'r' : /schnell|hart|voll |kräftig/.test(vorn) ? 5 : /zügig/.test(vorn) ? (sp === 'schwimmen' ? 4 : 3) : /locker|gleichmäßig|ruhig/.test(vorn) ? 2 : hart);
    // was nach dem Strich steht und keine Pause ist: „ohne stehen zu bleiben“
    const danach = t.split(/\s–\s/).slice(1).map((y) => y.replace(/^dazwischen\s.*$|^\d+\s*min\s+normal.*$|^\d+\s*s Pause$|,?\s*dazwischen\s.*$/, '').trim()).filter(Boolean).join(' – ');
    const ziel = (B) => { const f = /(\d+)[–-](\d+)\s*% FTP/.exec(t), c = /(\d+)[–-](\d+)\s*U\/min/.exec(t); if (f) Object.assign(B, { a: 'ftp', v: N(f[1]), b: N(f[2]) }); else if (sp === 'rad' && (/Sweet Spot/.test(t) || art === 'sweetspot') && B.z !== 1 && B.z !== 2) Object.assign(B, { a: 'ftp', v: 88, b: 94, z: 4 }); if (c) { B.c = N(c[1]); B.cb = N(c[2]); } if (B.a) B.z = zoneVon(B.a, mitte(B), sp, W); return B; };
    const trab = (P) => { if (sp === 'rad') P.pa = 'roll'; if (sp === 'schwimmen') P.pa = 'steh'; if (!P.p) { delete P.p; delete P.pa; } return P; };
    const erste = i === 0, letzte = i === n - 1;
    let m;
    if (sp === 'schwimmen') {
      if (/^\d+\s*m(,\s*\d+\s*m){2,}/.test(t)) { const L = [...t.matchAll(/(\d+)\s*m\b/g)].map((x) => N(x[1])), P = pauseLesen(t, 0); return { B: L.map((M, j) => ({ k: 'haupt', m: M, z: /CSS/.test(t) ? 4 : zone(), a: /CSS/.test(t) ? 'css' : undefined, v: /CSS/.test(t) ? 0 : undefined, np: j < L.length - 1 ? P.p || 20 : 0, pa: 'steh' })) }; }
      if ((m = /^(\d+)\s*×\s*(\d+)\s*m\b/.exec(t))) {
        const B = Object.assign({ k: 'haupt', w: N(m[1]), m: N(m[2]), z: zone() }, trab(pauseLesen(t, 0)));
        if (/Technik|Beine|Seitlage/.test(t)) Object.assign(B, { k: 'technik', z: 2 });
        const U = [[/Abschlag/, 'abschlag'], [/Seitlage/, 'seitlage'], [/Faust/, 'faust'], [/Orientier/, 'orientieren'], [/Massenstart/, 'start'], [/Beine mit Brett/, 'beine_brett']].filter((x) => x[0].test(t)).map((x) => x[1]); if (U.length) B.u = U;
        const H = [[/Paddles/, 'paddles'], [/Pull ?buoy/i, 'pull'], [/Brett/, 'brett']].filter((x) => x[0].test(t)).map((x) => x[1]); if (H.length) { B.hm = H; if (H.includes('paddles')) B.z = 3; }
        if (/CSS/.test(t)) Object.assign(B, { a: 'css', v: 0, z: 4 }); if (/ohne Hilfsmittel/.test(t)) delete B.hm;
        // Hinweis: „12 × 100 m: 50 m schnell, 50 m locker – 15 s Pause“, „… – langer Zug, Ellbogen hoch“, „… alle 6 Züge“
        const dp = /^\d+\s*×\s*\d+\s*m[^:,–]*:\s*(.+?)(?:,\s*\d+\s*s Pause.*|\s–\s.*|$)/.exec(t), x = [dp ? dp[1] : null, danach || null, !danach && /alle \d+ Züge/.test(t) ? /alle \d+ Züge/.exec(t)[0] : null, /ohne Hilfsmittel/.test(t) ? 'ohne Hilfsmittel' : null].filter(Boolean).join(' · '); if (x) B.x = x;
        if (/50 m schnell, 50 m locker/.test(t)) B.z = 4;
        return { B };
      }
      if ((m = /^(\d+)(?:–(\d+))?\s*m\b(.*)$/.exec(t))) { const M = m[2] ? (N(m[1]) + N(m[2])) / 2 : N(m[1]), k = /einschwimmen/.test(t) ? 'ein' : /ausschwimmen/.test(t) ? 'aus' : 'haupt', x = m[3].replace(/^\s*(einschwimmen|ausschwimmen|locker|gleichmäßig)\b/, '').replace(/^[\s,–]+/, '').trim(); return { B: Object.assign({ k, m: Math.round(M / 25) * 25, z: k === 'aus' ? 1 : k === 'ein' ? 2 : zone() }, s.typ === 'test' && /so schnell/.test(vorn) ? { z: M < 400 ? 6 : 5, a: 'rpe', v: 10 } : {}, x.length > 3 ? { x } : {}) }; }
    }
    if ((m = /^(\d+)\s*min\s*(einlaufen|einfahren|aufwärmen|zügig gehen)\b(.*)$/.exec(t))) { const x = m[3].replace(/^[\s,–]+/, '').trim(); return { B: Object.assign({ k: 'ein', d: N(m[1]) * 60, z: m[2] === 'zügig gehen' ? 1 : 2 }, m[2] === 'zügig gehen' ? { x: 'zügig gehen' } : x.length > 3 ? { x } : {}) }; }
    if (letzte && (m = /^(\d+)\s*min\s*(auslaufen|ausfahren|ausrollen|austraben|gehen)\b/.exec(t))) return { B: Object.assign({ k: 'aus', d: N(m[1]) * 60, z: 1 }, m[2] === 'gehen' ? { x: 'gehen' } : {}) };
    if ((m = /^die letzten (\d+)(?:–(\d+))?\s*min im Renntempo, dann (\d+)\s*min/.exec(t))) return { B: [{ k: 'haupt', d: N(m[1]) * 60, z: 'r' }, { k: 'aus', d: N(m[3]) * 60, z: 1 }] }; // der untere Wert: So geht die Einheit mit der geplanten Dauer auf
    if ((m = /im Wechsel: (\d+)\s*min knapp über der Schwelle, (\d+)\s*min knapp darunter/.exec(t)) && /^(\d+)\s*×\s*(\d+)\s*min/.test(t)) { const y = /^(\d+)\s*×\s*(\d+)\s*min/.exec(t), an = N(m[1]), un = N(m[2]), P = /dazwischen\s*(\d+)\s*min/.exec(t); return { B: { k: 'haupt', s: N(y[1]), w: Math.max(1, Math.round(N(y[2]) / (an + un))), d: an * 60, z: 4, a: 'ftp', v: 103, b: 106, p: un * 60, pa: 'tempo', pv: 94, sp: P ? N(P[1]) * 60 : 300 } }; }
    if ((m = /^(\d+)(?:–(\d+))?\s*×\s*(\d+(?:,\d+)?)(?:–(\d+))?\s*(min|km|m|s)\b/.exec(t))) {
      const einh = m[5], len = m[4] ? (N(m[3]) + N(m[4])) / 2 : N(m[3]), B = { k: 'haupt', w: N(m[1]), z: zone() };
      if (einh === 'min') B.d = len * 60; else if (einh === 's') B.d = len; else B.m = einh === 'km' ? len * 1000 : len;
      if (/Steigerung|voll aus dem Rollen/.test(t) || (einh === 's' && /zügig/.test(t))) { B.k = 'technik'; B.z = 6; if (sp === 'laufen') B.u = ['steigerung']; }
      if (/bergauf/.test(t) && sp === 'laufen') { B.g = 6; B.z = 5; B.x = 'bergab zurücktraben'; }
      if (/Trittfrequenz \((\d+)\+\)/.test(t)) Object.assign(B, { k: 'technik', c: N(/\((\d+)\+\)/.exec(t)[1]), cb: N(/\((\d+)\+\)/.exec(t)[1]) + 10, z: 2, u: ['schnell'] });
      if (/bei \d+–\d+ U\/min/.test(t)) B.u = ['schwer']; if (/Aero-Position|Rennposition/.test(t)) B.u = ['aero'];
      if (/locker laufen/.test(t)) B.z = 2;
      Object.assign(B, trab(pauseLesen(t, B.d || 0))); ziel(B);
      if (danach && !B.u && !B.x) B.x = danach;
      if (s.typ === 'opener' && sp === 'rad') B.z = 4;
      return { B };
    }
    if ((m = /^(\d+)\s*min am Stück\b/.exec(t))) return { B: ziel({ k: 'haupt', d: N(m[1]) * 60, z: zone() === 2 ? hart : zone() }) };
    if (s.typ === 'test' && (m = /^(\d+)\s*min (so gleichmäßig.*)$/.exec(t))) return { B: { k: 'haupt', d: N(m[1]) * 60, z: 4, a: 'rpe', v: 10, x: m[2] } }; // ein Test hat kein Ziel in Watt – auf der Rolle fährst du ihn frei
    if ((m = /^(\d+)\s*km so schnell/.exec(t))) return { B: { k: 'haupt', m: N(m[1]) * 1000, z: 5, a: 'rpe', v: 9, x: nachsatz(/^(\d+)\s*km so schnell, wie du sie gleichmäßig schaffst/) || undefined } };
    if ((m = /^(\d+)\s*min Lauf-ABC: (.*)$/.exec(t))) return { B: { k: 'technik', d: N(m[1]) * 60, z: 3, u: ['skipping', 'anfersen', 'kniehebe', 'hopser'], x: 'je 2 × 20 m, locker zurückgehen' } };
    if (/^Rest locker/.test(t)) return { rest: true, x: nachsatz(/^Rest locker/) };
    if ((m = /^(\d+)(?:–(\d+))?\s*min\b(.*)$/.exec(t))) {
      const d = (m[2] ? (N(m[1]) + N(m[2])) / 2 : N(m[1])) * 60, x = m[3].replace(/^\s*(gleichmäßig locker|sehr locker|ganz locker|locker|zügig|gleichmäßig|knapp unter der Schwelle|hart)\b/, '').replace(/^[\s,–]+/, '').trim();
      if (/davon die Hälfte im Renntempo/.test(t)) return { B: [{ k: 'haupt', d: d / 2, z: 'r', x: 'die ersten Minuten mit kurzen, schnellen Schritten' }, { k: 'locker', d: d / 2, z: 2 }] };
      const z = zone(), B = ziel({ k: z === 1 && letzte && !erste ? 'aus' : z === 2 && !letzte ? 'locker' : 'haupt', d, z: s.typ === 'lang_berg' ? 2 : z }); if (s.typ === 'lang_berg') { delete B.a; delete B.v; delete B.b; B.z = 2; B.k = 'haupt'; }
      const c = /Trittfrequenz (\d+)–(\d+)/.exec(t); if (c) { B.c = N(c[1]); B.cb = N(c[2]); } else if (x.length > 3) B.x = x.replace(/^mit /, 'mit ');
      if (n === 1) B.k = 'haupt';
      return { B };
    }
    return { x: t };
  }
  function ausPlan(s, D) { // geplante Einheit → Einheit aus Blöcken
    const art = artFuerPlan(s.sport, s.typ, s.min), L = (D.bau || []).filter((t) => t && !/als geplant: /.test(t)), b = [], W = werte();
    let offen = '', restAn = -1, restX = null;
    L.forEach((t, i) => {
      const r = sicher(() => zeileLesen(t, s, D, i, L.length)) || { x: t };
      if (r.rest) { restAn = b.length; restX = r.x; b.push({ k: 'locker', d: 60, z: 2, x: r.x || undefined }); return; }
      if (r.x && !r.B) { if (b.length && i > 0) { const v = b[b.length - 1]; v.x = ((v.x ? v.x + ' · ' : '') + r.x).slice(0, 120); } else offen = r.x; return; }
      (Array.isArray(r.B) ? r.B : [r.B]).forEach((B) => { if (offen) { B.x = (offen + (B.x ? ' · ' + B.x : '')).slice(0, 120); offen = ''; } b.push(B); });
    });
    if (!b.length) b.push({ k: 'haupt', d: s.min * 60, z: s.hart === 2 ? 4 : s.hart === 1 ? 3 : 2, x: offen || undefined });
    const E = { sp: s.sport, art, b: b.map(blockSauber) };
    if (s.sport !== 'schwimmen') { // Lücke zur geplanten Dauer: „Rest locker“ auffüllen, bei „2–3 ×“ so oft, dass es passt
      const S = summe(E, W), fehlt = s.min * 60 - S.s;
      if (restAn >= 0) { const x = 60 + fehlt; if (x >= 180) E.b[restAn].d = Math.round(x / 60) * 60; else E.b.splice(restAn, 1); if (/austraben/.test(restX || '') && E.b[restAn]) delete E.b[restAn].x; }
      else if (fehlt >= 240 && L.length > 1) { const j = E.b[E.b.length - 1].k === 'aus' ? E.b.length - 1 : E.b.length; E.b.splice(j, 0, blockSauber({ k: 'locker', d: Math.round(fehlt / 60) * 60, z: 2 })); } // länger als der Hauptteil: die übrigen Minuten sind locker
      else if (fehlt <= -120 && s.wunsch) { let zu = -fehlt; ['aus', 'ein'].forEach((k) => { const B = E.b.find((x) => x.k === k && x.d); if (B && zu > 0) { const w = Math.min(zu, Math.max(0, B.d - 300)); B.d = Math.round((B.d - w) / 60) * 60; zu -= w; } }); }
    }
    if (D.titel) E.t = D.titel.slice(0, 60);
    return einheitSauber(E);
  }
  function ausEigen(x) { // eigene Einheit (nur Dauer und Gefühl) → ein Block
    const E = { sp: x.sport, art: { laufen: { locker: 'locker', mittel: 'zone3', hart: 'tempo' }, rad: { locker: 'zone2', mittel: 'zone3', hart: 'schwelle' }, schwimmen: { locker: 'locker', mittel: 'grundlage', hart: 'css' } }[x.sport][x.art] || null, b: [{ k: 'haupt', d: x.min * 60, z: { locker: 2, mittel: 3, hart: 4 }[x.art] }] };
    if (x.name) E.t = x.name; return einheitSauber(E);
  }

  /* =====================================================================
     Speicher: Vorlagen und Einheiten – getrennt, jede mit eigener Kopie
     ===================================================================== */
  const VORLAGEN_MAX = 40, EINHEITEN_MAX = 80, TAGE_ZURUECK = 60;
  const plusTage = (d, n) => iso(new Date(Date.parse(d + 'T00:00:00Z') + n * DAY));
  const rein = new Map(); // geprüfte Fassung je Kennung und Stand – der Plan fragt oft
  function lager() {
    const b = (A().state.rechner || {}).baukasten;
    return b && typeof b === 'object' ? { l: Array.isArray(b.l) ? b.l : [], e: b.e && typeof b.e === 'object' && !Array.isArray(b.e) ? b.e : {}, x: Array.isArray(b.x) ? b.x : [] } : { l: [], e: {}, x: [] };
  }
  function geprueft(E) { const k = E && E.id + ':' + E.at; if (!E) return null; if (!rein.has(k)) { if (rein.size > 400) rein.clear(); rein.set(k, einheitSauber(E)); } return rein.get(k); }
  let sendet = null;
  function lagerSetzen(L) { // sofort sichtbar, dann ans Konto; der Server führt den Stand anderer Geräte dazu und antwortet mit dem Ergebnis
    const ab = plusTage(localDate(), -TAGE_ZURUECK), e = {}, x = L.x.filter((y) => Array.isArray(y) && y[1] > Date.now() - 90 * DAY).slice(-120);
    Object.keys(L.e).filter((k) => k.slice(0, 10) >= ab).sort().slice(-EINHEITEN_MAX).forEach((k) => { e[k] = L.e[k]; });
    const B = { v: 1, l: L.l.slice(0, VORLAGEN_MAX), e, x };
    A().setRechner(Object.assign({}, A().state.rechner || {}, { baukasten: B }));
    const ich = {}; sendet = ich;
    return A().api('POST', '/api/rechner', { baukasten: B }).then((r) => {
      if (sendet === ich && r && r.baukasten) A().setRechner(Object.assign({}, A().state.rechner || {}, { baukasten: r.baukasten }));
      return true;
    }).catch((f) => { A().toast('Nicht gespeichert: ' + f.message, 9000, { text: 'Noch einmal', fn: () => lagerSetzen(lager()) }); return false; });
  }
  /* In der Coach-Ansicht und im Beispiel wird nichts gespeichert – dann sagt die Meldung das auch (Version 70.1) */
  const nurHier = () => { const a = A(); return a.coach && a.coach.an && a.coach.an() ? 'Nur in diesem Fenster – die Coach-Ansicht speichert nichts' : a.beispiel && a.beispiel() ? 'Nur in diesem Fenster – im Beispiel wird nichts gespeichert' : null; };
  const vorlagen = (sp) => lager().l.map(geprueft).filter((E) => E && (!sp || E.sp === sp)).sort((a, b) => b.at - a.at);
  const vorlage = (id) => { const E = lager().l.find((x) => x && x.id === id); return E ? kopie(geprueft(E)) : null; };
  function vorlageSichern(E) { // neu oder ersetzt → die gespeicherte Vorlage oder null
    const L = lager(), y = einheitSauber(Object.assign({}, E, { at: Date.now() })); if (!y) return null;
    const da = L.l.some((v) => v.id === y.id);
    if (!da && L.l.length >= VORLAGEN_MAX) { A().toast('Du hast schon ' + VORLAGEN_MAX + ' Vorlagen. Lösch zuerst eine, die du nicht mehr brauchst.', 6000); return null; }
    L.l = [y].concat(L.l.filter((v) => v.id !== y.id)); L.x = L.x.filter((z) => z[0] !== y.id);
    lagerSetzen(L); return y;
  }
  const vorlageNeu = (E) => vorlageSichern(Object.assign(kopie(E), { id: neueId(), t: titelVon(E) }));
  function vorlageWeg(id) { const L = lager(), E = L.l.find((v) => v.id === id); L.l = L.l.filter((v) => v.id !== id); L.x = L.x.concat([[id, Date.now()]]); lagerSetzen(L); return E ? kopie(E) : null; }
  function einheitSetzen(key, E) { // Ablauf einer Einheit im Plan – null: zurück zum Plan
    const L = lager(); L.e = Object.assign({}, L.e);
    if (E) { const y = einheitSauber(Object.assign({}, E, { at: Date.now() })); if (!y) return null; L.e[key] = y; L.x = L.x.filter((z) => z[0] !== key); lagerSetzen(L); return y; }
    if (!L.e[key]) return null; const alt = L.e[key]; delete L.e[key]; L.x = L.x.concat([[key, Date.now()]]); lagerSetzen(L); return kopie(alt);
  }
  const einheit = (key) => { const E = lager().e[key]; return E ? kopie(geprueft(E)) : null; };
  function einheitenVerschieben(paare) { // Tage im Plan getauscht ([[Tag, Tag], …]): die Abläufe wandern mit
    const L = lager(), nach = new Map(), e = {}, weg = []; paare.forEach(([x, y]) => { nach.set(x, y); nach.set(y, x); }); let n = 0;
    Object.keys(L.e).forEach((k) => { const z = nach.get(k.slice(0, 10)); if (z) { e[z + k.slice(10)] = Object.assign({}, L.e[k], { at: Date.now() }); weg.push(k); n++; } });
    if (!n) return; Object.keys(L.e).forEach((k) => { if (!weg.includes(k) && !e[k]) e[k] = L.e[k]; });
    L.e = e; L.x = L.x.filter((z) => !e[z[0]]).concat(weg.filter((k) => !e[k]).map((k) => [k, Date.now()])); lagerSetzen(L);
  }
  function einheitenWeg(passt) { const L = lager(), K = Object.keys(L.e).filter(passt); if (!K.length) return; L.e = Object.assign({}, L.e); K.forEach((k) => delete L.e[k]); L.x = L.x.concat(K.map((k) => [k, Date.now()])); lagerSetzen(L); }
  function einheitenZwischen(von, bis) { // für eine Planwoche → { E: { Schlüssel: Einheit }, sig } oder null
    const e = lager().e, K = Object.keys(e).filter((k) => k.slice(0, 10) >= von && k.slice(0, 10) <= bis).sort(); if (!K.length) return null;
    const E = {}; K.forEach((k) => { const y = geprueft(e[k]); if (y) E[k] = y; });
    return { E, sig: K.map((k) => k + ':' + e[k].at).join(',') };
  }

  /* ---------- Für den Plan ---------- */
  function planTyp(E, S, h) { // der Typ, mit dem Plan, Belastung und Auswertung weiterrechnen
    const x = artVon(E.sp, E.art) || {}, z = S.zonen, sw = E.sp === 'schwimmen';
    if (E.art === 'long') return z.r ? 'lang_renn' : E.sp === 'rad' && E.b.some((B) => B.g) ? 'lang_berg' : E.sp === 'laufen' && z[3] ? 'lang_progressiv' : 'lang';
    if (h === 2 && x.i === 0) return (z[5] || 0) + (z[6] || 0) > (z[4] || 0) ? (sw ? 'sprint' : 'vo2') : sw ? 'css' : 'schwelle';
    if (h === 0 && x.i === 2 && !['opener', 'test'].includes(x.pt)) return sw ? 'technik' : 'locker';
    if (E.art === 'locker' && E.sp === 'laufen' && z[6]) return 'steiger';
    return x.pt || 'locker';
  }
  function fuerPlan(E) { const S = summe(E), h = haerte(E, S), typ = planTyp(E, S, h); return { typ, min: zwischen(S.min, 5, 720), hart: h, lang: /^lang/.test(typ), q: h === 2, if: +S.if.toFixed(3), tss: S.tss, lauf: S.s ? S.lauf_s / S.s : 0 }; }
  function farbArt(E, S) { // Art für Farbe und Zielgefühl, in den Worten des Plans
    const z = S.zonen, x = artVon(E.sp, E.art) || {}; if (x.pt === 'test') return 'test';
    if ((z[5] || 0) + (z[6] || 0) >= 180) return 'hart'; if ((z[4] || 0) >= 240) return E.b.some((B) => B.a === 'ftp' && mitte(B) >= 87 && mitte(B) <= 94.5) ? 'sweetspot' : 'schwelle';
    if ((z.r || 0) >= 300) return 'renn'; return (z[3] || 0) >= 300 || z[4] ? 'mittel' : 'locker';
  }
  function spitze(E) { const W = werte(), L = E.b.filter((B) => B.k === 'haupt' || B.k === 'technik'), M = L.length ? L : E.b; return M.slice().sort((x, y) => intensitaet(y, E.sp, W) - intensitaet(x, E.sp, W))[0]; }
  function beschreiben(E) { // wie plan.js „beschreiben“ – aus Blöcken
    const W = werte(), S = summe(E, W), x = artVon(E.sp, E.art) || {}, B = spitze(E), Zi = B ? zielTxt(B, E.sp, W) : null;
    return { titel: titelVon(E), art: farbArt(E, S), bau: E.b.map((b) => zeile(b, E.sp, W)), warum: x.w || '', quelle: x.q || '', tipp: x.t || '', link: null, km: E.sp === 'schwimmen' ? Math.round(S.m / 25) * 25 : undefined,
      ziele: Zi ? [[B.k === 'technik' ? null : ZNAME(B.z, sportVon(B, E.sp)), Zi.kurz, Zi.lang].filter(Boolean).join(' · ')] : [], notiz: E.n || '' };
  }
  const HOEHE = { 1: 0.3, 2: 0.45, 3: 0.62, 4: 0.82, 5: 0.96, 6: 1, r: 0.72 };
  function form(E) { // Abschnitte für das Diagramm „Form der Einheit“ (plan.js) – beim Schwimmen in Metern
    const W = werte(), R = [], sw = E.sp === 'schwimmen', S = summe(E, W);
    E.b.forEach((B, i) => {
      const s = S.bloecke[i], an = sw ? Math.max(0.25, s.m1 / 100) : s.s1 / 60, w = B.w || 1, se = B.s || 1, hoch = B.k === 'haupt' && B.z !== 1 && B.z !== 2;
      const ab = sw ? 0 : (B.p || 0) / 60, txt = sw ? nf(Math.round(s.m1)) + ' m' : s.s1 >= 60 ? String(Math.round(s.s1 / 6) / 10).replace('.', ',') + '′' : Math.round(s.s1) + '″', viele = w * se > 26;
      for (let q1 = 0; q1 < se; q1++) {
        if (viele) R.push({ min: (an + ab) * w, h: HOEHE[B.z] * 0.92, t: q1 === 0 ? w + ' × ' + txt : '', hoch });
        else for (let k = 0; k < w; k++) {
          if (B.pa === 'tempo' && ab) R.push({ min: ab, h: 0.68, t: '', hoch: true });
          R.push({ min: an, h: HOEHE[B.z] || 0.45, t: k === 0 && q1 === 0 ? (w > 1 && sw ? w + ' × ' + txt : txt) : '', hoch });
          if (ab && B.pa !== 'tempo' && k < w - 1) R.push({ min: ab, h: B.pa === 'steh' || B.pa === 'geh' ? 0.12 : 0.26, t: '', hoch: false });
        }
        if (B.sp && q1 < se - 1 && !sw) R.push({ min: B.sp / 60, h: 0.2, t: '', hoch: false });
      }
      if (B.np && !sw) R.push({ min: B.np / 60, h: 0.18, t: '', hoch: false });
    });
    return R;
  }

  /* ---------- Hinweise: was deine Daten zu dieser Einheit sagen ----------
     Grenzen aus Daniels’ Running Formula (Anteil der Wochenkilometer), der Sprung gegenüber deinem längsten Lauf der letzten
     30 Tage (plan.js, laufSprung) und die Verpflegung nach Dauer. Farbe: red Problem · yellow aufpassen · blue gut zu wissen */
  function wochenKm() { const L = (rowsOf('lauf_wochen') || []).filter((w) => !w.aktuell).slice(-4), n = L.filter((w) => w.km > 0).length; return n >= 2 ? L.reduce((x, w) => x + +w.km, 0) / L.length : null; }
  function hinweise(E, datum) {
    const W = werte(), S = summe(E, W), H = [], PL = window.tfPlan || {}, km = (zz) => E.b.reduce((x, B, i) => x + (sportVon(B, E.sp) === 'laufen' && zz.includes(B.z) ? S.bloecke[i].m : 0), 0) / 1000;
    if (E.sp === 'laufen') {
      const wk = wochenKm(), z5 = km([5]), z6 = km([6]), z4 = km([4]), pct = (x) => Math.round((x / wk) * 100);
      if (z5 > 10) H.push(['red', nf(z5, 1) + ' km in Zone 5: Daniels rät zu höchstens 10 km in einer Einheit.', Q.dan]);
      else if (wk && z5 / wk > 0.08) H.push(['yellow', nf(z5, 1) + ' km in Zone 5 sind ' + pct(z5) + ' % deiner Wochenkilometer (' + nf(wk, 0) + ' km). Daniels rät zu höchstens 8 %.', Q.dan]);
      if (z6 > 2 && wk && z6 / wk > 0.05) H.push(['yellow', nf(z6, 1) + ' km in Zone 6 sind ' + pct(z6) + ' % deiner Wochenkilometer. Daniels rät zu höchstens 5 %.', Q.dan]);
      if ((S.zonen[4] || 0) > 1860) H.push(['yellow', Math.round(S.zonen[4] / 60) + ' Minuten an der Schwelle – Daniels hält 30 Minuten in einer Einheit für genug.', Q.dan]);
      else if (wk && z4 / wk > 0.12) H.push(['blue', nf(z4, 1) + ' km an der Schwelle sind ' + pct(z4) + ' % deiner Wochenkilometer. Als Richtwert gelten 10 %.', Q.dan]);
      if (S.min > 150) H.push(['yellow', 'Länger als 150 Minuten: Danach steigt vor allem die Belastung für Sehnen und Knochen.', Q.dan]);
      const sp = PL.laufSprung ? sicher(() => PL.laufSprung(datum || localDate(), S.min)) : null; if (sp) H.push([sp.pct > 30 ? 'red' : 'yellow', sp.text, sp.quelle]);
    }
    if (E.sp !== 'schwimmen' && S.min >= 75) { const v = PL.verpflegung ? sicher(() => PL.verpflegung(E.sp, S.min)) : ''; if (v) H.push(['blue', v, Q.jeu]); }
    if (E.b.some((B) => (B.u || []).includes('sprunglauf'))) H.push(['yellow', 'Sprunglauf belastet Waden und Achillessehnen stark – nur ausgeruht und beschwerdefrei.', '']);
    if (E.sp === 'schwimmen' && S.m > 6000) H.push(['yellow', nf(Math.round(S.m / 100) * 100) + ' m sind viel für eine Einheit – auf Schultern und Technik achten.', '']);
    if (!W.echt[E.sp]) H.push(['blue', 'Die Zielwerte sind Richtwerte. Mit deinen ' + { laufen: 'Schwellen-Tempos', rad: 'Watt an der Schwelle (FTP)', schwimmen: 'CSS-Zeiten' }[E.sp] + ' im Athletenprofil passen sie zu dir.', '', 'profil/athlet']);
    return H;
  }
  const hinweisListe = (H) => (H.length ? el('ul', { class: 'tf-bk-hinweise' }, ...H.map(([f, t, qu, weg]) => { const li = el('li', { class: 'tf-bk-h-' + f }, el('span', { text: nb(t) }), qu ? el('small', { text: qu }) : null); if (weg) { const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Athletenprofil öffnen'); b.addEventListener('click', () => T.geh(weg)); li.appendChild(b); } return li; })) : null);

  /* ---------- Bausteine der Oberfläche ---------- */
  const knopf = (text, cls, fn, icon) => { const b = el('button', { type: 'button', class: 'tf-btn' + (cls ? ' ' + cls : '') }, icon ? svgIco(icon) : null, icon ? ' ' + text : text); b.addEventListener('click', fn); return b; };
  const blatt = (n) => { if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(n); };
  const blattZu = () => { if (window.tfWissen) tfWissen.schliessen(); };
  const blattKopf = (t, sub) => [el('h2', { class: 'tf-blatt-titel', id: 'sheet-titel', text: t }), sub ? el('p', { class: 'tf-blatt-sub', text: sub }) : null];
  const zone = (z) => el('span', { class: 'tf-bk-z', style: '--c:var(--tf-' + (ZFARBE[z] || 'gray') + ')', 'aria-hidden': 'true', text: z === 'r' ? 'R' : String(z) });
  function diagramm(E) { const P = window.tfPlan, R = sicher(() => form(E)); if (!P || !P.formChart || !R || !R.length) return null; return el('div', { class: 'tf-form-box' }, P.formChart(R, { art: farbArt(E, summe(E)) }, { sport: E.sp })); }
  function zonenBand(S) { // Zeit je Zone als ein Balken mit Legende
    const ges = Object.values(S.zonen).reduce((x, y) => x + y, 0) || 1, K = [1, 2, 3, 4, 5, 6, 'r'].filter((z) => (S.zonen[z] || 0) >= 20);
    return el('div', { class: 'tf-bk-band' }, el('div', { class: 'tf-bk-band-b', role: 'img', 'aria-label': 'Zeit je Zone: ' + K.map((z) => (z === 'r' ? 'Renntempo' : 'Zone ' + z) + ' ' + Math.round(S.zonen[z] / 60) + ' Minuten').join(', ') }, ...K.map((z) => el('i', { style: 'flex:' + (S.zonen[z] / ges).toFixed(4) + ';--c:var(--tf-' + ZFARBE[z] + ')' }))),
      el('div', { class: 'tf-bk-band-l' }, ...K.map((z) => el('span', null, el('i', { style: '--c:var(--tf-' + ZFARBE[z] + ')' }), (z === 'r' ? 'Renntempo ' : 'Zone ' + z + ' '), el('b', { class: 'num', text: zeitTxt(Math.round(S.zonen[z] / (S.zonen[z] >= 60 ? 60 : 5)) * (S.zonen[z] >= 60 ? 60 : 5)) })))));
  }
  const kennzahlen = (E, S) => el('div', { class: 'tf-kv tf-bk-kv' }, ...[
    ['Dauer', S.min >= 60 ? hmin(S.min * 60) : String(S.min), S.min >= 60 ? 'h' : 'min'],
    E.sp === 'schwimmen' ? ['Strecke', nf(Math.round(S.m / 25) * 25), 'm'] : ['Strecke', nf(S.m / 1000, 1), 'km'],
    ['Belastung', String(S.tss), 'TSS']].map(([l, v, u]) => el('div', null, el('small', { text: l }), el('span', { class: 'num', text: v }), el('span', { class: 'tf-u', text: u }))));
  function blockListe(E) { // der Ablauf zum Lesen
    const W = werte();
    return el('ol', { class: 'tf-bk-liste' }, ...E.b.map((B) => { const Zi = zielTxt(B, E.sp, W), U = uebungen(B, E.sp), zus = zusatzTxt(B, E.sp), p = pauseTxt(B, E.sp), sp = sportVon(B, E.sp);
      return el('li', null, zone(B.z), el('span', { class: 'tf-bk-t' }, el('b', { text: nb(menge(B, E.sp) + (U.length ? ' ' + U.join(', ') : '')) }),
        el('small', { text: nb([(B.l ? 'Laufen · ' : '') + ROLLE[sp][B.k], Zi.kurz + (Zi.lang ? ' (' + Zi.lang + ')' : ''), p ? (sp === 'schwimmen' ? p : 'Pause: ' + p) : null, B.sp ? 'Serienpause ' + zeitTxt(B.sp) : null, B.np ? 'danach ' + zeitTxt(B.np) + ' Pause' : null].concat(zus).filter(Boolean).join(' · ')) }),
        B.x ? el('small', { class: 'tf-bk-x', text: B.x }) : null)); }));
  }

  /* =====================================================================
     Katalog: Sportart → Ziel → Einheit
     ===================================================================== */
  const K = { sport: null, ziel: 'alle', dauer: 'alle', int: 'alle', such: '' };
  try { Object.assign(K, JSON.parse(sessionStorage.getItem('tf:katalog') || '{}')); } catch (e) { /* egal */ }
  const merkeFilter = () => { try { sessionStorage.setItem('tf:katalog', JSON.stringify(K)); } catch (e) { /* egal */ } };
  const DAUER = [['alle', 'Jede Dauer'], ['45', 'Bis 45 min'], ['75', '45–75 min'], ['120', '75 min–2 h'], ['999', 'Über 2 h']];
  const INT = [['alle', 'Jede Intensität'], ['0', 'Locker'], ['1', 'Mittel'], ['2', 'Hart']];
  const dauerPasst = (min) => K.dauer === 'alle' || (K.dauer === '45' ? min <= 45 : K.dauer === '75' ? min > 45 && min <= 75 : K.dauer === '120' ? min > 75 && min <= 120 : min > 120);
  const glatt = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/(\d)\.(?=\d{3})/g, '$1');
  function auswahl(id, name, L, wert, fn, cls) { const s = el('select', { class: 'tf-input' + (cls ? ' ' + cls : ''), id: id || null, 'aria-label': name }, ...L.map(([v, t]) => { const o = el('option', { value: v, text: t }); if (String(v) === String(wert)) o.selected = true; return o; })); s.addEventListener('change', () => fn(s.value)); return s; }
  function waisen() { // bearbeitete Einheiten, deren Stelle es im Plan nicht mehr gibt (Plan neu gebaut oder gelöscht) → [[Schlüssel, Einheit]]
    const P = window.tfPlan, e = lager().e, h = localDate(); if (!P || !P.gibtEs) return [];
    return Object.keys(e).filter((k) => k.slice(0, 10) >= h && !sicher(() => P.gibtEs(k.slice(0, 10), k), true)).sort().map((k) => [k, geprueft(e[k])]).filter((x) => x[1]);
  }
  function katalogZeile(E, titel, sub, weg, extra) {
    const S = summe(E), B = spitze(E), b = el('button', { type: 'button', class: 'tf-zeile tf-bk-zeile' }, zone(B ? B.z : 2), el('span', { class: 'tf-zeile-t' }, el('b', { text: titel }), el('small', { text: sub })), el('span', { class: 'tf-reihe-w', text: dauerTxt(S.min) }), svgIco('i-chev'));
    b.lastChild.classList.add('tf-chev'); if (extra) Object.keys(extra).forEach((k) => b.setAttribute(k, extra[k]));
    b.addEventListener('click', () => T.geh(weg)); return b;
  }
  function passendeForm(x, niv) { // die erste Vorlage, deren Dauer zum Filter passt
    for (const f of x.f) { const E = ausKatalog(x, f[0], niv); if (dauerPasst(summe(E).min)) return E; }
    return null;
  }
  function katalogSeite() {
    const box = $('#bibliothek-box'); if (!box) return;
    const Sp = T.sportarten ? T.sportarten() : AUSDAUER, sicht = Object.keys(SPORT).filter((id) => !AUSDAUER.includes(id) || Sp.includes(id));
    if (!sicht.includes(K.sport)) K.sport = sicht[0];
    T.kopf({ titel: 'Trainingskatalog', sub: ANZAHL_ARTEN + ' Trainingsarten, ' + ANZAHL_VORLAGEN + ' Vorlagen in vier Stufen' });
    const teile = [], seg = el('div', { class: 'tf-seg tf-bk-sport', role: 'group', 'aria-label': 'Sportart' });
    sicht.forEach((id) => { const b = el('button', { type: 'button', 'aria-pressed': String(id === K.sport), 'data-sport': id }, SPORT[id][0]); b.addEventListener('click', () => { K.sport = id; merkeFilter(); katalogSeite(); }); seg.appendChild(b); });
    teile.push(seg);
    if (!AUSDAUER.includes(K.sport)) { box.replaceChildren(el('div', { class: 'tf-hub tf-bib-hub' }, ...teile, ...altTeil(K.sport))); return; }
    const niv = meineStufe(), such = el('input', { type: 'search', class: 'tf-input tf-bk-such', id: 'katalog-suche', placeholder: 'Suchen', 'aria-label': 'Im Katalog suchen', value: K.such, autocomplete: 'off', enterkeyhint: 'search' });
    const ziele = el('div', { class: 'tf-chipset tf-bk-ziele', role: 'group', 'aria-label': 'Trainingsziel' });
    const Z = ['alle'].concat(Object.keys(ZIEL).filter((z) => KATALOG[K.sport].some((x) => x.z === z))); if (!Z.includes(K.ziel)) K.ziel = 'alle';
    Z.forEach((z) => { const b = el('button', { type: 'button', 'aria-pressed': String(K.ziel === z), 'data-ziel': z }, z === 'alle' ? 'Alle Ziele' : ZIEL[z]); b.addEventListener('click', () => { K.ziel = z; merkeFilter(); $$('button', ziele).forEach((y) => y.setAttribute('aria-pressed', String(y === b))); listen(); }); ziele.appendChild(b); });
    const filter = el('div', { class: 'tf-bk-filter' },
      auswahl('katalog-stufe', 'Stufe', NIV.map((t, i) => [i, t]), niv, (v) => { try { localStorage.setItem('tf:stufe', v); } catch (e) { /* egal */ } listen(); }),
      auswahl('katalog-dauer', 'Dauer', DAUER, K.dauer, (v) => { K.dauer = v; merkeFilter(); listen(); }),
      auswahl('katalog-intensitaet', 'Intensität', INT, K.int, (v) => { K.int = v; merkeFilter(); listen(); }));
    const erg = el('div', { class: 'tf-bk-erg', id: 'katalog-liste', 'aria-live': 'polite' });
    such.addEventListener('input', () => { K.such = such.value; merkeFilter(); listen(); });
    function listen() {
      const n = meineStufe(), sp = K.sport, w = glatt(K.such.trim()), out = [], hier = imPlan();
      const passt = (x, E, min) => (K.ziel === 'alle' || x.z === K.ziel) && (K.int === 'alle' || String(haerte(E, summe(E))) === K.int) && dauerPasst(min);
      const V = vorlagen(sp).filter((E) => { const x = artVon(sp, E.art) || {}; return passt(x, E, summe(E).min) && (!w || glatt(titelVon(E) + ' ' + x.n + ' ' + kern(E)).includes(w)); });
      const eigen = el('div', { class: 'tf-links' });
      if (!w) { const b = el('button', { type: 'button', class: 'tf-zeile', id: 'katalog-neu' }, el('span', { class: 'tf-zeile-ico' }, svgIco('i-plus')), el('span', { class: 'tf-zeile-t' }, el('b', { text: 'Eigene Einheit bauen' }), el('small', { text: 'Leer anfangen, Block für Block' })), svgIco('i-chev')); b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => editorOeffnen({ art: 'neu' }, { sp, art: { laufen: 'locker', rad: 'zone2', schwimmen: 'locker' }[sp], b: sp === 'schwimmen' ? [{ k: 'ein', m: 200, z: 2 }, { k: 'haupt', w: 4, m: 100, z: 3, p: 20, pa: 'steh' }, { k: 'aus', m: 100, z: 1 }] : [{ k: 'ein', d: 900, z: 2 }, { k: 'haupt', w: 4, d: 180, z: 4, p: 120, pa: sp === 'rad' ? 'roll' : 'trab' }, { k: 'aus', d: 600, z: 1 }] })); eigen.appendChild(b); }
      V.forEach((E) => { const x = artVon(sp, E.art); eigen.appendChild(katalogZeile(E, titelVon(E), kern(E) + (x && E.t !== x.n ? ' · ' + x.n : ''), 'training/bibliothek/v-' + E.id, { 'data-vorlage': E.id })); });
      if (eigen.children.length) out.push(el('h2', { class: 'tf-hub-sek', text: V.length ? 'Meine Vorlagen' : 'Deine Einheiten' }), eigen);
      const WA = w ? [] : waisen().filter(([, E]) => E.sp === sp);
      if (WA.length) out.push(el('h2', { class: 'tf-hub-sek', text: 'Ohne Platz im Plan' }), el('p', { class: 'tf-note', text: 'Dein Plan hat sich geändert. Leg diese Einheiten neu hinein oder lösch sie.' }), el('div', { class: 'tf-links' }, ...WA.map(([k, E]) => katalogZeile(E, titelVon(E), kern(E) + ' · war am ' + +k.slice(8, 10) + '.' + +k.slice(5, 7) + '.', 'training/bibliothek/e-' + E.id, { 'data-waise': E.id }))));
      let treffer = 0;
      GRUPPE[sp].forEach(([g, name]) => {
        const Z2 = KATALOG[sp].filter((x) => x.g === g).map((x) => { const E = passendeForm(x, n); return E && passt(x, E, summe(E).min) && (!w || glatt([x.n, x.k, ZIEL[x.z], kern(E)].concat(x.f.map((f) => f[1])).join(' ')).includes(w)) ? [x, E] : null; }).filter(Boolean);
        if (!Z2.length) return; treffer += Z2.length;
        out.push(el('h2', { class: 'tf-hub-sek', text: name }), el('div', { class: 'tf-links' }, ...Z2.map(([x, E]) => katalogZeile(E, x.n, x.k + (hier[x.id] ? ' · im Plan am ' + hier[x.id] : ''), 'training/bibliothek/' + sp + '-' + x.id, { 'data-art': x.id }))));
      });
      if (treffer && !w) { const b = el('button', { type: 'button', class: 'tf-zeile', id: 'katalog-zonen' }, el('span', { class: 'tf-zeile-ico' }, svgIco('i-info')), el('span', { class: 'tf-zeile-t' }, el('b', { text: 'Was die Zonen heißen' }), el('small', { text: 'Mit Gefühl und deinen Werten' })), svgIco('i-chev')); b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => zonenBlatt(sp)); out.push(el('h2', { class: 'tf-hub-sek', text: 'Erklärt' }), el('div', { class: 'tf-links' }, b)); }
      if (!treffer && !V.length) { const b = knopf('Filter zurücksetzen', '', () => { Object.assign(K, { ziel: 'alle', dauer: 'alle', int: 'alle', such: '' }); merkeFilter(); katalogSeite(); }); out.push(el('div', { class: 'tf-bk-leer' }, el('p', { class: 'tf-note', text: 'Dazu passt keine Einheit. Nimm einen Filter heraus oder wähl eine andere Stufe.' }), b)); }
      erg.replaceChildren(...out);
    }
    listen();
    box.replaceChildren(el('div', { class: 'tf-hub tf-bib-hub' }, ...teile, such, ziele, filter, erg));
  }
  function imPlan() { // Trainingsart → Wochentag, an dem sie diese Woche im Plan steht
    const out = {}, PLN = window.tfPlan; if (!PLN || !PLN.tag) return out;
    const h = localDate(), wd = (new Date(h + 'T00:00:00Z').getUTCDay() + 6) % 7;
    for (let d = wd; d < 7; d++) (sicher(() => PLN.tag(plusTage(h, d - wd))) || []).forEach((s) => { if (!s || s.sport !== K.sport) return; const id = s.ablauf ? s.ablauf.E.art : s.eigen ? null : artFuerPlan(s.sport, s.typ, s.min); if (id && !out[id]) out[id] = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][d]; });
    return out;
  }

  /* ---------- Eine Trainingsart oder eine eigene Vorlage ansehen ---------- */
  const D0 = { form: {} }; // gewählte Vorlage je Trainingsart (nur in dieser Sitzung)
  function einheitSeite(rest) {
    const box = $('#bibliothek-box'); if (!box) return;
    const eig = /^v-([a-z0-9]{8})$/.exec(rest), wm = /^e-([a-z0-9]{8})$/.exec(rest), WE = wm ? waisen().find(([, E]) => E.id === wm[1]) : null, m = /^(laufen|rad|schwimmen)-([a-z0-9_]+)$/.exec(rest), x = m ? artVon(m[1], m[2]) : null, V = eig ? vorlage(eig[1]) : WE ? kopie(WE[1]) : null;
    if (!x && !V) { box.replaceChildren(el('p', { class: 'tf-empty', text: 'Diese Einheit gibt es nicht mehr.' }), knopf('Zum Katalog', '', () => T.geh('training/bibliothek'))); return; }
    const art = x || artVon(V.sp, V.art); let niv = meineStufe();
    const f0 = x ? art.f.find((f) => f[0] === D0.form[art.sp + art.id]) || art.f.find((f) => { const E = ausKatalog(art, f[0], niv); return dauerPasst(summe(E).min); }) || art.f[0] : null;
    let form0 = f0 ? f0[0] : null;
    const hol = () => (V ? V : ausKatalog(art, form0, niv));
    T.kopf({ titel: V ? titelVon(V) : art.n, sub: V ? (WE ? 'Ohne Platz im Plan · ' : 'Deine Vorlage · ') + art.n : art.k });
    const kopf = el('div', { class: 'tf-bk-wahl' }), inh = el('div', { class: 'tf-bk-inhalt' });
    const karte = el('article', { class: 'tf-card tf-bk-karte', 'data-ebene': 'offen' }, kopf, inh);
    if (x) {
      if (art.f.length > 1) { const ch = el('div', { class: 'tf-chipset', role: 'group', 'aria-label': 'Vorlage' }); art.f.forEach((f) => { const b = el('button', { type: 'button', 'aria-pressed': String(f[0] === form0), 'data-form': f[0] }, f[1]); b.addEventListener('click', () => { form0 = f[0]; D0.form[art.sp + art.id] = form0; $$('button', ch).forEach((y) => y.setAttribute('aria-pressed', String(y === b))); malen(); }); ch.appendChild(b); }); kopf.appendChild(ch); }
      kopf.appendChild(auswahl('einheit-stufe', 'Stufe', NIV.map((t, i) => [i, 'Stufe: ' + t]), niv, (v) => { niv = +v; try { localStorage.setItem('tf:stufe', v); } catch (e) { /* egal */ } malen(); }));
    }
    function malen() {
      const E = hol(), S = summe(E), f = x ? art.f.find((y) => y[0] === form0) : null;
      const akt = el('div', { class: 'tf-form-actions tf-bk-akt' }, knopf('In den Plan', 'tf-btn-primary', () => inDenPlan(E, WE ? () => einheitSetzen(WE[0], null) : null, WE ? () => { einheitSetzen(WE[0], E); T.neu(); } : null), 'i-cal'), knopf('Anpassen', '', () => editorOeffnen(V && !WE ? { art: 'vorlage', id: V.id } : { art: 'neu', von: art.sp + '.' + art.id }, E), 'i-sliders'), knopf('Drucken', '', () => druckOeffnen(E), 'i-print'));
      if (WE) akt.append(knopf('Als Vorlage sichern', 'tf-btn-plain', () => { const v = vorlageNeu(E); if (v) { einheitSetzen(WE[0], null); T.geh('training/bibliothek/v-' + v.id, { ersetzen: true }); } }), knopf('Löschen', 'tf-btn-plain tf-btn-danger', () => { einheitSetzen(WE[0], null); T.zurueck(); A().toast('Einheit gelöscht', 6000, { text: 'Rückgängig', fn: () => { einheitSetzen(WE[0], E); T.neu(); } }); }));
      else if (V) akt.append(knopf('Duplizieren', 'tf-btn-plain', () => { const y = vorlageSichern(Object.assign(kopie(V), { id: neueId(), t: ('Kopie von ' + titelVon(V)).slice(0, 60) })); if (y) { T.geh('training/bibliothek/v-' + y.id, { ersetzen: true }); A().toast('Dupliziert'); } }),
        knopf('Löschen', 'tf-btn-plain tf-btn-danger', () => { const alt = vorlageWeg(V.id); T.zurueck(); A().toast('Vorlage gelöscht', 6000, { text: 'Rückgängig', fn: () => { if (alt) { vorlageSichern(alt); T.neu(); } } }); }));
      wozuMalen(E); inh.replaceChildren(...[f && f[3] ? el('p', { class: 'tf-bk-satz', text: f[3] }) : null, E.n ? el('p', { class: 'tf-bk-satz', text: E.n }) : null, diagramm(E), kennzahlen(E, S), blockListe(E), akt].filter(Boolean));
    }
    /* Wozu, Übungen, Hinweise – mit jeder Vorlage und Stufe neu, sie hängen am Ablauf (bis Version 70 blieben die der ersten Vorlage stehen) */
    const wozu = el('article', { class: 'tf-card tf-bk-karte', 'data-ebene': 'offen' });
    function wozuMalen(E) {
      const H = hinweise(E), U = [...new Set(E.b.flatMap((B) => (B.u || []).map((u) => sportVon(B, art.sp) + ':' + u)))].map((k) => k.split(':')).filter(([s, u]) => UEBUNG[s] && UEBUNG[s][u]), wi = art.wi && window.tfWissen && tfWissen.begriff ? tfWissen.begriff(art.wi) : null, lex = wi ? el('button', { type: 'button', class: 'tf-gym-link' }, 'Mehr dazu im Lexikon: ' + wi.name) : null;
      if (lex) lex.addEventListener('click', () => tfWissen.zeige(art.wi));
      wozu.replaceChildren(...[el('h2', { class: 'tf-h3', text: 'Wozu' }), el('p', { class: 'tf-bk-text', text: art.w }), art.t ? el('p', { class: 'tf-pl-tipp' }, svgIco('i-info'), el('span', { text: nb(art.t) })) : null,
        U.length ? el('h2', { class: 'tf-h3', text: U.length > 1 ? 'Die Übungen' : 'Die Übung' }) : null, U.length ? el('dl', { class: 'tf-bk-uebungen' }, ...U.flatMap(([s, u]) => [el('dt', { text: UEBUNG[s][u][0] }), el('dd', { text: UEBUNG[s][u][1] })])) : null,
        H.length ? el('h2', { class: 'tf-h3', text: 'Für dich' }) : null, H.length ? hinweisListe(H) : null, art.q ? el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: art.q })) : null, lex].filter(Boolean));
    }
    malen();
    box.replaceChildren(el('div', { class: 'tf-bk-seite' }, karte, wozu));
  }

  /* ---------- In den Plan legen: Tag wählen, dazu oder statt ---------- */
  function inDenPlan(E, fertig, wieder) { // fertig: läuft nach dem Eintragen · wieder: holt nach „Rückgängig“ zurück, woraus die Einheit kam (Entwurf, Einheit ohne Platz)
    const P = window.tfPlan;
    if (!P || !P.hat || !P.hat()) { frage({ titel: 'Noch kein Trainingsplan', text: 'Eine Einheit braucht einen Plan, in dem sie stehen kann. Leg erst einen an – vier Fragen, zwei Minuten.', ja: 'Plan anlegen', nein: 'Später' }).then((ja) => { if (ja) T.geh('training/plan'); }); return; }
    const TAGE = sicher(() => P.tageAb(localDate(), 21)) || []; if (!TAGE.length) { A().toast('Dein Plan hat keine kommenden Tage mehr.'); return; }
    let tag = (TAGE.find((t) => t.E.some((e) => e.sport === E.sp && e.frei)) || TAGE[0]).datum, statt = null;
    const S = summe(E), WTL = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], tage = el('div', { class: 'tf-bk-tage', role: 'radiogroup', 'aria-label': 'Tag' }), wie = el('div', { class: 'tf-bk-wie', role: 'radiogroup', 'aria-label': 'Dazu oder statt' }), ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'inplan-ok' }, 'Eintragen');
    TAGE.forEach((t) => { const wd = (new Date(t.datum + 'T00:00:00Z').getUTCDay() + 6) % 7, b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(t.datum === tag), 'data-tag': t.datum, class: 'tf-bk-tag' }, el('small', { text: t.datum === localDate() ? 'Heute' : WTL[wd] }), el('b', { class: 'num', text: +t.datum.slice(8, 10) + '.' }), el('span', { class: 'tf-bk-tag-p' }, ...t.E.slice(0, 3).map((e) => el('i', { style: '--c:var(--tf-' + ((SPORT[e.sport] || [0, 0, 'gray'])[2]) + ')' }))));
      b.addEventListener('click', () => { tag = t.datum; $$('button', tage).forEach((y) => y.setAttribute('aria-checked', String(y === b))); neu(); }); tage.appendChild(b); });
    function neu() {
      const t = TAGE.find((y) => y.datum === tag), L = t.E.filter((e) => e.sport === E.sp && e.frei); statt = L.length ? L[0].key : null;
      const O = L.map((e) => [e.key, 'Statt „' + e.titel + '“', dauerTxt(e.min) + (e.eigen ? ' · eigene Einheit' : ' · aus dem Plan')]).concat([[null, L.length ? 'Zusätzlich' : 'Eintragen', L.length ? 'Beide Einheiten bleiben stehen' : t.E.length ? 'Neben ' + t.E.map((e) => e.titel).join(' und ') : 'Der Tag ist bisher frei']]);
      wie.replaceChildren(...O.map(([key, a, b1]) => { const b = el('button', { type: 'button', role: 'radio', class: 'tf-bk-option', 'aria-checked': String(key === statt), 'data-statt': key || '' }, el('span', { class: 'tf-bk-punkt', 'aria-hidden': 'true' }), el('span', null, el('b', { text: a }), el('small', { text: b1 }))); b.addEventListener('click', () => { statt = key; $$('button', wie).forEach((y) => y.setAttribute('aria-checked', String(y === b))); }); return b; }));
    }
    ok.addEventListener('click', () => {
      const y = Object.assign(kopie(E), { id: neueId() }), r = statt ? P.ablaufSetzen(tag, statt, y) : P.eigenMitAblauf(tag, y); if (!r) return; // was nicht ging, hat der Plan schon gesagt
      blattZu(); if (fertig) fertig(); if (P.zeigeTag) P.zeigeTag(tag);
      if (fertig) T.geh('training/plan', { ersetzen: true }); else T.neu();
      A().toast(titelVon(E) + ' steht am ' + +tag.slice(8, 10) + '.' + +tag.slice(5, 7) + '. im Plan' + (nurHier() ? '. ' + nurHier() : ''), 6000, fertig ? { text: 'Rückgängig', fn: () => { r.zurueck(); if (wieder) wieder(); else T.neu(); } } : { text: 'Ansehen', fn: () => T.geh('training/plan') });
    });
    neu();
    blatt(el('div', { class: 'tf-rm tf-bk-inplan' }, ...blattKopf('In den Plan', titelVon(E) + ' · ' + dauerTxt(S.min)), tage, wie, el('div', { class: 'tf-form-actions tf-blatt-fuss' }, ok)));
    const a = tage.querySelector('[aria-checked="true"]'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  /* =====================================================================
     Editor: jede Einheit Block für Block
     ED.E die Einheit in Arbeit · ED.von woher sie kommt: { art: 'plan', datum, key } · { art: 'vorlage', id } · { art: 'neu' }.
     Der Entwurf liegt zusätzlich im Speicher dieses Tabs – ein versehentliches Neuladen kostet nichts. Eingaben ändern nur
     die Zahlen daneben und blenden Felder ein oder aus; neu gebaut wird eine Blockkarte erst, wenn du etwas antippst, das andere Felder
     braucht. So bleiben Tastatur, Fokus und Stelle. Gespeichert werden kann nur, was gültig ist – rot wird ein Feld, wenn du es verlässt.
     ===================================================================== */
  const ED = { E: null, von: null, offen: -1, mehr: -1, neu: false, basis: null, um: 0, te: 0, fehl: {} };
  const edMerken = () => { try { if (ED.E) sessionStorage.setItem('tf:editor', JSON.stringify({ E: ED.E, von: ED.von, neu: ED.neu })); else sessionStorage.removeItem('tf:editor'); } catch (e) { /* egal */ } };
  function edHolen() { if (ED.E) return; try { const o = JSON.parse(sessionStorage.getItem('tf:editor') || 'null'), E = o && einheitSauber(o.E); if (E) { ED.E = E; ED.von = o.von || { art: 'neu' }; ED.neu = !!o.neu; edBasis(); } } catch (e) { /* egal */ } }
  T.zusatz('*', () => { // Editor verlassen, ohne zu speichern: Der Entwurf bleibt, der Weg zurück steht in der Meldung
    if (!ED.E || !ED.neu || T.route() === 'training/editor') { ED.weg = false; return; } if (ED.weg) return; ED.weg = true;
    setTimeout(() => A().toast('Deine Änderungen sind noch nicht gespeichert', 7000, { text: 'Weiter bearbeiten', fn: () => T.geh('training/editor') }), 0);
  });
  const edBasis = () => { ED.basis = kopie(ED.E.b); ED.um = 0; ED.te = 0; };
  async function editorOeffnen(von, E) {
    edHolen(); // ein Entwurf von vor dem Neuladen zählt auch
    if (ED.E && ED.neu && !(await frage({ titel: 'Entwurf verwerfen?', text: '„' + titelVon(ED.E) + '“ hat Änderungen, die noch nicht gespeichert sind.', ja: 'Verwerfen', nein: 'Weiter bearbeiten', gefahr: true }))) { T.geh('training/editor'); return; }
    ED.E = einheitSauber(kopie(Object.assign({ at: Date.now() }, E))); ED.von = von; ED.offen = -1; ED.mehr = -1; ED.neu = false; ED.fehl = {}; edBasis(); edMerken(); if (T.route() === 'training/editor') editorSeite(); else T.geh('training/editor'); }
  function edFertig() { ED.E = null; ED.von = null; ED.gemalt = null; ED.neu = false; ED.fehl = {}; edMerken(); }

  /* Umfang: mehr oder weniger Wiederholungen, einzelne Stücke länger oder kürzer · Tempo: Zielwerte eine Stufe schneller oder ruhiger */
  const rundS = (s) => (s < 60 ? Math.max(5, Math.round(s / 5) * 5) : s < 600 ? Math.round(s / 15) * 15 : s < 3600 ? Math.round(s / 60) * 60 : Math.round(s / 300) * 300);
  const rundM = (m, sp) => { const r = sp === 'schwimmen' ? (m < 400 ? 25 : 50) : sp === 'rad' ? 1000 : m < 1000 ? 50 : m < 5000 ? 200 : 500; return Math.max(r, Math.round(m / r) * r); };
  function skaliert(basis, sp, um, te) {
    const W = werte(); let L = kopie(basis);
    for (let i = 0; i < Math.abs(um); i++) L = L.map((B) => {
      if (B.k === 'ein' || B.k === 'aus') return B; const o = Object.assign({}, B), auf = um > 0, w = B.w || 1;
      if (w >= 3) { o.w = zwischen(w + (auf ? 1 : -1) * (w >= 12 ? 2 : 1), 2, 60); return o; }
      if (B.k === 'technik') return o;
      if (B.m) { const m = rundM(B.m * (auf ? 1.15 : 0.87), sp); o.m = m === B.m ? Math.max(25, B.m + (auf ? 1 : -1) * rundM(1, sp)) : m; } else { const d = rundS(B.d * (auf ? 1.12 : 0.89)); o.d = d === B.d ? Math.max(10, B.d + (auf ? 1 : -1) * (B.d < 60 ? 5 : B.d < 600 ? 15 : 60)) : d; }
      return o;
    });
    if (te) L = L.map((B) => {
      if (B.k !== 'haupt' || B.z === 1 || B.z === 2 || B.g) return B; const o = Object.assign({}, B), s = sportVon(B, sp);
      if (s === 'laufen') { if (B.a === 'puls' || B.a === 'rpe') return B; const p = B.a === 'pace' ? [B.v, B.b] : B.z === 'r' ? W.renn.laufen : [paceZ(B.z, W)]; o.a = 'pace'; o.v = Math.round(p[0] * (1 - 0.015 * te)); if (p[1] != null) o.b = Math.round(p[1] * (1 - 0.015 * te)); else delete o.b; }
      else if (s === 'rad') { if (B.a === 'puls' || B.a === 'rpe') return B; if (B.a === 'watt') { const x = (W.ftp || 200) * 0.02 * te; o.v = Math.round(B.v + x); if (B.b != null) o.b = Math.round(B.b + x); } else { const p = B.a === 'ftp' ? [B.v, B.b == null ? B.v : B.b] : B.z === 'r' ? W.renn.rad : FTPZ[B.z]; o.a = 'ftp'; o.v = p[0] + 2 * te; o.b = p[1] + 2 * te; } }
      else { if (B.a === 'rpe') return B; if (B.a === 'p100') { o.v = B.v - te; if (B.b != null) o.b = B.b - te; } else { const p = B.a === 'css' ? [B.v, B.b == null ? B.v : B.b] : CSSZ[B.z]; o.a = 'css'; o.v = Math.min(p[0], p[1]) - te; o.b = Math.max(p[0], p[1]) - te; } }
      o.z = B.z === 'r' ? 'r' : zoneVon(o.a, mitte(o), s, W) || B.z; return o;
    });
    return L.map(blockSauber);
  }
  function passendZu(art, form, minuten) { // Vorlage in der Stufe, deren Dauer am besten passt – dann schrittweise angleichen
    const K4 = [0, 1, 2, 3].map((n) => { const E = ausKatalog(art, form, n); return { E, n, min: summe(E).min }; });
    if (!minuten) return K4[meineStufe()].E;
    const best = K4.reduce((a, b) => (Math.abs(b.min - minuten) < Math.abs(a.min - minuten) ? b : a)); let nah = best.E, dm = Math.abs(best.min - minuten);
    for (let i = 1; i <= 8 && dm > minuten * 0.08; i++) { const y = Object.assign({}, best.E, { b: skaliert(best.E.b, art.sp, best.min < minuten ? i : -i, 0) }), d = Math.abs(summe(y).min - minuten); if (d < dm) { dm = d; nah = y; } else break; }
    return nah;
  }

  /* ---------- Eingabefelder ---------- */
  function zeitLesen(t, kurzS) { // „3“, „3:00“, „90 s“, „1:15:00“, „2 h“ → Sekunden · kurzS: eine bloße Zahl ab 10 sind Sekunden (Pausen)
    t = String(t).trim().toLowerCase().replace(',', '.'); if (!t) return null; let m;
    if ((m = /^(\d+):(\d{1,2}):(\d{1,2})$/.exec(t))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
    if ((m = /^(\d+):(\d{1,2})(\s*h)?$/.exec(t))) return m[3] ? +m[1] * 3600 + +m[2] * 60 : +m[1] * 60 + +m[2];
    if ((m = /^(\d+(?:\.\d+)?)\s*(s|sek|"|″|min|m|'|′|h|std)?$/.exec(t))) { const v = +m[1], u = m[2]; if (u === 'h' || u === 'std') return Math.round(v * 3600); if (u === 's' || u === 'sek' || u === '"' || u === '″') return Math.round(v); if (u || !kurzS || v < 10) return Math.round(v * 60); return Math.round(v); }
    return null;
  }
  const zeitZeigen = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
  // Beschriftung und Feld gehören zusammen (label) – außer bei Gruppen aus mehreren Knöpfen, dort träfe ein Tipp auf den Text den ersten Knopf
  const feld = (name, node, cls) => el(/^(INPUT|SELECT|TEXTAREA)$/.test(node.tagName) ? 'label' : 'div', { class: 'tf-field' + (cls ? ' ' + cls : '') }, el('span', { text: name }), node);
  /* Zahl oder Zeit mit − und +
     o: { wert, lesen, zeigen, schritt(v, auf), min, max, leer, setzen(v|null, tippt), fertig(), fehler(an), name, id, einheit, tast, zeit (Doppelpunkt von selbst) }
     Beim Tippen gilt jeder Zwischenstand, der schon ein Wert ist („1“ auf dem Weg zu „12“); was noch keiner ist („4:“ auf dem Weg zu
     „4:15“), wartet still. Erst beim Verlassen wird das Feld geprüft, schön geschrieben oder rot. Rot heißt: In der Einheit steht
     wieder der Wert von vorher, im Feld bleibt, was du getippt hast (o.roh) – auch wenn die Karte neu gebaut oder zugeklappt wird. */
  function stellFeld(o) {
    const inp = el('input', { type: 'text', class: 'tf-input', inputmode: o.tast || 'numeric', 'data-zeit': o.zeit ? '1' : null, autocomplete: 'off', 'aria-label': o.name, id: o.id || null, value: o.roh != null ? o.roh : o.wert == null ? '' : o.zeigen(o.wert), placeholder: o.leer || '', enterkeyhint: 'done' });
    let v = o.wert, davor = v, rot = o.roh != null; const box = el('div', { class: 'tf-bk-st' + (rot ? ' tf-bk-falsch' : '') }); if (rot) inp.setAttribute('aria-invalid', 'true');
    const lies = () => { const t = inp.value.trim(); if (t === '') return { ok: o.leer != null, v: null }; const x = o.lesen(t); return x == null || !isFinite(x) || x < o.min || x > o.max ? { ok: false } : { ok: true, v: x }; };
    const faerben = (an) => { if (an) o.fehler(true, inp.value); if (an === rot) return; rot = an; box.classList.toggle('tf-bk-falsch', an); inp.setAttribute('aria-invalid', String(an)); if (!an) o.fehler(false); };
    const knopfS = (auf) => { const b = el('button', { type: 'button', 'aria-label': o.name + (auf ? ' mehr' : ' weniger') }, svgIco(auf ? 'i-plus' : 'i-minus')); b.addEventListener('click', () => { v = zwischen(v == null ? (o.start != null ? o.start : o.min) : o.schritt(v, auf), o.min, o.max); inp.value = o.zeigen(v); faerben(false); o.setzen(v, false); if (o.fertig) o.fertig(); }); return b; };
    inp.addEventListener('input', () => { const x = lies(); if (!x.ok) return; faerben(false); if (x.v !== v) { v = x.v; o.setzen(v, true); } });
    inp.addEventListener('blur', () => { const x = lies(); if (x.ok && x.v != null) inp.value = o.zeigen(x.v); if (!x.ok && v !== davor) { v = davor; o.setzen(v, true); } faerben(!x.ok); if (x.ok && o.fertig) o.fertig(); });
    inp.addEventListener('focus', () => { davor = v; }); inp.addEventListener('focus', () => setTimeout(() => { try { inp.select(); } catch (e) { /* egal */ } }, 0));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    box.append(knopfS(false), el('span', { class: 'tf-bk-st-w' }, inp, o.einheit ? el('small', { text: o.einheit }) : null), knopfS(true)); return box;
  }
  const ganz = (t) => { const x = String(t).trim().replace(/\s*[a-z%/]+$/i, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(x) ? Math.round(+x) : null; };
  const meterLesen = (t) => { const m = /^(\d{1,3}(?:[.,]\d+)?)\s*km$/i.exec(t) || /^(\d{1,3}(?:,\d+|\.\d{1,2}))$/.exec(t); return m ? Math.round(+m[1].replace(',', '.') * 1000) : ganz(t); }; // „1.000“, „400 m“ – und „1,5“ oder „5 km“ in Kilometern
  function chips(name, L, istAn, fn, einzeln) { const c = el('div', { class: 'tf-chipset tf-bk-chips', role: 'group', 'aria-label': name }); L.forEach(([v, t]) => { const b = el('button', { type: 'button', 'aria-pressed': String(istAn(v)), 'data-wert': v }, t); b.addEventListener('click', () => { fn(v); $$('button', c).forEach((y) => y.setAttribute('aria-pressed', String(einzeln ? y === b : istAn(y.dataset.wert)))); }); c.appendChild(b); }); return c; }

  /* ---------- Die Seite ---------- */
  function editorSeite(ruhig) { // ruhig: neue Daten vom Server, nicht deine Eingabe – steht die Einheit schon da, bleibt alles, wie es ist (offene Auswahl, Fokus, Tastatur)
    const box = $('#editor-box'); if (!box) return; edHolen();
    if (!ED.E) { T.kopf({ titel: 'Einheit bearbeiten', sub: 'Noch nichts ausgewählt' }); box.replaceChildren(el('div', { class: 'tf-bk-leer' }, el('p', { class: 'tf-note', text: 'Wähl eine Einheit im Trainingskatalog oder tippe im Plan auf „Bearbeiten“.' }), knopf('Zum Katalog', 'tf-btn-primary', () => T.geh('training/bibliothek')))); return; }
    if (!ED.von) ED.von = { art: 'neu' }; const E = ED.E, V = ED.von, WTL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    T.kopf({ titel: V.art === 'vorlage' ? 'Vorlage bearbeiten' : V.art === 'plan' ? 'Einheit bearbeiten' : 'Neue Einheit', sub: V.art === 'plan' ? WTL[new Date(V.datum + 'T00:00:00Z').getUTCDay()] + ', ' + +V.datum.slice(8, 10) + '.' + +V.datum.slice(5, 7) + '. · ' + SPORT[E.sp][0] : SPORT[E.sp][0] });
    const stand = JSON.stringify(werte()); if (ruhig && box.firstChild && ED.gemalt && ED.gemalt.E === E && ED.gemalt.V === V && ED.gemalt.stand === stand) return; ED.gemalt = { E, V, stand };
    const oben = el('article', { class: 'tf-card tf-bk-karte tf-bk-oben', 'data-ebene': 'offen' }), ueber = el('article', { class: 'tf-card tf-bk-karte', 'data-ebene': 'offen', id: 'editor-ueberblick' });
    const liste = el('div', { class: 'tf-bk-bloecke', id: 'editor-bloecke' }), hinw = el('div', { class: 'tf-bk-hinw', id: 'editor-hinweise', 'aria-live': 'polite' }), fuss = el('div', { class: 'tf-bk-fuss', role: 'group', 'aria-label': 'Speichern' });
    /* Trainingsart, Vorlage, Stufe, Name */
    const artS = el('select', { class: 'tf-input', id: 'editor-art' }); const vorS = el('select', { class: 'tf-input', id: 'editor-vorlage' }), stS = el('select', { class: 'tf-input', id: 'editor-stufe' });
    GRUPPE[E.sp].forEach(([g, n]) => artS.appendChild(el('optgroup', { label: n }, ...KATALOG[E.sp].filter((x) => x.g === g).map((x) => { const o = el('option', { value: x.id, text: x.n }); if (x.id === E.art) o.selected = true; return o; }))));
    const nameI = el('input', { type: 'text', class: 'tf-input', id: 'editor-name', maxlength: 60, value: E.t || '', placeholder: (artVon(E.sp, E.art) || {}).n || '', autocomplete: 'off', enterkeyhint: 'done' });
    nameI.addEventListener('input', () => { if (nameI.value.trim()) E.t = nameI.value; else delete E.t; geaendert(); }); nameI.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameI.blur(); });
    const gleichVorlage = () => { const x = artVon(E.sp, E.art); for (const f of x.f) for (let n = 0; n < 4; n++) if (JSON.stringify(ausKatalog(x, f[0], n).b) === JSON.stringify(E.b)) return { f: f[0], n }; return null; };
    function wahlFuellen() { const x = artVon(E.sp, E.art), g = gleichVorlage(); vorS.replaceChildren(...(g ? [] : [el('option', { value: '', text: 'Eigene Fassung' })]), ...x.f.map((f) => el('option', { value: f[0], text: f[1] }))); vorS.value = g ? g.f : ''; stS.replaceChildren(...(g ? [] : [el('option', { value: '', text: '–' })]), ...NIV.map((t, i) => el('option', { value: i, text: t }))); stS.value = g ? String(g.n) : ''; }
    function neueBloecke(y, text) { const alt = { b: E.b, art: E.art, t: E.t, niv: E.niv, form: E.form }; Object.assign(E, { b: y.b, art: y.art, niv: y.niv, form: y.form }); ED.offen = -1; ED.neu = true; ED.fehl = {}; edBasis(); edMerken(); editorSeite(); A().toast(text, 6000, { text: 'Rückgängig', fn: () => { if (ED.E !== E) return; Object.assign(E, alt); if (alt.t == null) delete E.t; edBasis(); edMerken(); editorSeite(); } }); }
    artS.addEventListener('change', () => { const x = artVon(E.sp, artS.value), y = passendZu(x, x.f[0][0], summe(E).min); if (E.t && (E.t === (artVon(E.sp, E.art) || {}).n || (V.titel || []).includes(E.t))) delete E.t; neueBloecke(Object.assign(y, { art: x.id }), 'Trainingsart gewechselt: ' + x.n); });
    vorS.addEventListener('change', () => { if (!vorS.value) return; const x = artVon(E.sp, E.art), n = stS.value === '' ? null : +stS.value; neueBloecke(n == null ? passendZu(x, vorS.value, summe(E).min) : ausKatalog(x, vorS.value, n), 'Vorlage übernommen'); });
    stS.addEventListener('change', () => { if (stS.value === '') return; const x = artVon(E.sp, E.art); neueBloecke(ausKatalog(x, vorS.value || E.form || x.f[0][0], +stS.value), 'Stufe: ' + NIV[+stS.value]); });
    oben.append(feld('Trainingsart', artS), el('div', { class: 'tf-bk-zwei' }, feld('Vorlage', vorS), feld('Stufe', stS)));
    if (V.art === 'plan' && V.war) oben.appendChild(el('p', { class: 'tf-note', text: 'Im Plan steht: ' + V.war }));

    /* Umfang und Tempo */
    const regler = (name, id, key, lies) => { const w = el('b', { class: 'num', id }), knopfR = (auf) => { const b = el('button', { type: 'button', 'aria-label': name + (auf ? ' erhöhen' : ' senken') }, svgIco(auf ? 'i-plus' : 'i-minus')); b.addEventListener('click', () => { const n = zwischen(ED[key] + (auf ? 1 : -1), -5, 5); if (n === ED[key]) return; ED[key] = n; E.b = skaliert(ED.basis, E.sp, ED.um, ED.te); ED.neu = true; ED.fehl = {}; bloeckeMalen(); auffrischen(); w.textContent = lies(ED[key]); }); return b; }; w.textContent = lies(ED[key]); return el('div', { class: 'tf-bk-regler' }, el('span', { text: name }), el('div', { class: 'tf-stepper' }, knopfR(false), w, knopfR(true))); };
    const stufig = (a, b) => (n) => (n === 0 ? 'wie jetzt' : (n > 0 ? '+' + n : '−' + -n) + ' ' + (n > 0 ? a : b));
    const regl = el('div', { class: 'tf-bk-reglerbox' }, regler('Umfang', 'editor-umfang', 'um', stufig('mehr', 'weniger')), regler('Tempo', 'editor-tempo', 'te', stufig('schneller', 'ruhiger')));
    const notiz = el('textarea', { class: 'tf-input', id: 'editor-notiz', rows: 2, maxlength: 300, placeholder: 'Strecke, Treffpunkt, woran du denken willst' }); notiz.value = E.n || ''; notiz.addEventListener('input', () => { if (notiz.value.trim()) E.n = notiz.value; else delete E.n; geaendert(); });

    function kopfText(B) { const W = werte(), Zi = zielTxt(B, E.sp, W), p = pauseTxt(B, E.sp), U = uebungen(B, E.sp); return [menge(B, E.sp) + (U.length ? ' ' + U[0] + (U.length > 1 ? ' +' + (U.length - 1) : '') : ''), [(B.l ? 'Laufen' : ROLLE[sportVon(B, E.sp)][B.k]), Zi.kurz, p].filter(Boolean).join(' · ')]; }
    function geaendert() { ED.neu = true; edMerken(); fussMalen(); }
    function auffrischen(i) { // nach einer Eingabe: Zahlen, Diagramm und Hinweise – die Felder bleiben, wie sie sind
      if (i != null) { halten(() => $$('.tf-bk-block', liste)[i], () => auffrischenJetzt(i)); return; } auffrischenJetzt(i); }
    function auffrischenJetzt(i) {
      const S = summe(E); ueber.replaceChildren(...[diagramm(E), kennzahlen(E, S), zonenBand(S)].filter(Boolean)); wahlFuellen();
      $$('.tf-bk-block', liste).forEach((c, j) => { if (i != null && j !== i) return; const B = E.b[j]; if (!B) return; const [a, b] = kopfText(B).map(nb); $('.tf-bk-bk b', c).textContent = a; $('.tf-bk-bk small', c).textContent = b; $('.tf-bk-z', c).replaceWith(zone(B.z)); const zi = $('.tf-bk-ziel', c); if (zi) zi.textContent = zielSatz(B); });
      hinw.replaceChildren(...[hinweisListe(hinweise(E, V.datum))].filter(Boolean)); geaendert();
    }
    const zielSatz = (B) => { const Zi = zielTxt(B, E.sp, werte()); return nb(ZNAME(B.z, sportVon(B, E.sp)) + ': ' + Zi.kurz + (Zi.lang ? ' (' + Zi.lang + ')' : '')); };
    /* Wird darüber etwas höher oder niedriger (ein Block klappt zu, die Legende bekommt eine Zeile), bleibt das, was du gerade ansiehst, an
       seiner Stelle. Safari gleicht das nicht selbst aus. */
    function halten(was, tu) { const a = was(), y = a && a.isConnected ? a.getBoundingClientRect().top : null; tu(); const b = was(); if (y == null || !b || !b.isConnected) return; const d = b.getBoundingClientRect().top - y; if (Math.abs(d) > 1) window.scrollBy(0, d); }
    const eigenBasis = () => { edBasis(); $('#editor-umfang').textContent = 'wie jetzt'; $('#editor-tempo').textContent = 'wie jetzt'; };

    function blockKarte(B, i) {
      const auf = ED.offen === i, sp = sportVon(B, E.sp), [a, b1] = kopfText(B).map(nb), c = el('article', { class: 'tf-bk-block' + (auf ? ' auf' : ''), 'data-block': i });
      const chev = svgIco('i-chev'); chev.classList.add('tf-chev');
      const kopf = el('button', { type: 'button', class: 'tf-bk-bk', 'aria-expanded': String(auf) }, zone(B.z), el('span', { class: 'tf-bk-t' }, el('b', { text: a }), el('small', { text: b1 })), chev);
      kopf.addEventListener('click', () => { const war = ED.offen; ED.offen = auf ? -1 : i; ED.mehr = -1; halten(() => $$('.tf-bk-block', liste)[i], () => { if (war >= 0 && war !== i) karteNeu(war); karteNeu(i); }); });
      c.appendChild(kopf); if (!auf) return c;
      const f = el('div', { class: 'tf-bk-felder' }), setz = (o, neuBauen) => { Object.keys(o).forEach((k) => { if (o[k] == null) delete B[k]; else B[k] = o[k]; }); eigenBasis(); if (neuBauen) karteNeu(i); auffrischen(i); };
      const st = (name, k, o) => { const p = Object.assign({ name, id: 'b' + i + '-' + k, wert: B[k], lesen: ganz, zeigen: (x) => nf(x), schritt: (v, m) => v + (m ? 1 : -1), min: GRENZE[k] ? GRENZE[k][0] : 0, max: GRENZE[k] ? GRENZE[k][1] : 999, setzen: (v) => setz({ [k]: v }) }, o);
        p.roh = ED.fehl[i + k] ? ED.fehl[i + k].roh : null; p.fehler = (an, roh) => { if (an) ED.fehl[i + k] = { i, k, roh, t: name + ': ' + (p.wie || p.zeigen(p.min) + ' bis ' + p.zeigen(p.max) + (p.einheit ? ' ' + p.einheit : '')) }; else delete ED.fehl[i + k]; fussMalen(); }; return stellFeld(p); };
      const zeitS = (name, k, o) => st(name, k, Object.assign({ lesen: (t) => zeitLesen(t, k !== 'd'), zeigen: zeitZeigen, tast: 'text', einheit: 'min', wie: k === 'd' ? 'zum Beispiel 3:00 oder 90 s, höchstens 12 Stunden' : 'zum Beispiel 2:00 oder 90 s, höchstens 30 Minuten', schritt: (v, m) => { const s = v < 60 || (v === 60 && !m) ? 5 : v < 300 || (v === 300 && !m) ? 15 : v < 1200 || (v === 1200 && !m) ? 60 : 300; return v + (m ? s : -s); } }, o));
      /* Rolle, Wiederholungen, Serien */
      const rolle = auswahl(null, 'Abschnitt', Object.entries(ROLLE[sp]), B.k, (v) => setz({ k: v })), was = el('div', { class: 'tf-seg tf-bk-was', role: 'group', 'aria-label': 'Strecke oder Zeit' });
      f.append(el('div', { class: 'tf-bk-zwei' }, feld('Abschnitt', rolle), feld('Wiederholungen', st('Wiederholungen', 'w', { wert: B.w || 1, min: 1, setzen: (v, tippt) => { setz({ w: v > 1 ? v : null }); pausenZeigen(tippt); }, fertig: () => pausenZeigen(false) }))));
      [['m', 'Strecke'], ['d', 'Zeit']].forEach(([k, t]) => { const an = k === 'm' ? !!B.m : !B.m, b = el('button', { type: 'button', 'aria-pressed': String(an) }, t); b.addEventListener('click', () => { if (an) return; const S = summe({ sp: E.sp, b: [B] }).bloecke[0]; delete ED.fehl[i + 'm']; delete ED.fehl[i + 'd']; setz(k === 'm' ? { m: rundM(S.m1, sp), d: null } : { d: rundS(S.s1), m: null }, true); }); was.appendChild(b); });
      const je = B.m ? st('Strecke', 'm', { min: sp === 'schwimmen' ? 15 : 10, max: 300000, einheit: 'm', lesen: meterLesen, tast: sp === 'schwimmen' ? 'numeric' : 'decimal', wie: sp === 'schwimmen' ? '15 m bis 300 km' : 'zum Beispiel 400 oder 1,5 km, mindestens 10 m', schritt: (v, m) => { const s = sp === 'schwimmen' ? 25 : sp === 'rad' ? 1000 : v < 1000 || (v === 1000 && !m) ? 100 : v < 5000 || (v === 5000 && !m) ? 200 : 1000; return m ? Math.floor(v / s) * s + s : Math.ceil(v / s) * s - s; } }) : zeitS('Zeit', 'd', { min: 5, max: 43200 });
      const jeFeld = feld(B.w > 1 ? 'Je Wiederholung' : 'Länge', el('div', { class: 'tf-bk-je' }, was, je)); f.append(jeFeld);
      /* Intensität */
      const zw = el('div', { class: 'tf-bk-zw', role: 'radiogroup', 'aria-label': 'Intensität' });
      zonenFuer(sp).forEach((z) => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(B.z === z), 'aria-label': ZNAME(z, sp) + ', ' + ZWORT[z], 'data-zone': z, style: '--c:var(--tf-' + ZFARBE[z] + ')' }, z === 'r' ? 'Rennen' : String(z)); b.addEventListener('click', () => { ['v', 'b'].forEach((k) => delete ED.fehl[i + k]); setz({ z, a: null, v: null, b: null }, true); }); zw.appendChild(b); });
      f.append(feld('Intensität', el('div', null, zw, el('p', { class: 'tf-bk-ziel num', text: zielSatz(B) }))));
      /* Eigener Zielwert */
      const ZN = { pace: 'Pace', puls: 'Puls', rpe: 'Anstrengung', ftp: '% der FTP', watt: 'Watt', css: 'Abstand zur CSS', p100: 'Zeit je 100 m' }, W = werte();
      const start = { pace: () => ({ v: Math.round(paceZ(B.z, W)) }), puls: () => { const p = pulsZ(B.z, sp, W) || [140, 150]; return { v: p[0], b: p[1] }; }, rpe: () => ({ v: { 1: 2, 2: 3, 3: 5, 4: 7, 5: 8, 6: 10, r: 6 }[B.z] }), ftp: () => { const p = B.z === 'r' ? W.renn.rad : FTPZ[B.z]; return { v: p[0], b: p[1] }; }, watt: () => { const p = B.z === 'r' ? W.renn.rad : FTPZ[B.z], x = W.ftp || 200; return { v: Math.round((p[0] * x) / 100), b: Math.round((p[1] * x) / 100) }; }, css: () => ({ v: B.z === 4 ? 0 : Math.round((CSSZ[B.z][0] + CSSZ[B.z][1]) / 2) }), p100: () => ({ v: Math.round(W.css + (CSSZ[B.z][0] + CSSZ[B.z][1]) / 2) }) };
      const zielS = auswahl(null, 'Zielwert', [['', 'Aus der Zone']].concat(ZIEL_FUER[sp].map((k) => [k, ZN[k]])), B.a || '', (v) => { ['v', 'b'].forEach((k) => delete ED.fehl[i + k]); setz(v ? Object.assign({ a: v, b: null }, start[v]()) : { a: null, v: null, b: null }, true); });
      f.append(feld('Eigener Zielwert', zielS));
      if (B.a) {
        const G = ZIELGRENZE[B.a], zeit = B.a === 'pace' || B.a === 'p100', neuZone = (o) => { const X = Object.assign({}, B, o); setz(Object.assign(o, { z: B.z === 'r' ? 'r' : zoneVon(B.a, mitte(X), sp, W) || B.z })); $$('button', zw).forEach((y) => y.setAttribute('aria-checked', String(y.dataset.zone === String(B.z)))); };
        const lesen = zeit ? (t) => { const m = /^(\d{1,2})[:.,]([0-5]\d)(?:\s*(?:min)?\s*\/\s*(?:km|100\s*m))?$/.exec(t.trim()); return m ? +m[1] * 60 + +m[2] : null; } : B.a === 'css' ? (t) => { const m = /^([+−-]?)\s*(\d+)$/.exec(t.trim()); return m ? (m[1] === '−' || m[1] === '-' ? -1 : 1) * +m[2] : null; } : ganz, zeigen = zeit ? mmss : B.a === 'css' ? (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x) : String;
        const eh = { pace: '/km', p100: '/100 m', css: 's', ftp: '%', watt: 'W', puls: 'bpm', rpe: '/10' }[B.a], sr = { pace: 5, watt: 5 }[B.a] || 1, o = { min: G[0], max: G[1], lesen, zeigen, tast: B.a === 'css' ? 'text' : 'numeric', zeit, einheit: eh, wie: { pace: 'zum Beispiel 4:15', p100: 'zum Beispiel 1:35', css: 'zum Beispiel +3 oder −2' }[B.a], schritt: (v, m) => v + (m ? sr : -sr) };
        f.append(el('div', { class: 'tf-bk-zwei' }, feld('Von', st('Zielwert von', 'v', Object.assign({}, o, { setzen: (v) => neuZone({ v }) }))), feld('Bis', st('Zielwert bis', 'b', Object.assign({}, o, { leer: '–', start: B.v, setzen: (v) => neuZone({ b: v }) })))));
      }
      /* Pause und Serien: nur bei Wiederholungen. Beim Tippen („1“ auf dem Weg zu „12“) bleiben sie stehen, erst nach der Eingabe gehen sie weg */
      const pausen = el('div', { class: 'tf-bk-pausen' }); let pDa = false, spAlt = B.sp || 180;
      function pausenZeigen(tippt) {
        const soll = B.w > 1 || B.pa === 'tempo'; jeFeld.firstChild.textContent = B.w > 1 ? 'Je Wiederholung' : 'Länge';
        if (soll === pDa || (!soll && tippt)) return; pDa = soll; pausen.hidden = !soll; ['p', 'pv', 's', 'sp'].forEach((k) => { if (!soll) delete ED.fehl[i + k]; }); if (!soll) { pausen.replaceChildren(); fussMalen(); return; }
        const teile = [feld('Pause', el('div', { class: 'tf-bk-je' }, zeitS('Pause', 'p', { min: 0, wert: B.p || 0, setzen: (v) => setz({ p: v || null, pa: v ? B.pa || PAUSE_FUER[sp][0] : B.pa }) }), chips('Art der Pause', PAUSE_FUER[sp].map((k) => [k, PAUSE[k][0]]), (k) => (B.pa || PAUSE_FUER[sp][0]) === k, (k) => setz({ pa: k, pv: k === 'tempo' ? B.pv || 85 : null }, (B.pa === 'tempo') !== (k === 'tempo')), true)))];
        if (B.pa === 'tempo') teile.push(feld('Leistung in der Pause', st('Leistung in der Pause', 'pv', { einheit: '% FTP' })));
        const platz = el('div'); let sDa = false;
        const serienZeigen = (tippt2) => { const an = B.s > 1; if (an === sDa || (!an && tippt2)) return; sDa = an; if (!an) { delete ED.fehl[i + 'sp']; fussMalen(); } platz.replaceChildren(...(an ? [feld('Serienpause', zeitS('Serienpause', 'sp', { min: 0, setzen: (v) => { spAlt = v; setz({ sp: v }); } }))] : [])); };
        teile.push(el('div', { class: 'tf-bk-zwei' }, feld('Serien', st('Serien', 's', { wert: B.s || 1, min: 1, setzen: (v, tippt2) => { setz({ s: v > 1 ? v : null, sp: v > 1 ? (B.sp != null ? B.sp : spAlt) : null }); serienZeigen(tippt2); }, fertig: () => serienZeigen(false) })), platz));
        serienZeigen(false); pausen.replaceChildren(...teile);
      }
      f.append(pausen); pausen.hidden = true; pausenZeigen(false);
      /* Schwimmen: Stil, Hilfsmittel */
      if (sp === 'schwimmen') f.append(feld('Schwimmstil', auswahl(null, 'Schwimmstil', Object.entries(STIL), B.st || 'kraul', (v) => setz({ st: v === 'kraul' ? null : v }))), feld('Hilfsmittel', chips('Hilfsmittel', Object.entries(HILFE), (h) => (B.hm || []).includes(h), (h) => { const L = (B.hm || []).includes(h) ? B.hm.filter((x) => x !== h) : (B.hm || []).concat(h); setz({ hm: L.length ? L : null }); })));
      /* Übungen */
      const UE = UEBUNG[sp], gew = el('div', { class: 'tf-bk-gewaehlt' }, ...(B.u || []).filter((u) => UE[u]).map((u) => { const b = el('button', { type: 'button', class: 'tf-bk-ueb', 'aria-label': UE[u][0] + ' entfernen' }, el('span', null, el('b', { text: UE[u][0] }), el('small', { text: UE[u][1] })), svgIco('i-x')); b.addEventListener('click', () => { const L = B.u.filter((x) => x !== u); setz({ u: L.length ? L : null }, true); }); return b; }));
      if ((B.u || []).length < 4) gew.appendChild(auswahl(null, 'Übung hinzufügen', [['', sp === 'schwimmen' ? 'Technikübung hinzufügen' : 'Übung hinzufügen']].concat(Object.entries(UE).filter(([u]) => !(B.u || []).includes(u)).map(([u, x]) => [u, x[0]])), '', (v) => { if (v) setz({ u: (B.u || []).concat(v) }, true); }));
      f.append(feld('Übungen', gew));
      /* Mehr */
      const mehr = el('details', { class: 'tf-bk-mehr' }, el('summary', { text: 'Weitere Angaben' })), mb = el('div', { class: 'tf-bk-felder' }); if (B.c || B.g || B.np || B.x || B.h || ED.mehr === i) mehr.open = true; mehr.addEventListener('toggle', () => { if (mehr.isConnected) ED.mehr = mehr.open ? i : -1; });
      if (sp !== 'schwimmen') mb.append(el('div', { class: 'tf-bk-zwei' }, feld(sp === 'rad' ? 'Trittfrequenz von' : 'Schrittfrequenz von', st('Frequenz von', 'c', { leer: '–', start: sp === 'rad' ? 85 : 175, einheit: '/min', schritt: (v, m) => v + (m ? 5 : -5) })), feld('Bis', st('Frequenz bis', 'cb', { leer: '–', start: (B.c || (sp === 'rad' ? 85 : 175)) + 5, einheit: '/min', schritt: (v, m) => v + (m ? 5 : -5) }))),
        el('div', { class: 'tf-bk-zwei' }, feld('Puls höchstens', st('Puls höchstens', 'h', { leer: '–', start: 150, min: 60, max: 230, einheit: 'bpm' })), feld('Steigung', st('Steigung', 'g', { leer: '–', start: 5, einheit: '%' }))));
      mb.append(feld('Pause nach dem Block', zeitS('Pause nach dem Block', 'np', { min: 0, wert: B.np || 0, setzen: (v) => setz({ np: v || null }) })));
      if (E.sp === 'rad') { const l = el('input', { type: 'checkbox' }); l.checked = !!B.l; l.addEventListener('change', () => { ED.fehl = {}; setz({ l: l.checked ? 1 : null, a: null, v: null, b: null, u: null, c: null, cb: null, pa: null }, true); }); mb.append(el('label', { class: 'tf-switch' }, l, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Laufteil', el('small', { text: 'Koppeln: Diesen Block läufst du' })))); }
      const text = el('textarea', { class: 'tf-input', rows: 2, maxlength: 120, 'aria-label': 'Hinweis zum Block', placeholder: 'Woran du hier denken willst' }); text.value = B.x || ''; text.addEventListener('input', () => setz({ x: text.value.trim() ? text.value : null })); mb.append(feld('Hinweis', text)); mehr.appendChild(mb); f.append(mehr);
      /* Werkzeuge */
      const zeug = (t, icon, fn, aus1, cls) => { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein' + (cls || ' tf-btn-plain'), 'aria-label': t }, svgIco(icon), el('span', { text: t })); b.disabled = !!aus1; b.addEventListener('click', fn); return b; }, tausch = (j) => { const x = E.b[i]; E.b[i] = E.b[j]; E.b[j] = x; ED.offen = j; ED.mehr = -1; ED.fehl = {}; eigenBasis(); bloeckeMalen(); auffrischen(); zeigeBlock(j); };
      f.append(el('div', { class: 'tf-bk-werk' }, zeug('Nach oben', 'i-hoch', () => tausch(i - 1), i === 0), zeug('Nach unten', 'i-runter', () => tausch(i + 1), i === E.b.length - 1), zeug('Duplizieren', 'i-kopie', () => { E.b.splice(i + 1, 0, kopie(B)); ED.offen = i + 1; ED.fehl = {}; eigenBasis(); bloeckeMalen(); auffrischen(); zeigeBlock(i + 1); }, E.b.length >= BLOECKE_MAX),
        zeug('Löschen', 'i-trash', () => { const alt = kopie(E.b); E.b.splice(i, 1); ED.offen = -1; ED.fehl = {}; eigenBasis(); bloeckeMalen(); auffrischen(); A().toast('Block gelöscht', 5000, { text: 'Rückgängig', fn: () => { if (ED.E !== E) return; E.b = alt; eigenBasis(); bloeckeMalen(); auffrischen(); } }); }, E.b.length < 2, ' tf-btn-plain tf-btn-danger')));
      c.appendChild(f); return c;
    }
    const zeigeBlock = (j) => requestAnimationFrame(() => { const c = $$('.tf-bk-block', liste)[j]; if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    function karteNeu(i) { // baut eine Karte neu; Fokus und Tastatur bleiben auf demselben Feld oder Knopf
      const c = $$('.tf-bk-block', liste)[i]; if (!c || !E.b[i]) return; const a = document.activeElement, war = a && a !== c && c.contains(a) ? a : null, n = blockKarte(E.b[i], i);
      if (ED.offen === i) { const weg = Object.keys(ED.fehl).filter((x) => ED.fehl[x].i === i && !$('#b' + i + '-' + ED.fehl[x].k, n)); if (weg.length) { weg.forEach((x) => { delete ED.fehl[x]; }); fussMalen(); } } // das Feld dazu gibt es nicht mehr
      const wer = (x) => [x.tagName, x.id, x.getAttribute('aria-label') || '', x.dataset.zone || x.dataset.wert || '', x.tagName === 'BUTTON' && !x.id ? x.textContent.trim().slice(0, 40) : ''].join('|'), z = war ? wer(war) : null;
      c.replaceWith(n); if (war) { const neu = $$('button, input, select, textarea, summary', n).find((x) => wer(x) === z) || $('.tf-bk-bk', n); if (neu) neu.focus({ preventScroll: true }); }
    }
    function bloeckeMalen() {
      const neuB = el('button', { type: 'button', class: 'tf-btn tf-btn-wide', id: 'editor-block-neu' }, svgIco('i-plus'), ' Block hinzufügen'); neuB.disabled = E.b.length >= BLOECKE_MAX; neuB.addEventListener('click', blockWahl);
      liste.replaceChildren(...E.b.map(blockKarte), neuB);
    }
    function blockWahl() {
      const sw = E.sp === 'schwimmen', pa = PAUSE_FUER[E.sp][0], I = artVon(E.sp, E.art).i === 2 ? 5 : 3;
      const L = [['ein', ROLLE[E.sp].ein, 'Am Anfang, ruhig', sw ? { k: 'ein', m: 300, z: 2 } : { k: 'ein', d: 900, z: 2 }, 0], ['intervalle', 'Intervalle', sw ? '6 × 100 m mit Pause' : 'Wiederholungen mit Pause', sw ? { k: 'haupt', w: 6, m: 100, z: 4, a: 'css', v: 0, p: 20, pa } : { k: 'haupt', w: 5, d: 180, z: I, p: 120, pa }], ['stueck', 'Am Stück', 'Ein Tempo, ohne Pause', sw ? { k: 'haupt', m: 400, z: 2 } : { k: 'haupt', d: 1200, z: 2 }], ['technik', 'Technik', 'Übungen mit Anleitung', sw ? { k: 'technik', w: 4, m: 50, z: 2, p: 15, pa, u: ['abschlag'] } : E.sp === 'laufen' ? { k: 'technik', w: 2, m: 30, z: 3, p: 30, pa: 'geh', u: ['skipping'] } : { k: 'technik', w: 6, d: 60, z: 2, p: 120, pa, c: 105, cb: 115, u: ['schnell'] }], ['aus', ROLLE[E.sp].aus, 'Am Ende, sehr locker', sw ? { k: 'aus', m: 200, z: 1 } : { k: 'aus', d: 600, z: 1 }, 99]];
      if (E.sp === 'rad') L.splice(4, 0, ['lauf', 'Laufteil', 'Koppeln: gleich danach laufen', { k: 'haupt', l: 1, d: 900, z: 'r' }]);
      blatt(el('div', { class: 'tf-rm' }, ...blattKopf('Block hinzufügen'), el('div', { class: 'tf-links' }, ...L.map(([id, t, sub, B, wo]) => { const b = el('button', { type: 'button', class: 'tf-zeile', 'data-block-neu': id }, zone(B.z), el('span', { class: 'tf-zeile-t' }, el('b', { text: t }), el('small', { text: sub })), svgIco('i-plus')); b.addEventListener('click', () => {
        blattZu(); const letzter = E.b[E.b.length - 1], j = wo === 0 ? 0 : wo === 99 || !letzter || letzter.k !== 'aus' ? E.b.length : E.b.length - 1; E.b.splice(j, 0, blockSauber(B)); ED.offen = j; ED.fehl = {}; eigenBasis(); bloeckeMalen(); auffrischen(); zeigeBlock(j); }); return b; }))));
    }
    /* Fußleiste: einmal gebaut, danach nur umbeschriftet. Bis Version 70 entstand sie bei jeder Eingabe neu – lag der Finger gerade auf „Speichern“, ging der Tipp verloren */
    const fussKnopf = (id, text, icon, cls, fn) => { const b = knopf('', cls, fn); b.id = id; b.replaceChildren(...[icon ? svgIco(icon) : null, el('span', { text })].filter(Boolean)); return b; };
    const okK = fussKnopf('editor-ok', V.art === 'neu' ? 'In den Plan' : 'Speichern', null, 'tf-btn-primary', sichern), fehlP = el('p', { class: 'tf-bk-fehltext', role: 'alert', hidden: true });
    fuss.append(fehlP, fussKnopf('editor-ab', 'Abbrechen', 'i-x', 'tf-btn-plain', abbrechen), fussKnopf('editor-mehr', 'Mehr', 'i-list', '', mehrBlatt), okK);
    function fussMalen() {
      const F = Object.values(ED.fehl), text = F.length ? 'Block ' + (F[0].i + 1) + ', ' + F[0].t + (F.length > 1 ? ' – und ' + (F.length === 2 ? 'ein weiteres Feld' : F.length - 1 + ' weitere Felder') : '') : '';
      if (fehlP.textContent !== text) fehlP.textContent = text; fehlP.hidden = !F.length; okK.disabled = !!F.length || (V.art !== 'neu' && !ED.neu);
    }
    function sichern() {
      if (Object.keys(ED.fehl).length) return; const y = einheitSauber(E); if (!y) return;
      if (V.art === 'neu') { // „Rückgängig“ holt auch den Entwurf zurück – was du gebaut hast, ist nicht weg
        const war = kopie(E); inDenPlan(y, () => { edFertig(); }, () => { if (ED.E && ED.neu) { T.neu(); return; } ED.E = einheitSauber(war); ED.von = V; ED.neu = true; ED.offen = -1; ED.fehl = {}; edBasis(); edMerken(); T.geh('training/editor'); }); return;
      }
      if (V.art === 'vorlage') { if (!vorlageSichern(Object.assign(y, { id: V.id }))) return; edFertig(); T.zurueck(); A().toast(nurHier() || 'Vorlage gespeichert'); return; }
      const r = window.tfPlan.ablaufSetzen(V.datum, V.key, y); if (!r) { A().toast('Diese Einheit gibt es im Plan nicht mehr. Sichere sie unter „Mehr“ als Vorlage.', 7000); return; }
      edFertig(); T.zurueck(); A().toast(nurHier() || 'Gespeichert', nurHier() ? 7000 : 5000, { text: 'Rückgängig', fn: () => { r.zurueck(); T.neu(); } });
    }
    async function abbrechen() { if (ED.neu && !(await frage({ titel: 'Änderungen verwerfen?', text: 'Was du an dieser Einheit geändert hast, geht verloren.', ja: 'Verwerfen', nein: 'Weiter bearbeiten', gefahr: true }))) return; edFertig(); T.zurueck(); }
    function mehrBlatt() {
      const y = einheitSauber(E), Z = [], z = (id, icon, t, sub, fn, rot) => Z.push((() => { const b = el('button', { type: 'button', class: 'tf-zeile' + (rot ? ' tf-bk-rot' : ''), 'data-mehr': id }, el('span', { class: 'tf-zeile-ico' }, svgIco(icon)), el('span', { class: 'tf-zeile-t' }, el('b', { text: t }), sub ? el('small', { text: sub }) : null), svgIco('i-chev')); b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => { blattZu(); fn(); }); return b; })());
      z('druck', 'i-print', 'Drucken', 'Ein Blatt für Beckenrand, Bahn oder Lenker', () => druckOeffnen(y, V.datum));
      z('vorlage', 'i-merken', V.art === 'vorlage' ? 'Als neue Vorlage sichern' : 'Als Vorlage sichern', 'Steht danach unter „Meine Vorlagen“', () => { const v = vorlageNeu(y); if (v) { if (V.art === 'neu') { ED.von = { art: 'vorlage', id: v.id }; ED.neu = false; edMerken(); editorSeite(); } A().toast(nurHier() || 'Als Vorlage gesichert', 5000, { text: 'Ansehen', fn: () => T.geh('training/bibliothek/v-' + v.id) }); } });
      if (V.art !== 'neu') z('plan', 'i-cal', V.art === 'plan' ? 'An einem anderen Tag wiederholen' : 'In den Plan', '', () => inDenPlan(y));
      if (E.sp === 'rad') z('zwo', 'i-download', 'Für Zwift (.zwo)', 'Die Rolle stellt die Watt selbst ein', () => zwoSpeichern(y, V.datum));
      if (window.tfTimer && E.b.every((B) => !B.m)) z('timer', 'i-timer', 'Mit Timer starten', 'Ton bei jedem Wechsel', () => timerStarten(y));
      if (V.art === 'plan' && window.tfPlan.ablaufVon(V.datum, V.key)) z('zurueck', 'i-sync', V.eigen ? 'Ablauf entfernen' : 'Zurück zum Plan', V.eigen ? 'Nur Dauer und Gefühl bleiben' : 'Die Einheit steht wieder da wie vorgesehen', () => { const r = window.tfPlan.ablaufSetzen(V.datum, V.key, null); edFertig(); T.zurueck(); A().toast(V.eigen ? 'Ablauf entfernt' : 'Wieder wie im Plan', 5000, r ? { text: 'Rückgängig', fn: () => { r.zurueck(); T.neu(); } } : null); }, true);
      blatt(el('div', { class: 'tf-rm' }, ...blattKopf('Mehr', titelVon(y)), el('div', { class: 'tf-links' }, ...Z)));
    }
    const war = ED.neu; bloeckeMalen(); auffrischen(); ED.neu = war; edMerken(); fussMalen();
    box.replaceChildren(el('div', { class: 'tf-bk-seite tf-bk-editor' }, oben, ueber, el('h2', { class: 'tf-hub-sek', text: 'Ablauf' }), liste, el('article', { class: 'tf-card tf-bk-karte tf-bk-regel', 'data-ebene': 'offen' }, regl, feld('Name', nameI), feld('Notiz', notiz)), hinw), fuss);
  }

  /* =====================================================================
     Drucken: ein Blatt für Beckenrand, Bahn oder Lenker
     druckDaten() stellt zusammen, was daraufsteht. druckBlatt() macht daraus eine Seite für den Drucker, druckPdf() dieselbe
     als PDF – ohne Bibliothek, mit der Standardschrift Helvetica. Auf dem iPhone ist das PDF der sichere Weg: Teilen → Drucken.
     ===================================================================== */
  const GEFUEHL = { 1: 'sehr locker, kaum tiefer atmen', 2: 'locker, ganze Sätze sprechen geht', 3: 'zügig, nur noch kurze Sätze', 4: 'angenehm hart, einzelne Sätze', 5: 'hart, nur noch einzelne Worte', 6: 'sehr schnell und kurz', r: 'dein geplantes Renntempo' };
  const GEFUEHL_SW = { 1: 'sehr locker, nur Technik im Kopf', 2: 'locker, lange Züge', 3: 'zügig, aber kontrolliert', 4: 'hart und gleichmäßig', 5: 'sehr hart', 6: 'so schnell wie sauber möglich', r: 'dein geplantes Renntempo' };
  const gross1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  let bahn = 25; try { if (localStorage.getItem('tf:bahn') === '50') bahn = 50; } catch (e) { /* egal */ }
  function druckDaten(E, datum) {
    const W = werte(), S = summe(E, W), x = artVon(E.sp, E.art) || {}, sw = E.sp === 'schwimmen', titel = titelVon(E), becken = sw && E.b.some((B) => B.m);
    const TAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], dt = datum ? new Date(datum + 'T00:00:00Z') : null;
    const kpi = sw ? [['Strecke', streckeTxt(S.m, 'schwimmen')], ['Dauer, etwa', dauerTxt(S.min)]] : [['Dauer', dauerTxt(S.min)], ['Strecke, etwa', streckeTxt(S.m, E.sp)]];
    if (W.echt[E.sp]) kpi.push(sw ? ['CSS', mmss(W.css) + '/100 m'] : E.sp === 'rad' ? ['FTP', W.ftp + ' W'] : ['Schwelle', mmss(W.vt2) + '/km']);
    const gruppen = [], ueb = new Map(), zonen = new Set(); let g = null;
    E.b.forEach((B, i) => {
      const sp = sportVon(B, E.sp), name = B.l ? 'Laufen' : ROLLE[sp][B.k], s = S.bloecke[i], Zi = zielTxt(B, E.sp, W), U = (B.u || []).filter((u) => UEBUNG[sp][u]), mitZeit = (B.w || 1) * (B.s || 1) > 1, nurU = U.length && B.k !== 'haupt'; // nurU: ein Technikblock – im Hauptteil steht vorn, wie schnell, die Übung darunter
      if (!g || g.name !== name) { g = { name, m: 0, s: 0, zeilen: [] }; gruppen.push(g); }
      g.m += s.m; g.s += s.s; U.forEach((u) => ueb.set(sp + u, UEBUNG[sp][u])); const zeigZiel = !U.length || !!B.a || B.k === 'haupt'; if (zeigZiel) zonen.add(B.z);
      // Zeit je Wiederholung und Abgang nur, wenn dein Tempo wirklich bekannt ist und eines vorgegeben wird
      const tempo = B.m && (sp === 'schwimmen' ? !nurU && B.z !== 1 && B.z !== 6 && (W.echt.schwimmen || B.a === 'p100') : sp === 'laufen' ? !B.g && !nurU && (B.a === 'pace' || (W.echt.laufen && !B.a && (B.z === 'r' || B.z >= 4))) : false);
      const je = tempo ? jeMeter(B, E.sp, W) * B.m : null, eins = sp === 'schwimmen' ? 100 : 1000, bn = sp === 'schwimmen' && becken && B.m ? B.m / bahn : null;
      const art = sp === 'schwimmen' ? STIL[B.st || 'kraul'] + ', ' + ZWORT[B.z] : gross1(ZWORT[B.z]), sub = zusatzTxt(Object.assign({}, B, { st: null }), E.sp);
      if (U.length && !nurU) sub.unshift(U.map((u) => UEBUNG[sp][u][0]).join(', '));
      if (bn && bn === Math.round(bn)) sub.unshift((mitZeit ? 'je ' : '') + bn + (bn === 1 ? ' Bahn' : ' Bahnen'));
      g.zeilen.push({ serien: B.s > 1 ? B.s + ' Serien' : '', menge: (B.w > 1 ? B.w + ' × ' : '') + laenge(B, E.sp), was: nurU ? U.map((u) => UEBUNG[sp][u][0]).join(', ') : art, sub: (nurU && sp === 'schwimmen' && B.st ? [STIL[B.st]] : []).concat(sub).join(' · '), x: B.x || '',
        ziel: zeigZiel ? Zi.kurz : '', zielSub: !zeigZiel ? '' : je && B.m !== eins ? (mitZeit ? 'je ' : 'zusammen ') + mmss(Math.round(je)) : Zi.lang,
        pause: pauseTxt(B, E.sp), pauseSub: je && sp === 'schwimmen' && B.w > 1 && B.p && B.pa !== 'locker' ? 'Abgang ' + mmss(Math.ceil((je + B.p) / 5) * 5) : '',
        nach: [B.s > 1 && B.sp ? 'Serienpause ' + zeitTxt(B.sp) : null, B.np ? 'danach ' + zeitTxt(B.np) + ' Pause' : null].filter(Boolean).join(', ') });
    });
    const G = sw ? GEFUEHL_SW : GEFUEHL;
    return { titel, sub: [SPORT[E.sp][0] + (x.n && x.n !== titel ? ': ' + x.n : ''), dt ? TAG[dt.getUTCDay()] + ', ' + +datum.slice(8, 10) + '.' + +datum.slice(5, 7) + '.' + datum.slice(0, 4) : null, becken ? bahn + '-Meter-Bahn' : null].filter(Boolean).join(' · '), kpi,
      gruppen: gruppen.map((y) => ({ name: y.name, summe: sw ? streckeTxt(y.m, 'schwimmen') : dauerTxt(Math.max(1, Math.round(y.s / 60))), zeilen: y.zeilen })),
      uebungen: [...ueb.values()], zonen: [1, 2, 3, 4, 5, 6, 'r'].filter((z) => zonen.has(z)).map((z) => [ZNAME(z, E.sp), G[z]]), notiz: E.n || '', tipp: x.t || '',
      hinweis: W.echt[E.sp] ? '' : 'Zielwerte sind Richtwerte: ' + { laufen: 'Deine Schwellen-Tempos fehlen', rad: 'Deine FTP fehlt', schwimmen: 'Deine CSS fehlt' }[E.sp] + ' im Athletenprofil.' };
  }
  function druckBlatt(D) { // die Seite als HTML – Maße in mm und pt, schwarz auf weiß, unabhängig vom Aussehen der App
    const t = (cls, text) => (text ? el('span', { class: cls, text }) : null), paar = (cls, a, b) => el('div', { class: cls }, t('gr', a), t('kl', b));
    return el('div', { class: 'tf-druck', lang: 'de' },
      el('div', { class: 'dk' }, el('div', null, el('h1', { text: D.titel }), el('p', { text: D.sub })), el('dl', null, ...D.kpi.map(([l, w]) => el('div', null, el('dt', { text: l }), el('dd', { text: w }))))),
      ...D.gruppen.map((g) => el('section', null, el('h2', null, el('span', { text: g.name }), el('span', { text: g.summe })), ...g.zeilen.map((z) => el('div', { class: 'dz' },
        el('div', { class: 'dm' }, t('kl', z.serien), t('gr', z.menge)), el('div', { class: 'dw' }, t('gr', z.was), t('kl', z.sub), t('kl', z.x)), paar('dt', z.ziel, z.zielSub), el('div', { class: 'dp' }, t('gr', z.pause), t('kl', z.pauseSub), t('kl', z.nach)))))),
      D.uebungen.length ? el('section', { class: 'du' }, el('h2', null, el('span', { text: D.uebungen.length > 1 ? 'So gehen die Übungen' : 'So geht die Übung' })), ...D.uebungen.map(([n, a]) => el('p', null, el('b', { text: n }), el('span', { text: a })))) : null,
      D.notiz || D.tipp ? el('section', { class: 'du' }, el('h2', null, el('span', { text: 'Notiz' })), D.notiz ? el('p', { class: 'ganz', text: D.notiz }) : null, D.tipp ? el('p', { class: 'ganz', text: D.tipp }) : null) : null,
      el('div', { class: 'df' }, el('p', { text: D.zonen.map(([n, w]) => n + ' = ' + w).join(' · ') + (D.zonen.length ? '.' : '') + (D.hinweis ? ' ' + D.hinweis : '') }), el('p', { text: 'Dreiklang' })));
  }
  /* PDF: Breiten der Zeichen 32–255 (WinAnsi) in Tausendsteln der Schriftgröße, je zwei Stellen zur Basis 36 – Helvetica und Helvetica-Bold */
  const HELV = ['7q7q9vfgfgopij5b9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg7q7qg8g8g8fgs7ijijk2k2ijgzlmk27qdwijfgn5k2lmijlmk2ijgzk2ijq8ijijgz7q7q7qd1fg99fgfgdwfgfg7qfgfg6666dw66n5fgfgfgfg99dw7qfgdwk2dwdwdw9a789ag89qfg9q66fg99rsfgfg99rsij99rs9qgz9q9q666699999qfgrs99rsdw99q89qdwij7q99fgfgfgfg78fg99khaafgg899kh99b4g8999999fgex7q9999a5fgn6n6n6gzijijijijijijrsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopdwfgfgfgfg7q7q7q7qfgfgfgfgfgfgfgg8gzfgfgfgfgdwfgdw',
    '7q99d6fgfgopk26m9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg9999g8g8g8gzr3k2k2k2k2ijgzlmk27qfgk2gzn5k2lmijlmk2ijgzk2ijq8ijijgz997q99g8fg99fggzfggzfg99gzgz7q7qfg7qopgzgzgzgzatfg99gzfglmfgfgdwat7satg89qfg9q7qfgdwrsfgfg99rsij99rs9qgz9q9q7q7qdwdw9qfgrs99rsfg99q89qdwij7q99fgfgfgfg7sfg99khaafgg899kh99b4g8999999gzfg7q9999a5fgn6n6n6gzk2k2k2k2k2k2rsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopfgfgfgfgfg7q7q7q7qgzgzgzgzgzgzgzg8gzgzgzgzgzfggzfg'];
  const WIN = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '−': 150, '′': 146, '″': 148, '\u202f': 32, '≈': 126 };
  const winB = (t) => [...String(t)].map((c) => { const k = c.codePointAt(0); return WIN[c] || (k >= 32 && k < 127) || (k >= 160 && k < 256) ? WIN[c] || k : 0; }).filter(Boolean); // was die Schrift nicht kennt (Emojis), fällt weg
  const breit = (t, gr, fett) => (winB(t).reduce((x, b) => x + parseInt(HELV[fett ? 1 : 0].slice((b - 32) * 2, (b - 32) * 2 + 2), 36), 0) * gr) / 1000;
  const pdfStr = (t) => '(' + winB(t).map((b) => (b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : b < 127 ? String.fromCharCode(b) : '\\' + b.toString(8).padStart(3, '0'))).join('') + ')';
  function druckPdf(D) { // → der ganze Inhalt der Datei als Text aus reinen ASCII-Zeichen
    const PW = 595.28, PH = 841.89, L = 40, R = PW - 40, UNTEN = PH - 50, S = []; let c = '', y = 0;
    const f2 = (n) => (Math.round(n * 100) / 100).toString();
    const T1 = (x, yy, t, gr, fett, grau, rechts) => { c += 'BT /F' + (fett ? 2 : 1) + ' ' + gr + ' Tf ' + (grau || 0) + ' g 1 0 0 1 ' + f2(rechts ? x - breit(t, gr, fett) : x) + ' ' + f2(PH - yy) + ' Tm ' + pdfStr(t) + ' Tj ET\n'; };
    const strich = (yy, dick, grau) => { c += dick + ' w ' + grau + ' G ' + f2(L) + ' ' + f2(PH - yy) + ' m ' + f2(R) + ' ' + f2(PH - yy) + ' l S\n'; };
    const um = (t, b, gr, fett) => { const out = []; let z = ''; String(t || '').split(/\s+/).filter(Boolean).flatMap((w) => { if (breit(w, gr, fett) <= b) return [w]; const T = []; let k = ''; [...w].forEach((x) => { if (k && breit(k + x, gr, fett) > b) { T.push(k); k = x; } else k += x; }); return T.concat(k); }) // überlange Wörter teilen statt über den Rand laufen
      .forEach((w) => { const n = z ? z + ' ' + w : w; if (breit(n, gr, fett) <= b || !z) z = n; else { out.push(z); z = w; } }); if (z) out.push(z); return out.map((x) => x.replace(/\s·$/, '')); };
    const neu = () => { if (c) S.push(c); c = ''; y = 48; if (S.length) { T1(L, y, D.titel, 10, true); y += 18; } };
    const platz = (h) => { if (y + h > UNTEN) neu(); };
    neu();
    // Kopf: Titel links, Kennzahlen rechts
    const kb = 88, kx = R - kb * D.kpi.length, TZ = um(D.titel, kx - L - 12, 21, true); let yk = y + 8;
    TZ.forEach((t) => { T1(L, yk + 6, t, 21, true); yk += 24; });
    um(D.sub, kx - L - 12, 10).forEach((t) => { T1(L, yk + 2, t, 10, false, 0.35); yk += 13; });
    D.kpi.forEach(([l, w], i) => { T1(kx + kb * (i + 1), y + 2, l, 8, false, 0.35, true); T1(kx + kb * (i + 1), y + 18, w, 13, true, 0, true); });
    y = Math.max(yk, y + 26) + 14;
    const SP = [[L, 116], [L + 122, 172], [L + 302, 104], [L + 412, R - L - 412]]; // Menge · Was · Ziel · Pause
    const gruppe = (name, wert) => { platz(64); y += 16; T1(L, y, name, 10.5, true); if (wert) T1(R, y, wert, 10.5, false, 0.25, true); y += 5; strich(y, 1, 0); };
    D.gruppen.forEach((g) => {
      gruppe(g.name, g.summe);
      g.zeilen.forEach((z, zi) => {
        const Z = [[...um(z.serien, SP[0][1], 9).map((t) => [t, 9]), ...um(z.menge, SP[0][1], 17, true).map((t) => [t, 17, 1])], [...um(z.was, SP[1][1], 11.5, true).map((t) => [t, 11.5, 1]), ...um(z.sub, SP[1][1], 9.5).map((t) => [t, 9.5]), ...um(z.x, SP[1][1], 9.5).map((t) => [t, 9.5])],
          [...um(z.ziel, SP[2][1], 11.5, true).map((t) => [t, 11.5, 1]), ...um(z.zielSub, SP[2][1], 9.5).map((t) => [t, 9.5])], [...um(z.pause, SP[3][1], 11.5, true).map((t) => [t, 11.5, 1]), ...um(z.pauseSub, SP[3][1], 9.5).map((t) => [t, 9.5]), ...um(z.nach, SP[3][1], 9.5).map((t) => [t, 9.5])]];
        const h = Math.max(...Z.map((K) => K.reduce((s, k) => s + k[1] * 1.28, 0))) + 12; platz(h); if (zi && y > 70) strich(y, 0.4, 0.75);
        Z.forEach((K, i) => { let yy = y + (i ? 5 : 3); K.forEach(([t, gr, fett]) => { yy += gr * (gr > 12 ? 1.02 : 1.05); T1(SP[i][0], yy, t, gr, !!fett, fett ? 0 : 0.25); yy += gr * 0.22; }); }); y += h;
      });
    });
    const absatz = (a, b) => { const A1 = a ? um(a, SP[0][1], 10, true) : [], B1 = um(b, a ? R - SP[1][0] : R - L, 10), h = Math.max(A1.length, B1.length) * 13 + 5; platz(h); A1.forEach((t, i) => T1(L, y + 13 * (i + 1), t, 10, true)); B1.forEach((t, i) => T1(a ? SP[1][0] : L, y + 13 * (i + 1), t, 10)); y += h; };
    if (D.uebungen.length) { gruppe(D.uebungen.length > 1 ? 'So gehen die Übungen' : 'So geht die Übung'); y += 2; D.uebungen.forEach(([n, a]) => absatz(n, a)); }
    if (D.notiz || D.tipp) { gruppe('Notiz'); y += 2; D.notiz.split('\n').concat(D.tipp).filter((t) => t.trim()).forEach((t) => absatz('', t)); }
    const F1 = um(D.zonen.map(([n, w]) => n + ' = ' + w).join(' · ') + (D.zonen.length ? '.' : '') + (D.hinweis ? ' ' + D.hinweis : ''), R - L, 8.5); platz(F1.length * 11 + 16); y += 14; F1.forEach((t) => { T1(L, y, t, 8.5, false, 0.35); y += 11; });
    S.push(c);
    const O = [null, '<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>', '<< /Type /Pages /Count ' + S.length + ' /Kids [' + S.map((_, i) => 6 + i * 2 + ' 0 R').join(' ') + '] >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', '<< /Title ' + pdfStr(D.titel) + ' /Producer (Dreiklang) >>'];
    S.forEach((inhalt, i) => { c = inhalt; T1(L, PH - 28, 'Dreiklang', 8, false, 0.45); if (S.length > 1) T1(R, PH - 28, 'Seite ' + (i + 1) + ' von ' + S.length, 8, false, 0.45, true); O.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + i * 2) + ' 0 R >>', '<< /Length ' + c.length + ' >>\nstream\n' + c + 'endstream'); });
    let t = '%PDF-1.4\n'; const ab = []; O.forEach((o, i) => { if (!i) return; ab[i] = t.length; t += i + ' 0 obj\n' + o + '\nendobj\n'; });
    const xr = t.length; return t + 'xref\n0 ' + O.length + '\n0000000000 65535 f \n' + ab.slice(1).map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + O.length + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
  }
  const dateiName = (E, datum, end) => ['dreiklang', datum, titelVon(E)].filter(Boolean).join('-').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + end;
  async function dateiRaus(text, name, typ, titel, fertig) { // Handy: Teilen-Menü (Drucken, Dateien, Nachrichten) · Laptop: Download
    try { const d = new File([text], name, { type: typ }); if (navigator.canShare && navigator.canShare({ files: [d] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) { await navigator.share({ files: [d], title: titel }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: typ })), download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); A().toast(fertig || 'Gespeichert: ' + name, 6000);
  }
  function drucken(E, datum) { // nur das Blatt kommt aufs Papier: Es hängt direkt am body, alles andere blendet kit.css beim Drucken aus
    const weg = () => { const alt = document.getElementById('tf-druckblatt'); if (alt) alt.remove(); document.body.classList.remove('tf-druck-an'); }; weg();
    const p = druckBlatt(druckDaten(E, datum)); p.id = 'tf-druckblatt'; document.body.appendChild(p); document.body.classList.add('tf-druck-an');
    window.addEventListener('afterprint', () => setTimeout(weg, 1500), { once: true }); // iPhone: Der Druckdialog liest die Seite erst, nachdem print() zurück ist
    try { window.print(); } catch (e) { weg(); A().toast('Drucken geht hier nicht – nimm „Als PDF“.', 5000); }
  }
  function druckOeffnen(E, datum) {
    const vor = el('button', { type: 'button', class: 'tf-bk-papier', id: 'druck-vorschau', 'aria-label': 'Vorschau vergrößern oder verkleinern' }), becken = E.sp === 'schwimmen' && E.b.some((B) => B.m); let gross = false;
    const passe = () => { const p = vor.firstElementChild; if (!p || !vor.clientWidth) return; const f = gross ? Math.max(0.8, vor.clientWidth / p.offsetWidth) : vor.clientWidth / p.offsetWidth; p.style.transform = 'scale(' + f.toFixed(4) + ')'; vor.style.height = Math.ceil(p.offsetHeight * f) + 'px'; vor.classList.toggle('gross', gross); };
    const malen = () => { vor.replaceChildren(druckBlatt(druckDaten(E, datum))); passe(); requestAnimationFrame(passe); };
    vor.addEventListener('click', () => { gross = !gross; passe(); if (!gross) vor.scrollLeft = 0; });
    const teile = [...blattKopf('Drucken', titelVon(E) + (datum ? ' · ' + +datum.slice(8, 10) + '.' + +datum.slice(5, 7) + '.' : ''))];
    if (becken) { const seg = el('div', { class: 'tf-seg', role: 'group', 'aria-label': 'Bahnlänge' }); [25, 50].forEach((b) => { const k = el('button', { type: 'button', 'aria-pressed': String(b === bahn), 'data-bahn': b }, b + '-m-Bahn'); k.addEventListener('click', () => { bahn = b; try { localStorage.setItem('tf:bahn', b); } catch (e) { /* egal */ } $$('button', seg).forEach((y) => y.setAttribute('aria-pressed', String(y === k))); malen(); }); seg.appendChild(k); }); teile.push(seg); }
    const pdf = knopf('Als PDF', '', () => dateiRaus(druckPdf(druckDaten(E, datum)), dateiName(E, datum, '.pdf'), 'application/pdf', titelVon(E)), 'i-doc'), dr = knopf('Drucken', '', () => drucken(E, datum), 'i-print'), handy = /iPhone|iPad|Android/i.test(navigator.userAgent) || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    pdf.id = 'druck-pdf'; dr.id = 'druck-los'; (handy ? pdf : dr).classList.add('tf-btn-primary');
    teile.push(vor, el('p', { class: 'tf-note', text: handy ? 'Aus dem PDF heraus druckst du über „Teilen“ → „Drucken“ oder schickst es weiter.' : 'Eine Seite DIN A4, lange Einheiten laufen auf der nächsten weiter.' }), el('div', { class: 'tf-form-actions tf-blatt-fuss' }, ...(handy ? [pdf, dr] : [dr, pdf])));
    blatt(el('div', { class: 'tf-rm tf-bk-druckblatt' }, ...teile)); malen(); if (window.ResizeObserver) new ResizeObserver(passe).observe(vor);
  }

  /* ---------- Zwift: Leistung in Anteilen deiner FTP, die Rolle stellt die Watt selbst ein ---------- */
  function zwoText(E, titel, datum) {
    const W = werte(), R = [], xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), p2 = (x) => zwischen(x, 0.2, 2.5).toFixed(2), L = E.b.filter((B) => !B.l).map((B) => Object.assign({}, B, { d: Math.round(B.m ? B.m * jeMeter(B, 'rad', W) : B.d) }));
    const kraft = (B) => intensitaet(B, 'rad', W), kad = (B) => (B.c ? ' Cadence="' + Math.round(B.cb ? (B.c + B.cb) / 2 : B.c) + '"' : ''), text = (B) => uebungen(B, 'rad').concat(B.x ? [B.x] : []).join(' – ');
    const teil = (name, at, B) => { const m = B ? text(B) : ''; R.push('<' + name + ' ' + at + (m ? '><textevent timeoffset="5" message="' + xml(m) + '"/></' + name + '>' : '/>')); };
    const ruhe = (s) => { if (s) teil('SteadyState', 'Duration="' + s + '" Power="0.50"'); };
    L.forEach((B, i) => {
      const w = B.w || 1, se = B.s || 1, p = kraft(B), n = L[i + 1];
      if (B.a === 'rpe' && B.v >= 9 && B.d >= 120) teil('FreeRide', 'Duration="' + B.d + '" FlatRoad="1"', B);
      else if (B.k === 'ein' && w * se === 1 && !B.a) teil('Warmup', 'Duration="' + B.d + '" PowerLow="0.45" PowerHigh="0.70"' + kad(B), B);
      else if (B.k === 'aus' && w * se === 1 && !B.a) teil('Cooldown', 'Duration="' + B.d + '" PowerLow="0.60" PowerHigh="0.45"' + kad(B), B);
      else for (let j = 0; j < se; j++) {
        if (w === 1 || !B.p) teil('SteadyState', 'Duration="' + B.d * w + '" Power="' + p2(p) + '"' + kad(B), B);
        else if (B.pa === 'tempo') teil('IntervalsT', 'Repeat="' + w + '" OnDuration="' + B.p + '" OffDuration="' + B.d + '" OnPower="' + p2((B.pv || 85) / 100) + '" OffPower="' + p2(p) + '"', B);
        else { // Zwift hängt an jede Wiederholung eine Pause. Die letzte holt der Ausklang wieder herein, sonst steht die letzte Wiederholung für sich
          const letzte = j === se - 1, ausgl = !letzte ? B.sp >= B.p : n && !(n.w > 1) && !(n.s > 1) && (n.k === 'aus' || n.k === 'locker') && n.d >= B.p + 60, r = ausgl ? w : w - 1;
          teil('IntervalsT', 'Repeat="' + r + '" OnDuration="' + B.d + '" OffDuration="' + B.p + '" OnPower="' + p2(p) + '" OffPower="' + p2(PAUSE_IF[B.pa] || 0.5) + '"' + kad(B), B);
          if (!ausgl) teil('SteadyState', 'Duration="' + B.d + '" Power="' + p2(p) + '"' + kad(B)); else if (letzte) n.d -= B.p; else { ruhe(B.sp - B.p); continue; }
        }
        if (j < se - 1) ruhe(B.sp);
      }
      ruhe(B.np);
    });
    const dat = datum ? ' · ' + +datum.slice(8, 10) + '.' + +datum.slice(5, 7) + '.' : '';
    return '<workout_file>\n  <author>Dreiklang</author>\n  <name>' + xml((titel || titelVon(E)) + dat) + '</name>\n  <description>' + xml(E.b.map((B) => zeile(B, E.sp, W)).join(' · ')) + '</description>\n  <sportType>bike</sportType>\n  <tags><tag name="Dreiklang"/></tags>\n  <workout>\n    ' + R.join('\n    ') + '\n  </workout>\n</workout_file>\n';
  }
  const zwoSpeichern = (E, datum) => { const n = dateiName(E, datum, '.zwo'); dateiRaus(zwoText(E, null, datum), n, 'application/xml', titelVon(E), 'Gespeichert: ' + n + ' – in Zwift unter Training → Eigene Workouts importieren'); };
  function timerStarten(E) { // nur für Einheiten nach Zeit
    const W = werte(), P = []; E.b.forEach((B) => { const n = (B.w || 1) * (B.s || 1), sp = sportVon(B, E.sp), was = uebungen(B, E.sp)[0] || (B.k === 'haupt' ? gross1(ZWORT[B.z]) : ROLLE[sp][B.k]), Zi = B.k === 'haupt' ? ' · ' + zielTxt(B, E.sp, W).kurz : ''; let k = 0;
      for (let q1 = 0; q1 < (B.s || 1); q1++) { for (let j = 0; j < (B.w || 1); j++) { k++; if (B.pa === 'tempo' && B.p) P.push({ name: 'Weiter bei ' + (B.pv || 85) + ' % FTP', sek: B.p, art: 'pause' }); P.push({ name: (n > 1 ? k + '/' + n + ' ' : '') + was + Zi, sek: B.d, art: 'arbeit' }); if (B.p && B.pa !== 'tempo' && j < (B.w || 1) - 1) P.push({ name: 'Pause', sek: B.p, art: 'pause' }); } if (B.sp && q1 < (B.s || 1) - 1) P.push({ name: 'Serienpause', sek: B.sp, art: 'pause' }); }
      if (B.np) P.push({ name: 'Pause', sek: B.np, art: 'pause' }); });
    tfTimer.start({ titel: titelVon(E), sub: SPORT[E.sp][0], phasen: P.slice(0, 400), farbe: SPORT[E.sp][2] });
  }

  /* ---------- Für den Plan: „Leichter“ und das Laufband ---------- */
  function leichterE(E) { // etwa ein Drittel weniger im harten Teil, höchstens an der Schwelle · ohne harten Teil: ein Viertel kürzer → { E, aend }
    const y = kopie(E), aend = [], hart = (B) => (B.k === 'haupt' && B.z !== 1 && B.z !== 2) || B.z === 6; let deckel = false;
    if (!y.b.some(hart)) { const v = summe(E).min; y.b = y.b.map((B) => (B.k === 'ein' || B.k === 'aus' ? B : B.w >= 4 ? Object.assign(B, { w: Math.round(B.w * 0.75) }) : B.m ? Object.assign(B, { m: rundM(B.m * 0.75, E.sp) }) : Object.assign(B, { d: rundS(B.d * 0.75) }))); y.b = y.b.map(blockSauber); aend.push(summe(y).min + ' statt ' + v + ' min'); return { E: y, aend }; }
    y.b = y.b.map((B) => { if (!hart(B)) return B; const vor = menge(B, E.sp), w = B.w || 1, s = B.s || 1; if (s >= 3) B.s = Math.round((s * 2) / 3); else if (w >= 3) B.w = Math.max(2, Math.round((w * 2) / 3)); else if (B.m) B.m = rundM(B.m * 0.67, E.sp); else B.d = rundS(B.d * 0.67);
      if (B.k === 'haupt' && (B.z === 5 || B.z === 6)) { deckel = true; B.z = 4; delete B.a; delete B.v; delete B.b; } const z = blockSauber(B); if (B.k === 'haupt' && menge(z, E.sp) !== vor) aend.push(menge(z, E.sp) + ' statt ' + vor); return z; });
    if (deckel) aend.push('höchstens an der Schwelle'); return { E: y, aend: aend.slice(0, 3) };
  }
  function band(E) { // je Block: { t, stufe, pause, hinweis } – Stufe = km/h auf dem Display
    const W = werte(), k = (p) => 3600 / p; return E.b.map((B) => { const t = zeile(B, 'laufen', W), o = { t }; if ((B.u || []).some((u) => u !== 'steigerung')) return Object.assign(o, { hinweis: 'Neben dem Band' }); if (B.a === 'rpe' && B.v >= 9) return Object.assign(o, { hinweis: 'Nach Gefühl – und die Stufe merken' });
      o.stufe = k((B.u || []).includes('steigerung') ? paceZ(2, W) : jeMeter(B, 'laufen', W) * 1000); if (B.p && B.pa === 'trab') o.pause = k(paceZ(1, W)); const H = []; if ((B.u || []).includes('steigerung')) H.push('Steigerungen: 3–4 Stufen höher, dann zurück'); if (B.g) H.push('Steigung ' + B.g + ' % einstellen, die Pausen bei 1 %'); if (B.p && B.pa === 'geh') H.push('Gehen bei Stufe 5–6'); if (H.length) o.hinweis = H.join(' · '); return o; });
  }

  /* ---------- Die Zonen: was die Zahlen im Katalog heißen, mit deinen Werten ---------- */
  function zonenBlatt(sp) {
    const W = werte(), I = (rowsOf('intensitaet') || []).find((r) => r.id === 'saison'), G = sp === 'schwimmen' ? GEFUEHL_SW : GEFUEHL;
    blatt(el('div', { class: 'tf-rm' }, ...blattKopf('Die Zonen', SPORT[sp][0] + (W.echt[sp] ? ', aus deinen Werten im Athletenprofil' : ', Richtwerte')), el('ul', { class: 'tf-bk-liste tf-bk-zonen' }, ...zonenFuer(sp).map((z) => { const Zi = zielTxt({ k: 'haupt', z }, sp, W); return el('li', null, zone(z), el('span', { class: 'tf-bk-t' }, el('b', { text: gross1(G[z]) }), el('small', { text: [Zi.kurz, Zi.lang].filter(Boolean).join(' · ') }))); })),
      el('p', { class: 'tf-note', text: 'Etwa 80 Prozent der Einheiten locker, 20 Prozent hart: Mit dieser Verteilung verbessern sich Ausdauersportler in Studien am zuverlässigsten' + (I && I.z1_pct != null ? '. Bei dir waren es in den letzten zwölf Monaten ' + I.z1_pct + ' % locker' : '') + '.' }), el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014' + (sp === 'rad' ? ' · ' + Q.cog : sp === 'laufen' ? ' · ' + Q.dan : ' · ' + Q.css) }))));
  }

  /* ---------- Kraft und Yoga: Vorlagen des Plans, gebaut werden sie im Gym und in Pilates & Yoga ----------
     Je Einheit: [Typ im Plan, Minuten, hart, Begriff im Wissen, Gruppe, Dauern zur Auswahl] */
  const ALT = [
    ['kraft', 'Kraft', [['basis', 'Grundlage'], ['qual', 'Gezielt'], ['spezial', 'Rennwoche']], [
      ['kraft_ganz', 45, 1, 'maximalkraft', 'basis', [30, 45, 60]], ['kraft_lauf', 40, 1, 'concurrent', 'basis', [30, 40, 50]], ['kraft_rad', 45, 1, 'maximalkraft', 'basis', [30, 45, 60]], ['kraft_schwimm', 40, 1, 'maximalkraft', 'basis', [30, 40, 50]], ['kraft_unten', 45, 1, 'maximalkraft', 'basis', [30, 45, 60]], ['kraft_oben', 40, 1, 'maximalkraft', 'basis', [30, 40, 50]],
      ['kraft_rumpf', 30, 1, 'rumpfstabilitaet', 'qual', [20, 30, 40]], ['kraft_explosiv', 40, 1, 'plyometrie', 'qual', [30, 40, 50]], ['kraft_erhalt', 25, 1, 'tapering', 'spezial', [20, 25, 30]]]],
    ['mobil', 'Pilates & Yoga', [['basis', 'Beweglich und stabil'], ['qual', 'Schultern'], ['spezial', 'Am Abend']], [
      ['mobil_pilates', 20, 0, 'pilates', 'basis', [10, 20, 30]], ['mobil_yoga', 20, 0, 'pilates', 'basis', [10, 20, 30]], ['mobil_ruecken', 20, 0, 'pilates', 'basis', [10, 20, 30]], ['mobil_balance', 20, 0, 'pilates', 'basis', [10, 20, 30]], ['mobil_schulter', 20, 0, 'pilates', 'qual', [10, 20, 30]], ['mobil_abend', 20, 0, 'schlafhygiene', 'spezial', [10, 20, 30]]]],
  ];
  function altBeschreiben(sport, typ, min, hart) { // so, wie der Plan sie in einer Aufbauwoche beschreibt
    const P = window.tfPlan; if (!P || !P.beschreiben) return null; const echt = P.planJetzt ? sicher(() => P.planJetzt()) : null, i = echt && echt.W ? echt.W.findIndex((w) => w.phase === 'aufbau') : -1;
    const PL = echt && echt.W && echt.W.length ? echt : { P: { ziel: 'schneller', sport: 'tri', distanz: 'ld' }, key: 'tri_ld', item: window.tfDistanz ? tfDistanz('tri', 'ld') : null, E: [], niv: 1, N: 20, W: [] };
    return sicher(() => P.beschreiben({ sport, typ, min, hart, lang: false, q: false }, PL, PL.W.length ? PL.W[Math.max(0, i)] : { phase: 'aufbau', i: 4, wp: 1, leicht: false, start: localDate() }));
  }
  function altTeil(id) {
    const X = ALT.find((x) => x[0] === id); return X[2].flatMap(([g, name]) => { const L = X[3].filter((e) => e[4] === g).map((e) => [e, altBeschreiben(id, e[0], e[1], e[2])]).filter((e) => e[1]); if (!L.length) return [];
      return [el('h2', { class: 'tf-hub-sek', text: name }), el('div', { class: 'tf-links' }, ...L.map(([e, D]) => { const b = el('button', { type: 'button', class: 'tf-zeile tf-bk-zeile', 'data-art': e[0] }, el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-' + SPORT[id][2] + ')' }, svgIco(SPORT[id][1])), el('span', { class: 'tf-zeile-t' }, el('b', { text: D.titel }), el('small', { text: D.bau[0] })), el('span', { class: 'tf-reihe-w', text: e[1] + ' min' }), svgIco('i-chev')); b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => T.geh('training/bibliothek/' + id + '-' + e[0])); return b; }))]; });
  }
  function altSeite(id, typ) {
    const box = $('#bibliothek-box'), X = ALT.find((x) => x[0] === id), e = X && X[3].find((y) => y[0] === typ); if (!box || !e) return false; let min = D0.form[typ] || e[1];
    const karte = el('article', { class: 'tf-card tf-bk-karte', 'data-ebene': 'offen' }); box.replaceChildren(el('div', { class: 'tf-bk-seite' }, karte));
    const malen = () => {
      const D = altBeschreiben(id, typ, min, e[2]); if (!D) return; T.kopf({ titel: D.titel, sub: X[1] });
      const ch = el('div', { class: 'tf-chipset', role: 'group', 'aria-label': 'Dauer' }); e[5].forEach((v) => { const b = el('button', { type: 'button', class: 'num', 'aria-pressed': String(v === min) }, v + ' min'); b.addEventListener('click', () => { min = v; D0.form[typ] = v; malen(); }); ch.appendChild(b); });
      const wi = e[3] && window.tfWissen && tfWissen.begriff ? tfWissen.begriff(e[3]) : null, W1 = wi ? el('button', { type: 'button', class: 'tf-gym-link' }, 'Mehr dazu im Lexikon: ' + wi.name) : null; if (W1) W1.addEventListener('click', () => tfWissen.zeige(e[3]));
      karte.replaceChildren(...[ch, el('ol', { class: 'tf-steps tf-pl-bau' }, ...D.bau.map((t) => el('li', { text: t }))), D.warum ? el('p', { class: 'tf-bk-text', text: D.warum }) : null, D.tipp ? el('p', { class: 'tf-pl-tipp' }, svgIco('i-info'), D.tipp) : null, D.quelle ? el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: D.quelle })) : null, W1, D.link ? el('div', { class: 'tf-form-actions tf-bk-akt' }, knopf(D.link.text, 'tf-btn-primary', () => { if (D.link.fn) D.link.fn(); T.geh(D.link.ziel); })) : null].filter(Boolean));
    };
    malen(); return true;
  }

  /* ---------- Anmelden ---------- */
  T.seite('bibliothek', () => { const r = String(T.route() || '').split('/')[2]; if (!r) { katalogSeite(); return; } const a = /^(kraft|mobil)-([a-z_]+)$/.exec(r); if (!(a && altSeite(a[1], a[2]))) einheitSeite(r); });
  T.seite('editor', () => editorSeite(true));
  // Ein Klick ohne vorheriges Verlassen des Feldes (Bedienung mit VoiceOver oder Tastatur): erst das Feld prüfen, dann den Knopf ausführen
  document.addEventListener('click', (e) => { const a = document.activeElement, box = $('#editor-box'); if (!a || a.tagName !== 'INPUT' || a.type !== 'text' || !box || !box.contains(a) || e.target === a) return; const l = e.target.closest && e.target.closest('label'); if (!l || !l.contains(a)) a.blur(); }, true);
  T.routen('training/bibliothek', (rest) => (/^(laufen|rad|schwimmen|kraft|mobil)-[a-z0-9_]+$|^[ve]-[a-z0-9]{8}$/.test(rest) ? { seite: 'bibliothek', titel: 'Einheit', sub: '', eltern: 'training/bibliothek' } : null));
  window.tfBibliothek = { anzahl: ANZAHL_ARTEN, katalog: KATALOG, alt: ALT, vonPlan: VON_PLAN, artVon, ausKatalog, ausPlan, ausEigen, summe, zeile: (B, sp) => zeile(B, sp, werte()), kern, einheitSauber, blockSauber, titelVon, form, fuerPlan, beschreiben, leichter: leichterE, soll, /* Version 71 */ band, zwo: zwoText, druckDaten, druckPdf, druckBlatt, druck: druckOeffnen, zwift: zwoSpeichern, bearbeiten: editorOeffnen, passendZu, zeitLesen,
    einheit, einheitSetzen, einheitenVerschieben, einheitenWeg, einheitenZwischen, vorlagen, vorlageSichern, vorlageNeu, offen: (sport) => { if (AUSDAUER.includes(sport)) { K.sport = sport; merkeFilter(); } T.geh('training/bibliothek'); } };
})();
