/* Dreiklang · Bereichs-Übersichten: Training, Gesundheit, Profil.
   Version 66: Jede Übersicht beginnt mit einer Aussage (dem Instrument des Bereichs) – darunter stehen die Themen als
   ruhige Zeilen: Symbol, Name, ein Satz, der wichtigste Wert. Alles Weitere liegt einen Tipp tiefer.
   Training: wo du im Plan stehst · Gesundheit: wie viele Werte im grünen Bereich sind · Profil: du, Spiel, Wissen, Konto. */
(function () {
  'use strict';
  const T = window.tfApp, S = window.tfSeiten;
  if (!T || !S) return;
  const { $, el, svg, nf, iso, toDay, hmin, mmss, col, rowsOf, heute, localDate, DAY, AMPEL, svgIco, formText, skala } = T.ui;
  const { dot } = S;
  const A = () => dash.app;
  const athlet = () => (rowsOf('athlet') || [])[0] || null;
  const ohne = () => T.ohne();
  const fach = (einfach, kurz) => { const w = (athlet() || {}).wissen; return w === 'profi' ? kurz : w === 'einsteiger' ? einfach : einfach + ' (' + kurz + ')'; };
  const fokus = () => (window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() : 'performance'); // Alltag & Energie · Fitness & Gym · Performance
  const sicher = (fn) => { try { return fn(); } catch (e) { console.error(e); return null; } }; // ein Fehler in einem Zusatz lässt die Übersicht nicht leer
  const coachAn = () => !!(window.tfCoach && tfCoach.an && tfCoach.an());

  /* ---------- Bausteine ---------- */
  function spark(werte, farbe) { // kleine Verlaufslinie (Laborwerte)
    const v = werte.filter((x) => x != null && isFinite(x));
    if (v.length < 4) return null;
    const W = 64, H = 26, lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
    const pts = werte.map((x, i) => (x == null || !isFinite(x) ? null : [(i / (werte.length - 1)) * (W - 4) + 2, H - 3 - ((x - lo) / sp) * (H - 6)])).filter(Boolean);
    const s = svg('svg', { class: 'tf-kachel-spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg('path', { d: 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'), fill: 'none', stroke: col(farbe), 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, s);
    return s;
  }
  function kachel(o) { // für ältere Aufrufer: eine Kachel ist jetzt eine Zeile
    return reihe({ ziel: o.ziel, klick: o.klick, id: o.id, icon: o.icon, titel: o.titel, sub: o.txt || o.cta ? [o.wert, o.sub].filter(Boolean).join(' · ') : o.sub, wert: o.txt || o.cta ? null : o.wert, u: o.u, ampel: o.ampel, live: o.live });
  }
  /* Zeile einer Übersicht: Symbol · Name und ein Satz · Wert · ›
     o: { ziel | klick, icon, titel, sub, wert, u, ampel (Farbe des Punktes vor dem Satz), farbe (Symbol in der Farbe der Sportart), live, id } */
  function reihe(o) {
    const wert = o.wert == null || o.wert === '' || o.wert === '–' ? null : String(o.wert);
    const b = el('button', { type: 'button', class: 'tf-zeile tf-reihe' + (o.live ? ' tf-live' : ''), id: o.id || null, 'data-ziel': o.ziel || null },
      el('span', { class: 'tf-zeile-ico' + (o.farbe ? ' tf-sport' : ''), style: o.farbe ? '--c:var(--tf-' + o.farbe + ')' : null }, svgIco(o.icon)),
      el('span', { class: 'tf-zeile-t' }, el('b', null, o.titel, o.live ? el('i', { class: 'tf-live-punkt', 'aria-label': 'heute offen' }) : null), o.sub ? el('small', null, o.ampel ? dot(o.ampel) : null, el('span', { text: o.sub })) : null),
      wert ? el('span', { class: 'tf-reihe-w num' }, wert, o.u ? el('span', { class: 'tf-u', text: o.u }) : null) : null,
      svgIco('i-chev'));
    b.lastChild.classList.add('tf-chev');
    b.addEventListener('click', () => (o.klick ? o.klick() : T.geh(o.ziel)));
    return b;
  }
  const liste = (id, ...r) => { const L = r.filter(Boolean); return L.length ? el('div', { class: 'tf-links', id: id || null }, ...L) : null; };
  const sek = (titel, sub) => el('h2', { class: 'tf-hub-sek' }, titel, sub ? el('small', { text: sub }) : null);
  const gruppe = (titel, id, ...r) => { const L = liste(id, ...r); return L ? [sek(titel), L] : []; };
  const ohneSub = 'braucht Garmin-Daten';
  function garminKarte(liste0) { // ohne Garmin: statt vieler leerer Zeilen eine Karte, was mit Garmin dazukommt
    const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-sync'), ' Garmin verbinden');
    b.addEventListener('click', () => A().showGarmin());
    return el('article', { class: 'tf-card tf-hub-garmin' },
      el('div', { class: 'tf-card-head' }, el('span', { class: 'tf-badge' }, svgIco('i-sync')), el('div', null, el('h2', { text: 'Mit Garmin kommt mehr dazu' }), el('div', { class: 'tf-sub', text: 'Dreiklang wertet deine Uhr jeden Morgen automatisch aus' }))),
      el('ul', { class: 'tf-hub-garmin-l' }, ...liste0.map((t) => el('li', { text: t }))), b);
  }
  function alltag14() { const h = localDate(), von = iso(toDay(h) - 13 * DAY); return (A().raw('garmin_tage') || []).filter((r) => r && r.date >= von && r.date <= h).sort((x, y) => (x.date < y.date ? -1 : 1)); }
  function tage7() { const H = heute(); const bis = H ? H.date : localDate(); return { von: iso(toDay(bis) - 6 * DAY), bis }; }
  function einheiten7(sport) { const { von, bis } = tage7(); return (rowsOf('belastung') || []).filter((b) => (!sport || b.sport === sport) && b.date >= von && b.date <= bis); }
  // Instrument einer Übersicht: Zeile oben (Name · Stand), Aussage, Skala, ein Satz – die ganze Karte führt weiter
  function instrument(o) { // { id, kopf, stand, zahl, u, wort, satz, skala: Knoten | fn(el), fuss, ziel, ampel }
    const c = el(o.ziel ? 'button' : 'article', Object.assign({ class: 'tf-card tf-inst', id: o.id || null }, o.ziel ? { type: 'button' } : {}));
    c.appendChild(el('span', { class: 'tf-inst-k' }, el('span', { class: 'tf-augenbraue', text: o.kopf }), o.stand ? el('span', { class: 'tf-inst-m', text: o.stand }) : null));
    c.appendChild(el('span', { class: 'tf-inst-z' },
      o.zahl != null ? el('span', { class: 'tf-inst-n num' }, String(o.zahl), o.u ? el('span', { class: 'tf-u', text: o.u }) : null) : null,
      el('span', { class: 'tf-inst-w' }, el('b', null, o.ampel ? dot(o.ampel) : null, el('span', { text: o.wort })), o.satz ? el('small', { text: o.satz }) : null)));
    if (o.skala) { const s = el('span', { class: 'tf-inst-s' }); c.appendChild(s); if (typeof o.skala === 'function') requestAnimationFrame(() => { if (s.isConnected) sicher(() => o.skala(s)); }); else s.appendChild(o.skala); }
    if (o.fuss) c.appendChild(el('span', { class: 'tf-inst-f' }, el('span', { text: o.fuss }), o.ziel ? svgIco('i-chev') : null));
    if (o.ziel) c.addEventListener('click', () => T.geh(o.ziel));
    return c;
  }

  /* =====================================================================
     TRAINING
     Oben: wo du im Plan stehst (jede Woche ein Strich, die Nadel ist heute). Darunter vier Wege, die du jeden Tag
     brauchst – Plan, Einheiten, Form, Rennen –, dann die Sportarten, Kraft und Beweglichkeit, Auswertung, Werkzeuge.
     ===================================================================== */
  function planInstrument() {
    const I = window.tfPlan && tfPlan.info ? sicher(() => tfPlan.info()) : null;
    if (!I) {
      const c = el('article', { class: 'tf-card tf-inst tf-inst-leer', id: 'karte-meinplan' },
        el('span', { class: 'tf-inst-k' }, el('span', { class: 'tf-augenbraue', text: 'Dein Plan' })),
        el('span', { class: 'tf-inst-w' }, el('b', { text: 'Noch kein Plan' }), el('small', { text: 'Ziel, Zeit und Sportarten wählen – du bekommst jede Woche fertig geplant, passend zu deinem Tune. In zwei Minuten erledigt.' })));
      if (!coachAn()) { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'plan-los' }, 'Plan erstellen'); b.addEventListener('click', () => T.geh('training/plan')); c.appendChild(el('div', { class: 'tf-form-actions' }, b)); }
      return c;
    }
    const [t1, ...t2] = String(I.titel || 'Dein Plan').split(' · '); // „Langdistanz am See · Langdistanz“ → Titel und Zusatz
    const name = t1.replace(/[.!]$/, '');
    if (!I.woche) return instrument({ id: 'karte-meinplan', kopf: 'Dein Plan', wort: name, satz: I.bald ? 'Startet am ' + I.start.slice(8, 10) + '.' + I.start.slice(5, 7) + '.' : 'Abgeschlossen – Zeit für ein neues Ziel', ziel: 'training/plan', fuss: 'Plan öffnen' });
    const tg = (Date.parse(localDate() + 'T12:00:00Z') - Date.parse(I.start + 'T12:00:00Z')) / 864e5, jetzt = Math.max(0, Math.min(I.N, (tg + 0.5) / 7));
    const heuteTxt = I.heute.length ? 'Heute: ' + I.heute.map((x) => x.titel).join(' + ') + ' · ' + I.heute.reduce((x, y) => x + y.min, 0) + ' min' : 'Heute: Ruhetag';
    return instrument({ id: 'karte-meinplan', kopf: 'Dein Plan', stand: t2.length ? t2.join(' · ') : null, zahl: I.woche, u: 'von ' + I.N, wort: name, satz: 'Woche ' + I.woche + ' · ' + I.phase + ' · ' + I.erledigt + ' von ' + I.geplant + ' Einheiten erledigt',
      skala: (s) => skala(s, { min: 0, max: I.N, wert: jetzt, striche: I.N, farbe: 'fg', klein: true, key: 'plan', name: 'Plan: Woche ' + I.woche + ' von ' + I.N }), fuss: heuteTxt, ziel: 'training/plan' });
  }
  function renderTraining() {
    const box = $('#training-hub-box'); if (!box) return;
    const fk = fokus(), H = heute(), a = athlet() || {}, Sp = T.sportarten(), frag = [];
    if (fk === 'alltag') T.kopf({ titel: 'Bewegung', sub: 'Plan, Kraft, Beweglichkeit und Ausdauer' });
    frag.push(planInstrument());
    // 1 · die vier Wege
    const E7 = ohne() ? [] : einheiten7(), min7 = E7.reduce((x, b) => x + (+b.min || 0), 0);
    const sz = (rowsOf('saison') || [])[0], I = window.tfPlan && tfPlan.info ? sicher(() => tfPlan.info()) : null;
    frag.push(liste('training-wege',
      reihe({ id: 'zeile-plan', ziel: 'training/plan', icon: 'i-cal', titel: fk === 'alltag' ? 'Wochenplan' : 'Trainingsplan', sub: I ? (I.woche ? 'Woche für Woche bis zum Ziel – anpassen, verschieben, abhaken' : 'Plan ansehen') : 'In zwei Minuten erstellt' }),
      ohne() ? null : reihe({ id: 'zeile-buch', ziel: 'training/buch', icon: 'i-list', titel: 'Einheiten', sub: E7.length ? E7.length + (E7.length === 1 ? ' Einheit' : ' Einheiten') + ' in 7 Tagen – jede mit Analyse' : 'Trainingsbuch – jede Einheit mit Analyse', wert: E7.length ? hmin(min7 * 60) : null, u: 'h' }),
      ohne() || fk === 'alltag' ? null : reihe({ id: 'zeile-form', ziel: 'training/form', icon: 'i-flame', titel: 'Fitness & Form', sub: H && H.tsb != null ? fach('Form', 'TSB') + ' ' + H.tsb_txt + ' · ' + formText(H.tsb).replace(/ –.*/, '') : 'Dein Fitness-Konto', wert: H ? H.ctl : null }),
      fk === 'alltag' ? null : reihe(Object.assign({ id: 'zeile-rennen', ziel: 'rennen', icon: 'i-flag', titel: 'Rennen' },
        sz && sz.ziel_tage != null ? { wert: sz.ziel_tage === 0 ? 'Heute' : nf(sz.ziel_tage), u: sz.ziel_tage === 0 ? '' : sz.ziel_tage === 1 ? 'Tag' : 'Tage', sub: sz.ziel_name + (sz.phase_txt ? ' · ' + sz.phase_txt : '') } : { sub: 'Ziel wählen, Zielzeiten, Rennrechner, Renntag' }))));
    // 2 · Sportarten – das Symbol trägt die Farbe der Sportart, so wie überall in der App
    const SPORT = [['schwimmen', 'Schwimmen', 'i-swim', 'blue', 'swim'], ['rad', 'Rad', 'i-bike', 'orange', 'bike'], ['laufen', 'Laufen', 'i-run', 'mint', 'run']].filter(([id]) => Sp.includes(id));
    const LW = (rowsOf('laufwaechter') || [])[0];
    const sportZeilen = SPORT.map(([id, name, icon, farbe, k]) => {
      if (ohne()) return reihe({ ziel: 'training/' + id, icon, farbe, titel: name, sub: ohneSub });
      const R = einheiten7(k), km = R.reduce((x, b) => x + (+b.km || 0), 0), m = R.reduce((x, b) => x + (+b.min || 0), 0);
      if (id === 'rad') return reihe({ ziel: 'training/rad', icon, farbe, titel: name, sub: '7 Tage' + (a.ftp_ref_w ? ' · FTP ' + a.ftp_ref_w + ' W' : ''), wert: hmin(m * 60), u: 'h' });
      if (id === 'schwimmen') return reihe({ ziel: 'training/schwimmen', icon, farbe, titel: name, sub: '7 Tage' + (a.css_s_100m ? ' · CSS ' + mmss(a.css_s_100m) + '/100 m' : ''), wert: nf(km, 1), u: 'km' });
      return reihe({ ziel: 'training/laufen', icon, farbe, titel: name, sub: LW ? LW.titel : '7 Tage · ' + R.length + (R.length === 1 ? ' Lauf' : ' Läufe'), ampel: LW ? AMPEL[LW.ampel] : null, wert: nf(km, 1), u: 'km' });
    });
    if (fk === 'alltag') sicher(() => {
      const T14 = alltag14(), h = localDate(), sHeute = (T14.find((r) => r.date === h) || {}).steps;
      sportZeilen.unshift(reihe({ ziel: 'gesundheit/aktivitaet', icon: 'i-steps', titel: 'Schritte & Bewegung', sub: ohne() ? 'mit Garmin automatisch' : 'Alltagsbewegung und aktive Minuten', wert: sHeute > 0 ? nf(+sHeute) : null, u: 'heute' }));
    });
    frag.push(...gruppe(fk === 'alltag' ? 'Ausdauer' : 'Sportarten', 'training-sport', ...sportZeilen));
    // 3 · Kraft und Beweglichkeit
    const G = window.tfGym && tfGym.kurz ? sicher(() => tfGym.kurz()) : null, F = window.tfFlow && tfFlow.kurz ? sicher(() => tfFlow.kurz()) : null, RG = window.tfRegeneration && tfRegeneration.kurz ? sicher(() => tfRegeneration.kurz()) : null;
    const satz = (k, sonst) => (k ? [k.wert, k.sub].filter(Boolean).join(' · ') : sonst);
    frag.push(...gruppe('Kraft & Beweglichkeit', 'training-kraft',
      reihe({ id: 'zeile-gym', ziel: 'training/gym', icon: 'i-dumbbell', farbe: 'purple', titel: 'Gym', sub: satz(G, 'Programme, Muskeln antippen oder dein eigenes Workout') }),
      reihe({ id: 'zeile-flow', ziel: 'training/flow', icon: 'i-lotus', titel: 'Pilates & Yoga', sub: satz(F, 'Rumpf, Rücken, Beweglichkeit – geführt mit Timer') }),
      reihe({ id: 'zeile-regen', ziel: 'training/regeneration', icon: 'i-feder', titel: 'Regeneration', sub: satz(RG, 'Wo es zwickt und was hilft'), live: !!(RG && RG.offen) })));
    // 4 · Auswertung
    if (ohne()) frag.push(sek('Auswertung'), garminKarte(['Fitness & Form', 'Belastungssprünge', 'Umfang & Intensität', 'Einheiten-Check', 'Fueling', 'Laufen, Rad, Schwimmen']));
    else {
      const PD = rowsOf('pmc_disziplin') || [], pd = PD[PD.length - 1] || {}, ac = pd.acwr;
      const acZ = ac == null ? ['gray', 'zu wenig Daten'] : ac > 1.5 ? ['red', 'Belastungssprung'] : ac > 1.3 ? ['yellow', 'erhöht'] : ac >= 0.8 ? ['green', 'günstiger Bereich'] : ['gray', 'Entlastung'];
      const W = rowsOf('wochen') || [], w0 = W[W.length - 1], IZ = (rowsOf('intensitaet') || []).find((r) => r.id === 'saison');
      const C = rowsOf('einheiten_check') || [], c0 = C[0], FU = (rowsOf('fueling') || []).filter((f) => f.g_h != null), f0 = FU[0];
      const EW = sicher(entwicklungKurz) || {}, B = sicher(() => (window.tfAlltag && tfAlltag.berichtWoche ? tfAlltag.berichtWoche() : null));
      frag.push(...gruppe('Auswertung', 'training-auswertung',
        fk === 'alltag' ? null : reihe({ ziel: 'training/umfang', icon: 'i-bars', titel: 'Umfang & Intensität', sub: IZ ? IZ.z1_pct + ' % locker · 12 Monate' : 'Stunden pro Woche und wie hart sie waren', wert: w0 ? nf(w0.gesamt_h, 1) : null, u: 'h' }),
        fk === 'alltag' ? null : reihe({ ziel: 'training/last', icon: 'i-wave', titel: 'Belastungssprünge', sub: fach('Akut zu chronisch', 'ACWR') + ' · ' + acZ[1], ampel: acZ[0], wert: ac == null ? null : nf(ac, 2) }),
        fk === 'alltag' ? null : reihe({ ziel: 'training/einheiten', icon: 'i-target', titel: 'Einheiten-Check', sub: c0 ? c0.typ_txt + ' · ' + c0.datum + ' · ' + c0.sportart : 'Hat jede Einheit ihren Zweck getroffen?', ampel: c0 ? { gut: 'green', achtung: 'orange', kritisch: 'red', neutral: 'gray' }[c0.ton] || 'gray' : null }),
        fk === 'performance' ? reihe({ ziel: 'training/fueling', icon: 'i-drop', titel: 'Fueling', sub: f0 ? f0.datum + ' · ' + f0.sportart + ' · Ziel ' + f0.ziel : 'Kohlenhydrate pro Stunde in langen Einheiten', wert: f0 ? f0.g_h : null, u: 'g/h' }) : null,
        reihe({ ziel: 'training/entwicklung', icon: 'i-pfeil', titel: 'Deine Entwicklung', sub: EW.sub || 'Wie sich dein Körper anpasst', ampel: EW.ampel || null, wert: EW.wert, u: EW.u }),
        reihe({ id: 'kachel-bericht', icon: 'i-doc', titel: 'Bericht', sub: B ? B.Z.kurz + ' · Woche oder Monat, auch als PDF' : 'Woche oder Monat, auch als PDF', klick: () => (window.tfAlltag && tfAlltag.berichtZeigen ? tfAlltag.berichtZeigen('woche') : T.geh('heute/woche')) })));
    }
    // 5 · Werkzeuge
    const L = window.tfLeistung && tfLeistung.kurz ? sicher(() => tfLeistung.kurz()) || {} : {};
    frag.push(...gruppe('Werkzeuge', 'training-werkzeuge',
      reihe({ ziel: 'training/bibliothek', icon: 'i-book', titel: 'Trainingsbibliothek', sub: 'Jede Einheit des Plans erklärt' }),
      fk === 'performance' ? reihe({ ziel: 'training/werkzeuge', icon: 'i-tool', titel: 'Rechner', sub: 'Watt pro Kilo, Aerodynamik und TSS' }) : null,
      reihe({ ziel: 'training/material', icon: 'i-chain', titel: 'Material', sub: L.material ? [L.material.txt ? L.material.wert : null, L.material.sub].filter(Boolean).join(' · ') : 'Kette wachsen, Laufschuh-Kilometer', ampel: L.material && L.material.ampel ? L.material.ampel : null, wert: L.material && !L.material.txt ? L.material.wert : null, u: L.material && !L.material.txt ? L.material.u : null })));
    box.replaceChildren(el('div', { class: 'tf-hub tf-train' }, ...frag.filter(Boolean)));
  }
  // „Deine Entwicklung“ in einer Zeile: wie sparsam dein Herz beim Sport arbeitet – gegen vor 3 Monaten
  function entwicklungKurz() {
    const R = window.tfRueckblick; if (!R || !R.ewMetrik) return null;
    const L = ['lauf', 'rad', 'schwimmen'].map((id) => ({ id, m: R.ewMetrik(id), d: R.ewDelta(id, 3) })).filter((x) => x.m && x.m.jetzt && !x.m.jetzt.alt);
    const x = L.find((y) => y.d) || L[0]; if (!x) return null;
    const v = x.m.jetzt.v * (x.id === 'rad' ? x.m.ref : 1);
    const sub = x.d ? (x.d.richtung > 0 ? 'Besser als vor ' : x.d.richtung < 0 ? 'Schwächer als vor ' : 'Wie vor ') + (x.d.monate === 12 ? 'einem Jahr' : x.d.monate + ' Monaten') : 'Wie sparsam dein Herz arbeitet';
    return { wert: x.id === 'schwimmen' ? mmss(v) : nf(Math.round(v)), u: x.id === 'lauf' ? 'Schläge/km' : x.id === 'rad' ? 'W' : '/100 m', sub: (x.id === 'lauf' ? 'Herzschläge pro Kilometer' : x.id === 'rad' ? 'Watt bei Puls ' + x.m.ref : 'Zeit pro 100 m') + ' · ' + sub, ampel: !x.d ? null : x.d.richtung > 0 ? 'green' : x.d.richtung < 0 ? 'yellow' : 'gray' };
  }

  /* =====================================================================
     GESUNDHEIT
     Oben: zwölf Werte gegen dein eigenes Normal – jeder ein Strich, die Farbe ist sein Zustand. Darunter, was du jeden
     Tag einträgst, dann die Werte als Zeilen (der Punkt vor dem Satz ist derselbe Zustand), zuletzt alles Weitere.
     ===================================================================== */
  const STATUS = { gut: 'green', mittel: 'yellow', achtung: 'red', leer: 'gray', info: 'gray' };
  function zwoelf(W) { // zwölf Striche in vier Gruppen: Erholung · Schlaf · Aktivität · Stress
    const B = 320, H = 34, n = W.length, lw = 6, gr = 16, frei = B - 3 * gr, schritt = frei / n;
    const s = svg('svg', { class: 'tf-skala tf-zwoelf', viewBox: '0 0 ' + B + ' ' + H, width: '100%', height: H, preserveAspectRatio: 'none', role: 'img', 'aria-label': W.filter((w) => w.status === 'gut').length + ' von ' + W.filter((w) => !['leer', 'info'].includes(w.status)).length + ' Werten im grünen Bereich' });
    W.forEach((w, i) => {
      const x = Math.floor(i / 3) * gr + i * schritt + schritt / 2, an = !['leer', 'info'].includes(w.status), hh = an ? 22 : 12;
      const l = svg('line', { x1: x.toFixed(1), x2: x.toFixed(1), y1: H - 6 - hh, y2: H - 6, stroke: col(an ? STATUS[w.status] : 'axis'), 'stroke-width': lw, 'stroke-linecap': 'butt', 'vector-effect': 'non-scaling-stroke' }, s);
      svg('title', null, l).textContent = w.name + ': ' + w.wert + ' ' + w.u;
    });
    return s;
  }
  function gesundInstrument(R) {
    const W = R.liste, n = (st) => W.filter((w) => w.status === st).length, da = n('gut') + n('mittel') + n('achtung');
    const wort = !da ? 'Noch zu wenige Daten' : n('achtung') >= 2 ? 'Mehrere Werte weichen ab' : n('achtung') === 1 ? 'Ein Wert weicht deutlich ab' : n('mittel') >= 3 ? 'Ein gemischtes Bild' : n('mittel') ? 'Fast alles im grünen Bereich' : 'Alles im grünen Bereich';
    const auf = W.filter((w) => w.status === 'achtung').concat(W.filter((w) => w.status === 'mittel'))[0];
    const stand = R.alt <= 0 ? 'Stand heute' : R.alt === 1 ? 'Stand gestern' : 'Stand vor ' + R.alt + ' Tagen';
    const c = instrument({ id: 'karte-gesundheitsbild', kopf: 'Dein Gesundheitsbild', stand, zahl: da ? n('gut') : null, u: da ? 'von ' + da : null, wort, ampel: !da ? null : n('achtung') ? 'red' : n('mittel') ? 'yellow' : 'green',
      satz: da ? 'im grünen Bereich – gegen dein eigenes Normal' + (n('leer') ? ' · ' + n('leer') + (n('leer') === 1 ? ' Wert braucht' : ' Werte brauchen') + ' noch Daten' : '') : 'Trag deine Uhr ein paar Tage und Nächte – dann füllt sich dein Bild.',
      skala: zwoelf(W) });
    c.appendChild(el('span', { class: 'tf-zwoelf-l', 'aria-hidden': 'true' }, ...['Erholung', 'Schlaf', 'Aktivität', 'Stress'].map((t) => el('span', { text: t }))));
    if (auf) { const b = el('button', { type: 'button', class: 'tf-inst-f tf-inst-hin', id: 'bild-hinweis' }, dot(STATUS[auf.status]), el('span', null, el('b', { text: auf.name + ': ' }), auf.tipp), svgIco('i-chev')); b.addEventListener('click', () => T.geh(auf.ziel)); c.appendChild(b); }
    if (R.alt > 3) c.appendChild(el('p', { class: 'tf-inst-warn' }, svgIco('i-alert'), ' Die letzten Messwerte sind ' + R.alt + ' Tage alt. Trag deine Uhr und synchronisiere sie mit Garmin Connect.'));
    c.appendChild(el('details', { class: 'tf-notiz-mehr tf-inst-notiz' }, el('summary', { text: 'Orientierung statt Diagnose' }), el('p', { text: 'Die Farben vergleichen Messwerte mit deinem persönlichen Normal oder einem Ziel der App. Daten einer Uhr können unvollständig oder ungenau sein. Einzelne Werte sagen nicht aus, ob du gesund oder krank bist.' })));
    return c;
  }
  function checkinZeile() {
    const b0 = (rowsOf('befinden') || []).find((r) => r.date === localDate());
    return b0 ? reihe({ id: 'zeile-checkin', ziel: 'gesundheit/checkin', icon: 'i-smile', titel: 'Check-in', sub: b0.schmerz >= 3 ? 'Schmerz ' + b0.schmerz + '/10 notiert' : 'Heute erledigt', wert: b0.summe, u: '/25' })
      : reihe({ id: 'zeile-checkin', ziel: 'gesundheit/checkin', icon: 'i-smile', titel: 'Check-in', sub: 'Wie geht’s dir? 20 Sekunden – macht deinen Tune genauer', live: !coachAn() });
  }
  function notiertZeile() { // Trinken, Eiweiß, Koffein und Stack von heute
    const t = sicher(() => (window.tfAlltag ? { r: tfAlltag.tb(localDate()), z: tfAlltag.ziele() } : null));
    const r = t ? t.r : {}, w = +r.w || 0, p = +r.p || 0;
    return reihe({ id: 'zeile-notiert', ziel: 'gesundheit/protokoll', icon: 'i-glass', titel: 'Notizen', sub: t && w ? 'von ' + nf(t.z.w.ml / 1000, 1) + ' l' + (p ? ' · ' + p + ' g Eiweiß' : '') : 'Trinken, Eiweiß, Koffein und dein Stack', wert: w ? nf(w / 1000, 1) : null, u: 'l' });
  }
  // Zyklus – mit Tracking der Zyklustag, sonst das Angebot (nicht, wenn im Profil „männlich“ steht)
  function zyklusZeile() {
    const zy = sicher(() => (window.tfGesund && tfGesund.zyklusHeute ? tfGesund.zyklusHeute() : null));
    if (!zy && ((athlet() || {}).geschlecht === 'm' || coachAn())) return null;
    const l = zy && zy.lage;
    return reihe({ id: 'zeile-zyklus', ziel: 'gesundheit/zyklus', icon: 'i-ring', titel: 'Zyklus', wert: l ? l.tag : null, u: l ? 'Tag' : null,
      sub: l ? tfGesund.zyklusPhase[l.phase] + (l.bis != null && l.bis > 0 ? ' · Periode in etwa ' + (l.bis === 1 ? 'einem Tag' : l.bis + ' Tagen') : '') : zy ? 'Letzte Periode eintragen' : 'Für alle mit Periode – freiwillig' });
  }
  function laborZeile() {
    const L = ((A().state.rechner || {}).labor || {}).werte || [], last = L.length ? L[L.length - 1] : null;
    return reihe({ ziel: 'gesundheit/labor', icon: 'i-flask', titel: 'Laborwerte', sub: last ? L.length + (L.length === 1 ? ' Wert' : ' Werte') + ' · zuletzt ' + +last.d.slice(8, 10) + '.' + +last.d.slice(5, 7) + '.' : 'Deine Blutwerte über die Saison – zum Mitschreiben' });
  }
  const einflussZeile = () => { const k = sicher(() => (window.tfEinblick && tfEinblick.kurz ? tfEinblick.kurz() : null)); return reihe({ ziel: 'gesundheit/einfluss', icon: 'i-muster', titel: 'Was dich beeinflusst', sub: k ? [k.wert, k.sub].filter(Boolean).join(' · ') : 'Muster in deinen eigenen Daten' }); };
  const tagZeile = () => reihe({ ziel: 'heute/tag', icon: 'i-sun', titel: 'Dein Tag', sub: 'Zeitfenster für Koffein, Essen und Schlaf' });
  function renderGesundheit() {
    const box = $('#gesundheit-hub-box'); if (!box) return;
    const frag = [];
    if (ohne()) { // ohne Garmin: Check-in, Tune nach Gefühl, Notizen, Laborwerte – der Rest kommt mit der Uhr
      const G0 = (rowsOf('gefuehl') || []).find((r) => r.date === localDate());
      frag.push(...gruppe('Jeden Tag', 'gesund-taeglich', checkinZeile(),
        reihe({ ziel: 'gesundheit/checkin', icon: 'i-ring', titel: 'Tune nach Gefühl', sub: G0 ? G0.label + (G0.grund ? ' · ' + G0.grund.replace('Begrenzt durch ', '') : '') : 'Aus deinem Check-in – gegen dein eigenes Normal', ampel: G0 ? AMPEL[G0.ampel] : null, wert: G0 ? G0.score : null, u: '%' }),
        notiertZeile()));
      frag.push(...gruppe('Körper', 'gesund-mehr', einflussZeile(), laborZeile(), zyklusZeile(), tagZeile()));
      frag.push(sek('Erholung & Schlaf'), garminKarte(['HRV', 'Ruhepuls & Atmung', 'Schlaf mit Phasen', 'Fitness-Alter', 'Körper & Energie']));
      box.replaceChildren(el('div', { class: 'tf-hub' }, ...frag.filter(Boolean)));
      return;
    }
    const R = sicher(() => (window.tfGesund && tfGesund.werte ? tfGesund.werte() : null)), W = R ? R.liste : [], w = (id) => W.find((x) => x.id === id) || null;
    if (R) frag.push(gesundInstrument(R));
    frag.push(...gruppe('Jeden Tag', 'gesund-taeglich', checkinZeile(), notiertZeile()));
    // die Werte: Name, Zustand und Abstand zum Normal, der Wert
    const H = heute(), wz = (id, ziel, icon, titel, o) => { const x = w(id); o = o || {}; return reihe(Object.assign({ id: 'zeile-' + id, ziel, icon, titel, sub: x && x.status !== 'leer' ? x.trend : (x && x.trend) || 'noch zu wenig Daten', ampel: x && !['leer', 'info'].includes(x.status) ? STATUS[x.status] : null, wert: x && x.status !== 'leer' ? x.wert : null, u: x ? x.u : null }, o)); };
    const GW = (rowsOf('gewicht_stand') || [])[0];
    frag.push(...gruppe('Deine Werte', 'gesund-werte',
      reihe({ id: 'zeile-tune', ziel: 'heute/tagesform', icon: 'i-ring', titel: 'Tune', sub: H ? (H.label || '') + (H.grund ? ' · ' + H.grund : '') : 'Wie bereit dein Körper heute ist', ampel: H ? AMPEL[H.ampel] : null, wert: H && H.score != null ? H.score : null, u: '%' }),
      wz('schlaf', 'gesundheit/schlaf', 'i-moon', 'Schlaf'),
      wz('hrv', 'gesundheit/hrv', 'i-wave', 'HRV'),
      wz('puls', 'gesundheit/puls', 'i-heart', 'Ruhepuls & Atmung'),
      wz('stress', 'gesundheit/stress', 'i-brain', 'Stress & Body Battery'),
      wz('schritte', 'gesundheit/aktivitaet', 'i-steps', 'Schritte & Bewegung'),
      wz('fitness', 'gesundheit/fitness', 'i-hourglass', 'Fitness-Alter'),
      reihe({ id: 'zeile-koerper', ziel: 'gesundheit/koerper', icon: 'i-scale', titel: 'Körper & Energie', sub: GW ? (fokus() === 'alltag' || !GW.wkg_ref ? '' : 'W/kg ' + GW.wkg_ref + ' · ') + (GW.frisch ? '7-Tage-Mittel' : 'letzte Messung ' + GW.letzte_datum) : 'Gewicht und Ernährung', wert: GW && GW.mittel7 && GW.mittel7 !== '–' ? GW.mittel7 : null, u: 'kg' }),
      zyklusZeile()));
    frag.push(...gruppe('Zusammenhänge', 'gesund-mehr', einflussZeile(),
      reihe({ ziel: 'training/entwicklung', icon: 'i-pfeil', titel: 'Deine Entwicklung', sub: 'Ruhepuls, HRV und VO2max gegen vor 3 Monaten' }),
      laborZeile(), tagZeile()));
    box.replaceChildren(el('div', { class: 'tf-hub' }, ...frag.filter(Boolean)));
  }

  /* =====================================================================
     PROFIL
     Hinter dem Profilbild oben rechts: du, das Spiel, Wissen, Gemeinsam, die App, dein Konto.
     ===================================================================== */
  const WISSEN_NAME = { einsteiger: 'Einsteiger', fortgeschritten: 'Fortgeschritten', profi: 'Profi' };
  function schlafZeile(a) { // eigene Bett- und Schlafenszeit – oder automatisch
    const M = window.tfAlltagMotor, u = (m) => { const t = M.uhrzeit(m); return t.charAt(0) === '0' ? t.slice(1) : t; };
    if (!M || (a.bett_min == null && a.schlafen_min == null)) return 'Automatisch aus Aufstehzeit und Schlafbedarf';
    const b = a.bett_min != null ? +a.bett_min : +a.schlafen_min - 15, s = a.schlafen_min != null ? +a.schlafen_min : b + 15;
    return 'Ins Bett ' + u(b) + ' · Schlafen ' + u(s);
  }
  function renderProfilHub() {
    const box = $('#profil-hub-box'); if (!box) return;
    if (coachAn()) return window.tfCoach.profilHub(box); // Version 59: in der Coach-Ansicht das Konto des Coaches
    const a = athlet() || {}, k = A().konto(), mail = k.email || '';
    const SN = { schwimmen: 'Schwimmen', rad: 'Rad', laufen: 'Laufen', gym: 'Gym' };
    const SK = sicher(() => (window.tfSpiel && tfSpiel.kurz ? tfSpiel.kurz() : null));
    // Kopf: wer du bist – ein Tipp führt zu „Über dich“
    const bild = sicher(() => (window.tfSpiel && tfSpiel.avatar ? tfSpiel.avatar(56) : null)) || el('span', { class: 'tf-pf-avatar', text: (mail[0] || '?').toUpperCase() });
    const kopf = el('button', { type: 'button', class: 'tf-card tf-pf-kopf', id: 'karte-spieler' }, bild,
      el('span', { class: 'tf-pf-kopf-t' }, el('b', { text: SK ? SK.name : mail || 'Dein Konto' }),
        el('small', { text: [a.wissen ? WISSEN_NAME[a.wissen] : null, (T.sportarten() || []).map((x) => SN[x]).filter(Boolean).join(', ')].filter(Boolean).join(' · ') || mail })), svgIco('i-chev'));
    kopf.lastChild.classList.add('tf-chev');
    kopf.addEventListener('click', () => T.geh('profil/ich'));
    const stand = A().state.stand, frag = [kopf];
    frag.push(...gruppe('Du', 'profil-gruppe-du',
      reihe({ ziel: 'profil/ich', icon: 'i-user', titel: 'Über dich', sub: 'Fokus der App, Alter, Sportarten, Wissenslevel' }),
      reihe({ ziel: 'profil/athlet', icon: 'i-gauge', titel: 'Athletenprofil', sub: 'Gewicht, FTP, Pulszonen, Ziele', ampel: a.bestaetigt === false ? 'yellow' : null, wert: null }),
      reihe({ ziel: 'profil/abend', icon: 'i-moon', titel: 'Schlaf & Abend', sub: schlafZeile(a) })));
    // Spiel: Level, Quests, Trophäen – nur hier (nicht mehr auf Heute)
    if (SK) {
      const lv = reihe({ id: 'zeile-level', ziel: 'profil/road', icon: 'i-trophy', titel: SK.level + ' · ' + SK.stufe, sub: SK.fehlt, wert: SK.xp.replace(/ XP$/, ''), u: 'XP' });
      const bar = el('span', { class: 'tf-pf-xp', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(SK.anteil * 100), 'aria-label': 'Fortschritt zum nächsten Level' }, el('i'));
      bar.firstChild.style.width = Math.max(2, Math.round(SK.anteil * 1000) / 10) + '%';
      lv.querySelector('.tf-zeile-t').appendChild(bar);
      frag.push(...gruppe('Spiel', 'profil-gruppe-spiel', lv,
        reihe({ id: 'zeile-quests', ziel: 'profil/quests', icon: 'i-target', titel: 'Quests', sub: SK.quests + ' · ' + SK.woche + (SK.heuteXp ? ' · +' + nf(SK.heuteXp) + ' XP heute' : '') }),
        reihe({ id: 'zeile-trophaeen', ziel: 'profil/trophaeen', icon: 'i-medal', titel: 'Trophäen', sub: SK.trophaeen + (SK.letzte ? ' · zuletzt „' + SK.letzte + '“' : '') }),
        reihe({ id: 'zeile-avatar', ziel: 'profil/avatar', icon: 'i-camera', titel: 'Profilbild & Banner', sub: SK.bild })));
    }
    frag.push(...gruppe('Wissen', 'profil-gruppe-wissen',
      reihe({ id: 'zeile-wissen', ziel: 'wissen', icon: 'i-book', titel: 'Begriffe & Fragen', sub: 'HRV, Zone 2, FTP und Co. – einfach erklärt' }),
      reihe({ ziel: 'wissen/tutorial', icon: 'i-play', titel: 'Tutorial', sub: 'Jede Funktion erklärt – mit geführter Tour' }),
      reihe({ ziel: 'wissen/neu', icon: 'i-star', titel: 'Was ist neu', sub: 'Jede Version und was sie dir bringt' }),
      reihe({ ziel: 'wissen/methodik', icon: 'i-info', titel: 'So rechnet Dreiklang', sub: 'Jede Kennzahl mit Formel und Studie' }),
      reihe({ ziel: 'wissen/quellen', icon: 'i-doc', titel: 'Quellenregister', sub: 'Alles, worauf sich Dreiklang beruft' })));
    frag.push(...gruppe('Gemeinsam', 'profil-gruppe-gemeinsam',
      reihe({ ziel: 'profil/partner', icon: 'i-heart', titel: 'Partner', sub: window.tfPartner ? window.tfPartner.profilSub() : 'Zeigt euch, wie es euch geht – du bestimmst, was' }),
      reihe({ ziel: 'profil/coach', icon: 'i-team', titel: 'Coach', sub: window.tfCoach ? window.tfCoach.profilSub() : 'Einladen, Freigaben und Tipps von deinem Coach' }),
      reihe({ ziel: 'profil/teilen', icon: 'i-share', titel: 'Dreiklang teilen', sub: 'Für Freunde und Trainingspartner' })));
    frag.push(...gruppe('App', 'profil-gruppe-app',
      reihe({ ziel: 'profil/garmin', icon: 'i-sync', titel: 'Garmin & Daten', sub: ohne() ? 'Noch nicht verbunden' : stand ? 'Zuletzt geholt ' + A().relTime(stand.at) : 'Abruf und Aktualisierung' }),
      reihe({ ziel: 'profil/push', icon: 'i-bell', titel: 'Morgen-Push', sub: 'Dein Tune jeden Morgen als Mitteilung' }),
      reihe({ ziel: 'profil/darstellung', icon: 'i-sun', titel: 'Darstellung', sub: { auto: 'Wie dein Gerät', light: 'Hell', dark: 'Dunkel' }[A().theme()] || '' }),
      reihe({ ziel: 'profil/bedienung', icon: 'i-schrift', titel: 'Bedienungshilfen', sub: window.tfBedienung ? window.tfBedienung.name() : 'Schriftgröße und Textmenge' })));
    frag.push(...gruppe('Konto', 'profil-gruppe-konto',
      reihe({ ziel: 'profil/konto', icon: 'i-lock', titel: 'Konto & Datenschutz', sub: 'Passwort, Garmin-Schlüssel, Daten herunterladen' })));
    box.replaceChildren(el('div', { class: 'tf-hub tf-profil' }, ...frag.filter(Boolean)));
    if (window.tfSpiel && tfSpiel.zeigeFeierBald) sicher(() => tfSpiel.zeigeFeierBald());
  }

  /* ---------- Heute: Hinweis ohne Garmin ---------- */
  function heuteHinweise() {
    const box = $('#home-hinweise'); if (!box) return;
    let h = box.querySelector('#hinweis-garmin');
    if (!ohne()) { if (h) h.remove(); return; }
    if (h) return;
    const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, 'Garmin verbinden');
    b.addEventListener('click', () => A().showGarmin());
    h = el('article', { class: 'tf-card tf-hinweis', id: 'hinweis-garmin' },
      el('span', { class: 'tf-badge' }, svgIco('i-sync')),
      el('div', null, el('b', { text: 'Verbinde Garmin für deinen Tune' }), el('p', { text: 'Mit HRV, Ruhepuls, Schlaf und deinen Einheiten bekommst du jeden Morgen deinen Tune, Fitness, Form und Laufbudget.' }), el('div', { class: 'tf-form-actions' }, b)));
    box.prepend(h);
  }

  T.seite('training-hub', renderTraining);
  T.seite('gesundheit-hub', renderGesundheit);
  T.seite('profil-hub', renderProfilHub);
  T.zusatz('heute', heuteHinweise);
  window.tfHubs = { kachel, reihe, liste, gruppe, instrument, spark, fach };
})();
