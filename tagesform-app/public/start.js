/* Dreiklang · Startseite (Version 10 – neu geordnet in Version 51, aufgeräumt in Version 66)
   Heute zeigt, immer in dieser Reihenfolge:
   1. Was den Tune betrifft – veraltete Daten, Warnungen (Schutzmodus, Überlastung), der Pause-Modus – und den Tune selbst.
      Direkt am Tune hängt der Check-in, solange er fehlt: er macht den Wert genauer.
   2. „Heute“ und „Diese Woche“ (plan.js): was ansteht, was schon war, die sieben Tage.
   3. „Jetzt dran“: was gerade etwas von dir will – Körper-Check, dein Abend, „Heute wichtig“, Nachtragen, Willkommen
      zurück, Schnellstart, Tour, Profil –, als schmale Zeile. Ein Tipp klappt die Karte auf. Höchstens drei Zeilen,
      der Rest liegt hinter „Weitere“.
   4. „Mehr für heute“: alles Übrige in einer Zeile, eingeklappt – in der Reihenfolge der Tageszeit.
   Version 66: Nicht mehr auf Heute stehen Quests und Level (jetzt im Profil unter „Spiel“), die Favoriten samt
   „Startseite anpassen“ und die Kacheln zu den Bereichen – dafür sind die drei Reiter unten da. */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { el, svgIco } = T.ui;
  const q = (s) => document.querySelector('#heute ' + s);

  // Bausteine hinter „Mehr für heute“: Kennung, Name, Symbol, Knoten (Überschrift gehört zu ihrem Inhalt)
  const TEILE = [
    ['kennzahlen', 'Kennzahlen', 'i-gauge', () => [q('#home-facts')]],
    ['wichtig', 'Heute wichtig', 'i-list', () => [q('#home-morgen')]],
    ['koerper', 'Körper-Check', 'i-body', () => [q('#home-koerper')]], // Version 24: abends „jetzt dran“, bis er notiert ist
    ['abend', 'Dein Abend', 'i-moon', () => [q('#home-abend')]],
    ['mittag', 'Nachmittagstief', 'i-coffee', () => [q('#home-mittag')]],
    ['notiert', 'Wasser, Protein & Koffein', 'i-glass', () => [q('#home-notiert')]],
    ['hinweise', 'Tipps & Wissen für heute', 'i-book', () => [q('#home-hinweise2')]],
    ['rueckblick', 'Rückblicke', 'i-karten', () => [q('#home-rueckblick')]],
    ['erkenntnisse', 'Was deine Daten sagen', 'i-muster', () => [q('#erkenntnisse-heute-titel'), q('#erkenntnisse-heute')]],
  ];
  const NAME = Object.fromEntries(TEILE.map((t) => [t[0], t]));
  const OBEN = ['#home-partner-leiste', '#home-datenstand', '#home-hinweise', '#home-pause', '#home-hero']; // Version 68: die Partner ganz oben, klein · was den Tune betrifft – und der Tune
  const KERN = ['#home-coach', '#home-kern']; // ein neuer Tipp vom Coach, dann „Heute“ und „Diese Woche“ (#home-plan, #home-woche) – am Laptop nebeneinander
  const ABLAUF = ['#home-nachher', '#home-montag']; // Version 67: nach dem Check-in – der Check nach der Einheit und der Wochenrückblick (ablauf.js)
  const JAHR = ['#home-liste', '#home-letzte', '#home-extra']; // Version 69: nach „Heute“ und „Diese Woche“ – Checkliste, letzte Einheit, Gewicht und Makros (jahr.js)
  // feste Hinweise, die nur da sind, wenn sie etwas wollen: Kennung, Name, Symbol, Knoten, Unterzeile
  const HINWEIS = [
    ['zurueck', 'Willkommen zurück', 'i-sun', '#home-zurueck', 'Sanft wieder einsteigen?'],
    ['nachtrag', 'Gestern nachtragen', 'i-clock', '#home-nachtrag', 'Bis 12 Uhr – Serie und Statistik bleiben ganz'],
    ['schnell', 'Schnellstart', 'i-play', '#home-schnell', 'Zu deiner gewohnten Zeit'],
    ['tutorial', 'Geführte Tour', 'i-book', '#home-tutorial', 'Die App in ein paar Minuten erklärt'],
  ];
  const DRAN_SUB = { wichtig: 'Deine Punkte von gestern Abend', koerper: 'Wie fühlt sich dein Körper an?', abend: 'Tagesabschluss in zwei Minuten', hinweise: 'Dein Experiment läuft' };
  const BANNER = ['#checkin-banner', '#profil-banner', '#home-zyklus', '#home-partner']; // schon Zeilen: führen direkt zu ihrer Seite
  const MAX_DRAN = 3;
  // Reihenfolge je Tageszeit – für „Jetzt dran“ und für das, was hinter „Mehr“ liegt
  const ZEIT = {
    morgen: ['wichtig', 'kennzahlen', 'notiert', 'koerper', 'hinweise', 'rueckblick', 'erkenntnisse', 'mittag', 'abend'],
    tag: ['wichtig', 'mittag', 'kennzahlen', 'koerper', 'notiert', 'hinweise', 'rueckblick', 'erkenntnisse', 'abend'],
    abend: ['koerper', 'abend', 'wichtig', 'kennzahlen', 'notiert', 'rueckblick', 'hinweise', 'erkenntnisse', 'mittag'], // Version 24: Körper-Check vor dem Abend
  };
  // Version 19: Der Abend beginnt drei Stunden vor deiner eigenen Bettzeit (Profil → Schlaf & Abend), sonst um 19 Uhr
  const abendAb = () => { try { return window.tfTageslauf && tfTageslauf.abendAb ? tfTageslauf.abendAb() : 19 * 60; } catch (e) { return 19 * 60; } };
  const tageszeit = (d) => { const x = d || new Date(), h = x.getHours(), m = h * 60 + x.getMinutes(); return m >= abendAb() || h < 4 ? 'abend' : h < 11 ? 'morgen' : 'tag'; };

  let offen = false; // „Mehr für heute“ aufgeklappt (bis zum nächsten Öffnen der App)
  let aufDran = null, mehrDran = false; // welche Zeile unter „Jetzt dran“ offen ist · ob „Weitere“ aufgeklappt ist
  let verlassen = false; // Heute wurde verlassen – beim Zurückkommen klappt eine erledigte Karte zu
  const JETZT = ['wichtig', 'abend']; // gibt es nur, wenn sie gerade dran sind (das Nachmittagstief ist ein Angebot, kein Termin – es liegt unter „Mehr“)
  const ZEILEN = new Map(); // die Zeilen bleiben dieselben Knoten – Fokus und Tastatur springen nicht

  function dranZeile(id, name, icon, sub) {
    let b = ZEILEN.get(id);
    if (!b) {
      b = el('button', { type: 'button', class: 'tf-card tf-banner tf-dran', 'data-dran': id },
        el('span', { class: 'tf-badge' }, svgIco(icon)), el('span', { class: 'tf-banner-t' }, el('b'), el('small')), svgIco('i-chev'));
      b.lastChild.classList.add('tf-chev');
      b.addEventListener('click', () => {
        aufDran = aufDran === id ? null : id; ordnen();
        if (aufDran) requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
      });
      ZEILEN.set(id, b);
    }
    b.querySelector('b').textContent = name;
    const s = b.querySelector('small'); s.textContent = sub || ''; s.hidden = !sub;
    b.setAttribute('aria-expanded', String(aufDran === id));
    return b;
  }

  function ordnen() {
    const sec = document.getElementById('heute'); if (!sec) return;
    const zeit = tageszeit();
    sec.dataset.tageszeit = zeit;
    const reihe = ZEIT[zeit];
    const knoten = (id) => (NAME[id] ? NAME[id][3]() : []).filter(Boolean); // Version 67: unbekannte Teile (z. B. das alte „Dein Tag“) still überspringen
    const voll = (n) => !!n && !n.hidden && (n.childElementCount > 0 || n.matches('button, nav, h2'));
    const bekannt = new Set();
    OBEN.concat(KERN, ABLAUF, JAHR, BANNER, HINWEIS.map((h) => h[3])).forEach((s) => { const n = q(s); if (n) bekannt.add(n); });
    TEILE.forEach((t) => knoten(t[0]).forEach((n) => bekannt.add(n)));
    ZEILEN.forEach((b) => bekannt.add(b));
    let trenner = sec.querySelector('.tf-start-alle'), weitere = sec.querySelector('.tf-dran-mehr');
    if (!trenner) trenner = el('div', { class: 'tf-start-alle' });
    if (!weitere) { weitere = el('button', { type: 'button', class: 'tf-gym-link tf-dran-mehr' }); weitere.addEventListener('click', () => { mehrDran = !mehrDran; ordnen(); }); }
    const fremd = [...sec.children].filter((n) => !bekannt.has(n) && n !== trenner && n !== weitere);
    // „Jetzt dran“: was nur zu dieser Tageszeit da ist, feste Hinweise und das Profil – der Check-in hängt am Tune
    const dranJetzt = (id) => JETZT.includes(id) || knoten(id).some((n) => n.querySelector('#karte-exp-heute, .tf-jetzt, .tf-zeile-ank')); // laufendes Experiment und Renn-Ankündigung (7, 2, 1 Tag vorher) zählen auch
    if (verlassen) { verlassen = false; if (aufDran && NAME[aufDran] && !dranJetzt(aufDran)) aufDran = null; } // zurück auf Heute: Erledigtes klappt zu
    // Eine offene Zeile bleibt, auch wenn ihre Karte gerade erledigt wurde (Körper-Check notiert) – sie verschwindet nicht unter dem Finger
    const istJetzt = (id) => knoten(id).some(voll) && (dranJetzt(id) || id === aufDran);
    const dran = []; // { id, zeile, karten }
    const fest = (h) => { const n = q(h[3]); if (voll(n)) dran.push({ id: h[0], zeile: dranZeile(h[0], h[1], h[2], h[4]), karten: [n] }); };
    const ank = (id) => { const a = knoten(id).map((n) => n.querySelector('.tf-zeile-ank b')).find(Boolean); return a ? a.textContent : null; }; // die Ankündigung selbst ist die Unterzeile
    const teil = (id) => dran.push({ id, zeile: dranZeile(id, NAME[id][1], NAME[id][2], ank(id) || DRAN_SUB[id]), karten: knoten(id) });
    const jetztIds = reihe.filter(istJetzt);
    jetztIds.forEach(teil); HINWEIS.forEach(fest);
    ['#home-partner', '#home-zyklus'].forEach((s) => { const n = q(s); if (n && !n.hidden) dran.push({ zeile: n, karten: [] }); }); // Version 63: eigene Zeilen, führen direkt zu ihrer Seite
    const profil = q('#profil-banner'); if (profil && !profil.hidden) dran.push({ zeile: profil, karten: [] });
    if (aufDran && !dran.some((d) => d.id === aufDran)) aufDran = null; // die Karte ist erledigt oder weg
    const zeigen = mehrDran || dran.length <= MAX_DRAN ? dran : dran.slice(0, MAX_DRAN - 1).concat(dran.filter((d, i) => i >= MAX_DRAN - 1 && d.id && d.id === aufDran));
    const rest = dran.filter((d) => !zeigen.includes(d));
    weitere.textContent = mehrDran ? 'Weniger anzeigen' : rest.length === 1 ? 'Eine weitere' : rest.length + ' weitere';
    weitere.setAttribute('aria-expanded', String(mehrDran));
    // „Mehr für heute“: alles Übrige liegt eingeklappt in einer Zeile (Version 20) – die Unterzeile sagt, was darunter liegt
    trenner.replaceChildren();
    const zu = reihe.filter((id) => !jetztIds.includes(id)).filter((id) => knoten(id).some(voll));
    if (zu.length) {
      const namen = zu.map((id) => NAME[id][1]), sub = namen.slice(0, 2).concat(namen.length > 2 ? [(namen.length - 2) + ' weitere'] : []).join(' · ');
      const b = el('button', { type: 'button', class: 'tf-start-alle-b', id: 'mehr-heute', 'aria-expanded': String(offen) }, el('span', { class: 'tf-start-alle-t' }, el('b', { text: offen ? 'Weniger anzeigen' : 'Mehr für heute' }), offen ? null : el('small', { text: sub })), svgIco('i-chev'));
      b.addEventListener('click', () => { offen = !offen; ordnen(); if (offen) b.scrollIntoView({ block: 'start', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      trenner.appendChild(b);
    }
    // neu aufbauen: oben · Tune · Check-in · Heute · Diese Woche · jetzt dran · Mehr · Fremdes
    // Klassen nur anfassen, wenn sich etwas ändert – jedes Schreiben weckt sonst den Beobachter unten (Dauerschleife)
    const klasse = (n, k, an) => { if (n.classList.contains(k) !== an) n.classList.toggle(k, an); };
    const folge = [], zuKlasse = (n, an) => klasse(n, 'tf-start-zu', an);
    OBEN.forEach((s) => { const n = q(s); if (n) folge.push(n); });
    const ck = q('#checkin-banner'); if (ck) folge.push(ck);
    ABLAUF.forEach((s) => { const n = q(s); if (n) folge.push(n); });
    KERN.forEach((s) => { const n = q(s); if (n) folge.push(n); });
    JAHR.forEach((s) => { const n = q(s); if (n) folge.push(n); });
    zeigen.forEach((d) => { klasse(d.zeile, 'tf-start-zu', false); folge.push(d.zeile); d.karten.forEach((n) => { zuKlasse(n, d.id !== aufDran); folge.push(n); }); });
    if (rest.length || (mehrDran && dran.length > MAX_DRAN)) folge.push(weitere);
    rest.forEach((d) => { klasse(d.zeile, 'tf-start-zu', true); folge.push(d.zeile); d.karten.forEach((n) => { zuKlasse(n, true); folge.push(n); }); });
    ZEILEN.forEach((b, id) => { if (!dran.some((d) => d.id === id)) b.remove(); }); // Zeilen ohne Karte verschwinden
    BANNER.concat(HINWEIS.map((h) => h[3])).forEach((s) => { const n = q(s); if (n && !folge.includes(n)) folge.push(n); }); // leer oder ausgeblendet – bleiben an ihrem Platz im Dokument
    if (zu.length) folge.push(trenner);
    reihe.filter((id) => !jetztIds.includes(id)).forEach((id) => knoten(id).forEach((n) => { zuKlasse(n, !offen); folge.push(n); }));
    fremd.forEach((n) => folge.push(n));
    // nur umhängen, was nicht schon an der richtigen Stelle steht (Fokus und Scroll bleiben ruhig)
    let vor = null;
    folge.forEach((n) => { const soll = vor ? vor.nextSibling : sec.firstChild; if (n !== soll) sec.insertBefore(n, soll); vor = n; });
    if (!folge.includes(weitere)) weitere.remove();
    if (!folge.includes(trenner)) trenner.remove();
    beobachten(sec);
    if (waechter) waechter.takeRecords(); // was dieses Ordnen selbst geändert hat, ist kein Anlass, noch einmal zu ordnen
  }
  /* Karten kommen und gehen, ohne dass Heute neu gezeichnet wird (Körper-Check notiert, Abend ausgeblendet, Nachmittagstief
     weggeklickt). Dann zieht die Zeile mit: ein Beobachter ordnet neu, sobald sich der Inhalt einer Karte ändert. */
  let waechter = null, wartet = false;
  function beobachten(sec) {
    if (waechter || typeof MutationObserver !== 'function') return;
    waechter = new MutationObserver(() => {
      if (wartet) return; wartet = true;
      requestAnimationFrame(() => { wartet = false; if (!T.tab || T.tab() === 'heute') ordnen(); });
    });
    HINWEIS.map((h) => h[3]).concat(['#home-morgen', '#home-koerper', '#home-abend', '#home-mittag', '#home-hinweise2']).forEach((s) => { const n = sec.querySelector(s); if (n) waechter.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); });
    BANNER.forEach((s) => { const n = sec.querySelector(s); if (n) waechter.observe(n, { attributes: true, attributeFilter: ['hidden'] }); });
  }

  // zur vollen Stunde neu ordnen, wenn die Tageszeit wechselt (App bleibt oft lange offen)
  let zuletzt = tageszeit();
  setInterval(() => { const z = tageszeit(); if (z !== zuletzt) { zuletzt = z; aufDran = null; if (T.tab && T.tab() === 'heute') T.neu(); } }, 60 * 1000);

  /* ---------- Seitenleiste am Laptop (Version 15) ----------
     Oben die Marke, darunter die drei Bereiche. Unten die Tage bis zu deinem Rennen, wo du im Plan stehst (der Punkt in
     der Signalfarbe bist du, heute) und dein Nordstern – die eine Zahl, auf die du hinarbeitest (FTP, sonst Fitness-Alter,
     sonst Tune). Ganz unten die Verbindung. Version 66: Ziffern in der Schrift der App statt der Punkt-Matrix. */
  const DATUM = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const sicherS = (fn) => { try { return fn(); } catch (e) { return null; } };
  function seitenleiste() {
    const d = document.getElementById('seite-datum'); if (d) d.textContent = DATUM.format(new Date());
    const v = document.getElementById('seite-verbindung'), ohne = !!(T.ohne && T.ohne());
    if (v) v.replaceChildren(el('i', { class: 'tf-seite-punkt' + (ohne ? '' : ' an'), 'aria-hidden': 'true' }), el('span', null, el('b', { text: ohne ? 'Ohne Garmin' : 'Garmin verbunden' }), el('small', { text: 'Nur für dich sichtbar' })));
    const n = document.getElementById('nordstern'); if (!n) return;
    const a = (T.ui.rowsOf('athlet') || [])[0] || {}, FA = T.ui.rowsOf('fitness_alter'), fa = FA && FA[FA.length - 1];
    let wert = null, u = '', sub = '';
    if (a.ftp_ref_w && (!window.tfAlltag || !tfAlltag.modus || tfAlltag.modus() !== 'alltag')) { wert = String(Math.round(a.ftp_ref_w)); u = 'W'; sub = 'Schwellenleistung (FTP)'; }
    else if (fa && fa.status === 'ok' && fa.fitness_alter != null) { wert = String(Math.round(fa.fitness_alter)); u = 'Jahre'; sub = 'Fitness-Alter'; }
    else { const h = (T.ui.rowsOf('heute') || [])[0]; if (h && h.score != null) { wert = String(h.score); u = '%'; sub = 'Tune heute'; } }
    const sz = (T.ui.rowsOf('saison') || [])[0];
    const renn = sz && sz.ziel_tage != null && sz.ziel_tage >= 0 ? { tage: sz.ziel_tage, name: sz.ziel_name, datum: sz.ziel_datum_txt }
      : sz && sz.naechstes && sz.naechstes.in_tagen >= 0 ? { tage: sz.naechstes.in_tagen, name: sz.naechstes.name, datum: sz.naechstes.datum_txt } : null;
    n.hidden = !wert && !renn;
    if (n.hidden) return;
    const teile = [];
    if (renn) {
      const tage = Math.round(renn.tage);
      teile.push(el('div', { class: 'tf-tafel-kopf' }, el('span', { text: renn.name || 'Dein Rennen' }), el('small', { text: renn.datum || '' })),
        el('div', { class: 'tf-tafel-z', role: 'img', 'aria-label': (renn.name || 'Rennen') + ': noch ' + tage + (tage === 1 ? ' Tag' : ' Tage') }, el('b', { class: 'num', text: String(tage) }), el('small', { text: tage === 0 ? 'Renntag' : tage === 1 ? 'Tag' : 'Tage' })));
      const I = window.tfPlan && tfPlan.info ? sicherS(() => tfPlan.info()) : null;
      if (I && I.woche && I.N && I.start) {
        const tg = (Date.parse(T.ui.localDate() + 'T12:00:00Z') - Date.parse(I.start + 'T12:00:00Z')) / 864e5, anteil = Math.max(0, Math.min(1, tg / (I.N * 7)));
        const spur = el('div', { class: 'tf-tafel-spur', role: 'img', 'aria-label': 'Plan: Woche ' + I.woche + ' von ' + I.N }, el('i', { class: 'fort' }), el('i', { class: 'du' }));
        spur.style.setProperty('--anteil', (anteil * 100).toFixed(1) + '%');
        teile.push(spur, el('small', { class: 'tf-tafel-u', text: 'Woche ' + I.woche + ' von ' + I.N + (I.phase ? ' · ' + I.phase : '') }));
      }
    }
    if (wert) teile.push(el('div', { class: 'tf-tafel-ns' + (renn ? '' : ' allein') }, el('span', { class: 'tf-tafel-nst' }, el('span', { text: 'Nordstern' }), el('small', { text: sub === 'Schwellenleistung (FTP)' ? 'FTP' : sub })),
      el('span', { class: 'tf-tafel-nsz', role: 'img', 'aria-label': sub + ': ' + wert + ' ' + u }, el('b', { class: 'num', text: wert }), el('small', { text: u }))));
    n.replaceChildren(...teile);
  }
  T.zusatz('heute', ordnen);
  T.zusatz('*', seitenleiste);
  T.zusatz('*', (seite) => { if (seite !== 'heute') verlassen = true; }); // jede andere Seite zählt als „Heute verlassen“
  function aufklappen(n) { // Version 20: ein Element hinter „Mehr für heute“ sichtbar machen (Tour, Links) – true, wenn geöffnet wurde
    const zu = n && n.closest ? n.closest('#heute .tf-start-zu') : null; if (!zu) return false;
    const z = zu.previousElementSibling && zu.previousElementSibling.matches('.tf-dran[data-dran]') ? zu.previousElementSibling : null; // Version 51: die Karte hängt an einer Zeile unter „Jetzt dran“
    if (z) { if (z.classList.contains('tf-start-zu')) mehrDran = true; aufDran = z.dataset.dran; ordnen(); return true; }
    if (offen) return false;
    offen = true; ordnen(); return true;
  }
  window.tfStart = { ordnen, tageszeit, aufklappen };
})();
