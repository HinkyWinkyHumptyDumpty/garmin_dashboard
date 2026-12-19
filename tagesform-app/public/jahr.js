/* Dreiklang · jahr.js – Version 69: „Dein Jahr“
   Was ein Dashboard aus echten Daten braucht – in Dreiklang eingebaut:
   1. Datenquellen (#profil/daten): je Quelle verbunden, wie frisch, wie weit zurück · deine Geräte
   2. Lagebild: sechs Zeilen, wo du gerade stehst – nur deine Zahlen, sonst steht „fehlt“ da
   3. Jahresgespräch (#profil/jahr): höchstens 12 Fragen, eine nach der anderen, jede baut auf deinen Daten auf
   4. Heute: Tages-Checkliste (abhaken, auf allen Geräten), letzte Einheit mit Strecke (an beiden Enden 500 m kürzer),
      auf Wunsch Gewicht und Makros
   5. Seiten Ernährung (#gesundheit/ernaehrung), Rennplan (#rennen/plan), Was Dreiklang über dich weiß (#profil/gedaechtnis)
   6. Garmin-Angabe „Garmin [Gerät]“ neben Garmin-Daten, „teilweise abgeleitet“ bei Berechnetem (Garmin API Brand Guidelines)
   7. Stile Glass, Calm, Editorial, Night und Kinetic mit Farben und Bild (gemalt oder dein Foto – nur auf diesem Gerät)
   8. Lebendig: Zahlen zählen hoch, Linien zeichnen sich, Karten reagieren auf den Zeiger (nicht bei „Bewegung reduzieren“) */
(function () {
  'use strict';
  const T = window.tfApp; if (!T || !T.ui) return;
  const { el, svg, nf, iso, toDay, hmin, rowsOf, heute, localDate, DAY, svgIco, monday, setMsg } = T.ui;
  const A = () => dash.app;
  const sicher = (fn, d) => { try { return fn(); } catch (e) { console.error(e); return d === undefined ? null : d; } };
  const R = () => A().state.rechner || {};
  const coachAn = () => !!(A().coach && A().coach.an());
  const ohne = () => !!A().state.ohne;
  const bsp = () => !!(A().beispiel && A().beispiel());
  const athlet = () => (rowsOf('athlet') || [])[0] || {};
  const roh = (n) => { const x = A().raw(n); return Array.isArray(x) ? x : []; };
  const plus = (d, n) => iso(+toDay(d) + n * DAY);
  const MON_L = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MON_K = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const tagKurz = (d) => +d.slice(8, 10) + '. ' + MON_L[+d.slice(5, 7) - 1];
  const datumK = (d) => (d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(2, 4) : '–');
  const std = (min) => hmin(Math.round(min) * 60) + ' h';
  const dauer = (m) => (m >= 60 ? std(m) : Math.round(m) + ' min');
  const nb = (t) => String(t).replace(/(\d) (min|h|km|kg|g|ms|bpm|W|%|kcal|l)(?=[\s.,;:·–)/]|$)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');
  const tageBis = (d) => Math.round((+toDay(d) - +toDay(localDate())) / DAY);
  const relTag = (d) => { const n = -tageBis(d); return n <= 0 ? 'heute' : n === 1 ? 'gestern' : 'vor ' + n + ' Tagen'; };
  const runde = (x, s) => Math.round(x / s) * s;
  const zeitTxt = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + (s % 60 ? ':' + String(Math.round(s % 60)).padStart(2, '0') : '') + ' h' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') + ' min');
  const weniger = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function knopf(text, cls, fn, attrs) { const b = el('button', Object.assign({ type: 'button', class: 'tf-btn ' + (cls || '') }, attrs || {}), text); b.addEventListener('click', fn); return b; }
  async function rSetzen(k, wert) {
    A().setRechner(Object.assign({}, R(), { [k]: wert }));
    if (bsp() || coachAn()) return; // Beispiel und Coach-Ansicht speichern nichts
    await A().api('POST', '/api/rechner', { [k]: wert });
  }
  function karte(o) { // { id, icon, farbe, titel, sub, quelle, span2, cls, offen }
    const kopf = el('div', null, el('h2', { text: o.titel }), o.sub ? el('div', { class: 'tf-sub', text: nb(o.sub) }) : null, o.quelle ? el('div', { class: 'tf-quelle', text: o.quelle }) : null);
    const head = el('div', { class: 'tf-card-head' }, o.icon ? el('span', { class: 'tf-badge', style: '--c:var(--tf-' + (o.farbe || 'pink') + ')' }, svgIco(o.icon)) : null, kopf);
    return el('article', { class: 'tf-card' + (o.span2 ? ' tf-span2' : '') + (o.cls ? ' ' + o.cls : ''), id: o.id || null, 'data-ebene': o.offen ? 'offen' : null }, head);
  }
  const zeileKV = (k, v, q) => el('div', { class: 'tf-j-kv' }, el('span', { text: k }), el('b', { text: nb(v) }), q ? el('small', { text: q }) : null);

  /* =====================================================================
     1 · Garmin-Angabe: „Garmin [Gerät]“ neben jeder Anzeige mit Garmin-Daten, „teilweise abgeleitet“ bei Berechnetem.
     Gerät: aus Garmins Geräteliste (Kennung der Einheit → Name), sonst deine Angabe unter Datenquellen, sonst nur „Garmin“
     (so verlangen es Garmins Regeln, wenn das Modell nicht bekannt ist). Ohne Garmin-Daten steht nichts da.
     ===================================================================== */
  const ABGELEITET = 'teilweise abgeleitet';
  const geraete = () => roh('garmin_geraete').filter((g) => g && g.id && g.name);
  function garminDa() { return !ohne() && !bsp() && (roh('garmin_tage').length > 0 || roh('garmin_einheiten').length > 0); }
  function eigenGeraet(art) { const g = R().geraete || {}, v = typeof g[art] === 'string' ? g[art].trim() : ''; return v || null; }
  function hauptgeraet(art) { // 'uhr' (Tageswerte, Einheiten) oder 'waage'
    const G = geraete();
    if (art === 'waage') { const w = G.find((g) => g.art === 'waage'); return w ? w.name : eigenGeraet('waage'); }
    const E = roh('garmin_einheiten'), ab = plus(localDate(), -90), n = {};
    E.forEach((e) => { if (e && e.geraet_id && e.date >= ab) n[e.geraet_id] = (n[e.geraet_id] || 0) + 1; });
    for (const id of Object.keys(n).sort((a, b) => n[b] - n[a])) { const g = G.find((x) => x.id === id && x.art === 'uhr'); if (g) return g.name; }
    const uhren = G.filter((x) => x.art === 'uhr'), p = uhren.find((x) => x.primaer) || (uhren.length === 1 ? uhren[0] : null);
    return p ? p.name : eigenGeraet('uhr');
  }
  const garminText = (art) => { const n = hauptgeraet(art); return 'Garmin' + (n ? ' ' + n : ''); };
  const quelleText = (art, abgel) => garminText(art) + (abgel ? ' · ' + ABGELEITET : '');
  function einheitGeraet(id) {
    const e = roh('garmin_einheiten').find((x) => x && String(x.id) === String(id)); if (!e) return null;
    const p = e.parent_id ? roh('garmin_einheiten').find((x) => String(x.id) === String(e.parent_id)) : null, gid = e.geraet_id || (p && p.geraet_id);
    const g = gid ? geraete().find((x) => x.id === gid) : null;
    return 'Garmin' + (g ? ' ' + g.name : hauptgeraet('uhr') ? ' ' + hauptgeraet('uhr') : '');
  }
  const ernaehrungGarmin = () => roh('garmin_ernaehrung').some((r) => r && r.eintraege > 0);
  // Seiten mit Garmin-Daten: eine Angabe im Kopf gilt für alle Karten der Seite (Garmin: „one global attribution, such as a header“)
  const SEITE_Q = {
    'heute/tagesform': ['uhr', 1], 'heute/woche': ['uhr', 1], training: ['uhr', 1], 'training/plan': ['uhr', 1], 'training/schwimmen': ['uhr', 0], 'training/rad': ['uhr', 0],
    'training/laufen': ['uhr', 0], 'training/form': ['uhr', 1], 'training/einheiten': ['uhr', 1], 'training/fueling': ['uhr', 1], 'training/buch': ['uhr', 0], 'training/entwicklung': ['uhr', 1],
    rennen: ['uhr', 1], 'rennen/saison': ['uhr', 1], 'rennen/rechner': ['uhr', 1], 'rennen/ziele': ['uhr', 1], 'rennen/plan': ['uhr', 1],
    gesundheit: ['uhr', 1], 'gesundheit/hrv': ['uhr', 0], 'gesundheit/puls': ['uhr', 0], 'gesundheit/schlaf': ['uhr', 0], 'gesundheit/fitness': ['uhr', 1], 'gesundheit/koerper': ['waage', 1],
    'gesundheit/aktivitaet': ['uhr', 0], 'gesundheit/stress': ['uhr', 0], 'gesundheit/ernaehrung': ['app', 1], 'profil/daten': ['uhr', 0], 'profil/gedaechtnis': ['uhr', 1], 'profil/jahr': ['uhr', 1],
  };
  function quelleSeite(Ri) {
    if (!Ri || !garminDa()) return '';
    if (Ri.einheit) { const g = einheitGeraet(Ri.einheit); return g || ''; }
    const q = SEITE_Q[Ri.id]; if (!q) return '';
    if (q[0] === 'app') return ernaehrungGarmin() ? 'Garmin Connect · ' + ABGELEITET : '';
    return quelleText(q[0], q[1]);
  }
  function kopfQuelle() { // die Zeile unter dem Seitentitel
    const p = document.getElementById('nav-quelle'); if (!p) return;
    const t = sicher(() => quelleSeite(T.routeInfo(T.route())), '') || '';
    if (p.textContent !== t) p.textContent = t;
    p.hidden = !t;
  }
  function quelleIn(karte0, text) { // Zeile direkt unter dem Titel einer Karte (Heute)
    if (!karte0) return;
    let q = karte0.querySelector('.tf-quelle[data-j]');
    if (!text) { if (q) q.remove(); return; }
    if (!q) {
      q = el('span', { class: 'tf-quelle', 'data-j': '1' });
      const nach = karte0.querySelector('.tf-hero-kopf, .tf-hb-k'), kopf = karte0.querySelector('.tf-card-head > div:not(.tf-badge)');
      if (nach) nach.after(q); else if (kopf) kopf.appendChild(q); else karte0.prepend(q);
    }
    if (q.textContent !== text) q.textContent = text;
  }

  /* =====================================================================
     2 · Datenquellen: je Quelle verbunden ja/nein, wie frisch, wie weit zurück
     ===================================================================== */
  function bereich(rows, feld) {
    const d = rows.map((r) => r && r[feld || 'date']).filter((x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d/.test(x)).map((x) => x.slice(0, 10)).sort();
    return d.length ? { von: d[0], bis: d[d.length - 1], n: new Set(d).size } : null;
  }
  function garminStatus() {
    const S = A().state || {}, k = A().konto ? A().konto() : {}, st = S.stand || null, f = S.fehler || null;
    if (ohne() && !k.garmin) return { stufe: 'aus', text: 'Nicht verbunden' };
    if (f && (!st || f.at > st.at)) return { stufe: 'fehler', text: 'Letzter Abruf fehlgeschlagen' + (f.text ? ': ' + String(f.text).slice(0, 120) : '') };
    if (!st || !st.at) return { stufe: 'aus', text: 'Noch kein Abruf' };
    return { stufe: 'ok', text: 'Verbunden · zuletzt geholt ' + (A().relTime ? A().relTime(st.at) : st.at.slice(0, 16).replace('T', ' ')) };
  }
  function quellen() {
    const ga = garminDa(), k = A().konto ? A().konto() : {}, verb = !!(k.garmin || ga);
    const L = [];
    const g = (id, name, rows, art, feld) => L.push({ id, name, quelle: art === 'app' ? 'Garmin Connect' : garminText(art), garmin: true, verbunden: verb, b: bereich(rows, feld) });
    g('tage', 'Tageswerte: HRV, Ruhepuls, Schlaf, Stress, Schritte', roh('garmin_tage'), 'uhr');
    g('einheiten', 'Einheiten', roh('garmin_einheiten'), 'uhr');
    L.push({ id: 'analysen', name: 'Sekundendaten der Einheiten', quelle: garminText('uhr') + ' · ' + ABGELEITET, garmin: true, verbunden: verb, b: bereich(roh('analysen')) });
    g('gewicht', 'Gewicht', roh('garmin_gewicht'), 'waage');
    g('ernaehrung', 'Mahlzeiten aus Garmin Connect', roh('garmin_ernaehrung').filter((r) => r && r.eintraege > 0), 'app');
    const e = (id, name, rows, feld) => L.push({ id, name, quelle: 'Deine Eingabe', garmin: false, verbunden: true, b: bereich(rows, feld) });
    e('checkin', 'Check-in am Morgen', roh('checkins'));
    e('notiert', 'Heute notiert und Mahlzeiten', roh('tagebuch'));
    e('gym', 'Gym-Protokoll', roh('gym_buch'), 'd');
    e('eigene', 'Eigene Einheiten', roh('eigene'));
    return L;
  }
  function quelleZeile(x) {
    const b = x.b, frisch = b ? (tageBis(b.bis) >= -1 ? 'aktuell' : tageBis(b.bis) >= -7 ? 'etwas alt' : 'alt') : 'leer';
    const ton = !x.verbunden ? 'gray' : !b ? 'gray' : frisch === 'aktuell' ? 'green' : frisch === 'etwas alt' ? 'yellow' : 'red';
    const stand = !x.verbunden ? 'Nicht verbunden' : !b ? 'Noch keine Daten' : 'Stand ' + relTag(b.bis) + ' · seit ' + datumK(b.von) + ' · ' + nf(b.n) + (b.n === 1 ? ' Tag' : ' Tage');
    return el('div', { class: 'tf-j-q', 'data-quelle-id': x.id },
      el('i', { class: 'tf-j-punkt', style: '--c:var(--tf-' + ton + ')', 'aria-hidden': 'true' }),
      el('span', { class: 'tf-j-q-t' }, el('b', { text: x.name }), el('small', { text: x.quelle + ' · ' + (x.verbunden ? 'verbunden' : 'nicht verbunden') }), el('small', { class: 'tf-j-q-s', text: stand })));
  }
  function renderDaten() {
    const box = document.getElementById('daten-box'); if (!box) return;
    T.kopf({ titel: 'Datenquellen', sub: 'Was Dreiklang von dir hat – und wie frisch es ist' });
    const GS = garminStatus(), L = quellen(), k = A().konto ? A().konto() : {};
    const c1 = karte({ id: 'karte-quellen', icon: 'i-sync', farbe: 'blue', titel: 'Deine Datenquellen', sub: 'Verbunden, Stand, wie weit zurück', offen: true });
    const st = el('p', { class: 'tf-j-status tf-j-' + GS.stufe }, el('i', { class: 'tf-j-punkt', style: '--c:var(--tf-' + (GS.stufe === 'ok' ? 'green' : GS.stufe === 'fehler' ? 'red' : 'gray') + ')', 'aria-hidden': 'true' }), el('span', { text: 'Garmin: ' + GS.text }));
    c1.append(st, el('div', { class: 'tf-j-qs' }, ...L.map(quelleZeile)));
    const hilfe = [];
    if (GS.stufe !== 'ok') hilfe.push(knopf(k.garmin ? 'Garmin-Schlüssel prüfen' : 'Garmin verbinden', 'tf-btn-primary', () => (A().showGarmin ? A().showGarmin() : T.geh('profil/garmin'))));
    hilfe.push(knopf('Abruf und Aktualisierung', 'tf-btn-ghost', () => T.geh('profil/garmin')));
    c1.append(el('div', { class: 'tf-j-knoepfe' }, ...hilfe),
      el('p', { class: 'tf-note', text: 'Dreiklang liest nur Garmin. Andere Uhren und Ringe (WHOOP, Oura, Apple Watch) kann es nicht verbinden – was du selbst einträgst (Check-in, Notizen, Gym, eigene Einheiten), zählt aber überall mit.' }));
    // Geräte: für „Garmin [Gerät]“
    const c2 = karte({ id: 'karte-geraete', icon: 'i-monitor', farbe: 'indigo', titel: 'Deine Geräte', sub: 'Steht neben deinen Daten als „Garmin [Gerät]“', offen: true });
    const G = geraete();
    if (G.length) c2.append(el('div', { class: 'tf-j-qs' }, ...G.map((g) => el('div', { class: 'tf-j-q' }, el('i', { class: 'tf-j-punkt', style: '--c:var(--tf-blue)', 'aria-hidden': 'true' }), el('span', { class: 'tf-j-q-t' }, el('b', { text: 'Garmin ' + g.name }), el('small', { text: { uhr: 'Uhr', waage: 'Waage', rad: 'Radcomputer', sensor: 'Sensor' }[g.art] + (g.primaer ? ' · Hauptgerät' : '') }))))));
    else c2.append(el('p', { class: 'tf-note', text: 'Garmin nennt deine Geräte (noch) nicht. Trag sie hier ein, dann steht neben deinen Daten zum Beispiel „Garmin Forerunner 965“ statt nur „Garmin“.' }));
    if (!G.length || !G.some((g) => g.art === 'waage')) {
      const f = el('form', { class: 'tf-j-form', autocomplete: 'off' });
      const feld = (art, label, ph) => { const i = el('input', { class: 'tf-input', name: art, maxlength: '32', placeholder: ph, value: eigenGeraet(art) || '', 'aria-label': label }); return [el('label', { class: 'tf-field' }, el('span', { text: label }), i), i]; };
      const [l1, i1] = feld('uhr', 'Uhr oder Radcomputer', 'z. B. Forerunner 965'), [l2, i2] = feld('waage', 'Waage', 'z. B. Index S2'), msg = el('p', { class: 'tf-msg', role: 'status' });
      if (G.length) l1.hidden = true;
      f.append(el('div', { class: 'tf-gym-2' }, l1, l2), knopf('Speichern', 'tf-btn-primary', null, { type: 'submit' }), msg);
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const ok = (v) => /^[\p{L}\p{N} .+-]{0,32}$/u.test(v.trim());
        if (!ok(i1.value) || !ok(i2.value)) { setMsg(msg, 'Bitte nur Buchstaben, Zahlen, Punkt, Plus und Bindestrich.', 'err'); return; }
        try { setMsg(msg, 'Speichert …'); const g = {}; if (i1.value.trim()) g.uhr = i1.value.trim().replace(/^Garmin\s+/i, ''); if (i2.value.trim()) g.waage = i2.value.trim().replace(/^Garmin\s+/i, ''); await rSetzen('geraete', Object.keys(g).length ? g : null); setMsg(msg, 'Gespeichert.'); kopfQuelle(); }
        catch (e) { setMsg(msg, 'Nicht gespeichert: ' + e.message, 'err'); }
      });
      c2.append(f);
    }
    const c3 = karte({ id: 'karte-garmin-angabe', icon: 'i-info', farbe: 'gray', titel: 'Warum „Garmin …“ dabeisteht', sub: 'Garmins Regeln für Apps mit Garmin-Daten' });
    c3.append(el('p', { class: 'tf-note', text: 'Wo Daten von deiner Garmin-Uhr oder -Waage zu sehen sind, steht „Garmin“ und das Gerät dabei – auf Heute an jeder Karte, auf den anderen Seiten einmal unter dem Titel. Was Dreiklang daraus berechnet (Tune, Form, Empfehlungen, Lagebild), trägt zusätzlich „teilweise abgeleitet“: Erkenntnisse, die zum Teil aus Daten von Garmin-Geräten stammen. Deine eigenen Eingaben sind als „Deine Eingabe“ gekennzeichnet.' }));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c1, c2, c3));
  }

  /* =====================================================================
     3 · Lagebild: sechs Zeilen, wo du gerade stehst. Nur Zahlen aus deinen Daten – fehlt etwas, steht „fehlt“ da.
     ===================================================================== */
  function lage() {
    const h = localDate(), H = heute(), E = (rowsOf('erholung') || []).filter((r) => r && r.date <= h), Z = [];
    const qG = garminDa() ? quelleText('uhr', 0) : 'Garmin', qA = garminDa() ? quelleText('uhr', 1) : 'Garmin · ' + ABGELEITET;
    // 1 Tune
    if (H && H.score != null && H.date) Z.push({ k: 'Tune', t: 'Tune ' + H.score + (H.label ? ' – ' + H.label : '') + (H.date === h ? ', heute Morgen' : ', Stand ' + datumK(H.date)), q: qA, ton: { gruen: 'green', gelb: 'yellow', rot: 'red' }[H.ampel] || 'gray' });
    else Z.push({ k: 'Tune', t: 'fehlt – heute noch keine Nacht von Garmin', q: qA, fehlt: true });
    // 2 Schlaf
    const S7 = E.filter((r) => r.schlaf_h > 0).slice(-7), bed = (E.slice().reverse().find((r) => r.bedarf_h > 0) || {}).bedarf_h;
    if (S7.length >= 3) { const m = S7.reduce((s, r) => s + r.schlaf_h, 0) / S7.length; Z.push({ k: 'Schlaf', t: 'Ø ' + std(m * 60) + ' in den letzten ' + S7.length + ' Nächten' + (bed ? ' – dein Bedarf ' + std(bed * 60) : ''), q: qG, ton: bed && m < bed - 0.75 ? 'yellow' : 'green' }); }
    else Z.push({ k: 'Schlaf', t: 'fehlt – weniger als drei Nächte mit Schlafdaten', q: qG, fehlt: true });
    // 3 HRV und Ruhepuls
    const e = E.slice().reverse().find((r) => r.hrv7 != null || r.rhr7 != null);
    if (e) {
      const t = [e.hrv7 != null ? 'HRV 7 Tage ' + Math.round(e.hrv7) + ' ms' + (e.hrv_lo != null && e.hrv_hi != null ? ' (normal ' + Math.round(e.hrv_lo) + '–' + Math.round(e.hrv_hi) + ')' : '') : null, e.rhr7 != null ? 'Ruhepuls ' + Math.round(e.rhr7) + (e.rhr_lo != null && e.rhr_hi != null ? ' (normal ' + Math.round(e.rhr_lo) + '–' + Math.round(e.rhr_hi) + ')' : '') : null].filter(Boolean).join(' · ');
      const raus = (e.hrv7 != null && e.hrv_lo != null && e.hrv7 < e.hrv_lo) || (e.rhr7 != null && e.rhr_hi != null && e.rhr7 > e.rhr_hi);
      Z.push({ k: 'Erholung', t, q: qG, ton: raus ? 'yellow' : 'green' });
    } else Z.push({ k: 'Erholung', t: 'fehlt – noch keine HRV und kein Ruhepuls', q: qG, fehlt: true });
    // 4 Training: 7 Tage gegen die 4 Wochen davor
    const B = (rowsOf('belastung') || []).filter((b) => b && b.date <= h), ab7 = plus(h, -6), ab35 = plus(h, -34);
    const m7 = B.filter((b) => b.date >= ab7).reduce((s, b) => s + (+b.min || 0), 0), m28 = B.filter((b) => b.date >= ab35 && b.date < ab7).reduce((s, b) => s + (+b.min || 0), 0) / 4;
    if (B.length) {
      const sp = {}; B.filter((b) => b.date >= ab7).forEach((b) => { sp[b.sport] = (sp[b.sport] || 0) + (+b.min || 0); });
      const SPN = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen', kraft: 'Kraft' }, teile = Object.keys(sp).filter((s) => SPN[s] && sp[s] >= 10).sort((a, b) => sp[b] - sp[a]).map((s) => SPN[s] + ' ' + dauer(sp[s]));
      Z.push({ k: 'Training', t: 'Letzte 7 Tage ' + dauer(m7) + (m28 > 0 ? ' (Ø der 4 Wochen davor ' + dauer(m28) + ')' : '') + (teile.length ? ' · ' + teile.slice(0, 3).join(', ') : ''), q: B.some((b) => !b.eigen) ? qG : 'Deine Eingabe', ton: m28 > 0 && m7 > m28 * 1.3 ? 'yellow' : 'green' });
    } else Z.push({ k: 'Training', t: 'fehlt – noch keine Einheiten', q: qG, fehlt: true });
    // 5 Fitness und Form
    const P = (rowsOf('pmc') || []).filter((r) => r && r.date <= h), p = P[P.length - 1];
    if (p && p.ctl != null && P.length >= 14) Z.push({ k: 'Form', t: 'Fitness ' + Math.round(p.ctl) + ' · Ermüdung ' + Math.round(p.atl) + ' · Form ' + (p.tsb > 0 ? '+' : p.tsb < 0 ? '−' : '±') + Math.abs(Math.round(p.tsb)), q: qA, ton: p.tsb < -25 ? 'yellow' : 'green' });
    else Z.push({ k: 'Form', t: 'fehlt – dafür braucht Dreiklang zwei Wochen Training', q: qA, fehlt: true });
    // 6 Rennen und Gewicht
    const sz = (rowsOf('saison') || [])[0], L = sz && Array.isArray(sz.liste) ? sz.liste.filter((r) => r.in_tagen >= 0) : [], z = L.find((r) => r.prio === 'A') || L[0];
    const G = (rowsOf('gewicht') || []).filter((r) => r && r.kg), g = G[G.length - 1];
    const teile = [z ? z.name + ' in ' + nf(z.in_tagen) + (z.in_tagen === 1 ? ' Tag' : ' Tagen') : 'kein Rennen im Kalender', g ? nf(g.kg, 1) + ' kg am ' + datumK(g.date) : 'Gewicht fehlt'];
    Z.push({ k: 'Ziel & Gewicht', t: teile.join(' · '), q: g ? quelleText('waage', 0) : 'Deine Eingabe', fehlt: !z && !g, ton: 'gray' });
    return Z;
  }
  function lageKarte(id) {
    const c = karte({ id: id || 'karte-lage', icon: 'i-gauge', farbe: 'pink', titel: 'Wo du gerade stehst', sub: 'Sechs Zeilen aus deinen Daten', quelle: garminDa() ? quelleText('uhr', 1) : null, offen: true });
    c.append(el('div', { class: 'tf-j-lage' }, ...lage().map((z) => el('div', { class: 'tf-j-lz' + (z.fehlt ? ' tf-j-fehlt' : '') },
      el('i', { class: 'tf-j-punkt', style: '--c:var(--tf-' + (z.fehlt ? 'gray' : z.ton || 'gray') + ')', 'aria-hidden': 'true' }),
      el('span', { class: 'tf-j-lk', text: z.k }), el('span', { class: 'tf-j-lt', text: nb(z.t) }), el('small', { class: 'tf-j-lq', text: z.q })))));
    return c;
  }

  /* =====================================================================
     4 · Jahresgespräch: höchstens 12 Fragen, eine nach der anderen. Jede beginnt mit dem, was deine Daten schon sagen,
     und knüpft an deine letzte Antwort an. Gespeichert wird nach jeder Frage – du kannst jederzeit aufhören und
     später weitermachen. Im Beispiel und in der Coach-Ansicht wird nichts gespeichert.
     ===================================================================== */
  const J = () => { const j = R().jahr; return Object.assign({ v: 1, schritt: 0, a: {} }, j && typeof j === 'object' ? j : {}); };
  async function jSetzen(patch) {
    const j = J(), neu = Object.assign({}, j, patch, { a: Object.assign({}, j.a || {}, patch.a || {}), at: new Date().toISOString().slice(0, 16) });
    await rSetzen('jahr', neu); return neu;
  }
  const GD = () => ((R().gedaechtnis || {}).n || []).filter((x) => Array.isArray(x) && x.length >= 2 && typeof x[1] === 'string');
  async function merken(id, text, herkunft) { // ein Eintrag je Kennung – neu ersetzt alt
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 160), L = GD().filter((x) => x[0] !== id);
    if (t) L.push([id, t, localDate(), herkunft || 'Jahresgespräch']);
    await rSetzen('gedaechtnis', L.length ? { n: L.slice(-60) } : null);
  }
  const saisonListe = () => { const sz = (rowsOf('saison') || [])[0]; return sz && Array.isArray(sz.liste) ? sz.liste.filter((r) => r.in_tagen >= 0) : []; };
  const hauptrennen = () => { const L = saisonListe(); return L.find((r) => r.prio === 'A') || L[0] || null; };
  const kurzZitat = (t, n) => { const s = String(t || '').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1).replace(/\s+\S*$/, '') + ' …' : s; };
  const DIST = () => window.TF_DISTANZEN || {};
  const distName = (key) => { const m = /^([a-z]+)_(.+)$/.exec(key || ''), K = DIST(); const it = m && K[m[1]] && K[m[1]].items[m[2]]; return it ? (m[1] === 'tri' ? it.name : (K[m[1]].name === 'Laufen' ? it.name : K[m[1]].name + ' ' + it.name)) : key; };
  const grobS = (key) => { const m = /^([a-z]+)_(.+)$/.exec(key || ''), K = DIST(), it = m && K[m[1]] && K[m[1]].items[m[2]]; return it ? (it.legs || []).reduce((x, l) => x + (l.typ === 'bike' ? (l.km / 32) * 3600 : l.typ === 'run' ? (l.km / 12) * 3600 : l.typ === 'swim' ? (l.km / 3.3) * 3600 : l.s || 0), 0) : 3600; };
  function zeitLesen(text, key) { // „36:00“, „1:23“, „8:45“, „8:59:30“ → Sekunden; zwei Teile so, wie es zur Distanz passt
    const t = String(text || '').trim().replace(/\s*(h|min|std)\.?$/i, ''); if (!t) return null;
    const p = t.split(/[:.,]/).map((x) => +x); if (p.some((x) => !isFinite(x) || x < 0)) return null;
    let s = null;
    if (p.length === 3) s = p[0] * 3600 + p[1] * 60 + p[2];
    else if (p.length === 2) s = grobS(key) >= 2.5 * 3600 || p[0] <= 12 && grobS(key) >= 5400 ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1];
    else if (p.length === 1) s = grobS(key) >= 5400 ? p[0] * 3600 : p[0] * 60;
    return s && s >= 60 && s <= 30 * 3600 ? Math.round(s) : null;
  }
  function wahlKnoepfe(optionen, wahl, mehrfach, max, fn) { // [[id, Text, Unterzeile]]
    const set = new Set(Array.isArray(wahl) ? wahl : wahl != null && wahl !== '' ? [wahl] : []);
    const box = el('div', { class: 'tf-j-wahl', role: mehrfach ? 'group' : 'radiogroup' });
    const zeichne = () => box.querySelectorAll('button').forEach((b) => b.setAttribute(mehrfach ? 'aria-pressed' : 'aria-checked', String(set.has(b.dataset.id))));
    optionen.forEach(([id, text, sub]) => {
      const b = el('button', { type: 'button', class: 'tf-j-chip', 'data-id': id, role: mehrfach ? null : 'radio' }, el('span', { text }), sub ? el('small', { text: sub }) : null);
      b.addEventListener('click', () => {
        if (mehrfach) { if (set.has(id)) set.delete(id); else if (!max || set.size < max) set.add(id); else { A().toast('Höchstens ' + max + ' – nimm erst einen anderen weg'); return; } }
        else { set.clear(); set.add(id); }
        zeichne(); fn(mehrfach ? [...set] : id);
      });
      box.appendChild(b);
    });
    zeichne();
    return box;
  }
  function textFeld(label, wert, ph, fn, max) {
    const t = el('textarea', { class: 'tf-input tf-j-text', rows: '2', maxlength: String(max || 160), placeholder: ph || '' }); t.value = wert || '';
    t.addEventListener('input', () => fn(t.value));
    return el('label', { class: 'tf-field' }, el('span', { text: label }), t);
  }
  function zahlFeld(label, wert, o, fn) {
    const i = el('input', { class: 'tf-input', type: 'number', inputmode: 'decimal', min: String(o.min), max: String(o.max), step: String(o.step || 1), value: wert == null ? '' : String(wert) });
    i.addEventListener('input', () => fn(i.value === '' ? null : +i.value));
    return el('label', { class: 'tf-field' }, el('span', { text: label }), i);
  }
  // Ernährung: Vorschlag aus Referenzgewicht und Trainingsumfang (Eiweiß 1,6–2,0 g/kg, ISSN; Kohlenhydrate je nach Trainingsstunden, Burke 2011; Fett um 1 g/kg)
  function wochenStunden(wochen) { const h = localDate(), ab = plus(h, -7 * (wochen || 4)); return (rowsOf('belastung') || []).filter((b) => b && b.date > ab && b.date <= h).reduce((s, b) => s + (+b.min || 0), 0) / 60 / (wochen || 4); }
  const KH_SPANNE = (stunden) => (stunden < 0.5 ? [3, 5] : stunden < 1.5 ? [5, 7] : stunden < 3.5 ? [6, 10] : [8, 12]);
  function makroVorschlag() {
    const kg = +athlet().gewicht_ref_kg || 70, wh = wochenStunden(4), tag = wh / 7, sp = KH_SPANNE(tag);
    const p = runde(1.8 * kg, 5), fe = runde(1.0 * kg, 5), kh = runde(((sp[0] + sp[1]) / 2) * kg, 10);
    return { kg, wh, sp, p, fe, kh, kcal: runde(4 * p + 4 * kh + 9 * fe, 50) };
  }
  const ZIEL_CHIPS = [['zielzeit', 'Zielzeit im Hauptrennen'], ['bestzeiten', 'Neue Bestzeiten'], ['gesund', 'Gesund durchs Jahr'], ['konstant', 'Konstant trainieren'], ['staerker', 'Stärker werden'], ['freude', 'Mehr Freude am Training']];
  const BEOB = [['schlaf', 'Schlaf'], ['hrv', 'HRV'], ['ruhepuls', 'Ruhepuls'], ['gewicht', 'Gewicht'], ['stress', 'Stress & Body Battery'], ['schmerz', 'Schmerz & Verletzungen'], ['zyklus', 'Zyklus']];
  const KOERPER = [['halten', 'Gewicht halten'], ['kraft', 'Kraft und Muskeln aufbauen'], ['ref', 'Referenzgewicht für W/kg festlegen'], ['egal', 'Kein Thema für mich']];
  const STIL_INFO = [['iphone', 'iPhone', 'Wie bisher: hell oder dunkel wie dein Gerät'], ['glass', 'Glass', 'Dein Bild hinter allem, Karten aus Milchglas, weiße Schrift'], ['calm', 'Calm', 'Warmes Creme, weiße Karten, weiche Schatten'], ['editorial', 'Editorial', 'Papier, Überschriften mit Serifen, Linien statt Karten'], ['night', 'Night', 'Dunkle Seite, tiefgraue Karten'], ['kinetic', 'Kinetic', 'Weiß, fast schwarze Schrift, kräftige Linien, große Zahlen']];
  const ORTE = [['wasser', 'Am Wasser'], ['berge', 'In den Bergen'], ['halle', 'In der Halle'], ['stadt', 'In der Stadt'], ['eigen', 'Mein eigenes Foto']];
  function listeVorschlaege() {
    const a = athlet(), Z = sicher(() => (window.tfAlltag ? window.tfAlltag.ziele(localDate()) : null)), bett = a.schlafen_min || a.bett_min;
    const uhr = (m) => String(Math.floor((m % 1440) / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    return [['plan', 'Training laut Plan', 'hakt sich selbst ab'], ['eiweiss', 'Eiweißziel' + (Z && Z.p ? ' ' + Z.p.g + ' g' : ''), 'hakt sich selbst ab'], ['checkin', 'Check-in am Morgen', 'hakt sich selbst ab'],
      ['schritte', 'Schritte: ' + nf(a.schritte_ziel || 8000), 'hakt sich selbst ab · Garmin'], ['trinken', 'Trinken' + (Z && Z.w && Z.w.ml ? ' ' + nf(Z.w.ml / 1000, 1) + ' l' : ''), 'hakt sich selbst ab'],
      ['mobil', '10 Minuten Mobility'], ['licht', 'Licht aus' + (bett ? ' um ' + uhr(bett) : '')], ['alkohol', 'Kein Alkohol'], ['dehnen', 'Dehnen'], ['offline', 'Abends ohne Bildschirm']];
  }
  const AUTO = new Set(['plan', 'eiweiss', 'checkin', 'schritte', 'trinken']);

  const FRAGEN = [
    { id: 'ziel', kurz: 'Ziel 2027', frage: 'Was macht 2027 für dich zu einem richtig guten Jahr?',
      intro() {
        const z = hauptrennen(), h = localDate(), B = (rowsOf('belastung') || []).filter((b) => b && b.date > plus(h, -90) && b.date <= h);
        return (z ? 'Im Kalender steht ' + (z.prio === 'A' ? 'dein Hauptrennen ' : '') + z.name + ' am ' + tagKurz(z.datum) + ' – in ' + nf(z.in_tagen) + ' Tagen' + (z.ziel_s ? ', Ziel ' + zeitTxt(z.ziel_s) : '') + '. ' : 'Im Kalender steht noch kein Rennen. ')
          + (B.length ? 'In den letzten 90 Tagen: ' + nf(B.length) + ' Einheiten, zusammen ' + std(B.reduce((s, b) => s + (+b.min || 0), 0)) + '.' : 'Aus den letzten 90 Tagen sind noch keine Einheiten da.');
      },
      ui(w, set) { w = w || {}; return [wahlKnoepfe(ZIEL_CHIPS, w.c, true, 6, (c) => (w = Object.assign({}, w, { c }), set(w))), textFeld('Das eine, was 2027 großartig macht – in deinen Worten', w.t, 'z. B. „Unter 9 Stunden ins Ziel und dabei gesund bleiben“', (t) => { (w = Object.assign({}, w, { t }), set(w)); })]; },
      ok: (w) => !!(w && ((w.c && w.c.length) || (w.t && w.t.trim()))),
      async speichern(w) { if (w.t && w.t.trim()) await merken('ziel', 'Ziel 2027: ' + w.t.trim()); return [w.t && w.t.trim() ? 'Dein Ziel 2027: „' + kurzZitat(w.t, 90) + '“' : 'Ziel 2027: ' + (w.c || []).map((x) => (ZIEL_CHIPS.find((y) => y[0] === x) || [0, x])[1]).join(', ')]; } },
    { id: 'tage', kurz: 'Trainingstage', frage: 'An wie vielen Tagen pro Woche willst du 2027 trainieren?',
      intro(v) {
        const h = localDate(), ab = plus(h, -56), B = (rowsOf('belastung') || []).filter((b) => b && b.date > ab && b.date <= h && (+b.min || 0) >= 15);
        const tage = {}; B.forEach((b) => { tage[b.date] = (tage[b.date] || 0) + 1; });
        const n = Object.keys(tage).length, doppelt = Object.values(tage).filter((x) => x >= 2).length, min = B.reduce((s, b) => s + (+b.min || 0), 0);
        const vor = v.ziel && v.ziel.t ? 'Für „' + kurzZitat(v.ziel.t, 50) + '“ zählt vor allem, dass du dranbleibst. ' : '';
        return vor + (B.length ? 'In den letzten 8 Wochen hast du an Ø ' + nf(n / 8, 1) + ' Tagen pro Woche trainiert, ' + std(min / 8) + ' pro Woche' + (doppelt ? ', an ' + doppelt + ' Tagen zweimal' : '') + '.' : 'Aus den letzten 8 Wochen sind noch keine Einheiten da.');
      },
      ui(w, set) { w = w || {}; return [wahlKnoepfe([['3', '3 Tage'], ['4', '4 Tage'], ['5', '5 Tage'], ['6', '6 Tage'], ['7', '7 Tage']], w.n, false, 0, (n) => (w = Object.assign({}, w, { n }), set(w))),
        wahlKnoepfe([['d', 'Zwei Einheiten an einem Tag sind okay']], w.d ? ['d'] : [], true, 1, (d) => (w = Object.assign({}, w, { d: d.includes('d') }), set(w)))]; },
      ok: (w) => !!(w && w.n),
      async speichern(w) { const t = 'Trainiert 2027 an ' + w.n + ' Tagen pro Woche' + (w.d ? ', auch zweimal am Tag' : ''); await merken('tage', t); return [t]; } },
    { id: 'bestzeiten', kurz: 'Bestzeiten', frage: 'Welche Bestzeiten willst du 2027 knacken?',
      intro(v) {
        const Z = sicher(() => (window.tfLeistung ? window.tfLeistung.zieleLesen() : {}), {}) || {}, k = Object.keys(Z);
        return (k.length ? 'Schon eingetragen: ' + k.map((x) => distName(x) + ' in ' + zeitTxt(Z[x].s) + (Z[x].bis ? ' bis ' + tagKurz(Z[x].bis) : '')).join(', ') + '. Passt das noch?' : 'Noch keine Zielzeiten eingetragen.')
          + (v.tage && v.tage.n ? ' Mit ' + v.tage.n + ' Trainingstagen pro Woche rechnet Dreiklang, was bis dahin machbar ist.' : '');
      },
      ui(w, set) {
        const Z0 = sicher(() => (window.tfLeistung ? window.tfLeistung.zieleLesen() : {}), {}) || {};
        w = w && w.z ? w : { z: JSON.parse(JSON.stringify(Z0)) };
        const box = el('div', { class: 'tf-j-ziele' }), msg = el('p', { class: 'tf-msg', role: 'status' });
        const zeichne = () => {
          box.replaceChildren(...Object.keys(w.z).map((k) => {
            const zt = el('input', { class: 'tf-input', value: zeitTxt(w.z[k].s).replace(/ (h|min)$/, ''), 'aria-label': 'Zielzeit ' + distName(k), inputmode: 'numeric' });
            const bis = el('input', { class: 'tf-input', type: 'date', value: w.z[k].bis || '', 'aria-label': 'Bis wann' });
            zt.addEventListener('change', () => { const s = zeitLesen(zt.value, k); if (s) { w.z[k].s = s; set(w); setMsg(msg, ''); } else setMsg(msg, 'Zeit für ' + distName(k) + ' bitte als 36:00 oder 8:45:00.', 'err'); });
            bis.addEventListener('change', () => { if (/^\d{4}-\d\d-\d\d$/.test(bis.value)) w.z[k].bis = bis.value; else delete w.z[k].bis; set(w); });
            const weg = el('button', { type: 'button', class: 'tf-j-x', 'aria-label': distName(k) + ' entfernen' }, svgIco('i-x'));
            weg.addEventListener('click', () => { delete w.z[k]; set(w); zeichne(); });
            return el('div', { class: 'tf-j-zielz' }, el('b', { text: distName(k) }), zt, bis, weg);
          }));
          if (!Object.keys(w.z).length) box.appendChild(el('p', { class: 'tf-note', text: 'Noch keine – trag unten eine ein oder geh weiter.' }));
        };
        zeichne();
        const sel = el('select', { class: 'tf-input', 'aria-label': 'Distanz' }), K = DIST();
        ['lauf', 'tri', 'rad', 'schwimmen'].forEach((s) => { if (!K[s]) return; const g = el('optgroup', { label: K[s].name }); Object.keys(K[s].items).forEach((d) => g.appendChild(el('option', { value: s + '_' + d, text: distName(s + '_' + d) }))); sel.appendChild(g); });
        const zt = el('input', { class: 'tf-input', placeholder: 'Zeit, z. B. 36:00', 'aria-label': 'Zielzeit', inputmode: 'numeric' }), bis = el('input', { class: 'tf-input', type: 'date', 'aria-label': 'Bis wann' });
        const dazu = knopf('Dazu', 'tf-btn-ghost', () => { const s = zeitLesen(zt.value, sel.value); if (!s) { setMsg(msg, 'Zeit bitte als 36:00 (Minuten) oder 8:45:00 (Stunden).', 'err'); return; } w.z[sel.value] = Object.assign({ s }, /^\d{4}-\d\d-\d\d$/.test(bis.value) ? { bis: bis.value } : {}); zt.value = ''; bis.value = ''; setMsg(msg, ''); set(w); zeichne(); });
        set(w);
        return [box, el('div', { class: 'tf-j-neu' }, sel, zt, bis, dazu), msg];
      },
      ok: () => true,
      async speichern(w) {
        const Z = w && w.z ? w.z : {};
        await rSetzen('ziele', Object.keys(Z).length ? Z : null);
        return Object.keys(Z).length ? ['Zielzeiten: ' + Object.keys(Z).map((k) => distName(k) + ' ' + zeitTxt(Z[k].s)).join(', ')] : [];
      },
      knapp: (w) => (w && w.z ? Object.keys(w.z).length : 0) },
    { id: 'koerper', kurz: 'Körper', frage: 'Was soll dein Körper 2027 machen?',
      intro() {
        const G = (rowsOf('gewicht') || []).filter((r) => r && r.kg), g = G[G.length - 1], ref = +athlet().gewicht_ref_kg;
        const g90 = g ? G.slice().reverse().find((r) => r.date <= plus(g.date, -84)) : null;
        let t = g ? 'Zuletzt gewogen: ' + nf(g.kg, 1) + ' kg am ' + tagKurz(g.date) + (g90 ? ', vor drei Monaten ' + nf(g90.kg, 1) + ' kg' : '') + '. ' : 'Noch kein Gewicht von Garmin. ';
        t += ref ? 'Dein Referenzgewicht für Watt pro Kilo: ' + nf(ref, 1) + ' kg.' : '';
        if (g && g90 && (g90.kg - g.kg) / g90.kg > 0.05) t += ' Das sind ' + nf(g90.kg - g.kg, 1) + ' kg weniger in drei Monaten. Bei viel Training kann das heißen, dass dir Energie fehlt – war es nicht so geplant, sprich es ärztlich ab.';
        return t;
      },
      ui(w, set) {
        w = w || {}; const extra = el('div');
        const zeigeKg = () => { extra.replaceChildren(w.w === 'ref' ? zahlFeld('Referenzgewicht in kg', w.kg != null ? w.kg : +athlet().gewicht_ref_kg || null, { min: 35, max: 160, step: 0.5 }, (kg) => set(Object.assign(w, { kg }))) : ''); };
        zeigeKg();
        return [wahlKnoepfe(KOERPER, w.w, false, 0, (x) => { w = Object.assign({}, w, { w: x }); if (x === 'ref' && w.kg == null) w.kg = +athlet().gewicht_ref_kg || null; set(w); zeigeKg(); }), extra];
      },
      ok: (w) => !!(w && w.w && (w.w !== 'ref' || (w.kg >= 35 && w.kg <= 160))),
      async speichern(w) {
        const name = (KOERPER.find((x) => x[0] === w.w) || [0, ''])[1], out = [];
        if (w.w === 'ref' && !bsp() && !coachAn()) { const j = await A().api('POST', '/api/profil', { gewicht_ref_kg: Math.round(w.kg * 2) / 2 }); A().patch('athlet', [j.profil]); out.push('Referenzgewicht: ' + nf(Math.round(w.kg * 2) / 2, 1) + ' kg'); }
        await merken('koerper', 'Körper 2027: ' + name + (w.w === 'ref' ? ' (' + nf(w.kg, 1) + ' kg)' : ''));
        return out.length ? out : ['Körper 2027: ' + name];
      } },
    { id: 'rennen', kurz: 'Rennen', frage: 'Welche Rennen machst du 2027 – oder überlegst du?',
      intro() {
        const L = saisonListe();
        return L.length ? 'Im Kalender: ' + L.slice(0, 4).map((r) => r.prio + ' · ' + r.name + ', ' + tagKurz(r.datum) + ' ' + r.datum.slice(0, 4) + (r.ziel_s ? ', Ziel ' + zeitTxt(r.ziel_s) : '')).join('; ') + (L.length > 4 ? ' und ' + (L.length - 4) + ' weitere' : '') + '. Stimmt das so – oder fehlt eins?' : 'Im Kalender steht noch kein Rennen. Trag ein, was du machst oder überlegst – A ist dein Hauptrennen.';
      },
      ui(w, set) {
        set({ ok: true });
        const liste = el('div', { class: 'tf-j-rennen' }), msg = el('p', { class: 'tf-msg', role: 'status' });
        const zeichne = () => { const L = saisonListe(); liste.replaceChildren(...(L.length ? L.map((r) => el('div', { class: 'tf-j-rz' }, el('span', { class: 'tf-j-prio', text: r.prio }), el('span', null, el('b', { text: r.name }), el('small', { text: tagKurz(r.datum) + ' ' + r.datum.slice(0, 4) + ' · in ' + nf(r.in_tagen) + ' Tagen' + (r.ziel_s ? ' · Ziel ' + zeitTxt(r.ziel_s) : '') }))))
          : [el('p', { class: 'tf-note', text: 'Noch kein Rennen.' })])); };
        zeichne();
        const name = el('input', { class: 'tf-input', maxlength: '60', placeholder: 'Name, z. B. Ironman Frankfurt', 'aria-label': 'Name des Rennens' });
        const datum = el('input', { class: 'tf-input', type: 'date', min: localDate(), 'aria-label': 'Datum' });
        const sel = el('select', { class: 'tf-input', 'aria-label': 'Distanz' }), K = DIST();
        ['tri', 'lauf', 'rad', 'schwimmen'].forEach((s) => { if (!K[s]) return; const g = el('optgroup', { label: K[s].name }); Object.keys(K[s].items).forEach((d) => g.appendChild(el('option', { value: s + '_' + d, text: distName(s + '_' + d) }))); sel.appendChild(g); });
        const prio = el('select', { class: 'tf-input', 'aria-label': 'Wie wichtig' }, el('option', { value: 'A', text: 'A – Hauptrennen' }), el('option', { value: 'B', text: 'B – wichtig' }), el('option', { value: 'C', text: 'C – Training' }));
        const ziel = el('input', { class: 'tf-input', placeholder: 'Zielzeit (frei lassen geht)', 'aria-label': 'Zielzeit', inputmode: 'numeric' });
        const f = el('form', { class: 'tf-j-form tf-j-rform', autocomplete: 'off' }, name, el('div', { class: 'tf-gym-2' }, datum, sel), el('div', { class: 'tf-gym-2' }, prio, ziel), knopf('Rennen eintragen', 'tf-btn-ghost', null, { type: 'submit' }), msg);
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const n = name.value.trim(), [sp, di] = sel.value.split('_'), zs = ziel.value.trim() ? zeitLesen(ziel.value, sel.value) : null;
          if (!n || !/^\d{4}-\d\d-\d\d$/.test(datum.value)) { setMsg(msg, 'Bitte Name und Datum.', 'err'); return; }
          if (ziel.value.trim() && !zs) { setMsg(msg, 'Zielzeit bitte als 8:45 oder 36:00.', 'err'); return; }
          if (bsp() || coachAn()) { setMsg(msg, 'Im Beispiel wird nichts gespeichert.', 'err'); return; }
          try {
            setMsg(msg, 'Speichert …');
            const j = await A().api('POST', '/api/wettkampf', Object.assign({ name: n.slice(0, 60), datum: datum.value, sport: sp, distanz: sel.value.slice(sp.length + 1), prio: prio.value }, zs ? { ziel_s: zs } : {}));
            A().patch('wettkaempfe', roh('wettkaempfe').filter((x) => x.id !== j.row.id).concat([j.row]));
            NEU_RENNEN.push(n + ' (' + prio.value + ', ' + tagKurz(datum.value) + ')');
            name.value = ''; ziel.value = ''; setMsg(msg, 'Eingetragen: ' + n + '.'); zeichne();
          } catch (e) { setMsg(msg, 'Nicht gespeichert: ' + e.message, 'err'); }
          void di;
        });
        return [liste, el('details', { class: 'tf-j-mehr', open: saisonListe().length ? null : '' }, el('summary', { text: 'Rennen eintragen' }), f), knopf('Saison & Rennen bearbeiten', 'tf-btn-ghost tf-j-link', () => T.geh('rennen/saison'))];
      },
      ok: () => true,
      async speichern() { const L = saisonListe(), out = ['Rennen im Kalender: ' + L.length]; if (NEU_RENNEN.length) out.push('Neu eingetragen: ' + NEU_RENNEN.join(', ')); NEU_RENNEN.length = 0; return out; } },
    { id: 'gesundheit', kurz: 'Gesundheit', frage: 'Was willst du bei deiner Gesundheit im Blick haben?',
      intro() {
        const h = localDate(), E = (rowsOf('erholung') || []).filter((r) => r && r.date <= h && r.date > plus(h, -91) && r.schlaf_h > 0);
        let t = '';
        if (E.length >= 10) {
          const m = E.reduce((s, r) => s + r.schlaf_h, 0) / E.length, wt = (d) => new Date(d + 'T12:00:00Z').getUTCDay(); // Nacht = Tag des Aufwachens
          const woche = E.filter((r) => wt(r.date) >= 1 && wt(r.date) <= 5), we = E.filter((r) => wt(r.date) === 0 || wt(r.date) === 6);
          const d = woche.length >= 4 && we.length >= 2 ? we.reduce((s, r) => s + r.schlaf_h, 0) / we.length - woche.reduce((s, r) => s + r.schlaf_h, 0) / woche.length : 0;
          t = 'Seit ' + tagKurz(E[0].date) + ' hast du im Schnitt ' + std(m * 60) + ' geschlafen' + (d > 0.25 ? ', unter der Woche ' + dauer(d * 60) + ' kürzer als am Wochenende' : d < -0.25 ? ', am Wochenende ' + dauer(-d * 60) + ' kürzer' : '') + '. ';
        } else t = 'Für Schlaf gibt es noch zu wenige Nächte. ';
        const e = (rowsOf('erholung') || []).slice().reverse().find((r) => r.hrv_lo != null || r.rhr_lo != null);
        if (e) t += 'Normal ist bei dir: ' + [e.hrv_lo != null ? 'HRV ' + Math.round(e.hrv_lo) + '–' + Math.round(e.hrv_hi) + ' ms' : null, e.rhr_lo != null ? 'Ruhepuls ' + Math.round(e.rhr_lo) + '–' + Math.round(e.rhr_hi) : null].filter(Boolean).join(', ') + '.';
        return t;
      },
      ui(w, set) {
        w = w || {}; const a = athlet(), opt = BEOB.filter((x) => x[0] !== 'zyklus' || a.geschlecht === 'w' || (R().zyklus && R().zyklus.an));
        return [wahlKnoepfe(opt, w.b, true, 7, (b) => (w = Object.assign({}, w, { b }), set(w))), textFeld('Was ist für dich normal? (frei lassen geht)', w.t, 'z. B. „Unter 7 Stunden Schlaf bin ich platt“', (t) => { (w = Object.assign({}, w, { t }), set(w)); })];
      },
      ok: (w) => !!(w && w.b && w.b.length),
      async speichern(w) {
        const namen = (w.b || []).map((x) => (BEOB.find((y) => y[0] === x) || [0, x])[1]);
        await merken('beobachten', 'Behält im Blick: ' + namen.join(', '));
        if (w.t && w.t.trim()) await merken('normal', 'Normal für mich: ' + w.t.trim());
        return ['Im Blick: ' + namen.join(', ')].concat(w.t && w.t.trim() ? ['Dein Normal: „' + kurzZitat(w.t, 80) + '“'] : []);
      } },
    { id: 'ernaehrung', kurz: 'Ernährung', frage: 'Willst du feste Ziele für Eiweiß, Kohlenhydrate und Fett?',
      intro() {
        const h = localDate(), N = roh('garmin_ernaehrung').filter((r) => r && r.eintraege > 0 && r.date > plus(h, -7)), a = athlet(), E = R().ernaehrung;
        let t = N.length ? 'Garmin Connect: an ' + N.length + ' der letzten 7 Tage Mahlzeiten protokolliert, Ø ' + Math.round(N.reduce((s, r) => s + r.eiweiss_g, 0) / N.length) + ' g Eiweiß und ' + Math.round(N.reduce((s, r) => s + r.kh_g, 0) / N.length) + ' g Kohlenhydrate. ' : 'In Garmin Connect sind diese Woche keine Mahlzeiten protokolliert. ';
        const Z = sicher(() => window.tfAlltag.ziele(h));
        t += a.protein_g || E ? 'Deine Ziele: Eiweiß ' + (a.protein_g || (Z && Z.p ? Z.p.g : '–')) + ' g' + (E ? ', Kohlenhydrate ' + (E.kh === 'auto' ? 'nach Training' : E.kh + ' g') + ', Fett ' + E.fe + ' g' : '') + '.' : 'Feste Ziele fehlen noch – Eiweiß rechnet Dreiklang bisher automatisch' + (Z && Z.p ? ' (' + Z.p.g + ' g)' : '') + '.';
        return t;
      },
      ui(w, set) {
        const V = makroVorschlag(), E = R().ernaehrung || {}, a = athlet();
        w = Object.assign({ p: a.protein_g || V.p, khm: E.kh && E.kh !== 'auto' ? 'fest' : 'auto', kh: E.kh && E.kh !== 'auto' ? +E.kh : V.kh, f: E.fe || V.fe }, w || {});
        const extra = el('div', { class: 'tf-j-makro' });
        const kcal = () => runde(4 * (w.p || 0) + 4 * (w.khm === 'auto' ? V.kh : w.kh || 0) + 9 * (w.f || 0), 50);
        const summe = el('p', { class: 'tf-note tf-j-kcal' });
        const neuSumme = () => { summe.textContent = nb('Ergibt etwa ' + nf(kcal()) + ' kcal an einem Tag mit ' + (V.wh >= 1 ? std(V.wh / 7 * 60) : 'wenig') + ' Training (dein Schnitt der letzten 4 Wochen).'); };
        const zeige = () => {
          if (w.w !== 'ja') { extra.replaceChildren(); return; }
          extra.replaceChildren(
            el('p', { class: 'tf-note', text: nb('Vorschlag aus deinem Referenzgewicht (' + nf(V.kg, 1) + ' kg) und ' + std(V.wh * 60) + ' Training pro Woche: Eiweiß 1,6–2,0 g pro kg, Kohlenhydrate ' + V.sp[0] + '–' + V.sp[1] + ' g pro kg an deinen Trainingstagen, Fett um 1 g pro kg.') }),
            el('div', { class: 'tf-gym-2' }, zahlFeld('Eiweiß (g pro Tag)', w.p, { min: 20, max: 400, step: 5 }, (p) => { w.p = p; set(w); neuSumme(); }), zahlFeld('Fett (g pro Tag)', w.f, { min: 20, max: 300, step: 5 }, (f) => { w.f = f; set(w); neuSumme(); })),
            el('p', { class: 'tf-j-label', text: 'Kohlenhydrate' }),
            wahlKnoepfe([['auto', 'Nach Training', 'mehr an langen Tagen'], ['fest', 'Fester Wert']], w.khm, false, 0, (m) => { w.khm = m; set(w); zeige(); }),
            w.khm === 'fest' ? zahlFeld('Kohlenhydrate (g pro Tag)', w.kh, { min: 50, max: 1200, step: 10 }, (kh) => { w.kh = kh; set(w); neuSumme(); }) : '',
            summe);
          neuSumme();
        };
        const opt = [['ja', 'Ja, Ziele festlegen'], ['nein', 'Nein, nur mitschreiben']].concat(a.protein_g || R().ernaehrung ? [['behalten', 'Meine Ziele behalten']] : []);
        set(w); zeige();
        return [wahlKnoepfe(opt, w.w, false, 0, (x) => { w.w = x; set(w); zeige(); }), extra];
      },
      ok: (w) => !!(w && w.w && (w.w !== 'ja' || (w.p >= 20 && w.p <= 400 && w.f >= 20 && w.f <= 300 && (w.khm === 'auto' || (w.kh >= 50 && w.kh <= 1200))))),
      weiter: (w) => (w && w.w === 'ja' ? 'Ja, Ziele speichern' : null),
      async speichern(w) {
        if (w.w !== 'ja') return [w.w === 'nein' ? 'Ernährung: nur mitschreiben, keine festen Ziele' : 'Ernährung: Ziele bleiben'];
        if (!bsp() && !coachAn()) { const j = await A().api('POST', '/api/profil', { protein_g: Math.round(w.p) }); A().patch('athlet', [j.profil]); }
        await rSetzen('ernaehrung', { kh: w.khm === 'auto' ? 'auto' : Math.round(w.kh), fe: Math.round(w.f), at: localDate() });
        return ['Ernährung: Eiweiß ' + Math.round(w.p) + ' g, Kohlenhydrate ' + (w.khm === 'auto' ? 'nach Training' : Math.round(w.kh) + ' g') + ', Fett ' + Math.round(w.f) + ' g'];
      } },
    { id: 'liste', kurz: 'Checkliste', frage: 'Was gehört jeden Tag dazu – egal, was sonst passiert?',
      intro(v) {
        const h = localDate(), ck = roh('checkins').filter((c) => c && c.date > plus(h, -28) && c.date <= h).length;
        const S = roh('garmin_tage').filter((r) => r && r.steps > 0 && r.date > plus(h, -14) && r.date < h), st = S.length ? Math.round(S.reduce((s, r) => s + r.steps, 0) / S.length) : null;
        return 'Check-in an ' + ck + ' der letzten 28 Tage' + (st ? ', im Schnitt ' + nf(st) + ' Schritte am Tag' : '') + '. ' + (v.ernaehrung && v.ernaehrung.w === 'ja' ? 'Dein neues Eiweißziel kann die Liste selbst abhaken. ' : '') + 'Höchstens acht Punkte – was sich selbst abhakt, steht dabei.';
      },
      ui(w, set) {
        const V = listeVorschlaege(), alt = (R().liste && Array.isArray(R().liste.i)) ? R().liste.i : [];
        const eigene = alt.filter((x) => !V.some((y) => y[0] === x[0]));
        const opt = V.concat(eigene.map((x) => [x[0], x[1]]));
        w = w && Array.isArray(w.i) ? w : { i: alt.length ? alt.map((x) => x[0]) : ['plan', 'eiweiss', 'checkin'] };
        const box = el('div'), zeichne = () => box.replaceChildren(wahlKnoepfe(opt, w.i, true, 8, (i) => { w = Object.assign({}, w, { i }); set(w); }));
        zeichne(); set(w);
        const neu = el('input', { class: 'tf-input', maxlength: '40', placeholder: 'Eigener Punkt, z. B. „Rumpf 10 Minuten“', 'aria-label': 'Eigener Punkt' });
        const dazu = knopf('Dazu', 'tf-btn-ghost', () => {
          const t = neu.value.replace(/[<>]/g, '').trim(); if (!t) return;
          if (w.i.length >= 8) { A().toast('Höchstens acht Punkte'); return; }
          const id = 'e' + Math.random().toString(36).slice(2, 8); opt.push([id, t]); w = Object.assign({}, w, { i: w.i.concat([id]) }); neu.value = ''; set(w); zeichne();
        });
        LISTE_OPT = opt;
        return [box, el('div', { class: 'tf-j-neu' }, neu, dazu)];
      },
      ok: (w) => !!(w && w.i && w.i.length),
      async speichern(w) {
        const opt = LISTE_OPT || listeVorschlaege(), items = w.i.map((id) => { const o = opt.find((x) => x[0] === id); return o ? [id, String(o[1]).slice(0, 40), AUTO.has(id) ? 1 : 0] : null; }).filter(Boolean).slice(0, 8);
        await rSetzen('liste', { i: items, at: localDate() });
        return ['Checkliste: ' + items.map((x) => x[1]).join(', ')];
      } },
    { id: 'stil', kurz: 'Stil', frage: 'Wie soll Dreiklang aussehen?',
      intro: () => 'Fünf Stile oder wie bisher. Tippen zeigt den Stil sofort – du kannst ihn jederzeit unter Profil → Darstellung ändern.',
      ui(w, set) {
        w = w || { s: (stilLesen() || {}).s || 'iphone' }; set(w);
        const box = el('div', { class: 'tf-j-stile', role: 'radiogroup', 'aria-label': 'Stil' });
        const zeichne = () => box.replaceChildren(...STIL_INFO.map(([id, name, sub]) => {
          const b = el('button', { type: 'button', role: 'radio', class: 'tf-j-stil', 'data-stil': id, 'aria-checked': String(w.s === id) }, el('span', { class: 'tf-j-muster tf-j-m-' + id, 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), el('b', { text: name }), el('small', { text: sub }));
          b.addEventListener('click', () => { w = Object.assign({}, w, { s: id }); set(w); stilAnwenden(Object.assign({}, stilLesen() || {}, { s: id }), true); zeichne(); });
          return b;
        }));
        zeichne();
        return [box];
      },
      ok: (w) => !!(w && STILE[w.s]),
      async speichern(w) { const st = Object.assign({}, stilLesen() || {}, { s: w.s }); await stilSpeichern(st); return ['Stil: ' + (STIL_INFO.find((x) => x[0] === w.s) || [0, w.s])[1]]; } },
    { id: 'farben', kurz: 'Farben', frage: 'Welche Farbe – eine oder zwei?',
      intro: (v) => (v.stil && v.stil.s === 'glass' ? 'Bei Glass sind Linien und Balken weiß – die Farbe bekommt nur, was am meisten zählt. ' : '') + 'Die erste Farbe ist dein Akzent, die zweite die zweite Farbe in Diagrammen. Grün, Gelb und Rot bleiben für den Zustand reserviert.',
      ui(w, set) {
        w = w || { f: ((stilLesen() || {}).f || []).slice(0, 2) }; set(w);
        const dunkel = document.documentElement.dataset.theme === 'dark';
        const opt = Object.keys(FARBEN).map((k) => [k, FARBEN[k][2]]);
        const box = wahlKnoepfe(opt, w.f, true, 2, (f) => { w = Object.assign({}, w, { f }); set(w); stilAnwenden(Object.assign({}, stilLesen() || {}, { f }), true); });
        box.querySelectorAll('.tf-j-chip').forEach((b) => { const f = FARBEN[b.dataset.id]; b.prepend(el('i', { class: 'tf-j-farbe', style: 'background:' + f[dunkel ? 1 : 0], 'aria-hidden': 'true' })); });
        const std0 = knopf('Standard (Dreiklang-Pink)', 'tf-btn-ghost tf-j-link', () => { w = { f: [] }; set(w); stilAnwenden(Object.assign({}, stilLesen() || {}, { f: [] }), true); box.querySelectorAll('.tf-j-chip').forEach((b) => b.setAttribute('aria-pressed', 'false')); });
        return [box, std0];
      },
      ok: () => true,
      async speichern(w) { const st = Object.assign({}, stilLesen() || {}, { f: (w && w.f) || [] }); await stilSpeichern(st); return ['Farben: ' + ((w && w.f && w.f.length) ? w.f.map((k) => FARBEN[k][2]).join(' und ') : 'Standard')]; } },
    { id: 'ort', kurz: 'Ort', frage: 'Wo trainierst du am liebsten?',
      intro: (v) => ((v.stil && v.stil.s) || (stilLesen() || {}).s) === 'glass' ? 'Bei Glass liegt dieser Ort als Bild hinter allem.' : 'Dein Ort liegt als Bild hinter allem, wenn du den Stil Glass nimmst.',
      ui(w, set) {
        w = w || { o: (stilLesen() || {}).ort || null }; set(w);
        const tipp = el('div'), foto = el('div');
        const zeigeTipp = () => {
          const s = (stilLesen() || {}).s;
          tipp.replaceChildren((w.o === 'berge' || w.o === 'wasser') && s !== 'glass' ? el('div', { class: 'tf-j-tipp' }, el('span', { text: 'Berge und Wasser wirken am schönsten mit Glass: dein Bild hinter allem.' }), knopf('Glass nehmen', 'tf-btn-primary', async () => { const st = Object.assign({}, stilLesen() || {}, { s: 'glass', ort: w.o }); stilAnwenden(st, true); JS.wert.stil = { s: 'glass' }; zeigeTipp(); })) : '');
        };
        const zeigeFoto = () => {
          if (w.o !== 'eigen') { foto.replaceChildren(); return; }
          const i = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/heic', class: 'tf-j-datei', 'aria-label': 'Foto wählen' }), msg = el('p', { class: 'tf-msg', role: 'status' });
          i.addEventListener('change', async () => { const d = i.files && i.files[0]; if (!d) return; setMsg(msg, 'Wird verkleinert …'); const ok = await fotoSpeichern(d); setMsg(msg, ok ? 'Gespeichert – nur auf diesem Gerät, es geht nicht an den Server.' : 'Dieses Bild konnte nicht gelesen werden.', ok ? '' : 'err'); if (ok) stilAnwenden(Object.assign({}, stilLesen() || {}, { ort: 'eigen' }), true); });
          foto.replaceChildren(el('label', { class: 'tf-field' }, el('span', { text: 'Dein Foto (bleibt auf diesem Gerät)' }), i), msg);
        };
        zeigeTipp(); zeigeFoto();
        return [wahlKnoepfe(ORTE, w.o, false, 0, (o) => { w = Object.assign({}, w, { o }); set(w); stilAnwenden(Object.assign({}, stilLesen() || {}, { ort: o }), true); zeigeTipp(); zeigeFoto(); }), tipp, foto];
      },
      ok: (w) => !!(w && w.o),
      async speichern(w) { const st = Object.assign({}, stilLesen() || {}, { ort: w.o }); if (JS.wert.stil && JS.wert.stil.s) st.s = JS.wert.stil.s; await stilSpeichern(st); return ['Ort: ' + (ORTE.find((x) => x[0] === w.o) || [0, w.o])[1]]; } },
    { id: 'bildschirme', kurz: 'Heute', frage: 'Was soll Heute dazu zeigen?',
      intro: () => 'Heute zeigt schon deinen Tune, „Dein Training heute“, die Woche und was gerade dran ist. Diese Karten kommen auf Wunsch dazu – Ernährung, Rennplan und „Was Dreiklang über dich weiß“ findest du immer im Profil und unter Gesundheit und Training.',
      ui(w, set) {
        const v = JS.wert, std0 = bildschirmeStd(v);
        w = w && Array.isArray(w.k) ? w : { k: std0 }; set(w);
        const TEILE = [['liste', 'Checkliste', (R().liste && R().liste.i && R().liste.i.length) || (v.liste && v.liste.i && v.liste.i.length) ? 'Deine Punkte zum Abhaken' : 'Erst Punkte wählen (Frage 8)'], ['letzte', 'Letzte Einheit', 'Mit Strecke, an beiden Enden 500 m kürzer'], ['gewicht', 'Gewicht', 'Letzte Messung und 30 Tage'], ['makros', 'Makros heute', 'Eiweiß, Kohlenhydrate und Fett gegen deine Ziele']];
        return [el('div', { class: 'tf-j-schalter' }, ...TEILE.map(([id, t, sub]) => {
          const cb = el('input', { type: 'checkbox' }); cb.checked = w.k.includes(id);
          cb.addEventListener('change', () => { const k = new Set(w.k); if (cb.checked) k.add(id); else k.delete(id); w = { k: [...k] }; set(w); });
          return el('label', { class: 'tf-switch' }, cb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, t, el('small', { text: sub })));
        }))];
      },
      ok: () => true,
      async speichern(w) { await rSetzen('bildschirme', { k: (w && w.k) || [] }); const N = { liste: 'Checkliste', letzte: 'Letzte Einheit', gewicht: 'Gewicht', makros: 'Makros' }; return ['Heute zeigt dazu: ' + ((w && w.k && w.k.length) ? w.k.map((k) => N[k]).join(', ') : 'nichts Zusätzliches')]; } },
  ];
  let NEU_RENNEN = [], LISTE_OPT = null;
  function bildschirmeStd(v) {
    const b = R().bildschirme; if (b && Array.isArray(b.k)) return b.k.slice();
    const k = ['letzte'];
    if ((R().liste && R().liste.i && R().liste.i.length) || (v && v.liste && v.liste.i && v.liste.i.length)) k.unshift('liste');
    if (v && v.gesundheit && (v.gesundheit.b || []).includes('gewicht')) k.push('gewicht');
    if ((v && v.ernaehrung && v.ernaehrung.w === 'ja') || R().ernaehrung) k.push('makros');
    return k;
  }
  const zeigt = (k) => bildschirmeStd(null).includes(k);

  let JS = null; // Stand des Gesprächs, solange die Seite offen ist: { schritt: -1 Start | 0…11 | 12 Ende, wert, gespeichert }
  function jsNeu() { const j = J(); JS = { schritt: j.fertig || !(j.schritt > 0) ? -1 : Math.min(j.schritt, FRAGEN.length - 1), wert: Object.assign({}, j.a || {}), gespeichert: [] }; }
  function renderJahr() {
    const box = document.getElementById('jahr-box'); if (!box) return;
    if (!JS) jsNeu();
    const n = FRAGEN.length;
    if (JS.schritt < 0) return jahrStart(box);
    if (JS.schritt >= n) return jahrEnde(box);
    const q = FRAGEN[JS.schritt], i = JS.schritt;
    T.kopf({ titel: 'Dein Jahr 2027', sub: 'Frage ' + (i + 1) + ' von ' + n + ' · ' + q.kurz });
    const intro = sicher(() => q.intro(JS.wert), '') || '';
    let wert = JS.wert[q.id];
    const weiter = knopf('Weiter', 'tf-btn-primary tf-j-weiter', null), msg = el('p', { class: 'tf-msg', role: 'status' });
    const pruefe = () => { const ok = !!sicher(() => q.ok(wert), false); weiter.disabled = !ok; const t = q.weiter ? q.weiter(wert) : null; weiter.textContent = t || (i === n - 1 ? 'Fertig' : 'Weiter'); };
    const set = (w) => { wert = w; JS.wert[q.id] = w; pruefe(); };
    const teile = sicher(() => q.ui(wert, set), []) || [];
    pruefe();
    weiter.addEventListener('click', async () => {
      if (weiter.disabled) return;
      weiter.disabled = true; setMsg(msg, 'Speichert …');
      try {
        const g = (await q.speichern(wert)) || [];
        JS.gespeichert = JS.gespeichert.filter((x) => x.id !== q.id).concat([{ id: q.id, t: g }]);
        const knapp = q.knapp ? q.knapp(wert) : wert, a = {}; a[q.id] = knappWert(knapp);
        const fertig = i === n - 1;
        await jSetzen(Object.assign({ a, schritt: fertig ? 0 : i + 1 }, fertig ? { fertig: localDate() } : { fertig: null }));
        JS.schritt = i + 1; window.scrollTo(0, 0); renderJahr();
      } catch (e) { setMsg(msg, 'Nicht gespeichert: ' + e.message, 'err'); weiter.disabled = false; }
    });
    const zurueck = knopf('Zurück', 'tf-btn-ghost', () => { JS.schritt = i - 1; window.scrollTo(0, 0); renderJahr(); });
    const skip = knopf('Überspringen', 'tf-btn-ghost', async () => { JS.schritt = i + 1; await jSetzen({ schritt: Math.min(i + 1, n - 1) }).catch(() => {}); window.scrollTo(0, 0); renderJahr(); });
    const fort = el('div', { class: 'tf-j-fort', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(n), 'aria-valuenow': String(i + 1), 'aria-label': 'Frage ' + (i + 1) + ' von ' + n }, ...FRAGEN.map((f, k) => el('i', { class: k < i ? 'tf-j-f-ok' : k === i ? 'tf-j-f-jetzt' : '' })));
    const c = el('article', { class: 'tf-card tf-j-frage', 'data-ebene': 'offen', 'aria-live': 'polite' },
      fort,
      intro ? el('p', { class: 'tf-j-intro' }, el('span', { text: nb(intro) }), el('small', { class: 'tf-quelle', text: garminDa() ? quelleText('uhr', 1) : 'Aus deinen Daten' })) : null,
      el('h2', { class: 'tf-j-titel', text: q.frage }), ...teile,
      bsp() || coachAn() ? el('p', { class: 'tf-note', text: 'Im Beispiel wird nichts gespeichert.' }) : null,
      el('div', { class: 'tf-j-fuss' }, i > 0 ? zurueck : el('span'), skip, weiter), msg);
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c));
  }
  const knappWert = (w) => { // im Konto nur flach: Zahlen, Text, Wahrheitswerte, Listen aus Text
    if (w == null || typeof w !== 'object') return w;
    const o = {}; Object.entries(w).forEach(([k, v]) => { if (v == null || typeof v === 'number' || typeof v === 'boolean') o[k] = v; else if (typeof v === 'string') o[k] = v.slice(0, 160); else if (Array.isArray(v) && v.every((x) => typeof x === 'string')) o[k] = v.slice(0, 20); });
    return o;
  };
  function jahrStart(box) {
    const j = J(), n = FRAGEN.length, gs = garminStatus(), L = quellen().filter((x) => x.garmin);
    T.kopf({ titel: 'Dein Jahr 2027', sub: 'Erst deine Daten, dann ' + n + ' Fragen – eine nach der anderen' });
    const c1 = karte({ id: 'karte-jahr-daten', icon: 'i-sync', farbe: 'blue', titel: 'Deine Daten', sub: 'Bevor ich frage: was schon da ist', offen: true });
    c1.append(el('p', { class: 'tf-j-status tf-j-' + gs.stufe }, el('i', { class: 'tf-j-punkt', style: '--c:var(--tf-' + (gs.stufe === 'ok' ? 'green' : gs.stufe === 'fehler' ? 'red' : 'gray') + ')', 'aria-hidden': 'true' }), el('span', { text: 'Garmin: ' + gs.text })),
      el('div', { class: 'tf-j-qs tf-j-kompakt' }, ...L.slice(0, 4).map(quelleZeile)), knopf('Alle Datenquellen', 'tf-btn-ghost tf-j-link', () => T.geh('profil/daten')));
    const kaputt = gs.stufe === 'fehler' || (gs.stufe === 'aus' && !ohne());
    const c2 = lageKarte('karte-jahr-lage');
    const los = knopf(j.schritt > 0 && !j.fertig ? 'Weitermachen (Frage ' + (j.schritt + 1) + ')' : j.fertig ? 'Gespräch noch einmal führen' : 'Los geht’s', 'tf-btn-primary', () => { JS.schritt = j.schritt > 0 && !j.fertig ? Math.min(j.schritt, n - 1) : 0; window.scrollTo(0, 0); renderJahr(); });
    const c3 = el('article', { class: 'tf-card tf-j-los', 'data-ebene': 'offen' },
      el('h2', { text: j.fertig ? 'Zuletzt geführt am ' + tagKurz(j.fertig) : n + ' Fragen, etwa 4 Minuten' }),
      el('p', { class: 'tf-note', text: kaputt ? 'Garmin hakt gerade – du kannst trotzdem anfangen. Wo Zahlen fehlen, steht „fehlt“; frag später noch einmal, wenn die Daten wieder kommen.' : 'Jede Frage beginnt mit dem, was deine Daten schon sagen. Gespeichert wird nach jeder Frage – du kannst jederzeit aufhören.' }),
      el('div', { class: 'tf-j-knoepfe' }, kaputt ? knopf('Erst Garmin reparieren', 'tf-btn-ghost', () => (A().showGarmin ? A().showGarmin() : T.geh('profil/garmin'))) : null, los));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c3, c2, c1));
  }
  function jahrEnde(box) {
    T.kopf({ titel: 'Dein Jahr 2027', sub: 'Fertig – das hat Dreiklang gespeichert' });
    const G = JS.gespeichert.flatMap((x) => x.t || []);
    const c1 = karte({ id: 'karte-jahr-gespeichert', icon: 'i-check', farbe: 'green', titel: 'Gespeichert', sub: G.length ? 'In deinem Konto – nur du siehst es' : 'Diesmal nichts Neues', offen: true });
    c1.append(el('ul', { class: 'tf-j-gesp' }, ...G.map((t) => el('li', { text: nb(t) }))), el('div', { class: 'tf-j-knoepfe' }, knopf('Was Dreiklang über dich weiß', 'tf-btn-primary', () => T.geh('profil/gedaechtnis')), knopf('Zu Heute', 'tf-btn-ghost', () => T.geh('heute'))));
    const c2 = karte({ id: 'karte-jahr-wo', icon: 'i-monitor', farbe: 'indigo', titel: 'Wo du Dreiklang haben willst', sub: 'Schon online – nur mit deiner Anmeldung', offen: true });
    c2.append(el('p', { class: 'tf-note', text: 'Dreiklang läuft schon im Netz: nur mit deinem Konto zu sehen und für Suchmaschinen gesperrt. Aufs iPhone: in Safari Teilen → „Zum Home-Bildschirm“, dann startet es wie eine App. Am Laptop: im Browser auf „Installieren“.' }),
      el('p', { class: 'tf-note', text: 'Neue Zahlen kommen jeden Morgen von Garmin – sofort mit „Aktualisieren“ oben rechts. Das Gespräch kannst du jederzeit wiederholen, unter Profil → Dein Jahr 2027.' }));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c1, c2)); // verlässt du die Seite, beginnt das nächste Mal wieder mit deinen Daten (p4: Kopfzeile)
  }

  /* =====================================================================
     5 · Strecke: die Form aus serie.strecke (Server, Version 69) – ohne Kartenhintergrund, Norden oben,
     an beiden Enden 500 m kürzer. Kilometer als Punkte, ein Maßstab unten links.
     ===================================================================== */
  function streckeSvg(st, o) {
    o = o || {};
    const xy = st && Array.isArray(st.xy) ? st.xy : [], n = Math.floor(xy.length / 2); if (n < 2) return null;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = xy[2 * i], y = xy[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const W = o.w || 320, H = o.h || 200, pad = o.pad == null ? 16 : o.pad, s = Math.min((W - 2 * pad) / Math.max(1, x1 - x0), (H - 2 * pad) / Math.max(1, y1 - y0));
    const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2, P = (i) => [ox + (xy[2 * i] - x0) * s, H - (oy + (xy[2 * i + 1] - y0) * s)];
    const r = (v) => Math.round(v * 10) / 10;
    let d = ''; for (let i = 0; i < n; i++) { const p = P(i); d += (i ? 'L' : 'M') + r(p[0]) + ' ' + r(p[1]); }
    const lab = 'Strecke von Kilometer ' + nf(st.von_km, 1) + ' bis ' + nf(st.bis_km, 1) + ', an beiden Enden 500 Meter gekürzt';
    const root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-j-strecke' + (o.mini ? ' tf-j-mini' : ''), role: 'img', 'aria-label': lab, preserveAspectRatio: 'xMidYMid meet' });
    svg('path', { d, class: 'tf-j-schatten', fill: 'none' }, root);
    svg('path', { d, class: 'tf-j-linie', fill: 'none', 'data-zeichnen': '1' }, root);
    if (!o.mini && Array.isArray(st.km)) {
      const K = []; for (let i = 0; i + 1 < st.km.length; i += 2) K.push([st.km[i], st.km[i + 1]]);
      const jede = K.length > 40 ? 10 : K.length > 16 ? 5 : 1;
      K.forEach(([i, km]) => { if (i >= n) return; const p = P(i), gross = km % (jede >= 5 ? jede : 5) === 0; if (km % jede) return; svg('circle', { cx: r(p[0]), cy: r(p[1]), r: gross ? 3.2 : 2, class: 'tf-j-km' }, root); if (gross) { const t = svg('text', { x: r(p[0] + 6), y: r(p[1] - 6), class: 'tf-j-kmt' }, root); t.textContent = km; } });
      // Maßstab: 1 km, 500 m oder 5 km – je nachdem, was passt (Einheit der Form: 10 m)
      const m = [5000, 2000, 1000, 500, 200].find((x) => (x / 10) * s <= W * 0.3) || 200, L = (m / 10) * s;
      svg('path', { d: 'M' + pad + ' ' + (H - 8) + 'h' + r(L), class: 'tf-j-mass' }, root);
      const t = svg('text', { x: pad, y: H - 12, class: 'tf-j-kmt' }, root); t.textContent = m >= 1000 ? m / 1000 + ' km' : m + ' m';
    }
    const a = P(0), b = P(n - 1);
    svg('circle', { cx: r(a[0]), cy: r(a[1]), r: o.mini ? 2.5 : 4, class: 'tf-j-anfang' }, root);
    svg('circle', { cx: r(b[0]), cy: r(b[1]), r: o.mini ? 2.5 : 4, class: 'tf-j-ende' }, root);
    return root;
  }
  function streckeKarte(E, S) { // Analyse einer Einheit
    if (!S || !S.strecke) return null;
    const st = S.strecke, c = karte({ id: 'ei-strecke', icon: 'i-pin', farbe: 'mint', titel: 'Strecke', sub: 'Kilometer ' + nf(st.von_km, 1) + ' bis ' + nf(st.bis_km, 1) + ' · an beiden Enden 500 m kürzer', quelle: einheitGeraet(E.id) || null });
    const s = streckeSvg(st, { w: 340, h: 230 }); if (s) c.append(el('div', { class: 'tf-j-sbox' }, s));
    c.append(el('p', { class: 'tf-note', text: 'Start und Ziel fehlen absichtlich: So liegt dein Zuhause nicht auf der Karte. Gespeichert ist nur die Form der Strecke, keine Koordinaten. Norden ist oben.' }));
    return c;
  }

  /* =====================================================================
     6 · Heute: Checkliste, letzte Einheit, Gewicht, Makros – und „Garmin …“ an Tune und Woche
     ===================================================================== */
  function eigenTag(d) { const tb = (window.tfAlltag && window.tfAlltag.tb ? sicher(() => window.tfAlltag.tb(d)) : null) || roh('tagebuch').find((r) => r && r.date === d) || {}; return tb; }
  function tagSumme(d) { // eigene Einträge und Garmin Connect: die größere Summe zählt – sonst stünde dieselbe Mahlzeit doppelt da
    const tb = eigenTag(d), M = Array.isArray(tb.m) ? tb.m : [], g = roh('garmin_ernaehrung').find((r) => r && r.date === d && r.eintraege > 0) || null;
    const eP = +tb.p || 0, eK = M.reduce((s, x) => s + (+x[2] || 0), 0), eF = M.reduce((s, x) => s + (+x[3] || 0), 0);
    const p = Math.max(eP, g ? +g.eiweiss_g || 0 : 0), kh = Math.max(eK, g ? +g.kh_g || 0 : 0), fe = Math.max(eF, g ? +g.fett_g || 0 : 0);
    const quellen0 = [eP || M.length ? 'Deine Eingabe' : null, g ? 'Garmin Connect' : null].filter(Boolean);
    return { p, kh, fe, kcal: Math.round(4 * p + 4 * kh + 9 * fe), M, g, quellen: quellen0, leer: !eP && !M.length && !g };
  }
  function trainingMinHeute(d) {
    const B = (rowsOf('belastung') || []).filter((b) => b && b.date === d).reduce((s, b) => s + (+b.min || 0), 0);
    const P = d === localDate() ? (sicher(() => (window.tfPlan && tfPlan.heuteEinheiten ? tfPlan.heuteEinheiten() : []), []) || []).reduce((s, x) => s + (+x.min || 0), 0) : 0;
    return Math.max(B, P);
  }
  function makroZiele(d) {
    const a = athlet(), kg = +a.gewicht_ref_kg || 70, E = R().ernaehrung || {}, Z = sicher(() => (window.tfAlltag ? window.tfAlltag.ziele(d) : null));
    const p = (Z && Z.p && Z.p.g) || runde(1.8 * kg, 5), sp = KH_SPANNE(trainingMinHeute(d) / 60);
    const kh = E.kh && E.kh !== 'auto' ? { lo: +E.kh, hi: +E.kh, auto: false } : { lo: runde(sp[0] * kg, 10), hi: runde(sp[1] * kg, 10), auto: true };
    const fe = +E.fe || runde(kg, 5);
    return { p, kh, fe, kcal: runde(4 * p + 4 * ((kh.lo + kh.hi) / 2) + 9 * fe, 50), fest: !!(a.protein_g || R().ernaehrung), th: trainingMinHeute(d) / 60 };
  }
  // Checkliste: von selbst abgehakt, wenn die Daten es zeigen – sonst mit einem Tipp
  function autoStand(id, d) {
    const SP = { laufen: ['run'], rad: ['bike'], schwimmen: ['swim'], kraft: ['kraft', 'strength'], mobil: ['mobil'] };
    if (id === 'plan') {
      const L = d === localDate() ? sicher(() => (window.tfPlan && tfPlan.heuteEinheiten ? tfPlan.heuteEinheiten() : null), null) : null; if (!L) return null;
      if (!L.length) return { ok: true, sub: 'Heute kein Training geplant' };
      const B = (rowsOf('belastung') || []).filter((b) => b && b.date === d), ok = L.every((s) => B.some((b) => (SP[s.sport] || [s.sport]).includes(b.sport) && (+b.min || 0) >= Math.min(20, (+s.min || 0) * 0.5)));
      return { ok, sub: ok ? 'Erledigt laut Uhr' : L.length + (L.length === 1 ? ' Einheit' : ' Einheiten') + ' geplant' };
    }
    if (id === 'eiweiss') { const z = makroZiele(d).p, p = tagSumme(d).p; return { ok: p >= z, sub: p + ' von ' + z + ' g' }; }
    if (id === 'checkin') { const ok = roh('checkins').some((c) => c && c.date === d); return { ok, sub: ok ? 'Erledigt' : 'Noch offen' }; }
    if (id === 'schritte') { const t = roh('garmin_tage').find((r) => r && r.date === d), z = +athlet().schritte_ziel || 8000; if (!t || t.steps == null) return { ok: false, sub: 'Noch keine Schritte von Garmin' }; return { ok: t.steps >= z, sub: nf(t.steps) + ' von ' + nf(z) + ' · ' + garminText('uhr') }; }
    if (id === 'trinken') { const Z = sicher(() => window.tfAlltag.ziele(d)), w = +eigenTag(d).w || 0, z = Z && Z.w ? Z.w.ml : 2500; return { ok: w >= z, sub: nf(w / 1000, 1) + ' von ' + nf(z / 1000, 1) + ' l' }; }
    return null;
  }
  function listeKarte() {
    const L = (R().liste && Array.isArray(R().liste.i)) ? R().liste.i.filter((x) => Array.isArray(x) && x[0] && x[1]) : [];
    if (!L.length || !zeigt('liste')) return null;
    const d = localDate(), tb = eigenTag(d), ab = new Set(Array.isArray(tb.c) ? tb.c : []), nurLesen = bsp() || coachAn();
    const Z = L.map(([id, text, auto]) => { const a = auto ? sicher(() => autoStand(id, d)) : null; return { id, text, auto: !!(auto && a), ok: a ? a.ok : ab.has(id), sub: a ? a.sub : null }; });
    const fertig = Z.filter((z) => z.ok).length;
    const c = karte({ id: 'home-liste-karte', icon: 'i-list', farbe: 'green', titel: 'Heute abhaken', sub: fertig + ' von ' + Z.length + ' erledigt' + (fertig === Z.length ? ' – alles drin' : ''), offen: true });
    c.append(el('div', { class: 'tf-j-liste' }, ...Z.map((z) => {
      const b = el('button', { type: 'button', class: 'tf-j-haken', role: 'checkbox', 'aria-checked': String(z.ok), 'data-id': z.id, disabled: z.auto || nurLesen ? '' : null },
        el('span', { class: 'tf-j-box', 'aria-hidden': 'true' }, svgIco('i-check')), el('span', { class: 'tf-j-ht' }, el('b', { text: z.text }), z.sub || z.auto ? el('small', { text: nb([z.sub, z.auto ? 'hakt sich selbst ab' : null].filter(Boolean).join(' · ')) }) : null));
      if (!z.auto && !nurLesen) b.addEventListener('click', () => {
        if (!window.tfAlltag || !window.tfAlltag.tbAendern) return;
        window.tfAlltag.tbAendern(d, (r) => { const s = new Set(Array.isArray(r.c) ? r.c : []); if (s.has(z.id)) s.delete(z.id); else s.add(z.id); r.c = [...s].slice(0, 12); });
        try { localStorage.setItem('tf:liste:' + d, JSON.stringify((eigenTag(d).c) || [])); } catch (e) { /* nur Gerätespeicher */ }
        heuteZeichnen();
      });
      return b;
    })), el('button', { type: 'button', class: 'tf-gym-link tf-j-bearbeiten', text: 'Punkte ändern' }));
    c.querySelector('.tf-j-bearbeiten').addEventListener('click', () => { if (!JS) jsNeu(); JS.schritt = FRAGEN.findIndex((q) => q.id === 'liste'); T.geh('profil/jahr'); });
    return c;
  }
  function letzteId() {
    const h = localDate(), B = (rowsOf('belastung') || []).filter((b) => b && !b.eigen && /^\d{1,20}$/.test(String(b.id)) && b.date >= plus(h, -7) && b.date <= h && (+b.min || 0) >= 10);
    const E = new Map(roh('garmin_einheiten').map((e) => [String(e.id), e]));
    B.sort((x, y) => { const a = (E.get(String(x.id)) || {}).start || x.date, b = (E.get(String(y.id)) || {}).start || y.date; return a < b ? 1 : -1; });
    return B.length ? String(B[0].id) : null;
  }
  function letzteKarte() {
    if (!zeigt('letzte') || coachAn()) return null;
    const id = letzteId(); if (!id) return null;
    const X = window.tfEinheit, E = X && X.holen ? sicher(() => X.holen(id)) : null, g = roh('garmin_einheiten').find((e) => String(e.id) === id) || {};
    const name = (E && E.G && E.G.name) || g.name || 'Einheit', zeit = (g.start || '').slice(11, 16);
    const c = karte({ id: 'home-letzte-karte', icon: { run: 'i-run', bike: 'i-bike', swim: 'i-swim' }[E && E.B ? E.B.sport : ''] || 'i-flame', farbe: { run: 'mint', bike: 'orange', swim: 'blue' }[E && E.B ? E.B.sport : ''] || 'gray', titel: 'Letzte Einheit', sub: name + ' · ' + relTag(g.date || localDate()) + (zeit ? ' ' + zeit + ' Uhr' : ''), quelle: garminDa() ? einheitGeraet(id) : null });
    const kv = [g.dur_s ? ['Dauer', dauer(g.dur_s / 60)] : null, g.dist_m > 100 ? ['Strecke', nf(g.dist_m / 1000, 1) + ' km'] : null, g.np_w || g.avg_w ? ['Leistung', (g.np_w || g.avg_w) + ' W'] : g.avg_hr ? ['Ø Puls', g.avg_hr + ' bpm'] : null].filter(Boolean);
    c.append(el('div', { class: 'tf-j-kpis' }, ...kv.map(([k, v]) => el('div', null, el('small', { text: k }), el('b', { class: 'num', 'data-zaehlen': '1', text: nb(v) })))));
    const S = E && X.serie ? sicher(() => X.serie(E, () => heuteZeichnen())) : null;
    if (S && S.strecke) { const s = streckeSvg(S.strecke, { w: 320, h: 150 }); if (s) c.append(el('div', { class: 'tf-j-sbox tf-j-sheute' }, s), el('small', { class: 'tf-note tf-j-snote', text: 'An beiden Enden 500 m kürzer – dein Zuhause liegt nicht darauf.' })); }
    else if (S === undefined) c.append(el('div', { class: 'tf-j-sbox tf-j-sheute tf-j-laedt', 'aria-hidden': 'true' }));
    c.classList.add('tf-j-tippbar'); c.tabIndex = 0; c.setAttribute('role', 'link'); c.setAttribute('aria-label', 'Letzte Einheit: ' + name + ' – Analyse öffnen');
    const auf = () => T.geh('heute/einheit/' + id);
    c.addEventListener('click', auf); c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); auf(); } });
    return c;
  }
  function gewichtKarte() {
    if (!zeigt('gewicht')) return null;
    const G = (rowsOf('gewicht') || []).filter((r) => r && r.kg), g = G[G.length - 1]; if (!g) return null;
    const ab = plus(localDate(), -30), L = G.filter((r) => r.date >= ab), v = L[0], diff = v && v !== g ? g.kg - v.kg : null;
    const c = karte({ id: 'home-gewicht-karte', icon: 'i-scale', farbe: 'indigo', titel: 'Gewicht', sub: 'Zuletzt ' + relTag(g.date) + (diff != null ? ' · 30 Tage ' + (diff > 0 ? '+' : diff < 0 ? '−' : '±') + nf(Math.abs(diff), 1) + ' kg' : ''), quelle: garminDa() ? quelleText('waage', 0) : null });
    c.append(el('div', { class: 'tf-j-gross' }, el('b', { class: 'num', 'data-zaehlen': '1', text: nf(g.kg, 1) }), el('span', { class: 'tf-u', text: 'kg' })));
    if (L.length >= 3) { const s = mini(L.map((r) => r.mittel7 || r.kg)); if (s) c.append(s); }
    return c;
  }
  function mini(werte) { // kleine Linie ohne Achsen
    const v = werte.filter((x) => x != null && isFinite(x)); if (v.length < 2) return null;
    const lo = Math.min(...v), hi = Math.max(...v), W = 300, H = 44, sp = hi - lo || 1;
    const d = v.map((x, i) => (i ? 'L' : 'M') + Math.round((i / (v.length - 1)) * W) + ' ' + Math.round(H - 4 - ((x - lo) / sp) * (H - 8))).join('');
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-j-spark', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
    svg('path', { d, fill: 'none', class: 'tf-j-linie', 'data-zeichnen': '1' }, s);
    return s;
  }
  function balken(name, wert, lo, hi, einheit) {
    const voll = hi > 0 ? Math.min(1, wert / hi) : 0, im = wert >= lo && wert <= hi * 1.15, ton = wert >= lo ? (im ? 'green' : 'blue') : 'gray';
    return el('div', { class: 'tf-j-bal' }, el('span', { class: 'tf-j-bal-k' }, el('b', { text: name }), el('small', { text: nb(nf(Math.round(wert)) + ' von ' + (lo === hi ? nf(hi) : nf(lo) + '–' + nf(hi)) + ' ' + einheit) })),
      el('span', { class: 'tf-j-bal-s', role: 'img', 'aria-label': name + ': ' + Math.round(wert) + ' ' + einheit }, el('i', { style: 'width:' + Math.round(voll * 100) + '%;--c:var(--tf-' + ton + ')' })));
  }
  function makroKarte(id, ganz) {
    if (!ganz && !zeigt('makros')) return null;
    const d = localDate(), S = tagSumme(d), Z = makroZiele(d);
    const c = karte({ id: id || 'home-makros-karte', icon: 'i-food', farbe: 'orange', titel: ganz ? 'Heute gegessen' : 'Makros heute', sub: S.leer ? 'Noch nichts eingetragen' : (S.quellen.join(' und ') + ' · ' + nf(S.kcal) + ' kcal'), quelle: S.g && garminDa() ? 'Garmin Connect' + (S.quellen.length > 1 ? ' und deine Eingabe' : '') : null, offen: !!ganz });
    c.append(el('div', { class: 'tf-j-bals' }, balken('Eiweiß', S.p, Z.p, Z.p, 'g'), balken('Kohlenhydrate', S.kh, Z.kh.lo, Z.kh.hi, 'g'), balken('Fett', S.fe, Math.round(Z.fe * 0.8), Z.fe, 'g')));
    if (ganz) c.append(el('p', { class: 'tf-note', text: nb('Kohlenhydrate ' + (Z.kh.auto ? 'nach Training: heute ' + dauer(Z.th * 60) + ' → ' + KH_SPANNE(Z.th)[0] + '–' + KH_SPANNE(Z.th)[1] + ' g pro kg' : 'als fester Wert') + '. kcal gerechnet aus Eiweiß, Kohlenhydraten und Fett.' + (Z.fest ? '' : ' Feste Ziele fehlen noch – das sind Richtwerte.')) }));
    else { c.classList.add('tf-j-tippbar'); c.tabIndex = 0; c.setAttribute('role', 'link'); const auf = () => T.geh('gesundheit/ernaehrung'); c.addEventListener('click', auf); c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') auf(); }); }
    return c;
  }
  function heuteZeichnen() {
    const sec = document.getElementById('heute'); if (!sec || coachAn()) return;
    const platz = (id, karte0) => { const n = document.getElementById(id); if (!n) return; if (karte0) { n.replaceChildren(karte0); n.hidden = false; } else { n.replaceChildren(); n.hidden = true; } };
    platz('home-liste', sicher(listeKarte));
    platz('home-letzte', sicher(letzteKarte));
    const ex = document.getElementById('home-extra');
    if (ex) { const k = [sicher(gewichtKarte), sicher(() => makroKarte())].filter(Boolean); ex.replaceChildren(...k); ex.hidden = !k.length; ex.classList.toggle('tf-j-zwei', k.length === 2); }
    // Garmin-Angabe an den Karten mit Garmin-Daten
    const ga = garminDa();
    sicher(() => quelleIn(document.getElementById('home-hero'), ga ? quelleText('uhr', 1) : ''));
    sicher(() => quelleIn(document.getElementById('home-woche'), ga ? quelleText('uhr', 0) : ''));
  }

  /* =====================================================================
     7 · Seite Ernährung: heute gegen deine Ziele, Eiweiß der letzten 7 Tage, eintragen, Ziele
     ===================================================================== */
  function renderErnaehrung() {
    const box = document.getElementById('ernaehrung-box'); if (!box) return;
    const d = localDate(), Z = makroZiele(d), nurLesen = bsp() || coachAn();
    const c1 = makroKarte('karte-ern-heute', true);
    // Mahlzeit eintragen
    const c2 = karte({ id: 'karte-ern-eintragen', icon: 'i-plus', farbe: 'green', titel: 'Mahlzeit eintragen', sub: 'Name und Gramm – Eiweiß zählt bei „Heute notiert“ mit', offen: true });
    const S = tagSumme(d), msg = el('p', { class: 'tf-msg', role: 'status' });
    const f = el('form', { class: 'tf-j-form tf-j-mahl', autocomplete: 'off' });
    const nm = el('input', { class: 'tf-input', maxlength: '40', placeholder: 'z. B. Haferflocken mit Quark', 'aria-label': 'Mahlzeit' });
    const zahl = (l) => el('input', { class: 'tf-input', type: 'number', inputmode: 'numeric', min: '0', max: '500', step: '1', placeholder: l, 'aria-label': l + ' in g' });
    const iP = zahl('Eiweiß'), iK = zahl('KH'), iF = zahl('Fett');
    f.append(nm, el('div', { class: 'tf-j-drei' }, el('label', { class: 'tf-field' }, el('span', { text: 'Eiweiß g' }), iP), el('label', { class: 'tf-field' }, el('span', { text: 'KH g' }), iK), el('label', { class: 'tf-field' }, el('span', { text: 'Fett g' }), iF)), knopf('Eintragen', 'tf-btn-primary', null, { type: 'submit', disabled: nurLesen ? '' : null }), msg);
    const speichern = (m) => {
      if (!window.tfAlltag || !window.tfAlltag.tbAendern) return;
      window.tfAlltag.tbAendern(d, (r) => { const L = Array.isArray(r.m) ? r.m : []; if (L.length >= 12) return; r.m = L.concat([m]); r.p = Math.min(500, (+r.p || 0) + m[1]); });
      setTimeout(renderErnaehrung, 60);
    };
    f.addEventListener('submit', (ev) => {
      ev.preventDefault(); if (nurLesen) return;
      const n = nm.value.replace(/[<>]/g, '').trim(), p = Math.round(+iP.value || 0), k = Math.round(+iK.value || 0), fe = Math.round(+iF.value || 0);
      if (!n) { setMsg(msg, 'Bitte einen Namen.', 'err'); return; }
      if (p > 300 || k > 500 || fe > 300) { setMsg(msg, 'Eiweiß bis 300 g, Kohlenhydrate bis 500 g, Fett bis 300 g.', 'err'); return; }
      if ((S.M || []).length >= 12) { setMsg(msg, 'Höchstens 12 Mahlzeiten am Tag.', 'err'); return; }
      speichern([n.slice(0, 40), p, k, fe]); setMsg(msg, 'Eingetragen.');
    });
    const zuletzt = []; roh('tagebuch').slice().reverse().forEach((r) => (Array.isArray(r.m) ? r.m : []).forEach((m) => { if (zuletzt.length < 6 && !zuletzt.some((x) => x[0] === m[0])) zuletzt.push(m); }));
    if (zuletzt.length && !nurLesen) c2.append(el('p', { class: 'tf-j-label', text: 'Schnell noch einmal' }), el('div', { class: 'tf-j-wahl' }, ...zuletzt.map((m) => { const b = el('button', { type: 'button', class: 'tf-j-chip' }, el('span', { text: m[0] }), el('small', { text: m[1] + ' g Eiweiß · ' + m[2] + ' g KH' })); b.addEventListener('click', () => speichern(m.slice(0, 4))); return b; })));
    c2.append(f);
    if (S.M && S.M.length) c2.append(el('p', { class: 'tf-j-label', text: 'Heute' }), el('div', { class: 'tf-j-mahlzeiten' }, ...S.M.map((m, i) => {
      const x = el('button', { type: 'button', class: 'tf-j-x', 'aria-label': m[0] + ' löschen', disabled: nurLesen ? '' : null }, svgIco('i-x'));
      x.addEventListener('click', () => { window.tfAlltag.tbAendern(d, (r) => { const L = Array.isArray(r.m) ? r.m.slice() : []; const weg = L.splice(i, 1)[0]; r.m = L; if (weg) r.p = Math.max(0, (+r.p || 0) - (+weg[1] || 0)); }); setTimeout(renderErnaehrung, 60); });
      return el('div', { class: 'tf-j-mz' }, el('span', null, el('b', { text: m[0] }), el('small', { text: m[1] + ' g Eiweiß · ' + m[2] + ' g KH · ' + m[3] + ' g Fett' })), x);
    })));
    // Eiweiß 7 Tage
    const c3 = karte({ id: 'karte-ern-woche', icon: 'i-bars', farbe: 'indigo', titel: 'Eiweiß, letzte 7 Tage', sub: 'Gegen dein Ziel von ' + Z.p + ' g' });
    const T7 = []; for (let i = 6; i >= 0; i--) { const t = plus(d, -i), s = tagSumme(t); T7.push({ t, p: s.p, leer: s.leer }); }
    const max = Math.max(Z.p * 1.25, ...T7.map((x) => x.p)), WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    c3.append(el('div', { class: 'tf-j-saeulen', role: 'img', 'aria-label': 'Eiweiß der letzten 7 Tage: ' + T7.map((x) => WT[new Date(x.t + 'T12:00:00Z').getUTCDay()] + ' ' + x.p + ' g').join(', ') },
      el('i', { class: 'tf-j-ziellinie', style: 'bottom:' + Math.round((Z.p / max) * 100) + '%', 'aria-hidden': 'true' }),
      ...T7.map((x) => el('span', { class: 'tf-j-saeule' + (x.p >= Z.p ? ' tf-j-ok' : '') + (x.leer ? ' tf-j-leer' : '') }, el('i', { style: 'height:' + Math.max(2, Math.round((x.p / max) * 100)) + '%' }), el('small', { text: WT[new Date(x.t + 'T12:00:00Z').getUTCDay()] })))));
    c3.append(el('p', { class: 'tf-note', text: 'An ' + T7.filter((x) => x.p >= Z.p).length + ' von 7 Tagen erreicht. Leere Tage: nichts eingetragen – das zählt nicht als zu wenig.' }));
    // Ziele
    const c4 = karte({ id: 'karte-ern-ziele', icon: 'i-target', farbe: 'pink', titel: 'Deine Ziele', sub: Z.fest ? 'Von dir festgelegt' : 'Noch keine festen Ziele – Richtwerte' });
    const E = R().ernaehrung || {};
    c4.append(zeileKV('Eiweiß', Z.p + ' g pro Tag', athlet().protein_g ? 'dein Ziel' : 'automatisch'), zeileKV('Kohlenhydrate', E.kh && E.kh !== 'auto' ? E.kh + ' g pro Tag' : 'nach Training: ' + KH_SPANNE(0.2)[0] + '–' + KH_SPANNE(5)[1] + ' g pro kg', 'Burke 2011'), zeileKV('Fett', Z.fe + ' g pro Tag', 'um 1 g pro kg'), zeileKV('Ergibt', 'etwa ' + nf(Z.kcal) + ' kcal heute', 'gerechnet'));
    c4.append(el('div', { class: 'tf-j-knoepfe' }, knopf(Z.fest ? 'Ziele ändern' : 'Ziele festlegen', 'tf-btn-ghost', () => { if (!JS) jsNeu(); JS.schritt = FRAGEN.findIndex((q) => q.id === 'ernaehrung'); T.geh('profil/jahr'); })),
      el('p', { class: 'tf-note', text: 'Grundlage: Eiweiß 1,6–2,0 g pro kg und Tag (International Society of Sports Nutrition, Jäger 2017), Kohlenhydrate nach Trainingsstunden des Tages (Burke 2011), Fett nicht unter 20 % der Energie (ACSM, Thomas 2016).' }));
    // So trägst du ein
    const c5 = karte({ id: 'karte-ern-wie', icon: 'i-info', farbe: 'gray', titel: 'So trägst du Essen ein', sub: 'Drei Wege – nimm für jede Mahlzeit nur einen' });
    c5.append(el('ol', { class: 'tf-j-wie' }, el('li', { text: 'In Garmin Connect unter „Ernährung“: kommt beim nächsten Abruf von selbst hierher.' }), el('li', { text: 'Hier oben unter „Mahlzeit eintragen“: Name und Gramm – kurze Wege für Gerichte, die du oft isst.' }), el('li', { text: 'Bei „Heute notiert“: nur Eiweiß, mit +10 und +20 g.' })),
      el('p', { class: 'tf-note', text: 'Trägst du denselben Tag in Garmin Connect und hier ein, zählt die größere Summe – so steht nichts doppelt.' }), knopf('Heute notiert', 'tf-btn-ghost tf-j-link', () => T.geh('gesundheit/protokoll')));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c1, c2, c3, c4, c5));
  }

  /* =====================================================================
     8 · Rennplan: alle Rennen auf einer Linie mit Phasen, diese Woche, deine Zonen
     ===================================================================== */
  const PHASE_FARBE = { vorbereitung: 'gray', grundlage: 'blue', aufbau: 'teal', spitze: 'orange', taper: 'yellow', rennwoche: 'red', rennen: 'red', uebergang: 'gray' };
  function zeitleiste(sz, L) {
    const h = localDate(), ende0 = L.length ? L[L.length - 1].datum : plus(h, 180), bis = plus(ende0 > plus(h, 120) ? ende0 : plus(h, 120), 21);
    const breit = (document.getElementById('rennplan-box') || {}).clientWidth || 360, W = Math.max(300, Math.min(720, breit - 40)), H = 96, t0 = +toDay(h), t1 = +toDay(bis), x = (d) => Math.round(((+toDay(d) - t0) / (t1 - t0)) * (W - 24)) + 12; // so breit wie die Karte – Schrift bleibt lesbar
    const root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tf-j-zeit', role: 'img', 'aria-label': 'Saison von heute bis ' + tagKurz(bis) + ': ' + L.map((r) => r.prio + ' ' + r.name + ' am ' + tagKurz(r.datum)).join(', ') });
    (sz && Array.isArray(sz.phasen) ? sz.phasen : []).forEach((p) => {
      if (p.bis < h || p.von > bis) return;
      const a = x(p.von < h ? h : p.von), b = x(p.bis > bis ? bis : p.bis) + 2, jetzt = p.von <= h && p.bis >= h;
      svg('rect', { x: a, y: 34, width: Math.max(2, b - a), height: 14, rx: 3, class: 'tf-j-phase' + (jetzt ? ' tf-j-jetzt' : ''), style: '--c:var(--tf-' + (PHASE_FARBE[p.id] || 'gray') + ')' }, root);
      if (b - a > 54) { const t = svg('text', { x: a + 4, y: 62, class: 'tf-j-pt' }, root); t.textContent = p.name; }
    });
    const mon = []; for (let m = 0; m < 15; m++) { const d0 = new Date(t0); const d = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + m, 1)); const s = d.toISOString().slice(0, 10); if (s > h && s <= bis) mon.push([s, d.getUTCMonth()]); }
    const jede = mon.length > 0 && W / mon.length < 34 ? 2 : 1; // schmal: jeden zweiten Monat beschriften
    mon.forEach(([s, mo], k) => { const xx = x(s); svg('path', { d: 'M' + xx + ' 30v22', class: 'tf-j-monat' }, root); if (k % jede || xx + 28 > W) return; /* am rechten Rand kein abgeschnittenes Kürzel */ const t = svg('text', { x: xx + 3, y: 92, class: 'tf-j-mt' }, root); t.textContent = MON_K[mo]; });
    svg('path', { d: 'M12 22v34', class: 'tf-j-heute' }, root); const th = svg('text', { x: 14, y: 16, class: 'tf-j-mt' }, root); th.textContent = 'heute';
    L.forEach((r) => { if (r.datum > bis) return; const xx = x(r.datum); svg('circle', { cx: xx, cy: 41, r: r.prio === 'A' ? 9 : 7, class: 'tf-j-rennen tf-j-p' + r.prio }, root); const t = svg('text', { x: xx, y: 44.5, class: 'tf-j-prio-t', 'text-anchor': 'middle' }, root); t.textContent = r.prio; });
    return root;
  }
  function zonenKarte() {
    const a = athlet(), c = karte({ id: 'karte-rp-zonen', icon: 'i-gauge', farbe: 'teal', titel: 'Deine Zonen', sub: 'Aus deinem Athletenprofil' + (roh('garmin_hf_zonen').length ? ' und Garmin' : '') });
    const tab = (titel, zeilen, q) => el('div', { class: 'tf-j-zonen' }, el('h3', { class: 'tf-h3', text: titel }), q ? el('small', { class: 'tf-quelle', text: q }) : null, ...zeilen.map(([k, v]) => zeileKV(k, v)));
    const T0 = [];
    if (a.vt1_hf && a.vt2_hf) T0.push(tab('Puls – drei Zonen', [['Locker (unter VT1)', 'unter ' + a.vt1_hf + ' bpm'], ['Mitte (VT1 bis VT2)', a.vt1_hf + '–' + a.vt2_hf + ' bpm'], ['Hart (über VT2)', 'über ' + a.vt2_hf + ' bpm']], 'Athletenprofil · Seiler 2010'));
    const GZ = roh('garmin_hf_zonen'), gz = GZ.find((z) => z.sport === 'RUNNING') || GZ.find((z) => z.sport === 'DEFAULT') || GZ[0];
    if (gz && gz.z1 && gz.z5) T0.push(tab('Puls – Garmins fünf Zonen', [['Zone 1', gz.z1 + '–' + (gz.z2 - 1) + ' bpm'], ['Zone 2', gz.z2 + '–' + (gz.z3 - 1) + ' bpm'], ['Zone 3', gz.z3 + '–' + (gz.z4 - 1) + ' bpm'], ['Zone 4', gz.z4 + '–' + (gz.z5 - 1) + ' bpm'], ['Zone 5', 'ab ' + gz.z5 + ' bpm']], garminDa() ? garminText('uhr') : null));
    if (a.ftp_ref_w) {
      const f = a.ftp_ref_w, w = (p) => Math.round(f * p);
      const Z = [['Z1 Regeneration', 'unter ' + w(0.56) + ' W'], ['Z2 Grundlage', w(0.56) + '–' + w(0.75) + ' W'], ['Z3 Tempo', w(0.76) + '–' + w(0.9) + ' W'], ['Z4 Schwelle', w(0.91) + '–' + w(1.05) + ' W'], ['Z5 VO2max', w(1.06) + '–' + w(1.2) + ' W'], ['Z6 Anaerob', 'über ' + w(1.2) + ' W']];
      if (a.rad_if_min && a.rad_if_max) Z.push(['Renntempo Rad', w(a.rad_if_min) + '–' + w(a.rad_if_max) + ' W (' + Math.round(a.rad_if_min * 100) + '–' + Math.round(a.rad_if_max * 100) + ' % FTP)']);
      T0.push(tab('Rad – Leistung bei ' + f + ' W FTP', Z, 'Athletenprofil · Coggan & Allen'));
    }
    const pace = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') + ' /km';
    if (a.vt1_pace_s_km && a.vt2_pace_s_km) T0.push(tab('Laufen – Tempo', [['Locker', 'langsamer als ' + pace(a.vt1_pace_s_km)], ['Mitte', pace(a.vt1_pace_s_km) + ' bis ' + pace(a.vt2_pace_s_km)], ['Hart', 'schneller als ' + pace(a.vt2_pace_s_km)]], 'Athletenprofil'));
    if (a.css_s_100m) T0.push(tab('Schwimmen', [['CSS', Math.floor(a.css_s_100m / 60) + ':' + String(a.css_s_100m % 60).padStart(2, '0') + ' /100 m'], ['Locker', 'ab ' + Math.floor((a.css_s_100m + 8) / 60) + ':' + String((a.css_s_100m + 8) % 60).padStart(2, '0') + ' /100 m']], 'Athletenprofil'));
    c.append(...(T0.length ? T0 : [el('p', { class: 'tf-note', text: 'Trag im Athletenprofil FTP und Schwellen ein, dann stehen hier deine Zonen.' })]), knopf('Athletenprofil', 'tf-btn-ghost tf-j-link', () => T.geh('profil/athlet')));
    return c;
  }
  function renderRennplan() {
    const box = document.getElementById('rennplan-box'); if (!box) return;
    const sz = (rowsOf('saison') || [])[0] || null, L = saisonListe(), h = localDate();
    const c1 = karte({ id: 'karte-rp-linie', icon: 'i-flag', farbe: 'red', titel: 'Deine Rennen auf einer Linie', sub: L.length ? L.length + (L.length === 1 ? ' Rennen' : ' Rennen') + (sz && sz.phase_txt ? ' · jetzt: ' + sz.phase_txt : '') : 'Noch kein Rennen im Kalender', offen: true });
    if (L.length || (sz && sz.phasen)) c1.append(el('div', { class: 'tf-j-zbox' }, zeitleiste(sz, L)));
    c1.append(el('div', { class: 'tf-j-rennen' }, ...L.map((r) => el('div', { class: 'tf-j-rz' }, el('span', { class: 'tf-j-prio', text: r.prio }), el('span', null, el('b', { text: r.name }), el('small', { text: nb(tagKurz(r.datum) + ' ' + r.datum.slice(0, 4) + ' · in ' + nf(r.in_tagen) + ' Tagen' + (r.kat && r.kat.name ? ' · ' + r.kat.name : '') + (r.ziel_s ? ' · Ziel ' + zeitTxt(r.ziel_s) : '')) }))))),
      el('div', { class: 'tf-j-knoepfe' }, knopf(L.length ? 'Rennen bearbeiten' : 'Rennen eintragen', 'tf-btn-ghost', () => T.geh('rennen/saison')), knopf('Zielzeiten', 'tf-btn-ghost', () => T.geh('rennen/ziele'))));
    if (sz && sz.phasen) c1.append(el('p', { class: 'tf-note', text: 'Phasen rückwärts vom Hauptrennen (A): Grundlage, Aufbau, Spitze, Tapering – nach Friel, die Länge des Taperings nach Distanz.' }));
    const c2 = karte({ id: 'karte-rp-woche', icon: 'i-cal', farbe: 'blue', titel: 'Diese Woche', sub: 'Was der Plan vorhat', offen: true });
    const mo = monday(h), WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], SPI = { laufen: 'i-run', rad: 'i-bike', schwimmen: 'i-swim', kraft: 'i-dumbbell', mobil: 'i-lotus' };
    const tage = WT.map((w, i) => { const d = plus(mo, i), E = sicher(() => (window.tfPlan && tfPlan.tagText ? tfPlan.tagText(d) : []), []) || []; return { d, w, E }; });
    if (tage.some((t) => t.E.length)) c2.append(el('div', { class: 'tf-j-woche' }, ...tage.map((t) => el('div', { class: 'tf-j-tag' + (t.d === h ? ' tf-j-heute' : '') + (t.d < h ? ' tf-j-vorbei' : '') }, el('b', { text: t.w + ' ' + +t.d.slice(8, 10) + '.' }),
      ...(t.E.length ? t.E.map((e) => el('span', { class: 'tf-j-te' }, svgIco(SPI[e.sport] || 'i-flame'), el('span', { text: e.titel }))) : [el('span', { class: 'tf-j-te tf-j-frei', text: 'frei' })])))));
    else c2.append(el('p', { class: 'tf-note', text: 'Noch kein Trainingsplan – leg einen an, dann steht hier deine Woche.' }));
    c2.append(knopf('Zum Trainingsplan', 'tf-btn-ghost tf-j-link', () => T.geh('training/plan')));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c1, c2, zonenKarte()));
  }
  function rennplanZeile() {
    const L = saisonListe(), b = el('button', { type: 'button', class: 'tf-card tf-banner', id: 'rn-rennplan' }, el('span', { class: 'tf-badge', style: '--c:var(--tf-red)' }, svgIco('i-flag')),
      el('span', { class: 'tf-banner-t' }, el('b', { text: 'Rennplan' }), el('small', { text: L.length ? L.length + ' Rennen auf einer Linie · Woche · Zonen' : 'Rennen, Phasen, Woche und Zonen auf einer Seite' })), svgIco('i-chev'));
    b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => T.geh('rennen/plan')); return b;
  }

  /* =====================================================================
     9 · Was Dreiklang über dich weiß: Ziele, Regeln, Werte – jeweils mit Herkunft; deine Worte kannst du löschen
     ===================================================================== */
  function renderGedaechtnis() {
    const box = document.getElementById('gedaechtnis-box'); if (!box) return;
    const a = athlet(), j = J(), nurLesen = bsp() || coachAn();
    const c0 = lageKarte('karte-gd-lage');
    const c1 = karte({ id: 'karte-gd-ziele', icon: 'i-target', farbe: 'pink', titel: 'Deine Ziele', sub: j.fertig ? 'Aus dem Jahresgespräch vom ' + tagKurz(j.fertig) : 'Aus Kalender, Zielzeiten und Gespräch', offen: true });
    const z = j.a && j.a.ziel, zr = hauptrennen(), Zz = sicher(() => (window.tfLeistung ? window.tfLeistung.zieleLesen() : {}), {}) || {};
    const ZL = [];
    if (z && z.t) ZL.push(['2027', '„' + z.t + '“', 'deine Worte']);
    if (z && z.c && z.c.length) ZL.push(['Wichtig', z.c.map((x) => (ZIEL_CHIPS.find((y) => y[0] === x) || [0, x])[1]).join(', '), 'Jahresgespräch']);
    if (zr) ZL.push(['Hauptrennen', zr.name + ', ' + tagKurz(zr.datum) + ' ' + zr.datum.slice(0, 4) + (zr.ziel_s ? ' · Ziel ' + zeitTxt(zr.ziel_s) : ''), 'Saison']);
    Object.keys(Zz).forEach((k) => ZL.push([distName(k), zeitTxt(Zz[k].s) + (Zz[k].bis ? ' bis ' + tagKurz(Zz[k].bis) : ''), 'Zielzeiten']));
    if (j.a && j.a.tage && j.a.tage.n) ZL.push(['Trainingstage', j.a.tage.n + ' pro Woche' + (j.a.tage.d ? ', auch doppelt' : ''), 'Jahresgespräch']);
    c1.append(...(ZL.length ? ZL.map(([k, v, q]) => zeileKV(k, v, q)) : [el('p', { class: 'tf-note', text: 'Noch keine Ziele – das Jahresgespräch fragt danach.' })]));
    // Regeln: deine und die, mit denen Dreiklang rechnet
    const c2 = karte({ id: 'karte-gd-regeln', icon: 'i-shield', farbe: 'green', titel: 'Deine Regeln', sub: 'Was jeden Tag zählt – und womit Dreiklang rechnet' });
    const LI = (R().liste && Array.isArray(R().liste.i)) ? R().liste.i : [];
    if (LI.length) c2.append(el('h3', { class: 'tf-h3', text: 'Jeden Tag' }), el('ul', { class: 'tf-j-gesp' }, ...LI.map((x) => el('li', { text: x[1] + (x[2] ? ' (hakt sich selbst ab)' : '') }))));
    const RG = [];
    if (a.ftp_ref_w && a.rad_if_min && a.rad_if_max) RG.push('Rad im Rennen: ' + Math.round(a.rad_if_min * 100) + '–' + Math.round(a.rad_if_max * 100) + ' % FTP, also ' + Math.round(a.ftp_ref_w * a.rad_if_min) + '–' + Math.round(a.ftp_ref_w * a.rad_if_max) + ' W.');
    if (a.kh_g_h_min && a.kh_g_h_max) RG.push('Kohlenhydrate im Rennen: ' + a.kh_g_h_min + '–' + a.kh_g_h_max + ' g pro Stunde.');
    if (a.lauf_rampe_max_pct) RG.push('Laufumfang: höchstens ' + a.lauf_rampe_max_pct + ' % mehr pro Woche.');
    RG.push('Deutlicher Schmerz nach dem Laufen: am nächsten Tag Rad oder Schwimmen statt Laufen.', 'Tune gelb: Einheit leichter. Tune rot: nur Regeneration.', 'Die Trainingswoche beginnt am Montag.');
    c2.append(el('h3', { class: 'tf-h3', text: 'So rechnet Dreiklang mit dir' }), el('ul', { class: 'tf-j-gesp' }, ...RG.map((t) => el('li', { text: nb(t) }))));
    // Werte
    const c3 = karte({ id: 'karte-gd-werte', icon: 'i-user', farbe: 'indigo', titel: 'Was Dreiklang über dich weiß', sub: 'Werte, mit denen gerechnet wird – mit Herkunft' });
    const W = [], pace = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') + ' /km';
    if (a.gewicht_ref_kg) W.push(['Referenzgewicht', nf(a.gewicht_ref_kg, 1) + ' kg', 'Athletenprofil']);
    if (a.ftp_ref_w) W.push(['FTP', a.ftp_ref_w + ' W' + (a.gewicht_ref_kg ? ' · ' + nf(a.ftp_ref_w / a.gewicht_ref_kg, 2) + ' W/kg' : ''), 'Athletenprofil']);
    if (a.vt1_hf && a.vt2_hf) W.push(['Schwellen Puls', 'VT1 ' + a.vt1_hf + ' · VT2 ' + a.vt2_hf + ' bpm', 'Athletenprofil']);
    if (a.hf_max) W.push(['Maximalpuls', a.hf_max + ' bpm', 'Athletenprofil']);
    if (a.vt2_pace_s_km) W.push(['Schwellentempo', pace(a.vt2_pace_s_km), 'Athletenprofil']);
    if (a.css_s_100m) W.push(['CSS', Math.floor(a.css_s_100m / 60) + ':' + String(a.css_s_100m % 60).padStart(2, '0') + ' /100 m', 'Athletenprofil']);
    if (a.schlafbedarf_min) W.push(['Schlafbedarf', std(a.schlafbedarf_min), 'Profil']);
    const e = (rowsOf('erholung') || []).slice().reverse().find((r) => r.hrv_lo != null || r.rhr_lo != null);
    if (e && e.hrv_lo != null) W.push(['HRV normal', Math.round(e.hrv_lo) + '–' + Math.round(e.hrv_hi) + ' ms', garminDa() ? garminText('uhr') : 'deine Daten']);
    if (e && e.rhr_lo != null) W.push(['Ruhepuls normal', Math.round(e.rhr_lo) + '–' + Math.round(e.rhr_hi) + ' bpm', garminDa() ? garminText('uhr') : 'deine Daten']);
    const Z = makroZiele(localDate()); W.push(['Eiweiß pro Tag', Z.p + ' g', a.protein_g ? 'dein Ziel' : 'automatisch']);
    if (hauptgeraet('uhr')) W.push(['Gerät', 'Garmin ' + hauptgeraet('uhr'), geraete().length ? 'Garmin' : 'deine Angabe']);
    c3.append(...W.map(([k, v, q]) => zeileKV(k, v, q)), knopf('Athletenprofil bearbeiten', 'tf-btn-ghost tf-j-link', () => T.geh('profil/athlet')));
    // Deine Worte
    const c4 = karte({ id: 'karte-gd-worte', icon: 'i-chat', farbe: 'orange', titel: 'In deinen Worten', sub: 'Was du Dreiklang gesagt hast – löschen geht jederzeit', offen: true });
    const N = GD().slice().reverse(), msg = el('p', { class: 'tf-msg', role: 'status' });
    c4.append(...(N.length ? [el('div', { class: 'tf-j-worte' }, ...N.map((x) => {
      const weg = el('button', { type: 'button', class: 'tf-j-x', 'aria-label': 'Löschen: ' + x[1], disabled: nurLesen ? '' : null }, svgIco('i-x'));
      weg.addEventListener('click', async () => { if (T.ui.frage && !(await T.ui.frage({ titel: 'Eintrag löschen?', text: '„' + kurzZitat(x[1], 80) + '“ ist dann weg.', ja: 'Löschen', nein: 'Behalten', gefahr: true }))) return; try { await merken(x[0], ''); renderGedaechtnis(); } catch (er) { setMsg(msg, 'Nicht gelöscht: ' + er.message, 'err'); } });
      return el('div', { class: 'tf-j-wort' }, el('span', null, el('b', { text: x[1] }), el('small', { text: (x[3] || 'Eigene Notiz') + (x[2] ? ' · ' + tagKurz(x[2]) : '') })), weg);
    }))] : [el('p', { class: 'tf-note', text: 'Noch nichts. Was du im Jahresgespräch in eigenen Worten sagst, steht hier – oder schreib selbst etwas dazu.' })]));
    if (!nurLesen) {
      const t = el('input', { class: 'tf-input', maxlength: '160', placeholder: 'Was soll Dreiklang über dich wissen?', 'aria-label': 'Neue Notiz' });
      const f = el('form', { class: 'tf-j-neu', autocomplete: 'off' }, t, knopf('Merken', 'tf-btn-ghost', null, { type: 'submit' }));
      f.addEventListener('submit', async (ev) => { ev.preventDefault(); const v = t.value.replace(/[<>]/g, '').trim(); if (!v) return; try { await merken('n' + Date.now().toString(36), v, 'Eigene Notiz'); renderGedaechtnis(); } catch (er) { setMsg(msg, 'Nicht gespeichert: ' + er.message, 'err'); } });
      c4.append(f, msg);
    }
    c4.append(el('p', { class: 'tf-note', text: 'Alles hier liegt in deinem Konto. Dein Coach und deine Partner sehen es nicht.' }));
    const c5 = el('article', { class: 'tf-card tf-j-los', 'data-ebene': 'offen' }, el('h2', { text: j.fertig ? 'Jahresgespräch vom ' + tagKurz(j.fertig) : 'Noch kein Jahresgespräch' }),
      el('div', { class: 'tf-j-knoepfe' }, knopf(j.fertig ? 'Noch einmal führen' : j.schritt > 0 ? 'Weitermachen' : 'Gespräch starten', 'tf-btn-primary', () => { JS = null; T.geh('profil/jahr'); }), knopf('Datenquellen', 'tf-btn-ghost', () => T.geh('profil/daten'))));
    box.replaceChildren(el('div', { class: 'tf-grid tf-j' }, c5, c0, c1, c4, c2, c3));
  }

  /* =====================================================================
     10 · Stile: iPhone (Standard), Glass, Calm, Editorial, Night, Kinetic · Farben · Ort als Bild (Glass)
     Gespeichert im Konto (rechner.stil) und auf dem Gerät (tf:stil – damit frueh.js ihn vor dem ersten Bild setzt).
     Ein eigenes Foto bleibt nur auf diesem Gerät (tf:stil-foto) und geht nie an den Server.
     ===================================================================== */
  const STILE = { iphone: { dunkel: null }, glass: { dunkel: true, akzent: '#6B93FF', meta: '#0b1118' }, calm: { dunkel: false, akzent: '#2E6BFF', meta: '#F5F3EF' }, editorial: { dunkel: false, akzent: '#2E6BFF', meta: '#F5F3EF' }, night: { dunkel: true, akzent: '#6B93FF', meta: '#121314' }, kinetic: { dunkel: false, akzent: '#2E6BFF', meta: '#FFFFFF' } };
  const FARBEN = { ocean: ['#0091A8', '#22C3D6', 'Ocean'], alpine: ['#1F4FB8', '#5B8CFF', 'Alpine'], forest: ['#22893A', '#3DBE5A', 'Forest'], sunrise: ['#E2462B', '#FF6A45', 'Sunrise'], berry: ['#B5267E', '#F04DA6', 'Berry'], earth: ['#A8521F', '#E07A3C', 'Earth'], mono: ['#161616', '#F2F2F2', 'Mono'], bold: ['#E0201B', '#FF3B30', 'Bold'], blau: ['#2E6BFF', '#6B93FF', 'Blau'] };
  function stilLesen() {
    const s = !coachAn() && !bsp() ? R().stil : null;
    if (s && typeof s === 'object' && STILE[s.s]) return s;
    try { const l = JSON.parse(localStorage.getItem('tf:stil') || 'null'); return l && STILE[l.s] ? l : null; } catch (e) { return null; }
  }
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  let bildUrl = null, bildFuer = '';
  function stilAnwenden(st, vorschau) {
    st = st || stilLesen() || { s: 'iphone' };
    const s = STILE[st.s] ? st.s : 'iphone', r = document.documentElement, S = STILE[s];
    if (s === 'iphone') delete r.dataset.stil; else r.dataset.stil = s;
    if (S.dunkel != null) r.dataset.theme = S.dunkel ? 'dark' : 'light';
    else { try { const t = localStorage.getItem('tf:theme'); r.dataset.theme = t === 'light' ? 'light' : t === 'dark' ? 'dark' : window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; } catch (e) { /* bleibt */ } }
    const dunkel = r.dataset.theme === 'dark', f = (Array.isArray(st.f) ? st.f : []).filter((x) => FARBEN[x]).slice(0, 2);
    const ak = f[0] ? FARBEN[f[0]][dunkel ? 1 : 0] : S.akzent || null, ak2 = f[1] ? FARBEN[f[1]][dunkel ? 1 : 0] : null;
    if (ak) { r.style.setProperty('--tf-j-akzent', ak); r.style.setProperty('--tf-j-knopf-t', kontrast(ak, '#ffffff') >= 4.5 ? '#ffffff' : '#121314'); r.dataset.farbe = f[0] || s; }
    else { r.style.removeProperty('--tf-j-akzent'); r.style.removeProperty('--tf-j-knopf-t'); delete r.dataset.farbe; }
    if (ak2) r.style.setProperty('--tf-j-akzent2', ak2); else r.style.removeProperty('--tf-j-akzent2');
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', S.meta || (dunkel ? '#000000' : '#f2f2f7')));
    if (!vorschau) { try { if (s === 'iphone' && !f.length) localStorage.removeItem('tf:stil'); else localStorage.setItem('tf:stil', JSON.stringify({ s, f, ort: st.ort || null, ak, ak2, kt: ak ? r.style.getPropertyValue('--tf-j-knopf-t') : null })); } catch (e) { /* nur für diesen Besuch */ } } // ak, ak2, kt: damit frueh.js die Farben schon vor dem ersten Bild setzt
    if (s === 'glass') bildSetzen(st.ort || 'berge'); else if (bildUrl) { r.style.removeProperty('--tf-j-bild'); }
    const tf = document.getElementById('tf'); if (tf && tf.dataset.theme !== r.dataset.theme) tf.dataset.theme = r.dataset.theme; // app.js liest die Farbe später selbst
  }
  async function stilSpeichern(st) {
    const neu = { s: STILE[st.s] ? st.s : 'iphone', f: (Array.isArray(st.f) ? st.f : []).filter((x) => FARBEN[x]).slice(0, 2), ort: ORTE.some((o) => o[0] === st.ort) ? st.ort : null };
    stilAnwenden(neu);
    if (!bsp() && !coachAn()) await rSetzen('stil', neu.s === 'iphone' && !neu.f.length && !neu.ort ? null : neu);
    stilGeladen = JSON.stringify(R().stil || null);
  }
  let stilGeladen = null;
  function stilAbgleich() { // das Konto gewinnt – so sieht Dreiklang auf Handy und Laptop gleich aus
    if (coachAn() || bsp()) return;
    const s = R().stil || null, k = JSON.stringify(s);
    if (k === stilGeladen) return;
    if (!s && !A().state.frisch) return; // ohne Antwort vom Server nichts zurücksetzen
    stilGeladen = k;
    if (JS && T.route() === 'profil/jahr') return; // im Gespräch zeigt die Vorschau, was du gerade wählst
    stilAnwenden(s || { s: 'iphone' });
  }
  // Ort als Bild: gemalt im Browser (keine fremden Bilder, nichts wird geladen) – oder dein Foto von diesem Gerät
  function bildSetzen(ort) {
    const r = document.documentElement, eigen = ort === 'eigen' ? (() => { try { return localStorage.getItem('tf:stil-foto'); } catch (e) { return null; } })() : null;
    if (eigen) { if (bildFuer !== 'eigen') { r.style.setProperty('--tf-j-bild', 'url("' + eigen + '")'); bildFuer = 'eigen'; } return; }
    const o = ort === 'eigen' ? 'berge' : ort, W = Math.min(1700, Math.round(window.innerWidth * Math.min(2, window.devicePixelRatio || 1))), H = Math.min(1700, Math.round(window.innerHeight * Math.min(2, window.devicePixelRatio || 1)));
    const schl = o + ':' + Math.round((W / Math.max(1, H)) * 4);
    if (bildFuer === schl && bildUrl) { r.style.setProperty('--tf-j-bild', 'url("' + bildUrl + '")'); return; }
    bildFuer = schl;
    setTimeout(() => sicher(() => {
      const c = malen(o, Math.max(320, W), Math.max(320, H));
      c.toBlob((b) => { if (!b || bildFuer !== schl) return; if (bildUrl) URL.revokeObjectURL(bildUrl); bildUrl = URL.createObjectURL(b); if (document.documentElement.dataset.stil === 'glass') document.documentElement.style.setProperty('--tf-j-bild', 'url("' + bildUrl + '")'); }, 'image/jpeg', 0.86);
    }), 0);
  }
  let groesseT = null;
  window.addEventListener('resize', () => { clearTimeout(groesseT); groesseT = setTimeout(() => { if (document.documentElement.dataset.stil === 'glass') { const st = stilLesen() || {}; bildSetzen(st.ort || 'berge'); } }, 400); });
  async function fotoSpeichern(datei) {
    try {
      const bmp = await window.createImageBitmap(datei), m = 1600 / Math.max(bmp.width, bmp.height), k = Math.min(1, m);
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      let q = 0.82, url = c.toDataURL('image/jpeg', q);
      while (url.length > 900000 && q > 0.45) { q -= 0.12; url = c.toDataURL('image/jpeg', q); }
      localStorage.setItem('tf:stil-foto', url); bildFuer = '';
      return true;
    } catch (e) { return false; }
  }
  function zufall(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function kamm(rnd, n, rau) { // Höhenlinie mit Mittelpunkt-Verschiebung, auf 0…1 gebracht
    let p = [rnd() * 0.6 + 0.2, rnd() * 0.6 + 0.2], a = rau;
    while (p.length < n) { const q = []; for (let i = 0; i < p.length - 1; i++) q.push(p[i], (p[i] + p[i + 1]) / 2 + (rnd() - 0.5) * a); q.push(p[p.length - 1]); p = q; a *= 0.52; }
    const lo = Math.min(...p), hi = Math.max(...p); return p.map((x) => (x - lo) / (hi - lo || 1));
  }
  function malen(ort, W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), rnd = zufall({ berge: 7, wasser: 11, stadt: 23, halle: 31 }[ort] || 5);
    const lin = (y0, y1, stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, f]) => l.addColorStop(o, f)); return l; };
    const glow = (x, y, r0, f0, f1) => { const q = g.createRadialGradient(x, y, 0, x, y, r0); q.addColorStop(0, f0); q.addColorStop(1, f1); g.fillStyle = q; g.fillRect(0, 0, W, H); };
    const sterne = (n, bis) => { for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H * bis; g.fillStyle = 'rgba(255,255,255,' + ((0.2 + rnd() * 0.7) * (1 - y / (H * bis))).toFixed(3) + ')'; g.beginPath(); g.arc(x, y, rnd() * 1.1 + 0.3, 0, 6.3); g.fill(); } };
    const ridge = (P, y0, amp) => { g.beginPath(); g.moveTo(0, H); P.forEach((v, i) => g.lineTo((i / (P.length - 1)) * W, y0 - amp * v)); g.lineTo(W, H); g.closePath(); };
    if (ort === 'wasser') {
      const hz = H * 0.6;
      g.fillStyle = lin(0, hz, [[0, '#131b3d'], [0.45, '#3c4677'], [0.78, '#c4837a'], [0.93, '#f0b98e'], [1, '#f8d7ab']]); g.fillRect(0, 0, W, hz);
      sterne(90, 0.3);
      const sx = W * 0.34; glow(sx, hz, H * 0.45, 'rgba(255,214,170,.55)', 'rgba(255,214,170,0)');
      [[0.05, '#3a3f66', 0.5], [0.028, '#262a4a', 0.7]].forEach(([h0, f, rau]) => { g.fillStyle = f; ridge(kamm(rnd, 129, rau), hz + 1, H * h0); g.fill(); });
      g.fillStyle = '#ffe4b8'; g.beginPath(); g.arc(sx, hz - H * 0.012, H * 0.028, Math.PI, 0); g.fill();
      g.fillStyle = lin(hz, H, [[0, '#e3ae8e'], [0.12, '#8d6f86'], [0.45, '#2e3560'], [1, '#0d1330']]); g.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 900; i++) { const t = rnd(), y = hz + 2 + Math.pow(t, 1.8) * (H - hz), nah = (y - hz) / (H - hz), x = sx + (rnd() - 0.5) * (W * 0.06 + nah * W * 0.5) * (0.4 + rnd()), w = (4 + rnd() * 30) * (0.4 + nah * 2.2);
        const a = Math.max(0, 0.55 - nah * 0.5) * (0.3 + rnd() * 0.7); g.fillStyle = 'rgba(255,' + Math.round(200 + rnd() * 40) + ',' + Math.round(150 + rnd() * 50) + ',' + a.toFixed(3) + ')'; g.fillRect(x - w / 2, y, w, Math.max(1, nah * 3)); }
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let y = hz + 6, d = 4; y < H; y += d, d *= 1.18) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (rnd() - 0.5) * 2); g.stroke(); }
    } else if (ort === 'stadt') {
      g.fillStyle = lin(0, H, [[0, '#0a0f24'], [0.5, '#1c2350'], [0.78, '#3a2d58'], [1, '#5b3f63']]); g.fillRect(0, 0, W, H);
      sterne(70, 0.35);
      glow(W * 0.5, H * 1.05, H * 0.7, 'rgba(255,160,120,.35)', 'rgba(255,160,120,0)');
      const haeuser = (basis, hmin, hmax, farbe, licht) => {
        let x = -10;
        while (x < W) {
          const b = 18 + rnd() * 60, h = H * (hmin + rnd() * (hmax - hmin)), y = basis - h;
          g.fillStyle = farbe; g.fillRect(x, y, b, h + 2);
          if (rnd() < 0.18) g.fillRect(x + b * 0.45, y - h * 0.12, 2, h * 0.12);
          if (licht) for (let yy = y + 8; yy < basis - 6; yy += 9) for (let xx = x + 5; xx < x + b - 5; xx += 7) if (rnd() < 0.27) { g.fillStyle = rnd() < 0.75 ? 'rgba(255,214,140,' + (0.45 + rnd() * 0.5).toFixed(2) + ')' : 'rgba(170,205,255,' + (0.4 + rnd() * 0.4).toFixed(2) + ')'; g.fillRect(xx, yy, 3, 4); }
          x += b + rnd() * 6;
        }
      };
      haeuser(H * 0.86, 0.14, 0.34, '#1b2043', false);
      haeuser(H * 0.96, 0.16, 0.5, '#0c1027', true);
      g.fillStyle = '#080b1a'; g.fillRect(0, H * 0.95, W, H * 0.05);
      for (let i = 0; i < 26; i++) { const x = rnd() * W, y = H * (0.9 + rnd() * 0.1), r0 = 10 + rnd() * 30; const q = g.createRadialGradient(x, y, 0, x, y, r0); q.addColorStop(0, 'rgba(255,190,120,.35)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r0, 0, 6.3); g.fill(); }
    } else if (ort === 'halle') {
      g.fillStyle = lin(0, H, [[0, '#0f1116'], [0.55, '#1b1e26'], [0.6, '#2a1c1c'], [1, '#4a2a26']]); g.fillRect(0, 0, W, H);
      const boden = H * 0.6, vx = W * 0.5, vy = H * 0.42;
      for (let i = 0; i < 6; i++) { const x = W * (0.12 + i * 0.152); glow(x, H * 0.05, H * 0.55, 'rgba(255,238,214,.16)', 'rgba(255,238,214,0)'); g.fillStyle = 'rgba(255,244,228,.9)'; g.fillRect(x - 22, H * 0.04, 44, 3); }
      g.strokeStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, boden); g.stroke(); }
      g.save(); g.beginPath(); g.rect(0, boden, W, H - boden); g.clip();
      g.fillStyle = lin(boden, H, [[0, '#3a2420'], [1, '#6a3a30']]); g.fillRect(0, boden, W, H - boden);
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2;
      for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + i * W * 0.16, H * 1.4); g.stroke(); }
      for (let y = boden + 10, d = 10; y < H; y += d, d *= 1.35) { g.strokeStyle = 'rgba(255,255,255,' + (0.06 + (y - boden) / (H - boden) * 0.1).toFixed(3) + ')'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let i = 0; i < 6; i++) { const x = W * (0.12 + i * 0.152); const q = g.createRadialGradient(x, H * 0.8, 0, x, H * 0.8, W * 0.12); q.addColorStop(0, 'rgba(255,230,200,.14)'); q.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = q; g.fillRect(0, boden, W, H - boden); }
      g.restore();
    } else { // berge
      const hz = H * 0.8;
      g.fillStyle = lin(0, hz, [[0, '#0c1431'], [0.38, '#24365f'], [0.62, '#5d6290'], [0.84, '#c98a72'], [1, '#f3c591']]); g.fillRect(0, 0, W, H);
      sterne(200, 0.42);
      glow(W * 0.7, hz * 0.94, H * 0.55, 'rgba(255,206,150,.55)', 'rgba(255,206,150,0)');
      const LAGEN = [[0.5, 0.2, '#8389b3', 0.95], [0.6, 0.2, '#5a6592', 0.65], [0.7, 0.18, '#35416b', 0.5], [0.8, 0.15, '#1d2643', 0.4], [0.9, 0.12, '#0d1324', 0.32]];
      LAGEN.forEach(([b, hoch, farbe, rau], k) => {
        const P = kamm(rnd, 513, rau), y0 = H * b, amp = H * hoch;
        g.fillStyle = farbe; ridge(P, y0, amp); g.fill();
        if (k <= 1) { // Schnee an den Gipfeln
          g.fillStyle = k === 0 ? 'rgba(236,238,250,.55)' : 'rgba(225,230,248,.35)';
          for (let i = 8; i < P.length - 8; i++) {
            if (P[i] < 0.72 || P[i] < P[i - 1] || P[i] < P[i + 1]) continue;
            g.beginPath(); const xs = (j) => ((i + j) / (P.length - 1)) * W;
            for (let j = -8; j <= 8; j++) g.lineTo(xs(j), y0 - amp * P[i + j]);
            for (let j = 8; j >= -8; j--) g.lineTo(xs(j), y0 - amp * P[i + j] + (1 - Math.abs(j) / 8) * amp * 0.07 + 1);
            g.closePath(); g.fill();
          }
        }
        g.fillStyle = lin(y0 - amp * 0.4, y0 + H * 0.12, [[0, 'rgba(240,180,140,0)'], [1, 'rgba(40,46,80,' + (0.35 - k * 0.05).toFixed(2) + ')']]); g.fillRect(0, y0 - amp * 0.4, W, H);
        if (k === LAGEN.length - 1) { // Bäume auf dem vordersten Kamm
          g.fillStyle = '#070b16';
          for (let x = 0; x < W; x += 5 + rnd() * 9) { const i = Math.round((x / W) * (P.length - 1)), y = y0 - amp * P[i], h = 10 + rnd() * 26; g.beginPath(); g.moveTo(x - h * 0.22, y + 2); g.lineTo(x, y - h); g.lineTo(x + h * 0.22, y + 2); g.fill(); }
        }
      });
    }
    // feines Korn, damit Flächen nicht glatt wie Plastik wirken
    const kd = g.getImageData(0, 0, W, H), d = kd.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(kd, 0, 0);
    return c;
  }
  // Darstellung: Stil, Farben, Bild
  function stilKarte() {
    const box = document.getElementById('stil-box'); if (!box) return;
    const st = stilLesen() || { s: 'iphone' }, dunkel = document.documentElement.dataset.theme === 'dark';
    const stile = el('div', { class: 'tf-j-stile', role: 'radiogroup', 'aria-label': 'Stil' }, ...STIL_INFO.map(([id, name, sub]) => {
      const b = el('button', { type: 'button', role: 'radio', class: 'tf-j-stil', 'data-stil': id, 'aria-checked': String(st.s === id) }, el('span', { class: 'tf-j-muster tf-j-m-' + id, 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), el('b', { text: name }), el('small', { text: sub }));
      b.addEventListener('click', async () => { await stilSpeichern(Object.assign({}, stilLesen() || {}, { s: id })).catch((e) => A().toast('Nicht gespeichert: ' + e.message)); stilKarte(); });
      return b;
    }));
    const f = (Array.isArray(st.f) ? st.f : []);
    const farben = wahlKnoepfe(Object.keys(FARBEN).map((k) => [k, FARBEN[k][2]]), f, true, 2, async (neu) => { await stilSpeichern(Object.assign({}, stilLesen() || {}, { f: neu })).catch(() => {}); });
    farben.querySelectorAll('.tf-j-chip').forEach((b) => b.prepend(el('i', { class: 'tf-j-farbe', style: 'background:' + FARBEN[b.dataset.id][dunkel ? 1 : 0], 'aria-hidden': 'true' })));
    const orte = wahlKnoepfe(ORTE, st.ort || 'berge', false, 0, async (o) => { await stilSpeichern(Object.assign({}, stilLesen() || {}, { ort: o })).catch(() => {}); stilKarte(); });
    const teile = [el('h3', { class: 'tf-h3', text: 'Stil' }), stile, el('h3', { class: 'tf-h3', text: 'Farben' }), el('p', { class: 'tf-note', text: 'Eine oder zwei: die erste ist dein Akzent, die zweite die zweite Farbe in Diagrammen. Grün, Gelb und Rot bleiben für den Zustand.' }), farben,
      knopf('Farben zurücksetzen', 'tf-btn-ghost tf-j-link', async () => { await stilSpeichern(Object.assign({}, stilLesen() || {}, { f: [] })).catch(() => {}); stilKarte(); }),
      el('h3', { class: 'tf-h3', text: 'Dein Ort als Bild' }), el('p', { class: 'tf-note', text: st.s === 'glass' ? 'Liegt hinter allem, unter einem dunklen Schleier. Die Orte malt Dreiklang selbst – es wird kein fremdes Bild geladen.' : 'Wirkt nur beim Stil Glass.' }), orte];
    if (st.ort === 'eigen') {
      const i = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/heic', class: 'tf-j-datei', 'aria-label': 'Eigenes Foto wählen' }), msg = el('p', { class: 'tf-msg', role: 'status' });
      let hat = false; try { hat = !!localStorage.getItem('tf:stil-foto'); } catch (e) { hat = false; }
      i.addEventListener('change', async () => { const d = i.files && i.files[0]; if (!d) return; setMsg(msg, 'Wird verkleinert …'); const ok = await fotoSpeichern(d); setMsg(msg, ok ? 'Gespeichert – nur auf diesem Gerät.' : 'Dieses Bild konnte nicht gelesen werden.', ok ? '' : 'err'); if (ok) stilAnwenden(); });
      teile.push(el('label', { class: 'tf-field' }, el('span', { text: hat ? 'Anderes Foto (bleibt auf diesem Gerät)' : 'Foto wählen (bleibt auf diesem Gerät)' }), i), msg);
      if (hat) teile.push(knopf('Foto von diesem Gerät löschen', 'tf-btn-ghost tf-j-link', () => { try { localStorage.removeItem('tf:stil-foto'); } catch (e) { /* weg */ } bildFuer = ''; stilAnwenden(); stilKarte(); }));
      else teile.push(el('p', { class: 'tf-note', text: 'Auf diesem Gerät ist noch kein Foto – bis dahin zeigt Glass die Berge.' }));
    }
    if (st.s !== 'iphone') teile.push(el('p', { class: 'tf-note', text: 'Hell oder dunkel legt der Stil fest: Glass und Night sind dunkel, Calm, Editorial und Kinetic hell. „Wie dein Gerät“ gilt beim Stil iPhone.' }));
    box.replaceChildren(...teile);
  }

  /* =====================================================================
     11 · Lebendig: Zahlen zählen hoch, Linien zeichnen sich, Karten reagieren auf den Zeiger (CSS) –
     jeweils einmal je Sitzung und nur, wenn „Bewegung reduzieren“ aus ist
     ===================================================================== */
  const GEZEIGT = new Set();
  let sichtbar = null;
  function beobachten(e, fn) {
    if (!('IntersectionObserver' in window)) { fn(e); return; }
    if (!sichtbar) sichtbar = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) { sichtbar.unobserve(x.target); const f = x.target.__tfJ; x.target.__tfJ = null; if (f) f(x.target); } }), { threshold: 0.2 });
    e.__tfJ = fn; sichtbar.observe(e);
  }
  function zaehlen(e) {
    const t = e.textContent.trim(), m = /^([+−-]?)(\d{1,3}(?:\.\d{3})+|\d+)(,(\d+))?(\s?[^\d:]*)$/.exec(t); if (!m) return;
    const schl = (e.closest('[id]') || {}).id + '|' + t; if (GEZEIGT.has(schl)) return; GEZEIGT.add(schl);
    const ziel = +(m[2].replace(/\./g, '') + (m[4] ? '.' + m[4] : '')), stellen = m[4] ? m[4].length : 0; if (!(ziel > 0)) return;
    beobachten(e, () => {
      const t0 = performance.now(), dau = 650;
      const schritt = (jetzt) => { const p = Math.min(1, (jetzt - t0) / dau), v = ziel * (1 - Math.pow(1 - p, 3)); e.textContent = m[1] + nf(v, stellen) + m[5]; if (p < 1) requestAnimationFrame(schritt); else e.textContent = t; };
      requestAnimationFrame(schritt);
    });
  }
  function zeichnen(p, schl) {
    if (GEZEIGT.has(schl)) return; GEZEIGT.add(schl);
    let L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
    if (!(L > 40) || L > 60000) return;
    p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
    beobachten(p, () => { p.style.transition = 'stroke-dashoffset .9s cubic-bezier(.25,.8,.25,1)'; requestAnimationFrame(() => { p.style.strokeDashoffset = '0'; }); setTimeout(() => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.style.transition = ''; }, 1000); });
  }
  function lebendig() {
    if (weniger()) return;
    const root = document.getElementById('tf') || document.body;
    root.querySelectorAll('[data-zaehlen], .tf-kpi .num, .tf-tile-val .num, .tf-hub-sum .num').forEach((e) => sicher(() => zaehlen(e)));
    root.querySelectorAll('[data-zeichnen]').forEach((p, i) => sicher(() => zeichnen(p, 'j|' + ((p.closest('[id]') || {}).id || '') + '|' + i + '|' + (p.getAttribute('d') || '').length)));
    root.querySelectorAll('[id^="chart-"] svg path').forEach((p, i) => {
      if (p.getAttribute('fill') !== 'none' && getComputedStyle(p).fill !== 'none') return;
      const sw = parseFloat(p.getAttribute('stroke-width') || getComputedStyle(p).strokeWidth) || 0; if (sw < 1.5) return;
      const id = (p.closest('[id^="chart-"]') || {}).id; sicher(() => zeichnen(p, 'c|' + id + '|' + i));
    });
  }
  let lebT = null; const lebendigBald = () => { clearTimeout(lebT); lebT = setTimeout(() => sicher(lebendig), 120); };

  /* =====================================================================
     12 · Einbinden: Seiten, Zeilen im Profil und unter Gesundheit, Heute, Kopfzeile
     ===================================================================== */
  function profilZeilen(reihe) {
    const j = J(), gs = garminStatus(), n = GD().length;
    return [reihe({ id: 'zeile-jahr', ziel: 'profil/jahr', icon: 'i-target', titel: 'Dein Jahr 2027', sub: j.fertig ? 'Gespräch vom ' + tagKurz(j.fertig) : j.schritt > 0 ? 'Weitermachen bei Frage ' + (j.schritt + 1) : 'Ziele, Rennen, Checkliste, Look – 12 Fragen' }),
      reihe({ id: 'zeile-gedaechtnis', ziel: 'profil/gedaechtnis', icon: 'i-brain', titel: 'Was Dreiklang über dich weiß', sub: n ? n + (n === 1 ? ' Eintrag in deinen Worten' : ' Einträge in deinen Worten') + ' · Ziele und Regeln' : 'Ziele, Regeln, Werte – mit Herkunft' }),
      reihe({ id: 'zeile-daten', ziel: 'profil/daten', icon: 'i-sync', titel: 'Datenquellen', sub: 'Garmin: ' + gs.text.replace(/^Verbunden · /, '') })];
  }
  function zeile(id, reihe) {
    if (id !== 'ernaehrung') return null;
    const S = tagSumme(localDate()), Z = makroZiele(localDate());
    return reihe({ id: 'zeile-ernaehrung', ziel: 'gesundheit/ernaehrung', icon: 'i-food', titel: 'Ernährung', sub: S.leer ? 'Heute noch nichts · Ziel ' + Z.p + ' g Eiweiß' : S.p + ' von ' + Z.p + ' g Eiweiß · ' + S.kh + ' g KH', wert: S.leer ? null : nf(S.kcal), u: S.leer ? null : 'kcal' });
  }
  T.seite('daten', renderDaten);
  T.seite('jahr', renderJahr);
  T.seite('ernaehrung', renderErnaehrung);
  T.seite('rennplan', renderRennplan);
  T.seite('gedaechtnis', renderGedaechtnis);
  T.zusatz('heute', () => sicher(heuteZeichnen));
  T.zusatz('profil', () => { if (T.route() === 'profil/darstellung') sicher(stilKarte); });
  T.zusatz('*', () => {
    sicher(kopfQuelle);
    if (JS && T.route() !== 'profil/jahr') { JS = null; sicher(() => stilAnwenden()); } // Vorschau aus dem Gespräch zurücknehmen
    sicher(stilAbgleich);
    lebendigBald();
  });
  sicher(() => stilAnwenden(null, true));
  window.tfJahr = { quelleSeite, kopfQuelle, quelleText, garminText, einheitGeraet, garminDa, streckeSvg, streckeKarte, lage, tagSumme, makroZiele, makroVorschlag, profilZeilen, zeile, rennplanZeile, stilAnwenden, stilLesen, malen, autoStand, zeitLesen, FRAGEN: FRAGEN.map((q) => q.id), STILE: Object.keys(STILE), FARBEN: Object.keys(FARBEN) };
})();
