/* Dreiklang · Intervalle und Ausdauer (Version 71)
   Zwei Teile, beide rechnen im gemeinsamen Motor (alltag-motor.js: intervall und ausdauer):
   1. Intervalle: Nach jeder Einheit mit Intervallen oder Tempoblöcken das Kapitel „Intervalle“ in der Analyse (einheit.js) –
      jede Wiederholung einzeln, das Gesamtbild gegen die Vorgabe (Workout der Uhr, sonst dein Plan), was es gebracht hat,
      was mit VO2max und Schwelle passiert, und dieselbe Art Intervalle in den Monaten davor.
   2. Ausdauer: Der Ausdauerwert (0–100) mit seinen vier Teilen, VO2max, Schwellentempo, vorhergesagte FTP mit Leistungskurve und
      vorhergesagte CSS – oben auf „Deine Entwicklung“ (rueckblick.js), als Karte im Training (hubs.js) und nach jeder Einheit.
   Fehlt ein Wert, fehlt der Teil. Schätzungen heißen Schätzung. */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { el, svg, svgIco, nf, iso, toDay, DAY, localDate, rowsOf, col, mmss, plot, line, hoverTime, emptyNote } = T.ui;
  const A = () => dash.app, M = () => window.tfAlltagMotor;
  const kart = (o) => { const c = window.tfSeiten.karte(o); c.dataset.ebene = 'offen'; return c; };
  const sicher = (fn, ersatz) => { try { return fn(); } catch (e) { console.error(e); return ersatz === undefined ? null : ersatz; } };
  const plus = (d, n) => iso(toDay(d).getTime() + n * DAY);
  const athlet = () => (rowsOf('athlet') || [])[0] || {};
  const rohZ = (n) => (A().raw && A().raw(n)) || [];
  const sg = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), d || 0);
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  const tag = (d) => +d.slice(8, 10) + '. ' + MON[+d.slice(5, 7) - 1];
  const TON = { gut: 'green', hinweis: 'yellow', achtung: 'orange', neutral: 'gray' };
  const punkt = (ton) => el('i', { class: 'tf-an-p', 'data-ton': ton, style: 'background:var(--tf-' + (TON[ton] || 'gray') + ')', 'aria-hidden': 'true' });
  const fest = (t) => String(t).replace(/(\d) (\/km|\/100 m|W|min|s|km|%|bpm|Schläge|Schlägen)(?=[\s.,;:)]|$)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2'); // Zahl und Einheit bleiben in einer Zeile
  const quelle = (t) => el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: t }));
  const wissen = (id, text) => { // Begriff im Wissen öffnen, ohne die Seite zu verlassen
    if (!window.tfWissen || !tfWissen.begriff || !tfWissen.begriff(id)) return null; const b = el('button', { type: 'button', class: 'tf-gym-link tf-ei-wissen' }, svgIco('i-book'), ' ' + text); b.addEventListener('click', () => tfWissen.zeige(id)); return b;
  };

  /* =====================================================================
     1 · INTERVALLE
     ===================================================================== */
  const SP = { run: 'lauf', bike: 'rad', swim: 'schwimm' }, FARBE = { lauf: 'mint', rad: 'orange', schwimm: 'blue' };
  const EINH = { lauf: '/km', rad: 'W', schwimm: '/100 m' }, WORT = { lauf: 'Tempo', rad: 'Leistung', schwimm: 'Tempo' };
  const LAGE = { drin: ['im Ziel', 'green'], mehr: ['darüber', 'blue'], weniger: ['darunter', 'orange'] };
  const min = (s) => M().intervall.min(s), wz = (v, sp) => M().intervall.wz(v, sp), wt = (v, sp) => M().intervall.wt(v, sp);
  const zonenZeile = (sp) => { const L = rohZ('garmin_hf_zonen'), n = { lauf: 'RUNNING', rad: 'CYCLING', schwimm: 'SWIMMING' }[sp]; return L.find((z) => z.sport === n) || L.find((z) => z.sport === 'DEFAULT') || null; };

  // Die Vorgabe aus deinem Plan: derselbe Tag, dieselbe Sportart, in Blöcken mit Zielen in Zahlen
  function sollVon(E) {
    const e = E.plan && E.plan.e, P = window.tfPlan, B = window.tfBibliothek; if (!e || e.i == null || !P || !P.bloecke || !B || !B.soll) return null;
    const X = sicher(() => P.bloecke(E.B.date, e.i)), L = X ? sicher(() => B.soll(X), []) || [] : []; return L.length ? { quelle: 'plan', titel: String(e.titel || ''), saetze: L } : null;
  }
  const analyseVon = (E) => rohZ(E.B.sport === 'swim' ? 'analysen_schwimm' : 'analysen').find((x) => String(x.id) === String(E.id)) || null;
  let frC = { a: null, b: null, L: [] };
  function frueher() { // alle ausgewerteten Einheiten mit Intervallen, über alle Sportarten
    const a = rohZ('analysen'), b = rohZ('analysen_schwimm'); if (frC.a !== a || frC.b !== b) frC = { a, b, L: a.concat(b).filter((x) => x && x.iv && x.date).map((x) => ({ id: x.id, date: x.date, start: x.start, sport: x.sport, iv: x.iv })) }; return frC.L;
  }
  /* Welcher Reiz eine Einheit mit Intervallen war – aus der gespeicherten Kurzform, damit Trainingsbuch, Fazit und Analyse dasselbe sagen.
     Nur, wenn genug harte Zeit zusammenkam: sechs Steigerungen am Ende machen aus einem lockeren Lauf keine Sprinteinheit. */
  let artC = { a: null, b: null, k: '', m: new Map() }; const GENUG = { vo2: 300, anaerob: 180, schwelle: 480, sweetspot: 600, tempo: 720, renn: 1200 };
  function artAus(id, art) {
    const a = rohZ('analysen'), b = rohZ('analysen_schwimm'), at = athlet(), k = [at.vt2_pace_s_km, at.ftp_ref_w, at.css_s_100m, at.hf_max].join('|'); if (!M() || !M().intervall) return null;
    if (artC.a !== a || artC.b !== b || artC.k !== k) { artC = { a, b, k, m: new Map() }; a.concat(b).forEach((x) => { if (!x || !x.iv || !Array.isArray(x.iv.s)) return; const S = new Map(); x.iv.s.forEach((z) => { const r = M().intervall.artVon(z.w, z.s, x.sport, at, { ps: z.ps, n: z.n, berg: !!z.g, hfx: z.hfx }); if (r && GENUG[r]) S.set(r, (S.get(r) || 0) + z.n * z.s); }); let best = null; S.forEach((s, r) => { if (s >= GENUG[r] && (!best || s / GENUG[r] > best.q)) best = { r, q: s / GENUG[r] }; }); if (best) artC.m.set(String(x.id), best.r); }); }
    return artC.m.get(String(id)) || null;
  }
  // Dasselbe aus dem geladenen Verlauf – für Einheiten, die älter sind als die Liste der Auswertungen
  const artVon = (R) => { if (!R || !R.saetze) return null; const S = new Map(); R.saetze.forEach((g) => { if (g.art && GENUG[g.art]) S.set(g.art, (S.get(g.art) || 0) + g.n * g.s); }); let b = null; S.forEach((s, r) => { if (s >= GENUG[r] && (!b || s / GENUG[r] > b.q)) b = { r, q: s / GENUG[r] }; }); return b ? b.r : null; };
  const nachher = (id) => (window.tfAblauf && tfAblauf.nachherVon ? sicher(() => tfAblauf.nachherVon(id)) : null) || {}, eindruck = (id) => +nachher(id).g || null; // Anstrengung aus dem Check nach der Einheit
  // Schmerz nach der Einheit (Check) oder am Morgen danach (Check-in ab 3 von 10): Dann gibt es keinen Rat, der steigert
  function weh(E) {
    const s = +nachher(E.id).s || 0, B = (rowsOf('befinden') || []).find((x) => x.date === plus(E.B.date, 1)), m = B && +B.schmerz >= 3 ? +B.schmerz : 0; if (!s && !m) return null; const stark = s >= 2 || m >= 5;
    return stark ? { titel: 'Erst schmerzfrei werden', text: 'Du hast deutlichen Schmerz notiert. Keine harten Intervalle, bis er weg ist. Bleibt er oder nimmt er zu: ärztlich abklären.' } : { titel: 'Nicht steigern', text: 'Du hast Schmerz notiert. Nächstes Mal höchstens dasselbe – und nur, wenn du vorher schmerzfrei bist. Bleibt er: ärztlich abklären.' };
  }
  let ivC = { k: null, v: null };
  function auswerten(E, S) { // → Ergebnis des Motors oder null – einmal je Einheit und Datenstand
    const sport = SP[E.B.sport]; if (!sport || !S || !S.ab || !M() || !M().intervall) return null;
    const k = [E.id, S.ver, S.ab.text, rohZ('analysen').length, rohZ('analysen_schwimm').length, rohZ('garmin_vo2').length, JSON.stringify(athlet()).length, E.plan && E.plan.e ? E.plan.e.titel + E.plan.e.min : '', JSON.stringify(nachher(E.id)), JSON.stringify(sicher(() => weh(E)))].join('|'); if (ivC.k === k && ivC.S === S) return ivC.v;
    const soll = sollVon(E), C = analyseVon(E) || {}, a = athlet(), R = M().ausdauer.vo2Reihe({ vo2g: rohZ('garmin_vo2'), vo2s: rowsOf('vo2max') || [] }, sport); let S1 = S;
    if (soll && S.x && sport !== 'schwimm' && M().verlauf.mitPlan) { const ab = sicher(() => M().verlauf.mitPlan(S, soll.saetze, { sport, a })); if (ab) S1 = Object.assign({}, S, { ab }); } // passt der erkannte Aufbau nicht zum Plan: mit dem Plan noch einmal hinsehen
    if (E.G && E.G.parent_id && S1 === S && S.ab.art !== 'intervalle') return null; // ein Abschnitt im Triathlon ist ein einziges Rennen, kein Tempoblock
    const v = sicher(() => M().intervall.auswerten({ sport, S: S1, C, G: E.G || {}, a, hfz: zonenZeile(sport), soll, vo2: R.L, vo2q: R.q, date: E.B.date, id: E.id, rpe: C.rpe || E.B.rpe || eindruck(E.id),
      frueher: frueher().filter((f) => String(f.id) !== String(E.id)).map((f) => (f.date === E.B.date && f.start && E.G && E.G.start && String(f.start) < String(E.G.start) ? Object.assign({ vorher: true }, f) : f)) }));
    const w = v ? sicher(() => weh(E)) : null; if (w) v.N = Object.assign({ schmerz: true }, w);
    if (v) { v.soll = soll; ['A', 'B', 'C', 'D', 'N'].forEach((x) => { const q = v[x]; if (!q) return; if (q.text) q.text = fest(q.text); if (q.kurz && x === 'D') q.kurz = fest(q.kurz); (q.L || []).forEach((y) => { if (y.text) y.text = fest(y.text); if (y.wert) y.wert = fest(y.wert); }); }); } ivC = { k, S, v }; return v;
  }

  /* ---------- Das Bild: jede Wiederholung ein Strich vom Anfang bis zum Ende, dahinter der Zielbereich, darunter der Puls ---------- */
  function bild(box, IV, g, wahl, beiWahl) {
    const W = Math.max(260, Math.floor(box.clientWidth || 320)), breit = W >= 620, n = g.reps.length, sp = IV.sport, rad = sp === 'rad', mr = rad ? 34 : 38, hA = breit ? 188 : 148, hB = 62, kopf = 18, luecke = 30, hatHf = g.reps.some((r) => r.hf || r.hfx);
    const H = kopf + hA + (hatHf ? luecke + hB : 0) + 24, s = svg('svg', { width: '100%', height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'tf-svg tf-iv-svg', role: 'img', 'aria-label': beschreibung(IV, g) });
    const bw = g.band && g.band.m === 'w' ? g.band : null, V = [];
    g.reps.forEach((r) => { V.push(r.w); (r.dr || []).forEach((x) => { if (x > 0 && Math.abs(x / r.w - 1) < 0.18) V.push(x); }); }); if (bw) V.push(bw.von, bw.bis);
    let lo = Math.min(...V), hi = Math.max(...V); const sockel = rad ? 24 : 10; if (hi - lo < sockel) { const m = (hi + lo) / 2; lo = m - sockel / 2; hi = m + sockel / 2; } const pad = (hi - lo) * 0.16; lo -= pad; hi += pad;
    const oben = kopf, y = (v) => (rad ? oben + hA - ((v - lo) / (hi - lo)) * hA : oben + ((v - lo) / (hi - lo)) * hA), innen = W - mr, slot = innen / n, x0 = (i) => i * slot + Math.min(9, slot * 0.17), x1 = (i) => (i + 1) * slot - Math.min(9, slot * 0.17), xm = (i) => (i + 0.5) * slot;
    // Achse rechts: drei bis vier Werte
    const ticks = d3.scaleLinear().domain([lo, hi]).ticks(4), schritt = ticks.length > 1 ? ticks[1] - ticks[0] : 5;
    (rad ? ticks : d3.range(Math.ceil(lo / (schritt >= 10 ? 10 : 5)) * (schritt >= 10 ? 10 : 5), hi, schritt >= 10 ? 10 : 5)).forEach((t) => { const yy = Math.round(y(t)) + 0.5; if (yy < oben + 4 || yy > oben + hA - 2) return; svg('line', { x1: 0, x2: innen, y1: yy, y2: yy, class: 'tf-gridline' }, s); const e = svg('text', { x: innen + 6, y: yy + 4, class: 'tf-tick' }, s); e.textContent = rad ? String(Math.round(t)) : mmss(t); });
    const gWahl = svg('rect', { y: 0, height: H - 20, rx: 8, class: 'tf-iv-wahl', opacity: 0 }, s);
    if (bw) { // Zielbereich
      const a1 = Math.min(y(bw.von), y(bw.bis)), a2 = Math.max(y(bw.von), y(bw.bis)), h = Math.max(4, a2 - a1); svg('rect', { x: 0, y: (a1 + a2 - h) / 2, width: innen, height: h, rx: 4, class: 'tf-iv-ziel' }, s);
    } else if (n >= 3 && !g.bau) { const m = y(g.w); svg('line', { x1: 0, x2: innen, y1: m, y2: m, class: 'tf-iv-mittel' }, s); }
    const farbe = (r) => (r.l ? LAGE[r.l][1] : FARBE[sp]), best = g.reps.reduce((b, r, i) => ((rad ? r.w > g.reps[b].w : r.w < g.reps[b].w) ? i : b), 0), voll = n <= (breit ? 16 : 7), zahlen = g.reps.map((r, i) => voll || i === 0 || i === n - 1 || i === best);
    g.reps.forEach((r, i) => {
      const f = 'var(--tf-' + farbe(r) + ')', P = r.dr && r.dr.every((v) => v > 0) ? (slot < 40 ? [r.dr[0], (r.dr[0] + r.dr[2]) / 2, r.dr[2]] : r.dr).map((v, j) => [x0(i) + ((x1(i) - x0(i)) * j) / 2, y(Math.max(lo, Math.min(hi, v)))]) : [[x0(i), y(r.w)], [x1(i), y(r.w)]];
      const pfad = svg('path', { d: P.length === 3 ? 'M' + P[0].join(',') + 'Q' + (2 * P[1][0] - (P[0][0] + P[2][0]) / 2) + ',' + (2 * P[1][1] - (P[0][1] + P[2][1]) / 2) + ' ' + P[2].join(',') : 'M' + P.map((p) => p.join(',')).join('L'), class: 'tf-iv-strich', style: 'stroke:' + f, 'stroke-width': n > 14 ? 4 : 6 }, s);
      pfad.dataset.nr = String(i + 1);
      if (zahlen[i] && slot >= 13) { const ty = Math.min(...P.map((p) => p[1])) - 9, t = svg('text', { x: Math.max(14, Math.min(innen - 14, xm(i))), y: Math.max(11, ty), 'text-anchor': 'middle', class: 'tf-iv-w' + (i === best ? ' best' : '') }, s); t.textContent = wz(r.w, sp); }
    });
    const yB = oben + hA + luecke;
    if (hatHf) { // Puls: vom Mittel bis zur Spitze, die Spitzen verbunden
      const Q = g.reps.map((r) => ({ a: r.hf || r.hfx, b: r.hfx || r.hf })).filter((q) => q.a), a = athlet(), rot = a.hf_max ? 0.9 * a.hf_max : null; let l2 = Math.min(...Q.map((q) => q.a)), h2 = Math.max(...Q.map((q) => q.b)); if (rot && rot > l2 - 12 && rot < h2 + 12) { l2 = Math.min(l2, rot); h2 = Math.max(h2, rot); } const p2 = Math.max(3, (h2 - l2) * 0.12); l2 -= p2; h2 += p2; const yy = (v) => yB + hB - ((v - l2) / (h2 - l2)) * hB;
      const name = svg('text', { x: 0, y: yB - 9, class: 'tf-iv-name' }, s); name.textContent = 'Puls, Mittel bis Spitze';
      [h2 - p2, l2 + p2].forEach((v) => { const e = svg('text', { x: innen + 6, y: yy(v) + 4, class: 'tf-tick' }, s); e.textContent = String(Math.round(v)); });
      if (rot && rot > l2 && rot < h2) { svg('line', { x1: 0, x2: innen, y1: yy(rot), y2: yy(rot), class: 'tf-iv-rot' }, s); }
      const LI = []; g.reps.forEach((r, i) => { const o = r.hfx || r.hf, u = r.hf || r.hfx; if (!o) return; const bw2 = Math.max(4, Math.min(12, slot * 0.34)); svg('rect', { x: xm(i) - bw2 / 2, y: yy(o), width: bw2, height: Math.max(4, yy(u) - yy(o)), rx: Math.min(3, bw2 / 2), class: 'tf-iv-hf' }, s); LI.push([xm(i), yy(o)]); });
      if (LI.length > 1) svg('path', { d: 'M' + LI.map((p) => p.join(',')).join('L'), class: 'tf-iv-hfl' }, s);
    }
    const je = Math.max(1, Math.ceil(n / Math.floor(innen / 18))); g.reps.forEach((r, i) => { if (i % je && i !== n - 1) return; if (i === n - 1 && i % je && (i % je) * slot < 22) return; const t = svg('text', { x: xm(i), y: H - 5, 'text-anchor': 'middle', class: 'tf-tick' }, s); t.textContent = r.lab || (g.laengen && slot >= 38 ? g.laengen[i] : String(i + 1)); });
    const markiere = (i) => { gWahl.setAttribute('opacity', i == null ? 0 : 1); if (i != null) { gWahl.setAttribute('x', i * slot); gWahl.setAttribute('width', slot); } };
    s.addEventListener('click', (ev) => { const b = s.getBoundingClientRect(), i = Math.floor((((ev.clientX - b.left) * W) / b.width) / slot); if (i >= 0 && i < n) beiWahl(i); });
    box.replaceChildren(s); markiere(wahl); return { markiere, rot: s.querySelector('.tf-iv-rot') ? Math.ceil(0.9 * athlet().hf_max) : null };
  }
  const beschreibung = (IV, g) => g.text + ': ' + g.reps.map((r) => r.nr + '. ' + wt(r.w, IV.sport) + (r.hf ? ', Puls ' + r.hf : '')).join('; ');

  // Ein Tempoblock am Stück: in vier bis acht gleich lange Scheiben – so sieht man, wie sich Tempo und Puls darin entwickeln
  function scheiben(S, IV, g) {
    if (!S || !S.x || IV.sport === 'schwimm' || g.n !== 1 || g.s < 360) return null; const VL = M().verlauf, R = VL.reiheVonX(S), r0 = g.reps[0], n = Math.max(4, Math.min(8, Math.round(g.s / 300))), d = (r0.bis - r0.von) / n, L = [];
    for (let i = 0; i < n; i++) { const von = r0.von + i * d, bis = von + d, B = VL.bereich(R, von, bis, { sport: IV.sport }); if (!B) return null; const w = VL.intWert(B, IV.sport, false); if (!(w > 0)) return null; L.push({ nr: i + 1, lab: Math.round(((i + 1) * d) / 60) + '′', name: 'Minute ' + Math.round((i * d) / 60) + ' bis ' + Math.round(((i + 1) * d) / 60), von, bis, s: d, m: B.m, w, hf: B.hf || null, hfx: B.hfx || null, kad: B.kad || null, watt: IV.sport === 'lauf' ? B.w || null : null, gct: B.gct || null, sl: null, dr: null, er: null, ps: null, l: null, scheibe: true }); }
    if (g.band && g.band.m === 'w') L.forEach((r) => { const l = M().intervall.lage(r.w, g.band, IV.sport); r.l = l.k; }); return Object.assign({}, g, { reps: L, n, echt: 1, scheiben: true });
  }
  // Eine Zahl mit Beschriftung – drei bis vier nebeneinander
  const kennzahl = (wert, einheit, name, unter) => el('div', null, el('b', { class: 'num' }, wert, einheit ? el('span', { class: 'tf-u', text: einheit }) : null), el('small', { text: name }), unter ? el('small', { class: 'tf-an-sonst', text: unter }) : null);

  let WAHL = { id: null, satz: 0, rep: null, alle: false };
  const herkunft = (IV, g) => (IV.quelle === 'plan' ? (g.bandQ ? 'Zeiten und Ziel aus deinem Plan' : 'Zeiten aus deinem Plan') : g.bandQ === 'uhr' ? 'Ziel aus dem Workout deiner Uhr' : g.bandQ === 'plan' ? 'Ziel aus deinem Plan' : IV.quelle === 'uhr' ? 'Aus dem Workout deiner Uhr, ohne Ziel' : IV.quelle === 'runden' ? 'Nach deinen Runden, ohne Vorgabe' : 'Am Verlauf erkannt, ohne Vorgabe');
  function karteBild(E, S, IV, H) {
    if (WAHL.id !== E.id) WAHL = { id: E.id, satz: 0, rep: null, alle: false };
    const c = kart({ cls: 'tf-iv tf-an-breit', farbe: E.sp.farbe, icon: 'i-timer', titel: IV.einzeln ? 'Dein Tempoblock' : 'Jedes Intervall', sub: IV.text }); c.id = 'iv-bild';
    const kopfZ = el('div', { class: 'tf-ei-zahlen tf-iv-zahlen' }), seg = el('div', { class: 'tf-chipset tf-iv-seg', role: 'group', 'aria-label': 'Satz wählen' }), box = el('div', { class: 'tf-chart tf-iv-chart', style: 'min-height:' + (IV.sport ? 262 : 200) + 'px' }), leg = el('div', { class: 'tf-legend tf-iv-leg' }), liste = el('div', { class: 'tf-iv-l', role: 'list' });
    let B = null, AKT = null;
    function malen() {
      const g0 = IV.saetze[WAHL.satz] || IV.saetze[0], sp = IV.sport, rad = sp === 'rad', g = sicher(() => scheiben(S, IV, g0)) || g0; AKT = g;
      seg.hidden = IV.saetze.length < 2; seg.replaceChildren(...IV.saetze.map((x, i) => { const b = el('button', { type: 'button', 'aria-pressed': String(i === WAHL.satz) }, x.text); b.addEventListener('click', () => { WAHL.satz = i; WAHL.rep = null; WAHL.alle = false; malen(); }); return b; }));
      const best = g.reps.reduce((b, r) => ((rad ? r.w > b.w : r.w < b.w) ? r : b), g.reps[0]), hfm = g.reps.some((r) => r.hfx) ? Math.max(...g.reps.map((r) => r.hfx || 0)) : null;
      kopfZ.replaceChildren(...[kennzahl(wz(g.w, sp), EINH[sp], g.n > 1 && !g.scheiben ? 'im Schnitt' : WORT[sp]), g.n > 1 && !g.scheiben ? kennzahl(wz(best.w, sp), EINH[sp], (rad ? 'stärkstes: ' : 'schnellstes: ') + 'Nr. ' + best.nr) : kennzahl(min(g.s).replace(/ .*/, ''), min(g.s).replace(/.* /, ''), 'Dauer'), g.hf ? kennzahl(String(g.hf), 'bpm', 'Puls im Schnitt') : null, hfm ? kennzahl(String(hfm), 'bpm', 'höchster Puls') : null].filter(Boolean));
      B = sicher(() => bild(box, IV, g, WAHL.rep, waehle)); const da = new Set(g.reps.map((r) => r.l).filter(Boolean));
      leg.replaceChildren(...[g.band && g.band.m === 'w' ? el('span', null, el('i', { class: 'tf-iv-zl' }), 'Ziel ' + M().intervall.bandTxt(g.band, sp)) : g.band ? el('span', null, el('i', { class: 'tf-iv-zl' }), 'Ziel ' + M().intervall.bandTxt(g.band, sp)) : g.n >= 3 && !g.bau ? el('span', null, el('i', { class: 'tf-iv-ml' }), 'dein Schnitt') : null,
        ...['drin', 'mehr', 'weniger'].filter((k) => da.has(k)).map((k) => el('span', null, el('i', { class: 'tf-iv-fl', style: 'background:var(--tf-' + LAGE[k][1] + ')' }), k === 'drin' ? 'im Ziel' : g.band.m === 'hf' ? LAGE[k][0] : k === 'mehr' ? (rad ? 'stärker' : 'schneller') : rad ? 'schwächer' : 'langsamer')), B && B.rot ? el('span', null, el('i', { class: 'tf-iv-ml tf-iv-rl' }), 'roter Bereich ab ' + B.rot) : null].filter(Boolean)); leg.hidden = !leg.firstChild;
      zeilen(g);
    }
    function waehle(i) { WAHL.rep = WAHL.rep === i ? null : i; if (i >= 8) WAHL.alle = true; if (B) B.markiere(WAHL.rep); zeilen(AKT); }
    function zeilen(g) {
      const sp = IV.sport, rad = sp === 'rad', schw = sp === 'schwimm', zeig = g.reps.length > 10 && !WAHL.alle ? g.reps.slice(0, 8) : g.reps, hatPs = g.reps.some((r) => r.ps != null), hatHf = g.reps.some((r) => r.hf);
      const drei = rad ? ['kad', 'U/min'] : schw ? ['swolf', 'SWOLF'] : ['kad', 'Schritte'], hat3 = g.reps.some((r) => r[drei[0]] != null); liste.style.setProperty('--sp', String([hatHf, hat3, hatPs].filter(Boolean).length));
      liste.replaceChildren(el('div', { class: 'tf-iv-z tf-iv-kopf', 'aria-hidden': 'true' }, el('span', { text: g.scheiben ? '' : 'Nr.' }), el('span', { text: WORT[sp] }), hatHf ? el('span', { text: 'Puls' }) : null, hat3 ? el('span', { text: drei[1] }) : null, hatPs ? el('span', { text: 'Pause' }) : null),
        ...zeig.map((r, i) => {
          const offen = WAHL.rep === i, chev = svgIco('i-chev'); chev.classList.add('tf-iv-c');
          const b = el('button', { type: 'button', class: 'tf-iv-z', 'aria-expanded': String(offen), 'data-nr': String(r.nr), 'aria-label': (r.name || (g.n > 1 ? 'Intervall ' + r.nr : 'Block')) + ': ' + wt(r.w, sp) + (r.l ? ', ' + LAGE[r.l][0] : '') + (r.hf ? ', Puls ' + r.hf : '') },
            el('span', { class: 'tf-iv-nr', text: r.lab || String(r.nr) }), el('span', { class: 'tf-iv-h' }, r.l ? el('i', { class: 'tf-iv-fl', style: 'background:var(--tf-' + LAGE[r.l][1] + ')' }) : null, el('b', { class: 'num', text: wz(r.w, sp) }), el('small', { class: 'tnum', text: neben(r, g, sp) })),
            hatHf ? el('span', { class: 'num', text: r.hf ? String(r.hf) : '–' }) : null, hat3 ? el('span', { class: 'num', text: r[drei[0]] != null ? String(Math.round(r[drei[0]])) : '–' }) : null, hatPs ? el('span', { class: 'num', text: r.ps != null ? mmss(r.ps) : '–' }) : null, chev);
          b.addEventListener('click', () => waehle(i));
          return el('div', { class: 'tf-iv-r' + (offen ? ' offen' : ''), role: 'listitem' }, b, offen ? einzeln(E, IV, g, r, H) : null);
        }));
      if (zeig.length < g.reps.length) { const m = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-iv-alle' }, 'Alle ' + g.reps.length + ' zeigen'); m.addEventListener('click', () => { WAHL.alle = true; zeilen(g); }); liste.appendChild(m); }
    }
    c.append(seg, kopfZ, box, leg, el('p', { class: 'tf-caption tf-iv-q', text: herkunft(IV, IV.haupt) + (IV.einzeln ? '. Der Block in gleich lange Stücke geteilt.' : IV.haupt.reps.some((r) => r.dr) ? '. Jeder Strich läuft vom Anfang bis zum Ende des Intervalls.' : '.') + (IV.haupt.berg ? ' Das Tempo ist auf die Ebene umgerechnet.' : '') }), liste);
    requestAnimationFrame(() => sicher(malen)); return c;
  }
  const neben = (r, g, sp) => { if (g.laengen) return g.laengen[r.nr - 1] + ' ' + g.laengeE; if (r.l && r.l !== 'drin' && g.band.m === 'w') { const v = sp === 'rad' ? Math.round(r.l === 'mehr' ? r.w - Math.max(g.band.von, g.band.bis) : Math.min(g.band.von, g.band.bis) - r.w) : Math.round(r.l === 'mehr' ? Math.min(g.band.von, g.band.bis) - r.w : r.w - Math.max(g.band.von, g.band.bis)); return (r.l === 'mehr' ? '+' : '−') + Math.max(1, v) + (sp === 'rad' ? ' W' : ' s'); } if (r.l || g.n < 3) return ''; const d = sp === 'rad' ? r.w - g.w : g.w - r.w; return Math.abs(d) < 0.5 ? '±0' : (d > 0 ? '+' : '−') + Math.round(Math.abs(d)) + (sp === 'rad' ? ' W' : ' s'); };
  // Ein Intervall im Einzelnen: Anfang, Mitte, Ende · Technik · wie schnell der Puls danach fiel
  function einzeln(E, IV, g, r, H) {
    const sp = IV.sport, rad = sp === 'rad', Z = [], add = (n, w) => Z.push(el('div', null, el('small', { text: n }), el('b', { class: 'num', text: w })));
    if (r.dr) ['Anfang', 'Mitte', 'Ende'].forEach((n, i) => add(n, wt(r.dr[i], sp))); add('Dauer', min(r.s)); if (r.m && !rad) add('Strecke', r.m >= 1000 ? nf(r.m / 1000, 2) + ' km' : Math.round(r.m) + ' m');
    if (r.hfx) add('Höchster Puls', String(r.hfx)); if (r.er != null) add('Puls nach 1 min Pause', '−' + r.er); if (r.watt) add('Laufleistung', Math.round(r.watt) + ' W'); if (rad && athlet().gewicht_ref_kg) add('Watt pro Kilo', nf(r.w / athlet().gewicht_ref_kg, 2)); if (rad && athlet().ftp_ref_w) add('Anteil FTP', Math.round((100 * r.w) / athlet().ftp_ref_w) + ' %');
    if (r.gct) add('Bodenkontakt', Math.round(r.gct) + ' ms'); if (r.sl) add('Schrittlänge', nf(r.sl / 100, 2) + ' m'); if (r.zuege) add('Züge pro Bahn', nf(r.zuege, 1));
    const b = H && H.zeige ? el('button', { type: 'button', class: 'tf-gym-link' }, 'Im Verlauf zeigen') : null; if (b) b.addEventListener('click', () => H.zeige(r.von, r.bis));
    return el('div', { class: 'tf-iv-d' }, el('div', { class: 'tf-iv-dg' }, ...Z), b);
  }

  /* ---------- A · Richtig ausgeführt? ---------- */
  function karteA(E, IV, H) {
    const X = IV.A, c = kart({ cls: 'tf-an-k', farbe: TON[X.ton], icon: 'i-check', titel: 'Richtig ausgeführt?', sub: X.titel }); c.id = 'iv-a';
    c.appendChild(el('div', { class: 'tf-iv-a' + (X.punkte != null && H && H.skala ? '' : ' ohne') }, X.punkte != null && H && H.skala ? H.skala(X.punkte, 100, TON[X.ton] === 'gray' ? 'teal' : TON[X.ton], 'Ausführung') : null, el('p', { class: 'tf-an-text', text: X.text })));
    if (X.L.length) c.appendChild(el('ul', { class: 'tf-iv-chk' }, ...X.L.map((x) => el('li', { 'data-id': x.id }, punkt(x.ton), el('span', null, el('b', { text: x.name }), el('small', { text: x.text })), el('b', { class: 'num', text: x.wert })))));
    if (X.punkte != null) c.appendChild(el('p', { class: 'tf-caption', text: X.ohneVorgabe ? 'Ohne Zielvorgabe zählen Umfang, Gleichmäßigkeit und Einteilung.' : 'Der Zielbereich zählt am meisten, dann Umfang, Gleichmäßigkeit und Einteilung.' }));
    return c;
  }
  /* ---------- B · Was hat es gebracht? ---------- */
  function karteB(E, IV) {
    const X = IV.B; if (!X) return null; const c = kart({ cls: 'tf-an-k', farbe: 'pink', icon: 'i-bolt', titel: 'Was hat es dir gebracht?', sub: X.titel }); c.id = 'iv-b';
    if (X.dosis) {
      const d = X.dosis, p = (v) => (100 * Math.min(v, d.max)) / d.max;
      c.appendChild(el('div', { class: 'tf-iv-dosis', role: 'img', 'aria-label': 'Harte Zeit ' + min(d.wert) + '. Wirksam ab ' + min(d.lo) + ', stark ab ' + min(d.hi) },
        el('div', { class: 'tf-iv-dw', style: 'left:' + p(d.wert).toFixed(1) + '%' }, el('b', { class: 'num', text: min(d.wert) })),
        el('div', { class: 'tf-iv-db' }, el('i', { class: 'lo', style: 'left:' + p(d.lo) + '%;width:' + (p(d.hi) - p(d.lo)) + '%' }), el('i', { class: 'hi', style: 'left:' + p(d.hi) + '%;right:0' }), el('i', { class: 'an', style: 'width:' + p(d.wert) + '%' })),
        el('div', { class: 'tf-iv-dl' }, p(d.lo) >= 28 ? el('span', { text: 'kleiner Reiz', style: 'left:0' }) : null, el('span', { text: 'wirkt ab ' + Math.round(d.lo / 60), style: 'left:' + p(d.lo) + '%' }), el('span', { text: 'stark ab ' + Math.round(d.hi / 60) + ' min', style: 'left:' + p(d.hi) + '%' }))));
    }
    c.appendChild(el('p', { class: 'tf-an-text', text: X.text })); if (X.L.length) c.appendChild(werteListe(X.L)); if (X.quelle) c.appendChild(quelle(X.quelle)); return c;
  }
  const werteListe = (L) => el('dl', { class: 'tf-an-w' }, ...L.map((x) => el('div', { 'data-id': x.id || null }, el('dt', { text: x.name }), el('dd', { class: 'num', text: x.wert }))));
  /* ---------- C · VO2max ---------- */
  function karteC(E, IV) {
    const X = IV.C; if (!X) return null; const c = kart({ cls: 'tf-an-k', farbe: 'red', icon: 'i-heart', titel: 'Was macht das mit deiner VO2max?', sub: X.titel }); c.id = 'iv-c';
    if (X.reihe && X.reihe.length >= 3) { const b = el('div', { class: 'tf-chart', style: 'min-height:120px' }); c.appendChild(b); requestAnimationFrame(() => sicher(() => reiheBild(b, X.reihe, { farbe: 'red', heute: E.B.date, h: 120, f: (v) => nf(v, 1), name: 'VO2max', glatt: X.quelle !== 'garmin' }))); }
    c.appendChild(el('p', { class: 'tf-an-text', text: X.text })); if (X.L.length) c.appendChild(werteListe(X.L));
    c.appendChild(el('p', { class: 'tf-caption', text: X.quelle === 'garmin' ? 'Die Zahl kommt von Garmin. Als Verlauf ist sie brauchbar; bei sehr gut Trainierten liegt sie im Labor oft höher.' : 'Dreiklang schätzt sie aus Puls und Tempo oder Watt. Lies den Verlauf, nicht die Nachkommastelle.' }));
    if (X.belege) c.appendChild(quelle(X.belege)); return c;
  }
  // Ein Wert über die Zeit: Punkte, darüber die ruhige Linie; „heute“ hebt den letzten hervor
  function reiheBild(box, L, o) {
    const R = L.map((x) => ({ t: toDay(x.date), date: x.date, v: x.v })).sort((a, b) => a.t - b.t); if (R.length < 2) { emptyNote(box, o.leer || 'Noch zu wenige Werte für einen Verlauf.'); return; }
    const G = o.glatt ? R.map((r, i) => { const F = R.slice(Math.max(0, i - 3), i + 4).map((q) => q.v).sort((a, b) => a - b); return { t: r.t, date: r.date, v: F[F.length >> 1] }; }) : R, V = R.map((r) => r.v); let lo = Math.min(...V), hi = Math.max(...V); const p = Math.max((hi - lo) * 0.18, o.min || 0.6); lo -= p; hi += p;
    const P = plot(box, { h: o.h || 170, x: [o.von ? toDay(o.von) : R[0].t, o.bis ? toDay(o.bis) : R[R.length - 1].t], y: [lo, hi], yinvert: !!o.inv, ny: o.ny || 3, yfmt: o.f, label: o.name + ' im Verlauf' }), f = col(o.farbe);
    if (o.glatt) R.forEach((r) => svg('circle', { cx: P.xs(r.t), cy: P.ys(r.v), r: 2.5, fill: col('fg3'), opacity: 0.55 }, P.g)); line(P, G, (r) => r.t, (r) => r.v, f, 2.4);
    const e = G[G.length - 1]; svg('circle', { cx: P.xs(e.t), cy: P.ys(e.v), r: 5, fill: f, stroke: col('card'), 'stroke-width': 2 }, P.g);
    hoverTime(box, P, R, (r) => r.t, (r) => tag(r.date), (r) => [{ label: o.name, value: o.f(r.v) + (o.u ? ' ' + o.u : ''), color: f }], [{ y: (r) => r.v, color: f }]);
  }
  /* ---------- D · Deine Entwicklung bei solchen Intervallen ---------- */
  function karteD(E, IV, H) {
    const X = IV.D; if (!X) return null; const sp = IV.sport, rad = sp === 'rad', c = kart({ cls: 'tf-an-k', farbe: 'blue', icon: 'i-pfeil', titel: 'Wirst du besser?', sub: X.titel }); c.id = 'iv-d';
    if (X.reihe.length >= 2) {
      const b = el('div', { class: 'tf-chart', style: 'min-height:' + (X.reihe.every((r) => r.hf) ? 190 : 130) + 'px' }); c.appendChild(b);
      requestAnimationFrame(() => sicher(() => vergleichBild(b, X.reihe, sp)));
    }
    c.appendChild(el('p', { class: 'tf-an-text', text: X.text }));
    if (X.reihe.length >= 2) {
      const t = el('div', { class: 'tf-iv-t', role: 'list' });
      X.reihe.slice().reverse().slice(0, 6).forEach((r) => {
        const du = !!r.heute, z = el(du ? 'div' : 'button', Object.assign({ class: 'tf-iv-tz' + (du ? ' du' : ''), role: 'listitem' }, du ? {} : { type: 'button' }), el('span', { class: 'tnum', text: du ? 'diese' : +r.date.slice(8, 10) + '.' + +r.date.slice(5, 7) + '.' }), el('span', { text: r.t || '' }), el('b', { class: 'num', text: wz(r.w, sp) }), el('span', { class: 'num', text: r.hf ? String(r.hf) : '–' }), du ? el('span') : svgIco('i-chev'));
        if (!du) z.addEventListener('click', () => (H && H.oeffne ? H.oeffne(r.id, 'intervalle') : T.geh('training/buch/' + r.id))); t.appendChild(z);
      });
      c.append(el('div', { class: 'tf-iv-tz tf-iv-kopf', 'aria-hidden': 'true' }, el('span', { text: 'Tag' }), el('span', { text: 'Intervalle' }), el('span', { text: rad ? 'Watt' : EINH[sp] }), el('span', { text: 'Puls' }), el('span')), t);
    }
    c.appendChild(el('p', { class: 'tf-caption', text: 'Verglichen werden Intervalle derselben Art und ähnlicher Länge aus sechs Monaten. ' + (rad ? 'Mehr Watt' : 'Schneller') + ' bei gleichem Puls oder gleich ' + (rad ? 'viel Watt' : 'schnell') + ' bei weniger Puls heißt: Du bist besser geworden.' })); return c;
  }
  function vergleichBild(box, L, sp) { // oben Tempo oder Watt, darunter der Puls – gleiche Zeitachse, zwei eigene Skalen
    const W = Math.max(260, Math.floor(box.clientWidth || 320)), rad = sp === 'rad', hf = L.every((r) => r.hf), hA = 96, hB = hf ? 52 : 0, mr = 38, H = 16 + hA + (hf ? 26 + hB : 0) + 24, s = svg('svg', { width: '100%', height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'tf-svg', role: 'img', 'aria-label': L.map((r) => tag(r.date) + ': ' + wt(r.w, sp) + (r.hf ? ' bei Puls ' + r.hf : '')).join('; ') });
    const n = L.length, x = n === 1 ? () => W / 2 : (i) => 16 + ((W - mr - 32) * i) / (n - 1), V = L.map((r) => r.w); let lo = Math.min(...V), hi = Math.max(...V); const p = Math.max((hi - lo) * 0.3, rad ? 6 : 3); lo -= p; hi += p; const y = (v) => (rad ? 16 + hA - ((v - lo) / (hi - lo)) * hA : 16 + ((v - lo) / (hi - lo)) * hA), f = 'var(--tf-' + FARBE[sp] + ')';
    svg('path', { d: 'M' + L.map((r, i) => x(i).toFixed(1) + ',' + y(r.w).toFixed(1)).join('L'), class: 'tf-iv-vl', style: 'stroke:' + f }, s);
    L.forEach((r, i) => { const h = !!r.heute; svg('circle', { cx: x(i), cy: y(r.w), r: h ? 6 : 4, style: 'fill:' + (h ? 'var(--tf-pink)' : f), class: 'tf-iv-vp' }, s); if (n <= 6 || h || i === 0) { const t = svg('text', { x: x(i), y: y(r.w) - 11, 'text-anchor': 'middle', class: 'tf-iv-w' + (h ? ' best' : '') }, s); t.textContent = wz(r.w, sp); } });
    if (hf) {
      const Q = L.map((r) => r.hf); let a = Math.min(...Q), b = Math.max(...Q); const q = Math.max(3, (b - a) * 0.3); a -= q; b += q; const y0 = 16 + hA + 26, yy = (v) => y0 + hB - ((v - a) / (b - a)) * hB; const t0 = svg('text', { x: 0, y: y0 - 6, class: 'tf-iv-name' }, s); t0.textContent = 'Puls';
      svg('path', { d: 'M' + L.map((r, i) => x(i).toFixed(1) + ',' + yy(r.hf).toFixed(1)).join('L'), class: 'tf-iv-hfl' }, s); L.forEach((r, i) => { svg('circle', { cx: x(i), cy: yy(r.hf), r: r.heute ? 5 : 3.5, class: 'tf-iv-vh' + (r.heute ? ' du' : '') }, s); if (n <= 6 || r.heute || i === 0) { const t = svg('text', r.heute ? { x: x(i) + 9, y: yy(r.hf) + 4, class: 'tf-tick' } : { x: x(i), y: yy(r.hf) - 8, 'text-anchor': 'middle', class: 'tf-tick' }, s); t.textContent = String(r.hf); } });
    }
    L.forEach((r, i) => { if (n > 6 && i % 2 && !r.heute) return; const t = svg('text', { x: Math.max(12, Math.min(W - 20, x(i))), y: H - 5, 'text-anchor': 'middle', class: 'tf-tick' }, s); t.textContent = r.heute ? 'diese' : +r.date.slice(8, 10) + '.' + +r.date.slice(5, 7) + '.'; }); box.replaceChildren(s);
  }
  /* ---------- Nächstes Mal ---------- */
  function karteN(E, IV) { const X = IV.N; if (!X) return null; const c = kart({ cls: 'tf-an-k tf-iv-n', farbe: 'teal', icon: 'i-flag', titel: 'Beim nächsten Mal', sub: X.titel }); c.id = 'iv-n'; c.appendChild(el('p', { class: 'tf-an-text', text: X.text })); const w = X.schmerz ? null : wissen('intervalle_lesen', 'Intervalle auswerten im Wissen'); if (w) c.appendChild(w); return c; }

  // H: { skala, zeige(von, bis), oeffne(id, kapitel) } aus einheit.js
  const kapitel = (E, S, IV, H) => [sicher(() => karteBild(E, S, IV, H)), sicher(() => karteA(E, IV, H)), sicher(() => karteB(E, IV)), sicher(() => karteC(E, IV)), sicher(() => karteD(E, IV, H)), sicher(() => karteN(E, IV))].filter(Boolean);
  window.tfIntervalle = { auswerten, artAus, artVon, weh, kapitel, sollVon, SP, wz, wt, min, reiheBild, FARBE };

  /* =====================================================================
     2 · AUSDAUER
     ===================================================================== */
  function daten(heute) {
    return { heute: heute || localDate(), athlet: athlet(), einheiten: rohZ('garmin_einheiten'), analysen: rohZ('analysen'), schwimm: rohZ('analysen_schwimm'), css: (rowsOf('css') || []).map((x) => ({ date: x.date, css_s: x.css_s })), vo2g: rohZ('garmin_vo2'), vo2s: rowsOf('vo2max') || [], pmc: rowsOf('pmc') || [] };
  }
  let stC = { q: null, v: null };
  function stand() { // der Ausdauerwert mit 26 Wochen Verlauf – einmal je Datenstand
    // Kommen seit Tagen keine Daten mehr (Schlüssel abgelaufen, Uhr nicht synchronisiert), gilt der letzte volle Stand – sonst sähe die Lücke wie eine Pause aus
    const PM = rowsOf('pmc') || [], ende = PM.length ? PM[PM.length - 1].date : null, h = localDate(), spaet = !!ende && (toDay(h) - toDay(ende)) / DAY > 3;
    if (!M() || !M().ausdauer) return null; const D = daten(spaet ? ende : h), q = [D.heute, D.einheiten, D.analysen, D.schwimm, D.vo2g, D.vo2s, D.pmc, rowsOf('athlet'), rowsOf('css')]; if (stC.q && q.every((x, i) => x === stC.q[i])) return stC.v;
    const v = sicher(() => M().ausdauer.stand(D, 26)); if (v) v.spaet = spaet ? ende : null; stC = { q, v }; return v;
  }
  const hat = (X) => !!(X && X.jetzt && X.jetzt.wert != null);
  const tempoWort = (x) => Math.max(1, Math.round(Math.abs(x))) + ' s ' + (x < 0 ? 'schneller' : 'langsamer');
  const ADEL = { lauf: { name: 'Laufen', was: 'Schwellentempo', icon: 'i-run', farbe: 'mint', u: '/km', inv: true, f: (v) => mmss(v), d: tempoWort, spanne: 12 }, rad: { name: 'Rad', was: 'FTP', icon: 'i-bike', farbe: 'orange', u: 'W', f: (v) => String(Math.round(v)), d: (x) => sg(x) + ' W', spanne: 20 }, css: { name: 'Schwimmen', was: 'CSS', icon: 'i-swim', farbe: 'blue', u: '/100 m', inv: true, f: (v) => mmss(v), d: tempoWort, spanne: 5 } };
  const wochen = (n) => (n === 4 ? 'in\u00a04\u00a0Wochen' : n === 12 ? 'in\u00a012\u00a0Wochen' : 'in\u00a06\u00a0Monaten'), stabil = (n) => 'stabil seit ' + (n === 26 ? '6\u00a0Monaten' : n + '\u00a0Wochen');
  const pfeil = (ton) => { const p = svgIco(ton === 'gleich' ? 'i-minus' : 'i-pfeil'); p.classList.add('tf-aw-pf'); return p; };
  function aenderung(x, gut, text) { const t = Math.abs(x) < 1e-9 ? 'gleich' : (x > 0) === (gut > 0) ? 'gut' : 'schlecht'; return el('span', { class: 'tf-aw-d ' + t }, t === 'gleich' ? null : pfeil(t), text); }

  /* ---------- Die Skala: 0 bis 100, der Punkt bist du ---------- */
  function skala(X) {
    const v = X.jetzt.wert, W = 320, H = 34, n = 50, x = (p) => 4 + ((W - 8) * p) / 100;
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-aw-skala', 'aria-hidden': 'true' });
    for (let i = 0; i <= n; i++) { const p = i * 2, g = [0, 20, 36, 50, 66, 80, 100].includes(p); svg('line', { x1: x(p), x2: x(p), y1: g ? 6 : 11, y2: 28, class: 'tf-aw-st' + (p <= v ? ' an' : '') + (g ? ' g' : '') }, s); }
    svg('circle', { cx: x(v), cy: 17, r: 6.5, class: 'tf-aw-du' }, s); return s;
  }
  const TEIL_TXT = {
    motor: { was: 'Wie viel Sauerstoff du höchstens verwerten kannst (VO2max).', heben: 'Eine bis zwei VO2max-Einheiten pro Woche, zum Beispiel 5 × 4 Minuten hart, dazu viel lockerer Umfang.', id: 'vo2max', q: 'Joyner & Coyle, J Physiol 2008' },
    schwelle: { was: 'Wie viel davon du lange nutzen kannst: Schwellentempo beim Laufen, FTP pro Kilo auf dem Rad, CSS im Wasser.', heben: 'Längere Stücke knapp unter und an der Schwelle, zum Beispiel 3 × 12 Minuten, einmal pro Woche und Sportart.', id: 'schwellen', q: 'Joyner & Coyle, J Physiol 2008' },
    halt: { was: 'Wie wenig dein Puls in langen Einheiten davonläuft und wie lang deine längsten sind.', heben: 'Eine lange, ruhige Einheit pro Woche. Auf dem Rad mit 90 bis 120 g Kohlenhydraten pro Stunde.', id: 'durability', q: 'Maunder et al., Sports Med 2021 · Jones, J Physiol 2024' },
    basis: { was: 'Deine Trainingslast aus sechs Wochen (CTL) und wie regelmäßig du trainierst.', heben: 'Jede Woche trainieren, den Umfang in kleinen Schritten steigern, alle drei bis vier Wochen eine leichtere Woche.', id: 'fitness_konto', q: 'Banister et al., Aust J Sports Med 1975' },
  };
  function teilWert(k, J) {
    if (k === 'motor') { const v = Math.max(J.vo2.lauf || 0, J.vo2.rad || 0); return v ? 'VO2max ' + nf(v, 1) : ''; }
    if (k === 'schwelle') return [J.lauf ? mmss(J.lauf.p) + ' /km' : null, J.rad ? Math.round(J.rad.w) + ' W' : null, J.schwimmen ? mmss(J.schwimmen.css) + ' /100 m' : null].filter(Boolean).join(' · ');
    if (k === 'halt') { const h = J.halt; return h ? [h.drift != null ? 'Puls-Drift ' + nf(h.drift, 1) + ' %' : null, 'längste ' + (h.rad && (!h.lauf || h.rad >= h.lauf * 1.4) ? T.ui.hm(h.rad / 60) + ' h Rad' : T.ui.hm(h.lauf / 60) + ' h Lauf')].filter(Boolean).join(' · ') : ''; }
    const b = J.basis; return b ? 'CTL ' + Math.round(b.ctl) + ' · ' + b.wochen + ' von 12 Wochen aktiv' : '';
  }
  function teilBlatt(t, X) {
    const I = TEIL_TXT[t.k], w = wissen(I.id, 'Mehr im Wissen');
    tfWissen.blatt(el('div', { class: 'tf-aw-blatt' }, el('h2', { text: t.name }), el('p', { class: 'tf-aw-bz' }, el('b', { class: 'num', text: String(Math.round(t.p)) }), el('span', { text: 'von 100 · zählt ' + t.g + ' % in deinem Ausdauerwert' })),
      el('p', { class: 'tf-an-text', text: I.was }), el('p', { class: 'tf-an-text' }, el('b', { text: 'Dein Stand: ' }), teilWert(t.k, X.jetzt) + (t.d12 != null && Math.abs(t.d12) >= 0.5 ? ' (' + sg(t.d12) + ' Punkte in 12 Wochen).' : '.')), el('p', { class: 'tf-an-text' }, el('b', { text: 'Was ihn hebt: ' }), I.heben), quelle(I.q), w));
  }
  function karteWert(X) {
    const J = X.jetzt, c = kart({ cls: 'tf-aw tf-an-breit', farbe: 'pink', icon: 'i-flame', titel: 'Deine Ausdauer', sub: X.spaet ? 'Stand ' + tag(X.spaet).replace(/\.?$/, '.') + ' Seitdem fehlen Daten von deiner Uhr.' : 'Ein Wert aus Motor, Schwelle, Haltbarkeit und Grundlage' }); c.id = 'aw-wert';
    const g4 = X.gegen[4] && X.gegen[4].wert, g12 = X.gegen[12] && X.gegen[12].wert, g26 = X.gegen[26] && X.gegen[26].wert, G = [[4, g4], [12, g12], [26, g26]].filter((x) => x[1] != null).slice(0, 2);
    c.append(el('div', { class: 'tf-aw-k' }, el('b', { class: 'num', id: 'aw-zahl', text: String(Math.round(J.wert)) }), el('span', null, el('b', { text: X.stufe }), el('small', { text: 'von 100' }))),
      G.length ? el('p', { class: 'tf-aw-g', id: 'aw-gegen' }, ...G.map(([w, d]) => aenderung(Math.abs(d) < 0.5 ? 0 : d, 1, Math.abs(d) < 0.5 ? stabil(w) : sg(d) + ' ' + wochen(w)))) : null,
      el('div', { class: 'tf-aw-sk', role: 'img', 'aria-label': 'Ausdauerwert ' + Math.round(J.wert) + ' von 100: ' + X.stufe }, skala(X), el('div', { class: 'tf-aw-sl', 'aria-hidden': 'true' }, ...[[24, 'im Aufbau'], [55, 'gut trainiert'], [86, 'Spitze']].map(([p, t]) => el('span', { style: 'left:' + p + '%', text: t })))));
    const chart = el('div', { class: 'tf-chart', id: 'aw-chart', style: 'min-height:150px' }), R = X.reihe.filter((r) => r.wert != null); c.appendChild(chart);
    requestAnimationFrame(() => sicher(() => reiheBild(chart, R.map((r) => ({ date: r.date, v: r.wert })), { farbe: 'pink', h: 150, f: (v) => String(Math.round(v)), name: 'Ausdauerwert', min: 3, leer: 'Der Verlauf erscheint nach zwei Wochen mit Daten.' })));
    const L = el('div', { class: 'tf-aw-tl' }); X.teile.forEach((t) => {
      const b = el('button', { type: 'button', class: 'tf-aw-t', 'data-teil': t.k, disabled: t.p == null ? '' : null }, el('span', { class: 'tf-aw-tn' }, el('b', { text: t.name }), el('small', { class: 'tnum', text: t.p == null ? 'noch keine Daten' : teilWert(t.k, J) })), el('b', { class: 'num', text: t.p == null ? '–' : String(Math.round(t.p)) }), el('span', { class: 'tf-aw-tb', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.round(t.p || 0) + '%' })), svgIco('i-chev'));
      if (t.p != null) b.addEventListener('click', () => teilBlatt(t, X)); L.appendChild(b);
    }); c.appendChild(L);
    const s = X.schwach && X.teile.find((t) => t.k === X.schwach); if (s) c.appendChild(el('p', { class: 'tf-aw-tipp', id: 'aw-tipp' }, svgIco('i-target'), el('span', null, el('b', { text: 'Hier liegt am meisten drin: ' + s.name + '. ' }), TEIL_TXT[s.k].heben)));
    c.append(el('p', { class: 'tf-caption', text: 'Eine Einordnung, keine Messung: Die Skala ist von Dreiklang, die Werte darunter sind deine. Wichtig ist die Richtung über Wochen – eine einzelne Einheit bewegt ihn kaum.' }), quelle('Joyner & Coyle, J Physiol 2008 · Maunder et al., Sports Med 2021 · Jones, J Physiol 2024'));
    return c;
  }
  /* ---------- VO2max: Laufen und Rad in einem Bild ---------- */
  function karteVo2(X) {
    const von = plus(X.heute, -182), S = [['lauf', 'Laufen', 'mint'], ['rad', 'Rad', 'orange']].map(([k, name, farbe]) => ({ k, name, farbe, q: X.vo2q[k], L: (X.vo2[k] || []).filter((x) => x.date >= von), v: X.jetzt.vo2[k] })).filter((x) => x.v != null && x.L.length); if (!S.length) return null;
    const garmin = S.some((x) => x.q === 'garmin'), c = kart({ cls: 'tf-an-k tf-aw-v', farbe: 'red', icon: 'i-heart', titel: 'VO2max', sub: garmin ? 'Von Garmin geschätzt, ml/kg/min' : 'Von Dreiklang geschätzt, ml/kg/min' }); c.id = 'aw-vo2';
    c.appendChild(el('div', { class: 'tf-ei-zahlen tf-aw-z' }, ...S.map((x) => { const d = X.gegen[12] ? X.gegen[12][x.k === 'lauf' ? 'vo2l' : 'vo2r'] : null, d4 = X.gegen[4] ? X.gegen[4][x.k === 'lauf' ? 'vo2l' : 'vo2r'] : null, dd = d != null ? d : d4; return el('div', null, el('b', { class: 'num', text: nf(x.v, 1) }), el('small', { text: x.name }), dd != null ? aenderung(Math.abs(dd) < 0.3 ? 0 : dd, 1, Math.abs(dd) < 0.3 ? stabil(d != null ? 12 : 4) : sg(dd, 1) + ' ' + wochen(d != null ? 12 : 4)) : null); })));
    const box = el('div', { class: 'tf-chart', style: 'min-height:160px' }); c.appendChild(box); if (S.length > 1) c.appendChild(el('div', { class: 'tf-legend' }, ...S.map((x) => el('span', null, el('i', { class: 'tf-line', style: 'background:var(--tf-' + x.farbe + ')' }), x.name))));
    requestAnimationFrame(() => sicher(() => {
      const V = S.flatMap((x) => x.L.map((y) => y.v)); if (V.length < 3) { emptyNote(box, 'Ab drei Schätzungen erscheint der Verlauf.'); return; } const lo = Math.min(...V) - 1, hi = Math.max(...V) + 1, P = plot(box, { h: 160, x: [toDay(von), toDay(X.heute)], y: [lo, hi], ny: 4, yfmt: (v) => nf(v, 0), label: 'VO2max der letzten 26 Wochen' });
      S.forEach((x) => { const L = x.L.map((r) => ({ t: toDay(r.date), v: r.v, date: r.date })), glatt = x.q === 'garmin' ? L : L.map((r, i) => { const F = L.slice(Math.max(0, i - 3), i + 4).map((q) => q.v).sort((a, b) => a - b); return { t: r.t, v: F[F.length >> 1], date: r.date }; }); if (x.q !== 'garmin') L.forEach((r) => svg('circle', { cx: P.xs(r.t), cy: P.ys(r.v), r: 2.2, fill: col(x.farbe), opacity: 0.35 }, P.g)); line(P, glatt, (r) => r.t, (r) => r.v, col(x.farbe), 2.4); x.G = glatt; });
      const E1 = S[0]; hoverTime(box, P, E1.G, (r) => r.t, (r) => tag(r.date), (r) => S.map((x) => { const n = x.G.filter((q) => q.t <= r.t).pop(); return { label: x.name, value: n ? nf(n.v, 1) : '–', color: col(x.farbe) }; }), []);
    }));
    c.append(el('p', { class: 'tf-an-text', text: 'So groß ist dein Motor. Sie steigt vor allem mit Intervallen nahe am Maximum und mit Umfang, über Wochen. ' + (garmin ? 'Garmin schätzt sie aus Puls und Tempo – als Trend gut, als genaue Zahl um einige Prozent daneben.' : 'Dreiklang schätzt sie aus lockeren Einheiten. Sobald Garmin deine Werte liefert, stehen sie hier.') }), quelle('Helgerud et al., Med Sci Sports Exerc 2007' + (garmin ? ' · Engel et al., Eur J Appl Physiol 2025' : '')));
    const b = wissen('vo2max_schaetzung', 'Was die Zahl bewegt'); if (b) c.appendChild(b); return c;
  }
  /* ---------- Schwellen: Laufen, Rad, Schwimmen – je eine Zeile mit Linie, aufklappbar ---------- */
  function linie(R, inv, farbe, min) { // kleine Linie ohne Achsen; min: kleinste Spanne, damit zwei Sekunden Unterschied nicht wie ein Sprung aussehen
    const V = R.filter((x) => x != null); if (V.length < 3) return el('span'); const W = 96, H = 30, mitte = (Math.min(...V) + Math.max(...V)) / 2, sp = Math.max(Math.max(...V) - Math.min(...V), min || 1), lo = mitte - sp / 2, s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-aw-li', 'aria-hidden': 'true' }), y = (v) => { const f = (v - lo) / sp; return 4 + (H - 8) * (inv ? f : 1 - f); }; const P = []; R.forEach((v, i) => { if (v != null) P.push([4 + ((W - 10) * i) / (R.length - 1), y(v)]); });
    svg('path', { d: 'M' + P.map((p) => p.map((q) => q.toFixed(1)).join(',')).join('L'), style: 'stroke:var(--tf-' + farbe + ')' }, s); const e = P[P.length - 1]; svg('circle', { cx: e[0], cy: e[1], r: 3.2, style: 'fill:var(--tf-' + farbe + ')' }, s); return s;
  }
  const am = (d) => ' am ' + tag(d).replace(/\.?$/, '.'); // „am 26. Aug.“, „am 29. Juli.“ – immer mit Punkt am Satzende
  const abschlag = (B, X) => { const w = Math.round((toDay(X.heute) - toDay(B.date)) / DAY / 7); return w > 6 ? ' Mit Abschlag, weil das ' + w + ' Wochen her ist.' : ''; };
  function schwelleDetail(k, X) {
    const J = X.jetzt, a = athlet(), Z = [], zeile = (n, w, t) => Z.push({ name: n, wert: w, text: t }); let satz = '', q = '', mehr = null;
    if (k === 'lauf') {
      const L = J.lauf, B = L.best; if (L.puls) zeile('Aus Puls und Tempo', mmss(L.puls) + ' /km', 'So schnell läufst du bei deinem Schwellenpuls (' + a.vt2_hf + '), berechnet aus ruhigen Stücken der letzten Wochen.');
      if (B) zeile('Aus deiner härtesten Einheit', mmss(B.p) + ' /km', (B.art === 'satz' ? B.text + ' in ' + mmss(B.w) + ' /km' : nf(B.m / 1000, B.m % 1000 ? 1 : 0) + ' km in ' + T.ui.kurz(B.t)) + am(B.date) + ' Hochgerechnet auf eine Stunde.' + abschlag(B, X));
      const vp = +a.vt2_pace_s_km, d = vp ? vp - L.p : 0; if (vp) zeile('In deinem Profil', mmss(vp) + ' /km', Math.abs(d) >= vp * 0.035 ? 'Weicht deutlich ab. Danach richten sich Plan und Zonen – mit einem Test prüfen und im Profil anpassen.' : 'Passt zur Schätzung.');
      satz = 'Das Tempo, das du etwa eine Stunde halten kannst. Je schneller es ist, desto leichter fällt dir dein Renntempo.'; q = 'Riegel, Am Sci 1981'; mehr = ['rennen/ziele', 'Zielzeiten und Lücke ansehen'];
    } else if (k === 'rad') {
      const R = J.rad, kg = +a.gewicht_ref_kg, B = R.best; if (kg) zeile('Pro Kilo', nf(R.w / kg, 2) + ' W/kg', 'Bei deinem Referenzgewicht von ' + nf(kg, kg % 1 ? 1 : 0) + ' kg.'); if (R.puls) zeile('Aus Puls und Watt', Math.round(R.puls) + ' W', 'So viel trittst du bei deinem Schwellenpuls, berechnet aus ruhigen Stücken der letzten Wochen.'); if (B) zeile('Aus deiner Bestleistung', Math.round(B.w) + ' W', (B.art === 'satz' ? B.text + ' mit ' + nf(B.roh) + ' W' : nf(B.roh) + ' W über ' + min(B.s)) + am(B.date) + (B.dazu ? ' Dazu ' + nf(B.dazu.roh) + ' W über ' + min(B.dazu.s) + am(B.dazu.date) + ' Gezählt ist die Mitte aus beidem.' : '') + (R.nurUnten ? ' Das war nicht am Limit und zählt deshalb nicht mit.' : abschlag(B, X))); if (R.cp) zeile('Critical Power', Math.round(R.cp.w) + ' W', 'Dazu ' + nf(R.cp.vorrat, 1) + ' kJ Reserve für kurze harte Stücke (W′).');
      const f = +a.ftp_ref_w; if (f) zeile('In deinem Profil', f + ' W', Math.abs(R.w - f) >= f * 0.05 ? 'Weicht deutlich ab. Ein 20-Minuten-Test schafft Klarheit.' : 'Passt zur Schätzung.'); const u = +a.rad_if_min || 0.65, o = +a.rad_if_max || 0.72; if (f) zeile('Dein Rennkorridor', Math.round(f * u) + '–' + Math.round(f * o) + ' W', Math.round(u * 100) + '–' + Math.round(o * 100) + ' % der FTP in deinem Profil. Auf der langen Distanz entscheidet dann die Aeroposition.');
      satz = 'Die Leistung, die du etwa eine Stunde halten kannst. Liegen die beiden Wege weit auseinander, fehlt ein Test am Limit.'; q = 'Allen & Coggan 2010'; mehr = ['training/rad', 'Alles zum Rad'];
    } else {
      const S = J.schwimmen; S.wege.forEach((w) => zeile(w.art === 'test' ? 'Aus deinem Test' : w.art === 'satz' ? 'Aus deinen Intervallen' : 'Aus zwei Strecken', mmss(w.css) + ' /100 m', w.text + (w.art === 'satz' ? ', mit Aufschlag für die Pausen' : '')));
      const c0 = +a.css_s_100m; if (c0) zeile('In deinem Profil', mmss(c0) + ' /100 m', Math.abs(c0 - S.css) >= 3 ? 'Weicht deutlich ab. 400 m und 200 m auf Zeit schaffen Klarheit.' : 'Passt zur Schätzung.');
      satz = 'Dein Schwellentempo im Wasser. Genauigkeit gerade: ± ' + Math.round(S.spanne) + (Math.round(S.spanne) === 1 ? ' Sekunde.' : ' Sekunden.'); q = 'Wakayoshi et al., Eur J Appl Physiol 1992'; mehr = ['training/schwimmen', 'CSS testen'];
    }
    const U = k === 'css' ? null : J[k]; if (U && U.unsicher) satz = 'Gerade unsicher: Seit Wochen fehlt eine harte Einheit' + (k === 'rad' ? ' auf dem Rad' : ' im Laufen') + '. Der Wert sinkt deshalb langsam, ohne dass du sicher schwächer bist. ' + satz;
    const b = el('button', { type: 'button', class: 'tf-gym-link' }, mehr[1]); b.addEventListener('click', () => T.geh(mehr[0]));
    return el('div', { class: 'tf-aw-sd' }, el('p', { class: 'tf-an-text', text: satz }), el('ul', { class: 'tf-aw-wege' }, ...Z.map((z) => el('li', null, el('span', null, el('b', { text: z.name }), el('small', { text: z.text })), el('b', { class: 'num', text: z.wert })))), quelle(q), b);
  }
  let OFFEN = null;
  function karteSchwellen(X) {
    const J = X.jetzt, L = [['lauf', J.lauf && J.lauf.p, 'lauf'], ['rad', J.rad && J.rad.w, 'rad'], ['css', J.schwimmen && J.schwimmen.css, 'css']].filter((x) => x[1]); if (!L.length) return null;
    const c = kart({ cls: 'tf-an-k tf-aw-s', farbe: 'orange', icon: 'i-gauge', titel: 'Deine Schwellen', sub: 'Geschätzt aus deinen Einheiten, ohne Test' }); c.id = 'aw-schwellen'; const box = el('div', { class: 'tf-aw-sl2' }); c.appendChild(box);
    const malen = () => box.replaceChildren(...L.map(([k, v]) => {
      const D = ADEL[k], g = X.gegen[12] && X.gegen[12][k] != null ? [12, X.gegen[12][k]] : X.gegen[4] && X.gegen[4][k] != null ? [4, X.gegen[4][k]] : null, off = OFFEN === k, klein = g && Math.abs(g[1]) < (k === 'rad' ? 3 : 1), chev = svgIco('i-chev'); chev.classList.add('tf-iv-c');
      const b = el('button', { type: 'button', class: 'tf-aw-sz', 'aria-expanded': String(off), 'data-schwelle': k }, el('span', { class: 'tf-aw-si', style: '--c:var(--tf-' + D.farbe + ')' }, svgIco(D.icon)), el('span', { class: 'tf-aw-sn' }, el('b', { text: D.was }), g ? aenderung(klein ? 0 : g[1], D.inv ? -1 : 1, klein ? stabil(g[0]) : D.d(g[1]) + ' ' + wochen(g[0])) : el('small', { text: 'Vergleich folgt in ein paar Wochen' })), linie(X.reihe.map((r) => r[k]), !!D.inv, D.farbe, D.spanne), el('span', { class: 'tf-aw-sw' }, el('b', { class: 'num', text: D.f(v) }), el('small', { text: D.u })), chev);
      b.addEventListener('click', () => { OFFEN = off ? null : k; malen(); }); return el('div', { class: 'tf-aw-sr' + (off ? ' offen' : '') }, b, off ? schwelleDetail(k, X) : null);
    })); malen(); return c;
  }
  /* ---------- Leistungskurve: beste Watt je Dauer ---------- */
  const DAUER = { 5: '5 s', 30: '30 s', 60: '1 min', 300: '5 min', 600: '10 min', 1200: '20 min', 1800: '30 min', 3600: '60 min' };
  function karteKurve() {
    const L = sicher(() => M().ausdauer.wattKurve(daten()), []) || []; if (L.filter((x) => x.jetzt).length < 4) return null;
    const c = kart({ cls: 'tf-an-k tf-aw-w', farbe: 'orange', icon: 'i-bolt', titel: 'Deine besten Watt', sub: 'Letzte 90 Tage gegen die neun Monate davor' }), box = el('div', { class: 'tf-chart', style: 'min-height:190px' }), J = L.filter((x) => x.jetzt), V = L.filter((x) => x.vor); c.id = 'aw-watt'; c.appendChild(box);
    requestAnimationFrame(() => sicher(() => {
      const hi = Math.max(...L.map((x) => Math.max(x.jetzt || 0, x.vor || 0))) * 1.08, P = plot(box, { h: 190, y: [0, hi], ny: 4, yfmt: (t) => nf(t), xlog: true, x: [L[0].s, L[L.length - 1].s], xtv: L.filter((x) => [5, 60, 300, 1200, 3600].includes(x.s)).map((x) => x.s), xfmt: (s) => DAUER[s], label: 'Beste Leistung je Dauer' });
      if (V.length > 1) line(P, V, (x) => x.s, (x) => x.vor, col('fg3'), 1.8, '4 4'); line(P, J, (x) => x.s, (x) => x.jetzt, col('orange'), 2.6); J.forEach((x) => svg('circle', { cx: P.xs(x.s), cy: P.ys(x.jetzt), r: 3.5, fill: col('orange') }, P.g));
      hoverTime(box, P, J, (x) => x.s, (x) => 'Beste ' + DAUER[x.s], (x) => [{ label: 'Letzte 90 Tage', value: Math.round(x.jetzt) + ' W' + (x.wkg ? ' · ' + nf(x.wkg, 2) + ' W/kg' : ''), color: col('orange') }, { label: 'Davor', value: x.vor ? Math.round(x.vor) + ' W' : '–', color: col('fg3') }], [{ y: (x) => x.jetzt, color: col('orange') }]);
    }));
    c.appendChild(el('div', { class: 'tf-legend' }, el('span', null, el('i', { class: 'tf-line', style: 'background:var(--tf-orange)' }), 'letzte 90 Tage'), V.length > 1 ? el('span', null, el('i', { class: 'tf-dash', style: 'color:var(--tf-fg3)' }), 'neun Monate davor') : null));
    const Z = [5, 60, 300, 1200, 3600].map((s) => J.find((x) => x.s === s)).filter(Boolean), t = el('div', { class: 'tf-aw-wt', role: 'table', 'aria-label': 'Beste Watt je Dauer' });
    t.appendChild(el('div', { role: 'row', class: 'k' }, ...['Dauer', 'Watt', 'W/kg', 'davor'].map((x) => el('span', { role: 'columnheader', text: x })))); Z.forEach((x) => { const b = !!(x.vor && x.jetzt >= x.vor); t.appendChild(el('div', { role: 'row' }, el('span', { role: 'cell', text: DAUER[x.s] }), el('b', { role: 'cell', class: 'num', text: String(Math.round(x.jetzt)) }), el('span', { role: 'cell', class: 'num', text: x.wkg ? nf(x.wkg, 2) : '–' }), el('span', { role: 'cell', class: 'num' + (b ? ' gut' : ''), text: x.vor ? sg(x.jetzt - x.vor) : '–' }))); }); c.appendChild(t);
    const kg = +athlet().gewicht_ref_kg; c.appendChild(el('p', { class: 'tf-caption', text: 'Kurze Dauern zeigen deine Spritzigkeit, 5 Minuten die VO2max, 20 bis 60 Minuten die Schwelle.' + (kg ? ' W/kg mit ' + nf(kg, kg % 1 ? 1 : 0) + ' kg Referenzgewicht.' : '') })); return c;
  }
  // Ohne genug Daten: sagen, was fehlt
  function karteLeer(X) {
    const c = kart({ cls: 'tf-aw', farbe: 'pink', icon: 'i-flame', titel: 'Deine Ausdauer', sub: 'Noch zu wenige Daten für den Ausdauerwert' }); c.id = 'aw-wert'; const da = X ? X.teile.filter((t) => t.p != null).map((t) => t.name) : [];
    c.appendChild(el('p', { class: 'tf-an-text', text: 'Der Wert entsteht aus VO2max, Schwellen, langen Einheiten und regelmäßigem Training. ' + (da.length ? 'Da ist schon: ' + da.join(', ') + '. ' : '') + 'Nach ein paar Läufen und Fahrten mit Puls steht er hier.' })); return c;
  }
  // Oben auf „Deine Entwicklung“
  function seite() { const X = stand(); if (!X) return []; return [hat(X) ? karteWert(X) : karteLeer(X), sicher(() => karteSchwellen(X)), sicher(() => karteVo2(X)), sicher(() => karteKurve())].filter(Boolean); }

  /* ---------- Kurzform: im Training und nach einer Einheit ---------- */
  function kurz() { const X = stand(); if (!hat(X)) return null; const d = X.gegen[4] && X.gegen[4].wert != null ? [4, X.gegen[4].wert] : null; return { wert: Math.round(X.jetzt.wert), stufe: X.stufe, d }; }
  const drei = (X) => [['lauf', X.jetzt.lauf && X.jetzt.lauf.p], ['rad', X.jetzt.rad && X.jetzt.rad.w], ['css', X.jetzt.schwimmen && X.jetzt.schwimmen.css]].filter((x) => x[1]);
  function hubKarte() { // Training: wo du stehst, auf einen Blick
    const X = stand(); if (!hat(X)) return null; const K = kurz(), L = drei(X), c = el('button', { type: 'button', class: 'tf-card tf-aw-hub', id: 'karte-ausdauer', 'aria-label': 'Deine Ausdauer: ' + K.wert + ' von 100, ' + K.stufe + '. Entwicklung ansehen' });
    const v = Math.max(X.jetzt.vo2.lauf || 0, X.jetzt.vo2.rad || 0), Z = L.map(([k, w]) => [ADEL[k].name, ADEL[k].f(w), ADEL[k].u]).concat(v ? [['VO2max', nf(v, 1), '']] : []);
    c.append(el('span', { class: 'tf-aw-hk' }, el('span', { class: 'tf-augenbraue', text: 'Deine Ausdauer' }), svgIco('i-chev')), el('span', { class: 'tf-aw-hz' }, el('b', { class: 'num', text: String(K.wert) }), el('span', null, el('b', { text: K.stufe }), K.d ? aenderung(Math.abs(K.d[1]) < 0.5 ? 0 : K.d[1], 1, Math.abs(K.d[1]) < 0.5 ? stabil(4) : sg(K.d[1]) + ' ' + wochen(4)) : el('small', { text: 'von 100' })), linie(X.reihe.map((r) => r.wert), false, 'pink')),
      el('span', { class: 'tf-aw-h4' }, ...Z.map(([n, w, u]) => el('span', null, el('small', { text: n }), el('b', { class: 'num' }, w, u ? el('i', { text: u }) : null)))));
    c.addEventListener('click', () => T.geh('training/entwicklung')); return c;
  }
  function nachEinheit(E) { // „Dein Ausdauerwert 62“ – und was diese Einheit daran bewegt hat
    const sport = SP[E.B.sport]; if (!sport || E.eigen) return null; const X = stand(); if (!hat(X)) return null; const h = localDate(), alt = E.B.date < plus(h, -45); if (alt) return null;
    const D = sicher(() => M().ausdauer.durch(daten(E.B.date), E.id, E.B.date)), J = X.jetzt, c = kart({ cls: 'tf-an-k tf-aw-n', farbe: 'pink', icon: 'i-flame', titel: 'Deine Ausdauer', sub: X.stufe }); c.id = 'ei-ausdauer';
    const d = D ? D.d : null, satz = d == null ? '' : Math.abs(d) < 0.05 ? 'Diese Einheit hat ihn nicht verschoben. Das ist normal: Er bewegt sich über Wochen.' : (d > 0 ? 'Diese Einheit hat ihn um ' + nf(d, 1) + ' gehoben.' : 'Diese Einheit hat ihn um ' + nf(-d, 1) + ' gesenkt – meist, weil sie neue, etwas schwächere Werte liefert.') + ' Kleine Schritte sind normal, die Richtung über Wochen zählt.';
    const Q = []; if (sport === 'lauf' && J.lauf) Q.push(['Schwellentempo', mmss(J.lauf.p), '/km']); if (sport === 'rad' && J.rad) { Q.push(['FTP, geschätzt', String(Math.round(J.rad.w)), 'W']); if (J.rad.wkg) Q.push(['pro Kilo', nf(J.rad.wkg, 2), 'W/kg']); } if (sport === 'schwimm' && J.schwimmen) Q.push(['CSS, geschätzt', mmss(J.schwimmen.css), '/100 m']); const v = sport === 'rad' ? J.vo2.rad : sport === 'lauf' ? J.vo2.lauf : null; if (v) Q.push(['VO2max', nf(v, 1), '']);
    c.append(el('div', { class: 'tf-ei-zahlen tf-aw-z' }, el('div', null, el('b', { class: 'num', text: String(Math.round(J.wert)) }), el('small', { text: 'von 100' })), ...Q.map(([n, w, u]) => el('div', null, el('b', { class: 'num' }, w, u ? el('span', { class: 'tf-u', text: u }) : null), el('small', { text: n })))), satz ? el('p', { class: 'tf-an-text', text: satz }) : null);
    const b = el('button', { type: 'button', class: 'tf-gym-link', id: 'ei-ausdauer-mehr' }, 'Deine Entwicklung ansehen', svgIco('i-chev')); b.addEventListener('click', () => T.geh('training/entwicklung')); c.appendChild(b); return c;
  }
  window.tfAusdauer = { stand, seite, hubKarte, kurz, nachEinheit, daten, hat };
})();
