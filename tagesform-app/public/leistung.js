/* Dreiklang · Leistung (Version 8): Material (Kette wachsen, Laufschuh-Kilometer), Schweißraten-Tests und der Renntag
   mit Race Card zum Ausdrucken und Packliste für die Wechselzonen. Rechnungen in alltag-motor.js, Splits und
   Verpflegung aus dem Rennrechner (tfApp.rrKarte).
   Version 62: dazu die Seite „Zielzeiten“ (Rennen → Zielzeiten) – was du schaffen willst, wo du stehst, was fehlt. */
(function () {
  'use strict';
  const T = window.tfApp, S = window.tfSeiten;
  if (!T || !S) return;
  const { $, $$, el, nf, iso, toDay, localDate, DAY, rowsOf, svgIco, setMsg, hms, mmss } = T.ui;
  const { karte, dot } = S;
  const A = () => dash.app;
  const M = () => window.tfAlltagMotor;
  const athlet = () => (rowsOf('athlet') || [])[0] || {};
  const plusTage = (d, n) => iso(toDay(d).getTime() + n * DAY);
  const datumKurz = (d) => +d.slice(8, 10) + '.' + +d.slice(5, 7) + '.';
  const sicher = (fn) => { try { return fn(); } catch (e) { console.error(e); return null; } };
  const zahl = (t) => { const n = Number(String(t == null ? '' : t).replace(',', '.').trim()); return String(t == null ? '' : t).trim() === '' || !isFinite(n) ? null : n; };
  const neueId = (L) => { let id; do { id = Math.random().toString(36).slice(2, 8); } while ((L || []).some((x) => x.id === id)); return id; };
  function rechnerTeil(key, wert, ms) { // einen Teil von rechner speichern (gerätübergreifend)
    A().setRechner(Object.assign({}, A().state.rechner || {}, { [key]: wert }));
    clearTimeout(rechnerTeil.t[key]);
    rechnerTeil.t[key] = setTimeout(() => A().api('POST', '/api/rechner', { [key]: wert }).catch((e) => A().toast('Nicht gespeichert: ' + e.message)), ms == null ? 500 : ms);
  }
  rechnerTeil.t = {};

  /* =====================================================================
     MATERIAL: Räder (Kette wachsen) und Laufschuhe
     ===================================================================== */
  const WO_RAD = [['beides', 'Draußen & Rolle'], ['draussen', 'Nur draußen'], ['rolle', 'Nur Rolle']];
  const WO_SCHUH = [['alle', 'Straße & Trail'], ['strasse', 'Straße & Bahn'], ['trail', 'Nur Trail']];
  function material() { const m = (A().state.rechner || {}).material; return { items: m && Array.isArray(m.items) ? JSON.parse(JSON.stringify(m.items)) : [], zu: m && m.zu && typeof m.zu === 'object' ? Object.assign({}, m.zu) : {} }; }
  function materialSpeichern(m) {
    const ids = new Set((A().raw('garmin_einheiten') || []).map((e) => String(e.id))); // Zuordnungen zu gelöschten Einheiten aufräumen
    Object.keys(m.zu).forEach((k) => { if (!ids.has(k)) delete m.zu[k]; });
    const zk = Object.keys(m.zu); if (zk.length > 300) zk.slice(0, zk.length - 300).forEach((k) => delete m.zu[k]);
    rechnerTeil('material', m);
  }
  const stand = () => M().materialStand({ material: material(), einheiten: A().raw('garmin_einheiten') || [], heute: localDate() });
  const jetztLokal = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0') + 'T' + String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); };
  let matForm = null, matZeigeAlle = false;
  function renderMaterial() {
    const box = $('#material-box'); if (!box) return;
    const st = stand(), mat = material(), R = st.items.filter((x) => x.art === 'rad'), Sch = st.items.filter((x) => x.art === 'schuh');
    const teile = [];
    const zeile = (it) => {
      const voll = Math.min(1, it.anteil), farbe = it.aus ? 'gray' : it.art === 'rad' ? (it.anteil >= 1 ? 'red' : it.anteil >= 0.8 ? 'orange' : 'teal') : it.anteil >= 1 ? 'red' : it.anteil >= 0.9 ? 'orange' : 'mint';
      const kopf = el('div', { class: 'tf-mat-k' }, el('b', { text: it.name + (it.std ? ' · Standard' : '') + (it.aus ? ' · ausgemustert' : '') }),
        el('span', { class: 'num', text: it.art === 'rad' ? nf(it.kmWachs) + ' / ' + nf(it.zielKm) + ' km' : nf(it.km) + ' / ' + nf(it.zielKm) + ' km' }));
      const unter = it.art === 'rad'
        ? 'seit dem Wachsen' + (it.wachs ? ' am ' + datumKurz(it.wachs) : ' (noch nie eingetragen)') + ' · gesamt ' + nf(it.km) + ' km, davon ' + nf(it.kmRolle) + ' km Rolle' + (it.geschaetzt ? ' (teils aus der Zeit geschätzt)' : '')
        : it.n + (it.n === 1 ? ' Lauf' : ' Läufe') + (it.letzte ? ' · zuletzt ' + datumKurz(it.letzte) : '') + (it.km0 ? ' · ' + nf(it.km0) + ' km vorher' : '');
      const akt = el('div', { class: 'tf-mat-a' });
      if (it.art === 'rad' && !it.aus) { const w = el('button', { type: 'button', class: 'tf-btn tf-btn-klein' + (it.anteil >= 1 ? ' tf-btn-primary' : '') }, svgIco('i-check'), ' Gerade gewachst'); w.addEventListener('click', () => { const m = material(), x = m.items.find((y) => y.id === it.id); x.wachs = jetztLokal(); materialSpeichern(m); T.neu(); A().toast(it.name + ': Kette gewachst – Zähler läuft neu'); }); akt.appendChild(w); }
      const ed = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-plain' }, svgIco('i-edit'), ' Ändern'); ed.addEventListener('click', () => { matForm = Object.assign({}, mat.items.find((y) => y.id === it.id)); T.neu(); });
      akt.appendChild(ed);
      return el('div', { class: 'tf-mat-z' + (it.aus ? ' aus' : ''), style: '--c:var(--tf-' + farbe + ')' }, kopf, el('span', { class: 'tf-mat-bar' }, el('i', { style: 'width:' + (voll * 100).toFixed(1) + '%' })), el('small', { text: unter }), akt);
    };
    const c1 = karte({ farbe: 'teal', icon: 'i-chain', titel: 'Räder', sub: R.length ? 'Kilometer seit dem letzten Wachsen – automatisch aus Garmin' : 'Trag dein Rad ein – die App zählt die Kilometer bis zum nächsten Wachsen', id: 'karte-mat-rad' });
    R.filter((x) => !x.aus || matZeigeAlle).forEach((it) => c1.appendChild(zeile(it)));
    c1.appendChild(el('p', { class: 'tf-note', text: 'Heißwachs hält meist 300–500 km, Tropfwachs eher 150–300 km – trag ein, was der Hersteller deines Wachses sagt. Fahrten auf der Rolle zählen mit, verschmutzen die Kette aber weniger.' }));
    const c2 = karte({ farbe: 'mint', icon: 'i-shoe', titel: 'Laufschuhe', sub: Sch.length ? 'Kilometer je Paar – automatisch aus Garmin' : 'Trag deine Schuhe ein – auch für die Rotation', id: 'karte-mat-schuh' });
    Sch.filter((x) => !x.aus || matZeigeAlle).forEach((it) => c2.appendChild(zeile(it)));
    c2.appendChild(el('p', { class: 'tf-note', text: 'Wie lange ein Schuh hält, ist sehr verschieden – häufig genannt werden 500–800 km. Die Zahl ist ein Richtwert, den du selbst festlegst. Wer zwei Paare abwechselt, verletzt sich in Studien etwas seltener.' }),
      el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Malisoux et al., Scand J Med Sci Sports 2015 (Schuhrotation)' })));
    teile.push(c1, c2);
    // Formular
    const c3 = karte({ farbe: 'gray', icon: matForm && matForm.id ? 'i-edit' : 'i-plus', titel: matForm && matForm.id ? 'Ändern: ' + matForm.name : 'Neu eintragen', id: 'karte-mat-form' });
    c3.appendChild(materialFormular());
    teile.push(c3);
    // letzte Einheiten zuordnen
    const L = st.einheiten.slice(0, 15), items = st.items.filter((x) => !x.aus || L.some((e) => e.item === x.id));
    if (L.length && st.items.length) {
      const c4 = karte({ farbe: 'indigo', icon: 'i-list', titel: 'Letzte Einheiten', sub: 'Falsches Rad oder anderer Schuh? Hier umstellen', span2: true, id: 'karte-mat-einheiten' });
      const tab = el('div', { class: 'tf-mat-liste' });
      L.forEach((e) => {
        const sel = el('select', { class: 'tf-input tf-input-klein', 'aria-label': 'Material für die Einheit vom ' + datumKurz(e.date) });
        sel.appendChild(el('option', { value: '', text: e.item && !e.fest ? (items.find((x) => x.id === e.item) || {}).name + ' · automatisch' : 'automatisch' }));
        items.filter((x) => x.art === e.art).forEach((x) => sel.appendChild(el('option', { value: x.id, text: x.name })));
        sel.appendChild(el('option', { value: 'x', text: 'keins' }));
        sel.value = e.fest ? (material().zu[e.id] || '') : '';
        sel.addEventListener('change', () => { const m = material(); if (sel.value) m.zu[e.id] = sel.value; else delete m.zu[e.id]; materialSpeichern(m); T.neu(); });
        tab.appendChild(el('div', { class: 'tf-mat-e' }, el('span', { text: datumKurz(e.date) }), el('span', { text: { draussen: 'Rad', rolle: 'Rolle', strasse: 'Lauf', trail: 'Trail' }[e.kat] }), el('b', { class: 'num', text: nf(e.km, e.km < 10 ? 1 : 0) + ' km' + (e.geschaetzt ? '*' : '') }), sel));
      });
      c4.appendChild(tab);
      if (L.some((e) => e.geschaetzt)) c4.appendChild(el('p', { class: 'tf-note', text: '* Rolle ohne Strecke: aus der Zeit geschätzt (etwa 30 km/h).' }));
      teile.push(c4);
    }
    const aus = st.items.filter((x) => x.aus).length;
    const extra = [];
    if (aus) { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, matZeigeAlle ? 'Ausgemusterte ausblenden' : aus + ' ausgemusterte zeigen'); b.addEventListener('click', () => { matZeigeAlle = !matZeigeAlle; T.neu(); }); extra.push(el('div', { class: 'tf-form-actions' }, b)); }
    box.replaceChildren(el('div', { class: 'tf-grid' }, ...teile), ...extra);
  }
  function materialFormular() {
    const F = matForm || { art: 'rad', wo: 'beides', ziel: 300, seit: localDate() };
    const wrap = el('div', { class: 'tf-mat-form' });
    const artSeg = el('div', { class: 'tf-seg', role: 'group', 'aria-label': 'Art' });
    [['rad', 'Rad'], ['schuh', 'Laufschuh']].forEach(([v, t]) => { const b = el('button', { type: 'button', 'aria-pressed': String(F.art === v), disabled: !!F.id }, t); b.addEventListener('click', () => { matForm = Object.assign({}, F, { art: v, wo: v === 'rad' ? 'beides' : 'alle', ziel: v === 'rad' ? 300 : 700 }); T.neu(); }); artSeg.appendChild(b); });
    const name = el('input', { class: 'tf-input', maxlength: 40, value: F.name || '', placeholder: F.art === 'rad' ? 'z. B. Zeitfahrrad' : 'z. B. Daily Trainer', 'aria-label': 'Name' });
    const wo = el('select', { class: 'tf-input', 'aria-label': 'Wofür' }, ...(F.art === 'rad' ? WO_RAD : WO_SCHUH).map(([v, t]) => el('option', { value: v, text: t })));
    wo.value = F.wo || (F.art === 'rad' ? 'beides' : 'alle');
    const ziel = el('input', { class: 'tf-input', inputmode: 'numeric', value: F.ziel ? String(F.ziel) : '', 'aria-label': F.art === 'rad' ? 'Wachs-Intervall in km' : 'Lebensdauer in km' });
    const km0 = el('input', { class: 'tf-input', inputmode: 'numeric', value: F.km0 ? String(F.km0) : '', placeholder: '0', 'aria-label': 'Kilometer vorher' });
    const seit = el('input', { class: 'tf-input', type: 'date', value: F.seit || '', max: localDate(), 'aria-label': 'Zählen ab' });
    const std = el('input', { type: 'checkbox', checked: !!F.std });
    const aus = el('input', { type: 'checkbox', checked: !!F.aus });
    const msg = el('span', { class: 'tf-form-msg', role: 'status' });
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, F.id ? 'Speichern' : 'Hinzufügen');
    ok.addEventListener('click', () => {
      const n = name.value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 40), z = Math.round(zahl(ziel.value) || 0), k0 = Math.round(zahl(km0.value) || 0);
      if (!n) { setMsg(msg, 'Bitte einen Namen eintragen.', true); return; }
      if (!(z >= 50 && z <= 5000)) { setMsg(msg, F.art === 'rad' ? 'Wachs-Intervall bitte zwischen 50 und 5.000 km.' : 'Lebensdauer bitte zwischen 50 und 5.000 km.', true); return; }
      if (!(k0 >= 0 && k0 <= 100000)) { setMsg(msg, 'Kilometer vorher: bitte 0 bis 100.000.', true); return; }
      const m = material();
      if (!F.id && m.items.length >= 20) { setMsg(msg, 'Höchstens 20 Einträge – lösch bitte alte.', true); return; }
      const x = F.id ? m.items.find((y) => y.id === F.id) : { id: neueId(m.items), art: F.art };
      Object.assign(x, { name: n, wo: wo.value, ziel: z, km0: k0, seit: seit.value || null, std: std.checked, aus: aus.checked });
      if (x.std) m.items.forEach((y) => { if (y !== x && y.art === x.art && y.wo === x.wo) y.std = false; }); // je Art und Einsatz nur ein Standard
      if (!F.id) m.items.push(x);
      matForm = null; materialSpeichern(m); T.neu(); A().toast(F.id ? 'Gespeichert' : n + ' eingetragen');
    });
    const abb = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abbrechen'); abb.addEventListener('click', () => { matForm = null; T.neu(); });
    const weg = F.id ? el('button', { type: 'button', class: 'tf-btn tf-btn-plain tf-btn-danger' }, 'Löschen') : null;
    let sicherFrage = false;
    if (weg) weg.addEventListener('click', () => { if (!sicherFrage) { sicherFrage = true; weg.textContent = 'Wirklich löschen?'; setTimeout(() => { sicherFrage = false; weg.textContent = 'Löschen'; }, 4000); return; } const m = material(); m.items = m.items.filter((y) => y.id !== F.id); Object.keys(m.zu).forEach((k) => { if (m.zu[k] === F.id) delete m.zu[k]; }); matForm = null; materialSpeichern(m); T.neu(); });
    wrap.append(...[el('div', { class: 'tf-field' }, el('span', { text: 'Was?' }), artSeg),
      el('div', { class: 'tf-gym-2' }, el('label', { class: 'tf-field' }, el('span', { text: 'Name' }), name), el('label', { class: 'tf-field' }, el('span', { text: F.art === 'rad' ? 'Fährst du es …' : 'Läufst du ihn …' }), wo)),
      el('div', { class: 'tf-gym-2' }, el('label', { class: 'tf-field' }, el('span', { text: F.art === 'rad' ? 'Wachsen alle … km' : 'Lebensdauer in km' }), ziel), el('label', { class: 'tf-field' }, el('span', { text: 'Schon gefahren/gelaufen (km)' }), km0)),
      el('label', { class: 'tf-field' }, el('span', { text: 'Einheiten zählen ab' }), seit),
      el('label', { class: 'tf-gym-check' }, std, ' Standard für ' + (F.art === 'rad' ? 'diesen Einsatz – bekommt alle passenden Fahrten' : 'diesen Untergrund – bekommt alle passenden Läufe')),
      F.id ? el('label', { class: 'tf-gym-check' }, aus, ' Ausgemustert – zählt nicht mehr mit') : null,
      el('div', { class: 'tf-form-actions' }, ok, F.id || matForm ? abb : null, weg, msg)].filter(Boolean));
    return wrap;
  }

  /* =====================================================================
     SCHWEISSRATE: wiegen vor und nach dem Training
     ===================================================================== */
  function tests() { const c = (A().state.rechner || {}).schweiss; return c && Array.isArray(c.tests) ? JSON.parse(JSON.stringify(c.tests)) : []; }
  let swForm = null;
  function renderSchweiss() {
    const box = $('#schweiss-box'); if (!box) return;
    const L = tests(), P = M().schweissProfil(L), kg = athlet().gewicht_ref_kg || 75;
    const F = swForm || (swForm = { b: 'mild', sport: 'rad', d: localDate() });
    const c1 = karte({ farbe: 'blue', icon: 'i-drop', titel: 'Test eintragen', sub: 'Etwa 1 Stunde im Renntempo, vorher und nachher wiegen', id: 'karte-sw-neu' });
    const seg = (items, cur, on, label) => { const b = el('div', { class: 'tf-seg', role: 'group', 'aria-label': label }); items.forEach(([v, t]) => { const x = el('button', { type: 'button', 'aria-pressed': String(v === cur) }, t); x.addEventListener('click', () => on(v)); b.appendChild(x); }); return b; };
    const feld = (t, inp) => el('label', { class: 'tf-field' }, el('span', { text: t }), inp);
    const ein = (k, ph, mode) => { const i = el('input', { class: 'tf-input', inputmode: mode || 'decimal', placeholder: ph, value: F[k] != null ? String(F[k]).replace('.', ',') : '', 'aria-label': ph }); i.addEventListener('input', () => { F[k] = zahl(i.value); rechne(); }); return i; };
    const erg = el('p', { class: 'tf-kw-erg', 'aria-live': 'polite' });
    function rechne() {
      const r = M().schweissRate({ min: F.min, vor: F.vor, nach: F.nach, ml: F.ml, pipi: F.pipi });
      erg.textContent = !r ? 'Trag Dauer und Gewicht vorher und nachher ein.' : !r.ok ? 'Das Ergebnis (' + nf(r.lh, 2) + ' l/h) wirkt unrealistisch – stimmen Gewicht und Getrunkenes?' : 'Schweißrate: ' + nf(r.lh, 2) + ' l pro Stunde · Gewichtsverlust ' + nf(r.pct, 1) + ' %' + (r.pct > 2 ? ' – mehr als 2 %, da hätte mehr Trinken geholfen.' : '.');
    }
    const b = el('div', { class: 'tf-field' }, el('span', { text: 'Bedingungen' }), seg(Object.entries(M().BEDINGUNG).map(([k, t]) => [k, t.replace(/ \(.*\)/, '')]), F.b, (v) => { F.b = v; T.neu(); }, 'Bedingungen'));
    const sp = el('div', { class: 'tf-field' }, el('span', { text: 'Sport' }), seg([['rad', 'Rad'], ['lauf', 'Laufen']], F.sport, (v) => { F.sport = v; T.neu(); }, 'Sport'));
    const dIn = el('input', { class: 'tf-input', type: 'date', value: F.d, max: localDate(), 'aria-label': 'Datum' }); dIn.addEventListener('input', () => { F.d = dIn.value; });
    const msg = el('span', { class: 'tf-form-msg', role: 'status' });
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, 'Test speichern');
    ok.addEventListener('click', () => {
      const r = M().schweissRate({ min: F.min, vor: F.vor, nach: F.nach, ml: F.ml, pipi: F.pipi });
      if (!r) { setMsg(msg, 'Bitte Dauer (ab 20 min) und beide Gewichte eintragen.', true); return; }
      if (!r.ok) { setMsg(msg, 'Das Ergebnis wirkt unrealistisch – bitte prüfen.', true); return; }
      if (!/^\d{4}-\d\d-\d\d$/.test(F.d || '')) { setMsg(msg, 'Bitte ein Datum wählen.', true); return; }
      const L2 = tests(); L2.push({ d: F.d, b: F.b, sport: F.sport, min: Math.round(F.min), vor: +F.vor, nach: +F.nach, ml: Math.round(F.ml || 0), pipi: Math.round(F.pipi || 0) });
      L2.sort((x, y) => (x.d < y.d ? -1 : 1));
      rechnerTeil('schweiss', { tests: L2.slice(-40) }, 300); swForm = null; T.neu(); A().toast('Gespeichert: ' + nf(r.lh, 2) + ' l/h');
    });
    c1.append(b, sp,
      el('div', { class: 'tf-gym-2' }, feld('Dauer (min)', ein('min', 'z. B. 60', 'numeric')), feld('Datum', dIn)),
      el('div', { class: 'tf-gym-2' }, feld('Gewicht vorher (kg)', ein('vor', 'z. B. 80,4')), feld('Gewicht nachher (kg)', ein('nach', 'z. B. 79,3'))),
      el('div', { class: 'tf-gym-2' }, feld('Getrunken (ml)', ein('ml', 'z. B. 500', 'numeric')), feld('Toilette (ml, falls)', ein('pipi', 'meist 0', 'numeric'))),
      erg, el('div', { class: 'tf-form-actions' }, ok, msg));
    rechne();
    const c2 = karte({ farbe: 'indigo', icon: 'i-list', titel: 'So machst du den Test', id: 'karte-sw-anleitung' });
    c2.append(el('ol', { class: 'tf-steps' }, ...['Vorher zur Toilette, dann ohne Kleidung wiegen.', 'Etwa 60 Minuten im Renntempo trainieren, unter den Bedingungen, die du messen willst.', 'Alles, was du trinkst, messen – am einfachsten die Flasche vorher und nachher wiegen.', 'Danach abtrocknen und wieder ohne Kleidung wiegen.', 'Schweißrate = Gewicht vorher − nachher + Getrunkenes (− Toilette), pro Stunde.'].map((t) => el('li', { text: t }))),
      el('p', { class: 'tf-note', text: 'Die Schweißrate schwankt mit Hitze, Tempo und Fitness stark – zwischen 0,5 und über 2 Litern pro Stunde. Deshalb je Bedingung messen. Ziel im Rennen: höchstens etwa 2 % des Körpergewichts verlieren, aber nie mehr trinken, als du schwitzt.' }),
      el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Sawka et al., Med Sci Sports Exerc 2007 (ACSM) · Baker, Sports Med 2017' })));
    const teile = [c1, c2];
    if (L.length) {
      const c3 = karte({ farbe: 'blue', icon: 'i-drop', titel: 'Deine Schweißraten', sub: P.gesamt ? 'Im Mittel ' + nf(P.gesamt.lh, 2) + ' l/h – fließt in Rennrechner und Trinkziel ein' : 'Noch kein gültiger Test', span2: true, id: 'karte-sw-profil' });
      const je = Object.entries(M().BEDINGUNG).map(([k, t]) => { const x = P.je[k]; return el('div', { class: 'tf-sw-b' + (x ? '' : ' leer') }, el('small', { text: t }), el('b', { class: 'num', text: x ? nf(x.lh, 2) + ' l/h' : '–' }), el('em', { text: x ? (x.n === 1 ? '1 Test' : x.n + ' Tests') + ' · trinken ≈ ' + nf(Math.max(0, Math.round((x.lh * 1000 - (20 * kg) / 3) / 50) * 50)) + ' ml/h im 3-h-Rennen' : 'noch kein Test' })); });
      c3.appendChild(el('div', { class: 'tf-sw-raster' }, ...je));
      const liste = el('div', { class: 'tf-lab-liste' });
      P.tests.forEach((t) => {
        const x = el('button', { type: 'button', class: 'tf-kw-k', 'aria-label': 'Test vom ' + datumKurz(t.d) + ' löschen' }, svgIco('i-x'));
        x.addEventListener('click', () => { const L2 = tests().filter((y) => !(y.d === t.d && y.b === t.b && y.min === t.min && y.vor === t.vor && y.nach === t.nach)); rechnerTeil('schweiss', { tests: L2 }, 300); T.neu(); });
        liste.appendChild(el('div', { class: 'tf-lab-z' }, el('span', { text: datumKurz(t.d) + t.d.slice(2, 4) }), el('b', { class: 'num', text: nf(t.r.lh, 2) + ' l/h' }), el('small', { text: M().BEDINGUNG[t.b].replace(/ \(.*\)/, '') + ' · ' + (t.sport === 'lauf' ? 'Laufen' : 'Rad') + ' · ' + t.min + ' min · −' + nf(t.r.pct, 1) + ' %' }), x));
      });
      c3.appendChild(liste);
      teile.push(c3);
    }
    box.replaceChildren(el('div', { class: 'tf-grid' }, ...teile));
  }

  /* =====================================================================
     RENNTAG: Race Card und Packliste
     ===================================================================== */
  const PACK = { // Gruppen und Einträge je Sportart
    tri: [
      ['vorher', 'Vor dem Start', ['Startunterlagen und Ausweis', 'Zeitmess-Chip mit Band', 'Startnummernband', 'Einteiler oder Wettkampfkleidung', 'Frühstück und Getränk für den Morgen', 'Luftpumpe', 'Sonnencreme', 'Anti-Scheuer-Creme', 'Uhr und Radcomputer geladen']],
      ['schwimmen', 'Schwimmen', ['Neoprenanzug', 'Schwimmbrille (getönt und klar)', 'Badekappe vom Veranstalter', 'Gleitmittel für den Neo']],
      ['t1', 'Wechsel 1 · Rad', ['Helm mit Startnummer', 'Radschuhe', 'Sonnenbrille', 'Flaschen nach Rezept gefüllt', 'Gels und Riegel am Rad', 'Ersatzschlauch, CO₂ und Reifenheber', 'Startnummer an der Sattelstütze', 'Kleines Handtuch']],
      ['t2', 'Wechsel 2 · Laufen', ['Laufschuhe mit Schnellschnürung', 'Kappe oder Visor', 'Startnummer vorne am Band', 'Gels für den Lauf', 'Socken (falls gewohnt)']],
      ['danach', 'Danach', ['Warme Kleidung', 'Wechselkleidung', 'Essen und Getränk', 'Badelatschen']],
    ],
    lauf: [
      ['vorher', 'Vor dem Start', ['Startnummer und Sicherheitsnadeln', 'Zeitmess-Chip', 'Laufschuhe (eingelaufen)', 'Wettkampfkleidung', 'Uhr geladen', 'Frühstück für den Morgen', 'Anti-Scheuer-Creme', 'Gels für unterwegs']],
      ['danach', 'Danach', ['Warme Kleidung', 'Wechselkleidung', 'Essen und Getränk']],
    ],
    rad: [
      ['vorher', 'Vor dem Start', ['Startnummer und Chip', 'Helm', 'Radschuhe', 'Sonnenbrille', 'Flaschen nach Rezept gefüllt', 'Gels und Riegel', 'Ersatzschlauch, CO₂ und Reifenheber', 'Luftpumpe', 'Radcomputer und Powermeter geladen']],
      ['danach', 'Danach', ['Warme Kleidung', 'Essen und Getränk']],
    ],
    schwimmen: [
      ['vorher', 'Vor dem Start', ['Schwimmbrille und Ersatzbrille', 'Badekappe', 'Neoprenanzug (Freiwasser)', 'Gleitmittel', 'Zeitmess-Chip', 'Handtuch']],
      ['danach', 'Danach', ['Warme Kleidung', 'Essen und Getränk']],
    ],
  };
  PACK.mehr = PACK.tri;
  const packKey = (txt) => txt.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '').slice(0, 24);
  function renntag() { const r = (A().state.rechner || {}).renntag; return { pack: r && r.pack && typeof r.pack === 'object' ? JSON.parse(JSON.stringify(r.pack)) : {}, eigene: r && Array.isArray(r.eigene) ? r.eigene.slice() : [] }; }
  function renderRenntag() {
    const box = $('#renntag-box'); if (!box) return;
    const K = sicher(() => (T.rrKarte ? T.rrKarte() : null));
    if (!K) { box.replaceChildren(el('p', { class: 'tf-note', text: 'Der Rennrechner ist noch nicht bereit.' })); return; }
    T.kopf({ sub: (K.item.lang || K.item.name) + ' – wie im Rennrechner eingestellt' });
    const wahl = el('button', { type: 'button', class: 'tf-btn' }, svgIco('i-clock'), ' Im Rennrechner ändern');
    wahl.addEventListener('click', () => T.geh('rennen/rechner'));
    const druck = el('button', { type: 'button', class: 'tf-btn tf-btn-primary' }, svgIco('i-print'), ' Drucken oder als PDF');
    druck.addEventListener('click', () => { document.body.classList.add('tf-druck-rc'); const weg = () => { document.body.classList.remove('tf-druck-rc'); window.removeEventListener('afterprint', weg); }; window.addEventListener('afterprint', weg); setTimeout(() => { window.print(); setTimeout(weg, 1500); }, 50); });
    const za = sicher(() => zeitachse(K)); // Version 13
    box.replaceChildren(el('div', { class: 'tf-form-actions tf-rc-akt' }, druck, wahl), raceCard(K), za, packliste(K));
  }
  const warnung = (t) => [el('span', { class: 'tf-rc-warn', text: t })];
  function raceCard(K) {
    const a = K.a, s = K.s, item = K.item, g = K.g;
    const sz = (rowsOf('saison') || [])[0];
    const titel = sz && sz.ziel_sport === item.sport && sz.ziel_distanz === item.id && sz.ziel_name ? sz.ziel_name : item.lang || item.name;
    const c = el('article', { class: 'tf-card tf-span2 tf-rc', id: 'race-card' });
    const kurz = (t) => (t >= 3600 ? hms(t) : mmss(t));
    const strecken = [g.swim ? nf(g.swim.km, g.swim.km % 1 ? 1 : 0) + ' km Schwimmen' : null, g.bike ? nf(g.bike.km) + ' km Rad' : null, g.run1 ? nf(g.run1.km, g.run1.km % 1 ? 1 : 0) + ' km Lauf 1' : null, g.run ? nf(g.run.km, g.run.km % 1 ? 1 : 0) + ' km ' + (g.run1 ? 'Lauf 2' : 'Laufen') : null].filter(Boolean).join(' · ');
    const unter = [titel !== (item.lang || item.name) ? item.lang || item.name : null, strecken, sz && sz.ziel_datum && sz.ziel_sport === item.sport ? datumKurz(sz.ziel_datum) + sz.ziel_datum.slice(0, 4) : null].filter(Boolean).join(' · ');
    c.appendChild(el('div', { class: 'tf-rc-kopf' }, el('div', null, el('small', { text: 'Race Card' }), el('h2', { text: titel }), el('p', { text: unter })),
      el('div', { class: 'tf-rc-ziel' }, el('small', { text: 'Prognose' }), el('b', { class: 'num', text: hms(K.total) }), s.ziel_s ? el('span', { text: 'Ziel ' + hms(s.ziel_s) }) : null)));
    // Splits
    const NAME = { swim: 'Schwimmen', t1: 'Wechsel 1', bike: 'Rad', t2: 'Wechsel 2', run: 'Laufen' };
    let uhr = 0;
    c.appendChild(el('div', { class: 'tf-rc-splits' }, ...K.legs.map((l) => { uhr += l.t || 0; return el('div', { class: 'tf-rc-s tf-rc-' + l.typ }, el('small', { text: l.typ === 'run' && g.run1 ? (l.run1 ? 'Lauf 1' : 'Lauf 2') : NAME[l.typ] }), el('b', { class: 'num', text: kurz(l.t || 0) }), el('span', { text: 'Uhr ' + hms(uhr) })); })));
    const teil = (cls, titel2, zeilen) => c.appendChild(el('div', { class: 'tf-rc-teil ' + cls }, el('h3', { text: titel2 }), el('ul', null, ...zeilen.filter(Boolean).map((z) => el('li', null, ...[].concat(z))))));
    if (g.swim) {
      const pace = s.swim_s / (g.swim.km * 10);
      teil('swim', 'Schwimmen · ' + nf(g.swim.km, 1) + ' km', [['Tempo ', el('b', { text: mmss(pace) + ' /100 m' }), s.neo ? ' mit Neo' : ''], 'Die ersten 200 m kontrolliert, dann in deinen Rhythmus – Orientierung alle 6–8 Züge.']);
    }
    if (g.bike && K.bkr) {
      const D = g.bike.km, lang = D >= 90, cap = Math.round(s.watt * (lang ? 1.1 : 1.15) / 5) * 5, IF = K.bkr.np / K.ftp;
      teil('bike', 'Rad · ' + nf(D) + ' km', [
        ['Flach: ', el('b', { text: Math.round(s.watt) + ' W' }), ' (' + Math.round(IF * 100) + ' % FTP' + (K.bikeBand ? ', Korridor ' + Math.round(K.bikeBand[0] * 100) + '–' + Math.round(K.bikeBand[1] * 100) + ' %' : '') + ')'],
        ['Bergauf höchstens ', el('b', { text: cap + ' W' }), ' – Spitzen kosten im Lauf mehr, als sie auf dem Rad bringen.'],
        'Bergab weiter treten bis etwa 50 km/h, dann in der Aero-Position rollen.',
        ['Tempo etwa ', el('b', { text: nf((D / K.bkr.t) * 3600, 1) + ' km/h' }), ' · NP ' + Math.round(K.bkr.np) + ' W · ' + nf(K.bkr.kj) + ' kJ'],
        K.bikeBand && IF > K.bikeBand[1] + 0.005 ? warnung('Achtung: ' + Math.round(IF * 100) + ' % FTP liegen über deinem Korridor (bis ' + Math.round(K.bikeBand[1] * 100) + ' %) – das kostet im Lauf. Passt die Zielzeit zu deiner Form?') : null,
      ]);
    }
    if (g.run && K.rnr) {
      const band = g.run.band, lo = K.runRef / band[1], hi = K.runRef / band[0];
      teil('run', (g.run1 ? 'Lauf 2' : 'Laufen') + ' · ' + nf(g.run.km, g.run.km % 1 ? 1 : 0) + ' km', [
        ['Ziel-Tempo ', el('b', { text: mmss(s.run_pace) + ' /km' }), ' · Korridor ' + mmss(lo) + '–' + mmss(hi) + ' /km (' + Math.round(band[0] * 100) + '–' + Math.round(band[1] * 100) + ' % ' + K.runRefName + ')'],
        g.run.km >= 15 ? 'Die ersten Kilometer bewusst am langsamen Ende – „bis km 15 geduldig“.' : 'Den ersten Kilometer kontrolliert, dann ins Renntempo.',
        g.run.km >= 10 && s.fade_s ? 'Eingeplant: ab km ' + s.fade_ab + ' bis zu ' + s.fade_s + ' s/km langsamer.' : null,
        K.runRef && s.run_pace && K.runRef / s.run_pace > band[1] + 0.02 ? warnung('Achtung: Dein Ziel-Tempo liegt bei ' + Math.round((100 * K.runRef) / s.run_pace) + ' % deines ' + K.runRefName + '-Tempos – schneller als der Rennbereich. Passt die Zielzeit zu deiner Form, oder stimmt ' + K.runRefName + ' im Profil noch?') : null,
      ]);
    }
    // Verpflegung alle 20 Minuten
    if (K.fuel) {
      const f = K.fuel, rows = [];
      let start = 0; const off = {}; K.legs.forEach((l) => { off[l.typ + (l.run1 ? '1' : '')] = start; start += l.t || 0; });
      f.F.forEach((x) => {
        const radStart = x.leg === 'rad' ? off.bike : x.name === 'Lauf 1' ? off.run1 : off.run;
        for (let t = 20; t <= x.T - 5; t += 20) {
          const gels = x.gels.filter((m) => m > t - 20 && m <= t).length;
          const fl = x.leg === 'rad' ? f.flH / 3 : 0, g2 = Math.round(fl * (K.s.fu_flasche_g || 0) + gels * f.gel);
          const was = [fl ? '⅓ Flasche (' + Math.round(fl * 750) + ' ml)' : (f.trinken >= 150 ? 'Wasser an der Verpflegung' : null), gels ? (gels === 1 ? 'Gel' : gels + ' Gels') : null].filter(Boolean).join(' + ');
          rows.push([x.name, Math.round(t), hms((radStart || 0) + t * 60), was || 'Trinken nach Durst', g2]);
        }
      });
      const tab = el('table', { class: 'tf-rc-tab' }, el('thead', null, el('tr', null, ...['Abschnitt', 'Min.', 'Rennuhr', 'Was', 'KH'].map((t) => el('th', { text: t })))),
        el('tbody', null, ...rows.map((r) => el('tr', null, el('td', { text: r[0] }), el('td', { class: 'num', text: String(r[1]) }), el('td', { class: 'num', text: r[2] }), el('td', { text: r[3] }), el('td', { class: 'num', text: r[4] ? r[4] + ' g' : '' })))));
      c.appendChild(el('div', { class: 'tf-rc-teil fuel' }, el('h3', { text: 'Verpflegung alle 20 Minuten' }),
        el('p', { class: 'tf-rc-fl', text: (K.g.bike ? 'Flasche: ' + (K.s.fu_flasche_g ? K.s.fu_flasche_g + ' g Kohlenhydrate auf 750 ml (' + M().flasche(K.s.fu_flasche_g).malto + ' g Maltodextrin + ' + M().flasche(K.s.fu_flasche_g).frukt + ' g Fruktose)' : 'nur Wasser') + ' · ' : '') + 'Gel: ' + f.gel + ' g · Trinken: ' + (f.trinken < 150 ? 'nach Durst' : 'etwa ' + nf(f.trinken) + ' ml/h') + ' · Gesamt: ' + nf(f.khR + f.khL) + ' g Kohlenhydrate' }),
        tab));
    }
    c.appendChild(el('p', { class: 'tf-rc-fuss', text: 'Dreiklang · Werte aus deinem Rennrechner und Profil (FTP ' + K.ftp + ' W, CSS ' + mmss(a.css_s_100m) + ', ' + K.runRefName + '-Tempo ' + mmss(K.runRef || 0) + ') · Pacing: Swain, Med Sci Sports Exerc 1997 · Atkinson et al., Sports Med 2007' }));
    return c;
  }
  /* ---------- Version 13: Renn-Zeitachse – Pacing, Verpflegung und Glykogen auf einer Linie ----------
     Mit dem Finger über die Zeitachse fahren: Rennuhr, Abschnitt, Ziel-Tempo bzw. Watt, gegessene Kohlenhydrate und
     der geschätzte Glykogen-Speicher. Energie aus Watt (Rad), Tempo und Gewicht (Laufen) bzw. grob fürs Schwimmen;
     Kohlenhydrat-Anteil nach Intensität; Aufnahme höchstens ~90 g/h verwertet. Eine grobe Schätzung zum Planen. */
  function rennAbschnitte(K) {
    const a = K.a, kg = +a.gewicht_ref_kg > 30 ? +a.gewicht_ref_kg : 75;
    return K.legs.filter((l) => +l.t > 0).map((l) => {
      let kcalH = kg * 5, intens = 0.5;
      if (l.typ === 'swim') { const pace = K.s.swim_s / (l.km * 10); intens = Math.min(1, ((a.css_s_100m || 110) / pace) ** 3); kcalH = kg * 9; }
      else if (l.typ === 'bike') { const np = K.bkr ? K.bkr.np : K.s.watt || 0.7 * K.ftp; intens = np / K.ftp; kcalH = np * 3.6 * 0.97; }
      else if (l.typ === 'run') { const pace = (l.run1 ? K.s.run1_pace : K.s.run_pace) || K.runRef || 330; kcalH = (kg * 3600) / pace; intens = (K.runRefName === 'VT1' ? 0.82 : 1) * ((K.runRef || pace) / pace); }
      return { typ: l.typ, km: l.km, sek: +l.t, kcalH, intens, run1: !!l.run1 };
    });
  }
  function zeitachse(K) {
    if (!(K.total >= 60 * 60)) return null;
    const AB = rennAbschnitte(K), kg = +K.a.gewicht_ref_kg > 30 ? +K.a.gewicht_ref_kg : 75, f = K.fuel;
    const off = {}; let u = 0; K.legs.forEach((l) => { off[l.typ + (l.run1 ? '1' : '')] = u / 60; u += +l.t || 0; });
    const aufnahme = [], raten = [];
    if (f) f.F.forEach((x) => {
      const s0 = x.leg === 'rad' ? off.bike : x.name === 'Lauf 1' ? off.run1 : off.run;
      (x.gels || []).forEach((g) => aufnahme.push({ t: s0 + g, g: f.gel, wo: x.name }));
      if (x.leg === 'rad' && f.flKh > 0) raten.push({ von: s0, bis: s0 + x.T, gh: f.flKh });
    });
    const V = M().rennVerlauf({ abschnitte: AB, aufnahme, raten, kg, exoMax: 90 });
    if (!V || !V.punkte.length) return null;
    const NAME = { swim: 'Schwimmen', t1: 'Wechsel 1', bike: 'Rad', t2: 'Wechsel 2', run: 'Laufen' }, FARBE = { swim: 'blue', bike: 'orange', run: 'mint', t1: 'gray', t2: 'gray' };
    const legs = []; let t0 = 0; AB.forEach((x) => { legs.push(Object.assign({}, x, { von: t0, bis: t0 + x.sek / 60, name: x.typ === 'run' && x.run1 ? 'Lauf 1' : x.typ === 'run' && AB.some((y) => y.run1) ? 'Lauf 2' : NAME[x.typ] || x.typ })); t0 += x.sek / 60; });
    const c = karte({ farbe: 'pink', icon: 'i-clock', titel: 'Renn-Zeitachse', sub: 'Pacing, Verpflegung und Glykogen auf einer Linie – mit dem Finger über die Zeit fahren', span2: true, id: 'karte-zeitachse' });
    const lesen = el('div', { class: 'tf-za-lesen', 'aria-live': 'polite' });
    const chart = el('div', { class: 'tf-za-chart' });
    const regler = el('input', { type: 'range', class: 'tf-za-regler', min: '0', max: String(V.T), step: '1', value: '0', 'aria-label': 'Rennzeit' });
    const hmm = (m) => Math.floor(m / 60) + ':' + String(Math.round(m % 60)).padStart(2, '0');
    function zeige(m) {
      m = Math.max(0, Math.min(V.T, Math.round(m)));
      const p = V.punkte[m], L = legs.find((x) => m >= x.von && m < x.bis) || legs[legs.length - 1], anteil = Math.min(1, (m - L.von) / Math.max(1, L.bis - L.von));
      let ziel = '';
      if (L.typ === 'swim') ziel = mmss(K.s.swim_s / (L.km * 10)) + ' /100 m';
      else if (L.typ === 'bike') ziel = Math.round(K.s.watt || 0) + ' W · ' + nf((L.km / (L.sek / 3600)), 1) + ' km/h';
      else if (L.typ === 'run') ziel = mmss(L.run1 ? K.s.run1_pace : K.s.run_pace) + ' /km';
      const naechstes = aufnahme.filter((x) => x.t > m).sort((a, b) => a.t - b.t)[0];
      lesen.replaceChildren(
        el('div', { class: 'tf-za-z' }, el('small', { text: 'Rennuhr' }), el('b', { class: 'num', text: hmm(m) })),
        el('div', { class: 'tf-za-z' }, el('small', { text: L.name + (L.km ? ' · km ' + nf(L.km * anteil, L.km < 10 ? 1 : 0) : '') }), el('b', { class: 'num', text: ziel || '–' })),
        el('div', { class: 'tf-za-z' }, el('small', { text: 'Gegessen' }), el('b', { class: 'num', text: nf(p.gegessen) + ' g' })),
        el('div', { class: 'tf-za-z' + (p.pct < 25 ? ' knapp' : '') }, el('small', { text: 'Glykogen ≈' }), el('b', { class: 'num', text: p.pct + ' %' })),
        el('p', { class: 'tf-za-n', text: (L.typ === 'bike' && f && f.flKh ? 'Flaschen ' + Math.round(f.flKh) + ' g/h · ' : '') + (naechstes ? 'nächstes Gel in ' + Math.max(1, Math.round(naechstes.t - m)) + ' min (' + naechstes.wo + ')' : 'kein Gel mehr geplant') + ' · Verbrauch gerade ≈ ' + p.khH + ' g/h' }));
      if (strich) { const x = xs(m); strich.setAttribute('x1', x); strich.setAttribute('x2', x); punkt.setAttribute('cx', x); punkt.setAttribute('cy', ys(p.pct)); }
      if (+regler.value !== m) regler.value = String(m);
    }
    let strich = null, punkt = null, xs = null, ys = null;
    function malen() {
      const W = Math.max(280, Math.floor(chart.clientWidth || 320)), H = 214, oben = 26, unten = 44, NS = 'http://www.w3.org/2000/svg'; // unten: Spur Flaschen, Spur Gels, dann die Stunden
      xs = (m) => 8 + (m / V.T) * (W - 16); ys = (pct) => oben + (1 - pct / 100) * (H - oben - unten);
      const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H); sv.setAttribute('width', '100%'); sv.setAttribute('height', String(H)); sv.setAttribute('class', 'tf-svg tf-za-svg'); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', 'Glykogen über die Renndauer');
      const mk = (tag, at, txt) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); if (txt != null) e.textContent = txt; sv.appendChild(e); return e; };
      legs.forEach((L) => { const x0 = xs(L.von), x1 = xs(L.bis); mk('rect', { x: x0, y: 4, width: Math.max(1, x1 - x0 - 1), height: 14, rx: 4, class: 'tf-za-leg', fill: 'var(--tf-' + (FARBE[L.typ] || 'gray') + ')' }); if (x1 - x0 > 52) mk('text', { x: x0 + 6, y: 14.5, class: 'tf-za-legt' }, L.name); });
      mk('rect', { x: 8, y: ys(25), width: W - 16, height: ys(0) - ys(25), class: 'tf-za-knapp' });
      [100, 50, 25].forEach((q) => { mk('line', { x1: 8, x2: W - 8, y1: ys(q), y2: ys(q), class: 'tf-gridline' }); mk('text', { x: W - 10, y: ys(q) - 3, 'text-anchor': 'end', class: 'tf-tick' }, q + ' %'); });
      const pfad = V.punkte.map((p, i) => (i ? 'L' : 'M') + xs(p.m).toFixed(1) + ',' + ys(p.pct).toFixed(1)).join('');
      mk('path', { d: pfad + 'L' + xs(V.T).toFixed(1) + ',' + ys(0).toFixed(1) + 'L' + xs(0).toFixed(1) + ',' + ys(0).toFixed(1) + 'Z', class: 'tf-za-flaeche' });
      mk('path', { d: pfad, class: 'tf-za-linie' });
      raten.forEach((r) => mk('rect', { x: xs(r.von), y: H - unten + 6, width: Math.max(1, xs(r.bis) - xs(r.von)), height: 5, rx: 2.5, class: 'tf-za-flasche' }));
      aufnahme.forEach((x) => mk('circle', { cx: xs(x.t), cy: H - unten + 18, r: 3.4, class: 'tf-za-gel' }));
      for (let h = 1; h * 60 < V.T; h++) mk('text', { x: xs(h * 60), y: H - 2, 'text-anchor': 'middle', class: 'tf-tick' }, h + ' h');
      strich = mk('line', { x1: xs(0), x2: xs(0), y1: 2, y2: H - unten + 24, class: 'tf-za-strich' });
      punkt = mk('circle', { cx: xs(0), cy: ys(100), r: 6, class: 'tf-za-punkt' });
      const fahr = (ev) => { const bb = sv.getBoundingClientRect(), k = W / bb.width; zeige((((ev.clientX - bb.left) * k - 8) / (W - 16)) * V.T); };
      sv.addEventListener('pointerdown', (ev) => { sv.setPointerCapture && sv.setPointerCapture(ev.pointerId); fahr(ev); });
      sv.addEventListener('pointermove', (ev) => { if (ev.pressure > 0 || ev.pointerType === 'mouse') fahr(ev); });
      chart.replaceChildren(sv);
      zeige(+regler.value || 0);
    }
    regler.addEventListener('input', () => zeige(+regler.value));
    const kb = f ? f.kb : null, tief = V.tief, ende = V.ende;
    const hinweise = [];
    if (V.unter25 != null && V.unter25 < V.T - 10) hinweise.push(['red', 'Ab Rennuhr ' + hmm(V.unter25) + ' wird der Speicher knapp (unter 25 %) – ab dort ist das geplante Tempo kaum zu halten. Mehr Kohlenhydrate auf dem Rad oder etwas weniger Watt verschieben das nach hinten.']);
    else if (ende.pct < 35 && tief.pct >= 25) hinweise.push(['yellow', 'Im Ziel bleiben etwa ' + ende.pct + ' % – knapp, aber machbar. Die Verpflegung im Training genau so üben.']);
    else hinweise.push(['green', 'Der Speicher reicht bis ins Ziel (≈ ' + ende.pct + ' % übrig).']);
    if (f && K.total > 2.5 * 3600 && kb != null && kb < 90 && K.g.bike) hinweise.push(['blue', 'Auf dem Rad planst du ' + kb + ' g/h. Für Rennen über 2,5 Stunden empfehlen Studien bis 90 g/h, ein trainierter Darm schafft auch 120 g/h – im Rennrechner unter Verpflegung änderbar.']);
    if (!f) hinweise.push(['blue', 'Ohne Verpflegung gerechnet – im Rennrechner kannst du Gels und Flaschen planen.']);
    c.append(lesen, chart, regler,
      el('div', { class: 'tf-legend' }, el('span', null, el('i', { class: 'tf-line', style: 'background:var(--tf-pink)' }), 'Glykogen'), el('span', null, el('i', { style: 'background:var(--tf-orange);opacity:.5' }), 'Flaschen'), el('span', null, el('i', { style: 'background:var(--tf-pink);border-radius:50%' }), 'Gel'), el('span', null, el('i', { style: 'background:var(--tf-red);opacity:.25' }), 'unter 25 %')),
      ...hinweise.map(([farbe, t]) => el('p', { class: 'tf-za-h' }, dot(farbe), el('span', { text: t }))),
      el('p', { class: 'tf-caption', text: 'Grobe Schätzung: Speicher etwa 7 g/kg Muskel nach Carb-Loading plus 90 g Leber (' + V.start + ' g), Energie aus Watt bzw. Tempo und Gewicht, Kohlenhydrat-Anteil nach Intensität (Romijn 1993, van Loon 2001), verwertet höchstens ~90 g/h (Jeukendrup 2014). Gesamt gegessen: ' + nf(ende.gegessen) + ' g, verbrannt ≈ ' + nf(ende.verbraucht) + ' g Kohlenhydrate.' }));
    requestAnimationFrame(malen);
    return c;
  }
  function packliste(K) {
    const sport = K.item.sport, key = K.item.sport + '_' + K.item.id, R = renntag(), haken = R.pack[key] || {};
    const gruppen = (PACK[sport] || PACK.tri).map(([gid, name, L]) => [gid, name, L.map((t) => ({ id: packKey(t), t })).concat(R.eigene.filter((e) => e.g === gid && (!e.s || e.s === sport)).map((e) => ({ id: 'e' + e.id, t: e.t, eigen: e.id })))]);
    const alle = gruppen.flatMap((x) => x[2]), fertig = alle.filter((x) => haken[x.id]).length;
    const c = karte({ farbe: 'orange', icon: 'i-bag', titel: 'Packliste', sub: fertig + ' von ' + alle.length + ' gepackt', span2: true, id: 'karte-packliste' });
    const umschalten = (id) => { const R2 = renntag(); R2.pack[key] = Object.assign({}, R2.pack[key] || {}); if (R2.pack[key][id]) delete R2.pack[key][id]; else R2.pack[key][id] = 1; rechnerTeil('renntag', R2, 600); T.neu(); };
    gruppen.forEach(([gid, name, L]) => {
      c.appendChild(el('h3', { class: 'tf-pack-g', text: name }));
      c.appendChild(el('div', { class: 'tf-pack' }, ...L.map((x) => {
        const b = el('button', { type: 'button', class: 'tf-pack-i' + (haken[x.id] ? ' an' : ''), 'aria-pressed': String(!!haken[x.id]) }, el('span', { class: 'tf-pack-box', 'aria-hidden': 'true' }, haken[x.id] ? svgIco('i-check') : null), el('span', { text: x.t }));
        b.addEventListener('click', () => umschalten(x.id));
        if (!x.eigen) return b;
        const weg = el('button', { type: 'button', class: 'tf-kw-k', 'aria-label': x.t + ' entfernen' }, svgIco('i-x'));
        weg.addEventListener('click', () => { const R2 = renntag(); R2.eigene = R2.eigene.filter((e) => e.id !== x.eigen); rechnerTeil('renntag', R2, 300); T.neu(); });
        return el('div', { class: 'tf-pack-eigen' }, b, weg);
      })));
    });
    const tIn = el('input', { class: 'tf-input', maxlength: 40, placeholder: 'Eigener Eintrag', 'aria-label': 'Eigener Eintrag' });
    const gSel = el('select', { class: 'tf-input', 'aria-label': 'Gruppe' }, ...gruppen.map(([gid, name]) => el('option', { value: gid, text: name })));
    const dazu = el('button', { type: 'button', class: 'tf-btn' }, svgIco('i-plus'), ' Dazu');
    dazu.addEventListener('click', () => { const t = tIn.value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 40); if (!t) { tIn.focus(); return; } const R2 = renntag(); if (R2.eigene.length >= 30) return; R2.eigene.push({ id: neueId(R2.eigene), t, g: gSel.value, s: sport }); rechnerTeil('renntag', R2, 300); T.neu(); });
    const leer = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Alle Haken entfernen');
    leer.addEventListener('click', () => { const R2 = renntag(); delete R2.pack[key]; rechnerTeil('renntag', R2, 300); T.neu(); });
    c.append(el('div', { class: 'tf-pack-neu' }, tIn, gSel, dazu), el('div', { class: 'tf-form-actions' }, leer));
    return c;
  }

  /* =====================================================================
     Kurzinfos für Übersicht und Heute
     ===================================================================== */
  function kurz() {
    const out = {};
    const st = sicher(stand);
    if (st && st.items.length) {
      const f = st.items.filter((x) => x.faellig && !x.aus), r = st.items.filter((x) => x.art === 'rad' && !x.aus)[0];
      out.material = f.length ? { wert: f.length === 1 ? f[0].name : f.length + ' fällig', txt: true, sub: f.map((x) => (x.art === 'rad' ? 'Kette wachsen' : nf(x.km) + ' km')).join(' · '), ampel: 'orange', cta: false }
        : r ? { wert: nf(r.kmWachs), u: 'km', sub: r.name + ' seit dem Wachsen · von ' + nf(r.zielKm), cta: false, txt: false } : { wert: st.items.length, u: st.items.length === 1 ? 'Paar' : 'Einträge', sub: 'alles im grünen Bereich', cta: false, txt: false };
    }
    const P = sicher(() => M().schweissProfil(tests()));
    if (P && P.gesamt) out.schweiss = { wert: nf(P.gesamt.lh, 2), u: 'l/h', sub: P.gesamt.n === 1 ? '1 Test' : P.gesamt.n + ' Tests · im Mittel', cta: false, txt: false };
    const R = renntag(), n = Object.values(R.pack).reduce((x, p) => x + Object.keys(p || {}).length, 0);
    if (n) out.renntag = { sub: n + ' Dinge gepackt' };
    return out;
  }
  function heuteHinweise() {
    const st = sicher(stand); if (!st) return [];
    return st.items.filter((x) => x.faellig && !x.aus).slice(0, 2).map((x) => {
      const b = el('button', { type: 'button', class: 'tf-zeile' }, el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-' + (x.art === 'rad' ? 'teal' : 'mint') + ')' }, svgIco(x.art === 'rad' ? 'i-chain' : 'i-shoe')),
        el('span', { class: 'tf-zeile-t' }, el('small', { text: x.art === 'rad' ? 'Kette wachsen' : 'Laufschuh' }), el('b', { text: x.name + ': ' + nf(x.art === 'rad' ? x.kmWachs : x.km) + ' von ' + nf(x.zielKm) + ' km' })), svgIco('i-chev'));
      b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => T.geh('training/material'));
      return b;
    });
  }

  /* =====================================================================
     ZIELZEITEN (Version 62)
     Du trägst ein, was du schaffen willst – 5 km, 10 km, Halbmarathon, Marathon, Sprint bis Langdistanz und mehr. Zu jedem
     Ziel steht, wo du heute stehst, was fehlt, welcher Hebel am meisten bringt, ob es in der Zeit bis dahin machbar ist und
     welche Einheiten darauf einzahlen. Gerechnet wird in alltag-motor.js (zielzeit) mit demselben Modell wie im Rennrechner –
     flache Strecke, kein Wind. Gespeichert in rechner.ziele { '<Sportart>_<Distanz>': { s, bis } }. Die Zieltempi fließen
     in die Analyse jeder Laufeinheit („Das ist dein Zieltempo für 10 km“) und in den Zielbereich der Renntempo-Einheiten im Plan.
     ===================================================================== */
  const zeitTxt = (s) => (s >= 3600 ? hms(s) : mmss(Math.round(s)));
  const ZIEL_GRUPPEN = [['lauf', 'Laufen'], ['tri', 'Triathlon'], ['rad', 'Rad'], ['schwimmen', 'Schwimmen'], ['mehr', 'Weitere']];
  const zielItem = (key) => { const m = /^([a-z]+)_(.+)$/.exec(key || ''), K = window.TF_DISTANZEN; return m && K && K[m[1]] && K[m[1]].items[m[2]] ? Object.assign({ sport: m[1], id: m[2], key }, K[m[1]].items[m[2]]) : null; };
  const grobS = (it) => it.legs.reduce((x, l) => x + (l.typ === 'bike' ? (l.km / 32) * 3600 : l.typ === 'run' ? (l.km / 12) * 3600 : l.typ === 'swim' ? (l.km / 3.3) * 3600 : l.s || 0), 0);
  function zieleLesen() {
    const z = (A().state.rechner || {}).ziele, out = {};
    if (z && typeof z === 'object' && !Array.isArray(z)) Object.keys(z).forEach((k) => { const x = z[k]; if (zielItem(k) && x && +x.s >= 60 && +x.s <= 30 * 3600) out[k] = { s: Math.round(+x.s), bis: /^\d{4}-\d\d-\d\d$/.test(x.bis || '') ? x.bis : null }; });
    return out;
  }
  const zieleSpeichern = (Z) => rechnerTeil('ziele', Object.keys(Z).length ? Z : null, 0);
  // „36:00“, „1:23“, „8:59:30“, „9“ → Sekunden. Zwei Teile liest Dreiklang so, wie es zur Distanz passt (1:23 beim Halbmarathon sind Stunden und Minuten).
  function zielZeit(text, it) {
    const t = String(text == null ? '' : text).trim(); if (!t) return null;
    const grob = grobS(it), ok = (s) => s != null && s >= grob * 0.3 && s <= grob * 4, a = T.ui.parseTime(t, 'hm'), b = T.ui.parseTime(t);
    if (t.split(/[:.,;]/).length >= 3) return ok(b) ? b : null;
    return ok(a) && ok(b) ? (Math.abs(Math.log(a / grob)) < Math.abs(Math.log(b / grob)) ? a : b) : ok(a) ? a : ok(b) ? b : null;
  }
  const zielNiveau = () => { const p = (A().state.rechner || {}).plan, w = athlet().wissen; return p && ['einsteiger', 'fortgeschritten', 'ambitioniert'].includes(p.niveau) ? p.niveau : w === 'einsteiger' ? 'einsteiger' : w === 'profi' ? 'ambitioniert' : 'fortgeschritten'; };
  const NIV_WORT = { einsteiger: 'Einsteiger', fortgeschritten: 'Fortgeschrittene', ambitioniert: 'Ambitionierte' };
  const zielWochen = (bis) => (bis ? Math.max(0, Math.round((toDay(bis) - toDay(localDate())) / (7 * DAY))) : null);
  function zielBewertung(key, z) {
    const it = zielItem(key); if (!it) return null;
    const w = zielWochen(z.bis), B = sicher(() => M().zielzeit.bewerten({ item: it, a: athlet(), ziel_s: z.s, wochen: w == null ? 16 : w, niveau: zielNiveau() }));
    return B ? Object.assign(B, { it, wochen: w, niveau: zielNiveau() }) : null;
  }
  const STUFE_FARBE = { drin: 'green', knapp: 'green', realistisch: 'green', ehrgeizig: 'yellow', sehr: 'orange', ausser: 'red' };
  const DIS_NAME = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen' };
  function zielSatz(B) { // ein Satz zur Machbarkeit – ohne falsche Sicherheit
    const m = B.machbar, pct = nf(Math.max(0, (B.x - 1) * 100), 1), wo = (B.wochen == null ? 16 : B.wochen), zeit = wo === 1 ? 'einer Woche' : wo + ' Wochen', mitRad = B.it.legs.some((l) => l.typ === 'bike');
    const breit = B.it.legs.filter((l) => ['swim', 'bike', 'run'].includes(l.typ)).length > 1 ? 'in allen Disziplinen' : '';
    if (!m) return 'Dieses Ziel liegt außerhalb dessen, was sich mit deinen Werten rechnen lässt.';
    if (m.stufe === 'drin') return 'Deine Werte reichen dafür heute schon – wenn du sie am Renntag abrufst: gleichmäßiges Tempo, Verpflegung, ein normaler Tag.';
    if (m.stufe === 'knapp') return 'An einem sehr guten Tag ist das heute schon möglich: Am oberen Ende deines Bereichs stehen ' + zeitTxt(B.stand.gut) + '. In der Mitte fehlen noch ' + pct + ' % ' + (breit || 'an der Schwelle') + ' – verlass dich nicht auf den perfekten Tag.';
    const erw = m.je.map((j) => DIS_NAME[j.typ] + ' ' + nf(j.lo * 100, 1) + '–' + nf(j.hi * 100, 1) + ' %').join(', ');
    const kopf = 'Dafür müssen deine Schwellen ' + (breit ? breit + ' ' : '') + 'um ' + pct + ' % steigen. In ' + zeit + ' lassen Studien für ' + NIV_WORT[B.niveau] + ' erwarten: ' + erw + '.';
    if (m.stufe === 'realistisch') return kopf + ' Das passt – wenn du regelmäßig trainierst.';
    if (m.stufe === 'ehrgeizig') return kopf + ' Das Ziel liegt am oberen Ende – möglich, wenn alles zusammenkommt.';
    if (m.stufe === 'sehr') return kopf + ' Das Ziel liegt darüber. Plane mehr Zeit ein oder setz ein Zwischenziel' + (mitRad ? ' – und sieh dir die Aerodynamik an (unten bei den Hebeln).' : '.');
    return kopf + ' Das Ziel liegt deutlich darüber: Allein über Training ist es in dieser Zeit nicht zu erreichen.' + (mitRad ? ' Was bleibt, sind mehr Zeit, ein Zwischenziel und die Aerodynamik.' : ' Was bleibt, sind mehr Zeit oder ein Zwischenziel.');
  }
  function zielSpur(B) { // heute (Spanne und Mitte) gegen das Ziel – rechts ist schneller
    const S0 = B.stand, lo = Math.min(S0.schnell, B.ziel_s), hi = Math.max(S0.langsam, B.ziel_s), pad = Math.max(1, (hi - lo) * 0.12), a = hi + pad, b = lo - pad, x = (s) => ((a - s) / (a - b)) * 100;
    const spur = el('div', { class: 'tf-zz-spur', role: 'img', 'aria-label': 'Stand heute ' + zeitTxt(S0.s) + ', Ziel ' + zeitTxt(B.ziel_s) },
      el('i', { class: 'band', style: 'left:' + x(S0.langsam).toFixed(1) + '%;width:' + (x(S0.schnell) - x(S0.langsam)).toFixed(1) + '%' }), el('i', { class: 'heute', style: 'left:' + x(S0.s).toFixed(1) + '%' }), el('i', { class: 'ziel', style: 'left:' + x(B.ziel_s).toFixed(1) + '%' }));
    const eintrag = (cls, text) => el('span', { class: cls }, el('i', { 'aria-hidden': 'true' }), text), H = eintrag('heute', 'heute ' + zeitTxt(S0.s)), Zl = eintrag('ziel', 'Ziel ' + zeitTxt(B.ziel_s));
    return el('div', { class: 'tf-zz-sp' }, spur, el('div', { class: 'tf-zz-sp-l' }, ...(x(B.ziel_s) < x(S0.s) ? [Zl, H] : [H, Zl]))); // in der Reihenfolge der Marken – rechts ist schneller
  }
  const PLAN_TYP_NAME = { vo2: 'Intervalle', schwelle: 'Schwelle', cruise: 'Cruise-Intervalle', steiger: 'Steigerungen', renntempo: 'Renntempo', lang: 'lange Einheiten', lang_renn: 'lange Läufe mit Rennblöcken', sweetspot: 'Sweet Spot', koppel: 'Koppeleinheiten', css: 'CSS-Schwimmen', technik: 'Technik im Wasser', zugkraft: 'Zugkraft' };
  function zielImPlan(typen) { // was in den nächsten vier Wochen im Plan darauf einzahlt → { hat, n: { typ: Zahl }, ziel }
    const P = window.tfPlan; if (!P || !P.tagStatus || !P.hat || !P.hat()) return { hat: false };
    const n = {}, h = localDate();
    for (let d = 0; d < 28; d++) { const t = sicher(() => P.tagStatus(plusTage(h, d))); if (!t || !t.imPlan) continue; t.einheiten.forEach((e) => { const k = e.typ === 'lang_progressiv' ? 'lang' : e.typ; if (typen.includes(k) && !e.rennen) n[k] = (n[k] || 0) + 1; }); }
    const p = (A().state.rechner || {}).plan;
    return { hat: true, n, ziel: p && p.rsport && p.rdist ? p.rsport + '_' + p.rdist : null };
  }
  let ZZ = { offen: null, form: null };
  function zielKarte(key, z, erstes) {
    const B = zielBewertung(key, z), it = zielItem(key), offen = ZZ.offen === key || (ZZ.offen == null && erstes);
    const c = el('article', { class: 'tf-card tf-zz', 'data-key': key });
    const st = B && B.machbar ? B.machbar : null, w = zielWochen(z.bis);
    const kopf = el('button', { type: 'button', class: 'tf-zz-k', 'aria-expanded': String(offen) },
      el('span', { class: 'tf-zz-n' }, el('b', { text: it.name }), el('small', { text: z.bis ? 'bis ' + datumKurz(z.bis) + z.bis.slice(0, 4) + (w ? ' · noch ' + w + (w === 1 ? ' Woche' : ' Wochen') : '') : 'ohne Datum' })),
      el('span', { class: 'tf-zz-z' }, el('b', { class: 'num', text: zeitTxt(z.s) }), B && B.fehlt ? el('small', { text: 'Werte fehlen' }) : st ? el('small', null, dot(STUFE_FARBE[st.stufe]), st.name) : el('small', { text: 'nicht berechenbar' })), svgIco('i-chev'));
    kopf.addEventListener('click', () => { ZZ.offen = offen ? '' : key; renderZiele(); });
    c.appendChild(kopf);
    if (!offen) return c;
    const body = el('div', { class: 'tf-zz-b' });
    if (!B) body.appendChild(el('p', { class: 'tf-empty', text: 'Dieses Ziel lässt sich gerade nicht berechnen.' }));
    else if (B.fehlt) {
      const b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein' }, 'Zum Athletenprofil'); b.addEventListener('click', () => T.geh('profil/athlet'));
      body.append(el('p', { class: 'tf-ei-text', text: 'Für die Rechnung fehlt im Profil: ' + B.fehlt.join(', ') + '. Trag den Wert ein – dann steht hier, wo du stehst und was fehlt.' }), b);
    } else {
      const a = athlet(), kg = +a.gewicht_ref_kg > 30 ? +a.gewicht_ref_kg : null, lue = B.luecke_s;
      body.appendChild(zielSpur(B));
      body.appendChild(el('p', { class: 'tf-zz-satz' }, dot(STUFE_FARBE[st ? st.stufe : 'ausser']), el('span', null, el('b', { text: (st ? st.name : 'Außer Reichweite') + '. ' }), zielSatz(B))));
      const kvb = el('div', { class: 'tf-kv tf-ei-kv' });
      T.ui.kv(kvb, [['Stand heute', zeitTxt(B.stand.s), '', { c: 'gray', label: zeitTxt(B.stand.schnell) + ' bis ' + zeitTxt(B.stand.langsam) }], [lue > 0 ? 'Es fehlen' : 'Vorsprung', zeitTxt(Math.abs(lue)), lue >= 3600 || -lue >= 3600 ? 'h' : 'min', { c: lue > 0 ? 'gray' : 'green', label: nf(Math.abs(B.luecke_pct), 1) + ' % der Zielzeit' }]]);
      body.appendChild(kvb);
      // Was dafür fehlt: die Schwellen heute und was sie sein müssten
      if (B.werte && B.x > 1.002) {
        const W = B.werte, L = [];
        if (W.css) L.push(['Schwimmen', 'CSS ' + mmss(Math.round(W.css.jetzt)) + ' → ' + mmss(Math.round(W.css.ziel)) + ' /100 m']);
        if (W.ftp) L.push(['Rad', 'FTP ' + Math.round(W.ftp.jetzt) + ' → ' + Math.round(W.ftp.ziel) + ' W' + (kg ? ' (' + nf(W.ftp.jetzt / kg, 2) + ' → ' + nf(W.ftp.ziel / kg, 2) + ' W/kg bei ' + nf(kg, 0) + ' kg)' : '')]);
        if (W.lauf) L.push(['Laufen', (W.lauf.ref === 'vt1' ? 'Tempo an der ersten Schwelle ' : 'Schwellentempo ') + mmss(Math.round(W.lauf.jetzt)) + ' → ' + mmss(Math.round(W.lauf.ziel)) + ' /km']);
        body.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'Was dafür fehlt' }), el('small', { text: L.length > 1 ? 'wenn alles gleich stark wächst' : '' })), el('dl', { class: 'tf-zz-dl' }, ...L.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])));
      }
      if (B.zielTeile && B.zielTeile.filter((l) => l.typ !== 't1' && l.typ !== 't2').length > 1) { // Triathlon: so teilt sich die Zielzeit auf
        body.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'So teilt sich das Ziel auf' }), el('small', { text: 'flache Strecke, kein Wind' })),
          el('dl', { class: 'tf-zz-dl' }, ...B.zielTeile.flatMap((l) => [el('dt', { text: l.typ === 't1' ? 'Wechsel 1' : l.typ === 't2' ? 'Wechsel 2' : DIS_NAME[l.typ] }),
            el('dd', { text: zeitTxt(l.s) + (l.typ === 'swim' ? ' · ' + mmss(Math.round(l.tempo)) + ' /100 m' : l.typ === 'bike' ? ' · ' + l.w + ' W · ' + nf(l.kmh, 1) + ' km/h' : l.typ === 'run' ? ' · ' + mmss(Math.round(l.tempo)) + ' /km' : '') })])));
      }
      // Die Hebel: was 1 % mehr bringt
      if (B.hebel && B.hebel.length) {
        const H = B.hebel.filter((h) => h.s > 0.5), text = (h) => (h.typ === 'run' ? '1 % schnelleres Lauftempo' : h.typ === 'bike' ? '1 % mehr FTP (+' + Math.max(1, Math.round(a.ftp_ref_w * 0.01)) + ' W)' : h.typ === 'swim' ? '1 % schnelleres Schwimmtempo' : 'CdA ' + nf(h.von, 2) + ' → ' + nf(h.nach, 2) + ' m²');
        const max = Math.max(...H.map((h) => h.s));
        if (H.length) body.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: H.length > 1 ? 'Die Hebel' : 'Der Hebel' }), el('small', { text: 'so viel Zeit bringt es' })),
          el('div', { class: 'tf-zz-h' }, ...H.map((h) => el('div', { class: 'tf-zz-hz' + (h.s === max && H.length > 1 ? ' top' : '') }, el('span', { text: text(h) }), el('span', { class: 'tf-zz-hb', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(4, Math.round((100 * h.s) / max)) + '%' })), el('b', { class: 'num', text: '−' + zeitTxt(h.s) })))));
        const cda = H.find((h) => h.typ === 'cda'), bike = H.find((h) => h.typ === 'bike');
        if (cda && bike && cda.s > bike.s * 1.5) body.appendChild(el('p', { class: 'tf-ei-text', text: 'Auf dieser Distanz bringt ein Hundertstel weniger Luftwiderstand ' + nf(cda.s / bike.s, 1) + '-mal so viel wie 1 % mehr FTP. Die Aero-Position zu halten ist die billigste Zeit im Rennen – den CdA misst du unter Werkzeuge.' }));
      }
      // So trainierst du darauf
      const R = M().zielzeit.rat(key), IP = zielImPlan(R.einheiten), tt = el('div', { class: 'tf-zz-tr' });
      tt.appendChild(el('p', { class: 'tf-ei-text', text: R.worauf }));
      if (!IP.hat) { const b = el('button', { type: 'button', class: 'tf-btn tf-btn-klein' }, svgIco('i-cal'), ' Plan erstellen'); b.addEventListener('click', () => T.geh('training/plan')); tt.append(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-gray)' }), el('b', { text: 'Im Plan: ' }), el('span', { text: 'Du hast noch keinen Trainingsplan. Mit Plan stehen diese Einheiten jede Woche fest – mit Zielbereich aus deinem Profil.' })), b); }
      else {
        const L = R.einheiten.filter((t) => IP.n[t]).map((t) => IP.n[t] + ' × ' + (PLAN_TYP_NAME[t] || t)), passt = IP.ziel === key;
        tt.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-' + (L.length ? 'green' : 'yellow') + ')' }), el('b', { text: 'Im Plan, nächste 4 Wochen: ' }),
          el('span', { text: (L.length ? L.join(', ') + '.' : 'keine Einheit, die gezielt darauf einzahlt.') + (passt ? ' Dein Plan arbeitet auf genau dieses Ziel hin.' : IP.ziel && zielItem(IP.ziel) ? ' Dein Plan zielt auf ' + zielItem(IP.ziel).name + ' – dieses Ziel profitiert nebenbei, bekommt aber keine eigenen Einheiten.' : ' Dein Plan hat kein Rennen als Ziel – trag eines ein, dann richtet er sich danach.') })));
      }
      if (B.it.legs.some((l) => l.typ === 'run') && window.tfEinheit && tfEinheit.technikStand) {
        const T0 = sicher(() => tfEinheit.technikStand(localDate()));
        if (T0 && !T0.aus && T0.F && T0.F.id !== 'grundlagen') { const lt = el('button', { type: 'button', class: 'tf-gym-link' }, 'Lauftechnik ansehen'); lt.addEventListener('click', () => T.geh('training/laufen')); tt.appendChild(el('p', { class: 'tf-ei-zeile' }, el('i', { style: 'background:var(--tf-mint)' }), el('b', { text: 'Technik: ' }), el('span', null, T0.F.name + ' – ' + T0.F.befund + ' ', lt))); }
      }
      if (R.q) tt.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: R.q })));
      body.append(el('div', { class: 'tf-ei-drei-k' }, el('span', { text: 'So trainierst du darauf' })), tt);
    }
    const akt = el('div', { class: 'tf-form-actions' });
    const an = el('button', { type: 'button', class: 'tf-btn tf-btn-klein', 'data-zz': 'aendern' }, svgIco('i-edit'), ' Ändern'); an.addEventListener('click', () => { ZZ.form = { key, alt: key, zeit: zeitTxt(z.s), bis: z.bis || '' }; renderZiele(); });
    const weg = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-plain tf-btn-danger', 'data-zz': 'weg' }, 'Entfernen');
    weg.addEventListener('click', () => { const Z = zieleLesen(), alt = Z[key]; delete Z[key]; zieleSpeichern(Z); ZZ.offen = null; renderZiele(); A().toast('Ziel entfernt', 5000, { text: 'Rückgängig', fn: () => { const Y = zieleLesen(); Y[key] = alt; zieleSpeichern(Y); renderZiele(); } }); });
    akt.append(an);
    if (T.rrWahl && B && !B.fehlt) { const rr = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-plain' }, svgIco('i-clock'), ' Im Rennrechner'); rr.addEventListener('click', () => T.rrWahl(it.sport, it.id, z.s)); akt.appendChild(rr); }
    akt.appendChild(weg); body.appendChild(akt);
    c.appendChild(body);
    return c;
  }
  function zielForm() {
    const F = ZZ.form, Z = zieleLesen(), c = karte({ id: 'karte-ziel-neu', farbe: 'mint', icon: 'i-target', titel: F.alt ? 'Ziel ändern' : 'Neues Ziel', sub: 'Distanz, Zielzeit und bis wann' });
    const sport = (F.key || 'lauf_10k').split('_')[0], grp = el('div', { class: 'tf-seg tf-zz-grp', role: 'group', 'aria-label': 'Sportart' }), dist = el('div', { class: 'tf-chipset tf-zz-dist', role: 'group', 'aria-label': 'Distanz' });
    ZIEL_GRUPPEN.forEach(([id, name]) => { const b = el('button', { type: 'button', 'aria-pressed': String(id === sport) }, name); b.addEventListener('click', () => { F.key = id + '_' + Object.keys(TF_DISTANZEN[id].items)[0]; renderZiele(); }); grp.appendChild(b); });
    Object.entries(TF_DISTANZEN[sport].items).forEach(([id, it]) => { const k = sport + '_' + id, hat = !!Z[k] && k !== F.alt, b = el('button', { type: 'button', 'aria-pressed': String(k === F.key), 'data-key': k, 'aria-label': hat ? it.name + ' – Ziel eingetragen' : null }, it.name, hat ? ' ' : null, hat ? svgIco('i-check') : null); b.addEventListener('click', () => { F.key = k; renderZiele(); }); dist.appendChild(b); });
    const it = zielItem(F.key), zeit = el('input', { class: 'tf-input', id: 'zz-zeit', inputmode: 'numeric', autocomplete: 'off', placeholder: grobS(it) >= 7200 ? 'z. B. ' + hms(Math.round(grobS(it) / 300) * 300).replace(/:00$/, '') : 'z. B. ' + mmss(Math.round(grobS(it) / 30) * 30), value: F.zeit || '' });
    const bis = el('input', { class: 'tf-input', id: 'zz-bis', type: 'date', min: localDate(), value: F.bis || '' }), lies = el('p', { class: 'tf-zz-lies', id: 'zz-lies', 'aria-live': 'polite' }), msg = el('p', { class: 'tf-form-msg', role: 'status' });
    const lesen = () => {
      F.zeit = zeit.value; F.bis = bis.value; const s = zielZeit(zeit.value, it);
      if (!zeit.value.trim()) { lies.textContent = grobS(it) >= 7200 ? 'Als Stunden und Minuten, zum Beispiel 3:06 oder 3:06:30.' : 'Als Minuten und Sekunden, zum Beispiel 36:00 – oder 1:23:00.'; return null; }
      if (s == null) { lies.textContent = 'Das passt nicht zu ' + it.name + ' – bitte als ' + (grobS(it) >= 7200 ? 'h:mm oder h:mm:ss' : 'mm:ss oder h:mm:ss') + '.'; return null; }
      const B = sicher(() => M().zielzeit.bewerten({ item: it, a: athlet(), ziel_s: s, wochen: bis.value ? zielWochen(bis.value) : 16, niveau: zielNiveau() }));
      lies.textContent = 'Gelesen als ' + (s >= 3600 ? hms(s) + ' h' : mmss(s) + ' min') + (B && B.stand ? ' · Stand heute ' + zeitTxt(B.stand.s) + (B.machbar ? ' · ' + B.machbar.name : '') : '');
      return s;
    };
    zeit.addEventListener('input', lesen); bis.addEventListener('change', lesen);
    const ok = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'zz-ok' }, F.alt ? 'Speichern' : 'Ziel eintragen'), ab = el('button', { type: 'button', class: 'tf-btn tf-btn-plain' }, 'Abbrechen');
    ok.addEventListener('click', () => {
      const s = lesen(); if (s == null) { setMsg(msg, zeit.value.trim() ? 'Bitte die Zielzeit prüfen.' : 'Bitte eine Zielzeit eintragen.', true); zeit.focus(); return; }
      if (bis.value && bis.value < localDate()) { setMsg(msg, 'Das Datum liegt in der Vergangenheit.', true); return; }
      const Y = zieleLesen(); if (F.alt && F.alt !== F.key) delete Y[F.alt];
      Y[F.key] = { s, bis: bis.value || null }; if (!Y[F.key].bis) delete Y[F.key].bis;
      zieleSpeichern(Y); ZZ.offen = F.key; ZZ.form = null; renderZiele(); A().toast('Ziel gespeichert: ' + it.name + ' in ' + zeitTxt(s));
    });
    ab.addEventListener('click', () => { ZZ.form = null; renderZiele(); });
    c.append(grp, dist, el('div', { class: 'tf-zz-f' }, el('label', { class: 'tf-lf' }, el('span', { text: 'Zielzeit' }), zeit), el('label', { class: 'tf-lf' }, el('span', { text: 'Bis wann (optional)' }), bis)), lies, el('div', { class: 'tf-form-actions' }, ok, ab), msg);
    requestAnimationFrame(lesen);
    return c;
  }
  const ZIEL_ORD = (k) => { const [s] = k.split('_'), i = ZIEL_GRUPPEN.findIndex((g) => g[0] === s), it = zielItem(k); return i * 1e6 + (it ? grobS(it) : 0); };
  function zielVorschlaege(Z) { // was schon woanders steht: Zielzeiten deiner Rennen, das Langdistanz-Ziel aus dem Profil
    const out = [], a = athlet(), std = new Set(a.standard || []);
    (A().raw('wettkaempfe') || []).filter((w) => w && +w.ziel_s > 0 && w.datum >= localDate()).forEach((w) => { const k = w.sport + '_' + w.distanz; if (zielItem(k) && !Z[k] && !out.some((x) => x.key === k)) out.push({ key: k, s: +w.ziel_s, bis: w.datum, von: String(w.name || 'deinem Rennen').slice(0, 40) }); });
    if (!Z.tri_ld && !out.some((x) => x.key === 'tri_ld') && +a.ziel_gesamt_min > 0 && !std.has('ziel_gesamt_min')) out.push({ key: 'tri_ld', s: Math.round(+a.ziel_gesamt_min * 60), bis: null, von: 'deinem Profil' });
    return out.slice(0, 3);
  }
  function renderZiele() {
    const box = $('#ziele-box'); if (!box) return;
    const Z = zieleLesen(), keys = Object.keys(Z).sort((x, y) => ZIEL_ORD(x) - ZIEL_ORD(y)), frag = [];
    if (ZZ.form) frag.push(zielForm());
    else {
      const neu = el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'zz-neu' }, svgIco('i-plus'), keys.length ? ' Weiteres Ziel' : ' Erstes Ziel eintragen');
      neu.addEventListener('click', () => { const frei = ['lauf_10k', 'lauf_5k', 'lauf_hm', 'lauf_m', 'tri_od', 'tri_md', 'tri_ld', 'tri_sprint'].find((k) => !Z[k]) || 'lauf_10k'; ZZ.form = { key: frei, alt: null, zeit: '', bis: '' }; renderZiele(); requestAnimationFrame(() => { const k = $('#karte-ziel-neu'); if (k) k.scrollIntoView({ block: 'start' }); }); });
      if (!keys.length) frag.push(el('article', { class: 'tf-card tf-zz-leer' }, el('h2', { text: 'Was willst du schaffen?' }), el('p', { text: 'Trag deine Zielzeiten ein – 5 km, 10 km, Halbmarathon, Marathon, Sprint bis Langdistanz. Dreiklang zeigt, wo du heute stehst, was fehlt und welche Einheiten dich hinbringen.' }), neu));
      const V = zielVorschlaege(Z);
      if (V.length) frag.push(el('div', { class: 'tf-zz-vor' }, ...V.map((v) => { const it = zielItem(v.key), b = el('button', { type: 'button', class: 'tf-zeile', 'data-vor': v.key }, el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-mint)' }, svgIco('i-plus')), el('span', { class: 'tf-zeile-t' }, el('small', { text: 'Aus ' + v.von }), el('b', { text: it.name + ' in ' + zeitTxt(v.s) + ' übernehmen' })), svgIco('i-chev')); b.lastChild.classList.add('tf-chev'); b.addEventListener('click', () => { const Y = zieleLesen(); Y[v.key] = v.bis ? { s: v.s, bis: v.bis } : { s: v.s }; zieleSpeichern(Y); ZZ.offen = v.key; renderZiele(); }); return b; })));
      keys.forEach((k, i) => frag.push(sicher(() => zielKarte(k, Z[k], i === 0)) || el('article', { class: 'tf-card' }, el('p', { class: 'tf-empty', text: 'Dieses Ziel lässt sich gerade nicht anzeigen.' }))));
      if (keys.length) frag.push(el('div', { class: 'tf-form-actions tf-zz-mehr' }, neu));
    }
    if (keys.length || ZZ.form) frag.push(el('p', { class: 'tf-note', text: 'Gerechnet aus deinen Schwellen im Athletenprofil, auf flacher Strecke ohne Wind, in der Mitte des üblichen Intensitätsbereichs der Distanz. Strecke, Wetter, Verpflegung und Tagesform kommen dazu – für ein bestimmtes Rennen rechnet der Rennrechner mit dem Höhenprofil. Eine Rechnung, kein Versprechen.' }));
    box.replaceChildren(el('div', { class: 'tf-zz-seite' }, ...frag));
  }
  function zieleKurz() { // für die Übersicht „Rennen“
    const Z = zieleLesen(), keys = Object.keys(Z); if (!keys.length) return null;
    const k = keys.sort((x, y) => String(Z[x].bis || '9').localeCompare(String(Z[y].bis || '9')))[0], it = zielItem(k);
    return { n: keys.length, text: (keys.length === 1 ? '1 Ziel' : keys.length + ' Ziele') + ' · ' + it.name + ' in ' + zeitTxt(Z[k].s) };
  }
  // Zieltempo fürs Laufen der Distanz, auf die der Plan hinarbeitet (für den Zielbereich der Renntempo-Einheiten) → s/km oder null
  function zielTempoLauf(key) {
    const Z = zieleLesen(), z = Z[key], it = zielItem(key); if (!z || !it) return null;
    const L = sicher(() => M().zielzeit.lauftempi({ [key]: z }, window.TF_DISTANZEN, athlet())) || [];
    return L.length ? L[0].pace : null;
  }

  T.seite('material', renderMaterial);
  T.seite('schweiss', renderSchweiss);
  T.seite('renntag', renderRenntag);
  T.seite('ziele', renderZiele); // Version 62
  window.tfLeistung = { kurz, heuteHinweise, stand, zieleKurz, zieleLesen, zielTempoLauf, zielItem };
})();
