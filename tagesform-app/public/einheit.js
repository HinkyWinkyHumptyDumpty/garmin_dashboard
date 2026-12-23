/* Dreiklang · Einheit im Blick (Version 25)
   1. Die Kachel einer Einheit – Sportart, Uhrzeit, Dauer, Strecke, Belastung, die Einheit als Wellenform (echter
      Verlauf, sonst Zeit in den Pulszonen) und ein kurzer Befund. Antippen öffnet die Analyse. Auf Heute steht sie
      seit Version 51 in der Karte „Heute“ (plan.js) – bis Version 50 in einer eigenen Karte „Heute trainiert“.
   2. Analyse (#heute/einheit/<id>): die Bühne mit Zahlen und der Signatur (der echte Verlauf als Wellenform),
      Wirkung (Trainingseffekt aerob und anaerob als Zifferblätter, Hauptreiz), Fitness-Konto (seit Version 54 ein Kontoauszug:
      Müdigkeit, Fitness und Saldo nach einem Tag, einer, zwei und vier Wochen, der Satz für morgen und ab wann im Plus, Halten und Wochenkonto), Plan (Soll und Ist als Wellenformen,
      Woche, Phase), Einordnung (alle Einheiten der Sportart aus zwölf Wochen als Schwarm, Bestmarken), Technik
      (Laufdynamik, Rad mit Leistungskurve, Schwimmen), Erholung (Zeitachse, morgen im Plan) und der Verlauf im Detail.
   Alles kommt aus Daten, die die App schon hat: Belastung (calcs „belastung“), Garmin-Rohwerte, Einheiten-Check
   (Sekundendaten vom Server) und der Plan. Nichts wird erfunden – fehlt ein Wert, fehlt der Teil.
   Version 26: dieselbe Analyse für jede vergangene Einheit aus dem Trainingsbuch (#training/buch/<id>), dazu
   „Im Vergleich zu früher“ (ähnliche Einheiten der 26 Wochen davor), „Was danach kam“ (der Morgen danach: Tune, HRV,
   Ruhepuls und Schlaf gegen deinen Normalbereich, die nächste Einheit) und Blättern zur vorigen und nächsten Einheit.
   Version 65: das Fazit gleich unter der Bühne (richtig gemacht · nicht rund · fürs Rennen · nächstes Mal · beibehalten), der
   Trainingseffekt in Worten (Stufe, Lage in der Stufe, Garmins Meldung, üblicher Rahmen, deine Verteilung), die Karte „Bedingungen“
   (Uhrzeit, Ort, Wetter vor Ort mit Windrose und Wirkung – das Wetter holt der Browser bei Open-Meteo, nur wenn du es einschaltest),
   „Leistung im Detail“ (sieben Leistungszonen, Rennkorridor, links und rechts), Balance und Atmung beim Laufen, mehr zum Schwimmen
   und die erkannten Übungen einer Krafteinheit. Gerechnet wird in alltag-motor.js (deutung).
   Version 71: Die Seite hat Kapitel. Oben Urteil, Spur und Zahlen, darunter Überblick, Intervalle, Verlauf, Wirkung, Vergleich und
   Technik (siehe „die Analyse in Kapiteln“). Schwimmeinheiten im Becken haben jetzt auch einen Verlauf: Bahn für Bahn. */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { $, el, svg, svgIco, nf, iso, toDay, DAY, localDate, rowsOf, col, mmss, hm, plot, line, refLine, hoverTime, emptyNote, kv, setMsg, tip, segButtons } = T.ui;
  const A = () => dash.app;
  const kart = (o) => window.tfSeiten.karte(o);
  const sicher = (fn, ersatz) => { try { return fn(); } catch (e) { console.error(e); return ersatz === undefined ? null : ersatz; } };
  const NS = 'http://www.w3.org/2000/svg';
  const plus = (d, n) => iso(toDay(d).getTime() + n * DAY);
  const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  const tagText = (d) => WT[toDay(d).getUTCDay()] + ' ' + +d.slice(8, 10) + '. ' + MON[+d.slice(5, 7) - 1];
  const dauer = (min) => (min >= 60 ? hm(min / 60) + ' h' : Math.round(min) + ' min');
  const sg = (x, d) => (x == null || !isFinite(x) ? '–' : (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), d || 0));
  const athlet = () => (rowsOf('athlet') || [])[0] || {};
  const zahl = (x) => (x == null || !isFinite(+x) || +x <= 0 ? null : +x);

  /* ---------- Sportarten ---------- */
  const SPORT = {
    run: { name: 'Laufen', kein: 'kein Lauf', icon: 'i-run', farbe: 'mint', buehne: 'lauf', lang: 'Längster Lauf', hart: 'Härtester Lauf', weit: 'Weitester Lauf', mehrz: 'Läufe', mehrd: 'Läufen', vor: 'Voriger Lauf', nach: 'Nächster Lauf' },
    bike: { name: 'Rad', kein: 'keine Radeinheit', icon: 'i-bike', farbe: 'orange', buehne: 'rad', lang: 'Längste Ausfahrt', hart: 'Härteste Ausfahrt', weit: 'Weiteste Ausfahrt', mehrz: 'Ausfahrten', mehrd: 'Ausfahrten', vor: 'Vorige Ausfahrt', nach: 'Nächste Ausfahrt' },
    swim: { name: 'Schwimmen', kein: 'keine Schwimmeinheit', icon: 'i-swim', farbe: 'blue', buehne: 'schwimm', lang: 'Längste Schwimmeinheit', hart: 'Härteste Schwimmeinheit', weit: 'Weiteste Schwimmeinheit', mehrz: 'Schwimmeinheiten', mehrd: 'Schwimmeinheiten', vor: 'Vorige Schwimmeinheit', nach: 'Nächste Schwimmeinheit' },
    kraft: { name: 'Kraft', kein: 'keine Krafteinheit', icon: 'i-dumbbell', farbe: 'purple', buehne: 'kraft', lang: 'Längste Krafteinheit', hart: 'Härteste Krafteinheit', weit: null, mehrz: 'Krafteinheiten', mehrd: 'Krafteinheiten', vor: 'Vorige Krafteinheit', nach: 'Nächste Krafteinheit' },
    other: { name: 'Sport', kein: 'keine solche Einheit', icon: 'i-body', farbe: 'teal', buehne: 'sonst', lang: 'Längste Einheit', hart: 'Härteste Einheit', weit: 'Weiteste Einheit', mehrz: 'Einheiten', mehrd: 'Einheiten', vor: 'Vorige Einheit', nach: 'Nächste Einheit' },
  };
  // Garmin-Aktivität → Sportart (wie calcs „belastung“)
  const TYP = { lap_swimming: 'swim', open_water_swimming: 'swim', cycling: 'bike', indoor_cycling: 'bike', virtual_ride: 'bike', road_biking: 'bike', gravel_cycling: 'bike', mountain_biking: 'bike', running: 'run', treadmill_running: 'run', trail_running: 'run', track_running: 'run', strength_training: 'kraft', hiit: 'kraft', transition_v2: 'wechsel' };
  const sportVon = (t) => (typeof window.tfGarminSport === 'function' ? window.tfGarminSport(t) : TYP[t] || 'other'); // Version 47: seltene Sportarten am Namen erkannt

  /* ---------- Daten einer Einheit ---------- */
  let alleC = { q: null, L: [] }; // Version 26: das Trainingsbuch fragt oft – einmal filtern je Datenstand
  function alle() { const R = rowsOf('belastung') || []; if (alleC.q !== R) alleC = { q: R, L: R.filter((b) => b && b.date && b.sport !== 'wechsel' && (+b.min || 0) >= 5) }; return alleC.L; }
  let rohC = { q: null, m: null };
  function rohListe() { return (A().raw && A().raw('garmin_einheiten')) || []; }
  function roh(id) {
    const R = rohListe();
    if (rohC.q !== R) rohC = { q: R, m: new Map(R.map((e) => [String(e.id), e])) };
    return rohC.m.get(String(id)) || null;
  }
  let anaC = { q: null, m: null };
  const analyse = (id) => { const R = rowsOf('einheiten_check') || []; if (anaC.q !== R) anaC = { q: R, m: new Map(R.map((c) => [String(c.id), c])) }; return anaC.m.get(String(id)) || null; };
  const schwimmAna = (id) => ((A().raw && A().raw('analysen_schwimm')) || []).find((x) => String(x.id) === String(id)) || null; // Version 71: Auswertung einer Schwimmeinheit – getrennt von Rad und Laufen
  const zeitVon = (G) => (G && G.start && String(G.start).length >= 16 ? String(G.start).replace(' ', 'T').slice(11, 16) : null);
  function planFuer(B, min) { // die geplante Einheit desselben Tages und derselben Sportart, bei mehreren die mit der ähnlichsten Dauer
    const P = window.tfPlan; if (!P || !P.tagStatus) return null;
    const st = P.tagStatus(B.date); if (!st) return null; // kein Plan angelegt
    if (!st.imPlan) return { st, e: null, s: null };
    const kand = st.einheiten.map((e, i) => Object.assign({ i }, e)).filter((e) => !e.rennen && e.garmin && e.garmin === B.sport);
    const e = kand.length ? kand.slice().sort((x, y) => Math.abs(x.min - min) - Math.abs(y.min - min))[0] : null;
    const L = e && P.tag ? P.tag(B.date) || [] : [];
    return { st, e, s: e ? L[e.i] || null : null };
  }
  // Kraft und Sonstiges: die ganze Einheit mit Pausen zählt – „in Bewegung“ misst die Uhr dort nur während der Sätze
  function minuten(B) {
    const netto = +B.min || 0; if (B.sport !== 'kraft' && B.sport !== 'other') return netto;
    const G = roh(B.id), brutto = G && +G.dur_s > 0 ? +G.dur_s / 60 : null;
    return brutto && brutto >= netto + 3 ? Math.round(brutto) : netto;
  }
  const GENERISCH = /(^|\s)(running|laufen|lauf|run|treadmill running|laufband(training)?|track running|cycling|road cycling|radfahren|rennradfahren|indoor cycling|virtual cycling|pool swim(ming)?|lap swimming|schwimmbadschwimmen|beckenschwimmen|schwimmen|swimming)$/i; // Garmins Standardnamen, meist mit dem Ort davor
  function holen(id) {
    const B = alle().find((b) => String(b.id) === String(id)); if (!B) return null;
    const G = roh(B.id), C = analyse(B.id), sp = SPORT[B.sport] || SPORT.other, eigen = String(B.id).indexOf('eigen:') === 0;
    const E = { id: String(B.id), B, G, C, sp, eigen, zeit: zeitVon(G) };
    E.min = minuten(B); E.aktiv = B.aktiv_min ? +B.aktiv_min : E.min !== (+B.min || 0) ? Math.round(+B.min || 0) : null; // Version 61: bei Kraft die Minuten in Sätzen
    E.plan = sicher(() => planFuer(B, E.min));
    E.titel = (E.plan && E.plan.e && E.plan.e.titel) || (G && G.name ? String(G.name) : '') || (B.name || '') || sp.name;
    if (!(E.plan && E.plan.e && E.plan.e.titel) && C && C.iv && C.iv.a === 'i' && C.iv.t && GENERISCH.test(E.titel) && window.tfIntervalle && sicher(() => window.tfIntervalle.artAus(E.id))) { E.ort = E.titel.replace(GENERISCH, '').trim(); E.titel = C.iv.t; } // Version 71
    return E;
  }
  // Version 26: ohne Plan-Abgleich – für Listen, Vergleiche und das Trainingsbuch (schnell)
  function leicht(b) { const G = roh(b.id); return { id: String(b.id), B: b, G, C: analyse(b.id), sp: SPORT[b.sport] || SPORT.other, eigen: String(b.id).indexOf('eigen:') === 0, min: minuten(b), zeit: zeitVon(G) }; }
  function effizienz(G, sport) { // wie unter „Technik“: Meter pro Herzschlag (Laufen), Watt pro Herzschlag (Rad, NP)
    if (!G || !zahl(G.avg_hr)) return null;
    const s = +G.moving_s || +G.dur_s;
    if (sport === 'run') return zahl(G.dist_m) && s > 0 && !(G.laufband && !G.band_km) ? ((G.dist_m / s) * 60) / G.avg_hr : null; // Version 61: Laufband nur mit Distanz vom Display
    if (sport === 'bike') return zahl(G.np_w) ? G.np_w / G.avg_hr : null;
    return null;
  }
  const tempoLauf = (G) => { const s = G ? +G.moving_s || +G.dur_s : 0; return G && zahl(G.dist_m) && s > 0 ? s / (G.dist_m / 1000) : null; };
  const tempoSchwimm = (G) => { const s = G ? +G.moving_s || +G.dur_s : 0; return G && zahl(G.dist_m) && s > 0 ? s / (G.dist_m / 100) : null; };
  const zeitpunkt = (b) => b.date + 'T' + (zeitVon(roh(b.id)) || '12:00'); // zum Sortieren innerhalb eines Tages
  function tagesListe(d) { return alle().filter((b) => b.date === d).map((b) => holen(b.id)).filter(Boolean).sort((x, y) => String(x.zeit || '99').localeCompare(String(y.zeit || '99'))); }
  function zuPlan(datum, planSport) { // id der gemessenen Einheit zu einer geplanten (für Plan und Bühne)
    const g = { laufen: 'run', rad: 'bike', schwimmen: 'swim', kraft: 'kraft' }[planSport]; if (!g) return null;
    const L = alle().filter((b) => b.date === datum && b.sport === g && String(b.id).indexOf('eigen:') !== 0).sort((x, y) => y.min - x.min);
    return L.length ? String(L[0].id) : null;
  }

  /* ---------- Verlauf (Sekundendaten, verdichtet vom Server) ---------- */
  const SERIE = new Map(), LAEDT = new Set(), FEHL = new Map();
  function serie(E, fertig) {
    if (E.eigen || !/^\d{1,20}$/.test(E.id) || !['run', 'bike', 'swim'].includes(E.B.sport) || (E.B.sport === 'swim' ? !schwimmAna(E.id) && !kannNachholen(E) : !E.C && !kannNachholen(E))) return null; // Rad und Laufen, seit Version 71 auch Schwimmen im Becken · Version 62: ältere Einheiten ohne Auswertung holt Dreiklang nach
    if (SERIE.get(E.id) === false && Date.now() - (FEHL.get(E.id) || 0) > 20000) SERIE.delete(E.id); // war offline: beim nächsten Öffnen neu versuchen
    if (SERIE.has(E.id)) return SERIE.get(E.id);
    if (!LAEDT.has(E.id)) {
      LAEDT.add(E.id);
      A().api('GET', '/api/data?serie=' + encodeURIComponent(E.id))
        .then((j) => { const s0 = j && j.serie && j.serie.m && j.serie.m.length > 5 ? j.serie : null; SERIE.set(E.id, s0); if (!hatV7(s0)) nachholen(E, fertig); }) // Version 62: fehlt der feine Verlauf, einmal nachholen · Version 65 und 71: auch, wenn er älter ist als die heutige Auswertung
        .catch(() => { SERIE.set(E.id, false); FEHL.set(E.id, Date.now()); })
        .finally(() => { LAEDT.delete(E.id); if (fertig) sicher(fertig); });
    }
    return undefined; // lädt noch
  }
  // Signatur: der Verlauf als 96 Striche – Höhe aus Leistung (Rad), Tempo (Laufen) oder Puls, Farbe nach Zone
  function signatur(E, S, n) {
    const a = athlet(), N = n || 96, M = S.m, T0 = M[M.length - 1] || 1, rad = E.B.sport === 'bike', schw = E.B.sport === 'swim';
    const hasP = rad && S.p && S.p.some((x) => x > 0) && a.ftp_ref_w, hasV = schw ? S.v && S.v.some((x) => x > 0.4) : !rad && S.v && S.v.some((x) => x > 1.5) && a.vt1_pace_s_km && a.vt2_pace_s_km;
    const hasH = S.hr && S.hr.some((x) => x > 60) && a.vt1_hf && a.vt2_hf;
    if (!hasP && !hasV && !hasH) return null;
    // Höhe: Leistung (Rad), Tempo (Laufen) oder Puls. Farbe: beim Rad die Leistungszone, beim Laufen die Pulszone –
    // wie der Befund (Puls entscheidet; Tempo schwankt mit Gelände und GPS)
    const hoehe = (i) => (hasP ? S.p[i] : hasV ? S.v[i] : S.hr[i]), zone = (i) => (hasP ? S.p[i] : schw ? S.v[i] : hasH ? S.hr[i] : S.v[i]);
    let lo, hi;
    if (hasP) { lo = 0.3 * a.ftp_ref_w; hi = 1.3 * a.ftp_ref_w; }
    else if (schw && hasV) { const F = S.v.filter((x) => x > 0.4).sort((x, y) => x - y), c = +a.css_s_100m > 40 ? 100 / a.css_s_100m : F[F.length >> 1]; lo = Math.min(F[Math.floor(F.length * 0.05)], c) * 0.72; hi = Math.max(F[Math.floor(F.length * 0.97)], c) * 1.06; } // Version 71
    else if (hasV) { lo = 0.62 * (1000 / a.vt1_pace_s_km); hi = 1.12 * (1000 / a.vt2_pace_s_km); }
    else { lo = Math.max(70, a.vt1_hf - 45); hi = Math.min(a.hf_max || a.vt2_hf + 15, a.vt2_hf + 12); }
    const g = hasP ? [0.76 * a.ftp_ref_w, a.ftp_ref_w] : schw ? (+a.css_s_100m > 40 ? [100 / (+a.css_s_100m + 6), 100 / (+a.css_s_100m + 2)] : [99, 99]) : hasH ? [a.vt1_hf, a.vt2_hf] : [1000 / a.vt1_pace_s_km, 1000 / a.vt2_pace_s_km];
    const bins = Array.from({ length: N }, () => ({ s: 0, k: 0, z: 0, zk: 0, still: 0 }));
    M.forEach((m, i) => {
      const b = bins[Math.min(N - 1, Math.max(0, Math.floor((m / T0) * N)))], v = hoehe(i), w = zone(i);
      if (v != null && v > 0) { b.s += v; b.k++; } else if (v === 0 || (schw && v != null && v <= 0.05)) b.still++;
      if (w != null && w > 0) { b.z += w; b.zk++; }
    });
    let last = null, lastZ = null;
    const bars = bins.map((b) => {
      if (b.k) last = b.s / b.k; if (b.zk) lastZ = b.z / b.zk;
      const w = b.zk ? b.z / b.zk : lastZ, z = w == null ? 0 : w < g[0] ? 0 : w < g[1] ? 1 : 2;
      if (!b.k && b.still) return { h: 0.08, z }; // Stillstand – am Start, an der Ampel: als flacher Strich, nicht als Lücke
      const v = b.k ? b.s / b.k : last;
      return v == null ? null : { h: Math.max(0.08, Math.min(1, (v - lo) / (hi - lo))), z };
    });
    // beginnt der Verlauf später (Uhr ohne Werte), füllt der erste Wert die Lücke – die Welle startet immer links
    for (let i = 0, f = bars.find((x) => x); f && i < N && !bars[i]; i++) bars[i] = f;
    return { bars, art: hasP ? 'Leistung' : hasV ? 'Tempo' : 'Puls', farbe: hasP ? 'Leistungszone' : schw ? 'Tempozone' : hasH ? 'Pulszone' : 'Tempozone', T: T0, lo, hi };
  }
  function welle(D, o) { // wie die Wellenform der Bibliothek – nur mit dem, was wirklich passiert ist
    o = o || {};
    const n = D.bars.length, sw = 4, H = o.h || 44, W = n * sw;
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('preserveAspectRatio', 'none');
    s.setAttribute('class', 'tf-welle tf-ei-welle' + (o.cls ? ' ' + o.cls : '')); s.setAttribute('aria-hidden', 'true');
    D.bars.forEach((b, i) => {
      if (!b) return;
      const hh = Math.max(2.5, (H - 1) * b.h), r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', (i * sw + sw * 0.18).toFixed(2)); r.setAttribute('y', (H - hh).toFixed(2)); r.setAttribute('width', (sw * 0.64).toFixed(2)); r.setAttribute('height', hh.toFixed(2)); r.setAttribute('rx', (sw * 0.32).toFixed(2));
      r.setAttribute('class', 'z' + b.z); s.appendChild(r);
    });
    return s;
  }
  // Zeit in den fünf Pulszonen der Uhr (für Einheiten ohne Verlauf: Schwimmen, Kraft, Sonstiges)
  function zonen5(E) {
    const G = E.G; if (!G) return null;
    const t = [1, 2, 3, 4, 5].map((i) => +G['z' + i + '_s'] || 0), s = t.reduce((x, y) => x + y, 0);
    return s >= 120 ? t.map((x) => ({ min: x / 60, anteil: x / s })) : null;
  }
  function zonenBand(E, gross) {
    const Z = zonen5(E); if (!Z) return null;
    const box = el('div', { class: 'tf-ei-band' + (gross ? ' gross' : ''), role: 'img', 'aria-label': 'Zeit in den Pulszonen: ' + Z.map((x, i) => 'Zone ' + (i + 1) + ' ' + Math.round(x.min) + ' min').join(', ') });
    Z.forEach((x, i) => { if (x.anteil <= 0.004) return; const d = el('i', { class: 'z' + (i + 1) }); d.style.flex = x.anteil + ' 1 0'; box.appendChild(d); });
    return box;
  }

  /* ---------- Einordnung des Reizes ---------- */
  const HART = ['mittel', 'schwelle', 'sweetspot', 'hart', 'renn', 'test'];
  const REIZ = {
    erholung: { name: 'Erholung', farbe: 'teal', text: 'Locker und kurz: mehr Durchblutung, kaum neue Ermüdung – so verarbeitet der Körper die harten Tage.', quelle: 'Seiler, IJSPP 2010' },
    grundlage: { name: 'Grundlage', farbe: 'green', text: 'Fast alles unter der ersten Schwelle: mehr Mitochondrien und Kapillaren, bessere Fettverbrennung – das Fundament, auf dem alles Schnelle steht.', quelle: 'Seiler, IJSPP 2010' },
    lang: { name: 'Lange Grundlage', farbe: 'green', text: 'Lange und ruhig: Neben der Grundlage gewöhnen sich Glykogenspeicher, Sehnen und Kopf an die Dauer – genau das braucht ein langes Rennen.', quelle: 'Seiler, IJSPP 2010' },
    tempo: { name: 'Tempo', farbe: 'yellow', text: 'Viel Zeit zwischen den Schwellen: hält ein zügiges Tempo länger, kostet aber mehr Erholung als Grundlage. Als Ausnahme gut, als Gewohnheit die Grauzone.', quelle: 'Esteve-Lanao et al., J Strength Cond Res 2007' },
    schwelle: { name: 'Schwelle', farbe: 'orange', text: 'Genug Zeit über der zweiten Schwelle: hebt das Tempo, das du lange halten kannst, ohne dass Laktat überläuft.', quelle: 'Seiler, IJSPP 2010' },
    vo2: { name: 'VO2max', farbe: 'red', text: 'Mehrere Minuten nahe am Maximum: vergrößert die maximale Sauerstoffaufnahme – dein Motor wird größer.', quelle: 'Buchheit & Laursen, Sports Med 2013' },
    anaerob: { name: 'Anaerob & Spitzen', farbe: 'pink', text: 'Kurze, sehr harte Spitzen: Sprintkraft und Laktattoleranz. Für Ausdauerrennen die Würze, nicht das Hauptgericht.', quelle: 'Buchheit & Laursen, Sports Med 2013' },
    renntempo: { name: 'Renntempo', farbe: 'pink', text: 'Gleichmäßig im Korridor deines Rennens: Körper und Kopf lernen das Tempo, das du am Renntag halten willst.', quelle: 'Allen & Coggan 2010' },
    kraft: { name: 'Kraft', farbe: 'purple', text: 'Schützt Sehnen und Gelenke und macht jeden Schritt und Tritt ökonomischer – ohne dass die Ausdauer leidet, wenn Umfang und Pausen stimmen.', quelle: 'Rønnestad & Mujika, Scand J Med Sci Sports 2014' },
    gemischt: { name: 'Gemischt', farbe: 'gray', text: 'Von allem etwas, ohne klaren Schwerpunkt – fürs Training in Ordnung, für einen gezielten Reiz zu unscharf.', quelle: 'Seiler, IJSPP 2010' },
    allgemein: { name: 'Bewegung', farbe: 'teal', text: 'Ohne Pulszonen lässt sich der Reiz nicht genauer einordnen – sie zählt trotzdem mit ihrer Belastung.', quelle: null },
  };
  function anteile(E) { // locker · dazwischen · hart – aus dem Einheiten-Check (VT1/VT2 bzw. FTP), sonst aus den Pulszonen der Uhr
    if (E.C && E.C.z1_pct != null) return { lo: E.C.z1_pct / 100, mid: (E.C.z2_pct || 0) / 100, hi: (E.C.z3_pct || 0) / 100, quelle: E.C.zonen === 'Leistung' ? 'leistung' : 'puls' };
    const Z = zonen5(E); if (!Z) return null;
    return { lo: Z[0].anteil + Z[1].anteil, mid: Z[2].anteil, hi: Z[3].anteil + Z[4].anteil, quelle: 'uhr' };
  }
  function reizVon(E) {
    const B = E.B, G = E.G, te = G && G.te_aer != null ? +G.te_aer : null, ta = G && G.te_ana != null ? +G.te_ana : null;
    if (B.sport === 'kraft') return REIZ.kraft;
    const ivArt = window.tfIntervalle ? sicher(() => window.tfIntervalle.artAus(E.id) || (SERIE.get(E.id) ? window.tfIntervalle.artVon(window.tfIntervalle.auswerten(E, SERIE.get(E.id))) : null)) : null; if (ivArt) return REIZ[{ vo2: 'vo2', anaerob: 'anaerob', schwelle: 'schwelle', sweetspot: 'schwelle', tempo: 'tempo', renn: 'renntempo' }[ivArt]]; // Version 71: mit Intervallen entscheidet, was sie waren – nicht die Zeit in den Zonen
    if (E.C && E.C.typ === 'renntempo') return REIZ.renntempo;
    const Z = anteile(E), Z5 = zonen5(E), z5 = Z5 ? Z5[4].anteil : 0;
    if (!Z) return te != null && te >= 2 ? REIZ.grundlage : REIZ.allgemein;
    const lang = (B.sport === 'run' && B.min >= 90) || (B.sport === 'bike' && B.min >= 150) || (B.sport === 'swim' && B.min >= 75);
    if (ta != null && ta >= 2.5 && Z.hi >= 0.05) return REIZ.anaerob;
    if (Z.hi >= 0.12 && (z5 >= 0.06 || (ta != null && ta >= 1.5))) return REIZ.vo2;
    if (Z.hi >= 0.08 || (E.C && E.C.typ === 'qualitaet')) return REIZ.schwelle; // wie der Einheiten-Check: Qualität ab 8 % über VT2
    if (Z.mid >= 0.3) return REIZ.tempo;
    if (Z.lo >= 0.75 && B.min < 45 && (te == null || te < 2)) return REIZ.erholung;
    if (Z.lo >= 0.7) return lang ? REIZ.lang : REIZ.grundlage;
    return REIZ.gemischt;
  }
  // Soll und Ist: Dauer und Reiz gegen die geplante Einheit
  function sollIst(E) {
    const P = E.plan; if (!P || !P.e) return null;
    const e = P.e, r = e.min ? E.min / e.min : 1;
    const dauerS = r < 0.8 ? 'kuerzer' : r > 1.2 ? 'laenger' : 'passt';
    let reiz = null;
    const typ = E.C ? (E.C.ego ? 'spitzen' : E.C.typ) : null;
    if (typ && e.art) {
      const planHart = HART.includes(e.art);
      if (!planHart) reiz = typ === 'locker' ? 'passt' : typ === 'spitzen' ? 'spitzen' : 'haerter';
      else reiz = typ === 'qualitaet' || typ === 'renntempo' || typ === 'gemischt' ? 'passt' : typ === 'grauzone' ? (e.art === 'mittel' ? 'passt' : 'grau') : 'lockerer';
    }
    return { e, r, dauer: dauerS, reiz };
  }
  // Befund in einem Satz – für die Kachel und die Bühne
  function befund(E) {
    const SI = sollIst(E), C = E.C;
    if (SI) {
      const d = SI.dauer, z = SI.reiz;
      if (z === 'haerter') return { farbe: 'yellow', kurz: 'Härter als geplant', text: 'Geplant war locker – lockere Tage locker lassen, dann sitzen die harten.' };
      if (z === 'spitzen') return { farbe: 'yellow', kurz: 'Locker mit Spitzen', text: C ? C.text : 'Im Kern locker, aber mit harten Spitzen.' };
      if (z === 'lockerer') return { farbe: 'yellow', kurz: 'Lockerer als geplant', text: 'Der harte Teil fehlt – der geplante Reiz kam nicht an. An einem müden Tag ist das die richtige Wahl.' };
      if (z === 'grau') return { farbe: 'yellow', kurz: 'Zwischen den Zonen', text: 'Zu locker für den geplanten Reiz, zu hart für Grundlage – die Grauzone.' };
      if (d === 'kuerzer') return { farbe: z === 'passt' ? 'green' : 'blue', kurz: z === 'passt' ? 'Reiz getroffen, kürzer' : 'Kürzer als geplant', text: Math.round(SI.r * 100) + ' % der geplanten Dauer' + (z === 'passt' ? ' – der Reiz war da.' : '.') };
      if (d === 'laenger') return { farbe: z === 'passt' ? 'green' : 'blue', kurz: z === 'passt' ? 'Reiz getroffen, länger' : 'Länger als geplant', text: Math.round(SI.r * 100) + ' % der geplanten Dauer – zählt voll für deine Woche.' };
      return { farbe: 'green', kurz: z === 'passt' ? 'Genau wie geplant' : 'Plan erfüllt', text: z === 'passt' ? 'Dauer und Reiz passen zum Plan.' : 'Dauer passt zum Plan.' };
    }
    if (E.plan && E.plan.st && E.plan.st.imPlan) return { farbe: 'blue', kurz: 'Zusätzlich zum Plan', text: 'Nicht geplant – zählt mit ihrer Belastung in deine Woche.' };
    if (C) return { farbe: { gut: 'green', achtung: 'yellow', neutral: 'gray' }[C.ton] || 'gray', kurz: C.titel, text: String(C.text || '').replace(/,\s*IF\s*\d+[,.]\d+,\s*\d+\s*TSS/, '') }; // TSS und IF stehen auf der Bühne und unter Technik – keine zweite, leicht andere Zahl
    const R = reizVon(E);
    return { farbe: R.farbe, kurz: R.name, text: R.text };
  }

  /* ---------- Die Kachel einer Einheit (Heute, Tagesansicht, Trainingsbuch) ---------- */
  function signaturKlein(E, neu) {
    const S = serie(E, neu);
    if (S) { const D = signatur(E, S, BREIT && BREIT.matches ? 96 : 64); if (D) return welle(D, { h: 28, cls: 'tf-ht-welle' }); } // am Laptop feiner, wie die Bühne
    return zonenBand(E) || el('span', { class: 'tf-ht-leer', text: E.eigen ? 'Eigene Einheit – von Hand abgehakt' : 'Ohne Puls aufgezeichnet' });
  }
  function kmText(E) { const B = E.B; if (!B.km) return null; return B.sport === 'swim' ? nf(Math.round(B.km * 1000)) + ' m' : nf(B.km, 1) + ' km'; }
  // Version 26: im Trainingsbuch lädt der Verlauf erst, wenn die Kachel ins Bild kommt – vorher das Zonenband der Uhr
  const SICHT = typeof IntersectionObserver === 'function' ? new IntersectionObserver((L) => L.forEach((x) => { if (!x.isIntersecting) return; SICHT.unobserve(x.target); const f = x.target.tfLaden; x.target.tfLaden = null; if (f) sicher(f); }), { rootMargin: '160px' }) : null;
  function spaeter(E, w, danach) {
    const fuell = (S) => { const D = S ? signatur(E, S, BREIT && BREIT.matches ? 96 : 64) : null; w.replaceChildren(D ? welle(D, { h: 28, cls: 'tf-ht-welle' }) : zonenBand(E) || el('span', { class: 'tf-ht-leer', text: E.eigen ? 'Eigene Einheit – von Hand abgehakt' : 'Ohne Puls aufgezeichnet' })); };
    const S0 = SERIE.get(E.id); fuell(S0 || null); if (S0 && danach) sicher(danach);
    if (S0 === undefined && (E.C || (E.B.sport === 'swim' && schwimmAna(E.id))) && !E.eigen && SICHT) { w.tfLaden = () => { const S = serie(E, () => { const S2 = SERIE.get(E.id); if (S2) { fuell(S2); if (danach) sicher(danach); } }); if (S) { fuell(S); if (danach) sicher(danach); } }; SICHT.observe(w); }
  }
  function kachel(E, neu, o) {
    o = o || {};
    const B = E.B, f = befund(E), chev = svgIco('i-chev'); chev.classList.add('tf-chev');
    const meta = (o.meta || [E.zeit, dauer(E.min), kmText(E)]).filter(Boolean).join(' · ');
    const w = el('span', { class: 'tf-ht-w' }), fP = el('i', { style: 'background:var(--tf-' + f.farbe + ')' }), fT = el('span', { text: f.kurz });
    const mitIv = () => { const IV = f.kurz === 'Härter als geplant' ? null : ivVon(E, SERIE.get(E.id)); if (IV) { fP.style.background = 'var(--tf-' + (TON_FARBE[IV.A.ton] || 'gray') + ')'; fT.textContent = IV.kurz; } }; // Version 71: mit Intervallen steht hier, wie sie saßen
    if (o.lazy) spaeter(E, w, mitIv); else { w.appendChild(signaturKlein(E, neu)); mitIv(); }
    const b = el('button', { type: 'button', class: 'tf-ht-e', style: '--c:var(--tf-' + E.sp.farbe + ')', 'aria-label': E.titel + ', ' + meta + ', ' + Math.round(B.tss || 0) + ' TSS – Analyse öffnen' },
      el('span', { class: 'tf-ht-i' }, svgIco(E.sp.icon)),
      el('span', { class: 'tf-ht-t' }, el('b', { text: E.titel }), el('small', { class: 'tnum', text: meta })),
      el('span', { class: 'tf-ht-z' }, el('b', { class: 'num', text: String(Math.round(B.tss || 0)) }), el('small', { text: 'TSS' })),
      w,
      el('span', { class: 'tf-ht-f' }, fP, fT, el('em', null, 'Analyse', chev)));
    b.addEventListener('click', () => T.geh((o.ziel || 'heute/einheit/') + E.id));
    return b;
  }
  /* ---------- Analyse: 1. Bühne ---------- */
  function hauptZahlen(E, IV) { // [Wert, Einheit, Beschriftung, zum Vergleich]
    const B = E.B, G = E.G || {}, sec = +G.moving_s || +G.dur_s || B.min * 60, Z = [], SI = sicher(() => sollIst(E)), AE = sicher(() => aehnliche(E, 5), []) || [];
    const sonst = (f, fmt, gr) => { const V = AE.map(f).filter((x) => x != null && x > 0).sort((x, y) => x - y); return V.length >= 3 ? 'sonst ' + fmt(V[V.length >> 1]) + (gr || '') : null; }; // Version 71: der Mittelwert ähnlicher Einheiten als Maßstab
    Z.push([dauer(E.min).replace(/ (h|min)$/, ''), E.min >= 60 ? 'h' : 'min', 'Dauer', SI && SI.e.min ? 'geplant ' + dauer(SI.e.min).replace(/ (h|min)$/, '') : null]);
    if (E.aktiv) Z.push([dauer(E.aktiv).replace(/ (h|min)$/, ''), E.aktiv >= 60 ? 'h' : 'min', B.sport === 'kraft' ? 'in Sätzen' : 'davon aktiv']);
    if (B.km) Z.push(B.sport === 'swim' ? [nf(Math.round(B.km * 1000)), 'm', 'Strecke'] : [nf(B.km, B.km >= 100 ? 0 : 1), 'km', 'Strecke']);
    if (IV && IV.haupt) { const g = IV.haupt; Z.push([IVM().wz(g.w, IV.sport), IV.sport === 'rad' ? 'W' : IV.sport === 'schwimm' ? '/100 m' : '/km', g.n > 1 ? 'Intervalle' : 'Tempoblock', null]); }
    else if (B.sport === 'run' && zahl(G.dist_m)) Z.push([mmss(sec / (G.dist_m / 1000)), '/km', G.laufband && !G.band_km ? 'Tempo laut Uhr' : 'Tempo', sonst((F) => tempoLauf(F.G), mmss)]);
    else if (B.sport === 'bike' && zahl(G.np_w)) Z.push([String(G.np_w), 'W', 'Normalized Power', sonst((F) => zahl(F.G && F.G.np_w), (v) => Math.round(v))]);
    else if (B.sport === 'bike' && zahl(G.avg_w)) Z.push([String(G.avg_w), 'W', 'Leistung']);
    else if (B.sport === 'bike' && zahl(G.dist_m)) Z.push([nf((G.dist_m / sec) * 3.6, 1), 'km/h', 'Tempo']);
    else if (B.sport === 'swim' && zahl(G.dist_m)) Z.push([mmss(sec / (G.dist_m / 100)), '/100 m', 'Tempo', sonst((F) => tempoSchwimm(F.G), mmss)]);
    else if (zahl(G.avg_hr)) Z.push([String(G.avg_hr), 'bpm', 'Puls', sonst(puls, (v) => Math.round(v))]);
    Z.push([String(Math.round(B.tss || 0)), 'TSS', 'Belastung', sonst((F) => zahl(F.B.tss), (v) => Math.round(v))]);
    if (Z.length < 4 && zahl(G.avg_hr) && !Z.some((z) => z[1] === 'bpm')) Z.splice(Z.length - 1, 0, [String(G.avg_hr), 'bpm', 'Puls']);
    return Z.slice(0, 4);
  }
  function held(E, S, IV, F) {
    const B = E.B, U = urteil(E, IV, F);
    if (!E.ort && IV && IV.haupt.n > 1 && !(E.plan && E.plan.e && E.plan.e.titel) && GENERISCH.test(E.titel) && IVM().artVon(IV)) { E.ort = E.titel.replace(GENERISCH, '').trim(); E.titel = IV.text; } // ältere Einheit: der Name kommt erst mit dem Verlauf
    const c = el('article', { class: 'tf-card tf-buehne tf-ei-held tf-b-' + E.sp.buehne, 'aria-label': 'Deine Einheit' });
    const ende = E.zeit && E.G && E.G.dur_s ? (() => { const [h, m] = E.zeit.split(':').map(Number), t = h * 60 + m + Math.round(+E.G.dur_s / 60); return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); })() : null;
    c.append(el('div', { class: 'tf-ei-o' }, el('span', { class: 'tf-augenbraue' }, svgIco(E.sp.icon), ' ' + (E.zeit ? E.zeit + (ende ? '–' + ende : '') + ' Uhr' : tagText(B.date)) + (E.ort ? ' · ' + E.ort : '')), E.eigen ? el('span', { class: 'tf-ei-marke', text: String(E.id).indexOf('eigen:gym:') === 0 ? 'Gym der App' : 'Eigene Einheit' }) : E.G && E.G.laufband ? el('span', { class: 'tf-ei-marke', text: 'Laufband' }) : null),
      el('h2', { class: 'tf-ei-t', text: E.titel }), el('p', { class: 'tf-an-u', 'data-ton': U.ton, id: 'ei-urteil' }, el('i', { class: 'tf-an-p', style: 'background:var(--tf-' + (TON_FARBE[U.ton] || 'gray') + ')', 'aria-hidden': 'true' }), el('b', { text: U.titel }), U.text ? el('span', { text: U.text }) : null));
    // Die Spur: der echte Verlauf – sonst die Zeit in den Pulszonen
    const D = S ? sicher(() => spur(E, S, IV)) : null;
    if (D) c.appendChild(D);
    else if (S === undefined) c.appendChild(el('div', { class: 'tf-ei-sig' }, el('span', { class: 'tf-ei-sig-k' }, el('span', { text: 'Verlauf wird geladen …' })), el('div', { class: 'tf-ei-sig-platz' })));
    else { const Z = zonenBand(E, true); if (Z) c.appendChild(el('div', { class: 'tf-ei-sig' }, el('span', { class: 'tf-ei-sig-k' }, el('span', { text: 'Zeit in den Pulszonen' }), el('small', { text: 'Minuten je Zone der Uhr' })), Z, zonenLegende(E))); }
    if (S && NACH.get(E.id) === 'laeuft') c.appendChild(el('p', { class: 'tf-caption tf-an-laedt', text: 'Dreiklang holt gerade den feinen Verlauf von Garmin – gleich steht hier mehr.' }));
    const HZ = hauptZahlen(E, IV);
    c.appendChild(el('div', { class: 'tf-ei-zahlen tf-an-hz' + (HZ.length === 3 ? ' drei' : '') }, ...HZ.map(([v, u, l, s]) => el('div', null, el('b', { class: 'num' }, v, el('span', { class: 'tf-u', text: u })), el('small', { text: l }), s ? el('small', { class: 'tf-an-sonst tnum', text: s }) : null))));
    const wxH = wetter(E), wxW = wxH ? sicher(() => DT().wetterWort(wxH)) : null, wo = [!drinnen(E) && E.G && E.G.ort ? String(E.G.ort) : null, wxW ? wxW.kurz : null].filter(Boolean); // Version 65
    if (wo.length) c.appendChild(el('p', { class: 'tf-ei-wo' }, svgIco('i-pin'), el('span', { text: wo.join(' · ') })));
    return c;
  }
  function zonenLegende(E) {
    const Z = zonen5(E); if (!Z) return null;
    return el('div', { class: 'tf-ei-zleg tnum' }, ...Z.map((x, i) => el('span', null, el('i', { class: 'z' + (i + 1) }), 'Z' + (i + 1) + ' ' + Math.round(x.min))));
  }

  /* ---------- Version 71: die Analyse in Kapiteln ----------
     Bis Version 70 standen nach jeder Einheit ein langes Fazit und zwölf zugeklappte Karten untereinander. Jetzt: oben die Bühne mit
     dem Urteil, der ganzen Einheit als Bild (Spur) und vier Zahlen, darunter eine Leiste mit Kapiteln, die beim Scrollen stehen bleibt.
       Überblick   Auf einen Blick (richtig ausgeführt? · was hat es gebracht? · VO2max · wirst du besser?), wie es weitergeht, Fazit, Plan
       Intervalle  nur, wenn welche da sind (ausdauer.js)
       Verlauf     Diagramm mit Abschnitten, Erkenntnisse, Strecke, Steigung, Bedingungen
       Wirkung     Trainingseffekt, Fitness-Konto, Erholung oder der Morgen danach
       Vergleich   ähnliche Einheiten und deine letzten zwölf Wochen
       Technik     Laufdynamik, Leistung, Schwimmen – bei Kraft die Übungen
     Alle Karten sind offen; ein Kapitel entsteht erst, wenn du es antippst. */
  const KAPITEL = [['ueberblick', 'Überblick'], ['intervalle', 'Intervalle'], ['verlauf', 'Verlauf'], ['wirkung', 'Wirkung'], ['vergleich', 'Vergleich'], ['technik', 'Technik']];
  let KAP = { id: null, k: 'ueberblick' };
  const IVM = () => window.tfIntervalle;
  const ivVon = (E, S) => (S && IVM() ? sicher(() => IVM().auswerten(E, S)) : null);
  function oeffne(id, k, sprung) { // eine Einheit gleich beim richtigen Kapitel öffnen
    KAP = { id: String(id), k: k || 'ueberblick', sprung: sprung || null }; T.geh((/^training\/buch(\/|$)/.test(T.route() || '') ? 'training/buch/' : 'heute/einheit/') + id);
  }
  const sanft = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  /* ---------- Die Spur: die ganze Einheit als ein Bild ----------
     Höhe = Watt, Tempo oder Puls. Ohne Intervalle gefärbt nach Zone; mit Intervallen steht jedes als Block in der Farbe, wie es zur
     Vorgabe lag, dahinter der Zielbereich. Darunter der Puls. Mit dem Finger darüber: Zeit, Tempo oder Watt und Puls an dieser Stelle. */
  const SPUR_DA = new Set();
  function spur(E, S, IV) {
    const breit = !!(BREIT && BREIT.matches), n = breit ? 168 : 92, D = signatur(E, S, n); if (!D) return null;
    const sp = E.B.sport, rad = sp === 'bike', schw = sp === 'swim', T1 = D.T * 60, I = IV ? IV.saetze.flatMap((g) => g.reps.map((r) => ({ von: r.von, bis: r.bis, l: r.l, nr: r.nr, w: r.w, b: g.band && g.band.m === 'w' ? g.band : null, n: g.n }))).sort((a, b) => a.von - b.von) : [];
    const kopf = el('div', { class: 'tf-sp-k' }), bild = el('div', { class: 'tf-sp-b', role: 'img', 'aria-label': 'Verlauf der Einheit: ' + D.art + (I.length ? ' mit ' + IV.text : '') }), box = el('div', { class: 'tf-sp' }, kopf, bild,
      el('div', { class: 'tf-ei-achse tnum', 'aria-hidden': 'true' }, ...[0, D.T / 2, D.T].map((m) => el('span', { text: m >= 60 ? hm(m / 60) + ' h' : Math.round(m) + ' min' }))));
    const hatHr = D.art !== 'Puls' && S.hr && S.hr.filter((x) => x > 60).length > S.hr.length * 0.4, hN = I.length ? 16 : 0, hA = breit ? 116 : 88, hP = hatHr ? 42 : 0, H = hN + hA + (hP ? 23 + hP : 0);
    bild.style.minHeight = H + 'px';
    const fleck = (farbe, t, cls) => el('span', null, el('i', { class: cls || null, style: farbe ? 'background:var(--tf-' + farbe + ')' : null }), t);
    const legende = () => {
      if (I.length) { const da = new Set(I.map((x) => x.l)), b = IV.haupt.band; kopf.replaceChildren(...[da.has('drin') ? fleck('green', 'im Ziel') : null, da.has('mehr') ? fleck('blue', rad ? 'stärker' : 'schneller') : null, da.has('weniger') ? fleck('orange', rad ? 'schwächer' : 'langsamer') : null, da.has(null) || da.has(undefined) ? fleck(E.sp.farbe, IV.einzeln ? 'Tempoblock' : 'Intervalle') : null, b && b.m === 'w' ? fleck(null, 'Ziel ' + AM().intervall.bandTxt(b, IV.sport), 'ziel') : null].filter(Boolean)); }
      else kopf.replaceChildren(el('b', { text: D.art }), fleck(null, 'locker', 'z0'), fleck(null, 'zügig', 'z1'), fleck(null, 'hart', 'z2'));
    }; legende();
    const wertBei = (t) => { // Werte an einer Stelle (Sekunden)
      const M = S.m, i = Math.max(0, Math.min(M.length - 1, d3.bisectCenter(M, t / 60))), v = S.v ? S.v[i] : null, L = [sek(t)]; if (rad && S.p && S.p[i] != null) L.push(Math.round(S.p[i]) + ' W'); else if (schw && v > 0.3) L.push(mmss(Math.round(100 / v)) + ' /100 m'); else if (!rad && v > 1.2) L.push(mmss(Math.round(1000 / v)) + ' /km');
      if (S.hr && S.hr[i] > 30) L.push('Puls ' + Math.round(S.hr[i])); const g = I.find((x) => t >= x.von && t <= x.bis); if (g && g.n > 1) L.push('Nr. ' + g.nr); return L;
    };
    requestAnimationFrame(() => sicher(() => {
      const W = Math.max(240, Math.floor(bild.clientWidth || 320)), x = (t) => (W * Math.max(0, Math.min(T1, t))) / T1, s = svg('svg', { width: '100%', height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'tf-sp-svg', 'aria-hidden': 'true' }), y = (h) => hN + hA - hA * h, hoch = (w) => { const v = rad ? w : schw ? 100 / w : 1000 / w; return Math.max(0.06, Math.min(1, (v - D.lo) / (D.hi - D.lo))); };
      const st = W / n, bw = Math.max(1.4, st * 0.6), gA = svg('g', { class: 'tf-sp-a' }, s);
      const Z = I.filter((q) => q.b); if (Z.length && D.wert !== 'Puls') { // Zielbereich als ruhiges Band hinter den Blöcken, je zusammenhängender Vorgabe
        const G = []; Z.forEach((q) => { const g = G[G.length - 1]; if (g && g.b === q.b) g.bis = q.bis; else G.push({ b: q.b, von: q.von, bis: q.bis }); }); G.forEach((g) => { const a = y(hoch(rad ? g.b.bis : g.b.von)), b = y(hoch(rad ? g.b.von : g.b.bis)), h = Math.max(5, b - a); svg('rect', { x: x(g.von) - 3, y: (a + b - h) / 2, width: x(g.bis) - x(g.von) + 6, height: h, rx: 3, class: 'tf-sp-ziel' }, gA); });
      }
      D.bars.forEach((b, i) => { if (!b) return; const t = ((i + 0.5) / n) * T1; if (I.some((q) => t > q.von - T1 / n / 2 && t < q.bis + T1 / n / 2)) return; const h = Math.max(2.5, hA * b.h); svg('rect', { x: (i * st + (st - bw) / 2).toFixed(2), y: (hN + hA - h).toFixed(2), width: bw.toFixed(2), height: h.toFixed(2), rx: (bw / 2).toFixed(2), class: I.length ? 'z0' : 'z' + b.z }, gA); });
      I.forEach((q) => { const w0 = x(q.bis) - x(q.von), w = Math.max(2.5, w0 - Math.min(2, w0 * 0.2)), h = Math.max(6, hA * hoch(q.w)); svg('rect', { x: (x(q.von) + (w0 - w) / 2).toFixed(2), y: (hN + hA - h).toFixed(2), width: w.toFixed(2), height: h.toFixed(2), rx: Math.min(4, w / 2).toFixed(2), class: 'tf-sp-iv', style: 'fill:var(--tf-' + (q.l === 'drin' ? 'green' : q.l === 'mehr' ? 'blue' : q.l === 'weniger' ? 'orange' : E.sp.farbe) + ')' }, gA);
        if (q.n > 1 && I.length <= (breit ? 30 : 14) && w0 >= 7) { const t = svg('text', { x: (x(q.von) + w0 / 2).toFixed(1), y: Math.max(10, hN + hA - h - 5).toFixed(1), 'text-anchor': 'middle', class: 'tf-sp-nr' }, gA); t.textContent = String(q.nr); } });
      if (hP) { // Puls: eigene Zeile, eigene Skala
        const Q = S.m.map((m, i) => [m * 60, S.hr[i]]).filter((q) => q[1] > 60), F = Q.map((q) => q[1]).sort((a, b) => a - b), lo = F[Math.floor(F.length * 0.02)] - 4, hi = F[F.length - 1] + 2, y0 = hN + hA + 23, yy = (v) => y0 + hP - ((Math.max(lo, v) - lo) / Math.max(1, hi - lo)) * hP, L = Q.map((q) => x(q[0]).toFixed(1) + ',' + yy(q[1]).toFixed(1));
        const ab = svg('g', { class: 'tf-sp-p' }, s); svg('path', { d: 'M' + x(Q[0][0]).toFixed(1) + ',' + (y0 + hP) + 'L' + L.join('L') + 'L' + x(Q[Q.length - 1][0]).toFixed(1) + ',' + (y0 + hP) + 'Z', class: 'tf-sp-hf' }, ab); svg('path', { d: 'M' + L.join('L'), class: 'tf-sp-hl' }, ab);
        const t = svg('text', { x: 0, y: y0 - 6, class: 'tf-sp-t' }, s); t.textContent = 'Puls'; const m = svg('text', { x: W, y: y0 - 6, 'text-anchor': 'end', class: 'tf-sp-t' }, s); m.textContent = 'höchster ' + Math.round(F[F.length - 1]);
      }
      const l = svg('line', { y1: hN, y2: H, class: 'tf-sp-l', opacity: 0 }, s); bild.replaceChildren(s); kopf.style.minHeight = kopf.offsetHeight + 'px'; /* beim Darüberfahren springt das Bild nicht */ if (!SPUR_DA.has(E.id)) { SPUR_DA.add(E.id); if (sanft() === 'smooth') s.classList.add('neu'); }
      let zu = 0; const zeig = (ev) => { const b = s.getBoundingClientRect(), t = Math.max(0, Math.min(T1, ((ev.clientX - b.left) / b.width) * T1)); l.setAttribute('x1', x(t)); l.setAttribute('x2', x(t)); l.setAttribute('opacity', 1); clearTimeout(zu); const L = wertBei(t); kopf.replaceChildren(...L.map((q, i) => el(i ? 'span' : 'b', { class: 'tnum', text: q }))); };
      const weg = (sofort) => { clearTimeout(zu); zu = setTimeout(() => { l.setAttribute('opacity', 0); legende(); }, sofort === true ? 0 : 1600); };
      s.addEventListener('pointerdown', zeig); s.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || ev.pressure > 0 || ev.buttons) zeig(ev); }); s.addEventListener('pointerleave', () => weg(true)); s.addEventListener('pointerup', () => weg()); s.addEventListener('pointercancel', () => weg(true));
    }));
    return box;
  }

  /* ---------- Überblick ---------- */
  const F_TON = { green: 'gut', yellow: 'hinweis', orange: 'hinweis', red: 'achtung', blue: 'neutral', gray: 'neutral' };
  const saetze = (t, n) => { const L = String(t || '').match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]?/g) || []; return L.slice(0, n).join('').trim(); }; // die ersten n Sätze – ein Punkt in „1. Schwelle“ oder „4.200“ trennt nicht
  function urteil(E, IV, F) { // das Erste, was du liest: eine Zeile, eine Farbe
    if (F && F.kopf && /^Schmerz/.test(F.kopf.titel)) return { ton: F.kopf.ton, titel: F.kopf.titel, text: (F.schlecht[0] || {}).text || '' };
    const sw = IVM() ? sicher(() => IVM().weh(E)) : null; if (sw && /^Erst/.test(sw.titel)) return { ton: 'achtung', titel: 'Schmerz geht vor', text: IV ? IV.kurz : '' }; // im Check nach der Einheit notiert
    const f = befund(E), SI = sicher(() => sollIst(E)); if (IV && !(SI && SI.reiz === 'haerter')) return { ton: IV.A.ton, titel: IV.A.titel, text: IV.A.kurz !== IV.A.titel ? IV.A.kurz : IV.B ? IV.B.titel : '' };
    return { ton: F_TON[f.farbe] || 'neutral', titel: f.kurz, text: '' };
  }
  function antworten(E, S, IV, F) { // → [{ id, frage, ton, titel, text, kap, sprung }]
    const L = [], SI = sicher(() => sollIst(E)), f = befund(E), R = reizVon(E), D = sicher(() => teVon(E)), s = E.B.sport, kraft = s === 'kraft';
    const te = D && D.aer && !kraft ? 'Trainingseffekt ' + nf(D.aer.wert, 1) + ', ' + D.aer.name : null;
    if (IV) {
      const A1 = IV.A, B1 = IV.B, C1 = IV.C, D1 = IV.D, hart = SI && SI.reiz === 'haerter';
      L.push({ id: 'a', frage: 'Richtig ausgeführt?', ton: hart ? 'hinweis' : A1.ton, titel: hart ? 'Härter als geplant' : A1.kurz !== A1.titel ? A1.kurz : A1.titel, text: (hart ? 'Geplant war locker. ' : '') + A1.text, kap: 'intervalle', sprung: 'iv-a' });
      if (B1) L.push({ id: 'b', frage: 'Was hat es gebracht?', ton: B1.ton, titel: B1.titel, text: saetze(B1.text, 2), kap: 'intervalle', sprung: 'iv-b' });
      if (C1) L.push({ id: 'c', frage: 'Was macht das mit deiner VO2max?', ton: C1.ton, titel: C1.titel, text: saetze(C1.text, 2), kap: 'intervalle', sprung: 'iv-c' });
      if (D1) L.push({ id: 'd', frage: 'Wirst du besser?', ton: D1.ton, titel: D1.titel, text: D1.kurz || saetze(D1.text, 2), kap: 'intervalle', sprung: 'iv-d' });
      return L;
    }
    const schl = F && F.schlecht[0], gut = F && F.gut.find((x) => x.id !== 'plan') || (F && F.gut[0]);
    if (SI) L.push({ id: 'a', frage: 'Wie geplant?', ton: F_TON[f.farbe] || 'neutral', titel: 'Dauer ' + Math.round(SI.r * 100) + ' %' + (SI.reiz ? ', ' + { passt: 'Reiz getroffen', haerter: 'härter als gedacht', lockerer: 'lockerer als gedacht', grau: 'zwischen den Zonen', spitzen: 'mit harten Spitzen' }[SI.reiz] : ''), text: f.text, kap: 'ueberblick', sprung: 'ei-plan' });
    else if (schl || gut) { const x = schl || gut; L.push({ id: 'a', frage: 'Sauber ausgeführt?', ton: schl ? 'hinweis' : 'gut', titel: x.titel, text: saetze(x.text, 2), kap: 'ueberblick', sprung: 'ei-fazit' }); }
    if (R !== REIZ.allgemein || te) L.push({ id: 'b', frage: 'Was hat es gebracht?', ton: 'gut', titel: kraft ? 'Kraft für Sehnen und Ökonomie' : { Erholung: 'Erholung, kaum neue Müdigkeit', Grundlage: 'Reiz für deine Grundlage', 'Lange Grundlage': 'Reiz für Grundlage und Haltbarkeit', Tempo: 'Reiz für dein Dauertempo', Schwelle: 'Reiz für deine Schwelle', VO2max: 'Reiz für deine VO2max', 'Anaerob & Spitzen': 'Reiz für Sprintkraft', Renntempo: 'Übung für dein Renntempo', Gemischt: 'Von allem etwas' }[R.name] || R.name, text: saetze(R.text, 1) + (te ? ' ' + te + '.' : ''), kap: 'wirkung', sprung: 'ei-wirkung' });
    const ef = sicher(() => effGegen(E)); if (ef) L.push({ id: 'd', frage: 'Wirst du besser?', ton: ef.d >= 1.5 ? 'gut' : ef.d <= -1.5 ? 'hinweis' : 'neutral', titel: ef.d >= 1.5 ? 'Sparsamer als in ähnlichen ' + E.sp.mehrd : ef.d <= -1.5 ? 'Heute mehr Aufwand als sonst' : 'Auf dem Niveau ähnlicher ' + E.sp.mehrz, text: sg(ef.d, 0) + ' % ' + (ef.art === 'run' ? 'Meter' : 'Watt') + ' pro Herzschlag.' + (ef.d <= -1.5 ? ' Hitze, Müdigkeit, Wind oder Gelände drücken diesen Wert.' : ef.d >= 1.5 ? ' Dein Herz arbeitet für dasselbe ' + (ef.art === 'run' ? 'Tempo' : 'Watt') + ' weniger.' : ''), kap: 'vergleich', sprung: 'ei-vergleich' });
    else if (s === 'swim') { const p0 = tempoSchwimm(E.G), V = aehnliche(E, 3).map((x) => tempoSchwimm(x.G)).filter((x) => x).sort((x, y) => x - y), d = p0 && V.length ? V[V.length >> 1] - p0 : null; if (d != null) L.push({ id: 'd', frage: 'Wirst du besser?', ton: d >= 1.5 ? 'gut' : d <= -1.5 ? 'hinweis' : 'neutral', titel: d >= 1.5 ? 'Schneller als in ähnlichen Einheiten' : d <= -1.5 ? 'Langsamer als in ähnlichen Einheiten' : 'So schnell wie in ähnlichen Einheiten', text: 'Heute ' + mmss(p0) + ' /100 m, sonst ' + mmss(V[V.length >> 1]) + '. Pausen und Technikübungen verschieben diesen Wert.', kap: 'vergleich', sprung: 'ei-vergleich' }); }
    return L;
  }
  function blickKarte(E, S, IV, F) {
    const L = sicher(() => antworten(E, S, IV, F), []) || []; if (!L.length) return null;
    const c = kart({ cls: 'tf-an-blick', farbe: E.sp.farbe, icon: 'i-question', titel: 'Auf einen Blick', sub: '' }); c.id = 'ei-blick'; const box = el('div', { class: 'tf-an-l' });
    L.forEach((x) => { const b = el('button', { type: 'button', class: 'tf-an-z', 'data-frage': x.id }, el('span', { class: 'tf-an-f' }, el('i', { class: 'tf-an-p', style: 'background:var(--tf-' + (TON_FARBE[x.ton] || 'gray') + ')', 'aria-hidden': 'true' }), x.frage), el('b', { text: x.titel }), x.text ? el('small', { text: x.text }) : null, svgIco('i-chev')); b.addEventListener('click', () => zeigeKapitel(x.kap, x.sprung)); box.appendChild(b); });
    c.appendChild(box); return c;
  }
  const erholBand = (tss) => (tss < 150 ? { h: 24, t: 'Bis morgen meist erholt', x: 'Unter 150 Punkten an einem Tag ist die Ermüdung am nächsten Morgen meist verflogen.' }
    : tss < 300 ? { h: 48, t: 'Morgen noch etwas müde, übermorgen frisch', x: '150 bis 300 Punkte an einem Tag: Restmüdigkeit am nächsten Tag ist normal, am übernächsten meist weg.' }
      : tss < 450 ? { h: 72, t: 'Auch übermorgen noch Restmüdigkeit', x: '300 bis 450 Punkte an einem Tag wirken mehrere Tage nach – plane danach locker.' }
        : { h: 96, t: 'Mehrere Tage Restmüdigkeit', x: 'Über 450 Punkte an einem Tag: wie ein langes Rennen – mehrere ruhige Tage einplanen.' });
  // Eine Einheit ist schnell verdaut, eine harte Woche nicht: Ist die Form (Fitness minus Müdigkeit) am Morgen danach tief im Minus, steht das dabei
  const sehrMuede = (E, tss) => { const p = (rowsOf('pmc') || []).find((r) => r.date === E.B.date), f = p && p.ctl != null && p.atl != null ? p.ctl - p.atl : null; return f != null && f < -25 && tss < 300 ? 'Diese Einheit steckst du bis ' + (tss < 150 ? 'morgen' : 'übermorgen') + ' meist weg. Insgesamt bist du aber sehr müde (Form ' + sg(f, 0) + ').' : null; };
  function weiterKarte(E, IV, F) { // Nächstes Mal · Erholung · was morgen ansteht
    const Z = [], add = (icon, k, b, t, kap, sprung) => Z.push({ icon, k, b, t, kap, sprung }), sw = IVM() ? sicher(() => IVM().weh(E)) : null, N = sw || (IV && IV.N ? IV.N : F && F.naechstes[0] ? { titel: '', text: F.naechstes[0].text } : null);
    if (N && !(F && F.kopf && /^Schmerz/.test(F.kopf.titel))) add('i-target', 'Beim nächsten Mal', N.titel, N.text, IV ? 'intervalle' : null, IV ? 'iv-n' : null); else if (N && F && F.naechstes[0]) add('i-heart', 'Zuerst', '', F.naechstes[0].text);
    const U = sicher(() => morgenDanach(E.B.date)), tag = alle().filter((b) => b.date === E.B.date), tss = tag.reduce((s, b) => s + (+b.tss || 0), 0); if (U) add('i-moon', 'Am Morgen danach', U.t, U.x, 'wirkung', 'ei-danach'); else { const B1 = erholBand(tss), SM = sehrMuede(E, tss); if (SM) add('i-moon', 'Erholung', 'Morgen locker oder frei', SM, 'wirkung', 'ei-erholung'); else add('i-moon', 'Erholung', B1.t, B1.x + (tag.length > 1 ? ' Gezählt ist der ganze Tag mit ' + Math.round(tss) + ' Punkten.' : ''), 'wirkung', 'ei-erholung'); }
    const h = localDate(), P = window.tfPlan, d = E.B.date === h ? plus(h, 1) : null, m = d && P && P.tagStatus ? sicher(() => P.tagStatus(d)) : null; if (m && m.imPlan) { const L = m.einheiten.filter((e) => !e.rennen); add('i-cal', 'Morgen im Plan', L.length ? L.map((e) => e.titel + ', ' + e.min + ' min').join(' und ') : 'Ruhetag', L.length ? (L.some((e) => HART.includes(e.art)) && tss >= 150 ? 'Morgen früh prüft Dreiklang deinen Tune und kürzt, wenn nötig.' : '') : 'Genau dann verarbeitet dein Körper das Training.'); }
    if (!Z.length) return null; const c = kart({ cls: 'tf-an-weiter', farbe: 'teal', icon: 'i-next', titel: 'So geht es weiter', sub: '' }); c.id = 'ei-weiter';
    c.appendChild(el('div', { class: 'tf-an-w3' }, ...Z.map((z) => { const k = el(z.kap ? 'button' : 'div', Object.assign({ class: 'tf-an-wz' }, z.kap ? { type: 'button' } : {}), svgIco(z.icon), el('span', null, el('em', { text: z.k }), z.b ? el('b', { text: z.b }) : null, z.t ? el('small', { text: z.t }) : null), z.kap ? svgIco('i-chev') : null); if (z.kap) k.addEventListener('click', () => zeigeKapitel(z.kap, z.sprung)); return k; }))); return c;
  }
  /* Schwimmen: jede Bahn ein Punkt – oben ist schneller */
  function schwimmVerlauf(E, S, IV) {
    const B = S && S.bahnen; if (!Array.isArray(B) || B.length < 4) return null; const pool = S.becken || 25, c = kart({ cls: 'tf-ei-verl tf-an-bahn', farbe: 'blue', icon: 'i-wave', titel: 'Bahn für Bahn', sub: B.length + ' Bahnen zu ' + nf(pool, pool % 1 ? 1 : 0) + ' m' + (S.ab && S.ab.art !== 'gleichmaessig' ? ', ' + S.ab.text : '') }); c.id = 'ei-verlauf';
    const box = el('div', { class: 'tf-chart', style: 'min-height:200px' }), css = +athlet().css_s_100m || null, R = B.map((b, i) => ({ i, m: b[0] / 60, p: (b[1] / pool) * 100, z: b[2], st: b[3], bis: b[0] + b[1] })).filter((r) => r.p > 40 && r.p < 300), W = R.map((r) => r.p).sort((x, y) => x - y), I = S.ab ? (S.ab.teile || []).filter((t) => t.typ === 'int' || t.typ === 'block') : []; c.appendChild(box);
    const STIL = ['Kraul', 'Rücken', 'Brust', 'Schmetterling', 'Technik', 'Gemischt', 'Lagen'];
    const malen = (mark) => { const lo = Math.max(W[0] - 4, 40), hi = Math.min(W[Math.floor(W.length * 0.97)] + 8, 240), T1 = Math.max(...R.map((r) => r.bis)) / 60, P = plot(box, { h: (box.clientWidth || 0) >= 640 ? 240 : 200, y: [lo, hi], yinvert: true, ny: 4, yfmt: mmss, xlin: true, x: [0, T1], xtv: d3.range(0, T1 + 0.01, T1 > 70 ? 20 : T1 > 30 ? 10 : 5), xfmt: (v) => Math.round(v) + ' min', label: 'Zeit pro 100 m, Bahn für Bahn' });
      I.forEach((t) => svg('rect', { x: P.xs(t.von / 60), y: P.top, width: Math.max(1, P.xs(t.bis / 60) - P.xs(t.von / 60)), height: P.xb - P.top, class: 'tf-ex-band' }, P.g)); if (mark) svg('rect', { x: P.xs(mark[0] / 60), y: P.top, width: Math.max(2, P.xs(mark[1] / 60) - P.xs(mark[0] / 60)), height: P.xb - P.top, class: 'tf-ex-sel-r' }, P.g); if (css && css > lo && css < hi) refLine(P, css, col('blue'));
      R.forEach((r) => svg('circle', { cx: P.xs(r.m + (r.bis / 60 - r.m) / 2), cy: P.ys(Math.max(lo, Math.min(hi, r.p))), r: 3.2, fill: col(r.st === 4 ? 'fg3' : 'blue'), opacity: I.length && !I.some((t) => r.m * 60 >= t.von - 2 && r.m * 60 < t.bis - 2) ? 0.35 : 0.95 }, P.g));
      hoverTime(box, P, R, (r) => r.m, (r) => 'Bahn ' + (r.i + 1), (r) => [{ label: 'Tempo', value: mmss(Math.round(r.p)) + ' /100 m', color: col('blue') }, { label: 'Züge', value: r.z ? String(r.z) : '–', color: col('fg3') }, { label: 'Stil', value: STIL[r.st] || '–', color: col('fg3') }], [{ y: (r) => Math.max(lo, Math.min(hi, r.p)), color: col('blue') }]); };
    requestAnimationFrame(() => sicher(malen)); c._zeige = (von, bis) => { sicher(() => malen([von, bis])); c.scrollIntoView({ block: 'start', behavior: sanft() }); };
    c.append(el('div', { class: 'tf-legend' }, el('span', null, el('i', { style: 'background:var(--tf-blue)' }), 'eine Bahn'), css ? el('span', null, el('i', { class: 'tf-dash', style: 'color:var(--tf-blue)' }), 'CSS ' + mmss(css)) : null, I.length ? el('span', null, el('i', { class: 'tf-band' }), 'Intervalle') : null), el('p', { class: 'tf-caption', text: 'Oben ist schneller. Aus den Bahnen deiner Uhr; graue Punkte sind Technikbahnen.' })); return c;
  }

  /* ---------- 2. Wirkung: Trainingseffekt und Hauptreiz ---------- */
  const TE_STUFE = [[1, 'keine Wirkung'], [2, 'geringe Wirkung'], [3, 'erhaltend'], [4, 'verbessernd'], [5, 'stark verbessernd'], [Infinity, 'überlastend']];
  const teText = (x) => TE_STUFE.find(([g]) => x < g)[1];
  function skala(wert, max, farbe, titel) { // kleines Zifferblatt wie der Tune: Striche, pinker Punkt auf dem Wert
    const S = 132, c = S / 2, a0 = -120, sweep = 240, N = 40, frac = Math.max(0, Math.min(1, (wert || 0) / max)), an = Math.round(frac * N);
    const s = svg('svg', { viewBox: '0 0 ' + S + ' 108', class: 'tf-ei-skala-svg', 'aria-hidden': 'true' }); // unten offen – der untere Rand wird nicht gebraucht
    const pt = (a, r) => [c + r * Math.sin((a * Math.PI) / 180), c - r * Math.cos((a * Math.PI) / 180)];
    for (let i = 0; i <= N; i++) {
      const a = a0 + (sweep * i) / N, gross = i % 8 === 0, lit = an > 0 && i <= an, p0 = pt(a, gross ? 46 : 50), p1 = pt(a, 60);
      svg('path', { d: 'M' + p0[0].toFixed(2) + ',' + p0[1].toFixed(2) + 'L' + p1[0].toFixed(2) + ',' + p1[1].toFixed(2), stroke: lit ? col(farbe) : col('fill'), 'stroke-width': gross ? 3 : 2.4, 'stroke-linecap': 'round', opacity: lit ? (0.4 + (0.6 * i) / Math.max(1, an)).toFixed(2) : 1 }, s);
    }
    if (wert != null) { const m = pt(a0 + sweep * frac, 55); svg('circle', { cx: m[0].toFixed(2), cy: m[1].toFixed(2), r: 5, fill: col('pink'), stroke: col('card'), 'stroke-width': 2 }, s); }
    return el('div', { class: 'tf-ei-skala', role: 'img', 'aria-label': titel + ' ' + (wert == null ? 'unbekannt' : nf(wert, 1) + ' von ' + max) }, s,
      el('span', { class: 'tf-ei-skala-z' }, el('b', { class: 'num', text: wert == null ? '–' : nf(wert, max >= 50 ? 0 : 1) }), el('small', { text: 'von ' + max })));
  }
  /* ---------- Version 65: Wetter vor Ort, Ort und Uhrzeit ----------
     Die App fragt Open-Meteo aus dem Browser – nur, wenn du es einschaltest (rechner.wx.an). Abgefragt wird ein Rasterpunkt von
     0,1 Grad (rund 10 km) mit Höhe und Zeitraum: ohne Konto, ohne Cookies, ohne Absenderseite. Das Ergebnis je Einheit (Mittel über
     ihre Zeit, Wind je Stunde) liegt danach in deinem Konto (POST /api/data { wetter }) – so ist es auf jedem Gerät da und wird nicht
     jedes Mal neu geholt. Ausschalten löscht es. Der Startpunkt einer Einheit kommt von Garmin, auf rund einen Kilometer gerundet. */
  let wxC = { q: null, m: new Map() };
  const wxMap = () => { const R = (A().raw && A().raw('wetter')) || []; if (wxC.q !== R) wxC = { q: R, m: new Map(R.map((w) => [String(w.id), w])) }; return wxC.m; };
  const wetter = (E) => wxMap().get(String(E.id)) || null;
  const wxStand = () => { const w = (A().state.rechner || {}).wx; return w && typeof w === 'object' ? (w.an === true ? 'an' : 'aus') : 'offen'; };
  const wxDarf = () => !(A().coach && A().coach.an()) && !A().beispiel() && !A().state.offline; // nur im eigenen Konto und mit Netz
  const ortVon = (G) => (G && G.lat != null && G.lon != null && isFinite(+G.lat) && isFinite(+G.lon) ? { lat: +G.lat, lon: +G.lon } : null);
  const DRINNEN = /^(indoor_|virtual_|treadmill|lap_swimming|strength|yoga|pilates|hiit|stair|elliptical|fitness_equipment|breathwork|cardio|floor_climbing|jump_rope)/;
  const drinnen = (E) => E.eigen || !E.G || DRINNEN.test(String(E.G.type || '')) || !!E.G.laufband;
  function zeitUtc(G) { // Start und Ende in Weltzeit (ms) – die Uhr liefert die Ortszeit und ihren Abstand zur Weltzeit
    if (!G || !G.start || G.tz_min == null) return null;
    const t0 = Date.parse(String(G.start).slice(0, 16) + ':00Z') - +G.tz_min * 60e3, s = +G.elapsed_s || +G.dur_s || 0;
    return isFinite(t0) && s > 0 ? { t0, t1: t0 + s * 1000 } : null;
  }
  const gesamtMin = (E) => { const G = E.G || {}; return (+G.elapsed_s || +G.dur_s || E.min * 60) / 60; };
  const WX_LAUF = new Map(); // Einheit → 'laeuft' | 'fehler' | 'leer' – je Sitzung ein Versuch; nach einem Fehler noch einmal per Knopf
  const wxKandidat = (id, G) => { const o = ortVon(G), z = zeitUtc(G); return o && z ? { id: String(id), lat: o.lat, lon: o.lon, hoehe: G.hoehe_m != null ? +G.hoehe_m : null, t0: z.t0, t1: z.t1, tz: +G.tz_min } : null; };
  function wetterHolen(E, fertig, nochmal) {
    if (wxStand() !== 'an' || !wxDarf() || drinnen(E) || wetter(E)) return;
    if (WX_LAUF.has(E.id) && !(nochmal && WX_LAUF.get(E.id) !== 'laeuft')) return;
    const k0 = wxKandidat(E.id, E.G); if (!k0) return;
    const jetzt = Date.now(), M = wxMap(), z10 = (x) => Math.round(x * 10);
    // dieselbe Rasterzelle, höchstens 91 Tage alt, noch ohne Wetter: kommt mit derselben Abfrage – so braucht es selten mehr als eine
    const mit = rohListe().filter((g) => g && String(g.id) !== E.id && !g.is_parent && !M.has(String(g.id)) && !WX_LAUF.has(String(g.id)) && !DRINNEN.test(String(g.type || '')) && ortVon(g) && z10(g.lat) === z10(k0.lat) && z10(g.lon) === z10(k0.lon))
      .map((g) => wxKandidat(g.id, g)).filter((k) => k && jetzt - k.t0 <= 91 * DAY).slice(-80);
    const K = [k0].concat(mit), g = (sicher(() => DT().wetterGruppen(K, jetzt), []) || []).find((x) => x.ids.includes(E.id));
    if (!g) { WX_LAUF.set(E.id, 'leer'); return; }
    const je = new Map(K.map((k) => [k.id, k]));
    g.ids.forEach((id) => WX_LAUF.set(id, 'laeuft'));
    let gesetzt = false;
    fetch(DT().wetterUrl(g), { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => {
        const neu = {}; let n = 0;
        g.ids.forEach((id) => { const wx = sicher(() => DT().wetterAus(j, je.get(id))); if (wx) { neu[id] = wx; n++; WX_LAUF.delete(id); } else WX_LAUF.set(id, 'leer'); });
        if (!n) return null;
        gesetzt = true;
        A().patch('wetter', (A().raw('wetter') || []).filter((w) => !neu[String(w.id)]).concat(Object.keys(neu).map((id) => Object.assign({ id }, neu[id])))); // rechnet und zeichnet neu
        return A().api('POST', '/api/data', { wetter: neu }).catch(() => null); // steht schon in der Ansicht – fehlt es im Konto, holt es der nächste Besuch nach
      })
      .catch(() => { g.ids.forEach((id) => { if (WX_LAUF.get(id) === 'laeuft') WX_LAUF.set(id, 'fehler'); }); })
      .then(() => { if (!gesetzt && fertig) sicher(fertig); });
  }
  async function wxSchalten(an, msg) {
    const wx = an ? { an: true, seit: localDate() } : { an: false };
    try {
      await A().api('POST', '/api/rechner', { wx });
      A().setRechner(Object.assign({}, A().state.rechner || {}, { wx }));
      if (an) { A().toast('Wetter eingeschaltet'); sicher(render); return; }
      await A().api('POST', '/api/data', { wetter: null });
      WX_LAUF.clear(); A().toast('Wetter ausgeschaltet, gespeicherte Wetterdaten gelöscht');
      A().patch('wetter', []);
    } catch (e) { if (msg) setMsg(msg, e && e.offline ? 'Ohne Netz geht das gerade nicht.' : 'Das hat nicht geklappt – bitte noch einmal versuchen.', true); }
  }
  // Wind auf der Strecke: die Richtungen der Einheit (vom Server, je Viertel der Zeit) gegen den Wind je Stunde
  const windVon = (E, S) => { const wx = wetter(E); return wx && S && S.kurs ? sicher(() => DT().windAuf(S.kurs, wx, gesamtMin(E))) : null; };
  function zielInfo() { // dein nächstes A-Rennen (sonst das nächste Rennen): Name, lange Distanz?, Strecken je Disziplin
    const heute = localDate(), W = (rowsOf('wettkaempfe') || []).filter((r) => r && r.datum >= heute).sort((x, y) => (x.datum < y.datum ? -1 : 1)), z = W.find((r) => r.prio === 'A') || W[0] || null;
    if (!z) return null;
    const k = typeof window.tfDistanz === 'function' ? window.tfDistanz(z.sport, z.distanz) : null, legs = (k && k.legs) || [], km = (t) => { const l = legs.find((x) => x.typ === t); return l ? l.km : null; };
    const std = legs.reduce((s, l) => s + (l.typ === 'bike' ? l.km / 30 : l.typ === 'run' ? l.km / 12 : l.typ === 'swim' ? l.km / 3.5 : 0), 0);
    return { name: z.name ? String(z.name) : k ? k.lang : null, lang: std >= 3.5, radKm: km('bike'), schwimmKm: km('swim') };
  }
  let wirkC = { id: null };
  function wirkVon(E, S) { // was das Wetter mit der Einheit gemacht hat – [] ohne Wetter
    const wx = wetter(E); if (!wx) return [];
    const kurs = S && S.kurs ? S.kurs : null; if (wirkC.id === E.id && wirkC.wx === wx && wirkC.kurs === kurs) return wirkC.L;
    const G = E.G || {}, s = +G.moving_s || +G.dur_s || 0, Z = zielInfo();
    const L = sicher(() => DT().wetterWirkung({ sport: E.B.sport, wx, wind: windVon(E, S), a: athlet(), v: zahl(G.dist_m) && s > 0 ? G.dist_m / s : null, p: zahl(G.avg_w) || zahl(G.np_w), km: zahl(G.dist_m) ? G.dist_m / 1000 : null, bezugKm: Z && Z.radKm ? Z.radKm : null }), []) || [];
    wirkC = { id: E.id, wx, kurs, L }; return L;
  }
  // Uhrzeit: wann du sonst startest, wie lange du wach warst, früh gegen spät bei lockeren Einheiten
  function zeitVonTag(E) {
    if (!E.zeit) return null;
    const von = plus(E.B.date, -84), H = alle().filter((b) => b.sport === E.B.sport && b.date >= von && b.date < E.B.date && String(b.id).indexOf('eigen:') !== 0).map(leicht).filter((F) => F.zeit)
      .map((F) => ({ start: F.zeit, ef: ['erholung', 'grundlage', 'lang'].includes(reizId(F)) ? effizienz(F.G, E.B.sport) : null }));
    const tag = ((A().raw && A().raw('garmin_tage')) || []).find((t) => t && t.date === E.B.date), wach = tag && tag.sleep_end && String(tag.sleep_end).slice(0, 10) === E.B.date ? String(tag.sleep_end).slice(11, 16) : null;
    return sicher(() => DT().tageszeit({ start: E.zeit, min: gesamtMin(E), hist: H, wach }));
  }
  // Dieselbe Strecke: frühere Einheiten mit gleichem Start, gleicher Länge und ähnlichen Höhenmetern
  let streckeC = { id: null };
  function gleiche(E) {
    const Q = rohListe(); if (streckeC.id === E.id && streckeC.q === Q) return streckeC.L;
    const G = E.G, typ = E.B.sport;
    const L = !G || !ortVon(G) || drinnen(E) ? [] : (sicher(() => DT().gleicheStrecke(G, Q.filter((g) => g && !g.is_parent && sportVon(g.type) === typ && g.date <= E.B.date && String(g.start || '') < String(G.start || ''))), []) || []).sort((x, y) => (String(x.start) < String(y.start) ? 1 : -1));
    streckeC = { id: E.id, q: Q, L }; return L;
  }
  function streckeSatz(E) { // „zum 5. Mal“ – und wie heute gegen die früheren Male ausfiel
    const L = gleiche(E), G = E.G; if (!L.length || !G) return null;
    const s = (g) => +g.moving_s || +g.dur_s || 0, md = (V) => { const W = V.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return W.length ? W[W.length >> 1] : null; }, V = L.slice(0, 6);
    const aus = { n: L.length + 1, zuletzt: L[0].date, text: '' }, gegen = V.length === 1 ? 'beim letzten Mal' : 'im Schnitt der letzten ' + V.length + ' Male';
    const hf0 = zahl(G.avg_hr), hfM = md(V.map((g) => zahl(g.avg_hr))), dHf = hf0 && hfM ? Math.round(hf0 - hfM) : null, pulsT = dHf == null ? '' : Math.abs(dHf) < 2 ? ' bei gleichem Puls' : ' bei ' + Math.abs(dHf) + ' Schlägen ' + (dHf < 0 ? 'weniger' : 'mehr') + ' Puls';
    if (E.B.sport === 'run' && zahl(G.dist_m) && s(G) > 0) {
      const p0 = s(G) / (G.dist_m / 1000), pM = md(V.map((g) => (zahl(g.dist_m) && s(g) > 0 ? s(g) / (g.dist_m / 1000) : null)));
      if (pM) { const d = Math.round(p0 - pM); aus.text = (Math.abs(d) < 2 ? 'Gleiches Tempo wie ' : Math.abs(d) + ' Sekunden pro Kilometer ' + (d < 0 ? 'schneller als ' : 'langsamer als ')) + gegen + pulsT + '.'; }
    } else if (E.B.sport === 'bike' && s(G) > 0) {
      const w0 = zahl(G.np_w), wM = md(V.map((g) => zahl(g.np_w))), t0 = s(G), tM = md(V.map((g) => (s(g) > 0 ? s(g) : null)));
      if (w0 && wM) { const d = Math.round(w0 - wM); aus.text = (Math.abs(d) < 3 ? 'Gleiche Leistung wie ' : Math.abs(d) + ' Watt ' + (d > 0 ? 'mehr als ' : 'weniger als ')) + gegen + pulsT + (tM ? ' – ' + (Math.abs(t0 - tM) < 20 ? 'in derselben Zeit' : mmss(Math.round(Math.abs(t0 - tM))) + ' min ' + (t0 < tM ? 'schneller' : 'langsamer')) : '') + '.'; }
      else if (tM) aus.text = (Math.abs(t0 - tM) < 20 ? 'Gleiche Zeit wie ' : mmss(Math.round(Math.abs(t0 - tM))) + ' min ' + (t0 < tM ? 'schneller als ' : 'langsamer als ')) + gegen + pulsT + '.';
    }
    return aus;
  }
  /* ---------- Version 65: Deutung der Einheit ----------
     Trainingseffekt in Worten (Stufe, Lage in der Stufe, Garmins Meldung, üblicher Rahmen, Vergleich mit deinen Einheiten), Bedingungen
     (Uhrzeit, Ort, Wetter vor Ort mit Wirkung), das Fazit (richtig gemacht · nicht rund · fürs Rennen · nächstes Mal · beibehalten),
     mehr je Sportart (Leistungszonen und Rennkorridor, Balance links/rechts, Atmung, Schwimmen, Kraft). Gerechnet in alltag-motor.js (deutung). */
  const DT = () => AM().deutung;
  const REIZ_ID = new Map(Object.keys(REIZ).map((k) => [REIZ[k], k]));
  const reizId = (E) => REIZ_ID.get(reizVon(E)) || 'allgemein';
  const zeile = (farbe, fett, text) => el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-' + farbe + ')' }), fett ? el('b', { text: fett + ' ' }) : null, el('span', { text }));
  let pauseC = { q: null, L: [] };
  function zurueckWochen(datum) { // Wochen seit dem Ende einer Trainingspause (in den 8 Wochen davor) – oder null
    const R = alle(); if (pauseC.q !== R) pauseC = { q: R, L: sicher(() => DT().pausen(R.map((b) => ({ date: b.date, min: b.min, sport: b.sport })), localDate()), []) || [] };
    const p = pauseC.L.filter((x) => !x.offen && x.bis < datum && x.bis >= plus(datum, -56)).pop();
    return p ? Math.max(1, Math.round((toDay(datum) - toDay(p.bis)) / (7 * DAY))) : null;
  }
  const planTyp = (E) => (E.B.sport === 'kraft' || !E.plan ? null : E.plan.s && E.plan.s.typ ? E.plan.s.typ : E.plan.e ? E.plan.e.art : null);
  let teC = { id: null, q: null, D: null };
  function teVon(E) { // alles zum Trainingseffekt dieser Einheit – einmal je Einheit und Datenstand
    const G = E.G || {}, Q = alle(); if (G.te_aer == null && G.te_ana == null) return null;
    if (teC.id === E.id && teC.q === Q && teC.wx === wetter(E)) return teC.D;
    const von = plus(E.B.date, -84), H = Q.filter((b) => b.sport === E.B.sport && b.date >= von && b.date < E.B.date && String(b.id) !== E.id).map(leicht).filter((F) => F.G && F.G.te_aer != null).map((F) => ({ aer: +F.G.te_aer, reiz: reizId(F) }));
    const wx = wetter(E), D = sicher(() => DT().teDeutung({ aer: G.te_aer, ana: G.te_ana, label: G.te_label, msgA: G.te_msg_a, msgB: G.te_msg_b, min: E.min, reiz: reizId(E), plan: planTyp(E), hist: H, warm: !!(wx && wx.t >= 22), zurueck: zurueckWochen(E.B.date) }));
    teC = { id: E.id, q: Q, wx, D }; return D;
  }
  // Skala von 0 bis 5 mit den fünf Stufen: eine Spur für aerob, eine für anaerob – der Punkt sitzt auf dem Wert, die Stufe ist getönt
  function teSkala(D) {
    const KURZ = ['kein', 'gering', 'erhält', 'verbessert', 'stark'];
    const spur = (X, farbe) => {
      const d = el('div', { class: 'tf-te-spur', 'aria-hidden': 'true' });
      for (let i = 0; i < 5; i++) { const f = el('i'); if (X && Math.min(4, X.i) === i) f.style.background = 'color-mix(in srgb, var(--tf-' + farbe + ') 32%, transparent)'; d.appendChild(f); }
      if (X) { const p = el('b'); p.style.left = (X.wert * 20).toFixed(1) + '%'; p.style.background = 'var(--tf-' + farbe + ')'; d.appendChild(p); }
      return d;
    };
    return el('div', { class: 'tf-te-sk', role: 'img', 'aria-label': 'Skala von 0 bis 5' + (D.aer ? ', aerob ' + nf(D.aer.wert, 1) + ' – ' + D.aer.name : '') + (D.ana ? ', anaerob ' + nf(D.ana.wert, 1) + ' – ' + D.ana.name : '') },
      spur(D.aer, 'green'), spur(D.ana, 'orange'),
      el('div', { class: 'tf-te-achse tnum', 'aria-hidden': 'true' }, ...[0, 1, 2, 3, 4, 5].map((v) => el('span', { text: String(v) }))),
      el('div', { class: 'tf-te-namen', 'aria-hidden': 'true' }, ...KURZ.map((n) => el('span', { text: n }))));
  }
  // Wie oft du welche Stufe triffst: sechs Säulen, die Stufe dieser Einheit hervorgehoben
  function teVerteilung(D, sp) {
    const B = D.baender.slice(), i0 = D.aer ? D.aer.i : -1; if (i0 >= 0) B[i0]++; // diese Einheit zählt mit
    const max = Math.max(1, ...B), NAME = ['0–1', '1–2', '2–3', '3–4', '4–5', '5'];
    return el('div', { class: 'tf-te-vert', role: 'img', 'aria-label': 'Aerober Trainingseffekt deiner ' + sp.mehrz + ' in 12 Wochen: ' + B.map((x, i) => NAME[i] + ': ' + x).join(', ') },
      ...B.map((x, i) => { const f = el('i'); f.style.height = (x ? Math.max(4, Math.round((44 * x) / max)) : 2) + 'px'; return el('div', { class: i === i0 ? 'du' : null, 'aria-hidden': 'true' }, el('small', { class: 'tnum', text: x ? String(x) : '' }), f, el('span', { class: 'tnum', text: NAME[i] })); }));
  }
  // Version 71: ein Aufklapper für alles, was man nicht jedes Mal lesen muss
  const mehrDazu = (titel, ...kinder) => { const K = kinder.flat().filter(Boolean); return K.length ? el('details', { class: 'tf-an-mehr' }, el('summary', null, el('span', { text: titel }), svgIco('i-chev')), ...K) : null; };
  /* Version 71: zwei Karten statt einer langen – zuerst, was du gemacht hast (Intensität), dann, was die Uhr daraus schätzt (Trainingseffekt).
     Skala, Garmins eigene Worte und der Vergleich mit zwölf Wochen stehen zum Aufklappen darunter. */
  function wirkung(E) {
    const R = reizVon(E), Z = anteile(E);
    const c = kart({ cls: 'tf-ei-wirk tf-an-k', farbe: R.farbe, icon: 'i-bolt', titel: 'Was sie dir gebracht hat', sub: 'Hauptreiz: ' + R.name }); c.id = 'ei-wirkung';
    if (Z) {
      const zt = { leistung: ['unter 76 % FTP', '76–100 % FTP', 'über FTP'], puls: ['unter VT1', 'VT1 bis VT2', 'über VT2'], uhr: ['Zone 1–2', 'Zone 3', 'Zone 4–5'] }[Z.quelle], mm = (x) => (E.min >= 10 ? Math.round(x * E.min) + ' min' : '');
      const bar = el('div', { class: 'tf-ei-drei', role: 'img', 'aria-label': 'Intensität: ' + Math.round(Z.lo * 100) + ' % locker, ' + Math.round(Z.mid * 100) + ' % dazwischen, ' + Math.round(Z.hi * 100) + ' % hart' });
      [['lo', 'z0'], ['mid', 'z1'], ['hi', 'z2']].forEach(([k, cl]) => { if (Z[k] <= 0.004) return; const d = el('i', { class: cl }); d.style.flex = Z[k] + ' 1 0'; bar.appendChild(d); });
      c.append(el('div', null, el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Intensität' }), el('small', { text: Z.quelle === 'uhr' ? 'Pulszonen der Uhr' : Z.quelle === 'leistung' ? 'nach Leistung' : 'nach Puls zu deinen Schwellen' })), bar,
        el('div', { class: 'tf-an-int' }, ...[['z0', 'Locker', Z.lo, zt[0]], ['z1', 'Dazwischen', Z.mid, zt[1]], ['z2', 'Hart', Z.hi, zt[2]]].map(([cl, n, v, u]) => el('div', null, el('i', { class: cl }), el('b', { class: 'num', text: Math.round(v * 100) + ' %' }), el('span', { text: n }), el('small', { class: 'tnum', text: [mm(v), u].filter(Boolean).join(', ') }))))));
    }
    c.appendChild(el('p', { class: 'tf-an-text', text: R.text }));
    if (E.C && E.C.decoupling_pct != null) {
      const d = E.C.decoupling_pct;
      c.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-' + (d < 5 ? 'green' : d < 8 ? 'yellow' : 'red') + ')' }), el('b', { text: 'Puls stabil? ' }), el('span', { text: 'Puls-Drift ' + (d <= 0 ? '≤ 0' : nf(d, 1)) + ' % – ' + (d < 5 ? 'die Ausdauer trägt, der Puls blieb beim gleichen Tempo ruhig.' : d < 8 ? 'leicht erhöht: Der Puls stieg in der zweiten Hälfte etwas.' : 'hoch: In der zweiten Hälfte lief dir der Puls davon.') })));
    }
    if (R.quelle) c.appendChild(quelle(R.quelle));
    return c;
  }
  function teKarte(E) {
    const G = E.G || {}, D = teVon(E), te = G.te_aer != null ? +G.te_aer : null, ta = G.te_ana != null ? +G.te_ana : null; if (te == null && ta == null) return null;
    const kraft = E.B.sport === 'kraft', unter = (X) => (X ? X.name : '–'), c = kart({ cls: 'tf-an-k tf-ei-tek', farbe: 'green', icon: 'i-gauge', titel: 'Trainingseffekt deiner Uhr', sub: kraft ? 'Bei Kraft nur ein grober Wert' : 'Von der Uhr aus dem Puls geschätzt' }); c.id = 'ei-te';
    c.appendChild(el('div', { class: 'tf-ei-te' },
      el('div', null, skala(te, 5, 'green', 'Aerober Trainingseffekt'), el('b', { text: 'Aerob' }), el('small', { text: D ? unter(D.aer) : te == null ? '–' : teText(te) })),
      el('div', null, skala(ta, 5, 'orange', 'Anaerober Trainingseffekt'), el('b', { text: 'Anaerob' }), el('small', { text: D ? unter(D.ana) : ta == null ? '–' : teText(ta) }))));
    if (D && !kraft) { // bei Kraft sagt der Wert wenig (siehe Hinweis unten) – dort bleiben die Zifferblätter allein
      if (D.urteil) c.appendChild(zeile(TON_FARBE[D.urteil.ton] || 'gray', D.urteil.titel + ':', D.urteil.text)); D.hinweise.forEach((h) => c.appendChild(zeile('fg3', null, h)));
      const lies = (X, name, farbe) => (X ? el('div', { class: 'tf-te-zeile' }, el('i', { style: 'background:var(--tf-' + farbe + ')' }), el('b', { text: name + ' ' + nf(X.wert, 1) + ' – ' + X.name }), el('p', { text: (X.i === 5 || !X.lageText ? '' : X.lageText.charAt(0).toUpperCase() + X.lageText.slice(1) + '. ') + X.text })) : null), M1 = [];
      M1.push(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Wo die Werte auf der Skala liegen' }), el('small', { class: 'tf-te-leg' }, el('i', { style: 'background:var(--tf-green)' }), 'aerob', el('i', { style: 'background:var(--tf-orange)' }), 'anaerob')), teSkala(D), el('div', { class: 'tf-te-l' }, lies(D.aer, 'Aerob', 'green'), lies(D.ana, 'Anaerob', 'orange')));
      if (D.garmin) { // Garmins eigene Worte – und ein Satz, wenn Garmin die Einheit anders einordnet als Dreiklang
        const g = D.garmin, t = [g.etikett ? 'Hauptnutzen ' + g.etikett.name + ' (' + g.kanal + ')' : null, g.a, g.b].filter(Boolean).join(' · ');
        const gleich = { lang: 'grundlage', renntempo: 'tempo', sprint: 'anaerob' }, r0 = reizId(E), anders = g.etikett && !['gemischt', 'allgemein'].includes(r0) && (gleich[g.etikett.id] || g.etikett.id) !== (gleich[r0] || r0);
        M1.push(zeile('fg3', 'Garmin sagt:', t + '.' + (g.etikett ? ' ' + g.etikett.text : '') + (anders ? ' Dreiklang ordnet nach deinen Schwellen ein, Garmin nach seinem eigenen Modell – deshalb weichen die beiden hier ab.' : '')));
      }
      if (D.vergleich) {
        const V = D.vergleich, R0 = reizId(E);
        M1.push(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Deine ' + E.sp.mehrz + ' der letzten 12 Wochen' }), el('small', { text: 'aerob, je Stufe' })), teVerteilung(D, E.sp),
          el('p', { class: 'tf-ei-text', text: V.darunter + ' von ' + V.n + ' lagen darunter – im Mittel sind es bei dir ' + nf(V.median, 1) + '.' + (V.gleiche ? ' Einheiten mit demselben Hauptreiz (' + REIZ[R0].name + ') liegen bei dir im Mittel bei ' + nf(V.gleiche.median, 1) + '.' : '') }));
      }
      M1.push(el('p', { class: 'tf-note', text: 'Ein Zehntel mehr oder weniger ändert nichts: Die Uhr schätzt den Wert aus deinem Puls. Wichtig sind die Stufe und ob du an ihrem unteren oder oberen Rand liegst.' })); c.appendChild(mehrDazu('Genauer ansehen', M1));
    }
    if (kraft) c.appendChild(el('p', { class: 'tf-note', text: 'Bei Krafttraining sagt der Trainingseffekt wenig: Er kommt aus dem Puls – und der steigt beim Heben kaum so, wie die Muskeln arbeiten.' }));
    c.appendChild(quelle('Firstbeat, Training Effect 2014 · Garmin, Handbuch: Training Effect')); const w = wissen('trainingseffekt', 'Trainingseffekt im Wissen'); if (w) c.appendChild(w);
    return c;
  }
  const quelle = (t) => el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: t }));
  const wissen = (id, text) => { // Begriff im Wissen öffnen, ohne die Seite zu verlassen
    if (!window.tfWissen || !tfWissen.begriff || !tfWissen.begriff(id)) return null;
    const b = el('button', { type: 'button', class: 'tf-gym-link tf-ei-wissen' }, svgIco('i-book'), ' ' + text);
    b.addEventListener('click', () => tfWissen.zeige(id));
    return b;
  };

  /* ---------- Version 65: Karte „Bedingungen“ – Uhrzeit, Ort, Wetter und was es gekostet hat ---------- */
  const STRECKE_ART = { runde: 'Runde', wende: 'Wendepunktstrecke', strecke: 'von A nach B' };
  const bdZeile = (icon, fett, text) => el('p', { class: 'tf-bd-z' }, svgIco(icon), el('span', null, fett ? el('b', { text: fett }) : null, fett && text ? ' ' : null, text || null));
  // Windrose: Flächen zeigen, wohin du unterwegs warst (je länger, desto mehr Strecke) – gefärbt nach Wind von vorn, hinten, Seite. Der Pfeil zeigt, woher der Wind kam.
  function windrose(W, wx) {
    const c = 100, R0 = 14, R1 = 62, max = Math.max(0.0001, ...W.sektoren), bog = (g) => (g * Math.PI) / 180, pt = (g, r) => (c + r * Math.sin(bog(g))).toFixed(1) + ' ' + (c - r * Math.cos(bog(g))).toFixed(1);
    const g100 = Math.round(100 * W.gegen), r100 = Math.round(100 * W.rueck), s100 = Math.max(0, 100 - g100 - r100);
    const s = svg('svg', { viewBox: '0 0 200 200', class: 'tf-bd-rose-svg', role: 'img', 'aria-label': 'Wind auf deiner Strecke: ' + g100 + ' % von vorn, ' + r100 + ' % von hinten, ' + s100 + ' % von der Seite. Wind aus ' + DT().richtung(wx.wr) + '.' });
    [R1, (R0 + R1) / 2].forEach((r) => svg('circle', { cx: c, cy: c, r, class: 'tf-bd-ring' }, s));
    W.sektoren.forEach((a, i) => {
      if (a <= 0.004) return;
      const g = i * 45, r = +(R0 + (R1 - R0) * Math.sqrt(a / max)).toFixed(1), cs = Math.cos(bog(wx.wr - g)), art = cs >= 0.5 ? 'gegen' : cs <= -0.5 ? 'rueck' : 'seite';
      svg('path', { d: 'M' + pt(g - 17, R0) + 'L' + pt(g - 17, r) + 'A' + r + ' ' + r + ' 0 0 1 ' + pt(g + 17, r) + 'L' + pt(g + 17, R0) + 'A' + R0 + ' ' + R0 + ' 0 0 0 ' + pt(g - 17, R0) + 'Z', class: 'tf-bd-blatt ' + art }, s);
    });
    [['N', 0], ['O', 90], ['S', 180], ['W', 270]].forEach(([n, g]) => {
      const d = Math.abs(((wx.wr - g + 540) % 360) - 180); if (d < 16) return; // dort steht der Pfeil
      const [x, y] = pt(g, 78).split(' '), t = svg('text', { x, y: +y + 4, 'text-anchor': 'middle', class: 'tf-tick' }, s); t.textContent = n;
    });
    svg('path', { d: 'M' + pt(wx.wr, 97) + 'L' + pt(wx.wr, 76), class: 'tf-bd-pfeil' }, s);
    svg('path', { d: 'M' + pt(wx.wr, 67) + 'L' + pt(wx.wr - 4.6, 78) + 'L' + pt(wx.wr + 4.6, 78) + 'Z', class: 'tf-bd-spitze' }, s);
    return el('div', { class: 'tf-bd-rose' }, s,
      el('div', { class: 'tf-bd-leg' }, ...[['gegen', g100, 'von vorn'], ['rueck', r100, 'von hinten'], ['seite', s100, 'von der Seite']].map(([k, v, t]) => el('span', null, el('i', { class: k }), el('b', { class: 'tnum', text: v + ' %' }), ' ' + t)),
        el('small', { text: 'Flächen: wohin du unterwegs warst. Pfeil: woher der Wind kam.' })));
  }
  function bedingungen(E, S) {
    const G = E.G; if (!G || E.eigen) return null;
    const TZ = sicher(() => zeitVonTag(E)), wx = wetter(E), innen = drinnen(E), ort = ortVon(G), ortName = G.ort ? String(G.ort) : null, WW = wx ? sicher(() => DT().wetterWort(wx)) : null;
    if (!TZ && !ortName && !ort && !wx) return null;
    const c = kart({ cls: 'tf-bd', farbe: 'blue', icon: 'i-cloud', titel: 'Bedingungen', sub: [innen ? 'Drinnen' : ortName, WW ? WW.kurz : null].filter(Boolean).join(' · ') || 'Uhrzeit und Ort' });
    c.id = 'ei-bedingungen';
    // Uhrzeit
    if (TZ) {
      const wort = TZ.wort.charAt(0).toUpperCase() + TZ.wort.slice(1), teile = [];
      if (TZ.gewohnt) teile.push(TZ.gewohnt.text.charAt(0).toUpperCase() + TZ.gewohnt.text.slice(1) + '.');
      if (TZ.wach != null) teile.push((TZ.wach < 60 ? TZ.wach + ' Minuten' : Math.floor(TZ.wach / 60) + ':' + String(TZ.wach % 60).padStart(2, '0') + ' Stunden') + ' nach dem Aufwachen gestartet' + (TZ.wach < 45 && ['run', 'bike'].includes(E.B.sport) ? ' – so früh ist der Körper noch steif: länger einrollen oder einlaufen.' : '.'));
      if (TZ.vergleich) teile.push(TZ.vergleich.klar ? 'Deine lockeren ' + E.sp.mehrz + ' ab 15 Uhr sind um ' + nf(Math.abs(TZ.vergleich.pct), 1) + ' % ' + (TZ.vergleich.pct > 0 ? 'effizienter' : 'weniger effizient') + ' als die bis 11 Uhr (' + TZ.vergleich.n2 + ' gegen ' + TZ.vergleich.n1 + ' Einheiten). Wetter und Frische wirken dabei mit.' : 'Zwischen deinen frühen und späten lockeren ' + E.sp.mehrd + ' zeigt sich kein klarer Unterschied.');
      c.appendChild(bdZeile('i-clock', wort + (E.zeit ? ', ' + E.zeit + ' Uhr' : ''), teile.join(' ')));
    }
    // Ort und Strecke
    if (innen) c.appendChild(bdZeile('i-pin', 'Drinnen', E.B.sport === 'swim' && DT().becken(G) ? 'Becken mit ' + nf(DT().becken(G), 0) + ' m. Wetter spielt hier keine Rolle.' : 'Wetter spielt hier keine Rolle.'));
    else if (ortName || ort) {
      const art = E.C && STRECKE_ART[E.C.strecke_art] ? STRECKE_ART[E.C.strecke_art] : null, ST = sicher(() => streckeSatz(E));
      const kopf = [ortName || 'Draußen', G.hoehe_m != null ? 'auf ' + nf(Math.round(+G.hoehe_m)) + ' m' : null].filter(Boolean).join(', ');
      c.appendChild(bdZeile('i-pin', kopf, [art ? art + '.' : null, ST ? 'Diese Strecke zum ' + ST.n + '. Mal (zuletzt am ' + kurzTag(ST.zuletzt) + ')' + (ST.text ? ': ' + ST.text : '.') : null].filter(Boolean).join(' ')));
    } else c.appendChild(bdZeile('i-pin', 'Ohne Startpunkt', A().konto().garmin ? 'Ort und Höhe kommen mit dem nächsten Abruf von Garmin.' : 'Ohne GPS aufgezeichnet.'));
    if (innen) return c;
    // Wetter
    if (wx && WW) {
      const nb = (t) => String(t).replace(/ °C/g, '\u00a0°C'); // Zahl und Einheit bleiben in den Kacheln zusammen
      const kvb = el('div', { class: 'tf-kv tf-ei-kv tf-bd-kv' }), rho = E.B.sport === 'bike' ? sicher(() => DT().luftdichte(wx.t, wx.p, wx.rh)) : null;
      kv(kvb, [
        ['Temperatur', String(Math.round(wx.t)), '°C', { c: 'gray', label: nb(WW.gefuehlt || WW.verlauf || 'im Mittel') }],
        wx.w != null ? ['Wind', String(Math.round(wx.w)), 'km/h', { c: 'gray', label: wx.w < 6 ? 'kaum Wind' : wx.wr != null ? 'aus ' + DT().richtung(wx.wr) : DT().windWort(wx.w) }] : null,
        wx.rh != null ? ['Luftfeuchte', String(Math.round(wx.rh)), '%', wx.td != null ? { c: 'gray', label: 'Taupunkt ' + Math.round(wx.td) + '\u00a0°C' } : null] : null,
        ['Niederschlag', nf(wx.r || 0, 1), 'mm', { c: wx.r >= 0.1 ? 'blue' : 'gray', label: WW.himmel || WW.nass }],
        rho ? ['Luftdichte', nf(rho, 3), 'kg/m³', wx.p != null ? { c: 'gray', label: Math.round(wx.p) + ' hPa' } : null] : null,
      ].filter(Boolean));
      if (WW.gefuehlt && WW.verlauf && kvb.firstChild) kvb.firstChild.appendChild(el('em', { text: nb(WW.verlauf) })); // beides da: der Verlauf steht in einer eigenen Zeile
      c.appendChild(kvb);
      const W = windVon(E, S);
      if (W && wx.w >= 6 && wx.wr != null) c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Wind auf deiner Strecke' }), el('small', { text: WW.boeen || DT().windWort(wx.w) })), sicher(() => windrose(W, wx)) || '');
      const L = wirkVon(E, S);
      if (L.length) {
        c.appendChild(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Was das Wetter gemacht hat' }), el('small', { text: 'geschätzt' })));
        const box = el('div', { class: 'tf-ek-l tf-bd-l' });
        L.forEach((x) => {
          const d = el('div', { class: 'tf-ek', 'data-ton': x.ton, 'data-id': x.id }, el('i', { style: 'background:var(--tf-' + TON_FARBE[x.ton] + ')', 'aria-hidden': 'true' }), el('b', { text: x.titel }), el('p', { text: x.text }));
          if (x.quelle) d.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: x.quelle + (x.beleg ? ' · ' + BELEG_TXT[x.beleg] : '') })));
          box.appendChild(d);
        });
        c.appendChild(box);
      }
      c.appendChild(el('p', { class: 'tf-note', text: 'Wetter aus dem Modell für einen Rasterpunkt in deiner Nähe – keine Messung an deiner Strecke.' }));
    } else {
      const stand = wxStand(), lauf = WX_LAUF.get(E.id), msg = el('span', { class: 'tf-form-msg', role: 'status' });
      if (!wxDarf()) { // Coach, Beispiel oder ohne Netz: nichts abrufen – nur sagen, dass kein Wetter da ist (der Coach bekommt keine Koordinaten, deshalb zählt hier auch der Ortsname)
        if (ort || ortName) c.appendChild(el('p', { class: 'tf-ei-text', text: A().state.offline && ort ? 'Ohne Netz lässt sich das Wetter gerade nicht holen.' : 'Zu dieser Einheit ist kein Wetter gespeichert.' }));
      } else if (!ort) { /* ohne Startpunkt kein Wetter – die Zeile oben sagt es schon */ }
      else if (stand === 'offen') {
        const an = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'ei-wx-an' }, 'Wetter einschalten');
        an.addEventListener('click', () => { an.disabled = true; wxSchalten(true, msg).then(() => { an.disabled = false; }); });
        c.appendChild(el('div', { class: 'tf-bd-opt' }, el('b', { text: 'Wetter vor Ort dazunehmen' }),
          el('p', { text: 'Dreiklang fragt dann beim Wetterdienst Open-Meteo Temperatur, Wind und Regen zu deinen Einheiten ab und rechnet aus, was sie gekostet haben. Dafür gehen der Startpunkt, auf rund 10 km gerundet, die Höhe und der Zeitraum an Open-Meteo – ohne Namen, ohne Konto. Das Ergebnis liegt in deinem Konto; Ausschalten löscht es.' }),
          el('div', { class: 'tf-ei-akt' }, an, el('a', { class: 'tf-gym-link', href: 'datenschutz.html#wetter-einheiten', target: '_blank', rel: 'noopener', text: 'Datenschutz' })), msg));
      } else if (stand === 'aus') {
        const an = el('button', { type: 'button', class: 'tf-gym-link', id: 'ei-wx-an' }, 'Einschalten');
        an.addEventListener('click', () => { an.disabled = true; wxSchalten(true, msg).then(() => { an.disabled = false; }); });
        c.appendChild(el('p', { class: 'tf-bd-aus' }, 'Wetter zu deinen Einheiten ist ausgeschaltet. ', an, msg));
      } else if (lauf === 'fehler') {
        const b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', id: 'ei-wx-neu' }, 'Noch einmal versuchen');
        b.addEventListener('click', () => { wetterHolen(E, () => sicher(render), true); sicher(render); });
        c.append(el('p', { class: 'tf-ei-text', text: 'Der Wetterdienst ist gerade nicht erreichbar.' }), b);
      } else if (lauf === 'leer') c.appendChild(el('p', { class: 'tf-ei-text', text: 'Für diese Zeit liefert der Wetterdienst keine Daten.' }));
      else c.appendChild(el('p', { class: 'tf-ei-text tf-bd-laedt', role: 'status', text: 'Wetter wird geholt …' }));
    }
    // Fuß: Herkunft der Daten und der Schalter
    if (wx || wxStand() === 'an') {
      const fuss = el('div', { class: 'tf-bd-fuss' }, quelle('Wetterdaten: Open-Meteo.com (CC BY 4.0)'));
      if (wxStand() === 'an' && wxDarf()) { const msg = el('span', { class: 'tf-form-msg', role: 'status' }), aus = el('button', { type: 'button', class: 'tf-gym-link', id: 'ei-wx-aus' }, 'Wetter ausschalten'); aus.addEventListener('click', () => { aus.disabled = true; wxSchalten(false, msg).then(() => { aus.disabled = false; }); }); fuss.append(aus, msg); }
      c.appendChild(fuss);
    }
    return c;
  }
  /* ---------- Version 65: Fazit – richtig gemacht · nicht rund · fürs Rennen · nächstes Mal · beibehalten ----------
     Geordnet in alltag-motor.js (deutung.fazit) aus allem, was die Seite ohnehin rechnet: Plan gegen Ausführung, Intensität, Verlauf,
     Trainingseffekt, Verpflegung, Effizienz gegen ähnliche Einheiten, der Morgen danach, Bestmarken, Balance und die Bedingungen. */
  function effGegen(E) { // Effizienz gegen den Median ähnlicher Einheiten in Prozent – dieselbe Rechnung wie „Im Vergleich zu früher“
    const s = E.B.sport; if (s !== 'run' && s !== 'bike') return null;
    const v0 = effizienz(E.G, s), V = aehnliche(E, 3).map((F) => effizienz(F.G, s)).filter((x) => x != null).sort((x, y) => x - y);
    return v0 == null || !V.length ? null : { d: (v0 / V[V.length >> 1] - 1) * 100, art: s };
  }
  let sdC = { id: null };
  function sportDeutung(E) { // Schwimmen und Kraft: Kennzahlen und Erkenntnisse aus den Werten der Uhr (ohne Verlauf)
    const Q = rohListe(); if (sdC.id === E.id && sdC.q === Q) return sdC.D;
    const G = E.G, s = E.B.sport; let D = null;
    if (G && s === 'swim') {
      const Z = zielInfo(), H = Q.filter((g) => g && !g.is_parent && sportVon(g.type) === 'swim' && String(g.id) !== E.id && String(g.start || g.date) < String(G.start || E.B.date)).sort((x, y) => (String(x.start) < String(y.start) ? -1 : 1));
      D = sicher(() => DT().schwimmen({ G, a: athlet(), hist: H, zielKm: Z && Z.schwimmKm ? Z.schwimmKm : null }));
    } else if (G && s === 'kraft') {
      const P = window.tfPlan, m = P && P.tagStatus ? sicher(() => P.tagStatus(plus(E.B.date, 1))) : null, hart = m && m.imPlan ? m.einheiten.filter((e) => !e.rennen && HART.includes(e.art) && ['run', 'bike'].includes(e.garmin))[0] : null;
      D = sicher(() => DT().kraft({ G, min: E.min, aktiv: E.aktiv, morgen: hart ? { titel: hart.titel, hart: true } : null, rpe: E.B.rpe }));
    }
    if (D && s === 'swim' && window.tfIntervalle && sicher(() => window.tfIntervalle.artAus(E.id))) D.erkenntnisse = D.erkenntnisse.filter((x) => !['tempo', 'strecke'].includes(x.id)); // Version 71: Mit Intervallen sagt der Schnitt der ganzen Einheit nichts über das Tempo
    sdC = { id: E.id, q: Q, D }; return D;
  }
  const balVon = (E) => { const G = E.G || {}, C = E.C || {}; return E.B.sport === 'run' ? sicher(() => DT().balanceLauf(C.bal ? C.bal.l : G.gct_bal)) : E.B.sport === 'bike' ? sicher(() => DT().balanceRad(C.bal ? C.bal.l : G.lr_links)) : null; };
  function fazitVon(E, S) {
    const G = E.G || {}, s = E.B.sport, SI = sicher(() => sollIst(E));
    const erk = hatV4(S) ? sicher(() => erkenntnisListe(E, S), []) || [] : (sicher(() => sportDeutung(E)) || {}).erkenntnisse || [];
    const FU = (rowsOf('fueling') || []).find((f) => String(f.id) === E.id), ER = (rowsOf('erholung') || []).find((r) => r.date === E.B.date), MD = sicher(() => morgenDanach(E.B.date));
    const BEF = rowsOf('befinden') || [], weh = (d) => { const r = BEF.find((x) => x.date === d); return r && r.schmerz >= 3 ? { n: r.schmerz, ort: r.ort_txt || '', lauf: !!r.lauf_stopp } : null; }; // Schmerz aus dem Check-in, ab 3 von 10
    return DT().fazit({ sport: s, min: E.min, reiz: reizId(E), leistung: !!(E.C && E.C.zonen === 'Leistung'), plan: SI ? { titel: SI.e.titel, dauer: SI.dauer, reiz: SI.reiz, r: SI.r } : null, C: E.C, erk, te: teVon(E), wirk: wirkVon(E, S),
      kh: FU ? { lage: FU.lage, g_h: FU.g_h, lo: FU.lo, hi: FU.hi } : null, eff: sicher(() => effGegen(E)), morgen: MD ? { stufe: MD.stufe } : null, frisch: E.B.date >= plus(localDate(), -1), vor: ER && ER.score != null ? { tune: ER.score } : null,
      marken: sicher(() => bestmarken(E), []) || [], bal: balVon(E), ziel: zielInfo(), tempi: zielTempi(), pace: s === 'run' ? tempoLauf(G) : null, a: athlet(), koerper: { vor: weh(E.B.date), danach: weh(plus(E.B.date, 1)) } });
  }
  function khForm(E) { // Kohlenhydrate der Einheit direkt im Fazit eintragen (wie unter Training › Fueling)
    if (A().coach && A().coach.an()) return null;
    const inp = el('input', { class: 'tf-input', type: 'number', inputmode: 'numeric', min: 0, max: 2000, step: 1, placeholder: 'z. B. 240', id: 'ei-kh' });
    const msg = el('span', { class: 'tf-form-msg', role: 'status' }), b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', id: 'ei-kh-ok' }, 'Speichern');
    const los = async () => {
      const g = Math.round(+String(inp.value).replace(',', '.'));
      if (String(inp.value).trim() === '' || !(g >= 0 && g <= 2000)) { setMsg(msg, 'Bitte Gramm zwischen 0 und 2000 eintragen.', true); return; }
      b.disabled = true;
      try {
        await A().api('POST', '/api/fueling', { id: E.id, kh_g: g });
        A().toast('Kohlenhydrate gespeichert');
        A().patch('fueling_log', (A().raw('fueling_log') || []).filter((r) => String(r.id) !== E.id).concat([{ id: E.id, kh_g: g }])); // rechnet und zeichnet neu
      } catch (e) { b.disabled = false; setMsg(msg, e && e.offline ? 'Ohne Netz geht das gerade nicht.' : (e && e.message) || 'Das hat nicht geklappt – bitte noch einmal versuchen.', true); }
    };
    b.addEventListener('click', los);
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); los(); } });
    return el('div', { class: 'tf-fz-kh' }, el('label', { for: 'ei-kh', text: 'Kohlenhydrate in der ganzen Einheit' }), el('div', { class: 'tf-fz-kh-z' }, inp, el('span', { class: 'tf-u', text: 'g' }), b), msg);
  }
  /* Version 71: Die Punkte stehen als Zeilen da, jede klappt auf – Text und Tipp gehören zusammen. Vorher standen hier bis zu dreizehn Absätze in
     sechs Abschnitten untereinander; „Nächstes Mal“ und „So beibehalten“ stehen jetzt beim Punkt, zu dem sie gehören. */
  const FZ_TEIL = [['gut', 'Richtig gemacht', 'green'], ['schlecht', 'Nicht rund', 'orange'], ['naechstes', 'Nächstes Mal', 'blue'], ['rennen', 'Fürs Rennen', 'pink'], ['fehlt', 'Fehlt noch', 'gray']];
  let FZ_MEHR = null; // Einheit, bei der das Fazit ganz aufgeklappt ist
  function fazitKarte(E, F) {
    if (E.eigen || !F || !F.kopf) return null;
    const c = kart({ cls: 'tf-fz', farbe: TON_FARBE[F.kopf.ton] || 'gray', icon: 'i-flag', titel: 'Fazit', sub: F.kopf.titel });
    c.id = 'ei-fazit';
    const offen = FZ_MEHR === E.id, teile = el('div', { class: 'tf-fz-teile' }), IDS = new Set(F.schlecht.map((x) => x.id)); let mehr = 0;
    FZ_TEIL.forEach(([k, titel, farbe]) => {
      const L = (F[k] || []).filter((x) => k !== 'naechstes' || !IDS.has(x.id)); if (!L.length) return;
      const zeig = offen ? L : L.slice(0, 3), ul = el('ul', { class: 'tf-fz-l' }); mehr += L.length - zeig.length;
      zeig.forEach((x) => {
        const halt = k === 'gut' ? F.behalten.find((b) => b.id === x.id) : null, kh = k === 'fehlt' && x.id === 'kh', form = kh ? khForm(E) : null, inhalt = [x.text ? el('p', { text: x.text }) : null, k === 'schlecht' && x.tipp ? el('p', { class: 'tf-fz-tipp' }, el('b', { text: 'Nächstes Mal: ' }), x.tipp) : null, halt ? el('p', { class: 'tf-fz-tipp' }, el('b', { text: 'So beibehalten: ' }), halt.text) : null, form].filter(Boolean);
        if (k !== 'naechstes' && x.von != null && x.bis != null && kannVerlauf(E)) { const b = el('button', { type: 'button', class: 'tf-gym-link tf-ek-zeig' }, 'Im Verlauf zeigen'); b.addEventListener('click', () => zeigeVerlauf(x.von, x.bis)); inhalt.push(b); }
        const li = el('li', { 'data-id': x.id });
        if (!inhalt.length) li.appendChild(el('b', { class: 'tf-fz-nur', text: x.titel }));
        else { const d = el('details', kh ? { open: '' } : null, el('summary', null, el('b', { text: x.titel }), svgIco('i-chev')), ...inhalt); li.appendChild(d); }
        ul.appendChild(li);
      });
      teile.appendChild(el('section', { class: 'tf-fz-teil', 'data-art': k }, el('h3', { class: 'tf-fz-k' }, el('i', { style: 'background:var(--tf-' + farbe + ')', 'aria-hidden': 'true' }), el('span', { text: titel }), L.length > 1 ? el('small', { class: 'tnum', text: String(L.length) }) : null), ul));
    });
    c.appendChild(teile);
    if (F.kontext.length) {
      const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Bedingungen ansehen');
      b.addEventListener('click', () => zeigeKapitel('verlauf', 'ei-bedingungen'));
      c.appendChild(el('p', { class: 'tf-fz-kontext' }, svgIco('i-cloud'), el('span', null, 'Dazu die Bedingungen – ' + F.kontext.map((x) => x.text).join(' · ') + '. ', b)));
    }
    if (mehr > 0 || offen) {
      const m = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-fz-mehr', 'aria-expanded': String(offen) }, offen ? 'Weniger zeigen' : 'Alles zeigen (' + mehr + ' mehr)');
      m.addEventListener('click', () => { FZ_MEHR = offen ? null : E.id; const neu = sicher(() => fazitKarte(E, F)); if (neu) c.replaceWith(neu); });
      c.appendChild(m);
    }
    // Version 67: dein Eindruck aus dem Check nach der Einheit (ablauf.js) – Gefühl, Kohlenhydrate, Schmerz; sonst der Weg dorthin
    const ein = window.tfAblauf && window.tfAblauf.nachherSatz ? sicher(() => window.tfAblauf.nachherSatz(E.id)) : null;
    if (ein) c.appendChild(el('p', { class: 'tf-fz-eindruck', id: 'ei-eindruck' }, svgIco('i-heart'), el('span', { text: ein })));
    else if (window.tfAblauf && E.B && ['run', 'bike', 'swim'].includes(E.B.sport) && !(A().coach && A().coach.an())) {
      const k = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', id: 'ei-eindruck-los' }, 'Wie lief’s? Kurz einchecken');
      k.addEventListener('click', () => window.tfAblauf.nachherBlatt(E.id));
      c.appendChild(el('p', { class: 'tf-fz-eindruck' }, k));
    }
    const w = wissen('fazit_einheit', 'So entsteht das Fazit'); if (w) c.appendChild(w);
    return c;
  }

  /* ---------- Version 65: mehr je Sportart – Balance, Leistungszonen und Rennkorridor, Schwimmen, Kraft ---------- */
  // Links und rechts auf einer Linie: die Mitte ist 50 / 50, das helle Band der ausgeglichene Bereich, der Punkt dein Wert
  function balanceBalken(B, rad) {
    const W = 320, ml = 10, mr = 10, sp = rad ? 8 : 4, gut = rad ? 2 : 0.7, r = Math.max(50 - sp, Math.min(50 + sp, B.rechts)), xs = (v) => ml + ((W - ml - mr) * (v - (50 - sp))) / (2 * sp);
    const s = svg('svg', { viewBox: '0 0 ' + W + ' 28', class: 'tf-bl-svg', 'aria-hidden': 'true' });
    svg('line', { x1: ml, x2: W - mr, y1: 14, y2: 14, class: 'tf-bl-spur' }, s);
    svg('rect', { x: xs(50 - gut).toFixed(1), y: 9, width: (xs(50 + gut) - xs(50 - gut)).toFixed(1), height: 10, rx: 5, class: 'tf-bl-band' }, s);
    svg('line', { x1: xs(50), x2: xs(50), y1: 5, y2: 23, class: 'tf-bl-mitte' }, s);
    svg('circle', { cx: xs(r).toFixed(1), cy: 14, r: 6, fill: col(B.farbe), stroke: col('card'), 'stroke-width': 2 }, s);
    return el('div', { class: 'tf-bl-b', role: 'img', 'aria-label': 'Links ' + nf(B.links, 1) + ' %, rechts ' + nf(B.rechts, 1) + ' % – ' + B.titel }, s,
      el('div', { class: 'tf-bl-enden', 'aria-hidden': 'true' }, el('span', { text: 'Links ' + nf(B.links, 1) + ' %' }), el('span', { text: 'Rechts ' + nf(B.rechts, 1) + ' %' })));
  }
  function balanceBlock(E, rad) {
    const B = balVon(E); if (!B) return null;
    const V = E.C && E.C.bal ? sicher(() => DT().balanceVerlauf(E.C.bal, rad), []) || [] : [];
    return el('div', { class: 'tf-bl' }, el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Links und rechts' }), el('small', { text: rad ? 'Anteil der Leistung' : 'Anteil der Bodenkontaktzeit' })), balanceBalken(B, rad),
      zeile(B.farbe, B.titel + ':', B.text), ...V.map((t) => zeile('fg3', null, t)),
      rad ? el('p', { class: 'tf-note', text: 'Leistungsmesser an Kurbel oder Kettenblatt teilen die Umdrehung in zwei Hälften: Zieht ein Bein beim Hochkommen mit, zählt das zur anderen Seite. Getrennt messen nur Pedale oder beidseitige Kurbeln.' }) : null,
      quelle(B.quelle));
  }
  const PZ_NAME = [['Z1', 'Erholung', 'unter 55 %'], ['Z2', 'Grundlage', '55–75 %'], ['Z3', 'Tempo', '75–90 %'], ['Z4', 'Schwelle', '90–105 %'], ['Z5', 'VO2max', '105–120 %'], ['Z6', 'Anaerob', '120–150 %'], ['Z7', 'Sprint', 'über 150 %']];
  function leistungKarte(E) {
    const C = E.C, G = E.G; if (E.B.sport !== 'bike' || !C || !G) return null;
    const pz = Array.isArray(C.pz) && C.pz.length === 7 && C.pz.reduce((s, x) => s + x, 0) >= 300 ? C.pz : null, bal = balVon(E), a = athlet(); if (!pz && !bal) return null;
    const c = kart({ cls: 'tf-pz', farbe: 'orange', icon: 'i-gauge', titel: 'Leistung im Detail', sub: [pz ? 'Zonen' : null, C.korr ? 'Rennkorridor' : null, bal ? 'links und rechts' : null].filter(Boolean).join(' · ').replace(/^./, (x) => x.toUpperCase()) });
    c.id = 'ei-leistung';
    if (pz) {
      const ges = pz.reduce((s, x) => s + x, 0), max = Math.max(...pz), top = pz.indexOf(max), t = el('div', { class: 'tf-pz-t', role: 'table', 'aria-label': 'Zeit in den sieben Leistungszonen' });
      let letzte = 6; while (letzte > 2 && pz[letzte] < 1) letzte--; // leere Zonen am oberen Ende stehen in einer Zeile – vier leere Balken sagen nichts
      pz.slice(0, letzte + 1).forEach((x, i) => t.appendChild(el('div', { class: 'tf-pz-z' + (i === top ? ' top' : '') + (x < 1 ? ' leer' : ''), role: 'row' },
        el('span', { class: 'tf-pz-n', role: 'cell' }, el('b', { text: PZ_NAME[i][0] + ' ' + PZ_NAME[i][1] }), el('small', { text: PZ_NAME[i][2] })),
        el('span', { class: 'tf-pz-b', role: 'presentation' }, el('i', { style: 'width:' + (x > 0 ? Math.max(2, Math.round((100 * x) / max)) : 0) + '%' })),
        el('span', { class: 'num', role: 'cell', text: x >= 60 ? dauer(x / 60) : x >= 1 ? Math.round(x) + ' s' : '–' }), el('span', { class: 'num tf-pz-p', role: 'cell', text: Math.round((100 * x) / ges) + ' %' }))));
      if (letzte < 6) t.appendChild(el('p', { class: 'tf-pz-rest', text: (letzte === 5 ? PZ_NAME[6][0] + ' ' + PZ_NAME[6][1] : PZ_NAME[letzte + 1][0] + ' bis ' + PZ_NAME[6][0]) + ': keine Zeit' }));
      c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Zeit in den Leistungszonen' }), el('small', { text: 'Anteil deiner FTP, 10-Sekunden-Mittel' })), t);
    }
    if (C.korr && +a.rad_if_min > 0 && +a.rad_if_max > +a.rad_if_min) {
      const K = C.korr, ges = K.s + K.drunter + K.drueber, lang = E.min >= 120;
      if (ges >= 300) {
        const bar = el('div', { class: 'tf-pz-korr', role: 'img', 'aria-label': 'Rennkorridor: ' + Math.round((100 * K.s) / ges) + ' % der Fahrzeit darin, ' + Math.round((100 * K.drunter) / ges) + ' % darunter, ' + Math.round((100 * K.drueber) / ges) + ' % darüber' });
        [['drunter', 'u'], ['s', 'k'], ['drueber', 'o']].forEach(([k, cl]) => { if (K[k] / ges <= 0.004) return; const d = el('i', { class: cl }); d.style.flex = K[k] / ges + ' 1 0'; bar.appendChild(d); });
        c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Dein Rennkorridor' }), el('small', { text: Math.round(100 * a.rad_if_min) + '–' + Math.round(100 * a.rad_if_max) + ' % FTP, 30-Sekunden-Mittel' })), bar,
          el('div', { class: 'tf-ei-drei-l tf-pz-korr-l' }, ...[['k', 'Im Korridor', K.s, K.lang >= 300 ? 'am Stück höchstens ' + dauer(K.lang / 60) : null], ['u', 'Darunter', K.drunter, null], ['o', 'Darüber', K.drueber, null]].map(([cl, n, v, u]) => el('span', null, el('i', { class: cl }), el('b', { text: v >= 60 ? dauer(v / 60) : Math.round(v) + ' s' }), ' ' + n + (u ? ' · ' + u : '')))));
        const drueber = K.drueber / ges;
        if (lang && drueber >= 0.15) c.appendChild(zeile('orange', 'Viel Zeit über dem Korridor:', Math.round(100 * drueber) + ' % der Fahrzeit. Auf einer langen Distanz zahlst du jede Minute darüber beim Laufen zurück.'));
        else if (lang && K.s / ges >= 0.5) c.appendChild(zeile('green', 'Rennarbeit:', 'Mehr als die Hälfte der Fahrzeit im Korridor' + (K.lang >= 1200 ? ', am Stück bis zu ' + dauer(K.lang / 60) : '') + ' – genau das verlangt dein Radsplit.'));
      }
    }
    if (C.roll_pct != null && pz) c.appendChild(zeile('fg3', 'Ohne Druck:', C.roll_pct + ' % der Fahrzeit unter 10 Watt – Rollen, Abfahrten, Ampeln.' + (C.roll_pct >= 15 && C.vi > 1.08 ? ' Das drückt die Durchschnittsleistung und treibt die VI auf ' + nf(C.vi, 2) + '.' : '')));
    const BB = sicher(() => balanceBlock(E, true)); if (BB) c.appendChild(BB);
    if (pz) c.appendChild(quelle('Allen & Coggan 2010'));
    return c;
  }
  // Schwimmen und Kraft: Erkenntnisse aus den Werten der Uhr – im selben Bild wie bei Rad und Laufen
  function sportErkenntnisKarte(E) {
    const D = sicher(() => sportDeutung(E)), L = (D && D.erkenntnisse) || []; if (!L.length) return null;
    const c = kart({ cls: 'tf-ei-ek', farbe: 'yellow', icon: 'i-search', titel: 'Erkenntnisse', sub: L.length === 1 ? 'Eine Beobachtung aus dieser Einheit' : L.length + ' Beobachtungen aus dieser Einheit' });
    c.id = 'ei-erkenntnisse';
    const box = el('div', { class: 'tf-ek-l' });
    L.forEach((x) => {
      const d = el('div', { class: 'tf-ek', 'data-ton': x.ton, 'data-id': x.id }, el('i', { style: 'background:var(--tf-' + TON_FARBE[x.ton] + ')', 'aria-hidden': 'true' }), el('b', { text: x.titel }), el('p', { text: x.text }));
      if (x.tipp) d.appendChild(el('p', { class: 'tf-ek-tipp' }, el('span', { text: 'Nächstes Mal' }), x.tipp));
      if (x.quelle) d.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: x.quelle + (x.beleg ? ' · ' + BELEG_TXT[x.beleg] : '') })));
      box.appendChild(d);
    });
    c.appendChild(box);
    return c;
  }
  const REGION_FARBE = { beine: 'mint', oben: 'blue', rumpf: 'orange', ganz: 'purple', sonst: 'gray' };
  function kraftKarte(E) {
    const D = E.B.sport === 'kraft' ? sicher(() => sportDeutung(E)) : null, U = (D && D.uebungen) || []; if (!U.length) return null;
    const c = kart({ cls: 'tf-kr', farbe: 'purple', icon: 'i-dumbbell', titel: 'Übungen & Umfang', sub: D.saetze + ' Sätze' + (D.wdh ? ' · ' + D.wdh + ' Wiederholungen' : '') + ' – von der Uhr erkannt' });
    c.id = 'ei-kraft';
    const R = Object.keys(D.regionen).filter((k) => D.regionen[k] > 0), ges = R.reduce((s, k) => s + D.regionen[k], 0);
    if (ges > 0 && R.length > 1) {
      const bar = el('div', { class: 'tf-kr-b', role: 'img', 'aria-label': 'Sätze je Körperregion: ' + R.map((k) => DT().REGION[k] + ' ' + D.regionen[k]).join(', ') });
      R.forEach((k) => { const d = el('i', { style: 'background:var(--tf-' + REGION_FARBE[k] + ')' }); d.style.flex = D.regionen[k] + ' 1 0'; bar.appendChild(d); });
      c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Sätze je Körperregion' }), el('small', { text: ges + ' zugeordnet' })), bar,
        el('div', { class: 'tf-kr-leg' }, ...R.map((k) => el('span', null, el('i', { style: 'background:var(--tf-' + REGION_FARBE[k] + ')' }), el('b', { class: 'tnum', text: String(D.regionen[k]) }), ' ' + DT().REGION[k]))));
    }
    const mitKg = U.some((u) => u.kg > 0), t = el('div', { class: 'tf-kr-t' + (mitKg ? ' kg' : ''), role: 'table', 'aria-label': 'Erkannte Übungen' });
    t.appendChild(el('div', { class: 'tf-kr-k', role: 'row' }, el('span', { role: 'columnheader', text: 'Übung' }), el('span', { role: 'columnheader', text: 'Sätze' }), el('span', { role: 'columnheader', text: 'Wdh.' }), mitKg ? el('span', { role: 'columnheader', text: 'kg' }) : null));
    U.slice().sort((x, y) => y.saetze - x.saetze).forEach((u) => t.appendChild(el('div', { class: 'tf-kr-z', role: 'row' },
      el('span', { role: 'cell' }, el('i', { style: 'background:var(--tf-' + REGION_FARBE[u.region] + ')', 'aria-hidden': 'true' }), el('b', { text: u.name }), el('small', { text: DT().REGION[u.region] })),
      el('span', { class: 'num', role: 'cell', text: u.saetze ? String(u.saetze) : '–' }), el('span', { class: 'num', role: 'cell', text: u.wdh ? String(u.wdh) : '–' }), mitKg ? el('span', { class: 'num', role: 'cell', text: u.kg > 0 ? nf(u.kg, u.kg % 1 ? 1 : 0) : '–' }) : null)));
    c.appendChild(t);
    c.appendChild(el('p', { class: 'tf-note', text: 'Die Uhr erkennt Übungen an der Bewegung des Handgelenks – das gelingt nicht immer. Genau wird es mit dem Gym der App: Dort stehen Übungen, Gewichte und Wiederholungen so, wie du sie gemacht hast.' }));
    return c;
  }
  /* ---------- 3. Fitness-Konto: die Abrechnung eines Tages (Version 62) ----------
     Version 54 zeigte einen Auszug aus vier Zeilen mit Müdigkeit, Fitness und Saldo dieser einen Einheit – Zahlen ohne
     Bezug zum eigenen Stand. Jetzt rechnet die Karte den Tag so ab, wie das Modell es tut, mit deinen Ständen:
     Fitness und Müdigkeit je als kleines Kontoblatt (Stand am Vortag · Abbau an einem Tag · Einzahlung dieser Einheit ·
     Stand danach), darunter die Form am nächsten Morgen. Die Zeilen sind auf eine Stelle gerundet und ergeben in der
     Summe genau den Stand danach. Daneben ein Bild, was von der Einzahlung bleibt – morgen, nach einer, zwei, vier und
     sechs Wochen, Müdigkeit und Fitness nebeneinander im selben Maßstab – und wie viele Punkte du zum Halten brauchst.
     Modell: Banister, Fitness über 42 Tage, Müdigkeit über 7 Tage (wie CTL und ATL). Jeden Tag geht ein fester Anteil
     des Stands verloren (Fitness 2,4 %, Müdigkeit 13 %), derselbe Anteil der Belastungspunkte des Tages kommt dazu. */
  const KC = 1 - Math.exp(-1 / 42), KA = 1 - Math.exp(-1 / 7);
  const kontoWert = (tss, n) => ({ f: tss * KC * Math.pow(1 - KC, n), m: tss * KA * Math.pow(1 - KA, n) });
  const KONTO_KREUZ = (() => { for (let n = 0; n < 60; n++) { const w = kontoWert(1, n); if (w.f >= w.m) return n; } return null; })(); // für jede Einheit gleich: n = 15
  const FORM_RAT = (fm) => window.tfAlltagMotor.formWort(fm); // Version 56: eine Deutung für die ganze App (auch „Form am Renntag“ im Plan)
  const tageText = (x) => (x < 0.75 ? 'weniger als einen Tag' : x < 1.25 ? 'etwa einen Tag' : 'etwa ' + nf(x, x < 10 ? 1 : 0) + ' Tage');
  const r1 = (x) => Math.round(x * 10) / 10, pct = (k) => nf(k * 100, k < 0.1 ? 1 : 0) + ' %';
  // Die Abrechnung: zwei Konten nebeneinander – Stand am Vortag, Abbau, Einzahlungen, Stand danach. Jede Zahl ist gerundet, die Summe stimmt mit dem, was dasteht
  function kontoBlatt(vor, tss, andere) { // vor: { ctl, atl } am Vortag → { f, m (Stand danach), box }
    const K = [['f', KC, vor.ctl], ['m', KA, vor.atl]];
    const Z = [['Stand am Vortag', null, K.map((k) => r1(k[2])), 'stand'], ['Täglicher Abbau', null, K.map((k) => -r1(k[2] * k[1])), 'ab'],
      ['Diese Einheit', nf(Math.round(tss)) + ' Punkte', K.map((k) => r1(tss * k[1])), 'ein']];
    if (andere >= 1) Z.push(['Andere Einheiten', 'am selben Tag, ' + nf(Math.round(andere)) + ' Punkte', K.map((k) => r1(andere * k[1])), 'ein']);
    const danach = K.map((k, j) => r1(Z.reduce((a, z) => a + z[2][j], 0))), d = danach.map((x, j) => r1(x - Z[0][2][j]));
    const zelle = (v, cls, mitVz) => el('td', { role: 'cell', class: 'num ' + cls, text: mitVz ? sg(v, 1) : nf(v, 1) });
    const tab = el('table', { class: 'tf-ei-kb-t', id: 'konto-blatt', role: 'table' }, el('caption', { text: 'Abrechnung des Tages: Fitness und Müdigkeit – Stand am Vortag, Abbau, Einzahlungen, Stand danach' }),
      el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('th', { scope: 'col', role: 'columnheader' }, el('span', { class: 'tf-sr', text: 'Posten' })),
        el('th', { scope: 'col', role: 'columnheader', class: 'f' }, el('b', null, el('i', { 'aria-hidden': 'true' }), 'Fitness')),
        el('th', { scope: 'col', role: 'columnheader', class: 'm' }, el('b', null, el('i', { 'aria-hidden': 'true' }), 'Müdigkeit')))),
      el('tbody', { role: 'rowgroup' }, ...Z.map((z, n) => el('tr', { role: 'row', class: z[3] }, el('th', { scope: 'row', role: 'rowheader' }, el('span', { text: z[0] }), z[1] ? el('small', { text: z[1] }) : null), zelle(z[2][0], 'f', n > 0), zelle(z[2][1], 'm', n > 0)))),
      el('tfoot', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('th', { scope: 'row', role: 'rowheader' }, el('span', { text: 'Stand danach' })),
        ...danach.map((x, j) => el('td', { role: 'cell', class: j ? 'm' : 'f' }, el('b', { class: 'num', text: nf(x, 1) }), el('small', { text: d[j] === 0 ? 'gehalten' : nf(Math.abs(d[j]), 1) + (d[j] > 0 ? ' mehr' : ' weniger') }))))));
    return { f: danach[0], m: danach[1], box: el('div', { class: 'tf-ei-kb' }, tab) };
  }
  // Was von der Einzahlung bleibt: Müdigkeit und Fitness nebeneinander, ein Maßstab
  function kontoBleibt(tss, datum) {
    const Z = [[0, 'Morgen', 1], [6, '1 Woche', 7], [13, '2 Wochen', 14], [27, '4 Wochen', 28], [41, '6 Wochen', 42]].map(([n, name, d]) => Object.assign({ name, datum: plus(datum, d) }, kontoWert(tss, n)));
    const mx = Math.max(...Z.map((z) => Math.max(z.m, z.f))) || 1, hoch = (v) => Math.max(3, (100 * v) / mx).toFixed(1) + '%';
    const saeule = (v, cls) => el('span', { class: 'tf-ei-kg-s ' + cls }, el('b', { class: 'num', text: nf(v, 1) }), el('i', { style: 'height:' + hoch(v) }));
    return el('div', { class: 'tf-ei-kg', id: 'konto-bleibt', role: 'img', 'aria-label': 'Was von dieser Einheit bleibt. ' + Z.map((z) => z.name + ': Müdigkeit ' + nf(z.m, 1) + ', Fitness ' + nf(z.f, 1)).join('; ') },
      ...Z.map((z) => el('div', { class: 'tf-ei-kg-z' + (z.f >= z.m ? ' plus' : ''), 'data-n': z.name }, el('div', { class: 'tf-ei-kg-b' }, saeule(z.m, 'm'), saeule(z.f, 'f')), el('span', { text: z.name }), el('small', { text: tagText(z.datum).replace(/^\S+ /, '') }))));
  }
  function kontoWoche(datum, ctl) { // Wochenkonto: Punkte der Woche (Montag bis Sonntag, bis heute) gegen das, was die Fitness zum Halten braucht
    const mo = plus(datum, -((toDay(datum).getUTCDay() + 6) % 7)), so = plus(mo, 6), heute = localDate(), bis = so < heute ? so : heute;
    const ist = Math.round(alle().filter((b) => b.date >= mo && b.date <= bis).reduce((a, b) => a + (+b.tss || 0), 0)), soll = Math.round(ctl * 7), vorbei = so < heute;
    const voll = Math.max(soll * 1.4, ist) || 1, tage = (toDay(bis) - toDay(mo)) / DAY + 1;
    const satz = ist >= soll ? (vorbei ? 'Diese Woche hat Fitness aufgebaut.' : 'Das Halten ist geschafft – alles Weitere baut Fitness auf.')
      : vorbei ? 'Diese Woche lag unter dem Halten – die Fitness ist leicht gesunken.' : 'Noch rund ' + nf(soll - ist) + ' Punkte bis zum Halten' + (tage < 7 ? ' – ' + (7 - tage === 1 ? 'ein Tag bleibt.' : (7 - tage) + ' Tage bleiben.') : '.');
    return el('div', { class: 'tf-ei-kw', id: 'konto-woche' },
      el('div', { class: 'tf-ei-kw-k' }, el('span', { text: 'Woche ' + (mo.slice(5, 7) === so.slice(5, 7) ? +mo.slice(8, 10) + '.' : tagText(mo).replace(/^\S+ /, '')) + ' bis ' + tagText(so).replace(/^\S+ /, '') }), el('b', { class: 'num', text: nf(ist) + ' von ' + nf(soll) + ' Punkten' })),
      el('div', { class: 'tf-ei-kw-spur', role: 'img', 'aria-label': nf(ist) + ' Punkte in dieser Woche, zum Halten rund ' + nf(soll) },
        el('i', { class: 'voll' + (ist >= soll ? ' drueber' : ''), style: 'width:' + Math.min(100, (100 * ist) / voll).toFixed(1) + '%' }), el('i', { class: 'halten', style: 'left:' + ((100 * soll) / voll).toFixed(1) + '%' })),
      el('div', { class: 'tf-ei-kw-l' }, el('span', { text: satz }), el('small', { text: 'Strich: Halten' })));
  }
  function konto(E) {
    const tss = +E.B.tss || 0, datum = E.B.date, heute = localDate();
    const c = kart({ cls: 'tf-ei-konto-k', farbe: 'indigo', icon: 'i-gauge', titel: 'Dein Fitness-Konto', sub: 'Was diese Einheit einzahlt, was sie kostet – und wie lange beides bleibt' });
    if (tss < 3) { c.appendChild(el('p', { class: 'tf-note', text: 'Zu wenig Belastung, um im Fitness-Modell etwas zu bewegen.' })); return c; }
    const PM = rowsOf('pmc') || [], pm = PM.find((r) => r.date === datum), vor = PM.find((r) => r.date === plus(datum, -1));
    const kreuz = KONTO_KREUZ != null ? plus(datum, KONTO_KREUZ + 1) : null, war = plus(datum, 1) < heute;
    const andere = Math.max(0, alle().filter((b) => b.date === datum).reduce((a, b) => a + (+b.tss || 0), 0) - tss);
    const kopf = (text) => el('h4', { class: 'tf-ei-kh', text });
    // 1 · der Satz zum Mitnehmen: was eingezahlt wurde – und wie frisch du danach bist
    const lehre = el('p', { class: 'tf-ei-kl', id: 'konto-lehre', text: nf(Math.round(tss)) + ' Belastungspunkte (TSS) hat diese Einheit eingezahlt: Sie machen dich für ein paar Tage müder und für viele Wochen etwas fitter.' });
    c.appendChild(lehre);
    // 2 · die Abrechnung des Tages mit deinen Ständen (Version 71: zum Aufklappen am Ende, oben steht das Ergebnis)
    const ABR = [];
    if (vor && vor.ctl != null && vor.atl != null) {
      const B = kontoBlatt(vor, tss, andere), fm = r1(B.f - B.m), [wort, rat] = FORM_RAT(fm);
      ABR.push(el('p', { class: 'tf-ei-text tf-ei-kb-x', id: 'konto-regel', text: 'Fitness ist dein Trainingsschnitt aus sechs Wochen, Müdigkeit der aus sieben Tagen. Jeden Tag verliert die Fitness ' + pct(KC) + ' ihres Stands und die Müdigkeit ' + pct(KA) + ' – derselbe Anteil der Belastungspunkte des Tages kommt dazu.' }), B.box);
      c.append(el('p', { class: 'tf-ei-kform', id: 'konto-form-zeile' }, el('span', null, el('b', { text: 'Form ' + (war ? 'am Morgen danach' : 'morgen früh') + ': ' + wort }), ' ', el('span', { class: 'num', text: '(' + sg(fm, 1) + ')' })), el('small', { text: 'Form ist Fitness minus Müdigkeit: im Plus frisch, im Minus müde. ' + (war ? 'An dem Tag hieß das: ' : 'Für morgen heißt das: ') + rat + '.' })));
    } else if (pm && pm.ctl != null && pm.atl != null) {
      const fm = pm.ctl - pm.atl, [wort, rat] = FORM_RAT(fm);
      c.appendChild(el('p', { class: 'tf-ei-kform', id: 'konto-form-zeile' }, el('span', null, el('b', { text: 'Form ' + (war ? 'am Morgen danach' : 'morgen früh') + ': ' + wort }), ' ', el('span', { class: 'num', text: '(' + sg(fm, 0) + ')' })), el('small', { text: 'Form ist Fitness minus Müdigkeit: im Plus frisch, im Minus müde. ' + rat.charAt(0).toUpperCase() + rat.slice(1) + '.' })));
    }
    // 3 · was von der Einzahlung bleibt
    c.append(kopf('Was von dieser Einheit bleibt'),
      el('p', { class: 'tf-ei-kt-leg' }, el('span', null, el('i', { class: 'm' }), 'Müdigkeit'), el('span', null, el('i', { class: 'f' }), 'Fitness'), el('span', { text: 'in Punkten deines Kontos' })),
      kontoBleibt(tss, datum),
      el('p', { class: 'tf-ei-text', id: 'konto-bleibt-text', text: 'Die Müdigkeit halbiert sich etwa alle fünf Tage, die Fitness erst alle vier Wochen.' + (kreuz ? ' ' + (kreuz <= heute ? 'Seit ' : 'Ab ') + tagText(kreuz) + ' bleibt von dieser Einheit mehr Fitness als Müdigkeit.' : '') + ' Deshalb wirkt Training mit gut zwei Wochen Verzögerung – und deshalb bringt ein Tapering vor dem Rennen Frische, ohne viel Fitness zu kosten.' }));
    // 4 · was das Halten kostet – und wo die Woche steht
    if (pm && pm.ctl > 1) {
      c.append(kopf('Reicht das?'), el('p', { class: 'tf-ei-text', id: 'konto-halten' }, el('b', { text: 'Zum Halten ' }), 'brauchst du im Schnitt ' + nf(pm.ctl, 0) + ' Punkte am Tag, etwa ' + nf(Math.round((pm.ctl * 7) / 10) * 10) + ' in der Woche: Dann zahlst du so viel ein, wie jeden Tag abgebaut wird. Diese Einheit deckt ' + tageText(tss / pm.ctl) + '. Mehr baut Fitness auf, weniger lässt sie langsam sinken.'));
      const w = sicher(() => kontoWoche(datum, pm.ctl)); if (w) c.appendChild(w);
    }
    if (ABR.length) c.appendChild(mehrDazu('Abrechnung für ' + tagText(datum), ABR));
    c.appendChild(quelle('Banister et al., Aust J Sports Med 1975 · Allen & Coggan 2010'));
    const L = el('div', { class: 'tf-ei-kt-links' });
    const fo = el('button', { type: 'button', class: 'tf-gym-link', id: 'konto-form' }, 'Fitness & Form im Verlauf', svgIco('i-chev')); fo.addEventListener('click', () => T.geh('training/form')); L.appendChild(fo);
    const w = wissen('fitness_konto', 'So liest du dein Fitness-Konto') || wissen('impuls_antwort', 'Impuls-Antwort-Modell im Wissen'); if (w) L.appendChild(w);
    c.appendChild(L);
    return c;
  }

  /* ---------- 4. Plan: Soll und Ist, Woche, Phase ---------- */
  function wocheStreifen(datum) {
    const P = window.tfPlan, mo = plus(datum, -((toDay(datum).getUTCDay() + 6) % 7)), heute = localDate();
    const box = el('div', { class: 'tf-ei-woche', role: 'list', 'aria-label': 'Deine Woche' });
    let planMin = 0, istMin = 0, nPlan = 0, nOk = 0;
    for (let k = 0; k < 7; k++) {
      const d = plus(mo, k), st = P && P.tagStatus ? sicher(() => P.tagStatus(d)) : null, plan = st && st.imPlan ? st.einheiten.filter((e) => !e.rennen) : [];
      const ist = alle().filter((b) => b.date === d), punkte = el('span', { class: 'tf-ei-wp' });
      plan.forEach((e) => { planMin += e.min; nPlan++; if (e.ok) nOk++; punkte.appendChild(el('i', { class: 'plan' + (e.ok ? ' ok' : d < heute ? ' weg' : ''), style: '--c:var(--tf-' + ({ laufen: 'mint', rad: 'orange', schwimmen: 'blue', kraft: 'purple', mobil: 'teal' }[e.sport] || 'gray') + ')', title: e.titel + ' · ' + e.min + ' min' })); });
      ist.forEach((b) => { istMin += +b.min || 0; const geplant = plan.some((e) => e.garmin === b.sport && e.ok); if (!geplant) punkte.appendChild(el('i', { class: 'extra', style: '--c:var(--tf-' + (SPORT[b.sport] || SPORT.other).farbe + ')', title: (SPORT[b.sport] || SPORT.other).name + ' · ' + b.min + ' min' })); });
      box.appendChild(el('div', { class: 'tf-ei-wt' + (d === datum ? ' du' : '') + (d > heute ? ' bald' : ''), role: 'listitem', 'aria-label': WT[toDay(d).getUTCDay()] + ': ' + plan.length + ' geplant, ' + ist.length + ' gemacht' }, el('small', { text: WT[toDay(d).getUTCDay()] }), el('span', { class: 'tnum', text: String(+d.slice(8, 10)) }), punkte));
    }
    return { box, planMin, istMin, nPlan, nOk };
  }
  function planTeil(E, S) {
    const P = E.plan, SI = sollIst(E);
    const c = kart({ cls: 'tf-ei-plan', farbe: 'blue', icon: 'i-cal', titel: 'Was sie deinem Plan bringt', sub: P && P.st && P.st.imPlan ? 'Woche ' + P.st.woche + ' von ' + P.st.N + ' · ' + P.st.phase : P ? 'Dieser Tag liegt außerhalb deines Plans' : 'Ohne Trainingsplan' }); c.id = 'ei-plan';
    if (!P) {
      const b = el('button', { type: 'button', class: 'tf-btn' }, svgIco('i-cal'), ' Plan erstellen');
      b.addEventListener('click', () => T.geh('training/plan'));
      c.append(el('p', { class: 'tf-ei-text', text: 'Mit einem Plan siehst du hier, ob die Einheit den geplanten Reiz getroffen hat und wie weit deine Woche ist.' }), b);
      return c;
    }
    if (SI) {
      const sD = P.s && P.s.D && window.tfPlan.profil ? sicher(() => window.tfPlan.profil(P.s, P.s.D)) : null;
      const max = Math.max(SI.e.min, E.min), soll = el('div', { class: 'tf-ei-soll' });
      const zeile = (name, sub, bild, min, art) => { // Beschriftung oben, darunter die Spur: so lang wie die längere der beiden
        const w = el('div', { class: 'tf-ei-soll-w' + (bild ? '' : ' block'), style: bild ? null : '--c:var(--tf-' + E.sp.farbe + ')' }, bild || el('i', { class: art }));
        w.style.width = Math.max(12, (100 * min) / max).toFixed(1) + '%';
        return el('div', { class: 'tf-ei-soll-z' }, el('span', { class: 'tf-ei-soll-n' }, el('b', { text: name }), el('small', { text: sub })), el('div', { class: 'tf-ei-soll-spur' }, w));
      };
      const sollBild = sD && window.tfPlan.formWelle ? window.tfPlan.formWelle(sD, P.s.D, { n: 64, h: 32 }) : null;
      const D = S ? signatur(E, S, 64) : null;
      soll.append(zeile('Geplant', SI.e.titel + ' · ' + SI.e.min + ' min', sollBild, SI.e.min, 'geplant'), zeile('Gemacht', dauer(E.min) + (E.aktiv ? ' · davon ' + dauer(E.aktiv) + (E.B.sport === 'kraft' ? ' in Sätzen' : ' aktiv') : '') + (kmText(E) ? ' · ' + kmText(E) : ''), D ? welle(D, { h: 32 }) : null, E.min, 'gemacht'));
      c.appendChild(soll);
      const chips = el('div', { class: 'tf-ei-chips' });
      const chip = (farbe, t) => chips.appendChild(el('span', { class: 'tf-ei-chip' }, el('i', { style: 'background:var(--tf-' + farbe + ')' }), t));
      chip(SI.dauer === 'passt' ? 'green' : 'yellow', 'Dauer ' + Math.round(SI.r * 100) + ' %');
      if (SI.reiz) chip(SI.reiz === 'passt' ? 'green' : 'yellow', { passt: 'Reiz getroffen', haerter: 'härter als geplant', lockerer: 'lockerer als geplant', grau: 'Grauzone', spitzen: 'mit Spitzen' }[SI.reiz]);
      else if (['run', 'bike', 'swim'].includes(E.B.sport)) chip('gray', 'Reiz ohne Sekundendaten nicht prüfbar');
      if (SI.e.angepasst) chip('blue', 'an deinen Tune angepasst');
      c.appendChild(chips);
    } else if (P.st && P.st.imPlan) c.appendChild(el('p', { class: 'tf-ei-text', text: 'An diesem Tag war ' + E.sp.kein + ' geplant. Sie zählt mit ' + Math.round(E.B.tss || 0) + ' Punkten in deine Woche – der Plan rechnet sie bei der Belastung mit.' }));
    else if (P.st && !P.st.imPlan) c.appendChild(el('p', { class: 'tf-ei-text', text: 'Ihre Belastung steckt trotzdem in deiner Fitness (CTL) – und mit der rechnet der Plan.' }));
    if (P.st && P.st.imPlan) {
      const W = wocheStreifen(E.B.date);
      c.append(el('div', { class: 'tf-ei-woche-k' }, el('span', { text: 'Deine Woche' }), el('small', { text: W.nOk + ' von ' + W.nPlan + ' erledigt' })), W.box,
        el('p', { class: 'tf-ei-woche-s' }, el('span', null, el('i', { class: 'voll' }), 'gemacht ', el('b', { class: 'num', text: dauer(W.istMin) })), el('span', null, el('i', { class: 'leer' }), 'geplant ', el('b', { class: 'num', text: dauer(W.planMin) }))));
      const sz = (rowsOf('saison') || [])[0];
      if (sz && sz.ziel_name && sz.ziel_tage != null && sz.ziel_tage >= 0) c.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-pink)' }), el('b', { text: sz.ziel_name + ' ' }), el('span', { text: 'in ' + sz.ziel_tage + ' Tagen – jede Einheit dieser Phase (' + P.st.phase + ') baut darauf hin.' })));
      const b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein' }, 'Plan öffnen');
      b.addEventListener('click', () => T.geh('training/plan'));
      c.appendChild(el('div', { class: 'tf-ei-akt' }, b));
    }
    return c;
  }

  /* ---------- 5. Einordnung: Schwarm, Rang, Bestmarken ---------- */
  let metrik = 'tss';
  function schwarmBild(L, B, wert, einheit) {
    const W = 320, H = 118, ml = 12, mr = 12, r = 4.6, base = 66, max = Math.max(...L.map(wert), 1) * 1.04, xs = (v) => ml + ((W - ml - mr) * v) / max;
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-ei-schwarm', role: 'img', 'aria-label': L.length + ' Einheiten nach ' + einheit + ', diese Einheit markiert' });
    const pos = []; // einfacher Schwarm: jeder Punkt so nah an der Mitte wie möglich, ohne Nachbarn zu berühren
    L.slice().sort((x, y) => wert(x) - wert(y)).forEach((b) => {
      const x = xs(wert(b)); let y = 0, k = 0;
      while (pos.some((p) => Math.abs(p.x - x) < 2 * r + 0.8 && Math.abs(p.y - y) < 2 * r + 0.8) && k < 40) { k++; y = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (2 * r + 0.8); }
      pos.push({ x, y, b });
    });
    svg('line', { x1: ml, x2: W - mr, y1: base, y2: base, class: 'tf-ei-schwarm-achse' }, s);
    pos.forEach((p) => { if (p.b === B) return; svg('circle', { cx: p.x.toFixed(1), cy: (base + p.y).toFixed(1), r, class: 'tf-ei-schwarm-p' }, s); });
    const du = pos.find((p) => p.b === B);
    if (du) {
      svg('circle', { cx: du.x.toFixed(1), cy: (base + du.y).toFixed(1), r: r + 3.5, class: 'tf-ei-schwarm-hof' }, s);
      svg('circle', { cx: du.x.toFixed(1), cy: (base + du.y).toFixed(1), r: r + 1, class: 'tf-ei-schwarm-du' }, s);
      const t = svg('text', { x: Math.max(ml, Math.min(W - mr, du.x)).toFixed(1), y: 12, 'text-anchor': du.x < 60 ? 'start' : du.x > W - 60 ? 'end' : 'middle', class: 'tf-ei-schwarm-t' }, s); t.textContent = 'diese Einheit';
      svg('line', { x1: du.x.toFixed(1), x2: du.x.toFixed(1), y1: 17, y2: (base + du.y - r - 4).toFixed(1), class: 'tf-ei-schwarm-l' }, s);
    }
    const ticks = [0, max / 2, max / 1.04].map((v) => Math.round(v));
    ticks.forEach((v, i) => { const t = svg('text', { x: xs(v).toFixed(1), y: H - 4, 'text-anchor': i === 0 ? 'start' : i === 2 ? 'end' : 'middle', class: 'tf-tick' }, s); t.textContent = metrik === 'min' ? (v >= 60 ? hm(v / 60) + ' h' : v + ' min') : nf(v) + (metrik === 'km' ? ' km' : ' TSS'); });
    return s;
  }
  function bestmarken(E) {
    const B = E.B, sp = E.sp, vor = alle().filter((b) => b.sport === B.sport && b.date < B.date).sort((x, y) => y.date.localeCompare(x.date));
    const out = [];
    const seit = (f, name) => {
      const v = +B[f] || 0; if (!v || !name) return;
      const x = vor.find((b) => (+b[f] || 0) >= v);
      if (!x) { if (vor.length >= 10) out.push(name + ' in deinen Daten'); return; }
      const tage = Math.round((toDay(B.date) - toDay(x.date)) / DAY);
      if (tage >= 21) out.push(name + ' seit ' + (tage >= 60 ? Math.round(tage / 30.4) + ' Monaten' : Math.round(tage / 7) + ' Wochen'));
    };
    seit('min', sp.lang); seit('tss', sp.hart); if (B.km) seit('km', sp.weit);
    if (B.sport === 'bike' && E.G) { // Leistungsspitzen gegen die letzten 90 Tage
      const von = plus(B.date, -90), R = rohListe().filter((g) => sportVon(g.type) === 'bike' && g.date >= von && g.date < B.date);
      [['p300', '5 min'], ['p1200', '20 min'], ['p60', '1 min'], ['p3600', '60 min']].forEach(([k, l]) => {
        const v = zahl(E.G[k]); if (!v) return; const best = Math.max(0, ...R.map((g) => +g[k] || 0));
        if (best > 0 && v >= best) out.push('Beste ' + l + ' seit 90 Tagen: ' + v + ' W');
      });
    }
    return out.slice(0, 4);
  }
  function einordnung(E) {
    const B = E.B, von = plus(B.date, -83), L = alle().filter((b) => b.sport === B.sport && b.date >= von && b.date <= B.date);
    const c = kart({ cls: 'tf-ei-ord', farbe: 'pink', icon: 'i-trophy', titel: 'Wo sie steht', sub: 'Deine ' + E.sp.mehrz + ' der letzten 12 Wochen' });
    const box = el('div', { class: 'tf-ei-ord-box' });
    const malen = () => {
      if (metrik === 'km' && !B.km) metrik = 'tss';
      const wert = (b) => (metrik === 'tss' ? +b.tss || 0 : metrik === 'km' ? +b.km || 0 : +b.min || 0), name = { tss: 'Belastung', min: 'Dauer', km: 'Strecke' }[metrik];
      const seg = el('div', { class: 'tf-seg tf-ei-seg', role: 'group', 'aria-label': 'Vergleichen nach' });
      [['tss', 'Belastung'], ['min', 'Dauer']].concat(B.km ? [['km', 'Strecke']] : []).forEach(([k, n]) => { const b = el('button', { type: 'button', 'aria-pressed': String(metrik === k) }, n); b.addEventListener('click', () => { metrik = k; malen(); }); seg.appendChild(b); });
      const teile = [seg];
      if (L.length >= 4) {
        const v = wert(B), unter = L.filter((b) => b !== B && wert(b) < v).length, anteil = Math.round((100 * unter) / Math.max(1, L.length - 1));
        teile.push(schwarmBild(L, B, wert, name), el('p', { class: 'tf-ei-rang' }, el('b', { class: 'num' }, String(anteil), el('span', { class: 'tf-u', text: '%' })), el('span', { text: anteil >= 100 ? '– Höchstwert der letzten 12 Wochen' : anteil <= 0 ? '– Tiefstwert der letzten 12 Wochen' : 'deiner ' + E.sp.mehrz + ' lagen bei der ' + name + ' darunter' })));
      } else teile.push(el('p', { class: 'tf-ei-text', text: 'Noch zu wenige ' + E.sp.mehrz + ' in den letzten 12 Wochen für einen Vergleich – ab vier geht es los.' }));
      box.replaceChildren(...teile);
    };
    malen();
    c.appendChild(box);
    const M = bestmarken(E);
    if (M.length) c.appendChild(el('div', { class: 'tf-ei-marken' }, ...M.map((t) => el('span', { class: 'tf-ei-marke2' }, svgIco('i-medal'), t))));
    return c;
  }

  /* ---------- 6. Technik je Sportart ---------- */
  function schnitt(E, f, tage, fn) { // Median der Einheiten derselben Sportart davor (ohne diese)
    const von = plus(E.B.date, -(tage || 42)), V = rohListe().filter((g) => g.date >= von && g.date < E.B.date && sportVon(g.type) === E.B.sport).map((g) => (fn ? fn(g) : +g[f])).filter((x) => x != null && isFinite(x) && x > 0).sort((x, y) => x - y);
    return V.length >= 3 ? V[V.length >> 1] : null;
  }
  function vergleich(wert, ref, richtung, einheit, dez) { // Chip: Abweichung zum Schnitt der letzten 6 Wochen
    if (wert == null || ref == null) return null;
    const d = wert - ref, rel = Math.abs(d) / ref;
    if (rel < 0.015) return { c: 'gray', label: 'wie immer' };
    const gut = richtung === 0 ? null : (d > 0) === (richtung > 0);
    return { c: gut == null ? 'gray' : gut ? 'green' : 'orange', label: sg(d, dez || 0) + (einheit ? ' ' + einheit : '') };
  }
  /* Version 71: zeichnet erst, wenn das Feld wirklich zu sehen ist – Kapitel öffnen später, und ohne Platz lässt sich nichts messen */
  function sobaldDa(n, malen) { if ((n.isConnected && n.clientWidth) || !window.ResizeObserver) { requestAnimationFrame(malen); return; } const ro = new ResizeObserver(() => { if (!n.clientWidth) return; ro.disconnect(); requestAnimationFrame(malen); }); ro.observe(n); }
  function leistungskurve(E, box) {
    const G = E.G, DUR = [[5, 'p5', '5 s'], [10, 'p10', '10 s'], [20, 'p20', '20 s'], [30, 'p30', '30 s'], [60, 'p60', '1 min'], [120, 'p120', '2 min'], [300, 'p300', '5 min'], [600, 'p600', '10 min'], [1200, 'p1200', '20 min'], [1800, 'p1800', '30 min'], [3600, 'p3600', '60 min'], [7200, 'p7200', '2 h'], [18000, 'p18000', '5 h']];
    const von = plus(E.B.date, -90), R = rohListe().filter((g) => sportVon(g.type) === 'bike' && g.date >= von && g.date < E.B.date);
    const rows = DUR.map(([s, k, l]) => ({ s, l, heute: zahl(G[k]), best: Math.max(0, ...R.map((g) => +g[k] || 0)) || null })).filter((r) => r.heute);
    if (rows.length < 4) return false;
    const top = Math.max(...rows.map((r) => Math.max(r.heute, r.best || 0))) * 1.08;
    const P = plot(box, { h: 170, y: [0, top], ny: 4, yfmt: (t) => t + ' W', xlog: true, x: [rows[0].s, rows[rows.length - 1].s], xtv: rows.filter((r, i) => i % 2 === 0 || i === rows.length - 1).map((r) => r.s), xfmt: (v) => (rows.find((r) => r.s === v) || {}).l || '', label: 'Leistungskurve: heute gegen deine Bestwerte der letzten 90 Tage' });
    const mitBest = rows.filter((r) => r.best);
    if (mitBest.length >= 2) line(P, mitBest, (r) => r.s, (r) => r.best, col('fg3'), 1.6, '4 4');
    line(P, rows, (r) => r.s, (r) => r.heute, col('orange'), 2.4);
    rows.forEach((r) => { if (r.best && r.heute >= r.best) svg('circle', { cx: P.xs(r.s), cy: P.ys(r.heute), r: 4.5, fill: col('pink'), stroke: col('card'), 'stroke-width': 2 }, P.g); });
    hoverTime(box, P, rows, (r) => r.s, (r) => 'Beste ' + r.l, (r) => [{ label: 'Heute', value: r.heute + ' W', color: col('orange') }, { label: 'Bestwert 90 Tage', value: r.best ? r.best + ' W' : '–', color: col('fg3') }], [{ y: (r) => r.heute, color: col('orange') }]);
    return true;
  }
  function technik(E) {
    const B = E.B, G = E.G, a = athlet();
    if (!G) return null;
    const sec = +G.moving_s || +G.dur_s || B.min * 60, Z = [];
    const add = (l, v, u, z) => { if (v != null && v !== '–') Z.push([l, v, u, z || null]); };
    // Version 65: Atemfrequenz und Leistungszustand der Uhr (Rad und Laufen)
    const C = E.C || {}, atem = C.atm && C.atm.m ? C.atm.m : zahl(G.atem), atemX = C.atm && C.atm.x ? C.atm.x : zahl(G.atem_max), pc = C.pc != null && isFinite(+C.pc) ? +C.pc : null;
    const mehrWerte = () => {
      if (atem) add('Atemfrequenz', String(Math.round(atem)), '/min', atemX ? { c: 'gray', label: 'Spitze ' + Math.round(atemX) } : null);
      if (pc != null) add('Leistungszustand', sg(pc), '', { c: pc >= 2 ? 'green' : pc <= -3 ? 'orange' : 'gray', label: 'am Ende, laut Uhr' });
    };
    let titel = 'Technik & Effizienz', sub = 'Gegen deinen Schnitt aus 6 Wochen';
    if (B.sport === 'run') {
      const pace = zahl(G.dist_m) ? sec / (G.dist_m / 1000) : null, gap = zahl(G.gap_speed) ? 1000 / G.gap_speed : null;
      if (pace) add('Ø Tempo', mmss(pace), '/km', gap && Math.abs(gap - pace) >= 4 ? { c: 'gray', label: 'bergbereinigt ' + mmss(gap) } : null);
      const ef = (g) => (zahl(g.dist_m) && zahl(g.avg_hr) ? ((g.dist_m / (+g.moving_s || +g.dur_s)) * 60) / g.avg_hr : null), efH = ef(G);
      if (efH) add('Meter pro Herzschlag', nf(efH, 2), 'm', vergleich(efH, schnitt(E, null, 42, ef), 1, 'm', 2));
      if (zahl(G.run_cad)) add('Schrittfrequenz', String(Math.round(G.run_cad)), 'spm', vergleich(+G.run_cad, schnitt(E, 'run_cad'), 1, 'spm'));
      if (zahl(G.step_cm)) add('Schrittlänge', nf(G.step_cm / 100, 2), 'm', vergleich(G.step_cm / 100, schnitt(E, 'step_cm') ? schnitt(E, 'step_cm') / 100 : null, 0, 'm', 2));
      if (zahl(G.gct_ms)) add('Bodenkontakt', String(Math.round(G.gct_ms)), 'ms', vergleich(+G.gct_ms, schnitt(E, 'gct_ms'), -1, 'ms'));
      if (zahl(G.vo_cm)) add('Auf und ab', nf(G.vo_cm, 1), 'cm', vergleich(+G.vo_cm, schnitt(E, 'vo_cm'), -1, 'cm', 1));
      if (zahl(G.vr_pct)) add('Vertikales Verhältnis', nf(G.vr_pct, 1), '%', vergleich(+G.vr_pct, schnitt(E, 'vr_pct'), -1, '%', 1));
      mehrWerte();
      if (zahl(G.elev_m)) add('Höhenmeter', nf(G.elev_m), 'm');
      titel = 'Laufdynamik & Effizienz';
    } else if (B.sport === 'bike') {
      const np = zahl(G.np_w), avg = zahl(G.avg_w), kg = zahl(a.gewicht_ref_kg);
      if (np) add('Normalized Power', String(np), 'W', kg ? { c: 'gray', label: nf(np / kg, 2) + ' W/kg (' + nf(kg, 0) + ' kg)' } : null);
      if (avg) add('Ø Leistung', String(avg), 'W');
      if (B.if != null) add('Intensität (IF)', nf(B.if, 2), '', a.rad_if_min && a.rad_if_max ? { c: B.if >= a.rad_if_min && B.if <= a.rad_if_max ? 'pink' : 'gray', label: B.if >= a.rad_if_min && B.if <= a.rad_if_max ? 'dein Renntempo' : 'Renntempo ' + nf(a.rad_if_min, 2) + '–' + nf(a.rad_if_max, 2) } : null);
      if (np && avg) { const vi = np / avg; add('Gleichmäßigkeit (VI)', nf(vi, 2), '', vi <= 1.05 ? { c: 'green', label: 'gleichmäßig' } : vi <= 1.1 ? { c: 'gray', label: 'wechselnd' } : { c: 'orange', label: 'stark wechselnd' }); }
      const ef = (g) => (zahl(g.np_w) && zahl(g.avg_hr) ? g.np_w / g.avg_hr : null), efH = ef(G);
      if (efH) add('Watt pro Herzschlag', nf(efH, 2), 'W', vergleich(efH, schnitt(E, null, 42, ef), 1, 'W', 2));
      if (zahl(G.bike_cad)) add('Trittfrequenz', String(Math.round(G.bike_cad)), 'U/min', vergleich(+G.bike_cad, schnitt(E, 'bike_cad'), 0, 'U/min'));
      mehrWerte();
      if (zahl(G.elev_m)) add('Höhenmeter', nf(G.elev_m), 'm');
      titel = 'Leistung & Effizienz';
    } else if (B.sport === 'swim') {
      const p100 = zahl(G.dist_m) ? sec / (G.dist_m / 100) : null, css = zahl(a.css_s_100m);
      if (p100) add('Ø Tempo', mmss(p100), '/100 m', css ? { c: p100 <= css * 1.02 ? 'pink' : 'gray', label: p100 <= css ? Math.round(css - p100) + ' s unter CSS (' + mmss(css) + ')' : Math.round(p100 - css) + ' s über CSS (' + mmss(css) + ')' } : null); // Version 65: kurz genug für die Kachel
      if (zahl(G.swolf)) add('SWOLF', String(G.swolf), '', vergleich(+G.swolf, schnitt(E, 'swolf'), -1, ''));
      const SW = (sicher(() => sportDeutung(E)) || {}).werte || {}, pool = sicher(() => DT().becken(G)); // Version 65: Garmin liefert die Beckenlänge in Zentimetern
      if (zahl(G.zuege_laenge)) add('Züge pro Bahn', nf(G.zuege_laenge, 1), '', vergleich(+G.zuege_laenge, schnitt(E, 'zuege_laenge'), -1, '', 1));
      if (SW.zug_m) add('Strecke pro Zug', nf(SW.zug_m, 2), 'm');
      if (zahl(G.swim_cad)) add('Zugfrequenz', String(Math.round(G.swim_cad)), '/min');
      if (zahl(G.laengen) && pool) add('Bahnen', String(G.laengen), '× ' + nf(pool, pool % 1 ? 1 : 0) + ' m');
      if (SW.pause_pct != null) add('Pausen', String(SW.pause_pct), '%', { c: 'gray', label: SW.im_wasser_min + ' von ' + SW.gesamt_min + ' min im Wasser' });
      if (zahl(G.fs400)) add('Schnellste 400 m', mmss(G.fs400), '');
      titel = 'Schwimmen im Detail';
    } else {
      if (zahl(G.avg_hr)) add('Ø Puls', String(G.avg_hr), 'bpm');
      if (zahl(G.max_hr)) add('Höchster Puls', String(G.max_hr), 'bpm');
      titel = 'Puls'; sub = 'Aus der Aufzeichnung der Uhr';
    }
    if (zahl(G.schweiss_ml) && G.schweiss_ml >= 150) add('Schweißverlust', nf(G.schweiss_ml / 1000, 1), 'Liter', { c: 'blue', label: 'Schätzung der Uhr' });
    if (!Z.length) return null;
    const c = kart({ cls: 'tf-ei-tech', farbe: E.sp.farbe, icon: B.sport === 'run' ? 'i-shoe' : B.sport === 'bike' ? 'i-bolt' : B.sport === 'swim' ? 'i-wave' : 'i-heart', titel, sub });
    const kvb = el('div', { class: 'tf-kv tf-ei-kv' }); kv(kvb, Z); c.appendChild(kvb);
    if (B.sport === 'bike') { const lk = el('div', { class: 'tf-chart tf-ei-lk', style: 'min-height:170px' }); const lkT = el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Leistungskurve' }), el('small', { text: 'gestrichelt: Bestwerte aus 90 Tagen' })); c.append(lkT, lk); sobaldDa(lk, () => { if (!sicher(() => leistungskurve(E, lk), false)) { lk.remove(); lkT.remove(); } }); }
    if (B.sport === 'run' && (zahl(G.run_cad) || zahl(G.gct_ms))) c.appendChild(el('p', { class: 'tf-note', text: 'Höhere Schrittfrequenz bei gleichem Tempo senkt die Last auf Knie und Hüfte; kürzerer Bodenkontakt und weniger Auf und Ab sparen Energie. Schrittlänge folgt Körpergröße und Tempo – sie hat kein festes Ziel.' }));
    // Version 65: Atmung je Bereich und Leistungszustand in Worten, beim Laufen die Balance der Bodenkontaktzeit
    if ((B.sport === 'run' || B.sport === 'bike') && (atem || pc != null)) {
      const z = C.atm && Array.isArray(C.atm.z) ? C.atm.z : null, je = z ? [['locker', z[0]], ['zwischen den Schwellen', z[1]], ['darüber', z[2]]].filter((x) => x[1] != null).map((x) => x[0] + ' ' + Math.round(x[1])).join(', ') : '';
      if (atem) c.appendChild(zeile('fg3', 'Atmung:', (je ? 'Atemzüge pro Minute – ' + je + '. ' : '') + 'Sie folgt der Anstrengung schneller als der Puls. Vergleiche sie bei gleichem ' + (B.sport === 'run' ? 'Tempo' : 'Watt') + ' über Wochen: Sinkt sie, wird dieselbe Belastung leichter.'));
      if (pc != null) c.appendChild(zeile(pc >= 2 ? 'green' : pc <= -3 ? 'orange' : 'fg3', 'Leistungszustand ' + sg(pc) + ':', 'Die Uhr vergleicht Tempo und Puls mit deinem Normalwert. Plus heißt frischer als sonst, Minus müder – fällt der Wert in einer langen Einheit, zeigt das Ermüdung.'));
    }
    if (B.sport === 'run') { const BB = sicher(() => balanceBlock(E, false)); if (BB) c.appendChild(BB); }
    if (B.sport === 'swim' && (zahl(G.swolf) || zahl(G.zuege_laenge))) c.appendChild(el('p', { class: 'tf-note', text: 'SWOLF zählt Sekunden und Züge einer Bahn zusammen – niedriger ist effizienter. Vergleiche nur Einheiten im selben Becken. Die Uhr zählt die Züge des Arms, an dem sie sitzt.' }));
    if (B.sport === 'run' || B.sport === 'bike') { c.appendChild(quelle((B.sport === 'run' ? 'Heiderscheit et al., Med Sci Sports Exerc 2011 · Moore, Sports Med 2016' : 'Allen & Coggan 2010') + (atem ? ' · Nicolò et al., Front Physiol 2017' : '') + (pc != null ? ' · Garmin, Handbuch: Leistungszustand' : ''))); const w = B.sport === 'run' ? wissen('laufdynamik', 'Laufdynamik im Wissen') : wissen('leistungskurve', 'Leistungskurve im Wissen'); if (w) c.appendChild(w); }
    if (B.sport === 'run' && (zahl(G.run_cad) || zahl(G.gct_ms))) { const lt = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-ei-lt' }, svgIco('i-shoe'), ' Deine Lauftechnik'); lt.addEventListener('click', () => T.geh('training/laufen')); c.appendChild(lt); } // Version 62
    return c;
  }

  /* ---------- 7. Erholung ---------- */
  function erholung(E) {
    const B = E.B, a = athlet(), tag = alle().filter((b) => b.date === B.date), tagTss = tag.reduce((s, b) => s + (+b.tss || 0), 0);
    const BAND = Object.assign({}, erholBand(tagTss)), SM = sehrMuede(E, tagTss); if (SM) { BAND.t = 'Morgen locker oder frei'; BAND.x = SM; }
    const c = kart({ cls: 'tf-ei-erh', farbe: 'teal', icon: 'i-moon', titel: 'Erholung ab jetzt', sub: BAND.t }); c.id = 'ei-erholung';
    const spur = el('div', { class: 'tf-ei-erh-spur', role: 'img', 'aria-label': BAND.t }, el('i', { class: 'f' }), el('i', { class: 'frisch' }));
    spur.style.setProperty('--weit', ((100 * BAND.h) / 96).toFixed(1) + '%');
    c.append(spur, el('div', { class: 'tf-ei-erh-l tnum' }, ...['jetzt', '+24 h', '+48 h', '+72 h'].map((t, i) => el('span', { style: 'left:' + (i * 25) + '%', text: t }))),
      el('p', { class: 'tf-ei-text', text: BAND.x + (tag.length > 1 ? ' Gezählt ist der ganze Tag: ' + Math.round(tagTss) + ' Punkte aus ' + tag.length + ' Einheiten.' : '') }));
    const P = window.tfPlan, m = P && P.tagStatus ? sicher(() => P.tagStatus(plus(B.date, 1))) : null, morgen = m && m.imPlan ? m.einheiten.filter((e) => !e.rennen) : null;
    if (morgen) {
      const hart = morgen.some((e) => HART.includes(e.art));
      c.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-' + (hart && tagTss >= 150 ? 'yellow' : 'blue') + ')' }), el('b', { text: 'Morgen im Plan: ' }), el('span', { text: morgen.length ? morgen.map((e) => e.titel + ' · ' + e.min + ' min').join(', ') + (hart && tagTss >= 150 ? ' – morgen früh prüft die Auto-Anpassung deinen Tune und kürzt, wenn nötig.' : '') : 'Ruhetag – genau richtig nach dieser Einheit.' })));
    }
    if (a.schlafbedarf_min) c.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-indigo)' }), el('b', { text: 'Heute Nacht: ' }), el('span', { text: 'mindestens ' + hm(a.schlafbedarf_min / 60) + ' h Schlaf – im Schlaf passiert die Anpassung.' })));
    const akt = el('div', { class: 'tf-ei-akt' });
    const rg = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-feder'), ' Körper-Check');
    rg.addEventListener('click', () => T.geh('training/regeneration'));
    akt.appendChild(rg);
    if (zahl(E.G && E.G.schweiss_ml) && B.min >= 60) { const sw = el('button', { type: 'button', class: 'tf-btn' }, svgIco('i-drop'), ' Schweißrate'); sw.addEventListener('click', () => T.geh('rennen/schweiss')); akt.appendChild(sw); }
    c.append(akt, quelle('Allen & Coggan 2010'));
    return c;
  }

  /* ---------- 8. Verlauf im Detail ---------- */
  function verlauf(E, S) {
    if (!E.C || E.eigen) return null;
    const c = kart({ cls: 'tf-ei-verl', farbe: 'gray', icon: 'i-wave', titel: 'Verlauf im Detail', sub: 'Antippen und wischen für die Werte' });
    const cA = el('div', { class: 'tf-chart', style: 'min-height:160px' }), cB = el('div', { class: 'tf-chart', style: 'min-height:130px' }), cap = el('p', { class: 'tf-caption' });
    c.append(cA, cB, cap);
    if (S === undefined) { emptyNote(cA, 'Verlauf wird geladen …'); return c; }
    if (S === false) { emptyNote(cA, 'Verlauf gerade nicht erreichbar – bist du offline? Später noch einmal öffnen.'); return c; }
    const nach = NACH.get(E.id); // Version 62: der feine Verlauf wird geholt
    if (!S) { emptyNote(cA, nach === 'laeuft' ? 'Dreiklang holt den Verlauf dieser Einheit von Garmin – das dauert ein paar Sekunden.' : nach === 'fehler' ? 'Der Verlauf ist gerade nicht erreichbar – später noch einmal öffnen.' : 'Für diese Einheit ist kein Verlauf gespeichert.'); cB.remove(); return c; }
    requestAnimationFrame(() => sicher(() => verlaufZeichnen(E, S, cA, cB, cap)));
    if (nach === 'laeuft') c.appendChild(el('p', { class: 'tf-note', text: 'Dreiklang holt gerade den feinen Verlauf von Garmin – gleich stehen hier Kilometer, Abschnitte und Erkenntnisse.' }));
    return c;
  }
  function verlaufZeichnen(E, S, cA, cB, cap) {
    const a = athlet(), rad = E.B.sport === 'bike';
    const rows = S.m.map((m, i) => ({ m, p: S.p ? S.p[i] : null, hr: S.hr ? S.hr[i] : null, pace: S.v && S.v[i] > 1.5 ? 1000 / S.v[i] : null }));
    const Tm = rows[rows.length - 1].m, step = Tm > 200 ? 60 : Tm > 100 ? 30 : Tm > 45 ? 15 : 10;
    const xo = { xlin: true, x: [0, Math.max(1, Tm)], xtv: d3.range(0, Tm + 0.01, step), xfmt: (v) => (v >= 60 ? hm(v / 60) + ' h' : Math.round(v) + ' min') };
    const kopf = (q) => 'nach ' + (q.m >= 60 ? hm(q.m / 60) + ' h' : Math.round(q.m) + ' min');
    const hasP = rad && rows.some((q) => q.p > 0) && a.ftp_ref_w, hasV = !rad && rows.some((q) => q.pace) && a.vt1_pace_s_km && a.vt2_pace_s_km;
    const werte = (q) => [hasP ? { label: 'Leistung', value: q.p == null ? '–' : q.p + ' W', color: col('orange') } : hasV ? { label: 'Tempo', value: q.pace ? mmss(q.pace) + ' /km' : '–', color: col('mint') } : null, { label: 'Puls', value: q.hr ? q.hr + ' bpm' : '–', color: col('red') }].filter(Boolean);
    if (hasP) {
      const ftp = a.ftp_ref_w, ps = rows.map((q) => q.p).filter((x) => x != null).sort(d3.ascending);
      const P = plot(cA, Object.assign({ h: 160, y: [0, Math.max(ftp * 1.08, d3.quantile(ps, 0.995) || 0) * 1.05], ny: 4, yfmt: (t) => t + ' W', label: 'Leistung im Verlauf' }, xo));
      refLine(P, 0.76 * ftp, col('blue')); refLine(P, ftp, col('red'));
      line(P, rows, (q) => q.m, (q) => q.p, col('orange'), 1.8);
      hoverTime(cA, P, rows, (q) => q.m, kopf, werte, [{ y: (q) => q.p, color: col('orange') }]);
    } else if (hasV) {
      const pv = rows.map((q) => q.pace).filter(Boolean).sort(d3.ascending);
      const lo = Math.floor((Math.min(d3.quantile(pv, 0.02), a.vt2_pace_s_km) - 10) / 5) * 5, hi = Math.ceil((Math.max(d3.quantile(pv, 0.98), a.vt1_pace_s_km) + 15) / 5) * 5;
      const pst = hi - lo > 120 ? 60 : 30, ptk = d3.range(Math.ceil(lo / pst) * pst, hi + 0.1, pst);
      const P = plot(cA, Object.assign({ h: 160, y: [lo, hi], yinvert: true, yticks: ptk, yfmt: mmss, label: 'Tempo im Verlauf' }, xo));
      refLine(P, a.vt1_pace_s_km, col('blue')); refLine(P, a.vt2_pace_s_km, col('red'));
      const R2 = rows.map((q) => Object.assign({}, q, { pk: q.pace == null ? null : Math.max(lo, Math.min(hi, q.pace)) }));
      line(P, R2, (q) => q.m, (q) => q.pk, col('mint'), 1.9);
      hoverTime(cA, P, R2, (q) => q.m, kopf, werte, [{ y: (q) => q.pk, color: col('mint') }]);
    } else emptyNote(cA, rad ? 'Keine Leistungsdaten – die Einordnung kommt aus dem Puls.' : 'Keine Tempodaten.');
    const hs = rows.map((q) => q.hr).filter((x) => x);
    if (hs.length && a.vt1_hf && a.vt2_hf) {
      const lo = Math.floor((Math.min(...hs, a.vt1_hf) - 8) / 5) * 5, hi = Math.ceil((Math.max(...hs, a.vt2_hf) + 6) / 5) * 5;
      const P = plot(cB, Object.assign({ h: 130, y: [lo, hi], ny: 3, label: 'Puls im Verlauf' }, xo));
      refLine(P, a.vt1_hf, col('blue')); refLine(P, a.vt2_hf, col('red'));
      line(P, rows, (q) => q.m, (q) => q.hr, col('red'), 1.8);
      hoverTime(cB, P, rows, (q) => q.m, kopf, werte, [{ y: (q) => q.hr, color: col('red') }]);
    } else emptyNote(cB, 'Keine Pulsdaten.');
    cap.textContent = (hasP ? 'Oben Leistung – gestrichelt blau 76 % FTP (Grenze locker), rot FTP ' + a.ftp_ref_w + ' W. ' : hasV ? 'Oben Tempo, oben ist schneller – blau VT1 ' + mmss(a.vt1_pace_s_km) + ', rot VT2 ' + mmss(a.vt2_pace_s_km) + ' /km. ' : '') + (a.vt1_hf ? 'Unten Puls – blau VT1 ' + a.vt1_hf + ', rot VT2 ' + a.vt2_hf + ' bpm.' : '');
  }

  /* ---------- Version 26: Im Vergleich zu früher – ähnliche Einheiten davor ---------- */
  function aehnliche(E, n) { // gleiche Sportart, ähnliche Dauer, möglichst gleicher Hauptreiz, aus den 26 Wochen davor
    const B = E.B, R0 = reizVon(E).name, von = plus(B.date, -182), t0 = zeitpunkt(B), GS = new Set(gleiche(E).map((g) => String(g.id))); // Version 65: dieselbe Strecke zählt als besonders ähnlich
    return alle().filter((b) => b.sport === B.sport && b.date >= von && String(b.id) !== E.id && String(b.id).indexOf('eigen:') !== 0 && zeitpunkt(b) < t0)
      .map((b) => {
        const r = (+b.min || 0) / Math.max(1, +B.min || 0); if (r < 0.7 || r > 1.43) return null;
        const F = leicht(b), tage = (toDay(B.date) - toDay(b.date)) / DAY;
        return { F, s: Math.abs(Math.log(r)) * 2 + (reizVon(F).name === R0 ? 0 : 1) + tage / 365 - (GS.has(String(b.id)) ? 1.2 : 0) };
      }).filter(Boolean).sort((x, y) => x.s - y.s).slice(0, n || 3).map((k) => k.F);
  }
  const puls = (F) => zahl(F.G && F.G.avg_hr);
  function vglSpalten(s) { // je Sportart die Werte, die sich ehrlich vergleichen lassen
    const P = ['Puls', puls, (v) => String(Math.round(v))];
    if (s === 'run') return [['Dauer', (F) => F.min, dauer], ['Tempo', (F) => tempoLauf(F.G), mmss], P, ['m/Schlag', (F) => effizienz(F.G, 'run'), (v) => nf(v, 2)]];
    if (s === 'bike') return [['Dauer', (F) => F.min, dauer], ['NP', (F) => zahl(F.G && F.G.np_w), (v) => v + ' W'], P, ['W/Schlag', (F) => effizienz(F.G, 'bike'), (v) => nf(v, 2)]];
    if (s === 'swim') return [['Strecke', (F) => zahl(F.B.km), (v) => nf(Math.round(v * 1000)) + ' m'], ['Tempo', (F) => tempoSchwimm(F.G), mmss], ['SWOLF', (F) => zahl(F.G && F.G.swolf), (v) => String(v)], P];
    return [['Dauer', (F) => F.min, dauer], P, ['TSS', (F) => zahl(F.B.tss), (v) => String(Math.round(v))]];
  }
  // Leiste: jede Einheit ein Punkt, rechts ist besser – deine pink
  function leiste(werte, du, besser, enden, label) {
    const W = 320, H = 64, ml = 14, mr = 14, y = 30, V = werte.map((w) => w.v).concat([du]);
    let lo = Math.min(...V), hi = Math.max(...V); const pad = (hi - lo || Math.abs(hi) * 0.04 || 1) * 0.3; lo -= pad; hi += pad;
    const xs = (v) => { const f = (v - lo) / (hi - lo); return ml + (W - ml - mr) * (besser > 0 ? f : 1 - f); };
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-ei-leiste', role: 'img', 'aria-label': label });
    svg('line', { x1: ml, x2: W - mr, y1: y, y2: y, class: 'tf-ei-leiste-achse' }, s);
    werte.forEach((w) => { const c = svg('circle', { cx: xs(w.v).toFixed(1), cy: y, r: 5, class: 'tf-ei-leiste-p' }, s); const t = document.createElementNS(NS, 'title'); t.textContent = w.titel; c.appendChild(t); });
    const x = xs(du);
    svg('circle', { cx: x.toFixed(1), cy: y, r: 9, class: 'tf-ei-leiste-hof' }, s);
    svg('circle', { cx: x.toFixed(1), cy: y, r: 6, class: 'tf-ei-leiste-du' }, s);
    const t = svg('text', { x: Math.max(ml, Math.min(W - mr, x)).toFixed(1), y: 12, 'text-anchor': x < 50 ? 'start' : x > W - 50 ? 'end' : 'middle', class: 'tf-ei-schwarm-t' }, s); t.textContent = 'diese';
    [[ml, 'start', enden[0]], [W - mr, 'end', enden[1]]].forEach(([xx, a, txt]) => { const e = svg('text', { x: xx, y: H - 4, 'text-anchor': a, class: 'tf-tick' }, s); e.textContent = txt; });
    return s;
  }
  function vergleichTeil(E, ziel) {
    const L = aehnliche(E, 3); if (!L.length) return null;
    const s = E.B.sport, SP = vglSpalten(s), F0 = Object.assign({}, E, { min: E.min }), GS = new Set(gleiche(E).map((g) => String(g.id)));
    const c = kart({ cls: 'tf-ei-vgl', farbe: 'blue', icon: 'i-tausch', titel: 'Im Vergleich zu früher', sub: 'Ähnliche ' + E.sp.mehrz + ' der 26 Wochen davor' }); c.id = 'ei-vergleich';
    // Kernaussage: Effizienz (Laufen, Rad) bzw. Tempo (Schwimmen) gegen den Median der ähnlichen
    const KEY = { run: [(F) => effizienz(F.G, 'run'), 'Meter pro Herzschlag'], bike: [(F) => effizienz(F.G, 'bike'), 'Watt pro Herzschlag'], swim: [(F) => tempoSchwimm(F.G), 'Tempo'] }[s];
    if (KEY) {
      const v0 = KEY[0](F0), V = L.map((F) => ({ F, v: KEY[0](F) })).filter((x) => x.v != null), ref = V.length ? V.map((x) => x.v).sort((a, b) => a - b)[V.length >> 1] : null;
      if (v0 != null && ref != null) {
        const d = s === 'swim' ? ref - v0 : (v0 / ref - 1) * 100, schwelle = 1.5, M = E.sp.mehrd;
        const K = s === 'swim'
          ? (d >= schwelle ? ['green', 'Schneller als in ähnlichen ' + M, nf(d, 0) + ' s pro 100 m schneller als ihr Schnitt'] : d <= -schwelle ? ['orange', 'Langsamer als in ähnlichen ' + M, nf(-d, 0) + ' s pro 100 m langsamer als ihr Schnitt'] : ['gray', 'Gleiches Tempo wie in ähnlichen ' + M, 'Weniger als 2 s pro 100 m Unterschied'])
          : (d >= schwelle ? ['green', 'Effizienter als in ähnlichen ' + M, sg(d, 0) + ' % ' + KEY[1] + ' – mehr ' + (s === 'run' ? 'Tempo' : 'Leistung') + ' für denselben Puls'] : d <= -schwelle ? ['orange', 'Weniger effizient als in ähnlichen ' + M, sg(d, 0) + ' % ' + KEY[1] + ' – Hitze, Müdigkeit, Wind oder Gelände drücken diesen Wert'] : ['gray', 'So effizient wie in ähnlichen ' + M, 'Weniger als 2 % Unterschied bei ' + KEY[1]]);
        c.appendChild(el('p', { class: 'tf-ei-reiz' }, el('i', { style: 'background:var(--tf-' + K[0] + ')' }), el('span', null, el('b', { text: K[1] + ' ' }), K[2])));
        if (V.length) c.appendChild(leiste(V.map((x) => ({ v: x.v, titel: tagText(x.F.B.date) })), v0, s === 'swim' ? -1 : 1, s === 'swim' ? ['langsamer', 'schneller'] : ['weniger effizient', 'effizienter'], 'Diese Einheit gegen ' + V.length + ' ähnliche – rechts ist besser'));
      }
    }
    // Tabelle: diese Einheit und die ähnlichen
    const tab = el('div', { class: 'tf-ei-vgl-t', role: 'table', 'aria-label': 'Vergleich mit ähnlichen Einheiten', style: '--n:' + SP.length });
    tab.appendChild(el('div', { class: 'tf-ei-vgl-k', role: 'row' }, el('span', { role: 'columnheader', text: 'Tag' }), ...SP.map(([n]) => el('span', { role: 'columnheader', text: n.replace('/', '/\u200b') }))));
    const zeile = (F, du) => {
      const z = el(du ? 'div' : 'button', Object.assign({ class: 'tf-ei-vgl-r' + (du ? ' du' : ''), role: 'row' }, du ? {} : { type: 'button', 'aria-label': 'Analyse vom ' + tagText(F.B.date) + ' öffnen' }),
        el('span', { class: 'tf-ei-vgl-d', role: 'cell' }, !du && GS.has(F.id) ? el('span', { class: 'tf-ei-vgl-gs', role: 'img', 'aria-label': 'dieselbe Strecke' }, svgIco('i-pin')) : el('i'), du ? 'diese' : kurzTag(F.B.date)), ...SP.map(([, f, fmt]) => { const v = f(F); return el('span', { class: 'num', role: 'cell', text: v == null ? '–' : fmt(v) }); }));
      if (!du) z.addEventListener('click', () => T.geh(ziel + F.id));
      return z;
    };
    tab.append(zeile(F0, true), ...L.slice().sort((x, y) => (x.B.date < y.B.date ? 1 : -1)).map((F) => zeile(F, false)));
    c.appendChild(tab);
    c.appendChild(el('p', { class: 'tf-note', text: 'Ähnlich heißt: gleiche Sportart, Dauer innerhalb von etwa einem Drittel, möglichst derselbe Hauptreiz.' + (L.some((F) => GS.has(F.id)) ? ' Mit Nadel: dieselbe Strecke – der fairste Vergleich.' : '') + ' Antippen öffnet die alte Einheit.' }));
    if (s === 'run' || s === 'bike') { const w = wissen('effizienz', 'Aerobe Effizienz im Wissen'); if (w) c.appendChild(w); }
    return c;
  }
  const kurzTag = (d) => WT[toDay(d).getUTCDay()] + ' ' + +d.slice(8, 10) + '.' + +d.slice(5, 7) + '.';

  /* ---------- Version 26: Was danach kam – der Morgen danach ---------- */
  function hantel(R) { // je Wert: dein Normalbereich als Band, Morgen davor grau, Morgen danach pink
    const W = 320, zh = 44, H = R.length * zh + 4, ml = 76, mr = 18;
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-ei-hantel', role: 'img', 'aria-label': R.map((r) => r.name + ': ' + (r.vor != null ? 'Morgen davor ' + Math.round(r.vor) + ', ' : '') + 'Morgen danach ' + Math.round(r.nach) + ' ' + r.u + ', dein Normalbereich ' + Math.round(r.lo) + ' bis ' + Math.round(r.hi)).join('; ') });
    R.forEach((r, i) => {
      const V = [r.lo, r.hi, r.nach].concat(r.vor != null ? [r.vor] : []), lo = Math.min(...V), hi = Math.max(...V), pad = (hi - lo) * 0.2 || 2;
      const xs = (v) => ml + ((W - ml - mr) * (v - (lo - pad))) / (hi - lo + 2 * pad), y = 4 + i * zh + zh / 2;
      const n = svg('text', { x: 0, y: y + 4, class: 'tf-ei-hantel-n' }, s); n.textContent = r.name;
      svg('line', { x1: ml, x2: W - mr, y1: y, y2: y, class: 'tf-ei-hantel-spur' }, s);
      svg('rect', { x: xs(r.lo).toFixed(1), y: y - 7, width: Math.max(4, xs(r.hi) - xs(r.lo)).toFixed(1), height: 14, rx: 7, class: 'tf-ei-hantel-band' }, s);
      if (r.vor != null) {
        svg('line', { x1: xs(r.vor).toFixed(1), x2: xs(r.nach).toFixed(1), y1: y, y2: y, class: 'tf-ei-hantel-l' }, s);
        svg('circle', { cx: xs(r.vor).toFixed(1), cy: y, r: 5, class: 'tf-ei-hantel-vor' }, s);
        const tv = svg('text', { x: xs(r.vor).toFixed(1), y: y + 20, 'text-anchor': 'middle', class: 'tf-tick' }, s); tv.textContent = String(Math.round(r.vor));
      }
      svg('circle', { cx: xs(r.nach).toFixed(1), cy: y, r: 6, class: 'tf-ei-hantel-nach' }, s);
      const tn = svg('text', { x: xs(r.nach).toFixed(1), y: y - 11, 'text-anchor': 'middle', class: 'tf-ei-hantel-w' }, s); tn.textContent = Math.round(r.nach) + ' ' + r.u;
    });
    return el('div', { class: 'tf-ei-hantel-box' }, s, el('div', { class: 'tf-ei-hantel-leg' }, el('span', null, el('i', { class: 'vor' }), 'Morgen davor'), el('span', null, el('i', { class: 'nach' }), 'Morgen danach'), el('span', null, el('i', { class: 'band' }), 'dein Normalbereich')));
  }
  // Version 49: der Morgen nach einem Tag – eine Einstufung für die Analyse der Einheit und für die Tagesauswertung im Trainingsplan
  function morgenDanach(datum) { // → null, solange die Nacht danach fehlt · sonst { stufe 0–2, farbe, t, x, m1, m0, tag, tagTss, hrvTief, rhrHoch, rhrSehr, rd, tune }
    const ER = rowsOf('erholung') || [], m1 = ER.find((r) => r.date === plus(datum, 1));
    if (!m1 || (m1.hrv == null && m1.rhr == null)) return null;
    const m0 = ER.find((r) => r.date === datum), tag = alle().filter((b) => b.date === datum), tagTss = tag.reduce((x, b) => x + (+b.tss || 0), 0);
    const hrvTief = m1.hrv != null && m1.hrv_lo != null && m1.hrv < m1.hrv_lo, hrvSehr = hrvTief && m1.hrv_delta_pct != null && m1.hrv_delta_pct <= -15;
    const rd = m1.rhr_delta, rhrHoch = rd != null && rd >= 3, rhrSehr = rd != null && rd >= 5, tune = m1.score;
    const stufe = hrvSehr || rhrSehr || (tune != null && tune < 34) ? 2 : hrvTief || rhrHoch || (tune != null && tune < 50) ? 1 : 0;
    const zeichen = [hrvTief ? 'HRV unter deinem Normalbereich' : null, rhrHoch ? 'Ruhepuls ' + sg(rd) + ' über deiner Basis' : null, tune != null && tune < 50 ? 'Tune ' + tune : null].filter(Boolean).join(', ');
    const hrvLage = m1.hrv == null || m1.hrv_lo == null ? null : m1.hrv > m1.hrv_hi ? 'HRV über deinem Normalbereich' : m1.hrv >= m1.hrv_lo ? 'HRV in deinem Normalbereich' : 'HRV darunter';
    const rhrLage = rd == null ? null : rd <= 0 ? 'Ruhepuls auf Basis' : rd < 3 ? 'Ruhepuls kaum erhöht' : 'Ruhepuls erhöht';
    const U = [
      { farbe: 'green', t: 'Gut verkraftet', x: 'Am Morgen danach nichts Auffälliges: ' + [hrvLage, rhrLage].filter(Boolean).join(', ') + ' – dein Körper hat die Belastung gut weggesteckt.' },
      { farbe: 'yellow', t: 'Spürbar', x: 'Am Morgen danach war die Belastung noch zu sehen: ' + zeichen + '. Nach harten Tagen normal – ein lockerer Tag danach hilft beim Verarbeiten.' },
      { farbe: 'red', t: 'Deutliche Spuren', x: 'Am Morgen danach deutlich zu sehen: ' + zeichen + '. Kommt das öfter vor, braucht es mehr Erholung zwischen den harten Tagen.' },
    ][stufe];
    return Object.assign({ stufe, m1, m0, tag, tagTss, hrvTief, rhrHoch, rhrSehr, rd, tune }, U);
  }
  function danach(E, ziel) {
    const B = E.B, U = morgenDanach(B.date);
    if (!U) return null; // der Morgen danach ist noch nicht da – dann „Erholung ab jetzt“
    const { m1, m0, tag, tagTss, hrvTief, rhrHoch, rhrSehr, rd, tune } = U;
    const c = kart({ cls: 'tf-ei-dan', farbe: 'teal', icon: 'i-moon', titel: 'Was danach kam', sub: U.t + ' · Morgen danach, ' + tagText(m1.date) }); c.id = 'ei-danach';
    c.appendChild(el('p', { class: 'tf-ei-reiz' }, el('i', { style: 'background:var(--tf-' + U.farbe + ')' }), el('span', { text: U.x + (tag.length > 1 ? ' Gezählt ist die Nacht nach dem ganzen Tag: ' + tag.length + ' Einheiten, ' + Math.round(tagTss) + ' Punkte.' : '') })));
    const R = [];
    if (m1.hrv != null && m1.hrv_lo != null && m1.hrv_hi != null) R.push({ name: 'HRV', lo: m1.hrv_lo, hi: m1.hrv_hi, vor: m0 ? m0.hrv : null, nach: m1.hrv, u: 'ms' });
    if (m1.rhr != null && m1.rhr_lo != null && m1.rhr_hi != null) R.push({ name: 'Ruhepuls', lo: m1.rhr_lo, hi: m1.rhr_hi, vor: m0 ? m0.rhr : null, nach: m1.rhr, u: 'bpm' });
    if (R.length) c.appendChild(hantel(R));
    const AMP = { gruen: 'green', gelb: 'yellow', rot: 'red' };
    const kvb = el('div', { class: 'tf-kv tf-ei-kv' });
    kv(kvb, [
      ['Tune am Morgen', tune != null ? String(tune) : '–', tune != null ? '%' : '', tune != null ? { c: AMP[m1.ampel] || 'gray', label: m0 && m0.score != null ? 'davor ' + m0.score + ' %' : m1.label } : null],
      ['HRV', m1.hrv != null ? String(Math.round(m1.hrv)) : '–', m1.hrv != null ? 'ms' : '', m1.hrv_delta_pct != null ? { c: hrvTief ? 'yellow' : 'green', label: sg(m1.hrv_delta_pct) + ' % zur Basis' } : null],
      ['Ruhepuls', m1.rhr != null ? String(Math.round(m1.rhr)) : '–', m1.rhr != null ? 'bpm' : '', rd != null ? { c: rhrSehr ? 'red' : rhrHoch ? 'yellow' : 'green', label: sg(rd) + ' zur Basis' } : null],
      ['Schlaf', m1.schlaf_hm || '–', m1.schlaf_hm ? 'h' : '', m1.leistung_pct != null ? { c: m1.leistung_pct >= 90 ? 'green' : m1.leistung_pct >= 75 ? 'yellow' : 'red', label: m1.leistung_pct + ' % des Bedarfs' } : null],
    ]);
    c.appendChild(kvb);
    // die nächste Einheit – und wie viel Pause dazwischen lag
    const t0 = zeitpunkt(B), N = alle().filter((b) => String(b.id) !== E.id && zeitpunkt(b) > t0).sort((x, y) => zeitpunkt(x).localeCompare(zeitpunkt(y)))[0];
    if (N) {
      const sp = SPORT[N.sport] || SPORT.other, tage = Math.round((toDay(N.date) - toDay(B.date)) / DAY), chev = svgIco('i-chev'); chev.classList.add('tf-chev');
      const wann = tage === 0 ? 'Am selben Tag' : tage === 1 ? 'Am nächsten Tag' : 'Nach ' + (tage - 1) + (tage - 1 === 1 ? ' Ruhetag' : ' Ruhetagen');
      const b = el('button', { type: 'button', class: 'tf-ei-naechste', style: '--c:var(--tf-' + sp.farbe + ')' }, el('span', { class: 'tf-ht-i' }, svgIco(sp.icon)),
        el('span', { class: 'tf-ei-naechste-t' }, el('small', { text: 'Danach · ' + wann }), el('b', { text: sp.name + ' · ' + dauer(minuten(N)) + ' · ' + Math.round(N.tss || 0) + ' TSS' }), el('small', { class: 'tnum', text: tagText(N.date) })), chev);
      b.addEventListener('click', () => T.geh(ziel + N.id));
      c.appendChild(b);
    }
    c.appendChild(el('p', { class: 'tf-note', text: 'Ein Morgen ist ein Hinweis, kein Urteil – Schlaf, Stress, Alkohol und Infekte wirken mit. Aussagekräftig wird es, wenn sich ein Muster wiederholt.' }));
    c.appendChild(quelle('Plews et al., Sports Med 2013 · Buchheit, Front Physiol 2014'));
    const w = wissen('reaktion_morgen', 'Reaktion am Morgen danach im Wissen'); if (w) c.appendChild(w);
    return c;
  }

  /* ---------- Version 26: Blättern ---------- */
  function blaettern(E, ziel) {
    const L = alle().filter((b) => b.sport === E.B.sport).sort((x, y) => zeitpunkt(x).localeCompare(zeitpunkt(y)));
    const i = L.findIndex((b) => String(b.id) === E.id), vor = i > 0 ? L[i - 1] : null, nach = i >= 0 && i < L.length - 1 ? L[i + 1] : null;
    const knopf = (b, wo) => {
      const chev = svgIco('i-chev'); chev.classList.add('tf-chev');
      const k = el('button', { type: 'button', class: 'tf-ei-bl-k ' + wo, 'aria-label': (wo === 'vor' ? E.sp.vor : E.sp.nach) + ': ' + tagText(b.date) }, chev,
        el('span', null, el('small', { text: wo === 'vor' ? E.sp.vor : E.sp.nach }), el('b', { text: kurzTag(b.date) }), el('small', { class: 'tnum', text: dauer(minuten(b)) + (b.km ? ' · ' + (b.sport === 'swim' ? nf(Math.round(b.km * 1000)) + ' m' : nf(b.km, 1) + ' km') : '') })));
      k.addEventListener('click', () => T.geh(ziel + b.id, { ersetzen: true })); // Zurück führt zur Liste, nicht durch jede Einheit
      return k;
    };
    const alleK = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-ei-bl-alle' }, svgIco('i-list'), ' Alle ' + E.sp.mehrz + ' im Trainingsbuch');
    alleK.addEventListener('click', () => (window.tfBuch && tfBuch.zeige ? tfBuch.zeige({ sport: E.B.sport }) : T.geh('training/buch')));
    return el('nav', { class: 'tf-ei-blaettern', 'aria-label': 'Weitere ' + E.sp.mehrz }, el('div', { class: 'tf-ei-bl-zeile' }, vor ? knopf(vor, 'vor') : el('span'), nach ? knopf(nach, 'nach') : el('span')), alleK);
  }

  /* ---------- Version 61: von Hand richtigstellen – Zeit im Gym und Anstrengung (Kraft), Laufband (Laufen) ----------
     Bei Kraft zählt die Uhr in „Bewegung“ nur die Sätze. Für die Belastung zählt die ganze Zeit im Gym mit den Pausen –
     gemessen, aus dem Gym der App oder hier eingetragen. Auf dem Laufband schätzt die Uhr das Tempo am Handgelenk; mit der
     Distanz vom Display stimmen Tempo und Kilometer. Gespeichert als Korrektur der Einheit (dash.app.korrektur) – sie gilt
     sofort in Belastung, Woche, Form, Kilometern und Tempo-Vergleichen. */
  const RPE_TXT = { 1: 'sehr leicht', 2: 'leicht', 3: 'moderat', 4: 'etwas hart', 5: 'hart', 6: 'hart', 7: 'sehr hart', 8: 'sehr hart', 9: 'fast maximal', 10: 'maximal' };
  const korrVon = (id) => { const k = A().state.rechner && A().state.rechner.korrektur; return (k && typeof k === 'object' && k[String(id)]) || null; };
  const zahlAus = (inp) => { const v = parseFloat(String(inp.value || '').replace(',', '.').trim()); return isFinite(v) ? v : null; };
  const kmh = (v) => nf(v, 1); // Stufe auf dem Laufband: km/h mit einer Nachkommastelle
  const tssNeu = (id) => { const b = (rowsOf('belastung') || []).find((x) => String(x.id) === String(id)); return b ? Math.round(+b.tss || 0) : null; };
  async function korrSpeichern(id, x, msg, knopf, ok) {
    if (knopf) knopf.disabled = true; setMsg(msg, 'Speichert …');
    try { await A().korrektur(id, x); const t = tssNeu(id); if (A().toast) A().toast(ok + (t != null ? ' – ' + t + ' TSS' : '')); setMsg(msg, ''); }
    catch (e) { setMsg(msg, 'Nicht gespeichert: ' + ((e && e.message) || 'unbekannter Fehler') + ' – auf diesem Gerät gilt es trotzdem.', true); }
    if (knopf) knopf.disabled = false;
  }
  function korrekturTeil(E) {
    const B = E.B, eigenPlan = E.eigen && String(E.id).indexOf('eigen:gym:') !== 0; // eigene Einheiten aus dem Plan: dort ändern
    if (B.sport === 'kraft' && !eigenPlan) return gymKarte(E);
    if (B.sport === 'run' && E.G && !E.eigen) return bandKarte(E);
    return null;
  }
  function gymKarte(E) {
    const B = E.B, K = korrVon(E.id) || {};
    const Q = { eingetragen: 'von dir eingetragen', gym: 'aus deinem Gym-Protokoll', uhr: 'laut Uhr' }[B.gym_quelle] || 'laut Uhr';
    const c = kart({ cls: 'tf-ei-korr', farbe: 'purple', icon: 'i-dumbbell', titel: 'Zeit im Gym', sub: 'Für die Belastung zählt die ganze Zeit – mit den Pausen', id: 'ei-gym' });
    c.appendChild(el('div', { class: 'tf-ei-zahlen tf-ei-korr-z', id: 'ei-gym-ist' },
      el('div', null, el('b', { class: 'num' }, dauer(B.min).replace(/ (h|min)$/, ''), el('span', { class: 'tf-u', text: B.min >= 60 ? 'h' : 'min' })), el('small', { text: 'im Gym' })),
      el('div', null, el('b', { class: 'num' }, B.rpe ? String(B.rpe) : '–', el('span', { class: 'tf-u', text: '/10' })), el('small', { text: 'Anstrengung' })),
      el('div', null, el('b', { class: 'num' }, String(Math.round(+B.tss || 0)), el('span', { class: 'tf-u', text: 'TSS' })), el('small', { text: 'Belastung' }))));
    c.appendChild(el('p', { class: 'tf-ei-korr-q' }, 'Zeit ' + Q + (B.aktiv_min ? ' · davon ' + B.aktiv_min + ' min in Sätzen (Uhr)' : '') + ' · Anstrengung ' + (B.rpe ? (B.rpe_quelle === 'eingetragen' ? 'von dir' : 'aus dem Gym') : 'ohne Angabe – zählt als 6')));
    const f = el('form', { class: 'tf-ei-korr-f', id: 'ei-gym-form', novalidate: true });
    const min = el('input', { class: 'tf-input num', id: 'ei-gym-min', type: 'number', inputmode: 'numeric', min: '5', max: '300', step: '5', 'aria-label': 'Minuten im Gym' });
    min.value = String(K.gym || B.min || '');
    let wahl = +K.rpe || +B.rpe || null;
    const rpeT = el('small', { class: 'tf-rm-rpe-t', id: 'ei-gym-rpe-t', text: wahl ? wahl + ' – ' + RPE_TXT[wahl] : 'Tippe eine Zahl an' });
    const rpe = el('div', { class: 'tf-chipset tf-ei-rpe', role: 'group', 'aria-label': 'Anstrengung von 1 bis 10' });
    for (let i = 1; i <= 10; i++) {
      const b = el('button', { type: 'button', class: 'num', 'aria-pressed': String(wahl === i), 'aria-label': i + ' – ' + RPE_TXT[i], 'data-rpe': String(i) }, String(i));
      b.addEventListener('click', () => { wahl = i; [...rpe.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); rpeT.textContent = i + ' – ' + RPE_TXT[i]; });
      rpe.appendChild(b);
    }
    const msg = el('p', { class: 'tf-form-msg', role: 'status', id: 'ei-gym-msg' });
    const los = el('button', { type: 'submit', class: 'tf-btn tf-btn-primary', id: 'ei-gym-speichern' }, 'Speichern');
    const weg = Object.keys(K).length ? el('button', { type: 'button', class: 'tf-gym-link', id: 'ei-gym-weg' }, 'Wieder wie gemessen') : null;
    f.append(el('label', { class: 'tf-lf' }, el('span', { text: 'Minuten im Gym' }), min),
      el('div', { class: 'tf-field' }, el('span', { text: 'Wie anstrengend war es insgesamt?' }), rpe, rpeT), el('div', { class: 'tf-form-actions' }, los, weg), msg);
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const m = zahlAus(min); if (m == null || m < 5 || m > 300) { setMsg(msg, 'Bitte 5 bis 300 Minuten eintragen.', true); return; }
      korrSpeichern(E.id, Object.assign({ d: B.date, gym: Math.round(m) }, wahl ? { rpe: wahl } : {}), msg, los, 'Gespeichert');
    });
    if (weg) weg.addEventListener('click', () => korrSpeichern(E.id, null, msg, weg, 'Wieder wie gemessen'));
    c.append(f, el('p', { class: 'tf-ei-korr-hilfe', text: 'Belastung = Stunden im Gym × Anstrengung × 7,5 – das ist die Session-RPE-Methode für Krafttraining (Foster et al., J Strength Cond Res 2001; Day et al., J Strength Cond Res 2004), umgerechnet auf TSS. Zeigt der Puls mehr, zählt der Puls.' }));
    return c;
  }
  function bandKarte(E) {
    const B = E.B, G = E.G || {}, K = korrVon(E.id) || {}, an = !!G.laufband, typ = /^(treadmill_running|indoor_running)$/.test(G.type || '');
    const sec = +G.moving_s || +G.dur_s || 0, uhrKm = (+G.uhr_dist_m || +G.dist_m || 0) / 1000;
    const c = kart({ cls: 'tf-ei-korr', farbe: 'mint', icon: 'i-run', titel: 'Laufband', id: 'ei-band',
      sub: !an ? 'Drinnen gelaufen? Dann stimmen Tempo und Distanz der Uhr oft nicht' : G.band_km ? 'Distanz vom Display – Tempo und Kilometer stimmen' : 'Tempo und Distanz der Uhr nur geschätzt' });
    const cb = el('input', { type: 'checkbox', id: 'ei-band-an' }); cb.checked = an;
    c.appendChild(el('label', { class: 'tf-switch tf-ei-band-sw' }, cb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Auf dem Laufband gelaufen', el('small', { text: typ ? 'So hat es die Uhr aufgezeichnet' : 'Dann zählt die Distanz vom Display' }))));
    const msg = el('p', { class: 'tf-form-msg', role: 'status', id: 'ei-band-msg' });
    cb.addEventListener('change', () => {
      if (cb.checked) korrSpeichern(E.id, Object.assign({}, K, { d: B.date, band: 1 }), msg, null, 'Als Laufband-Lauf markiert');
      else korrSpeichern(E.id, typ ? { d: B.date, band: 0 } : null, msg, null, 'Als Lauf draußen markiert');
    });
    if (!an) { const z = el('article', { class: 'tf-card tf-ei-korr tf-ei-band-aus', id: 'ei-band', 'aria-label': 'Laufband' }); z.append(c.querySelector('.tf-ei-band-sw'), msg); return z; } // draußen: nur der Schalter – eine schmale Zeile
    const f = el('form', { class: 'tf-ei-korr-f', id: 'ei-band-form', novalidate: true });
    const feld = (id, label, wert, ph) => { const i = el('input', { class: 'tf-input num', id, type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: ph || '', 'aria-label': label }); i.value = wert ? String(wert).replace('.', ',') : ''; return i; };
    const km = feld('ei-band-km', 'Distanz laut Laufband in km', K.km, uhrKm ? 'Uhr: ' + nf(uhrKm, 2) : 'z. B. 8,5');
    const sl = feld('ei-band-sl', 'Stufe locker in km/h', K.sl, 'z. B. 9,6'), sh = feld('ei-band-sh', 'Stufe Hauptteil in km/h', K.sh, 'z. B. 12');
    const los = el('button', { type: 'submit', class: 'tf-btn tf-btn-primary', id: 'ei-band-speichern' }, 'Speichern');
    const tempo = (v) => (v >= 3 ? ' = ' + mmss(3600 / v) + ' /km' : '');
    f.append(el('label', { class: 'tf-lf' }, el('span', { text: 'Distanz laut Laufband (km)' }), km),
      el('div', { class: 'tf-ei-band-st' }, el('label', { class: 'tf-lf' }, el('span', { text: 'Stufe locker' }), sl), el('label', { class: 'tf-lf' }, el('span', { text: 'Stufe Hauptteil' }), sh)),
      el('div', { class: 'tf-form-actions' }, los), msg);
    if (G.band_km && sec > 0) f.prepend(el('p', { class: 'tf-ei-korr-q', id: 'ei-band-tempo' }, 'Laut Laufband ' + nf(G.dist_m / 1000, 2) + ' km in ' + dauer(sec / 60) + ' – Ø ' + mmss(sec / (G.dist_m / 1000)) + ' /km' + (uhrKm ? ' (Uhr: ' + nf(uhrKm, 2) + ' km)' : '')));
    if (+K.sl || +K.sh) f.prepend(el('p', { class: 'tf-ei-korr-q num', id: 'ei-band-stufen' }, [+K.sl ? 'Locker auf Stufe ' + kmh(+K.sl) + tempo(+K.sl) : '', +K.sh ? 'Hauptteil auf Stufe ' + kmh(+K.sh) + tempo(+K.sh) : ''].filter(Boolean).join(' · ')));
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const k = zahlAus(km), a = zahlAus(sl), b = zahlAus(sh);
      if (k != null && (k < 0.2 || k > 80)) { setMsg(msg, 'Die Distanz bitte in Kilometern, etwa 8,5.', true); return; }
      const smax = Math.max(sec, +G.elapsed_s || 0), v = k != null && smax > 0 ? k / (smax / 3600) : 0;
      if (v > 25) { setMsg(msg, 'Das wären im Schnitt ' + nf(v, 1) + ' km/h – so schnell läuft kein Laufband. Stimmt die Distanz?', true); return; }
      if ((a != null && (a < 3 || a > 30)) || (b != null && (b < 3 || b > 30))) { setMsg(msg, 'Stufen bitte in km/h zwischen 3 und 30.', true); return; }
      const x = { d: B.date, band: 1 }; if (k != null) x.km = Math.round(k * 100) / 100; if (a != null) x.sl = Math.round(a * 10) / 10; if (b != null) x.sh = Math.round(b * 10) / 10;
      korrSpeichern(E.id, x, msg, los, 'Gespeichert');
    });
    c.append(f, el('p', { class: 'tf-ei-korr-hilfe', text: 'Ohne Distanz vom Display bleibt dieser Lauf aus den Tempo-Vergleichen draußen. Damit die Uhr auf dem Laufband genauer misst: nach dem Lauf „Kalibrieren und Speichern“ wählen und die Distanz vom Display eingeben (ab 1,5 km).' }));
    return c;
  }

  /* ---------- Version 62: der feine Verlauf – Abschnitte, Kilometer, Anstiege, eigener Bereich ----------
     Der Server legt zu jeder Rad- und Laufeinheit den Verlauf mit allen Messwerten der Uhr ab (Auswertung 4): höchstens rund
     800 Fächer, jedes mit Tempo, Puls, Watt, Schrittfrequenz, Bodenkontakt, vertikaler Bewegung und Höhe – dazu jeder
     Kilometer, der erkannte Aufbau (Intervalle, Tempoblöcke, Stufen), Anstiege und das Verhalten je Steigung. Die Karte
     „Verlauf“ zeigt das als Diagramm mit wählbarem Messwert; darunter stehen die Abschnitte als Liste. Ein Tipp wählt einen
     Abschnitt, „Eigener Bereich“ jeden beliebigen Ausschnitt – gerechnet mit derselben Funktion wie auf dem Server
     (alltag-motor.js, verlauf.bereich). Garmin liefert Messpunkte im Sekundentakt (lange Einheiten alle 2–4 Sekunden),
     keine einzelnen Schritte – das steht so unter dem Diagramm. Ältere Einheiten wertet Dreiklang beim Öffnen einmal nach. */
  const AM = () => window.tfAlltagMotor, VL = () => AM().verlauf;
  const sportV = (E) => (E.B.sport === 'bike' ? 'rad' : 'lauf');
  const hatV4 = (S) => !!(S && S.ver >= 4 && !S.bahnen && S.x && S.x.t && S.x.t.length > 5 && window.tfAlltagMotor && tfAlltagMotor.verlauf);
  const hatV7 = (S) => !!(S && S.ver >= 7); // Version 71: mit Runden und Zielen des Workouts, Dritteln, Bahnen und Bestzeiten
  const NACH = new Map(); // Einheit → 'laeuft' | 'fertig' | 'fehler' – jede höchstens einmal je Sitzung
  const kannNachholen = (E) => /^\d{1,20}$/.test(E.id) && !E.eigen && (['run', 'bike'].includes(E.B.sport) || (E.B.sport === 'swim' && E.G && E.G.type === 'lap_swimming')) && E.min >= (E.B.sport === 'swim' ? 5 : 15) && !(A().coach && A().coach.an()) && !A().beispiel() && !!A().konto().garmin && !A().state.offline;
  function nachholen(E, fertig) {
    if (NACH.has(E.id) || !kannNachholen(E)) return;
    NACH.set(E.id, 'laeuft');
    A().api('POST', '/api/refresh', { einheit: E.id })
      .then((j) => {
        NACH.set(E.id, j && j.serie ? 'fertig' : 'fehler');
        if (j && j.serie && j.serie.m) SERIE.set(E.id, j.serie);
        if (j && j.analyse) sicher(() => { const N = E.B.sport === 'swim' ? 'analysen_schwimm' : 'analysen'; A().patch(N, (A().raw(N) || []).filter((x) => String(x.id) !== E.id).concat([j.analyse])); });
      })
      .catch(() => { NACH.set(E.id, 'fehler'); })
      .finally(() => { if (fertig) sicher(fertig); });
  }
  const kgRef = () => { const k = +athlet().gewicht_ref_kg; return k > 30 ? k : null; };
  const sek = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(Math.round(s % 60)).padStart(2, '0') : mmss(Math.round(s)));
  const kmZ = (m) => (m >= 1000 ? nf(m / 1000, m >= 100000 ? 0 : m >= 10000 ? 1 : 2) + ' km' : Math.round(m) + ' m');
  const zielTempi = () => sicher(() => AM().zielzeit.lauftempi((A().state.rechner || {}).ziele, window.TF_DISTANZEN, athlet()), []) || [];
  // Messwerte, die sich zeigen lassen – je Sportart, nur was die Uhr aufgezeichnet hat
  const METRIK = {
    lauf: [['tempo', 'Tempo'], ['hr', 'Puls'], ['pw', 'Watt'], ['cad', 'Schritte'], ['gct', 'Bodenkontakt'], ['vo', 'Auf und ab'], ['el', 'Höhe']],
    rad: [['pw', 'Leistung'], ['hr', 'Puls'], ['tempo', 'Tempo'], ['cad', 'Trittfrequenz'], ['el', 'Höhe']],
  };
  const M_FARBE = { tempo: 'mint', hr: 'red', pw: 'orange', cad: 'teal', gct: 'indigo', vo: 'purple', el: 'gray' };
  const voll = (A1) => Array.isArray(A1) && A1.filter((x) => x != null).length > A1.length * 0.3;
  function exZeilen(E, S) { // der verdichtete Verlauf als Zeilen fürs Diagramm (Tempo leicht geglättet)
    const X = S.x, rad = sportV(E) === 'rad', n = X.t.length, v = X.v || X.g, R = [];
    const breit = Math.max(1, Math.round(12 / (X.step || 4))), mittelUm = (A1, i, h) => { let s = 0, c = 0; for (let j = Math.max(0, i - h); j <= Math.min(n - 1, i + h); j++) if (A1 && A1[j] != null) { s += A1[j]; c++; } return c ? s / c : null; }; // rund ± 12 Sekunden glätten – sonst zittert die Linie
    for (let i = 0; i < n; i++) {
      const vm = mittelUm(v, i, 1), w = (k) => (X[k] && X[k][i] != null ? X[k][i] : null);
      R.push({ i, t: X.t[i], m: X.t[i] / 60, km: X.d ? X.d[i] / 1000 : null, tempo: vm == null ? null : rad ? vm * 3.6 : vm >= 1.2 ? 1000 / vm : null, hr: w('hr') > 30 ? w('hr') : null, pw: rad ? mittelUm(X.pw, i, Math.max(1, breit)) : w('pw'),
        cad: w('cad') != null && w('cad') >= (rad ? 20 : 120) ? w('cad') : null, gct: w('gct') > 0 ? w('gct') : null, vo: w('vo') > 0 ? w('vo') : null, el: w('el') });
    }
    return R;
  }
  const exFmt = (k, x, rad) => (x == null ? '–' : k === 'tempo' ? (rad ? nf(x, 1) + ' km/h' : mmss(Math.round(x)) + ' /km') : k === 'hr' ? Math.round(x) + ' bpm' : k === 'pw' ? Math.round(x) + ' W' : k === 'cad' ? Math.round(x) + (rad ? ' U/min' : ' spm') : k === 'gct' ? Math.round(x) + ' ms' : k === 'vo' ? nf(x, 1) + ' cm' : Math.round(x) + ' m');
  let EX = { id: null }; // was im Verlauf gewählt ist – je Einheit: Messwert, Ansicht, Abschnitt, eigener Bereich
  function exStand(E, S) {
    if (EX.id === E.id) return EX;
    const sp = sportV(E), M = METRIK[sp].filter(([k]) => (k === 'tempo' ? voll(S.x.v || S.x.g) : voll(S.x[k])));
    const T1 = S.x.t[S.x.t.length - 1], teile = (S.ab && S.ab.teile) || [];
    EX = { id: E.id, M, metrik: M.length ? M[0][0] : 'hr', sicht: teile.some((t) => t.typ === 'int' || t.typ === 'block') || teile.length >= 2 ? 'ab' : (S.km || []).length ? 'km' : 'eigen', wahl: null, von: Math.round(T1 / 2), bis: Math.round(T1), T1, pausen: false, zeig: null };
    return EX;
  }
  // Kennzahlen eines Bereichs als Kacheln – alles, was die Uhr in diesem Stück gemessen hat
  function exWerte(B, E) {
    const rad = sportV(E) === 'rad', Z = [], kg = kgRef(), a = athlet();
    const add = (l, v, u, z) => { if (v != null && v !== '–') Z.push([l, String(v), u || '', z || null]); };
    add('Dauer', sek(B.s), ''); if (B.m != null) add('Strecke', B.m >= 1000 ? nf(B.m / 1000, 2) : String(B.m), B.m >= 1000 ? 'km' : 'm');
    if (!rad && B.p) add('Tempo', mmss(Math.round(B.p)), '/km', B.gp && Math.abs(B.gp - B.p) >= 3 ? { c: 'gray', label: 'bergbereinigt ' + mmss(Math.round(B.gp)) } : null);
    if (rad && B.kmh) add('Tempo', nf(B.kmh, 1), 'km/h');
    if (B.w) add(rad ? 'Leistung' : 'Laufleistung', B.w, 'W', rad && a.ftp_ref_w ? { c: 'gray', label: Math.round((100 * B.w) / a.ftp_ref_w) + ' % FTP' + (kg ? ' · ' + nf(B.w / kg, 2) + ' W/kg' : '') } : kg ? { c: 'gray', label: nf(B.w / kg, 2) + ' W/kg bei ' + nf(kg, 0) + ' kg' } : null);
    if (B.hf) add('Puls', B.hf, 'bpm', B.hfx ? { c: 'gray', label: 'höchster ' + B.hfx } : null);
    if (B.kad) add(rad ? 'Trittfrequenz' : 'Schrittfrequenz', B.kad, rad ? 'U/min' : 'spm');
    if (!rad && B.sl) add('Schrittlänge', nf(B.sl / 100, 2), 'm');
    if (!rad && B.gct) add('Bodenkontakt', B.gct, 'ms');
    if (!rad && B.vo) add('Auf und ab', nf(B.vo, 1), 'cm', B.vr ? { c: 'gray', label: nf(B.vr, 1) + ' % der Schrittlänge' } : null);
    if (B.auf != null && (B.auf >= 3 || B.ab >= 3)) add('Höhenmeter', '+' + B.auf + ' / −' + B.ab, 'm', B.st != null && Math.abs(B.st) >= 0.5 ? { c: 'gray', label: (B.st > 0 ? '+' : '−') + nf(Math.abs(B.st), 1) + ' % im Mittel' } : null);
    if (B.mh && !rad) add('Meter pro Herzschlag', nf(B.mh, 2), 'm');
    if (B.steh >= 10) add('Gestanden', sek(B.steh), '');
    if (B.temp != null && rad) add('Temperatur', B.temp, '°C');
    return Z;
  }
  // Ein Satz, der den Bereich einordnet: gegen den Schnitt der Einheit, gegen Zieltempo und Schwellen
  function exSatz(B, E, S, bezug) {
    const rad = sportV(E) === 'rad', G = S.ganz || {}, a = athlet(), t = [];
    if (bezug && bezug.n >= 3 && bezug.mittel) { // ein Intervall gegen seinen Satz
      const d = rad ? B.w - bezug.mittel : bezug.mittel - B.p;
      t.push(Math.abs(d) < (rad ? 3 : 1) ? 'Genau im Schnitt des Satzes.' : rad ? Math.abs(Math.round(d)) + ' W ' + (d > 0 ? 'über' : 'unter') + ' dem Schnitt des Satzes.' : Math.abs(Math.round(d)) + ' Sekunden pro Kilometer ' + (d > 0 ? 'schneller' : 'langsamer') + ' als der Schnitt des Satzes.');
    } else if (!rad && B.p && G.p && Math.abs(B.p - G.p) >= 2) t.push(Math.abs(Math.round(B.p - G.p)) + ' Sekunden pro Kilometer ' + (B.p < G.p ? 'schneller' : 'langsamer') + ' als die ganze Einheit' + (B.hf && G.hf ? ', Puls ' + sg(B.hf - G.hf) : '') + (B.kad && G.kad ? ', Schrittfrequenz ' + sg(B.kad - G.kad) : '') + (B.gct && G.gct ? ', Bodenkontakt ' + sg(B.gct - G.gct) + ' ms' : '') + '.');
    else if (rad && B.w && G.w && Math.abs(B.w - G.w) >= 3) t.push(Math.abs(B.w - G.w) + ' W ' + (B.w > G.w ? 'über' : 'unter') + ' dem Schnitt der Einheit' + (B.hf && G.hf ? ', Puls ' + sg(B.hf - G.hf) : '') + '.');
    if (!rad && B.p) { const z = VL().tempoZielSatz(B.gp || B.p, zielTempi()) || VL().tempoSchwellenSatz(B.gp || B.p, a); if (z) t.push(z.trim()); }
    if (rad && B.w && a.ftp_ref_w) t.push('Das sind ' + Math.round((100 * B.w) / a.ftp_ref_w) + ' % deiner FTP.');
    return t.join(' ');
  }
  function exDiagramm(box, E, S, st, beiWahl) {
    const rad = sportV(E) === 'rad', rows = exZeilen(E, S), k = st.metrik, a = athlet(), T1m = st.T1 / 60;
    const werte = rows.map((q) => q[k]).filter((x) => x != null).sort(d3.ascending);
    if (werte.length < 5) { emptyNote(box, 'Für diesen Messwert hat die Uhr nichts aufgezeichnet.'); return null; }
    let lo = d3.quantile(werte, 0.02), hi = d3.quantile(werte, 0.98); const inv = k === 'tempo' && !rad;
    if (k === 'tempo' && !rad) { lo = Math.floor((Math.min(lo, a.vt2_pace_s_km || lo) - 8) / 5) * 5; hi = Math.ceil((Math.min(hi, lo + 240) + 10) / 5) * 5; }
    else if (k === 'el') { const sp = Math.max(20, hi - lo); lo = Math.floor((lo - sp * 0.15) / 5) * 5; hi = Math.ceil((hi + sp * 0.15) / 5) * 5; }
    else { const sp = Math.max(k === 'hr' ? 20 : k === 'vo' ? 1 : 10, hi - lo); lo = k === 'pw' ? 0 : lo - sp * 0.15; hi = hi + sp * 0.15; }
    const step = T1m > 200 ? 60 : T1m > 100 ? 30 : T1m > 45 ? 15 : T1m > 20 ? 10 : 5;
    const P = plot(box, { h: (box.clientWidth || 0) >= 640 ? 240 : 190, y: [lo, hi], yinvert: inv, ny: 4, yfmt: k === 'tempo' && !rad ? mmss : (t) => nf(t, k === 'vo' ? 1 : 0), label: (METRIK[rad ? 'rad' : 'lauf'].find((x) => x[0] === k) || [k, k])[1] + ' im Verlauf', xlin: true, x: [0, Math.max(1, T1m)], xtv: d3.range(0, T1m + 0.01, step), xfmt: (v) => (v >= 60 ? hm(v / 60) + ' h' : Math.round(v) + ' min') });
    const c = col(M_FARBE[k] || 'mint'), gB = svg('g', { class: 'tf-ex-baender' }, P.g), xa = (t) => P.xs(Math.max(0, Math.min(st.T1, t)) / 60);
    // Höhe als leise Silhouette am Boden – zeigt, wo es bergauf ging
    if (k !== 'el' && rows.some((q) => q.el != null)) {
      const e = rows.map((q) => q.el).filter((x) => x != null), e0 = Math.min(...e), e1 = Math.max(...e);
      if (e1 - e0 >= 8) { const ys = d3.scaleLinear().domain([e0, e0 + Math.max(e1 - e0, 30)]).range([P.xb, P.xb - (P.xb - P.top) * 0.24]); const ar = d3.area().defined((q) => q.el != null).x((q) => P.xs(q.m)).y0(P.xb).y1((q) => ys(q.el)); svg('path', { d: ar(rows) || '', class: 'tf-ex-hoehe' }, gB); }
    }
    // erkannte Abschnitte als Bänder
    const AB = AM().intervall ? AM().intervall.alsBlock(S.ab, sportV(E), a) : S.ab, BT = ((AB && AB.teile) || []).filter((t) => t.typ === 'int' || t.typ === 'block'), LEG = []; // Legende unter dem Diagramm: Linien und Bänder beim Namen
    BT.forEach((t) => svg('rect', { x: xa(t.von), y: P.top, width: Math.max(1, xa(t.bis) - xa(t.von)), height: P.xb - P.top, class: 'tf-ex-band' }, gB));
    const linien = (y1, t1, y2, t2) => { refLine(P, y1, col('blue')); refLine(P, y2, col('red')); LEG.push(['linie', col('blue'), t1], ['linie', col('red'), t2]); };
    if (k === 'tempo' && !rad && a.vt1_pace_s_km && a.vt2_pace_s_km) linien(a.vt1_pace_s_km, 'VT1 ' + mmss(a.vt1_pace_s_km) + ' /km', a.vt2_pace_s_km, 'VT2 ' + mmss(a.vt2_pace_s_km) + ' /km');
    if (k === 'hr' && a.vt1_hf && a.vt2_hf) linien(a.vt1_hf, 'VT1 ' + a.vt1_hf + ' bpm', a.vt2_hf, 'VT2 ' + a.vt2_hf + ' bpm');
    if (k === 'pw' && rad && a.ftp_ref_w) linien(0.76 * a.ftp_ref_w, '76 % FTP', a.ftp_ref_w, 'FTP ' + a.ftp_ref_w + ' W');
    if (BT.length) LEG.push(['band', null, BT.some((t) => t.typ === 'int') ? 'Intervalle' : 'Tempoblöcke']);
    const R2 = rows.map((q) => Object.assign({}, q, { y: q[k] == null ? null : Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), q[k])) }));
    if (k === 'el') { const ar = d3.area().defined((q) => q.y != null).x((q) => P.xs(q.m)).y0(P.xb).y1((q) => P.ys(q.y)); svg('path', { d: ar(R2) || '', fill: c, opacity: 0.16 }, P.g); }
    line(P, R2, (q) => q.m, (q) => q.y, c, 1.8);
    // gewählter Bereich
    const sel = svg('g', { class: 'tf-ex-sel' }, P.s), selR = svg('rect', { y: P.top, height: P.xb - P.top, class: 'tf-ex-sel-r' }, sel), selA = svg('line', { y1: P.top, y2: P.xb, class: 'tf-ex-sel-l' }, sel), selE = svg('line', { y1: P.top, y2: P.xb, class: 'tf-ex-sel-l' }, sel);
    const markiere = (von, bis) => { const an = von != null && bis != null && bis > von; sel.setAttribute('opacity', an ? 1 : 0); if (!an) return; const x0 = xa(von), x1 = xa(bis); selR.setAttribute('x', x0); selR.setAttribute('width', Math.max(1, x1 - x0)); [selA, selE].forEach((l, j) => { const x = j ? x1 : x0; l.setAttribute('x1', x); l.setAttribute('x2', x); }); };
    // Zeiger: Werte an einer Stelle · im eigenen Bereich: ziehen wählt aus
    const T0 = tip(box), ch = svg('line', { class: 'tf-crosshair', y1: P.top, y2: P.xb, opacity: 0 }, P.s), pt = svg('circle', { r: 5, fill: c, stroke: col('card'), 'stroke-width': 2, opacity: 0, 'pointer-events': 'none' }, P.s);
    const ov = svg('rect', { x: P.ml, y: 0, width: Math.max(0, P.w - P.mr - P.ml + 4), height: P.h, fill: 'transparent', class: 'tf-ex-ov' }, P.s), xv = rows.map((q) => q.m), G = sicher(() => VL().steigungen(VL().reiheVonX(S)));
    const bei = (ev) => { const bb = P.s.getBoundingClientRect(), kx = P.w / bb.width, x = (ev.clientX - bb.left) * kx; const i = Math.max(0, Math.min(rows.length - 1, d3.bisectCenter(xv, +P.xs.invert(x)))); return { q: rows[i], kx }; };
    const zeige = (ev) => {
      const { q, kx } = bei(ev), X0 = P.xs(q.m); ch.setAttribute('x1', X0); ch.setAttribute('x2', X0); ch.setAttribute('opacity', 1);
      if (R2[q.i].y != null) { pt.setAttribute('cx', X0); pt.setAttribute('cy', P.ys(R2[q.i].y)); pt.setAttribute('opacity', 1); } else pt.setAttribute('opacity', 0);
      const L = st.M.filter(([m]) => m !== 'el').map(([m, name]) => ({ label: name, value: exFmt(m, q[m], rad), color: col(M_FARBE[m]) }));
      if (G && G[q.i] != null && Math.abs(G[q.i]) >= 0.5) L.push({ label: 'Steigung', value: (G[q.i] > 0 ? '+' : '−') + nf(Math.abs(G[q.i]), 1) + ' %', color: col('gray') });
      T0.show(X0 / kx, (R2[q.i].y != null ? P.ys(R2[q.i].y) : P.top + 30) / kx, sek(q.t) + (q.km != null ? ' · km ' + nf(q.km, 2) : ''), L);
    };
    const weg = () => { ch.setAttribute('opacity', 0); pt.setAttribute('opacity', 0); T0.hide(); };
    let zug = null;
    ov.addEventListener('pointerdown', (ev) => { if (st.sicht === 'eigen' && beiWahl) { zug = bei(ev).q.t; try { ov.setPointerCapture(ev.pointerId); } catch (e) { /* ältere Browser */ } } zeige(ev); });
    ov.addEventListener('pointermove', (ev) => { zeige(ev); if (zug != null) { const t = bei(ev).q.t, von = Math.min(zug, t), bis = Math.max(zug, t); if (bis - von >= 20) { markiere(von, bis); beiWahl(von, bis, false); } } });
    const ende = (ev) => { if (zug != null) { const t = bei(ev).q.t, von = Math.min(zug, t), bis = Math.max(zug, t); zug = null; if (bis - von >= 20) beiWahl(von, bis, true); } };
    ov.addEventListener('pointerup', ende); ov.addEventListener('pointercancel', () => { zug = null; weg(); }); ov.addEventListener('pointerleave', () => { if (zug == null) weg(); });
    return { markiere, legende: LEG };
  }
  function verlaufNeu(E, S, ziel) {
    const st = exStand(E, S), rad = sportV(E) === 'rad', R = VL().reiheVonX(S), O = { sport: sportV(E) }, AB = (AM().intervall ? AM().intervall.alsBlock(S.ab, sportV(E), athlet()) : S.ab) || { art: 'gleichmaessig', teile: [], saetze: [] }, teile = AB.teile || [];
    const c = kart({ cls: 'tf-ei-verl tf-ex', farbe: E.sp.farbe, icon: 'i-wave', titel: 'Verlauf', sub: AB.art === 'gleichmaessig' || !teile.length ? 'Gleichmäßig – ohne erkennbare Abschnitte' : AB.text + ' erkannt' });
    c.id = 'ei-verlauf';
    const chips = el('div', { class: 'tf-chipset tf-ex-m', role: 'group', 'aria-label': 'Messwert im Diagramm' }), cBox = el('div', { class: 'tf-chart tf-ex-chart', style: 'min-height:190px' });
    const seg = el('div', { class: 'tf-seg tf-ex-seg', role: 'group', 'aria-label': 'Ansicht' }), liste = el('div', { class: 'tf-ex-liste' }), det = el('div', { class: 'tf-ex-detail', 'aria-live': 'polite' }), wahlBox = el('div', { class: 'tf-ex-eigen' });
    const leg = el('div', { class: 'tf-legend tf-ex-leg', hidden: true });
    const SICHT = [teile.length >= 2 ? ['ab', 'Abschnitte'] : null, (S.km || []).length ? ['km', 'Kilometer'] : null, (S.an || []).length ? ['an', 'Anstiege'] : null, ['eigen', 'Eigener Bereich']].filter(Boolean);
    if (!SICHT.some((x) => x[0] === st.sicht)) st.sicht = SICHT[0][0];
    let D = null;
    const bereich = (von, bis) => sicher(() => VL().bereich(R, von, bis, O));
    function detail(B, name, bezug) {
      if (!B) { det.replaceChildren(); if (D) D.markiere(null, null); return; }
      if (D) D.markiere(B.von, B.bis);
      const kvb = el('div', { class: 'tf-kv tf-ei-kv tf-ex-kv' }); kv(kvb, exWerte(B, E));
      const satz = sicher(() => exSatz(B, E, S, bezug), '');
      det.replaceChildren(el('div', { class: 'tf-ex-dk' }, el('b', { text: name }), el('small', { class: 'tnum', text: sek(B.von) + '–' + sek(B.bis) })), kvb, satz ? el('p', { class: 'tf-ei-text', text: satz }) : null);
    }
    function zeilen() { // die Liste der aktuellen Ansicht → [{ id, name, sub, B, typ, bezug }]
      if (st.sicht === 'ab') {
        const I = teile.filter((t) => t.typ === 'int');
        return teile.filter((t) => st.pausen || t.typ !== 'pause').map((t, i) => {
          const satz = t.satz != null ? I.filter((x) => x.satz === t.satz) : null, w = satz ? satz.map((x) => (rad ? x.w : x.p)).filter((x) => x > 0) : [];
          return { id: 'ab' + t.typ + (t.nr || '') + ':' + t.von, name: t.name, kurz: t.typ === 'int' ? String(t.nr) : t.typ === 'pause' ? 'P' : t.name, B: t, typ: t.typ, bezug: w.length >= 3 ? { n: w.length, mittel: w.reduce((x, y) => x + y, 0) / w.length } : null };
        });
      }
      if (st.sicht === 'km') { const sch = S.km_schritt || 1; return (S.km || []).map((x) => ({ id: 'km' + x.nr, name: x.teil ? 'Rest (' + kmZ(x.m) + ')' : sch === 1 ? 'Kilometer ' + x.nr : 'Kilometer ' + (x.nr - 1) * sch + '–' + x.nr * sch, kurz: x.teil ? '+' : String(x.nr * sch), B: x, typ: 'km' })); }
      if (st.sicht === 'an') return (S.an || []).map((x, i) => ({ id: 'an' + i, name: 'Anstieg ' + (i + 1) + ': ' + x.hm + ' Höhenmeter', kurz: String(i + 1), B: x, typ: 'an' }));
      return [];
    }
    function listeZeichnen() {
      const Z = zeilen(), k3 = st.metrik === 'pw' && !rad ? 'w' : st.metrik === 'cad' ? 'kad' : st.metrik === 'gct' ? 'gct' : st.metrik === 'vo' ? 'vo' : st.metrik === 'el' ? 'auf' : rad ? 'kad' : 'kad';
      const k3n = { w: 'Watt', kad: rad ? 'U/min' : 'Schritte', gct: 'Kontakt', vo: 'Auf/ab', auf: 'Hm' }[k3], h1 = rad ? 'Watt' : 'Tempo';
      const haupt = (B) => (rad ? B.w : B.p), kern = Z.some((z) => z.typ === 'int') ? ['int'] : Z.some((z) => z.typ === 'block') ? ['block', 'haupt'] : null; // Maßstab der Balken: die Intervalle unter sich – Ein- und Auslaufen drückten sonst alle zusammen
      const W = Z.filter((z) => (kern ? kern.includes(z.typ) : z.typ !== 'pause') && haupt(z.B) > 0).map((z) => haupt(z.B)), wLo = W.length ? Math.min(...W) : 0, wHi = W.length ? Math.max(...W) : 0;
      const anteil = (B) => { const x = haupt(B); if (!(x > 0) || wHi === wLo) return 0.6; const f = Math.max(0, Math.min(1, rad ? (x - wLo) / (wHi - wLo) : (wHi - x) / (wHi - wLo))); return 0.3 + 0.7 * f; }; // der schnellste (stärkste) Abschnitt füllt den Balken
      liste.replaceChildren();
      if (st.sicht === 'eigen') return;
      if (!Z.length) { liste.appendChild(el('p', { class: 'tf-empty', text: 'Für diese Ansicht gibt es in dieser Einheit nichts.' })); return; }
      liste.appendChild(el('div', { class: 'tf-ex-kopf', 'aria-hidden': 'true' }, el('span'), el('span'), el('span', { text: h1 }), el('span', { text: 'Puls' }), el('span', { text: k3n })));
      Z.forEach((z) => {
        const B = z.B, b = el('button', { type: 'button', class: 'tf-ex-z tf-ex-' + z.typ, 'aria-pressed': String(st.wahl === z.id), 'data-id': z.id, 'aria-label': z.name },
          el('span', { class: 'tf-ex-n', text: z.kurz }), el('span', { class: 'tf-ex-b', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.round(anteil(B) * 100) + '%' })),
          el('span', { class: 'num', text: rad ? (B.w ? String(B.w) : '–') : B.p ? mmss(Math.round(B.p)) : '–' }), el('span', { class: 'num', text: B.hf ? String(B.hf) : '–' }),
          el('span', { class: 'num', text: B[k3] == null ? '–' : k3 === 'vo' ? nf(B[k3], 1) : k3 === 'auf' ? '+' + B.auf : String(B[k3]) }));
        b.addEventListener('click', () => { st.wahl = st.wahl === z.id ? null : z.id; listeZeichnen(); });
        liste.appendChild(b);
      });
      if (st.sicht === 'ab' && teile.some((t) => t.typ === 'pause')) {
        const p = el('button', { type: 'button', class: 'tf-gym-link tf-ex-pausen', 'aria-pressed': String(!!st.pausen) }, st.pausen ? 'Pausen ausblenden' : 'Pausen zeigen');
        p.addEventListener('click', () => { st.pausen = !st.pausen; listeZeichnen(); }); liste.appendChild(p);
      }
      const g = Z.find((z) => z.id === st.wahl); detail(g ? g.B : null, g ? g.name : '', g ? g.bezug : null);
    }
    function eigenZeichnen(fertig) { // „Eigener Bereich“: Vorschläge, zwei Regler, Kennzahlen
      wahlBox.hidden = st.sicht !== 'eigen'; if (st.sicht !== 'eigen') return;
      const V0 = sicher(() => VL().vorschlaege(S, sportV(E)), []) || [];
      if (!wahlBox.firstChild || fertig === 'neu') {
        const vor = el('div', { class: 'tf-chipset tf-ex-vor', role: 'group', 'aria-label': 'Vorschläge' });
        V0.forEach((v) => { const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-v': v.id }, v.name); b.addEventListener('click', () => { st.von = v.von; st.bis = v.bis; eigenZeichnen(true); }); vor.appendChild(b); });
        const regler = (id, name) => { const inp = el('input', { type: 'range', id: 'ex-' + id, min: '0', max: String(Math.round(st.T1)), step: '5', 'aria-label': name }), aus = el('output', { class: 'tnum', for: 'ex-' + id }); inp.addEventListener('input', () => { let v = +inp.value; if (id === 'von') st.von = Math.min(v, st.bis - 30); else st.bis = Math.max(v, st.von + 30); eigenZeichnen(false); }); inp.addEventListener('change', () => eigenZeichnen(true)); return { box: el('label', { class: 'tf-ex-r' }, el('span', { text: name }), inp, aus), inp, aus }; };
        const rv = regler('von', 'Von'), rb = regler('bis', 'Bis');
        wahlBox.replaceChildren(V0.length ? el('p', { class: 'tf-ex-h', text: 'Vorschläge für diese Einheit' }) : null, V0.length ? vor : null, rv.box, rb.box, el('p', { class: 'tf-caption tf-ex-zieh', text: 'Oder im Diagramm ziehen.' }));
        wahlBox._r = { rv, rb, vor };
      }
      const { rv, rb, vor } = wahlBox._r; st.von = Math.max(0, Math.min(st.von, st.T1 - 30)); st.bis = Math.max(st.von + 30, Math.min(st.bis, st.T1));
      const ort = (t) => sek(t) + (R.d ? ' · km ' + nf(VL().distBei(R, t) / 1000, 2) : '');
      rv.inp.value = String(st.von); rb.inp.value = String(st.bis); rv.aus.textContent = ort(st.von); rb.aus.textContent = ort(st.bis);
      Array.from(vor.children).forEach((b) => { const v = V0.find((x) => x.id === b.dataset.v); b.setAttribute('aria-pressed', String(!!v && Math.abs(v.von - st.von) < 6 && Math.abs(v.bis - st.bis) < 6)); });
      if (D) D.markiere(st.von, st.bis);
      if (fertig !== false) { const v = V0.find((x) => Math.abs(x.von - st.von) < 6 && Math.abs(x.bis - st.bis) < 6); detail(bereich(st.von, st.bis), v ? v.name : 'Dein Bereich', null); }
    }
    function alles() {
      segButtons(chips, st.M, st.metrik, (m) => { st.metrik = m; alles(); });
      chips.hidden = st.M.length < 2;
      segButtons(seg, SICHT, st.sicht, (v) => { st.sicht = v; st.wahl = null; det.replaceChildren(); alles(); });
      seg.hidden = SICHT.length < 2;
      D = sicher(() => exDiagramm(cBox, E, S, st, (von, bis, fertig) => { st.von = Math.round(von); st.bis = Math.round(bis); eigenZeichnen(fertig); }));
      cBox.classList.toggle('tf-ex-zieht', st.sicht === 'eigen');
      leg.replaceChildren(...((D && D.legende) || []).map(([art, farbe, text]) => el('span', null, el('i', art === 'band' ? { class: 'tf-band' } : { class: 'tf-dash', style: 'color:' + farbe }), text)));
      leg.hidden = !leg.firstChild;
      listeZeichnen(); eigenZeichnen('neu');
    }
    const pkt = S.x.step || 4;
    c.append(chips, cBox, leg, seg, wahlBox, liste, det, el('p', { class: 'tf-caption tf-ex-fuss', text: 'Aus den Messpunkten der Uhr, hier in Schritten von ' + pkt + ' Sekunden. Einzelne Schritte liefert Garmin nicht – Schrittfrequenz und Bodenkontakt sind Mittelwerte je Messpunkt.' + (S.x.el ? ' Grau am Boden: das Höhenprofil.' : '') }));
    requestAnimationFrame(() => { sicher(alles); if (st.zeig) { const z = st.zeig; st.zeig = null; st.sicht = 'eigen'; st.von = z[0]; st.bis = z[1]; sicher(alles); } });
    c._zeige = (von, bis) => { st.sicht = 'eigen'; st.wahl = null; st.von = Math.round(von); st.bis = Math.round(bis); sicher(alles); c.scrollIntoView({ block: 'start', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    return c;
  }
  /* ---------- Version 62: Erkenntnisse – was die Einheit zeigt und was du daraus machst ---------- */
  const TON_FARBE = { gut: 'green', hinweis: 'yellow', achtung: 'orange', neutral: 'gray' }, BELEG_TXT = { gut: 'gut belegt', teils: 'teils belegt', kaum: 'Erfahrungswert' };
  let EK_MEHR = null; // Einheit, bei der alle Erkenntnisse aufgeklappt sind
  function erkenntnisListe(E, S) {
    const C = (A().raw('analysen') || []).find((x) => String(x.id) === E.id) || {}, a = athlet(), T0 = technikStand(E.B.date, E.id);
    const L = VL().erkenntnisse(S, { sport: sportV(E), a, C, ziele: zielTempi(), fokus: T0 && T0.F ? T0.F.id : null });
    const jung = E.B.date >= plus(localDate(), -21); // der Schwerpunkt gilt für Läufe von jetzt – ältere werden nicht nachträglich daran gemessen
    const K = E.B.sport === 'run' && T0 ? sicher(() => AM().technik.check(S, C, T0.P, T0.aus || !jung ? null : T0.F, a), []) || [] : [];
    return L.concat(K).sort((x, y) => x.prio - y.prio);
  }
  function erkenntnisKarte(E, S, verlaufKarte) {
    const L = sicher(() => erkenntnisListe(E, S), []) || []; if (!L.length) return null;
    const c = kart({ cls: 'tf-ei-ek', farbe: 'yellow', icon: 'i-search', titel: 'Erkenntnisse', sub: L.length === 1 ? 'Eine Beobachtung aus dieser Einheit' : L.length + ' Beobachtungen aus dieser Einheit' });
    c.id = 'ei-erkenntnisse';
    const offen = EK_MEHR === E.id, zeig = offen ? L : L.slice(0, 4), box = el('div', { class: 'tf-ek-l' });
    zeig.forEach((x) => {
      const d = el('div', { class: 'tf-ek', 'data-ton': x.ton, 'data-id': x.id }, el('i', { style: 'background:var(--tf-' + TON_FARBE[x.ton] + ')', 'aria-hidden': 'true' }), el('b', { text: x.titel }), el('p', { text: x.text }));
      if (x.tipp) d.appendChild(el('p', { class: 'tf-ek-tipp' }, el('span', { text: 'Nächstes Mal' }), x.tipp));
      if (x.quelle) d.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: x.quelle + (x.beleg ? ' · ' + BELEG_TXT[x.beleg] : '') })));
      if (x.von != null && x.bis != null && verlaufKarte && verlaufKarte._zeige) { const b = el('button', { type: 'button', class: 'tf-gym-link tf-ek-zeig' }, 'Im Verlauf zeigen'); b.addEventListener('click', () => verlaufKarte._zeige(x.von, x.bis)); d.appendChild(b); }
      box.appendChild(d);
    });
    c.appendChild(box);
    if (L.length > 4) { const m = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-ek-mehr', 'aria-expanded': String(offen) }, offen ? 'Weniger zeigen' : 'Alle ' + L.length + ' zeigen'); m.addEventListener('click', () => { EK_MEHR = offen ? null : E.id; const neu = sicher(() => erkenntnisKarte(E, S, verlaufKarte)); if (neu) c.replaceWith(neu); }); c.appendChild(m); }
    return c;
  }
  /* ---------- Version 62: Steigung und Watt – wie du bergauf, flach und bergab läufst oder fährst ---------- */
  function steigungKarte(E, S, verlaufKarte) {
    const ST = S.st || [], AN = S.an || [], rad = sportV(E) === 'rad', kg = kgRef(); if (ST.length < 2 && !AN.length) return null;
    const G = S.ganz || {}, c = kart({ cls: 'tf-ei-st', farbe: 'orange', icon: 'i-mountain', titel: rad ? 'Steigung & Leistung' : 'Steigung & Watt', sub: (G.auf != null ? '+' + G.auf + ' / −' + G.ab + ' Höhenmeter' : 'Nach Steigung getrennt') });
    if (ST.length >= 2) {
      const ges = ST.reduce((s, x) => s + x.s, 0), t = el('div', { class: 'tf-sg-t', role: 'table', 'aria-label': 'Werte je Steigung' });
      t.appendChild(el('div', { class: 'tf-sg-k', role: 'row' }, el('span', { role: 'columnheader', text: 'Steigung' }), el('span', { role: 'columnheader', text: rad ? 'km/h' : 'Tempo' }), el('span', { role: 'columnheader', text: 'Puls' }), el('span', { role: 'columnheader', text: 'Watt' })));
      ST.slice().sort((x, y) => y.k - x.k).forEach((x) => t.appendChild(el('div', { class: 'tf-sg-z' + (x.k === 2 ? ' flach' : ''), role: 'row' },
        el('span', { role: 'cell' }, el('b', { text: x.name.charAt(0).toUpperCase() + x.name.slice(1) }), el('small', { class: 'tnum', text: sek(x.s) + ' · ' + Math.round((100 * x.s) / ges) + ' %' }), el('i', { style: 'width:' + Math.max(3, Math.round((100 * x.s) / ges)) + '%', 'aria-hidden': 'true' })),
        el('span', { class: 'num', role: 'cell' }, rad ? (x.kmh != null ? nf(x.kmh, 1) : '–') : x.p ? mmss(Math.round(x.p)) : '–', !rad && x.gp && Math.abs(x.gp - x.p) >= 3 ? el('small', { text: 'eben ' + mmss(Math.round(x.gp)) }) : null),
        el('span', { class: 'num', role: 'cell', text: x.hf ? String(x.hf) : '–' }), el('span', { class: 'num', role: 'cell' }, x.w ? String(x.w) : '–', x.w && kg ? el('small', { text: nf(x.w / kg, 2) + ' W/kg' }) : null))));
      c.appendChild(t);
      c.appendChild(el('p', { class: 'tf-caption', text: (rad ? '' : '„Eben“ ist das Tempo, das derselben Anstrengung auf flacher Strecke entspricht (Garmin, steigungsbereinigt). ') + (ST.some((x) => x.w) ? (rad ? 'Watt vom Leistungsmesser' : 'Die Laufleistung schätzt die Uhr aus Tempo, Steigung, Wind und Laufstil') + (kg ? '; W/kg mit ' + nf(kg, 0) + ' kg Referenzgewicht.' : '.') : 'Flach heißt: zwischen −2 und +2 %.') }));
    }
    if (AN.length) {
      c.appendChild(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: AN.length === 1 ? 'Der Anstieg' : 'Die größten Anstiege' }), el('small', { text: 'ab ' + (rad ? '40' : '20') + ' Höhenmetern am Stück' })));
      AN.forEach((x, i) => {
        const b = el('button', { type: 'button', class: 'tf-sg-an' }, el('span', { class: 'tf-ex-n', text: String(i + 1) }),
          el('span', { class: 'tf-sg-an-t' }, el('b', { text: x.hm + ' Höhenmeter · ' + nf(x.st, 1) + ' %' }), el('small', { text: kmZ(x.m) + ' in ' + sek(x.s) + (x.s > 0 ? ' · ' + Math.round((x.hm / x.s) * 3600) + ' Hm/h' : '') })),
          el('span', { class: 'num', text: rad ? (x.w ? x.w + ' W' : x.kmh != null ? nf(x.kmh, 1) + ' km/h' : '–') : x.p ? mmss(Math.round(x.p)) : '–' }), el('span', { class: 'num', text: x.hf ? String(x.hf) : '–' }));
        if (verlaufKarte && verlaufKarte._zeige) b.addEventListener('click', () => verlaufKarte._zeige(x.von, x.bis)); else b.disabled = true;
        c.appendChild(b);
      });
    }
    return c;
  }
  /* ---------- Version 62: Lauftechnik – Profil aus deinen Läufen, Schwerpunkt, Technik-Teil im Plan ----------
     Rechnung in alltag-motor.js (technik). Die Wahl steht in rechner.technik { f: 'aus' | Schwerpunkt } – ohne Eintrag wählt Dreiklang. */
  let TECH = { k: null, v: null };
  const technikWahl = () => { const t = (A().state.rechner || {}).technik; return t && typeof t.f === 'string' ? t.f : null; };
  function technikStand(datum, ohne) { // → { P, F, aus } zum Stand eines Tages (für eine Einheit: ohne sie selbst)
    const L = A().raw('analysen') || [], a = athlet(), w = technikWahl(), k = [L.length, L.length ? L[L.length - 1].id : '', datum, ohne || '', w, a.kadenz_ziel_spm, a.vt1_pace_s_km, a.groesse_cm].join('|');
    if (TECH.k === k) return TECH.v;
    const P = sicher(() => AM().technik.profil(L, a, datum, ohne)), F = sicher(() => AM().technik.fokus(P, a, w && w !== 'aus' ? w : null));
    TECH = { k, v: F ? { P, F, aus: w === 'aus' } : null };
    return TECH.v;
  }
  async function technikSetzen(f) {
    const r = Object.assign({}, A().state.rechner || {}); if (f) r.technik = { f }; else delete r.technik;
    A().setRechner(r); TECH.k = null;
    try { await A().api('POST', '/api/rechner', { technik: f ? { f } : null }); } catch (e) { A().toast('Nicht gespeichert – ' + (e.message || 'bitte später noch einmal')); }
  }
  // Der Technik-Teil einer geplanten Laufeinheit (Plan, Heute) – oder null
  function technikTeil(s, datum) {
    if (!s || s.sport !== 'laufen' || s.eigen || !window.tfAlltagMotor || !tfAlltagMotor.technik) return null;
    const T0 = technikStand(localDate()); if (!T0 || T0.aus) return null;
    const F = T0.F, X = AM().technik.einheit(F, s); if (!X || (!X.aufwaermen.length && !X.achten.length)) return null;
    const box = el('div', { class: 'tf-pl-tech', 'data-fokus': F.id });
    box.appendChild(el('div', { class: 'tf-pl-tech-k' }, el('small', { text: 'Technik in dieser Einheit' }), el('b', { text: F.name }), el('span', { text: F.zielKad ? 'Ziel: ' + F.ziel + '. ' + F.befund : F.befund })));
    if (X.aufwaermen.length) box.append(el('div', { class: 'tf-pl-tech-t' }, el('span', { text: 'Aufwärmen für dich' }), el('small', { text: X.minuten + ' min nach dem Einlaufen' })),
      el('ol', { class: 'tf-pl-tech-u' }, ...X.aufwaermen.map((u) => el('li', null, el('b', { text: u.n }), el('span', { text: u.d }), el('small', { text: u.w })))));
    if (X.achten.length) box.append(el('div', { class: 'tf-pl-tech-t' }, el('span', { text: 'Darauf achtest du' })), el('ul', { class: 'tf-pl-tech-a' }, ...X.achten.map((t) => el('li', { text: t }))));
    const d = el('details', { class: 'tf-pl-tech-w' }, el('summary', null, 'Warum – und was es im Rennen bringt', svgIco('i-chev')), el('p', { text: F.warum }), el('p', null, el('b', { text: 'Im Rennen: ' }), F.rennen));
    if (F.ehrlich) d.appendChild(el('p', null, el('b', { text: 'Was offen ist: ' }), F.ehrlich));
    if (X.warm) d.appendChild(el('p', { text: X.warm.satz }));
    d.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: F.quelle + (X.warm ? ' · ' + X.warm.quelle : '') + ' · ' + BELEG_TXT[F.beleg] })));
    const mehr = el('button', { type: 'button', class: 'tf-gym-link' }, 'Deine Lauftechnik ansehen'); mehr.addEventListener('click', (e) => { e.stopPropagation(); if (window.tfWissen && tfWissen.schliessen) tfWissen.schliessen(); T.geh('training/laufen'); });
    d.appendChild(el('p', null, mehr));
    box.appendChild(d);
    return box;
  }
  const technikKurz = (s) => { // eine Zeile für die Karte „Heute“: worauf du im Lauf achtest
    if (!s || s.sport !== 'laufen' || s.eigen) return null; const T0 = sicher(() => technikStand(localDate())); if (!T0 || T0.aus) return null;
    const X = sicher(() => AM().technik.einheit(T0.F, s)); return X && X.achten.length ? { name: T0.F.name, text: X.achten[0] } : null;
  };
  // Karte „Deine Lauftechnik“ auf der Seite Laufen
  let TK_SICHT = 'kad';
  function technikKarte() {
    const seite = $('#laufen'); if (!seite || !window.tfAlltagMotor || !tfAlltagMotor.technik) return;
    let c = $('#karte-lauftechnik'); if (c) c.remove();
    if (T.ohne && T.ohne()) return;
    const T0 = technikStand(localDate()), grid = seite.querySelector('.tf-grid'); if (!T0 || !grid) return;
    const P = T0.P, F = T0.F, w = technikWahl();
    c = kart({ id: 'karte-lauftechnik', span2: true, farbe: 'mint', icon: 'i-shoe', titel: 'Deine Lauftechnik', sub: P ? 'Bei gleichem Tempo – aus ' + P.laeufe + (P.laeufe === 1 ? ' Lauf' : ' Läufen') + ' der letzten zwölf Wochen' : 'Aus deinen Läufen der letzten zwölf Wochen' });
    c.appendChild(el('div', { class: 'tf-tk-fokus' + (T0.aus ? ' aus' : '') }, el('small', { text: T0.aus ? 'Technik-Hinweise sind aus' : F.auto ? 'Dein Schwerpunkt' : 'Dein Schwerpunkt (selbst gewählt)' }), el('b', { text: F.name }), el('p', { text: F.befund + (F.ziel && F.ziel !== 'So bleiben' ? ' Ziel: ' + F.ziel + '.' : '') + (F.zielKad && F.fern && F.fern > F.zielKad[1] ? ' Das ist der erste Schritt – im Profil steht ' + F.fern + ' als Ziel.' : '') })));
    if (P && P.fach.filter((x) => x.kad != null).length >= 2) {
      const seg = el('div', { class: 'tf-seg tf-tk-seg', role: 'group', 'aria-label': 'Messwert' }), ch = el('div', { class: 'tf-chart', style: 'min-height:190px' }), cap = el('p', { class: 'tf-caption' });
      const WAHL = [['kad', 'Schritte', 'Schrittfrequenz'], ['gct', 'Kontakt', 'Bodenkontakt'], ['vo', 'Auf & ab', 'Auf und ab'], ['sl', 'Länge', 'Schrittlänge']].filter(([k]) => P.fach.filter((x) => x[k] != null).length >= 2);
      if (!WAHL.some((x) => x[0] === TK_SICHT)) TK_SICHT = WAHL[0][0];
      const zeichne = () => {
        segButtons(seg, WAHL.map((x) => [x[0], x[1]]), TK_SICHT, (v) => { TK_SICHT = v; zeichne(); });
        const k = TK_SICHT, Q = P.fach.filter((x) => x[k] != null).map((x) => ({ p: x.p, y: x[k], s: x.s })), ys = Q.map((q) => q.y), sp = Math.max(k === 'vo' ? 1 : 6, Math.max(...ys) - Math.min(...ys));
        const lo = Math.min(...ys) - sp * 0.25, hi = Math.max(...ys) + sp * 0.25, px = Q.map((q) => q.p), xl = Math.max(...px) + 8, xr = Math.min(...px) - 8;
        const Pl = plot(ch, { h: 190, y: [k === 'kad' && F.zielKad ? Math.min(lo, F.zielKad[0] - 3) : lo, k === 'kad' && F.zielKad ? Math.max(hi, F.zielKad[1] + 3) : hi], ny: 4, yfmt: (t) => nf(t, k === 'vo' ? 1 : 0), label: WAHL.find((x) => x[0] === k)[2] + ' nach Tempo', xlin: true, x: [xl, xr], xtv: d3.range(Math.ceil(xr / 30) * 30, xl + 1, xl - xr > 150 ? 30 : 15).reverse(), xfmt: mmss }); // Achse von langsam nach schnell
        if (k === 'kad' && F.zielKad && P.locker) { const x0 = Pl.xs(P.locker.p + 22), x1 = Pl.xs(P.locker.p - 22); svg('rect', { x: Math.min(x0, x1), y: Pl.ys(F.zielKad[1]), width: Math.abs(x1 - x0), height: Math.max(2, Pl.ys(F.zielKad[0]) - Pl.ys(F.zielKad[1])), class: 'tf-tk-ziel' }, Pl.g); }
        line(Pl, Q, (q) => q.p, (q) => q.y, col('mint'), 2);
        const sm = Math.max(...Q.map((q) => q.s)); Q.forEach((q) => svg('circle', { cx: Pl.xs(q.p), cy: Pl.ys(q.y), r: 2.5 + 3.5 * Math.sqrt(q.s / sm), fill: col('mint'), stroke: col('card'), 'stroke-width': 1.5 }, Pl.g));
        if (P.locker && P.locker[k] != null) svg('circle', { cx: Pl.xs(P.locker.p), cy: Pl.ys(P.locker[k]), r: 7, fill: 'none', stroke: col('pink'), 'stroke-width': 2 }, Pl.g);
        cap.textContent = WAHL.find((x) => x[0] === k)[2] + ' je Tempo: links langsam, rechts schnell (Minuten pro Kilometer). Größere Punkte heißen mehr Laufzeit. Pink umrandet ist dein lockeres Tempo' + (k === 'kad' && F.zielKad ? ', das blasse Feld dein Zielbereich.' : '.');
      };
      c.append(seg, ch, cap); requestAnimationFrame(() => sicher(zeichne));
    } else c.appendChild(el('p', { class: 'tf-empty', text: P ? 'Noch zu wenig Laufzeit in verschiedenen Tempi für eine Kurve.' : 'Sobald Läufe ausgewertet sind, steht hier, wie du bei gleichem Tempo läufst.' }));
    if (P) {
      const Z = [], add = (l, v, u, z) => Z.push([l, v, u, z || null]), tr = P.trend, sgn = (x, n) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), n || 0);
      if (tr) {
        if (tr.kad != null) add('Schrittfrequenz', sgn(tr.kad), 'spm', { c: tr.kad >= 1 ? 'green' : tr.kad <= -1 ? 'orange' : 'gray', label: tr.kad >= 1 ? 'höher' : tr.kad <= -1 ? 'niedriger' : 'gleich' });
        if (tr.gct != null) add('Bodenkontakt', sgn(tr.gct), 'ms', { c: tr.gct <= -3 ? 'green' : tr.gct >= 3 ? 'orange' : 'gray', label: tr.gct <= -3 ? 'kürzer' : tr.gct >= 3 ? 'länger' : 'gleich' });
        if (tr.vr != null) add('Vertikales Verhältnis', sgn(tr.vr, 1), '%', { c: tr.vr <= -0.2 ? 'green' : tr.vr >= 0.2 ? 'orange' : 'gray', label: tr.vr <= -0.2 ? 'flacher' : tr.vr >= 0.2 ? 'mehr Hub' : 'gleich' });
      }
      if (Z.length) { const kvb = el('div', { class: 'tf-kv tf-ei-kv' }); kv(kvb, Z); c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Letzte 4 Wochen gegen die 8 davor' }), el('small', { text: tr.min + ' min bei gleichem Tempo' })), kvb); }
      const Er = P.ermuedung;
      if (Er) c.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-' + ((Er.gct != null && Er.gct >= 8) || (Er.kad != null && Er.kad <= -3) ? 'orange' : 'green') + ')' }), el('b', { text: 'Wenn es lang wird: ' }), el('span', { text: 'In ' + Er.n + ' Läufen über 60 Minuten, letztes gegen erstes Drittel bei gleichem Tempo: Bodenkontakt ' + sgn(Er.gct || 0) + ' ms' + (Er.kad != null ? ', Schrittfrequenz ' + sgn(Math.round(Er.kad)) : '') + '.' })));
    }
    // Schwerpunkt wählen oder ausschalten
    const NAMEN = AM().technik.FOKUS_NAME, wahlC = el('div', { class: 'tf-chipset tf-tk-wahl', role: 'group', 'aria-label': 'Schwerpunkt wählen' });
    [[null, 'Automatisch'], ['frequenz', 'Schrittfrequenz'], ['ermuedung', 'Wenn es lang wird'], ['bodenkontakt', 'Bodenkontakt'], ['vertikal', 'Auf und ab'], ['erhalten', 'Erhalten'], ['aus', 'Aus']].forEach(([id, name]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String((w || null) === id), 'data-f': id || 'auto' }, name + (id === null && F.vorschlag && NAMEN[F.vorschlag] && w ? ': ' + NAMEN[F.vorschlag].replace(/ –.*/, '') : ''));
      b.addEventListener('click', async () => { await technikSetzen(id); technikKarte(); });
      wahlC.appendChild(b);
    });
    c.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Schwerpunkt' }), el('small', { text: 'gilt für jede Laufeinheit im Plan' })), wahlC);
    if (!T0.aus) {
      c.appendChild(el('p', { class: 'tf-ei-text', text: 'Jede Laufeinheit im Plan trägt dazu ein kurzes Aufwärmen und einen Hinweis, worauf du achtest – je nach Einheit: lockere Läufe üben, harte Einheiten bleiben frei davon. Nach dem Lauf zeigt die Analyse, ob es gegriffen hat.' }));
      const d = el('details', { class: 'tf-pl-tech-w' }, el('summary', null, 'Warum – und was es im Rennen bringt', svgIco('i-chev')), el('p', { text: F.warum }), el('p', null, el('b', { text: 'Im Rennen: ' }), F.rennen));
      if (F.ehrlich) d.appendChild(el('p', null, el('b', { text: 'Was offen ist: ' }), F.ehrlich));
      d.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: F.quelle + ' · ' + BELEG_TXT[F.beleg] })));
      c.appendChild(d);
    }
    const w0 = wissen('laufdynamik', 'Laufdynamik im Wissen'); if (w0) c.appendChild(w0);
    const erste = grid.querySelector('#karte-laufwaechter'); if (erste && erste.nextSibling) grid.insertBefore(c, erste.nextSibling); else grid.appendChild(c);
  }

  /* ---------- Version 68: Generalprobe ----------
     Rad und Lauf direkt hintereinander (Koppeleinheit, Multisport): vier Ampeln für das, was am Renntag entscheidet.
     1 · Rad im Renntempo – die Intensität (IF = NP ÷ FTP) im Korridor deines Rennens (Plan: Distanz, sonst dein Profil).
     2 · Kohlenhydrate pro Stunde auf dem Rad – aus dem Check nach der Einheit oder Fueling, gegen deinen Zielbereich.
     3 · Puls stabil – die Entkopplung von Puls und Leistung auf dem Rad (unter 5 % stabil, ab 8 % deutlich).
     4 · Die ersten zwei Laufkilometer nicht schneller als dein Renntempo – der häufigste Fehler nach dem Rad.
     Grau heißt: Angabe fehlt – dann steht da, woher sie kommt. Kein Urteil über eine Einheit, die etwas anderes üben sollte. */
  function koppelPaar(E) {
    if (!E || E.eigen || !E.B || !['bike', 'run'].includes(E.B.sport)) return null;
    const G = E.G || {}, z = zeitUtc(G);
    for (const b of alle().filter((x) => x.date === E.B.date && ['bike', 'run'].includes(x.sport) && x.sport !== E.B.sport)) {
      const H = roh(b.id) || {};
      let passt = !!(G.parent_id && H.parent_id && G.parent_id === H.parent_id && (E.B.sport === 'bike' ? String(H.start || '') > String(G.start || '') : String(H.start || '') < String(G.start || ''))); // im Multisport: der Lauf nach dem Rad
      if (!passt) { const y = zeitUtc(H); if (z && y) { const r = E.B.sport === 'bike' ? z : y, l = E.B.sport === 'bike' ? y : z, luecke = (l.t0 - r.t1) / 60e3; passt = luecke >= -5 && luecke <= 30; } }
      if (!passt) continue;
      const F = holen(b.id); if (!F) continue;
      const rad = E.B.sport === 'bike' ? E : F, lauf = E.B.sport === 'run' ? E : F;
      if (rad.min >= 45 && lauf.min >= 10) return { rad, lauf, rennen: !!(G.parent_id && alle().some((x) => x.date === E.B.date && x.sport === 'swim' && (roh(x.id) || {}).parent_id === G.parent_id)) };
    }
    return null;
  }
  function radBand() { // [von, bis] als Anteil der FTP – aus dem Rennen deines Plans, sonst dein Renn-Korridor im Profil
    const a = athlet(), PL = window.tfPlan && tfPlan.planJetzt ? sicher(() => tfPlan.planJetzt()) : null;
    const leg = PL && PL.item && Array.isArray(PL.item.legs) ? PL.item.legs.find((l) => l.typ === 'bike') : null;
    return leg && Array.isArray(leg.band) ? leg.band : [+a.rad_if_min || 0.65, +a.rad_if_max || 0.75];
  }
  function generalprobe(P, SL) { // → [{ id, titel, wert, sub, ton }]
    const a = athlet(), rad = P.rad, lauf = P.lauf, C = rad.C || {}, G = rad.G || {}, out = [];
    // 1 · Rad im Renntempo
    const ftp = +a.ftp_ref_w, iF = +C.if > 0 ? +C.if : +G.np_w > 0 && ftp > 0 ? +G.np_w / ftp : +G.garmin_if > 0 ? +G.garmin_if : null, B = radBand();
    const korr = Math.round(B[0] * 100) + '–' + Math.round(B[1] * 100) + ' %';
    if (iF == null) out.push({ id: 'rad', titel: 'Rad im Renntempo', wert: '–', ton: 'gray', sub: 'Ohne Leistungsmesser oder FTP gibt es keinen Wert. Ziel: ' + korr + ' deiner FTP.' });
    else { const p = Math.round(iF * 100), ueber = iF > B[1] + 0.005, unter = iF < B[0] - 0.005;
      out.push({ id: 'rad', titel: 'Rad im Renntempo', wert: p + ' %', ton: iF > B[1] + 0.03 ? 'red' : ueber || unter ? 'yellow' : 'green',
        sub: ueber ? 'Über deinem Korridor (' + korr + ' der FTP) – im Rennen kostet jedes Watt zu viel den Lauf.' : unter ? 'Unter deinem Korridor (' + korr + ' der FTP) – als Generalprobe ruhig näher ans Renntempo.' : 'Im Korridor deines Rennens: ' + korr + ' der FTP.' }); }
    // 2 · Kohlenhydrate
    const nh = window.tfAblauf && window.tfAblauf.nachherVon ? sicher(() => window.tfAblauf.nachherVon(rad.id)) : null, fu = (rowsOf('fueling') || []).find((f) => String(f.id) === rad.id);
    const gh = nh && nh.kh != null ? +nh.kh : fu && fu.g_h != null ? +fu.g_h : null, lo = +a.kh_g_h_min || 90, hi = +a.kh_g_h_max || 120;
    if (gh == null) out.push({ id: 'kh', titel: 'Kohlenhydrate', wert: '–', ton: 'gray', sub: rad.min < 90 ? 'Zählt ab 90 Minuten auf dem Rad.' : 'Nicht eingetragen – im Check „Wie lief’s?“ dauert es 15 Sekunden. Ziel: ' + lo + '–' + hi + ' g pro Stunde.', eintragen: rad.min >= 90 });
    else out.push({ id: 'kh', titel: 'Kohlenhydrate', wert: gh + ' g/h', ton: gh >= lo ? 'green' : gh >= lo - 20 ? 'yellow' : 'red',
      sub: gh >= lo ? 'Im Zielbereich (' + lo + '–' + hi + ' g pro Stunde) – genau so am Renntag.' : 'Unter deinem Ziel (' + lo + '–' + hi + ' g pro Stunde). Der Darm lernt mit Übung – Schritt für Schritt (Training › Fueling).' });
    // 3 · Puls stabil
    const dec = C.decoupling_pct != null && isFinite(+C.decoupling_pct) ? +C.decoupling_pct : null;
    if (dec == null) out.push({ id: 'drift', titel: 'Puls stabil', wert: '–', ton: 'gray', sub: 'Braucht Puls und Leistung über die ganze Fahrt.' });
    else out.push({ id: 'drift', titel: 'Puls stabil', wert: (dec <= 0 ? '≤ 0' : nf(dec, 1)) + ' %', ton: dec < 5 ? 'green' : dec < 8 ? 'yellow' : 'red',
      sub: dec < 5 ? 'Puls und Leistung blieben beisammen – das Tempo hättest du halten können.' : 'Der Puls stieg bei gleicher Leistung (Entkopplung). Ursachen: Tempo zu hoch, zu wenig getrunken oder gegessen, Hitze.' });
    // 4 · Die ersten Laufkilometer
    const Z = (zielTempi() || []).find((x) => /^(tri|du|mehr)_/.test(x.key || '')), ziel = Z ? +Z.pace : null;
    const km = SL && Array.isArray(SL.km) ? SL.km.slice(0, 2).filter((k) => k && !k.teil && (+k.gp || +k.p) > 0) : [], erste = km.length ? km.reduce((s, k) => s + (+k.gp || +k.p), 0) / km.length : null;
    const schnitt = tempoLauf(lauf.G), tempo = erste || schnitt, wort = erste ? (km.length === 1 ? 'Der erste Kilometer war' : 'Die ersten zwei Kilometer waren') : 'Der Lauf war im Schnitt';
    if (!ziel) out.push({ id: 'lauf', titel: 'Laufstart', wert: tempo ? mmss(tempo) + ' /km' : '–', ton: 'gray', sub: 'Ohne Zielzeit kein Renntempo zum Vergleich – trag sie unter Rennen › Zielzeiten ein.', ziel: 'rennen/ziele' });
    else if (!tempo) out.push({ id: 'lauf', titel: 'Laufstart', wert: '–', ton: 'gray', sub: 'Ohne Strecke kein Tempo. Dein Renntempo: ' + mmss(ziel) + ' /km.' });
    else { const d = ziel - tempo; // positiv: schneller als das Renntempo
      out.push({ id: 'lauf', titel: 'Laufstart', wert: mmss(tempo) + ' /km', ton: d > 15 ? 'red' : d > 5 ? 'yellow' : 'green',
        sub: wort + (d > 5 ? ' ' + Math.round(d) + ' s pro km schneller als dein Renntempo (' + mmss(ziel) + ' /km). Im Rennen rächt sich das nach der Hälfte – geduldig loslaufen.' : ' nicht schneller als dein Renntempo (' + mmss(ziel) + ' /km) – geduldig, wie es sein soll.') }); }
    return out;
  }
  function generalprobeKarte(E, S, neu) {
    const P = sicher(() => koppelPaar(E)); if (!P) return null;
    const SL = E === P.lauf ? S : serie(P.lauf, neu), L = generalprobe(P, SL || null); if (!L.length) return null;
    const gruen = L.filter((x) => x.ton === 'green').length, mess = L.filter((x) => x.ton !== 'gray').length, rot = L.filter((x) => x.ton === 'red');
    const c = kart({ cls: 'tf-gp', farbe: rot.length ? 'red' : gruen === mess && mess ? 'green' : 'yellow', icon: 'i-flag', titel: P.rennen ? 'Renn-Check' : 'Generalprobe',
      sub: (P.rennen ? 'Rad und Lauf im Rennen' : 'Rad und Lauf direkt hintereinander') + ' · ' + (mess ? gruen + ' von ' + mess + ' im grünen Bereich' : 'noch ohne Werte') });
    c.id = 'ei-generalprobe'; c.dataset.ebene = 'offen'; // immer offen: nach einer Koppeleinheit ist das die Frage
    const ul = el('ul', { class: 'tf-gp-l' });
    L.forEach((x) => {
      const li = el('li', { class: 'tf-gp-z', 'data-gp': x.id, 'data-ton': x.ton },
        el('i', { class: 'tf-gp-punkt', style: 'background:var(--tf-' + x.ton + ')', 'aria-hidden': 'true' }),
        el('span', { class: 'tf-gp-t' }, el('b', { text: x.titel }), el('small', { text: x.sub.replace(/(\d) (%|g|s|min|h|km)(?=[\s.,;:)]|$)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2') })), // Zahl und Einheit bleiben zusammen, „68–76“ auch
        el('span', { class: 'tf-gp-w num', text: x.wert }));
      li.setAttribute('aria-label', x.titel + ': ' + x.wert + ' – ' + ({ green: 'im grünen Bereich', yellow: 'knapp daneben', red: 'deutlich daneben', gray: 'kein Wert' }[x.ton] || '') + '. ' + x.sub);
      if (x.eintragen && window.tfAblauf && !(A().coach && A().coach.an())) { const b = el('button', { type: 'button', class: 'tf-gym-link', id: 'gp-kh-los' }, 'Jetzt eintragen'); b.addEventListener('click', () => window.tfAblauf.nachherBlatt(P.rad.id)); li.querySelector('.tf-gp-t').appendChild(b); }
      if (x.ziel) { const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zielzeit eintragen'); b.addEventListener('click', () => T.geh(x.ziel)); li.querySelector('.tf-gp-t').appendChild(b); }
      ul.appendChild(li);
    });
    c.appendChild(ul);
    const andere = E === P.rad ? P.lauf : P.rad, b = el('button', { type: 'button', class: 'tf-gym-link' }, (E === P.rad ? 'Zum Lauf danach' : 'Zur Radfahrt davor'));
    b.addEventListener('click', () => T.geh((/^training\/buch\//.test(T.route() || '') ? 'training/buch/' : 'heute/einheit/') + andere.id));
    c.appendChild(el('p', { class: 'tf-gp-fuss' }, el('span', { text: rot.length ? rot.map((x) => x.titel).join(' und ') + ': das zuerst ändern.' : gruen === mess && mess === L.length ? 'Alles im grünen Bereich – genau so am Renntag.' : 'Grau fehlt eine Angabe – dann zählt die Ampel nicht.' }), ' ', b));
    return c;
  }

  /* ---------- Seite ---------- */
  let SEITE = null; // was gerade gezeigt wird: { E, S, IV, F, box, leiste, bau, fertig, VK }
  const kannVerlauf = (E) => !!(SEITE && SEITE.E === E && (hatV4(SEITE.S) || (SEITE.S && SEITE.S.bahnen)));
  function zeigeVerlauf(von, bis) { zeigeKapitel('verlauf'); requestAnimationFrame(() => { const v = SEITE && SEITE.VK; if (v && v._zeige) sicher(() => v._zeige(von, bis)); }); }
  // Karten eines Kapitels: am Handy untereinander, am Laptop breite Karten oben, der Rest in zwei Spalten, die sich unabhängig füllen
  function legen(P, L) {
    if (!BREIT || !BREIT.matches) { P.replaceChildren(...L); return; }
    const breite = L.filter((k) => k.matches('.tf-an-breit, .tf-ei-verl, .tf-ei-plan')), rest = L.filter((k) => !breite.includes(k)); if (rest.length < 2) { P.replaceChildren(...breite, ...rest); return; }
    const sp = [el('div', { class: 'tf-ei-sp' }), el('div', { class: 'tf-ei-sp' })], oben = breite.filter((k) => !k.matches('.tf-ei-plan')), unten = breite.filter((k) => k.matches('.tf-ei-plan')); P.replaceChildren(...oben, ...sp, ...unten);
    rest.forEach((k, i) => { const h0 = sp[0].offsetHeight, h1 = sp[1].offsetHeight; (h0 || h1 ? (h0 <= h1 ? sp[0] : sp[1]) : sp[i % 2]).appendChild(k); });
  }
  function kapitelInhalt(k) { // baut ein Kapitel beim ersten Antippen
    const S1 = SEITE; if (!S1.fertig.has(k)) S1.fertig.set(k, (sicher(S1.bau[k], []) || []).filter(Boolean)); return S1.fertig.get(k);
  }
  function zeigeKapitel(k, sprung) {
    const S1 = SEITE; if (!S1 || !S1.box.isConnected) return; if (!S1.bau[k]) k = 'ueberblick'; let L = kapitelInhalt(k); if (!L.length && k !== 'ueberblick') { k = 'ueberblick'; L = kapitelInhalt(k); }
    const neu = KAP.k !== k; KAP = { id: S1.E.id, k };
    if (S1.leiste) { S1.leiste.querySelectorAll('[role="tab"]').forEach((b) => { const an = b.dataset.kap === k; b.setAttribute('aria-selected', String(an)); b.tabIndex = an ? 0 : -1; if (an) S1.leiste.scrollTo({ left: b.offsetLeft - (S1.leiste.clientWidth - b.offsetWidth) / 2, behavior: sanft() }); }); S1.box.setAttribute('aria-labelledby', 'kap-' + k); }
    legen(S1.box, L); S1.box.dataset.kap = k;
    const oben = document.querySelector('.tf-oben'), rand = (oben ? oben.offsetHeight : 0) + (S1.leiste ? S1.leiste.offsetHeight : 0);
    if (sprung) requestAnimationFrame(() => { const n = document.getElementById(sprung); if (!n) return; const y = n.getBoundingClientRect().top + window.scrollY - rand - 12; window.scrollTo({ top: Math.max(0, y), behavior: sanft() }); });
    else if (neu && S1.leiste) { const y = S1.box.getBoundingClientRect().top + window.scrollY - rand - 8; if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y) }); } // klebt die Leiste schon oben, beginnt das neue Kapitel direkt darunter
  }
  function kapitelLeiste(K) {
    const n = el('div', { class: 'tf-kap', role: 'tablist', 'aria-label': 'Kapitel der Analyse' });
    K.forEach(([k, name]) => { const b = el('button', { type: 'button', role: 'tab', id: 'kap-' + k, 'data-kap': k, 'aria-controls': 'ei-kapitel', 'aria-selected': 'false' }, name); b.addEventListener('click', () => zeigeKapitel(k)); n.appendChild(b); });
    n.addEventListener('keydown', (ev) => { const i = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!i) return; ev.preventDefault(); const L = [...n.children], j = (L.findIndex((b) => b.getAttribute('aria-selected') === 'true') + i + L.length) % L.length; zeigeKapitel(L[j].dataset.kap); L[j].focus({ preventScroll: true }); });
    return n;
  }
  // Fürs Blatt nach dem Check „Wie lief’s?“ (ablauf.js): Urteil und die ersten Antworten – neu() meldet sich, wenn der Verlauf da ist
  function ergebnis(id, neu) {
    const E = sicher(() => holen(id)); if (!E || E.eigen) return null; const S = serie(E, neu), IV = ivVon(E, S), F = S === undefined ? null : sicher(() => fazitVon(E, S));
    return { E, laedt: S === undefined, u: urteil(E, IV, F), L: sicher(() => antworten(E, S, IV, F), []) || [] };
  }
  function render() {
    const box = $('#einheit-box'); if (!box) return;
    const route = T.route(), RI = T.routeInfo(route) || {}, id = RI.einheit, ziel = /^training\/buch\//.test(route || '') ? 'training/buch/' : 'heute/einheit/';
    const E = id ? sicher(() => holen(id)) : null;
    if (!E) { SEITE = null; T.kopf({ titel: 'Einheit', sub: '' }); box.replaceChildren(el('p', { class: 'tf-empty', text: 'Diese Einheit ist nicht (mehr) in deinen Daten – ältere Einheiten fallen nach 12 Monaten heraus.' })); return; }
    T.kopf({ titel: 'Analyse', sub: E.sp.name + ' · ' + tagText(E.B.date) });
    if (window.tfJahr && window.tfJahr.kopfQuelle) sicher(() => window.tfJahr.kopfQuelle()); // Version 69: „Garmin [Gerät]“ dieser Einheit
    const wieder = () => { if (T.route() === route) render(); }, S = serie(E, wieder);
    sicher(() => wetterHolen(E, wieder)); // Version 65: Wetter vor Ort – nur wenn eingeschaltet, einmal je Einheit
    const v4 = hatV4(S) && E.B.sport !== 'swim', schw = E.B.sport === 'swim', IV = ivVon(E, S), F = S === undefined || E.eigen ? null : sicher(() => fazitVon(E, S)); // das Fazit erst, wenn der Verlauf da ist (sonst fehlte ihm die Hälfte)
    const KT = sicher(() => korrekturTeil(E)), ktSpaeter = KT && KT.id === 'ei-band' && !(E.G && E.G.laufband); // Version 61: Zeit im Gym, Laufband – der Schalter für Läufe draußen steht unter dem Plan-Abgleich
    const P = el('div', { class: 'tf-kap-i', id: 'ei-kapitel', role: 'tabpanel' }); SEITE = { E, S, IV, F, box: P, leiste: null, bau: {}, fertig: new Map(), VK: null }; const S1 = SEITE;
    S1.bau.ueberblick = () => [ktSpaeter || E.B.sport !== 'kraft' ? null : KT, sicher(() => blickKarte(E, S, IV, F)), sicher(() => generalprobeKarte(E, S, wieder)) /* Version 68: Rad und Lauf hintereinander – vier Ampeln für den Renntag */,
      sicher(() => (window.tfPartner && window.tfPartner.einheitKarte ? window.tfPartner.einheitKarte(id) : null)) /* Version 63: Herz und Worte deines Partners */, sicher(() => weiterKarte(E, IV, F)), sicher(() => fazitKarte(E, F)),
      sicher(() => (window.tfAusdauer ? window.tfAusdauer.nachEinheit(E) : null)), E.B.sport !== 'kraft' && !ktSpaeter ? KT : null, sicher(() => planTeil(E, S)), ktSpaeter ? KT : null];
    if (IV) S1.bau.intervalle = () => IVM().kapitel(E, S, IV, { skala, zeige: v4 || (S && S.bahnen) ? zeigeVerlauf : null, oeffne });
    if (v4 || (schw && S && S.bahnen) || E.C || (S && S.strecke)) S1.bau.verlauf = () => {
      const VK = v4 ? sicher(() => verlaufNeu(E, S, ziel)) : schw ? sicher(() => schwimmVerlauf(E, S, IV)) : null; S1.VK = VK; const zeig = { _zeige: (a, b) => zeigeVerlauf(a, b) };
      return [VK || sicher(() => verlauf(E, S)), v4 ? sicher(() => erkenntnisKarte(E, S, zeig)) : sicher(() => sportErkenntnisKarte(E)), S && S.strecke && window.tfJahr && window.tfJahr.streckeKarte ? sicher(() => window.tfJahr.streckeKarte(E, S)) : null /* Version 69: die Strecke – an beiden Enden 500 m kürzer */, v4 ? sicher(() => steigungKarte(E, S, zeig)) : null, sicher(() => bedingungen(E, S))];
    };
    // Version 26: ist der Morgen danach schon da, zeigt „Was danach kam“ das Gemessene statt der Faustregel
    S1.bau.wirkung = () => [sicher(() => wirkung(E)), sicher(() => teKarte(E)), S1.bau.verlauf ? null : sicher(() => bedingungen(E, S)), sicher(() => danach(E, ziel)) || sicher(() => erholung(E)), sicher(() => konto(E))];
    S1.bau.vergleich = () => [sicher(() => vergleichTeil(E, ziel)), sicher(() => einordnung(E))];
    const TK = [sicher(() => kraftKarte(E)), sicher(() => technik(E)), sicher(() => leistungKarte(E)), S1.bau.verlauf || !schw && E.B.sport !== 'kraft' ? null : sicher(() => sportErkenntnisKarte(E))].filter(Boolean); if (TK.length) S1.bau.technik = () => TK;
    const K = KAPITEL.filter(([k]) => S1.bau[k]).map(([k, name]) => [k, k === 'technik' && E.B.sport === 'kraft' ? 'Übungen' : name]); S1.leiste = K.length > 1 ? kapitelLeiste(K) : null; if (KAP.id !== E.id) KAP = { id: E.id, k: 'ueberblick' };
    box.replaceChildren(el('div', { class: 'tf-ei' }, ...[sicher(() => held(E, S, IV, F)), S1.leiste, P, sicher(() => blaettern(E, ziel))].filter(Boolean)));
    if (S1.leiste) { const oben = document.querySelector('.tf-oben'); S1.leiste.style.top = (oben ? oben.offsetHeight : 0) + 'px'; }
    const sprung = KAP.sprung || null; zeigeKapitel(KAP.k, sprung);
  }
  const BREIT = window.matchMedia ? window.matchMedia('(min-width: 900px)') : null;
  if (BREIT && BREIT.addEventListener) BREIT.addEventListener('change', () => { if (/^(heute\/einheit|training\/buch)\/./.test(T.route() || '')) sicher(render); });
  T.seite('einheit', render);
  T.routen('heute/einheit', (id) => (/^[\w:.-]{1,48}$/.test(id) ? { seite: 'einheit', titel: 'Analyse', sub: 'Einheit', eltern: 'heute', einheit: id } : null));
  T.routen('training/buch', (id) => (/^[\w:.-]{1,48}$/.test(id) ? { seite: 'einheit', titel: 'Analyse', sub: 'Einheit', eltern: 'training/buch', einheit: id } : null)); // Version 26: aus dem Trainingsbuch
  T.zusatz('laufen', () => sicher(technikKarte)); // Version 62: „Deine Lauftechnik“ auf der Seite Laufen
  window.tfEinheit = { holen, leicht, alle, roh, tagesListe, zuPlan, befund, reizVon, anteile, render, minuten, kachel, effizienz, tempoLauf, tempoSchwimm, zeitpunkt, SPORT, dauer, tagText, kmText, morgenDanach,
    technikTeil, technikKurz, technikStand, technikKarte, zielTempi, wetter, teVon, fazitVon, wirkVon, serie, oeffne, zeigeKapitel, ivVon, ergebnis }; // Version 26: Bausteine fürs Trainingsbuch · Version 49: morgenDanach für die Tagesauswertung · Version 65: Wetter, Trainingseffekt, Fazit · Version 69: serie (Strecke auf Heute)
})();
