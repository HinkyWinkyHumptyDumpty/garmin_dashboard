/* Dreiklang · Bereichs-Übersichten: Training, Gesundheit, Profil.
   Jede Kachel zeigt den wichtigsten Live-Wert ihres Themas und führt eine Ebene tiefer. */
(function () {
  'use strict';
  const T = window.tfApp, S = window.tfSeiten;
  if (!T || !S) return;
  const { $, el, svg, nf, iso, toDay, hmin, mmss, col, rowsOf, heute, info, localDate, DAY, AMPEL, svgIco, zeile, formText } = T.ui;
  const { dot } = S;
  const A = () => dash.app;
  const athlet = () => (rowsOf('athlet') || [])[0] || null;
  const ohne = () => T.ohne();
  const fach = (einfach, kurz) => { const w = (athlet() || {}).wissen; return w === 'profi' ? kurz : w === 'einsteiger' ? einfach : einfach + ' (' + kurz + ')'; };

  /* ---------- Bausteine ---------- */
  function spark(werte, farbe) { // kleine Verlaufslinie oben rechts in der Kachel
    const v = werte.filter((x) => x != null && isFinite(x));
    if (v.length < 4) return null;
    const W = 64, H = 26, lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
    const pts = werte.map((x, i) => (x == null || !isFinite(x) ? null : [(i / (werte.length - 1)) * (W - 4) + 2, H - 3 - ((x - lo) / sp) * (H - 6)])).filter(Boolean);
    const s = svg('svg', { class: 'tf-kachel-spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const d = 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
    svg('path', { d: d + 'L' + pts[pts.length - 1][0].toFixed(1) + ',' + H + 'L' + pts[0][0].toFixed(1) + ',' + H + 'Z', fill: col(farbe), opacity: 0.12 }, s);
    svg('path', { d, fill: 'none', stroke: col(farbe), 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, s);
    return s;
  }
  function kachel(o) { // { ziel, titel, icon, farbe, wert, u, txt, sub, ampel, erkl, cta, spark, gross }
    const wert = o.wert == null || o.wert === '' ? '–' : String(o.wert);
    const b = el('button', { type: 'button', class: 'tf-kachel' + (o.cta ? ' tf-cta' : '') + (o.gross ? ' tf-gross' : '') + (o.live ? ' tf-live' : ''), style: '--c:var(--tf-' + o.farbe + ')', id: o.id || null },
      el('span', { class: 'tf-kachel-kopf' }, el('span', { class: 'tf-kachel-ico' }, svgIco(o.icon)), el('b', { text: o.titel }), o.live ? el('i', { class: 'tf-live-punkt', 'aria-label': 'heute offen' }) : null),
      el('span', { class: 'tf-kachel-wert' + (o.txt ? ' tf-txt' : '') }, wert, o.u && wert !== '–' ? el('span', { class: 'tf-u', text: o.u }) : null),
      el('span', { class: 'tf-kachel-sub' }, o.ampel ? dot(o.ampel) : null, el('span', { text: o.sub || '' })),
      o.erkl ? el('span', { class: 'tf-kachel-erkl', text: o.erkl }) : null);
    if (o.spark) { const s = spark(o.spark, o.farbe); if (s) b.appendChild(s); }
    b.addEventListener('click', () => (o.klick ? o.klick() : T.geh(o.ziel)));
    return b;
  }
  const sek = (titel, sub) => el('h2', { class: 'tf-hub-sek' }, titel, sub ? el('small', { text: sub }) : null);
  const raster = (...k) => { const L = k.filter(Boolean); if (L.length % 2 === 1) L[0].classList.add('tf-gross'); return el('div', { class: 'tf-kacheln' }, ...L); }; // ungerade Zahl: erste Kachel breit
  function summe(items) { // drei Kennzahlen nebeneinander
    return el('div', { class: 'tf-hub-sum' }, ...items.map((i) => {
      const b = el('button', { type: 'button' }, el('small', { text: i.label }), el('span', { class: 'num' }, i.wert == null ? '–' : String(i.wert), i.u && i.wert != null ? el('span', { class: 'tf-u', text: i.u }) : null), el('em', { text: i.sub || '' }));
      if (i.ziel) b.addEventListener('click', () => T.geh(i.ziel)); else b.disabled = true;
      return b;
    }));
  }
  const ohneSub = 'braucht Garmin-Daten';
  function garminKarte(liste) { // ohne Garmin: statt vieler leerer Kacheln eine Karte, was mit Garmin dazukommt
    const b = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-sync'), ' Garmin verbinden');
    b.addEventListener('click', () => A().showGarmin());
    return el('article', { class: 'tf-card tf-hub-garmin' },
      el('div', { class: 'tf-card-head' }, el('span', { class: 'tf-badge', style: '--c:var(--tf-blue)' }, svgIco('i-sync')), el('div', null, el('h2', { text: 'Mit Garmin kommt mehr dazu' }), el('div', { class: 'tf-sub', text: 'Dreiklang wertet deine Uhr jeden Morgen automatisch aus' }))),
      el('ul', { class: 'tf-hub-garmin-l' }, ...liste.map((t) => el('li', { text: t }))), b);
  }
  const letzte = (rows, n) => (rows || []).slice(-n);
  const fokus = () => (window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() : 'performance'); // Alltag & Energie · Fitness & Gym · Performance
  const sicher = (fn) => { try { return fn(); } catch (e) { console.error(e); return null; } }; // ein Fehler in einem Zusatz lässt die Übersicht nicht leer
  function alltag14() { const h = localDate(), von = iso(toDay(h) - 13 * DAY); return (A().raw('garmin_tage') || []).filter((r) => r && r.date >= von && r.date <= h).sort((x, y) => (x.date < y.date ? -1 : 1)); }
  function tage7() { const H = heute(); const bis = H ? H.date : localDate(); return { von: iso(toDay(bis) - 6 * DAY), bis }; }
  function einheiten7(sport) { const { von, bis } = tage7(); return (rowsOf('belastung') || []).filter((b) => (!sport || b.sport === sport) && b.date >= von && b.date <= bis); }

  /* =====================================================================
     TRAINING
     ===================================================================== */
  /* Version 12: oben „Mein Plan“, darunter ein Untermenü Gym | Pilates & Yoga | Ausdauer (gemerkt auf dem Gerät) */
  const SEGS = [['gym', 'Gym', 'i-dumbbell'], ['flow', 'Pilates & Yoga', 'i-lotus'], ['ausdauer', 'Ausdauer', 'i-run'], ['regen', 'Regeneration', 'i-feder']]; // Version 23: Regeneration
  function segWahl() {
    let v = null; try { v = localStorage.getItem('tf:training-seg'); } catch (e) { /* egal */ }
    if (SEGS.some((x) => x[0] === v)) return v;
    const Sp = T.sportarten();
    return fokus() === 'performance' && Sp.some((x) => ['laufen', 'rad', 'schwimmen'].includes(x)) ? 'ausdauer' : 'gym';
  }
  function meinPlan() {
    const I = window.tfPlan && tfPlan.info ? sicher(() => tfPlan.info()) : null;
    const c = el('article', { class: 'tf-card tf-held tf-meinplan tf-buehne tf-b-plan', id: 'karte-meinplan' }, el('span', { class: 'tf-augenbraue', text: 'Mein Plan' }));
    const knoepfe = el('div', { class: 'tf-held-k' });
    const auf = el('button', { type: 'button', class: 'tf-btn tf-held-los' }, I ? 'Plan öffnen' : 'Plan erstellen');
    auf.addEventListener('click', () => T.geh('training/plan'));
    knoepfe.appendChild(auf);
    if (!I) {
      c.append(el('h2', { class: 'tf-held-t', text: 'Noch kein Plan' }), el('p', { class: 'tf-held-f', text: 'Ziel, Zeit und Sportarten wählen – du bekommst jede Woche fertig geplant, passend zu deinem Tune. In 2 Minuten erledigt.' }), knoepfe);
      return c;
    }
    const kal = el('button', { type: 'button', class: 'tf-btn tf-held-det' }, svgIco('i-cal'), ' In Kalender');
    kal.addEventListener('click', () => window.tfPlan && tfPlan.kalender && tfPlan.kalender());
    knoepfe.appendChild(kal);
    const [t1, ...t2] = String(I.titel || 'Dein Plan').split(' · '); // „Ironman Frankfurt · Langdistanz“ → Titel und Zusatz
    c.append(el('h2', { class: 'tf-held-t', text: t1.replace(/[.!]$/, '') }),
      el('p', { class: 'tf-held-u', text: (t2.length ? t2.join(' · ') + ' · ' : '') + (I.woche ? 'Woche ' + I.woche + ' von ' + I.N + ' · ' + I.phase : I.bald ? 'Startet am ' + I.start.slice(8, 10) + '.' + I.start.slice(5, 7) + '.' : 'Abgeschlossen') }), el('hr'));
    if (I.woche) {
      const punkte = el('span', { class: 'tf-held-punkte', 'aria-hidden': 'true' }); for (let k = 0; k < I.geplant; k++) punkte.appendChild(el('i', { class: k < I.erledigt ? 'an' : '' }));
      c.append(el('div', { class: 'tf-held-z' },
        el('div', null, el('b', { class: 'num' }, String(I.erledigt), el('span', { class: 'tf-u', text: 'von ' + I.geplant })), el('small', null, 'Diese Woche erledigt ', punkte)),
        el('div', null, el('b', { class: 'num tf-held-heute', text: I.heute.length ? I.heute.map((x) => x.titel).join(' + ') : 'Ruhetag' }), el('small', { text: I.heute.length ? 'Heute · ' + I.heute.reduce((x, y) => x + y.min, 0) + ' min' : 'Heute' }))));
    }
    c.appendChild(knoepfe);
    return c;
  }
  function segKnopf(seg) {
    const g = el('div', { class: 'tf-seg tf-train-seg', role: 'tablist', 'aria-label': 'Training' });
    SEGS.forEach(([id, name, icon]) => {
      const b = el('button', { type: 'button', role: 'tab', 'aria-selected': String(seg === id), 'aria-pressed': String(seg === id), 'data-seg': id }, svgIco(icon), el('span', { text: name }));
      b.addEventListener('click', () => { try { localStorage.setItem('tf:training-seg', id); } catch (e) { /* egal */ } renderTraining(); });
      g.appendChild(b);
    });
    return g;
  }
  function gymTeil() { // Version 27: Programme für den Wettkampf, eigenes Workout erstellen, Muskeln antippen
    const G = window.tfGym && tfGym.kurz ? tfGym.kurz() : null, out = [sek('Gym', 'Programme für deinen Wettkampf, eigene Workouts oder Muskeln antippen')];
    const pk = window.tfGym && tfGym.programmeKarte ? sicher(() => tfGym.programmeKarte(true)) : null;
    if (pk) out.push(pk);
    out.push(raster(
      kachel(Object.assign({ ziel: 'training/gym', titel: 'Workout', icon: 'i-dumbbell', farbe: 'purple', erkl: 'Programm wählen, Muskeln antippen oder dein eigenes Workout – du bekommst Übungen, Sätze, Gewichte und den Nutzen fürs Rennen.' }, G || { wert: 'Muskeln antippen', cta: true, sub: 'Studio, zuhause mit oder ohne Hanteln' })),
      kachel({ ziel: 'training/gym/eigen', titel: 'Eigenes Workout', icon: 'i-edit', farbe: 'purple', wert: 'Erstellen', txt: true, sub: 'Übung für Übung zusammenstellen' }),
      kachel({ ziel: 'training/gym/uebungen', titel: 'Alle Übungen', icon: 'i-list', farbe: 'purple', wert: 'Mit Anleitung', txt: true, sub: 'Nach Muskel und Nutzen im Rennen' }),
      kachel({ ziel: 'wissen/maximalkraft', titel: 'Kraft verstehen', icon: 'i-book', farbe: 'gold', wert: 'Wissen', txt: true, sub: 'Maximalkraft, RIR, Muskelaufbau' })));
    return out;
  }
  function flowTeil() {
    const F = window.tfFlow && tfFlow.kurz ? tfFlow.kurz() : null, out = [sek('Pilates & Yoga', 'Rumpf, Rücken, Beweglichkeit, Entspannung')];
    out.push(raster(
      kachel(Object.assign({ ziel: 'training/flow', titel: 'Einheit', icon: 'i-lotus', farbe: 'teal', erkl: 'Geführt mit Timer, Seitenwechsel und Atemkreis.' }, F || { wert: 'Einheit wählen', cta: true, sub: 'Rumpf, Rücken, Hüfte, Entspannung' })),
      kachel({ ziel: 'training/flow/uebungen', titel: 'Alle Übungen', icon: 'i-list', farbe: 'teal', wert: 'Mit Anleitung', txt: true, sub: 'Pilates, Yoga und Kurz-Routinen' }),
      kachel({ ziel: 'wissen/pilates', titel: 'Warum es wirkt', icon: 'i-book', farbe: 'gold', wert: 'Wissen', txt: true, sub: 'Pilates, Yoga und Atmung' })));
    return out;
  }
  function regenTeil() { // Version 23
    const R = window.tfRegeneration && tfRegeneration.kurz ? sicher(() => tfRegeneration.kurz()) : null, out = [sek('Regeneration', 'Wo es zwickt und was hilft')];
    out.push(raster(
      kachel(Object.assign({ ziel: 'training/regeneration', titel: 'Dein Körper', icon: 'i-feder', farbe: 'teal', erkl: 'Stelle antippen, Zustand wählen – Rollen, Dehnen, Übungen, Wärme oder Kälte mit Anleitung und Routine. Abends einmal notieren – auch „alles gut“ zählt.' }, R ? Object.assign({}, R, R.offen ? { cta: true, live: true } : {}) : { wert: 'Stelle antippen', cta: true, sub: 'Muskelkater, verspannt, müde, gereizt' })),
      kachel({ ziel: 'training/regeneration/routine', titel: 'Routine', icon: 'i-timer', farbe: 'teal', wert: 'Mit Timer', txt: true, sub: 'Rollen, Dehnen, Übungen für deine Stellen' }),
      kachel({ ziel: 'wissen/muskelkater', titel: 'Was wirkt', icon: 'i-book', farbe: 'gold', wert: 'Wissen', txt: true, sub: 'Muskelkater, Massage, kaltes Wasser' })));
    return out;
  }
  /* ---------- Version 21: Wochenvolumen je Sportart (Mo–So), Balken und gestapelte Wochen ---------- */
  function wochenVolumen(sport, n) { // → [{ von, min, km, n }] für n Wochen bis heute (letzte = laufende Woche)
    const B = rowsOf('belastung') || [], h = localDate(), wd = (new Date(h + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const start = toDay(h) - (wd + 7 * (n - 1)) * DAY, W = Array.from({ length: n }, (_, i) => ({ von: iso(start + i * 7 * DAY), min: 0, km: 0, n: 0 }));
    B.forEach((b) => { if ((sport && b.sport !== sport) || !b.date || b.date > h) return; const i = Math.floor((toDay(b.date) - start) / (7 * DAY)); if (i >= 0 && W[i]) { W[i].min += +b.min || 0; W[i].km += +b.km || 0; W[i].n++; } });
    return W;
  }
  function wochenBalken(W, farbe, gross) { // Balken je Woche, laufende Woche satt, Mittellinie als Haarlinie
    const n = W.length, Wd = gross ? 320 : 160, Hh = gross ? 88 : 40, pt = gross ? 14 : 4, pb = gross ? 14 : 0, max = Math.max(30, ...W.map((w) => w.min)), bw = Wd / n;
    const sv = svg('svg', { class: 'tf-sport-balken' + (gross ? ' gross' : ''), viewBox: '0 0 ' + Wd + ' ' + Hh, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const y = (v) => pt + (Hh - pt - pb) * (1 - v / max);
    const mittel = W.slice(0, -1).reduce((x, w) => x + w.min, 0) / Math.max(1, n - 1);
    W.forEach((w, i) => { const hh = Math.max(w.min > 0 ? 2 : 0, Hh - pb - y(w.min)); svg('rect', { x: (i * bw + bw * 0.18).toFixed(1), y: (Hh - pb - hh).toFixed(1), width: (bw * 0.64).toFixed(1), height: hh.toFixed(1), rx: gross ? 3 : 1.5, fill: col(farbe), opacity: i === n - 1 ? 1 : 0.42, 'vector-effect': 'non-scaling-stroke' }, sv); });
    if (mittel > 0) svg('line', { x1: 0, x2: Wd, y1: y(mittel).toFixed(1), y2: y(mittel).toFixed(1), stroke: col('fg3'), 'stroke-width': 1, 'stroke-dasharray': '3 4', 'vector-effect': 'non-scaling-stroke' }, sv);
    svg('line', { x1: 0, x2: Wd, y1: Hh - pb, y2: Hh - pb, stroke: col('fg3'), 'stroke-width': 1, opacity: .5, 'vector-effect': 'non-scaling-stroke' }, sv);
    return { sv, mittel, max };
  }
  function sportKachel(o) { // große Kachel: Zahl links, 12 Wochen rechts · kleine Kachel: Zahl, darunter 8 Wochen
    const wert = o.wert == null || o.wert === '' ? '–' : String(o.wert), W = o.wochen, { sv, mittel } = wochenBalken(W, o.farbe, o.gross);
    const dieseW = W[W.length - 1], text = o.gross ? 'Ø ' + hmin(Math.round(mittel) * 60) + ' h je Woche · diese Woche ' + hmin(dieseW.min * 60) + ' h' : 'Ø ' + hmin(Math.round(mittel) * 60) + ' h · jetzt ' + hmin(dieseW.min * 60) + ' h';
    const b = el('button', { type: 'button', class: 'tf-kachel tf-sport' + (o.gross ? ' tf-gross tf-sport-gross' : ''), style: '--c:var(--tf-' + o.farbe + ')', 'aria-label': o.titel + ': ' + wert + ' ' + (o.u || '') + ' in 7 Tagen, ' + text },
      el('span', { class: 'tf-kachel-kopf' }, el('span', { class: 'tf-kachel-ico' }, svgIco(o.icon)), el('b', { text: o.titel }), o.gross ? el('small', { class: 'tf-sport-meist', text: 'Am häufigsten' }) : null),
      el('span', { class: 'tf-sport-zahl' }, el('span', { class: 'tf-kachel-wert' }, wert, o.u && wert !== '–' ? el('span', { class: 'tf-u', text: o.u }) : null), el('span', { class: 'tf-kachel-sub' }, o.ampel ? dot(o.ampel) : null, el('span', { text: o.sub || '' }))),
      el('span', { class: 'tf-sport-chart' }, sv, el('small', { class: 'tf-sport-leg', text: (o.gross ? '12 Wochen · ' : '8 Wo · ') + text })));
    b.addEventListener('click', () => T.geh(o.ziel));
    return b;
  }
  function volumenKarte(SPORT) { // gestapelte Wochen: Stunden je Sportart, 12 Wochen
    const WV = SPORT.map(([id, name, , farbe, k]) => ({ id, name, farbe, W: wochenVolumen(k, 12) }));
    const n = 12, tot = Array.from({ length: n }, (_, i) => WV.reduce((x, s) => x + s.W[i].min, 0));
    if (!tot.some((v) => v > 0)) return null;
    const Wd = 340, Hh = 150, pl = 30, pr = 6, pt = 10, pb = 18, max = Math.max(60, ...tot), bw = (Wd - pl - pr) / n;
    const sv = svg('svg', { class: 'tf-svg tf-vol-svg', viewBox: '0 0 ' + Wd + ' ' + Hh, width: '100%', height: Hh, role: 'img', 'aria-label': 'Trainingsstunden je Woche nach Sportart, 12 Wochen' });
    const y = (v) => pt + (Hh - pt - pb) * (1 - v / max);
    [0.5, 1].forEach((f) => { const yy = y(max * f); svg('line', { x1: pl, x2: Wd - pr, y1: yy, y2: yy, class: 'tf-form-netz' }, sv); const t = svg('text', { x: pl - 6, y: yy + 3.5, 'text-anchor': 'end', class: 'tf-tick' }, sv); t.textContent = Math.round((max * f) / 60) + ' h'; });
    for (let i = 0; i < n; i++) {
      let y0 = Hh - pb;
      WV.forEach((s) => { const v = s.W[i].min; if (v <= 0) return; const hh = (Hh - pt - pb) * (v / max); svg('rect', { x: (pl + i * bw + bw * 0.16).toFixed(1), y: (y0 - hh).toFixed(1), width: (bw * 0.68).toFixed(1), height: hh.toFixed(1), fill: col(s.farbe), opacity: i === n - 1 ? 1 : 0.6 }, sv); y0 -= hh; });
      if (i === 0 || i === n - 1 || i === 6) { const t = svg('text', { x: pl + i * bw + bw / 2, y: Hh - 4, 'text-anchor': 'middle', class: 'tf-tick' }, sv); const w = WV[0].W[i]; t.textContent = i === n - 1 ? 'diese' : w.von.slice(8, 10) + '.' + w.von.slice(5, 7) + '.'; }
    }
    const mittel = tot.slice(0, -1).reduce((x, v) => x + v, 0) / (n - 1);
    const c = S.karte({ id: 'karte-volumen', farbe: 'blue', icon: 'i-bars', titel: 'Dein Wochenvolumen', sub: '12 Wochen · Ø ' + hmin(Math.round(mittel) * 60) + ' h je Woche · diese Woche ' + hmin(tot[n - 1] * 60) + ' h', span2: true });
    c.appendChild(el('div', { class: 'tf-chart' }, sv));
    c.appendChild(el('div', { class: 'tf-legend' }, ...WV.map((s) => el('span', null, el('i', { style: 'background:var(--tf-' + s.farbe + ')' }), s.name + ' ' + hmin(Math.round(s.W.reduce((x, w) => x + w.min, 0) / n) * 60) + ' h/Wo'))));
    c.addEventListener('click', () => T.geh('training/umfang'));
    c.classList.add('tf-vol-karte');
    return c;
  }
  function renderTraining() {
    const box = $('#training-hub-box'); if (!box) return;
    const fk = fokus(), seg = segWahl();
    if (fk === 'alltag') T.kopf({ titel: 'Bewegung', sub: 'Plan, Gym, Pilates & Yoga und Ausdauer' });
    const frag = [meinPlan(), segKnopf(seg)];
    if (seg === 'gym') frag.push(...gymTeil());
    else if (seg === 'flow') frag.push(...flowTeil());
    else if (seg === 'regen') frag.push(...regenTeil());
    else if (fk === 'alltag') frag.push(...bewegungTeil());
    else frag.push(...ausdauerTeil());
    box.replaceChildren(el('div', { class: 'tf-hub tf-train' }, ...frag));
  }
  function ausdauerTeil() {
    const H = heute(), a = athlet() || {}, PD = rowsOf('pmc_disziplin') || [], pd = PD[PD.length - 1] || {}, Sp = T.sportarten();
    const E7 = einheiten7(), min7 = E7.reduce((x, b) => x + (+b.min || 0), 0);
    const frag = [], fk = fokus();
    if (!ohne()) frag.push(summe([
      { label: 'Letzte 7 Tage', wert: ohne() ? null : hmin(min7 * 60), u: 'h', sub: ohne() ? ohneSub : E7.length + (E7.length === 1 ? ' Einheit' : ' Einheiten'), ziel: 'training/umfang' },
      { label: fach('Fitness', 'CTL'), wert: H ? H.ctl : null, sub: H ? 'Spitze ' + H.ctl_peak : ohne() ? ohneSub : '', ziel: 'training/form' },
      { label: fach('Form', 'TSB'), wert: H ? H.tsb_txt : null, sub: H ? formText(H.tsb).replace(/ –.*/, '') : '', ziel: 'training/form' },
    ]));
    if (!ohne()) { const tb = window.tfBuch && tfBuch.hubKarte ? sicher(() => tfBuch.hubKarte()) : null; if (tb) frag.push(tb); } // Version 26: Trainingsbuch
    const L = window.tfLeistung && tfLeistung.kurz ? sicher(() => tfLeistung.kurz()) || {} : {};
    // Sportarten – Version 21: nach Umfang sortiert, die meistgemachte groß mit 12 Wochen als Balken, die anderen mit 8 Wochen
    const SPORT = [['schwimmen', 'Schwimmen', 'i-swim', 'blue', 'swim'], ['rad', 'Rad', 'i-bike', 'orange', 'bike'], ['laufen', 'Laufen', 'i-run', 'mint', 'run']].filter(([id]) => Sp.includes(id));
    if (SPORT.length && !ohne()) {
      const LW = (rowsOf('laufwaechter') || [])[0];
      const WV = Object.fromEntries(SPORT.map(([id, , , , k]) => [id, wochenVolumen(k, 12)]));
      const summe12 = (id) => WV[id].reduce((x, w) => x + w.min, 0);
      const sortiert = SPORT.slice().sort((x, y) => summe12(y[0]) - summe12(x[0]));
      frag.push(sek('Deine Sportarten'));
      const karten = sortiert.map(([id, name, icon, farbe, k], i) => {
        const R = einheiten7(k), km = R.reduce((x, b) => x + (+b.km || 0), 0), m = R.reduce((x, b) => x + (+b.min || 0), 0);
        const gross = i === 0 && sortiert.length > 1;
        const o = { ziel: 'training/' + id, titel: name, icon, farbe, wochen: gross ? WV[id] : WV[id].slice(-8), gross, h7: m, km7: km, n7: R.length };
        if (id === 'rad') Object.assign(o, { wert: hmin(m * 60), u: 'h', sub: '7 Tage · FTP ' + (a.ftp_ref_w || '–') + ' W' });
        else if (id === 'schwimmen') Object.assign(o, { wert: nf(km, 1), u: 'km', sub: '7 Tage · CSS ' + (a.css_s_100m ? mmss(a.css_s_100m) + '/100 m' : '–') });
        else Object.assign(o, { wert: nf(km, 1), u: 'km', sub: LW ? LW.titel : '7 Tage · ' + R.length + (R.length === 1 ? ' Lauf' : ' Läufe'), ampel: LW ? AMPEL[LW.ampel] : null });
        return sportKachel(o);
      });
      frag.push(el('div', { class: 'tf-kacheln tf-sport-kacheln' }, ...karten));
      const vol = sicher(() => volumenKarte(SPORT)); if (vol) frag.push(vol);
    }
    // Auswertung
    frag.push(sek('Auswertung'));
    if (ohne()) frag.push(garminKarte(['Fitness & Form', 'Belastungssprünge', 'Umfang & Intensität', 'Einheiten-Check', 'Fueling', 'Laufen, Rad, Schwimmen']));
    else {
    const ac = pd.acwr, acZ = ac == null ? ['gray', 'zu wenig Daten'] : ac > 1.5 ? ['red', 'Belastungssprung'] : ac > 1.3 ? ['yellow', 'erhöht'] : ac >= 0.8 ? ['green', 'günstiger Bereich'] : ['gray', 'Entlastung'];
    const W = rowsOf('wochen') || [], w0 = W[W.length - 1], I = (rowsOf('intensitaet') || []).find((r) => r.id === 'saison');
    const C = rowsOf('einheiten_check') || [], c0 = C[0], FU = (rowsOf('fueling') || []).filter((f) => f.g_h != null), f0 = FU[0];
    frag.push(raster(
      kachel({ ziel: 'training/form', titel: 'Fitness & Form', icon: 'i-flame', farbe: 'indigo', wert: H ? H.ctl : null, sub: H ? fach('Form', 'TSB') + ' ' + H.tsb_txt + ' · ' + formText(H.tsb).replace(/ –.*/, '') : ohne() ? ohneSub : '', spark: letzte(rowsOf('pmc'), 56).map((r) => r.ctl), erkl: 'Fitness = Trainingslast der letzten 6 Wochen, Form = Fitness minus Ermüdung.' }),
      kachel({ ziel: 'training/last', titel: 'Belastungs\u00adsprünge', icon: 'i-wave', farbe: 'orange', wert: ac == null ? null : nf(ac, 2), sub: ohne() ? ohneSub : fach('Akut zu chronisch', 'ACWR') + ' · ' + acZ[1], ampel: ohne() ? null : acZ[0], erkl: 'Steigt die Last zu schnell, steigt das Verletzungsrisiko.' }),
      kachel({ ziel: 'training/umfang', titel: 'Umfang & Intensität', icon: 'i-bars', farbe: 'teal', wert: w0 ? nf(w0.gesamt_h, 1) : null, u: 'h', sub: ohne() ? ohneSub : (I ? I.z1_pct + ' % locker · 12 Monate' : 'diese Woche'), spark: letzte(W, 12).map((r) => r.gesamt_h), erkl: 'Wie viel du trainierst – und wie viel davon locker ist.' }),
      kachel({ ziel: 'training/einheiten', titel: 'Einheiten-Check', icon: 'i-target', farbe: 'mint', wert: c0 ? c0.typ_txt : null, txt: true, sub: c0 ? c0.datum + ' · ' + c0.sportart : ohne() ? ohneSub : 'noch keine Einheit', ampel: c0 ? { gut: 'green', achtung: 'orange', kritisch: 'red', neutral: 'gray' }[c0.ton] || 'gray' : null, erkl: 'Hat die Einheit den Reiz getroffen, den sie setzen sollte?' }),
      fk === 'performance' ? kachel({ ziel: 'training/fueling', titel: 'Fueling', icon: 'i-drop', farbe: 'orange', wert: f0 ? f0.g_h : null, u: 'g/h', sub: f0 ? f0.datum + ' · ' + f0.sportart + ' · Ziel ' + f0.ziel : ohne() ? ohneSub : 'Kohlenhydrate in langen Einheiten', erkl: 'Kohlenhydrate pro Stunde – der Treibstoff für lange Einheiten.' }) : null,
      entwicklungKachel(), berichtKachel()));
    }
    // Version 20: Ziele, Rennrechner und Renntag wohnen jetzt im Bereich „Rennen“ – hier nur der Weg dorthin
    const sz = (rowsOf('saison') || [])[0];
    frag.push(sek('Rennen, Wissen & Material')); // Version 44: ein Abschnitt statt zwei
    frag.push(raster(kachel(Object.assign({ ziel: 'rennen', titel: 'Rennen', icon: 'i-flag', farbe: 'pink', erkl: 'Ziel, Strecke, Prognose und Pacing – der ganze Bereich.' },
      sz && sz.ziel_tage != null ? { wert: sz.ziel_tage === 0 ? 'Heute' : nf(sz.ziel_tage), u: sz.ziel_tage === 0 ? '' : 'Tage', sub: sz.ziel_name + (sz.phase_txt ? ' · ' + sz.phase_txt : '') } : { wert: 'Ziel wählen', cta: true, sub: 'Weltkarte mit 130 Strecken' })),
      kachel({ ziel: 'training/bibliothek', titel: 'Trainingsbibliothek', icon: 'i-book', farbe: 'gold', wert: 'Jede Einheit', txt: true, sub: 'Form, Wozu und So geht’s', erkl: 'Alle Einheiten des Plans erklärt – mit Zielbereichen aus deinem Profil.' }),
      fk === 'performance' ? kachel({ ziel: 'training/werkzeuge', titel: 'Werkzeuge', icon: 'i-tool', farbe: 'gray', wert: 'W/kg · CdA · TSS', cta: true, sub: 'Rechner für Rad und Rennen', erkl: 'Kleine Rechner für Leistung, Aerodynamik und Belastung.' }) : null,
      kachel(Object.assign({ ziel: 'training/material', titel: 'Material', icon: 'i-chain', farbe: 'teal', wert: 'Rad & Schuhe', cta: true, sub: 'Kette wachsen, Laufschuh-Kilometer', erkl: 'Zählt die Kilometer aus Garmin automatisch mit.' }, L.material || {})),
      fk === 'performance' ? kachel(Object.assign({ ziel: 'rennen/schweiss', titel: 'Schweißrate', icon: 'i-drop', farbe: 'blue', wert: 'Test machen', cta: true, sub: 'Wiegen vor und nach dem Training', erkl: 'Wie viel du pro Stunde verlierst – für Trinken und Verpflegung.' }, L.schweiss || {})) : null));
    return frag;
  }
  // Alltag & Energie: im Untermenü „Ausdauer“ Schritte, Gehen und die gewählten Sportarten statt Trainingsauswertung
  function bewegungTeil() {
    const out = [sek('Ausdauer im Alltag', 'Schritte, Gehen und deine Sportarten')], Sp = T.sportarten();
    sicher(() => {
      const T14 = alltag14(), z = window.tfGesund && tfGesund.schrittZiel ? tfGesund.schrittZiel() : (athlet() || {}).schritte_ziel || 8000, h = localDate();
      const sHeute = (T14.find((r) => r.date === h) || {}).steps;
      const SPORT = [['laufen', 'Laufen', 'i-run', 'mint'], ['rad', 'Rad', 'i-bike', 'orange'], ['schwimmen', 'Schwimmen', 'i-swim', 'blue']].filter(([id]) => Sp.includes(id));
      out.push(raster(
        kachel({ ziel: 'gesundheit/aktivitaet', titel: 'Schritte & Bewegung', icon: 'i-steps', farbe: 'green', wert: sHeute > 0 ? nf(+sHeute) : null, u: sHeute > 0 ? 'heute' : '', sub: ohne() ? 'mit Garmin automatisch' : 'Ziel ' + nf(z), spark: T14.map((r) => (+r.steps > 0 ? +r.steps : null)), erkl: 'Schon 7.000–8.000 Schritte am Tag senken das Risiko für Herz-Kreislauf-Erkrankungen deutlich.' }),
        ...SPORT.map(([id, name, icon, farbe]) => kachel({ ziel: 'training/' + id, titel: name, icon, farbe, wert: ohne() ? null : 'Deine Einheiten', txt: true, sub: ohne() ? ohneSub : 'Verlauf und Tipps' })),
        kachel({ ziel: 'wissen/zone2', titel: 'Ausdauer verstehen', icon: 'i-book', farbe: 'gold', wert: 'Wissen', txt: true, sub: 'Locker, Zone 2 und 80/20' })));
    });
    return out;
  }

  /* =====================================================================
     GESUNDHEIT
     ===================================================================== */
  const checkinKachel = (b0) => kachel(b0 ? { ziel: 'gesundheit/checkin', titel: 'Check-in', icon: 'i-smile', farbe: 'green', wert: b0.summe, u: '/25', sub: b0.schmerz >= 3 ? 'Schmerz ' + b0.schmerz + '/10 notiert' : 'heute erledigt', spark: letzte(rowsOf('befinden'), 14).map((r) => r.summe), erkl: 'Fünf Fragen zu Schlaf, Energie, Muskeln, Stress und Stimmung.' }
        : { ziel: 'gesundheit/checkin', titel: 'Check-in', icon: 'i-smile', farbe: 'green', wert: 'Wie geht’s dir?', cta: true, sub: '20 Sekunden – fließt in deinen Tune ein', erkl: 'Fünf Fragen zu Schlaf, Energie, Muskeln, Stress und Stimmung.' });
  // Version 9: Was dich beeinflusst – Muster aus den eigenen Daten
  const einflussKachel = () => { const k = sicher(() => (window.tfEinblick && tfEinblick.kurz ? tfEinblick.kurz() : null)); return kachel(Object.assign({ ziel: 'gesundheit/einfluss', titel: 'Was dich beeinflusst', icon: 'i-muster', farbe: 'gold', erkl: 'Welche Gewohnheiten mit besserem oder schlechterem Schlaf und Befinden am nächsten Morgen zusammenhängen.' }, k || { wert: 'Muster finden', cta: true, sub: 'aus deinen eigenen Daten' })); };
  const berichtKachel = () => { // Version 29: der Bericht hat einen festen Platz – nicht nur sonntags und am Monatsanfang auf Heute
    const B = sicher(() => (window.tfAlltag && tfAlltag.berichtWoche ? tfAlltag.berichtWoche() : null)); // dieselbe Woche wie die Seite (Montagvormittag noch die letzte)
    const er = B && B.erholung, sub = B ? [er && er.tune != null ? 'Tune Ø ' + Math.round(er.tune) : null, B.plan ? 'Plan ' + B.plan[1] + '/' + B.plan[0] : null].filter(Boolean).join(' · ') : '';
    return kachel({ id: 'kachel-bericht', ziel: 'heute/woche', titel: 'Bericht', icon: 'i-cal', farbe: 'indigo', wert: B ? B.Z.kurz : 'Woche', txt: true, sub: sub || 'Woche oder Monat', erkl: 'Woche oder Monat zusammengefasst – auch als PDF.', klick: () => (window.tfAlltag && tfAlltag.berichtZeigen ? tfAlltag.berichtZeigen('woche') : T.geh('heute/woche')) });
  };
  // Version 53: „Deine Entwicklung“ – zwei Blicke auf dieselbe Seite. Training: wie sparsam dein Herz beim Sport arbeitet
  // (Herzschläge pro Kilometer, sonst Watt bei gleichem Puls oder Zeit pro 100 m). Gesundheit: wie viele Merkmale besser sind als vor 3 Monaten.
  const EW_BASIS = { ziel: 'training/entwicklung', titel: 'Deine Entwicklung', icon: 'i-pfeil', farbe: 'blue' };
  const ewTon = (d) => (!d ? null : d.richtung > 0 ? 'green' : d.richtung < 0 ? 'yellow' : 'gray');
  const entwicklungKachel = () => {
    const R = window.tfRueckblick, erkl = 'Wie sparsam dein Herz beim Sport arbeitet – über 12 Monate, oben ist besser.';
    const L = sicher(() => ['lauf', 'rad', 'schwimmen'].map((id) => ({ id, m: R.ewMetrik(id), d: R.ewDelta(id, 3) })).filter((x) => x.m && x.m.jetzt && !x.m.jetzt.alt)) || [];
    const x = L.find((y) => y.d) || L[0];
    if (!x) return kachel(Object.assign({}, EW_BASIS, { wert: 'Ansehen', txt: true, sub: 'Wie sich dein Körper anpasst', erkl }));
    const v = x.m.jetzt.v * (x.id === 'rad' ? x.m.ref : 1);
    const wert = x.id === 'schwimmen' ? mmss(v) : nf(Math.round(v)), u = x.id === 'lauf' ? 'Schläge/km' : x.id === 'rad' ? 'W bei Puls ' + x.m.ref : '/100 m';
    const sub = x.d ? (x.d.richtung > 0 ? 'Besser als vor ' : x.d.richtung < 0 ? 'Schwächer als vor ' : 'Wie vor ') + (x.d.monate === 12 ? 'einem Jahr' : x.d.monate + ' Monaten') : x.id === 'lauf' ? 'Herzschläge pro Kilometer' : x.id === 'rad' ? 'Watt bei gleichem Puls' : 'Zeit pro 100 m';
    return kachel(Object.assign({}, EW_BASIS, { wert, u, sub, ampel: ewTon(x.d), erkl }));
  };
  const trendKachel = () => {
    const R = window.tfRueckblick, erkl = 'Ruhepuls, HRV, VO2max, Puls-Drift und Laufstil gegen vor 3 Monaten – ruhig, ohne täglichen Alarm.';
    const ids = ['puls', 'hrv', 'vo2', 'entkopplung', 'kadenz', 'kontakt', 'lauf', 'rad', 'schwimmen'], NAME = { puls: 'Ruhepuls', hrv: 'HRV', vo2: 'VO2max', entkopplung: 'Puls-Drift', kadenz: 'Schrittfrequenz', kontakt: 'Bodenkontakt', lauf: 'Herzschläge pro km', rad: 'Watt bei gleichem Puls', schwimmen: 'Schwimmtempo' };
    const L = sicher(() => ids.map((id) => ({ id, d: R.ewDelta(id, 3) })).filter((y) => y.d)) || [];
    if (!L.length) return kachel(Object.assign({}, EW_BASIS, { wert: 'Ansehen', txt: true, sub: 'Wie sich dein Körper anpasst', erkl }));
    const G = L.filter((y) => y.d.richtung > 0), S = L.filter((y) => y.d.richtung < 0);
    const sub = (G.length ? G.slice(0, 2).map((y) => NAME[y.id]).join(', ') : S.length ? 'Schwächer: ' + S.slice(0, 2).map((y) => NAME[y.id]).join(', ') : 'Alles stabil') + ' · gegen vor 3 Monaten';
    return kachel(Object.assign({}, EW_BASIS, { wert: G.length + ' von ' + L.length + ' besser', txt: true, sub, ampel: G.length > S.length ? 'green' : S.length > G.length ? 'yellow' : 'gray', erkl }));
  };
  function renderGesundheit() {
    const box = $('#gesundheit-hub-box'); if (!box) return;
    if (ohne()) { // ohne Garmin: Check-in, Tune nach Gefühl, Protokoll und Laborwerte – der Rest kommt mit der Uhr
      const B0 = (rowsOf('befinden') || []).find((r) => r.date === localDate()), G0 = (rowsOf('gefuehl') || []).find((r) => r.date === localDate());
      box.replaceChildren(el('div', { class: 'tf-hub' }, sek('Jeden Tag'), raster(checkinKachel(B0),
        kachel({ ziel: 'gesundheit/checkin', titel: 'Tune nach Gefühl', icon: 'i-ring', farbe: 'blue', wert: G0 ? G0.score : null, u: '%', sub: G0 ? G0.label + (G0.grund ? ' · ' + G0.grund.replace('Begrenzt durch ', '') : '') : 'aus deinem Check-in', ampel: G0 ? AMPEL[G0.ampel] : null, spark: letzte(rowsOf('gefuehl'), 14).map((r) => r.score), erkl: 'Ohne Uhr: Befinden, Ruhepuls und Schlaf aus dem Check-in gegen dein eigenes Normal.' }),
        notiertKachel()), sek('Körper'), raster(einflussKachel(), laborKachel(), zyklusKachel(), kachel({ ziel: 'heute/tag', titel: 'Dein Tag', icon: 'i-sun', farbe: 'yellow', wert: 'Zeitfenster', txt: true, sub: 'Koffein, Essen, Schlafenszeit', erkl: 'Wann Koffein, Essen und Licht deinem Schlaf helfen.' })), sek('Erholung & Schlaf'),
        garminKarte(['HRV', 'Ruhepuls & Atmung', 'Schlaf mit Phasen', 'Fitness-Alter', 'Körper & Energie'])));
      return;
    }
    const H = heute(), E = rowsOf('erholung') || [], E14 = letzte(E, 14);
    const frag = [];
    const bild = sicher(() => (window.tfGesund && tfGesund.bildKarte ? tfGesund.bildKarte() : null)); // alle Werte auf einen Blick
    if (bild) frag.push(bild);
    else frag.push(summe([
      { label: 'Tune', wert: H && H.score != null ? H.score : null, u: '%', sub: H ? H.label : ohne() ? ohneSub : '', ziel: 'heute/tagesform' },
      { label: 'HRV', wert: H ? H.hrv : null, u: 'ms', sub: H ? H.hrv_delta_txt || '' : '', ziel: 'gesundheit/hrv' },
      { label: 'Schlaf', wert: H ? H.schlaf_hm : null, u: 'h', sub: H && H.leistung_pct != null ? H.leistung_pct + ' % des Bedarfs' : '', ziel: 'gesundheit/schlaf' },
    ]));
    // Check-in
    const B = rowsOf('befinden') || [], b0 = B.find((r) => r.date === localDate());
    frag.push(sek('Jeden Morgen'));
    frag.push(raster(
      notiertKachel(),
      checkinKachel(b0),
      kachel({ ziel: 'heute/tagesform', titel: 'Tune', icon: 'i-ring', farbe: 'blue', wert: H && H.score != null ? H.score : null, u: '%', sub: H ? H.grund || 'Kein limitierender Faktor' : ohne() ? ohneSub : '', ampel: H ? AMPEL[H.ampel] : null, spark: E14.map((r) => r.score), erkl: 'Wie bereit dein Körper heute für Belastung ist – aus HRV, Ruhepuls, Schlaf und Befinden.' })));
    // Erholung & Schlaf
    const K = (rowsOf('hrv_korridor') || []).slice().reverse().find((r) => r.hrv7 != null), KF = T.farben.korridor;
    const SM = (rowsOf('schlafmuster') || []).find((r) => r.id === '14') || (rowsOf('schlafmuster') || [])[0];
    frag.push(sek('Erholung & Schlaf'));
    frag.push(raster(
      kachel({ ziel: 'gesundheit/hrv', titel: 'HRV', icon: 'i-wave', farbe: 'purple', wert: K ? K.hrv7 : H ? H.hrv : null, u: 'ms', sub: K ? '7-Tage-Schnitt · ' + K.titel : ohne() ? ohneSub : 'Basis entsteht', ampel: K && K.klasse ? KF[K.klasse] : null, spark: E14.map((r) => r.hrv), erkl: 'Herzfrequenzvariabilität: Je höher gegen dein Normal, desto erholter.' }),
      kachel({ ziel: 'gesundheit/puls', titel: 'Ruhepuls & Atmung', icon: 'i-heart', farbe: 'pink', wert: H ? H.rhr : null, u: 'bpm', sub: H ? 'Basis ' + H.rhr_basis_txt + ' · Atem ' + H.atem_txt + '/min' : ohne() ? ohneSub : '', spark: E14.map((r) => r.rhr), erkl: 'Ein Ruhepuls über deinem Normal kann Ermüdung oder einen Infekt anzeigen.' }),
      kachel({ ziel: 'gesundheit/schlaf', titel: 'Schlaf', icon: 'i-moon', farbe: 'indigo', wert: SM ? SM.schlaf_hm : null, u: 'h', sub: SM ? 'Ø ' + SM.naechte + ' Nächte · Bedarf ' + SM.bedarf_hm + ' h' : ohne() ? ohneSub : '', spark: E14.map((r) => r.schlaf_h), erkl: 'Erwachsene brauchen meist 7–9 Stunden – Sportler eher mehr.' }),
      einflussKachel(), trendKachel()));
    const bilanz = sicher(() => (window.tfGesund && tfGesund.bilanzKarte ? tfGesund.bilanzKarte() : null)); if (bilanz) frag.push(raster(bilanz)); // Version 20
    // Alltag: Schritte, Bewegung, Stress und Body Battery
    sicher(() => {
      const T14 = alltag14(), z = window.tfGesund && tfGesund.schrittZiel ? tfGesund.schrittZiel() : (athlet() || {}).schritte_ziel || 8000, h = localDate();
      const sHeute = (T14.find((r) => r.date === h) || {}).steps, v7 = T14.filter((r) => r.date < h && r.steps > 0).slice(-7).map((r) => +r.steps);
      const st7 = T14.slice(-7).map((r) => +r.stress_avg).filter((x) => x >= 0), bb = T14.slice().reverse().find((r) => +r.bb_max > 0);
      frag.push(sek('Alltag & Stress'));
      frag.push(raster(
        kachel({ ziel: 'gesundheit/aktivitaet', titel: 'Schritte & Bewegung', icon: 'i-steps', farbe: 'green', wert: sHeute > 0 ? nf(+sHeute) : v7.length ? nf(Math.round(v7.reduce((a, b) => a + b, 0) / v7.length / 10) * 10) : null, u: sHeute > 0 ? 'heute' : 'Ø', sub: 'Ziel ' + nf(z) + (v7.length ? ' · Ø 7 Tage ' + nf(Math.round(v7.reduce((a, b) => a + b, 0) / v7.length / 10) * 10) : ''), spark: T14.map((r) => (+r.steps > 0 ? +r.steps : null)), erkl: '8.000–10.000 Schritte am Tag senken das Sterberisiko deutlich – auch ganz ohne Sport.' }),
        kachel({ ziel: 'gesundheit/stress', titel: 'Stress & Body Battery', icon: 'i-brain', farbe: 'orange', wert: st7.length ? nf(st7.reduce((a, b) => a + b, 0) / st7.length) : null, u: 'Ø Stress', sub: bb ? 'Body Battery morgens ' + bb.bb_max : 'Body Battery: keine Daten', spark: T14.map((r) => (+r.stress_avg >= 0 ? +r.stress_avg : null)), erkl: 'Stress schätzt die Uhr aus deiner HRV, die Body Battery zeigt deine Energiereserve.' })));
    });
    // Körper & Fitness
    const FA = rowsOf('fitness_alter') || [], fa = FA[FA.length - 1], GW = (rowsOf('gewicht_stand') || [])[0];
    frag.push(sek('Körper & Fitness'));
    frag.push(raster(
      kachel({ ziel: 'gesundheit/fitness', titel: 'Fitness-Alter', icon: 'i-hourglass', farbe: 'green', wert: fa && fa.status === 'ok' ? nf(fa.fitness_alter, 1) : null, u: 'Jahre', sub: fa && fa.status === 'ok' ? (Math.abs(fa.diff) < 0.5 ? 'so alt wie du bist' : nf(Math.abs(fa.diff), 1) + ' Jahre ' + (fa.diff < 0 ? 'jünger' : 'älter') + ' als du') : fa && fa.status === 'profil' ? 'Geburtsjahr im Profil eintragen' : ohne() ? ohneSub : 'noch zu wenig Daten', spark: letzte(FA.filter((r) => r.status === 'ok'), 26).map((r) => r.fitness_alter), erkl: 'Wie alt dein Herz-Kreislauf-System ist – vor allem aus deiner VO2max.' }),
      kachel({ ziel: 'gesundheit/koerper', titel: 'Körper & Energie', icon: 'i-scale', farbe: 'orange', wert: GW && GW.mittel7 && GW.mittel7 !== '–' ? GW.mittel7 : null, u: 'kg', sub: GW ? (fokus() === 'alltag' ? '' : 'W/kg ' + GW.wkg_ref + ' · ') + (GW.frisch ? '7-Tage-Mittel' : 'letzte Messung ' + GW.letzte_datum) : ohne() ? ohneSub : '', erkl: fokus() === 'alltag' ? 'Gewicht und Ernährung aus Garmin Connect.' : 'Gewicht, Watt pro Kilo und Kohlenhydrate für deinen Trainingstag.' }),
      laborKachel(), zyklusKachel()));
    box.replaceChildren(el('div', { class: 'tf-hub' }, ...frag));
  }

  function notiertKachel() { // Trinken, Eiweiß, Koffein und Stack von heute
    const t = sicher(() => (window.tfAlltag ? { r: tfAlltag.tb(localDate()), z: tfAlltag.ziele() } : null));
    const r = t ? t.r : {}, w = +r.w || 0, p = +r.p || 0;
    const sp = []; for (let i = 13; i >= 0; i--) { const d = iso(toDay(localDate()) - i * DAY); const x = sicher(() => tfAlltag.tb(d)) || {}; sp.push(x.w ? +x.w : null); }
    return kachel({ ziel: 'gesundheit/protokoll', titel: 'Heute notiert', icon: 'i-glass', farbe: 'blue', wert: w ? nf(w / 1000, 1) : 'Antippen', u: w ? 'l' : '', txt: !w, cta: !w, sub: t ? (w ? 'von ' + nf(t.z.w.ml / 1000, 1) + ' l' : 'Trinken, Eiweiß, Koffein') + (p ? ' · ' + p + ' g Eiweiß' : '') : '', spark: sp, erkl: 'Trinken, Eiweiß, Koffein und dein eigener Stack – mit einem Tipp.' });
  }
  // Version 63: Zyklus – mit Tracking der Zyklustag, sonst das Angebot (nicht, wenn im Profil „männlich“ steht)
  function zyklusKachel() {
    const zy = sicher(() => (window.tfGesund && tfGesund.zyklusHeute ? tfGesund.zyklusHeute() : null));
    if (!zy && ((athlet() || {}).geschlecht === 'm' || (window.tfCoach && tfCoach.an && tfCoach.an()))) return null;
    const l = zy && zy.lage, P = zy && zy.P;
    return kachel({ ziel: 'gesundheit/zyklus', titel: 'Zyklus', icon: 'i-ring', farbe: 'pink', wert: l ? l.tag : zy ? '–' : 'Einrichten', u: l ? 'Tag' : '', txt: !l, cta: !zy, sub: l ? tfGesund.zyklusPhase[l.phase] + (l.bis != null && l.bis > 0 ? ' · Periode in etwa ' + (l.bis === 1 ? 'einem Tag' : l.bis + ' Tagen') : '') : zy ? 'Letzte Periode eintragen' : 'Für alle mit Periode – freiwillig', erkl: 'Wo du im Zyklus stehst, wann die nächste Periode zu erwarten ist und was Tune daraus macht.' });
  }
  function laborKachel() {
    const L = ((A().state.rechner || {}).labor || {}).werte || [];
    const last = L.length ? L[L.length - 1] : null;
    return kachel({ ziel: 'gesundheit/labor', titel: 'Laborwerte', icon: 'i-flask', farbe: 'red', wert: last ? L.length : 'Eintragen', u: last ? (L.length === 1 ? 'Wert' : 'Werte') : '', txt: !last, cta: !last, sub: last ? 'zuletzt ' + +last.d.slice(8, 10) + '.' + +last.d.slice(5, 7) + '.' : 'Ferritin, Vitamin D & Co.', erkl: 'Deine Blutwerte über die Saison – nur zum Mitschreiben.' });
  }

  /* =====================================================================
     PROFIL
     ===================================================================== */
  const WISSEN_NAME = { einsteiger: 'Einsteiger', fortgeschritten: 'Fortgeschritten', profi: 'Profi' };
  // Version 19: eigene Bett- und Schlafenszeit – oder automatisch
  function schlafZeile(a) {
    const M = window.tfAlltagMotor, u = (m) => { const t = M.uhrzeit(m); return t.charAt(0) === '0' ? t.slice(1) : t; };
    if (!M || (a.bett_min == null && a.schlafen_min == null)) return 'Automatisch aus Aufstehzeit und Schlafbedarf';
    const b = a.bett_min != null ? +a.bett_min : +a.schlafen_min - 15, s = a.schlafen_min != null ? +a.schlafen_min : b + 15;
    return 'Ins Bett ' + u(b) + ' · Schlafen ' + u(s);
  }
  function renderProfilHub() {
    const box = $('#profil-hub-box'); if (!box) return;
    if (window.tfCoach && window.tfCoach.an()) return window.tfCoach.profilHub(box); // Version 59: in der Coach-Ansicht das Konto des Coaches
    const a = athlet() || {}, k = A().konto(), mail = k.email || '';
    const SN = { schwimmen: 'Schwimmen', rad: 'Rad', laufen: 'Laufen', gym: 'Gym' };
    const kopf = el('div', { class: 'tf-card tf-pf-kopf' },
      el('span', { class: 'tf-pf-avatar', text: (mail[0] || '?').toUpperCase() }),
      el('div', { class: 'tf-pf-kopf-t' }, el('b', { text: mail || 'Dein Konto' }),
        el('small', { text: [a.wissen ? WISSEN_NAME[a.wissen] : 'Wissenslevel offen', (T.sportarten() || []).map((x) => SN[x]).filter(Boolean).join(', ')].filter(Boolean).join(' · ') })));
    const stand = A().state.stand;
    // Version 29: Einstellungen in vier klaren Gruppen – du, deine Daten, die App, dein Konto
    const g1 = el('div', { class: 'tf-links', id: 'profil-gruppe-du' },
      zeile('profil/ich', 'Über dich', 'i-user', 'green', 'Fokus der App, Alter, Sportarten, Wissenslevel'),
      zeile('profil/athlet', 'Athletenprofil', 'i-gauge', 'gray', 'Gewicht, FTP, Pulszonen, Ziele', a.bestaetigt === false ? 'prüfen' : ''),
      zeile('profil/abend', 'Schlaf & Abend', 'i-moon', 'indigo', schlafZeile(a)));
    const g2 = el('div', { class: 'tf-links', id: 'profil-gruppe-daten' },
      zeile('profil/garmin', 'Garmin & Daten', 'i-sync', 'blue', ohne() ? 'Noch nicht verbunden' : stand ? 'Zuletzt geholt ' + A().relTime(stand.at) : 'Abruf und Aktualisierung'),
      zeile('profil/push', 'Morgen-Push', 'i-bell', 'red', 'Dein Tune jeden Morgen als Mitteilung'));
    const g3 = el('div', { class: 'tf-links', id: 'profil-gruppe-app' },
      zeile('profil/darstellung', 'Darstellung', 'i-sun', 'indigo', { auto: 'wie dein Gerät', light: 'hell', dark: 'dunkel' }[A().theme()] || ''),
      zeile('profil/bedienung', 'Bedienungshilfen', 'i-schrift', 'gray', window.tfBedienung ? window.tfBedienung.name() : 'Schriftgröße und Textmenge')); // Version 19
    // Version 63: „Gemeinsam“ – Partner, Coach und Teilen stehen zusammen; „Konto“ bleibt für Datenschutz und Methodik
    const g5 = el('div', { class: 'tf-links', id: 'profil-gruppe-gemeinsam' },
      zeile('profil/partner', 'Partner', 'i-heart', 'pink', window.tfPartner ? window.tfPartner.profilSub() : 'Zeigt euch, wie es euch geht – du bestimmst, was'),
      zeile('profil/coach', 'Coach', 'i-team', 'blue', window.tfCoach ? window.tfCoach.profilSub() : 'Einladen, Freigaben und Tipps von deinem Coach'), // Version 59
      zeile('profil/teilen', 'Dreiklang teilen', 'i-share', 'green', 'Für Freunde und Trainingspartner'));
    const g4 = el('div', { class: 'tf-links', id: 'profil-gruppe-konto' },
      zeile('profil/konto', 'Konto & Datenschutz', 'i-lock', 'gray', 'Passwort, Garmin-Schlüssel, Daten herunterladen'),
      zeile('wissen/methodik', 'So rechnet Dreiklang', 'i-book', 'gold', 'Jede Kennzahl mit Formel und Studie'));
    const karte = sicher(() => (window.tfSpiel && tfSpiel.spielerKarte ? tfSpiel.spielerKarte() : null));
    const spiel = sicher(() => (window.tfSpiel && tfSpiel.profilKacheln ? tfSpiel.profilKacheln() : null));
    box.replaceChildren(el('div', { class: 'tf-hub' }, karte || kopf, spiel ? sek('Spiel', 'XP sammeln und freischalten') : null, spiel,
      sek('Du und dein Training', 'Wer du bist, deine Werte, dein Schlaf'), g1, sek('Daten & Mitteilungen', 'Garmin, Datenqualität, Morgen-Push'), g2, sek('Gemeinsam', 'Partner, Coach, Freunde'), g5, sek('App', 'Aussehen und Lesbarkeit'), g3, sek('Konto', 'Datenschutz und Methodik'), g4));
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
      el('span', { class: 'tf-badge', style: '--c:var(--tf-blue)' }, svgIco('i-sync')),
      el('div', null, el('b', { text: 'Verbinde Garmin für deinen Tune' }), el('p', { text: 'Mit HRV, Ruhepuls, Schlaf und deinen Einheiten bekommst du jeden Morgen deinen Tune, Fitness, Form und Laufbudget.' }), el('div', { class: 'tf-form-actions' }, b)));
    box.prepend(h);
  }

  T.seite('training-hub', renderTraining);
  T.seite('gesundheit-hub', renderGesundheit);
  T.seite('profil-hub', renderProfilHub);
  T.zusatz('heute', heuteHinweise);
  window.tfHubs = { kachel, spark, fach };
})();
