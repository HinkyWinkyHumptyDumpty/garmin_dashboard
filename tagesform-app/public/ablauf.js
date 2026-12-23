/* Dreiklang · Version 67 · Coach-Ablauf: drei Fragen zu drei Zeitpunkten
   1. Morgens · „Was trainiere ich heute, und wie hart?“ – die Entscheidung an der Tune-Karte (tfPlan.entscheidung),
      dazu ein Blatt je Messwert der Nacht (HRV, Ruhepuls, Schlaf): dein Wert, dein Normal, 14 Nächte, was er heißt.
   2. Nach der Einheit · der 15-Sekunden-Check: Gefühl (1–10), Kohlenhydrate pro Stunde (Rad ab 90, Laufen ab 75 Minuten,
      wie unter Fueling) und ob etwas wehtut (keiner, leicht, deutlich – und wo). Gespeichert im Rechner-Speicher unter
      „nachher“ ({ <Einheit>: { d, g, s, o, kh, at } }), die Kohlenhydrate wie bisher unter „fueling“. Der Check geht in
      das Fazit der Einheit, in Fueling und in den Wochenrückblick ein. Für Kraft gibt es ihn nicht – dort fragt das Gym.
   3. Montags · „Was ändert sich in der neuen Woche?“ – die letzte Woche in Zahlen und höchstens drei Änderungen, jede
      mit Grund und Weg dorthin. Ersetzt den Bericht (Woche/Monat): Seite heute/woche, sonntags ab 17 Uhr, montags und
      dienstags (bis du ihn geöffnet hast) steht die Karte auf Heute. Sonntags gilt die laufende Woche.
   Nichts davon rechnet neu: Tune, Empfehlung, Fueling, Belastung und Bericht kommen aus den bestehenden Modulen. */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { el, svg, nf, iso, toDay, hmin, col, rowsOf, heute, localDate, DAY, AMPEL, svgIco, monday, kwOf } = T.ui;
  const A = () => dash.app;
  const sicher = (fn, d) => { try { return fn(); } catch (e) { console.error(e); return d === undefined ? null : d; } };
  const plus = (d, n) => iso(+toDay(d) + n * DAY); // toDay liefert ein Datum – erst in eine Zahl, sonst wird aus + ein Text
  const wtag = (d) => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7; // Montag 0 … Sonntag 6
  const coachAn = () => !!(A().coach && A().coach.an());
  const ohne = () => !!A().state.ohne;
  const blatt = (n) => { if (window.tfWissen && tfWissen.blatt) tfWissen.blatt(n); };
  const zu = () => { if (window.tfWissen && tfWissen.schliessen) tfWissen.schliessen(); };
  const dauer = (m) => (m >= 60 ? hmin(Math.round(m) * 60) + ' h' : Math.round(m) + ' min');
  const fokus = () => (window.tfAlltag && window.tfAlltag.modus ? window.tfAlltag.modus() : 'performance');
  const MON_L = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WT_K = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const tagKurz = (d) => +d.slice(8, 10) + '. ' + MON_L[+d.slice(5, 7) - 1];
  const punkt = (ton) => el('i', { class: 'tf-ab-punkt', style: '--c:var(--tf-' + (ton || 'gray') + ')', 'aria-hidden': 'true' });
  function knopf(text, cls, fn, attrs) { const b = el('button', Object.assign({ type: 'button', class: 'tf-btn ' + (cls || '') }, attrs || {}), text); b.addEventListener('click', fn); return b; }

  /* =====================================================================
     1 · Morgens: die Entscheidung
     ===================================================================== */
  function entscheidung() {
    const E = window.tfPlan && tfPlan.entscheidung ? sicher(() => tfPlan.entscheidung()) : null;
    if (E && E.art !== 'ohneplan') return E;
    const H = sicher(heute);
    if (ohne() || fokus() === 'alltag' || !H || !H.empfehlung || H.date !== localDate()) return null; // ohne Plan: was dein Tune hergibt – nur mit Tune von heute
    /* Ohne Plan beantwortet der Tune die Frage: Rahmen, Pulsgrenze, wie hart – vorher stand das in einer eigenen Karte
       („Empfehlung für heute“ unter „Mehr für heute“), jetzt gibt es dafür nur noch diese eine Stelle. Ein Schmerzsignal
       aus dem Check-in steht vorne. */
    const meta = [H.rahmen_min ? String(H.rahmen_min).replace(/\s*locker$/, '') : null, H.zone || null].filter(Boolean);
    const satz = [H.schmerz_hinweis, H.intensitaet, H.aufbau].filter(Boolean).join(' ');
    return { art: 'tune', ton: H.schmerz_hinweis ? 'red' : AMPEL[H.ampel] || 'gray', titel: H.empfehlung, meta, satz, hinweis: 'Mit einem Plan sagt Dreiklang dir jeden Morgen, welche Einheit dran ist.', oeffnen: () => T.geh('training/plan'), planLos: true };
  }
  function entscheidungZeigen() {
    const box = document.getElementById('home-entscheidung'); if (!box) return;
    const d = entscheidung();
    if (!d) { box.hidden = true; box.replaceChildren(); return; }
    box.hidden = false; box.dataset.ton = d.ton || 'gray'; box.dataset.art = d.art;
    const kopf = d.art === 'tune' ? 'Empfehlung für heute' : 'Dein Training heute';
    const meta = (d.art === 'empfehlung' && d.einheit ? ['Geplant: ' + d.einheit] : []).concat(d.meta || []);
    const nb = (t) => String(t).replace(/(\d) (min|h|km|m|bpm|W|%|s|g)(?=[\s.,;:·–)]|$)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2'); // Version 68: Zahl und Einheit bleiben zusammen („50 min“ nicht über zwei Zeilen)
    const teile = [el('span', { class: 'tf-hero-ent-k', text: kopf }), el('b', { class: 'tf-hero-ent-t' }, punkt(d.ton), el('span', { text: d.titel })),
      meta.length ? el('small', { class: 'tf-hero-ent-m', text: nb(meta.join(' · ')) }) : null,
      d.vorschlag ? el('small', { class: 'tf-hero-ent-m tf-hero-ent-v', text: nb(d.vorschlag) }) : null, // „Leichter: 40 statt 50 min“
      d.satz ? el('span', { class: 'tf-hero-ent-s', text: nb(d.satz) }) : null,
      d.weitere && d.weitere.length ? el('span', { class: 'tf-hero-ent-w', text: 'Außerdem: ' + d.weitere.join(' · ') }) : null,
      d.hinweis ? el('span', { class: 'tf-hero-ent-w', text: d.hinweis }) : null];
    const haupt = d.oeffnen ? el('button', { type: 'button', class: 'tf-hero-ent-b', id: 'home-entscheidung-b', 'aria-label': d.titel + ' – ' + (d.planLos ? 'Plan erstellen' : 'Einheit öffnen') }, ...teile, svgIco('i-chev'))
      : el('div', { class: 'tf-hero-ent-b' }, ...teile);
    if (d.oeffnen) { haupt.lastChild.classList.add('tf-chev'); haupt.addEventListener('click', d.oeffnen); }
    const akt = el('div', { class: 'tf-hero-ent-a' });
    if (d.statt && !coachAn()) akt.appendChild(knopf(d.statt.text, 'tf-btn-klein tf-btn-primary', d.statt.fn, { id: 'home-statt' })); // Version 68: Schmerz nach dem Laufen – mit einem Tipp Rad oder Schwimmen
    if (d.anpassen && !coachAn()) akt.appendChild(knopf('Anpassen', 'tf-btn-klein', d.anpassen, { id: 'home-anpassen' }));
    if (d.planLos && !coachAn()) akt.appendChild(knopf('Plan erstellen', 'tf-btn-klein', () => T.geh('training/plan')));
    box.replaceChildren(haupt, akt.childElementCount ? akt : '');
  }

  /* Messwerte der Nacht: ein Tipp öffnet ein Blatt mit deinem Wert, deinem Normal und den letzten 14 Nächten */
  const MW = {
    hrv: { name: 'HRV', lang: 'Herzfrequenzvariabilität in der Nacht', u: 'ms', ziel: 'gesundheit/hrv', mehr: 'HRV im Verlauf',
      text: 'Die HRV zeigt, wie viel Spielraum dein Nervensystem gerade hat. Liegt sie unter deinem Normalbereich, ist dein Körper noch mit Erholung beschäftigt – dann lieber locker. Einzelne Nächte schwanken; wichtig ist, ob es mehrere Tage so bleibt.' },
    rhr: { name: 'Ruhepuls', lang: 'Herzschläge pro Minute in der Nacht', u: 'bpm', ziel: 'gesundheit/puls', mehr: 'Ruhepuls im Verlauf',
      text: 'Der Ruhepuls steigt, wenn dein Körper mehr arbeiten muss – nach harten Tagen, bei Stress, Hitze oder einem beginnenden Infekt. Ein paar Schläge über deinem Normal sind ein Hinweis, kein Urteil.' },
    schlaf: { name: 'Schlaf', lang: 'Wie lange du geschlafen hast – gegen deinen Bedarf', u: 'h', ziel: 'gesundheit/schlaf', mehr: 'Schlaf im Verlauf',
      text: 'Zu wenig Schlaf bremst Erholung und Leistung am nächsten Tag. Eine kurze Nacht ist kein Drama – gleich sie mit einer frühen nächsten aus. Mehrere kurze Nächte hintereinander zählen.' },
  };
  function messwertLage(k, e) { // → { wert, wertTxt, lo, hi, lage: 'unter'|'im'|'ueber'|null, satz }
    if (!e) return null;
    if (k === 'schlaf') {
      const h = +e.schlaf_h || null, b = +e.bedarf_h || null; if (!h) return null;
      const pct = b ? Math.round((100 * h) / b) : null;
      return { wert: h, wertTxt: hmin(h * 3600), lo: b, hi: null, lage: pct == null ? null : pct < 85 ? 'unter' : 'im',
        satz: pct == null ? 'Dein Schlafbedarf entsteht noch.' : pct >= 100 ? 'Du hast deinen Bedarf (' + hmin(b * 3600) + ' h) gedeckt.' : pct >= 85 ? 'Knapp unter deinem Bedarf (' + hmin(b * 3600) + ' h) – ' + pct + ' %.' : 'Deutlich unter deinem Bedarf (' + hmin(b * 3600) + ' h) – ' + pct + ' %.' };
    }
    const ersatz = k === 'hrv' && e.hrv == null && e.hrv_ersatz && e.hrv7 != null;
    const w = k === 'hrv' ? (ersatz ? +e.hrv7 : +e.hrv || null) : +e.rhr || null, lo = +e[k + '_lo'] || null, hi = +e[k + '_hi'] || null;
    if (!w) return null;
    const lage = lo == null || hi == null ? null : w < lo ? 'unter' : w > hi ? 'ueber' : 'im';
    const n = (x) => (k === 'hrv' ? nf(x, Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1) : nf(x, 0)); // 64 statt 64,0 – 63,7 bleibt
    const bereich = lo != null ? n(lo) + '–' + n(hi) + ' ' + MW[k].u : null;
    const satz = lage == null ? 'Dein Normalbereich entsteht noch – nach etwa zwei Wochen mit Werten.'
      : lage === 'im' ? 'Im Normalbereich (' + bereich + ').'
        : k === 'hrv' ? (lage === 'unter' ? 'Unter deinem Normalbereich (' + bereich + ').' : 'Über deinem Normalbereich (' + bereich + ').')
          : (lage === 'ueber' ? 'Über deinem Normalbereich (' + bereich + ') – dein Körper arbeitet mehr als sonst.' : 'Unter deinem Normalbereich (' + bereich + ').');
    return { wert: w, wertTxt: n(w), lo, hi, lage, satz: (ersatz ? 'Die HRV der Nacht fehlt – das ist der Schnitt der letzten 7 Tage. ' : '') + satz };
  }
  function messwertChart(k, L, tag) { // 14 Nächte: Balken, heute in Pink; der Normalbereich (HRV, Ruhepuls) oder der Bedarf (Schlaf) als ruhige Fläche
    const W = 320, H = 120, unten = 18, oben = 8, n = 14;
    const tage = []; for (let i = n - 1; i >= 0; i--) tage.push(plus(tag, -i));
    const by = new Map(L.map((r) => [r.date, r]));
    const wert = (r) => (!r ? null : k === 'schlaf' ? +r.schlaf_h || null : k === 'hrv' ? +r.hrv || null : +r.rhr || null);
    const V = tage.map((d) => wert(by.get(d))), alle = V.filter((x) => x != null);
    if (alle.length < 2) return null;
    const ref = by.get(tag) || L[L.length - 1] || {};
    const lo = k === 'schlaf' ? +ref.bedarf_h || null : +ref[k + '_lo'] || null, hi = k === 'schlaf' ? null : +ref[k + '_hi'] || null;
    let min = Math.min(...alle, lo || Infinity), max = Math.max(...alle, hi || lo || -Infinity);
    if (k === 'schlaf') min = 0; else { const sp = (max - min) || 1; min = Math.max(0, min - sp * 0.4); max += sp * 0.15; }
    const y = (v) => oben + (H - unten - oben) * (1 - (v - min) / ((max - min) || 1)), bw = W / n;
    const s = svg('svg', { class: 'tf-mw-chart', viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img', 'aria-label': MW[k].name + ' der letzten 14 Nächte' });
    if (lo != null && hi != null) svg('rect', { x: 0, y: y(hi), width: W, height: Math.max(2, y(lo) - y(hi)), rx: 4, fill: col('fill2') }, s);
    if (k === 'schlaf' && lo) svg('line', { x1: 0, x2: W, y1: y(lo), y2: y(lo), stroke: col('fg3'), 'stroke-width': 1, 'stroke-dasharray': '3 4' }, s);
    V.forEach((v, i) => {
      if (v == null) return;
      const x = i * bw + bw * 0.22, w = bw * 0.56, jetzt = tage[i] === tag, top = y(v);
      svg('rect', { x, y: top, width: w, height: Math.max(2, H - unten - top), rx: Math.min(4, w / 2), fill: jetzt ? col('pink') : col('fg3'), opacity: jetzt ? 1 : 0.55 }, s);
    });
    [0, 7, 13].forEach((i) => { const t = svg('text', { x: i === 13 ? W - 2 : i * bw + bw / 2, y: H - 4, 'text-anchor': i === 13 ? 'end' : 'middle', class: 'tf-tick' }, s); t.textContent = i === 13 ? 'heute' : WT_K[wtag(tage[i])]; });
    return s;
  }
  function messwertBlatt(k) {
    if (ohne()) { T.geh('gesundheit/checkin'); return; }
    const M = MW[k]; if (!M) return;
    const E = (rowsOf('erholung') || []).filter((r) => r && r.date).sort((a, b) => (a.date < b.date ? -1 : 1)), Hh = sicher(heute);
    const tag = Hh && Hh.date ? Hh.date : (E.length ? E[E.length - 1].date : localDate()), e = E.find((r) => r.date === tag) || null;
    const lage = messwertLage(k, e), chart = sicher(() => messwertChart(k, E.filter((r) => r.date > plus(tag, -14) && r.date <= tag), tag));
    const box = el('div', { class: 'tf-mw' });
    box.append(el('h2', { class: 'tf-blatt-titel', id: 'sheet-titel', text: M.name }), el('p', { class: 'tf-blatt-sub', text: M.lang + (tag !== localDate() ? ' · Stand ' + tagKurz(tag) : '') }));
    if (lage) box.append(el('div', { class: 'tf-mw-zahl' }, el('b', { class: 'num', text: lage.wertTxt }), el('span', { class: 'tf-u', text: M.u }), lage.lage ? punkt(lage.lage === 'im' ? 'green' : 'yellow') : null),
      el('p', { class: 'tf-mw-lage', text: lage.satz }));
    else box.append(el('p', { class: 'tf-mw-lage', text: 'Für diese Nacht gibt es keinen Wert – vielleicht hat die Uhr nicht gemessen oder die Daten kommen noch.' }));
    if (chart) box.append(el('figure', { class: 'tf-mw-fig' }, chart, el('figcaption', { class: 'tf-caption', text: k === 'schlaf' ? 'Gestrichelt: dein Bedarf' : 'Graue Fläche: dein Normalbereich' })));
    box.append(el('p', { class: 'tf-mw-text', text: M.text }));
    const akt = el('div', { class: 'tf-form-actions' }, knopf(M.mehr, 'tf-btn-primary', () => { zu(); T.geh(M.ziel); }));
    box.append(akt);
    blatt(box);
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('#home-hero [data-messwert]'); if (b) { ev.preventDefault(); messwertBlatt(b.dataset.messwert); } });

  /* =====================================================================
     2 · Nach der Einheit: der 15-Sekunden-Check
     ===================================================================== */
  const SPORT_OK = { run: ['Laufen', 'i-run', 'mint'], bike: ['Rad', 'i-bike', 'orange'], swim: ['Schwimmen', 'i-swim', 'blue'] };
  const RPE_TXT = { 1: 'sehr leicht', 2: 'leicht', 3: 'moderat', 4: 'etwas hart', 5: 'hart', 6: 'hart', 7: 'sehr hart', 8: 'sehr hart', 9: 'fast maximal', 10: 'maximal' }; // dieselben Worte wie im Gym
  const ORTE = [['schienbein', 'Schienbein'], ['knie', 'Knie'], ['achilles', 'Achillessehne'], ['fuss', 'Fuß'], ['huefte', 'Hüfte'], ['ruecken', 'Rücken'], ['schulter', 'Schulter'], ['sonstiges', 'Woanders']];
  const ORT_NAME = Object.fromEntries(ORTE);
  const SCHMERZ = ['kein Schmerz', 'leichter Schmerz', 'deutlicher Schmerz'];
  const KH_STUFEN = [0, 30, 45, 60, 75, 90, 105, 120];
  const khNoetig = (b) => (b.sport === 'bike' && +b.min >= 90) || (b.sport === 'run' && +b.min >= 75); // wie unter Fueling
  const nachherAlle = () => { const n = (A().state.rechner || {}).nachher; return n && typeof n === 'object' && !Array.isArray(n) ? n : {}; };
  const nachherVon = (id) => nachherAlle()[String(id)] || null;
  function offeneChecks() { // Rad, Laufen, Schwimmen ab 20 Minuten von heute und gestern, noch ohne Check
    if (coachAn() || ohne()) return [];
    const h = localDate(), ab = plus(h, -1), N = nachherAlle();
    return (rowsOf('belastung') || []).filter((b) => b && !b.eigen && SPORT_OK[b.sport] && (+b.min || 0) >= 20 && b.date >= ab && b.date <= h && !N[String(b.id)])
      .sort((x, y) => (x.date === y.date ? (String(y.id) > String(x.id) ? 1 : -1) : x.date < y.date ? 1 : -1));
  }
  async function nachherSetzen(id, x) {
    const k = Object.assign({}, nachherAlle()); k[String(id)] = x;
    const ids = Object.keys(k).sort((a, b) => (String(k[a].d || '') < String(k[b].d || '') ? -1 : 1)); // höchstens 120 – die ältesten gehen
    while (ids.length > 120) delete k[ids.shift()];
    A().setRechner(Object.assign({}, A().state.rechner || {}, { nachher: k }));
    await A().api('POST', '/api/rechner', { nachher: k });
  }
  const bName = (b) => { const E = window.tfEinheit && window.tfEinheit.holen ? sicher(() => window.tfEinheit.holen(b.id)) : null; return (E && E.G && E.G.name) || b.name || SPORT_OK[b.sport][0]; };
  const bZeile = (b) => [bName(b), dauer(+b.min || 0), +b.km ? nf(+b.km, 1) + ' km' : null, b.date !== localDate() ? 'gestern' : null].filter(Boolean).join(' · ');
  function nachherKarte() {
    const box = document.getElementById('home-nachher'); if (!box) return;
    const L = offeneChecks(); if (!L.length) { box.replaceChildren(); return; }
    const b = L[0], S = SPORT_OK[b.sport];
    const c = el('article', { class: 'tf-card tf-nachher', id: 'karte-nachher', 'data-id': String(b.id) },
      el('div', { class: 'tf-nachher-k' }, el('span', { class: 'tf-zeile-ico tf-sport', style: '--c:var(--tf-' + S[2] + ')' }, svgIco(S[1])),
        el('span', { class: 'tf-nachher-t' }, el('b', { text: 'Wie lief’s?' }), el('small', { text: bZeile(b) }))),
      el('p', { class: 'tf-nachher-p', text: (khNoetig(b) ? 'Drei Antworten, 15 Sekunden: wie hart, wie viele Kohlenhydrate, ob etwas wehtut.' : 'Zwei Antworten, 10 Sekunden: wie hart und ob etwas wehtut.') + ' Damit weiß Dreiklang, wie die Einheit für dich war.' }),
      el('div', { class: 'tf-nachher-a' }, knopf('Einchecken', 'tf-btn-primary', () => nachherBlatt(b), { id: 'nachher-los' }),
        knopf('Nicht jetzt', 'tf-btn-plain', async () => { c.remove(); try { await nachherSetzen(b.id, { d: b.date, skip: 1 }); } catch (e) { /* bleibt auf diesem Gerät */ } T.neu(); }, { id: 'nachher-spaeter' })),
      L.length > 1 ? el('p', { class: 'tf-caption tf-nachher-mehr', text: L.length === 2 ? 'Danach noch eine weitere Einheit.' : 'Danach noch ' + (L.length - 1) + ' weitere Einheiten.' } ) : null);
    box.replaceChildren(c);
  }
  function nachherBlatt(b) {
    const S = SPORT_OK[b.sport], alt = nachherVon(b.id) || {}, kh = khNoetig(b), a = (rowsOf('athlet') || [])[0] || {};
    const FU = (rowsOf('fueling') || []).find((f) => String(f.id) === String(b.id));
    const st = { g: +alt.g || null, s: alt.s != null ? +alt.s : null, o: alt.o || null, kh: alt.kh != null ? +alt.kh : FU && FU.g_h != null ? +FU.g_h : null };
    const E = window.tfEinheit && window.tfEinheit.holen ? sicher(() => window.tfEinheit.holen(b.id)) : null, geplant = E && E.plan && E.plan.e ? E.plan.e.titel : null;
    const box = el('form', { class: 'tf-nh', id: 'nachher-form', novalidate: true });
    box.append(el('h2', { class: 'tf-blatt-titel', id: 'sheet-titel', text: 'Wie lief’s?' }), el('p', { class: 'tf-blatt-sub' }, el('span', { class: 'tf-zeile-ico tf-sport', style: '--c:var(--tf-' + S[2] + ')' }, svgIco(S[1])), el('span', { text: bZeile(b) })));
    // 1 · Gefühl
    const rpeWort = el('p', { class: 'tf-nh-wort', id: 'nachher-rpe-wort', text: st.g ? st.g + ' – ' + RPE_TXT[st.g] : 'Tippe eine Zahl an' });
    const rpe = el('div', { class: 'tf-nh-rpe', role: 'group', 'aria-label': 'Anstrengung von 1 bis 10' });
    for (let i = 1; i <= 10; i++) {
      const k = el('button', { type: 'button', class: 'num', 'data-rpe': String(i), 'aria-pressed': String(st.g === i), 'aria-label': i + ' – ' + RPE_TXT[i] }, String(i));
      k.addEventListener('click', () => { st.g = i; [...rpe.children].forEach((x) => x.setAttribute('aria-pressed', String(x === k))); rpeWort.textContent = i + ' – ' + RPE_TXT[i]; });
      rpe.appendChild(k);
    }
    box.append(el('section', { class: 'tf-nh-teil' }, el('h3', { text: 'Wie anstrengend war es?' }), rpe, rpeWort,
      geplant ? el('p', { class: 'tf-caption', text: 'Geplant war: ' + geplant + (+b.if ? ' · gemessen: ' + (b.if < 0.75 ? 'locker' : b.if < 0.85 ? 'mittel' : 'hart') + ' (IF ' + nf(+b.if, 2) + ')' : '') } ) : null)); // Plan und Messung neben dem Gefühl – ehrlich einschätzen
    // 2 · Kohlenhydrate (nur lange Rad- und Laufeinheiten)
    let khInfo = null;
    if (kh) {
      const [lo, hi] = b.sport === 'bike' ? [+a.kh_g_h_min || null, +a.kh_g_h_max || null] : [60, 90];
      khInfo = el('p', { class: 'tf-caption', id: 'nachher-kh-info' });
      const ueben = b.sport === 'bike' && window.tfPlan && tfPlan.darmZiel ? sicher(() => tfPlan.darmZiel()) : null; // Version 68: Übungsziel aus Fueling
      const khText = () => { khInfo.textContent = (st.kh == null ? '' : 'Das sind etwa ' + Math.round((st.kh * (+b.min || 0)) / 60) + ' g in ' + dauer(+b.min || 0) + '. ') + (ueben ? 'Dein Übungsziel: ' + ueben + ' g pro Stunde' + (lo && hi ? ' (im Rennen ' + lo + '–' + hi + ').' : '.') : lo && hi ? 'Dein Ziel: ' + lo + '–' + hi + ' g pro Stunde.' : ''); };
      const chips = el('div', { class: 'tf-chipset tf-nh-kh', role: 'group', 'aria-label': 'Kohlenhydrate pro Stunde' });
      KH_STUFEN.forEach((g) => {
        const k = el('button', { type: 'button', 'data-kh': String(g), 'aria-pressed': String(st.kh === g) }, g + (g === 120 ? '+' : ''));
        k.addEventListener('click', () => { st.kh = st.kh === g ? null : g; [...chips.children].forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.kh === st.kh))); khText(); });
        chips.appendChild(k);
      });
      khText();
      box.append(el('section', { class: 'tf-nh-teil' }, el('h3', null, 'Kohlenhydrate pro Stunde ', el('span', { class: 'tf-u', text: 'g/h' })), chips, khInfo));
    }
    // 3 · Schmerz
    const orte = el('div', { class: 'tf-chipset tf-nh-orte', role: 'group', 'aria-label': 'Wo tut es weh?' });
    const warn = el('p', { class: 'tf-nh-warn', id: 'nachher-warn', hidden: true });
    const wehSeg = el('div', { class: 'tf-seg tf-nh-weh', role: 'group', 'aria-label': 'Tut etwas weh?' });
    const zeigOrte = () => {
      orte.hidden = !(st.s >= 1);
      warn.hidden = !(st.s === 2);
      warn.textContent = b.sport === 'run' ? 'Dreiklang plant die nächsten zwei Tage vorsichtiger: kein Lauf, wenn es geht Rad oder Schwimmen. Wird der Schmerz stärker oder ist er morgen früh noch da: ärztlich abklären.'
        : 'Dreiklang plant die nächsten zwei Tage vorsichtiger, wo die Stelle belastet wird. Ist der Schmerz morgen früh noch da: ärztlich abklären.';
    };
    [['Nein', 0], ['Leicht', 1], ['Deutlich', 2]].forEach(([t, v]) => {
      const k = el('button', { type: 'button', 'data-weh': String(v), 'aria-pressed': String(st.s === v) }, t);
      k.addEventListener('click', () => { st.s = v; if (!v) st.o = null; [...wehSeg.children].forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.weh === v))); [...orte.children].forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ort === st.o))); zeigOrte(); });
      wehSeg.appendChild(k);
    });
    ORTE.forEach(([id, name]) => {
      const k = el('button', { type: 'button', 'data-ort': id, 'aria-pressed': String(st.o === id) }, name);
      k.addEventListener('click', () => { st.o = st.o === id ? null : id; [...orte.children].forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ort === st.o))); });
      orte.appendChild(k);
    });
    zeigOrte();
    box.append(el('section', { class: 'tf-nh-teil' }, el('h3', { text: 'Tut etwas weh?' }), wehSeg, orte, warn));
    // Speichern
    const msg = el('p', { class: 'tf-form-msg', role: 'status', id: 'nachher-msg' });
    const los = el('button', { type: 'submit', class: 'tf-btn tf-btn-primary tf-btn-wide', id: 'nachher-speichern' }, 'Speichern');
    box.append(el('div', { class: 'tf-form-actions tf-nh-fuss' }, los), msg);
    box.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (st.g == null && st.s == null && st.kh == null) { T.ui.setMsg(msg, 'Tippe mindestens eine Antwort an.', true); return; }
      const x = { d: b.date, at: new Date().toISOString(), sp: b.sport }; // Version 68: sp – welche Sportart (für den Schmerz am nächsten Morgen)
      if (st.g != null) x.g = st.g;
      if (st.s != null) x.s = st.s;
      if (st.s >= 1 && st.o) x.o = st.o;
      if (st.kh != null) x.kh = st.kh;
      los.disabled = true;
      try {
        await nachherSetzen(b.id, x);
        if (st.kh != null) { // wie unter Training › Fueling: Gramm der ganzen Einheit
          const g = Math.round((st.kh * (+b.min || 0)) / 60);
          await A().api('POST', '/api/fueling', { id: String(b.id), kh_g: g });
          A().patch('fueling_log', (A().raw('fueling_log') || []).filter((r) => String(r.id) !== String(b.id)).concat([{ id: String(b.id), kh_g: g }]));
        }
        T.neu(); if (!ergebnisBlatt(b.id)) { zu(); A().toast('Gespeichert – danke'); } // Version 71: gleich das Ergebnis – dafür hast du geantwortet
      } catch (e) { los.disabled = false; T.ui.setMsg(msg, e && e.offline ? 'Ohne Netz geht das gerade nicht.' : (e && e.message) || 'Das hat nicht geklappt – bitte noch einmal versuchen.', true); }
    });
    blatt(box);
  }
  /* Version 71: Nach dem Check steht im selben Blatt, was die Einheit war – das Urteil und bis zu drei Antworten, jede führt ins Kapitel
     der Analyse. Fehlt der Verlauf noch, erscheint es, sobald er geladen ist. */
  function ergebnisBlatt(id, wieder) {
    const EI = window.tfEinheit; if (!EI || !EI.ergebnis || /^(heute\/einheit|training\/buch)\/./.test(T.route() || '')) return false; // in der Analyse selbst steht alles schon da
    const box = el('div', { class: 'tf-nh tf-nh-erg', id: 'nachher-ergebnis' }), R = sicher(() => EI.ergebnis(id, () => { if (document.getElementById('nachher-ergebnis')) ergebnisBlatt(id, true); })); if (!R || (!R.L.length && !R.laedt)) return false;
    const farbe = { gut: 'green', hinweis: 'yellow', achtung: 'orange' }[R.u.ton] || 'gray', auf = (kap, sprung) => { zu(); EI.oeffne(id, kap, sprung); };
    box.append(el('div', null, el('small', { class: 'tf-augenbraue', text: 'Gespeichert' }), el('h2', { class: 'tf-blatt-titel', id: 'sheet-titel', text: R.E.titel })), el('p', { class: 'tf-an-u' }, el('i', { class: 'tf-an-p', style: 'background:var(--tf-' + farbe + ')', 'aria-hidden': 'true' }), el('b', { text: R.u.titel }), R.u.text ? el('span', { text: R.u.text }) : null));
    if (+(nachherVon(id) || {}).s === 2) box.append(el('p', { class: 'tf-nh-warn', text: 'Du hast deutlichen Schmerz notiert. Dreiklang plant die nächsten zwei Tage vorsichtiger. Ist er morgen früh noch da oder wird er stärker: ärztlich abklären.' }));
    const L = el('div', { class: 'tf-an-l' }); R.L.slice(0, 3).forEach((x) => { const b = el('button', { type: 'button', class: 'tf-an-z' }, el('span', { class: 'tf-an-f' }, el('i', { class: 'tf-an-p', style: 'background:var(--tf-' + ({ gut: 'green', hinweis: 'yellow', achtung: 'orange' }[x.ton] || 'gray') + ')', 'aria-hidden': 'true' }), x.frage), el('b', { text: x.titel }), x.text ? el('small', { text: x.text }) : null, svgIco('i-chev')); b.addEventListener('click', () => auf(x.kap, x.sprung)); L.appendChild(b); });
    if (R.laedt) L.appendChild(el('p', { class: 'tf-caption', text: 'Der Verlauf wird noch geladen …' })); const ganz = el('button', { type: 'button', class: 'tf-btn tf-btn-primary tf-btn-wide', id: 'nachher-analyse' }, 'Ganze Analyse'), fertig = el('button', { type: 'button', class: 'tf-btn tf-btn-plain tf-btn-wide', id: 'nachher-fertig' }, 'Fertig');
    ganz.addEventListener('click', () => auf('ueberblick')); fertig.addEventListener('click', zu); box.append(L, el('div', { class: 'tf-form-actions tf-nh-fuss' }, ganz, fertig));
    if (wieder) { const alt = document.getElementById('nachher-ergebnis'); if (alt) alt.replaceWith(box); } else blatt(box); return true;
  }
  // Für die Analyse einer Einheit: dein Eindruck in einem Satz (einheit.js)
  function nachherSatz(id) {
    const x = nachherVon(id); if (!x || x.skip) return null;
    const t = [x.g ? 'Gefühl ' + x.g + ' von 10 (' + RPE_TXT[x.g] + ')' : null, x.kh != null ? x.kh + ' g Kohlenhydrate pro Stunde' : null,
      x.s != null ? (x.s ? SCHMERZ[x.s] + (x.o ? ' (' + ORT_NAME[x.o] + ')' : '') : 'kein Schmerz') : null].filter(Boolean);
    return t.length ? 'Dein Eindruck: ' + t.join(' · ') + '.' : null;
  }

  /* =====================================================================
     3 · Montags: Wochenrückblick – „Was ändert sich in der neuen Woche?“
     ===================================================================== */
  function zeitraum() { // sonntags die laufende Woche, sonst die letzte; neu = Montag der Woche, für die die Änderungen gelten
    const h = localDate(), mo = monday(h), so = wtag(h) === 6, von = so ? mo : plus(mo, -7);
    return { von, bis: plus(von, 6), neu: plus(von, 7), sonntag: so, kw: kwOf(von) };
  }
  const spanne = (Z) => +Z.von.slice(8, 10) + '.' + (Z.von.slice(5, 7) === Z.bis.slice(5, 7) ? '' : ' ' + MON_L[+Z.von.slice(5, 7) - 1]) + '–' + +Z.bis.slice(8, 10) + '. ' + MON_L[+Z.bis.slice(5, 7) - 1];
  function rueckblick() {
    const Z = zeitraum(), B = window.tfAlltag && window.tfAlltag.bericht ? sicher(() => window.tfAlltag.bericht('woche', Z.von)) : null;
    if (!B) return null;
    const inZ = (d) => !!d && d >= Z.von && d <= Z.bis;
    const U = (rowsOf('belastung') || []).filter((b) => b && !b.eigen), bel = new Map(U.map((b) => [String(b.id), b]));
    const km = (von, bis) => U.filter((b) => b.sport === 'run' && b.date >= von && b.date <= bis).reduce((s, b) => s + (+b.km || 0), 0);
    const lauf = km(Z.von, Z.bis), lauf3 = [1, 2, 3].map((i) => km(plus(Z.von, -7 * i), plus(Z.bis, -7 * i))), lauf3s = lauf3.reduce((s, x) => s + x, 0) / 3;
    const laufSprung = lauf3s >= 5 && lauf > lauf3s * 1.1 ? Math.round((lauf / lauf3s - 1) * 100) : null;
    const FU = (rowsOf('fueling') || []).filter((f) => inZ(f.date));
    const fuGh = FU.filter((f) => f.g_h != null), fuSchnitt = fuGh.length ? Math.round(fuGh.reduce((s, f) => s + f.g_h, 0) / fuGh.length) : null;
    const N = Object.entries(nachherAlle()).filter(([, x]) => x && !x.skip && inZ(x.d));
    const weh = N.filter(([, x]) => x.s >= 1).map(([id, x]) => ({ d: x.d, s: x.s, o: x.o || null, sport: (bel.get(id) || {}).sport || null, quelle: 'nachher' }));
    (A().raw('checkins') || []).filter((c) => c && inZ(c.date) && +c.schmerz >= 3).forEach((c) => weh.push({ d: c.date, s: +c.schmerz >= 6 ? 2 : 1, o: c.schmerz_ort || null, sport: null, quelle: 'checkin' }));
    const BEIN = ['schienbein', 'knie', 'achilles', 'fuss', 'huefte'];
    const wehLauf = weh.filter((w) => w.sport === 'run' || (w.quelle === 'checkin' && BEIN.includes(w.o)));
    const hartLocker = N.filter(([id, x]) => x.g >= 7 && bel.get(id) && +bel.get(id).if > 0 && +bel.get(id).if < 0.75);
    const PD = rowsOf('pmc_disziplin') || [], ac = PD.length && PD[PD.length - 1].acwr != null ? +PD[PD.length - 1].acwr : null;
    const V = window.tfPlan && tfPlan.wocheVorschau ? sicher(() => tfPlan.wocheVorschau(Z.neu)) : null;
    const R = { Z, B, lauf, lauf3s, laufSprung, FU, fuSchnitt, weh, wehLauf, hartLocker, ac, V, checks: N.length };
    R.aend = aenderungen(R);
    return R;
  }
  const ortListe = (L) => { const c = {}; L.forEach((w) => { if (w.o) c[w.o] = (c[w.o] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([o]) => ORT_NAME[o] || o); };
  function aenderungen(R) { // höchstens drei, das Wichtigste zuerst – jede mit Grund und Weg dorthin
    const L = [], B = R.B, wann = R.Z.sonntag ? 'Ab Montag' : 'Diese Woche';
    if (R.wehLauf.length >= 2 || R.wehLauf.some((w) => w.s === 2)) {
      const o = ortListe(R.wehLauf);
      L.push({ id: 'schmerz-lauf', ton: 'red', titel: 'Laufumfang nicht steigern', ziel: 'training/laufen', aktion: { art: 'lauf', frage: 'Alle Läufe der Woche leichter?' },
        text: (o.length ? o.slice(0, 2).join(' und ') : 'Schmerz') + ' ' + R.wehLauf.length + '× in der Woche. ' + wann + ' höchstens so viele Laufkilometer wie zuletzt (' + nf(R.lauf, 1) + ' km). Wird es beim Laufen stärker oder ist es morgens noch da: Laufen pausieren und ärztlich abklären.' });
    } else if (R.weh.length >= 2) {
      const o = ortListe(R.weh);
      L.push({ id: 'schmerz', ton: 'yellow', titel: 'Schmerz im Blick behalten', ziel: 'gesundheit/checkin',
        text: (o.length ? o.slice(0, 2).join(' und ') : 'Schmerz') + ' ' + R.weh.length + '× in der Woche. Trag ihn morgens im Check-in ein, dann passt Dreiklang die Einheiten an. Bleibt er: ärztlich abklären.' });
    }
    const unter = R.FU.filter((f) => f.lage === 'unter').sort((a, b) => b.min - a.min)[0];
    const DS = unter && unter.sport === 'bike' ? darmVorschlag() : null; // Version 68: das nächste Übungsziel zum Übernehmen
    if (unter) L.push({ id: 'fueling', ton: 'yellow', titel: 'Mehr Kohlenhydrate auf langen Einheiten', ziel: 'training/fueling', aktion: DS && DS.ziel ? { darm: DS.ziel, frage: 'Übungsziel ' + DS.ziel + ' g pro Stunde?' } : null,
      text: 'Zuletzt ' + unter.g_h + ' g pro Stunde (' + unter.sportart + ', ' + unter.dauer + '), dein Ziel sind ' + unter.ziel + '. Leg vorher fest, was du isst und trinkst – der Darm gewöhnt sich mit Übung an mehr.' + (DS && DS.ziel ? ' Nächstes Übungsziel: ' + DS.ziel + ' g pro Stunde.' : '') });
    const fehlt = R.FU.filter((f) => f.lage === 'fehlt');
    if (fehlt.length) L.push({ id: 'fueling-fehlt', ton: 'gray', titel: 'Kohlenhydrate eintragen', ziel: 'training/fueling',
      text: (fehlt.length === 1 ? 'Bei einer langen Einheit' : 'Bei ' + fehlt.length + ' langen Einheiten') + ' fehlt die Angabe. Ohne Zahl kann Dreiklang deine Verpflegung fürs Rennen nicht prüfen – am schnellsten im Check direkt nach der Einheit.' });
    if ((R.ac != null && R.ac > 1.3) || (R.laufSprung != null && R.laufSprung > 15)) L.push({ id: 'sprung', ton: R.ac != null && R.ac > 1.5 ? 'red' : 'yellow', titel: 'Nicht weiter steigern', ziel: 'training/form', aktion: { art: 'hart', frage: 'Harte und lange Einheiten der Woche leichter?' },
      text: (R.ac != null && R.ac > 1.3 ? 'Deine Belastung ist zuletzt schnell gestiegen (akut zu chronisch ' + nf(R.ac, 2) + ').' : 'Du bist ' + R.laufSprung + ' % mehr gelaufen als im Schnitt der drei Wochen davor.') + ' Schnelle Sprünge gelten als Risiko für Überlastung – bleib ' + (R.Z.sonntag ? 'nächste Woche' : 'diese Woche') + ' lieber auf dem Niveau.' });
    if (R.hartLocker.length >= 2) {
      const g = Math.round(R.hartLocker.reduce((s, [, x]) => s + x.g, 0) / R.hartLocker.length);
      L.push({ id: 'locker', ton: 'yellow', titel: 'Locker wirklich locker', ziel: 'training/plan',
        text: R.hartLocker.length + ' lockere Einheiten fühlten sich hart an (Gefühl ' + g + ' von 10). Halt dich an den Puls-Deckel im Plan – Grundlage wirkt, wenn sie locker bleibt.' });
    }
    const er = B.erholung || {};
    if (er.n >= 4 && (er.rot >= 3 || (er.tune != null && er.tune < 40))) L.push({ id: 'erholung', ton: 'yellow', titel: 'Erholung ernst nehmen', ziel: 'gesundheit', aktion: { art: 'hart', frage: 'Harte und lange Einheiten der Woche leichter?' },
      text: (er.rot >= 3 ? er.rot + ' rote Tage' : 'Tune im Schnitt ' + Math.round(er.tune)) + '. Harte Einheiten nur an grünen Tagen, früher ins Bett' + (R.V && R.V.leicht ? ' – passt gut: die neue Woche ist eine Entlastungswoche.' : '.') });
    if (B.plan && B.plan[0] >= 4 && B.plan[1] / B.plan[0] < 0.7) L.push({ id: 'plan', ton: 'gray', titel: 'Plan an deine Woche anpassen', ziel: 'training/plan',
      text: 'Nur ' + B.plan[1] + ' von ' + B.plan[0] + ' Einheiten geschafft. Weniger Stunden planen und alles schaffen bringt mehr als viele verpasste Einheiten.' });
    if (!L.length) L.push({ id: 'weiter', ton: 'green', titel: 'Weiter wie geplant', ziel: R.V ? 'training/plan' : null,
      text: 'Nichts, was eine Änderung braucht.' + (R.V ? ' ' + (R.Z.sonntag ? 'Nächste Woche' : 'Diese Woche') + ': ' + R.V.phase + (R.V.leicht ? ' mit Entlastung' : '') + ', ' + dauer(R.V.planMin) + ' geplant.' : '') });
    return L.slice(0, 3);
  }
  /* ---------- Version 68: Änderungen übernehmen ----------
     Was sich der Rückblick vornimmt, geht mit einem Tipp in den Plan: „Leichter“ für die Läufe oder die harten und langen
     Einheiten der Woche (tfPlan.wocheLeichter) oder das nächste Übungsziel für Kohlenhydrate (rechner.darm). Erst eine
     Rückfrage wie auf dem iPhone, danach „Rückgängig“. Ohne eigenen Plan, im Coach-Modus und für Vergangenes gibt es nichts. */
  function darmVorschlag() {
    const a = (rowsOf('athlet') || [])[0] || {}, sz = (rowsOf('saison') || [])[0] || null;
    const L = (rowsOf('fueling') || []).filter((f) => f.sport === 'bike' && f.g_h != null);
    return window.tfAlltagMotor && tfAlltagMotor.darmSchritt ? sicher(() => tfAlltagMotor.darmSchritt(L, +a.kh_g_h_min, +a.kh_g_h_max, sz && sz.ziel_tage > 0 ? Math.floor(sz.ziel_tage / 7) : null)) : null;
  }
  async function darmSetzen(o) {
    const r = Object.assign({}, A().state.rechner || {}); if (o) r.darm = o; else delete r.darm;
    A().setRechner(r);
    await A().api('POST', '/api/rechner', { darm: o || null });
  }
  function aktionKnopf(x, R) {
    const a = x.aktion, P = window.tfPlan; if (!a || coachAn() || A().beispiel && A().beispiel()) return null;
    let fertig = false;
    if (a.art) { if (!P || !P.wocheLeichterStand) return null; const st = P.wocheLeichterStand(R.Z.neu, a.art); if (!st.n) return null; fertig = st.an >= st.n; }
    else if (a.darm) fertig = (P && P.darmZiel ? P.darmZiel() : null) === a.darm;
    else return null;
    if (fertig) return el('span', { class: 'tf-ab-ok', 'data-aktion': 'fertig' }, svgIco('i-check'), 'Übernommen');
    return knopf('Übernehmen', 'tf-btn-klein tf-btn-primary', () => uebernehmen(x, R), { 'data-aktion': a.art || 'darm', 'aria-label': x.titel + ' – übernehmen' });
  }
  async function uebernehmen(x, R) {
    const a = x.aktion, P = window.tfPlan, frage = T.ui.frage || ((o) => Promise.resolve(true));
    if (a.art) {
      const st = P.wocheLeichterStand(R.Z.neu, a.art); if (!st.n) return;
      const ok = await frage({ titel: a.frage, text: st.n + (st.n === 1 ? ' Einheit wird' : ' Einheiten werden') + ' leichter: weniger Umfang, die Intensität höchstens bis zur Schwelle. Einzeln zurücknehmen kannst du das im Plan.', ja: 'Übernehmen' });
      if (!ok) return;
      const r = P.wocheLeichter(R.Z.neu, a.art);
      T.neu();
      A().toast(r.n === 1 ? 'Eine Einheit leichter' : r.n + ' Einheiten leichter', 6000, { text: 'Rückgängig', fn: () => { if (r.rueck) r.rueck(); T.neu(); } });
      return;
    }
    const alt = (A().state.rechner || {}).darm || null;
    const ok = await frage({ titel: a.frage, text: 'Deine langen Radeinheiten zeigen dieses Ziel, bis du es änderst – unter Training › Fueling. Etwa alle zwei Wochen ein Schritt.', ja: 'Übernehmen' });
    if (!ok) return;
    try { await darmSetzen({ ziel: a.darm, ab: monday(localDate()) }); } catch (e) { A().toast('Nicht gespeichert: ' + ((e && e.message) || 'kein Netz'), 5000); return; }
    T.neu();
    A().toast('Übungsziel: ' + a.darm + ' g pro Stunde', 6000, { text: 'Rückgängig', fn: () => { darmSetzen(alt).then(() => T.neu()).catch(() => {}); } });
  }

  const AEND_ICO = { 'schmerz-lauf': 'i-alert', schmerz: 'i-alert', fueling: 'i-drop', 'fueling-fehlt': 'i-drop', sprung: 'i-wave', locker: 'i-heart', erholung: 'i-moon', plan: 'i-cal', weiter: 'i-check' };
  function aendZeile(x, kurz, R) {
    const akt = !kurz && R ? sicher(() => aktionKnopf(x, R)) : null;
    if (akt) { // Version 68: mit „Übernehmen“ – die Zeile selbst ist dann kein Knopf (ein Knopf im Knopf geht nicht)
      const weiter = x.ziel ? knopf('Details', 'tf-btn-klein tf-btn-plain', () => T.geh(x.ziel), { 'aria-label': x.titel + ' – Details' }) : null;
      return el('div', { class: 'tf-zeile tf-ab-aend tf-ab-lang tf-ab-mit', 'data-aend': x.id },
        el('span', { class: 'tf-zeile-ico tf-ab-ton', style: '--c:var(--tf-' + x.ton + ')' }, svgIco(AEND_ICO[x.id] || 'i-check')),
        el('span', { class: 'tf-zeile-t' }, el('b', { text: x.titel }), el('small', { class: 'tf-ab-text', text: x.text }), el('span', { class: 'tf-ab-akt' }, akt, weiter)));
    }
    const kids = [el('span', { class: 'tf-zeile-ico tf-ab-ton', style: '--c:var(--tf-' + x.ton + ')' }, svgIco(AEND_ICO[x.id] || 'i-check')),
      el('span', { class: 'tf-zeile-t' }, el('b', { text: x.titel }), kurz ? null : el('small', { class: 'tf-ab-text', text: x.text }))];
    const z = el(x.ziel ? 'button' : 'div', Object.assign({ class: 'tf-zeile tf-ab-aend' + (kurz ? '' : ' tf-ab-lang'), 'data-aend': x.id }, x.ziel ? { type: 'button' } : {}), ...kids, x.ziel ? svgIco('i-chev') : null);
    if (x.ziel) { z.lastChild.classList.add('tf-chev'); z.addEventListener('click', () => T.geh(x.ziel)); }
    return z;
  }
  const gesehenKey = 'tf:rueckblick';
  const gesehen = (Z) => { try { return localStorage.getItem(gesehenKey) === Z.von; } catch (e) { return false; } };
  const merken = (Z) => { try { localStorage.setItem(gesehenKey, Z.von); } catch (e) { /* nur auf diesem Gerät */ } };
  function montagKarte() {
    const box = document.getElementById('home-montag'); if (!box) return;
    const h = localDate(), w = wtag(h), std = new Date().getHours(), Z = zeitraum();
    const dran = (w === 6 && std >= 17) || w === 0 || (w === 1 && !gesehen(Z));
    const R = dran ? sicher(rueckblick) : null;
    if (!R || (!R.B.training.n && !R.B.erholung.n)) { box.replaceChildren(); return; }
    const tr = R.B.training, kopf = [tr.n ? dauer(tr.min) + ' Training' : 'kein Training', R.B.plan ? 'Plan ' + Math.round((100 * R.B.plan[1]) / R.B.plan[0]) + ' %' : null].filter(Boolean).join(' · ');
    const c = el('article', { class: 'tf-card tf-montag', id: 'karte-montag' },
      el('div', { class: 'tf-nachher-k' }, el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-blue)' }, svgIco('i-cal')),
        el('span', { class: 'tf-nachher-t' }, el('b', { text: R.Z.sonntag ? 'Deine Woche ist rum' : 'Deine Woche im Rückblick' }), el('small', { text: 'KW ' + R.Z.kw + ' · ' + kopf }))),
      el('p', { class: 'tf-montag-f', text: R.Z.sonntag ? 'Was sich ab Montag ändert:' : 'Was sich diese Woche ändert:' }),
      el('div', { class: 'tf-links tf-montag-l' }, ...R.aend.map((x) => aendZeile(x, true))),
      el('div', { class: 'tf-nachher-a' }, knopf('Ganzer Rückblick', 'tf-btn-klein', () => T.geh('heute/woche'), { id: 'montag-mehr' })));
    box.replaceChildren(c);
  }
  // Version 70.1: Ziel je Sportart. Vorher stand das Ziel der ersten langen Einheit für alle da – nach einem langen Lauf also 60–90 g/h, obwohl oben dein Rad-Ziel stand
  const khZielTxt = (FU) => { const je = {}; FU.forEach((f) => { if (f.ziel) je[f.sport === 'bike' ? 'Rad' : 'Lauf'] = String(f.ziel).replace(/\s*g\/h$/, ''); }); return je.Rad && je.Lauf && je.Rad !== je.Lauf ? ' · Ziel Rad ' + je.Rad + ', Lauf ' + je.Lauf + ' g/h' : je.Rad || je.Lauf ? ' · Ziel ' + (je.Rad || je.Lauf) + ' g/h' : ''; };
  function renderRueckblick() {
    const box = document.getElementById('woche-box'); if (!box) return;
    const R = sicher(rueckblick), Z = zeitraum();
    T.kopf({ titel: 'Wochenrückblick', sub: 'KW ' + Z.kw + ' · ' + spanne(Z) + (Z.sonntag ? ' · die laufende Woche' : '') });
    if (!R) { box.replaceChildren(el('p', { class: 'tf-empty', text: 'Für diese Woche gibt es noch keine Daten.' })); return; }
    if (!coachAn()) merken(Z);
    const B = R.B, tr = B.training, er = B.erholung || {}, hm = (m) => hmin(Math.round(m) * 60);
    const teile = [];
    teile.push(el('h2', { class: 'tf-hub-sek' }, R.Z.sonntag ? 'Was sich ab Montag ändert' : 'Was sich diese Woche ändert'), el('div', { class: 'tf-links', id: 'rueckblick-aend' }, ...R.aend.map((x) => aendZeile(x, false, R))));
    const z = (icon, titel, sub, wert, u, ziel, farbe) => {
      const k = el(ziel ? 'button' : 'div', Object.assign({ class: 'tf-zeile tf-reihe' }, ziel ? { type: 'button' } : {}),
        el('span', { class: 'tf-zeile-ico' + (farbe ? ' tf-sport' : ''), style: farbe ? '--c:var(--tf-' + farbe + ')' : null }, svgIco(icon)),
        el('span', { class: 'tf-zeile-t' }, el('b', { text: titel }), sub ? el('small', { text: sub }) : null),
        wert != null ? el('span', { class: 'tf-reihe-w' }, String(wert), u ? el('span', { class: 'tf-u', text: u }) : null) : el('span'), ziel ? svgIco('i-chev') : el('span'));
      if (ziel) { k.lastChild.classList.add('tf-chev'); k.addEventListener('click', () => T.geh(ziel)); }
      return k;
    };
    const vgl = (a, b, f) => (b == null || !b ? '' : Math.abs(a - b) < 0.5 ? 'wie in der Woche davor' : (a > b ? '+' : '−') + f(Math.abs(a - b)) + ' zur Woche davor');
    const zahlen = [
      z('i-bolt', 'Training', tr.n ? tr.n + (tr.n === 1 ? ' Einheit' : ' Einheiten') + (tr.minVor ? ' · ' + vgl(tr.min, tr.minVor, (m) => hm(m) + ' h') : '') : 'keine Einheit', tr.n ? hm(tr.min) : null, tr.n ? 'h' : null, 'training/buch'),
      B.plan ? z('i-cal', 'Plan', B.plan[1] + ' von ' + B.plan[0] + ' Einheiten erledigt', Math.round((100 * B.plan[1]) / B.plan[0]), '%', 'training/plan') : null,
      R.lauf > 0 || R.lauf3s > 0 ? z('i-run', 'Laufen', R.lauf3s > 0 ? 'Schnitt der drei Wochen davor: ' + nf(R.lauf3s, 1) + ' km' : 'Kilometer der Woche', nf(R.lauf, 1), 'km', 'training/laufen', 'mint') : null,
      R.FU.length ? z('i-drop', 'Kohlenhydrate', R.FU.length + (R.FU.length === 1 ? ' lange Einheit' : ' lange Einheiten') + khZielTxt(R.FU) + (R.FU.some((f) => f.lage === 'fehlt') ? ' · nicht alle eingetragen' : ''), R.fuSchnitt, R.fuSchnitt != null ? 'g/h' : null, 'training/fueling') : null,
      z('i-shield', 'Schmerz', R.weh.length ? ortListe(R.weh).slice(0, 2).join(', ') || 'nach Einheiten und im Check-in' : R.checks ? 'nichts gemeldet' : 'noch keine Checks nach Einheiten', R.weh.length ? R.weh.length + '×' : '–', null, null),
      er.n ? z('i-ring', 'Tune', 'Schnitt · ' + (er.gruen || 0) + ' grün, ' + (er.gelb || 0) + ' gelb, ' + (er.rot || 0) + ' rot', er.tune != null ? Math.round(er.tune) : null, null, 'heute/tagesform') : null,
      er.schlaf ? z('i-moon', 'Schlaf', er.bedarf ? 'Schnitt pro Nacht · Bedarf ' + hmin(er.bedarf * 3600) + ' h' : 'Schnitt pro Nacht', hmin(er.schlaf * 3600), 'h', 'gesundheit/schlaf') : null,
      B.form && B.form.ctl0 != null ? z('i-flame', 'Fitness', 'CTL ' + nf(B.form.ctl0, 0) + ' → ' + nf(B.form.ctl1, 0) + ' · Form ' + (B.form.tsb > 0 ? '+' : '') + nf(B.form.tsb, 0), (B.form.ctl1 - B.form.ctl0 >= 0 ? '+' : '−') + nf(Math.abs(B.form.ctl1 - B.form.ctl0), 1), null, 'training/form') : null,
    ].filter(Boolean);
    teile.push(el('h2', { class: 'tf-hub-sek' }, 'Die Woche in Zahlen'), el('div', { class: 'tf-links', id: 'rueckblick-zahlen' }, ...zahlen));
    if (B.saetze && B.saetze.length) teile.push(el('p', { class: 'tf-note tf-ab-saetze', text: B.saetze.join(' ') }));
    if (R.V) {
      const V = R.V, wichtig = V.wichtig.map((x) => z(x.sport === 'rad' ? 'i-bike' : x.sport === 'laufen' ? 'i-run' : x.sport === 'schwimmen' ? 'i-swim' : 'i-bolt', x.titel, WT_K[wtag(x.tag)] + ' ' + +x.tag.slice(8, 10) + '.' + +x.tag.slice(5, 7) + '.' + (x.lang ? ' · lange Einheit' : ''), dauer(x.min), null, 'training/plan', x.sport === 'rad' ? 'orange' : x.sport === 'laufen' ? 'mint' : x.sport === 'schwimmen' ? 'blue' : null));
      teile.push(el('h2', { class: 'tf-hub-sek' }, R.Z.sonntag ? 'Nächste Woche im Plan' : 'Diese Woche im Plan', el('small', { text: 'Woche ' + V.woche + ' von ' + V.N + ' · ' + V.phase + (V.leicht ? ' · Entlastung' : '') })),
        el('div', { class: 'tf-links', id: 'rueckblick-plan' }, z('i-cal', V.n + (V.n === 1 ? ' Einheit' : ' Einheiten'), V.rennen ? 'mit Wettkampf' : 'im Plan', dauer(V.planMin), null, 'training/plan'), ...wichtig));
    }
    teile.push(el('p', { class: 'tf-caption tf-ab-fuss', text: 'Eine Woche geht von Montag bis Sonntag. Sonntags zeigt der Rückblick die laufende Woche, ab Montag die letzte. Die Änderungen kommen aus deinen Einheiten, dem Check nach der Einheit, dem Check-in am Morgen und deinem Plan.' }));
    box.replaceChildren(el('div', { class: 'tf-hub tf-ab' }, ...teile));
  }

  /* ---------- Version 68: „Wie lief’s?“ aus der Mitteilung ----------
     Die Mitteilung nach einer Einheit führt zu /?check=<Einheit>#heute. Beim Start steht das in der Adresse, bei offener App
     meldet es der Service Worker (Ereignis tf:check). Der Check öffnet sich, sobald die Einheit in den Daten ist – fehlt sie
     noch, lädt Dreiklang einmal neu. Danach verschwindet ?check aus der Adresse (ein Neuladen öffnet ihn nicht noch einmal). */
  let checkOffen = null, checkGeladen = false;
  function checkVersuch() {
    const id = checkOffen; if (!id || coachAn() || ohne()) return;
    const B = rowsOf('belastung'); if (!B) return; // Daten noch nicht da – beim nächsten Zeichnen
    const b = B.find((x) => String(x.id) === id);
    if (b && SPORT_OK[b.sport]) { checkOffen = null; if (T.route() !== 'heute') T.geh('heute'); setTimeout(() => sicher(() => nachherBlatt(b)), 60); return; }
    if (!checkGeladen && A().reload) { checkGeladen = true; A().reload().then(() => sicher(checkVersuch)).catch(() => { checkOffen = null; }); return; }
    checkOffen = null;
  }
  function checkAus(id) { if (!/^[\w:.-]{1,48}$/.test(String(id || ''))) return; checkOffen = String(id); checkGeladen = false; sicher(checkVersuch); }
  window.addEventListener('tf:check', (e) => checkAus(e.detail));
  sicher(() => {
    const q = new URLSearchParams(location.search).get('check'); if (!q) return;
    try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { /* bleibt in der Adresse */ }
    if (/^[\w:.-]{1,48}$/.test(q)) checkOffen = q;
  });

  /* ---------- Einbinden ---------- */
  function heuteZeigen() { sicher(entscheidungZeigen); sicher(nachherKarte); sicher(montagKarte); if (checkOffen) sicher(checkVersuch); }
  T.zusatz('heute', heuteZeigen);
  T.seite('woche', renderRueckblick);
  window.tfAblauf = { entscheidung, rueckblick, nachherSatz, nachherVon, offeneChecks, messwertBlatt, darmVorschlag, darmSetzen, checkAus, nachherBlatt: (id) => { const b = (rowsOf('belastung') || []).find((x) => String(x.id) === String(id)); if (b && SPORT_OK[b.sport]) nachherBlatt(b); } };
})();
