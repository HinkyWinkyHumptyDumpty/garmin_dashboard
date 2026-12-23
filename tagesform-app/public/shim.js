/* Dreiklang · App-Hülle
   Stellt die Schnittstelle `dash` bereit (Datensätze, Berechnungen, Ansichts-Parameter),
   kümmert sich um Anmeldung, Laden, Zwischenspeicher und Garmin-Aktualisierung. */
(function () {
  'use strict';
  const LS = { params: 'tf:params', cache: 'tf:cache:v2', theme: 'tf:theme', auth: 'tf:konto', pushUid: 'tf:push-konto', rolle: 'tf:rolle' }; // rolle: Version 59, zuletzt gewählt auf diesem Gerät
  // Version 16: Beispielmodus für die geführte Tour – nur in diesem Tab, ausgedachte Daten (beispiel.js), nichts wird gespeichert
  const BSP = (() => { try { const x = JSON.parse(sessionStorage.getItem('tf:beispiel')); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } })();
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  /* Version 70.1: append(null) schreibt im Browser das Wort „null“ auf die Seite – so stand es auf der Renntag-Seite bei Rennen ohne
     Verpflegungsplan, im Ausschnitt einer Einheit und beim Kalender-Abo auf Apple-Geräten. Ab hier fällt „kein Element“ überall weg, wie bei el(). */
  [[window.Element, ['append', 'prepend', 'replaceChildren', 'before', 'after', 'replaceWith']], [window.DocumentFragment, ['append', 'prepend', 'replaceChildren']]].forEach(([K, M]) => M.forEach((m) => {
    const alt = K && K.prototype[m]; if (typeof alt === 'function') K.prototype[m] = function (...n) { return alt.apply(this, n.filter((x) => x != null && x !== false)); };
  }));
  const $ = (id) => document.getElementById(id);
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Darstellung früh setzen (kein Aufblitzen) ---------- */
  function applyThemePref() {
    // Version 69: ein Stil legt hell oder dunkel fest (Glass und Night dunkel; Calm, Editorial, Kinetic hell) – dann zählt die Wahl hier nicht
    const st = safe(() => JSON.parse(localStorage.getItem('tf:stil') || 'null'), null), fest = st && { glass: 'dark', night: 'dark', calm: 'light', editorial: 'light', kinetic: 'light' }[st.s];
    if (fest) { if (document.documentElement.dataset.theme !== fest) document.documentElement.dataset.theme = fest; return; }
    // Version 67: ohne Wahl folgt Dreiklang dem Gerät („auto“) – „light“ und „dark“ bleiben eine feste Wahl
    const t = safe(() => localStorage.getItem(LS.theme), null);
    const dark = t === 'light' ? false : t === 'dark' ? true : !(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
    const neu = dark ? 'dark' : 'light';
    if (document.documentElement.dataset.theme !== neu) document.documentElement.dataset.theme = neu;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#000000' : '#f2f2f7'));
  }
  applyThemePref();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyThemePref); // nur bei „auto“ (dem Standard) ändert sich etwas

  /* ---------- Datensätze & Berechnungen ---------- */
  const calcs = {}, datasets = {}, listeners = [];
  const state = { status: 'loading', stand: null, fehler: null, rechner: {}, avatar: null, laeuft: false, offline: false, etag: null, ohne: false, frisch: false }; // frisch: Daten in dieser Sitzung vom Server bestätigt
  /* Version 59: Coach-Ansicht. Ein Coach sieht die Daten eines Athleten, der ihn eingeladen hat – nur ansehen. Wie im
     Beispielmodus rechnet die ganze App dann mit diesen Daten: nichts wird gespeichert (nicht beim Athleten, nicht beim Coach)
     und nichts davon landet im Gerätespeicher. Das Gerät merkt sich nur, welcher Athlet zuletzt offen war (seine Kennung). */
  const COACH = { an: false, athlet: null, name: '', rechte: null, seit: null, liste: null, at: 0, fehler: null, hinweis: false, ich: null }; // ich: der eigene Name des Coaches
  // Version 60: Ansicht Athlet/Coach – die Klasse für das Stylesheet und „hidden“ an den Knöpfen der Navigation. So stimmt die
  // Leiste auch, wenn das Gerät noch ein älteres Stylesheet hat (dort blendet „.tf [hidden]“ aus).
  function rolleKlasse(an) {
    document.documentElement.classList.toggle('tf-coach-an', !!an);
    document.querySelectorAll('#gruppen [data-rolle], #bottom-nav [data-rolle]').forEach((b) => { b.hidden = b.dataset.rolle !== (an ? 'coach' : 'athlet'); });
  }
  { // war dieses Gerät zuletzt in der Coach-Ansicht? Dann gleich mit der richtigen Leiste starten – der Server bestätigt beim Start
    const u = safe(() => localStorage.getItem(LS.auth), null);
    if (u && !BSP && safe(() => localStorage.getItem('tf:rolle:' + u), null) === 'coach') { COACH.an = true; rolleKlasse(true); }
  }
  let cache = {};
  let params = safe(() => JSON.parse(localStorage.getItem(LS.params)) || {}, {});
  delete params.tag;

  // Version 16: eigene Einheiten kommen live aus dem Plan – so zählen sie sofort, auch bevor der Server antwortet
  const eigeneAusPlan = () => { const p = state.rechner && state.rechner.plan; return p && Array.isArray(p.extra) ? p.extra : []; };
  /* Version 61: ebenso live aus dem Speicher der App – Korrekturen je Einheit (Laufband, Zeit im Gym, Anstrengung) und die
     Workouts aus dem Gym. Die Einheiten der Uhr kommen korrigiert bei jeder Berechnung an (tfKorrigiert in calcs.js). */
  const korrekturenAus = () => { const k = state.rechner && state.rechner.korrektur; return k && typeof k === 'object' && !Array.isArray(k) ? Object.entries(k).filter(([, x]) => x && typeof x === 'object').map(([id, x]) => Object.assign({}, x, { id })) : []; };
  const gymBuchAus = () => { const g = state.rechner && state.rechner.gym; if (COACH.an && !(COACH.rechte && COACH.rechte.training)) return []; /* Coach ohne „Training“: wie auf dem Server */ return g && Array.isArray(g.buch) ? g.buch.filter((e) => e && typeof e === 'object').map((e) => ({ d: e.d, t: e.t, at: e.at, dau: e.dau, min: e.min, r: e.r, c: e.c })) : []; };
  const zyklusAus = () => { const z = state.rechner && state.rechner.zyklus; return z && typeof z === 'object' && z.an === true ? [z] : []; }; // Version 63: Zyklus-Tracking – live, damit Tune sofort mitrechnet
  const liveStand = () => JSON.stringify([eigeneAusPlan(), korrekturenAus(), gymBuchAus(), zyklusAus()]);
  function compute(id) {
    if (cache[id]) return cache[id];
    if (id === 'eigene') return (cache[id] = { status: 'ok', data: eigeneAusPlan() });
    if (id === 'korrekturen') return (cache[id] = { status: 'ok', data: korrekturenAus() });
    if (id === 'gym_buch') return (cache[id] = { status: 'ok', data: gymBuchAus() });
    if (id === 'zyklus') return (cache[id] = { status: 'ok', data: zyklusAus() });
    if (id === 'garmin_einheiten' && Array.isArray(datasets.garmin_einheiten)) return (cache[id] = { status: 'ok', data: typeof window.tfKorrigiert === 'function' ? window.tfKorrigiert(datasets.garmin_einheiten, korrekturenAus()) : datasets.garmin_einheiten });
    if (Object.prototype.hasOwnProperty.call(datasets, id)) return (cache[id] = { status: 'ok', data: datasets[id] });
    if (state.status !== 'ok') return { status: state.status };
    const c = calcs[id];
    if (!c) return { status: 'missing' };
    try {
      const ins = c.inputs.map(compute), bad = ins.find((r) => r.status !== 'ok');
      if (bad) return (cache[id] = { status: bad.status === 'loading' ? 'loading' : 'error' });
      return (cache[id] = { status: 'ok', data: c.fn(...ins.map((r) => r.data)) });
    } catch (e) {
      console.error('Berechnung „' + id + '“ fehlgeschlagen', e);
      return (cache[id] = { status: 'error', error: String(e) });
    }
  }
  let pending = false, imHintergrund = true;
  function emit(hintergrund) { // hintergrund (Version 70): neue Daten vom Server, nicht deine Eingabe – die Oberfläche wartet dann, bis du mit Tippen oder Scrollen fertig bist
    document.documentElement.classList.toggle('tf-laedt', state.status === 'loading'); // Version 48: Ladezustand als Klasse – das Stylesheet zeigt solange Platzhalter
    if (hintergrund !== true) imHintergrund = false;
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { const hg = imHintergrund; pending = false; imHintergrund = true; listeners.forEach((cb) => { try { cb(hg); } catch (e) { console.error(e); } }); });
  }
  function setDatasets(obj) { Object.assign(datasets, obj); if (!datasets.wettkaempfe) datasets.wettkaempfe = []; if (!datasets.tagebuch) datasets.tagebuch = []; cache = {}; }

  /* ---------- Version 13: Warteschlange für Änderungen ohne Netz ----------
     Check-ins, „Heute notiert“, Gym-Sätze, Plan und alle anderen Einstellungen (/api/rechner) bleiben im Funkloch nicht
     liegen: Sie kommen in eine kleine Warteschlange auf dem Gerät (IndexedDB) und werden gesendet, sobald wieder Netz da
     ist – beim Wieder-online-Gehen, beim Öffnen der App und, wo der Browser es kann, im Hintergrund (Background Sync).
     Je Eintrag zählt nur der neueste Stand (z. B. ein Check-in je Tag). Beim Abmelden wird die Warteschlange gelöscht. */
  const WS = { db: null, n: 0, laeuft: false, toastAt: 0 };
  const WS_URL = /^\/api\/(rechner|checkin)(\?|$)/;
  function wsOffen() {
    if (WS.db) return Promise.resolve(WS.db);
    return new Promise((ok, nein) => {
      if (!('indexedDB' in window)) { nein(new Error('IndexedDB fehlt')); return; }
      const r = indexedDB.open('tagesform', 1);
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('warteschlange')) db.createObjectStore('warteschlange', { keyPath: 'id', autoIncrement: true }); };
      r.onsuccess = () => { WS.db = r.result; ok(WS.db); };
      r.onerror = () => nein(r.error);
    });
  }
  const wsAlle = (uid) => wsOffen().then((db) => new Promise((ok, nein) => { const r = db.transaction('warteschlange').objectStore('warteschlange').getAll(); r.onsuccess = () => ok((r.result || []).filter((x) => !uid || x.uid === uid).sort((a, b) => a.id - b.id)); r.onerror = () => nein(r.error); }));
  const wsAendern = (fn) => wsOffen().then((db) => new Promise((ok, nein) => { const tx = db.transaction('warteschlange', 'readwrite'); fn(tx.objectStore('warteschlange')); tx.oncomplete = () => ok(); tx.onerror = () => nein(tx.error); tx.onabort = () => nein(tx.error); }));
  const wsSchluessel = (url, body) => (url.indexOf('/api/checkin') === 0 ? 'checkin:' + ((body && body.art) || 'checkin') + ':' + ((body && body.date) || '') : 'rechner:' + Object.keys(body || {}).sort().join(','));
  async function wsZaehlen() { if (!konto.uid) { WS.n = 0; return 0; } try { WS.n = (await wsAlle(konto.uid)).length; } catch (e) { WS.n = 0; } syncUi(); return WS.n; }
  async function einreihen(method, url, body) {
    const uid = konto.uid, schluessel = wsSchluessel(url, body), alt = (await wsAlle(uid)).filter((x) => x.schluessel === schluessel).map((x) => x.id);
    await wsAendern((st) => { alt.forEach((id) => st.delete(id)); st.add({ uid, method, url, body: JSON.parse(JSON.stringify(body)), schluessel, at: Date.now() }); });
    await wsZaehlen();
    try { // Hintergrund-Sync, wo der Browser ihn kann (nicht auf dem iPhone – dort beim nächsten Öffnen)
      const reg = 'serviceWorker' in navigator ? await Promise.race([navigator.serviceWorker.ready, pause(1500).then(() => null)]) : null;
      if (reg && reg.sync) await reg.sync.register('tf-nachsenden');
    } catch (e) { /* egal */ }
    if (Date.now() - WS.toastAt > 30000) { WS.toastAt = Date.now(); toast('Offline gespeichert – wird gesendet, sobald du wieder Netz hast', 4500); }
  }
  const wsZeile = (url, body) => { if (url.indexOf('/api/checkin') !== 0) return undefined; const r = Object.assign({}, body); delete r.art; return r; };
  async function nachsenden() {
    if (WS.laeuft || !konto.uid) return 0;
    let L; try { L = await wsAlle(konto.uid); } catch (e) { return 0; }
    WS.n = L.length; if (!L.length) { syncUi(); return 0; }
    WS.laeuft = true; let gesendet = 0;
    try {
      for (const x of L) {
        let r;
        try { r = await fetch(x.url, { method: x.method, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x.body) }); }
        catch (e) { setOffline(true); break; }
        setOffline(false);
        if (r.status === 401 || r.status === 429 || r.status >= 500) break; // anmelden bzw. später noch einmal
        await wsAendern((st) => st.delete(x.id)); gesendet++;
        if (!r.ok) { const j = await r.json().catch(() => ({})); toast('Ein Eintrag von unterwegs ließ sich nicht speichern: ' + (j.fehler || 'Fehler ' + r.status), 8000); }
      }
    } finally { WS.laeuft = false; await wsZaehlen(); }
    if (gesendet) toast(gesendet === 1 ? '1 Änderung von unterwegs gesendet' : gesendet + ' Änderungen von unterwegs gesendet');
    return gesendet;
  }
  function wsUeberlagern(L) { // was noch wartet, bleibt auf dem Gerät sichtbar – auch wenn der Server einen älteren Stand liefert
    L.forEach((x) => {
      if (x.url.indexOf('/api/rechner') === 0) state.rechner = Object.assign({}, state.rechner || {}, x.body);
      else if (x.url.indexOf('/api/checkin') === 0 && x.body && x.body.date) {
        const name = x.body.art === 'tagebuch' ? 'tagebuch' : 'checkins', row = wsZeile(x.url, x.body);
        datasets[name] = (datasets[name] || []).filter((r) => r && r.date !== x.body.date).concat([row]).sort((a, b) => (a.date < b.date ? -1 : 1));
      }
    });
    if (L.length) cache = {};
  }

  /* ---------- Server ---------- */
  // Version 58: Jede Anfrage hat eine Zeitgrenze. Ohne sie konnte ein Abruf, den iOS beim Wechsel in den Hintergrund einfror, nie
  // enden – dann blieb „läuft“ stehen und Dreiklang fragte Garmin den ganzen Tag nicht mehr (Tune blieb auf dem Stand von gestern).
  const API_MS = 45e3, ABRUF_MS = 100e3;
  /* Version 70: Einstellungen nacheinander speichern. Der Server liest den ganzen Stand, ändert den mitgeschickten Teil und
     schreibt alles zurück. Gingen zwei Anfragen zur gleichen Zeit hinaus – etwa Plan und bearbeitete Einheit –, konnte die eine
     überschreiben, was die andere gerade gespeichert hatte. Jetzt ist immer nur eine unterwegs; was dazukommt, wartet (derselbe
     Teil nur einmal, mit dem neuesten Stand). Wechselt die App in den Hintergrund, geht das Wartende sofort hinaus. Kommen
     währenddessen neue Daten vom Server, bleibt sichtbar, was du gerade geändert hast (rechnerUeberlagern). */
  const RK = { laeuft: null, L: [], zuletzt: [], nr: 0 };
  function rechnerSenden(body) {
    const k = wsSchluessel('/api/rechner', body), da = RK.L.find((x) => x.k === k && x.uid === konto.uid);
    if (da) { da.body = body; return da.p; }
    const x = { k, body, uid: konto.uid, fertig: 0, fehler: false }; x.p = new Promise((ok, nein) => { x.ok = ok; x.nein = nein; });
    RK.L.push(x); rechnerWeiter(false); return x.p;
  }
  function rechnerWeiter(alle) {
    const fremd = RK.L.filter((x) => x.uid !== konto.uid); if (fremd.length) { RK.L = RK.L.filter((x) => x.uid === konto.uid); fremd.forEach((x) => x.ok({ ok: false })); } // Version 70.1: Einstellungen des einen Kontos landen nie im nächsten
    if (alle && RK.L.length > 1) { // Version 70.1: App geht in den Hintergrund – alles Wartende in einer Anfrage, sonst überschrieben sich die einzelnen gegenseitig
      const L = RK.L, x = { k: 'alles', body: Object.assign({}, ...L.map((y) => y.body)), uid: konto.uid, fertig: 0, fehler: false, ok: (r) => L.forEach((y) => y.ok(r)), nein: (f) => L.forEach((y) => y.nein(f)) }; RK.L = [x];
    }
    while (RK.L.length && (alle || !RK.laeuft)) {
      const x = RK.L.shift(), neben = RK.laeuft; x.nr = ++RK.nr; x.ab = Date.now(); RK.laeuft = x; RK.zuletzt = RK.zuletzt.filter((y) => !y.fertig || y.fertig > Date.now() - 120e3).concat(x);
      apiRoh('POST', '/api/rechner', x.body).then((r) => { x.fertig = Date.now(); x.ok(r); if (WS.n && r && !r.wartet) wsVeraltet(x); }, (e) => { x.fertig = Date.now(); x.fehler = true; x.nein(e); })
        .finally(() => { if (RK.laeuft === x) RK.laeuft = null; if (neben && !x.fehler) nachholen(x, neben); rechnerWeiter(false); });
    }
  }
  function nachholen(x, neben) { // x lief neben einer anderen Anfrage (nur beim Wechsel in den Hintergrund): Was seither nicht neuer gespeichert wurde, geht noch einmal hinaus, sobald beide fertig sind
    if (!neben.fertig) { setTimeout(() => nachholen(x, neben), 400); return; }
    const b = Object.assign({}, x.body); RK.zuletzt.concat(RK.L).forEach((z) => { if (z !== x && (!z.nr || z.nr > x.nr)) Object.keys(z.body).forEach((k) => { delete b[k]; }); });
    if (Object.keys(b).length && x.uid === konto.uid) rechnerSenden(b).catch(() => {});
  }
  // Was ohne Netz liegen blieb und gerade neuer gespeichert wurde, darf später nicht mehr hinterher: Es ist der ältere Stand
  async function wsVeraltet(x) { try { const L = (await wsAlle(x.uid)).filter((y) => y.url.indexOf('/api/rechner') === 0 && y.at < x.ab && Object.keys(y.body || {}).every((k) => k !== 'baukasten' && k !== 'spiel' && k in x.body)); if (L.length) { await wsAendern((st) => L.forEach((y) => st.delete(y.id))); await wsZaehlen(); } } catch (e) { /* egal */ } }
  const rechnerFertig = async (ms) => { const bis = Date.now() + ms; while ((RK.laeuft || RK.L.length) && Date.now() < bis) await pause(100); }; // Version 70.1: vor dem Abmelden
  function rechnerUeberlagern(ab) { RK.zuletzt.concat(RK.L).filter((x) => !x.fehler && !(x.fertig && x.fertig < ab)).forEach((x) => { state.rechner = Object.assign({}, state.rechner || {}, x.body); }); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') rechnerWeiter(true); });
  function api(method, url, body, headers) { return method === 'POST' && url === '/api/rechner' && body && !BSP && !COACH.an ? rechnerSenden(body) : apiRoh(method, url, body, headers); }
  async function apiRoh(method, url, body, headers) {
    if (BSP) return beispielApi(method, url, body);
    if (COACH.an) { // Version 59: Daten des Athleten lesen, sonst nur, was dem Coach selbst gehört
      if (method === 'GET' && url.indexOf('/api/data') === 0 && !/[?&](coach|athlet)=/.test(url)) {
        if (!COACH.athlet) { const err = new Error('Wähle zuerst einen Athleten.'); err.status = 0; throw err; }
        url += (url.indexOf('?') > 0 ? '&' : '?') + 'athlet=' + encodeURIComponent(COACH.athlet);
      } else if (method === 'GET' && url.indexOf('/api/kalender') === 0) { const err = new Error('In der Coach-Ansicht nicht möglich.'); err.status = 0; err.coach = true; throw err; } // das Kalender-Abo gehört dem Athleten – still, der Plan fragt es im Hintergrund ab
      else if (method !== 'GET' && !coachDarf(method, url, body)) return coachNurAnsehen(method, url, body);
    }
    let r, zeit = false; const s = body ? JSON.stringify(body) : undefined; // keepalive (Version 70.1): was beim Schließen der App hinausgeht, kommt auch an
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const uhr = ctl ? setTimeout(() => { zeit = true; ctl.abort(); }, url.indexOf('/api/refresh') === 0 ? ABRUF_MS : API_MS) : null;
    try {
      r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, headers || {}), body: s, signal: ctl ? ctl.signal : undefined, keepalive: !!s && s.length < 30000 && document.visibilityState === 'hidden' });
      clearTimeout(uhr); // die Antwort ist da – den Inhalt lesen wie bisher, ohne Zeitgrenze (große Datensätze im Funkloch)
    } catch (e) {
      clearTimeout(uhr);
      if (zeit) { const err = new Error('Der Server antwortet gerade nicht – Dreiklang versucht es gleich noch einmal.'); err.zeit = true; throw err; } // keine Funkstille: nicht „offline“, nicht in die Warteschlange
      setOffline(true);
      if (method === 'POST' && WS_URL.test(url) && body && konto.uid) { // Version 13: in die Warteschlange statt verloren
        try { await einreihen(method, url, body); return { ok: true, wartet: true, row: wsZeile(url, body) }; } catch (x) { /* dann wie bisher */ }
      }
      const err = new Error('Keine Verbindung zum Server.'); err.offline = true; throw err;
    }
    setOffline(false);
    if (r.status === 304) return { unveraendert: true };
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && url.indexOf('/api/login') !== 0 && konto.uid) { vergessen(); emit(); showLogin({ msg: 'Bitte melde dich neu an.' }); } // Sitzung abgelaufen oder Passwort anderswo geändert
    if (!r.ok) { const err = new Error(j.fehler || 'Fehler ' + r.status); err.status = r.status; err.code = j.code || null; err.daten = j; throw err; }
    return j;
  }

  /* ---------- Meldungen ---------- */
  let toastTimer = null;
  function toast(text, ms, act) { // act: { text, fn } macht die Meldung antippbar
    const t = $('toast'); if (!t) return;
    /* Version 70: Eine Meldung mit Aktion („Rückgängig“) blieb nach dem Ausblenden unsichtbar liegen und fing dort weiter
       Tipps ab – was beim Scrollen unter ihr landete, ließ sich nicht antippen, und die Aktion lief ungesehen noch einmal.
       Mit dem Ausblenden ist sie jetzt auch für den Finger weg. */
    const zu = () => { t.classList.remove('on', 'tf-toast-act'); t.onclick = null; const k = t.querySelector('.tf-toast-a'); if (k) k.disabled = true; };
    t.replaceChildren(document.createTextNode(text)); t.onclick = null;
    t.classList.toggle('tf-toast-act', !!act);
    if (act) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tf-toast-a'; b.textContent = act.text; t.appendChild(b); t.onclick = () => { zu(); act.fn(); }; }
    t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(zu, ms || 3200);
  }
  function relTime(iso) {
    if (!iso) return 'nie';
    const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (min < 1) return 'gerade eben';
    if (min < 60) return 'vor ' + min + ' min';
    const d = new Date(iso), heute = new Date();
    const uhr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === heute.toDateString()) return 'heute ' + uhr;
    const gestern = new Date(Date.now() - 864e5);
    if (d.toDateString() === gestern.toDateString()) return 'gestern ' + uhr;
    return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) + ' ' + uhr;
  }
  // Version 11: kleiner Punkt „Aktualisiert vor 1 Min.“ unter dem Namen – grün, solange die Daten frisch sind
  function aktuellUi() {
    const a = $('tf-aktuell'); if (!a) return;
    const at = state.stand && state.stand.at, alt = at ? Date.now() - Date.parse(at) : null;
    a.classList.toggle('laeuft', !!state.laeuft); a.classList.toggle('frisch', alt != null && alt < 30 * 60e3);
    const warte = WS.n ? ' · ' + (WS.n === 1 ? '1 Änderung wartet' : WS.n + ' Änderungen warten') : '';
    const text = (state.laeuft ? 'Aktualisiert gerade …' : state.offline ? 'Offline – letzter Stand ' + relTime(at) : at ? 'Aktualisiert ' + relTime(at) : '') + warte;
    a.classList.toggle('wartet', !!WS.n);
    if (!text) { a.replaceChildren(); return; }
    const sp = a.querySelector('span');
    if (sp) sp.textContent = text; else { a.replaceChildren(document.createElement('i'), document.createElement('span')); a.lastChild.textContent = text; }
  }
  setInterval(aktuellUi, 60e3);
  let ubT = null;
  function ueberblenden() { // neue Werte blenden sanft über, statt hart umzuspringen
    const r = document.getElementById('tf'); if (!r) return;
    r.classList.remove('tf-frisch'); void r.offsetWidth; r.classList.add('tf-frisch');
    clearTimeout(ubT); ubT = setTimeout(() => r.classList.remove('tf-frisch'), 900);
  }
  function syncUi() {
    aktuellUi();
    const b = $('sync-knopf'), t = $('sync-text');
    if (!b) return;
    const off = state.offline && !state.laeuft, u = b.querySelector('use');
    b.classList.toggle('on', state.laeuft); b.classList.toggle('off', off); b.disabled = state.laeuft || off;
    if (u) u.setAttribute('href', off ? '#i-cloud' : '#i-sync');
    const ohne = state.ohne && !konto.garmin;
    if (t) t.textContent = state.laeuft ? 'Lädt …' : off ? 'Offline' : COACH.an ? 'Neu laden' : ohne ? 'Garmin verbinden' : 'Aktualisieren';
    b.setAttribute('aria-label', off ? 'Offline – letzter Stand' : COACH.an ? 'Daten ' + (COACH.name ? 'von ' + COACH.name + ' ' : '') + 'neu laden' : ohne ? 'Garmin verbinden' : 'Garmin-Daten aktualisieren');
    b.title = (off ? 'Offline – du siehst den Stand von ' : 'Zuletzt geholt: ') + relTime(state.stand && state.stand.at) + (state.fehler ? ' · letzter Versuch fehlgeschlagen: ' + state.fehler.text : '');
  }
  function setOffline(v) { if (state.offline !== v) { state.offline = v; syncUi(); } }

  /* ---------- Zwischenspeicher auf dem Gerät (je Konto) ---------- */
  function saveCache() {
    if (!konto.uid || BSP || COACH.an) return; // Beispielmodus und Coach-Ansicht (Version 59): den Gerätespeicher des Kontos nicht anfassen
    safe(() => localStorage.setItem(LS.cache, JSON.stringify({ uid: konto.uid, at: Date.now(), stand: state.stand, protokoll: state.protokoll || [], rechner: state.rechner, avatar: state.avatar, etag: state.etag, datasets })));
  }
  function loadCache(uid) {
    const c = safe(() => JSON.parse(localStorage.getItem(LS.cache)), null);
    if (!uid || !c || c.uid !== uid || !c.datasets) return false;
    setDatasets(c.datasets); state.stand = c.stand; state.protokoll = Array.isArray(c.protokoll) ? c.protokoll : []; state.rechner = c.rechner || {}; state.avatar = c.avatar || null; state.etag = c.etag || null;
    return true;
  }
  // Alles vom Gerät entfernen, was zu einem Konto gehört
  function vergessen() {
    const altUid = konto.uid; // Version 13: Warteschlange dieses Kontos löschen
    if (altUid) wsAlle(altUid).then((L) => wsAendern((st) => L.forEach((x) => st.delete(x.id)))).catch(() => {});
    WS.n = 0;
    ['cache', 'auth', 'pushUid'].forEach((k) => safe(() => localStorage.removeItem(LS[k])));
    ['tf:wetter', 'tf:wetter-daten', 'tf:fw-weg'].forEach((k) => safe(() => localStorage.removeItem(k))); // Ort fürs Wetter (Version 9) bleibt nicht beim nächsten Konto
    safe(() => Object.keys(localStorage).filter((k) => /^tf:(abend|wichtig|winddown|abend-zu|mittag-zu|rueckblick-weg)(:|$)/.test(k)).forEach((k) => localStorage.removeItem(k))); // Version 10: Abend-Notizen bleiben nicht beim nächsten Konto
    safe(() => Object.keys(localStorage).filter((k) => /^tf:(feld:|verlauf$)/.test(k)).forEach((k) => localStorage.removeItem(k))); // Version 47: eingefügte Ergebnislisten und zuletzt besuchte Seiten
    Object.keys(datasets).forEach((k) => delete datasets[k]); cache = {};
    Object.assign(state, { status: 'loading', stand: null, fehler: null, rechner: {}, avatar: null, etag: null, ohne: false, frisch: false });
    if (altUid) safe(() => localStorage.removeItem('tf:rolle:' + altUid)); // Version 59
    coachAus();
    konto = {};
  }

  /* ---------- Konto ---------- */
  let konto = {}, STATUS = null, MODUS = 'anmelden';
  const ANLEITUNG = 'https://github.com/HinkyWinkyHumptyDumpty/garmin_dashboard/tree/main/tagesform-app#eigene-kopie-einrichten';
  function setKonto(j) {
    if (BSP) { ['garmin', 'garmin_seit'].forEach((k) => { if (j[k] !== undefined) konto[k] = j[k]; }); return; } // Version 16: nie das echte Konto anfassen
    if (j.uid && j.uid !== konto.uid && safe(() => localStorage.getItem(LS.auth), null) !== j.uid) vergessen(); // anderes Konto als zuletzt auf diesem Gerät
    ['uid', 'email', 'garmin', 'garmin_seit', 'rolle', 'partner', 'angelegt'].forEach((k) => { if (j[k] !== undefined) konto[k] = j[k]; }); // angelegt (Version 64): für „Was ist neu“
    if (konto.uid) safe(() => localStorage.setItem(LS.auth, konto.uid));
    if (konto.uid && j.rolle) safe(() => localStorage.setItem('tf:rolle:' + konto.uid, j.rolle)); // Version 59: schneller Start in der richtigen Ansicht
  }
  const overlays = ['login', 'notfall', 'garmin', 'import'];
  function zeige(id) { overlays.forEach((o) => { const e = $(o); if (e) e.hidden = o !== id; }); }
  function msg(id, text, err) { const m = $(id); if (!m) return; m.textContent = text || ''; m.classList.toggle('err', !!err); }

  function setModus(m) {
    MODUS = m;
    const reg = (STATUS && STATUS.registrierung) || 'offen', zu = m === 'registrieren' && reg === 'zu' && ROLLE !== 'coach'; // Version 59: als Coach mit dem Code des Athleten
    $('login-form').dataset.modus = m;
    $('login-tabs').hidden = m === 'zuruecksetzen';
    document.querySelectorAll('#login-tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modus === m)));
    $('login-form').hidden = zu; $('login-zu').hidden = !zu;
    document.querySelectorAll('#login-form [data-nur]').forEach((e) => {
      const nur = e.dataset.nur.split(' ');
      e.hidden = nur.includes('einladung') ? !(m === 'registrieren' && reg === 'code' && ROLLE !== 'coach') : nur.includes('coach') ? !(m === 'registrieren' && ROLLE === 'coach') : !nur.includes(m);
    });
    $('login-titel').hidden = m !== 'zuruecksetzen';
    rolleUi(); // Version 59
    const info = m === 'zuruecksetzen' ? 'Mit deinem Notfall-Code legst du ein neues Passwort fest.'
      : m === 'registrieren' && ROLLE === 'coach' ? 'Als Coach brauchst du den Code deines Athleten – er erstellt ihn in Dreiklang unter Profil → Coach.'
      : m === 'registrieren' && reg === 'erstes' ? 'Noch gibt es hier kein Konto – leg das erste an.'
      : m === 'registrieren' && reg === 'code' ? 'Neue Konten gibt es hier nur mit Einladungscode.' : '';
    $('login-info').textContent = info; $('login-info').hidden = !info;
    $('login-pw-l').textContent = m === 'zuruecksetzen' ? 'Neues Passwort' : 'Passwort';
    $('login-pw').setAttribute('autocomplete', m === 'anmelden' ? 'current-password' : 'new-password');
    $('login-submit').textContent = { anmelden: 'Anmelden', registrieren: 'Konto erstellen', zuruecksetzen: 'Passwort neu setzen' }[m];
    msg('login-msg', '');
  }
  const EINRICHTUNG = /[?&]einrichtung\b/.test(location.search); // …/?einrichtung zeigt frische Zufallswerte für Vercel
  function setupText(st) {
    const fehlt = [];
    $('login-setup-titel').textContent = EINRICHTUNG ? 'Neue Zufallswerte für Vercel' : 'Noch nicht fertig eingerichtet';
    $('setup-neu').hidden = EINRICHTUNG; $('setup-zur-app').hidden = !EINRICHTUNG;
    if (EINRICHTUNG) {
      fehlt.push('In Vercel unter <b>Settings → Environment Variables</b> bei <code>AUTH_SECRET</code> den Vorschlag unten eintragen. <b>Nur, solange es noch keine Konten gibt</b> – danach müssten sich alle neu anmelden und ihren Garmin-Schlüssel neu eintragen.');
      fehlt.push('Bei <code>CRON_SECRET</code> ebenso (kann jederzeit gewechselt werden).');
      st = Object.assign({}, st, { auth_secret: false, cron_secret: false });
    } else {
      if (!st.speicher) fehlt.push('In Vercel unter <b>Storage</b> eine kostenlose <b>Upstash Redis</b>-Datenbank anlegen und mit diesem Projekt verbinden.');
      if (!st.auth_secret) fehlt.push(st.auth_schwach
        ? 'Dein <code>AUTH_SECRET</code> ist zu leicht zu erraten (zum Beispiel nur Ziffern oder sehr wenige verschiedene Zeichen). Ersetze ihn in Vercel unter <b>Settings → Environment Variables</b> durch den Vorschlag unten.'
        : 'In Vercel unter <b>Settings → Environment Variables</b> die Variable <code>AUTH_SECRET</code> anlegen (mindestens 32 zufällige Zeichen, Vorschlag unten).');
      if (!st.cron_secret) fehlt.push('Für die automatischen Abrufe am Morgen ebenso <code>CRON_SECRET</code> anlegen (mindestens 16 Zeichen, Vorschlag unten).');
    }
    fehlt.push('Danach unter <b>Deployments</b> die neueste Version mit <b>Redeploy</b> neu starten.');
    $('login-setup-text').innerHTML = '<ol>' + fehlt.map((t) => '<li>' + t + '</li>').join('') + '</ol>';
    // Vorschläge entstehen nur hier im Browser (crypto.getRandomValues) und werden nirgends hingeschickt
    const zufall = (n) => { const z = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', r = new Uint8Array(n); crypto.getRandomValues(r); return Array.from(r, (x) => z[x % z.length]).join(''); };
    $('login-setup-secret').hidden = !!st.auth_secret;
    $('login-setup-cron').hidden = !!st.cron_secret;
    if (!st.auth_secret && !$('setup-secret').textContent) $('setup-secret').textContent = zufall(40);
    if (!st.cron_secret && !$('setup-cron').textContent) $('setup-cron').textContent = zufall(32);
  }
  function showLogin(opt) {
    opt = opt || {};
    if (!$('login')) return;
    zeige('login');
    const bereit = !STATUS || STATUS.bereit !== false;
    $('login-setup').hidden = bereit;
    if (!bereit) setupText(STATUS);
    $('login-tabs').hidden = !bereit; $('login-form').hidden = !bereit; $('login-zu').hidden = true;
    $('login-anleitung').href = ANLEITUNG;
    if (bereit) setModus(opt.modus || (STATUS && STATUS.registrierung === 'erstes' ? 'registrieren' : 'anmelden'));
    if (opt.msg) msg('login-msg', opt.msg, !!opt.err);
    setTimeout(() => { const f = $(bereit ? (MODUS === 'anmelden' && $('login-mail').value ? 'login-pw' : 'login-mail') : 'setup-neu'); if (f && !f.closest('[hidden]')) f.focus(); }, 50);
  }
  function hideLogin() { zeige(null); }

  async function loginSenden(ev) {
    ev.preventDefault();
    const mail = $('login-mail').value.trim(), pw = $('login-pw').value, pw2 = $('login-pw2').value, btn = $('login-submit');
    const fehler = (t) => msg('login-msg', t, true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fehler('Bitte eine gültige E-Mail-Adresse eingeben.');
    if (MODUS === 'zuruecksetzen' && !$('login-notfall').value.trim()) return fehler('Bitte den Notfall-Code eingeben.');
    if (!pw) return fehler('Bitte das Passwort eingeben.');
    if (MODUS !== 'anmelden') {
      if (pw.length < 10) return fehler('Das Passwort braucht mindestens 10 Zeichen.');
      if (pw !== pw2) return fehler('Die beiden Passwörter sind nicht gleich.');
    }
    if (MODUS === 'registrieren' && !$('login-einwilligung').checked) return fehler('Bitte bestätige die Einwilligung – ohne sie darf Dreiklang deine Gesundheitsdaten nicht verarbeiten.');
    const cc = MODUS === 'registrieren' && ROLLE === 'coach' ? $('login-coachcode').value.trim() : ''; // Version 59
    if (MODUS === 'registrieren' && ROLLE === 'coach' && !cc && STATUS && ['zu', 'code'].includes(STATUS.registrierung)) return fehler('Bitte gib den Code deines Athleten ein.');
    if (cc && !$('login-versprechen').checked) return fehler('Bitte bestätige, dass du die Daten deines Athleten nur für das Coaching nutzt.');
    if (cc && $('login-coachname').value.trim().length > 30) return fehler('Dein Name darf höchstens 30 Zeichen haben.');
    btn.disabled = true; msg('login-msg', MODUS === 'anmelden' ? 'Melde an …' : 'Einen Moment …');
    try {
      const body = MODUS === 'registrieren' ? { aktion: 'registrieren', email: mail, passwort: pw, code: $('login-einladung').value.trim(), einwilligung: $('login-einwilligung').checked, website: $('login-website').value, rolle: ROLLE, coach_code: cc || undefined, versprechen: cc ? $('login-versprechen').checked : undefined, name: cc ? $('login-coachname').value.trim() || undefined : undefined }
        : MODUS === 'zuruecksetzen' ? { aktion: 'zuruecksetzen', email: mail, notfallcode: $('login-notfall').value, passwort: pw }
        : { email: mail, passwort: pw, rolle: ROLLE };
      const j = await api('POST', '/api/login', body);
      ['login-pw', 'login-pw2', 'login-notfall', 'login-einladung', 'login-coachcode', 'login-coachname'].forEach((id) => { $(id).value = ''; });
      $('login-einwilligung').checked = false; $('login-versprechen').checked = false;
      setKonto(j); msg('login-msg', '');
      if (j.athlet && j.athlet.fehler) toast(j.athlet.fehler, 7000); // Version 59: Konto steht, der Code ließ sich nicht einlösen
      if (j.notfallcode) zeigeNotfall(j.notfallcode, weiter); else weiter();
    } catch (e) {
      fehler(e.message);
      if (e.code === 'zu' && STATUS) { STATUS.registrierung = 'zu'; setModus('registrieren'); }
    } finally { btn.disabled = false; }
  }
  // „Erst mal ohne Garmin“: je Konto auf diesem Gerät gemerkt – Plan, Gym, Pilates & Yoga, Rechner und Wissen gehen auch ohne Daten
  const ohneKey = () => 'tf:ohne:' + (konto.uid || '');
  const ohneGewaehlt = () => !!konto.uid && safe(() => localStorage.getItem(ohneKey()), null) === '1';
  function ohneStarten() { safe(() => localStorage.setItem(ohneKey(), '1')); state.ohne = true; zeige(null); start(); }
  function ohneEnde() { safe(() => localStorage.removeItem(ohneKey())); state.ohne = false; }
  // Nach dem Anmelden: ohne Garmin-Schlüssel erst verbinden (oder ohne weiter), sonst starten
  function weiter() { if (konto.rolle === 'coach') return coachStart(); if (!konto.garmin && !ohneGewaehlt()) showGarmin(); else start(); } // Version 59

  function zeigeNotfall(code, danach) {
    $('notfall-code').textContent = code;
    $('notfall-ok').checked = false; $('notfall-weiter').disabled = true;
    zeige('notfall');
    $('notfall-weiter').onclick = () => { $('notfall-code').textContent = ''; zeige(null); if (danach) danach(); };
  }

  function showGarmin(opt) {
    opt = opt || {};
    $('garmin-titel').textContent = opt.erneuern ? 'Neuen Garmin-Schlüssel eintragen' : 'Garmin verbinden';
    $('garmin-lede').textContent = opt.erneuern
      ? 'Garmin nimmt den gespeicherten Schlüssel nicht mehr an – meist ist seine Laufzeit abgelaufen. So erstellst du einen neuen:'
      : 'Dreiklang liest deine Daten mit deinem persönlichen Garmin-Schlüssel – nur lesend, nur deine eigenen.';
    $('garmin-spaeter').textContent = state.stand || state.ohne ? 'Später' : 'Abmelden';
    $('garmin-ohne').hidden = $('garmin-ohne-hint').hidden = !!state.stand || state.ohne || !!opt.erneuern;
    const schonOffen = !$('garmin').hidden; // ein zweiter Aufruf (z. B. nach dem Nachladen) soll Eingaben nicht wegwischen
    $('garmin-weg').hidden = !!state.stand;
    if (!schonOffen) { $('garmin-weg').open = false; msg('garmin-weg-msg', ''); }
    if (!schonOffen || opt.msg) msg('garmin-msg', opt.msg || '', !!opt.msg);
    zeige('garmin');
    if (!schonOffen) setTimeout(() => $('garmin-key').focus(), 50);
  }
  async function garminSenden(ev) {
    ev.preventDefault();
    const k = $('garmin-key').value.trim(), btn = $('garmin-submit');
    if (!k) return msg('garmin-msg', 'Bitte zuerst den Schlüssel einfügen.', true);
    btn.disabled = true; msg('garmin-msg', 'Frage bei Garmin nach, ob der Schlüssel passt …');
    try {
      const j = await api('POST', '/api/konto', { aktion: 'garmin', schluessel: k });
      $('garmin-key').value = ''; msg('garmin-msg', '');
      setKonto({ garmin: true, garmin_seit: j.garmin_seit || new Date().toISOString() });
      ohneEnde();
      if (!state.stand) { start(); return; }
      zeige(null); toast(j.ungeprueft ? 'Gespeichert – Garmin antwortet gerade nicht, Dreiklang prüft beim nächsten Abruf' : 'Garmin-Schlüssel gespeichert', j.ungeprueft ? 6000 : undefined); refresh({ leise: true }); emit(); // Version 66.2: ungeprueft
    } catch (e) { msg('garmin-msg', e.message, true); }
    finally { btn.disabled = false; }
  }

  /* ---------- Laden & Aktualisieren ---------- */
  async function reload() {
    if (COACH.an) { if (COACH.athlet) await coachLaden(COACH.athlet, true); return { stand: state.stand }; } // Version 59
    if (WS.n && !WS.laeuft) await nachsenden(); // Version 13: zuerst, was von unterwegs noch wartet
    const ab = Date.now(); // Version 70
    const j = await api('GET', '/api/data', null, state.etag && state.status === 'ok' && !WS.n ? { 'If-None-Match': state.etag } : null);
    if (j.unveraendert) { if (!state.frisch) { state.frisch = true; emit(true); } syncUi(); return { stand: state.stand }; } // nichts Neues: Gerätespeicher ist aktuell
    if (j.konto) setKonto(j.konto);
    const warDa = state.status === 'ok';
    setDatasets(j.datasets);
    state.stand = j.stand; state.fehler = j.fehler; state.rechner = j.rechner || {}; state.avatar = j.avatar || null; state.etag = j.etag || null; state.frisch = true;
    state.protokoll = Array.isArray(j.protokoll) ? j.protokoll : []; // Version 28: Abruf-Protokoll
    if (WS.n) { try { wsUeberlagern(await wsAlle(konto.uid)); } catch (e) { /* egal */ } }
    rechnerUeberlagern(ab); // Version 70: was beim Laden noch unterwegs war, steht vielleicht noch nicht in der Antwort
    state.status = j.stand || state.ohne ? 'ok' : 'loading'; // ohne ersten Import nichts rechnen – außer ohne Garmin gewählt
    saveCache(); syncUi();
    if (warDa) ueberblenden();
    emit(warDa);
    return j;
  }
  const garminProblem = (e) => e && (e.code === 'garmin_fehlt' || e.code === 'garmin_abgelehnt');
  async function refresh(opt) {
    opt = opt || {};
    if (BSP) { if (!opt.leise) toast('Im Beispielmodus kommen keine neuen Daten von Garmin.'); return; }
    if (COACH.an) { if (COACH.athlet && !state.laeuft) { await coachLaden(COACH.athlet); if (!opt.leise) toast('Daten von ' + COACH.name + ' neu geladen'); } return; } // Version 59: Garmin fragt die App des Athleten
    if (state.laeuft) return;
    state.laeuft = true; syncUi(); abrufAt = Date.now();
    try {
      const vorher = state.stand ? state.stand.einheiten : null;
      let j = await api('POST', '/api/refresh', opt.kurz ? { kurz: true } : { voll: !!opt.voll }); // Version 47: kurz = nur gestern, heute und die jüngsten Einheiten
      for (let n = 0; !opt.kurz && j.stand && (j.stand.offen > 0 || !j.stand.import_fertig) && n < 12; n++) { // Rest nachladen (Garmin: 100 Abrufe pro Minute)
        await pause(1000 * (1 + (j.stand.bereit_in_s || 0)));
        j = await api('POST', '/api/refresh', {});
      }
      await reload();
      abrufFehl = 0;
      const neu = j.stand && vorher != null && j.stand.einheiten > vorher ? j.stand.einheiten - vorher : 0;
      if (neu && state.nachBis) state.nachBis = 0; // die Einheit von eben ist da – nicht weiter danach suchen
      if (!opt.leise) toast(neu ? (neu === 1 ? 'Neue Einheit von Garmin geholt' : neu + ' neue Einheiten von Garmin geholt') : opt.kurz ? 'Garmin ist aktuell – keine neue Einheit' : 'Garmin-Daten aktualisiert');
      else if (neu) toast(neu === 1 ? 'Neue Einheit von deiner Uhr ist da' : neu + ' neue Einheiten von deiner Uhr sind da', 3500);
    } catch (e) {
      if (e.daten && Array.isArray(e.daten.protokoll)) state.protokoll = e.daten.protokoll; // Version 28: der fehlgeschlagene Abruf steht gleich im Protokoll
      abrufFehl++;
      const still = !!(opt.leise && opt.kurz); // Version 47: der kurze Abruf im Takt meldet Störungen nicht jedes Mal – sie stehen unter „Garmin & Daten“
      if (garminProblem(e)) {
        state.fehler = { at: new Date().toISOString(), text: e.message };
        if (!still || !state.garminGemeldet) toast(e.code === 'garmin_fehlt' ? 'Kein Garmin-Schlüssel hinterlegt' : 'Garmin nimmt den Schlüssel nicht mehr an', 12000, { text: 'Neuen eintragen', fn: () => showGarmin({ erneuern: e.code === 'garmin_abgelehnt' }) });
        state.garminGemeldet = true;
      } else if (e.status === 409) { setTimeout(() => reload().catch(() => {}), 25000); if (!opt.leise) toast(e.message); }
      else if (e.status !== 401) { state.fehler = { at: new Date().toISOString(), text: e.message }; if (!still) toast(e.message, 6000); }
    } finally { state.laeuft = false; syncUi(); emit(true); }
  }
  async function firstImport() {
    zeige('import');
    $('import-text').textContent = 'Dreiklang holt deine letzten 12 Monate aus Garmin. Das dauert zwei bis drei Minuten – Garmin lässt nur 100 Abrufe pro Minute zu.';
    try {
      state.laeuft = true; syncUi();
      let j = await api('POST', '/api/refresh', { voll: true });
      for (let n = 0; j.stand && (j.stand.offen > 0 || !j.stand.import_fertig) && n < 14; n++) {
        const was = j.stand.import_fertig ? 'Schlaf, HRV und Einheiten sind da – jetzt noch die Abschnitte deiner Wettkämpfe.' : 'Daten bis ' + j.stand.import_ab.split('-').reverse().join('.') + ' sind da – es geht weiter zurück.';
        for (let w = 1 + (j.stand.bereit_in_s || 0); w > 0; w--) { // Garmin erlaubt 100 Abrufe pro Minute
          $('import-text').textContent = was + (w > 2 ? ' Garmin braucht eine kurze Pause: noch ' + w + ' s.' : '');
          await pause(1000);
        }
        $('import-text').textContent = was;
        j = await api('POST', '/api/refresh', {});
      }
      await reload();
      zeige(null);
    } catch (e) {
      if (garminProblem(e)) { state.laeuft = false; showGarmin({ erneuern: e.code === 'garmin_abgelehnt', msg: e.message }); return; }
      if (e.status !== 401) $('import-text').textContent = 'Der Import hat nicht geklappt: ' + e.message + ' – lade die Seite in einer Minute neu, dann geht es weiter.';
    } finally { state.laeuft = false; syncUi(); }
  }
  /* Version 47: Garmin öfter fragen. Der volle Abruf (4 Wochen) wie bisher nach zwei Stunden oder wenn morgens die Nacht fehlt.
     Dazwischen der kurze Abruf (gestern, heute, jüngste Einheiten – wenige Sekunden): beim Öffnen der App und im Takt,
     sobald der Stand älter als zehn Minuten ist; nach einem abgeschlossenen Workout für 20 Minuten schon nach zwei. */
  const KURZ_MS = 10 * 60e3, NACH_MS = 2 * 60e3, NACHT_MS = 3 * 60e3;
  let abrufAt = 0, abrufFehl = 0; // letzter Versuch und Fehlschläge in Folge: nach einem Fehler 5 min warten, nach dreien 15 min
  /* Version 58: Solange die Nacht von heute fehlt (keine HRV und kein Schlaf für heute, und auch der letzte Abruf von heute hat
     keinen Schlaf gefunden), fragt Dreiklang alle 3 Minuten nach statt alle 10 – sobald die Uhr synchronisiert hat, steht der neue
     Tune da. Und ein Abruf, der nach 5 Minuten noch „läuft“, gilt als hängengeblieben: Er hält keine weiteren Abrufe mehr auf. */
  function nachtFehlt(s) {
    const T = datasets.garmin_tage || [], r = T[T.length - 1], heute = new Date().toLocaleDateString('sv-SE');
    if (s && s.schlaf_heute && new Date(s.at).toLocaleDateString('sv-SE') === heute) return false; // der Server hat die Nacht schon
    return !(r && r.date === heute && (r.hrv != null || +r.sleep_s > 0));
  }
  function staleCheck() {
    if (COACH.an) { if (COACH.athlet && !state.laeuft && Date.now() - COACH.at > 10 * 60e3) coachLaden(COACH.athlet, true); return; } // Version 59: alle 10 Minuten neu lesen
    if (state.laeuft && Date.now() - abrufAt > 5 * 60e3) state.laeuft = false;
    const s = state.stand; if (BSP || !s || state.laeuft || konto.garmin === false || !konto.garmin) return;
    if (abrufFehl && Date.now() - abrufAt < (abrufFehl >= 3 ? 15 : 5) * 60e3) return;
    const jetzt = Date.now(), age = jetzt - Date.parse(s.at), ganz = jetzt - Date.parse(s.ganz_at || s.at), h = new Date().getHours();
    if (ganz > 2 * 3600e3 || (!s.schlaf_heute && h >= 6 && age > 30 * 60e3)) return void refresh({ leise: true });
    const takt = h >= 4 && nachtFehlt(s) ? NACHT_MS : state.nachBis && jetzt < state.nachBis ? NACH_MS : KURZ_MS;
    if (age > takt) refresh({ leise: true, kurz: true });
  }
  function nachWorkout() { state.nachBis = Date.now() + 20 * 60e3; } // eben in der App trainiert: die Uhr lädt die Einheit meist in den nächsten Minuten hoch
  async function start(cacheDa) {
    hideLogin();
    state.ohne = !konto.garmin && ohneGewaehlt();
    if (!cacheDa && loadCache(konto.uid)) { state.status = 'ok'; syncUi(); emit(); }
    await wsZaehlen(); // Version 13
    try {
      const j = await reload();
      if (!j.stand) return konto.garmin ? firstImport() : state.ohne ? null : showGarmin();
      staleCheck();
    } catch (e) {
      if (e.status === 401) return;
      if (state.status === 'ok') toast(e.offline ? 'Offline – du siehst den letzten Stand.' : e.message, 5000);
      else { state.status = 'error'; emit(); toast(e.message, 8000); }
    }
  }
  async function status() {
    STATUS = await api('GET', '/api/login');
    return STATUS;
  }
  /* ---------- Version 16: Beispielmodus ----------
     Statt Server und Gerätespeicher: ausgedachte Daten aus beispiel.js. Einstellungen und Plan ändern sich nur hier im
     Tab (zum Ausprobieren); Konto, Garmin, Push und Löschen gehen nicht. Beenden lädt die App mit den eigenen Daten neu. */
  let bspHinweis = false;
  function beispielHinweis() { if (bspHinweis) return; bspHinweis = true; toast('Beispielmodus: Änderungen gelten nur hier und verschwinden beim Beenden.', 5000); }
  function beispielApi(method, url, body) {
    if (method === 'GET' && url.indexOf('/api/data?serie=') === 0) return Promise.resolve({ serie: window.tfBeispiel && window.tfBeispiel.serie ? window.tfBeispiel.serie(decodeURIComponent(url.split('serie=')[1])) : null }); // Version 71: Verlauf der Beispiel-Einheiten
    if (method === 'GET' && url.indexOf('/api/login') === 0) return Promise.resolve({ bereit: true, angemeldet: true, uid: 'beispiel', garmin: true, registrierung: 'zu' });
    if (method === 'POST' && url.indexOf('/api/rechner') === 0) return Promise.resolve({ ok: true });
    if (method === 'POST' && url.indexOf('/api/checkin') === 0) { beispielHinweis(); return Promise.resolve({ ok: true, row: wsZeile(url, body) }); }
    if (method === 'POST' && url.indexOf('/api/profil') === 0 && body && typeof body === 'object') {
      beispielHinweis();
      const a = Object.assign({}, (datasets.athlet || [])[0] || {});
      Object.keys(body).forEach((k) => { if (!['bild', 'zuruecksetzen', 'schwelle_weg', 'gueltig_ab'].includes(k) && body[k] !== undefined) a[k] = body[k]; });
      return Promise.resolve({ ok: true, profil: a });
    }
    const err = new Error('Im Beispielmodus nicht möglich – hier wird nichts gespeichert.'); err.status = 0; err.beispiel = true;
    return Promise.reject(err);
  }
  const skript = (src) => new Promise((ok, fehler) => { const x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = () => fehler(new Error('Die Beispieldaten ließen sich nicht laden.')); document.head.appendChild(x); });
  async function beispielStart() {
    hideLogin();
    try { await skript('beispiel.js'); } catch (e) { beispielEnde(); return; }
    const c = safe(() => JSON.parse(localStorage.getItem(LS.cache)), null); // Methodik-Texte, falls dieses Gerät sie schon kennt
    const heute = new Date().toLocaleDateString('sv-SE');
    const B = window.tfBeispiel.daten(heute, { niveau: BSP.niveau, wissen: BSP.wissen, modus: BSP.modus, methoden: c && c.datasets && Array.isArray(c.datasets.methoden) ? c.datasets.methoden : [] });
    konto = Object.assign({}, B.konto); // ohne setKonto: das echte Konto auf diesem Gerät bleibt unberührt
    setDatasets(B.datasets);
    Object.assign(state, { stand: B.stand, fehler: null, rechner: B.rechner, avatar: null, etag: null, ohne: false, frisch: true, status: 'ok', beispiel: true });
    document.documentElement.classList.add('tf-bsp-an');
    syncUi(); emit();
  }
  function beispielEnde() {
    safe(() => sessionStorage.removeItem('tf:beispiel'));
    location.reload();
  }
  async function boot() {
    if (BSP) return beispielStart();
    // Schneller Start: Wer auf diesem Gerät angemeldet war, sieht sofort den letzten Stand – geprüft wird im Hintergrund
    const uid = safe(() => localStorage.getItem(LS.auth), null);
    const coachHier = COACH.an; // Version 59: gleich die Coach-Ansicht, ohne eigene Daten
    const sofort = !!uid && !coachHier && loadCache(uid);
    if (sofort) { konto.uid = uid; state.ohne = ohneGewaehlt(); state.status = 'ok'; syncUi(); emit(); }
    let st;
    try { st = await status(); }
    catch (e) {
      if (sofort) toast('Offline – du siehst den letzten Stand.', 5000);
      else showLogin({ msg: e.offline ? (coachHier ? 'Keine Verbindung – die Coach-Ansicht braucht Internet.' : 'Keine Verbindung – Dreiklang braucht beim ersten Start Internet.') : e.message, err: true });
      return;
    }
    if (EINRICHTUNG) { STATUS = Object.assign({}, st, { bereit: false }); return showLogin(); }
    if (!st.angemeldet) { vergessen(); emit(); return showLogin(); }
    setKonto(st);
    if ((st.rolle || 'athlet') === 'coach') return coachStart(); // Version 59
    coachAus();
    start(sofort && uid === st.uid);
  }
  /* ---------- Version 59: Athlet oder Coach ---------- */
  let ROLLE = safe(() => localStorage.getItem(LS.rolle), null) === 'coach' ? 'coach' : 'athlet'; // die Wahl im Anmeldefenster
  const LEDE = { athlet: 'Dein Training für jeden Tag – passend zu deiner Erholung, mit deinen Garmin-Daten.', coach: 'Die Daten deiner Athleten auswerten und ihnen Tipps geben – mit deinem eigenen Konto.' };
  function rolleUi() {
    const box = $('login-rolle'); if (!box) return;
    box.hidden = MODUS === 'zuruecksetzen';
    box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rolle === ROLLE)));
    if ($('login-lede')) $('login-lede').textContent = LEDE[ROLLE];
  }
  function rolleWaehlen(r) { ROLLE = r === 'coach' ? 'coach' : 'athlet'; safe(() => localStorage.setItem(LS.rolle, ROLLE)); setModus(MODUS); }
  const coachKey = () => 'tf:coach-athlet:' + (konto.uid || '');
  let eingabeAt = 0; // letzter Tipp oder Tastendruck – der Hinweis „nur ansehen“ kommt nur, wenn wirklich jemand etwas ändern wollte
  ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { eingabeAt = Date.now(); }, true));
  // Was der Coach selbst darf: anmelden, abmelden, sein Konto, Mitteilungen und alles rund um Tipps und Athleten
  const COACH_AKTIONEN = ['tipp', 'tipp_weg', 'antworten_gesehen', 'coach_beitreten', 'athlet_entfernen', 'coach_name', 'rolle', 'passwort', 'notfallcode', 'loeschen'];
  const coachDarf = (method, url, body) => url.indexOf('/api/login') === 0 || url.indexOf('/api/push') === 0
    || (method === 'POST' && url.indexOf('/api/konto') === 0 && !/[?&]kalender=/.test(url) && !!body && COACH_AKTIONEN.includes(body.aktion));
  function coachNurAnsehen(method, url, body) { // wie der Beispielmodus: was die Seiten speichern wollen, gilt nur in diesem Fenster
    if (!COACH.hinweis && Date.now() - eingabeAt < 4000) { COACH.hinweis = true; toast('Coach-Ansicht: Du siehst nur – was du hier änderst, gilt nur in diesem Fenster und wird nicht gespeichert.', 5000); } // nur nach einem Tipp oder einer Taste, nicht bei Hintergrund-Speichern
    if (method === 'POST' && url.indexOf('/api/rechner') === 0) return Promise.resolve({ ok: true });
    if (method === 'POST' && url.indexOf('/api/checkin') === 0) return Promise.resolve({ ok: true, row: wsZeile(url, body) });
    if (method === 'POST' && url.indexOf('/api/profil') === 0 && body && typeof body === 'object') {
      const a = Object.assign({}, (datasets.athlet || [])[0] || {});
      Object.keys(body).forEach((k) => { if (!['bild', 'zuruecksetzen', 'schwelle_weg', 'gueltig_ab'].includes(k) && body[k] !== undefined) a[k] = body[k]; });
      return Promise.resolve({ ok: true, profil: a });
    }
    const err = new Error('In der Coach-Ansicht nicht möglich – das kann nur ' + (COACH.name || 'dein Athlet') + ' selbst.'); err.status = 0; err.coach = true;
    return Promise.reject(err);
  }
  function coachLeeren() {
    Object.keys(datasets).forEach((k) => delete datasets[k]); cache = {};
    Object.assign(state, { stand: null, fehler: null, rechner: {}, avatar: null, etag: null, ohne: false, frisch: false, protokoll: [] });
  }
  function coachAus() {
    if (!COACH.an) return;
    Object.assign(COACH, { an: false, athlet: null, name: '', rechte: null, seit: null, liste: null, at: 0, fehler: null, hinweis: false, ich: null });
    rolleKlasse(false);
  }
  async function coachStart(uid) {
    hideLogin();
    COACH.an = true; rolleKlasse(true);
    coachLeeren(); COACH.athlet = null; state.status = 'loading'; syncUi(); emit();
    try {
      const L = await api('GET', '/api/data?coach=1');
      COACH.liste = Array.isArray(L.athleten) ? L.athleten : []; COACH.ich = L.name || null; COACH.fehler = null;
      const wahl = uid || safe(() => localStorage.getItem(coachKey()), null);
      const a = COACH.liste.find((x) => x.uid === wahl) || COACH.liste[0] || null;
      if (a) return await coachLaden(a.uid);
    } catch (e) {
      if (e.status === 401) return;
      COACH.fehler = e.offline ? 'Offline – die Coach-Ansicht braucht Internet.' : e.message;
      toast(COACH.fehler, 6000);
    }
    state.status = 'ok'; syncUi(); emit(); // ohne Athleten: der Überblick lädt zum Hinzufügen ein
  }
  async function coachLaden(uid, still) {
    if (!COACH.an || !uid) return;
    const neu = uid !== COACH.athlet;
    if (neu) { coachLeeren(); COACH.athlet = uid; state.status = 'loading'; emit(); }
    state.laeuft = true; syncUi();
    try {
      const j = await api('GET', '/api/data?athlet=' + encodeURIComponent(uid), null, !neu && state.etag ? { 'If-None-Match': state.etag } : null);
      COACH.at = Date.now();
      if (j.unveraendert) return;
      if (j.konto) setKonto(j.konto);
      Object.keys(datasets).forEach((k) => delete datasets[k]);
      setDatasets(j.datasets);
      Object.assign(COACH, { athlet: uid, name: j.athlet_name || 'Athlet', rechte: j.rechte || {}, seit: j.seit || null, fehler: null });
      Object.assign(state, { stand: j.stand || null, fehler: null, rechner: j.rechner || {}, avatar: j.avatar || null, etag: j.etag || null, frisch: true, protokoll: [], status: 'ok' });
      safe(() => localStorage.setItem(coachKey(), uid));
      const L = (COACH.liste || []).find((x) => x.uid === uid); if (L) L.name = COACH.name;
      if (!neu && !still) ueberblenden();
    } catch (e) {
      if (e.status === 401) return;
      if (e.code === 'kein_zugriff') { // der Athlet hat die Freigabe beendet
        COACH.liste = (COACH.liste || []).filter((x) => x.uid !== uid);
        coachLeeren(); COACH.athlet = null;
        toast('Kein Zugriff mehr – die Freigabe wurde beendet.', 6000);
      } else toast(e.offline ? 'Offline – du siehst den letzten Stand.' : e.message, 5000);
    } finally { state.laeuft = false; if (state.status === 'loading') state.status = 'ok'; syncUi(); emit(true); }
  }
  // Mitteilungen dieses Geräts vom Konto lösen (beim Abmelden und Löschen)
  async function pushWeg(server) {
    try {
      if (!('serviceWorker' in navigator)) return;
      const reg = await Promise.race([navigator.serviceWorker.getRegistration(), pause(3000).then(() => null)]);
      const abo = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
      if (!abo) return;
      if (server) await api('POST', '/api/push', { aktion: 'ab', endpoint: abo.endpoint }).catch(() => {});
      await abo.unsubscribe().catch(() => {});
    } catch (e) { /* egal */ } finally { safe(() => localStorage.removeItem(LS.pushUid)); }
  }
  function kopiere(id) {
    const e = $(id), t = e ? (e.getAttribute('href') && e.tagName === 'A' ? e.href : e.textContent || '').trim() : '';
    if (!t) return;
    const ok = () => toast('Kopiert');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => markiere(e));
    else markiere(e);
  }
  function markiere(e) {
    const r = document.createRange(); r.selectNodeContents(e);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    toast('Markiert – jetzt kopieren');
  }

  /* ---------- Service Worker: Offline-Start, neue Versionen, Mitteilungen ---------- */
  function swStart() {
    if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) return;
    const hatte = !!navigator.serviceWorker.controller;
    const neu = () => toast('Neue Version da', 20000, { text: 'Neu laden', fn: () => location.reload() });
    navigator.serviceWorker.addEventListener('message', (ev) => {
      const m = ev.data || {};
      if (m.typ === 'update') neu();
      if (m.typ === 'oeffne' && m.hash && location.hash !== m.hash) location.hash = m.hash;
      if (m.typ === 'oeffne' && m.check) window.dispatchEvent(new CustomEvent('tf:check', { detail: String(m.check) })); // Version 68: aus „Wie lief’s?“
      if (m.typ === 'nachgesendet') wsZaehlen().then(() => { if (state.status === 'ok') reload().catch(() => {}); }); // Version 13: im Hintergrund gesendet
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte) neu(); });
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service Worker:', e.message));
  }

  document.addEventListener('DOMContentLoaded', () => {
    safe(() => { localStorage.removeItem('tf:cache:v1'); localStorage.removeItem('tf:angemeldet'); }); // Reste der Ein-Personen-Version
    $('login-form').addEventListener('submit', loginSenden);
    document.querySelectorAll('#login-tabs button').forEach((b) => b.addEventListener('click', () => setModus(b.dataset.modus)));
    document.querySelectorAll('#login-rolle button').forEach((b) => b.addEventListener('click', () => rolleWaehlen(b.dataset.rolle))); // Version 59
    $('login-wechsel').addEventListener('click', () => setModus('zuruecksetzen'));
    $('login-zurueck').addEventListener('click', () => setModus('anmelden'));
    $('setup-neu').addEventListener('click', () => boot());
    $('notfall-ok').addEventListener('change', (e) => { $('notfall-weiter').disabled = !e.target.checked; });
    $('garmin-form').addEventListener('submit', garminSenden);
    $('garmin-spaeter').addEventListener('click', () => { if (state.stand || state.ohne) zeige(null); else window.dash.app.logout(); });
    $('garmin-ohne').addEventListener('click', ohneStarten);
    $('garmin-weg-ok').addEventListener('click', async () => {
      const pw = $('garmin-weg-pw').value, b = $('garmin-weg-ok');
      if (!pw) return msg('garmin-weg-msg', 'Bitte dein Passwort eingeben.', true);
      b.disabled = true;
      try { await api('POST', '/api/konto', { aktion: 'loeschen', passwort: pw }); $('garmin-weg-pw').value = ''; await window.dash.app.geloescht(); }
      catch (e) { msg('garmin-weg-msg', e.message, true); } finally { b.disabled = false; }
    });
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-kopiere]'); if (b) kopiere(b.dataset.kopiere); });
    $('sync-knopf').addEventListener('click', () => { if (state.ohne && !konto.garmin) showGarmin(); else refresh({ kurz: !!(state.stand && Date.now() - Date.parse(state.stand.ganz_at || state.stand.at) < 2 * 3600e3) }); }); // Version 47: frischer Stand → der kurze Abruf (wenige Sekunden)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.status === 'ok') { if (WS.n) nachsenden().catch(() => {}); staleCheck(); } });
    window.addEventListener('offline', () => setOffline(true));
    window.addEventListener('online', () => { // Version 13: Warteschlange zuerst
      const war = state.offline; setOffline(false);
      if (WS.n) nachsenden().then((n) => { if (n && state.status === 'ok') reload().catch(() => {}); }).catch(() => {});
      else if (war && state.status === 'ok') reload().then(staleCheck).catch(() => {});
    });
    setInterval(() => { if (WS.n && !WS.laeuft && konto.uid) nachsenden().catch(() => {}); }, 60000);
    setInterval(() => { if (document.visibilityState === 'visible' && state.status === 'ok' && konto.uid && !state.offline) staleCheck(); }, 60000); // Version 47: solange die App offen ist
    syncUi();
    boot();
    swStart();
  });

  /* ---------- Öffentliche Schnittstelle ---------- */
  window.dash = {
    calc(id, spec) { calcs[id] = spec; },
    data(id) { return compute(id); },
    onData(cb) { listeners.push(cb); if (state.status !== 'loading') emit(); },
    params() { return Object.assign({}, params); },
    setParams(p) {
      Object.keys(p).forEach((k) => { if (p[k] == null) delete params[k]; else params[k] = p[k]; });
      const keep = Object.assign({}, params); delete keep.tag;
      safe(() => localStorage.setItem(LS.params, JSON.stringify(keep)));
      emit();
    },
    setLink(t) { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); },
    app: {
      state, api, toast, refresh, reload, relTime, nachWorkout, staleCheck,
      warteschlange: () => ({ n: WS.n, laeuft: WS.laeuft }), nachsenden, // Version 13
      beispiel: () => (BSP ? Object.assign({}, BSP) : null), // Version 16: läuft der Beispielmodus? (Stufe, Tour-Schritt)
      beispielSetzen(x) { if (!BSP) return; Object.assign(BSP, x || {}); safe(() => sessionStorage.setItem('tf:beispiel', JSON.stringify(BSP))); },
      beispielStarten(x) { safe(() => sessionStorage.setItem('tf:beispiel', JSON.stringify(Object.assign({ schritt: 0 }, x || {})))); location.reload(); },
      beispielEnde,
      // Version 59: Coach-Ansicht – Lage, Athlet wählen, Liste neu holen, Ansicht wechseln (lädt die App neu)
      coach: {
        an: () => COACH.an,
        lage: () => ({ athlet: COACH.athlet, name: COACH.name, ich: COACH.ich, rechte: COACH.rechte ? Object.assign({}, COACH.rechte) : null, seit: COACH.seit, at: COACH.at, fehler: COACH.fehler, liste: (COACH.liste || []).map((x) => Object.assign({}, x)) }),
        waehlen: (uid) => coachLaden(uid),
        async liste() { const L = await api('GET', '/api/data?coach=1'); COACH.liste = Array.isArray(L.athleten) ? L.athleten : []; COACH.ich = L.name || null; emit(); return COACH.liste.map((x) => Object.assign({}, x)); },
        async meinName(n) { const j = await api('POST', '/api/konto', { aktion: 'coach_name', name: n }); COACH.ich = j.name || null; emit(); return COACH.ich; }, // so sehen ihn seine Athleten
        neu: () => coachStart(COACH.athlet),
        async wechseln(rolle) { await api('POST', '/api/konto', { aktion: 'rolle', rolle }); setKonto({ rolle }); location.reload(); },
      },
      // Datensatz lokal ersetzen (nach dem Speichern) und neu rechnen
      patch(name, rows) { datasets[name] = rows; cache = {}; saveCache(); emit(); },
      setRechner(obj) { const vor = liveStand(); state.rechner = obj; if (liveStand() !== vor) cache = {}; saveCache(); },
      /* Version 61: Korrektur einer Einheit (null entfernt sie) – Laufband { band, km, sl, sh }, Kraft { gym, rpe }. Gilt sofort
         in allen Berechnungen; gespeichert wird im Speicher der App. Ältere als 200 Tage fallen heraus, höchstens 150 Einträge. */
      korrektur(id, x) {
        const alt = state.rechner && state.rechner.korrektur && typeof state.rechner.korrektur === 'object' ? state.rechner.korrektur : {};
        const k = Object.assign({}, alt), grenze = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10);
        if (x && typeof x === 'object') k[String(id)] = x; else delete k[String(id)];
        Object.keys(k).forEach((i) => { if (!k[i] || (k[i].d && k[i].d < grenze)) delete k[i]; });
        const ids = Object.keys(k); if (ids.length > 150) ids.sort((a, b) => String(k[a].d || '').localeCompare(String(k[b].d || ''))).slice(0, ids.length - 150).forEach((i) => delete k[i]);
        const r = Object.assign({}, state.rechner || {}); if (Object.keys(k).length) r.korrektur = k; else delete r.korrektur;
        { const vor = liveStand(); state.rechner = r; if (liveStand() !== vor) cache = {}; saveCache(); } emit();
        return api('POST', '/api/rechner', { korrektur: Object.keys(k).length ? k : null });
      },
      setAvatar(url) { state.avatar = url || null; state.etag = null; saveCache(); emit(); }, // eigenes Profilbild (data-URL) oder null
      raw(name) { return name === 'garmin_einheiten' && Array.isArray(datasets[name]) ? compute(name).data : datasets[name]; }, // Version 61: Einheiten korrigiert
      setTheme(t) { safe(() => localStorage.setItem(LS.theme, t === 'light' || t === 'dark' ? t : 'auto')); applyThemePref(); emit(); },
      theme() { const t = safe(() => localStorage.getItem(LS.theme), null); return t === 'light' || t === 'dark' ? t : 'auto'; }, // Version 67: Standard „auto“
      konto() { return Object.assign({}, konto); },
      setKonto(j) { setKonto(j); if (j.garmin) ohneEnde(); syncUi(); emit(); }, // Schlüssel im Profil eingetragen: „ohne Garmin“ endet
      status() { return STATUS ? Object.assign({}, STATUS) : null; },
      anleitung: ANLEITUNG,
      showGarmin, zeigeNotfall,
      pushKonto(set) { if (set) safe(() => localStorage.setItem(LS.pushUid, konto.uid)); return safe(() => localStorage.getItem(LS.pushUid), null) === konto.uid; },
      async logout() {
        if (BSP) return beispielEnde(); // Version 16
        if (WS.n) { await nachsenden().catch(() => 0); if (WS.n) toast(WS.n === 1 ? '1 Änderung ohne Netz ging verloren' : WS.n + ' Änderungen ohne Netz gingen verloren', 6000); } // Version 13
        await rechnerFertig(5000); // Version 70.1: was noch unterwegs ist, gehört diesem Konto
        await pushWeg(true); // Morgen-Push dieses Geräts gehört zum Konto
        try { await api('DELETE', '/api/login'); } catch (e) { /* trotzdem lokal abmelden */ }
        const mail = konto.email;
        vergessen(); emit();
        showLogin({ modus: 'anmelden', msg: 'Abgemeldet.' });
        if (mail) $('login-mail').value = mail;
      },
      // nach dem Löschen des Kontos: nur noch lokal aufräumen
      async geloescht() {
        await pushWeg(false);
        vergessen(); emit();
        await status().catch(() => null);
        showLogin({ modus: 'anmelden', msg: 'Dein Konto und alle Daten sind gelöscht.' });
      },
    },
  };
})();
