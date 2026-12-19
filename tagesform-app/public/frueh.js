/* Dreiklang · vor dem ersten Bild – für die App und die Datenschutz-Seite
   Version 19: Bedienungshilfen (Schriftgröße, weniger Text) – nur auf diesem Gerät gespeichert.
   Version 28: aus den Seiten hierher, damit die Content-Security-Policy keine eingebetteten Skripte erlauben muss:
   hell oder dunkel schon vor dem ersten Bild, dazu die Datenschutz-Seite (Sprache, Angaben zum Anbieter). */
/* Version 67: Hell oder Dunkel folgt dem iPhone (wie jede App dort). Gespeichert ist „light“, „dark“ oder „auto“; ohne Wahl
   gilt „auto“. Am <html> steht immer die fertige Antwort (light oder dark) – die Stile fragen das Gerät nicht selbst. */
var tfDunkel = true;
try { var tfT = localStorage.getItem('tf:theme'); tfDunkel = tfT === 'light' ? false : tfT === 'dark' ? true : !(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches); } catch (e) { /* ohne Speicher: wie das Gerät */ tfDunkel = !(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches); }
document.documentElement.dataset.theme = tfDunkel ? 'dark' : 'light';
/* Version 69: ein Stil (Glass, Calm, Editorial, Night, Kinetic) und deine Farben schon vor dem ersten Bild – der Stil legt
   hell oder dunkel fest (Glass und Night dunkel, die anderen hell). Gespeichert von jahr.js unter tf:stil. */
var tfMeta = null;
try {
  var tfSt = JSON.parse(localStorage.getItem('tf:stil') || 'null'), tfR0 = document.documentElement, tfSD = { glass: '#0b1118', night: '#121314' }, tfSH = { calm: '#F5F3EF', editorial: '#F5F3EF', kinetic: '#FFFFFF' };
  if (tfSt && (tfSD[tfSt.s] || tfSH[tfSt.s])) { tfR0.dataset.stil = tfSt.s; tfDunkel = !!tfSD[tfSt.s]; tfR0.dataset.theme = tfDunkel ? 'dark' : 'light'; tfMeta = tfSD[tfSt.s] || tfSH[tfSt.s]; }
  if (tfSt && /^#[0-9a-fA-F]{6}$/.test(tfSt.ak || '')) { tfR0.style.setProperty('--tf-j-akzent', tfSt.ak); tfR0.dataset.farbe = '1'; if (/^#[0-9a-fA-F]{6}$/.test(tfSt.kt || '')) tfR0.style.setProperty('--tf-j-knopf-t', tfSt.kt); }
  if (tfSt && /^#[0-9a-fA-F]{6}$/.test(tfSt.ak2 || '')) tfR0.style.setProperty('--tf-j-akzent2', tfSt.ak2);
} catch (e) { /* ohne Speicher: Standard */ }
(function () { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', tfMeta || (tfDunkel ? '#000000' : '#f2f2f7')); })();
/* Version 68: Schrift wie am iPhone – „Standard“ folgt der Textgröße aus Einstellungen → Anzeige & Helligkeit (Dynamic Type).
   Gemessen an der Systemschrift für Fließtext (-apple-system-body, 17 pt in der Grundeinstellung); der Faktor bleibt zwischen
   0,88 und 1,35, damit jede Seite lesbar und bedienbar bleibt. Nur auf iPhone und iPad – anderswo gibt es diese Angabe nicht. */
function tfSystemSchrift() {
  try {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios || !(window.CSS && window.CSS.supports && window.CSS.supports('font', '-apple-system-body'))) return 1;
    var p = document.createElement('span'); p.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden;pointer-events:none';
    if (!p.style.font && (p.style.cssText || '').indexOf('apple-system-body') < 0) return 1; // die Angabe nicht angenommen – dann nichts messen (sonst stünde da die Grundschrift)
    (document.body || document.documentElement).appendChild(p);
    var px = parseFloat(getComputedStyle(p).fontSize); p.parentNode.removeChild(p);
    if (!(px > 0)) return 1;
    var f = Math.round(Math.min(1.35, Math.max(0.88, px / 17)) * 100) / 100;
    return Math.abs(f - 1) < 0.03 ? 1 : f;
  } catch (e) { return 1; }
}
try { var tfB = JSON.parse(localStorage.getItem('tf:bedienung') || '{}'), tfR = document.documentElement, tfS = tfB.s === 1.15 || tfB.s === 1.3 ? tfB.s : tfSystemSchrift(); if (tfS !== 1) { tfR.style.setProperty('--tf-fs', String(tfS)); tfR.dataset.schrift = tfS >= 1.3 ? 'sehr-gross' : tfS >= 1.1 ? 'gross' : 'standard'; } if (tfB.k === 1) tfR.classList.add('tf-kurz'); } catch (e) { /* ohne Speicher: Standard */ }
if (document.documentElement.dataset.seite === 'datenschutz') document.addEventListener('DOMContentLoaded', function () {
  var TEXT = {
    de: { laden: 'Angaben zum Anbieter konnten gerade nicht geladen werden – bitte später noch einmal öffnen.', fehlt: 'Der Anbieter hat seine Angaben noch nicht hinterlegt.', mail: 'E-Mail: ' },
    en: { laden: 'The provider details could not be loaded right now – please try again later.', fehlt: 'The provider has not entered their details yet.', mail: 'Email: ' },
  };
  var sprache = 'de', daten = null, fehler = false;
  try { var s = localStorage.getItem('tf:sprache-datenschutz'); if (s === 'de' || s === 'en') sprache = s; else if (!/^de\b/i.test(navigator.language || 'de')) sprache = 'en'; } catch (e) { /* ohne Speicher: Gerätesprache */ }
  if (/[?&]lang=en\b/.test(location.search)) sprache = 'en';
  if (/[?&]lang=de\b/.test(location.search)) sprache = 'de';

  function betreiber() {
    var t = TEXT[sprache];
    document.querySelectorAll('[data-betreiber]').forEach(function (el) {
      el.textContent = '';
      if (fehler) { el.textContent = t.laden; return; }
      if (!daten) return;
      var b = daten.betreiber || {};
      if (!b.name || !b.kontakt) { var p = document.createElement('span'); p.className = 'fehlt'; p.textContent = t.fehlt; el.appendChild(p); return; }
      el.appendChild(document.createTextNode(b.name + '\n' + (b.anschrift ? b.anschrift.split(/\s*[,;]\s*/).join('\n') + '\n' : '') + t.mail));
      var a = document.createElement('a'); a.href = 'mailto:' + b.kontakt; a.textContent = b.kontakt; el.appendChild(a);
    });
  }
  function setze(l) {
    sprache = l;
    document.documentElement.lang = l;
    document.title = l === 'en' ? 'Privacy · Dreiklang' : 'Datenschutz · Dreiklang';
    document.querySelectorAll('[data-sprache]').forEach(function (m) { m.hidden = m.dataset.sprache !== l; });
    document.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    document.querySelectorAll('[data-t-de]').forEach(function (e) { e.textContent = e.getAttribute('data-t-' + l); });
    betreiber();
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setze(b.dataset.lang); try { localStorage.setItem('tf:sprache-datenschutz', b.dataset.lang); } catch (e) { /* nur für diesen Besuch */ } });
  });
  setze(sprache);
  fetch('/api/login', { credentials: 'same-origin', cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (j) { daten = j; betreiber(); })
    .catch(function () { fehler = true; betreiber(); });
});
