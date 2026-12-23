/* Dreiklang · Bedienungshilfen (Version 19)
   Vier Ansichten: Standard, Weniger Text, Größere Schrift sowie Groß und einfach (größere Schrift und weniger Text).
   · Schriftgröße: Faktor --tf-fs am Wurzelelement (1 · 1,15 · 1,3). Jede Schriftgröße in styles.css rechnet damit;
     Diagramm-Beschriftungen wachsen höchstens um 10 %, die untere Leiste um 15 %.
   · Weniger Text: Klasse tf-kurz am Wurzelelement – Erklärungen, Quellen und Feld-Hinweise sind ausgeblendet,
     Erkenntnisse zeigen nur ihren Titel (Antippen klappt den Text auf), „Abschalten“ am Abend ist zugeklappt.
   Gespeichert nur auf diesem Gerät (localStorage tf:bedienung = { s, k }); index.html wendet es schon vor dem ersten Bild an.
   Version 66: Hier wohnen auch die „Ebenen“ – eingeklappte Karten auf Detailseiten (siehe unten). */
(function () {
  'use strict';
  const T = window.tfApp;
  if (!T) return;
  const { $, el } = T.ui;
  const SCHLUESSEL = 'tf:bedienung', GROESSEN = [1, 1.15, 1.3];
  function lesen() {
    try { const o = JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') || {}; return { s: GROESSEN.includes(o.s) ? o.s : 1, k: o.k === 1 ? 1 : 0 }; } catch (e) { return { s: 1, k: 0 }; }
  }
  // Version 68: „Standard“ heißt auf dem iPhone: so groß wie dort eingestellt (frueh.js → tfSystemSchrift)
  const system = () => (typeof window.tfSystemSchrift === 'function' ? window.tfSystemSchrift() : 1);
  function anwenden(o) {
    const r = document.documentElement, f = o.s > 1 ? o.s : system();
    if (f !== 1) r.style.setProperty('--tf-fs', String(f)); else r.style.removeProperty('--tf-fs');
    r.classList.toggle('tf-kurz', o.k === 1);
    r.dataset.schrift = f >= 1.3 ? 'sehr-gross' : f >= 1.1 ? 'gross' : 'standard';
  }
  // Wer die Textgröße am iPhone ändert und zurückkommt, sieht sie gleich in Dreiklang
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const o = lesen(); if (o.s > 1) return;
    const vorher = document.documentElement.style.getPropertyValue('--tf-fs') || '1'; anwenden(o);
    if ((document.documentElement.style.getPropertyValue('--tf-fs') || '1') !== vorher) T.neu();
  });
  function speichern(o) {
    try {
      if (o.s === 1 && !o.k) localStorage.removeItem(SCHLUESSEL);
      else localStorage.setItem(SCHLUESSEL, JSON.stringify({ s: o.s, k: o.k ? 1 : 0 }));
    } catch (e) { /* ohne Speicher gilt es bis zum Neuladen */ }
    anwenden(o);
    T.neu(); // Seiten und Diagramme mit der neuen Größe zeichnen
  }
  const ANSICHTEN = [
    { id: 'standard', name: 'Standard', sub: system() !== 1 || /iPhone|iPad/.test(navigator.userAgent) ? 'Alles mit Erklärungen und Quellen, Schrift wie am iPhone' : 'Alles mit Erklärungen und Quellen', s: 1, k: 0 },
    { id: 'kurz', name: 'Weniger Text', sub: 'Nur das Wichtigste, Erklärungen zum Antippen', s: 1, k: 1 },
    { id: 'gross', name: 'Größere Schrift', sub: 'Alles etwas größer, mit allen Erklärungen', s: 1.15, k: 0 },
    { id: 'einfach', name: 'Groß und einfach', sub: 'Größere Schrift und weniger Text – gut lesbar, auch ohne Brille', s: 1.15, k: 1 },
  ];
  const ansicht = (o) => ANSICHTEN.find((a) => (a.s > 1) === (o.s > 1) && a.k === o.k) || ANSICHTEN[0];
  function name() { const o = lesen(); return ansicht(o).name + (o.s >= 1.3 ? ', sehr groß' : ''); }

  function render() {
    const box = $('#bedienung-box'); if (!box) return;
    const o = lesen(), akt = ansicht(o);
    const liste = el('div', { class: 'tf-bh-liste', role: 'radiogroup', 'aria-label': 'Ansicht' }, ...ANSICHTEN.map((a) => {
      const b = el('button', { type: 'button', role: 'radio', class: 'tf-bh-wahl', 'aria-checked': String(a.id === akt.id), 'data-ansicht': a.id },
        el('span', { class: 'tf-bh-punkt', 'aria-hidden': 'true' }),
        el('span', { class: 'tf-bh-t' }, el('b', { text: a.name }), el('small', { text: a.sub })));
      b.addEventListener('click', () => { speichern({ s: a.s > 1 ? (o.s > 1 ? o.s : a.s) : 1, k: a.k }); render(); });
      return b;
    }));
    const teile = [liste];
    if (o.s > 1) {
      const seg = el('div', { class: 'tf-seg', role: 'group', 'aria-label': 'Schriftgröße' });
      [[1.15, 'Groß'], [1.3, 'Sehr groß']].forEach(([v, t]) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(o.s === v) }, t);
        b.addEventListener('click', () => { speichern({ s: v, k: o.k }); render(); });
        seg.appendChild(b);
      });
      teile.push(el('div', { class: 'tf-field tf-bh-groesse' }, el('span', { text: 'Schriftgröße' }), seg));
    }
    box.replaceChildren(...teile);
  }

  // Weniger Text: Erkenntnisse zeigen nur den Titel – Antippen klappt den Text auf und wieder zu
  document.addEventListener('click', (e) => {
    if (!document.documentElement.classList.contains('tf-kurz') || !e.target.closest) return;
    const k = e.target.closest('.tf-insight');
    if (!k || e.target.closest('a, button, input, textarea, select')) return;
    k.classList.toggle('tf-auf');
  });

  /* ---------- Ebenen (Version 66) ----------
     Jede Detailseite zeigt zuerst das Wichtigste: die erste Karte steht offen, die weiteren eingeklappt darunter –
     Titel und ein Satz, ein Tipp klappt sie auf. So bleibt jede Seite kurz, und nichts geht verloren.
     · Welche Seiten: alle mit Karten, außer Übersichten, Einstellungen und Nachschlage-Seiten (E_AUS).
     · Wie viele Karten offen bleiben: eine – außer, die Seite steht in E_OFFEN (0 = alle eingeklappt, z. B. Werkzeuge).
       Eine Karte mit data-ebene="offen" bleibt immer offen und wird nicht mitgezählt (z. B. „Alle Einheiten“ im Trainingsbuch).
     · Was du auf- oder zuklappst, merkt sich dieses Gerät je Seite und Karte (localStorage tf:ebenen).
     · Eingeklappt behält die Karte ihre Breite (der Inhalt ist nur abgeschnitten und unsichtbar) – Diagramme, die beim
       Zeichnen ihre Breite messen, stimmen deshalb auch nach dem Aufklappen.
     · Wer zu einer Karte springt (Tour, „zu den Bedingungen“, eine Zeile in einer Liste), steht nie vor einer zugeklappten
       Karte: vor dem Scrollen klappt sie auf. Beim Drucken (Bericht, Race Card) sind alle Karten offen. */
  const E_AUS = new Set(['heute', 'training-hub', 'gesundheit-hub', 'profil-hub', 'einheit', 'trends', 'profil', 'wissen', 'methodik', 'tutorial', 'neues', 'quellen', 'woche', 'material', 'partner', 'coach', 'coach-athleten', 'coach-tipps', 'coach-teilen', 'ohne-daten']);
  const E_OFFEN = { werkzeuge: 0, rennen: 0, renntag: 0, plan: 0, bibliothek: 0, gym: 2, regeneration: 2 };
  const E_SCHLUESSEL = 'tf:ebenen';
  let E_MERK = {};
  const E_JETZT = new Set(); // für einen Sprung geöffnet (Tour, „zu den Bedingungen“): bleibt in dieser Sitzung offen, auch wenn die Seite die Karte neu zeichnet – gemerkt wird das nicht
  try { const o = JSON.parse(localStorage.getItem(E_SCHLUESSEL) || '{}'); if (o && typeof o === 'object') E_MERK = o; } catch (e) { E_MERK = {}; }
  const eKopf = (c) => { const h = c.firstElementChild; return h && h.classList.contains('tf-card-head') && h.querySelector('h2') ? h : null; };
  const eKey = (c) => { const pg = c.closest('.tf-page'), h = eKopf(c); return (pg ? pg.id : '') + '|' + (c.id || (h ? h.querySelector('h2').textContent.trim() : '')); };
  function eSetzen(c, auf, merken) {
    const h = eKopf(c); if (!h) return;
    if (c.classList.contains('tf-zu') === auf) c.classList.toggle('tf-zu', !auf);
    if (h.getAttribute('aria-expanded') !== String(auf)) h.setAttribute('aria-expanded', String(auf));
    if (merken) { E_JETZT.delete(eKey(c)); E_MERK[eKey(c)] = auf ? 1 : 0; try { localStorage.setItem(E_SCHLUESSEL, JSON.stringify(E_MERK)); } catch (e) { /* gilt bis zum Neuladen */ } }
  }
  function eEinrichten(c) {
    const h = eKopf(c);
    if (!c.classList.contains('tf-ebene')) c.classList.add('tf-ebene');
    if (h.dataset.ebene) return;
    h.dataset.ebene = '1'; h.setAttribute('role', 'button'); h.tabIndex = 0;
    const p = T.ui.svgIco('i-chev'); p.classList.add('tf-ebene-p'); p.setAttribute('aria-hidden', 'true'); h.appendChild(p);
    const um = () => eSetzen(c, c.classList.contains('tf-zu'), true);
    h.addEventListener('click', (e) => { if (e.target.closest('button, a, input, select, label, summary')) return; e.stopPropagation(); um(); });
    h.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === h) { e.preventDefault(); um(); } });
  }
  function ebenen() {
    const pg = document.querySelector('.tf-page:not([hidden])'); if (!pg || E_AUS.has(pg.id)) return;
    const n = E_OFFEN[pg.id] == null ? 1 : E_OFFEN[pg.id];
    let i = 0;
    pg.querySelectorAll('.tf-card').forEach((c) => {
      if (!eKopf(c) || c.dataset.ebene === 'offen' || c.matches('button, a') || c.parentElement.closest('.tf-card') || !c.getClientRects().length) return;
      const key = eKey(c), soll = E_JETZT.has(key) || (key in E_MERK ? !!E_MERK[key] : i < n);
      i++;
      eEinrichten(c);
      if (!c.dataset.ebeneStand || c.dataset.ebeneStand !== key) { c.dataset.ebeneStand = key; eSetzen(c, soll, false); } // neu gezeichnete Karte: gemerkter Stand, sonst der Standard der Seite
    });
  }
  // nach jedem Zeichnen und wenn eine Seite ihre Karten selbst neu aufbaut (Antippen eines Knopfes, neue Daten)
  let eWartet = false;
  const eBald = () => { if (eWartet) return; eWartet = true; requestAnimationFrame(() => { eWartet = false; ebenen(); }); };
  T.zusatz('*', () => { ebenen(); eBald(); }); // Version 70: gleich beim Zeichnen – sonst stand die Seite einen Augenblick lang ganz offen da und schob alles darunter weg
  { const m = document.getElementById('hauptinhalt'); if (m && typeof MutationObserver === 'function') new MutationObserver(eBald).observe(m, { childList: true, subtree: true }); }
  // Vor einem Sprung: erst den Stand der Seite herstellen (sonst klappt die Karte gleich danach wieder zu), dann die Karte öffnen
  function aufklappen(n) {
    if (!n || !n.closest || !n.closest('#hauptinhalt .tf-page:not([hidden])')) return false;
    if (eWartet) ebenen();
    const c = n.closest('.tf-card.tf-zu'); if (!c) return false;
    E_JETZT.add(eKey(c)); eSetzen(c, true, false);
    return true;
  }
  { const alt = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { aufklappen(this); return alt.apply(this, a); }; }

  anwenden(lesen());
  T.zusatz('profil', render);
  window.tfBedienung = { lesen, name, ANSICHTEN, setzen: (o) => { speichern(Object.assign(lesen(), o)); render(); }, ebenen, aufklappen };
})();
