/* Dreiklang · Trainingsplan
   In vier Schritten zum Plan: Sportarten → Ziel → Zeit → Erfahrung. Daraus entstehen Phasen, Wochenumfänge und
   jeden Tag konkrete Einheiten mit Aufbau, Zielbereich und Begründung.
   Grundsätze (Quellen in der App): etwa 80 % locker (Seiler 2010), höchstens ~10 % mehr pro Woche und keine
   Sprünge (Gabbett 2016, Nielsen 2014), alle 3–4 Wochen leichter, Tapering 40–60 % weniger bei gleicher
   Intensität (Bosquet 2007), Kraft 1–2× pro Woche (Rønnestad & Mujika 2014), Fit & gesund nach WHO (Bull 2020). */
(function () {
  'use strict';
  const T = window.tfApp, S = window.tfSeiten;
  if (!T || !S) return;
  const { $, $$, el, nf, iso, hmin, mmss, col, rowsOf, heute, localDate, DAY, svgIco, setMsg } = T.ui;
  const sicher = (fn) => { try { return fn(); } catch (e) { console.error(e); return null; } };
  const { karte, dot } = S;
  const A = () => dash.app;
  const athlet = () => (rowsOf('athlet') || [])[0] || {};

  /* ---------- Datum ---------- */
  const tag = (d) => new Date(d + 'T00:00:00Z');
  const plus = (d, n) => iso(tag(d).getTime() + n * DAY);
  const wt = (d) => (tag(d).getUTCDay() + 6) % 7; // 0 = Montag
  const montag = (d) => plus(d, -wt(d));
  const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], WT_LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const dm = (d) => +d.slice(8, 10) + '.' + +d.slice(5, 7) + '.';
  const kw = (d) => { const t = tag(d); t.setUTCDate(t.getUTCDate() + 3 - ((t.getUTCDay() + 6) % 7)); const j = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return 1 + Math.round(((t - j) / DAY - 3 + ((j.getUTCDay() + 6) % 7)) / 7); };
  const zwischen = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const r5 = (m) => Math.max(5, Math.round(m / 5) * 5);
  const dauer = (m) => (m >= 60 ? hmin(m * 60) + ' h' : m + ' min');

  /* ---------- Sportarten, Vorlagen, Ziele ---------- */
  const SP = {
    laufen: { name: 'Laufen', icon: 'i-run', farbe: 'mint', garmin: 'run' },
    rad: { name: 'Rad', icon: 'i-bike', farbe: 'orange', garmin: 'bike' },
    schwimmen: { name: 'Schwimmen', icon: 'i-swim', farbe: 'blue', garmin: 'swim' },
    kraft: { name: 'Kraft', icon: 'i-dumbbell', farbe: 'purple', garmin: 'kraft' },
    mobil: { name: 'Pilates & Yoga', icon: 'i-lotus', farbe: 'teal', garmin: null },
    andere: { name: 'Andere Sportart', icon: 'i-body', farbe: 'gray', garmin: 'other' }, // Version 15: nur für eigene Einheiten
  };
  const AUSDAUER = ['schwimmen', 'rad', 'laufen'];
  const VORLAGEN = [['tri', 'Triathlon', ['schwimmen', 'rad', 'laufen', 'kraft']], ['lauf', 'Laufen', ['laufen', 'kraft']], ['rad', 'Radfahren', ['rad', 'kraft']], ['schwimmen', 'Schwimmen', ['schwimmen', 'kraft']], ['du', 'Duathlon', ['laufen', 'rad', 'kraft']], ['fit', 'Fit & gesund', ['laufen', 'kraft', 'mobil']]];
  const ZIELE = {
    rennen: ['Auf einen Wettkampf hin', 'Mit Datum: Phasen, Tapering und Renntempo', 'i-flag', 'pink'],
    schneller: ['Schneller werden', 'Mehr Tempo über deine Lieblingsstrecke', 'i-bolt', 'orange'],
    basis: ['Ausdauer aufbauen', 'Länger durchhalten, Grundlage verbessern', 'i-wave', 'blue'],
    fit: ['Fit und gesund bleiben', 'Nach WHO: Ausdauer, Kraft und Beweglichkeit', 'i-heart', 'green'],
  };
  const NIV = ['einsteiger', 'fortgeschritten', 'ambitioniert'];
  const NIV_TXT = {
    einsteiger: ['Einsteiger', 'Du fängst an oder trainierst noch nicht lange regelmäßig.'],
    fortgeschritten: ['Fortgeschritten', 'Du trainierst seit etwa einem Jahr regelmäßig.'],
    ambitioniert: ['Ambitioniert', 'Du trainierst seit Jahren strukturiert, mit Wettkampferfahrung.'],
  };
  const PHASE = {
    vorbereitung: ['Vorbereitung', 'gray', 'Allgemeine Fitness, Technik und Kraft – noch ohne harte Blöcke.'],
    grundlage: ['Grundlage', 'blue', 'Viel locker, der Umfang steigt langsam, dazu Kraft.'],
    aufbau: ['Aufbau', 'orange', 'Mehr Tempo und Rennspezifisches, Koppeleinheiten, Verpflegung üben.'],
    spitze: ['Spitze', 'red', 'Die härtesten Wochen – rennnah und konkret.'],
    taper: ['Tapering', 'teal', 'Umfang runter, Intensität halten: Die Müdigkeit geht, die Fitness bleibt.'],
    rennwoche: ['Rennwoche', 'mint', 'Kurz, locker, ein paar Steigerungen – viel Schlaf, nichts Neues.'],
    fit: ['Fit & gesund', 'green', 'Abwechslungsreich in Bewegung bleiben – locker, zügig und Kraft.'],
    test: ['Testwoche', 'purple', 'Leichtere Woche mit einem Test, der zeigt, was du gewonnen hast.'],
  };
  // Je Distanz: Zeitanteile der Ausdauer, maximale Länge der langen Einheit (min) nach Niveau, Koppeln
  const RENN = {
    tri_sprint: { anteil: { schwimmen: 0.22, rad: 0.43, laufen: 0.35 }, lang: { rad: [75, 100, 120], laufen: [50, 65, 75], schwimmen: [40, 50, 55] }, koppel: 'rad', koppelMin: 15, prio: ['rad', 'laufen'] },
    tri_od: { anteil: { schwimmen: 0.22, rad: 0.45, laufen: 0.33 }, lang: { rad: [105, 150, 180], laufen: [65, 85, 100], schwimmen: [45, 60, 65] }, koppel: 'rad', koppelMin: 20, prio: ['rad', 'laufen'] },
    tri_md: { anteil: { schwimmen: 0.2, rad: 0.48, laufen: 0.32 }, lang: { rad: [150, 210, 270], laufen: [90, 120, 140], schwimmen: [55, 65, 75] }, koppel: 'rad', koppelMin: 25, prio: ['rad', 'laufen'] },
    tri_ld: { anteil: { schwimmen: 0.18, rad: 0.52, laufen: 0.3 }, lang: { rad: [240, 330, 390], laufen: [120, 150, 180], schwimmen: [65, 80, 90] }, koppel: 'rad', koppelMin: 30, prio: ['rad', 'laufen'] }, // Version 24: lange Läufe bis 3 h, Rad bis 6,5 h
    lauf_5k: { lang: { laufen: [50, 70, 80] }, prio: ['laufen'] },
    lauf_10k: { lang: { laufen: [60, 85, 100] }, prio: ['laufen'] },
    lauf_hm: { lang: { laufen: [100, 125, 150] }, prio: ['laufen'] },
    lauf_m: { lang: { laufen: [150, 170, 195] }, prio: ['laufen'] },
    rad_ezf20: { lang: { rad: [90, 120, 150] }, prio: ['rad'] },
    rad_ezf40: { lang: { rad: [105, 150, 180] }, prio: ['rad'] },
    rad_r90: { lang: { rad: [150, 210, 240] }, prio: ['rad'] },
    rad_r180: { lang: { rad: [240, 330, 420] }, prio: ['rad'] },
    schwimmen_s400: { lang: { schwimmen: [40, 50, 60] }, prio: ['schwimmen'] },
    schwimmen_s1500: { lang: { schwimmen: [50, 60, 75] }, prio: ['schwimmen'] },
    schwimmen_ow38: { lang: { schwimmen: [70, 90, 100] }, prio: ['schwimmen'] },
    schwimmen_ow5: { lang: { schwimmen: [80, 100, 120] }, prio: ['schwimmen'] },
    mehr_du_s: { anteil: { rad: 0.5, laufen: 0.5 }, lang: { rad: [75, 100, 120], laufen: [50, 65, 75] }, koppel: 'rad', koppelMin: 15, prio: ['laufen', 'rad'] },
    mehr_du_std: { anteil: { rad: 0.55, laufen: 0.45 }, lang: { rad: [105, 150, 180], laufen: [70, 90, 105] }, koppel: 'rad', koppelMin: 20, prio: ['laufen', 'rad'] },
    mehr_aqua: { anteil: { schwimmen: 0.4, laufen: 0.6 }, lang: { schwimmen: [45, 55, 65], laufen: [50, 65, 75] }, koppel: 'schwimmen', koppelMin: 15, prio: ['laufen', 'schwimmen'] },
    mehr_swimrun: { anteil: { schwimmen: 0.45, laufen: 0.55 }, lang: { schwimmen: [50, 65, 75], laufen: [65, 85, 100] }, koppel: 'schwimmen', koppelMin: 20, prio: ['laufen', 'schwimmen'] },
  };
  // sinnvolle Wochenstunden je Ziel: [Einsteiger, Fortgeschritten, Ambitioniert] – mehr bringt für dieses Ziel kaum etwas
  const MAXH = { tri_sprint: [6, 8, 10], tri_od: [7, 10, 13], tri_md: [9, 12, 16], tri_ld: [11, 15, 22], lauf_5k: [4, 6, 8], lauf_10k: [5, 7, 9], lauf_hm: [6, 8, 11], lauf_m: [7, 10, 13], rad_ezf20: [6, 8, 12], rad_ezf40: [6, 9, 12], rad_r90: [6, 9, 12], rad_r180: [8, 11, 15], schwimmen_s400: [3, 4, 6], schwimmen_s1500: [4, 5, 8], schwimmen_ow38: [5, 7, 9], schwimmen_ow5: [5, 7, 10], mehr_du_s: [5, 7, 9], mehr_du_std: [6, 9, 12], mehr_aqua: [4, 6, 8], mehr_swimrun: [7, 10, 14], fit: [4, 6, 8], basis: [5, 9, 13], schneller: [5, 9, 13] };
  const MINH = { tri_ld: 8, tri_md: 6, tri_od: 4, lauf_m: 4, lauf_hm: 3, rad_r180: 6, schwimmen_ow5: 3, mehr_swimrun: 4, mehr_du_std: 4 };
  const distKey = (P) => P.ziel === 'rennen' && P.rsport && P.rdist ? P.rsport + '_' + P.rdist : null;
  /* ---------- Version 55: Profi-Modus ----------
     Für 17 bis 30 Stunden pro Woche – maximale Leistung über maximale Zeit. Die zusätzlichen Stunden sind fast alle locker:
     Bei Ironman-Athleten ging mehr Zeit im lockeren Bereich mit schnelleren Zeiten einher (Muñoz et al., IJSPP 2014; Neal et al.,
     J Sports Sci 2011). Dazu bis zu drei harte Einheiten pro Woche, Doppeltage, eine Blockwoche vor jeder Entlastung
     (Issurin, Sports Med 2010; mehr Last vor der Entlastung bringt mehr – solange sie nicht ins Übertraining kippt, Aubry et al.,
     Med Sci Sports Exerc 2014) und eine Laufbremse: Laufen wächst höchstens 8 % pro
     Belastungswoche ab deinem aktuellen Laufumfang (Nielsen et al., J Orthop Sports Phys Ther 2014) – was darüber hinausginge,
     fährt Rad. Darum nur mit Rad im Plan: 17 Stunden Laufen oder Schwimmen pro Woche wären kein Profi-, sondern ein Verletzungsplan. */
  const PROFI = {
    minH: 17, maxH: 30, block: 1.12, lauf: 0.08,
    cap: { tri_ld: 30, tri_md: 26, tri_od: 22, tri_sprint: 18, rad_r180: 28, rad_r90: 24, rad_ezf40: 20, rad_ezf20: 18, mehr_du_std: 22, mehr_du_s: 18, basis: 26, schneller: 22 },
    nmax: { laufen: 6, rad: 6, schwimmen: 5 }, typmin: { laufen: 50, rad: 90, schwimmen: 60 }, sessmax: { laufen: 90, rad: 210, schwimmen: 90 },
    lang: { laufen: 1, rad: 1.1, schwimmen: 1.1 }, // lange Einheiten: Rad und Schwimmen 10 % länger als „Ambitioniert“, Laufen nicht
    qt: { vorbereitung: 1, grundlage: 2, aufbau: 3, spitze: 3, taper: 2, rennwoche: 1, test: 1, fit: 1 },
    kraft: { vorbereitung: 2, grundlage: 2, aufbau: 1, spitze: 1, taper: 1, rennwoche: 0, test: 1, fit: 2 },
  };
  function profiMoeglich(P) { // Triathlon, Radsport, Duathlon – oder Grundlage/Tempo mit dem Rad als Hauptsportart bzw. mit allen drei Sportarten
    const S = (P && P.sporte) || [], E2 = AUSDAUER.filter((x) => S.includes(x));
    if (!E2.includes('rad')) return false;
    if (P.ziel === 'rennen') return P.rsport === 'tri' || P.rsport === 'rad' || (P.rsport === 'mehr' && /^du/.test(P.rdist || ''));
    if (P.ziel === 'basis' || P.ziel === 'schneller') return P.haupt === 'rad' || E2.length === 3;
    return false;
  }
  const profiAktiv = (P) => !!(P && P.profi) && profiMoeglich(P);

  /* =====================================================================
     Plan rechnen: Wochen mit Phase, Umfang und Entlastung
     ===================================================================== */
  function startMontag() { const h = localDate(); return wt(h) <= 2 ? montag(h) : plus(montag(h), 7); }
  function aktuellH() { // Ø Stunden der letzten 4 Wochen (ohne die laufende); nach einer Pause die letzten 8
    const W = (rowsOf('wochen') || []).filter((w) => !w.aktuell && w.woche < montag(localDate()));
    const mit = (n) => { const L = W.slice(-n); return L.length ? L.reduce((x, w) => x + (+w.gesamt_h || 0), 0) / L.length : null; };
    const v4 = mit(4); if (v4 == null) return null;
    return Math.round((v4 >= 0.5 ? v4 : mit(8) || 0) * 2) / 2;
  }
  function aktuellLauf() { // Version 55: Ø Laufstunden der letzten 4 abgeschlossenen Wochen – Start der Laufbremse im Profi-Modus
    const W = (rowsOf('wochen') || []).filter((w) => !w.aktuell && w.woche < montag(localDate())).slice(-4);
    return W.length ? Math.round((W.reduce((x, w) => x + (+w.lauf_h || 0), 0) / W.length) * 4) / 4 : null;
  }
  function rechnen(P) {
    const niv = Math.max(0, NIV.indexOf(P.niveau)), key = distKey(P), item = key ? tfDistanz(P.rsport, P.rdist) : null, pro = profiAktiv(P);
    const E = AUSDAUER.filter((s) => P.sporte.includes(s));
    let start = P.start || startMontag(), N;
    const rennen = !!(item && P.rdatum && P.rdatum >= start);
    if (rennen) { const rm = montag(P.rdatum); N = Math.round((tag(rm) - tag(start)) / (7 * DAY)) + 1; if (N > 52) { start = plus(rm, -51 * 7); N = 52; } N = Math.max(1, N); }
    else N = zwischen(P.wochen || 12, 4, 26);
    const W = Array.from({ length: N }, (_, i) => ({ i, start: plus(start, i * 7), phase: null, leicht: false, h: 0 }));
    // Phasen
    if (rennen) {
      const tw = Math.min(N, Math.max(1, Math.ceil((item.taper || 7) / 7)));
      const R = N - tw, spitze = R >= 10 ? 2 : R >= 5 ? 1 : 0, aufbau = Math.round((R - spitze) * (R > 20 ? 0.35 : 0.4));
      let grund = R - spitze - aufbau, vorb = 0;
      if (grund > 16) { vorb = grund - 12; grund = 12; }
      const seq = [].concat(Array(vorb).fill('vorbereitung'), Array(grund).fill('grundlage'), Array(aufbau).fill('aufbau'), Array(spitze).fill('spitze'), Array(tw - 1).fill('taper'), ['rennwoche']);
      W.forEach((w, i) => { w.phase = seq[i]; });
      // Gleiche Phasen wie in der Saison, wenn der Plan auf das A-Rennen zielt
      const sz = (rowsOf('saison') || [])[0];
      if (sz && sz.ziel_datum === P.rdatum && Array.isArray(sz.phasen)) W.forEach((w) => {
        const mitte = plus(w.start, 3), f = sz.phasen.find((x) => x.von <= mitte && x.bis >= mitte);
        if (f && PHASE[f.id] && f.id !== 'rennwoche') w.phase = f.id;
        if (f && (f.id === 'rennen' || f.id === 'rennwoche' || f.id === 'uebergang')) w.phase = 'rennwoche';
      });
      W[N - 1].phase = 'rennwoche';
    } else if (P.ziel === 'schneller' && E.length) {
      const g = Math.max(2, Math.round((N - 1) * 0.45));
      W.forEach((w, i) => { w.phase = i === N - 1 ? 'test' : i < g ? 'grundlage' : 'aufbau'; });
    } else if (P.ziel === 'basis' && E.length) W.forEach((w) => { w.phase = 'grundlage'; });
    else W.forEach((w) => { w.phase = 'fit'; });
    // Entlastung: nach 2 (Einsteiger) bzw. 3 Belastungswochen
    const zyklus = [3, 4].includes(P.rhythmus) ? P.rhythmus : niv === 0 ? 3 : 4, belastbar = new Set(['vorbereitung', 'grundlage', 'aufbau', 'fit']); // Version 12: Rhythmus wählbar (2:1 oder 3:1)
    let k = 0;
    W.forEach((w, i) => {
      if (!belastbar.has(w.phase)) { k = 0; return; }
      k++;
      const naechste = W[i + 1];
      if (k % zyklus === 0 && naechste && belastbar.has(naechste.phase)) w.leicht = true;
    });
    { let z = 0; W.forEach((w) => { if (w.leicht) { z += 1; w.lz = z; } }); } // Version 12: Nummer der Entlastungswoche (für Tests)
    // Umfang: Start bei deinem aktuellen Training, höchstens ~10 % mehr pro Belastungswoche
    const cap = pro ? PROFI.cap[key || P.ziel] || 22 : MAXH[key || P.ziel] ? MAXH[key || P.ziel][niv] : 10;
    const ziel = pro ? Math.min(Math.max(P.stunden, PROFI.minH), cap) : Math.min(P.stunden, cap);
    const boden = Math.min(ziel, [1.5, 2.5, 3.5][niv]);
    const h0 = zwischen(P.aktuell != null ? P.aktuell : ziel * [0.55, 0.7, 0.8][niv], boden, ziel);
    const rate = niv === 0 ? 0.08 : 0.1;
    let last = h0, spitzeH = h0, tIdx = 0;
    const taperN = W.filter((w) => w.phase === 'taper').length;
    W.forEach((w, i) => {
      if (w.phase === 'taper') { const f = taperN >= 2 ? [0.75, 0.6, 0.5][Math.min(2, tIdx)] : 0.7; w.h = spitzeH * f; w.taperIdx = tIdx++; }
      else if (w.phase === 'rennwoche') w.h = spitzeH * (taperN >= 2 ? 0.4 : taperN === 1 ? 0.5 : 0.6);
      else if (w.phase === 'test') w.h = last * 0.7;
      else if (w.leicht) w.h = last * 0.65;
      else if (w.phase === 'spitze') { w.h = Math.min(ziel, last * 1.04); last = w.h; }
      else {
        w.h = i === 0 ? h0 : Math.min(ziel, last * (1 + rate)); last = w.h;
        // Version 55: Profi – die letzte Belastungswoche vor einer Entlastung wird zur Blockwoche (+12 %, höchstens 15 % über deiner Zeit),
        // aber erst, wenn der normale Umfang deine Zeit erreicht hat – während des Anstiegs wäre ein Block ein zweiter Sprung
        const nx = W[i + 1];
        if (pro && nx && nx.leicht && ['grundlage', 'aufbau'].includes(w.phase) && w.h >= ziel - 0.25 && W.slice(0, i).some((x) => x.leicht)) { w.block = true; w.basisH = Math.round(w.h * 4) / 4; w.h = Math.min(ziel * 1.15, PROFI.maxH, w.h * PROFI.block); }
      }
      if (!['taper', 'rennwoche', 'test'].includes(w.phase) && !w.leicht) spitzeH = Math.max(spitzeH, w.basisH || w.h);
      w.h = Math.round(w.h * 4) / 4;
    });
    // Version 55: Laufbremse im Profi-Modus – Laufminuten pro Woche wachsen höchstens 8 % pro Belastungswoche ab deinem aktuellen Laufumfang
    let laufStart = null;
    if (pro && E.includes('laufen')) {
      const r0 = aktuellLauf(), ant = (RENN[key] && RENN[key].anteil && RENN[key].anteil.laufen) || (P.haupt === 'laufen' ? 0.5 : 0.3);
      laufStart = Math.max(90, r0 != null ? r0 * 60 : h0 * 60 * ant * 0.85);
      let lastL = laufStart, peakL = laufStart, tI = 0;
      W.forEach((w, i) => {
        if (w.phase === 'taper') w.laufMax = peakL * (taperN >= 2 ? [0.75, 0.6, 0.5][Math.min(2, tI++)] : 0.7);
        else if (w.phase === 'rennwoche') w.laufMax = peakL * 0.5;
        else if (w.phase === 'test' || w.leicht) w.laufMax = lastL * 0.7;
        else { w.laufMax = i === 0 ? lastL : lastL * (1 + PROFI.lauf); lastL = w.laufMax; peakL = Math.max(peakL, lastL); }
        w.laufMax = Math.round(w.laufMax / 5) * 5;
      });
    }
    // Woche innerhalb der Phase (für Steigerungen der Intervalle)
    W.forEach((w, i) => { let n = 0; for (let j = i - 1; j >= 0 && W[j].phase === w.phase; j--) if (!W[j].leicht) n++; w.wp = n; });
    const hinweise = [];
    if (P.stunden > cap) hinweise.push((pro ? 'Für dieses Ziel plant der Profi-Modus bis ' : 'Für dieses Ziel plant Dreiklang bis ') + nf(cap, 0) + ' h pro Woche – mehr Umfang bringt hier wenig zusätzlich. Die übrige Zeit ist gute Erholung.');
    if (pro) {
      const nB = W.filter((w) => w.block).length, maxB = Math.max(0, ...W.filter((w) => w.block).map((w) => w.h));
      if (nB) hinweise.push(nB + (nB === 1 ? ' Blockwoche' : ' Blockwochen') + ' mit bis zu ' + nf(maxB, 1) + ' h – plane dafür etwas mehr Zeit ein, etwa freie Tage oder ein Trainingslager. Danach folgt immer eine Entlastungswoche.');
      const erreicht = W.findIndex((w) => !w.leicht && (w.basisH || w.h) >= ziel - 0.25);
      if (h0 < ziel - 0.25) hinweise.unshift(erreicht >= 0 ? 'Profi-Modus: Der Umfang steigt von ' + nf(h0, 1) + ' h auf ' + nf(ziel, 1) + ' h pro Woche – erreicht in Woche ' + (erreicht + 1) + '. Schneller wäre riskanter: Mehr als etwa 10 % pro Woche erhöht das Verletzungsrisiko.' : 'Profi-Modus: Bis zum Rennen reicht die Zeit nicht ganz bis ' + nf(ziel, 1) + ' h – der Umfang steigt bis ' + nf(Math.max(...W.map((w) => w.basisH || w.h)), 1) + ' h, höchstens etwa 10 % pro Woche.');
      if (laufStart != null) hinweise.push('Laufbremse: Laufen wächst höchstens 8 % pro Belastungswoche, ab deinen ' + nf(laufStart / 60, 1) + ' h pro Woche. Was darüber hinausginge, fährt Rad.');
    }
    if (key && MINH[key] && P.stunden < MINH[key]) hinweise.push('Für ' + item.lang + ' sind ' + nf(P.stunden, 1) + ' h pro Woche sehr knapp – realistisch sind eher ' + MINH[key] + ' h oder mehr. Der Plan nutzt deine Zeit so gut es geht.');
    if (rennen && N < 6) hinweise.push('Bis zum Rennen bleiben nur ' + N + ' Wochen – genug, um frisch an den Start zu gehen, aber kaum Zeit für Aufbau.');
    const maxW = Math.max(...W.map((w) => w.h));
    if (ziel - maxW > 0.75 && !hinweise.length) hinweise.push('Von ' + nf(h0, 1) + ' h steigt der Umfang bis ' + nf(maxW, 1) + ' h pro Woche – ein schnellerer Anstieg würde das Verletzungsrisiko erhöhen.');
    const stand = pro ? (NIV.includes(P.stand) ? P.stand : 'ambitioniert') : NIV[niv]; // Version 56: dein Trainingsstand für die Prognose – im Profi-Modus unabhängig vom Plan
    return { P, niv, key, item, rennen, start, N, W, ziel, h0, cap, hinweise, E, profi: pro, laufStart, stand };
  }

  /* =====================================================================
     Eine Woche zusammenstellen: Einheiten wählen, Dauer verteilen, auf Tage legen
     ===================================================================== */
  const QT = { vorbereitung: [0, 1, 1], grundlage: [0, 1, 2], aufbau: [1, 2, 2], spitze: [1, 2, 3], taper: [1, 1, 2], rennwoche: [1, 1, 1], test: [1, 1, 1], fit: [0, 1, 1] };
  const TYPMIN = { laufen: [30, 45, 45], rad: [55, 75, 80], schwimmen: [40, 50, 50] };
  const MINMIN = { laufen: [20, 30, 30], rad: [40, 45, 50], schwimmen: [30, 35, 35] };
  const NMAX = { laufen: [4, 5, 6], rad: [3, 4, 4], schwimmen: [2, 3, 4] };
  const SESSMAX = { laufen: [60, 75, 90], rad: [90, 120, 150], schwimmen: [45, 60, 75] }; // längste normale (nicht lange) Einheit
  // Anteil der langen Einheit am Wochenumfang der Sportart – lange Rennen brauchen längere lange Einheiten
  function langAnteil(x, key) {
    const k = key || '';
    if (x === 'rad') return /ld|r180/.test(k) ? 0.45 : /md|r90|du_std/.test(k) ? 0.4 : 0.36;
    if (x === 'laufen') return /_m$|ld/.test(k) ? 0.42 : /hm|md|swimrun/.test(k) ? 0.38 : 0.34;
    return /ld|ow/.test(k) ? 0.42 : 0.38;
  }
  // Version 24: lange Einheiten dürfen länger – die Bibliothek erklärt bis 3 h Laufen und 6 h Rad; der Feinschliff setzt eigene Grenzen (P.langMax)
  const LANG_STD = { basis: { laufen: [75, 105, 140], rad: [150, 210, 300], schwimmen: [45, 65, 80] }, schneller: { laufen: [70, 100, 130], rad: [120, 180, 240], schwimmen: [45, 60, 70] }, fit: { laufen: [50, 70, 90], rad: [90, 130, 160], schwimmen: [40, 50, 60] } };
  const LANG_MAX = { laufen: [45, 240], rad: [60, 420], schwimmen: [30, 120] }; // Spanne für „Längste Einheit“ im Feinschliff (min)
  // Mindestdauer harter Einheiten (min), damit Einlaufen, Hauptteil und Auslaufen hineinpassen
  const QMIN = { laufen: { schwelle: 50, vo2: 45, renntempo: 50, fahrtspiel: 40, test: 45 }, rad: { sweetspot: 60, schwelle: 70, vo2: 60, renntempo: 70, kadenz_q: 45, test: 60 }, schwimmen: { css: 45, sprint: 45, test: 40 } };
  const RW_CAP = { laufen: 40, rad: 60, schwimmen: 40 }; // Rennwoche: kurz und knackig
  const LEG = { swim: 'schwimmen', bike: 'rad', run: 'laufen' };
  function wocheBauen(PL, i) {
    const P = PL.P, w = PL.W[i], niv = PL.niv, E = PL.E, R = PL.key ? RENN[PL.key] : null, pro = !!PL.profi;
    const ph = w.phase, leicht = w.leicht, tage = (P.tage || []).slice().sort((a, b) => a - b), tageN = tage.length || 7;
    const nmax = (x) => (pro ? PROFI.nmax[x] : NMAX[x][niv]), typmin = (x) => (pro ? PROFI.typmin[x] : TYPMIN[x][niv]), sessmax = (x) => (pro ? PROFI.sessmax[x] : SESSMAX[x][niv]); // Version 55
    const ES = [];
    let min = Math.round(w.h * 60);
    // Pilates & Yoga
    if (P.sporte.includes('mobil')) {
      const m = Number.isInteger(P.mobilN) ? zwischen(P.mobilN, 0, 4) : !E.length || leicht || ph === 'taper' ? 2 : 1; // Version 12: Anzahl wählbar
      for (let j = 0; j < m; j++) ES.push({ sport: 'mobil', typ: mobilTyp(j, i, P, ph), min: 20, hart: 0, nr: j });
      min -= m * 20;
    }
    // Kraft
    if (P.sporte.includes('kraft')) {
      let k, dk;
      if (!E.length) { // reiner Kraftplan: 2–4 Einheiten à 30–60 min, passend zur Zeit
        k = Number.isInteger(P.kraftN) ? zwischen(P.kraftN, 1, 5) : zwischen(tageN - (P.sporte.includes('mobil') ? 1 : 0), 2, 4); // Version 12: Anzahl wählbar
        while (k > 2 && min / k < 30) k--;
        dk = r5(zwischen(min / k, 25, 60));
      } else {
        const T0 = { vorbereitung: 2, grundlage: 2, aufbau: 1, spitze: 1, taper: 1, rennwoche: 0, test: 1, fit: 2 };
        k = P.ziel === 'fit' ? 2 : (T0[ph] != null ? T0[ph] : 1);
        if (niv === 2 && ph === 'aufbau' && w.h >= 9) k = 2;
        if (pro) k = PROFI.kraft[ph] != null ? PROFI.kraft[ph] : 1; // Version 55: Profi – zwei Krafteinheiten in Vorbereitung und Grundlage, sonst eine
        if (Number.isInteger(P.kraftN) && ph !== 'rennwoche') k = zwischen(P.kraftN, 0, 3); // Version 12: deine Wahl, Entlastung und Taper kürzen weiter
        if (leicht) k = Math.min(k, 1);
        if (ph === 'taper' && w.taperIdx > 0) k = 0;
        dk = ph === 'taper' ? 25 : [30, 35, 40][niv];
        if (min - k * dk < 30 * E.length) k = Math.min(k, 1); // Ausdauer geht vor
      }
      for (let j = 0; j < k; j++) ES.push({ sport: 'kraft', typ: kraftTyp(j, k, i, PL, w), min: ph === 'taper' ? Math.min(dk, 25) : dk, hart: 1, nr: j });
      min -= k * dk;
    }
    // Ausdauer
    if (E.length && min > 0) {
      const pflicht = PL.item ? [...new Set(PL.item.legs.map((l) => LEG[l.typ]).filter(Boolean))].filter((x) => E.includes(x)) : [];
      const haupt = R ? R.prio.filter((x) => E.includes(x)) : E.includes(P.haupt) ? [P.haupt] : [];
      const ant = {};
      if (R && R.anteil) E.forEach((x) => { ant[x] = R.anteil[x] || 0.12; });
      else if (haupt.length) { const hA = P.ziel === 'fit' ? 0.5 : 0.68; E.forEach((x) => { ant[x] = x === haupt[0] ? (E.length === 1 ? 1 : hA) : (1 - hA) / (E.length - 1); }); } // fit: mehr Abwechslung
      else E.forEach((x) => { ant[x] = { laufen: 1, rad: 1.25, schwimmen: 0.8 }[x]; });
      const sum = Object.values(ant).reduce((x, y) => x + y, 0), ms = {}, n = {};
      E.forEach((x) => { ms[x] = (min * ant[x]) / sum; });
      // Version 55: Laufbremse – was über die erlaubten Laufminuten ginge, fährt Rad (mit Schwimmen im Plan: 80 % Rad, 20 % Schwimmen)
      if (pro && w.laufMax != null && ms.laufen > w.laufMax) {
        const ueber = ms.laufen - w.laufMax, rad = E.includes('rad'), sw = E.includes('schwimmen');
        ms.laufen = w.laufMax; if (rad) ms.rad += sw ? ueber * 0.8 : ueber; if (sw) ms.schwimmen += rad ? ueber * 0.2 : ueber;
        w.laufGebremst = Math.round(ueber);
      }
      // fit ohne Rennen: jede gewählte Sportart mindestens einmal pro Woche, wenn die Zeit dafür reicht
      const alle = P.ziel === 'fit' && E.length > 1 && E.reduce((x, y) => x + MINMIN[y][niv], 0) <= min;
      if (alle) E.forEach((x) => { const fehlt = MINMIN[x][niv] - ms[x]; if (fehlt > 0) { const z = E.slice().sort((a, b) => ms[b] - ms[a])[0]; if (z !== x && ms[z] - fehlt >= MINMIN[z][niv]) { ms[z] -= fehlt; ms[x] += fehlt; } } });
      const muss = (x) => pflicht.includes(x) || haupt.includes(x) || E.length === 1 || alle;
      const proSport = niv === 2 ? 99 : tageN; // höchstens einmal pro Tag dieselbe Sportart (außer Ambitionierte)
      E.forEach((x) => { n[x] = ms[x] < MINMIN[x][niv] ? (muss(x) ? 1 : 0) : zwischen(Math.round(ms[x] / typmin(x)), 1, Math.min(nmax(x), proSport)); });
      if (ph === 'rennwoche') E.forEach((x) => { n[x] = Math.max(1, Math.min(n[x], x === (haupt[0] || E[0]) ? [2, 3, 3][niv] : [1, 1, 2][niv])); });
      const maxE = pro ? Math.round(tageN * 2.5) : niv === 0 ? tageN : Math.round(tageN * (niv === 1 ? 1.5 : 2.1)); // Version 55: Profi – Doppeltage sind normal
      const anz = () => E.reduce((x, y) => x + n[y], 0);
      while (anz() > maxE) { const x = E.filter((y) => n[y] > 1).sort((a, b) => n[b] - n[a] || (muss(a) ? 1 : -1))[0]; if (!x) break; n[x]--; }
      E.forEach((x) => { if (!n[x] && ms[x]) { const z = haupt.find((y) => n[y]) || E.find((y) => n[y]); if (z) ms[z] += ms[x]; ms[x] = 0; } });
      // Qualität: wie viele harte Einheiten diese Woche?
      let q = (P.ziel === 'rennen' && PL.rennen) || P.ziel === 'schneller' ? (QT[ph] || [0, 1, 1])[niv] : P.ziel === 'basis' ? [0, 0, 1][niv] : QT.fit[niv];
      if (P.ziel === 'schneller' && ph === 'grundlage') q = Math.max(q, 1);
      if (pro) q = PROFI.qt[ph] != null ? PROFI.qt[ph] : 2; // Version 55: Profi – bis zu drei harte Einheiten, auch in der Grundlage zwei
      if ((P.ziel === 'fit' || P.ziel === 'basis') && niv === 0 && i < 4) q = 0;
      if (leicht) q = Math.max(0, q - 1);
      const koppelOk = R && R.koppel && E.includes(R.koppel) && E.includes('laufen') && ['aufbau', 'spitze'].concat(niv === 2 ? ['grundlage'] : []).concat(w.taperIdx === 0 ? ['taper'] : []).includes(ph) && !(leicht && niv === 0);
      // Minuten je Sportart: eine lange Einheit (1,5–2× so lang wie die übrigen), ggf. ein Koppellauf, der Rest gleichmäßig
      E.forEach((x) => {
        if (!n[x]) return;
        const wunsch = P.langMax && Number.isFinite(+P.langMax[x]) ? zwischen(Math.round(+P.langMax[x]), LANG_MAX[x][0], LANG_MAX[x][1]) : null; // Version 24: eigene Obergrenze aus dem Feinschliff
        const cap00 = R && R.lang[x] ? R.lang[x][niv] : (LANG_STD[P.ziel] || LANG_STD.fit)[x][niv];
        const cap0 = wunsch || (pro ? Math.min(LANG_MAX[x][1], Math.round((cap00 * PROFI.lang[x]) / 5) * 5) : cap00); // Version 55: Profi – Rad und Schwimmen 10 % länger
        const cap = leicht ? cap0 * 0.7 : ph === 'taper' ? cap0 * (w.taperIdx === 0 ? 0.65 : 0.5) : cap0;
        const langOk = !['rennwoche', 'test'].includes(ph) && (muss(x) || (!haupt.length && x === E[0]));
        let slots = n[x];
        const koppel = x === 'laufen' && koppelOk && slots >= 2 ? r5(Math.min(ms[x] * 0.25, (R.koppelMin || 20) * (niv === 0 ? 0.8 : 1) * (leicht ? 0.7 : 1) * (ph === 'taper' ? 0.7 : 1))) : 0;
        if (koppel) slots--;
        const rest = ms[x] - koppel;
        let lang = 0, je = 0;
        for (;;) {
          if (langOk && slots >= 2) {
            lang = Math.max(MINMIN[x][niv] + 10, Math.min(cap, rest * Math.max(langAnteil(x, PL.key), 1.3 / slots)));
            // Version 24: eine gewünschte Länge bekommt Vorrang – die übrigen Einheiten behalten nur ihr Minimum
            if (wunsch && !['rennwoche', 'test'].includes(ph)) lang = Math.max(lang, Math.min(cap, rest - (slots - 1) * MINMIN[x][niv]));
            je = (rest - lang) / (slots - 1);
          }
          else if (langOk && slots === 1 && n[x] >= 2) { lang = Math.min(Math.max(cap, MINMIN[x][niv]), rest); je = 0; }
          else { lang = 0; je = rest / slots; }
          if (je && je < Math.max(MINMIN[x][niv], typmin(x) * 0.85) && slots > (lang ? 2 : 1)) { slots--; continue; } // lieber weniger, dafür sinnvolle Einheiten
          break;
        }
        if (lang && je > lang * 0.8) je = lang * 0.8; // die lange Einheit bleibt die längste
        je = Math.min(je, sessmax(x));
        if (ph === 'rennwoche') je = Math.min(je, RW_CAP[x]);
        if (lang) ES.push({ sport: x, typ: 'lang', min: r5(lang), hart: 2, lang: true });
        if (koppel) ES.push({ sport: 'laufen', typ: 'koppel', min: koppel, hart: 1, nach: R.koppel });
        const anzahl = slots - (lang ? 1 : 0);
        for (let j = 0; j < anzahl; j++) ES.push({ sport: x, typ: 'locker', min: r5(Math.max(MINMIN[x][niv] * (ph === 'rennwoche' ? 0.7 : 1), je)), hart: 0, nr: j });
      });
      // Qualität verteilen: Rennen nach Disziplin-Priorität, sonst nur die Hauptsportart; Schwimmen bekommt eine Schwelleneinheit extra
      const prio = R ? haupt.filter((x) => x !== 'schwimmen' || E.length === 1) : haupt.length ? haupt : [E[0]];
      for (let round = 0; round < 3 && q > 0; round++) prio.forEach((x) => {
        if (q <= 0) return;
        const frei = ES.filter((e) => e.sport === x && e.typ === 'locker');
        const schon = ES.filter((e) => e.sport === x && e.q).length;
        if (!frei.length || schon >= (x === 'laufen' && niv === 0 ? 1 : 2) || frei.length < (round === 0 ? 1 : 2)) return;
        const e = frei[frei.length - 1];
        e.q = true; e.typ = qualTyp(x, ph, schon, PL); e.hart = ['fahrtspiel', 'kadenz_q'].includes(e.typ) ? 1 : 2; q--;
        mindestens(ES, e, x, niv, ph);
      });
      if (E.includes('schwimmen') && !(E.length === 1 && ES.some((e) => e.sport === 'schwimmen' && e.q))) {
        const fr = ES.filter((e) => e.sport === 'schwimmen' && e.typ === 'locker');
        if (fr.length >= (niv === 2 ? 1 : 2) && ph !== 'vorbereitung' && (ph !== 'grundlage' || niv > 0) && P.ziel !== 'fit' && !(leicht && niv === 0)) {
          const e = fr[fr.length - 1]; e.q = true;
          if (ph === 'rennwoche') { e.typ = 'opener'; e.hart = 0; } else { e.typ = ph === 'spitze' && PL.key && /s400|sprint|aqua/.test(PL.key) ? 'sprint' : 'css'; e.hart = 2; mindestens(ES, e, 'schwimmen', niv, ph); }
        }
      }
      // Steigerungen im lockeren Lauf; Einsteiger ohne Laufbasis: Laufen und Gehen
      const lauf = ES.filter((e) => e.sport === 'laufen' && e.typ === 'locker');
      if (lauf.length && !leicht && (niv > 0 || i >= 4) && !['rennwoche', 'taper'].includes(ph)) lauf[0].typ = 'steiger';
      if (niv === 0 && (P.aktuell == null || P.aktuell < 1.5) && i < 6 && !(PL.key && /hm|_m$|md|ld/.test(PL.key))) ES.forEach((e) => { if (e.sport === 'laufen' && ['locker', 'steiger', 'lang'].includes(e.typ)) { e.typ = 'laufgehen'; e.hart = e.lang ? 1 : 0; } });
      const radL = ES.filter((e) => e.sport === 'rad' && e.typ === 'locker');
      if (radL.length >= 2 && i % 2 === 0) radL[0].typ = 'kadenz';
      const sw = ES.filter((e) => e.sport === 'schwimmen' && e.typ === 'locker');
      sw.forEach((e, j) => { e.typ = j === 1 && niv > 0 && PL.key && /ld|md|ow|swimrun/.test(PL.key) ? 'ausdauer' : 'technik'; });
      if (ph === 'rennwoche') ES.forEach((e) => { if (e.q && e.sport !== 'schwimmen') { e.typ = 'opener'; e.hart = 0; e.min = Math.min(e.min, RW_CAP[e.sport] || 40); } });
      variieren(ES, PL, i, w); // Version 24: Abwechslung – Schwester-Einheiten, Technik, Regeneration, lange Einheiten mit Charakter
      if (pro && w.laufMax != null) { // Version 55: Runden und Mindestdauern dürfen die Laufbremse nicht überschreiten – lockere Läufe geben ab
        let zuviel = ES.filter((e) => e.sport === 'laufen').reduce((x, e) => x + e.min, 0) - w.laufMax;
        ES.filter((e) => e.sport === 'laufen' && !e.q && !e.lang && e.typ !== 'koppel').sort((a, b) => b.min - a.min).forEach((e) => { if (zuviel <= 0) return; const ab = Math.min(Math.ceil(zuviel / 5) * 5, e.min - MINMIN.laufen[niv]); if (ab > 0) { e.min -= ab; zuviel -= ab; } });
      }
    }
    // Version 12: Leistungstests – am Ende jeder zweiten Entlastungswoche, ausgeruht (Rad: 20 min, Laufen: 5 km, Schwimmen: CSS)
    if (P.tests && leicht && E.length && ['vorbereitung', 'grundlage', 'aufbau', 'fit'].includes(ph) && (w.lz || 0) % 2 === 1) {
      const hs = (R ? R.prio.find((x) => E.includes(x)) : null) || (E.includes(P.haupt) ? P.haupt : E[0]);
      const t = ES.filter((e) => e.sport === hs && ['locker', 'technik', 'kadenz', 'steiger', 'regeneration', 'lauf_abc', 'beine', 'zugkraft'].includes(e.typ)).pop();
      if (t) { t.typ = 'test'; t.hart = 2; t.q = true; mindestens(ES, t, hs, niv, ph); }
    }
    // Test zum Abschluss (Ziel „schneller“)
    if (ph === 'test') { const h = ES.find((e) => e.sport === (P.haupt || E[0]) && e.q) || ES.find((e) => e.sport === (P.haupt || E[0])); if (h) { h.typ = 'test'; h.hart = 2; h.q = true; mindestens(ES, h, h.sport, niv, ph); } }
    return { w, ES: platzieren(ES, PL, tage, i) };
  }
  function mindestens(ES, e, x, niv, ph) { // harte Einheit auf ihre Mindestdauer bringen, Zeit von lockeren Einheiten nehmen
    const soll = Math.round(((QMIN[x] || {})[e.typ] || 0) * (niv === 0 ? 0.85 : 1) * (ph === 'taper' ? 0.8 : 1));
    if (!soll || e.min >= soll) return;
    let fehlt = soll - e.min; e.min = r5(soll);
    ES.filter((y) => y.sport === x && y.typ === 'locker' && y !== e).forEach((y) => { const ab = Math.min(fehlt, Math.max(0, y.min - MINMIN[x][niv])); y.min = r5(y.min - ab); fehlt -= ab; });
  }
  /* ---------- Version 24: Abwechslung ----------
     Dieselbe Phase, aber nicht jede Woche dieselbe Einheit: Harte Einheiten wechseln sich mit ihrer Schwester ab
     (Schwelle ↔ Cruise-Intervalle, VO2max ↔ Hügel, Sweet Spot ↔ Kraftausdauer am Berg …), lockere Einheiten bekommen
     Technik oder Regeneration, lange Einheiten einen Charakter (Rennblöcke, schnelles Ende, hügelig). Alles ist aus
     Wochennummer und Woche-in-Phase abgeleitet, damit der Plan beim Neuzeichnen stabil bleibt. */
  const V_ALT = {
    laufen: { schwelle: 'cruise', vo2: 'huegel', renntempo: 'tempowechsel', fahrtspiel: 'progressiv' },
    rad: { sweetspot: 'berg', schwelle: 'ueber_unter', vo2: 'sprint', renntempo: 'aero', kadenz_q: 'tempo' },
    schwimmen: { css: 'pyramide', sprint: 'tempowechsel' },
  };
  function variieren(ES, PL, i, w) {
    const ph = w.phase, wp = w.wp || 0, niv = PL.niv, k = PL.key || '', leicht = !!w.leicht;
    if (['rennwoche', 'test', 'taper'].includes(ph)) return;
    const lang = /hm|_m$|md|ld|r90|r180|ow|swimrun|du_std/.test(k), tri = /^tri_|du_|swimrun|aqua/.test(k), zeitfahren = tri || /ezf|r90|r180/.test(k);
    // harte Einheiten: in ungeraden Phasenwochen die Schwester, die zweite harte Einheit alle drei Wochen
    ES.filter((e) => e.q && !e.lang && e.typ !== 'test' && e.typ !== 'opener').forEach((e, n) => {
      const alt = (V_ALT[e.sport] || {})[e.typ]; if (!alt) return;
      if (alt === 'aero' && !zeitfahren) return;
      if (alt === 'sprint') { if (wp % 3 === 2 && !leicht) e.typ = alt; return; } // Antritte nur jede dritte Woche
      if (wp % 2 === 1 || (n > 0 && wp % 3 === 0)) e.typ = alt;
    });
    if (ph === 'spitze' && tri) ES.filter((e) => e.sport === 'schwimmen' && e.q && !e.lang && e.typ !== 'test').forEach((e) => { if (wp % 2 === 1) e.typ = 'rennsim'; });
    // lange Einheiten mit Charakter
    ES.filter((e) => e.lang).forEach((e) => {
      if (e.sport === 'laufen') {
        if (['aufbau', 'spitze'].includes(ph) && lang && !leicht) e.typ = wp % 3 === 1 ? 'lang_renn' : wp % 3 === 2 ? 'lang' : 'lang_progressiv';
        else if (ph === 'grundlage' && niv > 0 && wp % 3 === 2 && !leicht) e.typ = 'lang_progressiv';
      }
      if (e.sport === 'rad') {
        if (['aufbau', 'spitze'].includes(ph) && lang && !leicht) e.typ = wp % 3 === 1 ? 'lang_renn' : wp % 3 === 2 ? 'lang_berg' : 'lang';
        else if (['grundlage', 'vorbereitung'].includes(ph) && niv > 0 && wp % 2 === 1 && !leicht) e.typ = 'lang_berg';
      }
    });
    // lockere Einheiten: Technik, Regeneration, ab und zu ein Progressionslauf oder Tempo
    const hatLang = ES.some((x) => x.lang), qN = (sp) => ES.filter((x) => x.q && x.sport === sp).length;
    ES.filter((e) => e.sport === 'laufen' && e.typ === 'locker').forEach((e, j) => {
      const r = (i + j) % 4;
      if (r === 1 && (niv > 0 || i >= 4) && e.min >= 35) e.typ = 'lauf_abc';
      else if (r === 2 && e.min <= 45 && (hatLang || qN('laufen') >= 2)) e.typ = 'regeneration';
      else if (r === 3 && niv > 0 && e.min >= 50 && !leicht && qN('laufen') < 2 && ['grundlage', 'aufbau'].includes(ph)) { e.typ = 'progressiv'; e.hart = 1; }
    });
    ES.filter((e) => e.sport === 'rad' && e.typ === 'locker').forEach((e, j) => {
      const r = (i + j) % 3;
      if (r === 1 && e.min <= 60 && hatLang) e.typ = 'regeneration';
      else if (r === 2 && niv > 0 && e.min >= 60 && !leicht && qN('rad') < 2 && ['grundlage', 'aufbau'].includes(ph)) { e.typ = 'tempo'; e.hart = 1; }
    });
    ES.filter((e) => e.sport === 'schwimmen' && ['technik', 'ausdauer'].includes(e.typ)).forEach((e, j) => {
      if (e.typ === 'ausdauer') { if (tri && ['aufbau', 'spitze'].includes(ph) && wp % 2 === 1) e.typ = 'freiwasser'; return; }
      const r = (i + j) % 4;
      if (r === 1 && niv > 0) { e.typ = 'zugkraft'; e.hart = 1; } else if (r === 2) e.typ = 'beine';
    });
  }
  // Kraft: Ganzkörper als Basis, dazu passend zur Sportart (Läufer, Schwimmer, Radfahrer), Rumpf alle drei Wochen,
  // explosiv in der Spitze, kurzer Erhalt im Taper
  function kraftTyp(j, k, i, PL, w) {
    const P = PL.P, E = PL.E, ph = w.phase;
    if (!E.length) return k >= 4 ? (j % 2 ? 'kraft_unten' : 'kraft_oben') : j % 3 === 2 ? 'kraft_rumpf' : (i + j) % 2 ? 'kraft_unten' : 'kraft_ganz';
    if (ph === 'taper') return 'kraft_erhalt';
    const haupt = (PL.key && RENN[PL.key] ? RENN[PL.key].prio[0] : P.haupt) || E[0];
    const spez = haupt === 'laufen' || E.length === 1 && E[0] === 'laufen' ? 'kraft_lauf' : haupt === 'rad' ? 'kraft_rad' : haupt === 'schwimmen' ? 'kraft_schwimm' : 'kraft_lauf';
    const erste = ph === 'spitze' && PL.niv > 0 && !w.leicht ? 'kraft_explosiv' : i % 3 === 2 ? spez : 'kraft_ganz';
    if (j === 0) return erste;
    if (j === 1) return i % 3 === 1 ? 'kraft_rumpf' : erste === spez ? (E.includes('schwimmen') && spez !== 'kraft_schwimm' ? 'kraft_schwimm' : 'kraft_ganz') : spez;
    return j === 2 && i % 3 !== 1 ? 'kraft_rumpf' : 'kraft_oben';
  }
  // Pilates & Yoga: Rumpf und Hüfte als Basis, dazu Schultern (Schwimmen), Gleichgewicht (Laufen), Rücken, Abend
  function mobilTyp(j, i, P, ph) {
    const pool = ['mobil_yoga', 'mobil_pilates', 'mobil_abend', 'mobil_ruecken'];
    if (P.sporte.includes('schwimmen')) pool.push('mobil_schulter');
    if (P.sporte.includes('laufen')) pool.push('mobil_balance');
    if (['taper', 'rennwoche'].includes(ph)) return j % 2 ? 'mobil_abend' : 'mobil_yoga';
    return pool[(i + j * 2) % pool.length];
  }
  function qualTyp(s, ph, nr, PL) { // Version 12: Modell wählbar – mehr Schwelle (pyramidal) oder mehr Spitze (polarisiert)
    const t = qualTypBasis(s, ph, nr, PL), m = PL.P.modell;
    if (m === 'pyr' && t === 'vo2') return s === 'rad' && nr > 0 ? 'sweetspot' : 'schwelle';
    if (m === 'pol' && ['aufbau', 'spitze'].includes(ph) && (t === 'schwelle' || t === 'sweetspot')) return 'vo2';
    return t;
  }
  function qualTypBasis(s, ph, nr, PL) {
    const k = PL.key || '', kurz = /5k|10k|sprint|od|ezf|s400|s1500|du_s|aqua/.test(k), lang = /hm|_m$|md|ld|r90|r180|ow|swimrun|du_std/.test(k);
    if (ph === 'taper') return nr === 0 ? (lang ? 'renntempo' : 'vo2') : 'schwelle';
    if (s === 'laufen') {
      if (ph === 'vorbereitung' || ph === 'fit') return 'fahrtspiel';
      if (ph === 'grundlage') return PL.niv === 2 || PL.P.ziel === 'schneller' ? (nr === 0 ? 'schwelle' : 'fahrtspiel') : 'fahrtspiel';
      if (ph === 'aufbau') return kurz || PL.P.ziel === 'schneller' ? (nr === 0 ? 'vo2' : 'schwelle') : nr === 0 ? 'schwelle' : 'renntempo';
      if (ph === 'spitze') return kurz ? (nr === 0 ? 'vo2' : 'renntempo') : nr === 0 ? 'renntempo' : 'schwelle';
      return 'schwelle';
    }
    if (s === 'rad') {
      if (ph === 'vorbereitung' || ph === 'fit') return 'kadenz_q';
      if (ph === 'grundlage') return 'sweetspot';
      if (ph === 'aufbau') return lang ? (nr === 0 ? 'renntempo' : 'sweetspot') : nr === 0 ? 'schwelle' : 'vo2';
      if (ph === 'spitze') return nr === 0 ? 'renntempo' : 'vo2';
      return 'sweetspot';
    }
    return ph === 'spitze' && kurz ? 'sprint' : 'css';
  }
  // Einheiten auf Tage legen: lange Einheit auf den langen Tag, harte Tage nicht nebeneinander, Kraft an harten Tagen
  function platzieren(ES, PL, tage, wi) {
    const P = PL.P, niv = PL.niv, fitPlan = P.ziel === 'fit' || !PL.E.length;
    const verf = new Set(tage.length ? tage : [0, 1, 2, 3, 4, 5, 6]);
    const L = verf.has(P.lang) ? P.lang : Math.max(...verf);
    const day = Array.from({ length: 7 }, () => []);
    const hart = (d) => day[(d + 7) % 7].reduce((m, s) => Math.max(m, s.sport === 'schwimmen' ? Math.min(1, s.hart) : s.hart), 0); // Schwimmen belastet den Körper weniger
    const maxTag = [2, 2, 3][niv];
    const VOR = [1, 3, 5, 2, 4, 6, 0]; // bei Gleichstand: Di, Do, Sa, Mi, Fr, So, Mo
    function wert(s, d) {
      if (!verf.has(d)) return -1e9;
      const n = day[d].filter((x) => x.sport !== 'mobil').length + (s.sport === 'mobil' ? 0 : 0);
      let sc = -day[d].length * 8;
      if (day[d].length >= maxTag + (s.sport === 'mobil' ? 1 : 0)) sc -= 1e6;
      if (day[d].some((x) => x.sport === s.sport)) sc -= 40;
      const v = (d + 6) % 7, nx = (d + 1) % 7;
      if (s.hart === 2 && s.sport === 'schwimmen') { if (day[d].some((x) => x.lang && x.sport !== 'schwimmen')) sc -= 20; if (day[d].some((x) => x.hart === 2 && x.sport !== 'schwimmen')) sc -= 6; }
      else if (s.hart === 2) {
        if (hart(d) === 2) sc -= 30;
        if (day[d].some((x) => x.lang)) sc -= 60; // am langen Tag keine zweite harte Einheit
        if (hart(v) === 2) sc -= 14; if (hart(nx) === 2) sc -= 14;
        if (day[v].concat(day[nx]).some((x) => x.sport === s.sport && x.hart === 2)) sc -= 12;
        if (nx === L && s.sport !== 'schwimmen') sc -= 8;
      }
      if (s.sport === 'kraft') {
        if (day[d].some((x) => x.sport === 'kraft')) sc -= 60;
        if (fitPlan) { if (day[v].concat(day[nx]).some((x) => x.sport === 'kraft')) sc -= 22; }
        else {
          if (hart(d) === 2 && !day[d].some((x) => x.lang)) sc += 14; // harte Tage hart, lockere locker
          if (d === L || nx === L) sc -= 16;
          if (day[v].concat(day[nx]).some((x) => x.sport === 'kraft')) sc -= 10;
        }
      }
      if (s.hart === 0 && s.sport !== 'mobil' && hart(d) === 2) sc -= 6;
      if (s.sport === 'mobil') { if (hart(d) === 0) sc += 6; if (day[d].some((x) => x.lang)) sc += 3; if (day[d].some((x) => x.sport === 'mobil')) sc -= 50; }
      if (s.sport === 'schwimmen' && n === 1 && hart(d) < 2) sc += 3; // Schwimmen passt gut als zweite Einheit
      return sc - VOR.indexOf(d) * 0.01;
    }
    const best = (s) => { let bd = null, bw = -Infinity; for (let d = 0; d < 7; d++) { const v = wert(s, d); if (v > bw) { bw = v; bd = d; } } if (bw <= -1e8) { bd = [...verf].sort((a, b) => day[a].length - day[b].length)[0]; } return bd; };
    const setze = (s, d) => { s.tag = d; day[d].push(s); };
    const langs = ES.filter((s) => s.lang).sort((a, b) => b.min - a.min);
    const L2 = [(L + 1) % 7, (L + 6) % 7].find((d) => verf.has(d) && d !== L); // zweite lange Einheit am Folgetag (klassisch: Sa Rad, So Lauf)
    langs.forEach((s, j) => setze(s, j === 0 ? L : j === 1 && L2 != null && !day[L2].length ? L2 : best(s)));
    const koppel = (s) => { const host = ES.find((x) => x.sport === s.nach && x.lang) || ES.find((x) => x.sport === s.nach && x.tag != null); setze(s, host && host.tag != null ? host.tag : best(s)); };
    ES.filter((s) => s.typ === 'koppel' && ES.some((x) => x.sport === s.nach && x.lang)).forEach(koppel);
    ES.filter((s) => s.hart === 2 && s.tag == null && s.sport !== 'schwimmen').forEach((s) => setze(s, best(s)));
    ES.filter((s) => s.sport === 'kraft' && s.tag == null).forEach((s) => setze(s, best(s)));
    ES.filter((s) => s.tag == null && s.sport !== 'mobil' && s.typ !== 'koppel').sort((a, b) => b.min - a.min).forEach((s) => setze(s, best(s)));
    ES.filter((s) => s.tag == null && s.typ === 'koppel').forEach(koppel);
    ES.filter((s) => s.tag == null).forEach((s) => setze(s, best(s)));
    // Rennen in der Rennwoche: am Renntag nur das Rennen, am Vortag höchstens kurz locker
    const w = PL.W[wi];
    if (w.phase === 'rennwoche' && PL.rennen && P.rdatum >= w.start && P.rdatum <= plus(w.start, 6)) {
      const rd = wt(P.rdatum);
      for (let d = 0; d < 7; d++) {
        if (d === rd) { day[d] = []; continue; }
        if (d > rd) { day[d] = []; continue; } // nach dem Rennen: Erholung
        if (d === rd - 1) day[d] = day[d].filter((s) => s.sport !== 'kraft').slice(0, 1).map((s) => Object.assign(s, { typ: 'opener', min: Math.min(s.min, 25), hart: 0 }));
      }
      const hs = (RENN[PL.key] || {}).prio || [PL.E[0]];
      day[rd] = [{ sport: hs[0] || 'laufen', typ: 'rennen', min: rennDauer(PL), hart: 2, tag: rd }];
    }
    nebenAnwenden(day, PL, w); // Version 27: B-, C- und Liga-Rennen
    // Reihenfolge am Tag: Schwimmen, dann Rad und Koppellauf, Laufen, Kraft, Mobilität
    const ord = { schwimmen: 0, rad: 1, laufen: 2, kraft: 4, mobil: 5 };
    day.forEach((L2d) => L2d.sort((a, b) => (a.typ === 'koppel' ? 1.5 : ord[a.sport]) - (b.typ === 'koppel' ? 1.5 : ord[b.sport])));
    return day;
  }
  /* ---------- Version 27: weitere Wettkämpfe im Plan ----------
     Alle Rennen aus deiner Saison außer dem Hauptrennen des Plans – B- und C-Rennen und die Renntage aus dem Liga-Modus.
     Renntag: nur das Rennen. Vortag: höchstens eine kurze, lockere Einheit mit Antritten, keine Kraft. Tag danach: locker, keine
     Kraft. B-Rennen zusätzlich: zwei Tage vorher nichts Hartes (Mini-Taper; Mujika & Padilla 2003, Pyne et al. 2009). */
  const NEBEN_MIN = { tri: { sprint: 65, od: 125, md: 300, ld: 600 }, lauf: { '5k': 25, '10k': 50, hm: 110, m: 230 } };
  function nebenRennen(PL) {
    const sz = (rowsOf('saison') || [])[0], L = sz && Array.isArray(sz.liste) ? sz.liste : [];
    return L.filter((r) => r && r.datum && !(PL.rennen && r.datum === PL.P.rdatum && r.prio === 'A'));
  }
  const nebenSig = () => { const sz = (rowsOf('saison') || [])[0]; return sz && Array.isArray(sz.liste) ? sz.liste.map((r) => r.datum + r.prio + (r.liga || r.id)).join() : ''; };
  function nebenMin(r) {
    const lt = r.liga && window.tfRennenDaten && tfRennenDaten.LIGA ? Object.values(tfRennenDaten.LIGA).map((L) => L.tage.find((t) => t.id === r.liga)).find(Boolean) : null;
    if (lt && lt.min) return lt.min;
    const it = window.tfDistanz ? tfDistanz(r.sport, r.distanz) : null;
    if (it && it.legs) { const m = dauerAus(it); if (m > 10) return m; }
    return (NEBEN_MIN[r.sport] || {})[r.distanz] || 60;
  }
  function nebenAnwenden(day, PL, w) {
    const t0 = tag(w.start).getTime();
    nebenRennen(PL).forEach((r) => {
      const d = Math.round((tag(r.datum).getTime() - t0) / DAY); if (d < -4 || d > 12) return; // Version 45: Taper-Woche und Erholungstage reichen weiter
      const C = r.prio === 'C', min = nebenMin(r), kurz = min <= 90; // kurz: Sprint, Staffel, Supersprint
      const info = { id: r.id, name: r.name, prio: r.prio, liga: r.liga || null, sport: r.sport, distanz: r.distanz, strecke: r.strecke || null, notiz: r.notiz || '', tag: d };
      const nah = (art) => ({ art, tag: d, name: r.name, prio: r.prio, kurz });
      const istA = (x) => day[x].some((s) => s.typ === 'rennen' && !s.neben); // der Tag des Hauptrennens bleibt unangetastet
      const frei = (x) => x >= 0 && x <= 6 && !istA(x);
      const ohneKraft = (L) => L.filter((s) => s.typ === 'rennen' || s.sport !== 'kraft');
      const locker = (s, art, max) => Object.assign(s, { vorher: s.vorher || s.typ, typ: 'locker', hart: 0, q: false, min: max ? Math.min(s.min, max) : s.min, rennNah: nah(art) });
      if (frei(d)) day[d] = day[d].filter((s) => s.typ === 'rennen' && s.neben).concat([{ sport: r.sport === 'lauf' ? 'laufen' : r.sport === 'schwimmen' ? 'schwimmen' : 'rad', typ: 'rennen', min, hart: C ? 1 : 2, tag: d, neben: info }]);
      // Vortag: B – eine kurze Einheit mit Antritten; C – nur nichts Hartes
      const v = d - 1;
      if (frei(v) && !day[v].some((s) => s.typ === 'rennen')) {
        const L = ohneKraft(day[v]);
        if (C) day[v] = L.map((s) => (s.hart >= 2 ? locker(s, 'vortag', s.typ === 'lang' ? 90 : 0) : s));
        else { const e = L.find((s) => s.sport !== 'schwimmen') || L[0]; day[v] = e ? [Object.assign(e, { vorher: e.vorher || e.typ, typ: 'opener', min: Math.min(e.min, 30), hart: 0, q: false, rennNah: nah('vortag') })] : []; }
      }
      // Tag danach: nach kurzen Rennen bleibt die lange Einheit (Rennen + lange Ausfahrt ist ein klassisches Wochenende), Hartes wird locker
      const n = d + 1;
      if (frei(n)) day[n] = ohneKraft(day[n]).map((s) => (s.typ === 'rennen' || !s.hart ? s : kurz && s.typ === 'lang' ? Object.assign(s, { rennNah: nah('danachLang') }) : locker(s, 'danach', kurz ? 0 : 60)));
      // B-Rennen: zwei Tage vorher nichts Hartes (Mini-Taper)
      const z = d - 2;
      if (!C && frei(z)) day[z] = ohneKraft(day[z]).map((s) => (s.typ === 'rennen' || s.hart < 2 || s.sport === 'schwimmen' ? s : locker(s, 'zwei', s.typ === 'lang' ? 90 : 0)));
      // Version 45: lange wichtige Rennen (ab 2,5 h, z. B. Mitteldistanz oder Marathon) – Taper-Woche davor, Erholung danach
      if (!C && min >= 150) for (let x = 0; x <= 6; x++) {
        const o = x - d; if (!frei(x) || day[x].some((s) => s.typ === 'rennen')) continue;
        const fuenf = (m) => Math.max(20, Math.round(m / 5) * 5);
        if (o >= -6 && o <= -3) day[x] = day[x].filter((s) => s.sport !== 'kraft' || o <= -5).map((s) => (s.rennNah ? s : Object.assign(s, { min: s.typ === 'lang' ? Math.min(fuenf(s.min * 0.6), 90) : fuenf(s.min * 0.75), rennNah: nah('taper') })));
        else if (o === 1) { const e = ohneKraft(day[x]).find((s) => s.sport !== 'laufen') || ohneKraft(day[x])[0]; day[x] = e ? [Object.assign(locker(e, 'erholung1', 30), { rennNah: nah('erholung1') })] : []; }
        else if (o === 2 || o === 3) day[x] = ohneKraft(day[x]).map((s) => Object.assign(locker(s, 'erholung', 45), { rennNah: nah('erholung') }));
      }
    });
  }
  function dauerAus(it) {
    const a = athlet(), css = a.css_s_100m || 120, vt2 = a.vt2_pace_s_km || 300;
    return Math.round(it.legs.reduce((x, l) => x + (l.typ === 'swim' ? (l.km * 10 * css * 1.05) / 60 : l.typ === 'bike' ? (l.km / 32) * 60 : l.typ === 'run' ? (l.km * vt2 * (l.km > 21 ? 1.15 : l.km > 10 ? 1.05 : 1)) / 60 : (l.s || 0) / 60), 0));
  }
  function rennDauer(PL) { // Renndauer in Minuten: aus dem Rennrechner, sonst grob aus dem Distanz-Katalog
    const it = PL.item; if (!it) return 60;
    try { const sp = T.rrSplits && T.rrSplits(PL.P.rsport, PL.P.rdist); if (sp && sp.legs) { const t = sp.legs.reduce((x, l) => x + (+l.t || 0), 0); if (t > 300) return Math.round(t / 60); } } catch (e) { /* Rechner noch nicht bereit */ }
    return dauerAus(it);
  }

  /* =====================================================================
     Einheiten beschreiben: Aufbau, Zielbereich, Warum
     ===================================================================== */
  const FUEHL = { locker: 'Ganze Sätze sprechen geht · Anstrengung 3–4 von 10', mittel: 'Nur noch kurze Sätze · 5–6 von 10', schwelle: 'Angenehm hart, nur einzelne Sätze · 7 von 10', hart: 'Nur noch einzelne Worte · 8–9 von 10', renn: 'Dein geplantes Renntempo', test: 'So schnell, wie du die Strecke gleichmäßig schaffst' };
  function ziele(sport, art, PL) { // Zielbereich aus dem Profil
    const a = athlet(), std = new Set(a.standard || []), out = [];
    if (sport === 'laufen') {
      const puls = !std.has('vt1_hf'), tempo = !std.has('vt1_pace_s_km') || !std.has('vt2_pace_s_km'), t = (x) => (tempo ? x : null), j = (...x) => x.filter(Boolean).join(' · ');
      let z = null;
      if (art === 'locker') z = j(puls && 'Puls unter ' + a.vt1_hf, t('langsamer als ' + mmss(a.vt1_pace_s_km) + '/km'));
      if (art === 'mittel') z = j(puls && 'Puls ' + a.vt1_hf + '–' + (a.vt2_hf - 5), t(mmss(a.vt2_pace_s_km + 15) + '–' + mmss(a.vt1_pace_s_km) + '/km'));
      if (art === 'schwelle') z = j(puls && 'Puls ' + (a.vt2_hf - 5) + '–' + a.vt2_hf, t('etwa ' + mmss(a.vt2_pace_s_km) + '/km'));
      if (art === 'hart') z = j(puls && 'Puls über ' + a.vt2_hf, '90–95 % HFmax (' + Math.round(a.hf_max * 0.9) + '–' + Math.round(a.hf_max * 0.95) + ')');
      if (art === 'renn' && tempo) { const leg = PL.item && PL.item.legs.find((l) => l.typ === 'run'); if (leg && Array.isArray(leg.band)) { const ref = leg.ref === 'vt1' ? a.vt1_pace_s_km : a.vt2_pace_s_km; z = 'etwa ' + mmss(ref / leg.band[1]) + '–' + mmss(ref / leg.band[0]) + '/km';
        // Version 62: dein Zieltempo aus den Zielzeiten – liegt es über dem, was deine Schwelle heute trägt, bleibt der Bereich von heute das Maß
        const zt = PL.key && window.tfLeistung && tfLeistung.zielTempoLauf ? sicher(() => tfLeistung.zielTempoLauf(PL.P.rsport + '_' + PL.P.rdist)) : null;
        if (zt) z += zt < ref / leg.band[1] - 1 ? ' · dein Ziel ' + mmss(zt) + '/km ist schneller, als deine Schwelle heute trägt' : ' · dein Ziel: ' + mmss(zt) + '/km'; } }
      if (z) out.push(z);
    }
    if (sport === 'rad' && a.ftp_ref_w) {
      const f = a.ftp_ref_w, w = (lo, hi) => Math.round(f * lo) + '–' + Math.round(f * hi) + ' W';
      if (art === 'locker') out.push('55–75 % FTP · ' + w(0.55, 0.75));
      if (art === 'mittel') out.push('76–87 % FTP · ' + w(0.76, 0.87));
      if (art === 'sweetspot') out.push('88–94 % FTP · ' + w(0.88, 0.94));
      if (art === 'schwelle') out.push('95–100 % FTP · ' + w(0.95, 1.0));
      if (art === 'hart') out.push('106–120 % FTP · ' + w(1.06, 1.2));
      if (art === 'renn') { const leg = PL.item && PL.item.legs.find((l) => l.typ === 'bike'); const b = leg && Array.isArray(leg.band) ? leg.band : [a.rad_if_min || 0.65, a.rad_if_max || 0.75]; out.push(Math.round(b[0] * 100) + '–' + Math.round(b[1] * 100) + ' % FTP · ' + w(b[0], b[1])); }
    }
    if (sport === 'schwimmen' && a.css_s_100m) {
      const c = a.css_s_100m;
      if (art === 'locker') out.push(mmss(c + 10) + '–' + mmss(c + 15) + '/100 m (CSS + 10–15 s)');
      if (art === 'schwelle') out.push(mmss(c) + '/100 m (CSS)');
      if (art === 'hart') out.push('schneller als ' + mmss(c - 3) + '/100 m');
      if (art === 'renn') out.push(mmss(c + 3) + '–' + mmss(c + 6) + '/100 m');
    }
    return out;
  }
  const stufeNr = (arr, x) => Math.max(0, Math.min(arr.length - 1, x));
  const hauptMin = (h, pause) => { // Minuten eines Hauptteils mit Pausen: „3 × 10 min“, „5 × 1 km“, „25 min am Stück“ · pause in Minuten, null = gleich lang
    const y = /^(\d+)\s*min am Stück/.exec(h); if (y) return +y[1];
    const x = /^(\d+)\s*×\s*(\d+(?:,\d+)?)\s*(min|km)/.exec(h); if (!x) return 0;
    const n = +x[1], l = +x[2].replace(',', '.') * (x[3] === 'km' ? (athlet().vt2_pace_s_km || 300) / 60 : 1); return n * l + (n - 1) * (pause == null ? l : pause);
  };
  /* Der Hauptteil der Woche (Version 62: w.st – eine Stufe zurück oder weiter, Regler in „Anpassen“). Version 70.1: Er muss in die geplante Zeit
     passen. Vorher stand in einer Einheit von 90 Minuten „2 × 45 min im Renntempo“ – mit Ein- und Ausfahren sind das 115. Passt die
     Stufe der Woche nicht, gilt die nächstkleinere, zur Not mit kürzeren Abschnitten. platz: Minuten für den Hauptteil laut Plan. */
  function stufe(arr, w, platz, pause) {
    let i = stufeNr(arr, w.leicht ? 0 : w.wp || 0); const luft = platz + Math.max(6, platz * 0.1);
    while (i > 0 && hauptMin(arr[i], pause) > luft) i--;
    const j = stufeNr(arr, i + (w.st || 0)); if (j !== i) return arr[j];
    if (hauptMin(arr[i], pause) <= luft) return arr[i];
    if (/am Stück/.test(arr[i])) return Math.max(5, Math.floor(platz / 5) * 5) + ' min am Stück';
    const x = /^(\d+)\s*×\s*(\d+(?:,\d+)?)\s*(min|km)/.exec(arr[i]); if (!x) return arr[i]; const n = +x[1];
    if (x[3] === 'km') { const eins = hauptMin('1 × ' + x[2] + ' km', pause); return Math.max(2, Math.floor((platz + pause) / (eins + pause))) + ' × ' + x[2] + ' km'; }
    const l = pause == null ? platz / (2 * n - 1) : (platz - (n - 1) * pause) / n; return n + ' × ' + Math.max(1, l >= 15 ? Math.floor(l / 5) * 5 : Math.floor(l)) + ' min';
  }
  const kraftZiel = (w, PL) => (w.phase === 'taper' || w.phase === 'rennwoche' ? 'stabil' : !PL.E.length ? 'aufbau' : w.phase === 'spitze' ? 'power' : w.phase === 'aufbau' ? 'kraft' : PL.niv === 0 ? 'aufbau' : PL.P.ziel === 'fit' ? 'aufbau' : 'kraft');
  /* Version 13: geschätzte Last einer geplanten Einheit – TSS, davon Beine (Stützapparat) und Kreislauf */
  function lastVon(s, w, PL) {
    const M = window.tfAlltagMotor; if (!M || !M.einheitLast || !s) return { tss: 0, bein: 0, kreis: 0 };
    const o = {};
    if (ablaufGilt(s)) { const F = s.ablauf.F; o.if = F.if; if (F.lauf) o.beinAnteil = 0.15 + 0.85 * F.lauf; return M.einheitLast(s, o); } // Version 70: aus den Blöcken gerechnet
    if (s.eigen) { // Version 15: feste Intensität statt Plan-Typ
      const x = s.eigen;
      if (s.sport === 'kraft') Object.assign(o, { tssH: EIGEN_KRAFT[x.art], kraftZiel: { locker: 'stabil', mittel: 'aufbau', hart: 'kraft' }[x.art] });
      else if (s.sport !== 'mobil') o.if = EIGEN_IF[x.art];
      if (s.sport === 'andere') o.beinAnteil = eigenBein(x.name);
      return M.einheitLast(s, o);
    }
    if (s.sport === 'kraft') o.kraftZiel = kraftZiel(w, PL);
    if (s.typ === 'lang') o.spez = ['aufbau', 'spitze'].includes(w.phase) && !!PL.key && /hm|_m$|md|ld|r90|r180/.test(PL.key);
    if (s.typ === 'rennen' && s.neben) o.beinAnteil = s.neben.sport === 'lauf' ? 1 : s.neben.sport === 'tri' ? 0.42 : 0.15; // Version 27
    else if (s.typ === 'rennen') { const R = RENN[PL.key]; o.beinAnteil = R && R.anteil ? (R.anteil.laufen || 0) + 0.15 * (R.anteil.rad || 0) : s.sport === 'laufen' ? 1 : s.sport === 'rad' ? 0.15 : 0; }
    const L = M.einheitLast(s, o), AR = s.wunsch && s.wunsch.arbeit;
    if (AR && L.if && L.tss && AUSDAUER.includes(s.sport)) {
      /* Version 62: Intervalle mit eigener Einstellung. Die Intensität des Plan-Typs gilt für die geplante Einheit als Ganzes.
         Daraus folgt, wie hart der Hauptteil ist (der Rest ist locker; höchstens IF 1,1). Die Belastung des Plans bleibt,
         wie sie war – dazu kommt, was der größere oder kleinere Hauptteil und lockere Minuten mehr oder weniger ändern.
         Vorher zählte jede zusätzliche Minute wie Intervall. */
      const m0 = s.wunsch.min0, l2 = Math.pow(M.einheitLast({ sport: s.sport, typ: s.sport === 'schwimmen' ? 'technik' : 'locker', min: 60 }, {}).if || 0.65, 2), t2 = L.if * L.if;
      const z2 = Math.max(l2 + 0.1, Math.min(1.21, (m0 * t2 - Math.max(0, m0 - AR[1]) * l2) / AR[1])), t0 = M.einheitLast(Object.assign({}, s, { min: m0 }), o).tss;
      const tss = Math.max(1, Math.round(t0 + (((AR[0] - AR[1]) * (z2 - l2) + (s.min - m0) * l2) / 60) * 100)), f = tss / L.tss;
      return { tss, bein: Math.round(L.bein * f), kreis: Math.round(L.kreis * f), if: L.if };
    }
    return L;
  }
  /* ---------- Version 15: eigene Einheiten ----------
     Spontan oder geplant: Du trägst eine Einheit selbst in den Plan ein – auch Sportarten, die der Plan nicht kennt.
     Sie zählt in der Woche (Zeit, Einheiten, erledigt), in der geplanten Last (Beine/Kreislauf, Formprognose) und –
     als erledigt markiert und ohne Uhr aufgezeichnet – mit einer geschätzten TSS in Fitness, Ermüdung und Form.
     Ist sie hart, wird eine harte Plan-Einheit direkt davor oder danach locker: harte Tage hart, lockere locker. */
  const EIGEN_MAX = 60, EIGEN_ART = ['locker', 'mittel', 'hart'], EIGEN_SPORT = ['laufen', 'rad', 'schwimmen', 'kraft', 'mobil', 'andere'];
  const EIGEN_IF = { locker: 0.65, mittel: 0.78, hart: 0.88 }, EIGEN_KRAFT = { locker: 30, mittel: 45, hart: 60 };
  const EIGEN_MIN = { laufen: 45, rad: 60, schwimmen: 45, kraft: 45, mobil: 30, andere: 60 };
  const EIGEN_ANDERE = ['Wandern', 'Fußball', 'Tennis', 'Klettern', 'Rudern', 'Ski', 'Spazieren'];
  const EIGEN_TYP = { ganz: 'kraft_ganz', unten: 'kraft_unten', oben: 'kraft_oben' };
  const EIGEN_TITEL = {
    laufen: { locker: 'Lockerer Lauf', mittel: 'Zügiger Lauf', hart: 'Harter Lauf' },
    rad: { locker: 'Lockere Ausfahrt', mittel: 'Zügige Ausfahrt', hart: 'Harte Ausfahrt' },
    schwimmen: { locker: 'Lockeres Schwimmen', mittel: 'Zügiges Schwimmen', hart: 'Hartes Schwimmen' },
  };
  const eigenIcon = (x) => {
    if (x.sport !== 'andere') return SP[x.sport].icon;
    const n = (x.name || '').toLowerCase();
    return /wander|berg|kletter|boulder|ski|langlauf|trail/.test(n) ? 'i-mountain' : /ruder|kajak|kanu|sup/.test(n) ? 'i-rower' : /spazier|geh|walk/.test(n) ? 'i-walk' : /seil/.test(n) ? 'i-rope' : 'i-body';
  };
  const eigenBein = (name) => { // Anteil der Last auf Beinen und Stützapparat für andere Sportarten (grob)
    const n = (name || '').toLowerCase();
    return /fu(ß|ss)ball|tennis|padel|squash|basket|handball|volley|badminton|wander|berg|trail|ski|langlauf|seil|tanz/.test(n) ? 0.7 : /spazier|geh|walk/.test(n) ? 0.4 : /kletter|boulder|ruder|kajak|kanu|sup/.test(n) ? 0.2 : 0.5;
  };
  const eigenId = () => { let x = ''; while (x.length < 8) x += Math.random().toString(36).slice(2); return x.slice(0, 8); };
  function eigenSauber(L) { // nur gültige Einträge, nach Datum, höchstens 60 (die neuesten)
    return (Array.isArray(L) ? L : []).filter((x) => x && typeof x.id === 'string' && /^[a-z0-9]{4,12}$/.test(x.id) && /^\d{4}-\d\d-\d\d$/.test(x.d || '') && EIGEN_SPORT.includes(x.sport) && EIGEN_ART.includes(x.art) && Number.isFinite(+x.min) && +x.min >= 5 && +x.min <= 600)
      .map((x) => {
        const y = { id: x.id, d: x.d, sport: x.sport, art: x.art, min: Math.round(+x.min) };
        if (typeof x.name === 'string' && x.name.trim()) y.name = x.name.trim().replace(/\s+/g, ' ').slice(0, 40);
        if (['ganz', 'unten', 'oben', 'pilates', 'yoga'].includes(x.schwer)) y.schwer = x.schwer;
        if (x.f === 1 || x.f === 0) y.f = x.f;
        return y;
      })
      .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).slice(-EIGEN_MAX);
  }
  function eigenEinheit(x, d) { // als Einheit im Plan – mit eigenem Schlüssel (nr), damit Haken und Details zu ihr gehören
    return { sport: x.sport, typ: x.sport === 'kraft' ? EIGEN_TYP[x.schwer] || 'kraft_ganz' : x.sport === 'mobil' ? (x.schwer === 'yoga' ? 'mobil_yoga' : 'mobil') : 'eigen', min: x.min, hart: x.art === 'hart' ? 2 : x.art === 'mittel' ? 1 : 0, lang: AUSDAUER.includes(x.sport) && x.min >= 120, q: false, tag: d, nr: ':' + x.id, eigen: x };
  }
  function eigenBeschreiben(s, PL) {
    const x = s.eigen, art = x.art, tempo = { locker: 'locker', mittel: 'zügig', hart: 'hart' }[art];
    const D = { titel: '', art: s.sport === 'kraft' ? 'kraft' : art, bau: [], warum: 'Deine eigene Einheit. Sie zählt in deiner Woche, in der Belastung und in den Prognosen mit' + (art === 'hart' ? ' – und weil sie hart ist, wird eine harte Plan-Einheit direkt davor oder danach locker.' : '.'), quelle: '', tipp: '', link: null, eigen: true };
    if (s.sport === 'kraft') { // Version 50: auch die eigene Gym-Einheit lässt sich einstellen – Schwerpunkt, Länge, Übungen
      const WU = s.wunsch || null, FK = WU && WU.f ? FOKUS_KRAFT.find((y) => y[0] === WU.f) : null;
      const bau = [s.min + ' min Kraft – ' + { locker: 'leicht, mit viel Reserve', mittel: 'mit 2–3 Wiederholungen Reserve', hart: 'schwer, 1–2 Wiederholungen Reserve' }[art]].concat(wunschZeilen(WU));
      D.bauKurz = bau.slice(0, 1);
      Object.assign(D, { titel: FK ? 'Gym: ' + FK[2] : x.name || { ganz: 'Gym: Ganzkörper', unten: 'Gym: Beine', oben: 'Gym: Oberkörper' }[x.schwer || 'ganz'], bau,
        link: { ziel: 'training/gym/workout', text: 'Workout öffnen', fn: (tag) => window.tfGym && tfGym.vorlage && tfGym.vorlage(Object.assign(gymAuftrag(s, null, PL), tag ? { tag, k: wunschKey(tag, s) } : {})) } });
    } else if (s.sport === 'mobil') {
      const yoga = x.schwer === 'yoga';
      Object.assign(D, { titel: x.name || (yoga ? 'Yoga' : 'Pilates'), bau: [x.min + ' min ruhig und kontrolliert'], link: { ziel: 'training/flow/einheit', text: 'Einheit öffnen', fn: () => window.tfFlow && tfFlow.vorlage && tfFlow.vorlage({ stil: yoga ? 'yoga' : 'pilates', fokus: yoga ? 'huefte' : 'rumpf', dauer: x.min }) } });
    } else Object.assign(D, { titel: x.name || (s.sport === 'andere' ? 'Eigene Einheit' : EIGEN_TITEL[s.sport][art]), bau: [x.min + ' min ' + tempo] });
    D.ziele = AUSDAUER.includes(s.sport) ? ziele(s.sport, art, PL) : [];
    D.fuehl = s.sport === 'kraft' || s.sport === 'mobil' ? '' : FUEHL[art] || '';
    return D;
  }
  // Version 24: Verpflegung beim langen Lauf nach Dauer gestaffelt (Jeukendrup, Sports Med 2014) – lange Läufe gehen bis 4 h
  const khLauf = (min) => (min >= 150 ? 'Ab 2,5 Stunden: 60–90 g Kohlenhydrate pro Stunde, Glukose und Fruktose gemischt – den Magen im Training daran gewöhnen und Trinken üben.' : min >= 120 ? 'Bei 2–3 Stunden: 30–60 g Kohlenhydrate pro Stunde mitnehmen und Trinken üben.' : min >= 75 ? 'Ab etwa 75 min: bis 30 g Kohlenhydrate pro Stunde mitnehmen und Trinken üben.' : '');
  const khRad = (PL) => { const a = athlet(); return a.kh_g_h_min && a.kh_g_h_max ? a.kh_g_h_min + '–' + a.kh_g_h_max : PL && PL.profi ? '90–120' : '60–90'; }; // Version 55: Profi – 90–120 g (Podlogar et al., Eur J Appl Physiol 2022) // g Kohlenhydrate pro Stunde auf dem Rad: deine Angabe im Profil, sonst der übliche Bereich
  function verpflegung(sport, min) { // ein Satz zu Kohlenhydraten – oder ''
    if (sport === 'laufen') return khLauf(min); if (sport !== 'rad' || min < 90) return '';
    const kh = khRad(P ? planJetzt() : null), u = darmZiel(); return 'Kohlenhydrate: ' + (u ? u + ' g pro Stunde – dein Übungsziel (im Rennen ' + kh + ' g)' : kh + ' g pro Stunde') + ', ab der ersten halben Stunde in kleinen Schlucken.';
  }
  /* Version 70.1: Schwimmeinheiten füllen die geplante Zeit. Vorher stand neben „60 min · 3,1 km“ eine Pyramide von 1.600 m, die nach einer
     halben Stunde vorbei war. Gerechnet wird mit deiner CSS (Sekunden je 100 m): locker + 12, Technik + 38, Beine + 57, Renntempo + 5,
     dazu die Pausen. Feste Hauptteile hängen an der geplanten Dauer (m0), was du dazugibst (m), wird lockeres Schwimmen. */
  function schwimmBau(typ, m, m0, c) {
    const S = m * 60, S0 = m0 * 60, LO = c + 12, ein = (x) => (x / 100) * LO, AUS = 2 * (c + 19), T50 = 0.5 * (c + 38) + 15, L50 = 0.5 * LO + 15, L200 = 2 * LO + 20;
    const n = (s, stueck, lo, hi) => zwischen(Math.round(s / stueck), lo, hi), fuell = (s) => { const k = Math.round(s / L200); return k >= 2 ? k + ' × 200 m locker, 20 s Pause' : k === 1 ? '200 m locker' : null; }, statt50 = (s) => (s >= 1.6 * L200 ? fuell(s) : '4 × 50 m locker, 15 s Pause');
    const B = { css: () => { const N = n(S - ein(400) - AUS, c + 15, 6, 20); return ['400 m einschwimmen, davon 4 × 50 m steigernd', N + ' × 100 m im CSS-Tempo, 15 s Pause', fuell(S - ein(400) - AUS - N * (c + 15))]; },
      ausdauer: () => ['300 m einschwimmen', n(S - ein(300) - AUS, 4 * LO + 30, 2, 12) + ' × 400 m gleichmäßig, 30 s Pause – alle 6–8 Züge nach vorn schauen wie im Freiwasser'],
      lang: () => ['300 m einschwimmen', Math.max(300, Math.round((S - ein(300) - AUS) / LO) * 100) + ' m am Stück oder in 500-m-Blöcken, gleichmäßig'],
      sprint: () => { const s = S - ein(400) - AUS - 12 * (0.5 * (c - 4) + 30), k = Math.max(2, Math.round(s / (LO + 15))); return ['400 m einschwimmen', '12 × 50 m schnell, 30 s Pause', k < 8 ? k + ' × 100 m locker, 15 s Pause' : fuell(s)]; },
      zugkraft: () => { const s = S - ein(300) - AUS - 6 * L50, N = n(s, c + 27, 4, 10); return ['300 m einschwimmen', N + ' × 100 m mit Paddles und Pullbuoy, 20 s Pause – langer Zug, Ellbogen hoch', '6 × 50 m Technik ohne Hilfsmittel, 15 s Pause', fuell(s - N * (c + 27))]; },
      freiwasser: () => ['300 m einschwimmen', n(S - ein(300) - AUS - 6 * (0.5 * (c + 4) + 20), L200, 3, 14) + ' × 200 m mit Orientieren alle 6 Züge, 20 s Pause', '6 × 50 m Massenstart: 25 m schnell, 25 m locker, 20 s Pause'],
      beine: () => { const k = m < 40 ? 6 : 8; return ['300 m einschwimmen', k + ' × 50 m Beine mit Brett, 20 s Pause – kleiner, schneller Schlag aus der Hüfte', k + ' × 50 m Technik (Abschlag, Seitlage, Faust), 15 s Pause', fuell(S - ein(300) - AUS - k * (0.5 * (c + 57) + 20) - k * T50) || '200 m locker']; },
      pyramide: () => { const L = S0 - ein(300) - AUS >= 16 * c + 180 ? [100, 200, 300, 400, 300, 200, 100] : [100, 200, 300, 200, 100]; return ['300 m einschwimmen', L.join(' m, ') + ' m im CSS-Tempo, je 20 s Pause', statt50(S - ein(300) - AUS - (L.reduce((x, y) => x + y, 0) / 100) * c - L.length * 20)]; },
      rennsim: () => { const N = n(S0 - ein(400) - AUS - 4 * L50, 4 * (c + 5) + 45, 2, 5); return ['400 m einschwimmen', N + ' × 400 m im Renntempo, 45 s Pause – die ersten 50 m zügig wie am Start, dann ruhig', statt50(S - ein(400) - AUS - N * (4 * (c + 5) + 45))]; },
      tempowechsel: () => { const N = n(S0 - ein(300) - AUS, c + 19, 8, 16); return ['300 m einschwimmen', N + ' × 100 m: 50 m schnell, 50 m locker – 15 s Pause', fuell(S - ein(300) - AUS - N * (c + 19))]; },
      technik: () => ['300 m einschwimmen', '8 × 50 m Technik (Abschlag, Seitlage, Faust), 15 s Pause', fuell(S - ein(300) - AUS - 8 * T50) || '200 m locker'] };
    const bau = typ === 'opener' ? [zwischen(Math.round((S - 4 * (0.5 * c + 90)) / LO), 4, 16) * 100 + ' m locker', '4 × 50 m zügig, dazwischen voll erholen'] : (B[typ] || B.technik)().filter(Boolean).concat('200 m ausschwimmen' + (typ === 'freiwasser' ? ' – im See: Neoprenanzug und Boje anlegen' : ''));
    return { bau, km: bau.reduce((x, y) => x + bauMeter(y), 0) };
  }
  const bauMeter = (z) => { // Meter einer Schwimmzeile: „12 × 100 m …“, „100 m, 200 m, 300 m …“, „400 m einschwimmen, davon …“
    if (/^\d+\s*m(,\s*\d+\s*m){2,}/.test(z)) return [...z.matchAll(/(\d+)\s*m\b/g)].reduce((x, y) => x + +y[1], 0);
    const a = /^(\d+)\s*×\s*(\d+)\s*m\b/.exec(z), b = /^(\d+)\s*m\b/.exec(z); return a ? a[1] * a[2] : b ? +b[1] : 0;
  };
  function beschreiben(s, PL, w) {
    if (ablaufGilt(s)) return ablaufBeschreiben(s); // Version 70
    if (s.eigen) return eigenBeschreiben(s, PL);
    if (s.st) w = Object.assign({}, w, { st: s.st }); // Version 62: Hauptteil eine oder mehrere Stufen leichter oder härter
    const P = PL.P, a = athlet(), m = s.min, kh = khRad(PL), khU = darmZiel(), khS = khU ? khU + ' g pro Stunde – dein Übungsziel (im Rennen ' + kh + ' g)' : kh + ' g pro Stunde'; // Version 68: Übungsziel aus Fueling
    const D = { titel: '', art: 'locker', bau: [], warum: '', quelle: '', tipp: '', link: null };
    const ein = Math.min(15, Math.round(m * 0.25)), aus = Math.min(10, Math.round(m * 0.15));
    const m0 = s.wunsch && s.wunsch.min0 && !s.wunsch.ablauf ? s.wunsch.min0 : m, platz = m0 - Math.min(15, Math.round(m0 * 0.25)) - Math.min(10, Math.round(m0 * 0.15)), platzL = m0 - r5(m0 * 0.3) - 5; // Version 70.1: Minuten für den Hauptteil, wie der Plan sie vorsieht – im langen Training nach dem lockeren ersten Drittel
    if (s.sport === 'laufen') {
      if (s.typ === 'locker') Object.assign(D, { titel: 'Lockerer Lauf', bau: [m + ' min gleichmäßig locker'], warum: 'Baut die Ausdauer deiner Muskeln auf – mehr Mitochondrien und Kapillaren –, ohne dich zu ermüden. Der größte Teil deines Trainings sieht so aus.', quelle: 'Seiler, IJSPP 2010' });
      if (s.typ === 'steiger') Object.assign(D, { titel: 'Locker mit Steigerungen', bau: [Math.max(10, m - 8) + ' min locker', '6 × 20 s Steigerung bis fast zum Sprint, locker bleiben – dazwischen 60–90 s gehen oder traben', '3 min austraben'], warum: 'Steigerungen schulen Technik und Schnelligkeit, ohne müde zu machen – das hält dich auch in der Grundlage spritzig.' });
      if (s.typ === 'laufgehen') { const lauf = Math.min(10, 1 + (w.i || 0)), geh = lauf >= 6 ? 1 : 2, n = Math.max(3, Math.floor((m - 10) / (lauf + geh))); Object.assign(D, { titel: s.lang ? 'Längeres Laufen und Gehen' : 'Laufen und Gehen', bau: ['5 min zügig gehen', n + ' × ' + lauf + ' min locker laufen, ' + geh + ' min gehen', '5 min gehen'], warum: 'Der sichere Einstieg: Die Gehpausen schonen Sehnen und Knochen, die sich langsamer anpassen als Herz und Lunge. Jede Woche werden die Laufabschnitte länger.', quelle: 'Nielsen et al., J Orthop Sports Phys Ther 2014' }); }
      if (s.typ === 'fahrtspiel') { const n = Math.max(4, Math.min([6, 8, 10][stufeNr([6, 8, 10], (w.leicht ? 0 : w.wp || 0) + (w.st || 0))], w.st > 0 ? 10 : Math.floor((platz + 6) / 3))); Object.assign(D, { titel: 'Fahrtspiel', art: 'mittel', bau: [ein + ' min einlaufen', n + ' × 1 min zügig, 2 min locker – nach Gefühl, gern an kleinen Hügeln', aus + ' min auslaufen'], warum: 'Spielerischer Tempowechsel – der sanfte Einstieg in schnelleres Laufen, ohne Uhr und Druck.' }); }
      if (s.typ === 'schwelle') { const v = stufe(['3 × 6 min', '3 × 8 min', '3 × 10 min', '2 × 15 min', '25 min am Stück'], w, platz, 2); Object.assign(D, { titel: 'Schwellenlauf', art: 'schwelle', bau: [ein + ' min einlaufen', v + ' an der Schwelle' + (/×/.test(v) ? ', dazwischen 2 min traben' : ''), aus + ' min auslaufen'], warum: 'Hebt deine Schwelle – das Tempo, das du lange halten kannst. Wichtig von 10 km bis zur Langdistanz.', quelle: 'Seiler, IJSPP 2010' }); }
      if (s.typ === 'vo2') { const v = stufe(['5 × 2 min', '5 × 3 min', '4 × 4 min', '5 × 4 min', '6 × 3 min'], w, platz, null); Object.assign(D, { titel: 'Intervalle', art: 'hart', bau: [ein + ' min einlaufen, dazu 3 Steigerungen', v + ' hart, dazwischen gleich lang traben', aus + ' min auslaufen'], warum: 'Harte Abschnitte von 3–4 Minuten heben die VO2max am stärksten – dein Motor wird größer.', quelle: 'Helgerud et al., Med Sci Sports Exerc 2007' }); }
      if (s.typ === 'renntempo') { const k = PL.key || '', v = /_m$|ld/.test(k) ? stufe(['2 × 15 min', '2 × 20 min', '3 × 15 min', '2 × 25 min'], w, platz, 2.5) : /hm|md/.test(k) ? stufe(['3 × 8 min', '3 × 10 min', '2 × 15 min', '3 × 12 min'], w, platz, 2.5) : stufe(['5 × 1 km', '6 × 1 km', '4 × 1,5 km', '3 × 2 km'], w, platz, 2.5); Object.assign(D, { titel: 'Renntempo', art: 'renn', bau: [ein + ' min einlaufen', v + ' im Renntempo, dazwischen 2–3 min locker', aus + ' min auslaufen'], warum: 'Du lernst dein Renntempo kennen und gewöhnst Beine und Kopf daran – so läufst du es am Renntag ruhig an.' }); }
      if (s.typ === 'lang') { const spez = ['aufbau', 'spitze'].includes(w.phase) && PL.key && /hm|_m$|md|ld/.test(PL.key); Object.assign(D, { titel: 'Langer Lauf', bau: spez ? [(m - 25) + ' min locker', 'die letzten 20–25 min im Renntempo, dann 5 min austraben'] : [m + ' min gleichmäßig locker – bergauf ruhig langsamer'], warum: 'Macht Muskeln, Sehnen und Stoffwechsel fit für die lange Dauer. Die Länge steigt langsam, damit dein Körper mitkommt.', tipp: khLauf(m), quelle: 'Jeukendrup, Sports Med 2014' }); }
      if (s.typ === 'koppel') Object.assign(D, { titel: 'Koppellauf', art: ['aufbau', 'spitze'].includes(w.phase) ? 'renn' : 'locker', bau: ['Direkt nach dem ' + (s.nach === 'schwimmen' ? 'Schwimmen' : 'Rad') + ' loslaufen – Wechsel üben', m + ' min ' + (['aufbau', 'spitze'].includes(w.phase) ? 'davon die Hälfte im Renntempo' : 'locker') + ', die ersten Minuten mit kurzen, schnellen Schritten'], warum: 'Gewöhnt deine Beine an das Laufen nach dem Radfahren – das „Gummibein“-Gefühl wird mit jeder Koppeleinheit kleiner.' });
      if (s.typ === 'opener') Object.assign(D, { titel: 'Kurz & locker', bau: [Math.max(15, m - 8) + ' min locker', '4 × 15 s zügig, dazwischen voll erholen'], warum: 'Hält die Beine wach, ohne zu ermüden – genau richtig für die Rennwoche.' });
      if (s.typ === 'test') Object.assign(D, { titel: P.ziel === 'schneller' ? '5-km-Test' : 'Test', art: 'test', bau: ['15 min einlaufen mit 3 Steigerungen', '5 km so schnell, wie du sie gleichmäßig schaffst – erster Kilometer bewusst kontrolliert', '10 min auslaufen'], warum: 'Zeigt, was du in den letzten Wochen gewonnen hast – und gibt dir neue Werte fürs Training.' });
      // Version 24: mehr Abwechslung
      if (s.typ === 'regeneration') Object.assign(D, { titel: 'Regenerationslauf', bau: [m + ' min sehr locker – deutlich langsamer als dein lockeres Tempo, Puls weit unter der ersten Schwelle'], warum: 'Bewegung ohne neuen Reiz – kurz, flach, entspannt, am Tag nach einer harten oder langen Einheit. Dass ein lockerer Lauf die Erholung beschleunigt, ist kaum belegt; er schadet nicht, und ein freier Tag ist genauso gut.', quelle: 'Van Hooren & Peake, Sports Med 2018 · Dupuy et al., Front Physiol 2018' });
      if (s.typ === 'lauf_abc') Object.assign(D, { titel: 'Lauftechnik & Steigerungen', bau: [Math.max(10, m - 18) + ' min locker', '8 min Lauf-ABC: Skipping, Anfersen, Kniehebelauf, Hopserlauf – je 2 × 20 m, locker zurückgehen', '5 × 20 s Steigerung bis fast zum Sprint, dazwischen 60–90 s gehen', '5 min austraben'], warum: 'Lauf-ABC und Steigerungen schulen Fußaufsatz, Frequenz und Abdruck – eine ökonomischere Technik spart bei jedem Kilometer Energie.', quelle: 'Moore, Sports Med 2016 · Barnes & Kilding, Sports Med 2015' });
      if (s.typ === 'progressiv') { const a3 = r5(m * 0.4), b3 = r5(m * 0.3), c3 = Math.max(5, m - a3 - b3 - 5); Object.assign(D, { titel: 'Progressionslauf', art: 'mittel', bau: [a3 + ' min locker', b3 + ' min zügig', c3 + ' min knapp unter der Schwelle – gleichmäßig schneller, nie sprinten', '5 min auslaufen'], warum: 'Von locker zu zügig zu fast hart: Du lernst, auf müden Beinen das Tempo zu steigern – wie in der zweiten Rennhälfte. Der harte Teil bleibt kurz, der Reiz ist groß.', quelle: 'Esteve-Lanao et al., J Strength Cond Res 2007' }); }
      if (s.typ === 'huegel') { const v = stufe(['6 × 1 min', '8 × 1 min', '8 × 1,5 min', '10 × 1,5 min', '6 × 2 min'], w, platz, 2); Object.assign(D, { titel: 'Hügelläufe', art: 'hart', bau: [ein + ' min einlaufen zum Hügel', v + ' bergauf kräftig (5–8 %), dazwischen 2 min locker bergab traben', aus + ' min auslaufen'], warum: 'Bergauf arbeitest du hart bei kleiner Aufprallkraft – das kräftigt Beine und Sehnen, verbessert die Laufökonomie und schont dabei die Schienbeine.', quelle: 'Barnes et al., IJSPP 2013 · Barnes & Kilding, Sports Med 2015' }); }
      if (s.typ === 'cruise') { const v = stufe(['5 × 4 min', '6 × 4 min', '6 × 5 min', '8 × 4 min', '5 × 6 min'], w, platz, 1); Object.assign(D, { titel: 'Cruise-Intervalle', art: 'schwelle', bau: [ein + ' min einlaufen', v + ' an der Schwelle, dazwischen 1 min traben', aus + ' min auslaufen'], warum: 'Kurze Pausen, viel Zeit an der Schwelle: Du sammelst mehr Minuten im richtigen Tempo als am Stück – bei weniger Ermüdung.', quelle: 'Daniels, Daniels’ Running Formula 2014 · Seiler, IJSPP 2010' }); }
      if (s.typ === 'tempowechsel') { const v = stufe(['6 × 3 min', '7 × 3 min', '8 × 3 min', '6 × 4 min'], w, platz, 2); Object.assign(D, { titel: 'Wechseltempo', art: 'renn', bau: [ein + ' min einlaufen', v + ' im Renntempo, dazwischen 2 min locker – ohne stehen zu bleiben', aus + ' min auslaufen'], warum: 'Renntempo und locker im Wechsel, ohne Pause: Dein Körper lernt, Laktat im Laufen abzubauen – und das Renntempo fühlt sich mit jedem Block vertrauter an.', quelle: 'Seiler, IJSPP 2010' }); }
      if (s.typ === 'lang_renn') { const b = stufe(['2 × 15 min', '2 × 20 min', '3 × 15 min', '2 × 25 min'], w, platzL, 10), v = r5(m * 0.3); Object.assign(D, { titel: 'Langer Lauf mit Rennblöcken', art: 'renn', bau: [v + ' min locker', b + ' im Renntempo, dazwischen 10 min locker', 'Rest locker, 5 min austraben'], warum: 'Renntempo auf schon müden Beinen – genau das verlangt die zweite Hälfte deines Rennens. Die Blöcke sind kurz genug, um sauber zu bleiben.', tipp: 'Verpflegung wie im Rennen üben: ' + (m >= 90 ? '60–90 g Kohlenhydrate pro Stunde' : '30–60 g Kohlenhydrate pro Stunde') + ', trinken nach Durst.', quelle: 'Jeukendrup, Sports Med 2014' }); }
      if (s.typ === 'lang_progressiv') { const e = Math.min(30, Math.max(15, r5(m * 0.2))); Object.assign(D, { titel: 'Langer Lauf, schnelles Ende', bau: [(m - e - 5) + ' min locker', 'die letzten ' + e + ' min im Renntempo, dann 5 min austraben'], warum: 'Lange locker, am Ende schnell: Das schnelle Ende trainiert, mit leeren Speichern das Tempo zu halten – ohne die ganze Einheit hart zu machen.', tipp: khLauf(m), quelle: 'Jeukendrup, Sports Med 2014 · Esteve-Lanao et al., J Strength Cond Res 2007' }); }
    }
    if (s.sport === 'rad') {
      if (s.typ === 'locker') Object.assign(D, { titel: 'Lockere Ausfahrt', bau: [m + ' min locker, Trittfrequenz 85–95'], warum: 'Grundlage mit wenig Belastung für Gelenke – ideal, um Umfang aufzubauen.', quelle: 'Seiler, IJSPP 2010' });
      if (s.typ === 'kadenz' || s.typ === 'kadenz_q') Object.assign(D, { titel: 'Locker mit Kadenz', bau: [Math.max(10, m - 20) + ' min locker', '6 × 1 min sehr hohe Trittfrequenz (110+), ruhiger Oberkörper – 2 min normal', '5 min ausrollen'], warum: 'Hohe Trittfrequenz schult einen runden, ökonomischen Tritt – ohne dich müde zu machen.' });
      if (s.typ === 'sweetspot') { const v = stufe(['3 × 10 min', '3 × 12 min', '3 × 15 min', '2 × 20 min', '3 × 20 min'], w, platz, 5); Object.assign(D, { titel: 'Sweet Spot', art: 'sweetspot', bau: [ein + ' min einfahren', v + ' zügig, dazwischen 5 min locker', aus + ' min ausfahren'], warum: 'Hart genug, um die Schwelle zu heben, und gut zu erholen – viel Wirkung pro Stunde.', quelle: 'Allen & Coggan 2010' }); }
      if (s.typ === 'schwelle') { const v = stufe(['2 × 12 min', '2 × 15 min', '2 × 20 min', '3 × 15 min'], w, platz, 5); Object.assign(D, { titel: 'Schwellen-Intervalle', art: 'schwelle', bau: [ein + ' min einfahren', v + ' an der Schwelle, dazwischen 5 min locker', aus + ' min ausfahren'], warum: 'Hebt deine FTP – die Leistung, die du lange halten kannst.', quelle: 'Allen & Coggan 2010' }); }
      if (s.typ === 'vo2') { const v = stufe(['5 × 3 min', '5 × 4 min', '6 × 4 min', '5 × 5 min'], w, platz, null); Object.assign(D, { titel: 'VO2max-Intervalle', art: 'hart', bau: [ein + ' min einfahren', v + ' hart, dazwischen gleich lang locker', aus + ' min ausfahren'], warum: 'Kurze, harte Intervalle vergrößern deinen Motor – davon profitiert auch die Schwelle.', quelle: 'Helgerud et al., Med Sci Sports Exerc 2007' }); }
      if (s.typ === 'renntempo') { const v = /ld|r180/.test(PL.key || '') ? stufe(['2 × 20 min', '2 × 30 min', '3 × 25 min', '2 × 45 min'], w, platz, 5) : stufe(['3 × 10 min', '3 × 12 min', '2 × 20 min', '3 × 15 min'], w, platz, 5); Object.assign(D, { titel: 'Renntempo', art: 'renn', bau: [ein + ' min einfahren', v + ' im Renntempo, dazwischen 5 min locker – in der Aero-Position, wenn du eine hast', aus + ' min ausfahren'], warum: 'Du fährst genau die Leistung, die du im Rennen halten willst – und lernst, sie gleichmäßig zu fahren.' }); }
      if (s.typ === 'lang') { const spez = ['aufbau', 'spitze'].includes(w.phase) && PL.key && /md|ld|r90|r180/.test(PL.key); Object.assign(D, { titel: 'Lange Ausfahrt', bau: spez ? [Math.round(m * 0.3) + ' min locker', (m0 >= 115 ? '2–3 × 20–30' : m0 >= 90 ? '2 × 20–25' : '2 × 15') + ' min im Renntempo, dazwischen 10 min locker', 'Rest locker – Verpflegung wie im Rennen'] : [m + ' min locker, gleichmäßig – auch bergauf nicht überziehen'], warum: 'Die wichtigste Einheit für lange Rennen: Ausdauer, Fettstoffwechsel, Sitzfleisch – und der Ort, um die Verpflegung zu üben.', tipp: m >= 90 ? 'Kohlenhydrate: ' + khS + ', ab der ersten halben Stunde regelmäßig. Trinken nach Durst und Schweiß.' : '', quelle: 'Jeukendrup, Sports Med 2014 · Jeukendrup, Sports Med 2017' }); }
      if (s.typ === 'opener') Object.assign(D, { titel: 'Kurz mit Antritten', bau: [Math.max(20, m - 10) + ' min locker', '3 × 1 min zügig, dazwischen 2 min locker'], warum: 'Weckt die Beine vor dem Rennen, ohne Müdigkeit zu hinterlassen.' });
      if (s.typ === 'test') Object.assign(D, { titel: '20-Minuten-Test', art: 'test', bau: ['20 min einfahren mit 3 × 1 min zügig', '20 min so gleichmäßig und hart wie möglich', '15 min ausfahren'], warum: '95 % deiner Durchschnittsleistung sind deine neue FTP – trag sie im Profil ein.', quelle: 'Allen & Coggan 2010' });
      // Version 24: mehr Abwechslung
      if (s.typ === 'regeneration') Object.assign(D, { titel: 'Regenerationsfahrt', bau: [m + ' min ganz locker, kleiner Gang, Trittfrequenz 90+ – flach, ohne Antritte'], warum: 'Ganz locker, ohne neue Ermüdung – ein Platz für Bewegung an einem Erholungstag. Ob lockeres Kurbeln die Erholung bis zum nächsten Tag messbar beschleunigt, ist kaum belegt; es schadet nicht und kann Muskelkater etwas lindern.', quelle: 'Van Hooren & Peake, Sports Med 2018 · Dupuy et al., Front Physiol 2018' });
      if (s.typ === 'tempo') { const v = stufe(['2 × 20 min', '2 × 25 min', '3 × 20 min', '60 min am Stück'], w, platz, 5); Object.assign(D, { titel: 'Tempo-Ausfahrt', art: 'mittel', bau: [ein + ' min einfahren', v + ' zügig bei 76–87 % FTP' + (/×/.test(v) ? ', dazwischen 5 min locker' : '') + ' – gleichmäßig, ohne Spitzen', aus + ' min ausfahren'], warum: 'Zügig, aber nicht hart: Tempo-Blöcke heben die Dauerleistung und sind am nächsten Tag kaum zu spüren – ideal für Grundlage und lange Rennen.', quelle: 'Seiler, IJSPP 2010 · Allen & Coggan 2010' }); }
      if (s.typ === 'berg') { const v = stufe(['4 × 5 min', '4 × 6 min', '5 × 6 min', '4 × 8 min', '3 × 10 min'], w, platz, 4); Object.assign(D, { titel: 'Kraftausdauer am Berg', art: 'sweetspot', bau: [ein + ' min einfahren', v + ' bergauf oder mit schwerem Gang bei 55–65 U/min im Sweet Spot – im Sitzen, ruhiger Oberkörper, dazwischen 4 min locker', aus + ' min ausfahren'], warum: 'Schwerer Gang bei niedriger Trittfrequenz fordert die Muskeln wie Krafttraining, bleibt aber Ausdauer – gut für lange Anstiege und für Kraft im Sattel.', quelle: 'Paton & Hopkins, J Strength Cond Res 2005 · Rønnestad & Mujika, Scand J Med Sci Sports 2014' }); }
      if (s.typ === 'ueber_unter') { const v = stufe(['3 × 8 min', '3 × 10 min', '4 × 10 min', '3 × 12 min'], w, platz, 5); Object.assign(D, { titel: 'Over-Under', art: 'schwelle', bau: [ein + ' min einfahren', v + ' im Wechsel: 2 min knapp über der Schwelle, 2 min knapp darunter – dazwischen 5 min locker', aus + ' min ausfahren'], warum: 'Über und unter der Schwelle im Wechsel: Dein Körper lernt, Laktat bei hoher Leistung abzubauen – wie beim Anstieg mitten im Rennen.', quelle: 'Seiler et al., Scand J Med Sci Sports 2013 · Laursen & Jenkins, Sports Med 2002' }); }
      if (s.typ === 'aero') { const v = stufe(['3 × 12 min', '3 × 15 min', '4 × 15 min', '2 × 25 min', '3 × 20 min'], w, platz, 4); Object.assign(D, { titel: 'Aero-Blöcke', art: 'mittel', bau: [ein + ' min einfahren', v + ' in der Aero-Position bei 80–85 % FTP – Kopf tief, Schultern schmal, dazwischen 4 min locker aufrecht', aus + ' min ausfahren'], warum: 'Auf dem Zeitfahrrad entscheidet der Luftwiderstand über dein Tempo. Die Position zu halten ist Training für Nacken, Rücken und Hüfte – jedes Watt, das sie spart, ist billiger als jedes, das du zusätzlich trittst.', quelle: 'Faria et al., Sports Med 2005' }); }
      if (s.typ === 'sprint') Object.assign(D, { titel: 'Antritte', art: 'hart', bau: [ein + ' min einfahren', '8 × 20 s voll aus dem Rollen, dazwischen 3 min locker', aus + ' min ausfahren'], warum: 'Kurze, volle Antritte wecken Nerven und schnelle Muskelfasern – mehr Spitzenleistung für Anstiege, Wendepunkte und das Ende des Rennens.', quelle: 'Paton & Hopkins, J Strength Cond Res 2005' });
      if (s.typ === 'lang_renn') { const b = /ld|r180/.test(PL.key || '') ? stufe(['2 × 25 min', '3 × 20 min', '2 × 40 min', '3 × 30 min'], w, platzL, 10) : stufe(['2 × 15 min', '3 × 15 min', '2 × 25 min', '3 × 20 min'], w, platzL, 10), v = r5(m * 0.3); Object.assign(D, { titel: 'Lange Ausfahrt mit Rennblöcken', art: 'renn', bau: [v + ' min locker', b + ' im Renntempo, dazwischen 10 min locker – in der Rennposition', 'Rest locker – Verpflegung wie im Rennen'], warum: 'Renntempo mitten in einer langen Fahrt: So fühlt sich die zweite Rennhälfte an. Hier übst du Leistung, Position und Verpflegung zusammen.', tipp: 'Kohlenhydrate: ' + khS + ', ab der ersten halben Stunde regelmäßig. Trinken nach Durst und Schweiß.', quelle: 'Jeukendrup, Sports Med 2014 · Jeukendrup, Sports Med 2017' }); }
      if (s.typ === 'lang_berg') Object.assign(D, { titel: 'Lange Ausfahrt, hügelig', bau: [m + ' min mit Anstiegen – bergauf ruhig im Sweet Spot, bergab rollen, auf der Ebene locker'], warum: 'Hügel bringen Kraft und Abwechslung in die lange Fahrt, ohne dass du bewusst hart fährst. Wichtig: bergauf nicht überziehen – das kostet den Rest des Tages.', tipp: m >= 90 ? 'Kohlenhydrate: ' + khS + ' – bergauf trinken ist schwer, deshalb oben und in der Ebene nachholen.' : '', quelle: 'Jeukendrup, Sports Med 2014 · Seiler, IJSPP 2010' });
    }
    if (s.sport === 'schwimmen') {
      const SB = schwimmBau(s.typ, m, m0, a.css_s_100m || 120);
      if (s.typ === 'technik' || s.typ === 'locker') Object.assign(D, { titel: 'Technik & Grundlage', bau: SB.bau, warum: 'Im Wasser entscheidet die Technik mehr als die Kraft. Saubere Züge machen dich schneller und sparen Energie.', quelle: 'Costill et al., Int J Sports Med 1985', km: SB.km });
      if (s.typ === 'css') { Object.assign(D, { titel: 'CSS-Intervalle', art: 'schwelle', bau: SB.bau, warum: 'Schwimmen an der Schwelle verbessert genau das Tempo, das du über die Rennstrecke halten kannst.', quelle: 'Wakayoshi et al., Eur J Appl Physiol 1992', km: SB.km }); }
      if (s.typ === 'ausdauer') Object.assign(D, { titel: 'Ausdauer lang', bau: SB.bau, warum: 'Gewöhnt dich an lange, gleichmäßige Strecken – mit Orientierung wie im See.', km: SB.km });
      if (s.typ === 'lang') Object.assign(D, { titel: 'Langes Schwimmen', bau: SB.bau, warum: 'Die Ausdauer für lange Schwimmstrecken – ruhig und technisch sauber.', km: SB.km });
      if (s.typ === 'sprint') Object.assign(D, { titel: 'Tempo', art: 'hart', bau: SB.bau, warum: 'Kurze schnelle Strecken verbessern Tempo und Zugkraft.', km: SB.km });
      if (s.typ === 'opener') Object.assign(D, { titel: 'Kurz & locker', bau: SB.bau, warum: 'Wassergefühl für das Rennen – ohne Müdigkeit.', km: SB.km });
      if (s.typ === 'test') Object.assign(D, { titel: 'CSS-Test', art: 'test', bau: ['400 m einschwimmen, 4 × 50 m steigernd', '400 m so schnell wie gleichmäßig möglich', '5–10 min locker', '200 m so schnell wie möglich', '200 m ausschwimmen'], warum: 'Aus beiden Zeiten berechnet Dreiklang deine neue CSS – trag sie unter Schwimmen ein.', quelle: 'Wakayoshi et al., Eur J Appl Physiol 1992', link: { ziel: 'training/schwimmen', text: 'CSS eintragen' } });
      // Version 24: mehr Abwechslung
      if (s.typ === 'zugkraft') { Object.assign(D, { titel: 'Zugkraft', art: 'mittel', bau: SB.bau, warum: 'Paddles vergrößern die Handfläche und lassen dich spüren, wo der Druck im Zug sitzt – mehr Vortrieb pro Zug, weniger Züge pro Bahn.', quelle: 'Toussaint & Beek, Sports Med 1992', km: SB.km }); }
      if (s.typ === 'freiwasser') Object.assign(D, { titel: 'Freiwasser-Training', bau: SB.bau, warum: 'Im See gibt es keine Linie am Boden: Orientieren, Wellen, Enge am Start. Wer das im Becken übt, schwimmt im Rennen gerade – und spart Meter.', quelle: 'Baldassarre et al., IJSPP 2017', km: SB.km });
      if (s.typ === 'beine') Object.assign(D, { titel: 'Beinschlag & Technik', bau: SB.bau, warum: 'Ein ruhiger, kleiner Beinschlag hält die Wasserlage – im Triathlon nicht für den Vortrieb, sondern damit die Beine fürs Rad frisch bleiben.', quelle: 'Costill et al., Int J Sports Med 1985', km: SB.km });
      if (s.typ === 'pyramide') Object.assign(D, { titel: 'Pyramide', art: 'schwelle', bau: SB.bau, warum: 'Steigende und fallende Strecken im Schwellentempo: Die 300 fordern dich, die kurzen Stücke halten das Tempo sauber – weniger eintönig als nur 100er.', quelle: 'Wakayoshi et al., Eur J Appl Physiol 1992', km: SB.km });
      if (s.typ === 'rennsim') Object.assign(D, { titel: 'Rennsimulation', art: 'renn', bau: SB.bau, warum: 'Der schnelle Start, dann ins Renntempo finden: So fühlt sich die erste Boje an. Wer das kennt, bleibt im Rennen ruhig – und kommt mit Reserven aufs Rad.', quelle: 'Wakayoshi et al., Eur J Appl Physiol 1992', km: SB.km });
      if (s.typ === 'tempowechsel') Object.assign(D, { titel: 'Tempowechsel', art: 'schwelle', bau: SB.bau, warum: 'Schnell und locker im Wechsel ohne lange Pausen: Du lernst, nach einem Spurt wieder ins Tempo zu finden – im Rennen passiert genau das an jeder Boje.', quelle: 'Seiler, IJSPP 2010', km: SB.km });
    }
    if (s.sport === 'kraft') {
      const ziel0 = kraftZiel(w, PL);
      // Version 24: mehr Vorlagen – Rumpf, explosiv, Schwimmer, Radfahrer, Erhalt im Taper (KRAFT_K) · Version 49: dein Schwerpunkt wählt die Vorlage, das Ziel bleibt das des Plans
      const WU = s.wunsch || null, FK = WU && WU.f ? FOKUS_KRAFT.find((x) => x[0] === WU.f) : null;
      const K0 = KRAFT_K[s.typ] || KRAFT_K.kraft_ganz, name = FK ? 'Kraft: ' + FK[2] : K0[1], ziel = (KRAFT_K[WU ? WU.typ0 : s.typ] || KRAFT_K.kraft_ganz)[2] || ziel0;
      const haupt = ziel === 'kraft' ? '4–5 Übungen schwer: 3–4 × 4–6 Wdh., 2–3 min Pause' : ziel === 'power' ? 'wenige explosive Sätze: 3–4 × 3–5 Wdh., volle Pausen' : ziel === 'stabil' ? 'leichte Aktivierung: 2 × 10–12 kontrolliert' : '5–6 Übungen: 3 × 8–12 Wdh., 1–3 Wdh. Reserve';
      const WARUM = {
        kraft_rumpf: 'Ein stabiler Rumpf überträgt die Kraft der Beine aufs Pedal und in den Schritt – und schützt den unteren Rücken auf dem Zeitfahrrad und in den letzten Kilometern.',
        kraft_explosiv: 'Sprünge und schnelle Sätze machen Sehnen und Nerven schneller: Die Laufökonomie steigt, ohne dass du mehr Kilometer läufst. Wenige Wiederholungen, volle Pausen – Qualität statt Müdigkeit.',
        kraft_schwimm: 'Latissimus, Schultern und Trizeps liefern den Vortrieb im Wasser. Zugkraft an Land macht jeden Zug kräftiger – und stabile Schultern bleiben gesund.',
        kraft_rad: 'Hüftstreckung und einbeinige Kraft bringen Watt aufs Pedal, besonders bergauf und in der Aero-Position; der untere Rücken hält die Position länger.',
        kraft_erhalt: 'Im Taper bleibt Kraft erhalten, wenn du sie kurz und leicht anstößt – wenige Sätze mit Reserve, keine Muskelkater-Gefahr vor dem Rennen.',
      };
      const QUELLE = {
        kraft_rumpf: 'Hibbs et al., Sports Med 2008 · Lauersen et al., Br J Sports Med 2014', kraft_explosiv: 'Saunders et al., J Strength Cond Res 2006 · Barnes & Kilding, Sports Med 2015',
        kraft_schwimm: 'Crowley et al., Sports Med 2017', kraft_rad: 'Rønnestad & Mujika, Scand J Med Sci Sports 2014', kraft_erhalt: 'Bosquet et al., Med Sci Sports Exerc 2007 · Rønnestad & Mujika, Scand J Med Sci Sports 2014',
      };
      const bau = s.typ === 'kraft_explosiv' ? ['10 min aufwärmen mit Lauf-ABC und 3 Steigerungen', 'Sprünge: Hürdensprünge, Ausfallschritt-Sprünge, Skater – 3 × 5, volle Pausen', '2 schwere Grundübungen: 3 × 3–5 Wdh.', 'Workout mit Erklärungen öffnen'] : [s.typ === 'kraft_erhalt' ? '5 min aufwärmen' : '5–8 min aufwärmen', haupt, 'Workout mit Erklärungen öffnen – Übungen passend zu deinem Ort'];
      const bauKurz = s.typ === 'kraft_explosiv' ? bau.slice(0, -1) : [bau[0], ziel === 'kraft' ? 'Hauptteil schwer – 2–3 min Pause zwischen den Sätzen' : ziel === 'power' ? 'Hauptteil explosiv – wenige Wiederholungen, volle Pausen' : ziel === 'stabil' ? 'Hauptteil leicht und kontrolliert' : 'Hauptteil mit 1–3 Wiederholungen Reserve']; // Version 50
      bau.splice(bau.length - 1, 0, ...wunschZeilen(WU)); // Version 49 · Version 50: dazugenommen, getauscht, herausgenommen
      Object.assign(D, { titel: name, art: 'kraft', bau, bauKurz, warum: WARUM[s.typ] || (PL.E.length ? 'Schweres Krafttraining verbessert die Lauf- und Radökonomie und senkt das Verletzungsrisiko deutlich.' : 'Kraft an mindestens zwei Tagen pro Woche empfiehlt die WHO – für Muskeln, Knochen und Stoffwechsel.'), quelle: QUELLE[s.typ] || (PL.E.length ? 'Rønnestad & Mujika, Scand J Med Sci Sports 2014 · Lauersen et al., Br J Sports Med 2014' : 'Bull et al., Br J Sports Med 2020'), link: { ziel: 'training/gym/workout', text: 'Workout öffnen', fn: (tag) => window.tfGym && tfGym.vorlage && tfGym.vorlage(Object.assign(gymAuftrag(s, w, PL), tag ? { tag, k: wunschKey(tag, s) } : {})) } }); // Version 50: mit Tag – was du im Workout änderst, steht danach auch im Plan
    }
    if (s.sport === 'mobil') {
      // Version 24: sechs Einheiten statt zwei
      const MOB = {
        mobil_yoga: ['yoga', 'huefte', 'Yoga: Hüfte & Rücken', 'Löst Hüfte, Beinrückseite und Rücken – gut an lockeren Tagen und nach langen Einheiten.', 'Polsgrove et al., Int J Yoga 2016'],
        mobil_pilates: ['pilates', 'rumpf', 'Pilates: Rumpf & Haltung', 'Kräftigt die tiefe Rumpfmuskulatur, die Kraft von den Beinen überträgt und den Rücken schützt.', 'Kloubec, J Strength Cond Res 2010'],
        mobil_schulter: ['yoga', 'schulter', 'Yoga: Schultern & Brust', 'Öffnet Brust und Schultern, die vom Schwimmen und der Aero-Position eng werden – mehr Zugweite, weniger Nackenzug.', 'Polsgrove et al., Int J Yoga 2016'],
        mobil_abend: ['yoga', 'entspannung', 'Yoga: Abend & Atmung', 'Ruhige Haltungen und langsame Atmung senken den Puls und bereiten den Schlaf vor – der Teil der Erholung, den du steuern kannst.', 'Polsgrove et al., Int J Yoga 2016 · Watson et al., Sleep 2015'],
        mobil_ruecken: ['pilates', 'ruecken', 'Pilates: Rücken', 'Streckt und kräftigt die Rückenstrecker – wer viel im Sattel sitzt und am Schreibtisch, braucht genau das.', 'Kloubec, J Strength Cond Res 2010'],
        mobil_balance: ['mix', 'balance', 'Mix: Gleichgewicht & Füße', 'Einbeinstand und Fußarbeit stärken Sprunggelenk und Fuß – Stabilität bei jedem Schritt, weniger Umknicken auf dem Trail.', 'Lauersen et al., Br J Sports Med 2014'],
      };
      const [stil, fokus, titel, warum, quelle] = MOB[s.typ] || MOB.mobil_pilates;
      Object.assign(D, { titel, bau: [s.min + ' min ruhig und kontrolliert, mit langsamer Atmung', 'Einheit mit Anleitung öffnen'], warum, quelle, link: { ziel: 'training/flow/einheit', text: 'Einheit öffnen', fn: () => window.tfFlow && tfFlow.vorlage && tfFlow.vorlage({ stil, fokus, dauer: s.min }) } });
    }
    if (s.typ === 'rennen' && s.neben) { // Version 27: B-, C- und Liga-Rennen
      const N = s.neben, fmt = N.notiz ? N.notiz.split(' · ')[0] : '', liga = !!N.liga;
      Object.assign(D, { titel: N.name, art: 'renn', bau: [(fmt || 'Wettkampf') + (liga ? ' – für dein Team' : ''), 'Einlaufen bzw. Einfahren 15–20 min mit 3–4 kurzen Steigerungen', N.prio === 'C' ? 'Als harte Einheit nutzen – kontrolliert anfangen, hinten raus zulegen' : 'Voll fahren: Start und Wechsel sind bei kurzen Rennen die halbe Miete'],
        warum: N.prio === 'C' ? 'Trainingsrennen: ersetzt eine harte Einheit, davor und danach geht der Plan normal weiter.' : 'Wichtiges Rennen' + (liga ? ' für die Liga' : '') + ': am Vortag kurz und locker, zwei Tage vorher nichts Hartes, danach locker – so bist du frisch, ohne den Trainingsfluss zu verlieren.',
        quelle: 'Mujika & Padilla, Med Sci Sports Exerc 2003 · Pyne et al., Int J Sports Physiol Perform 2009', link: N.strecke ? { ziel: 'rennen/strecke/' + N.strecke, text: 'Strecke ansehen' } : { ziel: 'rennen', text: 'Zu deinen Rennen' } });
    } else if (s.typ === 'rennen') Object.assign(D, { titel: (P.rname || (PL.item && PL.item.lang) || 'Rennen'), art: 'renn', bau: ['Aufwärmen wie geübt', 'Pacing und Verpflegung nach Plan – die ersten Minuten bewusst kontrolliert', 'Genießen'], warum: 'Dafür hast du trainiert.', link: { ziel: 'rennen/rechner', text: 'Rennrechner öffnen' } });
    D.ziele = ziele(s.sport, D.art === 'sweetspot' ? 'sweetspot' : D.art, PL);
    D.fuehl = FUEHL[{ locker: 'locker', mittel: 'mittel', schwelle: 'schwelle', sweetspot: 'schwelle', hart: 'hart', renn: 'renn', test: 'test' }[D.art]] || '';
    if (s.wunsch && s.wunsch.haupt) D.bau = D.bau.concat([(s.wunsch.st > 0 ? 'Härter' : 'Leichter') + ' als geplant: Hauptteil ' + s.wunsch.haupt[0] + ' statt ' + s.wunsch.haupt[1]]); // Version 62
    if (s.wunsch && (s.wunsch.minSt || s.wunsch.min0) !== s.min && festerHauptteil(s)) { // Version 49: andere Länge bei Intervallen – der Hauptteil bleibt
      const wort = s.sport === 'rad' ? 'fahren' : s.sport === 'schwimmen' ? 'schwimmen' : 'laufen';
      D.bau = D.bau.concat([s.min > (s.wunsch.minSt || s.wunsch.min0) ? 'Länger als geplant: Die zusätzlichen Minuten locker – vor oder nach dem Hauptteil. Die ' + (s.typ === 'lang_renn' ? 'Rennblöcke' : 'Intervalle') + ' bleiben, wie sie sind' : 'Kürzer als geplant: Ein- und Aus' + wort + ' knapper – der Hauptteil bleibt']);
    }
    return D;
  }
  // Version 24: Vorlage im Gym, Titel und (falls fest) das Ziel je Kraft-Typ des Plans
  /* Version 50: was das Gym für eine Kraft-Einheit baut – Vorlage, Ziel und Dauer, dazu deine Änderungen. Eine Quelle für
     „Workout öffnen“, die Liste „Dein Workout“ im Plan und den Editor. Eigene Gym-Einheiten: das Ziel folgt der Härte. */
  const kraftZielVon = (s, w, PL) => (s.eigen ? { hart: 'kraft', mittel: 'aufbau' }[s.eigen.art] || 'stabil' : (KRAFT_K[s.typ] || KRAFT_K.kraft_ganz)[2] || kraftZiel(w, PL));
  function gymAuftrag(s, w, PL) {
    const WU = s.wunsch || null, o = WU ? Object.assign({}, s, { typ: WU.typ0 }) : s;
    return { vorlage: (WU && WU.f) || fokusPlan(o), ziel: kraftZielVon(o, w, PL), dauer: WU ? WU.m : s.min, plus: (WU && WU.x) || null, tausch: (WU && WU.t) || null, weg: (WU && WU.w) || null };
  }
  function wunschZeilen(WU) { // Zeilen im Ablauf: was du an den Übungen geändert hast
    const Z = []; if (!WU) return Z;
    if (WU.x && WU.x.length) Z.push('Dazu von dir: ' + WU.x.map((id) => (window.tfGym && tfGym.name && tfGym.name(id)) || id).join(', ') + ' – am Ende des Hauptteils');
    const tt = (WU.tt || []).filter(Boolean); if (tt.length) Z.push('Von dir getauscht: ' + tt.join(', '));
    if (WU.wn && WU.wn.length) Z.push('Herausgenommen: ' + WU.wn.join(', '));
    return Z;
  }
  const KRAFT_K = {
    kraft_ganz: ['ganz', 'Kraft: Ganzkörper', null], kraft_lauf: ['laeufer', 'Kraft: Beine & Rumpf', null], kraft_oben: ['oben', 'Kraft: Oberkörper', null], kraft_unten: ['beine', 'Kraft: Beine & Gesäß', null],
    kraft_rumpf: ['core', 'Kraft: Rumpf & Hüfte', 'stabil'], kraft_explosiv: ['laeufer', 'Kraft: Explosiv', 'power'], kraft_schwimm: ['schwimmer', 'Kraft: Zug & Schulter', null], kraft_rad: ['rad', 'Kraft: Hüfte & Beine', null], kraft_erhalt: ['ganz', 'Kraft: Erhalt', 'stabil'],
  };
  const ART_FARBE = { locker: 'green', mittel: 'yellow', schwelle: 'orange', sweetspot: 'orange', hart: 'red', renn: 'pink', test: 'purple', kraft: 'purple' };
  const ART_NAME = { locker: 'locker', mittel: 'zügig', schwelle: 'Schwelle', sweetspot: 'Sweet Spot', hart: 'hart', renn: 'Renntempo', test: 'Test', kraft: 'Kraft' };

  /* =====================================================================
     Zustand, Speichern, Abgleich mit Garmin
     ===================================================================== */
  let P = null, E = null, schritt = 0, woche = null, offen = null, saveT = null, offenSpeichern = false, kontoVon = null;
  let tauschModus = false; // Version 48: die Verschieben-Griffe an den Tagen erscheinen erst im Modus „Tage verschieben“
  function laden() {
    const uid = A().konto().uid || null;
    if (uid !== kontoVon) { kontoVon = uid; offenSpeichern = false; E = null; schritt = 0; woche = null; offen = null; }
    if (offenSpeichern) return; // eigene Änderung ist unterwegs zum Server – nicht mit älterem Stand überschreiben
    const r = A().state.rechner || {}; P = r.plan && r.plan.v === 1 && Array.isArray(r.plan.sporte) ? JSON.parse(JSON.stringify(r.plan)) : null; if (P && !P.erledigt) P.erledigt = {};
    if (P) { const X = eigenSauber(P.extra); if (X.length) P.extra = X; else delete P.extra; } // Version 15: eigene Einheiten
    if (P) { const R = ersatzSauber(P.ersatz); if (R.length) P.ersatz = R; else delete P.ersatz; } // Version 17: ersetzte Sportarten
    if (P) { const V = varSauber(P.variante); if (V) P.variante = V; else delete P.variante; } // Version 28: Training heute angepasst
    if (P) { const W = wunschSauber(P.wunsch); if (W) P.wunsch = W; else delete P.wunsch; } // Version 49: selbst eingestellt
    if (P) { const O = ausglSauber(P.ohneAusgleich); if (O.length) P.ohneAusgleich = O; else delete P.ohneAusgleich; } // Version 62: zurückgenommene Ausgleiche
  }
  function speichern(sofort) {
    const r = Object.assign({}, A().state.rechner || {}); if (P) r.plan = JSON.parse(JSON.stringify(P)); else delete r.plan;
    A().setRechner(r);
    clearTimeout(saveT); offenSpeichern = true;
    saveT = setTimeout(() => A().api('POST', '/api/rechner', { plan: P ? JSON.parse(JSON.stringify(P)) : null })
      .then(() => { offenSpeichern = false; morgenBald(); }) // Version 68: der Morgen-Push sagt dasselbe wie der neue Plan
      .catch((e) => { offenSpeichern = false; A().toast('Plan nicht gespeichert: ' + e.message); }), sofort ? 0 : 700);
  }
  const typK = (s) => (s.wunsch && s.wunsch.typ0) || s.typ; // Version 49: Der Schlüssel bleibt der des Plans – auch wenn du den Schwerpunkt einer Einheit änderst
  const schluessel = (datum, s) => datum + '#' + s.sport + '#' + typK(s) + (s.nr ? s.nr : '');
  /* Version 47: welche Aufzeichnung der Uhr zu welcher geplanten Einheit gehört. Ausdauer nach Sportart; Kraft auch, wenn sie
     als „Cardio“ oder „Fitnessgerät“ aufgezeichnet wurde; Pilates & Yoga an Yoga, Pilates, Mobility oder Atemübungen. */
  const UHR_AUCH = (window.TF_EIGEN && window.TF_EIGEN.AUCH) || {};
  function garminTag(datum, s, L) {
    const g = SP[s.sport] && SP[s.sport].garmin, auch = UHR_AUCH[s.sport]; if (!g && !auch) return null;
    const B = (rowsOf('belastung') || []).filter((b) => b.date === datum && !b.eigen && ((g && b.sport === g) || (auch && auch.test(String(b.type || '')))));
    if (!B.length) return null;
    const mi = (b) => (window.tfEinheit && tfEinheit.minuten ? tfEinheit.minuten(b) : +b.min || 0); // Version 25: Kraft mit Pausen, wie in der Analyse
    // Mehrere Einheiten derselben Sportart an einem Tag (L = alle Einheiten des Tages): jede Aufzeichnung zählt für die Einheit,
    // zu deren Dauer sie am besten passt – ein kurzer Lauf hakt nicht auch den langen ab. Sind alle versorgt, zählt eine
    // weitere Aufzeichnung zu der, die ihr am nächsten liegt (eine geteilte Aufzeichnung bleibt so eine Einheit).
    const G = Array.isArray(L) ? L.filter((x) => x.sport === s.sport && x.typ !== 'rennen') : [];
    let m;
    if (G.length > 1 && G.includes(s)) {
      const frei = G.slice(), sum = new Map(G.map((x) => [x, 0]));
      B.map(mi).filter((x) => x > 0).sort((x, y) => y - x).forEach((min) => {
        const K = frei.length ? frei : G; let best = K[0], bd = Infinity;
        K.forEach((x) => { const d = Math.abs(Math.log(min / Math.max(5, x.min))); if (d < bd) { bd = d; best = x; } });
        sum.set(best, sum.get(best) + min); const i = frei.indexOf(best); if (i >= 0) frei.splice(i, 1);
      });
      m = sum.get(s);
    } else m = B.reduce((x, b) => x + mi(b), 0);
    return m >= Math.min(15, s.min * 0.5) ? m : null;
  }
  function status(datum, s, L) { // L (optional): alle Einheiten des Tages – für die Zuordnung der Uhr-Aufzeichnungen
    const g = garminTag(datum, s, L);
    if (s.eigen) { // Version 15: eigene Einheit – dein Haken zählt, sonst die Uhr
      if (s.eigen.f === 1) return { ok: true, quelle: g ? 'garmin' : 'du', min: g };
      if (s.eigen.f === 0) return { ok: false, verpasst: datum < localDate() };
      return g ? { ok: true, quelle: 'garmin', min: g } : { ok: false, verpasst: datum < localDate() };
    }
    const k = schluessel(datum, s), manuell = P.erledigt[k];
    if (manuell === 1) return { ok: true, quelle: g ? 'garmin' : 'du', min: g };
    if (manuell === 0) return { ok: false, verpasst: datum < localDate() };
    if (g) return { ok: true, quelle: 'garmin', min: g };
    return { ok: false, verpasst: datum < localDate() };
  }
  let cache = { k: null, PL: null };
  function planJetzt() { if (!P) return null; const k = JSON.stringify([P.sporte, P.ziel, P.haupt, P.rsport, P.rdist, P.rdatum, P.wochen, P.start, P.stunden, P.tage, P.lang, P.niveau, P.profi, P.stand, P.aktuell, P.rhythmus, P.kraftN, P.mobilN, P.modell, P.tests, P.langMax, (athlet().standard || []).length, nebenSig()]); if (cache.k !== k) cache = { k, PL: rechnen(P), W: {} }; return cache.PL; }
  function wocheVon(PL, i, ohneW) { // ohneW (Version 62): die Woche vor deinen eigenen Einstellungen – für die Vorschau im Regler
    if (!cache.W[i]) cache.W[i] = wocheBauen(PL, i);
    const Q = tauschFuer(i, PL), v = sanftVon(), E2 = entlastFuer(i, PL);
    let k = String(i), W = cache.W[i];
    if (Q.length) {
      k = i + ':' + Q.map((t) => t.von + '-' + t.nach).join(',');
      if (!cache.W[k]) cache.W[k] = anpassen(cache.W[i], Q);
      W = cache.W[k];
    }
    if (v) {
      k += '|' + v.ab + '-' + v.bis;
      if (!cache.W[k]) cache.W[k] = sanftAnwenden(W, PL, i, v);
      W = cache.W[k];
    }
    if (E2.length) { // Version 13: Entlastungstage
      k += '|e' + E2.join(',');
      if (!cache.W[k]) cache.W[k] = entlastAnwenden(W, PL, i, E2);
      W = cache.W[k];
    }
    const R = ersatzFuer(i, PL);
    if (R.length) { // Version 17: Sportart ersetzt
      k += '|r' + R.map((x) => [x.id, x.d || x.w, x.k || x.ab, x.von, x.nach].join('/')).join(',');
      if (!cache.W[k]) cache.W[k] = ersatzAnwenden(W, PL, i, R);
      W = cache.W[k];
    }
    const X = extraFuer(i, PL);
    if (X.length) { // Version 15: eigene Einheiten (der heutige Tag gehört zum Schlüssel: nur kommende Tage werden angepasst)
      k += '|x' + localDate() + ':' + X.map((x) => [x.id, x.d, x.sport, x.art, x.min, x.schwer || '', x.name || '', x.f == null ? '' : x.f].join('/')).join(',');
      if (!cache.W[k]) cache.W[k] = extraAnwenden(W, PL, i, X);
      W = cache.W[k];
    }
    const WU = ohneW ? null : wunschFuer(i, PL), U = ohneW ? 0 : vorRest(PL, i);
    if (WU || U) { // Version 49: selbst eingestellt – Länge, Schwerpunkt, Übungen dazu · Version 62: dazu der Wochen-Ausgleich (U: was aus der Vorwoche offen blieb)
      k += '|w' + JSON.stringify(WU || 0) + gymStand() + '|u' + U + ausglStand(i, PL);
      if (!cache.W[k]) cache.W[k] = wunschAnwenden(W, PL, i, WU || {}, U);
      W = cache.W[k];
    }
    const AB = ohneW ? null : ablaufFuer(i, PL);
    if (AB) { // Version 70: Einheiten mit eigenem Ablauf
      k += '|a' + AB.sig;
      if (!cache.W[k]) cache.W[k] = ablaufAnwenden(W, PL, i, AB.E);
      W = cache.W[k];
    }
    return W;
  }
  // Version 62: Was der Ausgleich in der Vorwoche nicht mehr unterbringen konnte, tragen die ersten Tage dieser Woche
  function vorRest(PL, i) { return i > 0 && wunschFuer(i - 1, PL) ? wocheVon(PL, i - 1).ausglRest || 0 : 0; }
  // Version 13: Vorschau – dieselbe Woche mit einem zusätzlichen Tausch, ohne etwas zu speichern (Was-wäre-wenn, Domino)
  function wocheMit(PL, i, extra) {
    if (!cache.W[i]) cache.W[i] = wocheBauen(PL, i);
    const Q = tauschFuer(i, PL).concat(extra || []), v = sanftVon(), E2 = entlastFuer(i, PL);
    let W = Q.length ? anpassen(cache.W[i], Q) : cache.W[i];
    if (v) W = sanftAnwenden(W, PL, i, v);
    if (E2.length) W = entlastAnwenden(W, PL, i, E2);
    const R = ersatzFuer(i, PL); if (R.length) W = ersatzAnwenden(W, PL, i, R); // Version 17
    const X = extraFuer(i, PL); if (X.length) W = extraAnwenden(W, PL, i, X);
    let WU = wunschFuer(i, PL); const U = vorRest(PL, i); // Version 49: auch die Vorschau nimmt die Einstellung mit auf den neuen Tag
    if (WU || U) { (extra || []).forEach((t) => { if (WU) WU = wunschTausch(WU, PL.W[i], t.von, t.nach); }); W = wunschAnwenden(W, PL, i, WU || {}, U); }
    const AB = ablaufFuer(i, PL); if (AB) W = ablaufAnwenden(W, PL, i, (extra || []).reduce((e, t) => wunschTausch(e, PL.W[i], t.von, t.nach), AB.E)); // Version 70
    return W;
  }
  function extraFuer(i, PL) {
    const L = P && Array.isArray(P.extra) ? P.extra : [], w = PL.W[i]; if (!w || !L.length) return [];
    const bis = plus(w.start, 6);
    return L.filter((x) => x.d >= w.start && x.d <= bis);
  }
  function extraAnwenden(woche, PL, i, X) {
    const w = PL.W[i], h0 = localDate(), ES = woche.ES.map((L) => L.map((s) => Object.assign({}, s))), notizen = (woche.notizen || []).slice();
    X.forEach((x) => { const d = wt(x.d); ES[d].push(eigenEinheit(x, d)); });
    const weich = (d) => ES[d].filter((s) => !s.eigen && s.hart === 2 && s.sport !== 'schwimmen' && !s.lang && s.typ !== 'test' && s.typ !== 'rennen');
    X.filter((x) => x.art === 'hart').forEach((x) => { // harte eigene Einheit: die harte Plan-Einheit direkt davor oder danach wird locker
      const d = wt(x.d);
      [d - 1, d + 1].filter((n) => n >= 0 && n <= 6 && plus(w.start, n) >= h0).forEach((n) => {
        const L = weich(n); if (!L.length) return;
        L.forEach((s) => { s.vorher = s.typ; s.typ = 'locker'; s.hart = 0; s.q = false; s.angepasst = d; s.wegen = x.id; });
        notizen.push({ art: 'locker', tag: n, neben: d, eigen: true });
      });
    });
    return Object.assign({}, woche, { ES, notizen });
  }
  function eigenHinzu(x) {
    laden(); if (!P) return null;
    const y = eigenSauber([Object.assign({ id: eigenId() }, x)])[0]; if (!y) return null;
    P.extra = eigenSauber((P.extra || []).concat(y));
    speichern(true);
    return P.extra.find((z) => z.id === y.id) ? y : null;
  }
  function eigenWeg(id) {
    laden(); if (!P) return;
    P.extra = (P.extra || []).filter((x) => x.id !== id); if (!P.extra.length) delete P.extra;
    if (P.wunsch) { Object.keys(P.wunsch).filter((k) => k.endsWith(':' + id)).forEach((k) => delete P.wunsch[k]); if (!Object.keys(P.wunsch).length) delete P.wunsch; } // Version 50: ihre Einstellung geht mit
    if (BK()) BK().einheitenWeg((k) => k.endsWith(':' + id)); // Version 70: ihr Ablauf auch
    speichern(true);
  }
  function eigenErledigt(id, f) { laden(); if (!P) return; const x = (P.extra || []).find((y) => y.id === id); if (!x) return; x.f = f; speichern(); }
  // Version 16: Workout in Gym oder Pilates & Yoga gespeichert → die offene eigene Einheit von heute ist erledigt
  function eigenAuto(sport, d) { // d (Version 52): der Tag des Workouts – sonst heute
    laden(); if (!P || !Array.isArray(P.extra)) return false;
    const x = P.extra.find((y) => y.d === (d || localDate()) && y.sport === sport && y.f !== 1); if (!x) return false;
    x.f = 1; speichern(true); return true;
  }
  /* Version 47: Workout in der App abgeschlossen (Gym, Pilates & Yoga) → es steht sofort im Plan. Reihenfolge: die geplante
     Einheit dieser Sportart von heute bekommt den Haken; sonst eine offene eigene Einheit; sonst wird das Workout als eigene,
     erledigte Einheit von heute eingetragen – so zählt es in Woche, Belastung und Form. → { art: 'plan' | 'eigen' | 'neu', titel } */
  function fertig(sport, o) {
    laden(); if (!P || !SP[sport]) return null;
    o = o || {};
    const heute0 = localDate(), h0 = /^\d{4}-\d\d-\d\d$/.test(o.datum || '') && o.datum <= heute0 ? o.datum : heute0, PL = planJetzt(), i = wocheIndex(PL, h0); // Version 52: o.datum – ein Workout von gestern, das Dreiklang heute selbst abschließt
    if (i != null) {
      const TL = wocheVon(PL, i).ES[wt(h0)] || [], L = TL.filter((x) => x.sport === sport && !x.eigen && x.typ !== 'rennen');
      const s = L.find((x) => !status(h0, x, TL).ok) || L[0];
      if (s) { P.erledigt[schluessel(h0, s)] = 1; speichern(true); return { art: 'plan', titel: beschreiben(s, PL, PL.W[i]).titel }; }
    }
    if (eigenAuto(sport, h0)) return { art: 'eigen', titel: '' };
    const da = (P.extra || []).find((y) => y.d === h0 && y.sport === sport && y.f === 1);
    if (da) { // Version 52: dieselbe Einheit ist länger geworden (Cardio danach abgehakt) – ihre Minuten ziehen nach
      const m = Math.round(+o.min || 0), n = String(o.name || '').slice(0, 40);
      if (n && da.name === n && m > (+da.min || 0) && m <= 600) { da.min = m; speichern(true); }
      return { art: 'eigen', titel: '' };
    }
    const x = eigenHinzu(Object.assign({ d: h0, sport, art: o.rpe >= 8 ? 'hart' : o.rpe >= 1 && o.rpe <= 4 ? 'locker' : 'mittel', min: Math.max(5, Math.min(600, Math.round(+o.min || 30))), name: String(o.name || '').slice(0, 40), f: 1 }, o.schwer ? { schwer: o.schwer } : {}));
    return x ? { art: 'neu', titel: x.name || '' } : null;
  }
  const liste = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || '');
  /* Version 16: Blatt „Einheit hinzufügen“ – Tag, Sportart, wie hart, wie lange, schon erledigt. Darunter steht vorher, was
     sie zählt und welche harte Plan-Einheit daneben locker wird. Die letzte Wahl merkt sich nur dieses Gerät. */
  const EIGEN_LS = 'tf:eigen', EIGEN_NAME = { laufen: 'Laufen', rad: 'Rad', schwimmen: 'Schwimmen', kraft: 'Kraft', mobil: 'Pilates & Yoga', andere: 'Andere' };
  const EIGEN_SUB = { gefuehl: { locker: 'reden geht', mittel: 'kurze Sätze', hart: 'kaum reden' }, kraft: { locker: 'viel Reserve', mittel: '2–3 Wdh. Reserve', hart: '1–2 Wdh. Reserve' } };
  function eigenBlatt(PL, i) {
    const w = PL.W[i], h0 = localDate(), bis = plus(w.start, 6), W0 = wocheVon(PL, i);
    let mem = {}; try { mem = JSON.parse(localStorage.getItem(EIGEN_LS) || '{}') || {}; } catch (e) { mem = {}; }
    const x = { sport: EIGEN_SPORT.includes(mem.sport) ? mem.sport : 'kraft', art: EIGEN_ART.includes(mem.art) ? mem.art : 'mittel', name: typeof mem.name === 'string' ? mem.name.slice(0, 40) : '' };
    const schwerVon = (sp, alt) => (sp === 'kraft' ? (['ganz', 'unten', 'oben'].includes(alt) ? alt : 'ganz') : sp === 'mobil' ? (alt === 'yoga' ? 'yoga' : 'pilates') : null);
    x.schwer = schwerVon(x.sport, mem.schwer);
    x.min = mem.sport === x.sport && +mem.min >= 5 && +mem.min <= 600 ? Math.round(+mem.min / 5) * 5 : EIGEN_MIN[x.sport];
    let d = h0 >= w.start && h0 <= bis ? wt(h0) : h0 < w.start ? 0 : 6, fertig = plus(w.start, d) < h0, minAngefasst = false;
    const datum = () => plus(w.start, d);
    const box = el('div', { class: 'tf-rm tf-pl-eb' });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: 'Einheit hinzufügen' }), el('p', { class: 'tf-rm-sub', text: 'Woche ' + (i + 1) + ' · ' + dm(w.start) + '–' + dm(bis) }));
    if (BK()) { // Version 70: mit fertigem Ablauf aus dem Trainingskatalog
      const c = svgIco('i-chev'); c.classList.add('tf-chev'); const kat = el('button', { type: 'button', class: 'tf-zeile', id: 'eigen-katalog' }, el('span', { class: 'tf-zeile-ico' }, svgIco('i-book')), el('span', { class: 'tf-zeile-t' }, el('b', { text: 'Aus dem Trainingskatalog' }), el('small', { text: 'Fertige Einheiten mit Ablauf, Pausen und Zielwerten' })), c);
      kat.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); setTimeout(() => BK().offen(x.sport), 0); }); box.append(el('div', { class: 'tf-links tf-pl-eb-kat' }, kat));
    }
    // Tag
    const tage = el('div', { class: 'tf-pl-eb-tage', role: 'radiogroup', 'aria-label': 'Tag' });
    for (let n = 0; n < 7; n++) {
      const dn = plus(w.start, n);
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(n === d), class: 'tf-pl-eb-tag' + (dn === h0 ? ' heute' : ''), 'aria-label': WT_LANG[n] + ', ' + dm(dn) + (dn === h0 ? ', heute' : '') },
        el('small', { text: dn === h0 ? 'Heute' : WT[n] }), el('b', { class: 'num', text: String(+dn.slice(8, 10)) }));
      b.addEventListener('click', () => { const vorher = datum() < h0; d = n; if ((datum() < h0) !== vorher) fertig = datum() < h0; $$('button', tage).forEach((y, j) => y.setAttribute('aria-checked', String(j === d))); neu(); });
      tage.appendChild(b);
    }
    // Sportart
    const sporte = el('div', { class: 'tf-pl-eb-sport', role: 'radiogroup', 'aria-label': 'Sportart' });
    EIGEN_SPORT.forEach((sp) => {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(sp === x.sport), class: 'tf-pl-eb-s' }, svgIco(SP[sp].icon), el('span', { text: EIGEN_NAME[sp] }));
      b.addEventListener('click', () => {
        if (x.sport === sp) return;
        x.sport = sp; x.schwer = schwerVon(sp, null); if (!minAngefasst) x.min = EIGEN_MIN[sp];
        $$('button', sporte).forEach((y) => y.setAttribute('aria-checked', String(y === b)));
        zusatzBauen(); artBauen(); neu();
      });
      sporte.appendChild(b);
    });
    // je nach Sportart: Schwerpunkt, Pilates oder Yoga, Name der Sportart
    const zusatz = el('div', { class: 'tf-field' });
    const seg = (items, cur, on, label) => {
      const g = el('div', { class: 'tf-seg tf-pl-tb-seg', role: 'group', 'aria-label': label });
      items.forEach(([v, t, klein]) => { const b = el('button', { type: 'button', 'aria-pressed': String(v === cur) }, t, klein ? el('small', { text: klein }) : null); b.addEventListener('click', () => { on(v); $$('button', g).forEach((y) => y.setAttribute('aria-pressed', String(y === b))); neu(); }); g.appendChild(b); });
      return g;
    };
    function zusatzBauen() {
      zusatz.replaceChildren(); zusatz.hidden = false;
      if (x.sport === 'kraft') zusatz.append(el('span', { text: 'Schwerpunkt' }), seg([['ganz', 'Ganzkörper'], ['unten', 'Beine'], ['oben', 'Oberkörper']], x.schwer, (v) => { x.schwer = v; }, 'Schwerpunkt'));
      else if (x.sport === 'mobil') zusatz.append(el('span', { text: 'Art' }), seg([['pilates', 'Pilates'], ['yoga', 'Yoga']], x.schwer, (v) => { x.schwer = v; }, 'Art'));
      else if (x.sport === 'andere') {
        const inp = el('input', { type: 'text', class: 'tf-input', id: 'eigen-name', maxlength: '40', autocomplete: 'off', placeholder: 'z. B. Tennis', value: x.name });
        const vor = el('div', { class: 'tf-chipset', role: 'group', 'aria-label': 'Vorschläge' });
        inp.addEventListener('input', () => { x.name = inp.value.slice(0, 40); $$('button', vor).forEach((y) => y.setAttribute('aria-pressed', String(y.textContent === x.name.trim()))); neu(); });
        EIGEN_ANDERE.forEach((n) => { const b = el('button', { type: 'button', 'aria-pressed': String(x.name === n) }, n); b.addEventListener('click', () => { x.name = n; inp.value = n; $$('button', vor).forEach((y) => y.setAttribute('aria-pressed', String(y === b))); neu(); }); vor.appendChild(b); });
        zusatz.append(el('label', { for: 'eigen-name', text: 'Welche Sportart?' }), inp, vor);
      } else zusatz.hidden = true;
    }
    // wie hart (Pilates & Yoga zählt immer ruhig)
    const artBox = el('div', { class: 'tf-field' });
    function artBauen() {
      artBox.hidden = x.sport === 'mobil';
      const sub = x.sport === 'kraft' ? EIGEN_SUB.kraft : EIGEN_SUB.gefuehl;
      artBox.replaceChildren(el('span', { text: 'Wie hart?' }), seg(EIGEN_ART.map((a) => [a, { locker: 'Locker', mittel: 'Mittel', hart: 'Hart' }[a], sub[a]]), x.art, (v) => { x.art = v; }, 'Wie hart?'));
    }
    // Dauer
    const minB = el('b', { class: 'num' });
    const setMin = (m) => { x.min = Math.max(5, Math.min(600, Math.round(m / 5) * 5)); minAngefasst = true; neu(); };
    const weniger = el('button', { type: 'button', 'aria-label': '5 Minuten weniger' }, '−'), mehr = el('button', { type: 'button', 'aria-label': '5 Minuten mehr' }, '+');
    weniger.addEventListener('click', () => setMin(x.min - 5)); mehr.addEventListener('click', () => setMin(x.min + 5));
    const schnell = el('div', { class: 'tf-chipset', role: 'group', 'aria-label': 'Dauer schnell wählen' });
    [[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1,5 h'], [120, '2 h']].forEach(([m, t]) => { const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-m': String(m) }, t); b.addEventListener('click', () => setMin(m)); schnell.appendChild(b); });
    // schon erledigt (heute und früher)
    const cb = el('input', { type: 'checkbox', id: 'eigen-fertig' });
    const sw = el('label', { class: 'tf-switch tf-pl-eb-fertig' }, cb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Schon erledigt', el('small', { text: 'Dann zählt sie gleich in Fitness und Form – außer deine Uhr hat sie aufgezeichnet, dann zählt die Messung.' })));
    cb.addEventListener('change', () => { fertig = cb.checked; neu(); });
    // was sie zählt
    const sum = el('p', { class: 'tf-pl-eb-sum', 'aria-live': 'polite' });
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'eigen-ok' }, svgIco('i-plus'), ' Hinzufügen');
    const los = el('button', { type: 'button', class: 'tf-btn', id: 'eigen-los' }, svgIco('i-play'), ' Hinzufügen und starten');
    const ab = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abbrechen');
    const eintrag = () => ({ d: datum(), sport: x.sport, art: x.sport === 'mobil' ? 'locker' : x.art, min: x.min, name: x.sport === 'andere' && x.name.trim() ? x.name.trim() : undefined, schwer: x.schwer || undefined });
    function neu() {
      minB.textContent = x.min < 60 ? x.min + ' min' : x.min % 60 ? dauer(x.min) : x.min / 60 + ' h';
      $$('button', schnell).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.m === x.min)));
      const bisHeute = datum() <= h0;
      sw.hidden = !bisHeute; cb.checked = bisHeute && fertig;
      los.hidden = !(datum() === h0 && (x.sport === 'kraft' || x.sport === 'mobil') && !fertig);
      const y = Object.assign({ id: 'vorschau' }, eintrag()), l = lastVon(eigenEinheit(y, d), w, PL), weich = [];
      if (y.art === 'hart') [d - 1, d + 1].filter((n) => n >= 0 && n <= 6 && plus(w.start, n) >= h0).forEach((n) => W0.ES[n].filter((t) => !t.eigen && t.hart === 2 && t.sport !== 'schwimmen' && !t.lang && t.typ !== 'test' && t.typ !== 'rennen').forEach((t) => weich.push(beschreiben(t, PL, w).titel + ' am ' + WT_LANG[n])));
      sum.textContent = 'Zählt mit etwa ' + l.tss + ' Belastungspunkten (TSS).' + (weich.length ? ' Weil sie hart ist, wird ' + liste(weich) + ' locker – zwei harte Tage direkt hintereinander ermüden mehr, als sie bringen.' : '');
    }
    function hinzu(starten) {
      const y = eigenHinzu(Object.assign(eintrag(), datum() <= h0 && fertig ? { f: 1 } : {}));
      if (!y) { A().toast('Nicht gespeichert – es gibt schon ' + EIGEN_MAX + ' eigene Einheiten. Entferne zuerst ältere.', 6000); return; }
      try { localStorage.setItem(EIGEN_LS, JSON.stringify({ sport: x.sport, art: x.art, min: x.min, schwer: x.schwer, name: x.name.trim() })); } catch (e) { /* nur Komfort */ }
      if (window.tfWissen) tfWissen.schliessen();
      const s = eigenEinheit(y, d), PL2 = planJetzt();
      woche = i; offen = schluessel(y.d, s);
      if (starten) { const D = eigenBeschreiben(s, PL2); if (D.link) { if (D.link.fn) D.link.fn(y.d); T.geh(D.link.ziel); } A().toast('Eingetragen – sobald du das Workout speicherst, ist sie abgehakt.', 5000); return; }
      renderPlan();
      const N = wocheVon(PL2, i).ES.flat().filter((t) => t.wegen === y.id);
      A().toast('Einheit hinzugefügt' + (N.length ? ' · daneben ist jetzt ' + (N.length === 1 ? 'eine harte Einheit' : N.length + ' harte Einheiten') + ' locker' : ''), 5000);
    }
    ok.addEventListener('click', () => hinzu(false)); los.addEventListener('click', () => hinzu(true));
    ab.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); });
    zusatzBauen(); artBauen();
    box.append(el('div', { class: 'tf-field' }, el('span', { text: 'Tag' }), tage), el('div', { class: 'tf-field' }, el('span', { text: 'Sportart' }), sporte), zusatz, artBox,
      el('div', { class: 'tf-field tf-pl-eb-dauer' }, el('span', { text: 'Dauer' }), el('div', { class: 'tf-stepper' }, weniger, minB, mehr), schnell), sw, sum,
      el('div', { class: 'tf-form-actions' }, ok, los, ab));
    neu();
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
  }
  /* ---------- Version 17: Sportart einer Einheit ersetzen ----------
     Kein Rad diese Woche, das Bad hat zu? Eine Einheit – oder alle einer Sportart in dieser Woche, ab heute – bekommt eine
     andere Sportart oder fällt aus. Der Rest des Plans bleibt. Die Rolle bleibt (hart bleibt hart, lang bleibt lang), die
     Dauer passt sich an: Laufen belastet Beine und Sehnen mehr als Rad und Schwimmen, deshalb wird ein Lauf statt einer
     Ausfahrt kürzer – und nie länger als der längste Lauf dieser Woche. Wer im Plan sonst nicht läuft, bekommt Laufen und
     Gehen (höchstens 45 min). Gespeichert in plan.ersatz: { id, d, k } für eine Einheit (k = Sportart#Typ+Nr wie im Plan)
     oder { id, w, ab } für die ganze Woche; dazu von und nach (Sportart oder „frei“). */
  const ERSATZ_MAX = 60, ERSATZ_ZIEL = ['laufen', 'rad', 'schwimmen', 'kraft', 'mobil', 'frei'];
  const ERSATZ_F = { rad: { laufen: 0.6, schwimmen: 0.6 }, laufen: { rad: 1.3, schwimmen: 0.9 }, schwimmen: { laufen: 0.8, rad: 1.2 } };
  const einheitK = (s) => s.sport + '#' + typK(s) + (s.nr ? s.nr : '');
  function ersatzSauber(L) {
    const tagOk = (x) => /^\d{4}-\d\d-\d\d$/.test(x || '');
    return (Array.isArray(L) ? L : []).filter((x) => x && /^[a-z0-9]{4,12}$/.test(x.id || '') && ERSATZ_ZIEL.includes(x.nach) && ['laufen', 'rad', 'schwimmen', 'kraft', 'mobil'].includes(x.von) && x.von !== x.nach
      && ((tagOk(x.d) && typeof x.k === 'string' && x.k.length <= 48) || (tagOk(x.w) && tagOk(x.ab))))
      .map((x) => (x.d ? { id: x.id, d: x.d, k: x.k, von: x.von, nach: x.nach } : { id: x.id, w: x.w, ab: x.ab, von: x.von, nach: x.nach }))
      .slice(-ERSATZ_MAX);
  }
  function ersatzFuer(i, PL) {
    const L = P && Array.isArray(P.ersatz) ? P.ersatz : [], w = PL.W[i]; if (!w || !L.length) return [];
    const bis = plus(w.start, 6);
    return L.filter((x) => (x.d && x.d >= w.start && x.d <= bis) || x.w === w.start);
  }
  const ersetzbar = (s) => !!s && !s.eigen && s.typ !== 'rennen' && !s.entlastet && SP[s.sport] && s.sport !== 'andere';
  /* Version 50: die Einheit, die vor dem Ersetzen hier stand. Ohne die Einstellung der ersetzten Einheit – deren Typ gehört
     nicht zum Original. (In Version 49 wurde der Schlüssel des Originals damit falsch gebildet: Eine ersetzte Einheit mit
     eigener Einstellung ließ sich nicht noch einmal ändern oder pausieren.) */
  const vorErsatz = (s) => { const e = s && s.ersetzt; if (!e) return s; const o = Object.assign({}, s, { sport: e.sport, typ: e.typ, min: e.min, nr: e.nr, hart: e.hart, lang: e.lang, q: e.q }); delete o.ersetzt; delete o.wunsch; return o; };
  function ersatzKappe(alle) { // nie länger als die längste Einheit dieser Sportart in der Woche (sonst vorsichtig)
    const max = (sp) => alle.filter((s) => (s.ersetzt ? s.ersetzt.sport : s.sport) === sp).reduce((m, s) => Math.max(m, s.ersetzt ? s.ersetzt.min : s.min), 0);
    return { laufen: max('laufen') || 75, schwimmen: max('schwimmen') || 60, rad: 300 };
  }
  function ersetze(s, nach, PL, kappe, e) {
    const t = s.typ, hart = s.hart === 2, mittel = s.hart === 1, lang = !!s.lang || t === 'lang', ruhig = /schwelle|css|sweetspot|renntempo|fahrtspiel|test/.test(t);
    let typ, min;
    if (nach === 'kraft') { typ = 'kraft_ganz'; min = zwischen(r5(s.min * 0.6), 30, 60); }
    else if (nach === 'mobil') { typ = 'mobil_yoga'; min = zwischen(r5(s.min * 0.5), 20, 45); }
    else {
      if (t === 'opener') typ = 'opener';
      else if (lang) typ = nach === 'schwimmen' ? 'ausdauer' : 'lang';
      else if (/kadenz|steiger|technik/.test(t)) typ = nach === 'laufen' ? 'steiger' : nach === 'rad' ? 'kadenz' : 'technik'; // locker mit kurzen Reizen bleibt so
      else if (nach === 'laufen') typ = hart ? (ruhig ? 'schwelle' : 'vo2') : mittel ? 'fahrtspiel' : 'locker';
      else if (nach === 'rad') typ = hart ? (ruhig ? 'schwelle' : 'vo2') : mittel ? 'sweetspot' : 'locker';
      else typ = hart ? (ruhig ? 'css' : 'sprint') : mittel ? 'css' : 'technik';
      const f = AUSDAUER.includes(s.sport) ? (ERSATZ_F[s.sport] || {})[nach] || 1 : 1;
      min = zwischen(r5(s.min * f), 15, Math.max(15, kappe[nach] || 300));
    }
    const neu = Object.assign({}, s, { sport: nach, typ, min, lang: lang && (nach === 'laufen' || nach === 'rad'), nr: ':r' + e.id + '-' + s.typ + (s.nr ? s.nr : ''),
      ersetzt: { sport: s.sport, typ: s.typ, min: s.min, nr: s.nr, hart: s.hart, lang: !!s.lang, q: !!s.q, id: e.id, woche: !!e.w } });
    ['vorher', 'angepasst', 'wegen', 'sanft', 'nach', 'wunsch', 'ablauf'].forEach((x) => { delete neu[x]; }); // Version 50: auch die Einstellung des Originals bleibt beim Original
    if (nach === 'kraft' || nach === 'mobil') Object.assign(neu, { hart: nach === 'kraft' ? Math.min(1, s.hart) : 0, q: false });
    if (nach === 'laufen' && !PL.E.includes('laufen')) Object.assign(neu, { typ: 'laufgehen', hart: 0, q: false, lang: false, min: Math.min(neu.min, 45) }); // wer sonst nicht läuft: vorsichtig
    return neu;
  }
  function ersatzAnwenden(woche, PL, i, R) {
    const w = PL.W[i], notizen = (woche.notizen || []).slice(), kappe = ersatzKappe(woche.ES.flat());
    const ES = woche.ES.map((L, d) => {
      const datum = plus(w.start, d), out = [];
      L.forEach((s) => {
        const e = ersetzbar(s) ? R.find((x) => x.d === datum && x.k === einheitK(s)) || R.find((x) => x.w === w.start && x.von === s.sport && datum >= x.ab) : null;
        if (!e) { out.push(s); return; }
        if (e.nach === 'frei') { notizen.push({ art: 'frei', tag: d, id: e.id, woche: !!e.w, s: Object.assign({}, s) }); return; }
        out.push(ersetze(s, e.nach, PL, kappe, e));
      });
      return out;
    });
    return Object.assign({}, woche, { ES, notizen });
  }
  function ersatzWunschWeg(id) { // Version 50: die Einstellungen der Einheiten, die durch diese Ersetzung entstanden sind, gehen mit ihr
    const e = (P.ersatz || []).find((x) => x.id === id), mitAb = !!(BK() && Object.keys(((A().state.rechner || {}).baukasten || {}).e || {}).length); if (!e || (!P.wunsch && !mitAb)) return;
    const PL = planJetzt(), weg = new Set();
    (e.d ? [e.d] : [0, 1, 2, 3, 4, 5, 6].map((n) => plus(e.w, n))).forEach((d) => {
      const i = wocheIndex(PL, d); if (i == null) return;
      (wocheVon(PL, i).ES[wt(d)] || []).forEach((t) => { if (t.ersetzt && t.ersetzt.id === id) weg.add(wunschKey(d, t)); });
    });
    if (P.wunsch) { weg.forEach((k) => delete P.wunsch[k]); if (!Object.keys(P.wunsch).length) delete P.wunsch; }
    if (mitAb && weg.size) BK().einheitenWeg((k) => weg.has(k)); // Version 70: auch ihr eigener Ablauf
  }
  function ersatzSetzen(e) {
    laden(); if (!P) return null;
    const y = ersatzSauber([Object.assign({ id: eigenId() }, e)])[0]; if (!y) return null;
    const bis = y.w ? plus(y.w, 6) : null;
    // dieselbe Stelle nur einmal; wer die ganze Woche ersetzt, ersetzt auch einzelne Einheiten dieser Sportart darin
    const gleich = (x) => (y.d ? x.d === y.d && x.k === y.k : (x.w === y.w && x.von === y.von) || (x.d && x.d >= y.w && x.d <= bis && x.von === y.von));
    (P.ersatz || []).filter(gleich).forEach((x) => sicher(() => ersatzWunschWeg(x.id))); // Version 50
    P.ersatz = ersatzSauber((P.ersatz || []).filter((x) => !gleich(x)).concat(y));
    speichern(true);
    return y;
  }
  function ersatzWeg(id) { laden(); if (!P) return; sicher(() => ersatzWunschWeg(id)); P.ersatz = (P.ersatz || []).filter((x) => x.id !== id); if (!P.ersatz.length) delete P.ersatz; speichern(true); }
  function ersatzVerschieben(w, von, nach) { // Tag verschoben: ersetzte Einheiten wandern mit
    if (!P || !Array.isArray(P.ersatz)) return;
    const dv = plus(w.start, von), dn = plus(w.start, nach);
    P.ersatz.forEach((x) => { if (x.d === dv) x.d = dn; else if (x.d === dn) x.d = dv; });
  }
  const ERSATZ_NAME = { laufen: 'Laufen', rad: 'Rad', schwimmen: 'Schwimmen', kraft: 'Kraft', mobil: 'Pilates & Yoga', frei: 'Frei' };
  function ersatzBlatt(PL, i, datum, s0) {
    if (s0.ablauf) s0 = ohneWunsch(s0); // Version 70: ersetzt wird die Einheit des Plans
    const w = PL.W[i], h0 = localDate(), W0 = wocheVon(PL, i);
    const orig = vorErsatz(s0);
    const von = orig.sport, D0 = beschreiben(orig, PL, w), kappe = ersatzKappe(W0.ES.flat());
    // alle Einheiten dieser Sportart ab heute in dieser Woche (für „ganze Woche“), auch schon ersetzte und frei gelassene
    const dieWoche = [];
    W0.ES.forEach((L, d) => { const dx = plus(w.start, d); if (dx < h0) return; L.forEach((s) => { const o = s.ersetzt ? s.ersetzt.sport : s.sport; if (o === von && ersetzbar(s)) dieWoche.push([dx, s]); }); });
    (W0.notizen || []).filter((n) => n.art === 'frei' && n.s.sport === von && plus(w.start, n.tag) >= h0).forEach((n) => dieWoche.push([plus(w.start, n.tag), Object.assign({}, n.s, { frei: true })]));
    const ziele = ERSATZ_ZIEL.filter((x) => x !== von);
    let nach = s0.ersetzt ? s0.sport : ziele[0], ganz = !!(s0.ersetzt && s0.ersetzt.woche);
    const box = el('div', { class: 'tf-rm tf-pl-eb tf-pl-er' });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: ERSATZ_NAME[von] + ' ersetzen' }), el('p', { class: 'tf-rm-sub', text: WT_LANG[wt(datum)] + ', ' + dm(datum) + ' · ' + D0.titel + ' · ' + dauer(orig.min) }));
    const grid = el('div', { class: 'tf-pl-eb-sport', role: 'radiogroup', 'aria-label': 'Stattdessen' });
    ziele.forEach((sp) => {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(sp === nach), class: 'tf-pl-eb-s', 'data-ziel': sp }, svgIco(sp === 'frei' ? 'i-sofa' : SP[sp].icon), el('span', { text: ERSATZ_NAME[sp] }));
      b.addEventListener('click', () => { nach = sp; $$('button', grid).forEach((y) => y.setAttribute('aria-checked', String(y === b))); neu(); });
      grid.appendChild(b);
    });
    const n = dieWoche.length;
    const seg = el('div', { class: 'tf-seg tf-pl-tb-seg', role: 'group', 'aria-label': 'Wie viele Einheiten?' });
    [[false, 'Nur diese Einheit'], [true, n > 1 ? 'Alle ' + n + ' dieser Woche' : 'Diese Woche']].forEach(([v, t]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(v === ganz) }, t);
      b.addEventListener('click', () => { ganz = v; $$('button', seg).forEach((y, j) => y.setAttribute('aria-pressed', String((j === 1) === ganz))); neu(); });
      seg.appendChild(b);
    });
    const wieviel = el('div', { class: 'tf-field', hidden: n < 2 }, el('span', { text: 'Wie viele ' + ERSATZ_NAME[von] + '-Einheiten?' }), seg);
    const vorschau = el('ul', { class: 'tf-pl-er-l', 'aria-live': 'polite' }), warum = el('p', { class: 'tf-note' });
    // Version 50: die neue Einheit gleich einstellen – Schwerpunkt, Länge, Übungen (nur bei „Nur diese Einheit“)
    const einst = el('div', { class: 'tf-field tf-pl-er-e', id: 'ersatz-einstellen', hidden: true }), spaeter = el('p', { class: 'tf-note', id: 'ersatz-spaeter', hidden: true, text: 'Jede neue Einheit stellst du danach einzeln ein: antippen und „Workout anpassen“ oder „Anpassen“ wählen.' });
    let ET = null, etFuer = null;
    const bleibt = () => !ganz && nach !== 'frei' && !!s0.ersetzt && !s0.ersetzt.woche && s0.sport === nach; // dieselbe Ersetzung gilt schon – nur die Einstellung ändert sich
    function editorNeu() {
      const fuer = nach + '|' + ganz; if (fuer === etFuer) return;
      etFuer = fuer; ET = null; einst.replaceChildren(); einst.hidden = true; spaeter.hidden = !(ganz && nach !== 'frei');
      if (ganz || nach === 'frei') return;
      const basisS = bleibt() ? ohneWunsch(s0) : ersetze(orig, nach, PL, kappe, { id: 'vorschau' });
      ET = sicher(() => einstellTeil(basisS, datum, PL, i, { id: 'ersatz', wort: 'Vorschlag', wie: 'vorgeschlagen', W0: bleibt() ? s0.wunsch || null : null, ab: { min: s0.min, tss: lastVon(s0, w, PL).tss }, basis: { min: s0.min, tss: lastVon(s0, w, PL).tss }, geaendert: () => vorschauNeu() }));
      if (!ET) return;
      einst.append(el('span', { text: nach === 'kraft' ? 'So soll das Workout sein' : 'So soll die Einheit sein' }), el('div', { class: 'tf-va-eigen tf-va-nur' }, ...ET.teile));
      einst.hidden = false;
    }
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'ersatz-ok' }, 'Ändern');
    const zurueck = s0.ersetzt ? el('button', { type: 'button', class: 'tf-btn', id: 'ersatz-weg' }, 'Zurück zu ' + ERSATZ_NAME[von]) : null;
    const ab = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abbrechen');
    function neu() { editorNeu(); vorschauNeu(); }
    function vorschauNeu() {
      const L = ganz ? dieWoche : [[datum, orig]];
      vorschau.replaceChildren(...L.slice(0, 7).map(([dx, s]) => {
        const o = vorErsatz(s);
        const vorher = beschreiben(o, PL, w).titel + ' ' + dauer(o.min);
        if (nach === 'frei') return el('li', null, el('small', { text: WT[wt(dx)] }), el('span', { text: vorher }), el('b', { text: 'entfällt' }));
        const x = !ganz && ET ? ET.einheit() : ersetze(o, nach, PL, kappe, { id: 'vorschau' }); // Version 50: so, wie du sie eingestellt hast
        return el('li', null, el('small', { text: WT[wt(dx)] }), el('span', { text: vorher }), el('b', { text: String(beschreiben(x, PL, w).titel).replace(/[.!]$/, '') + ' ' + dauer(x.min) }));
      }));
      const rolle = orig.hart === 2 ? 'Harte Einheiten bleiben hart' : orig.lang ? 'Lange Einheiten bleiben lang' : 'Lockere Einheiten bleiben locker';
      warum.textContent = nach === 'frei' ? 'Die Einheit fällt aus – der Rest der Woche bleibt, wie er ist.'
        : nach === 'laufen' && !PL.E.includes('laufen') ? 'Laufen steht sonst nicht in deinem Plan – deshalb vorsichtig als Laufen und Gehen, höchstens 45 Minuten.'
          : rolle + '. ' + (nach === 'laufen' && von !== 'laufen' && AUSDAUER.includes(von) ? 'Laufen belastet Beine und Sehnen stärker, deshalb kürzer – und nie länger als dein längster Lauf dieser Woche.'
            : von === 'laufen' && nach === 'rad' ? 'Rad schont die Beine, deshalb etwas länger.'
              : nach === 'schwimmen' ? 'Schwimmen schont Beine und Gelenke; die Länge bleibt im Rahmen deiner Schwimmeinheiten.'
                : (nach === 'kraft' || nach === 'mobil') && AUSDAUER.includes(von) ? 'Kürzer, weil es die Ausdauer nicht ersetzt – aber der Tag bleibt aktiv.'
                  : nach === 'mobil' ? 'Ruhiger als Kraft – der Tag bleibt aktiv.' : nach === 'kraft' ? 'Kraft statt Pilates & Yoga – kurz und kontrolliert.' : 'Die Dauer passt sich der Sportart an.');
    }
    const zurueckMit = () => { // Version 70.1: „Rückgängig“ wie überall sonst – auch eine Einheit, die du selbst bearbeitet hattest, ist dann wieder da
      laden(); const F = ['ersatz', 'wunsch', 'variante'], a = JSON.stringify(F.map((k) => (P && P[k]) || null));
      return { text: 'Rückgängig', fn: () => { laden(); if (!P) return; JSON.parse(a).forEach((v, j) => { if (v) P[F[j]] = v; else delete P[F[j]]; }); speichern(true); offen = null; renderPlan(); heuteImPlan(); } };
    };
    ok.addEventListener('click', () => {
      const rueck = zurueckMit(), einzeln = !ganz && nach !== 'frei', X = einzeln && ET ? ET.aus() : null;
      const y = bleibt() ? { id: s0.ersetzt.id } : ganz ? ersatzSetzen({ w: w.start, ab: h0 > w.start ? h0 : w.start, von, nach }) : ersatzSetzen({ d: datum, k: einheitK(orig), von, nach });
      if (!y) { A().toast('Nicht gespeichert – es gibt schon ' + ERSATZ_MAX + ' Änderungen. Nimm zuerst ältere zurück.', 6000); return; }
      let eingestellt = false;
      if (einzeln) { // Version 50: die neue Einheit steht gleich so im Plan, wie du sie eingestellt hast
        const neuS = (wocheVon(PL, i).ES[wt(datum)] || []).find((t) => t.ersetzt && t.ersetzt.id === y.id);
        if (neuS) { const b = ohneWunsch(neuS); if (X || wunschVon(datum, b)) { wunschSetzen(datum, b, X); eingestellt = !!X; } }
      }
      if (window.tfWissen) tfWissen.schliessen();
      offen = null; woche = i; renderPlan(); heuteImPlan();
      A().toast(nach === 'frei' ? (ganz ? 'Diese Woche ohne ' + ERSATZ_NAME[von] : ERSATZ_NAME[von] + ' entfällt') : (ganz ? 'Diese Woche ' + ERSATZ_NAME[nach] + ' statt ' + ERSATZ_NAME[von] : ERSATZ_NAME[nach] + ' statt ' + ERSATZ_NAME[von] + (eingestellt ? ' – so, wie du sie eingestellt hast' : '')), 6000, rueck);
    });
    if (zurueck) zurueck.addEventListener('click', () => { const rueck = zurueckMit(); ersatzWeg(s0.ersetzt.id); if (window.tfWissen) tfWissen.schliessen(); offen = null; renderPlan(); heuteImPlan(); A().toast('Wieder ' + ERSATZ_NAME[von], 6000, rueck); });
    ab.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); });
    box.append(el('div', { class: 'tf-field' }, el('span', { text: 'Stattdessen' }), grid), wieviel, el('div', { class: 'tf-field' }, el('span', { text: 'So sieht es dann aus' }), vorschau), warum, einst, spaeter);
    if (zurueck) box.append(el('div', { class: 'tf-form-actions' }, zurueck));
    box.append(el('div', { class: 'tf-blatt-fuss' }, el('div', { class: 'tf-form-actions' }, ok, ab))); // Version 50: mit dem Editor ist das Blatt lang – „Ändern“ bleibt beim Scrollen sichtbar
    neu();
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
  }
  /* Version 13: Entlastungstag (aus dem Überlastungs-Wächter auf Heute). Statt des Geplanten höchstens 30 min ganz locker –
     wenn möglich Rad oder Schwimmen, weil das Beine und Sehnen schont; Pilates & Yoga bleibt. Ein freier Tag ist genauso gut.
     Gespeichert in plan.entlastung (Daten, höchstens 12). */
  const ENTLAST_MAX = 12;
  function entlastFuer(i, PL) {
    const L = (P && Array.isArray(P.entlastung) ? P.entlastung : null) || (Array.isArray(PL.P.entlastung) ? PL.P.entlastung : []), w = PL.W[i];
    if (!w) return [];
    const bis = plus(w.start, 6);
    return L.filter((d) => typeof d === 'string' && d >= w.start && d <= bis).sort();
  }
  function entlastAnwenden(woche, PL, i, tage) {
    const w = PL.W[i];
    const ES = woche.ES.map((L, d) => {
      if (!tage.includes(plus(w.start, d)) || L.some((s) => s.typ === 'rennen')) return L;
      const aus = L.filter((s) => AUSDAUER.includes(s.sport)), mobil = L.filter((s) => s.sport === 'mobil');
      if (!aus.length && !L.some((s) => s.sport === 'kraft')) return L;
      const sp = PL.E.includes('rad') ? 'rad' : PL.E.includes('schwimmen') ? 'schwimmen' : aus.length ? aus[0].sport : null;
      const neu = sp ? [{ sport: sp, typ: sp === 'schwimmen' ? 'technik' : 'locker', min: sp === 'laufen' ? 20 : 30, hart: 0, tag: d, entlastet: L.map((s) => Object.assign({}, s)) }] : [];
      return neu.concat(mobil.map((s) => Object.assign({}, s, { entlastetMit: true })));
    });
    return Object.assign({}, woche, { ES });
  }
  function entlasten(datum, an) {
    laden(); if (!P || !/^\d{4}-\d\d-\d\d$/.test(datum || '')) return false;
    const L = (Array.isArray(P.entlastung) ? P.entlastung : []).filter((d) => d !== datum && d >= plus(localDate(), -30));
    if (an !== false) L.push(datum);
    P.entlastung = L.sort().slice(-ENTLAST_MAX);
    speichern(true);
    return true;
  }
  /* Version 11: sanfte Woche nach einer Pause (rechner.sanft, aus „Willkommen zurück“ auf Heute):
     nichts Hartes und etwa zwei Drittel der geplanten Zeit – harte Einheiten werden locker, Kraft und Pilates & Yoga nur kürzer.
     Der Renntag bleibt, wie er ist. Nach ein paar Tagen Pause ist die Form noch da, Sehnen und Gelenke mögen aber einen
     ruhigen Wiedereinstieg (Gabbett, Br J Sports Med 2016). */
  const sanftVon = () => (window.tfTageslauf && tfTageslauf.sanft ? tfTageslauf.sanft() : null);
  function sanftAnwenden(woche, PL, i, v) {
    const w = PL.W[i]; if (!w) return woche;
    const tage = [0, 1, 2, 3, 4, 5, 6].filter((d) => { const dt = plus(w.start, d); return dt >= v.ab && dt <= v.bis; });
    if (!tage.length) return woche;
    const ES = woche.ES.map((L, d) => (!tage.includes(d) ? L : L.map((s) => {
      if (s.typ === 'rennen') return s;
      const n = Object.assign({}, s, { min: r5((s.min * 2) / 3), sanft: s });
      if (s.hart > 0 && s.sport !== 'kraft' && s.sport !== 'mobil') Object.assign(n, { typ: 'locker', hart: 0, q: false, lang: false });
      return n;
    })));
    return Object.assign({}, woche, { ES });
  }
  const wocheIndex = (PL, datum) => { const i = Math.floor((tag(datum) - tag(PL.start)) / (7 * DAY)); return i >= 0 && i < PL.N ? i : null; };

  /* ---------- Version 13: Auto-Regulierung – die heutige Einheit passt sich dem Tune an ----------
     Rot (Tune niedrig, Schutzmodus oder Überlastungs-Wächter): Harte und lange Einheiten werden kurz und locker,
     Kraft wird zur leichten Aktivierung. Gelb: ein Drittel weniger Intervalle, Intensität höchstens bis zur Schwelle bzw.
     am unteren Ende des Zielbereichs, lange Einheiten 20 % kürzer, Tests lieber verschieben. Läufe zusätzlich nach der
     Bein-Last (ACWR der Beine über 1,3 bzw. 1,5). HRV-gesteuertes Training brachte gleich gute oder bessere Fortschritte
     als starre Pläne (Kiviniemi et al., Eur J Appl Physiol 2007 · Javaloyes et al., IJSPP 2019). */
  const AUTO_CAP = { laufen: 40, rad: 60, schwimmen: 40 };
  const QUAL = ['schwelle', 'vo2', 'sweetspot', 'renntempo', 'css', 'sprint', 'fahrtspiel', 'cruise', 'huegel', 'tempowechsel', 'progressiv', 'berg', 'ueber_unter', 'aero', 'tempo', 'pyramide', 'rennsim', 'zugkraft']; // Version 24: neue harte Einheiten
  function autoStufe(s, datum) {
    if (datum !== localDate() || !s || s.eigen || s.typ === 'rennen' || s.entlastet || s.sport === 'mobil') return null;
    const H = heute(), gruende = [];
    let st = 0; // 0 nichts · 1 gelb · 2 rot
    if (H && H.date >= plus(localDate(), -1)) {
      if (H.ampel === 'rot') { st = 2; gruende.push('Tune ' + (H.score != null ? Math.round(H.score) + ' ' : '') + '(rot)'); }
      else if (H.ampel === 'gelb') { st = 1; gruende.push('Tune ' + (H.score != null ? Math.round(H.score) + ' ' : '') + '(gelb)'); }
    }
    st = schutz(s, st, gruende);
    // Version 63: Beschwerden im Zyklus, die du heute eingetragen hast – stark zählt wie ein roter Tag, spürbar wie ein gelber (nur mit „Im Plan berücksichtigen“)
    const zy = sicher(() => (window.tfGesund && tfGesund.zyklusHeute ? tfGesund.zyklusHeute() : null));
    if (zy && zy.plan && zy.beschwerden.stark) { st = 2; gruende.push('starke Beschwerden im Zyklus'); }
    else if (zy && zy.plan && zy.beschwerden.mittel && st < 1) { st = 1; gruende.push('Beschwerden im Zyklus'); }
    return st ? { stufe: st === 2 ? 'rot' : 'gelb', grund: gruende.join(' · ') } : null;
  }
  // Frühwarnung, Überlastung und Bein-Last – alles außer Tune und Zyklus. Version 68: eigene Funktion, damit auch die Vorschau
  // des Morgen-Push sie kennt (st: Stufe bis hierher, gruende wird ergänzt) → neue Stufe 0 · 1 (gelb) · 2 (rot)
  function schutz(s, st, gruende) {
    const fw = window.tfEinblick && tfEinblick.fw ? tfEinblick.fw() : null;
    if (fw && fw.stufe === 'warnung') { st = 2; gruende.push('Schutzmodus'); } else if (fw && fw.stufe === 'achtung' && st < 1) { st = 1; gruende.push('Frühwarnung'); }
    const ue = window.tfSteuerung && tfSteuerung.ueberlastung ? tfSteuerung.ueberlastung() : null;
    if (ue) { st = 2; gruende.push('Tune fällt seit 3 Tagen bei hoher Last'); }
    if (s.sport === 'laufen') {
      const K = window.tfSteuerung && tfSteuerung.kanaele ? tfSteuerung.kanaele() : null, b = K && K.jetzt ? K.jetzt.bein_acwr : null;
      if (b != null && b > 1.5 && st < 2) { st = 2; gruende.push('Bein-Last stark gestiegen (ACWR ' + nf(b, 2) + ')'); }
      else if (b != null && b > 1.3 && st < 1) { st = 1; gruende.push('Bein-Last erhöht (ACWR ' + nf(b, 2) + ')'); }
    }
    return st;
  }
  const HAUPT_RE = /(\d+)\s*×\s*(\d+(?:,\d+)?)\s*(min|km|m)\b/, EIN_RE = /einschwimmen|einlaufen|einfahren|aufwärmen/i;
  const istHaupt = (t) => (HAUPT_RE.test(t) || /\d+\s*min am Stück/.test(t)) && !EIN_RE.test(t); // Version 62: „400 m einschwimmen, davon 4 × 50 m“ ist nicht der Hauptteil
  function autoReg(s, D, datum, PL, w, zwang) { // zwang: { stufe, grund } – Version 28: „Leichter“ auf deinen Wunsch
    const a0 = zwang || autoStufe(s, datum); if (!a0) return null;
    const a = athlet(), aend = [];
    let D2 = null, min = s.min;
    const locker = (m) => { min = Math.max(15, r5(m)); const x = beschreiben(Object.assign({}, s, { typ: s.sport === 'schwimmen' ? 'technik' : 'locker', min, hart: 0, lang: false, q: false }), PL, w); return x; };
    if (a0.stufe === 'rot') {
      if (s.sport === 'kraft') {
        min = Math.min(s.min, 25);
        D2 = Object.assign({}, D, { titel: 'Kraft: leichte Aktivierung', art: 'kraft', bau: ['5 min aufwärmen', '4–5 Übungen leicht: 2 × 10–12 kontrolliert, weit weg vom Muskelversagen', 'keine schweren Beinübungen'], link: D.link ? Object.assign({}, D.link, { fn: () => window.tfGym && tfGym.vorlage && tfGym.vorlage({ vorlage: 'ganz', ziel: 'stabil', dauer: Math.min(30, s.min) }) }) : null });
        aend.push('leicht statt schwer', min + ' statt ' + s.min + ' min');
      } else if (s.hart >= 1 || s.lang || s.typ === 'test' || QUAL.includes(s.typ)) {
        D2 = locker(Math.min(s.min, AUTO_CAP[s.sport] || 40));
        aend.push('locker statt ' + D.titel, min + ' statt ' + s.min + ' min');
      } else {
        D2 = locker(s.min * 0.75);
        if (min >= s.min) return null;
        aend.push(min + ' statt ' + s.min + ' min');
      }
      if (s.sport === 'laufen' && PL.E.some((x) => x !== 'laufen')) aend.push(PL.E.includes('rad') ? 'lieber Rad statt Laufen, wenn es geht' : 'lieber Schwimmen statt Laufen, wenn es geht');
      const z = ziele(s.sport === 'kraft' ? 'kraft' : s.sport, 'locker', PL); if (z.length && s.sport !== 'kraft') aend.push('Deckel: ' + z[0]);
    } else { // gelb
      if (ablaufGilt(s)) { // Version 70: gekürzt wird der eigene Ablauf, Block für Block
        const L = BK().leichter(s.ablauf.E), F = BK().fuerPlan(L.E); if (!L.aend.length) return null;
        min = F.min; D2 = ablaufBeschreiben(Object.assign({}, s, { min, ablauf: Object.assign({}, s.ablauf, { E: L.E, min, F }) })); aend.push(...L.aend, min !== s.min && !L.aend.some((x) => /min$/.test(x)) ? min + ' statt ' + s.min + ' min' : null); aend.splice(0, aend.length, ...aend.filter(Boolean));
      } else if (s.sport === 'kraft') {
        D2 = Object.assign({}, D, { bau: D.bau.map((t) => t.replace(/(\d+)(?:–(\d+))? × /, (m0, x, y) => (y ? Math.max(1, +x - 1) + '–' + Math.max(1, +y - 1) : Math.max(1, +x - 1)) + ' × ')).concat(['heute je Übung 1 Satz weniger und 1 Wiederholung mehr Reserve – Gewicht gleich']) });
        aend.push('1 Satz weniger je Übung', 'mehr Reserve');
      } else if (s.typ === 'test') {
        D2 = locker(Math.min(45, s.min)); aend.push('Test verschieben – an einem mittleren Tag misst er nicht deine echte Form', 'heute ' + min + ' min locker');
      } else if (s.lang) {
        min = r5(s.min * 0.8);
        D2 = Object.assign({}, beschreiben(Object.assign({}, s, { min, typ: 'lang' }), PL, Object.assign({}, w, { phase: 'grundlage' })), {}); // Version 24: ohne Rennblöcke und schnelles Ende
        aend.push(min + ' statt ' + s.min + ' min', 'ganz locker – Renntempo-Teile heute weglassen');
      } else if (QUAL.includes(s.typ) || s.hart >= 2) {
        const bau = D.bau.slice(), j = bau.findIndex(istHaupt);
        let weniger = 0;
        if (j >= 0) {
          const t = bau[j], m = HAUPT_RE.exec(t);
          if (m) {
            const n = +m[1], len = +m[2].replace(',', '.'), u = m[3];
            const pauseMin = /dazwischen\s*(\d+)\s*min/.exec(t) ? +/dazwischen\s*(\d+)\s*min/.exec(t)[1] : /gleich lang/.test(t) ? len : /(\d+)\s*s Pause/.test(t) ? +/(\d+)\s*s Pause/.exec(t)[1] / 60 : 2;
            const proRep = u === 'min' ? len + pauseMin : u === 'km' ? len * ((a.vt2_pace_s_km || 300) / 60) + pauseMin : (len / 100) * ((a.css_s_100m || 110) / 60) + pauseMin;
            if (n >= 3) { const n2 = Math.max(2, Math.round((n * 2) / 3)); bau[j] = t.replace(m[0], n2 + ' × ' + m[2] + ' ' + u); weniger = (n - n2) * proRep; aend.push(n2 + ' statt ' + n + ' Wiederholungen'); }
            else { const l2 = u === 'min' ? Math.max(3, Math.round((len * 2) / 3)) : +(len * 0.67).toFixed(1); bau[j] = t.replace(m[0], n + ' × ' + String(l2).replace('.', ',') + ' ' + u); weniger = n * (len - l2) * (u === 'min' ? 1 : u === 'km' ? (a.vt2_pace_s_km || 300) / 60 : (a.css_s_100m || 110) / 6000); aend.push(n + ' × ' + String(l2).replace('.', ',') + ' statt ' + n + ' × ' + m[2] + ' ' + u); }
          } else {
            const x = /(\d+)\s*min am Stück/.exec(t);
            if (x) { const l2 = Math.max(10, r5((+x[1] * 2) / 3)); bau[j] = t.replace(x[0], l2 + ' min am Stück'); weniger = +x[1] - l2; aend.push(l2 + ' statt ' + x[1] + ' min am Stück'); }
          }
        }
        min = Math.max(25, r5(s.min - weniger));
        let zz = D.ziele;
        if (s.typ === 'vo2' || s.typ === 'sprint') { zz = ziele(s.sport, 'schwelle', PL); aend.push('höchstens Schwelle statt ganz hart'); if (j >= 0) bau[j] = bau[j].replace(/ hart\b/, ' an der Schwelle').replace(' schnell,', ' an der Schwelle,').replace('voll aus dem Rollen', 'zügig aus dem Rollen'); }
        else aend.push('am unteren Ende des Zielbereichs');
        D2 = Object.assign({}, D, { bau, ziele: zz, art: s.typ === 'vo2' || s.typ === 'sprint' ? 'schwelle' : D.art });
        if (!weniger && !aend.length) return null;
      } else return null;
    }
    if (!D2) return null;
    D2 = Object.assign({}, D2, { titel: D2.titel, warum: zwang ? 'Auf deinen Wunsch leichter: weniger Ermüdung, ein Teil des Reizes bleibt – wie viel genau, lässt sich für eine einzelne Einheit nicht sagen. Über Wochen hält weniger Umfang bei gleicher Intensität die Form (gut belegt).' : 'Heute angepasst (' + a0.grund + '): weniger Belastung, ein Teil des Reizes bleibt. Harte Einheiten an Tagen mit schwacher Erholung zu verschieben ist die Idee HRV-gesteuerten Trainings – Studien zeigen ähnliche bis etwas bessere Ergebnisse als ein fester Plan, die Studienlage ist klein.' });
    return { stufe: a0.stufe, grund: a0.grund, D: D2, min, aenderungen: aend, quelle: zwang ? 'Spiering et al., J Strength Cond Res 2021 · Bosquet et al., Med Sci Sports Exerc 2007' : 'Kiviniemi et al., Eur J Appl Physiol 2007 · Javaloyes et al., IJSPP 2019 · Düking et al., J Sci Med Sport 2021' + (/Zyklus/.test(a0.grund) ? ' · Bruinvels et al., Br J Sports Med 2021' : '') };
  }
  const autoWahl = (datum, k) => { try { const o = JSON.parse(localStorage.getItem('tf:autoreg') || 'null'); return o && o.d === datum && o.k === k ? o.w : null; } catch (e) { return null; } };
  const autoWahlSetzen = (datum, k, w) => { try { localStorage.setItem('tf:autoreg', JSON.stringify({ d: datum, k, w })); } catch (e) { /* nur auf diesem Gerät */ } };
  function autoBox(R, datum, s, neuZeichnen, orig) { // Hinweis „Heute angepasst“ mit Umschalter – Version 28: die Wahl gilt auf allen Geräten
    const b = el('button', { type: 'button', class: 'tf-gym-link' }, orig ? 'Angepasste Version zeigen' : 'Original zeigen');
    b.addEventListener('click', (e) => { e.stopPropagation(); autoWahlSetzen(datum, schluessel(datum, s), orig ? 'angepasst' : 'original'); varianteSetzen(datum, s, orig ? null : 'plan'); neuZeichnen(); });
    return el('p', { class: 'tf-pl-tf tf-pl-auto ' + R.stufe }, dot(R.stufe === 'rot' ? 'red' : 'yellow'),
      el('span', null, el('b', { text: orig ? 'Vorschlag für heute: ' : 'Heute angepasst: ' }), R.aenderungen.join(' · ') + '. ', T.ui.warum ? T.ui.warum('Grund: ' + R.grund + '. Der Plan bleibt, wie er ist – nur die heutige Einheit wird leichter. Fühlst du dich gut, kannst du das Original wählen.', R.quelle) : null, ' ', b));
  }

  /* ---------- Version 28: Training heute anpassen ----------
     Vier Wege für die heutige Einheit: wie geplant, leichter, nur Regeneration oder pausieren – jeweils mit Dauer, erwarteter
     Wirkung und Belastung. Dreiklang empfiehlt einen nach Tune, Frühwarnung, Bein-Last und deinem Check-in: Wer sich krank
     fühlt oder Schmerzen hat, bekommt nichts Intensives empfohlen. Gespeichert in plan.variante
     { 'Datum#Sport#Typ': 'plan' | 'leichter' | 'regen' } (höchstens 40, die letzten 30 Tage) – auf allen Geräten gleich.
     Pausieren nutzt „Frei“ aus Version 17: Die Einheit entfällt, nichts wird verschoben, der Rest der Woche bleibt. */
  const VAR_MAX = 40, VAR_ART = ['plan', 'leichter', 'regen'];
  const VAR_NAME = { plan: 'Wie geplant', leichter: 'Leichter', regen: 'Nur Regeneration', pause: 'Pausieren', eigen: 'Selbst einstellen' }; // eigen: Version 49
  const REGEN_WARUM = 'Auf deinen Wunsch nur Regeneration: kein neuer Reiz. Ob lockere Bewegung die Erholung messbar beschleunigt, ist kaum belegt – sie schadet nicht, und ein freier Tag wäre genauso gut.';
  function varSauber(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const grenze = plus(localDate(), -30);
    const k = Object.keys(o).filter((x) => /^\d{4}-\d\d-\d\d#/.test(x) && x.length <= 40 && x.slice(0, 10) >= grenze && VAR_ART.includes(o[x])).sort().slice(-VAR_MAX);
    return k.length ? Object.fromEntries(k.map((x) => [x, o[x]])) : null;
  }
  const varKey = (datum, s) => { // der Server nimmt Schlüssel bis 40 Zeichen – ersetzte Einheiten haben längere, die bekommen eine Prüfsumme
    const k = schluessel(datum, s); if (k.length <= 40) return k;
    let h = 5381; for (const c of k) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return datum + '#h' + h.toString(36);
  };
  const varianteVon = (datum, s) => (P && P.variante && VAR_ART.includes(P.variante[varKey(datum, s)]) ? P.variante[varKey(datum, s)] : null);
  function varianteSetzen(datum, s, v) {
    laden(); if (!P) return;
    const o = Object.assign({}, P.variante || {}), k = varKey(datum, s);
    delete o[k]; if (v) o[k] = v;
    const x = varSauber(o); if (x) P.variante = x; else delete P.variante;
    speichern(true);
  }
  function varianteBauen(s, D0, PL, w, v) { // → { D, min, aend } – oder null, wenn sich nichts ändern würde
    if (v === 'leichter') {
      const R = autoReg(s, D0, null, PL, w, { stufe: 'gelb', grund: 'auf deinen Wunsch' });
      if (R) return { D: R.D, min: R.min, aend: R.aenderungen };
      const min = Math.max(15, r5(s.min * (s.sport === 'mobil' ? 0.67 : 0.75))); if (min >= s.min) return null;
      return { D: Object.assign({}, beschreiben(Object.assign({}, s, { min }), PL, w), { warum: 'Auf deinen Wunsch kürzer – dieselbe Art Training mit weniger Zeit und Ermüdung.' }), min, aend: [min + ' statt ' + s.min + ' min'] };
    }
    if (v !== 'regen' || s.sport === 'mobil') return null;
    if (s.sport === 'kraft') { const R = autoReg(s, D0, null, PL, w, { stufe: 'rot', grund: 'auf deinen Wunsch' }); return R ? { D: Object.assign({}, R.D, { warum: REGEN_WARUM }), min: R.min, aend: R.aenderungen } : null; }
    const min = Math.min(s.min, { laufen: 30, rad: 45, schwimmen: 30 }[s.sport] || 30), typ = s.sport === 'schwimmen' ? 'technik' : 'regeneration';
    if (typ === s.typ && min >= s.min) return null;
    const D = beschreiben(Object.assign({}, s, { typ, min, hart: 0, lang: false, q: false }), PL, w), t0 = String(D0.titel).replace(/[.!]$/, '');
    return { D: Object.assign({}, D, { warum: REGEN_WARUM + ' ' + (D.warum || '') }), min, aend: [String(D.titel).replace(/[.!]$/, '') + ' statt ' + t0, min < s.min ? min + ' statt ' + s.min + ' min' : null].filter(Boolean) };
  }
  // Was heute gilt: deine Wahl, sonst die Anpassung an den Tune (mitAuto), sonst der Plan
  function variante(s, D0, datum, PL, w, mitAuto) { // → { D, min, an, art: null | 'auto' | 'plan' | 'leichter' | 'regen', R, orig, aend }
    const v = ersetzbar(s) ? varianteVon(datum, s) : null;
    if (v === 'leichter' || v === 'regen') { const V = varianteBauen(s, D0, PL, w, v); if (V) return { D: V.D, min: V.min, an: true, art: v, R: null, orig: false, aend: V.aend }; }
    const aw = autoWahl(datum, schluessel(datum, s));
    const R = mitAuto ? autoReg(s, D0, datum, PL, w) : null, orig = v === 'plan' || (!v && aw === 'original') || (!!s.wunsch && !v && aw !== 'angepasst'), an = !!R && !orig; // Version 49: selbst Eingestelltes bleibt, der Vorschlag steht daneben
    return { D: an ? R.D : D0, min: an ? R.min : s.min, an, art: an ? 'auto' : v === 'plan' ? 'plan' : null, R, orig, aend: an ? R.aenderungen : null };
  }
  const VAR_BADGE = { auto: 'Angepasst', leichter: 'Leichter', regen: 'Regeneration' };
  function varBox(V, datum, s, neuZeichnen) { // deine Wahl mit „Zurücknehmen“
    const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zurücknehmen');
    b.addEventListener('click', (e) => { e.stopPropagation(); varianteSetzen(datum, s, null); A().toast('Zurückgenommen'); neuZeichnen(); });
    return el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-pl-var' }, dot('blue'), el('span', null, el('b', { text: VAR_NAME[V.art] + ' auf deinen Wunsch: ' }), (V.aend || []).join(' · ') + '. ', b));
  }
  /* ---------- Version 68: Schmerz aus dem Check nach der Einheit wirkt am nächsten Morgen ----------
     „Leicht“ oder „Deutlich“ im Check nach der Einheit macht die Empfehlung der nächsten Tage vorsichtiger – je nachdem, ob
     die Einheit die Stelle belastet. Laufen belastet Schienbein, Knie, Achillessehne, Fuß und Hüfte (Stoß bei jedem Schritt),
     Rad vor allem Knie, Hüfte und Rücken, Schwimmen die Schulter, Kraft je nach Übung alles. Deutlicher Schmerz zählt zwei
     Tage, leichter einen; leichter Schmerz an zwei Tagen einer Woche ist ein Muster. Ein Check-in von heute mit wenig Schmerz
     (0–2 von 10) mildert ab. Ohne Stelle zählt der Schmerz für die Sportart, nach der er kam. Wiederkehrender Schmerz an
     Schienbein oder Fuß kann ein frühes Zeichen von Knochenstress sein – deshalb gehört „ärztlich abklären“ dazu. */
  const SCHMERZ_ORT = { schienbein: 'am Schienbein', knie: 'am Knie', achilles: 'an der Achillessehne', fuss: 'am Fuß', huefte: 'an der Hüfte', ruecken: 'am Rücken', schulter: 'an der Schulter' };
  const SCHMERZ_AKK = { schienbein: 'das Schienbein', knie: 'das Knie', achilles: 'die Achillessehne', fuss: 'den Fuß', huefte: 'die Hüfte', ruecken: 'den Rücken', schulter: 'die Schulter' };
  const SCHMERZ_LAST = { laufen: ['schienbein', 'knie', 'achilles', 'fuss', 'huefte'], rad: ['knie', 'huefte', 'ruecken'], schwimmen: ['schulter'] };
  const SCHMERZ_SP = { run: 'laufen', bike: 'rad', swim: 'schwimmen' };
  const RANG = { plan: 0, leichter: 1, regen: 2, pause: 3 };
  function schmerzEintraege(datum, tage) { // → [{ d, s (1 leicht, 2 deutlich), o (Stelle oder null), sp (Sportart der Einheit) }], stärkster und jüngster zuerst
    const N = (A().state.rechner || {}).nachher || {}, ab = plus(datum, -tage), bel = new Map((rowsOf('belastung') || []).map((b) => [String(b.id), b]));
    return Object.keys(N).map((id) => [id, N[id]]).filter(([, x]) => x && typeof x === 'object' && !x.skip && +x.s >= 1 && typeof x.d === 'string' && x.d >= ab && x.d <= datum)
      .map(([id, x]) => ({ d: x.d, s: +x.s >= 2 ? 2 : 1, o: SCHMERZ_ORT[x.o] ? x.o : null, sp: SCHMERZ_SP[x.sp] || SCHMERZ_SP[(bel.get(id) || {}).sport] || null }))
      .sort((a, b) => b.s - a.s || (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  }
  function schmerzNachher(s, datum, PL) { // → null · { v, kurz, grund, push, sanft, arzt, schonen, statt } · { hinweis, push } (nur ein Satz dazu)
    if (!s || !SP[s.sport]) return null;
    const L = schmerzEintraege(datum, 6); if (!L.length) return null;
    const ck = sicher(() => (A().raw('checkins') || []).find((c) => c && c.date === datum)) || null, heuteOk = !!ck && (+ck.schmerz || 0) <= 2;
    const last = SCHMERZ_LAST[s.sport], rel = (x) => s.sport === 'kraft' || s.sport === 'mobil' || (x.o ? !!last && last.includes(x.o) : x.sp === s.sport);
    const gestern = plus(datum, -1), vor2 = plus(datum, -2);
    const ort = (x) => (x.o ? SCHMERZ_ORT[x.o] : null), akk = (x) => (x.o ? SCHMERZ_AKK[x.o] : 'die Stelle');
    const wann = (x) => (x.d === datum ? 'heute' : x.d === gestern ? 'gestern' : 'vorgestern');
    const nach = (x) => ({ laufen: 'Nach dem Laufen', rad: 'Nach dem Radfahren', schwimmen: 'Nach dem Schwimmen' }[x.sp] || 'Nach einer Einheit');
    const wo = (x) => (ort(x) ? ' ' + ort(x) : ''), schmerzWo = (x) => 'Schmerz' + wo(x);
    const deutlich = L.find((x) => x.s === 2 && x.d >= vor2 && rel(x)), deutlichSonst = L.find((x) => x.s === 2 && x.d >= vor2 && !rel(x));
    const leicht = L.filter((x) => x.s === 1 && rel(x)), leichtTage = [...new Set(leicht.map((x) => x.d))], leichtFrisch = leicht.find((x) => x.d >= gestern);
    const ARZT = ' Hält der Schmerz an, ärztlich abklären.';
    if (s.sport === 'laufen') {
      if (deutlich && !heuteOk) {
        const E = PL && Array.isArray(PL.E) ? PL.E : [], statt = E.includes('rad') ? 'rad' : E.includes('schwimmen') ? 'schwimmen' : null, sn = statt === 'rad' ? 'Rad' : 'Schwimmen';
        return { v: statt ? 'regen' : 'pause', statt, schonen: true, sanft: true, arzt: true, kurz: schmerzWo(deutlich),
          grund: nach(deutlich) + ' ' + wann(deutlich) + ' deutlicher Schmerz' + wo(deutlich) + '. Heute nicht laufen' + (statt ? ': ' + sn + ' hält die Ausdauer und schont ' + akk(deutlich) + '.' : ' – die Stelle braucht Ruhe.') + ARZT,
          push: (statt ? sn + ' statt Laufen' : 'Heute nicht laufen') + ' – ' + schmerzWo(deutlich) };
      }
      if (deutlich) return { v: 'leichter', schonen: true, sanft: true, arzt: true, kurz: schmerzWo(deutlich),
        grund: nach(deutlich) + ' ' + wann(deutlich) + ' deutlicher Schmerz' + wo(deutlich) + ', heute früh kaum noch (Check-in). Nur locker und kürzer laufen – kommt der Schmerz zurück, sofort aufhören.' + ARZT,
        push: 'Nur locker laufen – ' + schmerzWo(deutlich) };
      if (leichtTage.length >= 2) return { v: 'leichter', schonen: true, sanft: true, kurz: schmerzWo(leicht[0]) + ' an ' + leichtTage.length + ' Tagen',
        grund: 'Leichter Schmerz' + wo(leicht[0]) + ' an ' + leichtTage.length + ' Tagen dieser Woche – ein Muster, das du ernst nehmen solltest. Heute kürzer und ohne Tempo. Wird er stärker: Laufen pausieren und ärztlich abklären.',
        push: 'Kürzer, ohne Tempo – ' + schmerzWo(leicht[0]) };
      if (leichtFrisch) return { hinweis: (leichtFrisch.d === datum ? 'Heute' : 'Gestern') + ' leichter Schmerz' + wo(leichtFrisch) + ' – achte beim Laufen darauf und hör auf, wenn er stärker wird.', push: 'Achte auf den ' + schmerzWo(leichtFrisch) };
      return null;
    }
    if (s.sport === 'rad' || s.sport === 'schwimmen') {
      const wie = s.sport === 'rad' ? 'Locker treten' : 'Locker und technisch schwimmen, ohne Paddles';
      if (deutlich && !heuteOk) return { v: 'leichter', sanft: true, arzt: true, kurz: schmerzWo(deutlich),
        grund: nach(deutlich) + ' ' + wann(deutlich) + ' deutlicher Schmerz' + wo(deutlich) + '. ' + wie + (s.sport === 'rad' && deutlich.o === 'knie' ? ' und die Sitzposition prüfen' : '') + ' – bei Schmerz aufhören.' + ARZT,
        push: (s.sport === 'rad' ? 'Locker treten' : 'Locker schwimmen') + ' – ' + schmerzWo(deutlich) };
      if (deutlich || leichtTage.length >= 2) { const x = deutlich || leicht[0]; return { hinweis: (deutlich ? 'Deutlicher' : 'Leichter') + ' Schmerz' + wo(x) + (deutlich ? '' : ' an ' + leichtTage.length + ' Tagen') + ' – achte darauf und hör auf, wenn er stärker wird.', push: 'Achte auf den ' + schmerzWo(x) }; }
      if (deutlichSonst && deutlichSonst.o) return { hinweis: (s.sport === 'rad' ? 'Rad' : 'Schwimmen') + ' belastet ' + akk(deutlichSonst) + ' kaum – gut so. Tut es trotzdem weh, aufhören.', push: null };
      return null;
    }
    if (s.sport === 'kraft' && deutlich && !heuteOk) return { v: 'leichter', sanft: true, arzt: true, kurz: schmerzWo(deutlich),
      grund: nach(deutlich) + ' ' + wann(deutlich) + ' deutlicher Schmerz' + wo(deutlich) + '. Heute leichter und ohne Übungen, die ' + akk(deutlich) + ' belasten.' + ARZT,
      push: 'Kraft leichter – ' + schmerzWo(deutlich) };
    if ((s.sport === 'kraft' || s.sport === 'mobil') && deutlich) return { hinweis: 'Schmerz' + wo(deutlich) + ': sanft bleiben, nichts erzwingen, was ' + akk(deutlich) + ' belastet.', push: null };
    return null;
  }
  // Was heute gilt: der Check-in entscheidet zuerst (krank, starke Schmerzen), dann der Schmerz nach einer Einheit, wenn er
  // strenger ist als Tune und Warnzeichen – oder eine andere Sportart vorschlägt (Version 68)
  function empfehlung(s, datum) { // → { v, grund, kurz, sanft (nichts Intensives), arzt, schonen, unsicher, check, statt, ck, schmerz, hinweis }
    const E = empfehlungBasis(s, datum);
    if (!E || E.ck) return E;
    const N = sicher(() => schmerzNachher(s, datum, P ? planJetzt() : null)); if (!N) return E;
    const g0 = String(E.grund || '').replace(/\s+$/, '');
    if (!N.v) return Object.assign({}, E, { grund: g0 + ' ' + N.hinweis, hinweis: N.hinweis });
    if (RANG[N.v] > RANG[E.v] || (N.statt && RANG[N.v] >= RANG[E.v])) return Object.assign({}, N, { schmerz: true });
    return Object.assign({}, E, { grund: g0 + ' Dazu: ' + N.grund, arzt: E.arzt || N.arzt, schonen: E.schonen || N.schonen, sanft: E.sanft || N.sanft });
  }
  function empfehlungBasis(s, datum) { // Version 28 bis 67: Check-in, Tune, Warnzeichen und fehlende Daten
    const ck = sicher(() => (A().raw('checkins') || []).find((c) => c && c.date === datum)) || null, schmerz = ck ? +ck.schmerz || 0 : 0;
    const bein = ['schienbein', 'knie', 'achilles', 'fuss', 'huefte'].includes(ck && ck.schmerz_ort);
    if (ck && ck.krank) return { v: 'pause', kurz: 'du fühlst dich krank', grund: 'Du fühlst dich krank (Check-in). Mit Fieber, Gliederschmerzen oder Husten raten Sportmediziner zur Pause, bis die Beschwerden weg sind – das ist Erfahrungswissen, keine harte Studienlage.', q: 'Snyders et al., Br J Sports Med 2022', sanft: true, arzt: true, ck: true };
    if (schmerz >= 7) return { v: 'pause', kurz: 'starke Schmerzen', grund: 'Starke Schmerzen im Check-in (' + schmerz + ' von 10).', sanft: true, arzt: true, ck: true };
    if (schmerz >= 4) return { v: s.sport === 'mobil' ? 'leichter' : 'regen', kurz: 'Schmerzen ' + schmerz + '/10', grund: 'Schmerzen im Check-in (' + schmerz + ' von 10) – heute nichts Intensives, bei Schmerz abbrechen.', sanft: true, schonen: bein && s.sport === 'laufen', ck: true };
    const a0 = autoStufe(s, datum);
    if (a0 && a0.stufe === 'rot') return { v: 'regen', kurz: a0.grund, grund: a0.grund + ' – heute zählt Erholung.', sanft: true };
    if (a0) return { v: 'leichter', kurz: a0.grund, grund: a0.grund + ' – weniger Ermüdung, ein Teil des Reizes bleibt.' };
    // Version 29: Keine Warnzeichen zu kennen ist nicht dasselbe wie keine Warnzeichen zu haben
    const L = datum === localDate() && T.tuneLage ? sicher(() => T.tuneLage()) : null, H = L ? L.H : heute();
    const hartU = s.hart >= 1 || s.lang || QUAL.includes(s.typ) || s.typ === 'test';
    const frisch = L ? L.frisch : !!(H && H.date === localDate() && H.score != null), gering = !!(L && L.S && L.S.stufe === 'gering');
    if (!frisch || gering) {
      const was = !H || H.score == null ? 'Für heute gibt es keinen Tune' : !frisch ? 'Der Tune ist von ' + (L && L.DS && L.DS.datumLang ? L.DS.datumLang : 'gestern') + ' – die letzte Nacht fehlt' : 'Der Tune steht heute auf wackligen Daten';
      const bf = ck ? sicher(() => (T.ui.rowsOf('befinden') || []).find((b) => b.date === datum)) : null;
      if (bf && bf.z != null) {
        if (bf.z <= -1.5) return { v: s.sport === 'mobil' ? 'plan' : 'regen', kurz: 'nach deinem Check-in', grund: was + ', und dein Check-in liegt deutlich unter deinem Normal – heute zählt Erholung.', sanft: true };
        if (bf.z <= -0.75 && hartU) return { v: 'leichter', kurz: 'nach deinem Check-in', grund: was + ', und dein Check-in liegt unter deinem Normal – „Leichter“ ist die vorsichtige Wahl.' };
        return { v: 'plan', kurz: 'nach deinem Check-in', grund: was + '. Dein Check-in liegt im Normalbereich – wie geplant, und hör auf dein Gefühl.', unsicher: true };
      }
      if (hartU) return { v: 'leichter', kurz: 'Daten fehlen', grund: was + ', und es gibt keinen Check-in. Ohne Daten weiß Dreiklang nicht, wie erholt du bist – bei einer harten oder langen Einheit ist „Leichter“ die vorsichtige Wahl. Mit einem Check-in wird die Empfehlung genauer.', unsicher: true, check: true };
      return { v: 'plan', kurz: 'Daten fehlen', grund: was + ', und es gibt keinen Check-in. Eine lockere Einheit ist trotzdem vertretbar – mit einem Check-in wird die Empfehlung genauer.', unsicher: true, check: true };
    }
    const mittel = L && L.S && L.S.stufe === 'mittel';
    return { v: 'plan', kurz: 'Tune ' + Math.round(H.score), grund: 'Tune ' + Math.round(H.score) + ', keine Warnzeichen – du kannst wie geplant trainieren.' + (mittel && !ck ? ' Ein Check-in macht die Einschätzung genauer.' : ''), check: mittel && !ck };
  }
  /* Version 29: Wirkung vorsichtig formuliert – mit Belegstärke (gut belegt · teils belegt · kaum belegt) und Quelle.
     Was über Wochen gezeigt ist, wird nicht als sichere Wirkung einer einzelnen Einheit verkauft. */
  const BELEG = { gut: 'gut belegt', teils: 'teils belegt', kaum: 'kaum belegt' };
  function wirkung(v, s) { // → { t, b, q }
    const hart = s.hart >= 2 || QUAL.includes(s.typ) || s.typ === 'test', lang = !!s.lang;
    if (v === 'plan') return hart ? { t: 'Der geplante Reiz – verträgt sich an einem frischen Tag am besten', b: 'teils', q: 'Düking et al., J Sci Med Sport 2021 (HRV-gesteuertes Training)' }
      : { t: lang ? 'Der geplante Ausdauerreiz' : s.sport === 'kraft' ? 'Der geplante Kraftreiz' : s.sport === 'mobil' ? 'Beweglichkeit wie geplant' : 'Lockere Grundlage wie geplant', b: null, q: null };
    if (v === 'leichter') return hart ? { t: 'Weniger Ermüdung, ein Teil des Reizes bleibt – wie viel, lässt sich für einen Tag nicht genau sagen', b: 'teils', q: 'Spiering et al., J Strength Cond Res 2021 · Bosquet et al., Med Sci Sports Exerc 2007' }
      : s.sport === 'kraft' ? { t: 'Ein Satz weniger hält die Kraft – über Wochen gezeigt', b: 'gut', q: 'Spiering et al., J Strength Cond Res 2021' }
        : { t: lang ? 'Kürzer bei gleicher Intensität hält die Ausdauer – über Wochen gezeigt' : 'Etwas weniger Umfang – für die Grundlage zählt die Woche, nicht der einzelne Tag', b: lang ? 'gut' : 'teils', q: 'Spiering et al., J Strength Cond Res 2021' };
    if (v === 'regen') return { t: 'Kein neuer Reiz. Ob lockere Bewegung die Erholung beschleunigt, ist kaum belegt – schaden tut sie nicht', b: 'kaum', q: 'Van Hooren & Peake, Sports Med 2018 · Dupuy et al., Front Physiol 2018' };
    // Version 62: die Stufen des Reglers rechts und links vom Plan
    if (v === 'kuerzer') return festerHauptteil(s) ? { t: 'Der Hauptteil bleibt, der Reiz auch – kürzer werden nur Ein- und Ausklang', b: null, q: null }
      : s.sport === 'kraft' ? { t: 'Weniger Sätze halten die Kraft, solange das Gewicht bleibt – über Wochen gezeigt', b: 'gut', q: 'Spiering et al., J Strength Cond Res 2021' }
        : s.sport === 'mobil' ? { t: 'Dieselbe Art Übungen in kürzerer Form', b: null, q: null }
          : lang && !QUAL.includes(s.typ) ? { t: 'Kürzer bei gleicher Intensität hält die Ausdauer – über Wochen gezeigt', b: 'gut', q: 'Spiering et al., J Strength Cond Res 2021' }
            : wirkung('leichter', QUAL.includes(s.typ) ? s : Object.assign({}, s, { hart: 0 }));
    if (v === 'laenger') return s.sport === 'kraft' ? { t: 'Mehr Übungen und Sätze als geplant. Mehr bringt nur bis zu einer Grenze mehr – und kostet Erholung für die Ausdauer', b: null, q: null }
      : s.sport === 'mobil' ? { t: 'Mehr Zeit für Beweglichkeit – ohne nennenswerte Belastung', b: null, q: null }
        : festerHauptteil(s) ? { t: 'Der Hauptteil bleibt, wie er ist – dazu kommen lockere Minuten und damit mehr Ermüdung', b: null, q: null }
          : QUAL.includes(s.typ) ? { t: 'Dieselbe Einheit, länger: mehr Reiz und mehr Ermüdung – ob das heute passt, hängt an deiner Erholung', b: null, q: null }
          : s.sport === 'laufen' ? { t: 'Mehr lockerer Umfang bringt über Wochen mehr Ausdauer. Beim Laufen gingen große Sprünge in Studien mit mehr Überlastungsverletzungen einher', b: 'teils', q: 'Seiler, IJSPP 2010 · Nielsen et al., J Orthop Sports Phys Ther 2014' }
            : { t: 'Mehr lockerer Umfang bringt über Wochen mehr Ausdauer – solange die Erholung mitkommt', b: 'teils', q: 'Seiler, IJSPP 2010' };
    if (v === 'haerter') return { t: 'Ein größerer Hauptteil, als für diese Woche geplant. Der Plan steigert ihn von Woche zu Woche – ein Vorgriff kommt nur an einem frischen Tag gut an', b: 'teils', q: 'Düking et al., J Sci Med Sport 2021 (HRV-gesteuertes Training)' };
    return { t: 'Volle Erholung – ein freier Tag kostet keine messbare Form; die Ausdauer sinkt erst nach etwa zwei Wochen ohne Training', b: 'gut', q: 'Coyle et al., J Appl Physiol 1984 · Mujika & Padilla, Sports Med 2000' };
  }
  function varLast(s, V, v, w, PL) { // geschätzte Belastung (TSS) der Variante
    if (v === 'pause') return 0;
    if (v === 'plan' || !V) return lastVon(s, w, PL).tss;
    const x = Object.assign({}, s, { min: V.min }, v === 'regen' && s.sport !== 'kraft' ? { typ: s.sport === 'schwimmen' ? 'technik' : 'regeneration', hart: 0, lang: false } : {});
    return Math.round(lastVon(x, w, PL).tss * (v === 'leichter' && s.sport === 'kraft' ? 0.8 : v === 'regen' && s.sport === 'kraft' ? 0.5 : 1));
  }
  function pausieren(datum, s, neuZeichnen) {
    const o = vorErsatz(s);
    const y = ersatzSetzen({ d: datum, k: einheitK(o), von: o.sport, nach: 'frei' });
    if (!y) { A().toast('Nicht gespeichert – es gibt schon ' + ERSATZ_MAX + ' Änderungen. Nimm zuerst ältere zurück.', 6000); return false; }
    A().toast('Pausiert – nichts wird verschoben', 5000, { text: 'Rückgängig', fn: () => { ersatzWeg(y.id); neuZeichnen(); } });
    neuZeichnen();
    return true;
  }
  /* ---------- Version 49: Einheit selbst einstellen ----------
     Fühlst du dich gut, stellst du eine geplante Einheit selbst ein: die Länge (jede Sportart), bei Kraft und Pilates & Yoga
     den Schwerpunkt, bei Kraft dazu einzelne Übungen. Gespeichert in plan.wunsch { 'Datum#Sport#Typ': { m, f, x } }
     (höchstens 40; die letzten 30 Tage und alles Kommende) – auf allen Geräten gleich. Die Einstellung liegt als letzter
     Schritt über der Woche: Wochenstunden, Belastung, Prognose, Kalender und der Abgleich mit der Uhr rechnen mit ihr.
     Der Schlüssel der Einheit bleibt der des Plans (typK) – Haken, Protokolle und Ersetzungen behalten ihren Platz.
     Kraft: Der Schwerpunkt wählt die Vorlage im Gym; für Bein-Last und Hinweise zählt der passende Plan-Typ, das Ziel
     (Maximalkraft, Aufbau, Stabilität …) bleibt das der Phase. Ausdauer: halb bis doppelt so lang wie geplant; bei
     Intervallen bleibt der Hauptteil (kürzer geht es nicht), zusätzliche Minuten sind locker. Tests und Rennen haben ein festes Protokoll. */
  const WUNSCH_MAX = 40, PLUS_MAX = 6, AENDER_MAX = 12; // Version 50: höchstens 12 Tausche und 12 herausgenommene Übungen je Einheit
  const kannWunsch = (s) => ersetzbar(s) || (!!s && !!s.eigen && s.sport === 'kraft'); // Version 50: auch die eigene Gym-Einheit
  // Kraft: Vorlage im Gym · Plan-Typ (bestimmt Bein-Last und Hinweise) · Name
  const FOKUS_KRAFT = [['ganz', 'kraft_ganz', 'Ganzkörper'], ['pull', 'kraft_oben', 'Rücken & Zug'], ['push', 'kraft_oben', 'Brust & Schultern'], ['oben', 'kraft_oben', 'Oberkörper'], ['beine', 'kraft_unten', 'Beine & Gesäß'], ['huefte', 'kraft_unten', 'Hüfte & Gesäß'],
    ['core', 'kraft_rumpf', 'Rumpf'], ['haltung', 'kraft_oben', 'Haltung & Rücken'], ['arme', 'kraft_oben', 'Arme'], ['laeufer', 'kraft_lauf', 'Für Läufer'], ['schwimmer', 'kraft_schwimm', 'Für Schwimmer'], ['rad', 'kraft_rad', 'Für Radfahrer']];
  const FOKUS_MOBIL = [['mobil_yoga', 'Hüfte & Rücken'], ['mobil_pilates', 'Rumpf & Haltung'], ['mobil_schulter', 'Schultern & Brust'], ['mobil_ruecken', 'Rücken'], ['mobil_balance', 'Gleichgewicht & Füße'], ['mobil_abend', 'Abend & Atmung']];
  const LAENGE = { laufen: [15, 240], rad: [20, 420], schwimmen: [15, 150], kraft: [10, 120], mobil: [5, 90] };
  const KRAFT_STUFEN = [20, 30, 45, 60, 75, 90], MOBIL_STUFEN = [10, 20, 30, 45];
  const fokusPlan = (s) => (s.sport === 'kraft' ? (KRAFT_K[s.typ] || KRAFT_K.kraft_ganz)[0] : s.sport === 'mobil' ? (FOKUS_MOBIL.some((x) => x[0] === s.typ) ? s.typ : 'mobil_pilates') : null); // der Schwerpunkt, den der Plan vorsieht
  const fokusName = (sport, f) => { const x = (sport === 'kraft' ? FOKUS_KRAFT : FOKUS_MOBIL).find((y) => y[0] === f); return x ? x[x.length - 1] : ''; };
  const festerHauptteil = (s) => AUSDAUER.includes(s.sport) && (s.typ === 'lang_renn' || (QUAL.includes(s.typ) && !['progressiv', 'css', 'zugkraft'].includes(s.typ))); // Intervalle und Rennblöcke: der Hauptteil hängt an der Planwoche, nicht an der Dauer
  const ohneWunsch = (s) => { if (!s || !s.wunsch) return s; const o = Object.assign({}, s, { min: s.wunsch.min0, typ: s.wunsch.typ0 }, s.wunsch.ablauf ? { hart: s.wunsch.hart0, lang: s.wunsch.lang0, q: s.wunsch.q0 } : null); delete o.wunsch; delete o.st; delete o.ablauf; return o; }; // st (Version 62): die Stufe des Hauptteils gehört zur Einstellung
  const hauptText = (D) => { const t = (D.bau || []).find(istHaupt); if (!t) return null; const m = HAUPT_RE.exec(t); return m ? m[0] : /\d+\s*min am Stück/.exec(t)[0]; }; // „5 × 1 km“, „25 min am Stück“
  function hauptTeile(D) { // der Hauptteil einer Intervall-Einheit: { n, rep, pause } in Minuten – oder null, wenn er sich nicht lesen lässt
    const a = athlet(), t = (D.bau || []).find(istHaupt); if (!t) return null;
    const m = HAUPT_RE.exec(t);
    if (!m) return { n: 1, rep: +/(\d+)\s*min am Stück/.exec(t)[1], pause: 0 };
    const n = +m[1], len = +m[2].replace(',', '.'), u = m[3];
    const pause = /dazwischen\s*(\d+)\s*min/.test(t) ? +/dazwischen\s*(\d+)\s*min/.exec(t)[1] : /gleich lang/.test(t) ? len : /(\d+)\s*s Pause/.test(t) ? +/(\d+)\s*s Pause/.exec(t)[1] / 60 : 2;
    const rep = u === 'min' ? len : u === 'km' ? len * ((a.vt2_pace_s_km || 300) / 60) : (len / 100) * ((a.css_s_100m || 110) / 60);
    return { n, rep, pause };
  }
  const hauptDauer = (D) => { const H = hauptTeile(D); return H ? Math.round(H.n * H.rep + (H.n - 1) * H.pause) : null; }; // mit Pausen
  const hauptArbeit = (D) => { const H = hauptTeile(D); return H ? Math.round(H.n * H.rep) : null; }; // Version 62: nur die Minuten im Zielbereich
  function wunschGrenzen(s, D) { // → { stufen } (Kraft, Pilates & Yoga) · { lo, hi, fest } in 5-Minuten-Schritten (Ausdauer) · null (Test, Rennen: festes Protokoll)
    if (!s || s.typ === 'test' || s.typ === 'rennen') return null;
    if (s.sport === 'kraft' || s.sport === 'mobil') {
      const St = (s.sport === 'kraft' ? (window.tfGym && tfGym.dauerStufen) || KRAFT_STUFEN : MOBIL_STUFEN).slice();
      if (!St.includes(s.min)) { const nah = St.reduce((b, d) => (Math.abs(d - s.min) < Math.abs(b - s.min) ? d : b), St[0]); St[St.indexOf(nah)] = s.min; } // die Stufe, die der geplanten Dauer entspricht, trägt deren Minuten
      return { stufen: St.sort((x, y) => x - y) };
    }
    const G = LAENGE[s.sport]; if (!G || !AUSDAUER.includes(s.sport)) return null;
    const fest = festerHauptteil(s), h = fest ? hauptDauer(D) : null;
    // Untergrenze: Intervalle brauchen ihren Hauptteil plus Ein- und Ausklang (Rennblöcke im langen Training dazu das lockere erste Drittel);
    // alles andere geht bis zur halben geplanten Zeit – darunter passen Ablauf und Strecke nicht mehr zur Einheit (Schwimmen: ab 30 min)
    const boden = fest ? (h != null ? Math.ceil((s.typ === 'lang_renn' ? (h + 5) / 0.7 : h + 10) / 5) * 5 : r5(s.min * 0.7)) : Math.max(r5(s.min * 0.5), s.sport === 'schwimmen' ? 30 : 0);
    const lo = Math.min(s.min, Math.max(G[0], boden));
    const hi = Math.max(s.min, Math.min(G[1], r5(Math.max(s.min * 2, s.min + 30))));
    return { lo, hi, fest };
  }
  function wunschSauber(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const grenze = plus(localDate(), -30), out = {};
    Object.keys(o).filter((k) => /^\d{4}-\d\d-\d\d#/.test(k) && k.length <= 40 && k.slice(0, 10) >= grenze).sort().slice(-WUNSCH_MAX).forEach((k) => {
      const x = o[k], y = {}; if (!x || typeof x !== 'object' || Array.isArray(x)) return;
      if (+x.m >= 5 && +x.m <= 600) y.m = Math.round(+x.m);
      if (typeof x.f === 'string' && /^[a-z_]{2,20}$/.test(x.f)) y.f = x.f;
      if (Array.isArray(x.x)) { const ids = [...new Set(x.x.filter((id) => typeof id === 'string' && /^[a-z0-9_]{2,40}$/.test(id)))].slice(0, PLUS_MAX); if (ids.length) y.x = ids; }
      if (x.t && typeof x.t === 'object' && !Array.isArray(x.t)) { // Version 50: getauscht – Ausgangsübung → neue Übung
        const t = {}; Object.keys(x.t).filter((a) => /^[a-z0-9_]{2,40}$/.test(a) && typeof x.t[a] === 'string' && /^[a-z0-9_]{2,40}$/.test(x.t[a]) && x.t[a] !== a).slice(0, AENDER_MAX).forEach((a) => { t[a] = x.t[a]; });
        if (Object.keys(t).length) y.t = t;
      }
      if (Array.isArray(x.w)) { const ids = [...new Set(x.w.filter((id) => typeof id === 'string' && /^[a-z0-9_]{2,40}$/.test(id)))].slice(0, AENDER_MAX); if (ids.length) y.w = ids; } // Version 50: herausgenommen
      if (Number.isInteger(x.st) && x.st !== 0 && x.st >= -6 && x.st <= 6) y.st = x.st; // Version 62: Hauptteil – Stufen zurück oder weiter
      if (x.a === 1 && Object.keys(y).length) y.a = 1; // Version 62: über den Regler eingestellt – der Plan darf die Woche ausgleichen
      if (Object.keys(y).length) out[k] = y;
    });
    return Object.keys(out).length ? out : null;
  }
  const wunschKey = (datum, s) => { // wie varKey; die Prüfsumme langer Schlüssel aber ohne das Datum – so wandert die Einstellung mit, wenn du den Tag verschiebst
    const rest = s.sport + '#' + typK(s) + (s.nr ? s.nr : ''); if (rest.length <= 29) return datum + '#' + rest;
    let h = 5381; for (const c of rest) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return datum + '#h' + h.toString(36);
  };
  const wunschVon = (datum, s) => (P && P.wunsch && P.wunsch[wunschKey(datum, s)]) || null;
  function wunschSetzen(datum, s, x, leise) { // x: { m, f, x } – oder null: zurück zum Plan. Eine eigene Einstellung ersetzt „Leichter“ und „Nur Regeneration“ · leise (Version 52): das Konto folgt mit kurzer Verzögerung
    laden(); if (!P) return;
    const o = Object.assign({}, P.wunsch || {}), k = wunschKey(datum, s);
    delete o[k]; if (x) o[k] = x;
    const y = wunschSauber(o); if (y) P.wunsch = y; else delete P.wunsch;
    if (x && P.variante) { const v = Object.assign({}, P.variante); delete v[varKey(datum, s)]; const z = varSauber(v); if (z) P.variante = z; else delete P.variante; }
    speichern(!leise);
  }
  /* Version 50: Das Workout im Gym kam aus dem Plan – was du dort tauschst, herausnimmst oder dazunimmst, steht danach
     auch hier. Länge und Schwerpunkt bleiben, wie du sie eingestellt hast. → true (übernommen) · false (nichts zu tun:
     gleich, vorbei, erledigt oder „Leichter“ gilt) · null (die Einheit gibt es nicht mehr – das Gym löst die Verbindung). */
  function vomGym(datum, k, e) {
    laden(); if (!P || !/^\d{4}-\d\d-\d\d$/.test(datum || '')) return null;
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null;
    const L = wocheVon(PL, i).ES[wt(datum)] || [], s = L.find((t) => t.sport === 'kraft' && kannWunsch(t) && wunschKey(datum, t) === k); if (!s) return null;
    if (datum < localDate() || status(datum, s, L).ok) return false;
    const o = ohneWunsch(s); if (!s.eigen && ['leichter', 'regen'].includes(varianteVon(datum, o))) return false;
    const alt = wunschVon(datum, o) || {}, neu = {};
    if (alt.m) neu.m = alt.m;
    if (alt.f) neu.f = alt.f;
    if (alt.a) neu.a = 1; // Version 62
    if (e && Array.isArray(e.x) && e.x.length) neu.x = e.x.slice(0, PLUS_MAX);
    if (e && e.t && typeof e.t === 'object' && Object.keys(e.t).length) neu.t = Object.assign({}, e.t);
    if (e && Array.isArray(e.w) && e.w.length) neu.w = e.w.slice(0, AENDER_MAX);
    const norm = (y) => JSON.stringify([y.m || 0, y.f || '', (y.x || []).join(), Object.keys(y.t || {}).sort().map((a) => a + '>' + y.t[a]).join(), (y.w || []).slice().sort().join()]);
    if (norm(neu) === norm(alt)) return false;
    wunschSetzen(datum, o, Object.keys(neu).length ? neu : null);
    return true;
  }
  function wunschTausch(o, w, von, nach) { // dieselben Einstellungen, zwei Tage der Woche getauscht
    const dv = plus(w.start, von), dn = plus(w.start, nach), neu = {};
    Object.keys(o).forEach((k) => { const d = k.slice(0, 10); neu[(d === dv ? dn : d === dn ? dv : d) + k.slice(10)] = o[k]; });
    return neu;
  }
  function wunschVerschieben(w, von, nach) { // Tag verschoben: deine Einstellungen wandern mit
    if (P && P.wunsch) P.wunsch = wunschTausch(P.wunsch, w, von, nach);
  }
  // Wie lange ein eingestelltes Kraft-Workout dauert, rechnet das Gym – mit Ort, Erfahrung und Kraftwerten. Ändern sie sich, rechnet die Woche neu
  function gymStand() { const g = (A().state.rechner || {}).gym || {}; return '|' + [window.tfGym ? 1 : 0, g.ort, g.band ? 1 : 0, g.niveau, g.seed, g.max ? Object.keys(g.max).length : 0].join('.'); }
  function wunschFuer(i, PL) { // die Einstellungen dieser Woche – oder null
    const o = P && P.wunsch, w = PL.W[i]; if (!o || !w) return null;
    const bis = plus(w.start, 6), k = Object.keys(o).filter((x) => x.slice(0, 10) >= w.start && x.slice(0, 10) <= bis).sort();
    return k.length ? Object.fromEntries(k.map((x) => [x, o[x]])) : null;
  }
  function mitWunsch(s, x, w, PL) { // die Einheit mit deiner Einstellung – oder dieselbe Einheit, wenn sich nichts ändert
    if (!x || !kannWunsch(s) || s.typ === 'test') return s;
    const n = Object.assign({}, s), W = { min0: s.min, typ0: s.typ }, G = LAENGE[s.sport] || [5, 600], m = +x.m >= 5 ? zwischen(Math.round(+x.m), G[0], G[1]) : null;
    if (s.sport === 'kraft') {
      const F = x.f && x.f !== fokusPlan(s) ? FOKUS_KRAFT.find((y) => y[0] === x.f) : null;
      if (F) { n.typ = F[1]; W.f = F[0]; }
      const ids = (Array.isArray(x.x) ? x.x : []).filter((id) => !window.tfGym || !tfGym.name || tfGym.name(id)).slice(0, PLUS_MAX);
      W.m = m || s.min;
      const T = x.t && typeof x.t === 'object' && !Array.isArray(x.t) && Object.keys(x.t).length ? x.t : null, WG = Array.isArray(x.w) && x.w.length ? x.w : null;
      // Das Gym rechnet das Workout durch: wie lange die Übungen dazu dauern – und ob der Schwerpunkt die gewählte Zeit überhaupt füllt
      const V = window.tfGym && tfGym.vorschau ? sicher(() => tfGym.vorschau({ vorlage: W.f || fokusPlan(s), ziel: kraftZielVon(s, w, PL), dauer: W.m, plus: ids, tausch: T, weg: WG })) : null;
      const dazu = V ? ids.filter((a) => V.liste.some((f) => f.plus && f.orig === a)) : ids; // Version 50: was der Vorschlag selbst schon enthält, ist nicht „dazu“
      if (dazu.length) { W.x = dazu; W.plusMin = V ? V.plusMin : dazu.length * 8; }
      if (V) { // Version 50: Als Änderung zählt nur, was im Vorschlag wirklich greift – ein Tausch an einer Übung, die nicht mehr vorkommt, ändert nichts
        const TT = V.liste.filter((f) => !f.plus && f.getauscht);
        if (TT.length) { W.t = T; W.tt = TT.map((f) => f.name + ' statt ' + f.von); }
        if (V.weg && V.weg.length) { W.w = V.weg.map((f) => f.id); W.wn = V.weg.map((f) => f.name); W.wegMin = V.wegMin || 0; }
      } else { if (T) { W.t = T; W.tt = Object.keys(T).map(() => ''); } if (WG) { W.w = WG.slice(); W.wn = []; W.wegMin = WG.length * 8; } }
      const voll = V ? V.minuten - V.plusMin + (V.wegMin || 0) : null; // so lange dauerte der Vorschlag ohne deine Übungen dazu und mit den herausgenommenen
      if (V && W.m > s.min && voll < W.m - 6) W.reicht = Math.max(s.min, r5(voll)); // ein schmaler Schwerpunkt braucht weniger Zeit – mehr Sätze brächten in einer Einheit kaum etwas
      n.min = Math.max(10, (W.reicht || W.m) - (W.wegMin || 0) + (W.plusMin || 0));
    } else if (s.sport === 'mobil') {
      if (x.f && x.f !== s.typ && FOKUS_MOBIL.some((y) => y[0] === x.f)) { n.typ = x.f; W.f = x.f; }
      if (m) n.min = m;
      W.m = n.min;
    } else {
      const fest = festerHauptteil(s), st = fest && Number.isInteger(x.st) && x.st ? zwischen(x.st, -6, 6) : 0;
      const D0 = fest ? beschreiben(s, PL, w) : null, a0 = D0 ? hauptArbeit(D0) : null;
      let a1 = a0;
      if (st) { // Version 62: der Hauptteil eine Stufe zurück oder weiter – die Dauer geht mit (zurück nie länger, weiter nie kürzer als der Plan), solange du sie nicht selbst festlegst
        const D1 = beschreiben(Object.assign({}, s, { st }), PL, w), t0 = hauptText(D0), t1 = hauptText(D1), h0 = hauptDauer(D0), h1 = hauptDauer(D1);
        if (t0 && t1 && t0 !== t1) {
          n.st = st; W.st = st; W.haupt = [t1, t0]; a1 = hauptArbeit(D1);
          if (h0 != null && h1 != null) { const m1 = r5(s.min + (h1 - h0)); n.min = zwischen(st < 0 ? Math.min(s.min, m1) : Math.max(s.min, m1), G[0], G[1]); }
          W.minSt = n.min; // so lang ist die Einheit mit diesem Hauptteil – ohne eigene Länge
        }
      }
      if (m) n.min = m; W.m = n.min;
      if (a0 > 0 && a1 > 0) W.arbeit = [a1, a0]; // Minuten im Zielbereich: mit deiner Einstellung · im Plan – daraus die geschätzte Belastung
    }
    if (n.min === s.min && n.typ === s.typ && !W.x && !W.f && !W.t && !W.w && !W.st) return s;
    if (x.a === 1) W.a = 1; // Version 62
    n.wunsch = W;
    return n;
  }
  function wunschAnwenden(woche, PL, i, WU, U) {
    const w = PL.W[i];
    const ES = woche.ES.map((L, d) => { const datum = plus(w.start, d); return L.map((s) => { const x = kannWunsch(s) ? WU[wunschKey(datum, s)] : null; return x ? mitWunsch(s, x, w, PL) : s; }); });
    return ausgleichAnwenden(woche, Object.assign({}, woche, { ES }), PL, i, U || 0); // Version 62
  }
  /* ---------- Version 62: Wochen-Ausgleich ----------
     Stellst du Ausdauer-Einheiten über den Regler länger oder härter, wächst die Woche. Liegt sie dadurch mehr als 10 %
     (mindestens 25 Belastungspunkte) über dem Plan, kürzt Dreiklang die nächsten lockeren Ausdauer-Einheiten: zuerst in
     der Sportart, in der du mehr machst, um höchstens ein Drittel und nie unter 20 min. Reicht die Woche dafür nicht,
     tragen Montag bis Mittwoch der nächsten Woche den Rest. Harte und lange Einheiten, Tests, Rennen, Koppeltraining,
     Kraft und alles, was du selbst eingestellt hast, bleiben unberührt. Ausgelassenes oder Gekürztes wird nicht
     nachgeholt. Es zählen nur Einstellungen mit dem Merkmal a (im Regler gesetzt, dort abschaltbar) – was du vor
     Version 62 eingestellt hast, ändert nachträglich nichts. Jede gekürzte Einheit nennt den Grund und lässt sich
     zurücknehmen (plan.ohneAusgleich): Sie bleibt dann, wie sie war, ohne dass eine andere dafür kürzer wird.
     Die 10 % sind eine Faustregel für die Steigerung von Woche zu Woche, kein Grenzwert aus einer Studie. Beobachtet ist:
     Laufanfänger, die ihren Wochenumfang um mehr als 30 % steigerten, verletzten sich häufiger als die mit weniger als
     10 % (Nielsen et al., J Orthop Sports Phys Ther 2014). */
  const AUSGL_TOL = 0.1, AUSGL_MIN = 25, AUSGL_AB = 10, AUSGL_MAX = 40;
  const AUSGL_QUELLE = 'Nielsen et al., J Orthop Sports Phys Ther 2014 · Gabbett, Br J Sports Med 2016';
  function ausglSauber(L) {
    const grenze = plus(localDate(), -30);
    return [...new Set((Array.isArray(L) ? L : []).filter((k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d#/.test(k) && k.length <= 40 && k.slice(0, 10) >= grenze))].sort().slice(-AUSGL_MAX);
  }
  function ausglStand(i, PL) { // Teil des Schlüssels im Zwischenspeicher: was du in dieser Woche zurückgenommen hast
    const w = PL.W[i], L = P && P.ohneAusgleich; if (!w || !L || !L.length) return '';
    const bis = plus(w.start, 6), k = L.filter((x) => x.slice(0, 10) >= w.start && x.slice(0, 10) <= bis);
    return k.length ? '|o' + k.join(',') : '';
  }
  const ausglKandidat = (s) => AUSDAUER.includes(s.sport) && !s.eigen && !s.wunsch && !s.lang && !(s.hart >= 1) && !s.entlastet && !s.ersetzt && !s.rennNah && !s.sanft && !QUAL.includes(s.typ) && !['test', 'rennen', 'koppel'].includes(s.typ) && s.min >= 30;
  const ohneAusgl = (s) => { if (!s || !s.ausgleich) return s; const o = Object.assign({}, s, { min: s.ausgleich.min0 }); delete o.ausgleich; return o; };
  function ausgleichAnwenden(woche0, woche1, PL, i, U) { // woche0: vor deinen Einstellungen · woche1: mit ihnen · U: offener Rest der Vorwoche
    const w = PL.W[i], aus = (P && P.ohneAusgleich) || [], last = (s) => lastVon(s, w, PL).tss;
    let plan = 0, delta = 0, mehr = null, ab = 7;
    woche1.ES.forEach((L, d) => L.forEach((s, j) => {
      if (s.typ === 'rennen') return;
      const t0 = last(s.wunsch ? woche0.ES[d][j] : s); plan += t0;
      if (!s.wunsch || !s.wunsch.a || !AUSDAUER.includes(s.sport)) return;
      const dt = last(s) - t0; delta += dt;
      if (dt > 0) { ab = Math.min(ab, d); if (!mehr || dt > mehr.dt) mehr = { dt, d, sport: s.sport }; }
    }));
    let rest = mehr ? delta - Math.max(AUSGL_MIN, plan * AUSGL_TOL) : 0; if (rest < AUSGL_AB) rest = 0;
    const vor = U >= AUSGL_AB ? U : 0;
    if (!rest && !vor) return woche1;
    const cut = new Map();
    const kuerzen = (bedarf, tage, sport, wegen) => { // die nächsten lockeren Einheiten – dieselbe Sportart zuerst, dann der Reihe nach
      const K = [];
      woche1.ES.forEach((L, d) => { if (tage(d)) L.forEach((s, j) => { if (ausglKandidat(s) && !cut.has(d + ':' + j)) K.push({ d, j, s }); }); });
      K.sort((x, y) => (x.s.sport === sport ? 0 : 1) - (y.s.sport === sport ? 0 : 1) || x.d - y.d);
      for (const k of K) {
        if (bedarf < AUSGL_AB / 2) break;
        const jeMin = last(k.s) / k.s.min; if (!(jeMin > 0)) continue;
        const m = Math.min(Math.floor(k.s.min / 15) * 5, k.s.min - 20, Math.ceil(bedarf / jeMin / 5) * 5); if (m < 5) continue;
        bedarf -= m * jeMin;
        cut.set(k.d + ':' + k.j, aus.includes(wunschKey(plus(w.start, k.d), k.s)) ? null : { m, wegen }); // zurückgenommen: die Einheit bleibt – ihr Anteil gilt trotzdem als ausgeglichen
      }
      return Math.max(0, bedarf);
    };
    if (vor) kuerzen(vor, (d) => d <= 2, null, { vor: true });
    if (rest) rest = kuerzen(rest, (d) => d > ab, mehr.sport, { d: mehr.d });
    const ES = woche1.ES.map((L, d) => L.map((s, j) => { const c = cut.get(d + ':' + j); return c ? Object.assign({}, s, { min: s.min - c.m, ausgleich: { min0: s.min, wegen: c.wegen } }) : s; }));
    return Object.assign({}, woche1, { ES, ausglRest: Math.round(rest) });
  }
  function ausgleichWeg(datum, s, an) { // „Zurücknehmen“ an einer gekürzten Einheit – an: wieder ausgleichen
    laden(); if (!P) return;
    const k = wunschKey(datum, ohneAusgl(s)), L = (P.ohneAusgleich || []).filter((x) => x !== k); if (!an) L.push(k);
    const O = ausglSauber(L); if (O.length) P.ohneAusgleich = O; else delete P.ohneAusgleich;
    speichern(true);
  }
  function ausgleichBox(s, datum, neuZeichnen, kann) { // die Zeile unter einer gekürzten Einheit: was, warum – und der Weg zurück
    const A0 = s.ausgleich, grund = A0.wegen && A0.wegen.vor ? 'deine letzte Woche über dem Plan lag' : 'du am ' + WT_LANG[A0.wegen.d] + ' mehr trainierst als geplant';
    const sp = el('span', null, el('b', { text: 'Ausgleich: ' }), dauer(s.min) + ' statt ' + dauer(A0.min0) + ', weil ' + grund + '. ',
      T.ui.warum ? T.ui.warum('Du hast eine Einheit über den Regler größer gemacht. Liegt die Woche dadurch mehr als 10 % über dem Plan, kürzt Dreiklang die nächsten lockeren Einheiten um höchstens ein Drittel – harte und lange bleiben. Die 10 % sind eine Faustregel, kein Grenzwert aus einer Studie. Fühlst du dich gut, nimm den Ausgleich zurück: Dann bleibt diese Einheit, wie sie war.', AUSGL_QUELLE) : null, ' ');
    if (kann) {
      const z = el('button', { type: 'button', class: 'tf-gym-link', 'data-ausgleich': 'weg' }, 'Zurücknehmen');
      z.addEventListener('click', (e) => { e.stopPropagation(); ausgleichWeg(datum, s, false); neuZeichnen(); A().toast('Wieder ' + dauer(A0.min0) + ' – wie im Plan', 5000, { text: 'Rückgängig', fn: () => { ausgleichWeg(datum, s, true); neuZeichnen(); } }); });
      sp.append(z);
    }
    return el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-pl-ausgleich' }, dot('blue'), sp);
  }
  function wunschText(s) { // „1:15 h statt 1:00 h · Schwerpunkt Rücken & Zug statt Ganzkörper · 2 Übungen dazu (etwa 16 min)“
    const W = s.wunsch, t = [], m = s.sport === 'kraft' ? W.m : s.min;
    if (W.ablauf) return ['eigener Ablauf' + (s.min !== W.min0 ? ', ' + dauer(s.min) + ' statt ' + dauer(W.min0) : '')]; // Version 70
    if (W.haupt) t.push('Hauptteil ' + W.haupt[0] + ' statt ' + W.haupt[1]); // Version 62
    if (m !== W.min0) t.push((W.reicht ? 'etwa ' + dauer(W.reicht) : dauer(m)) + ' statt ' + dauer(W.min0));
    if (W.f) t.push('Schwerpunkt „' + fokusName(s.sport, W.f) + '“ statt „' + fokusName(s.sport, fokusPlan({ sport: s.sport, typ: W.typ0 })) + '“');
    if (W.x && W.x.length) t.push(W.x.length + (W.x.length === 1 ? '\u00a0Übung' : '\u00a0Übungen') + ' dazu (etwa ' + W.plusMin + '\u00a0min)'); // Zahl und Wort bleiben beim Umbruch zusammen
    if (W.tt && W.tt.length) t.push(W.tt.length + (W.tt.length === 1 ? '\u00a0Übung' : '\u00a0Übungen') + ' getauscht'); // Version 50
    if (W.w && W.w.length) t.push(W.w.length + (W.w.length === 1 ? '\u00a0Übung' : '\u00a0Übungen') + ' herausgenommen' + (W.wegMin ? ' (etwa ' + W.wegMin + '\u00a0min)' : ''));
    return t;
  }
  const wunschBadge = (s) => { const W = s.wunsch, m = s.sport === 'kraft' ? W.m : s.min; return W.ablauf ? 'Bearbeitet' : W.st > 0 ? 'Härter' : W.st < 0 ? 'Leichter' : m > W.min0 ? 'Länger' : m < W.min0 ? 'Kürzer' : W.f ? 'Schwerpunkt' : (W.tt && W.tt.length) || (W.w && W.w.length) ? 'Übungen geändert' : 'Übungen dazu'; };
  function wunschBox(s, datum, neuZeichnen, kann) { // die Zeile unter der Einheit: was du eingestellt hast – mit „Ändern“ und „Zurücknehmen“, solange die Einheit noch kommt
    if (s.wunsch.ablauf) return ablaufBox(s, datum, neuZeichnen, kann); // Version 70
    const sp = el('span', null, el('b', { text: 'Selbst eingestellt: ' }), wunschText(s).join(' · ') + '. ');
    if (kann) {
      const a = el('button', { type: 'button', class: 'tf-gym-link', 'data-wunsch': 'aendern' }, 'Ändern'), z = el('button', { type: 'button', class: 'tf-gym-link', 'data-wunsch': 'weg' }, 'Zurücknehmen');
      a.addEventListener('click', (e) => { e.stopPropagation(); anpassBlatt(s, datum, neuZeichnen, { eigen: true }); });
      z.addEventListener('click', (e) => { e.stopPropagation(); const vorher = JSON.parse(JSON.stringify(wunschVon(datum, s))); wunschSetzen(datum, s, null); neuZeichnen(); A().toast('Wieder wie im Plan', 5000, { text: 'Rückgängig', fn: () => { wunschSetzen(datum, s, vorher); neuZeichnen(); } }); });
      sp.append(el('span', { class: 'tf-pl-wunsch-a' }, a, ' ', z)); // beide Wege bleiben beieinander – passen sie nicht mehr in die Zeile, stehen sie gemeinsam darunter
    }
    return el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-pl-wunsch' }, dot('blue'), sp);
  }
  /* ---------- Version 70: eigener Ablauf ----------
     Jede Ausdauer-Einheit im Plan lässt sich Block für Block bearbeiten (bibliothek.js, „Bearbeiten“). Ihr Ablauf liegt unter dem
     Schlüssel der Einheit in rechner.baukasten und als letzte Schicht über der Woche: Dauer, Belastung, Prognose, Kalender,
     Zwift, Laufband und der Abgleich mit der Uhr rechnen mit ihm. In s.wunsch steht, was der Plan vorsah – der Schlüssel
     bleibt gleich, und „Zurück zum Plan“ geht jederzeit. s.ablauf gilt nur, solange Typ und Dauer die des Ablaufs sind: Macht
     „Regeneration“ oder ein roter Tag eine andere Einheit daraus, beschreibt sie wieder der Plan. */
  const BK = () => (window.tfBibliothek && tfBibliothek.einheitenZwischen ? tfBibliothek : null);
  const ablaufGilt = (s) => !!(s && s.ablauf && s.ablauf.typ === s.typ && s.ablauf.min === s.min);
  const kannAblauf = (s) => !!s && AUSDAUER.includes(s.sport) && s.typ !== 'rennen' && !s.entlastet;
  function ablaufFuer(i, PL) { const w = PL.W[i], B = BK(); return w && B ? sicher(() => B.einheitenZwischen(w.start, plus(w.start, 6))) : null; }
  function mitAblauf(s, E) {
    const F = E.sp === s.sport ? BK().fuerPlan(E) : null; if (!F) return s;
    if (s.eigen) return Object.assign({}, s, { min: F.min, hart: F.hart, ablauf: { E, F, typ: s.typ, min: F.min } });
    const o = ohneWunsch(ohneAusgl(s));
    return Object.assign({}, o, { typ: F.typ, min: F.min, hart: F.hart, lang: F.lang, q: F.q, ablauf: { E, F, typ: F.typ, min: F.min }, wunsch: { ablauf: true, typ0: o.typ, min0: o.min, hart0: o.hart, lang0: !!o.lang, q0: !!o.q, m: F.min } });
  }
  function ablaufAnwenden(woche, PL, i, E) {
    const w = PL.W[i];
    return Object.assign({}, woche, { ES: woche.ES.map((L, d) => { const datum = plus(w.start, d); return L.map((s) => { const x = kannAblauf(s) ? E[wunschKey(datum, s)] : null; return x ? mitAblauf(s, x) : s; }); }) });
  }
  function ablaufBeschreiben(s) {
    const D = BK().beschreiben(s.ablauf.E);
    return Object.assign(D, { ablauf: s.ablauf.E, fuehl: FUEHL[D.art] || '', tipp: [D.tipp, verpflegung(s.sport, s.min)].filter(Boolean).join(' ') });
  }
  function ablaufStelle(datum, key) { // die Einheit zu einem Schlüssel – oder null, wenn es sie im Plan nicht (mehr) gibt
    laden(); if (!P || !/^\d{4}-\d\d-\d\d$/.test(datum || '')) return null;
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null;
    const L = wocheVon(PL, i).ES[wt(datum)] || [], s = L.find((x) => kannAblauf(x) && wunschKey(datum, x) === key); return s ? { PL, w: PL.W[i], L, s } : null;
  }
  function ablaufSetzen(datum, key, E) { // E: der neue Ablauf – oder null: zurück zum Plan → { zurueck } (macht genau das rückgängig) oder null
    const S = ablaufStelle(datum, key), B = BK(); if (!S || !B) return null;
    const x = S.s.eigen ? (P.extra || []).find((z) => z.id === S.s.eigen.id) : null, xAlt = x ? Object.assign({}, x) : null, vk = varKey(datum, S.s), vAlt = P.variante ? P.variante[vk] : null, eAlt = B.einheit(key);
    if (E) {
      const y = B.einheitSetzen(key, E); if (!y) return null;
      if (x) { const F = B.fuerPlan(y); Object.assign(x, { min: zwischen(F.min, 5, 600), art: EIGEN_ART[F.hart], name: B.titelVon(y).slice(0, 40) }); speichern(true); }
      else if (vAlt) varianteSetzen(datum, S.s, null); // dein Ablauf ersetzt „Leichter“ und „Nur Regeneration“
    } else B.einheitSetzen(key, null);
    morgenBald(); // Version 70.1: Die Meldung am Morgen kennt auch bearbeitete Einheiten
    return { zurueck: () => { morgenBald(); B.einheitSetzen(key, eAlt); if (x && xAlt && (P.extra || []).includes(x)) { Object.assign(x, xAlt); if (!xAlt.name) delete x.name; speichern(true); } if (vAlt) varianteSetzen(datum, S.s, vAlt); } };
  }
  function eigenMitAblauf(datum, E) { // eine Einheit aus dem Katalog zusätzlich in den Plan legen
    laden(); const B = BK(); if (!P || !B) return null;
    if ((P.extra || []).length >= EIGEN_MAX) { A().toast('Es gibt schon ' + EIGEN_MAX + ' eigene Einheiten im Plan. Entferne zuerst ältere.', 6000); return null; }
    const F = B.fuerPlan(E), y = eigenHinzu({ d: datum, sport: E.sp, art: EIGEN_ART[F.hart], min: zwischen(F.min, 5, 600), name: B.titelVon(E).slice(0, 40) }); if (!y) return null;
    B.einheitSetzen(wunschKey(datum, eigenEinheit(y, wt(datum))), E);
    return { zurueck: () => eigenWeg(y.id) };
  }
  function einheitAus(s, datum, D, min) { // was gerade in der Einheit steht, als Blöcke – auch „Leichter“ oder die Anpassung von heute (D, min)
    const PL = planJetzt(), i = wocheIndex(PL, datum), B = BK(); if (i == null || !B || !kannAblauf(s)) return null;
    const jetzt = D || beschreiben(s, PL, PL.W[i]);
    return jetzt.ablauf || (s.eigen ? B.ausEigen(s.eigen) : B.ausPlan(Object.assign({}, s, { min: min || s.min }, jetzt.art === 'locker' && s.hart ? { typ: 'locker' } : {}), jetzt));
  }
  function ablaufBearbeiten(s, datum, D, min) { // in den Editor
    const E = einheitAus(s, datum, D, min), PL = planJetzt(), i = wocheIndex(PL, datum); if (!E) return;
    if (datum < localDate()) { BK().bearbeiten({ art: 'neu', titel: [E.t] }, E); return; } // vorbei: noch einmal, an einem neuen Tag
    const o = ohneWunsch(ohneAusgl(s));
    const t0 = s.eigen ? null : String(beschreiben(o, PL, PL.W[i]).titel); // titel: Namen aus dem Plan – sie gehen, wenn du die Trainingsart wechselst; ein eigener Name bleibt
    BK().bearbeiten({ art: 'plan', datum, key: wunschKey(datum, s), eigen: !!s.eigen, titel: [t0, D ? D.titel : null, D && !D.ablauf ? E.t : null].filter((t, j) => t && !(j === 1 && D.ablauf)), war: t0 ? t0.replace(/[.!]$/, '') + ', ' + dauer(o.min) : null }, E);
  }
  function ablaufBox(s, datum, neuZeichnen, kann) { // die Zeile unter einer bearbeiteten Einheit
    const PL = planJetzt(), i = wocheIndex(PL, datum), o = ohneWunsch(s), sp = el('span', null, el('b', { text: 'Von dir bearbeitet. ' }), i == null ? '' : 'Im Plan steht ' + String(beschreiben(o, PL, PL.W[i]).titel).replace(/[.!]$/, '') + ' (' + dauer(o.min) + '). ');
    if (kann) {
      const a = el('button', { type: 'button', class: 'tf-gym-link', 'data-ablauf': 'aendern' }, 'Bearbeiten'), z = el('button', { type: 'button', class: 'tf-gym-link', 'data-ablauf': 'weg' }, 'Zurück zum Plan');
      a.addEventListener('click', (e) => { e.stopPropagation(); ablaufBearbeiten(s, datum); });
      z.addEventListener('click', (e) => { e.stopPropagation(); const r = ablaufSetzen(datum, wunschKey(datum, s), null); neuZeichnen(); if (r) A().toast('Wieder wie im Plan', 5000, { text: 'Rückgängig', fn: () => { r.zurueck(); neuZeichnen(); } }); });
      sp.append(el('span', { class: 'tf-pl-wunsch-a' }, a, ' ', z));
    }
    return el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-pl-wunsch' }, dot('blue'), sp);
  }
  /* Ein Blatt mit Zeilen zum Antippen: [Kennung, Symbol, Text, Untertitel, was passiert, rot] */
  function zeilenBlatt(titel, sub, L) {
    if (!window.tfWissen || !tfWissen.blatt) return;
    tfWissen.blatt(el('div', { class: 'tf-rm' }, el('h2', { class: 'tf-blatt-titel', id: 'sheet-titel', text: titel }), sub ? el('p', { class: 'tf-blatt-sub', text: sub }) : null, el('div', { class: 'tf-links' }, ...L.filter(Boolean).map(([id, icon, text, unter, fn, rot]) => {
      const c = svgIco('i-chev'); c.classList.add('tf-chev'); const b = el('button', { type: 'button', class: 'tf-zeile' + (rot ? ' tf-bk-rot' : ''), id }, el('span', { class: 'tf-zeile-ico' }, svgIco(icon)), el('span', { class: 'tf-zeile-t' }, el('b', { text }), unter ? el('small', { text: unter }) : null), c);
      b.addEventListener('click', () => { tfWissen.schliessen(); setTimeout(fn, 0); }); return b; }))));
  }
  function ablaufAnpassBlatt(s, datum, neuZeichnen) { // „Anpassen“ bei einer bearbeiteten Einheit
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return; const w = PL.W[i], D0 = beschreiben(s, PL, w), VL = varianteBauen(s, D0, PL, w, 'leichter'), VR = varianteBauen(s, D0, PL, w, 'regen'), jetzt = varianteVon(datum, s), E = datum === localDate() ? empfehlung(s, datum) : null;
    const nimm = (v) => () => { const alt = varianteVon(datum, s); varianteSetzen(datum, s, v); neuZeichnen(); A().toast(VAR_NAME[v || 'plan'], 4000, { text: 'Rückgängig', fn: () => { varianteSetzen(datum, s, alt); neuZeichnen(); } }); }, tip = (v) => (E && E.v === v ? 'Empfohlen: ' + E.kurz + ' · ' : '');
    zeilenBlatt(datum === localDate() ? 'Heute anpassen' : WT_LANG[wt(datum)] + ' anpassen', String(D0.titel) + ' · ' + dauer(s.min), [
      ['ablauf-bearbeiten', 'i-edit', 'Ablauf bearbeiten', 'Blöcke, Pausen und Zielwerte', () => ablaufBearbeiten(s, datum)],
      jetzt ? ['ablauf-voll', 'i-sync', 'Wie bearbeitet', dauer(s.min), nimm(null)] : null,
      VL && jetzt !== 'leichter' ? ['ablauf-leichter', 'i-minus', 'Leichter', tip('leichter') + VL.aend.join(' · '), nimm('leichter')] : null,
      VR && jetzt !== 'regen' ? ['ablauf-regen', 'i-sofa', 'Nur Regeneration', tip('regen') + VR.min + ' min ganz locker', nimm('regen')] : null,
      ['ablauf-pause', 'i-x', 'Auslassen', tip('pause') + 'Die Einheit entfällt, nichts wird nachgeholt', () => pausieren(datum, ohneWunsch(s), neuZeichnen)],
      ['ablauf-sport', 'i-shuffle', 'Andere Sportart', '', () => ersatzBlatt(PL, i, datum, s)]]);
  }

  /* Ein einzelner Lauf, der deutlich länger ist als der längste der letzten 30 Tage, ging in einer Kohortenstudie mit 5 205
     Läuferinnen und Läufern mit mehr Überlastungsverletzungen einher: über 10 bis 30 % länger 1,64-fach, über 30 bis 100 %
     1,52-fach, mehr als doppelt so lang 2,28-fach (Hazard Rate Ratio; gemessen an der Strecke – hier über die Dauer
     genähert). Eine Beobachtungsstudie: ein Zusammenhang, kein Beweis für die Ursache. */
  function laufSprung(datum, min) { // → { pct, ref, am, text, quelle } – oder null (kein Sprung, oder kein Lauf zum Vergleichen)
    const h0 = localDate(), bis = datum <= h0 ? plus(datum, -1) : h0, von = plus(datum, -30);
    const L = (rowsOf('belastung') || []).filter((b) => b && b.sport === 'run' && !b.eigen && b.date >= von && b.date <= bis && +b.min > 0);
    if (!L.length) return null;
    const lang = L.reduce((a, b) => (+b.min > +a.min ? b : a)), ref = Math.round(+lang.min), mehr = min / ref - 1;
    if (!(mehr > 0.1)) return null;
    const pct = Math.round(mehr * 100), viel = mehr > 1;
    return { pct, ref, am: lang.date, quelle: 'Frandsen et al., Br J Sports Med 2025',
      text: (viel ? 'Mehr als doppelt so lang wie' : pct + ' % länger als') + ' dein längster Lauf der letzten 30 Tage (' + dauer(ref) + ' am ' + dm(lang.date) + '). In einer Studie mit über 5 000 Läufern lag die Rate an Überlastungsverletzungen nach solchen Sprüngen ' + (viel ? 'gut doppelt' : 'etwa anderthalbmal') + ' so hoch – ein Zusammenhang, kein Beweis; gemessen wurde die Strecke.' };
  }
  /* ---------- Version 50: der Editor einer Einheit – ein Baustein für „Anpassen“ und „Sportart ändern“ ----------
     Länge (jede Sportart), Schwerpunkt (Kraft, Pilates & Yoga) und bei Kraft die Übungen selbst: tauschen, herausnehmen,
     dazunehmen. Die Liste zeigt das Workout so, wie es im Gym aufgeht. Jede Änderung rechnet Dauer, Belastung, Woche und
     Hinweise neu. o: { id, W0, ab, basis, E, ist, geaendert } – W0: die Einstellung, die schon gilt · ab: was jetzt an
     dieser Stelle in der Woche steht · basis: womit verglichen wird („statt“). Liefert { teile, aus(), einheit() } –
     oder null (Test, Rennen: festes Protokoll). */
  function einstellTeil(s, datum, PL, i, o) {
    o = o || {};
    const w = PL.W[i], id = o.id || 'anpassen', W0 = o.W0 || null, D0 = beschreiben(s, PL, w), G0 = wunschGrenzen(s, D0); if (!G0) return null;
    const kraft = s.sport === 'kraft', mobil = s.sport === 'mobil', FL = kraft ? FOKUS_KRAFT : mobil ? FOKUS_MOBIL : null, E = o.E || null, ist = !!o.ist;
    const wort = o.wort || 'Im Plan', wie = o.wie || 'geplant'; // „Im Plan: 35 min“, „wie geplant“ – bei einer neuen Sportart „Vorschlag“, bei der eigenen Einheit „Eingetragen“
    /* Version 62: st – der Hauptteil eine oder mehrere Stufen zurück oder weiter (Intervalle). Die Dauer geht mit; wer sie
       danach selbst ändert, behält seinen Abstand zur neuen Grunddauer. a – der Plan darf die Woche ausgleichen. */
    const stY = new Map(), stG = new Map([[0, G0]]);
    const stEinheit = (st) => { if (!stY.has(st)) stY.set(st, mitWunsch(s, { st }, w, PL)); return stY.get(st); };
    const basisMin = (st) => (st ? stEinheit(st).min : s.min), stWirkt = (st) => !!st && !!stEinheit(st).wunsch;
    const grenzen = (st) => { if (!stG.has(st)) { const y = Object.assign({}, s, { st, min: basisMin(st) }); stG.set(st, wunschGrenzen(y, beschreiben(y, PL, w)) || G0); } return stG.get(st); };
    const st0 = W0 && W0.st && G0.fest ? W0.st : 0;
    const X = { m: W0 && W0.m ? W0.m : basisMin(st0), st: st0, a: W0 && W0.a ? 1 : 0, f: FL ? (W0 && W0.f) || fokusPlan(s) : null, x: W0 && W0.x ? W0.x.slice() : [], t: W0 && W0.t ? Object.assign({}, W0.t) : {}, w: W0 && W0.w ? W0.w.slice() : [] };
    const zielK = kraft ? kraftZielVon(s, w, PL) : null, gymDa = kraft && window.tfGym && tfGym.vorschau && tfGym.waehler;
    const vorschau = () => (gymDa ? sicher(() => tfGym.vorschau({ vorlage: X.f, ziel: zielK, dauer: X.m, plus: X.x, tausch: X.t, weg: X.w })) : null);
    const wunschAus = () => { // nur was wirklich greift: Tausche und Herausgenommenes, die der Vorschlag gar nicht mehr enthält, fallen weg
      const y = {}, V = vorschau();
      if (stWirkt(X.st)) y.st = X.st; // Version 62
      if (X.m !== basisMin(X.st)) y.m = X.m;
      if (FL && X.f !== fokusPlan(s)) y.f = X.f;
      const dazu = X.x.filter((a) => !V || V.liste.some((f) => f.plus && f.orig === a)); if (dazu.length) y.x = dazu; // was der Vorschlag selbst schon enthält, ist nicht „dazu“
      const t = {}; Object.keys(X.t).forEach((a) => { if (!V || V.liste.some((f) => !f.plus && f.orig === a && f.getauscht)) t[a] = X.t[a]; });
      if (Object.keys(t).length) y.t = t;
      const weg = X.w.filter((a) => !V || V.weg.some((f) => f.id === a)); if (weg.length) y.w = weg;
      if (X.a && Object.keys(y).length) y.a = 1; // Version 62
      return Object.keys(y).length ? y : null;
    };
    const plusMax = (window.tfGym && tfGym.plusMax) || PLUS_MAX, tss0 = lastVon(s, w, PL).tss;
    const ab = o.ab || { min: s.min, tss: tss0 }, basis = o.basis || { min: s.min, tss: tss0 };
    const WE = wocheVon(PL, i).ES.flat().filter((t) => t.typ !== 'rennen'), wMin = WE.reduce((a, t) => a + t.min, 0) - ab.min, wTss = WE.reduce((a, t) => a + lastVon(t, w, PL).tss, 0) - ab.tss;
    const kopf = (titel, sub) => el('span', { class: 'tf-va-fk' }, el('b', { text: titel }), el('small', { text: sub || '' }));
    const zeigen = (n) => requestAnimationFrame(() => n.scrollIntoView({ block: 'nearest', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    // Länge
    const laenge = el('div', { class: 'tf-va-f', id: id + '-laenge' }), wert = el('b', { class: 'num', id: id + '-min' });
    let weniger = null, mehr = null, schnell = null, spanne = null;
    const spanneText = (G) => (o.kompakt ? 'Gesamt möglich: ' : 'Möglich: ') + dauer(G.lo) + ' bis ' + dauer(G.hi) + (G.fest && G.lo > LAENGE[s.sport][0] ? ' – kürzer passt der Hauptteil nicht mehr' + (o.wort || o.kompakt ? '' : '; für weniger nimm „Leichter“')
      : G.hi >= LAENGE[s.sport][1] ? '' : G.hi > r5(basisMin(X.st) * 2) ? ' – höchstens 30 min länger als ' + wie
      : G.lo < basisMin(X.st) && G.lo === r5(basisMin(X.st) * 0.5) ? ' – halb bis doppelt so lang wie ' + wie : ' – höchstens doppelt so lang wie ' + wie);
    if (G0.stufen) {
      schnell = el('div', { class: 'tf-chipset tf-va-chips', role: 'group', 'aria-label': 'Länge' });
      G0.stufen.forEach((m) => { const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-m': String(m) }, dauer(m)); b.addEventListener('click', () => { X.m = m; aktual(); }); schnell.appendChild(b); });
      laenge.append(kopf('Länge', wort + ': ' + dauer(s.min)), schnell);
    } else {
      const setze = (m) => { const G = grenzen(X.st); X.m = zwischen(Math.round(m / 5) * 5, G.lo, G.hi); aktual(); };
      weniger = el('button', { type: 'button', 'aria-label': '5 Minuten kürzer' }, '−'); mehr = el('button', { type: 'button', 'aria-label': '5 Minuten länger' }, '+');
      weniger.addEventListener('click', () => setze(X.m - 5)); mehr.addEventListener('click', () => setze(X.m + 5));
      schnell = el('div', { class: 'tf-chipset tf-va-chips', role: 'group', 'aria-label': 'Länge schnell wählen' });
      [[-15, '−15 min'], [0, 'Wie ' + wie], [15, '+15 min'], [30, '+30 min'], [60, '+1 h']].filter(([d]) => s.min + d >= G0.lo && s.min + d <= G0.hi).forEach(([d, t]) => { const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-d': String(d) }, t); b.addEventListener('click', () => setze(basisMin(X.st) + d)); schnell.appendChild(b); });
      spanne = el('small', { class: 'tf-va-spanne' });
      laenge.append(o.kompakt ? kopf('Ein- und Ausklang', 'locker, um den Hauptteil') : kopf('Länge', wort + ': ' + dauer(s.min)), el('div', { class: 'tf-stepper' }, weniger, wert, mehr), schnell, spanne);
      if (o.kompakt) laenge.classList.add('tf-va-f-kompakt'); // Version 62: unter dem Regler – ohne Schnellwahl
    }
    // Schwerpunkt (Kraft, Pilates & Yoga)
    const fokusBox = el('div', { class: 'tf-va-f', id: id + '-fokus', hidden: !FL }), fokusC = el('div', { class: 'tf-chipset tf-va-chips', role: 'group', 'aria-label': 'Schwerpunkt' });
    if (FL) {
      // ein anderer Schwerpunkt bringt andere Übungen – Tausche und Herausgenommenes gehörten zur alten Liste
      FL.forEach((F) => { const b = el('button', { type: 'button', 'aria-pressed': 'false', 'data-f': F[0] }, F[F.length - 1]); b.addEventListener('click', () => { if (X.f !== F[0]) { X.f = F[0]; X.t = {}; X.w = []; if (wahlArt && wahlArt !== 'plus') wahlArt = null; } plusZ.f = null; waehlerNeu(); aktual(); }); fokusC.appendChild(b); });
      fokusBox.append(kopf('Schwerpunkt', wort + ': ' + fokusName(s.sport, fokusPlan(s))), fokusC);
    }
    // Übungen (Kraft): das Workout, wie es im Gym aufgeht – tauschen, herausnehmen, dazunehmen
    const uebBox = el('div', { class: 'tf-va-f', id: id + '-uebungen', hidden: !gymDa }), uebKopf = kopf('Übungen', ''), uebL = el('ol', { class: 'tf-va-ul' }), uebWeg = el('p', { class: 'tf-va-uweg', id: id + '-heraus', hidden: true }), plusW = el('div', { class: 'tf-va-xw' });
    const plusK = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', id: id + '-plus', 'aria-expanded': 'false' }), plusZ = { q: '', f: null }, tauschZ = { q: '', f: null };
    let wahlArt = null, fokusNach = null; // wahlArt: null · 'plus' (dazunehmen) · { orig, name, … } (diese Übung tauschen)
    const tauschFertig = (orig) => { wahlArt = null; fokusNach = orig; waehlerNeu(); aktual(); };
    function waehlerNeu() {
      if (!gymDa || !wahlArt) { plusW.replaceChildren(); return; }
      if (wahlArt === 'plus') {
        const wb = tfGym.waehler({ id: id + '-plus', fokus: X.f, fokusName: fokusName('kraft', X.f), zustand: plusZ, drin: () => X.x, fest: () => { const V = vorschau(); return V ? V.liste.filter((f) => !f.plus).flatMap((f) => [f.id, f.orig]) : []; },
          wahl: (u, an) => { if (an) X.x = X.x.filter((z) => z !== u.id); else if (X.x.length >= plusMax) { A().toast('Höchstens ' + plusMax + ' Übungen dazu – nimm zuerst eine heraus'); return; } else X.x = X.x.concat([u.id]); aktual(); } });
        plusW.replaceChildren(wb.box);
        return;
      }
      const T = wahlArt, kopfT = el('p', { class: 'tf-va-tk', id: id + '-tausch-kopf' }, el('b', { text: 'Statt ' + T.name + ':' }));
      if (T.getauscht) { // schon getauscht: ein Tipp bringt die Übung aus dem Vorschlag zurück
        const z = el('button', { type: 'button', class: 'tf-gym-link', id: id + '-tausch-zurueck' }, 'Zurück zu ' + T.von);
        z.addEventListener('click', () => { delete X.t[T.orig]; tauschFertig(T.orig); });
        kopfT.append(' ', z);
      }
      // Version 52: die Auswahl sperrt nichts. Was schon in der Liste steht, trägt einen Haken – wählst du es, fällt diese Stelle weg (du hast die Übung ja schon)
      const andere = () => { const V = vorschau(); return V ? V.liste.filter((f) => f.orig !== T.orig).map((f) => f.id) : []; };
      const wb = tfGym.waehler({ id: id + '-tausch', muskeln: T.muskeln, fokusName: 'Gleiche Muskeln', zustand: tauschZ, ico: 'i-tausch', drin: andere, drinText: 'schon im Workout', drinZeile: 'Steht schon in diesem Workout', drinHinten: true, fest: () => { const V = vorschau(), f = V ? V.liste.find((y) => y.orig === T.orig) : null; return f ? [f.id] : []; },
        wahl: (u, schon) => {
          if (schon) {
            const V = vorschau(), n = V ? V.liste.length : 0;
            if (n <= 1 || (X.w.length >= AENDER_MAX && !X.w.includes(T.orig))) { A().toast('„' + u.name + '“ steht schon in diesem Workout.'); return; }
            delete X.t[T.orig]; if (!X.w.includes(T.orig)) X.w = X.w.concat([T.orig]);
            A().toast('„' + u.name + '“ steht schon in diesem Workout – „' + T.name + '“ ist herausgenommen.', 5000);
            wahlArt = null; waehlerNeu(); aktual(); return;
          }
          if (Object.keys(X.t).length >= AENDER_MAX && !X.t[T.orig]) { A().toast('Höchstens ' + AENDER_MAX + ' Übungen tauschen'); return; }
          X.t[T.orig] = u.id; tauschFertig(T.orig);
        } });
      plusW.replaceChildren(kopfT, wb.box);
    }
    plusK.addEventListener('click', () => {
      wahlArt = wahlArt === 'plus' ? null : 'plus'; waehlerNeu(); aktual();
      if (wahlArt === 'plus' && window.matchMedia && matchMedia('(hover: hover)').matches) { const q = $('#' + id + '-plus-suche'); if (q) q.focus({ preventScroll: true }); } // am Handy bliebe sonst die halbe Liste hinter der Tastatur
    });
    if (gymDa) uebBox.append(uebKopf, uebL, uebWeg, el('div', { class: 'tf-form-actions tf-va-xa' }, plusK), plusW);
    // Woche, Hinweise
    const wocheP = el('p', { class: 'tf-va-woche', id: id + '-woche' }), hinw = el('div', { class: 'tf-va-hin', id: id + '-hinweise', 'aria-live': 'polite' });
    function beinNah() { // der neue Schwerpunkt trifft die Beine – und danach steht ein harter oder langer Lauf
      const F = kraft ? FOKUS_KRAFT.find((y) => y[0] === X.f) : null; if (!F || !BEIN_TYP.has(F[1]) || BEIN_TYP.has(s.typ) || zielK === 'stabil') return null;
      for (const n of F[1] === 'kraft_unten' ? [1, 2] : [1]) {
        const dt = plus(datum, n), j = wocheIndex(PL, dt), L = j == null ? [] : wocheVon(PL, j).ES[wt(dt)];
        const lauf = L.find((t) => t.sport === 'laufen' && (t.hart >= 2 || t.lang || t.typ === 'test' || QUAL.includes(t.typ)));
        if (lauf) return 'Am ' + WT_LANG[wt(dt)] + ' steht ' + String(beschreiben(lauf, PL, PL.W[j]).titel).replace(/[.!]$/, '') + '. Schwere Beinsätze stören die Laufökonomie bis etwa 48 Stunden – im Plan bekommt der Lauf dann einen Hinweis.';
      }
      return null;
    }
    let yJetzt = s;
    function aktual() {
      const y = mitWunsch(s, wunschAus(), w, PL), tE = lastVon(y, w, PL).tss;
      yJetzt = y;
      // Länge
      const dM = X.m - basisMin(X.st);
      wert.textContent = o.kompakt && !G0.stufen ? (dM ? (dM > 0 ? '+' : '−') + Math.abs(dM) + ' min' : 'wie geplant') : dauer(X.m); // unter dem Regler: was zum Hauptteil dazukommt – die Gesamtdauer steht oben
      if (weniger) { const G = grenzen(X.st); weniger.disabled = X.m <= G.lo; mehr.disabled = X.m >= G.hi; spanne.textContent = spanneText(G); }
      $$('button', schnell).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m != null ? +b.dataset.m === X.m : +b.dataset.d === X.m - basisMin(X.st))));
      $$('button', fokusC).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === X.f)));
      // Übungen
      if (gymDa) {
        const V = vorschau(), n = V ? V.liste.length : 0;
        plusK.replaceChildren(svgIco(wahlArt === 'plus' ? 'i-minus' : 'i-plus'), wahlArt === 'plus' ? ' Auswahl schließen' : ' Übung hinzufügen'); plusK.setAttribute('aria-expanded', String(wahlArt === 'plus'));
        uebKopf.lastChild.textContent = V ? n + (n === 1 ? ' Übung' : ' Übungen') + ' · etwa ' + dauer(y.min) : '';
        uebL.replaceChildren(...(V ? V.liste : []).map((f) => {
          const li = el('li', { 'data-u': f.id, 'data-orig': f.orig, class: f.plus ? 'plus' : f.getauscht ? 'neu' : null },
            el('span', { class: 'tf-va-ut' }, el('b', { text: f.name }), el('small', null, f.plus ? el('i', { text: 'dazu' }) : f.getauscht ? el('i', { text: 'statt ' + f.von }) : null, (f.plus || f.getauscht ? ' · ' : '') + f.text)));
          if (!f.plus) { // aus dem Vorschlag: tauschen
            const auf = !!wahlArt && wahlArt !== 'plus' && wahlArt.orig === f.orig;
            const t = el('button', { type: 'button', class: 'tf-va-ub', 'data-tausch': f.orig, 'aria-label': f.name + ' tauschen', 'aria-expanded': String(auf), title: 'Tauschen' }, svgIco('i-tausch'));
            t.addEventListener('click', () => { wahlArt = auf ? null : { orig: f.orig, name: f.name, muskeln: f.muskeln, getauscht: f.getauscht, von: f.von }; tauschZ.q = ''; tauschZ.f = null; waehlerNeu(); aktual(); if (!auf) zeigen(plusW); });
            li.append(t);
          }
          const x = el('button', { type: 'button', class: 'tf-va-ub', 'data-weg': f.plus ? f.id : f.orig, 'aria-label': f.name + ' herausnehmen', title: 'Herausnehmen', disabled: n <= 1 }, svgIco('i-x'));
          x.addEventListener('click', () => {
            if (f.plus) X.x = X.x.filter((z) => z !== f.id);
            else { if (X.w.length >= AENDER_MAX) { A().toast('Höchstens ' + AENDER_MAX + ' Übungen herausnehmen'); return; } X.w = X.w.concat([f.orig]); if (wahlArt && wahlArt !== 'plus' && wahlArt.orig === f.orig) wahlArt = null; }
            waehlerNeu(); aktual();
          });
          li.append(x);
          return li;
        }));
        const WL = V ? V.weg : [];
        uebWeg.hidden = !WL.length;
        uebWeg.replaceChildren(el('span', { text: 'Herausgenommen: ' }), ...WL.flatMap((f, k) => {
          const b = el('button', { type: 'button', class: 'tf-gym-link', 'data-zurueck': f.id, 'aria-label': f.name + ' zurückholen' }, f.name);
          b.addEventListener('click', () => { X.w = X.w.filter((z) => z !== f.id); waehlerNeu(); aktual(); });
          return k ? [', ', b] : [b];
        }), el('span', { text: ' – antippen holt sie zurück' }));
        if (fokusNach) { const b = uebL.querySelector('[data-tausch="' + fokusNach + '"]'); fokusNach = null; if (b) b.focus({ preventScroll: true }); } // nach dem Tausch steht der Fokus wieder auf der Zeile
      }
      // Woche
      const m0 = wMin + basis.min, m1 = wMin + y.min, t0 = wTss + basis.tss, t1 = wTss + tE;
      wocheP.replaceChildren(el('b', { text: 'Deine Woche: ' }), m1 !== m0 || t1 !== t0 ? dauer(m1) + ' statt ' + dauer(m0) + ' · etwa ' + t1 + ' statt ' + t0 + ' Belastungspunkte' : dauer(m0) + ' · etwa ' + t0 + ' Belastungspunkte – unverändert');
      // Hinweise – nur, was zutrifft
      const H = [], quellen = [];
      if (G0.fest && X.m !== basisMin(X.st)) H.push(['blue', X.m > basisMin(X.st) ? 'Die ' + (s.typ === 'lang_renn' ? 'Rennblöcke' : 'Intervalle') + ' bleiben, wie sie sind – die zusätzlichen Minuten sind locker.' : 'Der Hauptteil bleibt – kürzer werden nur Ein- und Ausklang.']);
      const sp = s.sport === 'laufen' && y.min > s.min ? laufSprung(datum, y.min) : null;
      if (sp) { H.push(['orange', sp.text]); quellen.push(sp.quelle); }
      if (y.wunsch && y.wunsch.reicht) H.push(['blue', 'Für „' + fokusName('kraft', X.f) + '“ reichen etwa ' + dauer(y.wunsch.reicht) + ' – mehr Sätze pro Muskel bringen in einer Einheit kaum etwas. Für eine längere Einheit nimm Übungen dazu oder einen breiteren Schwerpunkt.']);
      const bn = beinNah(); if (bn) H.push(['yellow', bn]);
      if (y.min > s.min) { // länger: ab hier gehört Verpflegung dazu
        if (s.sport === 'laufen' && khLauf(y.min) && khLauf(y.min) !== khLauf(s.min)) { H.push(['blue', khLauf(y.min)]); quellen.push('Jeukendrup, Sports Med 2014'); }
        if (s.sport === 'rad' && y.min >= 90 && s.min < 90) { H.push(['blue', 'Ab 90 Minuten auf dem Rad: ' + khRad(PL) + ' g Kohlenhydrate pro Stunde mitnehmen – früh anfangen, nicht erst bei Hunger.']); quellen.push('Jeukendrup, Sports Med 2014'); }
      }
      if (tE > tss0 && (['taper', 'rennwoche'].includes(w.phase) || s.rennNah)) { H.push(['orange', 'Kurz vor dem Rennen zählt Frische: Im Tapering sinkt der Umfang, die Intensität bleibt – so kommt die Form am besten an den Start. Mehr Umfang arbeitet jetzt dagegen.']); quellen.push('Bosquet et al., Med Sci Sports Exerc 2007'); }
      else if (tE > tss0 && w.leicht) H.push(['yellow', 'Diese Woche ist eine Entlastungswoche: Weniger Umfang ist hier Absicht – so kommt die Anpassung der letzten Wochen an.']);
      if (ist && E && tE > tss0 && (E.arzt || E.sanft || E.v !== 'plan')) H.push(['yellow', 'Dreiklang empfiehlt heute weniger (' + (E.kurz || VAR_NAME[E.v]) + '). Mehr Belastung kommt an einem frischen Tag besser an – die Entscheidung liegt bei dir.']);
      hinw.replaceChildren(...H.map(([c, t]) => el('p', { class: 'tf-pl-tf tf-va-h' }, dot(c), el('span', { text: t }))).concat(quellen.length ? [el('p', { class: 'tf-w-quelle tf-va-q' }, svgIco('i-book'), el('span', { text: [...new Set(quellen)].join(' · ') }))] : []));
      if (o.geaendert) o.geaendert(y, tE, tss0);
    }
    aktual();
    // Version 62: der Regler in „Anpassen“ stellt Länge und Hauptteil von außen – und ordnet die Bausteine selbst an
    const setM = (m) => { if (G0.stufen) X.m = m; else { const G = grenzen(X.st); X.m = zwischen(Math.round(m), G.lo, G.hi); } aktual(); };
    const setSt = (k) => { const d = X.m - basisMin(X.st); X.st = G0.fest ? k : 0; const G = grenzen(X.st); X.m = zwischen(basisMin(X.st) + d, G.lo, G.hi); aktual(); };
    const setA = (an) => { X.a = an ? 1 : 0; aktual(); };
    return { teile: FL ? [fokusBox, laenge, uebBox, wocheP, hinw] : [laenge, fokusBox, uebBox, wocheP, hinw], aus: wunschAus, einheit: () => yJetzt, neu: aktual, G0, setM, setSt, setA, bau: { laenge, fokusBox, uebBox, wocheP, hinw } }; // Kraft, Pilates & Yoga: erst was, dann wie lange
  }
  /* ---------- Version 62: der Regler ----------
     „Anpassen“ ist ein Regler statt einer Liste: ganz links fällt die Einheit aus, dann kommen Regeneration und „Leichter“,
     danach in kleinen Schritten der Weg zum Plan – und rechts davon darüber hinaus. Bei Ausdauer, Kraft und Pilates & Yoga
     sind die Schritte Minuten (Ausdauer: bis zur doppelten Dauer, höchstens etwa 30 Haltepunkte), bei Intervallen die
     Stufen des Hauptteils, wie ihn der Plan von Woche zu Woche steigert (3 × 8 min → 3 × 10 min → 2 × 15 min); die
     Gesamtdauer steht dort darunter. Benannte Haltepunkte und der Plan sind breiter als ein Minutenschritt – so trifft
     man sie auch mit dem Daumen. Jede Stellung zeigt Dauer, Belastung, erwartete Wirkung mit Belegstärke, was sie für die
     Woche bedeutet und – wächst die Woche dadurch deutlich – wie der Plan ausgleicht.
     Gespeichert wird wie bisher: Auslassen als „Frei“ (Version 17), Regeneration und Leichter als plan.variante
     (Version 28), alles andere als plan.wunsch (Version 49; neu: st und a). */
  function stufenVon(s, PL, w) { // die Stufen des Hauptteils um den Plan herum: [{ st, haupt, min }] – leer, wenn es keine gibt
    if (!festerHauptteil(s)) return [];
    const t0 = hauptText(beschreiben(s, PL, w)); if (!t0) return [];
    const out = [{ st: 0, haupt: t0, min: s.min }];
    [-1, 1].forEach((r) => {
      let vor = t0;
      for (let k = r; Math.abs(k) <= 6; k += r) { const y = mitWunsch(s, { st: k }, w, PL), t = y.wunsch && y.wunsch.haupt ? y.wunsch.haupt[0] : null; if (!t || t === vor) break; vor = t; out.push({ st: k, haupt: t, min: y.min }); }
    });
    return out.sort((x, y) => x.st - y.st);
  }
  function dauerStufen(s, G, dazu) { // Minuten von der kürzesten bis zur längsten Fassung – der Plan ist immer ein Haltepunkt
    if (G.stufen) return G.stufen.slice();
    const sp = G.hi - G.lo, schritt = sp / 5 <= 30 ? 5 : sp / 10 <= 30 ? 10 : 15, M = new Set([s.min, G.lo, G.hi].concat((dazu || []).filter((m) => m >= G.lo && m <= G.hi)));
    for (let m = s.min - schritt; m >= G.lo; m -= schritt) M.add(m);
    for (let m = s.min + schritt; m <= G.hi; m += schritt) M.add(m);
    return [...M].sort((x, y) => x - y);
  }
  const REGLER_NAME = { pause: 'Auslassen', regen: 'Regeneration', leichter: 'Leichter', plan: 'Wie geplant' };
  function reglerBlatt(sIn, datum, neuZeichnen, PL, i) {
    const w = PL.W[i], sA = ohneAusgl(sIn), s = ohneWunsch(sA), W0 = sA.wunsch || null, D0 = beschreiben(s, PL, w), ist = datum === localDate(), tagName = WT_LANG[wt(datum)], jetzt = varianteVon(datum, s);
    // Für kommende Tage gibt es noch keine Empfehlung – Tune und Check-in kommen erst am Tag selbst
    const E = ist ? empfehlung(s, datum) : { v: 'plan', spaeter: true, grund: 'Für ' + tagName + ' gibt es noch keine Empfehlung – sie kommt am Tag selbst aus Tune und Check-in.' };
    const haupt = (D0.bau || []).find((b) => /×|am Stück|Renntempo/.test(b) && !/einschwimmen|einlaufen|einfahren|aufwärmen/i.test(b)), planText = haupt ? haupt.replace(/\.$/, '') : 'So steht die Einheit im Plan';
    const kraft = s.sport === 'kraft', mobil = s.sport === 'mobil', ausdauer = AUSDAUER.includes(s.sport), hartU = s.hart >= 1 || s.lang || QUAL.includes(s.typ) || s.typ === 'test';
    const tPlan = Math.max(1, varLast(s, null, 'plan', w, PL)), ich = wunschKey(datum, s);
    let bereit = false, yJetzt = s, tJetzt = tPlan, idx = 0, ausgl = ausdauer && (!W0 || !!W0.a);
    const ET = einstellTeil(s, datum, PL, i, { W0, E, ist, kompakt: true, geaendert: (y, tE) => { yJetzt = y; tJetzt = tE; if (bereit) zeigen(); } });
    const G0 = ET ? ET.G0 : null, ST = G0 && G0.fest ? stufenVon(s, PL, w) : [], stufig = ST.length > 1;
    // die Haltepunkte, von links nach rechts
    const VR = varianteBauen(s, D0, PL, w, 'regen'), VL = varianteBauen(s, D0, PL, w, 'leichter');
    // „Leichter“ ist ein eigener Haltepunkt, wenn es mehr ändert als die Dauer – sonst steht es als kürzere Dauer auf dem Regler
    const nurKuerzer = !!VL && !!G0 && !stufig && !kraft && VL.min < s.min && (G0.stufen ? G0.stufen.some((m) => m < s.min) : VL.min >= G0.lo) && JSON.stringify(VL.D.bau) === JSON.stringify(beschreiben(Object.assign({}, s, { min: VL.min }), PL, w).bau);
    const stops = [{ art: 'pause' }];
    if (VR) stops.push({ art: 'regen', V: VR });
    if (VL && !nurKuerzer) stops.push({ art: 'leichter', V: VL });
    if (!ET) stops.push({ art: 'plan' });
    else if (stufig) ST.forEach((x) => stops.push({ art: 'st', st: x.st, haupt: x.haupt, min: x.min }));
    else {
      const tR = VR ? varLast(s, VR, 'regen', w, PL) : -1, halten = [W0 && W0.m, sIn.ausgleich ? sIn.min : null].filter(Boolean);
      dauerStufen(s, G0, halten.concat(nurKuerzer ? [VL.min] : []))
        .filter((m) => m >= s.min || !VR || halten.includes(m) || ((hartU || !ausdauer || m > VR.min) && lastVon(mitWunsch(s, { m }, w, PL), w, PL).tss > tR)) // was nicht mehr bringt als die Regeneration, braucht keinen eigenen Haltepunkt
        .forEach((m) => stops.push({ art: 'dauer', m }));
    }
    const istPlan = (x) => x.art === 'plan' || (x.art === 'st' && x.st === 0) || (x.art === 'dauer' && x.m === s.min);
    const schaetz = (x) => (x.art === 'pause' ? 0 : x.V ? varLast(s, x.V, x.art, w, PL) : x.art === 'plan' || istPlan(x) ? tPlan : lastVon(mitWunsch(s, x.art === 'st' ? { st: x.st } : { m: x.m }, w, PL), w, PL).tss);
    { // links vom Plan: erst Auslassen und Regeneration, dann zählt die Belastung – was weniger kostet, steht weiter links („Leichter“ bei gleicher Dauer also direkt vor dem Plan)
      const k = stops.findIndex(istPlan), von = stops[1] && stops[1].art === 'regen' ? 2 : 1, links = stops.slice(von, k).map((x, n) => ({ x, n, t: schaetz(x) })).sort((a, b) => a.t - b.t || a.n - b.n).map((y) => y.x);
      stops.splice(von, k - von, ...links);
    }
    const iPlan = stops.findIndex(istPlan);
    const nah = (m) => { let b = -1; stops.forEach((x, k) => { if (x.art === 'dauer' && (b < 0 || Math.abs(x.m - m) < Math.abs(stops[b].m - m))) b = k; }); return b; };
    const vonArt = (v) => { // der Haltepunkt zu „Wie geplant“, „Leichter“, „Nur Regeneration“, „Pausieren“ – oder -1
      if (v === 'pause') return 0;
      if (v === 'plan') return iPlan;
      const k = stops.findIndex((x) => x.art === v); if (k >= 0) return k;
      if (v === 'leichter' && nurKuerzer) { const n = nah(VL.min); return n >= 0 && stops[n].m < s.min ? n : -1; }
      return -1;
    };
    if (vonArt(E.v) < 0) E.v = 'plan'; // die Einheit ist schon so leicht wie empfohlen
    const iEmpf = E.spaeter ? -1 : vonArt(E.v);
    // benannte Haltepunkte und der Plan sind breiter – pos: Stellung des Reglers → Haltepunkt
    const breit = Math.max(1, Math.round(stops.length / 12)), pos = [];
    stops.forEach((x, k) => { for (let n = x.art === 'dauer' && k !== iPlan ? 1 : stops.length > 8 ? breit : 1; n > 0; n--) pos.push(k); });
    const mitte = (k) => Math.round((pos.indexOf(k) + pos.lastIndexOf(k)) / 2), ende = Math.max(1, pos.length - 1);
    // wo der Regler beim Öffnen steht: deine Einstellung, sonst deine Wahl, sonst die Empfehlung, sonst der Plan
    const start = (() => {
      if (W0 && ET) { if (stufig) { const k = stops.findIndex((x) => x.art === 'st' && x.st === (W0.st || 0)); return k >= 0 ? k : iPlan; } const k = nah(W0.m || s.min); return k >= 0 ? k : iPlan; }
      if (jetzt === 'regen' || jetzt === 'leichter') { const k = vonArt(jetzt); if (k >= 0) return k; }
      if (sIn.ausgleich && !stufig && ET) { const k = nah(sIn.min); if (k >= 0) return k; }
      return iEmpf >= 0 ? iEmpf : iPlan;
    })();
    // die Woche mit und ohne diese Einstellung – samt Ausgleich
    const basisW = wocheVon(PL, i, true), andere = Object.assign({}, wunschFuer(i, PL) || {}); delete andere[ich];
    const U = vorRest(PL, i), dTag = wt(datum);
    const wocheMitWunsch = (wu) => { const WU = Object.assign({}, andere); if (wu) WU[ich] = wu; return Object.keys(WU).length || U ? wunschAnwenden(basisW, PL, i, WU, U) : basisW; };
    const summe = (W) => W.ES.flat().filter((t) => t.typ !== 'rennen').reduce((a, t) => ({ min: a.min + t.min, tss: a.tss + lastVon(t, w, PL).tss }), { min: 0, tss: 0 });
    const SPL = summe(basisW).tss, ueberPlan = (t) => (SPL ? Math.round(((t - SPL) / SPL) * 100) : 0); // der Plan ohne jede eigene Einstellung
    const W00 = wocheMitWunsch(null), S00 = summe(W00), ich00 = (W00.ES[dTag] || []).find((t) => wunschKey(datum, t) === ich) || s;
    const folge = i + 1 < PL.W.length ? { w: PL.W[i + 1], basis: wocheVon(PL, i + 1, true), WU: wunschFuer(i + 1, PL) || {}, jetzt: wocheVon(PL, i + 1) } : null;
    const gekuerzt = (W, W0x, start2) => { // was der Ausgleich in dieser Woche kürzt und vorher nicht gekürzt war
      const out = [];
      W.ES.forEach((L, d) => L.forEach((t, j) => { const v = (W0x.ES[d] || [])[j]; if (t.ausgleich && !(v && v.ausgleich && v.min === t.min)) out.push({ tag: WT_LANG[d], titel: String(beschreiben(ohneAusgl(t), PL, PL.W[start2]).titel).replace(/[.!]$/, ''), min: t.min, min0: t.ausgleich.min0 }); }));
      return out;
    };
    // Bedienelemente
    const name = el('b', { id: 'regler-name' }), chip = el('span', { class: 'tf-va-emp-c', text: 'Empfohlen', hidden: true }), wert = el('b', { class: 'tf-rg-wert num', id: 'regler-wert' }), wasT = el('span', { id: 'regler-was' }), was = el('p', { class: 'tf-rg-was' }, chip, wasT);
    const inp = el('input', { type: 'range', class: 'tf-rg-in', id: 'regler', min: '0', max: String(ende), step: '1', 'aria-label': ist ? 'So trainierst du heute' : 'So trainierst du am ' + tagName });
    const marken = el('span', { class: 'tf-rg-marken', 'aria-hidden': 'true' }), spur = el('div', { class: 'tf-rg-spur' }, el('i', { class: 'tf-rg-voll', 'aria-hidden': 'true' }), marken, inp);
    stops.forEach((x, k) => { if (stops.length <= 14 || x.art !== 'dauer' || k === iPlan) marken.appendChild(el('i', { class: k === iPlan ? 'plan' : null, style: '--x:' + (mitte(k) / ende).toFixed(4) })); });
    if (iEmpf >= 0 && iEmpf !== iPlan) marken.appendChild(el('i', { class: 'empf', style: '--x:' + (mitte(iEmpf) / ende).toFixed(4) }));
    const xPlan = mitte(iPlan) / ende, letzter = stops[stops.length - 1];
    // unter der Spur: links „Aus“, am Strich des Plans „Plan“, rechts die größte Fassung – was sich überlappen würde, entfällt
    const planLetzter = iPlan === stops.length - 1;
    const skala = el('div', { class: 'tf-rg-skala', 'aria-hidden': 'true' }, el('span', { text: xPlan < 0.14 ? '' : 'Aus' }),
      planLetzter ? null : el('span', { class: 'plan' + (xPlan > 0.92 ? ' rechts' : xPlan < 0.14 ? ' links' : ''), style: '--x:' + xPlan.toFixed(4), text: 'Plan' }),
      el('span', { text: planLetzter ? 'Plan' : xPlan > 0.76 ? '' : letzter.art === 'st' ? 'Härter' : dauer(letzter.m) }));
    const minus = el('button', { type: 'button', class: 'tf-rg-k', id: 'regler-minus', 'aria-label': 'Eine Stufe weniger' }, svgIco('i-minus')), plusK = el('button', { type: 'button', class: 'tf-rg-k', id: 'regler-plus', 'aria-label': 'Eine Stufe mehr' }, svgIco('i-plus'));
    const lastI = el('i'), lastT = el('small', { id: 'regler-last' }), wirkP = el('p', { class: 'tf-rg-wirk', id: 'regler-wirkung' });
    const wocheP = el('p', { class: 'tf-va-woche', id: 'regler-woche' }), ausglP = el('p', { class: 'tf-rg-ausgl', id: 'regler-ausgleich', hidden: true }), folgeP = el('div', { class: 'tf-va-hin', id: 'regler-folge' }), quelleP = el('p', { class: 'tf-w-quelle tf-va-q', id: 'regler-quellen' });
    const feld = el('div', { class: 'tf-rg', id: 'regler-feld' },
      el('div', { class: 'tf-rg-kopf' }, el('span', { class: 'tf-rg-name' }, name), el('span', { class: 'tf-rg-st' }, minus, wert, plusK)), was,
      el('div', { class: 'tf-rg-mitte' }, spur, skala),
      el('span', { class: 'tf-va-last' }, el('span', { class: 'tf-va-bar', 'aria-hidden': 'true' }, lastI), lastT), wirkP);
    const mehr = el('div', { class: 'tf-va-eigen tf-rg-mehr', id: 'regler-mehr', hidden: true }); // Gesamtdauer (Intervalle) · Schwerpunkt und Übungen (Kraft, Pilates & Yoga)
    if (ET) { if (stufig) mehr.append(ET.bau.laenge); else if (kraft || mobil) mehr.append(ET.bau.fokusBox, ET.bau.uebBox); }
    const skalaLast = Math.max(tPlan, ...stops.map(schaetz));
    const morgenHart = (() => { // der Tag danach: steht dort etwas Hartes?
      const dt = plus(datum, 1), j = wocheIndex(PL, dt), L = j == null ? [] : wocheVon(PL, j).ES[wt(dt)] || [], h = L.find((t) => !t.eigen && (t.hart >= 2 || t.lang || QUAL.includes(t.typ) || t.typ === 'test'));
      return h ? { tag: WT_LANG[wt(dt)], titel: String(beschreiben(h, PL, PL.W[j]).titel).replace(/[.!]$/, '') } : null;
    })();
    let ausglDa = [];
    function zeigen() {
      const x = stops[idx], et = x.art === 'dauer' || x.art === 'st';
      let n, mn, tss, text, wv;
      if (x.art === 'pause') { n = REGLER_NAME.pause; mn = 0; tss = 0; text = 'Die Einheit entfällt. Nichts wird verschoben oder nachgeholt.'; wv = 'pause'; }
      else if (x.V) { n = REGLER_NAME[x.art]; mn = x.V.min; tss = varLast(s, x.V, x.art, w, PL); text = x.V.aend.join(' · '); wv = x.art; }
      else if (x.art === 'plan') { n = REGLER_NAME.plan; mn = s.min; tss = tPlan; text = planText; wv = 'plan'; }
      else {
        const y = yJetzt, W = y.wunsch; mn = y.min; tss = tJetzt;
        n = W ? wunschBadge(y) : REGLER_NAME.plan;
        const nurDauer = W && !W.haupt && !W.f && !(W.x && W.x.length) && !(W.tt && W.tt.length) && !(W.w && W.w.length) && !W.reicht;
        text = !W ? planText : !nurDauer ? wunschText(y).join(' · ') : 'statt ' + dauer(W.min0) + (G0.fest ? (mn > W.min0 ? ' · die zusätzlichen Minuten sind locker' : ' · kürzer werden nur Ein- und Ausklang') : '');
        wv = !W ? 'plan' : W.st > 0 ? 'haerter' : W.st < 0 ? 'leichter' : mn > W.min0 ? 'laenger' : mn < W.min0 ? 'kuerzer' : 'plan';
      }
      name.textContent = n; chip.hidden = idx !== iEmpf; wert.textContent = x.art === 'pause' ? 'frei' : dauer(mn); wasT.textContent = text;
      inp.setAttribute('aria-valuetext', n + (x.art === 'pause' ? '' : ', ' + dauer(mn)));
      minus.disabled = idx <= 0; plusK.disabled = idx >= stops.length - 1;
      spur.style.setProperty('--p', (+inp.value / ende).toFixed(4));
      lastI.style.width = Math.round(Math.min(1, tss / Math.max(skalaLast, tss, 1)) * 100) + '%';
      lastT.textContent = tss ? '≈ ' + tss + ' Belastungspunkte' + (tss !== tPlan ? ' statt ' + tPlan : '') : 'keine Belastung';
      // Wirkung – mit Belegstärke; dazu, wenn Dreiklang heute zu weniger rät
      const Wk = wirkung(wv, s), mehrLast = tss > tPlan;
      const ab = x.art !== 'pause' && idx !== iEmpf && !E.spaeter && (E.arzt || (E.sanft && (hartU ? x.art !== 'regen' : mehrLast)) || (E.v !== 'plan' && mehrLast));
      wirkP.replaceChildren(...[Wk.t, Wk.b ? el('span', { class: 'tf-va-beleg ' + Wk.b }, ' · ' + BELEG[Wk.b]) : null, ab ? el('span', { class: 'tf-va-ab' }, ' · heute nicht empfohlen') : null].filter(Boolean));
      // Bausteine unter dem Regler
      mehr.hidden = !et || !mehr.childElementCount;
      if (ET) ET.bau.hinw.hidden = !et;
      // Woche und Ausgleich
      const wu = et && ET ? ET.aus() : null, W1 = et ? wocheMitWunsch(wu) : W00, S1 = et ? summe(W1) : { min: S00.min - ich00.min + mn, tss: S00.tss - lastVon(ich00, w, PL).tss + tss };
      wocheP.replaceChildren(el('b', { text: 'Deine Woche: ' }), dauer(S1.min) + (S1.min !== S00.min ? ' statt ' + dauer(S00.min) : '') + ' · etwa ' + S1.tss + (S1.tss !== S00.tss ? ' statt ' + S00.tss : '') + ' Belastungspunkte' + (S1.min === S00.min && S1.tss === S00.tss ? ' – unverändert' : ''));
      let zeile = null; ausglDa = [];
      if (et && ausdauer && wu && tss > tPlan) {
        const mitA = Object.assign({}, wu, { a: 1 }), WA = wocheMitWunsch(mitA), K = gekuerzt(WA, W00, i);
        if (folge && WA.ausglRest) K.push(...gekuerzt(wunschAnwenden(folge.basis, PL, i + 1, folge.WU, WA.ausglRest), folge.jetzt, i + 1).map((k) => Object.assign(k, { tag: k.tag + ' nächste Woche' })));
        const ohneA = summe(wocheMitWunsch(Object.assign({}, wu, { a: 0 }))).tss, anteil = ueberPlan(ohneA);
        if (K.length) {
          ausglDa = K;
          const b = el('button', { type: 'button', class: 'tf-gym-link', id: 'regler-ausgleich-knopf', 'aria-pressed': String(ausgl) }, ausgl ? 'Nicht ausgleichen' : 'Ausgleichen');
          b.addEventListener('click', () => { ausgl = !ausgl; ET.setA(ausgl); });
          zeile = [el('b', { text: ausgl ? 'Der Plan gleicht aus: ' : 'Ohne Ausgleich: ' }), ausgl ? K.map((k) => k.tag + ': ' + k.titel + ' ' + dauer(k.min) + ' statt ' + dauer(k.min0)).join(' · ') + '. ' : 'Die Woche liegt etwa ' + anteil + ' % über dem Plan. ', b];
        } else if (ohneA - SPL > Math.max(AUSGL_MIN, SPL * AUSGL_TOL) + AUSGL_AB && ausgl) zeile = [el('b', { text: 'Kein Ausgleich möglich: ' }), 'Die Woche liegt etwa ' + anteil + ' % über dem Plan, und es folgt keine lockere Einheit mehr, die sich kürzen ließe.'];
      }
      ausglP.hidden = !zeile; ausglP.replaceChildren(...(zeile || []));
      // der Tag danach
      const H = [];
      if (morgenHart && tss >= tPlan * 1.25 && tss - tPlan >= 15) H.push('Am ' + morgenHart.tag + ' steht ' + morgenHart.titel + '. Nach einem deutlich größeren Tag startest du dort müder – harte und lange Einheiten kommen an frischen Tagen am besten an.');
      folgeP.replaceChildren(...H.map((t) => el('p', { class: 'tf-pl-tf tf-va-h' }, dot('yellow'), el('span', { text: t }))));
      const qs = [...new Set([Wk.q, E.q, zeile ? AUSGL_QUELLE : null, H.length ? 'Düking et al., J Sci Med Sport 2021' : null].filter(Boolean))];
      quelleP.hidden = !qs.length; quelleP.replaceChildren(svgIco('i-book'), el('span', { text: qs.join(' · ') }));
    }
    const setze = (k, vomRegler) => {
      idx = zwischen(k, 0, stops.length - 1); const x = stops[idx];
      if (!vomRegler) inp.value = String(mitte(idx));
      if (x.art === 'dauer') ET.setM(x.m); else if (x.art === 'st') ET.setSt(x.st); else zeigen();
    };
    inp.addEventListener('input', () => { const k = pos[+inp.value]; if (k !== idx) setze(k, true); else spur.style.setProperty('--p', (+inp.value / ende).toFixed(4)); });
    inp.addEventListener('change', () => { inp.value = String(mitte(idx)); spur.style.setProperty('--p', (+inp.value / ende).toFixed(4)); }); // losgelassen: der Knopf rastet in der Mitte seines Haltepunkts ein
    inp.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -3, PageUp: 3 }[e.key];
      if (d) { e.preventDefault(); setze(idx + d); } else if (e.key === 'Home') { e.preventDefault(); setze(0); } else if (e.key === 'End') { e.preventDefault(); setze(stops.length - 1); }
    });
    minus.addEventListener('click', () => setze(idx - 1)); plusK.addEventListener('click', () => setze(idx + 1));

    const box = el('div', { class: 'tf-rm tf-va' });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: ist ? 'Heute anpassen' : tagName + ' anpassen' }),
      el('p', { class: 'tf-rm-sub', text: tagName + ', ' + dm(datum) + ' · ' + String(D0.titel).replace(/[.!]$/, '') + ' · ' + dauer(s.min) }),
      E.spaeter ? el('p', { class: 'tf-va-emp unsicher' }, dot('gray'), el('span', { text: E.grund }))
        : el('p', { class: 'tf-va-emp' + (E.unsicher ? ' unsicher' : '') }, dot(E.unsicher ? 'gray' : E.v === 'plan' ? 'green' : E.v === 'leichter' ? 'yellow' : 'red'), el('span', null, el('b', { text: 'Empfehlung: ' + VAR_NAME[E.v] + (E.unsicher ? ' (unsicher). ' : '. ') }), E.grund)));
    if (E.check && T.checkinFuer) { // Version 29: fehlende Daten – erst kurz einchecken
      const c = el('button', { type: 'button', class: 'tf-btn tf-va-check', id: 'anpassen-checkin' }, svgIco('i-smile'), ' Check-in machen (20 Sekunden)');
      c.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); T.checkinFuer(datum); });
      box.appendChild(c);
    }
    if (sIn.ausgleich) box.appendChild(el('p', { class: 'tf-va-emp unsicher' }, dot('blue'), el('span', { text: 'Im Plan steht diese Einheit gerade mit ' + dauer(sIn.min) + ' statt ' + dauer(s.min) + ' – als Ausgleich für eine größere Einheit. „Wie geplant“ nimmt den Ausgleich zurück.' })));
    box.append(feld, mehr, wocheP, ausglP);
    if (ET) box.append(ET.bau.hinw);
    box.append(folgeP);
    if (E.schonen) box.appendChild(el('p', { class: 'tf-note', text: 'Rad oder Schwimmen schont die Stelle – dafür unten „Andere Sportart“.' }));
    if (E.arzt) box.appendChild(el('p', { class: 'tf-note tf-va-arzt', text: 'Bei Fieber, Atemnot, Brustschmerz oder Schmerzen, die bleiben oder stärker werden: ärztlich abklären. Dreiklang stellt keine Diagnose.' }));
    box.append(el('p', { class: 'tf-note', text: 'Gilt für diese Einheit. „Gut belegt“, „teils belegt“ und „kaum belegt“ sagen, wie sicher die Wirkung aus Studien bekannt ist.' }), quelleP);

    const wann = ist ? 'Heute' : tagName, vorher = jetzt, wAlt = wunschVon(datum, s), vorherW = wAlt ? JSON.parse(JSON.stringify(wAlt)) : null, vorherO = (P.ohneAusgleich || []).slice();
    const zurueck = () => { varianteSetzen(datum, s, vorher); if (vorherW || wunschVon(datum, s)) wunschSetzen(datum, s, vorherW); if (JSON.stringify(P.ohneAusgleich || []) !== JSON.stringify(vorherO)) { if (vorherO.length) P.ohneAusgleich = vorherO; else delete P.ohneAusgleich; speichern(true); } neuZeichnen(); };
    // was gerade gilt – „Übernehmen“ ohne Änderung speichert nichts (und macht aus einem Ausgleich keine eigene Einstellung)
    const stand = () => { const x = stops[idx]; if (x.art === 'dauer' || x.art === 'st') { const wu = ET.aus(); return wu ? 'w' + JSON.stringify(wu) : 'plan'; } return x.art; };
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'anpassen-ok' }, 'Übernehmen');
    ok.addEventListener('click', () => {
      if (window.tfWissen) tfWissen.schliessen();
      const x = stops[idx];
      if (stand() === gilt) return; // nichts geändert
      if (x.art === 'pause') { pausieren(datum, s, neuZeichnen); return; }
      if (x.art === 'regen' || x.art === 'leichter') {
        if (vorherW) wunschSetzen(datum, s, null);
        varianteSetzen(datum, s, x.art); neuZeichnen();
        A().toast(wann + ': ' + VAR_NAME[x.art], 4000, { text: 'Rückgängig', fn: zurueck });
        return;
      }
      const wu = ET ? ET.aus() : null;
      if (wu) { // deine Einstellung gilt – sie ersetzt „Leichter“ und „Nur Regeneration“
        wunschSetzen(datum, s, wu); neuZeichnen();
        const y = mitWunsch(s, wu, w, PL), n = ausgl && wu.a ? ausglDa.length : 0;
        A().toast(wann + ': ' + (y.wunsch ? wunschText(y).join(' · ') : 'eingestellt') + (n ? ' – der Plan gleicht aus' : ''), 5000, { text: 'Rückgängig', fn: zurueck });
        return;
      }
      const auto = autoReg(s, D0, datum, PL, w); // wie geplant
      if (vorherW) wunschSetzen(datum, s, null);
      varianteSetzen(datum, s, auto ? 'plan' : null);
      if (sIn.ausgleich) ausgleichWeg(datum, s, false);
      neuZeichnen();
      A().toast(wann + ': ' + VAR_NAME.plan, 4000, { text: 'Rückgängig', fn: zurueck });
    });
    const abK = el('button', { type: 'button', class: 'tf-btn tf-btn-plain', id: 'anpassen-ab' }, 'Abbrechen');
    abK.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); });
    const andereK = el('button', { type: 'button', class: 'tf-btn', id: 'anpassen-sport' }, svgIco('i-shuffle'), ' Andere Sportart');
    andereK.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); setTimeout(() => ersatzBlatt(PL, i, datum, s), 0); });
    box.appendChild(el('div', { class: 'tf-form-actions' }, ok, andereK, abK));
    bereit = true;
    if (ET) ET.setA(ausgl); // Ausdauer: der Plan darf ausgleichen – abschaltbar, sobald es etwas auszugleichen gibt
    setze(start);
    const gilt = (W0 && ET) || (sIn.ausgleich && !jetzt) ? stand() : jetzt === 'regen' || jetzt === 'leichter' ? jetzt : jetzt === 'plan' || !autoReg(s, D0, datum, PL, w) ? 'plan' : 'auto'; // auto: heute an den Tune angepasst – „Wie geplant“ ist dann eine Wahl
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
  }
  function anpassBlatt(sIn, datum, neuZeichnen, o) { // o.eigen (Version 49): bei einer Kraft-Einheit „Workout anpassen“
    laden(); if (!P) return;
    if (ablaufGilt(sIn)) { if (sIn.eigen) ablaufBearbeiten(sIn, datum); else ablaufAnpassBlatt(sIn, datum, neuZeichnen); return; } // Version 70
    if (!kannWunsch(sIn)) return;
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return;
    const nur = !!sIn.eigen; // Version 50: eine eigene Gym-Einheit – hier gibt es nur das Workout einzustellen
    if (!nur && !(sIn.sport === 'kraft' && o && o.eigen)) { reglerBlatt(sIn, datum, neuZeichnen, PL, i); return; } // Version 62: alles andere stellt der Regler
    /* Version 50: „Workout anpassen“ ist ein schlankes Blatt – Schwerpunkt, Länge, Übungen, sonst nichts. So öffnet es sich
       für jede Gym-Einheit (geplant, ersetzt, eigen). Auslassen, Regeneration, „Leichter“ und länger stellt der Regler. */
    const w = PL.W[i], s = ohneWunsch(sIn), W0 = sIn.wunsch || null, D0 = beschreiben(s, PL, w), ist = datum === localDate(), tagName = WT_LANG[wt(datum)], jetzt = nur ? null : varianteVon(datum, s);
    const E = nur ? { v: 'plan', nur: true } : ist ? empfehlung(s, datum) : { v: 'plan', spaeter: true };
    let bereit = false, autoSichern = null; // Version 52: „Workout anpassen“ speichert jede Änderung sofort
    const ET = einstellTeil(s, datum, PL, i, { W0, ab: { min: sIn.min, tss: lastVon(sIn, w, PL).tss }, E: nur ? null : E, ist, wort: nur ? 'Eingetragen' : null, wie: nur ? 'eingetragen' : null, geaendert: () => { if (bereit && autoSichern) autoSichern(); } });
    if (!ET) return;
    const panel = el('div', { class: 'tf-va-eigen tf-va-nur', id: 'anpassen-eigen' });
    panel.append(...ET.teile); ET.neu();
    const box = el('div', { class: 'tf-rm tf-va' });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: 'Workout anpassen' }),
      el('p', { class: 'tf-rm-sub', text: tagName + ', ' + dm(datum) + ' · ' + String(D0.titel).replace(/[.!]$/, '') + ' · ' + dauer(s.min) }));
    if (nur) box.append(el('p', { class: 'tf-va-emp unsicher' }, dot('blue'), el('span', { text: 'Deine eigene Einheit: Schwerpunkt, Länge und Übungen bestimmst du.' })));
    else if (ist && (E.v !== 'plan' || E.arzt)) { // heute rät Dreiklang zu weniger – das steht auch hier, mit dem Weg dorthin
      box.append(el('p', { class: 'tf-va-emp' + (E.unsicher ? ' unsicher' : '') }, dot(E.unsicher ? 'gray' : E.v === 'leichter' ? 'yellow' : 'red'), el('span', null, el('b', { text: 'Empfehlung heute: ' + VAR_NAME[E.v] + (E.unsicher ? ' (unsicher). ' : '. ') }), E.grund + ' Dafür unten „Umfang anpassen“.')));
      if (E.arzt) box.append(el('p', { class: 'tf-note tf-va-arzt', text: 'Bei Fieber, Atemnot, Brustschmerz oder Schmerzen, die bleiben oder stärker werden: ärztlich abklären. Dreiklang stellt keine Diagnose.' }));
    }
    box.append(panel);
    /* Version 52: Hier gilt jede Änderung sofort – Schwerpunkt, Länge, getauscht, herausgenommen, dazugenommen. Wer das
       Blatt schließt, verliert nichts. „Abbrechen“ stellt den Stand vom Öffnen wieder her. */
    const wann = ist ? 'Heute' : tagName, vorher = jetzt, wAlt = wunschVon(datum, s), vorherW = wAlt ? JSON.parse(JSON.stringify(wAlt)) : null;
    const zurueck = () => { if (!nur) varianteSetzen(datum, s, vorher); if (vorherW || wunschVon(datum, s)) wunschSetzen(datum, s, vorherW); neuZeichnen(); };
    const standP = el('p', { class: 'tf-va-stand', id: 'anpassen-stand', role: 'status', text: 'Jede Änderung wird sofort gespeichert' });
    const start = JSON.stringify(ET.aus()); let gesichert = start;
    const standText = (wu) => { const y = wu ? mitWunsch(s, wu, w, PL) : null; return y && y.wunsch ? wunschText(y).join(' · ') : null; };
    autoSichern = () => {
      const wu = ET.aus(), neu = JSON.stringify(wu); if (neu === gesichert) return;
      gesichert = neu; wunschSetzen(datum, s, wu, true); neuZeichnen();
      standP.textContent = 'Gespeichert' + (neu === start ? ' – wieder wie beim Öffnen' : standText(wu) ? ': ' + standText(wu) : ' – wieder wie ' + (nur ? 'eingetragen' : 'im Plan'));
    };
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'anpassen-ok' }, 'Fertig');
    ok.addEventListener('click', () => { // alles ist schon gespeichert – „Fertig“ schließt und sagt, was jetzt gilt
      if (window.tfWissen) tfWissen.schliessen();
      autoSichern();
      if (gesichert !== start) A().toast(wann + ': ' + (standText(ET.aus()) || 'wieder wie ' + (nur ? 'eingetragen' : 'im Plan')), 5000, { text: 'Rückgängig', fn: zurueck });
    });
    const ab = el('button', { type: 'button', class: 'tf-btn tf-btn-plain', id: 'anpassen-ab' }, 'Abbrechen');
    ab.addEventListener('click', () => {
      if (window.tfWissen) tfWissen.schliessen();
      if (gesichert !== start) { zurueck(); A().toast('Änderungen verworfen – wieder wie beim Öffnen'); }
    });
    if (!nur) { // der Weg zum Regler: auslassen, Regeneration, leichter – am Ende des Blatts, wie in der Einheit
      const mehr = el('button', { type: 'button', class: 'tf-btn tf-btn-plain', id: 'anpassen-mehr' }, svgIco('i-sliders'), ' Umfang anpassen');
      mehr.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); setTimeout(() => anpassBlatt(sIn, datum, neuZeichnen), 0); });
      box.appendChild(el('div', { class: 'tf-form-actions' }, mehr));
    }
    box.appendChild(el('div', { class: 'tf-blatt-fuss' }, standP, el('div', { class: 'tf-form-actions' }, ok, ab))); // der Editor ist lang – „Fertig“ bleibt beim Scrollen sichtbar, darüber steht, was gespeichert ist
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
    bereit = true; // ab jetzt ist jede Änderung im Editor deine
  }

  /* ---------- Version 13: Doppeltage und Koppel – zwei Einheiten an einem Tag summieren sich ----------
     Die zweite Einheit beginnt mit leereren Speichern und müden Muskeln. Mit Abstand (Kraft nach Ausdauer am besten
     ≥ 6 h, Robineau et al., J Strength Cond Res 2016), Essen dazwischen (≈ 1 g Kohlenhydrate pro kg in den ersten Stunden,
     Burke et al., J Sports Sci 2011) und der wichtigeren Einheit zuerst bleibt ihr Reiz erhalten. */
  function doppelTag(L, w, PL) {
    const U = L.filter((s) => s.sport !== 'mobil' && s.typ !== 'rennen'); if (U.length < 2) return null;
    const last = U.reduce((x, s) => { const l = lastVon(s, w, PL); return { tss: x.tss + l.tss, bein: x.bein + l.bein, kreis: x.kreis + l.kreis }; }, { tss: 0, bein: 0, kreis: 0 });
    const koppel = U.some((s) => s.typ === 'koppel'), kraft = U.some((s) => s.sport === 'kraft'), aus = U.filter((s) => AUSDAUER.includes(s.sport));
    const hart = U.filter((s) => (s.hart >= 2 && s.sport !== 'schwimmen') || s.lang).length >= 2;
    const text = koppel ? 'Koppeltag: Rad und Lauf direkt nacheinander – zusammen etwa ' + last.tss + ' Belastungspunkte.'
      : kraft && aus.length ? 'Doppeltag: erst die Ausdauer, Kraft danach – am besten mit 6 Stunden Abstand. Zusammen etwa ' + last.tss + ' Punkte.'
        : 'Doppeltag: zwischen den Einheiten 4–6 Stunden Pause, dazwischen essen (etwa 1 g Kohlenhydrate pro kg). Zusammen etwa ' + last.tss + ' Punkte.';
    return { last, text: text + (hart ? ' Zwei harte Einheiten an einem Tag zählen wie ein sehr harter Tag – der Tag danach bleibt locker.' : ''), hart, koppel };
  }

  /* ---------- Version 13: Bein-Badge – harte oder lange Läufe 24–48 h nach Kraft für die Beine ---------- */
  const BEIN_TYP = new Set(['kraft_unten', 'kraft_lauf', 'kraft_ganz', 'kraft_rad', 'kraft_explosiv']);
  function beinBadge(PL, i, d, s) {
    if (s.sport !== 'laufen' || !(s.hart >= 2 || s.lang || s.typ === 'test' || QUAL.includes(s.typ))) return null;
    const w = PL.W[i], datum = plus(w.start, d);
    if (datum < localDate()) return null;
    const M = window.tfAlltagMotor;
    if (M && M.interferenz && window.tfGym && tfGym.log && datum <= plus(localDate(), 1)) { // schon trainiert: echte Sätze aus dem Gym
      const r = M.interferenz({ gym: tfGym.log(), datum, einheiten: [s] }); if (r) return { wann: r.wann === 'heute' ? 'nach Beintraining heute' : r.wann === 'gestern' ? '24 h nach Beintag' : '48 h nach Beintag', echt: true, stufe: r.stufe };
    }
    const vorTag = (n) => { const dt = plus(datum, -n); if (dt < localDate()) return []; const j = wocheIndex(PL, dt); return j == null ? [] : wocheVon(PL, j).ES[wt(dt)]; };
    const kraft = (L) => L.find((x) => x.sport === 'kraft' && BEIN_TYP.has(x.typ) && kraftZiel(PL.W[wocheIndex(PL, datum)] || w, PL) !== 'stabil');
    if (kraft(vorTag(1))) return { wann: '24 h nach Beintag', echt: false, stufe: s.hart >= 2 ? 'warnung' : 'hinweis' };
    const k2 = vorTag(2).find((x) => x.sport === 'kraft' && x.typ === 'kraft_unten');
    if (k2) return { wann: '48 h nach Beintag', echt: false, stufe: 'hinweis' };
    return null;
  }

  /* ---------- Version 10: Tage verschieben ----------
     Zwei Wochentage tauschen ihre Einheiten – nur in dieser Woche oder ab jetzt jede Woche (nicht in der Rennwoche).
     Stehen danach zwei harte Tage direkt nebeneinander, wird eine der harten Einheiten locker: Zwischen harten Tagen
     gehört ein lockerer (Seiler, IJSPP 2010). Was du bewusst verschoben hast, bleibt dabei, wie es ist; lange Einheiten
     und Tests bleiben ebenfalls – zwei lange Tage hintereinander (Sa Rad, So Lauf) sind gewollt. */
  const TAUSCH_MAX = 30;
  const gueltigT = (t) => t && /^\d{4}-\d\d-\d\d$/.test(t.ab || '') && (t.bis == null || /^\d{4}-\d\d-\d\d$/.test(t.bis)) && Number.isInteger(t.von) && Number.isInteger(t.nach) && t.von >= 0 && t.von < 7 && t.nach >= 0 && t.nach < 7 && t.von !== t.nach;
  function tauschFuer(i, PL) {
    const Q = (P && Array.isArray(P.tausch) ? P.tausch : null) || (Array.isArray(PL.P.tausch) ? PL.P.tausch : []), w = PL.W[i];
    if (!w) return [];
    return Q.filter((t) => gueltigT(t) && t.ab <= w.start && (!t.bis || w.start <= t.bis) && (t.bis || w.phase !== 'rennwoche'));
  }
  const hartTag = (L) => L.reduce((m, s) => Math.max(m, s.sport === 'schwimmen' ? Math.min(1, s.hart) : s.hart), 0);
  function anpassen(basis, Q) {
    const ES = basis.ES.map((L) => L.map((s) => Object.assign({}, s))), beruehrt = new Set(), gewollt = new Set(), notizen = [];
    Q.forEach((t) => {
      if (ES[t.von].concat(ES[t.nach]).some((s) => s.typ === 'rennen')) return; // der Renntag bleibt, wo er ist
      const a = ES[t.von]; ES[t.von] = ES[t.nach]; ES[t.nach] = a;
      ES[t.von].forEach((s) => { s.tag = t.von; }); ES[t.nach].forEach((s) => { s.tag = t.nach; });
      beruehrt.add(t.von); beruehrt.add(t.nach); gewollt.delete(t.von); gewollt.add(t.nach);
    });
    const weich = (x) => ES[x].filter((s) => s.hart === 2 && s.sport !== 'schwimmen' && !s.lang && s.typ !== 'test' && s.typ !== 'rennen');
    for (let d = 0; d < 6; d++) {
      if (!(beruehrt.has(d) || beruehrt.has(d + 1)) || hartTag(ES[d]) < 2 || hartTag(ES[d + 1]) < 2) continue;
      const opt = [d, d + 1].filter((x) => weich(x).length && !gewollt.has(x)); // locker wird nur, was du nicht selbst dorthin gelegt hast
      if (!opt.length) { // bleibt nur deine eigene Wahl: nichts ändern, aber darauf hinweisen
        [d, d + 1].filter((x) => weich(x).length).forEach((x) => notizen.push({ art: 'warnung', tag: x, neben: x === d ? d + 1 : d }));
        continue;
      }
      const z = opt.length === 1 ? opt[0] : d + 1;
      weich(z).forEach((s) => { s.vorher = s.typ; s.typ = 'locker'; s.hart = 0; s.q = false; s.angepasst = z === d ? d + 1 : d; });
      notizen.push({ art: 'locker', tag: z, neben: z === d ? d + 1 : d });
    }
    return { w: basis.w, ES, tausch: Q, notizen };
  }
  // Was du an einer Einheit geändert hast, geht mit auf den neuen Tag: ersetzte Sportart, Einstellung, eigener Ablauf
  function mitwandern(wochen, von, nach) { wochen.forEach((w) => { ersatzVerschieben(w, von, nach); wunschVerschieben(w, von, nach); }); if (BK()) BK().einheitenVerschieben(wochen.map((w) => [plus(w.start, von), plus(w.start, nach)])); }
  function tauschen(von, nach, immer, PL, i) {
    const w = PL.W[i], heuteI = wocheIndex(PL, localDate());
    // „ab jetzt“ gilt ab dieser Woche, wenn beide Tage noch kommen – sonst ab der nächsten
    let ab = w.start;
    if (immer && i === heuteI && Math.min(von, nach) < wt(localDate())) ab = plus(w.start, 7);
    if (!Array.isArray(P.tausch)) P.tausch = [];
    P.tausch.push({ ab, bis: immer ? null : w.start, von, nach });
    if (P.tausch.length > TAUSCH_MAX) P.tausch = P.tausch.slice(-TAUSCH_MAX);
    mitwandern(immer ? PL.W.filter((x) => x.start >= ab) : [w], von, nach); // Version 17 · Version 49 · Version 70: bei „ab jetzt“ auch in den Wochen danach
    speichern(true);
  }
  function tauschWeg(t, PL, i) { // einmalig: löschen · ab jetzt: ab dieser Woche beenden
    const w = PL.W[i], gleich = (x) => x && x.ab === t.ab && (x.bis || null) === (t.bis || null) && x.von === t.von && x.nach === t.nach;
    const rest = (P.tausch || []).filter((x) => !gleich(x));
    if (!t.bis && t.ab < w.start) rest.push({ ab: t.ab, bis: plus(w.start, -7), von: t.von, nach: t.nach });
    P.tausch = rest;
    if (t.ab <= w.start) mitwandern(t.bis ? [w] : PL.W.filter((x) => x.start >= w.start), t.von, t.nach); // Version 17: zurück an den alten Tag · Version 49 · Version 70
    speichern(true);
  }
  /* ---------- Version 13: Domino-Vorschau – die Woche vor und nach dem Verschieben ----------
     Säulen je Tag: unten die Last für Beine und Stützapparat, oben die für den Kreislauf (geschätzte TSS). Die Säulen
     wachsen von „vorher“ auf „nachher“; was die App dabei locker macht oder anmerkt, steht darunter. */
  function tagLast(L, w, PL) { return L.reduce((x, s) => { const l = lastVon(s, w, PL); return { tss: x.tss + l.tss, bein: x.bein + l.bein, kreis: x.kreis + l.kreis }; }, { tss: 0, bein: 0, kreis: 0 }); }
  function dominoStreifen(PL, i, ESvor, nachher, getauscht) {
    const w = PL.W[i], ESn = nachher.ES, A0 = ESvor.map((L) => tagLast(L, w, PL)), A1 = ESn.map((L) => tagLast(L, w, PL));
    const max = Math.max(40, ...A0.map((x) => x.bein + x.kreis), ...A1.map((x) => x.bein + x.kreis));
    const hartV = ESvor.map(hartTag), hartN = ESn.map(hartTag), cols = [];
    for (let d = 0; d < 7; d++) {
      const b = el('i', { class: 'b', style: 'height:' + ((100 * A0[d].bein) / max).toFixed(1) + '%' }), k = el('i', { class: 'k', style: 'height:' + ((100 * A0[d].kreis) / max).toFixed(1) + '%' });
      const geist = el('span', { class: 'tf-dom-geist', style: 'height:' + ((100 * (A0[d].bein + A0[d].kreis)) / max).toFixed(1) + '%' });
      const neu = (getauscht || []).includes(d), wurdeLocker = ESn[d].some((s) => s.angepasst != null);
      cols.push([el('div', { class: 'tf-dom-t' + (neu ? ' neu' : '') + (hartN[d] >= 2 ? ' hart' : '') + (wurdeLocker ? ' locker' : '') },
        el('div', { class: 'tf-dom-s' }, geist, k, b), el('small', { text: WT[d] }), el('i', { class: 'tf-dom-p', 'aria-hidden': 'true' })), b, k, A1[d]]);
    }
    const reihe = el('div', { class: 'tf-dom', role: 'img', 'aria-label': 'Last je Tag nach dem Verschieben' }, ...cols.map((c) => c[0]));
    requestAnimationFrame(() => requestAnimationFrame(() => cols.forEach(([, b, k, a]) => { b.style.height = ((100 * a.bein) / max).toFixed(1) + '%'; k.style.height = ((100 * a.kreis) / max).toFixed(1) + '%'; })));
    const N = nachher.notizen || [], text = [];
    N.forEach((n) => { if (n.art === 'locker') text.push(WT_LANG[n.tag] + ' wird locker – daneben (' + WT[n.neben] + ') ist jetzt ein harter Tag.'); else text.push('Achtung: ' + WT_LANG[n.tag] + ' und ' + WT_LANG[n.neben] + ' sind beide hart.'); });
    for (let d = 1; d < 7; d++) if (hartN[d] >= 2 && hartN[d - 1] >= 2 && !(hartV[d] >= 2 && hartV[d - 1] >= 2) && !N.some((n) => (n.tag === d || n.tag === d - 1))) text.push('Achtung: ' + WT_LANG[d - 1] + ' und ' + WT_LANG[d] + ' sind beide hart.');
    const lauf = ESn.findIndex((L, d) => L.some((s) => s.sport === 'laufen' && (s.hart >= 2 || s.lang)) && d > 0 && ESn[d - 1].some((s) => s.sport === 'kraft' && BEIN_TYP.has(s.typ)));
    if (lauf > 0) text.push('Harter oder langer Lauf am ' + WT_LANG[lauf] + ' – 24 h nach Kraft für die Beine.');
    return el('div', { class: 'tf-dom-box' }, el('div', { class: 'tf-dom-k' }, el('b', { text: 'So sieht die Woche dann aus' }), el('span', { class: 'tf-dom-leg' }, el('i', { class: 'b' }), 'Beine', el('i', { class: 'k' }), 'Kreislauf', el('i', { class: 'g' }), 'vorher')), reihe,
      el('p', { class: 'tf-dom-n', text: text.length ? text.join(' ') : 'Keine Konflikte – harte Tage bleiben getrennt.' }));
  }
  /* Version 13: Daten für „Was wäre, wenn …?“ (steuerung.js) – nichts wird gespeichert, bis du übernimmst */
  function simDaten() {
    laden(); if (!P) return null;
    const PL = planJetzt(), h0 = localDate(), i = wocheIndex(PL, h0); if (i == null) return null;
    const w = PL.W[i];
    const tageVon = (ES, ww) => ES.map((L, d) => ({ d, datum: plus(ww.start, d), L: L.map((s) => { const D = beschreiben(s, PL, ww); return { titel: D.titel, art: D.art, sport: s.sport, typ: s.typ, hart: s.hart, lang: !!s.lang, min: s.min, last: lastVon(s, ww, PL), angepasst: s.angepasst != null }; }) }));
    const basis = wocheVon(PL, i);
    const spaeter = []; for (let j = i + 1; j < Math.min(PL.N, i + 3); j++) spaeter.push(...tageVon(wocheVon(PL, j).ES, PL.W[j]));
    return {
      woche: i, start: w.start, heute: wt(h0), phase: PHASE[w.phase][0], renn: PL.rennen ? PL.P.rdatum : null,
      tage: tageVon(basis.ES, w), spaeter,
      vorschau: (von, nach) => { const W2 = wocheMit(PL, i, [{ ab: w.start, bis: w.start, von, nach }]); return { tage: tageVon(W2.ES, w), notizen: W2.notizen || [], ES: W2.ES }; },
      domino: (von, nach) => dominoStreifen(PL, i, basis.ES, wocheMit(PL, i, [{ ab: w.start, bis: w.start, von, nach }]), [von, nach]),
      uebernehmen: (von, nach) => { tauschen(von, nach, false, PL, i); offen = null; woche = i; renderPlan(); },
    };
  }
  // Blatt „Tag verschieben“: Zieltag mit Inhalt, nur diese Woche oder ab jetzt
  function tauschBlatt(PL, i, d) {
    const w = PL.W[i], { ES } = wocheVon(PL, i), h0 = localDate(), datum = plus(w.start, d);
    const inhalt = (L) => (L.length ? L.map((s) => beschreiben(s, PL, w).titel).join(' + ') : 'Ruhetag');
    let nach = null, immer = false;
    const box = el('div', { class: 'tf-rm tf-pl-tb' });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: WT_LANG[d] + ' verschieben' }), el('p', { class: 'tf-rm-sub', text: inhalt(ES[d]) + ' · ' + dm(datum) }));
    const liste = el('div', { class: 'tf-pl-tb-l', role: 'radiogroup', 'aria-label': 'Auf welchen Tag?' });
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', disabled: true }, svgIco('i-tausch'), ' Verschieben');
    for (let x = 0; x < 7; x++) {
      if (x === d) continue;
      const dx = plus(w.start, x), vorbei = dx < h0, renn = ES[x].some((s) => s.typ === 'rennen');
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', class: 'tf-pl-tb-z', disabled: vorbei || renn },
        el('b', { text: WT_LANG[x] + ', ' + dm(dx) }), el('small', { text: vorbei ? 'schon vorbei' : renn ? 'Renntag' : ES[x].length ? 'Tauscht mit: ' + inhalt(ES[x]) : 'Ruhetag – dein ' + WT_LANG[d] + ' wird frei' }));
      b.addEventListener('click', () => { nach = x; $$('button', liste).forEach((y) => y.setAttribute('aria-checked', String(y === b))); ok.disabled = false; domino.replaceChildren(dominoStreifen(PL, i, ES, wocheMit(PL, i, [{ ab: w.start, bis: w.start, von: d, nach: x }]), [d, x])); });
      liste.appendChild(b);
    }
    const domino = el('div', { class: 'tf-pl-domino', 'aria-live': 'polite' }); // Version 13: Vorschau, wie sich die Woche neu ordnet
    const sg = el('div', { class: 'tf-seg tf-pl-tb-seg', role: 'group', 'aria-label': 'Wie lange?' });
    [[false, 'Nur diese Woche'], [true, 'Ab jetzt jede Woche']].forEach(([v, t]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(v === immer) }, t);
      b.addEventListener('click', () => { immer = v; $$('button', sg).forEach((y, j) => y.setAttribute('aria-pressed', String((j === 1) === immer))); });
      sg.appendChild(b);
    });
    ok.addEventListener('click', () => {
      if (nach == null) return;
      tauschen(d, nach, immer, PL, i);
      if (window.tfWissen) tfWissen.schliessen();
      offen = null; tauschModus = false; renderPlan();
      const neu = wocheVon(planJetzt(), i), N = neu.notizen || [];
      A().toast(WT_LANG[d] + ' ↔ ' + WT_LANG[nach] + (immer ? ' – ab jetzt jede Woche' : '') + (N.some((n) => n.art === 'locker') ? ' · eine harte Einheit ist jetzt locker' : N.length ? ' · Achtung: zwei harte Tage hintereinander' : ''), 5000);
    });
    const ab = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abbrechen');
    ab.addEventListener('click', () => { if (window.tfWissen) tfWissen.schliessen(); });
    box.append(el('div', { class: 'tf-field' }, el('span', { text: 'Auf welchen Tag?' }), liste), domino,
      el('div', { class: 'tf-field' }, el('span', { text: 'Wie lange?' }), sg),
      el('p', { class: 'tf-note', text: 'Liegt am Zieltag schon eine Einheit, tauschen die beiden Tage. Stehen danach zwei harte Tage direkt nebeneinander, wird die andere harte Einheit locker – zwischen harten Tagen braucht dein Körper einen lockeren.' }),
      el('div', { class: 'tf-form-actions' }, ok, ab));
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
  }

  /* =====================================================================
     Assistent: Sportarten → Ziel → Zeit → Erfahrung
     ===================================================================== */
  function neuerEntwurf() {
    const a = athlet(), Sp = T.sportarten(), sz = (rowsOf('saison') || [])[0];
    const sporte = AUSDAUER.filter((x) => Sp.includes(x)); if (Sp.includes('gym')) sporte.push('kraft'); if (!sporte.length) sporte.push('laufen', 'kraft');
    const akt = aktuellH(), wiss = a.wissen;
    const e = { v: 1, sporte, ziel: 'fit', haupt: sporte.find((x) => AUSDAUER.includes(x)) || null, rsport: null, rdist: null, rdatum: '', rname: '', wochen: 12, start: startMontag(), stunden: akt ? zwischen(Math.round(akt * 1.3 * 2) / 2, 3, 15) : 5, tage: [1, 2, 3, 5, 6], lang: 6, niveau: wiss === 'einsteiger' ? 'einsteiger' : wiss === 'profi' ? 'ambitioniert' : 'fortgeschritten', aktuell: akt, erledigt: {} };
    if (sz && sz.ziel_datum && sz.ziel_tage > 14 && sz.ziel_sport && rennSporte(sporte).includes(sz.ziel_sport)) Object.assign(e, { ziel: 'rennen', rsport: sz.ziel_sport, rdist: sz.ziel_distanz, rdatum: sz.ziel_datum, rname: sz.ziel_name || '' });
    return e;
  }
  function rennSporte(sporte) {
    const E2 = AUSDAUER.filter((s) => sporte.includes(s)), L = [];
    if (E2.length === 3) L.push('tri');
    if (E2.includes('laufen')) L.push('lauf');
    if (E2.includes('rad')) L.push('rad');
    if (E2.includes('schwimmen')) L.push('schwimmen');
    if (E2.includes('laufen') && (E2.includes('rad') || E2.includes('schwimmen'))) L.push('mehr');
    return L;
  }
  const mehrOk = (id, sporte) => (/^du/.test(id) ? sporte.includes('rad') && sporte.includes('laufen') : sporte.includes('schwimmen') && sporte.includes('laufen'));
  const SCHRITTE = ['Was trainierst du?', 'Was ist dein Ziel?', 'Wie viel Zeit hast du?', 'Wie erfahren bist du?', 'Feinschliff'];
  function assistent(box) {
    if (!E) E = P ? JSON.parse(JSON.stringify(P)) : neuerEntwurf();
    const c = el('article', { class: 'tf-card tf-pa' });
    const fort = el('div', { class: 'tf-pa-fort', 'aria-hidden': 'true' }, ...SCHRITTE.map((_, i) => el('i', { class: i <= schritt ? 'an' : '' })));
    c.append(fort, el('div', { class: 'tf-pa-nr', text: 'Schritt ' + (schritt + 1) + ' von ' + SCHRITTE.length }), el('h2', { class: 'tf-pa-h', text: SCHRITTE[schritt] }));
    const inhalt = el('div', { class: 'tf-pa-inhalt' }); c.appendChild(inhalt);
    const msg = el('p', { class: 'tf-form-msg', role: 'status' });
    const neu = () => { const y = window.scrollY; renderPlan(); window.scrollTo(0, y); };
    if (schritt === 0) {
      const ch = el('div', { class: 'tf-chipset' });
      VORLAGEN.forEach(([id, name, L]) => { const on = L.length === E.sporte.length && L.every((x) => E.sporte.includes(x)); const b = el('button', { type: 'button', 'aria-pressed': String(on) }, name); b.addEventListener('click', () => { E.sporte = L.slice(); if (id === 'fit') E.ziel = 'fit'; neu(); }); ch.appendChild(b); });
      inhalt.append(el('p', { class: 'tf-pa-t', text: 'Wähle eine Vorlage oder kombiniere frei – auch nur eine Sportart ist ein guter Plan.' }), ch);
      const grid = el('div', { class: 'tf-pa-sporte' });
      Object.entries(SP).filter(([id]) => id !== 'andere').forEach(([id, s]) => {
        const on = E.sporte.includes(id);
        const b = el('button', { type: 'button', class: 'tf-pa-sport', 'aria-pressed': String(on), style: '--c:var(--tf-' + s.farbe + ')' }, el('span', { class: 'tf-pa-sport-i' }, svgIco(s.icon)), el('b', { text: s.name }), el('span', { class: 'tf-pa-haken' }, svgIco('i-check')));
        b.addEventListener('click', () => { E.sporte = on ? E.sporte.filter((x) => x !== id) : E.sporte.concat(id); neu(); });
        grid.appendChild(b);
      });
      inhalt.appendChild(grid);
    }
    if (schritt === 1) {
      const E2 = AUSDAUER.filter((s) => E.sporte.includes(s));
      if (!E2.length) { E.ziel = 'fit'; inhalt.appendChild(el('p', { class: 'tf-pa-t', text: 'Ohne Ausdauersportart wird es ein Plan für Kraft und Beweglichkeit – mit dem Ziel „Fit und gesund“.' })); }
      const zl = el('div', { class: 'tf-pa-ziele' });
      Object.entries(ZIELE).forEach(([id, [name, sub, icon, farbe]]) => {
        if (!E2.length && id !== 'fit') return;
        const b = el('button', { type: 'button', class: 'tf-pa-ziel', 'aria-pressed': String(E.ziel === id), style: '--c:var(--tf-' + farbe + ')' }, el('span', { class: 'tf-pa-sport-i' }, svgIco(icon)), el('span', { class: 'tf-pa-ziel-t' }, el('b', { text: name }), el('small', { text: sub })));
        b.addEventListener('click', () => { E.ziel = id; E.hfix = false; neu(); });
        zl.appendChild(b);
      });
      inhalt.appendChild(zl);
      if (E.ziel === 'rennen') {
        const RS = rennSporte(E.sporte); if (!RS.includes(E.rsport)) { E.rsport = RS[0]; E.rdist = null; }
        const sz = (rowsOf('saison') || [])[0];
        if (sz && sz.ziel_datum && sz.ziel_tage > 7 && RS.includes(sz.ziel_sport) && !(E.rdatum === sz.ziel_datum && E.rdist === sz.ziel_distanz)) {
          const b = el('button', { type: 'button', class: 'tf-pa-a' }, svgIco('i-flag'), el('span', null, el('b', { text: 'Dein A-Rennen übernehmen' }), el('small', { text: sz.ziel_name + ' · ' + sz.ziel_datum_txt + ' · noch ' + sz.ziel_tage + ' Tage' })));
          b.addEventListener('click', () => { Object.assign(E, { rsport: sz.ziel_sport, rdist: sz.ziel_distanz, rdatum: sz.ziel_datum, rname: sz.ziel_name || '', hfix: false }); neu(); });
          inhalt.appendChild(b);
        }
        const sp = el('div', { class: 'tf-chipset' });
        RS.forEach((r) => { const b = el('button', { type: 'button', 'aria-pressed': String(E.rsport === r) }, r === 'mehr' ? 'Duathlon & Co.' : TF_DISTANZEN[r].name); b.addEventListener('click', () => { E.rsport = r; E.rdist = null; neu(); }); sp.appendChild(b); });
        const ds = el('div', { class: 'tf-chipset' });
        Object.entries(TF_DISTANZEN[E.rsport].items).filter(([id]) => E.rsport !== 'mehr' || mehrOk(id, E.sporte)).forEach(([id, it]) => { const b = el('button', { type: 'button', 'aria-pressed': String(E.rdist === id) }, it.name); b.addEventListener('click', () => { E.rdist = id; E.hfix = false; neu(); }); ds.appendChild(b); });
        const dat = el('input', { class: 'tf-input', type: 'date', value: E.rdatum || '', min: plus(localDate(), 7), 'aria-label': 'Renndatum' });
        dat.addEventListener('change', () => { E.rdatum = dat.value; });
        const nm = el('input', { class: 'tf-input', type: 'text', maxlength: 40, value: E.rname || '', placeholder: 'Name (optional), z. B. Ironman Frankfurt', 'aria-label': 'Name des Rennens' });
        nm.addEventListener('input', () => { E.rname = nm.value.slice(0, 40); });
        inhalt.append(el('div', { class: 'tf-field' }, el('span', { text: 'Sportart' }), sp), el('div', { class: 'tf-field' }, el('span', { text: 'Distanz' }), ds), el('div', { class: 'tf-pa-2' }, el('label', { class: 'tf-field' }, el('span', { text: 'Renndatum' }), dat), el('label', { class: 'tf-field' }, el('span', { text: 'Name' }), nm)));
      } else if (E.ziel !== 'fit' && E2.length) {
        if (!E2.includes(E.haupt)) E.haupt = E2[0];
        const hs = el('div', { class: 'tf-seg tf-pa-seg' });
        E2.forEach((s) => { const b = el('button', { type: 'button', 'aria-pressed': String(E.haupt === s) }, SP[s].name); b.addEventListener('click', () => { E.haupt = s; neu(); }); hs.appendChild(b); });
        inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { text: 'Worin vor allem?' }), hs));
      }
      if (E.ziel !== 'rennen') {
        const wl = el('div', { class: 'tf-seg tf-pa-seg' });
        [8, 12, 16].forEach((n) => { const b = el('button', { type: 'button', 'aria-pressed': String(E.wochen === n) }, n + ' Wochen'); b.addEventListener('click', () => { E.wochen = n; neu(); }); wl.appendChild(b); });
        inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { text: 'Wie lange?' }), wl));
      }
    }
    if (schritt === 2) {
      if (!E.hfix) { // Vorschlag passend zum Ziel – wer weniger Zeit hat, schiebt den Regler nach links
        const k = distKey(E), nv = Math.max(0, NIV.indexOf(E.niveau)), m = MAXH[k || E.ziel];
        if (m) E.stunden = Math.max(E.stunden, Math.round(m[nv] * 0.7 * 2) / 2);
        E.hfix = true;
      }
      const lab = el('b', { class: 'num tf-pa-zahl', text: nf(E.stunden, E.stunden % 1 ? 1 : 0) + ' h' });
      const pro = !!E.profi && profiMoeglich(E); // Version 55: Profi-Modus – 17 bis 30 h
      const rg = el('input', { class: 'tf-range', type: 'range', min: pro ? PROFI.minH : 1, max: pro ? PROFI.maxH : 20, step: 0.5, value: E.stunden, 'aria-label': 'Stunden pro Woche' });
      const hint = el('small', { class: 'tf-ich-hint' });
      const hinw = () => { const k = distKey(E), cap = MAXH[k || E.ziel] ? MAXH[k || E.ziel][Math.max(0, NIV.indexOf(E.niveau))] : 99;
        if (pro) { const pc = PROFI.cap[k || E.ziel] || 22; hint.textContent = E.stunden > pc ? 'Für dieses Ziel plant der Profi-Modus bis ' + pc + ' h – mehr bringt hier kaum etwas.' : 'Profi-Modus: 17 bis 30 h. Gemeint ist die Zeit, die du jede Woche wirklich hast – Blockwochen brauchen bis zu 15 % mehr.'; return; }
        hint.textContent = E.stunden < 2.5 ? 'Die WHO empfiehlt mindestens 2,5 Stunden Bewegung pro Woche – jede Minute zählt.' : k && MINH[k] && E.stunden < MINH[k] ? 'Für ' + tfDistanz(E.rsport, E.rdist).lang + ' wird es mit weniger als ' + MINH[k] + ' h knapp.' : E.stunden > cap ? 'Für dieses Ziel reichen meist ' + cap + ' h – der Plan bleibt darunter.' : 'Gemeint ist die Zeit, die du realistisch jede Woche hast – nicht die beste Woche.'; };
      hinw();
      rg.addEventListener('input', () => { E.stunden = +rg.value; lab.textContent = nf(E.stunden, E.stunden % 1 ? 1 : 0) + ' h'; hinw(); });
      inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { class: 'tf-pa-zl' }, 'Stunden pro Woche', lab), rg, hint));
      const tg = el('div', { class: 'tf-pa-tage', role: 'group', 'aria-label': 'Trainingstage' });
      WT.forEach((n, d) => { const on = E.tage.includes(d); const b = el('button', { type: 'button', 'aria-pressed': String(on) }, n); b.addEventListener('click', () => { E.tage = on ? E.tage.filter((x) => x !== d) : E.tage.concat(d).sort(); if (!E.tage.includes(E.lang)) E.lang = E.tage.includes(6) ? 6 : E.tage.includes(5) ? 5 : E.tage[E.tage.length - 1]; neu(); }); tg.appendChild(b); });
      inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { text: 'An welchen Tagen kannst du trainieren? (' + E.tage.length + ')' }), tg, el('small', { class: 'tf-ich-hint', text: E.tage.length >= 7 ? 'Plane trotzdem einen lockeren Tag – der Plan hält manche Tage sehr leicht.' : (7 - E.tage.length) + (7 - E.tage.length === 1 ? ' Ruhetag' : ' Ruhetage') + ' – Erholung gehört zum Training.' })));
      if (E.tage.length && AUSDAUER.some((s) => E.sporte.includes(s))) {
        const lt = el('div', { class: 'tf-seg tf-pa-seg' });
        E.tage.forEach((d) => { const b = el('button', { type: 'button', 'aria-pressed': String(E.lang === d) }, WT[d]); b.addEventListener('click', () => { E.lang = d; neu(); }); lt.appendChild(b); });
        inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { text: 'Tag für die lange Einheit' }), lt));
      }
      const st = el('input', { class: 'tf-input', type: 'date', value: E.start, 'aria-label': 'Start des Plans' });
      st.addEventListener('change', () => { if (st.value) E.start = montag(st.value); st.value = E.start; });
      inhalt.appendChild(el('label', { class: 'tf-field tf-pa-start' }, el('span', { text: 'Start (immer ein Montag)' }), st));
    }
    if (schritt === 3) {
      const nv = el('div', { class: 'tf-pa-ziele' });
      const pm = profiMoeglich(E), pro = !!E.profi && pm;
      NIV.forEach((id) => { const [name, sub] = NIV_TXT[id]; const b = el('button', { type: 'button', class: 'tf-pa-ziel', 'aria-pressed': String(E.niveau === id && !pro), style: '--c:var(--tf-' + ['green', 'blue', 'purple'][NIV.indexOf(id)] + ')' }, el('span', { class: 'tf-pa-sport-i' }, svgIco(['i-smile', 'i-bolt', 'i-flame'][NIV.indexOf(id)])), el('span', { class: 'tf-pa-ziel-t' }, el('b', { text: name }), el('small', { text: sub }))); b.addEventListener('click', () => { E.niveau = id; if (E.profi) { E.profi = false; E.stunden = Math.min(E.stunden, 20); } delete E.stand; neu(); }); nv.appendChild(b); });
      // Version 55: Profi-Modus – 17 bis 30 h, nur mit dem Rad im Plan
      const pb = el('button', { type: 'button', class: 'tf-pa-ziel tf-pa-profi', id: 'plan-profi', 'aria-pressed': String(pro), disabled: pm ? null : '', style: '--c:var(--tf-red)' }, el('span', { class: 'tf-pa-sport-i' }, svgIco('i-trophy')),
        el('span', { class: 'tf-pa-ziel-t' }, el('b', { text: 'Profi' }), el('small', { text: pm ? 'Maximale Leistung mit 17 bis 30 Stunden pro Woche: Doppeltage, Blockwochen und eine Laufbremse.' : 'Nur mit dem Rad im Plan – für Triathlon, Radsport, Duathlon oder Grundlage. 17 Stunden Laufen oder Schwimmen pro Woche wären ein Verletzungsplan.' })));
      if (pm) pb.addEventListener('click', () => { if (!E.profi) E.stand = NIV.includes(E.niveau) ? E.niveau : 'ambitioniert'; E.niveau = 'ambitioniert'; E.profi = true; if (E.stunden < PROFI.minH) E.stunden = 18; if ((E.tage || []).length < 7) { E.tage = [0, 1, 2, 3, 4, 5, 6]; if (E.lang === 6) E.lang = 5; } neu(); }); // mit allen 7 Tagen: lange Ausfahrt samstags, langer Lauf am Sonntag – nicht am Montag davor
      nv.appendChild(pb);
      inhalt.appendChild(nv);
      if (pro) inhalt.appendChild(el('p', { class: 'tf-pa-profi-n', id: 'plan-profi-n' }, svgIco('i-trophy'), el('span', { text: 'Profi-Modus: ' + nf(E.stunden, E.stunden % 1 ? 1 : 0) + ' h pro Woche an ' + E.tage.length + ' Tagen' + (E.sporte.includes('laufen') ? ', lange Ausfahrt am ' + WT_LANG[E.lang] + ', langer Lauf am Tag danach' : '') + ' – im Schritt „Zeit“ zwischen 17 und 30 h einstellbar. Der Umfang steigt höchstens 10 % pro Woche ab dem, was du gerade trainierst; Laufen höchstens 8 %.' })));
      if (pro) { // Version 56: dein Trainingsstand – der Profi-Plan plant wie „Ambitioniert“, die Prognose rechnet mit deinem Stand
        const st = NIV.includes(E.stand) ? E.stand : 'ambitioniert', hs = el('small', { class: 'tf-ich-hint' });
        const sel = el('select', { class: 'tf-input', id: 'plan-stand' }, ...NIV.map((id) => el('option', { value: id, text: NIV_TXT[id][0] })));
        const txt = (id) => NIV_TXT[id][1] + ' Danach richtet sich, wie viel Zuwachs die Prognose erwartet – der Plan bleibt der Profi-Plan.';
        sel.value = st; hs.textContent = txt(st);
        sel.addEventListener('change', () => { E.stand = sel.value; hs.textContent = txt(sel.value); });
        inhalt.appendChild(el('label', { class: 'tf-field tf-pa-stand' }, el('span', { text: 'Dein Trainingsstand' }), el('span', { class: 'tf-pa-stand-w' }, sel, svgIco('i-chev')), hs));
      }
      const akt = aktuellH();
      const val = E.aktuell != null ? E.aktuell : akt != null ? akt : 0;
      const lab = el('b', { class: 'num tf-pa-zahl', text: nf(val, val % 1 ? 1 : 0) + ' h' });
      const rg = el('input', { class: 'tf-range', type: 'range', min: 0, max: pro ? PROFI.maxH : 20, step: 0.5, value: val, 'aria-label': 'Aktuelle Stunden pro Woche' });
      rg.addEventListener('input', () => { E.aktuell = +rg.value; lab.textContent = nf(E.aktuell, E.aktuell % 1 ? 1 : 0) + ' h'; });
      inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', { class: 'tf-pa-zl' }, 'So viel trainierst du gerade pro Woche', lab), rg, el('small', { class: 'tf-ich-hint', text: akt != null ? 'Aus Garmin: zuletzt im Schnitt ' + nf(akt, 1) + ' h pro Woche. Der Plan startet hier und steigert langsam.' : 'Der Plan startet hier und steigert langsam – ehrlich schätzen schützt vor Verletzungen.' })));
    }
    if (schritt === 4) feinschliff(inhalt, neu);
    // Knöpfe
    const zur = el('button', { type: 'button', class: 'tf-btn' }, schritt === 0 ? (P ? 'Abbrechen' : 'Abbrechen') : 'Zurück');
    zur.addEventListener('click', () => { if (schritt === 0) { E = null; if (P) renderPlan(); else T.zurueck(); return; } schritt--; renderPlan(); });
    const vor = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, schritt === SCHRITTE.length - 1 ? (P ? 'Plan aktualisieren' : 'Plan erstellen') : 'Weiter');
    vor.addEventListener('click', () => {
      const f = pruefen(); if (f) { setMsg(msg, f, true); return; }
      if (schritt < SCHRITTE.length - 1) { schritt++; renderPlan(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const alt = P; P = Object.assign({}, E, { erledigt: (alt && alt.erledigt) || {}, erstellt: (alt && alt.erstellt) || localDate() });
      if (!alt || JSON.stringify(alt.tage) !== JSON.stringify(P.tage) || alt.lang !== P.lang || alt.start !== P.start) P.tausch = []; // neue Wochentage: alte Verschiebungen passen nicht mehr
      if (P.ziel !== 'rennen') { P.rsport = P.rsport || null; }
      E = null; schritt = 0; woche = null; cache.k = null;
      speichern(true); renderPlan(); window.scrollTo({ top: 0 });
      A().toast(alt ? 'Plan aktualisiert' : 'Dein Plan ist fertig');
    });
    c.append(msg, el('div', { class: 'tf-form-actions tf-pa-knoepfe' }, zur, vor));
    box.appendChild(c);
  }
  /* Version 12: Feinschliff – für alle, die tiefer einsteigen wollen. Alles optional, „Automatisch“ ist ein guter Plan. */
  function feinschliff(inhalt, neu) {
    const aus = AUSDAUER.some((x) => E.sporte.includes(x));
    const seg = (label, hilfe, feld, opts, wfrage) => {
      const g = el('div', { class: 'tf-seg tf-pa-seg tf-pa-fein', role: 'group', 'aria-label': label });
      opts.forEach(([v, t]) => { const b = el('button', { type: 'button', 'aria-pressed': String((E[feld] == null ? null : E[feld]) === v) }, t); b.addEventListener('click', () => { if (v == null) delete E[feld]; else E[feld] = v; neu(); }); g.appendChild(b); });
      return el('div', { class: 'tf-field' }, el('span', null, label, wfrage ? T.ui.warum(wfrage[0], wfrage[1]) : null), g, el('small', { class: 'tf-ich-hint', text: hilfe }));
    };
    inhalt.appendChild(el('p', { class: 'tf-pa-t', text: 'Alles optional – mit „Automatisch“ wählt Dreiklang passend zu Ziel und Erfahrung. Hier stellst du nach, wenn du es genauer willst.' }));
    inhalt.appendChild(seg('Entlastungswoche', E.rhythmus === 3 ? 'Nach 2 Belastungswochen eine leichtere – gut für Einsteiger, Ältere und viel Alltagsstress.' : E.rhythmus === 4 ? 'Nach 3 Belastungswochen eine leichtere – der Klassiker für Geübte.' : 'Automatisch: Einsteiger alle 3, sonst alle 4 Wochen.', 'rhythmus',
      [[null, 'Automatisch'], [3, 'Alle 3 Wochen'], [4, 'Alle 4 Wochen']], ['In der leichteren Woche kommt die Anpassung an – stärker wirst du in der Erholung, nicht im Training selbst.', 'Issurin, Sports Med 2010']));
    if (aus) inhalt.appendChild(seg('Harte Einheiten', E.modell === 'pyr' ? 'Mehr Schwelle und Sweet Spot statt kurzer, sehr harter Intervalle – angenehm dosierbar, gut für Langdistanz.' : E.modell === 'pol' ? 'Im Aufbau mehr kurze, sehr harte Intervalle (VO2max) statt Schwelle – der Rest bleibt wirklich locker.' : 'Ausgewogen: je nach Phase Fahrtspiel, Schwelle, Renntempo und VO2max.', 'modell',
      [[null, 'Ausgewogen'], ['pyr', 'Mehr Schwelle'], ['pol', 'Mehr Spitze']], ['Beide Wege funktionieren, wenn rund 80 % locker bleiben. Pyramidal heißt: mehr mittlere Härte; polarisiert: fast nur locker oder sehr hart.', 'Stöggl & Sperlich, Front Physiol 2014 · Rosenblat et al., J Strength Cond Res 2019']));
    // Version 24: Längste Einheiten – wer lange Läufe oder Ausfahrten will, stellt sie hier ein
    const dauerKurz = (v) => (v >= 120 ? nf(v / 60, v % 60 ? 1 : 0) + ' h' : v + ' min');
    const langCap = (E2, x) => { const k = distKey(E2), R = k && RENN[k], nv = Math.max(0, NIV.indexOf(E2.niveau)); return ((R && R.lang && R.lang[x]) || (LANG_STD[E2.ziel] || LANG_STD.fit)[x])[nv]; };
    if (aus) {
      const PRESET = { laufen: [90, 120, 150, 180, 210, 240], rad: [120, 180, 240, 300, 360, 420], schwimmen: [45, 60, 75, 90, 120] };
      AUSDAUER.filter((x) => E.sporte.includes(x)).forEach((x) => {
        const g = el('div', { class: 'tf-seg tf-pa-seg tf-pa-fein', role: 'group', 'aria-label': 'Längste Einheit ' + SP[x].name });
        const cur = E.langMax && Number.isFinite(+E.langMax[x]) ? +E.langMax[x] : null;
        [[null, 'Automatisch']].concat(PRESET[x].map((v) => [v, v >= 120 ? nf(v / 60, v % 60 ? 1 : 0) + ' h' : v + ' min'])).forEach(([v, t]) => {
          const b = el('button', { type: 'button', 'aria-pressed': String(cur === v) }, t);
          b.addEventListener('click', () => { const L = Object.assign({}, E.langMax || {}); if (v == null) delete L[x]; else L[x] = v; if (Object.keys(L).length) E.langMax = L; else delete E.langMax; neu(); });
          g.appendChild(b);
        });
        inhalt.appendChild(el('div', { class: 'tf-field' }, el('span', null, 'Längste Einheit ' + SP[x].name, T.ui.warum ? T.ui.warum('Die lange Einheit bekommt die gewünschte Länge; die übrigen Einheiten der Woche werden dafür kürzer oder weniger. In Entlastungswochen und im Tapering bleibt sie kürzer. Sehr lange Einheiten kosten viel Erholung – sinnvoll vor allem für Marathon und Langdistanz.', 'Jeukendrup, Sports Med 2014 · Seiler, IJSPP 2010') : null), g,
          el('small', { class: 'tf-ich-hint', text: cur ? 'Bis ' + dauerKurz(cur) + ' – die Bibliothek erklärt jede Länge.' : 'Automatisch: bis etwa ' + dauerKurz(langCap(E, x)) + ', passend zu Ziel und Erfahrung.' })));
      });
    }
    if (E.sporte.includes('kraft')) inhalt.appendChild(seg('Krafttraining pro Woche', 'Zwei Einheiten reichen für die meisten – die WHO empfiehlt Kraft an mindestens 2 Tagen. In Entlastungswochen wird es weniger.', 'kraftN',
      [[null, 'Automatisch'], [1, '1×'], [2, '2×'], [3, '3×']], ['Zwei Krafteinheiten pro Woche bringen den größten Teil des Nutzens; mehr hilft vor allem beim Muskelaufbau.', 'Schoenfeld et al., Sports Med 2016 · WHO 2020']));
    if (E.sporte.includes('mobil')) inhalt.appendChild(seg('Pilates & Yoga pro Woche', 'Je 20 Minuten – für Rumpf, Rücken und Beweglichkeit.', 'mobilN', [[null, 'Automatisch'], [1, '1×'], [2, '2×'], [3, '3×']]));
    if (aus) {
      const cb = el('input', { type: 'checkbox', checked: !!E.tests });
      cb.addEventListener('change', () => { if (cb.checked) E.tests = true; else delete E.tests; });
      inhalt.appendChild(el('label', { class: 'tf-switch tf-pa-tests' }, cb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Leistungstests einplanen', el('small', { text: 'In jeder zweiten Entlastungswoche ausgeruht: 20-Minuten-Test (Rad), 5 km (Laufen) oder CSS-Test (Schwimmen). So bleiben deine Zonen aktuell.' }))));
    }
  }
  function pruefen() {
    if (schritt === 0 && !E.sporte.length) return 'Wähle mindestens eine Sportart.';
    if (schritt === 1 && E.ziel === 'rennen') {
      if (!E.rsport || !E.rdist) return 'Wähle die Distanz deines Rennens.';
      if (!/^\d{4}-\d\d-\d\d$/.test(E.rdatum || '')) return 'Trag das Datum des Rennens ein.';
      if (E.rdatum < plus(localDate(), 6)) return 'Das Rennen sollte mindestens eine Woche entfernt sein.';
    }
    if (schritt === 2 && !E.tage.length) return 'Wähle mindestens einen Trainingstag.';
    return null;
  }

  /* =====================================================================
     Plan ansehen: Überblick, Woche, Tage, Einheiten
     ===================================================================== */
  function renderPlan() {
    const box = $('#plan-box'); if (!box) return;
    laden();
    if (E || !P) {
      box.replaceChildren();
      if (!P && !E) box.appendChild(intro());
      else assistent(box);
      if (P && E && window.tfRennen && tfRennen.planBlock) { const rb = sicher(() => tfRennen.planBlock()); if (rb) box.appendChild(rb); } // Version 47: hier nimmst du Rennen wieder heraus
      T.kopf({ sub: P ? 'Plan bearbeiten' : 'In fünf Schritten zu deinem Plan' });
      return;
    }
    const PL = planJetzt(), heuteI = wocheIndex(PL, localDate());
    if (woche == null || woche >= PL.N) woche = heuteI != null ? heuteI : localDate() < PL.start ? 0 : PL.N - 1;
    box.replaceChildren(...[ueberblick(PL, heuteI), PL.profi ? sicher(() => profiKarte(PL, woche)) : null, wochenKarte(PL, woche), prognoseKarte(PL), sicher(() => wegKarte(PL)), warumKarte(PL), aktionen()].filter(Boolean)); // Version 58: Dein Weg zum Renntag // Version 16: Prognose · Version 55: Profi-Karte
    const w = PL.W[woche];
    T.kopf({ sub: 'Woche ' + (woche + 1) + ' von ' + PL.N + ' · ' + PHASE[w.phase][0] + (w.leicht ? ' · Entlastung' : '') });
  }
  function intro() {
    const c = el('article', { class: 'tf-card tf-pa-intro' });
    const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary tf-btn-wide' }, 'Plan erstellen');
    b.addEventListener('click', () => { E = neuerEntwurf(); schritt = 0; renderPlan(); });
    const punkte = [['i-tri', 'Jede Kombination', 'Laufen, Rad, Schwimmen, Kraft, Pilates & Yoga – einzeln oder zusammen.'], ['i-flag', 'Auf dein Ziel', 'Vom ersten 5-km-Lauf bis zur Langdistanz – oder einfach fit und gesund.'], ['i-cal', 'Passend zu deiner Woche', 'Deine Tage, deine Stunden, deine lange Einheit.'], ['i-book', 'Nach Studienlage', '80/20-Verteilung, langsame Steigerung, Entlastungswochen, Tapering.']];
    c.append(el('span', { class: 'tf-pa-intro-i' }, svgIco('i-cal')), el('h2', { text: 'Dein Trainingsplan' }), el('p', { class: 'tf-pa-t', text: 'Sag Dreiklang, was du trainierst, wofür und wie viel Zeit du hast. Du bekommst jede Woche fertig geplant – mit Erklärung zu jeder Einheit.' }),
      el('ul', { class: 'tf-pa-punkte' }, ...punkte.map(([i, t, s]) => el('li', null, el('span', { class: 'tf-pa-punkt-i' }, svgIco(i)), el('span', null, el('b', { text: t }), el('small', { text: s }))))), b);
    return c;
  }
  function zielTitel(PL) {
    const P2 = PL.P;
    if (PL.rennen) { const n = String(P2.rname || '').trim(), gleich = (x) => String(x || '').toLowerCase() === n.toLowerCase(); return (n && !gleich(PL.item.lang) && !gleich(PL.item.name) ? n + ' · ' : '') + PL.item.lang; } /* heißt das Rennen wie die Distanz, steht der Name nur einmal da */
    if (P2.ziel === 'fit') return 'Fit & gesund';
    return ZIELE[P2.ziel][0] + (P2.haupt ? ' · ' + SP[P2.haupt].name : '');
  }
  function ueberblick(PL, heuteI) {
    const P2 = PL.P, c = el('article', { class: 'tf-card tf-pl-hero' });
    const tageBis = PL.rennen ? Math.round((tag(P2.rdatum) - tag(localDate())) / DAY) : null;
    const kopf = el('div', { class: 'tf-pl-kopf' },
      el('div', null, el('div', { class: 'tf-pl-ziel', text: zielTitel(PL) }), el('div', { class: 'tf-pl-meta', text: (PL.profi ? 'Profi-Modus · ' : '') + PL.N + ' Wochen · ' + P2.tage.length + ' Trainingstage · ' + nf(PL.h0, 1) + ' → ' + nf(Math.max(...PL.W.map((w) => w.basisH || w.h)), 1) + ' h pro Woche' })),
      tageBis != null && tageBis >= 0 ? el('div', { class: 'tf-pl-count' }, el('b', { class: 'num', text: tageBis === 0 ? 'Heute' : nf(tageBis) }), el('small', { text: tageBis === 0 ? 'Renntag' : tageBis === 1 ? 'Tag' : 'Tage' })) : null);
    c.appendChild(kopf);
    // Wochenbalken: Höhe = Stunden, Farbe = Phase
    const maxH = Math.max(...PL.W.map((w) => w.h), 1), N = PL.N;
    const bars = el('div', { class: 'tf-pl-bars', role: 'group', 'aria-label': 'Wochen des Plans' });
    PL.W.forEach((w, i) => {
      const b = el('button', { type: 'button', class: 'tf-pl-bar' + (i === woche ? ' an' : '') + (i === heuteI ? ' heute' : '') + (w.leicht ? ' leicht' : ''), 'aria-label': 'Woche ' + (i + 1) + ', ' + PHASE[w.phase][0] + ', ' + nf(w.h, 1) + ' Stunden', style: '--c:var(--tf-' + PHASE[w.phase][1] + ');--h:' + Math.max(8, Math.round((w.h / maxH) * 100)) + '%' }, el('i'));
      b.addEventListener('click', () => { woche = i; offen = null; renderPlan(); });
      bars.appendChild(b);
    });
    if (N > 30) bars.classList.add('eng');
    c.appendChild(bars);
    const ph = [...new Set(PL.W.map((w) => w.phase))];
    c.appendChild(el('div', { class: 'tf-legend tf-pl-leg' }, ...ph.map((p) => { const i = el('i'); i.style.background = col(PHASE[p][1]); return el('span', null, i, PHASE[p][0]); }), el('span', null, el('i', { class: 'tf-pl-leicht-k' }), 'Entlastung')));
    if (localDate() > plus(PL.W[PL.N - 1].start, 6)) c.appendChild(el('p', { class: 'tf-pl-hinweis' }, dot('green'), 'Dein Plan ist abgeschlossen. Gönn dir ein paar lockere Tage – dann geht es mit einem neuen Plan weiter.'));
    else if (localDate() < PL.start) c.appendChild(el('p', { class: 'tf-pl-hinweis' }, dot('blue'), 'Dein Plan startet am ' + WT_LANG[0] + ', ' + dm(PL.start) + '.'));
    PL.hinweise.forEach((h) => c.appendChild(el('p', { class: 'tf-pl-hinweis' }, dot('blue'), h)));
    return c;
  }
  /* Version 29: Wochenbelastung als Band – je Tag die geplante Belastung (Rahmen) und die erledigte (gefüllt, aus den
     Garmin-Einheiten), die Farbe zeigt die Art des Tages. So sieht man Spitzen und Lücken der Woche auf einen Blick. */
  function lastBand(PL, ES, w) {
    const h = localDate(), bis = plus(w.start, 6), ist = {};
    (T.ui.rowsOf('belastung') || []).forEach((b) => { if (b && b.date >= w.start && b.date <= bis) ist[b.date] = (ist[b.date] || 0) + (+b.tss || 0); });
    const T7 = ES.map((L, d) => {
      const datum = plus(w.start, d), V = L.filter((s) => s.typ !== 'rennen');
      return { d, datum, g: V.length ? Math.round(tagLast(V, w, PL).tss) : 0, e: datum <= h ? Math.round(ist[datum] || 0) : null,
        art: L.some((s) => s.typ === 'rennen') ? 'rennen' : L.some((s) => s.hart === 2) ? 'hart' : L.some((s) => s.lang) ? 'lang' : V.length ? 'locker' : 'frei' };
    });
    const max = Math.max(30, ...T7.map((t) => Math.max(t.g, t.e || 0))), sumG = T7.reduce((a, t) => a + t.g, 0), sumE = T7.reduce((a, t) => a + (t.e || 0), 0);
    // Version 42 (aus V34, Datumsfilter repariert): die laufende Woche im Kontext der vier Wochen davor – nur in der Woche, die heute enthält
    let kontext = null;
    if (w.start <= h && h <= bis) {
      const B = T.ui.rowsOf('belastung') || [], jeTag = {};
      B.forEach((b) => { if (b && /^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) jeTag[b.date] = (jeTag[b.date] || 0) + Math.max(0, +b.tss || 0); });
      const summe = (von, b2) => Object.keys(jeTag).reduce((a, d) => (d >= von && d <= b2 ? a + jeTag[d] : a), 0);
      const l7 = Math.round(summe(plus(h, -6), h)), vw = summe(plus(h, -27), plus(h, -7)) / 3, n7 = B.filter((b) => b && b.date >= plus(h, -6) && b.date <= h).length;
      const delta = vw > 0 ? Math.round((l7 / vw - 1) * 100) : null;
      kontext = el('div', { class: 'tf-pl-last-kontext', id: 'plan-last-kontext', role: 'group', 'aria-label': 'Belastung im Vergleich zu den drei Wochen davor' },
        el('div', { class: 'tf-pl-last-kpi' }, el('small', { text: 'Letzte 7 Tage' }), el('b', { class: 'num', text: l7 + ' TSS' }), el('small', { text: n7 + (n7 === 1 ? ' Einheit' : ' Einheiten') })),
        el('div', { class: 'tf-pl-last-kpi' }, el('small', { text: '3 Wochen davor' }), el('b', { class: 'num', text: Math.round(vw) + ' TSS' }), el('small', { text: 'Schnitt pro Woche' })),
        el('div', { class: 'tf-pl-last-trend' + (delta == null ? ' ohne-basis' : delta > 25 ? ' anstieg' : delta < -25 ? ' rueckgang' : '') },
          el('small', { text: 'Vergleich' }), el('b', { class: 'num', text: delta == null ? 'Noch offen' : (delta > 0 ? '+' : delta < 0 ? '−' : '±') + Math.abs(delta) + ' %' }),
          el('small', { text: delta == null ? 'In den 3 Wochen davor ist keine Belastung aufgezeichnet' : 'gegen den Schnitt der 3 Wochen davor' })));
    }
    return el('div', { class: 'tf-pl-last', id: 'plan-last' },
      el('div', { class: 'tf-pl-last-k' }, el('small', { text: 'Belastung je Tag' }), el('small', { class: 'num', text: 'geplant ' + sumG + ' · erledigt ' + sumE + ' TSS' })),
      el('div', { class: 'tf-pl-last-b', role: 'group', 'aria-label': 'Belastung je Tag – Tag antippen für die Auswertung' },
        ...T7.map((t) => { // Version 49: Spalten sind Knöpfe
          const b = el('button', { type: 'button', class: 'tf-pl-lt ' + t.art + (t.datum === h ? ' heute' : ''), 'data-tag': t.datum, 'aria-label': WT_LANG[t.d] + ', ' + dm(t.datum) + ': geplant ' + t.g + (t.e != null ? ', erledigt ' + t.e : '') + ' Belastungspunkte – Auswertung öffnen' },
            el('span', { class: 'tf-pl-lt-s' }, t.g ? el('i', { class: 'g', style: 'height:' + Math.max(4, Math.round((t.g / max) * 100)) + '%' }) : null, t.e ? el('i', { class: 'e', style: 'height:' + Math.max(4, Math.round((Math.min(t.e, max) / max) * 100)) + '%' }) : null),
            el('small', { text: WT[t.d] }));
          b.addEventListener('click', () => tagBlatt(t.datum));
          return b;
        })),
      el('div', { class: 'tf-legend tf-pl-last-l' }, el('span', null, el('i', { class: 'k-g' }), 'geplant'), el('span', null, el('i', { class: 'k-e' }), 'erledigt'), el('span', null, el('i', { class: 'k-h' }), 'hart'), el('span', null, el('i', { class: 'k-l' }), 'lang')),
      el('p', { class: 'tf-pl-last-tipp', text: 'Tag antippen: was du gemacht hast und was es gebracht hat' }),
      kontext, kontext ? el('p', { class: 'tf-pl-last-hinweis', text: 'Summe der aufgezeichneten Einheiten – keine Verletzungs- oder Überlastungsprognose. Fehlen Aufzeichnungen, fällt die Summe zu niedrig aus.' }) : null);
  }
  function wochenKarte(PL, i) {
    const w = PL.W[i], { ES } = wocheVon(PL, i), c = el('article', { class: 'tf-card tf-pl-woche', id: 'plan-woche' });
    const alle = ES.flat(), minSum = alle.filter((s) => s.typ !== 'rennen').reduce((x, s) => x + s.min, 0), hartMin = alle.filter((s) => s.hart === 2 && s.typ !== 'rennen').reduce((x, s) => x + (s.lang ? 0 : s.min * 0.35), 0);
    const zur = el('button', { type: 'button', class: 'tf-pl-nav', 'aria-label': 'Woche davor', disabled: i === 0 }, svgIco('i-back'));
    const vor = el('button', { type: 'button', class: 'tf-pl-nav', 'aria-label': 'Woche danach', disabled: i === PL.N - 1 }, svgIco('i-chev'));
    zur.addEventListener('click', () => { woche = Math.max(0, i - 1); offen = null; renderPlan(); });
    vor.addEventListener('click', () => { woche = Math.min(PL.N - 1, i + 1); offen = null; renderPlan(); });
    const bis = plus(w.start, 6);
    c.appendChild(el('div', { class: 'tf-pl-wkopf' }, zur, el('div', { class: 'tf-pl-wt' }, el('b', { text: 'Woche ' + (i + 1) + ' · KW ' + kw(w.start) }), el('small', { text: dm(w.start) + '–' + dm(bis) })), vor));
    // Kennzahlen der Woche
    const erledigt = [], geplant = [];
    ES.forEach((L, d) => { const datum = plus(w.start, d); L.forEach((s) => { if (s.typ === 'rennen') return; if (datum <= localDate()) { geplant.push(s); if (status(datum, s, L).ok) erledigt.push(s); } }); });
    c.appendChild(el('div', { class: 'tf-chips tf-pl-chips' },
      el('span', { class: 'tf-chip', style: '--c:var(--tf-' + PHASE[w.phase][1] + ')' }, dot(PHASE[w.phase][1]), PHASE[w.phase][0] + (w.leicht ? ' · Entlastung' : '')),
      el('span', { class: 'tf-chip' }, svgIco('i-clock'), dauer(minSum)),
      el('span', { class: 'tf-chip' }, svgIco('i-list'), alle.filter((s) => s.typ !== 'rennen').length + ' Einheiten'),
      minSum ? el('span', { class: 'tf-chip' }, svgIco('i-gauge'), Math.round(100 - (hartMin / minSum) * 100) + ' % locker') : null,
      geplant.length ? el('span', { class: 'tf-chip tf-pl-ok' }, svgIco('i-check'), erledigt.length + ' von ' + geplant.length + ' erledigt') : null));
    c.appendChild(sicher(() => lastBand(PL, ES, w)) || el('span')); // Version 29: Wochenbelastung als Band
    c.appendChild(el('p', { class: 'tf-note tf-pl-phase', text: w.leicht ? 'Entlastungswoche: etwa ein Drittel weniger, damit die Anpassung der letzten Wochen ankommt.' : PHASE[w.phase][2] }));
    // Tage
    const H = heute();
    const tageBox = el('div', { class: 'tf-pl-tage' + (tauschModus ? ' tf-pl-edit' : '') });
    const WO = wocheVon(PL, i);
    for (let d = 0; d < 7; d++) {
      const datum = plus(w.start, d), L = ES[d], ist = datum === localDate();
      const zeile = el('div', { class: 'tf-pl-tag' + (ist ? ' heute' : '') + (L.length ? '' : ' frei'), 'data-tag': String(d) });
      const tagK = el('button', { type: 'button', class: 'tf-pl-dat-b', 'data-tag': datum, 'aria-label': WT_LANG[d] + ', ' + dm(datum) + ' – Auswertung des Tages öffnen' }, el('small', { text: WT[d] }), el('b', { class: 'num', text: String(+datum.slice(8, 10)) })); // Version 49
      tagK.addEventListener('click', () => tagBlatt(datum));
      const datB = el('div', { class: 'tf-pl-dat' }, tagK);
      // Version 10: Tag verschieben – heute und künftige Tage, nicht den Renntag
      if (datum >= localDate() && !L.some((s) => s.typ === 'rennen')) {
        const mv = el('button', { type: 'button', class: 'tf-pl-mv', 'aria-label': WT_LANG[d] + ' verschieben', title: 'Verschieben' }, svgIco('i-tausch'));
        mv.addEventListener('click', () => tauschBlatt(PL, i, d));
        datB.appendChild(mv);
        if (T.ui.wischen) { T.ui.wischen(zeile, () => tauschBlatt(PL, i, d), { text: 'Verschieben', weit: 84 }); zeile.dataset.wischArt = 'mv'; } // nach rechts wischen = verschieben
      }
      zeile.appendChild(datB);
      const rechts = el('div', { class: 'tf-pl-ein' });
      sicher(() => (window.tfRennen && tfRennen.ankuendigungen ? tfRennen.ankuendigungen(datum) : []).forEach((a) => rechts.appendChild(el('p', { class: 'tf-pl-ank', 'data-ank': String(a.tage) }, svgIco('i-bell'), el('span', null, el('b', { text: a.titel }), ' ' + a.text))))); // Version 45
      sicher(() => { const zh = window.tfGesund && tfGesund.zyklusPlan ? tfGesund.zyklusPlan(datum, L.some((s) => s.hart >= 1 || s.lang || QUAL.includes(s.typ))) : null; if (zh) rechts.appendChild(el('p', { class: 'tf-pl-ank tf-pl-zy', 'data-zyklus': '1' }, svgIco('i-ring'), el('span', null, el('b', { text: zh.titel }), ' ' + zh.text))); }); // Version 63: Tage aus deinem Muster
      if (!L.length) rechts.appendChild(el('div', { class: 'tf-pl-ruhe', text: PL.rennen && datum > PL.P.rdatum && w.phase === 'rennwoche' ? 'Erholung nach dem Rennen' : 'Ruhetag' }));
      L.forEach((s) => {
        const D0 = beschreiben(s, PL, w), k = schluessel(datum, s), st = s.typ === 'rennen' ? { ok: false } : status(datum, s, L), sp = SP[s.sport];
        const V = s.typ === 'rennen' ? { D: D0, min: s.min, an: false, art: null, R: null } : variante(s, D0, datum, PL, w, ist && !st.ok), R = V.R, an = V.an, D = V.D, mn = V.min; // Version 13 · Version 28: deine Wahl gilt
        const bb = st.ok ? null : beinBadge(PL, i, d, s);
        const knopf = el('button', { type: 'button', class: 'tf-pl-e' + (offen === k ? ' auf' : '') + (st.ok ? ' ok' : st.verpasst ? ' verpasst' : ''), 'aria-expanded': String(offen === k), style: '--c:var(--tf-' + sp.farbe + ')' },
          el('span', { class: 'tf-pl-e-i' }, svgIco(s.typ === 'rennen' ? 'i-flag' : s.eigen ? eigenIcon(s.eigen) : sp.icon)),
          el('span', { class: 'tf-pl-e-t' }, el('b', { text: D.titel }), el('small', null, dauer(mn), D.km ? ' · ' + nf(D.km / 1000, 1) + ' km' : '', el('i', { class: 'tf-pl-art', style: 'background:var(--tf-' + (ART_FARBE[D.art] || 'gray') + ')' }), ART_NAME[D.art] || '',
            an ? el('span', { class: 'tf-pl-badge an', text: VAR_BADGE[V.art] || 'Angepasst' }) : null, s.entlastet ? el('span', { class: 'tf-pl-badge an', text: 'Entlastung' }) : null, s.eigen ? el('span', { class: 'tf-pl-badge eigen', text: 'Eigene' }) : null, s.ersetzt ? el('span', { class: 'tf-pl-badge an', text: 'Ersetzt' }) : null, s.wunsch ? el('span', { class: 'tf-pl-badge an tf-pl-badge-wunsch', text: wunschBadge(s) }) : null, s.ausgleich ? el('span', { class: 'tf-pl-badge an', text: 'Ausgleich' }) : null,
            bb ? el('span', { class: 'tf-pl-badge ' + bb.stufe, title: 'Harter oder langer Lauf kurz nach Kraft für die Beine' }, svgIco('i-alert'), ' ' + bb.wann) : null)),
          st.ok ? el('span', { class: 'tf-pl-hak' }, svgIco('i-check')) : (() => { const RF = sicher(() => profil(s, D)); return formVariiert(RF) ? el('span', { class: 'tf-pl-mini' }, formMini(RF, D)) : null; })());
        knopf.addEventListener('click', () => { offen = offen === k ? null : k; renderPlan(); });
        rechts.appendChild(el('div', { class: 'tf-pl-rk' + (s.typ === 'rennen' ? ' ohne-i' : '') }, knopf, s.typ === 'rennen' ? null : warumKnopf(s, datum))); // das Rennen selbst braucht kein Warum // Version 53: das kleine i – warum diese Einheit
        if (s.angepasst != null) {
          const vorher = beschreiben(Object.assign({}, s, { typ: s.vorher, hart: 2, q: true }), PL, w).titel;
          rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-angepasst' }, dot('blue'), el('span', null, 'Angepasst: locker statt ' + vorher + ' – am ' + WT_LANG[s.angepasst] + (s.wegen ? ' steht deine eigene harte Einheit. ' : ' ist schon ein harter Tag. '), T.ui.warum ? T.ui.warum(s.wegen ? 'Du hast daneben eine harte Einheit eingetragen. Zwei harte Tage direkt hintereinander ermüden mehr, als sie bringen – deshalb ist diese Einheit locker. Entfernst du deine Einheit, kommt die geplante zurück.' : 'Nach deinem Tausch lägen zwei harte Tage direkt nebeneinander. Dein Körper braucht dazwischen etwa 48 Stunden, deshalb ist diese Einheit heute locker – die Woche bleibt trotzdem gleich lang.', 'Seiler, Int J Sports Physiol Perform 2010') : null)));
        }
        if (s.rennNah) { // Version 27: Tag vor, nach oder zwei Tage vor einem weiteren Rennen
          const RN = s.rennNah, vt = s.vorher && s.vorher !== s.typ ? sicher(() => beschreiben(Object.assign({}, s, { typ: s.vorher, hart: 2, q: true, rennNah: null }), PL, w).titel) : null, statt = vt ? ' statt ' + vt : '';
          const t = RN.art === 'vortag' ? (RN.prio === 'C' ? 'Vortag von ' + RN.name + ' (Trainingsrennen): locker' + statt + ' – keine Kraft.' : 'Vortag von ' + RN.name + ': kurz und locker mit ein paar Antritten' + statt + ' – keine Kraft.')
            : RN.art === 'danachLang' ? 'Tag nach ' + RN.name + ': Die lange Einheit bleibt – nach einem kurzen Rennen ist das ein klassisches Rennwochenende. Ruhig bleiben, Kohlenhydrate wie immer.'
            : RN.art === 'taper' ? 'Tapering vor ' + RN.name + ': kürzer als sonst, damit du frisch an den Start gehst – die Form bleibt, die Müdigkeit geht.'
            : RN.art === 'erholung1' ? 'Tag nach ' + RN.name + ': höchstens eine halbe Stunde ganz locker – oder frei.'
            : RN.art === 'erholung' ? 'Erholung nach ' + RN.name + ': locker und kurz' + statt + ', keine Kraft – nach einem langen Rennen braucht der Körper ein paar Tage.'
            : RN.art === 'danach' ? 'Tag nach ' + RN.name + ': locker' + statt + (RN.kurz ? '' : ', höchstens eine Stunde') + ', damit sich die Beine erholen.' : 'Zwei Tage vor ' + RN.name + ' (B-Rennen): locker' + statt + ', damit du frisch an den Start gehst.';
          rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-pl-rennnah' }, dot('pink'), el('span', { text: t })));
        }
        if (s.sanft) { // Version 11: sanfte Woche
          const vorher = s.sanft.typ !== s.typ ? beschreiben(s.sanft, PL, w).titel : null;
          rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-angepasst' }, dot('blue'), el('span', null, 'Sanfte Woche: ' + (vorher ? 'locker statt ' + vorher + ', ' : '') + 'etwa zwei Drittel der Zeit. ', T.ui.warum ? T.ui.warum('Nach ein paar Tagen Pause ist die Form noch da – aber Sehnen und Gelenke mögen einen ruhigen Wiedereinstieg. Wer sofort voll einsteigt, riskiert eher Überlastung.', 'Gabbett, Br J Sports Med 2016') : null)));
        }
        const warn = s.hart === 2 && !s.lang && (WO.notizen || []).find((n) => n.art === 'warnung' && n.tag === d);
        if (warn) rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-angepasst' }, dot('orange'), el('span', null, 'Am ' + WT_LANG[warn.neben] + ' ist auch ein harter Tag. Zwei harte Tage hintereinander ermüden mehr – wenn es geht, nimm einen anderen Tag oder mach diese Einheit etwas kürzer. ', T.ui.warum ? T.ui.warum('Du hast diese Einheit selbst hierher gelegt – deshalb ändert die App sie nicht, sondern sagt dir nur Bescheid.') : null)));
        if (V.art === 'leichter' || V.art === 'regen') rechts.appendChild(varBox(V, datum, s, renderPlan)); // Version 28
        else if (R) rechts.appendChild(autoBox(R, datum, s, renderPlan, V.orig)); // Version 13: konkret angepasst
        if (s.wunsch) rechts.appendChild(wunschBox(s, datum, renderPlan, datum >= localDate() && !st.ok)); // Version 49: selbst eingestellt
        if (s.ausgleich) rechts.appendChild(ausgleichBox(s, datum, renderPlan, datum >= localDate() && !st.ok)); // Version 62: Wochen-Ausgleich
        if (s.entlastet) rechts.appendChild(entlastBox(s, datum, renderPlan));
        if (offen === k) rechts.appendChild(detail(s, D, datum, k, st, bb, an, mn));
      });
      (WO.notizen || []).filter((n) => n.art === 'frei' && n.tag === d).forEach((n) => { // Version 17: frei gelassen
        const x = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zurücknehmen');
        x.addEventListener('click', () => { ersatzWeg(n.id); renderPlan(); A().toast('Wieder im Plan'); });
        rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-frei' }, dot('gray'), el('span', null, beschreiben(n.s, PL, w).titel + ' (' + dauer(n.s.min) + ') entfällt' + (n.woche ? ' – diese Woche ohne ' + ERSATZ_NAME[n.s.sport] : '') + '. ', x)));
      });
      const dt = doppelTag(L, w, PL); // Version 13: zwei Einheiten an einem Tag
      if (dt) rechts.appendChild(el('p', { class: 'tf-pl-tf tf-pl-doppel' }, dot(dt.hart ? 'orange' : 'blue'), el('span', null, dt.text + ' ', T.ui.warum ? T.ui.warum('Zwei Einheiten summieren sich: Die zweite beginnt mit leereren Speichern und müden Muskeln. Mit Abstand, Essen dazwischen und der wichtigeren Einheit zuerst bleibt ihr Reiz erhalten.', 'Robineau et al., J Strength Cond Res 2016 · Burke et al., J Sports Sci 2011') : null)));
      zeile.appendChild(rechts);
      tageBox.appendChild(zeile);
    }
    c.appendChild(tageBox);
    const neu = el('button', { type: 'button', class: 'tf-btn tf-pl-plus', id: 'plan-eigen' }, svgIco('i-plus'), ' Einheit hinzufügen'); // Version 15
    neu.addEventListener('click', () => eigenBlatt(PL, i));
    c.appendChild(el('div', { class: 'tf-form-actions tf-pl-plus-a' }, neu, el('small', { text: 'Spontan oder geplant – auch andere Sportarten. Sie zählt in deiner Woche und Belastung mit.' })));
    if (tageBox.querySelector('.tf-pl-mv')) { // Version 48: Verschieben ist ein eigener Modus – im Alltag stehen an den Tagen nur Datum und Einheit
      const tm = el('button', { type: 'button', class: 'tf-btn tf-pl-tm', id: 'plan-tauschen', 'aria-pressed': String(tauschModus) }, svgIco('i-tausch'), el('span', { text: tauschModus ? ' Fertig' : ' Tage verschieben' }));
      const th = el('small', { text: tauschModus ? 'Tippe am Tag auf die Pfeile und wähle den neuen Tag' : 'Einen Tag auf einen anderen legen – oder die Zeile nach rechts wischen' });
      tm.addEventListener('click', () => { tauschModus = !tauschModus; tageBox.classList.toggle('tf-pl-edit', tauschModus); tm.setAttribute('aria-pressed', String(tauschModus)); tm.querySelector('span').textContent = tauschModus ? ' Fertig' : ' Tage verschieben'; th.textContent = tauschModus ? 'Tippe am Tag auf die Pfeile und wähle den neuen Tag' : 'Einen Tag auf einen anderen legen – oder die Zeile nach rechts wischen'; if (tauschModus) { const erster = tageBox.querySelector('.tf-pl-mv'); if (erster) erster.scrollIntoView({ block: 'center', behavior: (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth' }); } });
      c.appendChild(el('div', { class: 'tf-form-actions tf-pl-plus-a tf-pl-tm-a' }, tm, th));
    }
    if (i === wocheIndex(PL, localDate()) && window.tfSteuerung && tfSteuerung.wasWaere) { // Version 13
      const ww = el('button', { type: 'button', class: 'tf-btn tf-pl-ww', id: 'plan-waswaere' }, svgIco('i-wave'), ' Was wäre, wenn …?');
      ww.addEventListener('click', () => tfSteuerung.wasWaere());
      c.appendChild(el('div', { class: 'tf-form-actions tf-pl-ww-a' }, ww, el('small', { text: 'Einheit verschieben und sehen, wie frisch du am Wochenende bist' })));
    }
    // Version 10: Verschiebungen dieser Woche – mit Zurücknehmen
    if (WO.tausch && WO.tausch.length) {
      const L = el('div', { class: 'tf-pl-tl' }, el('b', { text: 'Verschoben in dieser Woche' }));
      WO.tausch.forEach((t) => {
        const x = el('button', { type: 'button', class: 'tf-gym-link' }, t.bis ? 'Zurücknehmen' : 'Ab dieser Woche nicht mehr');
        x.addEventListener('click', () => { tauschWeg(t, PL, i); renderPlan(); A().toast('Zurückgenommen'); });
        L.appendChild(el('p', { class: 'tf-pl-tl-z' }, svgIco('i-tausch'), el('span', null, WT[t.von] + ' ↔ ' + WT[t.nach] + (t.bis ? ' · nur diese Woche' : ' · jede Woche seit ' + dm(t.ab)) + ' ', x)));
      });
      c.appendChild(L);
    }
    if (H && (H.ampel === 'rot') && i === wocheIndex(PL, localDate())) c.appendChild(el('p', { class: 'tf-note', text: 'Gesteuert nach Tune: An Tagen mit niedriger HRV locker zu bleiben, brachte in Studien gleich gute oder bessere Fortschritte als starre Pläne (Kiviniemi et al. 2007; Javaloyes et al. 2019).' }));
    return c;
  }
  function entlastBox(s, datum, neuZeichnen) { // Version 13
    const vorher = (s.entlastet || []).map((x) => x.titel || (SP[x.sport] ? SP[x.sport].name : x.sport)).filter(Boolean);
    const PL = planJetzt(), i = wocheIndex(PL, datum), w = i == null ? null : PL.W[i];
    const namen = w ? (s.entlastet || []).map((x) => beschreiben(x, PL, w).titel) : vorher;
    const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zurücknehmen');
    b.addEventListener('click', (e) => { e.stopPropagation(); entlasten(datum, false); A().toast('Entlastungstag zurückgenommen'); neuZeichnen(); });
    return el('p', { class: 'tf-pl-tf tf-pl-angepasst' }, dot('blue'), el('span', null, 'Entlastungstag: statt ' + (namen.length ? namen.join(' + ') : 'des Geplanten') + ' nur ' + s.min + ' min ganz locker – oder frei. ', T.ui.warum ? T.ui.warum('Dein Tune ist mehrere Tage gefallen, während die Last hoch war. Ein Tag Pause jetzt verhindert, dass aus der Ermüdung eine Woche wird.', 'Meeusen et al., Med Sci Sports Exerc 2013') : null, ' ', b));
  }
  /* Version 50: „Dein Workout“ – die Übungen, die das Gym für diese Kraft-Einheit baut (mit allem, was du geändert hast),
     stehen direkt in der Einheit. Darunter der Weg, sie anzupassen: Schwerpunkt, Länge, Übungen. */
  function workoutKarte(s, datum, kann, neuZeichnen) {
    if (s.sport !== 'kraft' || !window.tfGym || !tfGym.vorschau) return null;
    const PL = planJetzt(), i = wocheIndex(PL, datum), w = i == null ? null : PL.W[i]; if (!w) return null;
    const V = sicher(() => tfGym.vorschau(gymAuftrag(s, w, PL))); if (!V || !V.liste.length) return null;
    const n = V.liste.length, karte = el('div', { class: 'tf-pl-wo', id: 'plan-workout' });
    karte.append(el('div', { class: 'tf-pl-wo-k' }, el('b', { text: 'Dein Workout' }), el('small', { text: n + (n === 1 ? ' Übung' : ' Übungen') + ' · ' + V.ziel })),
      el('ol', { class: 'tf-pl-wo-l' }, ...V.liste.map((f) => el('li', null, el('span', { text: f.name }), el('small', null, f.plus ? el('i', { text: 'dazu' }) : f.getauscht ? el('i', { text: 'statt ' + f.von }) : null, (f.plus || f.getauscht ? ' · ' : '') + f.text)))));
    if (V.weg && V.weg.length) karte.append(el('p', { class: 'tf-pl-wo-weg', text: 'Herausgenommen: ' + V.weg.map((f) => f.name).join(', ') }));
    if (kann) {
      const a = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', id: 'plan-anpassen' }, svgIco('i-sliders'), ' Workout anpassen');
      a.addEventListener('click', (e) => { e.stopPropagation(); anpassBlatt(s, datum, neuZeichnen, { eigen: true }); });
      karte.append(el('div', { class: 'tf-form-actions tf-pl-wo-a' }, a), el('small', { class: 'tf-pl-wo-n', text: 'Schwerpunkt, Länge und jede Übung: tauschen, herausnehmen, dazunehmen' }));
    }
    return karte;
  }
  /* ---------- Version 61: Läufe auf dem Laufband – eine Stufe (km/h) für jeden Abschnitt ----------
     Aus den Schwellen im Profil: locker = Tempo der ersten Schwelle + 30 s/km, sehr locker und Trabpausen + 60 s/km, mittel
     und zügig zwischen beiden Schwellen, Schwelle = Schwellentempo, knapp darunter + 8 s/km, hart (Intervalle) = Schwellentempo
     × 1,08 (bei Daniels liegt das I-Tempo etwa 8 % über dem T-Tempo), Renntempo wie im Rennrechner. Stufe = km/h auf dem
     Display; Steigung 1 % gleicht den fehlenden Fahrtwind aus. Je geplanter Einheit merkt sich P.band, ob sie aufs Laufband
     geht (60 Tage). */
  function bandAn(datum, s) { laden(); return !!(P && P.band && P.band[schluessel(datum, s)]); }
  function bandSetzen(datum, s, an) {
    laden(); if (!P) return;
    const B = Object.assign({}, P.band || {}), grenze = plus(localDate(), -60);
    if (an) B[schluessel(datum, s)] = 1; else delete B[schluessel(datum, s)];
    Object.keys(B).forEach((x) => { if (x.slice(0, 10) < grenze) delete B[x]; });
    if (Object.keys(B).length) P.band = B; else delete P.band;
    speichern(true);
  }
  const kmhVon = (pace) => (pace > 0 ? 3600 / pace : null);
  const stufeTxt = (v) => 'Stufe ' + nf(Math.round(v * 10) / 10, 1);
  function bandStufen(s, D, PL) {
    if (!s || s.sport !== 'laufen' || !D || !Array.isArray(D.bau)) return null;
    const a = athlet(), vt1 = +a.vt1_pace_s_km, vt2 = +a.vt2_pace_s_km; if (!(vt1 > 150 && vt2 > 120 && vt1 < 900)) return null;
    const std = new Set(a.standard || []), richt = std.has('vt1_pace_s_km') || std.has('vt2_pace_s_km');
    const v = { reg: kmhVon(vt1 + 60), locker: kmhVon(vt1 + 30), mittel: kmhVon((vt2 + 15 + vt1) / 2), schwelle: kmhVon(vt2), knapp: kmhVon(vt2 + 8), hart: kmhVon(vt2) * 1.08 };
    const leg = PL && PL.item && Array.isArray(PL.item.legs) ? PL.item.legs.find((l) => l.typ === 'run') : null;
    v.renn = leg && Array.isArray(leg.band) ? kmhVon((leg.ref === 'vt1' ? vt1 : vt2) / ((leg.band[0] + leg.band[1]) / 2)) : v.mittel;
    if (D.ablauf && BK()) return { zeilen: BK().band(D.ablauf), haupt: null, locker: v.locker, richt }; // Version 70
    const haupt = { schwelle: v.schwelle, hart: v.hart, renn: v.renn, mittel: v.mittel }[D.art] || null; // Test: nach Gefühl
    const loc = s.typ === 'regeneration' ? v.reg : v.locker;
    const zeilen = D.bau.map((t) => {
      const x = String(t), pause = /dazwischen[^.]*(locker|trab)/i.test(x) ? v.reg : null;
      if (/Lauf-ABC/i.test(x)) return { t: x, hinweis: 'Lauf-ABC neben dem Band' };
      if (/bergauf|Hügel/i.test(x)) return { t: x, stufe: v.locker, hinweis: 'Steigung 5–8 % einstellen, kräftig nach Gefühl – die Pausen bei 1 %' };
      if (/^Direkt nach/i.test(x)) return { t: x };
      if (D.art === 'test' && /so schnell/i.test(x)) return { t: x, hinweis: 'Nach Gefühl – und die Stufe merken' };
      if (/knapp unter der Schwelle/i.test(x)) return { t: x, stufe: v.knapp };
      if (/Renntempo/i.test(x)) return { t: x, stufe: v.renn, pause, danach: /dann[^.]*(austraben|auslaufen)/i.test(x) ? loc : null };
      const steig = 'Steigerungen: 20 s um 3–4 Stufen höher, dann zurück' + (/gehen/i.test(x) ? ' – zum Gehen Stufe 5–6' : '');
      if (/×|am Stück|an der Schwelle/.test(x) && haupt) return { t: x, stufe: haupt, pause, hinweis: /Steigerung/i.test(x) ? steig : null };
      if (/zügig/i.test(x)) return { t: x, stufe: v.mittel };
      if (/gehen/i.test(x) && /laufen/i.test(x)) return { t: x, stufe: loc, hinweis: 'Gehen bei Stufe 5–6' };
      if (/Steigerung/i.test(x)) return { t: x, stufe: loc, hinweis: steig };
      if (/sehr locker/i.test(x)) return { t: x, stufe: v.reg };
      return { t: x, stufe: loc };
    });
    return { zeilen, haupt, locker: loc, richt };
  }
  function bandZuletzt() { // die letzten Stufen, die du auf dem Laufband eingetragen hast (Analyse einer Einheit)
    const k = A().state.rechner && A().state.rechner.korrektur; if (!k || typeof k !== 'object') return null;
    const L = Object.values(k).filter((x) => x && x.band === 1 && (+x.sl || +x.sh) && /^\d{4}-\d\d-\d\d$/.test(x.d || '')).sort((x, y) => (x.d < y.d ? 1 : -1));
    return L[0] || null;
  }
  function bandBox(BS) {
    const Z = bandZuletzt(), L = [];
    L.push(el('p', null, el('b', { text: 'Auf dem Laufband: ' }), 'Stufe = km/h auf dem Display. Stell 1 % Steigung ein – so kostet das Band etwa so viel Kraft wie draußen (Jones & Doust, J Sports Sci 1996). Vor jeder Wiederholung kurz hochstellen – das Band braucht ein paar Sekunden.'));
    if (Z) L.push(el('p', { class: 'num', id: 'plan-band-zuletzt' }, el('b', { text: 'Letztes Mal (' + Z.d.slice(8, 10) + '.' + Z.d.slice(5, 7) + '.): ' }), [+Z.sl ? 'locker ' + nf(+Z.sl, 1) : '', +Z.sh ? 'Hauptteil ' + nf(+Z.sh, 1) : ''].filter(Boolean).join(' · ')));
    L.push(el('p', { class: 'tf-pl-band-q', text: (BS.richt ? 'Richtwerte aus Standardschwellen – mit deinen Schwellen im Athletenprofil passen die Stufen zu dir. ' : 'Aus deinen Schwellen im Profil: ') + 'locker = Tempo der ersten Schwelle + 30 s/km, Pausen + 60 s/km, Intervalle 8 % schneller als das Schwellentempo (Daniels, Daniels’ Running Formula 2014). Fühlt es sich falsch an, gilt das Gefühl.' }));
    return el('div', { class: 'tf-pl-band', id: 'plan-band-box' }, ...L);
  }
  function detail(s, D, datum, k, st, bb, an, mn) { // an (Version 50): „Leichter“ oder „Nur Regeneration“ gilt – dann zeigt die Einheit nicht das volle Workout · mn (Version 70): die Dauer, die gerade gilt
    const box = el('div', { class: 'tf-pl-d' });
    const IF = datum <= plus(localDate(), 1) ? beinHinweis(datum, [s]) : null;
    if (IF) box.appendChild(IF);
    else if (bb && !bb.echt) box.appendChild(el('p', { class: 'tf-pl-tf tf-pl-bein' }, dot(bb.stufe === 'warnung' ? 'orange' : 'yellow'), el('span', { text: (bb.wann === '24 h nach Beintag' ? 'Am Vortag' : 'Zwei Tage vorher') + ' steht Kraft für die Beine. Schwere Beinsätze verschlechtern die Laufökonomie bis etwa 48 Stunden – leg die Kraft lieber direkt nach diesen Lauf (gleicher Tag, danach) oder auf einen lockeren Tag. Tippe beim Krafttag auf „Verschieben“.' })));
    const RF = sicher(() => profil(s, D)); if (formVariiert(RF)) box.appendChild(el('div', { class: 'tf-form-box' }, formChart(RF, D, s)));
    const kannWo = kannWunsch(s) && datum >= localDate() && !st.ok && s.typ !== 'test';
    const WK = s.sport === 'kraft' && !st.ok && !an ? sicher(() => workoutKarte(s, datum, kannWo, renderPlan)) : null; // Version 50
    const BAND = s.sport === 'laufen' && s.typ !== 'rennen' && (!s.eigen || !!D.ablauf) ? bandAn(datum, s) : null; // Version 61: auf dem Laufband?
    const BS = BAND ? sicher(() => bandStufen(s, D, planJetzt())) : null;
    if (BS) box.appendChild(el('ol', { class: 'tf-steps tf-pl-bau tf-pl-bau-band' }, ...BS.zeilen.map((z) => el('li', null, el('span', { text: z.t }),
      z.stufe || z.hinweis ? el('span', { class: 'tf-pl-stufe' }, z.stufe ? el('b', { class: 'num', text: stufeTxt(z.stufe) + (z.pause ? ' · Pause ' + nf(Math.round(z.pause * 10) / 10, 1) : '') + (z.danach ? ' · danach ' + nf(Math.round(z.danach * 10) / 10, 1) : '') }) : null,
        z.stufe ? el('small', { class: 'num', text: mmss(Math.round(3600 / z.stufe)) + ' /km' }) : null, z.hinweis ? el('small', { text: z.hinweis }) : null) : null))));
    else box.appendChild(el('ol', { class: 'tf-steps tf-pl-bau' }, ...(WK && D.bauKurz ? D.bauKurz : D.bau).map((t) => el('li', { text: t })))); // neben der Übungsliste genügt der kurze Ablauf
    if (BAND !== null) {
      const cb = el('input', { type: 'checkbox', id: 'plan-band' }); cb.checked = !!BAND;
      cb.addEventListener('change', () => { bandSetzen(datum, s, cb.checked); renderPlan(); });
      box.appendChild(el('label', { class: 'tf-switch tf-pl-band-sw' }, cb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Auf dem Laufband', el('small', { text: BAND ? 'Die Stufe steht bei jedem Abschnitt' : 'Zeigt die Stufe (km/h) für jeden Abschnitt' }))));
      if (BS) box.appendChild(bandBox(BS));
      else if (BAND) box.appendChild(el('p', { class: 'tf-pl-band-q', text: 'Für die Stufen braucht Dreiklang deine Schwellen-Tempos – trag sie im Athletenprofil ein.' }));
    }
    if (WK) box.appendChild(WK);
    if (D.fuehl || D.ziele.length) box.appendChild(el('div', { class: 'tf-pl-ziel-box' }, el('small', { text: 'Zielbereich' }), D.ziele.length ? el('b', { text: D.ziele.join(' · ') }) : null, D.fuehl ? el('span', { text: D.fuehl }) : null));
    if (D.tipp) box.appendChild(el('p', { class: 'tf-pl-tipp' }, svgIco('i-drop'), D.tipp));
    if (s.sport === 'laufen' && !s.eigen && !st.ok && window.tfEinheit && tfEinheit.technikTeil) { // Version 62: Aufwärmen und Hinweise für deinen Technik-Schwerpunkt – passend zu dem, was heute gilt (nichts bei Regeneration)
      const sT = !an ? s : /Regeneration/.test(D.titel || '') ? null : Object.assign({}, s, D.art === 'locker' ? { typ: 'locker', hart: 0, lang: false } : {});
      const tt = sT ? sicher(() => tfEinheit.technikTeil(sT, datum)) : null; if (tt) box.appendChild(tt);
    }
    if (D.warum) { // Version 53: dazu der Weg zum ganzen Warum – Länge, Woche, Rennen
      const mehr = el('button', { type: 'button', class: 'tf-gym-link tf-pl-warum-mehr' }, 'Warum diese Einheit', svgIco('i-chev'));
      mehr.addEventListener('click', (e) => { e.stopPropagation(); warumBlatt(s, datum, { D }); });
      box.appendChild(el('p', { class: 'tf-pl-warum' }, el('b', { text: 'Warum: ' }), D.warum, ' ', mehr));
    }
    if (D.quelle) box.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: D.quelle })));
    if (s.sport === 'kraft' && st.ok && window.tfGym && tfGym.sitzungen) { // Version 47: was du gemacht hast – mit Gewicht und Wiederholungen
      const SL = sicher(() => tfGym.sitzungen(datum)) || [];
      if (SL.length) box.insertBefore(el('div', { class: 'tf-pl-sitz' }, el('small', { class: 'tf-augenbraue', text: 'Dein Workout' }), ...SL.map((e) => tfGym.sitzungBlock(e))), box.firstChild);
    }
    const akt = el('div', { class: 'tf-form-actions' });
    if (D.link) { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, D.link.text); b.addEventListener('click', () => { if (D.link.fn) D.link.fn(datum >= localDate() && !st.ok ? datum : null); T.geh(D.link.ziel); }); akt.appendChild(b); } // Version 50: mit Tag – Änderungen im Workout stehen danach im Plan
    if (s.eigen) { // Version 15: was die eigene Einheit zählt
      const PL = planJetzt(), i = wocheIndex(PL, datum), l = i == null ? null : lastVon(s, PL.W[i], PL);
      if (l) box.appendChild(el('p', { class: 'tf-pl-tf tf-pl-eigen-n' }, dot('blue'), el('span', { text: 'Eigene Einheit – zählt mit etwa ' + l.tss + ' Belastungspunkten (TSS)' + (st.ok ? (st.quelle === 'du' ? ' in Fitness, Ermüdung und Form, geschätzt aus Dauer und Intensität.' : '. Deine Uhr hat sie aufgezeichnet – gezählt wird die Messung.') : ' in deiner Woche und der Prognose. Hakst du sie ab, zählt sie auch in Fitness und Form.') })));
    }
    if (s.ersetzt) { // Version 17: was vorher hier stand
      const PL = planJetzt(), i = wocheIndex(PL, datum), w = i == null ? null : PL.W[i];
      const o = vorErsatz(s);
      const x = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zurücknehmen');
      x.addEventListener('click', () => { ersatzWeg(s.ersetzt.id); offen = null; renderPlan(); A().toast('Wieder ' + ERSATZ_NAME[o.sport]); });
      box.appendChild(el('p', { class: 'tf-pl-tf tf-pl-eigen-n' }, dot('blue'), el('span', null, 'Statt ' + (w ? beschreiben(o, PL, w).titel : ERSATZ_NAME[o.sport]) + ' (' + dauer(o.min) + ')' + (s.ersetzt.woche ? ' – diese Woche alle ' + ERSATZ_NAME[o.sport] + '-Einheiten. ' : ' – nur diese Einheit. '), x)));
    }
    /* Version 70: vorn steht, was man an der Einheit am häufigsten tut – bearbeiten, drucken, abhaken, anpassen. Alles andere
       (Sportart ändern, Zwift, Vorlage, teilen, entfernen) liegt unter „Mehr“ */
    const kommt = datum >= localDate() && !st.ok, mehrL = [], dazu = (text, icon, id, fn, cls) => { const x = el('button', { type: 'button', class: 'tf-btn' + (cls ? ' ' + cls : ''), id: id || null }, icon ? svgIco(icon) : null, (icon ? ' ' : '') + text); x.addEventListener('click', fn); akt.appendChild(x); return x; };
    if (s.typ !== 'rennen') {
      const AU = kannAblauf(s) && !!BK();
      if (AU) {
        dazu(datum >= localDate() ? 'Bearbeiten' : 'Noch einmal', datum >= localDate() ? 'i-edit' : 'i-sync', 'plan-bearbeiten-e', () => ablaufBearbeiten(s, datum, D, mn), kommt ? 'tf-btn-primary' : '');
        dazu('Drucken', 'i-print', 'plan-drucken', () => { const E = einheitAus(s, datum, D, mn); if (E) BK().druck(E, datum); });
      }
      dazu(st.ok ? 'Nicht erledigt' : 'Als erledigt markieren', null, null, () => { if (s.eigen) eigenErledigt(s.eigen.id, st.ok ? 0 : 1); else { P.erledigt[k] = st.ok ? 0 : 1; speichern(); } renderPlan(); });
      if (ersetzbar(s) && kommt) dazu(WK && kannWo ? 'Umfang anpassen' : 'Anpassen', 'i-sliders', WK && kannWo ? 'plan-leichter' : 'plan-anpassen', () => anpassBlatt(s, datum, renderPlan)); // Version 28: leichter, nur Regeneration oder pausieren · Version 62: der Regler · Version 50: Bei Kraft steht „Workout anpassen“ schon an der Übungsliste
      if (ersetzbar(s) && datum >= localDate()) mehrL.push(['plan-ersetzen', 'i-shuffle', 'Sportart ändern', 'Nur diese Einheit oder die ganze Woche', () => { const PL = planJetzt(), i = wocheIndex(PL, datum); if (i != null) ersatzBlatt(PL, i, datum, s); }]); // Version 17
      if (AU) {
        if (s.sport === 'rad') mehrL.push(['plan-zwift', 'i-download', 'Für Zwift (.zwo)', 'Die Rolle stellt die Watt selbst ein', () => { const E = einheitAus(s, datum, D, mn); if (E) BK().zwift(E, datum); }]);
        mehrL.push(['plan-vorlage', 'i-merken', 'Als Vorlage sichern', 'Steht danach im Trainingskatalog', () => { const E = einheitAus(s, datum, D, mn), v = E ? BK().vorlageNeu(E) : null; if (v) A().toast('Als Vorlage gesichert', 5000, { text: 'Ansehen', fn: () => T.geh('training/bibliothek/v-' + v.id) }); }]);
      }
      if (window.tfTeilen) mehrL.push(['plan-teilen', 'i-share', 'Als Bild teilen', '', () => tfTeilen.einheit(s, D, datum)]); // Version 20
      if (s.eigen) mehrL.push(['plan-entfernen', 'i-trash', 'Entfernen', 'Die Einheit verschwindet aus dem Plan', () => { const x = Object.assign({}, s.eigen), e = BK() ? BK().einheit(wunschKey(datum, s)) : null; eigenWeg(x.id); offen = null; renderPlan(); A().toast('Eigene Einheit entfernt', 6000, { text: 'Rückgängig', fn: () => { P.extra = eigenSauber((P.extra || []).concat(x)); speichern(true); if (e) BK().einheitSetzen(wunschKey(datum, s), e); renderPlan(); } }); }, true]);
      if (mehrL.length) dazu('Mehr', 'i-list', 'plan-mehr', () => zeilenBlatt('Mehr', String(D.titel).replace(/[.!]$/, ''), mehrL), 'tf-btn-plain');
      if (st.ok && st.quelle === 'garmin') {
        box.appendChild(el('p', { class: 'tf-note', text: 'Erledigt laut Garmin: ' + st.min + ' min ' + SP[s.sport].name + ' am ' + dm(datum) + '.' }));
        const id = window.tfEinheit && tfEinheit.zuPlan ? sicher(() => tfEinheit.zuPlan(datum, s.sport)) : null; // Version 25: zur Analyse der gemessenen Einheit
        if (id) { const an = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-pl-analyse' }, svgIco('i-wave'), ' Analyse ansehen'); an.addEventListener('click', (e) => { e.stopPropagation(); T.geh('heute/einheit/' + id); }); box.appendChild(an); }
      }
    }
    box.appendChild(akt);
    return box;
  }
  /* ---------- Version 49: Tagesauswertung ----------
     Ein Tipp auf einen Tag – im Belastungsband oder auf das Datum der Tageszeile – zeigt, was an diesem Tag war: geplant
     gegen gemacht (Zeit, Belastung, Einheiten), ein Urteil in einem Satz, jede aufgezeichnete Einheit mit Einschätzung,
     Hauptreiz und Soll/Ist, dein Workout aus dem Gym, die Wirkung auf Fitness, Ermüdung und Form und – sobald die Nacht
     danach vorliegt – wie du den Tag verkraftet hast. Kommende Tage zeigen den Plan mit der erwarteten Belastung.
     Fitness, Ermüdung und Form sind ein Rechenmodell aus der Belastung (Banister et al. 1975): eine Schätzung, kein Messwert.
     Ein Tag über deinem Fitness-Wert (CTL, der gewichtete Schnitt der letzten Wochen) hebt ihn, ein Tag darunter senkt ihn. */
  const vz = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), d == null ? 1 : d);
  function tagUrteil(art, plan, ist, gTss, eTss, befunde, rennen) { // → { farbe, kurz, text } · rennen: Name des Rennens an diesem Tag
    if (rennen) return { farbe: 'pink', kurz: 'Renntag', text: art === 'kommt' ? rennen + ' – die Auswertung steht hier, sobald das Rennen gelaufen ist.' : art === 'heute' && !ist.length ? rennen + ' ist heute.' : ist.length ? rennen + ' – ' + (ist.length === 1 ? 'eine Aufzeichnung' : ist.length + ' Aufzeichnungen') + ', zusammen ' + eTss + ' Belastungspunkte. Die Analyse steht unten.' : 'Für ' + rennen + ' liegt keine Aufzeichnung vor.' };
    const n = plan.length, ok = plan.filter((p) => p.st.ok).length, offen = plan.filter((p) => !p.st.ok).map((p) => p.titel);
    if (art === 'kommt') return n ? { farbe: 'blue', kurz: n === 1 ? 'Eine Einheit geplant' : n + ' Einheiten geplant', text: 'Erwartete Belastung: etwa ' + gTss + ' Punkte. Die Auswertung steht hier, sobald der Tag gelaufen ist.' } : { farbe: 'gray', kurz: 'Ruhetag geplant', text: 'Kein Training vorgesehen – an freien Tagen kommt die Anpassung an.' };
    if (!n) return ist.length ? { farbe: 'blue', kurz: 'Zusätzlich trainiert', text: 'Geplant war ein Ruhetag. ' + (ist.length === 1 ? 'Die Einheit zählt' : 'Die Einheiten zählen') + ' mit ' + eTss + ' Belastungspunkten in deine Woche.' } : { farbe: 'green', kurz: art === 'heute' ? 'Ruhetag' : 'Ruhetag wie geplant', text: 'Kein Training geplant, keines aufgezeichnet. An freien Tagen kommt die Anpassung an.' };
    if (art === 'heute' && offen.length) return { farbe: 'blue', kurz: ok ? ok + ' von ' + n + ' erledigt' : 'Noch offen', text: 'Offen: ' + liste(offen) + '.' };
    if (!ok) return ist.length ? { farbe: 'yellow', kurz: 'Anders als geplant', text: 'Geplant war ' + liste(offen) + ' – aufgezeichnet ist etwas anderes. Es zählt mit ' + eTss + ' Belastungspunkten in deine Woche.' }
      : { farbe: 'gray', kurz: 'Ausgefallen', text: 'Geplant war ' + liste(offen) + '. Ein einzelner ausgefallener Tag kostet keine messbare Form – die Ausdauer sinkt erst nach etwa zwei Wochen ohne Training.', quelle: 'Coyle et al., J Appl Physiol 1984 · Mujika & Padilla, Sports Med 2000' };
    if (ok < n) return { farbe: 'yellow', kurz: ok + ' von ' + n + ' Einheiten', text: 'Nicht gemacht: ' + liste(offen) + '.' };
    const im = befunde.filter((f) => f.geplant), dazu = befunde.length - im.length, gelb = im.find((f) => f.farbe === 'yellow'), anders = im.filter((f) => !/^(Genau wie geplant|Plan erfüllt)$/.test(f.kurz));
    const last = gTss >= 20 && eTss > 0 ? eTss / gTss : 1, lastTxt = last > 1.3 ? ' Die Belastung lag ' + Math.round((last - 1) * 100) + ' % über dem Plan.' : last < 0.7 ? ' Die Belastung lag ' + Math.round((1 - last) * 100) + ' % unter dem Plan.' : '';
    const dazuTxt = dazu ? (dazu === 1 ? ' Dazu kam eine ungeplante Einheit.' : ' Dazu kamen ' + dazu + ' ungeplante Einheiten.') : '';
    if (gelb) return { farbe: 'yellow', kurz: 'Gemacht – nicht ganz wie geplant', text: gelb.kurz + ': ' + gelb.text + dazuTxt + lastTxt };
    const mehr = dazu > 0 || last > 1.3;
    return { farbe: mehr ? 'blue' : 'green', kurz: mehr ? 'Plan erfüllt – und mehr' : 'Plan erfüllt', text: (n === 1 ? 'Die geplante Einheit ist gemacht' : 'Alle ' + n + ' geplanten Einheiten sind gemacht') + (im.length && !anders.length ? ' – Dauer und Reiz passen.' : anders.length ? ' – ' + anders.map((f) => f.kurz.charAt(0).toLowerCase() + f.kurz.slice(1)).join(', ') + '.' : '.') + dazuTxt + lastTxt };
  }
  function tagWirkung(datum, art) { // Fitness, Ermüdung, Form – aus dem Rechenmodell; null, wenn für den Tag nichts gerechnet ist
    const PM = rowsOf('pmc') || [], pm = PM.find((r) => r && r.date === datum), vor = PM.find((r) => r && r.date === plus(datum, -1));
    if (!pm || pm.ctl == null || pm.atl == null) return null;
    const tss = Math.round(+pm.tss || 0), c0 = vor && vor.ctl != null ? vor.ctl : pm.ctl, dC = vor && vor.ctl != null ? pm.ctl - vor.ctl : null, dA = vor && vor.atl != null ? pm.atl - vor.atl : null, form = pm.ctl - pm.atl;
    const schnitt = 'deinem Fitness-Wert (CTL ' + nf(c0, 0) + ' – der gewichtete Schnitt deiner letzten Wochen)';
    const satz = tss <= 0 ? 'Kein Training: Die Ermüdung fällt schneller als die Fitness – deine Form steigt.'
      : tss >= c0 * 1.5 ? tss + ' Belastungspunkte – deutlich über ' + schnitt + '. Der Tag baut auf: Die Fitness steigt' + (form < -10 ? ', die Ermüdung noch mehr – danach braucht es lockere Tage.' : '.')
        : tss > c0 ? tss + ' Belastungspunkte – über ' + schnitt + '. Der Tag baut auf: Die Fitness steigt.'
          : tss >= c0 * 0.5 ? tss + ' Belastungspunkte – etwas unter ' + schnitt + '. Der Tag hält die Fitness fast, baut aber nicht auf – so sehen lockere Tage aus.'
            : tss + ' Belastungspunkte – weit unter ' + schnitt + '. Ein Erholungstag: Die Fitness sinkt minimal, die Form steigt.';
    const formTxt = form >= 15 ? 'sehr frisch' : form >= 5 ? 'frisch' : form >= -10 ? 'ausgeglichen' : form >= -25 ? 'hart trainiert' : 'sehr müde';
    const kachel = (name, wert, sub) => el('div', null, el('small', { text: name }), el('b', { class: 'num', text: wert }), el('em', { text: sub }));
    return el('section', { class: 'tf-tg-teil', id: 'tag-wirkung' }, el('h3', { class: 'tf-tg-h', text: 'Wirkung auf Fitness und Form' }),
      el('p', { class: 'tf-tg-satz', text: satz + (art === 'heute' ? ' Stand jetzt – kommt heute noch etwas dazu, ändert sich das.' : '') }),
      el('div', { class: 'tf-tg-kz' },
        kachel('Fitness', nf(pm.ctl, 1), dC == null ? 'Schnitt der Wochen' : vz(dC) + ' zum Vortag'),
        kachel('Ermüdung', nf(pm.atl, 1), dA == null ? 'letzte 7 Tage' : vz(dA) + ' zum Vortag'),
        kachel('Form danach', vz(form), formTxt)),
      el('p', { class: 'tf-note', text: 'Ein Rechenmodell aus Dauer und Intensität deiner Einheiten (CTL, ATL und TSB) – eine Schätzung, kein Messwert. Es kennt weder Schlaf noch Stress.' }),
      el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Banister et al., Aust J Sports Med 1975 · Allen & Coggan 2010' })));
  }
  function tagBlatt(datum) {
    laden(); if (!P || !window.tfWissen || !tfWissen.blatt) return;
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return;
    const w = PL.W[i], L = wocheVon(PL, i).ES[wt(datum)] || [], h0 = localDate(), art = datum < h0 ? 'war' : datum === h0 ? 'heute' : 'kommt';
    const EI = window.tfEinheit, ist = art !== 'kommt' && EI && EI.tagesListe ? sicher(() => EI.tagesListe(datum)) || [] : [];
    const plan = L.filter((s) => s.typ !== 'rennen').map((s) => { // geplant – so, wie es für den Tag galt (deine Einstellung, „Leichter“, Anpassung nach dem Tune)
      const D0 = beschreiben(s, PL, w), st = status(datum, s, L), V = variante(s, D0, datum, PL, w, art === 'heute' && !st.ok);
      return { s, D: V.D, min: V.min, st, k: schluessel(datum, s), titel: String(V.D.titel).replace(/[.!]$/, '') };
    });
    const rennen = L.find((s) => s.typ === 'rennen');
    const gMin = plan.reduce((a, p) => a + p.min, 0), gTss = Math.round(tagLast(L.filter((s) => s.typ !== 'rennen'), w, PL).tss);
    const eMin = Math.round(ist.reduce((a, E) => a + (+E.min || 0), 0)), eTss = Math.round((rowsOf('belastung') || []).reduce((a, b) => (b && b.date === datum ? a + (+b.tss || 0) : a), 0));
    const befunde = ist.map((E) => { const f = EI.befund ? sicher(() => EI.befund(E)) : null; return f ? Object.assign({ geplant: !!(E.plan && E.plan.e) }, f) : null; }).filter(Boolean);
    const U = tagUrteil(art, plan, ist, gTss, eTss, befunde, rennen ? String(beschreiben(rennen, PL, w).titel) : null), er = (rowsOf('erholung') || []).find((r) => r && r.date === datum);
    // Kopf: blättern von Tag zu Tag
    const blaettern = (n, vorn) => {
      const d = plus(datum, n), da = wocheIndex(PL, d) != null, t = WT[wt(d)] + ' ' + dm(d);
      const b = el('button', { type: 'button', class: 'tf-gym-link tf-tg-nav-b', 'data-nav': String(n), disabled: !da, 'aria-label': (n < 0 ? 'Tag davor: ' : 'Tag danach: ') + WT_LANG[wt(d)] + ', ' + dm(d) }, vorn ? svgIco('i-back') : null, el('span', { text: t }), vorn ? null : svgIco('i-chev'));
      b.addEventListener('click', () => tagBlatt(d));
      return b;
    };
    const box = el('div', { class: 'tf-rm tf-tg', 'data-tag': datum });
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: (art === 'heute' ? 'Heute · ' : '') + WT_LANG[wt(datum)] + ', ' + +datum.slice(8, 10) + '. ' + MON_LANG[+datum.slice(5, 7) - 1] }),
      el('p', { class: 'tf-rm-sub', text: 'Woche ' + (i + 1) + ' · ' + PHASE[w.phase][0] + (w.leicht ? ' · Entlastung' : '') + (er && er.score != null && art !== 'kommt' ? ' · Tune am Morgen ' + Math.round(er.score) : '') }),
      el('div', { class: 'tf-tg-nav' }, blaettern(-1, true), blaettern(1, false)));
    // Kennzahlen: gemacht gegen geplant
    const kz = (name, wert, sub) => el('div', null, el('small', { text: name }), el('b', { class: 'num', text: wert }), el('em', { text: sub }));
    box.appendChild(el('div', { class: 'tf-tg-kz', id: 'tag-zahlen' }, ...(art === 'kommt'
      ? [kz('Zeit', gMin ? dauer(gMin) : '–', 'geplant'), kz('Belastung', gTss ? '≈ ' + gTss : '–', 'Punkte erwartet'), kz('Einheiten', String(plan.length), 'geplant')]
      : [kz('Zeit', eMin ? dauer(eMin) : '–', gMin ? 'geplant ' + dauer(gMin) : 'nichts geplant'), kz('Belastung', eTss ? String(eTss) : '–', gTss ? 'geplant ≈ ' + gTss : 'Punkte (TSS)'), kz('Einheiten', plan.length ? plan.filter((p) => p.st.ok).length + ' von ' + plan.length : String(ist.length), plan.length ? 'erledigt' : 'aufgezeichnet')])));
    box.appendChild(el('p', { class: 'tf-tg-urteil', id: 'tag-urteil' }, dot(U.farbe), el('span', null, el('b', { text: U.kurz + '. ' }), U.text)));
    if (U.quelle) box.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: U.quelle })));
    // Einheiten: jede Aufzeichnung mit Einschätzung und Soll/Ist; was offen blieb; was geplant ist
    const teil = el('section', { class: 'tf-tg-teil', id: 'tag-einheiten' }, el('h3', { class: 'tf-tg-h', text: art === 'kommt' ? 'Geplant' : 'Deine Einheiten' }));
    const zu = () => { if (window.tfWissen) tfWissen.schliessen(); };
    const gym = art !== 'kommt' && window.tfGym && tfGym.sitzungen ? sicher(() => tfGym.sitzungen(datum)) || [] : [];
    const zeile = (p, wort, farbe) => {
      const sp = SP[p.s.sport], z = el('div', { class: 'tf-tg-z' + (farbe === 'gray' ? ' aus' : ''), style: '--c:var(--tf-' + sp.farbe + ')' },
        el('span', { class: 'tf-pl-e-i' }, svgIco(p.s.eigen ? eigenIcon(p.s.eigen) : sp.icon)),
        el('span', { class: 'tf-tg-z-t' }, el('b', { text: p.titel }), el('small', null, dauer(p.min) + ' · ' + wort, p.s.wunsch ? (p.s.wunsch.ablauf ? ' · bearbeitet' : ' · selbst eingestellt') : '')));
      if (art !== 'war' && !p.st.ok && ersetzbar(p.s)) { // heute und später: gleich von hier anpassen
        const a = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', 'data-tag-anpassen': p.k }, svgIco('i-sliders'), ' Anpassen');
        a.addEventListener('click', () => anpassBlatt(p.s, datum, renderPlan));
        z.appendChild(a);
      }
      if (p.s.typ !== 'rennen') z.appendChild(warumKnopf(p.s, datum, { zurueck: () => tagBlatt(datum), D: p.D })); // Version 53: zurück zum Tag
      return z;
    };
    ist.forEach((E) => {
      const f = EI.befund ? sicher(() => EI.befund(E)) : null, R = EI.reizVon ? sicher(() => EI.reizVon(E)) : null, e = E.plan && E.plan.e ? E.plan.e : null;
      const k = EI.kachel(E, null, { ziel: 'training/buch/', lazy: true }); k.addEventListener('click', zu, true);
      teil.appendChild(el('div', { class: 'tf-tg-e' }, k,
        f && f.text ? el('p', { class: 'tf-tg-e-t', text: f.text }) : null,
        el('p', { class: 'tf-tg-e-m' }, e ? el('span', null, el('b', { text: 'Geplant: ' }), e.titel + ' · ' + dauer(e.min) + ' – gemacht ' + dauer(Math.round(E.min))) : null,
          R && R.name ? el('span', null, el('b', { text: 'Hauptreiz: ' }), R.name) : null)));
    });
    gym.forEach((e) => teil.appendChild(el('div', { class: 'tf-pl-sitz tf-tg-gym' }, el('small', { class: 'tf-augenbraue', text: 'Dein Workout im Gym' }), tfGym.sitzungBlock(e))));
    const gemessen = new Set(ist.map((E) => (E.plan && E.plan.e ? E.plan.e.k : null)).filter(Boolean));
    plan.filter((p) => !gemessen.has(p.k)).forEach((p) => teil.appendChild(p.st.ok
      ? zeile(p, p.s.sport === 'kraft' && gym.length ? 'im Gym abgeschlossen' : 'von Hand abgehakt, ohne Aufzeichnung', 'blue')
      : zeile(p, art === 'war' ? 'nicht gemacht' : art === 'heute' ? 'noch offen' : 'geplant', art === 'war' ? 'gray' : 'blue')));
    if (rennen) teil.appendChild(el('div', { class: 'tf-tg-z', style: '--c:var(--tf-pink)' }, el('span', { class: 'tf-pl-e-i' }, svgIco('i-flag')), el('span', { class: 'tf-tg-z-t' }, el('b', { text: String(beschreiben(rennen, PL, w).titel) }), el('small', { text: 'Renntag' }))));
    if (teil.childElementCount > 1) box.appendChild(teil);
    // Wirkung im Modell und der Morgen danach
    if (art !== 'kommt') {
      const W2 = sicher(() => tagWirkung(datum, art)); if (W2) box.appendChild(W2);
      const M = EI && EI.morgenDanach ? sicher(() => EI.morgenDanach(datum)) : null;
      const dan = el('section', { class: 'tf-tg-teil', id: 'tag-danach' }, el('h3', { class: 'tf-tg-h', text: 'Am Morgen danach' }));
      if (M) dan.append(el('p', { class: 'tf-tg-urteil' }, dot(M.farbe), el('span', null, el('b', { text: M.t + '. ' }), M.x)),
        el('p', { class: 'tf-note', text: 'Ein Morgen ist ein Hinweis, kein Urteil – Schlaf, Stress, Alkohol und Infekte wirken mit.' }), el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Plews et al., Sports Med 2013 · Buchheit, Front Physiol 2014' })));
      else dan.appendChild(el('p', { class: 'tf-note', text: art === 'heute' || datum === plus(h0, -1) ? 'Wie du den Tag verkraftet hast, zeigen HRV und Ruhepuls der nächsten Nacht – das steht hier, sobald die Uhr sie geliefert hat.' : 'Für den Morgen danach liegen keine Werte vor (HRV, Ruhepuls).' }));
      if (ist.length) box.appendChild(dan);
    }
    const schl = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Schließen'); schl.addEventListener('click', zu);
    const akt = el('div', { class: 'tf-form-actions' });
    if (art !== 'kommt' && ist.length) { const tb = el('button', { type: 'button', class: 'tf-btn', id: 'tag-buch' }, svgIco('i-list'), ' Trainingsbuch'); tb.addEventListener('click', () => { zu(); T.geh('training/buch'); }); akt.appendChild(tb); }
    akt.appendChild(schl); box.appendChild(akt);
    tfWissen.blatt(box);
  }
  /* ---------- Version 16: Leistungsprognose – deine Werte am Renntag als Spanne ----------
     FTP (mit W/kg beim Referenzgewicht), Schwellentempo (VT2, dazu die passende 5-km-Zeit) und CSS – je nachdem, was im
     Plan steht. Die Rechnung steht in alltag-motor.js (leistungsPrognose). Mit Rennen dazu die Zielzeit, die zu diesen
     Werten passt (Rennrechner). Nach einem Test zeigt die Karte, ob der neue Wert im erwarteten Bereich liegt. */
  const PROG_FELD = { ftp: ['ftp_ref_w', false, 'rad', 'FTP'], lauf: ['vt2_pace_s_km', true, 'laufen', 'Schwellentempo'], css: ['css_s_100m', true, 'schwimmen', 'CSS'] };
  const PROG_TEST = { ftp: '20-Minuten-Test', lauf: '5-km-Test', css: 'CSS-Test' };
  const MON_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const datumLang = (d) => +d.slice(8, 10) + '. ' + MON_LANG[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
  function schwelleVerlauf(a, feld, start) { // Wert zum Planstart und – falls er sich danach geändert hat – seit wann der jetzige gilt
    const L = (Array.isArray(a.schwellen) ? a.schwellen : []).filter((x) => x && x.ab && x.w && x.w[feld] != null).slice().sort((x, y) => (x.ab < y.ab ? -1 : 1));
    if (!L.length) return { basis: null, seit: null };
    let basis = +L[0].w[feld], seit = null, vor = null;
    L.forEach((x) => { const v = +x.w[feld]; if (x.ab <= start) basis = v; if (vor != null && v !== vor && x.ab > start) seit = x.ab; vor = v; });
    return { basis, seit: seit && +a[feld] !== basis ? seit : null };
  }
  /* ---------- Version 56: ein Leistungsbild ----------
     Eine Rechnung für die Plan-Karte, die Rennen der Saison, die Streckenseite und den Rennrechner (leistungFuer): deine eigenen
     Schwellen, der Umfang laut Plan je Disziplin (Ø Stunden pro Woche bis zum Ende der Rechnung) gegen den typischen Umfang deines
     Niveaus und gegen dein jetziges Training, deine Plan-Treue, der Kraft-Effekt seit dem letzten Test und deine VO2max-Schätzung.
     Wer im Profi-Modus mehr Stunden plant, bekommt so mehr Zuwachs – überall dieselben Zahlen. */
  const PROG_SPORT = { ftp: 'rad', lauf: 'laufen', css: 'schwimmen' };
  function planStunden(PL, von, bis) { // Ø geplante Stunden pro Woche je Disziplin in den Wochen zwischen „von“ und „bis“ (ohne Rennen)
    const S = { ftp: 0, lauf: 0, css: 0, gesamt: 0 }; let n = 0;
    PL.W.forEach((w, i) => {
      if (plus(w.start, 6) < von || w.start >= bis) return;
      n++;
      wocheVon(PL, i).ES.flat().forEach((x) => { if (x.typ === 'rennen') return; S.gesamt += x.min / 60; Object.entries(PROG_SPORT).forEach(([k, sp]) => { if (x.sport === sp) S[k] += x.min / 60; }); });
    });
    if (!n) return null;
    Object.keys(S).forEach((k) => { S[k] /= n; }); S.wochen = n;
    return S;
  }
  function istStunden() { // Ø der letzten 4 abgeschlossenen Wochen aus deinen Daten
    const W = (rowsOf('wochen') || []).filter((w) => w.woche < montag(localDate())).slice(-4);
    if (!W.length) return null;
    const m = (f) => W.reduce((x, w) => x + (+w[f] || 0), 0) / W.length;
    return { ftp: m('rad_h'), lauf: m('lauf_h'), css: m('schwimmen_h'), gesamt: m('gesamt_h'), wochen: W.length };
  }
  function formAmTag(PL, datum) { // Fitness (CTL) und Form (TSB) am Morgen eines Tages – bis gestern dein Training, ab heute der Plan
    const M = window.tfAlltagMotor, h0 = localDate();
    if (!M || !M.formPrognose || !datum || datum <= h0) return null;
    const L = (rowsOf('pmc') || []).filter((r) => r.date <= h0), st = L[L.length - 1]; if (!st) return null;
    const last = {};
    (rowsOf('belastung') || []).forEach((b) => { if (b.date > st.date && b.date < h0 && b.sport !== 'wechsel') last[b.date] = (last[b.date] || 0) + (+b.tss || 0); });
    PL.W.forEach((w, i) => {
      if (plus(w.start, 6) < h0 || w.start > datum) return;
      wocheVon(PL, i).ES.forEach((T2, d) => { const dt = plus(w.start, d); if (dt >= h0 && dt <= datum) last[dt] = T2.reduce((x, e2) => x + lastVon(e2, w, PL).tss, 0); });
    });
    const L2 = M.formPrognose({ start: { date: st.date, ctl: +st.ctl, atl: +st.atl }, last, bis: datum }), i = L2.findIndex((x) => x.date === datum);
    if (i < 0) return null;
    const z = L2[i], ctl = i > 0 ? L2[i - 1].ctl : +st.ctl; // beides am Morgen des Renntags – vor dem Rennen (die Form in der Zeile gilt schon morgens)
    return { ctl, tsb: z.tsb, jetzt: +st.ctl, wort: M.formWort ? M.formWort(z.tsb) : null };
  }
  function saisonRennen(P2) { // das Rennen des Plans in deiner Saison – für dieselbe Zielzeit wie auf dem Rennen-Blatt
    const L = (window.dash && dash.app && dash.app.raw ? dash.app.raw('wettkaempfe') : null) || [];
    return L.find((x) => x && x.datum === P2.rdatum && x.sport === P2.rsport && x.distanz === P2.rdist) || null;
  }
  /* Version 58: Die Prognose gilt, wenn du den Plan durchziehst (Antons Wunsch: sehen, wohin der Plan führt). Bis Version 57 senkte
     die Plan-Treue der letzten 4 Wochen das untere Ende – wer in einen größeren Plan wechselte, sah dann kaum Zuwachs, egal wie viele
     Stunden geplant waren. Die Treue steht jetzt daneben: „Bleibt es dabei, landest du bei …“ (bisher, je Wert). Für die Einordnung
     eines Tests seit Planstart (stand) zählt sie weiter wie bisher – dort geht es um das, was du schon trainiert hast.
     leistungBasis rechnet alles, was nicht vom Enddatum abhängt, einmal – „Dein Weg zum Renntag“ braucht die Rechnung für jede Woche. */
  function leistungBasis(PL, mitTests) {
    const M = window.tfAlltagMotor; if (!M || !M.leistungsPrognose) return null;
    const a = athlet(), P2 = PL.P, h0 = localDate(), niv = PL.stand || NIV[PL.niv] || 'fortgeschritten'; // Trainingsstand: im Profi-Modus dein eigener, nicht der des Plans
    const std = Array.isArray(a.standard) ? a.standard : [], werte = {}, fehlt = [];
    Object.entries(PROG_FELD).forEach(([k, [feld, tempo, sp]]) => {
      if (!P2.sporte.includes(sp)) return;
      if (std.includes(feld) || !(+a[feld] > 0)) { fehlt.push(k); return; }
      const h = schwelleVerlauf(a, feld, PL.start);
      werte[k] = { jetzt: +a[feld], tempo, basis: h.basis, seit: h.seit };
    });
    const tests = {};
    if (mitTests) {
      const iH = wocheIndex(PL, h0), SPK = { rad: 'ftp', laufen: 'lauf', schwimmen: 'css' };
      for (let i = iH == null ? (h0 < PL.start ? 0 : PL.N) : iH; i < PL.N; i++) {
        wocheVon(PL, i).ES.forEach((L, d) => L.forEach((x) => { const k = SPK[x.sport], dt = plus(PL.W[i].start, d); if (x.typ === 'test' && k && werte[k] && dt > h0 && !tests[k]) tests[k] = dt; }));
      }
    }
    const B = PL.start <= plus(h0, -14) ? bilanz(plus(h0, -1)) : null; let g = 0, e = 0; // Plan-Treue erst nach zwei Wochen Plan
    if (B) Object.entries(B.tage).forEach(([d, x]) => { if (d >= plus(h0, -28)) { g += x[0]; e += x[1]; } });
    const IS = istStunden(), allein = PL.E.length === 1;
    const TYP = (M.PROG_TYP && (M.PROG_TYP[niv] || M.PROG_TYP.fortgeschritten)) || null;
    const KF = window.tfGym && tfGym.kraftFaktor ? sicher(() => tfGym.kraftFaktor()) : null, kraft = {};
    if (KF) { if (KF.rad) kraft.ftp = KF.rad; if (KF.lauf) kraft.lauf = KF.lauf; }
    const FA = (rowsOf('fitness_alter') || []).filter((r) => +r.vo2 > 0).slice(-1)[0], kg = +a.gewicht_ref_kg > 30 ? +a.gewicht_ref_kg : null;
    const vo2Fehlt = !FA && (werte.ftp || werte.lauf) ? ((rowsOf('fitness_alter') || [])[0] || {}).status === 'profil' ? 'profil' : 'daten' : null;
    return { M, a, h0, niv, werte, fehlt, tests, treue: g >= 6 ? e / g : null, IS, TYP, allein, KF, kraft, FA, kg, vo2Fehlt };
  }
  function leistungFuer(PL, ende, mitTests, B0) {
    const B = B0 || leistungBasis(PL, mitTests); if (!B) return null;
    const { M, a, h0, niv, werte, tests, IS, TYP, allein, kraft, FA, kg } = B;
    const PS = planStunden(PL, h0 > PL.start ? h0 : PL.start, ende), dosis = {};
    if (PS && TYP) Object.keys(werte).forEach((k) => { dosis[k] = { plan: PS[k], ist: IS ? IS[k] : null, typ: TYP[k] * (allein ? 1.4 : 1) }; });
    const o = { niveau: niv, start: PL.start, heute: h0, ende, werte, tests, dosis, kraft, vo2: FA ? { jetzt: +FA.vo2, kg } : null };
    const R = M.leistungsPrognose(Object.assign({}, o, { treue: null })); // wenn du den Plan durchziehst
    if (!R) return null;
    if (B.treue != null) { // wie bisher: die Treue der letzten 4 Wochen – für „bleibt es dabei“ und die Einordnung eines Tests
      const R1 = M.leistungsPrognose(Object.assign({}, o, { treue: B.treue })), q = R1 ? R1.q : 1;
      Object.entries(R.werte).forEach(([k, r]) => {
        if (R1 && R1.werte[k] && R1.werte[k].stand) r.stand = R1.werte[k].stand;
        const an = (x, gg) => (r.tempo ? x / (1 + gg) : x * (1 + gg));
        r.bisher = [0, 1].map((j) => an(r.jetzt, (1 + r.training[j] * q) * (1 + r.kraft[j]) - 1));
      });
      if (R.vo2) R.vo2.bisher = R.vo2.gewinn.map((gg) => R.vo2.jetzt * (1 + gg * q));
      R.treue = B.treue; R.q = q;
    }
    const mit = (j) => { const W = R.werte, out = {}; if (W.ftp) out.ftp_ref_w = W.ftp.ziel[j]; if (W.css) out.css_s_100m = W.css.ziel[j]; if (W.lauf) { out.vt2_pace_s_km = W.lauf.ziel[j]; if (+a.vt1_pace_s_km > 0) out.vt1_pace_s_km = +a.vt1_pace_s_km / (1 + W.lauf.gewinn[j]); } return out; };
    return Object.assign(R, { fehlt: B.fehlt, real: mit(0), opt: mit(1), stunden: PS, ist: IS, kraftF: B.KF, kg, vo2Fehlt: B.vo2Fehlt, niv });
  }
  function prognose(PL) {
    const a = athlet(), P2 = PL.P, h0 = localDate();
    const ende = PL.rennen ? P2.rdatum : plus(PL.W[PL.N - 1].start, 6);
    if (!ende || ende <= plus(h0, 6)) return null; // weniger als eine Woche: nichts mehr zu rechnen
    const tw = PL.W.find((w) => w.phase === 'taper' || w.phase === 'rennwoche');
    const R = leistungFuer(PL, tw && tw.start > h0 ? tw.start : ende, true);
    if (!R) return null;
    let zeit = null; // Zielzeit – dieselbe Rechnung wie auf dem Rennen-Blatt deiner Saison; nur, wenn jede Disziplin des Rennens einen eigenen Wert hat
    const std = Array.isArray(a.standard) ? a.standard : [], legs = PL.rennen && PL.item ? PL.item.legs.map((l) => l.typ) : [];
    const eigenWert = (f) => !std.includes(f) && +a[f] > 0;
    const komplett = legs.length && (!legs.includes('swim') || eigenWert('css_s_100m')) && (!legs.includes('bike') || eigenWert('ftp_ref_w')) && (!legs.includes('run') || PL.item.legs.filter((l) => l.typ === 'run').every((l) => eigenWert(l.ref === 'vt1' ? 'vt1_pace_s_km' : 'vt2_pace_s_km')));
    const wk = PL.rennen ? saisonRennen(P2) : null, zielS = wk && +wk.ziel_s > 0 ? +wk.ziel_s : null; // deine Zielzeit aus der Saison
    if (PL.rennen && komplett && Object.keys(R.werte).length) {
      const PF = wk && window.tfRennen && tfRennen.prognoseFuer ? sicher(() => tfRennen.prognoseFuer(wk)) : null;
      if (PF && PF.jetzt && PF.plan) zeit = { jetzt: PF.jetzt, spanne: [PF.opt || PF.plan, PF.plan], basis: PF.basis, teile: PF.teile || null, rennen: wk.name, ziel: zielS };
      else if (T.rrPrognose) {
        let t0 = null, t1 = null, t2 = null;
        try { t0 = T.rrPrognose(P2.rsport, P2.rdist, {}); t1 = T.rrPrognose(P2.rsport, P2.rdist, R.real, true); t2 = T.rrPrognose(P2.rsport, P2.rdist, R.opt); } catch (x) { t0 = null; }
        if (t0 && t1 && t2) zeit = { jetzt: t0, spanne: [Math.min(t1.gesamt, t2), Math.max(t1.gesamt, t2)], basis: 'rechner', teile: t1.teile, ziel: zielS };
      }
    }
    const form = PL.rennen ? sicher(() => formAmTag(PL, P2.rdatum)) : null;
    return Object.assign(R, { ende, zeit, form });
  }
  /* Version 47: die Schwellen, die der Plan bis zu einem Tag erwarten lässt – für die Prognose jedes Rennens der Saison.
     real = untere Grenze der Erwartung, mit deiner bisherigen Plan-Treue · opt = obere Grenze bei vollständig erfülltem Plan.
     Der Fortschritt endet am Renntag, am Beginn des Taperings oder am Ende des Plans – je nachdem, was zuerst kommt.
     Seit Version 56 dieselbe Rechnung wie die Plan-Karte (leistungFuer): mit Umfang laut Plan, Kraft-Effekt und VO2max. */
  function schwellenAm(datum) {
    laden();
    if (!P || !window.tfAlltagMotor || !/^\d{4}-\d\d-\d\d$/.test(datum || '')) return null;
    const PL = planJetzt(), a = athlet(), h0 = localDate(), planEnde = plus(PL.W[PL.N - 1].start, 6);
    const tw = PL.W.find((w) => w.phase === 'taper' || w.phase === 'rennwoche');
    let ende = datum < planEnde ? datum : planEnde, bisTaper = false;
    if (tw && tw.start > h0 && tw.start < ende) { ende = tw.start; bisTaper = true; }
    const std = Array.isArray(a.standard) ? a.standard : [], eigen = {};
    Object.entries(PROG_FELD).forEach(([k, [feld, , sp]]) => { if (P.sporte.includes(sp) && !std.includes(feld) && +a[feld] > 0) eigen[k] = +a[feld]; });
    const leer = { real: {}, opt: {}, wochen: 0, treue: null, bis: ende, bisTaper, nachPlan: datum > planEnde };
    if (!Object.keys(eigen).length) return leer;
    if (ende <= h0) { const o = {}; Object.entries(eigen).forEach(([k, v]) => { o[PROG_FELD[k][0]] = v; }); return Object.assign(leer, { real: o, opt: Object.assign({}, o) }); }
    const R = leistungFuer(PL, ende, false);
    if (!R) return leer;
    return { real: R.real, opt: R.opt, wochen: R.rest, treue: R.treue, bis: ende, bisTaper, nachPlan: datum > planEnde, werte: R.werte, vo2: R.vo2, stunden: R.stunden, profi: !!PL.profi };
  }
  function standKnopf() { // Version 56: im Profi-Modus direkt zum Schritt, in dem du deinen Trainingsstand einstellst
    const b = el('button', { type: 'button', class: 'tf-gym-link', id: 'plan-prog-stand' }, 'Ändern');
    b.addEventListener('click', () => { if (!P) return; E = JSON.parse(JSON.stringify(P)); schritt = 3; renderPlan(); window.scrollTo({ top: 0 }); });
    return b;
  }
  function prognoseKarte(PL) {
    const R = prognose(PL); if (!R || (!Object.keys(R.werte).length && !R.fehlt.length)) return null;
    const P2 = PL.P;
    const c = karte({ farbe: 'blue', icon: 'i-target', titel: PL.rennen ? 'Deine Werte am Renntag' : 'Deine Werte am Planende', sub: (PL.rennen ? (P2.rname || PL.item.lang) + ' · ' : '') + datumLang(R.ende) + ' · wenn du den Plan durchziehst', span2: true, id: 'plan-prognose', cls: 'tf-pl-prog' }); // Version 58
    const w = (v) => Math.round(v) + ' W', t = (v) => mmss(Math.round(v)), spanne = (a2, b2, f, u) => { const x = f(Math.min(a2, b2)), y = f(Math.max(a2, b2)); return (x === y ? x : x + '–' + y) + (u || ''); };
    const fk = (k, v) => (k === 'ftp' ? w(v) : t(v) + (k === 'lauf' ? ' /km' : ' /100 m'));
    const fz = (k, v) => (k === 'ftp' ? String(Math.round(v)) : t(v));
    const unit = { ftp: '\u00a0W', lauf: ' /km', css: ' /100\u00a0m' };
    const diff = (k, a2, b2) => { // Fortschritt in Worten: +12 W bzw. 6 s/km schneller
      if (k === 'ftp') return (b2 - a2 >= 0 ? '+' : '−') + Math.abs(Math.round(b2 - a2)) + ' W';
      const s = Math.round(a2 - b2); return s === 0 ? 'gleich schnell' : Math.abs(s) + ' s' + (k === 'lauf' ? '/km' : '/100 m') + (s > 0 ? ' schneller' : ' langsamer');
    };
    const liste2 = el('div', { class: 'tf-pl-prog-l' });
    const KF = R.kraftF; // Version 52 · seit Version 56 in der Spanne enthalten
    if (R.stunden) { // Version 56: womit gerechnet wird – der Umfang laut Plan
      const S = R.stunden, teil = [['ftp', 'Rad'], ['lauf', 'Laufen'], ['css', 'Schwimmen']].filter(([k]) => R.werte[k]).map(([k, n]) => n + ' ' + nf(S[k], 1) + ' h');
      c.appendChild(el('p', { class: 'tf-pl-prog-basis', id: 'plan-prog-umfang' }, el('b', { text: (PL.profi ? 'Profi-Modus: ' : 'Dein Plan: ') + 'im Schnitt ' + nf(S.gesamt, 1) + ' h pro Woche' }), ' bis zum ' + (PL.rennen ? 'Tapering' : 'Planende') + (teil.length ? ' – ' + teil.join(', ') : '') + '. Je mehr Stunden, desto mehr Zuwachs – mit abnehmendem Ertrag.' + (PL.profi ? ' Gerechnet für deinen Trainingsstand: ' + NIV_TXT[R.niv][0] + '. ' : ''), PL.profi ? standKnopf() : null));
    }
    Object.entries(R.werte).forEach(([k, r]) => {
      const name = PROG_FELD[k][3], z = el('div', { class: 'tf-pl-prog-z', 'data-k': k });
      z.appendChild(el('div', { class: 'tf-pl-prog-k' }, el('span', { class: 'tf-pl-prog-n', text: name }),
        el('span', { class: 'tf-pl-prog-w' }, el('small', null, 'jetzt ', el('span', { text: fk(k, r.jetzt) })), el('b', { class: 'num' }, el('span', { text: spanne(r.ziel[0], r.ziel[1], (v) => fz(k, v)) }), unit[k]))));
      // Balken: links der Wert zum Planstart (oder jetzt), Punkt = du, Feld = Spanne am Ziel
      const L0 = r.stand ? r.stand.basis : r.jetzt, p = (x) => (r.tempo ? L0 / x - 1 : x / L0 - 1), max = Math.max(1e-6, p(r.ziel[1]) * 1.12, p(r.jetzt) * 1.05);
      const pos = (x) => Math.max(0, Math.min(100, (p(x) / max) * 100)).toFixed(1) + '%';
      z.appendChild(el('div', { class: 'tf-pl-prog-bar', 'aria-hidden': 'true' }, el('i', { class: 'ziel', style: 'left:' + pos(r.ziel[0]) + ';right:calc(100% - ' + pos(r.ziel[1]) + ')' }), el('i', { class: 'du', style: 'left:' + pos(r.jetzt) })));
      const zeilen = [];
      if (k === 'ftp' && R.kg) zeilen.push(spanne(r.ziel[0] / R.kg, r.ziel[1] / R.kg, (v) => nf(v, 1), ' W/kg') + ' bei ' + nf(R.kg, R.kg % 1 ? 1 : 0) + ' kg (jetzt ' + nf(r.jetzt / R.kg, 1) + ')');
      if (k === 'lauf') zeilen.push('5 km in etwa ' + spanne(r.ziel[0] * 5 / 1.065, r.ziel[1] * 5 / 1.065, t) + ' min');
      // Version 56: der Umfang laut Plan gegen typisch bzw. dein jetziges Training – und was das für den Zuwachs heißt
      const D = r.dosis; const SPN = { ftp: 'Rad', lauf: 'Laufen', css: 'Schwimmen' };
      if (D && D.plan != null) zeilen.push('Umfang: ' + nf(D.plan, 1) + ' h ' + SPN[k] + ' pro Woche geplant – ' + (D.f >= 1.03 ? 'mehr als ' : D.f <= 0.97 ? 'weniger als ' : 'etwa so viel wie ') + (D.basis === 'ist' ? 'die ' + nf(D.ist, 1) + ' h, die du zuletzt trainiert hast' : 'die ' + nf(D.typ, 1) + ' h, die für deinen Trainingsstand typisch sind') + '. Zuwachs ×\u00a0' + nf(D.f, 2) + (D.f >= 1.5 ? ' (mehr rechnet die App nicht: Zu viel kippt ins Gegenteil).' : '.'));
      // Version 52: was deine Gewichte seit dem letzten Test erwarten lassen – seit Version 56 in der Spanne enthalten
      const kWann = (d) => (KF && KF.seit && KF.seit[d] ? 'Kraft-Effekt seit deinem letzten Test' : 'Kraft-Effekt, seit du Gewichte einträgst');
      if (KF && k === 'ftp' && KF.rad.m >= 0.0005) zeilen.push(kWann('rad') + ': etwa +' + Math.max(1, Math.round(r.jetzt * KF.rad.m)) + ' W – geschätzt aus deinen Gewichten, in der Spanne enthalten. Der nächste Test zeigt, was angekommen ist.');
      if (KF && k === 'lauf' && KF.lauf.m >= 0.0005) zeilen.push(kWann('lauf') + ': etwa ' + Math.max(1, Math.round(r.jetzt - r.jetzt / (1 + KF.lauf.m))) + ' s/km schneller – geschätzt aus deinen Gewichten, in der Spanne enthalten. Der nächste Test zeigt, was angekommen ist.');
      if (r.stand) zeilen.push('Seit Planstart ' + diff(k, r.stand.basis, r.jetzt) + ' – ' + (r.stand.lage === 'drueber' ? 'mehr als erwartet.' : r.stand.lage === 'im' ? 'im erwarteten Bereich.' : 'noch unter dem erwarteten Bereich. Ein Test nach harten Tagen fällt oft zu niedrig aus.'));
      if (r.test) {
        const tv = k === 'lauf' ? r.test.wert.map((v) => (v * 5) / 1.065) : r.test.wert, f2 = k === 'ftp' ? (v) => Math.round(v) + ' W' : (v) => t(v) + (k === 'css' ? ' /100 m' : ' min');
        const [lo, hi] = k === 'ftp' ? [Math.min(...tv), Math.max(...tv)] : [Math.max(...tv), Math.min(...tv)];
        zeilen.push(PROG_TEST[k] + ' am ' + dm(r.test.datum) + ': ' + (k === 'ftp' ? 'auf Kurs ab ' + f2(lo) + ', über Plan ab ' + f2(hi) : 'auf Kurs mit ' + f2(lo) + ' oder schneller, über Plan unter ' + f2(hi)) + '.');
      }
      if (zeilen.length) z.appendChild(el('ul', { class: 'tf-pl-prog-u' }, ...zeilen.map((x) => el('li', { text: x }))));
      liste2.appendChild(z);
    });
    if (R.vo2) { // Version 56: VO2max folgt deiner Schwelle – so, wie die App sie aus deinen Einheiten schätzt
      const v = R.vo2, z = el('div', { class: 'tf-pl-prog-z', 'data-k': 'vo2' }), max = Math.max(1e-6, v.gewinn[1] * 1.12);
      const pos = (x) => Math.max(0, Math.min(100, ((x / v.jetzt - 1) / max) * 100)).toFixed(1) + '%';
      z.appendChild(el('div', { class: 'tf-pl-prog-k' }, el('span', { class: 'tf-pl-prog-n', text: 'VO2max' }),
        el('span', { class: 'tf-pl-prog-w' }, el('small', { text: 'jetzt ' + nf(v.jetzt, 1) }), el('b', { class: 'num' }, el('span', { text: spanne(v.ziel[0], v.ziel[1], (x) => nf(x, 1)) }), ' ml/kg/min'))));
      z.appendChild(el('div', { class: 'tf-pl-prog-bar', 'aria-hidden': 'true' }, el('i', { class: 'ziel', style: 'left:' + pos(v.ziel[0]) + ';right:calc(100% - ' + pos(v.ziel[1]) + ')' }), el('i', { class: 'du', style: 'left:0%' })));
      z.appendChild(el('ul', { class: 'tf-pl-prog-u' }, el('li', { text: 'Folgt ' + (v.aus.length > 1 ? 'deiner FTP und deinem Schwellentempo' : v.aus[0] === 'ftp' ? 'deiner FTP' : 'deinem Schwellentempo') + ' – so, wie die App die VO2max aus deinen Einheiten schätzt (ACSM-Gleichungen). Der Kraft-Effekt zählt hier nicht: Er spart Sauerstoff, statt mehr aufzunehmen.' })));
      liste2.appendChild(z);
    } else if (R.vo2Fehlt === 'profil') liste2.appendChild(el('p', { class: 'tf-note tf-pl-prog-vo2', text: 'VO2max: Mit Geburtsjahr und Geschlecht im Profil schätzt die App sie aus deinen Einheiten – dann steht hier auch, wohin sie bis zum Renntag wächst.' }));
    c.appendChild(liste2);
    // Version 58: die Plan-Treue steht daneben – was herauskommt, wenn es so bleibt wie in den letzten 4 Wochen
    if (R.treue != null && R.treue < 0.95) {
      const mitte = (x) => (x[0] + x[1]) / 2, B2 = Object.entries(R.werte).filter(([, r]) => r.bisher).map(([k, r]) => PROG_FELD[k][3] + ' etwa ' + fk(k, mitte(r.bisher)));
      if (R.vo2 && R.vo2.bisher) B2.push('VO2max etwa ' + nf(mitte(R.vo2.bisher), 1));
      if (B2.length) c.appendChild(el('p', { class: 'tf-pl-prog-bisher', id: 'plan-prog-bisher' }, el('b', { text: 'Zuletzt hast du ' + Math.round(R.treue * 100) + '\u00a0% der geplanten Belastung geschafft.' }), ' Bleibt es dabei, landest du bei ' + B2.join(', ') + ' – dranbleiben macht den Unterschied.'));
    }
    if (R.form) { // Version 56: dieselbe Fitness wie auf der Seite „Fitness & Form“ – bis gestern dein Training, ab heute der Plan
      const F = R.form;
      c.appendChild(el('div', { class: 'tf-pl-prog-form', id: 'plan-prog-form' },
        el('div', null, el('small', { text: 'Fitness am Renntag' }), el('b', { class: 'num', text: nf(F.ctl, 0) }), el('small', { text: 'jetzt ' + nf(F.jetzt, 0) + ' (CTL)' })),
        el('div', null, el('small', { text: 'Form am Renntag' }), el('b', { class: 'num', text: (Math.round(F.tsb) > 0 ? '+' : Math.round(F.tsb) < 0 ? '−' : '±') + nf(Math.abs(Math.round(F.tsb))) }), el('small', { text: F.wort ? F.wort[0] : '' }))));
    }
    if (R.zeit) {
      const Z = R.zeit, zk = el('div', { class: 'tf-pl-prog-zeit', id: 'plan-prog-zeit' }, el('span', { text: 'Zielzeit mit diesen Werten' }), el('b', { class: 'num' }, el('span', { text: spanne(Z.spanne[0], Z.spanne[1], (v) => hmin(v)) }), ' h'),
        el('small', { text: 'Jetzt ' + hmin(Z.jetzt) + ' h – ' + (Z.basis === 'strecke' ? 'auf dem Profil der Strecke, wie auf dem Rennen-Blatt deiner Saison.' : 'gerechnet wie im Rennrechner, mit deinen Einstellungen dort.') }));
      if (Z.ziel) { // Version 56: dein Ziel aus der Saison neben der Spanne – wie weit es noch ist
        const lo = Math.min(...Z.spanne), hi = Math.max(...Z.spanne), m0 = Math.round((lo - Z.ziel) / 60), m1 = Math.round((hi - Z.ziel) / 60);
        zk.appendChild(el('small', { class: 'tf-pl-prog-zz', id: 'plan-prog-ziel' }, 'Dein Ziel ' + hmin(Z.ziel) + ' h: ' + (hi <= Z.ziel ? 'mit diesen Werten drin.' : lo <= Z.ziel ? 'nur drin, wenn fast alles klappt.' : 'mit diesen Werten noch ' + (m0 === m1 ? m1 : m0 + '–' + m1) + ' min darüber.')));
      }
      const TT = (Z.teile || []).filter((t) => ['swim', 'bike', 'run'].includes(t.id)), NAME = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen' };
      if (TT.length > 1) {
        const a0 = athlet(), stdZ = new Set(a0.standard || []), ZIEL = { swim: 'ziel_schwimmen_min', bike: 'ziel_rad_min', run: 'ziel_lauf_min' }, ld = P2.rsport === 'tri' && P2.rdist === 'ld';
        zk.appendChild(el('div', { class: 'tf-pl-prog-teile', id: 'plan-prog-teile' }, ...TT.map((t) => {
          const zf = ZIEL[t.id], ziel = ld && zf && !stdZ.has(zf) && +a0[zf] > 0 ? +a0[zf] * 60 : null, d = ziel ? Math.round((ziel - t.s) / 60) : null;
          return el('span', null, el('small', { text: NAME[t.id] }), el('b', { class: 'num', text: hmin(t.s) }), d == null ? null : el('em', { class: d >= 0 ? 'gut' : 'knapp', text: 'Ziel ' + hmin(ziel) + ' · ' + (d >= 0 ? d + ' min Luft' : -d + ' min drüber') }));
        })));
      }
      c.appendChild(zk);
    }
    if (R.fehlt.length) {
      const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Im Profil eintragen');
      b.addEventListener('click', () => T.geh('profil/athlet'));
      const mehr = R.fehlt.length > 1;
      c.appendChild(el('p', { class: 'tf-note tf-pl-prog-fehlt' }, 'Für ' + liste(R.fehlt.map((k) => PROG_FELD[k][3])) + (mehr ? ' fehlen noch deine eigenen Werte' : ' fehlt noch dein eigener Wert') + '. Mit ' + (mehr ? 'ihnen' : 'ihm') + ' rechnet die App auch dafür eine Spanne' + (PL.rennen ? ' und deine Zielzeit' : '') + '. ', b));
    }
    c.appendChild(el('p', { class: 'tf-note tf-pl-prog-fuss' }, 'Typischer Zuwachs für deinen Trainingsstand (' + NIV_TXT[R.niv][0] + '), angepasst an den Umfang laut Plan, in den ' + nf(Math.max(0, Math.round(R.rest))) + ' Wochen bis zum ' + (PL.rennen ? 'Tapering' : 'Planende') + (Object.values(R.werte).some((x) => x.kraft && x.kraft[0] >= 0.0005) ? ' – dazu der Kraft-Effekt seit dem letzten Test' : '') + '. Die Spanne gilt, wenn du den Plan durchziehst: unten der kleinere, oben der größere Zuwachs aus Studien. Dieselben Werte rechnen die Rennen deiner Saison, die Streckenseite und der Rennrechner. ',
      T.ui.warum ? T.ui.warum('Je trainierter du bist, desto kleiner wird der Zuwachs – Einsteiger legen in einer Saison oft 10–20 % zu, sehr Trainierte eher 2–5 %. Mehr Stunden bringen mehr, aber mit abnehmendem Ertrag; sehr viel kippt ins Gegenteil – darum rechnet die App höchstens mit dem 1,5-Fachen. Der Zuwachs flacht über die Wochen ab. Nach jedem Test rechnet die App mit deinem neuen Wert weiter. Eine Orientierung, kein Versprechen.', 'Jones & Carter, Sports Med 2000 · Bacon et al., PLoS One 2013 · Wenger & Bell, Sports Med 1986 · Busso, Med Sci Sports Exerc 2003') : null));
    return c;
  }
  /* ---------- Version 58: Dein Weg zum Renntag ----------
     Woche für Woche, wohin deine Werte wachsen, wenn du den Plan durchziehst – dieselbe Rechnung wie „Deine Werte am Renntag“
     (leistungFuer), nur mit dem Montag jeder Woche als Ende. Darunter die geplanten Stunden: Der Plan steigert den Umfang höchstens
     um 10 % pro Belastungswoche ab deinem jetzigen Training (Version 55). Darum wirken mehr Zielstunden vor allem in den letzten
     Monaten – das zeigt die Kurve, statt dass sich die Zahl am Renntag scheinbar nicht bewegt. Gestrichelt: so wie zuletzt
     (Plan-Treue der letzten 4 Wochen). Der erste Punkt ist heute – mit dem Kraft-Effekt, den deine Gewichte schon erwarten lassen. */
  const WEG_NAME = { ftp: 'FTP', lauf: 'Schwellentempo', css: 'CSS', vo2: 'VO2max' };
  let wegWahl = null;
  function wegDaten(PL) {
    const B = leistungBasis(PL, true); if (!B || !Object.keys(B.werte).length) return null;
    const h0 = B.h0, P2 = PL.P, tw = PL.W.find((w) => w.phase === 'taper' || w.phase === 'rennwoche');
    const ende = PL.rennen ? P2.rdatum : plus(PL.W[PL.N - 1].start, 6);
    if (!ende || ende <= plus(h0, 6)) return null;
    const taper = tw && tw.start > h0 ? tw.start : ende;
    const i0 = h0 < PL.start ? 0 : wocheIndex(PL, h0); if (i0 == null) return null;
    const punkte = [], zu = (d) => (d < taper ? d : taper);
    const nimm = (d) => { const R = leistungFuer(PL, zu(d) > h0 ? zu(d) : plus(h0, 1), false, B); if (R) punkte.push({ d, R }); };
    nimm(h0 > PL.W[i0].start ? h0 : PL.W[i0].start);
    for (let i = i0 + 1; i < PL.N; i++) nimm(PL.W[i].start);
    nimm(ende);
    const wochen = PL.W.slice(i0).map((w) => ({ start: w.start, h: w.h, block: !!w.block, leicht: !!w.leicht, taper: w.phase === 'taper' || w.phase === 'rennwoche' }));
    const ziel = +P2.stunden > 0 ? +P2.stunden : null, belast = wochen.filter((w) => !w.leicht && !w.taper);
    const normal = belast.filter((w) => !w.block), hMax = normal.length ? Math.max(...normal.map((w) => w.h)) : 0, hErst = belast.length ? belast[0].h : 0; // ohne Blockwochen
    const hBlock = belast.some((w) => w.block) ? Math.max(...belast.filter((w) => w.block).map((w) => w.h)) : null;
    const erreicht = ziel ? belast.find((w) => w.h >= Math.min(ziel, hMax) - 0.25 && w.h >= ziel - 0.5) || null : null;
    const Rend = leistungFuer(PL, taper > h0 ? taper : plus(h0, 1), true, B);
    return { B, punkte, wochen, ziel, hMax, hBlock, hErst, erreicht, taper, ende, h0, Rend, i0 };
  }
  function wegKarte(PL) {
    const D = sicher(() => wegDaten(PL)); if (!D || D.punkte.length < 3) return null;
    const ks = Object.keys(D.Rend.werte).concat(D.Rend.vo2 ? ['vo2'] : []);
    if (!ks.length) return null;
    if (!ks.includes(wegWahl)) wegWahl = ks[0];
    const c = karte({ farbe: 'blue', icon: 'i-mountain', titel: PL.rennen ? 'Dein Weg zum Renntag' : 'Dein Weg bis zum Planende', sub: 'Woche für Woche, wenn du den Plan durchziehst', span2: true, id: 'plan-weg', cls: 'tf-pl-weg' });
    const inhalt = el('div', { class: 'tf-pl-weg-i' });
    const fmt = (k, v) => (k === 'ftp' ? Math.round(v) + ' W' : k === 'vo2' ? nf(v, 1) : mmss(Math.round(v)) + (k === 'lauf' ? ' /km' : ' /100 m'));
    const zahl = (k, v) => (k === 'ftp' ? String(Math.round(v)) : k === 'vo2' ? nf(v, 1) : mmss(Math.round(v)));
    const malen = () => {
      const k = wegWahl, tempo = k === 'lauf' || k === 'css';
      const reihe = D.punkte.map((p) => { const r = k === 'vo2' ? p.R.vo2 : p.R.werte[k]; return r ? { d: p.d, lo: r.ziel[0], hi: r.ziel[1], b: r.bisher ? (r.bisher[0] + r.bisher[1]) / 2 : null } : null; }).filter(Boolean);
      if (reihe.length < 3) { inhalt.replaceChildren(); return; }
      const jetzt = k === 'vo2' ? D.Rend.vo2.jetzt : D.Rend.werte[k].jetzt;
      const W = 320, H = 132, oben = 10, unten = 92, bar0 = 100, bar1 = 128, x0 = 6, x1 = W - 6;
      const t0 = Date.parse(reihe[0].d), t1 = Date.parse(reihe[reihe.length - 1].d), X = (d) => x0 + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (x1 - x0);
      const norm = (v) => (tempo ? -v : v), alle = reihe.flatMap((r) => [r.lo, r.hi].concat(r.b != null ? [r.b] : [])).concat([jetzt]).map(norm);
      let lo = Math.min(...alle), hi = Math.max(...alle); const pad = Math.max((hi - lo) * 0.12, Math.abs(hi) * 0.004); lo -= pad; hi += pad;
      const Y = (v) => unten - ((norm(v) - lo) / Math.max(1e-9, hi - lo)) * (unten - oben);
      const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg');
      sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H); sv.setAttribute('class', 'tf-pl-weg-svg'); sv.setAttribute('role', 'img');
      const mk = (n, at, par) => { const e = document.createElementNS(NS, n); Object.keys(at).forEach((a2) => e.setAttribute(a2, at[a2])); (par || sv).appendChild(e); return e; };
      // Tapering als ruhige Fläche, Gitter in drei Stufen
      if (D.taper < D.ende) mk('rect', { x: X(D.taper).toFixed(1), y: oben - 4, width: Math.max(0, x1 - X(D.taper)).toFixed(1), height: bar1 - oben + 4, class: 'tf-pl-weg-taper' });
      [0, 0.5, 1].forEach((f) => { const y = (oben + (unten - oben) * f).toFixed(1); mk('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'tf-pl-weg-netz' }); });
      // Stunden pro Woche als Balken – dein Anstieg zur Zielzeit
      const hmax = Math.max(D.hMax, D.hBlock || 0, D.ziel || 0, 1), bw = Math.max(2, ((x1 - x0) / Math.max(1, D.wochen.length)) * 0.62);
      D.wochen.forEach((w) => { const xm = X(plus(w.start, 3) < reihe[reihe.length - 1].d ? plus(w.start, 3) : reihe[reihe.length - 1].d), hh = Math.max(1, ((bar1 - bar0) * w.h) / hmax); mk('rect', { x: (xm - bw / 2).toFixed(1), y: (bar1 - hh).toFixed(1), width: bw.toFixed(1), height: hh.toFixed(1), rx: 1, class: 'tf-pl-weg-h' + (w.block ? ' block' : w.leicht || w.taper ? ' leicht' : '') }); });
      if (D.ziel) { const yz = (bar1 - ((bar1 - bar0) * Math.min(D.ziel, hmax)) / hmax).toFixed(1); mk('line', { x1: x0, x2: x1, y1: yz, y2: yz, class: 'tf-pl-weg-ziel' }); }
      // Spanne, Mitte, „so wie zuletzt“
      const pfad = (f) => reihe.map((r, i) => (i ? 'L' : 'M') + X(r.d).toFixed(1) + ' ' + Y(f(r)).toFixed(1)).join(' ');
      const band = reihe.map((r, i) => (i ? 'L' : 'M') + X(r.d).toFixed(1) + ' ' + Y(r.hi).toFixed(1)).join(' ') + ' ' + reihe.slice().reverse().map((r) => 'L' + X(r.d).toFixed(1) + ' ' + Y(r.lo).toFixed(1)).join(' ') + ' Z';
      mk('path', { d: band, class: 'tf-pl-weg-band' });
      if (reihe.every((r) => r.b != null)) mk('path', { d: pfad((r) => r.b), class: 'tf-pl-weg-bisher' });
      mk('path', { d: pfad((r) => (r.lo + r.hi) / 2), class: 'tf-pl-weg-mitte' });
      // Test im Plan (Zwischenziel) und die Punkte: jetzt gemessen, Renntag
      const tdat = k !== 'vo2' && D.B.tests[k];
      if (tdat && tdat > reihe[0].d && tdat < reihe[reihe.length - 1].d) { const xt = X(tdat).toFixed(1); mk('line', { x1: xt, x2: xt, y1: oben, y2: unten, class: 'tf-pl-weg-test' }); }
      mk('circle', { cx: X(reihe[0].d).toFixed(1), cy: Y(jetzt).toFixed(1), r: 3.5, class: 'tf-pl-weg-jetzt' });
      const L = reihe[reihe.length - 1]; mk('circle', { cx: X(L.d).toFixed(1), cy: Y((L.lo + L.hi) / 2).toFixed(1), r: 3.5, class: 'tf-pl-weg-end' });
      sv.setAttribute('aria-label', WEG_NAME[k] + ': jetzt ' + fmt(k, jetzt) + ', ' + (PL.rennen ? 'am Renntag ' : 'am Planende ') + zahl(k, Math.min(L.lo, L.hi)) + ' bis ' + fmt(k, Math.max(L.lo, L.hi)) + ' – wenn du den Plan durchziehst');
      // Monate unter der Kurve (HTML – wächst mit der Schriftgröße)
      const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], mon = el('div', { class: 'tf-pl-weg-mon', 'aria-hidden': 'true' });
      let m = reihe[0].d.slice(0, 7), schritt = (t1 - t0) / DAY > 200 ? 2 : 1, n = 0;
      for (let d = plus(m + '-01', 32).slice(0, 7) + '-01'; d < reihe[reihe.length - 1].d; d = plus(d, 32).slice(0, 7) + '-01') { if (n++ % schritt === 0) mon.appendChild(el('span', { style: 'left:' + ((100 * (X(d) - 0)) / W).toFixed(1) + '%', text: MON[+d.slice(5, 7) - 1] })); m = d; }
      const kopfZ = el('div', { class: 'tf-pl-weg-y' }, el('span', null, el('small', { text: 'jetzt' }), el('b', { class: 'num', text: fmt(k, jetzt) })),
        el('span', null, el('small', { text: PL.rennen ? 'am Renntag' : 'am Planende' }), el('b', { class: 'num', text: zahl(k, tempo ? Math.max(L.lo, L.hi) : Math.min(L.lo, L.hi)) + '–' + fmt(k, tempo ? Math.min(L.lo, L.hi) : Math.max(L.lo, L.hi)) })));
      const leg = el('div', { class: 'tf-pl-weg-leg', 'aria-hidden': 'true' }, el('span', { class: 'band' }, el('i'), 'Plan durchziehen'),
        reihe.every((r) => r.b != null) ? el('span', { class: 'bisher' }, el('i'), 'so wie zuletzt') : null, el('span', { class: 'h' }, el('i'), 'Stunden pro Woche'));
      inhalt.replaceChildren(kopfZ, el('div', { class: 'tf-pl-weg-c' }, sv, mon), leg);
    };
    if (ks.length > 1) {
      const g = el('div', { class: 'tf-seg tf-pl-weg-seg', role: 'group', 'aria-label': 'Welcher Wert?' });
      ks.forEach((k2) => { const b = el('button', { type: 'button', 'aria-pressed': String(k2 === wegWahl) }, WEG_NAME[k2]); b.addEventListener('click', () => { wegWahl = k2; $$('button', g).forEach((y) => y.setAttribute('aria-pressed', String(y === b))); malen(); }); g.appendChild(b); });
      c.appendChild(g);
    }
    c.appendChild(inhalt); malen();
    // Was die Kurve sagt: Stunden, Ziel erreicht, Plan-Treue
    const S = [];
    const hTxt = (h) => nf(h, h % 1 ? 1 : 0) + ' h';
    if (D.hErst && D.hMax) S.push('Der Plan steigert den Umfang höchstens 10 % pro Woche ab deinem jetzigen Training: von ' + hTxt(D.hErst) + ' auf ' + hTxt(D.hMax) + ' pro Woche' + (D.hBlock && D.hBlock > D.hMax + 0.25 ? ' (Blockwochen bis ' + hTxt(D.hBlock) + ')' : '') + (D.erreicht ? ' – deine ' + hTxt(D.ziel) + ' erreichst du ab ' + dm(D.erreicht.start) + ' (Woche ' + (PL.W.findIndex((w) => w.start === D.erreicht.start) + 1) + ').' : D.ziel && D.hMax < D.ziel - 0.5 ? ' – deine ' + hTxt(D.ziel) + ' erreicht er vor dem Tapering nicht.' : '.') + ' Darum wirken mehr Stunden vor allem in den Monaten vor dem Rennen.');
    if (D.Rend.treue != null && D.Rend.treue < 0.95) S.push('Gestrichelt: so wie zuletzt – ' + Math.round(D.Rend.treue * 100) + ' % der geplanten Belastung in den letzten 4 Wochen.');
    S.push('Eine Schätzung aus Studien, kein Versprechen – nach jedem Test rechnet die App mit deinem neuen Wert weiter.');
    c.appendChild(el('div', { class: 'tf-pl-weg-t' }, ...S.map((x) => el('p', { text: x }))));
    return c;
  }
  /* ---------- Version 55: Profi-Karte ----------
     Für die gewählte Woche in Zahlen, was den Profi-Modus ausmacht: Stunden (Blockwoche, Entlastung), Einheiten und Doppeltage,
     harte und lange Einheiten, die Laufbremse (geplant gegen erlaubt, dazu das Ziel des Plans), die Verpflegung auf langen
     Ausfahrten, die nächste Blockwoche und was bei schlechter Erholung passiert. */
  function profiKarte(PL, i) {
    const w = PL.W[i], { ES } = wocheVon(PL, i), alle = ES.flat().filter((s) => s.typ !== 'rennen');
    const min = alle.reduce((x, s) => x + s.min, 0), doppel = ES.filter((L) => L.filter((s) => s.sport !== 'mobil' && s.typ !== 'rennen').length >= 2).length;
    const hart = alle.filter((s) => s.hart === 2 && !s.lang).length, lang = alle.filter((s) => s.lang).length, lauf = alle.filter((s) => s.sport === 'laufen').reduce((x, s) => x + s.min, 0);
    const art = w.block ? 'Blockwoche' : w.leicht ? 'Entlastung' : PHASE[w.phase][0];
    const c = karte({ farbe: 'red', icon: 'i-trophy', titel: 'Profi-Modus', sub: 'Woche ' + (i + 1) + ' · ' + art });
    c.id = 'plan-profi-karte'; c.classList.add('tf-pl-profi');
    const kpi = (name, wert, sub) => el('div', { class: 'tf-pl-pk' }, el('small', { text: name }), el('b', { class: 'num', text: wert }), el('small', { text: sub }));
    c.appendChild(el('div', { class: 'tf-pl-pks' },
      kpi('Woche', dauer(min), w.block ? 'Block, +' + Math.round((w.h / (w.basisH || w.h) - 1) * 100) + ' %' : art),
      kpi('Einheiten', String(alle.length), doppel === 1 ? '1 Doppeltag' : doppel + ' Doppeltage'),
      kpi('Hart', String(hart), lang === 1 ? '1 lange' : lang + ' lange')));
    if (w.laufMax != null) {
      const skala = Math.max(w.laufMax, lauf) || 1, gebremst = w.laufGebremst >= 5;
      c.appendChild(el('div', { class: 'tf-pl-pb', id: 'plan-profi-lauf' },
        el('div', { class: 'tf-pl-pb-k' }, el('span', { text: 'Laufbremse' }), el('b', { class: 'num', text: dauer(lauf) + ' geplant · ' + dauer(w.laufMax) + ' erlaubt' })),
        el('div', { class: 'tf-pl-pb-spur', role: 'img', 'aria-label': 'Laufen diese Woche ' + dauer(lauf) + ' geplant, ' + dauer(w.laufMax) + ' erlaubt' },
          el('i', { class: 'voll', style: 'width:' + Math.min(100, (100 * lauf) / skala).toFixed(1) + '%' }), el('i', { class: 'grenze', style: 'left:' + Math.min(100, (100 * w.laufMax) / skala).toFixed(1) + '%' })),
        el('p', { class: 'tf-pl-pb-t', text: (gebremst ? 'Gebremst: ' + dauer(w.laufGebremst) + ' Laufen fährst du diese Woche als Rad. ' : 'Diese Woche bremst sie nicht – Laufen bleibt unter der Grenze. ') + 'Die Grenze wächst höchstens 8 % pro Belastungswoche. Strich: erlaubt.' })));
    }
    const radLang = alle.filter((s) => s.sport === 'rad' && s.min >= 150).length, nb = PL.W.find((x, j) => j > i && x.block);
    const zeile = (icon, titel, text, id) => el('p', { class: 'tf-pl-pz', id: id || null }, svgIco(icon), el('span', null, el('b', { text: titel + ' ' }), text));
    const a = athlet(), wenig = a.kh_g_h_min && a.kh_g_h_max && +a.kh_g_h_max < 100, vor = radLang ? (radLang === 1 ? 'Eine Ausfahrt' : radLang + ' Ausfahrten') + ' ab 2,5 h' : 'Auf langen Ausfahrten';
    c.appendChild(zeile('i-food', 'Verpflegung', wenig ? vor + ': In deinem Profil stehen ' + khRad(PL) + ' g Kohlenhydrate pro Stunde. Profis nehmen auf langen Einheiten oft 90–120 g – das muss der Darm üben, darum in kleinen Schritten steigern.'
      : vor + (radLang ? ': ' : ' ') + khRad(PL) + ' g Kohlenhydrate pro Stunde üben – der Darm gewöhnt sich an große Mengen, im Rennen zählt jedes Gramm.', 'plan-profi-kh'));
    c.appendChild(zeile('i-mountain', 'Blockwoche', w.block ? 'Diese Woche – etwa 12 % mehr als sonst, vor allem auf dem Rad. Danach eine Woche Entlastung.' : nb ? 'Woche ' + (nb.i + 1) + ' ab ' + dm(nb.start) + ' mit ' + nf(nb.h, 1) + ' h – danach eine Woche Entlastung.' : 'Keine weitere in diesem Plan.', 'plan-profi-block'));
    c.appendChild(zeile('i-heart', 'Erholung', 'Ist dein Tune morgens rot, wird die harte Einheit locker. Doppeltage: 4–6 Stunden Pause, dazwischen essen.'));
    c.appendChild(el('p', { class: 'tf-w-quelle tf-pl-pq' }, svgIco('i-book'), el('span', { text: 'Muñoz et al., IJSPP 2014 · Aubry et al., Med Sci Sports Exerc 2014 · Nielsen et al., J Orthop Sports Phys Ther 2014 · Podlogar et al., Eur J Appl Physiol 2022' })));
    if (window.tfWissen && tfWissen.begriff && tfWissen.begriff('profi_modus')) c.appendChild(el('div', { class: 'tf-w-chips' }, el('button', { type: 'button', class: 'tf-w-chip', 'data-begriff-auf': 'profi_modus' }, 'Profi-Modus erklärt')));
    return c;
  }
  function warumKarte(PL) {
    const c = karte({ farbe: 'gold', icon: 'i-book', titel: 'Warum der Plan so aussieht', sub: 'Die Regeln dahinter – mit Quellen', span2: true });
    const P2 = PL.P, R = [];
    if (PL.E.length) R.push(['Etwa 80 % locker', 'Die meisten Einheiten sind locker, nur wenige hart. So kannst du die harten wirklich hart machen – das Muster der besten Ausdauersportler.', 'Seiler, IJSPP 2010 · Stöggl & Sperlich, Front Physiol 2014', 'polarisiert']);
    R.push(['Langsam steigern', 'Der Umfang steigt um höchstens etwa 10 % pro Woche, ausgehend von deinem jetzigen Training. Sprünge erhöhen das Verletzungsrisiko – Sehnen und Knochen passen sich langsamer an als Herz und Lunge.', 'Gabbett, Br J Sports Med 2016 · Nielsen et al., J Orthop Sports Phys Ther 2014', 'acwr']);
    if (PL.profi) R.push(['Profi: viel Zeit, fast alles locker', 'Die zusätzlichen Stunden sind locker – bei Ironman-Athleten ging mehr Zeit im lockeren Bereich mit schnelleren Zeiten einher. Dazu bis zu drei harte Einheiten, Doppeltage und vor jeder Entlastung eine Blockwoche mit etwa 12 % mehr.', 'Muñoz et al., IJSPP 2014 · Neal et al., J Sports Sci 2011 · Aubry et al., Med Sci Sports Exerc 2014', 'profi_modus']);
    if (PL.profi && PL.laufStart != null) R.push(['Laufbremse: höchstens 8 % mehr', 'Laufen belastet Knochen und Sehnen am stärksten. Darum wächst es langsamer als der Rest – was darüber hinausginge, fährt Rad. So kommt der große Umfang aus Rad und Schwimmen.', 'Nielsen et al., J Orthop Sports Phys Ther 2014 · Gabbett, Br J Sports Med 2016', 'profi_modus']);
    R.push(['Entlastung alle ' + ([3, 4].includes(P2.rhythmus) ? P2.rhythmus : PL.niv === 0 ? 3 : 4) + ' Wochen', 'Eine leichtere Woche lässt die Anpassung ankommen. Stärker wirst du in der Erholung.', 'Issurin, Sports Med 2010', 'entlastungswoche']);
    if (PL.E.length && P2.modell === 'pyr') R.push(['Mehr Schwelle (pyramidal)', 'Deine harten Einheiten sind eher Schwelle und Sweet Spot als kurze Spitzen – gut dosierbar und nah am Renntempo langer Rennen. Die meisten Minuten bleiben trotzdem locker.', 'Stöggl & Sperlich, Front Physiol 2014', 'polarisiert']);
    if (PL.E.length && P2.modell === 'pol') R.push(['Mehr Spitze (polarisiert)', 'Im Aufbau ersetzen kurze, sehr harte Intervalle die Schwellenarbeit. Dafür bleibt der Rest konsequent locker – kaum Grauzone.', 'Seiler, IJSPP 2010', 'polarisiert']);
    if (PL.E.length && P2.tests) R.push(['Leistungstests', 'In jeder zweiten Entlastungswoche ein Test, wenn du ausgeruht bist. So passen Zonen, Watt und Tempo immer zu deiner aktuellen Form.', 'Allen & Coggan 2019 · Wakayoshi et al., Eur J Appl Physiol 1992', 'testen']);
    R.push(['Harte Tage hart, lockere locker', 'Zwischen harten Einheiten liegt mindestens ein lockerer Tag. ' + (P2.sporte.includes('kraft') && PL.E.length ? 'Kraft liegt bevorzugt auf den harten Tagen, damit die lockeren wirklich locker bleiben.' : ''), 'Seiler, IJSPP 2010', 'superkompensation']);
    if (P2.sporte.includes('kraft')) R.push([PL.E.length ? 'Kraft 1–2× pro Woche' : 'Kraft an mehreren Tagen', PL.E.length ? 'Schweres Krafttraining verbessert die Ökonomie und senkt Sportverletzungen deutlich – ohne dich schwerer zu machen.' : 'Jede große Muskelgruppe zweimal pro Woche bringt mehr als einmal.', PL.E.length ? 'Rønnestad & Mujika, Scand J Med Sci Sports 2014 · Lauersen et al., Br J Sports Med 2014' : 'Schoenfeld et al., Sports Med 2016', 'maximalkraft']);
    if (PL.rennen) R.push(['Tapering vor dem Rennen', 'In den letzten Wochen sinkt der Umfang stufenweise um 40–60 %, die Intensität bleibt. So bist du am Renntag frisch und fit zugleich.', 'Bosquet et al., Med Sci Sports Exerc 2007', 'tapering']);
    if (P2.ziel === 'fit') R.push(['Nach WHO-Empfehlung', '150–300 Minuten moderate Bewegung pro Woche und Kraft an zwei Tagen – das schützt Herz, Stoffwechsel und Psyche.', 'Bull et al., Br J Sports Med 2020', 'who']);
    R.push(['Hör auf deinen Körper', 'Ist dein Tune rot, wird aus der harten Einheit eine lockere. HRV-gesteuertes Training brachte in Studien gleich gute oder bessere Ergebnisse.', 'Kiviniemi et al., Eur J Appl Physiol 2007 · Javaloyes et al., IJSPP 2019', 'hrv_korridor']);
    const list = el('div', { class: 'tf-faqs' });
    R.forEach(([t, txt, q, b]) => { const d = el('details', { class: 'tf-faq' }, el('summary', null, el('span', { text: t }), svgIco('i-chev')), el('div', { class: 'tf-faq-a' }, el('p', { text: txt }), el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: q })), window.tfWissen && tfWissen.begriff(b) ? el('div', { class: 'tf-w-chips' }, (() => { const x = el('button', { type: 'button', class: 'tf-w-chip', 'data-begriff-auf': b }, tfWissen.begriff(b).name + ' erklärt'); return x; })()) : null)); list.appendChild(d); });
    c.appendChild(list);
    return c;
  }
  function aktionen() {
    const a1 = el('button', { type: 'button', class: 'tf-btn', id: 'plan-bearbeiten' }, svgIco('i-edit'), ' Plan bearbeiten');
    a1.addEventListener('click', () => { E = JSON.parse(JSON.stringify(P)); schritt = 0; renderPlan(); window.scrollTo({ top: 0 }); });
    const a2 = el('button', { type: 'button', class: 'tf-btn tf-btn-plain tf-btn-danger' }, 'Plan löschen');
    a2.addEventListener('click', async () => { // Version 68: Rückfrage wie auf dem iPhone statt „noch einmal tippen“
      if (!(await T.ui.frage({ titel: 'Plan löschen?', text: 'Alle Wochen, deine Änderungen und Haken gehen verloren. Deine Aufzeichnungen von der Uhr bleiben.', ja: 'Plan löschen', gefahr: true }))) return;
      P = null; E = null; cache.k = null; speichern(true); renderPlan(); A().toast('Plan gelöscht');
    });
    const a3 = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'plan-kalender' }, svgIco('i-cal'), ' In Kalender exportieren');
    a3.addEventListener('click', kalenderBlatt);
    return el('div', { class: 'tf-form-actions tf-pl-akt' }, a3, a1, a2);
  }

  /* Version 12 zeigte die Einheit des Tages auf Heute als große gemalte Karte (Gestern | Heute | Morgen, Ablauf als Balken).
     Seit Version 51 steht dort die ruhige Karte „Heute“ (siehe heuteKarte) – die Form der Einheit bleibt im Plan. */
  const STUFE = { schwelle: 0.82, sweetspot: 0.74, hart: 0.96, renn: 0.78, mittel: 0.62, test: 1, locker: 0.5 };
  /* ---------- Version 20: Form der Einheit für jede Einheit – Abschnitte [{ min, h, t, hoch }] ----------
     min = Dauer (bei Schwimmen Meter/100), h = Höhe 0–1 (Anstrengung), t = Beschriftung, hoch = zählt als harter Teil. */
  function profil(s, D) {
    if (!D || !D.bau || !D.bau.length) return null;
    if (D.ablauf && BK()) return BK().form(D.ablauf); // Version 70: aus den Blöcken
    const zahl = (re, t) => { const x = re.exec(t || ''); return x ? +String(x[1]).replace(',', '.') : null; };
    const mz = (v) => String(Math.round(v * 10) / 10).replace('.', ',') + '′';
    const m = s.min || 0, art = D.art || 'locker', R = [], h = STUFE[art] || 0.8, typ = s.typ || '';
    const seg = (min, hh, t, hoch) => { if (min > 0) R.push({ min, h: hh, t: t || '', hoch: !!hoch }); };
    const reihe = (n, an, ab, hAn, hAb) => { for (let k = 0; k < n; k++) { seg(an, hAn, k === 0 || k === n - 1 ? mz(an) : '', true); if (k < n - 1) seg(ab, hAb, k === 0 ? mz(ab) : ''); } };
    const ein0 = zahl(/^(\d+)\s*min\s*(?:ein|aufw|zügig gehen)/i, D.bau[0]), aus0 = zahl(/^(\d+)\s*min\s*(?:aus|ab|gehen)/i, D.bau[D.bau.length - 1]);
    const haupt = D.bau.find((b) => /\d+\s*×\s*\d+(?:,\d+)?\s*min/.test(b)), stueck = D.bau.find((b) => /\d+\s*min am Stück/.test(b));
    if (s.sport === 'schwimmen') { // Meter: 100 m ≙ eine Einheit Breite
      D.bau.forEach((b, i) => {
        const liste = /^\d+\s*m(,\s*\d+\s*m){2,}/.test(b) ? [...b.matchAll(/(\d+)\s*m\b/g)].map((q) => +q[1]) : null; // Version 24: „100 m, 200 m, 300 m …“ (Pyramide)
        if (liste) { const hoch = /schnell|CSS|Renntempo/i.test(b); liste.forEach((L, k) => seg(L / 100, hoch ? h : 0.45, k === 0 || k === liste.length - 1 ? L + ' m' : '', hoch)); return; }
        const y = /^(\d+)(?:–(\d+))?\s*m\b/.exec(b), x = y ? null : /(\d+)\s*×\s*(\d+)\s*m/.exec(b);
        if (y) { const L = +(y[2] || y[1]), hoch = /schnell|CSS|Renntempo/i.test(b) && !/einschwimmen|ausschwimmen|locker/i.test(b); seg(L / 100, hoch ? h : i === 0 ? 0.34 : i === D.bau.length - 1 ? 0.3 : 0.45, L + ' m', hoch); }
        else if (x) { const n = Math.min(20, +x[1]), L = +x[2] / 100, hoch = /CSS|Tempo|zügig|hart|schnell|Renntempo/i.test(b), hh = hoch ? h : /Technik|Paddles|Beine/i.test(b) ? 0.5 : 0.45; for (let k = 0; k < n; k++) seg(L, hh, k === 0 ? x[1] + ' × ' + x[2] + ' m' : '', hoch); }
      });
      return R.length >= 2 ? R : null;
    }
    if (s.sport === 'kraft' || s.sport === 'mobil' || (s.eigen && !['laufen', 'rad'].includes(s.sport))) return null; // keine Zeitform
    if (typ === 'lang_renn' && haupt) { // Version 24: lange Einheit mit Blöcken – locker, Blöcke, Rest locker
      const x = /(\d+)\s*×\s*(\d+)\s*min/.exec(haupt), n = +x[1], an = +x[2], ab = zahl(/dazwischen\s*(\d+)/, haupt) || 10, v = zahl(/^(\d+)\s*min/, D.bau[0]) || Math.round(m * 0.3);
      seg(v, 0.45, mz(v)); reihe(n, an, ab, STUFE.renn, 0.45); const rest = m - v - n * an - (n - 1) * ab; if (rest > 3) seg(rest, 0.45, 'locker'); return R;
    }
    if (typ === 'progressiv') { // Version 24: drei Stufen, jede höher als die vorige
      const L = D.bau.map((b) => zahl(/^(\d+)\s*min/, b)).filter((v) => v); if (L.length >= 3) { seg(L[0], 0.42, mz(L[0])); seg(L[1], STUFE.mittel || 0.62, mz(L[1])); seg(L[2], (STUFE.schwelle || 0.8) - 0.06, mz(L[2]), true); if (L[3]) seg(L[3], 0.3, 'aus'); return R; }
    }
    if (haupt) { // Intervalle: n × x min
      const x = /(\d+)\s*×\s*(\d+(?:,\d+)?)\s*min/.exec(haupt), n = Math.min(12, +x[1]), dm0 = +x[2].replace(',', '.');
      const pause = zahl(/dazwischen\s*(\d+(?:,\d+)?)\s*min/i, haupt) || (/gleich lang/.test(haupt) ? dm0 : zahl(/–\s*(\d+)\s*min/, haupt) || zahl(/,\s*(\d+)\s*min gehen/, haupt) || 2);
      const vor = D.bau.indexOf(haupt) > 0 && !ein0 ? zahl(/^(\d+)\s*min/, D.bau[0]) : null;
      if (ein0) seg(ein0, 0.34, mz(ein0)); else if (vor) seg(vor, 0.42, mz(vor));
      reihe(n, dm0, pause, /gehen/.test(haupt) ? 0.5 : h, /gehen/.test(haupt) ? 0.22 : 0.3);
      if (aus0) seg(aus0, 0.3, 'aus');
      return R.length >= 3 ? R : null;
    }
    if (stueck) { const v = zahl(/(\d+)\s*min am Stück/, stueck); if (ein0) seg(ein0, 0.34, mz(ein0)); seg(v, h, mz(v), true); if (aus0) seg(aus0, 0.3, 'aus'); return R; }
    const sek = D.bau.find((b) => /(\d+)\s*×\s*(\d+)\s*s/.test(b)); // Steigerungen, Antritte: 6 × 20 s
    if (sek) { const x = /(\d+)\s*×\s*(\d+)\s*s/.exec(sek), n = +x[1], an = +x[2] / 60, ab = zahl(/dazwischen\s*(\d+)\s*s/, sek) ? zahl(/dazwischen\s*(\d+)\s*s/, sek) / 60 : /(\d+)–(\d+)\s*s/.test(sek) ? 1.25 : 1.5; const basis = zahl(/^(\d+)\s*min/, D.bau[0]) || Math.max(10, m - n * (an + ab)); seg(basis, 0.42, mz(basis)); reihe(n, an, ab, 0.92, 0.3); const a2 = zahl(/^(\d+)\s*min aus/, D.bau[D.bau.length - 1]); if (a2) seg(a2, 0.3, 'aus'); return R; }
    if (typ === 'lang' || typ === 'koppel') { // lang: locker, am Ende Renntempo; Koppel: Hälfte Renntempo
      const rt = D.bau.find((b) => /Renntempo/.test(b));
      if (typ === 'koppel') { if (rt) { seg(m / 2, 0.45, mz(m / 2)); seg(m / 2, STUFE.renn, 'Renntempo', true); } else seg(m, 0.45, mz(m)); return R; }
      if (rt && /letzten\s*(\d+)/.test(rt)) { const e = +/letzten\s*(\d+)/.exec(rt)[1]; seg(m - e - 5, 0.45, mz(m - e - 5)); seg(e, STUFE.renn, 'Renntempo', true); seg(5, 0.3, 'aus'); return R; }
      if (rt && /×\s*(\d+)–(\d+)\s*min/.test(rt)) { const x = /(\d+)(?:–\d+)?\s*×\s*(\d+)–(\d+)\s*min/.exec(rt), n = +x[1], an = (+x[2] + +x[3]) / 2, ab = zahl(/dazwischen\s*(\d+)/, rt) || 10, v = Math.round(m * 0.3); seg(v, 0.45, mz(v)); reihe(n, an, ab, STUFE.renn, 0.45); const rest = m - v - n * an - (n - 1) * ab; if (rest > 3) seg(rest, 0.45, 'locker'); return R; }
      seg(m, 0.45, mz(m)); return R;
    }
    if (typ === 'test') { if (s.sport === 'rad') { seg(20, 0.4, '20′'); seg(20, 1, '20′ alles', true); seg(15, 0.3, 'aus'); } else { seg(15, 0.4, '15′'); seg(Math.max(18, Math.round(m - 25)), 1, '5 km', true); seg(10, 0.3, 'aus'); } return R; }
    if (typ === 'laufgehen') { const x = D.bau.find((b) => /×\s*\d+\s*min locker laufen/.test(b)); if (x) { const y = /(\d+)\s*×\s*(\d+)\s*min locker laufen,\s*(\d+)\s*min gehen/.exec(x); if (y) { seg(5, 0.25, '5′ gehen'); reihe(+y[1], +y[2], +y[3], 0.5, 0.22); seg(5, 0.25, 'gehen'); return R; } } }
    if (D.bau.length === 1 || typ === 'locker' || typ === 'eigen') { seg(m, art === 'hart' ? 0.9 : art === 'mittel' ? 0.62 : 0.45, mz(m), art === 'hart'); return R; }
    // Sonst: jede Zeile mit Minuten wird ein Abschnitt
    D.bau.forEach((b, i) => { const v = zahl(/^(\d+)\s*min/, b); if (v) seg(v, i === 0 ? 0.34 : i === D.bau.length - 1 ? 0.3 : h, mz(v), i > 0 && i < D.bau.length - 1); });
    return R.length ? R : null;
  }
  const formVariiert = (R) => !!R && R.length >= 2 && new Set(R.map((r) => Math.round(r.h * 10))).size >= 2;
  /* Diagramm „Form der Einheit“: Zeit von links nach rechts, Höhe = Anstrengung, harte Teile in der Farbe der Art, Rest ruhig. */
  function formChart(R, D, s) {
    const NS = 'http://www.w3.org/2000/svg', W = 320, H = 92, pb = 18, pt = 6, gesamt = R.reduce((x, r) => x + r.min, 0) || 1;
    const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 ' + W + ' ' + (H + pb)); sv.setAttribute('class', 'tf-form'); sv.setAttribute('role', 'img');
    const schwimm = s.sport === 'schwimmen';
    sv.setAttribute('aria-label', 'Form der Einheit: ' + R.map((r) => (schwimm ? Math.round(r.min * 100) + ' m' : Math.round(r.min) + ' min') + (r.hoch ? ' zügig' : ' ruhig')).join(', '));
    const farbe = 'var(--tf-' + (ART_FARBE[D.art] || 'blue') + ')';
    const mk = (n, at) => { const e = document.createElementNS(NS, n); Object.keys(at).forEach((k) => e.setAttribute(k, at[k])); sv.appendChild(e); return e; };
    [0.25, 0.5, 0.75, 1].forEach((f) => mk('line', { x1: 0, x2: W, y1: (pt + (H - pt) * (1 - f)).toFixed(1), y2: (pt + (H - pt) * (1 - f)).toFixed(1), class: 'tf-form-netz' }));
    let x = 0;
    R.forEach((r) => {
      const w = (W * r.min) / gesamt, hh = Math.max(3, (H - pt) * r.h);
      mk('rect', { x: (x + 0.5).toFixed(1), y: (H - hh).toFixed(1), width: Math.max(0.5, w - 1).toFixed(1), height: hh.toFixed(1), rx: 2, fill: r.hoch ? farbe : 'currentColor', opacity: r.hoch ? 0.95 : 0.22, class: r.hoch ? 'hoch' : 'tief' });
      if (r.t && w > 18) { const t = mk('text', { x: (x + w / 2).toFixed(1), y: H + 13, 'text-anchor': 'middle', class: 'tf-form-t' }); t.textContent = r.t; }
      x += w;
    });
    // Zeitachse: Striche je 10 bzw. 15 min (Schwimmen: je 500 m)
    const schritt = schwimm ? 5 : gesamt > 90 ? 30 : gesamt > 45 ? 15 : 10;
    for (let v = schritt; v < gesamt; v += schritt) mk('line', { x1: ((W * v) / gesamt).toFixed(1), x2: ((W * v) / gesamt).toFixed(1), y1: H, y2: H + 4, class: 'tf-form-tick' });
    return sv;
  }
  /* Version 24: Wellenform – die Einheit als Reihe feiner Striche, jeder Strich gleich viel Zeit. Höhe = Anstrengung,
     harte Teile in der Farbe der Art, der Rest in Tinte. Gleichmäßige Einheiten bleiben flach – das ist die
     Information, kein Zufall. Dieselbe Form wie im großen Diagramm, nur als Signatur jeder Einheit. */
  function formWelle(R, D, o) {
    o = o || {};
    const NS = 'http://www.w3.org/2000/svg', n = o.n || 96, sw = o.sw || 4, H = o.h || 32, W = n * sw, gesamt = R.reduce((x, r) => x + r.min, 0) || 1;
    const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H); sv.setAttribute('preserveAspectRatio', 'none');
    sv.setAttribute('class', 'tf-welle' + (o.cls ? ' ' + o.cls : '')); sv.setAttribute('aria-hidden', 'true');
    const farbe = 'var(--tf-' + (ART_FARBE[D.art] || 'blue') + ')', ende = [];
    let acc = 0; R.forEach((r) => { acc += r.min; ende.push(acc); });
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * gesamt) / n; let k = ende.findIndex((e) => t <= e); if (k < 0) k = R.length - 1;
      const r = R[k], hh = Math.max(2.5, (H - 1) * Math.min(1, Math.max(0.14, r.h)));
      const e = document.createElementNS(NS, 'rect');
      e.setAttribute('x', (i * sw + sw * 0.18).toFixed(2)); e.setAttribute('y', (H - hh).toFixed(2)); e.setAttribute('width', (sw * 0.64).toFixed(2)); e.setAttribute('height', hh.toFixed(2)); e.setAttribute('rx', (sw * 0.32).toFixed(2));
      e.setAttribute('class', r.hoch ? 'hoch' : 'tief'); if (r.hoch) e.style.fill = farbe;
      sv.appendChild(e);
    }
    return sv;
  }
  function formMini(R, D) { // kleine Form in der Wochenliste – seit Version 24 als kleine Wellenform
    return formWelle(R, D, { n: 13, sw: 3.4, h: 16, cls: 'tf-form-mini' });
  }
  function zielZahl(s, D) { // der große Zielbereich der Karte: Watt, Puls oder Tempo
    const t = (D.ziele || []).join(' · '), a = athlet();
    let x = /(\d{2,4})–(\d{2,4}) W/.exec(t); if (x) return { lo: +x[1], hi: +x[2], u: 'W', txt: x[1] + '–' + x[2], skala: a.ftp_ref_w ? [Math.round(a.ftp_ref_w * 0.4 / 10) * 10, Math.round(a.ftp_ref_w * 1.3 / 10) * 10] : null };
    x = /(\d:\d\d)–(\d:\d\d)\s*\/km/.exec(t); if (x) return { txt: x[1] + '–' + x[2], u: '/km' };
    x = /etwa (\d:\d\d)\s*\/km/.exec(t); if (x) return { txt: x[1], u: '/km' };
    x = /Puls (\d{2,3})–(\d{2,3})/.exec(t); if (x) return { lo: +x[1], hi: +x[2], u: 'bpm', txt: x[1] + '–' + x[2], skala: [90, a.hf_max || 200] };
    x = /Puls unter (\d{2,3})/.exec(t); if (x) return { lo: 90, hi: +x[1], u: 'bpm', txt: 'unter ' + x[1], skala: [90, a.hf_max || 200] };
    x = /Puls über (\d{2,3})/.exec(t); if (x) return { lo: +x[1], hi: a.hf_max || +x[1] + 15, u: 'bpm', txt: 'über ' + x[1], skala: [90, a.hf_max || 200] };
    x = /(\d:\d\d)\s*\/100\s*m/.exec(t); if (x) return { txt: x[1], u: '/100 m' };
    return null;
  }
  /* ---------- Version 53: „Warum diese Einheit“ ----------
     Hinter dem kleinen i an jeder Einheit: was sie trainiert, warum sie genau so lang ist, warum sie in dieser Woche und an
     diesem Tag steht und was sie dir im Rennen bringt. Die Gründe kommen aus denselben Regeln, nach denen der Plan sie gebaut
     hat (Phase, Wochenumfang, Anteil der langen Einheit, Obergrenzen je Ziel und Niveau, Mindestdauer harter Einheiten) –
     die Sätze und Studien stehen im Motor (alltag-motor.js), damit sie sich prüfen lassen. */
  function tagImPlan(PL, datum) { const i = wocheIndex(PL, datum); if (i == null) return null; return { i, w: PL.W[i], L: wocheVon(PL, i).ES[wt(datum)] || [] }; }
  function warumKontext(s, datum, D0) {
    laden(); if (!P || !s) return null;
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null;
    const w = PL.W[i], ES = wocheVon(PL, i).ES, niv = PL.niv, R = PL.key ? RENN[PL.key] : null, D = D0 || beschreiben(s, PL, w);
    const titel = (x, w2) => String(beschreiben(x, PL, w2 || w).titel).replace(/[.!]$/, '');
    const echt = (L) => (L || []).filter((x) => x.typ !== 'rennen');
    const alle = echt(ES.flat()), min = alle.reduce((a, x) => a + x.min, 0);
    const vor = i > 0 ? echt(wocheVon(PL, i - 1).ES.flat()) : null, vor2 = i > 1 ? echt(wocheVon(PL, i - 2).ES.flat()) : null;
    const typenVor = new Set(); for (let j = Math.max(0, i - 3); j < i; j++) wocheVon(PL, j).ES.flat().forEach((x) => typenVor.add(x.sport + '.' + x.typ));
    const neu = i > 0 ? [...new Set(alle.filter((x) => (x.q || x.lang) && !typenVor.has(x.sport + '.' + x.typ)).map((x) => titel(x)))].slice(0, 2) : [];
    const streifen = []; for (let j = Math.max(0, i - 3); j <= Math.min(PL.N - 1, i + 2); j++) { const W2 = PL.W[j], m2 = echt(wocheVon(PL, j).ES.flat()).reduce((a, x) => a + x.min, 0); streifen.push({ nr: j + 1, h: m2 / 60, min: m2, phase: W2.phase, name: PHASE[W2.phase][0], farbe: PHASE[W2.phase][1], leicht: !!W2.leicht, ist: j === i }); } // die Summe der geplanten Einheiten – wie im Satz darunter
    const sportMin = alle.filter((x) => x.sport === s.sport).reduce((a, x) => a + x.min, 0), nSport = alle.filter((x) => x.sport === s.sport).length;
    const langE = alle.find((x) => x.sport === s.sport && x.lang), woche = { nr: i + 1, N: PL.N, phaseName: PHASE[w.phase][0], phaseText: PHASE[w.phase][2], leicht: !!w.leicht, min, vorMin: vor ? vor.reduce((a, x) => a + x.min, 0) : null, vorLeicht: i > 0 && !!PL.W[i - 1].leicht, vor2Min: vor2 ? vor2.reduce((a, x) => a + x.min, 0) : null, hart: alle.filter((x) => x.hart === 2 && !x.lang).map((x) => titel(x)), neu, streifen, sportMin, nSport, langMin: langE ? langE.min : null };
    // Nachbartage – auch über die Wochengrenze
    const nachbar = (n) => { const d2 = plus(datum, n), T2 = tagImPlan(PL, d2); if (!T2) return {}; const L = echt(T2.L), top = L.find((x) => x.hart === 2 && !x.lang) || L.find((x) => x.lang), renn = T2.L.some((x) => x.typ === 'rennen'); return { hart: renn || L.some((x) => x.hart === 2 && !x.lang), lang: L.some((x) => x.lang), titel: renn ? 'dein Rennen' : top ? titel(top, T2.w) : '' }; };
    // Grenzen, nach denen der Plan die Länge gesetzt hat
    const ausdauer = AUSDAUER.includes(s.sport), grenzen = {};
    if (ausdauer) {
      grenzen.minmin = MINMIN[s.sport][niv]; grenzen.sessmax = w.phase === 'rennwoche' ? RW_CAP[s.sport] : PL.profi ? PROFI.sessmax[s.sport] : SESSMAX[s.sport][niv]; // Version 55: im Profi-Modus dieselben Grenzen wie beim Bauen
      grenzen.qmin = Math.round(((QMIN[s.sport] || {})[s.typ] || 0) * (niv === 0 ? 0.85 : 1) * (w.phase === 'taper' ? 0.8 : 1)) || null;
      if (s.lang) {
        const wunsch = P.langMax && Number.isFinite(+P.langMax[s.sport]) ? zwischen(Math.round(+P.langMax[s.sport]), LANG_MAX[s.sport][0], LANG_MAX[s.sport][1]) : null;
        const cap00 = R && R.lang[s.sport] ? R.lang[s.sport][niv] : (LANG_STD[P.ziel] || LANG_STD.fit)[s.sport][niv];
        const cap0 = wunsch || (PL.profi ? Math.min(LANG_MAX[s.sport][1], Math.round((cap00 * PROFI.lang[s.sport]) / 5) * 5) : cap00);
        grenzen.langCap = Math.round(w.leicht ? cap0 * 0.7 : w.phase === 'taper' ? cap0 * (w.taperIdx === 0 ? 0.65 : 0.5) : cap0); grenzen.langCap0 = Math.round(cap0);
        grenzen.capGrund = wunsch ? 'wunsch' : R && R.lang[s.sport] ? 'rennen' : 'ziel';
      }
      if (s.typ === 'koppel' && R && R.koppelMin) grenzen.koppelMin = Math.round(R.koppelMin * (niv === 0 ? 0.8 : 1));
    }
    // So wächst die lange Einheit – drei Wochen zurück, drei voraus
    let verlauf = null;
    if (s.lang) { verlauf = []; for (let j = Math.max(0, i - 3); j <= Math.min(PL.N - 1, i + 3); j++) { const L = wocheVon(PL, j).ES.flat().filter((x) => x.sport === s.sport && x.lang); verlauf.push({ nr: j + 1, min: L.length ? Math.max(...L.map((x) => x.min)) : 0, ist: j === i, leicht: !!PL.W[j].leicht }); } }
    // Dieselbe Art Einheit in der nächsten Woche: der Hauptteil wächst
    let naechste = null;
    if (s.q && !s.lang && i + 1 < PL.N) { const n2 = wocheVon(PL, i + 1).ES.flat().find((x) => x.sport === s.sport && x.typ === s.typ); if (n2) { const b = (beschreiben(n2, PL, PL.W[i + 1]).bau || []).find((z) => /×|am Stück/.test(z)); if (b) naechste = b.replace(/[.!]$/, ''); } }
    // Laufen: längster Lauf der letzten 30 Tage und ein Sprung darüber (Frandsen et al. 2025)
    let laengster30 = null, sprung = null;
    if (s.sport === 'laufen' && s.lang) {
      const h0 = localDate(), bis = datum <= h0 ? plus(datum, -1) : h0, L = (rowsOf('belastung') || []).filter((b) => b && b.sport === 'run' && !b.eigen && b.date >= plus(datum, -30) && b.date <= bis && +b.min > 0);
      if (L.length) laengster30 = Math.round(Math.max(...L.map((b) => +b.min)));
      sprung = sicher(() => laufSprung(datum, s.min));
    }
    // Rennen
    let rennen = null, zielText = null, zielSatz = null;
    const artRenn = s.sport === 'rad' || s.sport === 'laufen' || s.sport === 'schwimmen' ? (ziele(s.sport, 'renn', PL) || [])[0] : null;
    if (PL.rennen && P.rdatum && datum <= P.rdatum) {
      const sp = sicher(() => (T.rrSplits ? T.rrSplits(P.rsport, P.rdist) : null)), legs = sp && sp.legs ? sp.legs : (PL.item ? PL.item.legs : []);
      rennen = { name: P.rname || (PL.item && PL.item.lang) || 'dein Rennen', tage: Math.round((tag(P.rdatum) - tag(datum)) / DAY), legs: (legs || []).filter((l) => ['swim', 'bike', 'run'].includes(l.typ)).map((l) => ({ typ: l.typ, km: l.km, t: l.t })) };
      zielText = artRenn || null;
    } else zielSatz = { basis: 'Dein Ziel: mehr Ausdauer. Jede Woche baut darauf auf – locker, regelmäßig, lange Einheiten wachsen langsam.', schneller: 'Dein Ziel: schneller werden. Die harten Einheiten setzen den Reiz, die lockeren tragen ihn.', fit: 'Dein Ziel: fit und gesund bleiben – Ausdauer, Kraft und Beweglichkeit im Wechsel.' }[P.ziel] || null;
    let kraftSatz = null;
    if (s.sport === 'kraft') { const KE = window.tfGym && tfGym.kraftEffekt ? sicher(() => tfGym.kraftEffekt()) : null; if (KE && KE.effekt && (KE.effekt.lauf.m > 0.0005 || KE.effekt.rad.m > 0.0005)) kraftSatz = 'Dein Kraft-Effekt im Moment: Laufen etwa +' + nf(KE.effekt.lauf.m * 100, 1) + ' %, Rad +' + nf(KE.effekt.rad.m * 100, 1) + ' % Ökonomie – geschätzt aus deinen Gewichten.'; }
    const c = { sport: s.sport, typ: s.typ, min: s.min, hart: s.hart, lang: !!s.lang, q: !!s.q, phase: w.phase, leicht: !!w.leicht, taperIdx: w.taperIdx, niveau: niv, woche, nachbarn: { vor: nachbar(-1), nach: nachbar(1) }, grenzen, verlauf, naechste, laengster30, laufSprung: sprung, sprung60: s.sport === 'laufen' && !s.lang && s.min < 55 ? sicher(() => laufSprung(datum, 60)) : null, rennen, rennName: rennen ? rennen.name : null, zielText, zielSatz, kraftSatz, bau: D.bau, wirkung: D.warum, quelle: D.quelle, wunsch: s.wunsch && s.wunsch.min0 ? { min0: s.wunsch.min0 } : null };
    const M = window.tfAlltagMotor; if (!M || !M.warumEinheit) return null;
    return { s, D, w, i, PL, datum, W: M.warumEinheit(c) };
  }
  // Was sich davon in deinen Daten zeigt – aus „Deine Entwicklung“
  function warumBeiDir(s, W) {
    const RB = window.tfRueckblick; if (!RB || !RB.ewZeile) return [];
    const ids = new Set(W.marker.map((m) => m.id)), wahl = [];
    if (s.sport === 'laufen' && (ids.has('grundlage') || ids.has('oekonomie') || ids.has('fett') || ids.has('haerte'))) wahl.push('lauf');
    if (s.sport === 'rad' && (ids.has('grundlage') || ids.has('fett') || ids.has('schwelle'))) wahl.push('rad');
    if (s.sport === 'schwimmen') wahl.push(ids.has('technik') ? 'zuege' : 'schwimmen');
    if (ids.has('haerte') || ids.has('fett')) wahl.push('entkopplung');
    if (ids.has('vo2max')) wahl.push('vo2');
    if (s.sport === 'laufen' && (ids.has('stuetz') || ids.has('oekonomie'))) wahl.push('kadenz');
    if (s.sport === 'kraft') wahl.push('kraft');
    if (ids.has('erholung')) wahl.push('hrv');
    if (ids.has('grundlage') && wahl.length < 2) wahl.push('puls');
    return [...new Set(wahl)].map((id) => sicher(() => RB.ewZeile(id))).filter(Boolean).slice(0, 2);
  }
  function warumBlatt(s, datum, o) {
    o = o || {};
    if (!window.tfWissen || !tfWissen.blatt) return;
    const K = sicher(() => warumKontext(s, datum, o.D)); if (!K) return;
    const { W, D } = K, sp = SP[s.sport] || SP.andere, farbe = s.typ === 'rennen' ? 'pink' : sp.farbe;
    const box = el('div', { class: 'tf-rm tf-wy', id: 'warum-blatt', style: '--c:var(--tf-' + farbe + ')' });
    const teil = (id, titel, ...kids) => el('section', { class: 'tf-wy-teil', id }, el('h3', { class: 'tf-wy-h', text: titel }), ...kids.filter(Boolean));
    box.append(el('p', { class: 'tf-wy-ab', text: 'Warum diese Einheit' }),
      el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: String(D.titel).replace(/[.!]$/, '') }),
      el('p', { class: 'tf-rm-sub num', text: [WT_LANG[wt(datum)] + ', ' + +datum.slice(8, 10) + '. ' + MON_LANG[+datum.slice(5, 7) - 1], dauer(s.min), ART_NAME[D.art] && s.sport !== 'mobil' ? ART_NAME[D.art] : null].filter(Boolean).join(' · ') }),
      el('p', { class: 'tf-wy-kern', id: 'warum-kern', text: W.kern }));
    // 1 · Was sie trainiert
    if (W.marker.length) box.appendChild(teil('warum-marker', 'Was sie trainiert',
      el('ul', { class: 'tf-wy-ml', role: 'list' }, ...W.marker.map((m) => el('li', { class: 'tf-wy-m', 'data-m': m.id },
        el('span', { class: 'tf-wy-mk' }, el('b', { text: m.name }), el('span', { class: 'tf-wy-st', role: 'img', 'aria-label': ['', 'etwas', 'deutlich', 'stark'][m.stufe] }, ...[1, 2, 3].map((n) => el('i', { class: n <= m.stufe ? 'an' : '' })))),
        el('small', { text: m.text })))),
      W.wirkung ? el('p', { class: 'tf-wy-p', text: W.wirkung }) : null));
    // 2 · Warum diese Länge
    const Dd = W.dauer;
    if (Dd && (Dd.satz || Dd.leiste)) {
      const kids = [];
      if (Dd.vorab) kids.push(el('p', { class: 'tf-wy-p tf-wy-vorab', text: Dd.vorab }));
      if (Dd.leiste) {
        const L = Dd.leiste, x = (m) => Math.min(100, (100 * m) / L.max) + '%';
        kids.push(el('div', { class: 'tf-wy-leiste', id: 'warum-leiste', role: 'img', 'aria-label': dauer(s.min) + ' – Richtwerte: ' + L.p.map((p) => dauer(p[0]) + ' ' + p[1]).join(', ') },
          el('div', { class: 'tf-wy-spur' }, el('i', { class: 'tf-wy-voll', style: 'width:' + x(L.plan) }), ...L.p.map((p) => el('i', { class: 'tf-wy-mark' + (p[0] <= L.plan ? ' drin' : ''), style: 'left:' + x(p[0]) }))),
          el('ol', { class: 'tf-wy-pl' }, ...L.p.map((p) => el('li', { class: p[0] <= L.plan ? 'drin' : '' }, el('b', { class: 'num', text: 'ab ' + dauer(p[0]) }), el('span', { text: p[1] })))),
          el('small', { class: 'tf-wy-rw', text: 'Richtwerte aus Studien und Trainingspraxis – je nach Tempo und Training früher oder später' })));
      }
      if (Dd.teile && Dd.teile.length) { // harte Einheit: Rahmen und Hauptteil im Verhältnis
        kids.push(el('div', { class: 'tf-wy-leiste tf-wy-teile', id: 'warum-teile', role: 'img', 'aria-label': Dd.teile.map((t) => t.t + ' ' + dauer(t.m)).join(', ') },
          el('div', { class: 'tf-wy-seg' }, ...Dd.teile.filter((t) => t.m > 0).map((t) => el('i', { class: 'tf-wy-sg ' + t.art, style: 'flex-grow:' + t.m }))),
          el('ol', { class: 'tf-wy-pl' }, ...Dd.teile.filter((t) => t.m > 0).map((t) => el('li', { class: t.art === 'hart' ? 'drin' : '' }, el('b', { class: 'num', text: dauer(t.m) }), el('span', { text: t.t }))))));
      }
      if (Dd.satz) kids.push(el('p', { class: 'tf-wy-p', text: Dd.satz }));
      if (Dd.verlauf) {
        const mx = Math.max(...Dd.verlauf.map((v) => v.min), 1);
        kids.push(el('div', { class: 'tf-wy-verlauf', id: 'warum-verlauf', role: 'img', 'aria-label': 'So wächst die lange Einheit: ' + Dd.verlauf.map((v) => 'Woche ' + v.nr + ' ' + (v.min ? dauer(v.min) : 'keine')).join(', ') },
          el('small', { text: 'So wächst sie' }),
          el('div', { class: 'tf-wy-vb' }, ...Dd.verlauf.map((v) => el('span', { class: 'tf-wy-vs' + (v.ist ? ' ist' : '') + (v.leicht ? ' leicht' : '') }, el('i', { style: 'height:' + Math.max(4, Math.round((100 * v.min) / mx)) + '%' }), el('em', { class: 'num', text: v.min ? (v.min >= 60 ? hmin(v.min * 60) : String(v.min)) : '–' }), el('small', { text: 'W' + v.nr }))))));
      }
      const qa = (frage, antwort) => (antwort ? el('div', { class: 'tf-wy-qa' }, el('b', { text: frage }), el('p', { text: antwort })) : null);
      const FR = Dd.fragen || { kuerzer: 'Warum nicht kürzer?', laenger: 'Warum nicht länger?' };
      kids.push(qa(FR.kuerzer, Dd.kuerzer), qa(FR.laenger, Dd.laenger));
      if (Dd.weiter) kids.push(el('p', { class: 'tf-wy-p tf-wy-weiter', text: Dd.weiter }));
      box.appendChild(teil('warum-dauer', 'Warum ' + dauer(s.min), ...kids));
    }
    // 3 · Warum in dieser Woche
    if (W.woche) {
      const Wo = W.woche, ST = Wo.streifen || [], mxh = Math.max(...ST.map((x) => x.h), 1);
      box.appendChild(teil('warum-woche', 'Warum in dieser Woche',
        ST.length > 1 ? el('div', { class: 'tf-wy-verlauf tf-wy-wochen', role: 'img', 'aria-label': 'Stunden pro Woche: ' + ST.map((x) => 'Woche ' + x.nr + ' ' + hmin(x.min * 60) + ' h, ' + x.name + (x.leicht ? ', Entlastung' : '')).join(' · ') }, el('small', { text: 'Stunden pro Woche' + (ST.some((x) => x.leicht) ? ' · umrandet: Entlastung' : '') }),
          el('div', { class: 'tf-wy-streifen' }, ...ST.map((x) => el('span', { class: 'tf-wy-sw' + (x.ist ? ' ist' : '') + (x.leicht ? ' leicht' : '') }, el('i', { style: 'height:' + Math.max(6, Math.round((100 * x.h) / mxh)) + '%' }), el('em', { class: 'num', text: hmin(x.min * 60) }), el('small', { text: x.ist ? 'diese' : 'W' + x.nr }))))) : null,
        el('p', { class: 'tf-wy-p', text: Wo.satz }), el('p', { class: 'tf-wy-p', text: Wo.fokus }), Wo.nachbarn ? el('p', { class: 'tf-wy-p tf-wy-nb', text: Wo.nachbarn }) : null));
    }
    // 4 · Im Rennen
    if (W.rennen && W.rennen.satz) box.appendChild(teil('warum-rennen', K.PL.rennen ? 'Im Rennen' : 'Für dein Ziel', el('p', { class: 'tf-wy-p', text: W.rennen.satz })));
    // 5 · So siehst du es bei dir
    const BD = warumBeiDir(s, W);
    if (BD.length) {
      const g = el('button', { type: 'button', class: 'tf-gym-link tf-wy-ew', id: 'warum-entwicklung' }, 'Deine Entwicklung', svgIco('i-chev'));
      g.addEventListener('click', () => { tfWissen.schliessen(); T.geh('training/entwicklung'); });
      box.appendChild(teil('warum-beidir', 'So siehst du es bei dir', el('ul', { class: 'tf-wy-bd', role: 'list' }, ...BD.map((z) => el('li', null, el('span', null, el('b', { text: z.name }), el('small', { text: z.sub })), el('span', { class: 'tf-wy-bdw' }, el('b', { class: 'num', text: z.wert }), z.delta ? el('small', { class: 'tf-ew-d ' + (z.ton || ''), text: z.delta }) : null)))), g));
    }
    if (W.quellen.length) box.appendChild(el('p', { class: 'tf-w-quelle tf-wy-q' }, svgIco('i-book'), el('span', { text: W.quellen.join(' · ') })));
    const fertig = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'warum-fertig' }, o.zurueck ? 'Zurück' : 'Fertig');
    fertig.addEventListener('click', () => { if (o.zurueck) o.zurueck(); else tfWissen.schliessen(); });
    box.appendChild(el('div', { class: 'tf-blatt-fuss' }, el('div', { class: 'tf-form-actions' }, fertig)));
    tfWissen.blatt(box);
  }
  // Das kleine i: öffnet „Warum diese Einheit“
  function warumKnopf(s, datum, o) {
    o = o || {};
    const b = el('button', { type: 'button', class: o.text ? 'tf-btn tf-btn-klein tf-wy-i mit' : 'tf-wy-i', 'aria-label': o.text ? null : 'Warum diese Einheit?', title: 'Warum diese Einheit?', 'data-warum': schluessel(datum, s) }, svgIco('i-i'), o.text ? ' ' + o.text : null);
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); warumBlatt(s, datum, o); });
    return b;
  }
  function heldEinheit(L) { // die wichtigste Einheit des Tages: das Rennen, sonst die härteste, sonst die längste
    return L.slice().sort((x, y) => (y.typ === 'rennen') - (x.typ === 'rennen') || (y.hart || 0) - (x.hart || 0) || y.min - x.min)[0];
  }
  /* Version 14: Welche Sportart startet „Heute“ selbst? Dann braucht der Startscreen keinen zweiten Start-Knopf darüber. */
  function heldHeute() {
    laden(); if (!P) return null;
    const PL = planJetzt(), h0 = localDate(), i = wocheIndex(PL, h0); if (i == null) return null;
    const L = wocheVon(PL, i).ES[wt(h0)], s = L.length ? heldEinheit(L) : null;
    return s && (s.sport === 'kraft' || s.sport === 'mobil') && !status(h0, s, L).ok ? s.sport : null;
  }
  /* ---------- Version 51: Heute – ruhig und knapp ----------
     Der Startscreen zeigt vier Dinge: den Tune, was heute ansteht, die Woche und – sobald trainiert ist – die Einheiten
     von heute mit dem Weg in die Analyse. Die Karte „Heute“ ersetzt die gemalte Plan-Bühne und die Karte „Heute
     trainiert“: je geplante Einheit eine Zeile (Titel, Sportart, Dauer, Zielbereich, der Kern in einem Satz), Erledigtes
     als Kachel mit Befund und „Analyse“. Die Karte „Diese Woche“ rechnet Montag bis Sonntag: trainiert (aufgezeichnet
     oder von Hand abgehakt) gegen noch geplant, darunter die sieben Tage als Kalenderleiste – ein Tipp öffnet die
     Tagesansicht. Beides geht auch ohne Plan (dann zählt, was aufgezeichnet ist).
     Gezählt wird so: Jede Aufzeichnung zählt mit ihrer Dauer (Kraft mit Pausen, wie in der Analyse). Eine geplante
     Einheit, die du von Hand abgehakt hast, zählt mit ihrer geplanten Dauer – außer es gibt schon eine Aufzeichnung
     dazu. „Noch geplant“ sind die offenen Einheiten von heute bis Sonntag; Verpasstes zählt nicht mehr dazu. */
  const hm = (min) => { const m = Math.max(0, Math.round(+min || 0)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const zahlFest = (t) => String(t || '').replace(/(\d) (?=(?:%|min|h|km|m|s|W|bpm|TSS|Wdh\.?|U\/min)(?![A-Za-zÄÖÜäöüß]))/g, '$1\u00a0'); // Zahl und Einheit brechen nicht getrennt um („gemacht 50 | min“)
  function tagLage(datum, PL, h0) { // ein Tag: geplant, aufgezeichnet, von Hand abgehakt, offen
    const art = datum < h0 ? 'war' : datum === h0 ? 'heute' : 'kommt', EI = window.tfEinheit;
    const ist = art !== 'kommt' && EI && EI.tagesListe ? sicher(() => EI.tagesListe(datum)) || [] : [];
    const i = PL ? wocheIndex(PL, datum) : null, w = i == null ? null : PL.W[i], L = i == null ? [] : wocheVon(PL, i).ES[wt(datum)] || [];
    const plan = L.map((s) => {
      const renn = s.typ === 'rennen', D0 = beschreiben(s, PL, w), st = renn ? { ok: false } : status(datum, s, L);
      const V = renn ? null : variante(s, D0, datum, PL, w, art === 'heute' && !st.ok), D = V ? V.D : D0;
      return { s, st, renn, V, D, min: Math.round(V ? V.min : s.min) || 0, k: schluessel(datum, s), titel: String(D.titel || '').replace(/[.!]$/, '') };
    });
    const gemessen = new Set(ist.map((E) => (E.plan && E.plan.e ? E.plan.e.k : null)).filter(Boolean));
    const hand = plan.filter((x) => !x.renn && x.st.ok && x.st.quelle !== 'garmin' && !x.s.eigen && !gemessen.has(x.k)); // abgehakt, ohne Aufzeichnung
    const offen = plan.filter((x) => !x.renn && !x.st.ok);
    return { datum, art, i, w, L, plan, ist, hand, offen, rennen: plan.find((x) => x.renn) || null,
      istMin: Math.round(ist.reduce((a, E) => a + (+E.min || 0), 0)) + hand.reduce((a, x) => a + x.min, 0),
      planMin: plan.reduce((a, x) => a + (x.renn ? 0 : x.min), 0), offenMin: offen.reduce((a, x) => a + x.min, 0) };
  }
  function wochenLage() { // Montag bis Sonntag der laufenden Woche
    laden();
    const h0 = localDate(), mo = montag(h0), PL = P ? planJetzt() : null, T7 = [];
    for (let d = 0; d < 7; d++) T7.push(tagLage(plus(mo, d), PL, h0));
    const sum = (f) => T7.reduce((a, x) => a + f(x), 0);
    return { h0, mo, PL, T7, i: PL ? wocheIndex(PL, h0) : null,
      getan: sum((x) => x.istMin), kommt: sum((x) => (x.art === 'war' ? 0 : x.offenMin)), plan: sum((x) => x.planMin),
      nPlan: sum((x) => x.plan.filter((y) => !y.renn).length), nOk: sum((x) => x.plan.filter((y) => !y.renn && y.st.ok).length),
      verpasst: sum((x) => (x.art === 'war' ? x.offen.length : 0)), nIst: sum((x) => x.ist.length + x.hand.length) };
  }
  const iconVon = (s) => (s.eigen ? eigenIcon(s.eigen) : SP[s.sport].icon);
  /* ---------- Version 67: die Entscheidung für heute ----------
     „Was trainiere ich heute, und wie hart?“ in einer Zeile – oben auf Heute, an der Tune-Karte. Aus denselben Teilen wie
     die Karte „Heute“ darunter: was ansteht, deine Wahl (leichter, Regeneration), die Anpassung an den Tune und die
     Empfehlung (Check-in, Schmerz, Krankheit). Kein neuer Rechenweg – nur alles in einem Satz.
     → null (nichts zu sagen) · { art, ton, titel, meta, satz, weitere, unsicher, check, k, oeffnen(), anpassen() }
     art: plan · empfehlung · angepasst · leichter · regen · fertig · ruhe · pause · rennen · start · ende · ohneplan */
  const satzGross = (t) => (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : '');
  function entscheidung() {
    const WL = sicher(wochenLage); if (!WL) return null;
    const { h0, PL } = WL; if (!PL) return { art: 'ohneplan' };
    const t = WL.T7[wt(h0)], neu = () => { heuteImPlan(); renderPlan(); };
    const zumPlan = () => T.geh('training/plan');
    if (t.rennen && !t.offen.length) return { art: 'rennen', ton: 'pink', titel: 'Renntag: ' + t.rennen.titel, meta: [], satz: 'Splits, Watt-Grenzen und Verpflegung stehen auf deiner Race Card.', oeffnen: () => T.geh('rennen/renntag') };
    if (t.i == null) return h0 < PL.start ? { art: 'start', ton: 'gray', titel: 'Dein Plan startet am ' + dm(PL.start), meta: [], satz: 'Bis dahin: locker nach Gefühl.', oeffnen: zumPlan }
      : { art: 'ende', ton: 'gray', titel: 'Plan geschafft', meta: [], satz: 'Zeit für ein neues Ziel – leg im Plan los.', oeffnen: zumPlan };
    if (!t.offen.length) {
      const pausiert = (wocheVon(PL, t.i).notizen || []).some((n) => n.art === 'frei' && n.tag === wt(h0));
      if (t.ist.length || t.hand.length) return { art: 'fertig', ton: 'green', titel: 'Für heute erledigt', meta: [dauer(t.istMin) + ' trainiert'], satz: 'Jetzt zählt Erholung: essen, trinken, früh ins Bett.', oeffnen: null };
      if (pausiert) return { art: 'pause', ton: 'gray', titel: 'Heute pausiert', meta: [], satz: 'Die Einheit entfällt – nichts wird verschoben.', oeffnen: zumPlan };
      return { art: 'ruhe', ton: 'green', titel: 'Ruhetag', meta: [], satz: 'Heute steht nichts im Plan – Erholung gehört zum Training.', oeffnen: zumPlan };
    }
    const x = t.offen.find((y) => ersetzbar(y.s)) || t.offen[0], s = x.s, D = x.D, V = x.V, z = sicher(() => zielZahl(s, D));
    const art0 = ART_NAME[D.art] && s.sport !== 'mobil' && ART_NAME[D.art] !== SP[s.sport].name && ART_NAME[D.art].toLowerCase() !== x.titel.toLowerCase() ? ART_NAME[D.art] : null;
    const meta = [dauer(x.min), art0, z ? z.txt + ' ' + z.u : null].filter(Boolean);
    const weitere = t.offen.filter((y) => y !== x).map((y) => y.titel + ' (' + dauer(y.min) + ')');
    const E = ersetzbar(s) ? sicher(() => empfehlung(s, h0)) : null;
    const oeffnen = () => { woche = t.i; offen = schluessel(h0, s); T.geh('training/plan'); };
    const anpassen = ersetzbar(s) ? () => anpassBlatt(s, h0, neu) : null;
    let art, ton, titel, satz, vorschlag = null, statt = null;
    // Version 68: Check-in (krank, Schmerz) und Schmerz nach einer Einheit gehen vor, wenn sie strenger sind als die Anpassung
    // an den Tune oder deine Wahl – oder eine andere Sportart vorschlagen
    const autoRang = V && V.an ? (V.R && V.R.stufe === 'rot' ? 2 : 1) : 0, vorrang = !!(E && E.v !== 'plan' && (E.ck || E.schmerz));
    const wahlRang = V && (V.art === 'leichter' || V.art === 'regen') ? RANG[V.art] : 0;
    const geht = vorrang && (RANG[E.v] > Math.max(autoRang, wahlRang) || !!E.statt);
    if (V && (V.art === 'leichter' || V.art === 'regen') && !geht) { // deine Wahl gilt
      art = V.art; ton = V.art === 'regen' ? 'red' : 'yellow';
      titel = (V.art === 'regen' ? 'Heute nur Regeneration: ' : 'Heute leichter: ') + x.titel;
      satz = 'Auf deinen Wunsch' + (V.aend && V.aend.length ? ': ' + V.aend.join(' · ') : '') + '.';
    } else if (V && V.an && !geht) { // an den Tune angepasst
      art = 'angepasst'; ton = V.R && V.R.stufe === 'rot' ? 'red' : 'yellow';
      titel = 'Heute angepasst: ' + x.titel;
      satz = (V.R && V.R.grund ? satzGross(V.R.grund) + ' – ' : '') + (V.aend || []).join(' · ') + '.';
    } else if (E && E.v !== 'plan') { // Dreiklang rät zu etwas anderem – du entscheidest
      art = 'empfehlung'; ton = E.v === 'leichter' ? 'yellow' : 'red';
      titel = 'Empfohlen: ' + (E.statt ? ERSATZ_NAME[E.statt] + ' statt Laufen' : VAR_NAME[E.v]) + (E.unsicher ? ' (unsicher)' : '');
      satz = String(E.grund || '').replace(/\s+$/, '') + (E.arzt && !/ärztlich/.test(E.grund || '') ? ' Bitte ärztlich abklären.' : '');
      if (E.statt && s.sport === 'laufen') { // Version 68: mit einem Tipp – die Einheit wird heute durch Rad oder Schwimmen ersetzt
        const o = vorErsatz(s), neuS = sicher(() => ersetze(o, E.statt, PL, ersatzKappe(wocheVon(PL, t.i).ES.flat()), { id: 'vorschau' })), ND = neuS ? sicher(() => beschreiben(neuS, PL, t.w)) : null;
        if (ND) vorschlag = 'Stattdessen: ' + String(ND.titel).replace(/[.!]$/, '') + ' · ' + dauer(neuS.min);
        const nach = E.statt;
        statt = { nach, text: ERSATZ_NAME[nach] + ' statt Laufen', fn: () => {
          if (o.sport === nach && s.ersetzt) { // der Lauf ersetzt selbst eine Radeinheit: einfach zurück zum Original
            const alt = (P.ersatz || []).find((e) => e.id === s.ersetzt.id); ersatzWeg(s.ersetzt.id); T.neu();
            A().toast('Heute wieder ' + ERSATZ_NAME[nach], 6000, alt ? { text: 'Rückgängig', fn: () => { const r = Object.assign({}, alt); delete r.id; ersatzSetzen(r); T.neu(); } } : undefined);
            return;
          }
          const y = ersatzSetzen({ d: h0, k: einheitK(o), von: o.sport, nach });
          if (!y) { A().toast('Nicht gespeichert – es gibt schon ' + ERSATZ_MAX + ' Änderungen. Nimm zuerst ältere zurück.', 6000); return; }
          T.neu(); A().toast('Heute ' + ERSATZ_NAME[nach] + ' statt Laufen', 6000, { text: 'Rückgängig', fn: () => { ersatzWeg(y.id); T.neu(); } });
        } };
      } else {
        const VB = E.v === 'leichter' || E.v === 'regen' ? sicher(() => varianteBauen(s, D, PL, t.w, E.v)) : null; // was die Empfehlung konkret hieße
        if (VB && VB.aend && VB.aend.length) vorschlag = VAR_NAME[E.v] + ': ' + VB.aend.join(' · ');
      }
    } else {
      art = 'plan'; ton = E && E.unsicher ? 'gray' : 'green';
      titel = x.titel + ' wie geplant';
      satz = E ? E.grund : '';
    }
    return { art, ton, titel, meta, vorschlag, satz, weitere, einheit: x.titel, unsicher: !!(E && E.unsicher), check: !!(E && E.check), arzt: !!(E && E.arzt), k: x.k, oeffnen, anpassen, statt };
  }
  /* ---------- Version 68: was der Morgen-Push sagt ----------
     Der Plan rechnet nur in der App. Damit die Mitteilung am Morgen dieselbe Einheit nennt wie „Dein Training heute“, legt
     die App für heute und die drei Tage danach ab, was ansteht: Titel, Dauer, die Fassung für einen gelben und einen roten
     Tune (angepasst oder nur empfohlen – wie auf Heute), deine Wahl, den Schmerz aus dem Check nach der Einheit und die
     Warnzeichen ohne Tune (Schutzmodus, Überlastung, Bein-Last – nur für heute und morgen, sie ändern sich schnell). Den Tune
     des Morgens kennt nur der Server; er nimmt die passende Fassung (alltag-motor.js → morgenTraining). Gespeichert unter
     rechner.morgen = { v: 1, at, tage: { <Datum>: { … } } }, nur wenn sich etwas geändert hat; jeder Text höchstens 60 Zeichen. */
  const kurz60 = (t) => { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length <= 60 ? t : t.slice(0, 59).replace(/[\s,·–-]+\S*$/, '') + '…'; };
  const liste60 = (L, n) => (Array.isArray(L) ? L.filter(Boolean).slice(0, n || 3).map(kurz60) : []);
  function morgenTag(PL, d, h0) {
    const i = wocheIndex(PL, d); if (i == null) return null;
    const w = PL.W[i], W = wocheVon(PL, i), L = W.ES[wt(d)] || [];
    const renn = L.find((s) => s.typ === 'rennen'), offen = L.filter((s) => s.typ !== 'rennen' && !(d === h0 && sicher(() => status(d, s, L).ok)));
    if (!offen.length) {
      if (renn) return { renn: kurz60(String(beschreiben(renn, PL, w).titel || 'Rennen').replace(/[.!]$/, '')) };
      if (d === h0 && L.length) return { fertig: 1 };
      return (W.notizen || []).some((n) => n.art === 'frei' && n.tag === wt(d)) ? { frei: 1 } : { ruhe: 1 };
    }
    const s = offen.find(ersetzbar) || offen[0], D0 = beschreiben(s, PL, w);
    const e = { t: kurz60(String(D0.titel || SP[s.sport].name).replace(/[.!]$/, '')), m: Math.round(s.min), sp: s.sport };
    if (s.hart >= 1 || s.lang || QUAL.includes(s.typ) || s.typ === 'test') e.h = 1;
    if (ersetzbar(s)) {
      const v = varianteVon(d, s);
      if (v === 'leichter' || v === 'regen') { const V = sicher(() => varianteBauen(s, D0, PL, w, v)); if (V) { e.w = v; e.wa = liste60(V.aend); e.m = Math.round(V.min); } }
      else if (v === 'plan' || s.wunsch || (d === h0 && autoWahl(d, schluessel(d, s)) === 'original')) e.w = 'plan'; // die angepasste Fassung gilt dann nicht von selbst – sie wird nur empfohlen
      const G = sicher(() => autoReg(s, D0, null, PL, w, { stufe: 'gelb', grund: '' })), Y = G ? { aend: G.aenderungen } : sicher(() => varianteBauen(s, D0, PL, w, 'leichter'));
      const R = sicher(() => autoReg(s, D0, null, PL, w, { stufe: 'rot', grund: '' })), Z = R ? { aend: R.aenderungen } : sicher(() => varianteBauen(s, D0, PL, w, 'regen'));
      if (Y && Y.aend && Y.aend.length) { e.y = liste60(Y.aend); if (G) e.ya = 1; }
      if (Z && Z.aend && Z.aend.length) { e.r = liste60(Z.aend); if (R) e.ra = 1; }
      if (d <= plus(h0, 1)) { const g = [], st = sicher(() => schutz(s, 0, g)) || 0; if (st) { e.x = st === 2 ? 'rot' : 'gelb'; e.xg = kurz60(g.join(' · ')); } }
      const N = sicher(() => schmerzNachher(s, d, PL));
      if (N && N.v && N.push) { e.pv = N.v; e.pp = kurz60(N.push); if (N.statt) e.ps = 1; }
      else if (N && N.push) e.ph = kurz60(N.push);
    }
    const mehr = offen.filter((y) => y !== s).map((y) => kurz60(String(beschreiben(y, PL, w).titel || '').replace(/[.!]$/, '') + ' (' + dauer(Math.round(y.min)) + ')'));
    if (mehr.length) e.n = mehr.slice(0, 2);
    return e;
  }
  function morgenVorschau() { // → null (kein Plan) · { v: 1, tage }
    laden(); if (!P) return null;
    const PL = sicher(planJetzt); if (!PL) return null;
    const h0 = localDate(), tage = {};
    for (let n = 0; n <= 3; n++) { const d = plus(h0, n), e = sicher(() => morgenTag(PL, d, h0)); if (e) tage[d] = e; }
    return { v: 1, tage };
  }
  let morgenT = null, morgenZuletzt = null;
  function morgenMerken() { // still im Hintergrund – nur im eigenen Konto, mit Netz und Garmin (ohne Garmin gibt es keinen Morgen-Push)
    const app = A(); if (!app || (app.coach && app.coach.an()) || (app.beispiel && app.beispiel()) || app.state.offline || app.state.ohne || !app.state.rechner) return;
    const M = sicher(morgenVorschau), alt = app.state.rechner.morgen || null;
    const inhalt = (x) => (x && x.tage ? JSON.stringify(x.tage) : null), neu = inhalt(M);
    if (neu === inhalt(alt) || neu === morgenZuletzt) return;
    morgenZuletzt = neu;
    const wert = M ? Object.assign({ at: new Date().toISOString().slice(0, 16) }, M) : null;
    app.setRechner(Object.assign({}, app.state.rechner, { morgen: wert }));
    app.api('POST', '/api/rechner', { morgen: wert }).catch(() => { morgenZuletzt = null; });
  }
  const morgenBald = () => { clearTimeout(morgenT); morgenT = setTimeout(() => sicher(morgenMerken), 2500); };

  /* ---------- Version 68: Änderungen aus dem Wochenrückblick übernehmen ----------
     „Leichter“ für die passenden Einheiten einer Woche – art: lauf (alle Läufe) · hart (harte und lange Einheiten). Vergangene
     und erledigte Einheiten bleiben, wie sie waren. Ein Schritt zurück stellt den Stand davor wieder her. */
  function leichtKandidaten(mo, art) {
    laden(); if (!P) return [];
    const PL = sicher(planJetzt); if (!PL) return [];
    const h0 = localDate(), out = [];
    for (let n = 0; n < 7; n++) {
      const d = plus(mo, n), i = d < h0 ? null : wocheIndex(PL, d); if (i == null) continue;
      const L = wocheVon(PL, i).ES[wt(d)] || [];
      L.forEach((s) => {
        if (!ersetzbar(s) || s.sport === 'mobil') return;
        const passt = art === 'lauf' ? s.sport === 'laufen' : s.hart >= 2 || !!s.lang || QUAL.includes(s.typ) || s.typ === 'test';
        if (passt && !(d === h0 && sicher(() => status(d, s, L).ok))) out.push({ d, s, k: varKey(d, s) });
      });
    }
    return out;
  }
  function wocheLeichterStand(mo, art) { const L = leichtKandidaten(mo, art); return { n: L.length, an: L.filter((x) => P && P.variante && P.variante[x.k] === 'leichter').length }; }
  function wocheLeichter(mo, art) { // → { n, rueck } – n Einheiten neu auf „Leichter“
    const L = leichtKandidaten(mo, art); if (!L.length || !P) return { n: 0, rueck: null };
    const vorher = P.variante ? JSON.parse(JSON.stringify(P.variante)) : null, o = Object.assign({}, P.variante || {});
    let n = 0; L.forEach((x) => { if (o[x.k] !== 'leichter') { o[x.k] = 'leichter'; n++; } });
    const v = varSauber(o); if (v) P.variante = v; else delete P.variante;
    speichern(true);
    return { n, rueck: () => { laden(); if (!P) return; if (vorher) P.variante = vorher; else delete P.variante; speichern(true); } };
  }
  // Übungsziel für Kohlenhydrate in langen Einheiten (rechner.darm = { ziel: g/h, ab: Montag }) – gilt, bis du es änderst
  function darmZiel() { const d = (A().state.rechner || {}).darm; return d && +d.ziel >= 30 && +d.ziel <= 150 ? Math.round(+d.ziel) : null; }
  // Version 67: was in einer Woche im Plan steht (mo: ihr Montag, sonst die laufende) – für den Wochenrückblick
  function wocheVorschau(mo) {
    laden(); if (!P) return null;
    const PL = sicher(planJetzt); if (!PL) return null;
    const h0 = localDate(), m = mo || montag(h0), i = wocheIndex(PL, m) != null ? wocheIndex(PL, m) : wocheIndex(PL, plus(m, 6)); if (i == null) return null;
    const T7 = []; for (let d = 0; d < 7; d++) T7.push(sicher(() => tagLage(plus(m, d), PL, h0)) || { plan: [], datum: plus(m, d) });
    const w = PL.W[i], wichtig = [];
    T7.forEach((t) => t.plan.forEach((x) => { if (!x.renn && (x.s.lang || x.s.hart >= 2 || QUAL.includes(x.s.typ))) wichtig.push({ tag: t.datum, titel: x.titel, min: x.min, sport: x.s.sport, lang: !!x.s.lang }); }));
    const planMin = T7.reduce((a, t) => a + t.plan.reduce((b, x) => b + (x.renn ? 0 : x.min), 0), 0), n = T7.reduce((a, t) => a + t.plan.filter((x) => !x.renn).length, 0);
    return { woche: i + 1, N: PL.N, phase: PHASE[w.phase][0], leicht: !!w.leicht, planMin, n, wichtig: wichtig.slice(0, 4), rennen: T7.some((t) => t.plan.some((x) => x.renn)) };
  }
  function heuteKarte(WL) {
    const { h0, PL } = WL, t = WL.T7[wt(h0)], EI = window.tfEinheit, neu = () => { heuteImPlan(); renderPlan(); };
    const c = el('article', { class: 'tf-card tf-hb', id: 'karte-held', 'aria-label': 'Heute' });
    c.appendChild(el('div', { class: 'tf-hb-k' }, el('h2', { text: 'Heute' }),
      t.w ? el('small', { text: 'Woche ' + (t.i + 1) + ' von ' + PL.N + ' · ' + PHASE[t.w.phase][0] + (t.w.leicht ? ' · Entlastung' : '') }) : null));
    const L = el('div', { class: 'tf-hb-l' }), war = []; // erst, was ansteht – darunter, was schon war
    // 1 · was heute schon war: jede Aufzeichnung als Kachel – Befund in einem Satz, ein Tipp öffnet die Analyse
    t.ist.forEach((E) => {
      const f = EI.befund ? sicher(() => EI.befund(E)) : null, e = E.plan && E.plan.e ? E.plan.e : null, C = E.C;
      /* Ein Satz Analyse – nur, wenn er etwas über genau diese Einheit sagt: Soll und Ist (geplant), sonst der Einheiten-Check
         (Rad und Laufen). „143 % der geplanten Dauer“ sagt sich leichter in Minuten: geplant 35, gemacht 50. */
      const check = C && C.text ? String(C.text).replace(/,\s*IF\s*\d+[,.]\d+,\s*\d+\s*TSS/, '') : '';
      const satz = !f || !f.text || (!e && window.tfIntervalle && sicher(() => window.tfIntervalle.artAus(E.id))) ? '' : e ? (e.min && /^\d+ % der geplanten Dauer/.test(f.text) ? 'Geplant ' + dauer(e.min) + ', gemacht ' + dauer(Math.round(E.min)) + f.text.replace(/^\d+ % der geplanten Dauer/, '') : f.text)
        : check ? (f.kurz === C.titel ? '' : C.titel + ': ') + check : '';
      war.push(el('div', { class: 'tf-hb-e tf-hb-ist', 'data-ist': E.id }, EI.kachel(E, null, { lazy: true }),
        satz ? el('p', { class: 'tf-hb-b', text: zahlFest(satz) }) : null));
    });
    // 2 · von Hand abgehakt, ohne Aufzeichnung
    const zeile = (x, meta, ok) => {
      const sport = x.renn ? null : x.s.eigen ? 'Eigene Einheit' : SP[x.s.sport].name;
      const b = el('button', { type: 'button', class: 'tf-hb-z' + (ok ? ' ok' : ''), 'data-k': x.k, 'aria-label': [x.titel, sport].concat(meta).filter(Boolean).join(', ') + (x.renn ? ' – Renntag-Karte öffnen' : ' – Einheit im Plan öffnen') },
        el('span', { class: 'tf-hb-i' }, svgIco(x.renn ? 'i-flag' : ok ? 'i-check' : iconVon(x.s))),
        el('span', { class: 'tf-hb-t' }, el('b', { text: x.titel }), el('small', { text: meta.map((m) => m.replace(/ /g, '\u00a0')).join(' · ') })), svgIco('i-chev'));
      b.lastChild.classList.add('tf-chev');
      b.addEventListener('click', () => { if (x.renn) { T.geh('rennen/renntag'); return; } woche = t.i; offen = schluessel(h0, x.s); T.geh('training/plan'); }); // am Renntag zählen Splits, Watt-Grenzen und Verpflegung – nicht der Plan
      return b;
    };
    const stil = (x) => '--c:var(--tf-' + (x.renn ? 'pink' : SP[x.s.sport].farbe) + ')';
    t.hand.forEach((x) => war.push(el('div', { class: 'tf-hb-e tf-hb-hand', style: stil(x) }, zeile(x, [dauer(x.min), 'erledigt', 'ohne Aufzeichnung'], true))));
    // 3 · was noch ansteht – der Renntag zuerst
    if (t.rennen) L.appendChild(el('div', { class: 'tf-hb-e tf-hb-renn', style: stil(t.rennen) }, zeile(t.rennen, ['Renntag'], false)));
    const schutz = t.offen.length && window.tfEinblick && tfEinblick.planHinweis ? sicher(() => tfEinblick.planHinweis()) : null; // Pause-Modus oder Schutzmodus gehen vor
    let empGezeigt = false;
    t.offen.forEach((x, n) => {
      const s = x.s, D = x.D, V = x.V, z = zielZahl(s, D), an = !!V && V.an;
      const kern = ((D.bau || []).find((b) => /×|am Stück|Renntempo/.test(b)) || (D.bau || [])[0] || '').replace(/[.!]$/, '');
      // Dauer · wie hart · Zielbereich – dazu, falls die Einheit heute nicht die geplante ist: leichter, Regeneration, angepasst, eingestellt
      const meta = [dauer(x.min), an ? ({ leichter: 'leichter', regen: 'Regeneration' }[V.art] || 'angepasst') : s.wunsch ? (s.wunsch.ablauf ? 'bearbeitet' : 'eingestellt') : s.ausgleich ? 'Ausgleich' : null,
        s.eigen ? 'Eigene Einheit' : ART_NAME[D.art] && s.sport !== 'mobil' && ART_NAME[D.art] !== SP[s.sport].name && ART_NAME[D.art].toLowerCase() !== x.titel.toLowerCase() ? ART_NAME[D.art] : null, z ? z.txt + ' ' + z.u : null].filter(Boolean); // „Sweet Spot · Sweet Spot“ sagt nichts
      const BS = s.sport === 'laufen' && !s.eigen && bandAn(h0, s) ? sicher(() => bandStufen(s, D, PL)) : null; // Version 61: auf dem Laufband – die Stufe statt des Tempos
      if (BS) { const st = 'Laufband ' + stufeTxt(BS.haupt || BS.locker), i = z ? meta.indexOf(z.txt + ' ' + z.u) : -1; if (i >= 0) meta[i] = st; else meta.push(st); }
      const box = el('div', { class: 'tf-hb-e tf-hb-offen', style: stil(x) }, zeile(x, meta, false), kern ? el('p', { class: 'tf-hb-f', text: zahlFest(kern) + '.' }) : null);
      const tk = s.sport === 'laufen' && !(V && V.art === 'regen') && window.tfEinheit && tfEinheit.technikKurz ? sicher(() => tfEinheit.technikKurz(s)) : null; // Version 62: der Technik-Hinweis für diesen Lauf – das Aufwärmen steht in der Einheit
      if (tk) box.appendChild(el('p', { class: 'tf-hb-f tf-hb-tk' }, el('b', { text: 'Technik: ' }), zahlFest(tk.text.split(/(?<=[.!?])\s/)[0])));
      if (V && (V.art === 'leichter' || V.art === 'regen')) box.appendChild(varBox(V, h0, s, neu)); // deine Wahl
      else if (V && V.R) box.appendChild(autoBox(V.R, h0, s, neu, V.orig)); // an den Tune angepasst – oder der Vorschlag dazu
      if (s.entlastet) box.appendChild(entlastBox(s, h0, neu));
      if (s.ausgleich) box.appendChild(ausgleichBox(s, h0, neu, true)); // Version 62
      const frei = !(V && (V.R || V.art === 'leichter' || V.art === 'regen'));
      if (!empGezeigt && frei && ersetzbar(s) && !document.getElementById('home-entscheidung')) { // Version 67: auf Heute steht die Empfehlung schon in der Entscheidung an der Tune-Karte – hier nicht noch einmal
        const E = sicher(() => empfehlung(s, h0));
        if (E && E.v !== 'plan') {
          empGezeigt = true;
          const eb = el('button', { type: 'button', class: 'tf-hb-emp' + (E.unsicher ? ' unsicher' : ''), id: 'held-empfehlung' }, dot(E.unsicher ? 'gray' : E.v === 'plan' ? 'green' : E.v === 'leichter' ? 'yellow' : 'red'),
            el('span', null, el('b', { text: 'Empfohlen: ' + VAR_NAME[E.v] + (E.unsicher ? ' (unsicher)' : '') }), ' · ' + E.kurz), svgIco('i-chev')); // das Warum – und dass ein Check-in es genauer macht – steht im Blatt
          eb.addEventListener('click', () => anpassBlatt(s, h0, neu));
          box.appendChild(eb);
        }
      }
      const akt = el('div', { class: 'tf-hb-a' });
      if (s.sport === 'kraft' || s.sport === 'mobil') {
        const los = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-primary tf-hb-los' }, svgIco('i-play'), ' Starten');
        los.addEventListener('click', () => { if (D.link && D.link.fn) { try { D.link.fn(h0); } catch (e) { /* weiter */ } } if (s.sport === 'kraft' && window.tfGym && tfGym.starten) tfGym.starten(); else if (window.tfFlow && tfFlow.starten) tfFlow.starten(); });
        akt.appendChild(los);
      }
      if (ersetzbar(s)) { // Version 28: leichter, nur Regeneration, pausieren – alles in einem Blatt
        const anp = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-hb-anp', 'data-anpassen': x.k }, svgIco('i-sliders'), ' Anpassen');
        if (!n) anp.id = 'held-anpassen';
        anp.addEventListener('click', () => anpassBlatt(s, h0, neu));
        akt.appendChild(anp);
      }
      if (s.typ !== 'rennen') akt.appendChild(warumKnopf(s, h0, { text: 'Warum', D })); // Version 53
      if (akt.childElementCount) box.appendChild(akt);
      L.appendChild(box);
    });
    if (t.offen.length && t.w) { // zwei Einheiten an einem Tag (Version 13): Reihenfolge, Abstand, Essen dazwischen – und der Lauf nach einem schweren Beintag
      const dt = sicher(() => doppelTag(t.L, t.w, PL)); if (dt) L.appendChild(el('p', { class: 'tf-hb-2x', id: 'held-doppel', text: dt.text }));
      const bein = sicher(() => beinHinweis(h0, t.L)); if (bein) L.appendChild(bein);
    }
    if (schutz) L.appendChild(schutz);
    war.forEach((n) => L.appendChild(n));
    // pausiert (Version 28): die Einheit entfällt, nichts wird verschoben
    (t.i == null ? [] : (wocheVon(PL, t.i).notizen || []).filter((n) => n.art === 'frei' && n.tag === wt(h0))).forEach((n) => {
      const x = el('button', { type: 'button', class: 'tf-gym-link' }, 'Zurücknehmen');
      x.addEventListener('click', () => { ersatzWeg(n.id); neu(); A().toast('Wieder im Plan'); });
      L.appendChild(el('p', { class: 'tf-pl-tf tf-pl-angepasst tf-held-frei' }, dot('gray'), el('span', null, (n.woche ? 'Diese Woche ohne ' + ERSATZ_NAME[n.s.sport] + ': ' : 'Pausiert: ') + String(beschreiben(n.s, PL, t.w).titel).replace(/[.!]$/, '') + ' (' + dauer(n.s.min) + ') entfällt – nichts wird verschoben. ', x)));
    });
    // nichts geplant, nichts aufgezeichnet
    if (!L.childElementCount) {
      if (!PL) {
        const los = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'heute-plan-los' }, 'Plan erstellen');
        los.addEventListener('click', () => T.geh('training/plan'));
        const alltag = window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() === 'alltag' : false;
        L.append(el('p', { class: 'tf-hb-ruhe' }, el('b', { text: 'Noch kein Plan' }), el('span', { text: alltag ? 'Sag Dreiklang, wie viel Zeit du hast – du bekommst jede Woche einen einfachen Plan für Bewegung und Kraft. In zwei Minuten erledigt.'
          : 'Ziel, Zeit und Sportarten wählen – Dreiklang plant jede Woche für dich und passt sie deinem Tune an. In zwei Minuten erledigt.' })), el('div', { class: 'tf-hb-a' }, los));
      } else if (t.i == null) L.appendChild(el('p', { class: 'tf-hb-ruhe' }, el('b', { text: h0 < PL.start ? 'Der Plan startet bald' : 'Plan geschafft' }), el('span', { text: h0 < PL.start ? 'Los geht es am ' + dm(PL.start) + '.' : 'Zeit für ein neues Ziel – leg im Plan einfach los.' })));
      else L.appendChild(el('p', { class: 'tf-hb-ruhe' }, el('b', { text: 'Ruhetag' }), el('span', { text: 'Erholung gehört zum Plan – Schlaf, gutes Essen, ein Spaziergang.' })));
    }
    c.appendChild(L);
    // Ist heute nichts mehr offen, steht da, was morgen kommt
    if (PL && !t.offen.length) {
      const m1 = plus(h0, 1), tm = sicher(() => tagLage(m1, PL, h0));
      if (tm && tm.i != null) {
        const U = tm.plan, was = U.length ? U.map((x) => x.titel + (x.renn ? '' : ' · ' + zahlFest(dauer(x.min)))).join(' + ') : 'Ruhetag';
        const b = el('button', { type: 'button', class: 'tf-hb-morgen', id: 'heute-morgen' }, el('small', { text: 'Morgen' }), el('span', { text: was }), svgIco('i-chev'));
        b.addEventListener('click', () => tagBlatt(m1));
        c.appendChild(b);
      }
    }
    // Version 47: noch etwas offen und Garmin verbunden – ein Tipp sieht nach, ob die Uhr die Einheit schon hochgeladen hat
    if (t.offen.some((x) => SP[x.s.sport].garmin || UHR_AUCH[x.s.sport]) && A().konto && A().konto().garmin && !A().state.ohne) {
      const laeuft = !!A().state.laeuft;
      const ub = el('button', { type: 'button', class: 'tf-gym-link', id: 'held-uhr-knopf', disabled: laeuft }, laeuft ? 'Sehe bei Garmin nach …' : 'Bei Garmin nachsehen');
      ub.addEventListener('click', () => { ub.disabled = true; ub.textContent = 'Sehe bei Garmin nach …'; A().refresh({ kurz: true }); });
      c.appendChild(el('p', { class: 'tf-held-uhr', id: 'held-uhr' }, el('span', { text: 'Schon trainiert? ' }), ub));
    }
    return c;
  }
  function wocheKarte(WL) {
    const { T7, PL } = WL, c = el('article', { class: 'tf-card tf-hw', id: 'karte-woche', 'aria-label': 'Diese Woche' });
    const weiter = el('button', { type: 'button', class: 'tf-gym-link tf-hw-plan', id: 'woche-plan' }, PL ? 'Zum Plan' : 'Trainingsbuch', svgIco('i-chev'));
    weiter.addEventListener('click', () => { if (PL) { if (WL.i != null) woche = WL.i; T.geh('training/plan'); } else T.geh('training/buch'); });
    c.appendChild(el('div', { class: 'tf-hb-k' }, el('h2', { text: 'Diese Woche' }), weiter));
    // trainiert gegen noch geplant: zwei Zahlen, ein Balken
    const ges = WL.getan + WL.kommt, anteil = ges ? WL.getan / ges : 0;
    c.appendChild(el('div', { class: 'tf-hw-z' },
      el('div', null, el('b', { class: 'num', id: 'woche-getan' }, hm(WL.getan), el('span', { class: 'tf-u', text: 'h' })), el('small', { text: 'trainiert' })),
      PL ? el('div', { class: 'tf-hw-r' }, el('b', { class: 'num', id: 'woche-kommt' }, hm(WL.kommt), el('span', { class: 'tf-u', text: 'h' })), el('small', { text: 'noch geplant' })) : null));
    const bar = el('div', { class: 'tf-hw-bar' + (ges ? '' : ' leer'), id: 'woche-balken', role: 'img', 'aria-label': hm(WL.getan) + ' Stunden trainiert' + (PL ? ', ' + hm(WL.kommt) + ' Stunden noch geplant' : '') }, el('i'));
    bar.firstChild.style.width = (anteil * 100).toFixed(1) + '%';
    c.appendChild(bar);
    c.appendChild(el('p', { class: 'tf-hw-u', id: 'woche-zeile', text: PL
      ? (WL.nPlan ? ['Plan ' + hm(WL.plan) + ' h', WL.nOk + ' von ' + WL.nPlan + ' erledigt', WL.verpasst ? WL.verpasst + ' verpasst' : null].filter(Boolean).map((x) => x.replace(/ /g, '\u00a0')).join(' · ') : 'Für diese Woche ist nichts geplant')
      : (WL.nIst ? WL.nIst + (WL.nIst === 1 ? ' Einheit' : ' Einheiten') + ' aufgezeichnet' : 'Diese Woche ist noch nichts aufgezeichnet') }));
    // die sieben Tage: was war, was kommt – ein Tipp öffnet den Tag
    const leiste = el('div', { class: 'tf-hw-k', id: 'woche-leiste', role: 'group', 'aria-label': 'Die Woche, Tag für Tag' });
    T7.forEach((t, d) => {
      const M = [];
      t.ist.forEach((E) => M.push([E.sp.icon, E.sp.farbe, 'ok']));
      t.hand.forEach((x) => M.push([iconVon(x.s), SP[x.s.sport].farbe, 'ok']));
      t.offen.forEach((x) => M.push([iconVon(x.s), SP[x.s.sport].farbe, t.art === 'war' ? 'aus' : 'plan']));
      if (t.rennen) M.push(['i-flag', 'pink', t.art === 'war' ? 'ok' : 'plan']);
      const getan = t.istMin > 0, min = t.art === 'kommt' || !getan ? (t.art === 'war' ? 0 : t.offenMin) : t.istMin;
      const sagt = WT_LANG[d] + ', ' + dm(t.datum) + (t.art === 'heute' ? ' (heute)' : '') + ': ' + (M.length
        ? [t.ist.length + t.hand.length ? hm(t.istMin) + ' Stunden trainiert' : null, t.offen.length ? (t.art === 'war' ? t.offen.length + ' nicht gemacht' : hm(t.offenMin) + ' Stunden geplant') : null, t.rennen ? 'Renntag' : null].filter(Boolean).join(', ')
        : t.art === 'war' ? 'kein Training' : 'frei');
      const kann = PL ? t.i != null : t.ist.length > 0;
      const z = el(kann ? 'button' : 'div', Object.assign({ class: 'tf-hw-t ' + t.art + (M.length ? '' : ' frei'), 'data-tag': t.datum, 'aria-label': sagt + (kann ? ' – Tag öffnen' : '') }, kann ? { type: 'button' } : { role: 'img' }),
        el('small', { text: WT[d] }), el('b', { text: String(+t.datum.slice(8, 10)) }),
        el('span', { class: 'tf-hw-m' }, ...M.slice(0, 3).map(([ic, farbe, art]) => el('i', { class: art, style: '--c:var(--tf-' + farbe + ')' }, svgIco(ic))), M.length > 3 ? el('em', { text: '+' + (M.length - 3) }) : null),
        el('span', { class: 'tf-hw-d' + (getan && t.art !== 'kommt' ? ' ok' : ''), text: min ? hm(min) : '–' }));
      if (kann) z.addEventListener('click', () => { if (PL) tagBlatt(t.datum); else T.geh('training/buch'); });
      leiste.appendChild(z);
    });
    c.appendChild(leiste);
    return c;
  }
  function heuteImPlan() {
    const box = $('#home-plan'), wbox = $('#home-woche'); if (!box) return;
    const WL = sicher(wochenLage);
    if (!WL) { box.replaceChildren(); if (wbox) wbox.replaceChildren(); return; }
    box.replaceChildren(heuteKarte(WL));
    if (wbox) { if (WL.PL || WL.nIst) wbox.replaceChildren(wocheKarte(WL)); else wbox.replaceChildren(); } // ohne Plan und ohne Aufzeichnung gibt es nichts zu zählen
  }
  /* ---------- Version 12: Einheiten in den Kalender (Apple, Google, Outlook) ----------
     Eine .ics-Datei mit allen kommenden Einheiten: Uhrzeit wählbar, Dauer aus dem Plan, Aufbau und Ziel als Notiz,
     das Rennen als ganztägiger Termin. Feste Kennung (UID) je Einheit. Auf dem iPhone schickt Dreiklang die Datei kurz
     über den eigenen Server zurück (als text/calendar) – dann öffnet iOS direkt „Alle hinzufügen“. Nichts wird gespeichert.
     Version 18: Jeder Termin ist genau so lang wie die Einheit – auch an langen Tagen (früher wurde um 23:59 abgeschnitten,
     und eine weitere Einheit danach landete als fast ganztägiger Termin am Morgen). Mehrere Einheiten eines Tages kommen
     nacheinander mit 15 Minuten Pause, der Koppellauf direkt nach dem Rad. Passt ein Tag nicht mehr bis Mitternacht, beginnt
     er früher – nichts wird gekürzt oder auf den nächsten Tag geschoben. Eigene Uhrzeit fürs Wochenende (lange Einheiten).
     Heute angepasste Einheiten mit der Dauer, die auch der Plan zeigt. */
  const ics2 = (n) => String(n).padStart(2, '0');
  const icsEsc = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function icsFalten(zeile) { // RFC 5545: höchstens 75 Bytes je Zeile, Fortsetzung mit Leerzeichen
    const enc = new TextEncoder(), out = []; let akt = '', n = 0;
    for (const z of zeile) { const b = enc.encode(z).length; if (n + b > (out.length ? 74 : 75)) { out.push(akt); akt = ''; n = 0; } akt += z; n += b; }
    out.push(akt);
    return out.join('\r\n ');
  }
  const ICS_PAUSE = 15, TAG_MIN = 24 * 60; // Minuten Pause zwischen zwei Einheiten am selben Tag
  const uhrMin = (u, std) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(u || '')); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : std; };
  const uhrText = (min) => ics2(Math.floor(min / 60) % 24) + ':' + ics2(min % 60);
  const icsLuecke = (a, b) => (b.x.typ === 'koppel' && (!b.x.nach || a.x.sport === b.x.nach) ? 0 : ICS_PAUSE); // Koppellauf: direkt nach dem Rad
  function icsTermine(o) { // → { PL, liste: [{ d, x, D, i, w, min, von, bis, ganz }], frueher, mehrfach, koppel } – von/bis in Minuten ab Mitternacht des Tages
    laden(); if (!P) return null;
    const PL = planJetzt(), h0 = localDate(), liste = [];
    const uhrWo = uhrMin(o.uhr, 18 * 60), uhrWe = uhrMin(o.uhrWe != null ? o.uhrWe : o.uhr, 9 * 60);
    let frueher = 0, mehrfach = 0, koppel = 0;
    for (let k = 0; k < (o.tage || 56); k++) {
      const d = plus(h0, k), i = wocheIndex(PL, d); if (i == null) continue;
      const w = PL.W[i], L = wocheVon(PL, i).ES[wt(d)] || []; if (!L.length) continue;
      const tag = L.map((x) => {
        let D = beschreiben(x, PL, w), min = x.min;
        if (x.typ !== 'rennen') { // heute angepasst oder deine Wahl (Version 28): dieselbe Dauer wie im Plan
          const V = variante(x, D, d, PL, w, k === 0 && !status(d, x, L).ok); D = V.D; min = V.min;
        }
        const m = Math.round(+min);
        return { d, x, D, i, w, min: m > 0 ? m : 30, ganz: x.typ === 'rennen' || o.ganz !== false }; // Version 21: Standard ganztägig – der Tag zeigt, was ansteht, die Erinnerung kommt um 10 Uhr
      });
      const zeit = tag.filter((e) => !e.ganz);
      const gesamt = zeit.reduce((s, e, j) => s + e.min + (j ? icsLuecke(zeit[j - 1], e) : 0), 0);
      let t = wt(d) >= 5 ? uhrWe : uhrWo;
      if (t + gesamt > TAG_MIN) { t = Math.max(0, TAG_MIN - gesamt); frueher += 1; }
      zeit.forEach((e, j) => { if (j) { t += icsLuecke(zeit[j - 1], e); if (!icsLuecke(zeit[j - 1], e)) koppel += 1; } e.von = t; e.bis = t + e.min; t = e.bis; });
      if (zeit.length > 1) mehrfach += 1;
      liste.push(...tag);
    }
    return { PL, liste, frueher, mehrfach, koppel };
  }
  /* o: { tage, ganz: true (Standard: ganztägig) | false (mit Uhrzeit: uhr 'HH:MM' Mo–Fr, uhrWe Sa/So),
        erinnerung: true|false, erinnerUhr: 'HH:MM' (Standard 10:00 – die Erinnerung am Tag der Einheit, egal wann sie stattfindet) }
     Version 21: Termine sind ganztägig – der Kalender zeigt, was heute ansteht, und erinnert um 10 Uhr daran. Die Erinnerung
     ist ein fester Zeitpunkt (DATE-TIME in UTC aus der Ortszeit), damit sie auch bei Terminen mit Uhrzeit immer um 10 Uhr kommt. */
  function icsText(o) {
    o = o || {};
    const T0 = icsTermine(o); if (!T0) return null;
    const PL = T0.PL, Z = [], jetzt = new Date(), stamp = jetzt.getUTCFullYear() + ics2(jetzt.getUTCMonth() + 1) + ics2(jetzt.getUTCDate()) + 'T' + ics2(jetzt.getUTCHours()) + ics2(jetzt.getUTCMinutes()) + ics2(jetzt.getUTCSeconds()) + 'Z';
    const dat = (d) => d.replace(/-/g, ''), zeit = (d, min) => dat(plus(d, Math.floor(min / TAG_MIN))) + 'T' + ics2(Math.floor((min % TAG_MIN) / 60)) + ics2(min % 60) + '00';
    const erinnerMin = uhrMin(o.erinnerUhr, 10 * 60);
    const utc = (d, min) => { const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), Math.floor(min / 60), min % 60, 0); return x.getUTCFullYear() + ics2(x.getUTCMonth() + 1) + ics2(x.getUTCDate()) + 'T' + ics2(x.getUTCHours()) + ics2(x.getUTCMinutes()) + '00Z'; };
    T0.liste.forEach((e) => {
      const { d, x, D, i, w } = e, uid = 'tf-' + schluessel(d, x).replace(/[^A-Za-z0-9-]/g, '-') + '@tagesform';
      const text = [D.bau.join('\n'), D.ziele && D.ziele.length ? 'Ziel: ' + D.ziele.join(' · ') : '', D.warum || '', 'Woche ' + (i + 1) + ' von ' + PL.N + ' · ' + PHASE[w.phase][0]].filter(Boolean).join('\n\n');
      Z.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp);
      if (e.ganz) Z.push('DTSTART;VALUE=DATE:' + dat(d), 'DTEND;VALUE=DATE:' + dat(plus(d, 1)));
      else Z.push('DTSTART:' + zeit(d, e.von), 'DTEND:' + zeit(d, e.bis));
      Z.push('SUMMARY:' + icsEsc(D.titel + ' · ' + (x.typ === 'rennen' ? (x.neben ? (x.neben.prio === 'C' ? 'Trainingsrennen' : 'Wettkampf') : 'Hauptrennen') : dauer(e.min))), 'DESCRIPTION:' + icsEsc(text), 'CATEGORIES:' + icsEsc(SP[x.sport].name), 'TRANSP:' + (e.ganz ? 'TRANSPARENT' : 'OPAQUE'));
      if (o.erinnerung !== false && x.typ !== 'rennen') Z.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Heute: ' + D.titel + ' · ' + dauer(e.min)), 'TRIGGER;VALUE=DATE-TIME:' + utc(d, erinnerMin), 'END:VALARM');
      if (o.erinnerung !== false && x.typ === 'rennen') [[7, 'In einer Woche'], [2, 'Übermorgen'], [1, 'Morgen']].forEach(([t, wann]) => { if (plus(d, -t) >= localDate()) Z.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(wann + ': ' + D.titel), 'TRIGGER;VALUE=DATE-TIME:' + utc(plus(d, -t), erinnerMin), 'END:VALARM'); }); // Version 45
      Z.push('END:VEVENT');
    });
    const n = T0.liste.length;
    if (!n) return { n: 0, text: null, frueher: 0 };
    const kopf = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dreiklang//Trainingsplan//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Dreiklang – Training', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
    return { n, text: kopf.concat(Z, ['END:VCALENDAR']).map(icsFalten).join('\r\n') + '\r\n', frueher: T0.frueher };
  }
  const istIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const istApple = () => istIOS() || /Macintosh/.test(navigator.userAgent);
  /* ---------- Version 21: Kalender-Abo ----------
     Der Kalender holt sich die Termine selbst (webcal-Adresse mit Token, /api/kalender). Die App baut die Datei mit dem
     ganzen Plan und lädt sie hoch; ändert sich der Plan, lädt sie beim nächsten Öffnen leise neu (höchstens einmal am Tag,
     nur wenn sich die Datei unterscheidet). Einmal-Export als Datei bleibt als zweiter Weg (Teilen oder Laden). */
  const kalEinst = () => Object.assign({ ganz: true, uhr: '18:00', uhrWe: '09:00', erinnerung: true, erinnerUhr: '10:00' }, (A().state.rechner || {}).kalender || {});
  function kalEinstSpeichern(st) {
    const r = Object.assign({}, A().state.rechner || {}); r.kalender = { ganz: st.ganz !== false, uhr: st.uhr, uhrWe: st.uhrWe, erinnerung: !!st.erinnerung, erinnerUhr: st.erinnerUhr || '10:00' }; A().setRechner(r);
    A().api('POST', '/api/rechner', { kalender: r.kalender }).catch(() => {});
  }
  const hashText = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  function aboText() { const st = kalEinst(); return icsText({ tage: 400, ganz: st.ganz !== false, uhr: st.uhr, uhrWe: st.uhrWe, erinnerung: st.erinnerung, erinnerUhr: st.erinnerUhr }); }
  async function aboHochladen() { // → Antwort des Servers { abo, url, webcal, stand, n }
    const r = aboText(); if (!r || !r.n) throw new Error('Im Plan stehen keine Einheiten an.');
    const j = await A().api('POST', '/api/kalender', { ics: r.text, n: r.n });
    try { localStorage.setItem('tf:kalender:hash', hashText(r.text)); localStorage.setItem('tf:kalender:tag', localDate()); } catch (e) { /* egal */ }
    return j;
  }
  async function aboAbgleich() { // leise, beim Öffnen: Abo vorhanden und Plan verändert? Dann neu hochladen (einmal am Tag)
    if (A().state.ohne || !navigator.onLine) return;
    let tag = null; try { tag = localStorage.getItem('tf:kalender:tag'); } catch (e) { /* egal */ }
    if (tag === localDate()) return;
    laden(); if (!P) return;
    const st = await A().api('GET', '/api/kalender').catch(() => null); if (!st || !st.abo) return;
    const r = aboText(); if (!r || !r.n) return;
    let alt = null; try { alt = localStorage.getItem('tf:kalender:hash'); } catch (e) { /* egal */ }
    if (alt === hashText(r.text)) { try { localStorage.setItem('tf:kalender:tag', localDate()); } catch (e) { /* egal */ } return; }
    await aboHochladen().catch(() => {});
  }
  async function dateiTeilen(text, name) { // Web Share mit Datei (Handy) → sonst Laden
    const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    if (typeof File === 'function' && navigator.canShare) {
      const f = new File([blob], name, { type: 'text/calendar' });
      if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Dreiklang – Training' }); return 'geteilt'; } catch (e) { if (e && e.name === 'AbortError') return 'abgebrochen'; } }
    }
    const url = URL.createObjectURL(blob), a = el('a', { href: url, download: name, style: 'display:none' });
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    return 'geladen';
  }
  function kalenderBlatt() {
    laden(); if (!P) return;
    const st = kalEinst(); let tage = 56; try { tage = +JSON.parse(localStorage.getItem('tf:kalender') || '{}').tage || 56; } catch (e) { /* Standard */ }
    const box = el('div', { class: 'tf-rm tf-kal' });
    const uhrFeld = (key, name, lang, std) => {
      const inp = el('input', { class: 'tf-input', type: 'time', value: st[key], step: 900, 'aria-label': 'Beginn ' + lang });
      inp.addEventListener('change', () => { st[key] = inp.value || std; kalEinstSpeichern(st); vorschau(); });
      return el('label', { class: 'tf-kal-z' }, el('small', { text: name }), inp);
    };
    // Version 21: ganztägig (Standard) oder mit Uhrzeit; Erinnerung um 10 Uhr am Tag der Einheit
    const ganz = el('input', { type: 'checkbox', checked: st.ganz !== false });
    const beginn = el('div', { class: 'tf-field', hidden: st.ganz !== false }, el('span', { text: 'Beginn' }), el('div', { class: 'tf-kal-zz' }, uhrFeld('uhr', 'Mo–Fr', 'Montag bis Freitag', '18:00'), uhrFeld('uhrWe', 'Sa und So', 'am Wochenende', '09:00')));
    ganz.addEventListener('change', () => { st.ganz = ganz.checked; beginn.hidden = ganz.checked; kalEinstSpeichern(st); vorschau(); });
    const er = el('input', { type: 'checkbox', checked: !!st.erinnerung });
    const erUhr = el('input', { class: 'tf-input', type: 'time', value: st.erinnerUhr || '10:00', step: 900, 'aria-label': 'Uhrzeit der Erinnerung', disabled: !st.erinnerung });
    er.addEventListener('change', () => { st.erinnerung = er.checked; erUhr.disabled = !er.checked; kalEinstSpeichern(st); });
    erUhr.addEventListener('change', () => { st.erinnerUhr = erUhr.value || '10:00'; kalEinstSpeichern(st); });
    const info = el('p', { class: 'tf-rm-sub tf-kal-n' });
    const naechste = el('ul', { class: 'tf-kal-l', 'aria-label': 'Die nächsten Termine' });
    const vorschau = () => {
      const T0 = icsTermine({ tage: 400, ganz: st.ganz !== false, uhr: st.uhr, uhrWe: st.uhrWe }), L = T0 ? T0.liste : [], n = L.length;
      info.textContent = !n ? 'Im Plan stehen keine Einheiten an.'
        : n + (n === 1 ? ' Termin' : ' Termine') + ' bis zum Ende des Plans' + (T0.mehrfach ? ' – mehrere an einem Tag nacheinander' + (T0.koppel ? ', der Koppellauf direkt im Anschluss' : '') : '') + '.'
          + (T0.frueher ? ' ' + (T0.frueher === 1 ? 'Ein langer Tag beginnt' : T0.frueher + ' lange Tage beginnen') + ' früher, damit alles vor Mitternacht fertig ist.' : '');
      naechste.replaceChildren(...L.slice(0, 3).map((e) => el('li', null, el('small', { text: WT[wt(e.d)] + ' ' + dm(e.d) }), el('b', { text: e.D.titel }),
        el('span', { class: 'num', text: (e.ganz ? 'ganztägig' : uhrText(e.von) + '–' + uhrText(e.bis)) + ' · ' + dauer(e.min) + (st.erinnerung && e.x.typ !== 'rennen' ? ' · Erinnerung ' + (st.erinnerUhr || '10:00') : '') }))));
      naechste.hidden = !n;
    };
    // --- Abo ---
    const aboBox = el('div', { class: 'tf-kal-abo' }), aboMsg = el('p', { class: 'tf-msg', role: 'status' });
    const aboMalen = (z) => {
      aboBox.replaceChildren();
      if (!z || !z.abo) {
        const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-cal'), ' Kalender abonnieren');
        b.addEventListener('click', async () => {
          b.disabled = true; setMsg(aboMsg, 'Wird eingerichtet …');
          try { const j = await aboHochladen(); setMsg(aboMsg, ''); aboMalen(j); if (istApple()) { setTimeout(() => { window.location.href = j.webcal; }, 150); } }
          catch (e) { setMsg(aboMsg, 'Ging nicht: ' + e.message, true); b.disabled = false; }
        });
        aboBox.append(el('p', { class: 'tf-rm-sub', text: 'Empfohlen: Dein Kalender holt sich die Termine selbst – und bleibt von allein aktuell, wenn sich dein Plan ändert. Nichts doppelt, nichts von Hand.' }), el('div', { class: 'tf-form-actions' }, b));
        return;
      }
      const stand = z.stand ? new Date(z.stand) : null;
      const zeile = el('p', { class: 'tf-kal-stand' }, dot('green'), el('span', { text: 'Abo aktiv · ' + (z.n || 0) + ' Termine' + (stand ? ' · Stand ' + stand.getDate() + '.' + (stand.getMonth() + 1) + '. ' + ics2(stand.getHours()) + ':' + ics2(stand.getMinutes()) : '') }));
      const oeffnen = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-cal'), istApple() ? ' In Kalender öffnen' : ' Abo-Link kopieren');
      oeffnen.addEventListener('click', async () => {
        if (istApple()) { window.location.href = z.webcal; return; }
        try { await navigator.clipboard.writeText(z.url); setMsg(aboMsg, 'Link kopiert – in Google Kalender unter „Weitere Kalender → Per URL“ einfügen, in Outlook unter „Kalender hinzufügen → Aus dem Internet abonnieren“.'); }
        catch (e) { setMsg(aboMsg, z.url); }
      });
      const neu = el('button', { type: 'button', class: 'tf-btn' }, 'Jetzt aktualisieren');
      neu.addEventListener('click', async () => { neu.disabled = true; try { const j = await aboHochladen(); aboMalen(j); setMsg(aboMsg, 'Aktualisiert – dein Kalender holt die neue Fassung beim nächsten Abgleich (meist innerhalb von Stunden).'); } catch (e) { setMsg(aboMsg, 'Ging nicht: ' + e.message, true); neu.disabled = false; } });
      const ende = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abo beenden');
      ende.addEventListener('click', async () => { try { await A().api('DELETE', '/api/kalender'); aboMalen({ abo: false }); setMsg(aboMsg, 'Abo beendet – entferne den Kalender „Dreiklang“ auch in deiner Kalender-App.'); } catch (e) { setMsg(aboMsg, 'Ging nicht: ' + e.message, true); } });
      const link = el('p', { class: 'tf-kal-link' }, el('small', { text: 'Abo-Adresse (für Google oder Outlook): ' }), el('code', { class: 'num', text: z.url }));
      aboBox.append(zeile, el('div', { class: 'tf-form-actions' }, oeffnen, neu, ende), istApple() ? null : link,
        el('p', { class: 'tf-note', text: istApple() ? 'Beim Öffnen fragt dein Kalender „Abonnieren?“ – bestätigen, fertig. Der Kalender heißt „Dreiklang – Training“ und aktualisiert sich selbst.' : 'Google Kalender und Outlook holen die Adresse etwa einmal am Tag ab.' }));
    };
    A().api('GET', '/api/kalender').then(aboMalen).catch(() => aboMalen({ abo: false }));
    aboMalen({ abo: false });
    // --- Datei ---
    const zr = el('div', { class: 'tf-seg', role: 'group', 'aria-label': 'Zeitraum' });
    const zrMalen = () => zr.replaceChildren(...[[14, '2 Wochen'], [28, '4 Wochen'], [56, '8 Wochen'], [400, 'Ganzer Plan']].map(([v, t]) => { const b = el('button', { type: 'button', 'aria-pressed': String(tage === v) }, t); b.addEventListener('click', () => { tage = v; zrMalen(); }); return b; }));
    const datei = el('button', { type: 'button', class: 'tf-btn' }, svgIco('i-share'), ' Als Datei teilen');
    datei.addEventListener('click', async () => {
      const r = icsText({ tage, ganz: st.ganz !== false, uhr: st.uhr, uhrWe: st.uhrWe, erinnerung: st.erinnerung, erinnerUhr: st.erinnerUhr }); if (!r || !r.n) { A().toast('Im gewählten Zeitraum stehen keine Einheiten an.'); return; }
      try { localStorage.setItem('tf:kalender', JSON.stringify({ tage })); } catch (e) { /* egal */ }
      const wie = await dateiTeilen(r.text, 'dreiklang-training.ics');
      if (wie === 'geteilt') A().toast('Geteilt – in der Kalender-App „Alle hinzufügen“ wählen'); else if (wie === 'geladen') A().toast('Kalenderdatei geladen – einfach öffnen');
    });
    zrMalen(); vorschau();
    box.append(el('h2', { class: 'tf-rm-t', id: 'sheet-titel', text: 'In Kalender' }),
      el('p', { class: 'tf-rm-sub', text: 'Deine Einheiten als Termine in Apple Kalender, Google oder Outlook – mit Aufbau und Zielbereich in der Notiz. Ganztägig zeigt der Tag, was ansteht; die Erinnerung kommt zur gewählten Uhrzeit.' }),
      el('label', { class: 'tf-switch' }, ganz, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Ganztägige Termine', el('small', { class: 'tf-switch-sub', text: 'Aus: jede Einheit bekommt eine Uhrzeit und Dauer' }))),
      beginn,
      el('div', { class: 'tf-kal-er' }, el('label', { class: 'tf-switch' }, er, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Erinnerung am Tag der Einheit')), el('label', { class: 'tf-kal-z' }, el('small', { text: 'um' }), erUhr)),
      info, naechste,
      el('h3', { class: 'tf-kal-h', text: 'Abonnieren' }), aboBox, aboMsg,
      el('h3', { class: 'tf-kal-h', text: 'Oder einmal als Datei' }),
      el('div', { class: 'tf-field' }, el('span', { text: 'Zeitraum' }), zr),
      el('div', { class: 'tf-form-actions' }, datei),
      el('p', { class: 'tf-note', text: 'Die Datei fügt die Termine einmalig ein. Ändert sich dein Plan, entfernst du sie und teilst neu – das Abo nimmt dir das ab.' }));
    if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(box);
  }

  /* ---------- Kraft und Laufen: nach schwerem Beintag keine harten Läufe ----------
     Schweres Beintraining verschlechtert Laufökonomie und Leistung bis etwa 48 h (Doma et al., Sports Med 2017) –
     dann lieber locker Rad oder Schwimmen und die Intervalle einen Tag später. */
  function beinHinweis(datum, L) {
    if (!window.tfAlltagMotor || !window.tfGym || !tfGym.log) return null;
    const r = tfAlltagMotor.interferenz({ gym: tfGym.log(), datum, einheiten: L });
    if (!r) return null;
    const wann = r.wann === 'heute' ? 'Heute schon Beine trainiert' : r.wann === 'gestern' ? 'Gestern schwerer Beintag' : 'Vorgestern sehr schwerer Beintag';
    const text = r.stufe === 'warnung'
      ? wann + ' (' + r.saetze + ' harte Sätze für die Beine). Harte Laufintervalle sind jetzt riskanter und bringen weniger – besser heute locker Rad oder Schwimmen und die Intervalle auf morgen schieben.'
      : wann + ' (' + r.saetze + ' Sätze für die Beine): den langen Lauf ruhig angehen – fühlen sich die Beine schwer an, lieber Rad.';
    const p = el('p', { class: 'tf-pl-tf tf-pl-bein' }, dot(r.stufe === 'warnung' ? 'orange' : 'yellow'), el('span', { text }));
    if (window.tfWissen && tfWissen.begriff && tfWissen.begriff('concurrent')) { const b = el('button', { type: 'button', class: 'tf-gym-link' }, 'Warum?'); b.addEventListener('click', (e) => { e.stopPropagation(); tfWissen.zeige('concurrent'); }); p.lastChild.append(' ', b); }
    return p;
  }

  /* ---------- Radeinheit als Zwift-Workout (.zwo) ----------
     Leistung in Anteilen deiner FTP – auf dem Rollentrainer im ERG-Modus fährt Zwift die Watt automatisch. */
  function zwoText(s, PL, w, datum) { // Version 70: aus den Blöcken gebaut (bibliothek.js) – vorher fehlten Over-Under, Berg-, Aero- und Tempo-Intervallen die Intervalle
    const D = beschreiben(s, PL, w), B = BK(), E = B ? D.ablauf || (s.eigen ? B.ausEigen(s.eigen) : B.ausPlan(s, D)) : null; return E ? B.zwo(E, D.titel, datum) : null;
  }
  // Version 70.1: Was heute gilt, mit Anpassung an Tune und deiner Wahl. In der Training-Übersicht standen sonst 85 min, auf Heute 1:05 h
  function heuteGilt(x, datum, PL, w) { const D0 = beschreiben(x, PL, w); return sicher(() => variante(x, D0, datum, PL, w, true)) || { D: D0, min: x.min }; }
  /* ---------- Kurzinfo für die Training-Übersicht ---------- */
  function info() { // Version 12: „Mein Plan“ im Training – Woche, Phase, erledigt, heute
    laden(); if (!P) return null;
    const PL = planJetzt(), d0 = localDate(), i = wocheIndex(PL, d0), r = { titel: zielTitel(PL), N: PL.N, start: PL.start };
    if (i == null) return Object.assign(r, { bald: d0 < PL.start });
    const W = wocheVon(PL, i), w = PL.W[i], ws = plus(PL.start, 7 * i); let g = 0, e = 0;
    W.ES.forEach((L, d) => L.forEach((x) => { if (x.typ === 'rennen') return; g += 1; if (plus(ws, d) <= d0 && status(plus(ws, d), x, L).ok) e += 1; }));
    return Object.assign(r, { woche: i + 1, phase: PHASE[w.phase][0], geplant: g, erledigt: e, heute: W.ES[wt(d0)].map((x) => { const V = heuteGilt(x, d0, PL, w); return { titel: V.D.titel, min: V.min, sport: x.sport }; }) });
  }
  function kurz() {
    laden(); if (!P) return null;
    const PL = planJetzt(), d0 = localDate(), i = wocheIndex(PL, d0);
    if (i == null) return { wert: d0 < PL.start ? 'Start ' + dm(PL.start) : 'Abgeschlossen', txt: true, sub: zielTitel(PL) };
    const L = wocheVon(PL, i).ES[wt(d0)], w = PL.W[i];
    const heuteTxt = L.length ? 'Heute: ' + L.map((s) => beschreiben(s, PL, w).titel).join(' + ') : 'Heute Ruhetag';
    return { wert: 'Woche ' + (i + 1) + '/' + PL.N, txt: true, sub: heuteTxt };
  }

  /* ---------- Für das Spiel: geplante und erledigte Einheiten je Tag und je Planwoche ---------- */
  function bilanz(heute) {
    laden(); if (!P) return null;
    const PL = planJetzt(), tage = {}, wochen = {};
    for (let i = 0; i < PL.N; i++) {
      const w = wocheVon(PL, i), start = plus(PL.start, 7 * i); if (start > heute) break;
      let g = 0, e = 0;
      w.ES.forEach((L, d) => {
        const datum = plus(start, d), U = L.filter((s) => s.typ !== 'rennen');
        g += U.length;
        if (datum > heute || !U.length) return;
        const ok = U.filter((s) => status(datum, s, L).ok).length;
        tage[datum] = [U.length, ok]; e += ok;
      });
      wochen[start] = [g, e];
    }
    return { tage, wochen };
  }

  T.seite('plan', renderPlan);
  T.zusatz('heute', heuteImPlan);
  T.zusatz('*', () => morgenBald()); // Version 68: die Vorschau für den Morgen-Push leise aktuell halten
  T.zusatz('heute', () => { setTimeout(() => { aboAbgleich().catch(() => {}); }, 4000); }); // Version 21: Kalender-Abo leise aktuell halten
  function tagEinheiten(datum) { // geplante Einheiten eines Tages mit Beschreibung (für „Dein Tag“, Kohlenhydrate und Spiel)
    laden(); if (!P) return [];
    const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return [];
    const w = PL.W[i];
    return wocheVon(PL, i).ES[wt(datum)].map((s) => { // Version 28: deine Wahl (leichter, Regeneration) zählt mit
      const D0 = beschreiben(s, PL, w), V = s.typ === 'rennen' ? null : variante(s, D0, datum, PL, w, datum === localDate()); // Version 70.1: heute auch die Anpassung an den Tune – Morgenkarten und Kohlenhydrate rechneten sonst mit der vollen Dauer
      return Object.assign({}, s, V && V.an ? { min: V.min, variante: V.art } : {}, { D: V ? V.D : D0, datum });
    });
  }
  // Version 19: Tagesabschluss – geplante Einheiten eines Tages mit Stand (erledigt, offen) und den Minuten von der Uhr.
  // Heute zählt die angepasste Einheit (Auto-Anpassung an den Tune), außer „Original“ ist gewählt – auch wenn sie schon erledigt ist.
  function tagStatus(datum) {
    laden(); if (!P) return null;
    const PL = planJetzt(), i = wocheIndex(PL, datum);
    if (i == null) return { plan: true, imPlan: false, einheiten: [] };
    const w = PL.W[i], L = wocheVon(PL, i).ES[wt(datum)] || [];
    return { plan: true, imPlan: true, woche: i + 1, N: PL.N, phase: PHASE[w.phase][0], einheiten: L.map((s) => {
      let D = beschreiben(s, PL, w), min = s.min, angepasst = false;
      const st = s.typ === 'rennen' ? { ok: false } : status(datum, s, L);
      let va = null;
      if (s.typ !== 'rennen') { const V = variante(s, D, datum, PL, w, true); D = V.D; min = V.min; angepasst = V.an; va = V.art; } // Version 28: auch deine Wahl
      return { k: schluessel(datum, s), sport: s.sport, sportName: (SP[s.sport] || {}).name || s.sport, garmin: (SP[s.sport] || {}).garmin || null, typ: s.typ, art: D.art || null, titel: String(D.titel || '').replace(/[.!]$/, ''),
        min: Math.round(+min) || 0, rennen: s.typ === 'rennen', eigen: !!s.eigen, angepasst, variante: va, ok: !!st.ok, quelle: st.quelle || null, istMin: st.min != null ? Math.round(+st.min) : null };
    }) };
  }
  // Version 13: geplante Last der nächsten Tage (für Prognosen), Entlastungstage, Simulator
  function lastPlan(von, n) {
    laden(); if (!P) return [];
    const PL = planJetzt(), out = [];
    for (let k = 0; k < n; k++) {
      const datum = plus(von, k), i = wocheIndex(PL, datum); if (i == null) continue;
      const w = PL.W[i], L = wocheVon(PL, i).ES[wt(datum)], st = L.filter((s) => s.typ !== 'rennen' && status(datum, s, L).ok);
      const U = L.filter((s) => !st.includes(s)).map((s) => { // Version 28: leichter oder Regeneration senkt die geplante Last
        const v = ersetzbar(s) ? varianteVon(datum, s) : null; if (!v || v === 'plan') return s;
        const V = varianteBauen(s, beschreiben(s, PL, w), PL, w, v);
        return V ? Object.assign({}, s, { min: V.min }, v === 'regen' && s.sport !== 'kraft' ? { typ: s.sport === 'schwimmen' ? 'technik' : 'regeneration', hart: 0, lang: false } : {}) : s;
      });
      const t = tagLast(U, w, PL); // schon Erledigtes zählt aus den Garmin-Daten
      out.push({ date: datum, tss: t.tss, bein: t.bein, kreis: t.kreis, n: L.length });
    }
    return out;
  }
  window.tfPlan = { entscheidung, wocheVorschau, morgenVorschau, schmerzFuer: (s, datum) => { laden(); return schmerzNachher(s, datum, P ? planJetzt() : null); }, tagText: (datum) => { laden(); if (!P) return []; const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return []; return (wocheVon(PL, i).ES[wt(datum)] || []).map((s) => { const D = beschreiben(s, PL, PL.W[i]); return { sport: s.sport, lang: !!s.lang, titel: D.titel, tipp: String(D.tipp || '') }; }); }, heuteEinheiten: () => { laden(); if (!P) return []; const PL = planJetzt(), d = localDate(), i = wocheIndex(PL, d); return i == null ? [] : (wocheVon(PL, i).ES[wt(d)] || []).map((s) => ({ sport: s.sport, typ: s.typ, min: heuteGilt(s, d, PL, PL.W[i]).min, k: einheitK(vorErsatz(s)), ersetzt: !!s.ersetzt })); }, // Version 68: für Tests
     morgenMerken, wocheLeichter, wocheLeichterStand, darmZiel, empfehlungFuer: (datum) => { laden(); if (!P) return null; const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null; const L = wocheVon(PL, i).ES[wt(datum)] || [], s = L.find(ersetzbar); return s ? empfehlung(s, datum) : null; }, // Version 68
    heldHeute, lastPlan, simDaten, entlasten, profil, formChart, formMini, formWelle, formVariiert, planJetzt: () => { laden(); return P ? planJetzt() : null; }, entlastet: (d) => { laden(); return !!(P && Array.isArray(P.entlastung) && P.entlastung.includes(d)); }, autoReg: (datum) => { laden(); if (!P) return null; const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null; const w = PL.W[i], L = wocheVon(PL, i).ES[wt(datum)]; const s = L.length ? heldEinheit(L) : null; return s ? autoReg(s, beschreiben(s, PL, w), datum, PL, w) : null; },
    prognose: () => { laden(); return P ? prognose(planJetzt()) : null; }, // Version 16
    prognoseDatum: (sport, dist) => { laden(); if (!P) return null; const PL = planJetzt(); return P.ziel === 'rennen' && P.rdatum && P.rsport === sport && P.rdist === dist ? P.rdatum : plus(PL.W[PL.N - 1].start, 6); }, // Version 56: für den Rennrechner
    wocheEinheiten: (i) => { laden(); if (!P) return null; const PL = planJetzt(); return i >= 0 && i < PL.N ? wocheVon(PL, i).ES.map((L) => L.map((s) => ({ sport: s.sport, typ: s.typ, min: s.min, hart: s.hart, lang: !!s.lang }))) : null; }, // Version 55: Einheiten einer Planwoche je Tag (für Tests und Auswertungen)
    ersatz: () => { laden(); return P && P.ersatz ? JSON.parse(JSON.stringify(P.ersatz)) : []; }, // Version 17
    vomGym, // Version 50: das Gym meldet, was du im Workout geändert hast
    wocheFuerCoach: () => { const WL = sicher(wochenLage); if (!WL || !(WL.PL || WL.nIst)) return null; return { karte: wocheKarte(WL), lage: { getan: WL.getan, kommt: WL.kommt, plan: WL.plan, nPlan: WL.nPlan, nOk: WL.nOk, verpasst: WL.verpasst, nIst: WL.nIst, woche: WL.i, wochen: WL.PL ? WL.PL.N : null } }; }, // Version 59: „Diese Woche“ im Überblick des Coaches
    tagStatus, // Version 19
    bloecke: (datum, n) => { // Version 71: die n-te Einheit eines Tages als Blöcke, so wie sie zuletzt im Plan stand (mit deinen Änderungen)
      laden(); if (!P || !BK()) return null; const PL = planJetzt(), i = wocheIndex(PL, datum); if (i == null) return null; const w = PL.W[i], s = (wocheVon(PL, i).ES[wt(datum)] || [])[n]; if (!s || s.typ === 'rennen') return null;
      return sicher(() => { const V = variante(s, beschreiben(s, PL, w), datum, PL, w, true), D = V.D, B = BK(); return D.ablauf || (s.eigen ? B.ausEigen(s.eigen) : B.ausPlan(Object.assign({}, s, { min: V.min || s.min }), D)); });
    },
    anpassen: (datum) => { laden(); if (!P) return null; const d = datum || localDate(), PL = planJetzt(), i = wocheIndex(PL, d); if (i == null) return null; const L = wocheVon(PL, i).ES[wt(d)], s = L.length ? heldEinheit(L) : null; if (!s) return null; anpassBlatt(s, d, () => { heuteImPlan(); renderPlan(); }); return true; }, // Version 28
    empfehlung: (datum) => { laden(); if (!P) return null; const d = datum || localDate(), PL = planJetzt(), i = wocheIndex(PL, d); if (i == null) return null; const L = wocheVon(PL, i).ES[wt(d)], s = L.length ? heldEinheit(L) : null; return s ? empfehlung(s, d) : null; },
    warum: (datum, n) => { laden(); if (!P) return false; const d = datum || localDate(), PL = planJetzt(), i = wocheIndex(PL, d); if (i == null) return false; const L = (wocheVon(PL, i).ES[wt(d)] || []).filter((x) => x.typ !== 'rennen'), s = n == null ? heldEinheit(L) : L[n]; if (!s) return false; warumBlatt(s, d); return true; }, // Version 53
    warumDaten: (datum, n) => { laden(); if (!P) return null; const d = datum || localDate(), PL = planJetzt(), i = wocheIndex(PL, d); if (i == null) return null; const L = (wocheVon(PL, i).ES[wt(d)] || []).filter((x) => x.typ !== 'rennen'), s = n == null ? heldEinheit(L) : L[n]; const K = s ? warumKontext(s, d) : null; return K ? Object.assign({ titel: String(K.D.titel), min: s.min, sport: s.sport, typ: s.typ }, K.W) : null; },
    /* Version 70: für Katalog und Editor (bibliothek.js) */
    ablaufSetzen, ablaufVon: (datum, key) => (BK() ? BK().einheit(key) : null), eigenMitAblauf, verpflegung, laufSprung, zeigeTag: (datum) => { laden(); if (!P) return; const i = wocheIndex(planJetzt(), datum); if (i != null) { woche = i; offen = null; } }, gibtEs: (datum, key) => !!ablaufStelle(datum, key),
    tageAb: (von, n) => { laden(); if (!P) return []; const PL = planJetzt(), out = []; for (let k = 0; k < n; k++) { const datum = plus(von, k), i = wocheIndex(PL, datum); if (i == null) continue; const w = PL.W[i], L = wocheVon(PL, i).ES[wt(datum)] || []; out.push({ datum, E: L.map((s) => ({ key: wunschKey(datum, s), sport: s.typ === 'rennen' ? 'rennen' : s.sport, titel: String(beschreiben(s, PL, w).titel).replace(/[.!]$/, ''), min: s.min, eigen: !!s.eigen, frei: kannAblauf(s) && !status(datum, s, L).ok })) }); } return out; },
    kurz, info, hat: () => { laden(); return !!P; }, sig: () => { laden(); if (!P) return ''; planJetzt(); return cache.k + '|' + JSON.stringify(P.erledigt || {}).length; }, /* Version 56: ändert sich mit dem Plan – für zwischengespeicherte Prognosen */ kalender: kalenderBlatt, ics: (o) => icsText(o || {}), bilanz, eigenAuto, fertig, schwellenAm, bearbeiten: () => { laden(); if (!P) return false; E = JSON.parse(JSON.stringify(P)); schritt = 0; return true; }, eigenBlatt: (i) => { laden(); if (!P) return; const PL = planJetzt(); eigenBlatt(PL, i == null ? (wocheIndex(PL, localDate()) || 0) : i); }, tag: tagEinheiten, tagBlatt: (d) => tagBlatt(d || localDate()), wunsch: () => { laden(); return P && P.wunsch ? JSON.parse(JSON.stringify(P.wunsch)) : {}; }, zwo: (s, datum) => { laden(); const PL = planJetzt(), i = wocheIndex(PL, datum); return i == null ? null : zwoText(s, PL, PL.W[i], datum); }, rechnen: (p) => rechnen(p), woche: (p, i) => wocheBauen(rechnen(p), i), beschreiben, oeffneWoche: (i) => { woche = i; } };
})();
