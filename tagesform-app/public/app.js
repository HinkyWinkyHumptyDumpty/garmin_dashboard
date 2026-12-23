/* Dreiklang · Darstellung (alle Zahlen kommen aus den Datensätzen und Berechnungen) */
(function () {
  'use strict';
  const root = document.getElementById('tf');
  /* ---------- Version 67: Leiste oben und Reiter unten wie auf dem iPhone ----------
     Der große Titel einer Seite wandert beim Scrollen in die Leiste: Sobald er unter ihr verschwindet, bekommt #tf die
     Klasse tf-gescrollt – die Leiste wird zu Glas und zeigt den Titel klein in der Mitte (kit.css, Baustein 1).
     Die Tab-Leiste tritt beim Runterscrollen zurück (tf-klein: kleiner, nur Symbole) und ist beim Hochscrollen sofort
     wieder ganz da – am Anfang und am Ende einer Seite immer. Gemessen wird höchstens einmal pro Bild. */
  const huelle = { y: 0, klein: false, wartet: false, titel: true };
  /* Ein Wort, das breiter ist als die Zeile („Trainingsbibliothek“ auf einem schmalen iPhone), macht den großen Titel
     kleiner, statt mitten im Wort umzubrechen – bis auf zwei Drittel der Größe; reicht das nicht, darf er umbrechen.
     Gemessen nur, wenn sich Titel, Breite oder Schriftgröße geändert haben. */
  const titelStand = {};
  function titelPassen() {
    ['home-titel', 'nav-titel'].forEach((id) => {
      const h = document.getElementById(id); if (!h || !h.offsetWidth) return;
      const key = h.textContent + '|' + h.clientWidth + '|' + getComputedStyle(document.documentElement).getPropertyValue('--tf-fs');
      if (titelStand[id] === key) return;
      titelStand[id] = key; h.style.fontSize = ''; h.style.overflowWrap = '';
      const f0 = parseFloat(getComputedStyle(h).fontSize), fMin = Math.round(f0 * 0.66);
      let f = f0;
      while (h.scrollWidth > h.clientWidth + 1 && f > fMin) { f = Math.max(fMin, f - 2); h.style.fontSize = f + 'px'; }
      if (h.scrollWidth > h.clientWidth + 1) h.style.overflowWrap = 'anywhere';
    });
  }
  function huelleMessen() {
    huelle.wartet = false;
    if (huelle.titel) { huelle.titel = false; titelPassen(); }
    const y = Math.max(0, window.scrollY), oben = document.getElementById('oben');
    const titel = route === 'heute' ? document.getElementById('home-titel') : document.getElementById('nav-titel');
    const kante = oben ? oben.getBoundingClientRect().bottom : 44;
    const t = titel && titel.offsetParent !== null && titel.textContent ? titel.getBoundingClientRect() : null;
    const gescrollt = t ? t.bottom <= kante + 2 : y > 8;
    if (root.classList.contains('tf-gescrollt') !== gescrollt) root.classList.toggle('tf-gescrollt', gescrollt);
    const ende = document.documentElement.scrollHeight - window.innerHeight - y < 48, d = y - huelle.y;
    let klein = huelle.klein;
    if (y < 64 || ende) { klein = false; huelle.y = y; } else if (d > 12) { klein = true; huelle.y = y; } else if (d < -8) { klein = false; huelle.y = y; }
    if (klein !== huelle.klein) { huelle.klein = klein; const nav = document.getElementById('bottom-nav'); if (nav) nav.classList.toggle('tf-klein', klein); }
  }
  const huelleBald = () => { if (!huelle.wartet) { huelle.wartet = true; requestAnimationFrame(huelleMessen); } };
  const titelBald = () => { huelle.titel = true; huelleBald(); };
  window.addEventListener('scroll', huelleBald, { passive: true });
  window.addEventListener('resize', titelBald, { passive: true });
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const $ = (s, el) => (el || root).querySelector(s);
  const $$ = (s, el) => Array.from((el || root).querySelectorAll(s));
  const nf = (x, d) => { if (x == null || !isFinite(x)) return '–'; const s = Number(x).toLocaleString('de-DE', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); return s[0] !== '-' ? s : /[1-9]/.test(s) ? '−' + s.slice(1) : s.slice(1); }; // Version 70.1: echtes Minus statt Bindestrich, nie „−0“
  const zt = (v) => (typeof v === 'number' && v % 1 ? String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−') : String(v)); // Rohwert als Text: Komma statt Punkt
  const toDay = (s) => new Date(s + 'T00:00:00Z');
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const fmtDay = (d) => d.getUTCDate() + '. ' + MON[d.getUTCMonth()];
  const hm = (h) => { if (h == null || !isFinite(h)) return '–'; const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const clock = (h) => hm((((h % 24) + 24) % 24));
  const WTAG = { Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' };

  // Version 11: (i) mit einem einzigen Satz, warum die App gerade etwas für dich angepasst hat
  function warum(text, quelle) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tf-warum'; b.setAttribute('aria-label', 'Warum?'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<svg class="tf-ico" aria-hidden="true"><use href="#i-i"/></svg>';
    b.addEventListener('click', (e) => {
      e.stopPropagation(); e.preventDefault();
      const offen = document.querySelector('.tf-warum-blase'), war = offen && offen.dataset.von === b.dataset.id;
      warumZu();
      if (war) return;
      b.dataset.id = b.dataset.id || String(Math.random()).slice(2, 10);
      const blase = document.createElement('div');
      blase.className = 'tf-warum-blase'; blase.setAttribute('role', 'note'); blase.dataset.von = b.dataset.id;
      const p = document.createElement('p'); p.textContent = text; blase.appendChild(p);
      if (quelle) { const q = document.createElement('small'); q.textContent = quelle; blase.appendChild(q); }
      (document.getElementById('tf') || document.body).appendChild(blase);
      const r = b.getBoundingClientRect(), w = Math.min(300, innerWidth - 32);
      blase.style.width = w + 'px';
      blase.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2)) + 'px';
      const h = blase.offsetHeight, unten = r.bottom + 8 + h < innerHeight - 12;
      blase.style.top = (unten ? r.bottom + 8 : Math.max(12, r.top - 8 - h)) + 'px';
      b.setAttribute('aria-expanded', 'true');
      warumOffen = Date.now();
    });
    requestAnimationFrame(() => { // Version 70.1: Das Zeichen hängt am letzten Wort des Satzes – es rutschte sonst allein in die nächste Zeile
      const t = b.previousSibling, e = b.parentElement, m = e && t && t.nodeType === 3 && /^([\s\S]*\s)?(\S{1,24})\s+$/.exec(t.data); if (!m || /flex|grid/.test(getComputedStyle(e).display)) return;
      const s = document.createElement('span'); s.className = 'tf-klebt'; t.data = m[1] || ''; b.before(s); s.append(m[2] + ' ', b);
    });
    return b;
  }
  let warumOffen = 0; // Scrollen schließt die Blase – aber nicht das Scrollen, das das Antippen selbst auslöst
  function warumZu() {
    document.querySelectorAll('.tf-warum-blase').forEach((x) => x.remove());
    document.querySelectorAll('.tf-warum[aria-expanded="true"]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('.tf-warum-blase')) warumZu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') warumZu(); });
  document.addEventListener('scroll', () => { if (Date.now() - warumOffen > 400 && document.querySelector('.tf-warum-blase')) warumZu(); }, { passive: true, capture: true });

  // Version 10: nach rechts wischen löst eine Aktion aus (wie in Apples Erinnerungen) – senkrechtes Scrollen bleibt frei.
  // o: { weit: Pixel bis zum Auslösen, wenn: () => darf jetzt gewischt werden, text: was beim Loslassen passiert }
  function wischen(node, fn, o) {
    o = o || {};
    let x0 = null, y0 = 0, dx = 0, an = false, id = null;
    node.classList.add('tf-wisch');
    if (o.text) node.setAttribute('data-wisch', o.text);
    const weit = o.weit || 72;
    const zurueck = () => { node.style.transform = ''; node.classList.remove('tf-wisch-an', 'tf-wisch-ok'); };
    node.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || (o.wenn && !o.wenn())) return; x0 = e.clientX; y0 = e.clientY; dx = 0; an = false; id = e.pointerId; });
    node.addEventListener('pointermove', (e) => {
      if (x0 == null || e.pointerId !== id) return;
      const ddx = e.clientX - x0, ddy = e.clientY - y0;
      if (!an) {
        if (Math.abs(ddy) > 10 && Math.abs(ddy) > Math.abs(ddx)) { x0 = null; return; } // senkrecht: das ist Scrollen
        if (!(ddx > 14 && ddx > Math.abs(ddy) * 1.6)) return;
        an = true;
        try { node.setPointerCapture(id); } catch (er) { /* egal */ }
        if (document.activeElement && node.contains(document.activeElement)) document.activeElement.blur();
      }
      dx = Math.max(0, Math.min(ddx, weit * 2));
      node.style.transform = 'translateX(' + Math.round(dx < weit ? dx : weit + (dx - weit) * 0.35) + 'px)';
      node.classList.add('tf-wisch-an'); node.classList.toggle('tf-wisch-ok', dx >= weit);
    });
    const ende = (e) => {
      if (x0 == null || (e && e.pointerId !== id)) return;
      const los = an && dx >= weit; x0 = null;
      if (an) { const stopp = (c) => { if (!c.isTrusted) return; c.stopPropagation(); c.preventDefault(); }; /* nur den echten Klick nach dem Wischen schlucken */ node.addEventListener('click', stopp, true); setTimeout(() => node.removeEventListener('click', stopp, true), 450); }
      zurueck();
      if (los) { try { if (navigator.vibrate) navigator.vibrate(12); } catch (er) { /* egal */ } fn(); }
    };
    node.addEventListener('pointerup', ende);
    node.addEventListener('pointercancel', () => { x0 = null; zurueck(); });
  }

  // Quellenangaben stehen einzeilig da – antippen zeigt sie ganz (und wieder einzeilig)
  root.addEventListener('click', (e) => {
    const q = e.target.closest('.tf-w-quelle, p.tf-quelle, .tf-src');
    if (!q || e.target.closest('a, button, summary') || q.closest('.tf-w-inhalt, .tf-faq-a, .tf-method')) return;
    q.classList.toggle('auf');
  });

  /* ---------- Daten ---------- */
  const info = (id) => (dash.data(id) || {});
  const rowsOf = (id) => { const r = info(id); if (r.status !== 'ok') return null; const d = r.data; return Array.isArray(d) ? d : (d && (d.rows || d.data || d.results)) || []; };
  const okAll = (...ids) => ids.every((id) => info(id).status === 'ok');
  const failedAny = (...ids) => ids.some((id) => ['error', 'declined', 'connect', 'missing'].includes(info(id).status));
  const params = () => Object.assign({ range: 180, tag: null, quelle: 'referenz', cda: 26, ifp: 70 }, (dash.params && dash.params()) || {});
  const parseWhere = (s) => Object.fromEntries(s.split('&').map((p) => p.split('=').map((x) => decodeURIComponent(x))));

  function fill(scope) {
    $$('[data-source][data-field]', scope).forEach((el) => {
      if (el.closest('table') || el.closest('.tf-chart')) return;
      const src = el.getAttribute('data-source');
      if (src.indexOf(' ') >= 0) return;
      const st = info(src).status;
      if (st === 'ok') {
        const rows = rowsOf(src); let row = null;
        if (el.hasAttribute('data-row')) row = rows[+el.getAttribute('data-row')];
        else if (el.hasAttribute('data-where')) { const w = parseWhere(el.getAttribute('data-where')); row = rows.find((x) => Object.keys(w).every((k) => String(x[k]) === w[k])); }
        else return;
        const v = row ? row[el.getAttribute('data-field')] : null;
        el.textContent = v == null || v === '' ? (el.classList.contains('tf-allow-empty') ? '' : '–') : zt(v);
        el.classList.remove('dash-skeleton');
      } else if (['error', 'declined', 'connect', 'missing'].includes(st)) {
        el.textContent = '–'; el.classList.remove('dash-skeleton');
      }
    });
  }
  const mark = (el, src, field, where) => { el.setAttribute('data-source', src); el.setAttribute('data-field', field); if (where) el.setAttribute('data-where', where); return el; };

  /* ---------- Darstellungsmodus ---------- */
  function bgOf(el) {
    while (el) { const c = getComputedStyle(el).backgroundColor; if (c && c !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(c)) return c; el = el.parentElement; }
    return null;
  }
  function isDark() {
    const p = document.createElement('span');
    p.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;background:var(--color-bg, transparent)';
    (root.parentElement || root).appendChild(p);
    let c = getComputedStyle(p).backgroundColor; p.remove();
    if (!c || c === 'transparent' || /rgba\(0, 0, 0, 0\)/.test(c)) c = bgOf(root.parentElement);
    if (!c) return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d');
    x.fillStyle = '#7f7f7f'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data;
    return (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255 < 0.42;
  }
  function applyTheme() { const t = isDark() ? 'dark' : 'light'; if (root.dataset.theme !== t) { root.dataset.theme = t; return true; } return false; }
  const col = (n) => getComputedStyle(root).getPropertyValue('--tf-' + n).trim();
  const AMPEL = { gruen: 'green', gelb: 'yellow', rot: 'red', kalibrierung: 'gray' };

  /* ---------- SVG-Grundlagen ---------- */
  function svg(tag, attrs, parent) { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (tag === 'text' && attrs && attrs.fill != null) e.style.fill = attrs.fill; /* Version 70.1: Das Stylesheet färbt Achsentexte grau und überstimmte jede eigene Farbe – „Aufbau“ stand grau auf Orange */ if (parent) parent.appendChild(e); return e; }
  function clear(el) { el.replaceChildren(); el.classList.remove('dash-skeleton'); }
  function failed(el) { clear(el); const d = document.createElement('div'); d.className = 'tf-failed'; d.textContent = 'Konnte nicht geladen werden'; el.appendChild(d); }
  function emptyNote(el, text) { clear(el); const d = document.createElement('div'); d.className = 'tf-empty'; d.textContent = text; el.appendChild(d); }

  function tip(el) {
    const t = document.createElement('div'); t.className = 'tf-tip'; el.appendChild(t);
    return {
      show(x, y, head, lines) {
        t.replaceChildren();
        const h = document.createElement('div'); h.className = 'tf-tip-h'; h.textContent = head; t.appendChild(h);
        lines.forEach((l) => {
          const r = document.createElement('div'); r.className = 'tf-tip-r';
          if (l.color) { const k = document.createElement('i'); k.className = 'tf-key'; k.style.background = l.color; r.appendChild(k); }
          const n = document.createElement('span'); n.textContent = l.label; r.appendChild(n);
          const b = document.createElement('b'); b.textContent = l.value; r.appendChild(b); t.appendChild(r);
        });
        t.classList.add('on');
        const W = el.clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
        let left = x + 14; if (left + tw > W) left = x - tw - 14; if (left < 0) left = Math.max(0, Math.min(W - tw, x - tw / 2));
        let top = y - th - 12; if (top < 0) top = Math.min(y + 14, Math.max(0, el.clientHeight - th));
        t.style.left = left + 'px'; t.style.top = top + 'px';
      },
      hide() { t.classList.remove('on'); },
    };
  }

  function plot(el, o) {
    clear(el);
    const w = Math.max(260, Math.floor(el.clientWidth || 320)), h = o.h;
    const s = svg('svg', { width: '100%', height: h, viewBox: '0 0 ' + w + ' ' + h, class: 'tf-svg', role: 'img', 'aria-label': o.label || '' }, el);
    const mt = o.mt == null ? 10 : o.mt, mb = o.mb == null ? 24 : o.mb, ml = o.ml == null ? 2 : o.ml;
    const ys = (o.ylog ? d3.scaleLog() : d3.scaleLinear()).domain(o.y).range([h - mb, mt]);
    if (o.yinvert) ys.range([mt, h - mb]);
    const yt = o.yticks || ys.ticks(o.ny || 4);
    const g = svg('g', null, s);
    const zeroBase = !o.yinvert && ys.domain()[0] === 0; // die Null steht auf der Grundlinie, kein Label nötig
    const labs = yt.map((t) => { const tx = svg('text', { class: 'tf-tick', 'text-anchor': 'start' }, g), z = String((o.yfmt || nf)(t)); tx.textContent = zeroBase && t === 0 ? '' : t % 1 ? z.replace(/(\d)\.(\d)/, '$1,$2') : z.replace(/^-(?=\d)/, '−'); return tx; }); // Version 70.1: „0,5 h“ statt „0.5 h“
    const lw = labs.reduce((m, t) => Math.max(m, t.getComputedTextLength()), 0);
    const mr = Math.ceil(lw) + 12;
    let xs;
    if (o.xband) xs = d3.scaleBand().domain(o.xband).range([ml, w - mr]).paddingInner(o.pad == null ? 0.38 : o.pad).paddingOuter(0.2);
    else if (o.xlog) xs = d3.scaleLog().domain(o.x).range([ml + 8, w - mr - 8]);
    else if (o.xlin) xs = d3.scaleLinear().domain(o.x).range([ml + 8, w - mr - 8]);
    else xs = d3.scaleUtc().domain(o.x).range([ml + 4, w - mr - 4]);
    yt.forEach((t, i) => { const y = Math.round(ys(t)) + 0.5; svg('line', { x1: ml, x2: w - mr + 4, y1: y, y2: y, class: 'tf-gridline' }, g); labs[i].setAttribute('x', w - mr + 8); labs[i].setAttribute('y', y + 4); });
    const xb = Math.round(h - mb) + 0.5;
    const P = { s, g: svg('g', null, s), xs, ys, w, h, ml, mr, xb, top: mt, o };
    if (o.xaxis !== false) xAxis(g, P);
    return P;
  }

  function xAxis(g, P) {
    const { xs, o, w, mr, xb } = P;
    let ticks, fmt, pos;
    if (o.xband) {
      const dom = xs.domain(), room = Math.max(1, Math.floor((w - mr) / (o.xlabw || 46)));
      const every = Math.max(1, Math.ceil(dom.length / room));
      ticks = dom.filter((_, i) => (dom.length - 1 - i) % every === 0); fmt = o.xfmt || ((d) => d); pos = (d) => xs(d) + xs.bandwidth() / 2;
    } else if (o.xlog || o.xlin) { ticks = o.xtv; fmt = o.xfmt || nf; pos = (d) => xs(d); }
    else {
      const [a, b] = xs.domain(), span = (b - a) / DAY;
      const iv = span <= 45 ? d3.utcMonday.every(1) : span <= 260 ? d3.utcMonth.every(1) : d3.utcMonth.every(2);
      ticks = xs.ticks(iv); pos = (d) => xs(d);
      fmt = span <= 45 ? fmtDay : (d) => MON[d.getUTCMonth()] + (d.getUTCMonth() === 0 ? ' ' + String(d.getUTCFullYear()).slice(2) : '');
    }
    let lastEnd = -Infinity;
    ticks.forEach((t) => {
      const x = pos(t); if (!isFinite(x)) return;
      const tx = svg('text', { class: 'tf-tick', x, y: xb + 16, 'text-anchor': 'middle' }, g); tx.textContent = fmt(t);
      const tw = tx.getComputedTextLength();
      if (x - tw / 2 < lastEnd + 8 || x - tw / 2 < 0 || x + tw / 2 > w - 2) { tx.remove(); return; }
      lastEnd = x + tw / 2;
      if (!o.xband) svg('line', { x1: x, x2: x, y1: xb, y2: xb + 4, class: 'tf-axisline' }, g);
    });
    svg('line', { x1: P.ml, x2: w - mr + 4, y1: xb, y2: xb, class: 'tf-axisline' }, g);
  }

  // Zeiträume ohne Messwerte grau hinterlegen
  function gapShade(P, dates, from, to, minDays) {
    const ds = dates.filter((d) => d >= from && d <= to).sort();
    const segs = []; let prev = null;
    ds.forEach((d) => { if (prev && (toDay(d) - toDay(prev)) / DAY > minDays) segs.push([prev, d]); prev = d; });
    if (prev && (toDay(to) - toDay(prev)) / DAY > minDays) segs.push([prev, to]);
    if (ds.length && (toDay(ds[0]) - toDay(from)) / DAY > minDays) segs.push([from, ds[0]]);
    if (!ds.length) segs.push([from, to]);
    const g = svg('g', { class: 'tf-gap' }, P.g);
    // Version 24: Lücken als feine Schraffur – sichtbar, aber leiser als die Daten
    const id = 'tf-schraffur-' + (++flaecheNr), pat = svg('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('defs', null, g));
    svg('line', { x1: 0, y1: 0, x2: 0, y2: 7, class: 'tf-gap-strich' }, pat);
    segs.forEach(([a, b]) => {
      const x0 = P.xs(toDay(a)) + 3, x1 = P.xs(toDay(b)) - 3;
      if (x1 - x0 < 6) return;
      svg('rect', { x: x0, y: P.top, width: x1 - x0, height: P.xb - P.top, rx: 6, style: 'fill:url(#' + id + ')' }, g); // Inline-Stil schlägt die Fläche aus dem Stylesheet
      if (x1 - x0 > 92) { const t = svg('text', { x: (x0 + x1) / 2, y: P.top + 16, 'text-anchor': 'middle' }, g); t.textContent = 'keine Daten'; }
    });
  }

  // Linien und Bänder über Messlücken nicht verbinden
  function breaks(rows, maxDays) {
    const out = [];
    rows.forEach((r, i) => { if (i && (toDay(r.date) - toDay(rows[i - 1].date)) / DAY > maxDays) out.push({ date: rows[i - 1].date }); out.push(r); });
    return out;
  }
  // Version 24: weiche Kurven (monoton, ohne Überschwinger) statt Zacken – Lücken bleiben Lücken
  const KURVE = d3.curveMonotoneX;
  function line(P, rows, x, y, color, width, dash) {
    const gen = d3.line().curve(KURVE).defined((d) => y(d) != null && isFinite(y(d))).x((d) => P.xs(x(d))).y((d) => P.ys(y(d)));
    return svg('path', { d: gen(rows) || '', fill: 'none', stroke: color, 'stroke-width': width || 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash || null }, P.g);
  }
  function band(P, rows, x, y0, y1, color, opacity) {
    const gen = d3.area().curve(KURVE).defined((d) => y0(d) != null && y1(d) != null).x((d) => P.xs(x(d))).y0((d) => P.ys(y0(d))).y1((d) => P.ys(y1(d)));
    return svg('path', { d: gen(rows) || '', fill: color, opacity: opacity == null ? 0.16 : opacity, stroke: 'none' }, P.g);
  }
  // Version 24: Fläche unter einer Linie, die nach unten ausläuft – ein Ton, kein zweiter Farbton
  let flaecheNr = 0;
  function areaFill(P, rows, x, y, color, opacity) {
    const id = 'tf-fl-' + (++flaecheNr), defs = svg('defs', null, P.g), lg = svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svg('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': opacity == null ? 0.22 : opacity }, lg);
    svg('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0 }, lg);
    const gen = d3.area().curve(KURVE).defined((d) => y(d) != null && isFinite(y(d))).x((d) => P.xs(x(d))).y0(P.xb).y1((d) => P.ys(y(d)));
    return svg('path', { d: gen(rows) || '', fill: 'url(#' + id + ')', stroke: 'none', class: 'tf-flaeche' }, P.g);
  }
  function dots(P, rows, x, y, color, r, opacity) {
    const g = svg('g', null, P.g);
    rows.forEach((d) => { const v = y(d); if (v == null || !isFinite(v)) return; svg('circle', { cx: P.xs(x(d)), cy: P.ys(v), r: r || 2.6, fill: color, opacity: opacity == null ? 0.5 : opacity }, g); });
    return g;
  }
  function endDot(P, xv, yv, color, live) {
    if (yv == null) return;
    const cx = P.xs(xv), cy = P.ys(yv);
    if (live) svg('circle', { cx, cy, r: 5, stroke: color, class: 'tf-live-ring' }, P.g); // Version 24: heute pulsiert leise – du bist hier
    svg('circle', { cx, cy, r: 5, fill: color, stroke: col('card'), 'stroke-width': 2 }, P.g);
  }
  function refLine(P, yv, color, dash) {
    if (yv == null || !isFinite(P.ys(yv))) return;
    const y = Math.round(P.ys(yv)) + 0.5;
    svg('line', { x1: P.ml, x2: P.w - P.mr + 4, y1: y, y2: y, stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': dash || '5 4' }, P.g);
  }
  function roundTop(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    if (h <= 0) return '';
    return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
  }

  function hoverTime(el, P, rows, xf, head, lines, marks) {
    const T = tip(el);
    const ch = svg('line', { class: 'tf-crosshair', y1: P.top, y2: P.xb, opacity: 0 }, P.s);
    const hl = (marks || []).map((m) => svg('circle', { r: 5, fill: m.color, stroke: col('card'), 'stroke-width': 2, opacity: 0, 'pointer-events': 'none' }, P.s));
    const ov = svg('rect', { x: P.ml, y: 0, width: Math.max(0, P.w - P.mr - P.ml + 4), height: P.h, fill: 'transparent' }, P.s);
    const xv = rows.map((r) => +xf(r));
    const move = (ev) => {
      if (!rows.length) return;
      const bb = P.s.getBoundingClientRect(), k = P.w / bb.width, x = (ev.clientX - bb.left) * k;
      let i = d3.bisectCenter(xv, +P.xs.invert(x)); i = Math.max(0, Math.min(rows.length - 1, i));
      const r = rows[i], X = P.xs(xf(r));
      ch.setAttribute('x1', X); ch.setAttribute('x2', X); ch.setAttribute('opacity', 1);
      let ty = P.top + 30;
      (marks || []).forEach((m, j) => { const v = m.y(r); if (v == null || !isFinite(v)) { hl[j].setAttribute('opacity', 0); return; } hl[j].setAttribute('cx', X); hl[j].setAttribute('cy', P.ys(v)); hl[j].setAttribute('opacity', 1); if (j === 0) ty = P.ys(v); });
      T.show(X / k, ty / k, head(r), lines(r));
    };
    ov.addEventListener('pointermove', move); ov.addEventListener('pointerdown', move);
    ov.addEventListener('pointerleave', () => { ch.setAttribute('opacity', 0); hl.forEach((d) => d.setAttribute('opacity', 0)); T.hide(); });
  }
  function hoverBands(el, P, keys, head, lines) {
    const T = tip(el);
    keys.forEach((key) => {
      const x = P.xs(key), bw = P.xs.step();
      const r = svg('rect', { x: x - (bw - P.xs.bandwidth()) / 2, y: 0, width: bw, height: P.h, fill: 'transparent' }, P.s);
      const fn = () => { const bb = P.s.getBoundingClientRect(), k = P.w / bb.width; T.show((x + P.xs.bandwidth() / 2) / k, (P.top + 30) / k, head(key), lines(key)); };
      r.addEventListener('pointermove', fn); r.addEventListener('pointerdown', fn); r.addEventListener('pointerleave', () => T.hide());
    });
  }
  const niceLog = (lo, hi) => { const c = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150]; let t = c.filter((v) => v >= lo && v <= hi); while (t.length > 5) t = t.filter((_, i) => i % 2 === 0); return t; };

  /* ---------- Gemeinsame Bausteine ---------- */
  function heute() { const r = rowsOf('heute'); return r && r[0]; }
  function windowRows(rows, range) {
    const h = heute(); if (!h || !rows) return { rows: [], from: null, to: null };
    const to = h.date, from = iso(toDay(to) - (range - 1) * DAY);
    return { rows: rows.filter((r) => r.date >= from && r.date <= to), from, to };
  }
  function rangeButtons() {
    const p = params();
    $$('.tf-range-seg').forEach((seg) => {
      if (!seg.childElementCount) {
        [[30, '1 M'], [90, '3 M'], [180, '6 M'], [365, '1 J']].forEach(([v, l]) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.dataset.range = v;
          b.addEventListener('click', () => dash.setParams({ range: v })); seg.appendChild(b);
        });
      }
      $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.range === +p.range)));
    });
  }
  const TONE = { kritisch: ['red', 'i-alert'], achtung: ['orange', 'i-alert'], gut: ['green', 'i-check'], neutral: ['gray', 'i-info'] };
  function insights(box, pick) {
    if (!box) return;
    const st = info('erkenntnisse').status;
    if (st !== 'ok') { if (failedAny('erkenntnisse')) failed(box); return; }
    const list = pick(rowsOf('erkenntnisse'));
    box.replaceChildren();
    if (!list.length) { emptyNote(box, 'Gerade nichts Auffälliges – alles im Rahmen.'); return; }
    list.forEach((r) => {
      const a = document.createElement('article'); a.className = 'tf-insight tf-fade'; a.id = 'erkenntnis-' + r.id + '-' + box.id;
      const [c, icon] = TONE[r.ton] || TONE.neutral;
      const t = document.createElement('div'); t.className = 'tf-tone'; t.style.setProperty('--c', 'var(--tf-' + c + ')');
      const ic = document.createElementNS(NS, 'svg'); ic.setAttribute('class', 'tf-ico'); ic.style.strokeWidth = '3'; const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + icon); ic.appendChild(u); t.appendChild(ic);
      const body = document.createElement('div');
      const h3 = mark(document.createElement('h3'), 'erkenntnisse', 'titel', 'id=' + encodeURIComponent(r.id)); h3.textContent = fest(r.titel);
      const p = mark(document.createElement('p'), 'erkenntnisse', 'text', 'id=' + encodeURIComponent(r.id)); p.textContent = fest(r.text);
      const q = mark(document.createElement('div'), 'erkenntnisse', 'quelle', 'id=' + encodeURIComponent(r.id)); q.className = 'tf-src'; q.textContent = r.quelle;
      body.append(h3, p, q); a.append(t, body); box.appendChild(a);
    });
  }
  function table(tb, src, rows, cells) {
    const body = tb.tBodies[0]; body.replaceChildren();
    rows.forEach((r) => {
      const tr = document.createElement('tr'); tr.setAttribute('data-key', r[tb.getAttribute('data-row-key')]);
      cells.forEach((c) => { const td = document.createElement('td'); if (c.cls) td.className = c.cls; if (c.render) c.render(td, r); else td.textContent = r[c.f] == null ? '–' : zt(r[c.f]); tr.appendChild(td); });
      body.appendChild(tr);
    });
  }

  /* ---------- Die Skala (Version 66) ----------
     Das Zeichen der App: eine waagerechte Skala mit Teilstrichen, wie an einem Stimmgerät. Bis zum Wert leuchten die
     Striche in der Farbe des Zustands, auf dem Wert steht die Nadel (Signalfarbe – das bist du, jetzt), ein Band unter
     den Strichen zeigt deinen Normalbereich, kurze Kerben die Grenzen zwischen den Zuständen. Dieselbe Skala trägt Tune,
     HRV, Ruhepuls und jeden anderen Wert, der gegen einen Bereich steht. Beim ersten Zeichnen laufen Striche und Nadel ein.
     o: { wert, min, max, ampel | farbe, anteil (ohne Wert: Fortschritt der Kalibrierung), von, bis (Normalband),
          marken: [..], fuellen: false (nur Nadel und Band), klein, key, name } */
  const ringAnimiert = new Set(); // jede Skala läuft nur beim ersten Zeichnen ein
  let ringAnimated = false; // Kompatibilität: false setzt alle Skalen zurück (Kontowechsel)
  function skala(el, o) {
    if (!el) return null;
    clear(el);
    o = o || {};
    if (ringAnimated === false) { ringAnimiert.clear(); gezaehlt.clear(); ringAnimated = true; }
    const min = o.min == null ? 0 : +o.min, max = o.max == null ? 100 : +o.max, sp = max - min || 1, N = o.striche || 50, klein = !!o.klein;
    const W = Math.max(160, Math.round(el.clientWidth || o.breite || 320)), H = klein ? 28 : 44, yb = klein ? 20 : 30, hk = klein ? 6 : 9, hg = klein ? 11 : 17, x0 = 4, x1 = W - 4;
    const f = (v) => (Math.max(min, Math.min(max, +v)) - min) / sp, xs = (v) => x0 + (x1 - x0) * f(v);
    const wert = o.wert == null || !isFinite(+o.wert) ? null : +o.wert, anteil = wert == null ? Math.max(0, Math.min(1, o.anteil || 0)) : f(wert);
    const s = svg('svg', { class: 'tf-skala' + (klein ? ' klein' : ''), width: '100%', height: H, viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', role: 'img', 'aria-label': o.name || (wert == null ? 'noch kein Wert' : 'Wert ' + nf(wert)) }, el);
    const base = col(AMPEL[o.ampel] || o.farbe || 'fg'), aus = col('axis'), fuellen = o.fuellen !== false, an = fuellen ? Math.round(anteil * N) : -1;
    const key = o.key || null, neu = !!key && !ringAnimiert.has(key); if (key) ringAnimiert.add(key);
    if (neu) s.classList.add('tf-skala-neu');
    for (let i = 0; i <= N; i++) {
      const x = (x0 + ((x1 - x0) * i) / N).toFixed(2), gross = i % 5 === 0, lit = an > 0 && i <= an;
      const l = svg('line', { x1: x, x2: x, y1: yb - (gross ? hg : hk), y2: yb, stroke: lit ? base : aus, 'stroke-width': gross ? 1.5 : 1, 'vector-effect': 'non-scaling-stroke', opacity: lit ? (0.4 + (0.6 * i) / Math.max(1, an)).toFixed(3) : gross ? 1 : 0.7, class: lit ? 'an' : 'aus' }, s);
      if (lit && neu) l.style.setProperty('--i', String(i));
    }
    (o.marken || []).forEach((m) => { const x = xs(m).toFixed(2); svg('line', { x1: x, x2: x, y1: yb + 3, y2: yb + 8, stroke: col('fg3'), 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, s); });
    if (o.von != null && o.bis != null && isFinite(+o.von) && isFinite(+o.bis)) svg('rect', { x: xs(o.von).toFixed(2), y: yb + 4, width: Math.max(2, xs(o.bis) - xs(o.von)).toFixed(2), height: 3, fill: col(o.bandfarbe || 'green'), opacity: 0.8, class: 'band' }, s);
    if (wert != null) { // die Nadel: ein Strich mit Kopf – Signalfarbe, weil das du bist (wie der Punkt im Zeichen der App)
      const x = xs(wert), g = svg('g', { class: 'nadel' }, s);
      if (neu) g.style.setProperty('--von', (x0 - x).toFixed(1) + 'px');
      svg('line', { x1: x.toFixed(2), x2: x.toFixed(2), y1: 5, y2: yb + (klein ? 3 : 6), stroke: col('akzent'), 'stroke-width': 2, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, g);
      svg('circle', { cx: x.toFixed(2), cy: 5, r: klein ? 3 : 4, fill: col('akzent'), stroke: col('card'), 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke' }, g);
    }
    return s;
  }
  // Skala im Kleinen für Zeilen: Grundlinie, Normalband, eine Marke in der Farbe des Zustands (o: { wert, min, max, von, bis, farbe })
  function skalaMini(o) {
    const W = 56, H = 12, min = +o.min, max = +o.max, sp = max - min || 1, xs = (v) => 2 + (W - 4) * ((Math.max(min, Math.min(max, +v)) - min) / sp);
    const s = svg('svg', { class: 'tf-skala-mini', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' });
    svg('line', { x1: 2, x2: W - 2, y1: 8, y2: 8, stroke: col('axis'), 'stroke-width': 1 }, s);
    if (o.von != null && o.bis != null) svg('rect', { x: xs(o.von).toFixed(1), y: 6.5, width: Math.max(2, xs(o.bis) - xs(o.von)).toFixed(1), height: 3, fill: col('fg3') }, s);
    if (o.wert != null && isFinite(+o.wert)) { const x = xs(o.wert).toFixed(1); svg('line', { x1: x, x2: x, y1: 2, y2: 11, stroke: col(o.farbe || 'fg'), 'stroke-width': 2, 'stroke-linecap': 'round' }, s); }
    return s;
  }
  // der frühere Ring: dieselben Aufrufe, jetzt die Skala (Tune 0–100, Kerben an den Grenzen Erholen | Moderat | Bereit)
  function ring(el, score, ampel, progress, name) {
    return skala(el, { wert: score, ampel, anteil: progress, key: name || 'tagesform', marken: [34, 67], name: score == null ? 'Kalibrierung' : 'Tune ' + score + ' von 100' });
  }
  // Version 24: große Zahlen zählen beim ersten Erscheinen hoch (wie die Anzeige einer Uhr, die startet) –
  // nur einmal je Stelle, nie bei „weniger Bewegung“; schreibt jemand anderes dazwischen, hört sie sofort auf
  const gezaehlt = new Set();
  function zaehlen(e, ziel, key, dauer) {
    if (!e || ziel == null || !isFinite(+ziel) || gezaehlt.has(key)) return;
    gezaehlt.add(key);
    let ruhig = false; try { ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (x) { /* egal */ }
    if (ruhig || document.hidden) return;
    const end = Math.round(+ziel), t0 = performance.now(), d = dauer || 900;
    let zuletzt = '0'; e.textContent = zuletzt;
    const schritt = (t) => {
      if (!e.isConnected || e.textContent !== zuletzt) return; // neu gezeichnet oder überschrieben – nicht dazwischenfunken
      const f = Math.min(1, (t - t0) / d), k = 1 - Math.pow(1 - f, 3);
      zuletzt = String(f < 1 ? Math.round(end * k) : end); e.textContent = zuletzt;
      if (f < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }

  function zbar(el, z, color) {
    clear(el);
    const w = Math.max(120, el.clientWidth || 200), h = 18, pad = 6;
    const s = svg('svg', { width: '100%', height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': z == null ? 'keine Basis' : 'Abweichung ' + nf(z, 1) }, el);
    const xs = d3.scaleLinear().domain([-3, 3]).range([pad, w - pad]).clamp(true);
    svg('rect', { x: pad, y: 7, width: w - 2 * pad, height: 4, rx: 2, fill: col('fill') }, s);
    svg('rect', { x: xs(-0.5), y: 5, width: xs(0.5) - xs(-0.5), height: 8, rx: 4, fill: col('fill') }, s);
    svg('line', { x1: xs(0), x2: xs(0), y1: 3, y2: 15, stroke: col('fg3'), 'stroke-width': 1.5 }, s);
    if (z != null) svg('circle', { cx: xs(z), cy: 9, r: 6, fill: color, stroke: col('card'), 'stroke-width': 2 }, s);
  }

  /* ---------- HEUTE: Key Facts und Wege in die Bereiche ---------- */
  const formText = (t) => { // Version 56: dieselben Worte wie Fitness-Konto und „Form am Renntag“ (alltag-motor.js lädt nach app.js – bis dahin dieselbe Tabelle)
    if (t == null) return 'Fitness minus Ermüdung';
    const M = window.tfAlltagMotor; if (M && M.formWort) { const W = M.formWort(t); return W[0] + ' – ' + W[2]; }
    return t >= 15 ? 'sehr frisch – gut für Rennen oder Test' : t >= 5 ? 'frisch – gut für eine harte Einheit' : t >= -10 ? 'ausgeglichen – normales Training geht' : t >= -25 ? 'hart trainiert – typisch im Aufbau' : 'sehr müde – locker oder frei';
  };
  const fokus = () => (window.tfAlltag && tfAlltag.modus ? tfAlltag.modus() : 'performance');
  function svgIco(name) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'tf-ico'); const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + name); s.appendChild(u); return s; }
  const TAGE_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], MON_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function renderHome() {
    const sec = $('#heute');
    fill(sec);
    const ohne = !!A().state.ohne, H = heute();
    sec.classList.toggle('tf-ohne', ohne);
    { const d = new Date(), t = $('#home-datum'); if (t) { t.textContent = TAGE_LANG[d.getDay()] + ', ' + d.getDate() + '. ' + MON_LANG[d.getMonth()]; t.classList.remove('dash-skeleton'); } } // Version 67: „Heute“ ist der große Titel, das Datum steht darunter
    datenstandZeigen(); // Version 28
    if (ohne) { // ohne Garmin: Datum und Begrüßung statt Datensatz
      const l = $('#home-lede');
      l.textContent = 'Plane dein Training, stell dir ein Workout zusammen oder lies nach, was hinter HRV, Zone 2 & Co. steckt.'; l.classList.remove('dash-skeleton');
      const st = $('.tf-stand'); if (st) { st.textContent = 'ohne Garmin'; st.classList.remove('dash-skeleton'); }
    }
    const ath = (rowsOf('athlet') || [])[0];
    $('#profil-banner').hidden = !ath || ath.bestaetigt !== false || ohne;
    const ckHeute = (dash.app.raw('checkins') || []).some((c) => c.date === localDate());
    $('#checkin-banner').hidden = ckHeute;
    // Laufbudget nur für Läufer
    const S = sportarten();
    $('#kachel-laufbudget').hidden = !S.includes('laufen') || ohne;
    $('#erkenntnisse-heute').hidden = $('#erkenntnisse-heute-titel').hidden = ohne;
    $('#home-facts').hidden = ohne;
    const hero = $('#home-hero');
    heroBeschriften(ohne);
    $('#home-lede').hidden = !ohne; // Version 21: der Satz steckt in der Tune-Bühne
    if (ohne) { gefuehlHero(hero); return; }
    hero.hidden = false;
    if (!H) { if (failedAny('erholung', 'heute')) failed($('#home-ring')); return; }
    hero.dataset.ampel = H.ampel || '';
    $('#home-hero-kopf').textContent = 'Tune';
    const DS = datenstand(); // Version 28: von wann und wie vollständig – statt nur „Stand 05.11.“
    $('#home-hero-stand').textContent = DS.kurz || '';
    hero.dataset.stand = DS.stufe;
    const emp = $('#home-emp');
    emp.textContent = fokus() !== 'alltag' && H.empfehlung ? 'Empfehlung: ' + H.empfehlung + (H.rahmen_min ? ' · ' + String(H.rahmen_min).replace(/\s*locker$/, '') : '') : (H.satz && /Empfehlung:/.test(H.satz) ? H.satz.slice(H.satz.indexOf('Empfehlung:')) : '');
    const w = 'date=' + H.date;
    const progress = H.score != null ? H.score / 100 : Math.min(1, (H.basis_n || 0) / 14);
    ring($('#home-ring'), H.score, H.ampel, progress, 'home');
    const hw = mark($('#home-wert'), 'heute', 'score', null); hw.removeAttribute('data-where'); hw.setAttribute('data-row', '0'); hw.textContent = H.score == null ? '–' : String(H.score);
    zaehlen(hw, H.score, 'home');
    $('#home-pct').style.display = H.score == null ? 'none' : '';
    $('#home-label').textContent = H.label || '–';
    $('#home-punkt').style.background = col(AMPEL[H.ampel] || 'gray');
    $('#home-grund').textContent = H.grund || (H.score == null ? 'Deine Basis entsteht – noch ' + Math.max(1, 14 - (H.basis_n || 0)) + ' Nächte' : 'Kein limitierender Faktor');
    const setz = (id, v, u) => { const e = $(id); e.replaceChildren(document.createTextNode(v == null ? '–' : typeof v === 'number' ? nf(v, v % 1 ? 1 : 0) : String(v))); if (v != null && u) e.appendChild(el('span', { class: 'tf-u', text: u })); }; // Version 67: 63,7 statt 63.7
    const eH = (rowsOf('erholung') || []).find((r) => r.date === H.date) || {}; // Version 28: dein Normalbereich unter jedem Wert
    const hrvE = H.hrv == null && eH.hrv_ersatz && eH.hrv7 != null; // Version 58: die HRV der Nacht fehlt – der 7-Tage-Schnitt steht dafür
    setz('#home-hrv', hrvE ? eH.hrv7 : H.hrv, 'ms'); $('#home-hrv-d').textContent = hrvE ? 'Ø 7 Tage' : eH.hrv_lo != null ? 'normal ' + eH.hrv_lo + '\u2060–\u2060' + eH.hrv_hi : H.hrv_delta_txt || ''; // Version 67: die Spanne bricht nicht am Strich um
    setz('#home-rhr', H.rhr, 'bpm'); $('#home-rhr-d').textContent = eH.rhr_lo != null ? 'normal ' + Math.round(eH.rhr_lo) + '\u2060–\u2060' + Math.round(eH.rhr_hi) : H.rhr_delta_txt || '';
    setz('#home-schlaf', H.schlaf_hm, 'h'); $('#home-schlaf-d').textContent = eH.bedarf_hm && eH.bedarf_hm !== '–' ? 'Bedarf ' + eH.bedarf_hm : H.leistung_pct != null ? H.leistung_pct + ' % des Bedarfs' : '';
    warumZeigen(H, DS);
    $('#kform-sub').textContent = formText(H.tsb);
    const LW = rowsOf('laufwaechter');
    if (LW && LW[0]) $('#kachel-lauf-ampel').style.background = col(AMPEL[LW[0].ampel] || 'gray');
    insights($('#erkenntnisse-heute'), (rows) => rows.slice(0, 3));
  }

  // Ohne Uhr: Dreiklang nur aus dem Check-in (Befinden, auf Wunsch Ruhepuls und Schlafdauer von Hand)
  function heroBeschriften(ohne) {
    const L = $$('#home-hero .tf-home-w > span'), T3 = ohne ? ['Befinden', 'Ruhepuls', 'Schlaf'] : ['HRV', 'Ruhepuls', 'Schlaf'];
    L.forEach((x, i) => { if (T3[i] && x.textContent !== T3[i]) x.textContent = T3[i]; });
    const cap = $('#home-hero .tf-ring-cap'); if (cap) cap.textContent = ohne ? 'nach Gefühl' : 'von 100';
    $('#home-hero-tune').setAttribute('aria-label', ohne ? 'Tune nach Gefühl – zum Check-in' : 'Tune im Detail');
  }
  function gefuehlHero(hero) {
    const g = (rowsOf('gefuehl') || []).find((r) => r.date === localDate());
    hero.hidden = !g;
    if (!g) return;
    ring($('#home-ring'), g.score, g.ampel, g.score / 100, 'home');
    $('#home-wert').textContent = String(g.score); $('#home-pct').style.display = '';
    $('#home-label').textContent = g.label; $('#home-punkt').style.background = col(AMPEL[g.ampel] || 'gray');
    $('#home-grund').textContent = g.grund || (g.basis == null ? 'Dein Normal entsteht – noch ' + Math.max(1, 7 - (g.basis_n || 0)) + ' Check-ins' : 'Aus deinem Check-in');
    const setz = (id, v, u) => { const e = $(id); e.replaceChildren(document.createTextNode(v == null ? '–' : String(v))); if (v != null && u) e.appendChild(el('span', { class: 'tf-u', text: u })); };
    setz('#home-hrv', g.summe, '/25'); $('#home-hrv-d').textContent = g.basis == null ? 'Normal entsteht' : g.z_befinden >= 0.5 ? 'über deinem Normal' : g.z_befinden <= -0.5 ? 'unter deinem Normal' : 'im Normal';
    setz('#home-rhr', g.puls, 'bpm'); $('#home-rhr-d').textContent = g.puls == null ? 'nicht eingetragen' : g.puls_basis != null ? (g.puls - g.puls_basis >= 0 ? '+' : '−') + nf(Math.abs(g.puls - g.puls_basis), 0) + ' zu deinem Schnitt' : 'Schnitt ab 5 Einträgen';
    setz('#home-schlaf', g.schlaf_h != null ? hmin(g.schlaf_h * 3600) : null, 'h'); $('#home-schlaf-d').textContent = g.schlaf_pct != null ? g.schlaf_pct + ' % des Bedarfs' : 'nicht eingetragen';
  }

  /* ---------- Version 28/29: Tune verständlich – Einflüsse in Punkten, Vergleich zu gestern, Sicherheit ----------
     Version 29: Die Beiträge sind exakt (window.tfTune.zerlege, Shapley-Verfahren aus calcs.js): 50 (dein normaler Tag) +
     Beiträge der Werte + Grenze = Tune. „Kaum Einfluss“ heißt höchstens einen Punkt. Eine greifende Grenze (Krankheit,
     Schmerz, Atmung, sehr kurzer Schlaf) steht als eigener Grund da – davor wirkte ein Faktor sonst „neutral“, obwohl die
     Grenze den Wert schon bestimmte. Der Vergleich mit gestern ist ebenfalls exakt (window.tfTune.vergleiche). */
  const F_KEY = { h: 'hrv', r: 'rhr', s: 'schlaf', b: 'befinden' };
  const F_NAME = { hrv: 'HRV', rhr: 'Ruhepuls', schlaf: 'Schlaf', befinden: 'Befinden' };
  const GRENZE_TXT = { krank: 'Krankheitsgefühl', schmerz: 'starker Schmerz', atem: 'Atemfrequenz auffällig' };
  const pkt = (p) => (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p);
  function faktoren(e) { // → { Z, F: [{ k, p, genau, g, r }] nach Größe, deckel } oder null
    const Z = e && e.tune_in && window.tfTune ? window.tfTune.zerlege(e.tune_in) : null; if (!Z) return null;
    const F = Z.teile.map((x) => ({ k: F_KEY[x.k], p: x.p, genau: x.genau, g: x.gewicht, r: x.p >= 2 ? 1 : x.p <= -2 ? -1 : 0 })).sort((a, b) => Math.abs(b.p) - Math.abs(a.p));
    return { Z, F, deckel: Z.deckel.cap < 100 && (Z.deckel.greift || Z.deckel.p <= -2) ? Z.deckel : null };
  }
  function grenzeText(d, e) { return d.grund === 'schlaf' ? (e && e.leistung_pct != null ? 'Schlaf nur ' + e.leistung_pct + ' % des Bedarfs' : 'sehr kurzer Schlaf') : GRENZE_TXT[d.grund] || 'Grenze'; }
  const vglName = (x) => (x.k === 'cap' ? 'Grenze' : x.k === 'b' && x.fehlt ? 'kein Check-in' : x.k === 'b' && x.neu ? 'Check-in dabei' : F_NAME[F_KEY[x.k]] + (x.fehlt ? ' fehlt' : x.neu ? ' wieder da' : ''));
  function tuneGruende(datum) {
    const E = rowsOf('erholung') || [], e = E.find((r) => r.date === datum); if (!e) return null;
    const FZ = faktoren(e); if (!FZ) return { e, F: [], Z: null, deckel: null, V: null, gestern: null };
    const v = E.find((r) => r.date === iso(toDay(datum) - DAY));
    const V = v && v.tune_in ? window.tfTune.vergleiche(v.tune_in, e.tune_in) : null;
    let gestern = null;
    if (V) {
      if (!V.d) gestern = 'Genau wie gestern (' + V.von + ')';
      else {
        const L = V.teile.filter((x) => x.p).sort((a, b) => Math.abs(b.p) - Math.abs(a.p)), rest = L.slice(3).reduce((a, x) => a + x.p, 0);
        gestern = Math.abs(V.d) + (Math.abs(V.d) === 1 ? ' Punkt ' : ' Punkte ') + (V.d > 0 ? 'mehr' : 'weniger') + ' als gestern (' + V.von + '): ' + L.slice(0, 3).map((x) => vglName(x) + ' ' + pkt(x.p)).join(', ') + (rest ? ', übrige ' + pkt(rest) : '');
      }
    }
    return { e, F: FZ.F, Z: FZ.Z, deckel: FZ.deckel, V, gestern, vortag: v || null };
  }
  /* Version 29: systematische Datenqualität je Messwert – letzte Nacht, Abdeckung der 14 Nächte davor (inklusive),
     Basis für deinen Normalbereich und Auffälliges (unplausible Werte, weit außerhalb deines Normals, verworfene Nächte).
     Urteil: gut · eingeschränkt · schwach. Der Check-in zählt mit, senkt das Urteil aber nicht – sein Fehlen steht im Spielraum. */
  function qualitaet(datum) {
    const E = rowsOf('erholung') || [], by = new Map(E.map((r) => [r.date, r])), e = by.get(datum) || {};
    const ck = new Set((A().raw('checkins') || []).filter((c) => c && c.date).map((c) => c.date));
    const tage = []; for (let i = 0; i < 14; i++) tage.push(iso(toDay(datum) - i * DAY));
    const n = (f) => tage.filter((d) => f(by.get(d) || {})).length;
    const Z = [
      { k: 'hrv', name: 'HRV', da: e.hrv != null, wert: e.hrv != null ? zt(e.hrv) + ' ms' : null, n14: n((r) => r.hrv != null), basis: e.basis_n || 0,
        auff: e.hrv != null && (e.hrv < 10 || e.hrv > 250) ? 'unplausibler Wert' : e.z_hrv != null && Math.abs(e.z_hrv) >= 3 ? 'weit außerhalb deines Normals – Messfehler möglich' : e.hrv != null && e.roh_schlaf_h != null && e.roh_schlaf_h < 4 ? 'kurze Nacht – HRV weniger verlässlich' : null },
      { k: 'rhr', name: 'Ruhepuls', da: e.rhr != null, wert: e.rhr != null ? e.rhr + ' bpm' : null, n14: n((r) => r.rhr != null), basis: e.rhr_basis_n || 0,
        auff: e.rhr != null && (e.rhr < 30 || e.rhr > 100) ? 'unplausibler Wert' : e.z_rhr != null && Math.abs(e.z_rhr) >= 3 ? 'weit außerhalb deines Normals' : null },
      { k: 'schlaf', name: 'Schlaf', da: e.schlaf_h != null, wert: e.schlaf_h != null && e.schlaf_hm ? e.schlaf_hm + ' h' : null, n14: n((r) => r.schlaf_h != null), basis: e.schlaf_basis_n || 0,
        auff: e.schlaf_h == null && e.roh_schlaf_h != null ? 'Nacht verworfen (unter 3 oder über 13 Stunden)' : null },
      { k: 'checkin', name: 'Check-in', da: ck.has(datum), wert: e.befinden_summe != null ? e.befinden_summe + '/25' : null, n14: tage.filter((d) => ck.has(d)).length, basis: e.befinden_n || 0, auff: null, optional: true },
    ];
    const h = Z[0], schwach = [], ein = [];
    if (!h.da) (e.hrv_ersatz ? ein : schwach).push(e.hrv_ersatz ? 'keine HRV in dieser Nacht – Tune nimmt deinen 7-Tage-Schnitt' : 'keine HRV in dieser Nacht – ohne HRV kein Tune'); // Version 58
    if (h.basis < 14) schwach.push('Normalbereich erst aus ' + h.basis + ' von 14 nötigen Nächten');
    if (h.n14 < 7) schwach.push('HRV nur in ' + h.n14 + ' der letzten 14 Nächte');
    Z.slice(1, 3).forEach((z) => { if (!z.da && !z.auff) ein.push(z.name + ' fehlt in dieser Nacht'); });
    Z.forEach((z) => { if (z.auff) ein.push(z.name + ': ' + z.auff); });
    if (h.n14 >= 7 && h.n14 < 11) ein.push('HRV nur in ' + h.n14 + ' der letzten 14 Nächte');
    if (h.basis >= 14 && h.basis < 28) ein.push('Normalbereich aus erst ' + h.basis + ' Nächten – ab 28 belastbarer');
    return { note: schwach.length ? 'schwach' : ein.length ? 'eingeschränkt' : 'gut', zeilen: Z, gruende: schwach.concat(ein), datum };
  }
  // Version 29: Wie sicher ist der Tune? hoch · mittel · gering – mit Gründen und dem Spielraum durch fehlende Werte
  function tuneSicherheit(e, DS) {
    if (!e || !e.tune_in || !window.tfTune) return null;
    const sp = window.tfTune.spielraum(e.tune_in, 1), Q = qualitaet(e.date), G = [];
    const alt = DS && DS.datum === e.date ? DS.alt || 0 : 0, FN = { r: 'Ruhepuls', s: 'Schlaf', b: 'Check-in', h: 'HRV der Nacht' };
    if (alt >= 1) G.push(alt === 1 ? 'Stand von gestern – die Nacht von heute ist noch nicht bei Garmin' : 'Stand von vor ' + alt + ' Tagen'); // Version 58
    if (sp && sp.fehlt.length === 1 && sp.fehlt[0] === 'h') G.push('HRV der Nacht fehlt – Tune nimmt deinen 7-Tage-Schnitt und läge zwischen ' + sp.lo + ' und ' + sp.hi); // Version 58
    else if (sp && sp.fehlt.length) G.push(sp.fehlt.map((k) => FN[k]).join(' und ') + (sp.fehlt.length > 1 ? ' fehlen' : ' fehlt') + ' – je nachdem, wie ' + (sp.fehlt.length > 1 ? 'sie ausfallen' : sp.fehlt[0] === 'b' ? 'du dich fühlst' : 'er ausfällt') + ', läge Tune zwischen ' + sp.lo + ' und ' + sp.hi);
    Q.gruende.forEach((g) => { if (!/fehlt in dieser Nacht/.test(g)) G.push(g.charAt(0).toUpperCase() + g.slice(1)); });
    const nf2 = sp ? sp.fehlt.length : 0;
    const stufe = alt >= 2 || Q.note === 'schwach' || nf2 >= 2 || (alt >= 1 && nf2) ? 'gering' : alt === 1 || nf2 || Q.note === 'eingeschränkt' ? 'mittel' : 'hoch';
    return { stufe, gruende: G, spiel: sp, Q, alt };
  }
  function tuneLage() { // Version 29: für die Trainingsempfehlung – wie aktuell, wie sicher, was fehlt
    const H = heute(), DS = datenstand(), e = H ? (rowsOf('erholung') || []).find((r) => r.date === H.date) : null;
    return { H, DS, e, S: e ? tuneSicherheit(e, DS) : null, frisch: !!(H && H.score != null && DS.alt === 0), alt: DS.alt };
  }
  function warumZeigen(H, DS) { // Version 51: auf Heute eine Zeile Gründe und höchstens ein Satz – alles Weitere steht unter „Warum dieser Wert“
    const W = $('#home-warum'); if (!W) return;
    W.replaceChildren();
    const G = H.score != null ? tuneGruende(H.date) : null;
    if (!G || !G.F.length) { if (DS && DS.stufe !== 'ok' && DS.text) W.appendChild(el('span', { class: 'tf-hero-gestern', text: DS.text })); return; }
    const chip = (cls, t, p) => el('span', { class: 'tf-hero-g ' + cls }, el('i', { 'aria-hidden': 'true' }), t + ' ', el('b', { class: 'num', text: pkt(p) }));
    const chips = [];
    if (G.deckel) chips.push(chip('deckel', 'Grenze', G.deckel.p));
    G.F.slice(0, G.deckel ? 2 : 3).forEach((f) => chips.push(chip(f.r > 0 ? 'hilft' : f.r < 0 ? 'bremst' : 'neutral', f.k === 'hrv' && G.e.hrv_ersatz ? 'HRV Ø 7 Tage' : F_NAME[f.k], f.p))); // Version 58
    W.append(el('span', { class: 'tf-hero-wk', text: 'Warum ' + H.score + '? Von 50, deinem normalen Tag:' }), el('span', { class: 'tf-hero-gr' }, ...chips));
    // ein Satz, in dieser Reihenfolge: eine Grenze, die greift · geringe Sicherheit · der Vergleich mit gestern · „alles normal“
    const S = tuneSicherheit(G.e, DS);
    const satz = G.deckel ? [grenzeText(G.deckel, G.e) + ' – Tune bleibt höchstens ' + G.deckel.cap + ', egal wie gut der Rest ist', '']
      : S && S.stufe !== 'hoch' ? ['Sicherheit ' + S.stufe + ': ' + S.gruende[0], ' tf-hero-sicher ' + S.stufe]
        : G.gestern ? [G.gestern, '']
          : G.F.every((f) => f.r === 0) ? ['Alles in deinem Normalbereich – kein Wert verschiebt Tune um mehr als einen Punkt', ''] : null;
    if (satz) W.appendChild(el('span', { class: 'tf-hero-gestern' + satz[1], text: satz[0] }));
    W.appendChild(el('span', { class: 'tf-hero-mehr' }, 'Warum dieser Wert', svgIco('i-chev')));
  }
  // Wie aktuell und wie vollständig sind die Daten? ok · teil · alt · fehler · ohne
  function datenstand() {
    const S = A().state || {}, H = heute(), E = rowsOf('erholung') || [], h0 = localDate();
    if (S.ohne && !(A().konto && A().konto().garmin)) return { stufe: 'ohne' };
    const st = S.stand || null, f = S.fehler || null, datum = H ? H.date : null;
    const alt = datum ? Math.round((toDay(h0) - toDay(datum)) / DAY) : null;
    const e = datum ? E.find((r) => r.date === datum) || {} : {};
    const fehlt = []; if (datum) { if (e.hrv == null) fehlt.push('HRV'); if (e.rhr == null) fehlt.push('Ruhepuls'); if (e.schlaf_h == null) fehlt.push('Schlaf'); }
    const da = new Set(E.filter((r) => r.hrv != null || r.schlaf_h != null || r.rhr != null).map((r) => r.date)), erst = E.length ? E[0].date : null;
    const luecken = []; if (datum) for (let i = 1; i <= 14; i++) { const d = iso(toDay(datum) - i * DAY); if (erst && d >= erst && !da.has(d)) luecken.push(d); } // nur bis zum letzten Datentag – was danach fehlt, ist noch nicht abgerufen
    const wtag = (d) => { const t = toDay(d); return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][t.getUTCDay()] + ' ' + t.getUTCDate() + '.' + (t.getUTCMonth() + 1) + '.'; };
    const datumLang = datum ? wtag(datum) : '–';
    const fehler = !!(f && (!st || f.at > st.at)); // letzter Abruf fehlgeschlagen – zählt als Warnung nur, wenn die Daten dadurch nicht aktuell sind
    let stufe = !datum || alt >= 2 ? (fehler ? 'fehler' : 'alt') : alt === 1 ? (fehler ? 'fehler' : 'teil') : fehlt.length ? 'teil' : 'ok', kurz, titel, text;
    if (stufe === 'fehler') { kurz = datum ? 'Stand ' + datumLang : 'noch keine Daten'; titel = 'Letzter Abruf von Garmin fehlgeschlagen'; text = (f.text || 'Garmin hat nicht geantwortet.') + (datum ? ' Tune und Empfehlung zeigen noch den Stand von ' + datumLang : ''); }
    else if (stufe === 'alt') { kurz = datum ? 'Stand ' + datumLang : 'noch keine Daten'; titel = datum ? 'Keine neuen Garmin-Daten seit ' + datumLang : 'Noch keine Garmin-Daten'; text = datum ? 'Tune, Empfehlung und Plan zeigen den Stand von vor ' + alt + ' Tagen. Meist hat die Uhr nicht mit Garmin Connect synchronisiert – öffne Garmin Connect auf dem Handy, dann hier „Aktualisieren“.' : 'Sobald Garmin die erste Nacht liefert, entsteht dein Tune.'; }
    else if (alt === 1) { kurz = 'Stand gestern · Nacht fehlt noch'; titel = 'Die Nacht von heute ist noch nicht bei Garmin'; text = 'Meist hat die Uhr noch nicht mit Garmin Connect synchronisiert – öffne Garmin Connect auf dem Handy. Dreiklang fragt alle 3 Minuten nach, solange die App offen ist, sonst etwa alle zwei Stunden. Sobald die Nacht da ist, rechnet Tune neu. Bis dahin steht hier der Stand von gestern.'; } // Version 58
    else if (fehlt.length) { kurz = 'heute Nacht · ohne ' + fehlt.join(', '); titel = 'Heute Nacht ohne ' + fehlt.join(' und '); text = fehlt.includes('HRV') ? (e.hrv_ersatz ? 'Die Uhr hat heute Nacht keine HRV gemessen (zu locker, nicht getragen oder Akku leer). Tune rechnet mit deinem 7-Tage-Schnitt der HRV und ist dadurch weniger sicher.' : 'Ohne HRV gibt es heute keinen Tune-Wert – die Uhr hat nachts keine HRV gemessen (nicht getragen, zu locker oder Akku leer), und für einen 7-Tage-Schnitt fehlen Nächte.') : 'Tune stützt sich heute auf weniger Werte und ist dadurch unsicherer.'; }
    else { kurz = 'heute Nacht · vollständig'; titel = 'Daten von heute Nacht'; text = 'HRV, Ruhepuls und Schlaf sind da.'; }
    return { stufe, kurz, titel, text, datum, datumLang, alt, fehlt, luecken, st, f: fehler ? f : null, abrufFehler: fehler, e, wtag };
  }
  function datenstandZeigen() {
    const DS = datenstand(), box = $('#home-datenstand'), ak = document.getElementById('tf-aktuell');
    if (ak) { ak.classList.toggle('alt', DS.stufe === 'alt' || DS.stufe === 'teil'); ak.classList.toggle('fehler', !!DS.abrufFehler); if (!ak.dataset.v28) { ak.dataset.v28 = '1'; ak.addEventListener('click', () => geh('profil/garmin')); } }
    if (!box) return DS;
    if (DS.stufe !== 'alt' && DS.stufe !== 'fehler' && DS.alt !== 1) { box.replaceChildren(); return DS; } // Version 58: auch, solange die Nacht von heute fehlt
    const jetzt = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-primary' }, svgIco('i-sync'), ' Aktualisieren');
    jetzt.addEventListener('click', () => A().refresh());
    const mehr = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-btn-plain' }, 'Was heißt das?'); // Version 51: die Erklärung steht im Datenstand – hier nur, was los ist und was hilft
    mehr.addEventListener('click', () => geh('profil/garmin'));
    box.replaceChildren(el('article', { class: 'tf-card tf-datenstand ' + DS.stufe, id: 'karte-datenstand', role: 'status' },
      el('div', { class: 'tf-ds-k' }, el('i', { class: 'tf-ds-p', 'aria-hidden': 'true' }), el('b', { text: DS.titel })),
      DS.alt === 1 && DS.stufe !== 'fehler' ? el('p', { class: 'tf-ds-sub', text: 'Dreiklang fragt alle 3 Minuten bei Garmin nach' + (DS.st && DS.st.at ? ' · zuletzt ' + A().relTime(DS.st.at) : '') }) : null, // Version 58
      el('div', { class: 'tf-form-actions' }, jetzt, mehr)));
    return DS;
  }

  /* ---------- Version 28: Tune im Detail – warum dieser Wert, Trend und Datenqualität, Verlauf 7/30/90 ---------- */
  function serie(E, datum, key, test) { // wie viele Tage in Folge (bis einschließlich datum) erfüllt der Wert die Bedingung?
    let n = 0; const by = new Map(E.map((r) => [r.date, r]));
    for (let i = 0; i < 60; i++) { const r = by.get(iso(toDay(datum) - i * DAY)); if (!r || r[key] == null || !test(r[key])) break; n++; }
    return n;
  }
  function warumKarte(sel) {
    const box = $('#karte-warum'); if (!box) return;
    const E = rowsOf('erholung') || [], G = tuneGruende(sel.date), DS = datenstand();
    box.replaceChildren(el('div', { class: 'tf-card-head' }, el('span', { class: 'tf-badge', style: '--c:var(--tf-blue)' }, svgIco('i-target')),
      el('div', null, el('h2', { text: 'Warum dieser Wert?' }), el('div', { class: 'tf-sub', text: 'Tune = 50 (dein normaler Tag) + die Beiträge deiner Werte, in Punkten' }))));
    box.appendChild(el('p', { class: 'tf-tw-skala' }, el('b', { text: '50' }), ' ist ein ganz normaler Tag für dich, ', el('b', { text: 'ab 67' }), ' ein besserer (grün), ', el('b', { text: 'unter 34' }), ' ein deutlich schlechterer (rot).'));
    if (!G || !G.F.length) { box.appendChild(el('p', { class: 'tf-note', text: sel.score == null ? 'Für diesen Tag gibt es noch keinen Wert – ' + ((sel.basis_n || 0) < 14 ? 'deine Basis entsteht noch (' + (sel.basis_n || 0) + ' von 14 Nächten).' : 'es fehlt die HRV der Nacht.') : 'Keine Einflüsse für diesen Tag.' })); qualiTeil(box, sel, DS); return; }
    // Beiträge in Punkten: Balken nach links bremst, nach rechts hilft – die Summe geht genau auf
    const max = Math.max(10, ...G.F.map((f) => Math.abs(f.p)), G.deckel ? Math.abs(G.deckel.p) : 0);
    const wert = { hrv: sel.hrv != null ? zt(sel.hrv) + ' ms' + (sel.hrv7 != null ? ' · Ø 7 Tage ' + zt(sel.hrv7) + ' ms' : '') : sel.hrv_ersatz && sel.hrv7 != null ? 'Nacht fehlt · Ø 7 Tage ' + sel.hrv7 + ' ms' : '–', rhr: sel.rhr != null ? sel.rhr + ' bpm' : '–', schlaf: sel.schlaf_hm && sel.schlaf_hm !== '–' ? sel.schlaf_hm + ' h' : '–', befinden: sel.befinden_summe != null ? sel.befinden_summe + '/25' : '–' };
    const norm = { hrv: sel.hrv_lo != null ? 'normal ' + sel.hrv_lo + '–' + sel.hrv_hi + ' ms' : '', rhr: sel.rhr_lo != null ? 'normal ' + Math.round(sel.rhr_lo) + '–' + Math.round(sel.rhr_hi) + ' bpm' : '', schlaf: sel.leistung_pct != null ? sel.leistung_pct + ' % des Bedarfs' + (sel.bedarf_hm ? ' (' + sel.bedarf_hm + ' h)' : '') : '', befinden: sel.befinden_basis ? 'aus deinem Check-in' : 'Normal entsteht' };
    const zeile = (cls, name, gw, sub, p) => el('div', { class: 'tf-tw ' + cls, role: 'listitem' },
      el('span', { class: 'tf-tw-n' }, el('b', null, name, gw ? ' ' : null, gw ? el('span', { class: 'tf-tw-gw', text: gw }) : null), el('small', { text: sub })),
      el('span', { class: 'tf-tw-bar', 'aria-hidden': 'true' }, el('i', { style: (p < 0 ? 'right:50%;' : 'left:50%;') + 'width:' + Math.max(1, Math.round((Math.abs(p) / max) * 50)) + '%' })),
      el('b', { class: 'tf-tw-t num', text: pkt(p) }));
    const L = G.F.map((f) => zeile(f.r > 0 ? 'hilft' : f.r < 0 ? 'bremst' : 'neutral', F_NAME[f.k], 'zählt ' + Math.round(f.g * 100) + ' %', wert[f.k] + (norm[f.k] ? ' · ' + norm[f.k] : ''), f.p));
    const cap = G.Z.deckel;
    if (cap.cap < 100) L.push(zeile('deckel' + (G.deckel ? '' : ' aus'), 'Grenze', null, grenzeText(cap, sel) + ' · höchstens ' + cap.cap + (G.deckel ? '' : ' – greift heute nicht, Tune liegt darunter'), cap.p));
    else if (cap.p) L.push(zeile('neutral', 'Rundung', null, 'Tune wird auf ganze Punkte gerundet und liegt zwischen 1 und 99', cap.p));
    box.appendChild(el('div', { class: 'tf-tw-liste', role: 'list' }, ...L));
    const teile = G.F.map((f) => (f.p < 0 ? '− ' : '+ ') + Math.abs(f.p) + ' ' + F_NAME[f.k]).concat(cap.p ? [(cap.p < 0 ? '− ' : '+ ') + Math.abs(cap.p) + (cap.cap < 100 ? ' Grenze' : ' Rundung')] : []);
    box.appendChild(el('p', { class: 'tf-tw-summe num' }, el('b', { text: G.Z.wert + ' = ' }), '50 ' + teile.join(' ')));
    // Gegenüber gestern: ebenfalls exakt aufgeteilt
    if (G.V && G.V.d) box.appendChild(el('div', { class: 'tf-tw-vgl' }, el('small', { text: 'Gegenüber gestern: ' + G.V.von + ' → ' + G.V.nach + ' (' + pkt(G.V.d) + ')' }),
      el('div', { class: 'tf-tw-qs' }, ...G.V.teile.filter((x) => x.p).sort((a, b) => Math.abs(b.p) - Math.abs(a.p)).map((x) => el('span', { class: 'tf-tw-qc ' + (x.p > 0 ? 'plus' : 'minus') }, vglName(x) + ' ', el('b', { class: 'num', text: pkt(x.p) }))))));
    const notes = [];
    if (G.deckel) notes.push(grenzeText(G.deckel, sel) + ': Tune bleibt höchstens ' + G.deckel.cap + ', auch wenn die anderen Werte gut sind – ohne Grenze wären es ' + Math.min(99, Math.max(1, Math.round(G.Z.roh))) + '.');
    // Version 63: Zyklus – was Tune für diese Nacht als normal ansieht (deine eigene Kurve, zweite gegen erste Zyklushälfte)
    if (sel.zy_rhr != null && (sel.zy_rhr || sel.zy_hrv_pct)) { const vz = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), d); notes.push('Zyklus berücksichtigt (Tag ' + sel.zy_tag + ', ' + (sel.zy_phase === 'zweite' || sel.zy_phase === 'vor' ? 'zweite' : 'erste') + ' Hälfte): Ein Ruhepuls von ' + vz(sel.zy_rhr, 1) + ' und eine HRV von ' + vz(sel.zy_hrv_pct, 0) + ' % gegenüber deinem Schnitt sind in dieser Hälfte bei dir normal – das zählt weder für noch gegen dich.'); }
    // Trend gegen Einzelwert: ein schwacher Morgen zählt weniger als eine schwache Woche
    if (sel.z_hrv != null) {
      const nU = serie(E, sel.date, 'z_hrv', (z) => z <= -0.5), nO = serie(E, sel.date, 'z_hrv', (z) => z >= 0.5);
      if (sel.z_hrv <= -0.5) notes.push(nU >= 3 ? 'HRV seit ' + nU + ' Tagen unter deinem Normal – das ist ein Trend, kein Ausreißer.' : sel.z_hrv7 != null && sel.z_hrv7 > -0.5 ? 'HRV heute unter Normal, im 7-Tage-Schnitt aber im Normalbereich – ein einzelner Morgen. Der Wochenschnitt zählt mit 30 %, damit ein Ausreißer nicht alles kippt.' : 'HRV heute unter deinem Normal.');
      else if (sel.z_hrv >= 0.5 && nO >= 3) notes.push('HRV seit ' + nO + ' Tagen über deinem Normal.');
    }
    if (sel.z_rhr != null) { const nR = serie(E, sel.date, 'z_rhr', (z) => z <= -0.5); if (nR >= 3) notes.push('Ruhepuls seit ' + nR + ' Tagen erhöht – oft ein Zeichen für Müdigkeit, Stress oder einen beginnenden Infekt.'); }
    if (notes.length) box.appendChild(el('ul', { class: 'tf-tw-notes' }, ...notes.map((t) => el('li', { text: t }))));
    qualiTeil(box, sel, DS);
    box.appendChild(el('p', { class: 'tf-note tf-tw-methode', text: 'So sind die Punkte aufgeteilt: Tune ist keine einfache Summe (eine Kurve und feste Grenzen), deshalb wird jeder Wert in allen möglichen Reihenfolgen dazugenommen und sein Zuwachs gemittelt. So gehen die Beiträge genau auf. Tune ist eine Einordnung, keine medizinische Aussage – eine gute Tagesform ist keine Freigabe fürs Training.' }));
    box.appendChild(el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Shapley 1953 · Lundberg & Lee, NeurIPS 2017 · Plews et al., Int J Sports Physiol Perform 2013 · Kiviniemi et al., Eur J Appl Physiol 2007' })));
  }
  // Version 29: Wie sicher ist der Wert? – Spielraum durch fehlende Werte und die Datenqualität dieser Nacht
  function qualiTeil(box, sel, DS) {
    const S = tuneSicherheit(sel, DS), Q = S ? S.Q : qualitaet(sel.date);
    const chip = (z) => el('span', { class: 'tf-tw-qc' + (z.da ? ' da' : '') + (z.auff ? ' auff' : '') }, svgIco(z.da && !z.auff ? 'i-check' : 'i-x'), z.name);
    const basisOk = (Q.zeilen[0].basis || 0) >= 14;
    box.appendChild(el('div', { class: 'tf-tw-q tf-tw-sicher ' + (S ? S.stufe : Q.note), id: 'tune-sicherheit' },
      el('small', { text: 'Wie sicher ist der Wert?' }),
      el('b', { text: S ? 'Sicherheit ' + S.stufe : 'Datenqualität ' + Q.note }),
      S && S.gruende.length ? el('ul', { class: 'tf-tw-sg' }, ...S.gruende.map((g) => el('li', { text: g }))) : el('span', { class: 'tf-tw-qt', text: 'Alle Werte da, Normalbereich aus ' + Math.min(Q.zeilen[0].basis, 60) + ' Nächten, nichts Auffälliges.' }),
      el('div', { class: 'tf-tw-qs' }, ...Q.zeilen.map(chip), el('span', { class: 'tf-tw-qc' + (basisOk ? ' da' : '') }, svgIco(basisOk ? 'i-check' : 'i-x'), 'Basis ' + Math.min(Q.zeilen[0].basis || 0, 99) + ' Nächte'))));
  }
  let tvBereich = (() => { try { const v = +localStorage.getItem('tf:tune-bereich'); return [7, 30, 90].includes(v) ? v : 30; } catch (e) { return 30; } })();
  function tuneVerlauf(E, sel) {
    const box = $('#karte-tuneverlauf'); if (!box) return;
    const H = heute(), bis = H ? H.date : localDate();
    const by = new Map(E.map((r) => [r.date, r])), tage = []; for (let i = tvBereich - 1; i >= 0; i--) { const d = iso(toDay(bis) - i * DAY); tage.push({ d, r: by.get(d) }); }
    const mit = tage.filter((t) => t.r && t.r.score != null), sc = mit.map((t) => t.r.score), avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null;
    const gruen = mit.filter((t) => t.r.ampel === 'gruen').length, rot = mit.filter((t) => t.r.ampel === 'rot').length;
    const halb = (a, b) => { const x = mit.filter((t) => t.d > iso(toDay(bis) - a * DAY) && t.d <= iso(toDay(bis) - b * DAY)).map((t) => t.r.score); return x.length >= 3 ? x.reduce((p, q) => p + q, 0) / x.length : null; };
    const jetzt7 = halb(7, 0), davor7 = halb(14, 7), diff = jetzt7 != null && davor7 != null ? Math.round(jetzt7 - davor7) : null;
    const titel = avg == null ? 'Noch kein Verlauf' : 'Im Schnitt ' + avg + ' – ' + gruen + (gruen === 1 ? ' grüner' : ' grüne') + ', ' + rot + (rot === 1 ? ' roter Tag' : ' rote Tage');
    const sub = diff == null ? (mit.length + ' von ' + tvBereich + ' Tagen mit Wert') : Math.abs(diff) < 3 ? 'Letzte 7 Tage etwa wie die 7 davor' : 'Letzte 7 Tage im Schnitt ' + Math.abs(diff) + ' Punkte ' + (diff > 0 ? 'höher' : 'niedriger') + ' als die 7 davor';
    const seg = el('div', { class: 'tf-seg tf-tv-seg', role: 'group', 'aria-label': 'Zeitraum' }, ...[7, 30, 90].map((n) => { const b = el('button', { type: 'button', 'aria-pressed': String(n === tvBereich) }, n + ' T.'); b.addEventListener('click', () => { tvBereich = n; try { localStorage.setItem('tf:tune-bereich', String(n)); } catch (e) { /* egal */ } tuneVerlauf(E, sel); }); return b; }));
    const W = Math.max(280, Math.min(720, (box.clientWidth || 340) - 40)), Hh = 120, top = 8, bot = 18, n = tage.length, bw = W / n, gap = n > 40 ? 1 : 3;
    const y = (v) => top + (1 - v / 100) * (Hh - top - bot);
    const sv = svg('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: '100%', height: Hh, class: 'tf-tv', role: 'img', 'aria-label': titel });
    [[67, 'grün ab 67'], [34, 'rot unter 34']].forEach(([v]) => svg('line', { x1: 0, x2: W, y1: y(v), y2: y(v), class: 'tf-tv-g' }, sv));
    svg('line', { x1: 0, x2: W, y1: y(50), y2: y(50), class: 'tf-tv-50' }, sv);
    tage.forEach((t, i) => {
      const x = i * bw + gap / 2, w = Math.max(1, bw - gap);
      if (!t.r || t.r.score == null) { svg('rect', { x, y: y(2), width: w, height: 2, rx: 1, class: 'tf-tv-leer' }, sv); return; }
      const r = svg('rect', { x, y: y(t.r.score), width: w, height: Math.max(2, y(0) - y(t.r.score)), rx: Math.min(3, w / 2), fill: col(AMPEL[t.r.ampel] || 'gray'), opacity: t.d === sel.date ? 1 : 0.75, class: 'tf-tv-b' }, sv);
      r.appendChild(svg('title', {})).textContent = fmtDay(toDay(t.d)) + ': Tune ' + t.r.score;
      r.addEventListener('click', () => dash.setParams({ tag: t.d === (H && H.date) ? null : t.d }));
    });
    const tx = (x, t, a) => { const e = svg('text', { x, y: Hh - 4, 'text-anchor': a, class: 'tf-tv-x' }, sv); e.textContent = t; };
    tx(0, fmtDay(toDay(tage[0].d)), 'start'); tx(W, fmtDay(toDay(tage[n - 1].d)), 'end');
    const l50 = svg('text', { x: 2, y: y(50) - 4, 'text-anchor': 'start', class: 'tf-tv-x tf-tv-lab' }, sv); l50.textContent = 'dein Normal (50)';
    box.replaceChildren(el('div', { class: 'tf-card-head' }, el('div', null, el('h2', { text: titel }), el('div', { class: 'tf-sub', text: sub }))), el('div', { class: 'tf-tv-ctrl' }, seg), sv);
  }

  /* ---------- TAGESFORM im Detail: Ring, Treiber, 14 Tage ---------- */
  function renderTagesform() {
    const sec = $('#tagesform');
    fill(sec);
    const H = heute();
    const E = rowsOf('erholung');
    if (!H || !E) { if (failedAny('erholung', 'heute')) failed($('#ring-tagesform')); return; }
    const p = params();
    const sel = (p.tag && E.find((r) => r.date === p.tag)) || E.find((r) => r.date === H.date) || E[E.length - 1];
    const w = 'date=' + sel.date;
    // Ring
    const progress = sel.score != null ? sel.score / 100 : Math.min(1, (sel.basis_n || 0) / 14);
    ring($('#ring-tagesform'), sel.score, sel.ampel, progress, 'tagesform');
    const rw = mark($('#ring-wert'), 'erholung', 'score', w); rw.textContent = sel.score == null ? '–' : String(sel.score); rw.classList.remove('dash-skeleton');
    zaehlen(rw, sel.score, 'tagesform');
    $('#ring-pct').style.display = sel.score == null ? 'none' : '';
    const sl = mark($('#status-label'), 'erholung', 'label', w); sl.textContent = sel.label; sl.classList.remove('dash-skeleton');
    $('#status-punkt').style.background = col(AMPEL[sel.ampel] || 'gray');
    const gr = mark($('#status-grund'), 'erholung', 'grund', w); gr.textContent = sel.grund || (sel.score == null ? 'Noch zu wenige Nächte für deine Basis' : 'Kein limitierender Faktor');
    const wt = mark($('#status-wtag'), 'erholung', 'wtag', w); wt.textContent = sel.wtag;
    const dt = mark($('#status-datum'), 'erholung', 'datum', w); dt.textContent = sel.datum;
    $('#status-ansicht').hidden = sel.date === H.date;
    // Treiber
    const setv = (id, field, v) => { const e = mark($(id), 'erholung', field, w); e.textContent = v == null ? '–' : zt(v); };
    setv('#treiber-hrv-wert', 'hrv', sel.hrv); setv('#treiber-hrv-delta', 'hrv_delta_txt', sel.hrv_delta_txt);
    setv('#treiber-rhr-wert', 'rhr', sel.rhr); setv('#treiber-rhr-delta', 'rhr_delta_txt', sel.rhr_delta_txt);
    setv('#treiber-schlaf-wert', 'schlaf_hm', sel.schlaf_hm); setv('#treiber-schlaf-pct', 'leistung_pct', sel.leistung_pct);
    zbar($('#treiber-hrv-z'), sel.z_hrv, col('fg'));
    zbar($('#treiber-rhr-z'), sel.z_rhr, col('fg'));
    zbar($('#treiber-schlaf-z'), sel.z_schlaf, col('fg'));
    // Befinden aus dem Check-in
    const bv = $('#treiber-befinden-wert'), bs = $('#treiber-befinden-sub');
    if (sel.befinden_summe != null) {
      mark(bv, 'erholung', 'befinden_summe', w); bv.textContent = String(sel.befinden_summe);
      bs.textContent = !sel.befinden_basis ? 'Normal entsteht (' + Math.min(7, (sel.befinden_n || 0) + 1) + ' von 7)' : sel.z_befinden >= 0.5 ? 'über deinem Normal' : sel.z_befinden <= -0.5 ? 'unter deinem Normal' : 'im Normalbereich';
    } else { bv.textContent = '–'; bs.textContent = 'kein Check-in'; }
    zbar($('#treiber-befinden-z'), sel.z_befinden, col('fg'));
    // Leiste
    const strip = $('#tagesleiste'); strip.replaceChildren();
    const byDate = new Map(E.map((r) => [r.date, r]));
    for (let i = 13; i >= 0; i--) {
      const d = iso(toDay(H.date) - i * DAY), r = byDate.get(d), dd = toDay(d);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tf-day';
      const has = r && (r.score != null || r.schlaf_h != null);
      if (!has) b.disabled = true;
      b.setAttribute('aria-pressed', String(sel.date === d));
      b.setAttribute('aria-label', fmtDay(dd) + (r && r.score != null ? ', Tune ' + r.score : ', keine Daten'));
      const wd = document.createElement('span'); wd.className = 'tf-wd'; wd.textContent = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][dd.getUTCDay()];
      const mini = document.createElement('span'); mini.className = 'tf-mini';
      const ms = svg('svg', { width: 34, height: 34, viewBox: '0 0 34 34' }, mini);
      const rr = 14, circ = 2 * Math.PI * rr;
      svg('circle', { cx: 17, cy: 17, r: rr, fill: 'none', stroke: col('fill'), 'stroke-width': 4, 'stroke-dasharray': has ? null : '2 3' }, ms);
      if (r && r.score != null) svg('circle', { cx: 17, cy: 17, r: rr, fill: 'none', stroke: col(AMPEL[r.ampel]), 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': (circ * r.score) / 100 + ' ' + circ, transform: 'rotate(-90 17 17)' }, ms);
      const val = document.createElement('span');
      if (r && r.score != null) { mark(val, 'erholung', 'score', 'date=' + d); val.textContent = String(r.score); }
      mini.appendChild(val);
      const dn = document.createElement('span'); dn.className = 'tf-dn'; dn.textContent = dd.getUTCDate() + '.';
      b.append(wd, mini, dn);
      if (has) b.addEventListener('click', () => dash.setParams({ tag: d === H.date ? null : d }));
      strip.appendChild(b);
    }
    warumKarte(sel); tuneVerlauf(E, sel); // Version 28
    // Weiter zu den Treibern
    const links = $('#tagesform-links');
    if (links && !links.childElementCount) {
      [['gesundheit/hrv', 'HRV im Verlauf', 'i-wave', 'purple', 'Wie ausgeruht dein Nervensystem ist'], ['gesundheit/puls', 'Ruhepuls & Atmung', 'i-heart', 'pink', 'Ruhepuls, Atemfrequenz, autonomer Status'], ['gesundheit/schlaf', 'Schlaf', 'i-moon', 'indigo', 'Dauer, Phasen und Rhythmus'], ['gesundheit/checkin', 'Check-in', 'i-smile', 'green', 'Wie du dich fühlst – fließt in den Wert ein'], ['wissen/tagesform', 'So entsteht der Wert', 'i-book', 'yellow', 'Einfach erklärt, mit Quellen']]
        .forEach(([r, t, icon, farbe, sub]) => links.appendChild(zeile(r, t, icon, farbe, sub)));
    }
  }
  // Listenzeile mit Symbol, Titel, Untertitel und Pfeil – führt zu einer Route
  function zeile(r, titel, icon, farbe, sub, wert) {
    const b = el('button', { type: 'button', class: 'tf-zeile' },
      el('span', { class: 'tf-zeile-ico', style: '--c:var(--tf-' + farbe + ')' }, svgIco(icon)),
      el('span', { class: 'tf-zeile-t' }, el('b', { text: titel }), sub ? el('small', { text: sub }) : null),
      wert ? el('span', { class: 'tf-zeile-w', text: wert }) : null,
      svgIco('i-chev'));
    b.lastChild.classList.add('tf-chev');
    b.addEventListener('click', () => geh(r));
    return b;
  }

  /* ---------- ERHOLUNG ---------- */
  // Einordnung des HRV-Korridors (7-Tage-Schnitt gegen Normalbereich, mit Ruhepuls und Last gelesen)
  const KORR = { normal: 'green', puls: 'yellow', sympathisch: 'red', saettigung: 'indigo', parasympathisch: 'teal', hyper: 'orange', unklar: 'gray' };
  const KORR_KURZ = { normal: 'normal', puls: 'Ruhepuls erhöht', sympathisch: 'sympathisch belastet', saettigung: 'parasympathische Sättigung', parasympathisch: 'parasympathisch erholt', hyper: 'Hyperaktivität?', unklar: 'uneindeutig' };
  function korridorLeiste(P, KO, from, to, range) { // Farbleiste je Tag, exakt unter der Zeitachse des HRV-Diagramms
    const box = $('#korridor-strip'); if (!box) return;
    box.replaceChildren();
    const R = [...KO.values()].filter((r) => r.date >= from && r.date <= to && r.klasse);
    if (!R.length) return;
    const h = 30, s = svg('svg', { width: '100%', height: h, viewBox: '0 0 ' + P.w + ' ' + h, class: 'tf-svg', role: 'img', 'aria-label': 'Einordnung des HRV-Korridors je Tag' }, box);
    const dw = Math.max(1.2, (P.xs(toDay(to)) - P.xs(toDay(from))) / Math.max(1, range - 1));
    R.forEach((r) => { const x = P.xs(toDay(r.date)); svg('rect', { x: x - dw / 2, y: 6, width: Math.max(1, dw - (dw > 5 ? 1.5 : 0)), height: 14, rx: Math.min(3, dw / 2), fill: col(KORR[r.klasse]), opacity: 0.9 }, s); });
    hoverTime(box, { s, xs: P.xs, w: P.w, h, ml: P.ml, mr: P.mr, xb: 22, top: 4 }, R, (r) => toDay(r.date), (r) => fmtDay(toDay(r.date)), (r) => [{ label: 'Einordnung', value: r.titel, color: col(KORR[r.klasse]) }, { label: '7-Tage-HRV', value: r.hrv7 + ' ms (Korridor ' + r.lo + '–' + r.hi + ')' }, r.tage > 1 ? { label: 'seit', value: r.tage + ' Tagen' } : null].filter(Boolean));
    const vorhanden = [...new Set(R.map((r) => r.klasse))];
    box.appendChild(el('div', { class: 'tf-legend' }, ...Object.keys(KORR).filter((k) => vorhanden.includes(k)).map((k) => { const i = el('i'); i.style.background = col(KORR[k]); return el('span', null, i, KORR_KURZ[k]); })));
  }
  // Version 29: einheitliche Legende unter den Verläufen – was Fläche, Punkte und Linien bedeuten
  function legende(box, t) { if (!box || box.querySelector('.tf-legende29')) return; box.appendChild(el('div', { class: 'tf-caption tf-legende29', text: t })); }
  /* Version 28: Diagramme mit einer Aussage – ein Satz über dem Verlauf sagt, was er gerade zeigt */
  function einsichtSetzen(id, t) { const e = $(id); if (!e) return; e.textContent = t || ''; e.hidden = !t; }
  function serieBand(E, wert, lo, hi) { // Lage des letzten Werts zum Normalbereich und seit wie vielen Tagen in Folge
    const R = E.filter((r) => r[wert] != null && r[lo] != null && r[hi] != null); if (!R.length) return null;
    const lage = (r) => (r[wert] > r[hi] ? 1 : r[wert] < r[lo] ? -1 : 0), l = R[R.length - 1], L = lage(l);
    let n = 0; for (let i = R.length - 1; i >= 0 && lage(R[i]) === L; i--) { if (i < R.length - 1 && (toDay(R[i + 1].date) - toDay(R[i].date)) / DAY > 3) break; n++; }
    return { r: l, lage: L, n };
  }
  function einsichtErholung(E) {
    const tage = (n) => (n === 1 ? 'seit der letzten Nacht' : 'seit ' + n + ' Tagen');
    const h = serieBand(E, 'hrv7', 'hrv_lo', 'hrv_hi');
    einsichtSetzen('#einsicht-hrv', !h ? '' : h.lage > 0 ? 'Deine HRV liegt ' + tage(h.n) + ' über deinem Normalbereich – gut erholt'
      : h.lage < 0 ? 'Deine HRV liegt ' + tage(h.n) + ' unter deinem Normalbereich – Schlaf, Stress und Belastung im Blick behalten'
        : 'Deine HRV liegt im Normalbereich' + (h.n >= 7 ? ', ' + tage(h.n) + ' stabil' : '') + (h.r.hrv != null && h.r.hrv < h.r.hrv_lo ? ' – nur die letzte Nacht war niedriger' : ''));
    const r = serieBand(E, 'rhr7', 'rhr_lo', 'rhr_hi');
    einsichtSetzen('#einsicht-ruhepuls', !r ? '' : r.lage > 0 ? 'Dein Ruhepuls ist ' + tage(r.n) + ' erhöht – oft ein Zeichen für Müdigkeit, Stress oder einen beginnenden Infekt'
      : r.lage < 0 ? 'Dein Ruhepuls liegt ' + tage(r.n) + ' unter deinem Normalbereich – meist ein gutes Zeichen'
        : 'Dein Ruhepuls liegt im Normalbereich' + (r.n >= 7 ? ', ' + tage(r.n) + ' stabil' : ''));
  }
  function renderErholung() {
    const sec = $('#erholung'); fill(sec); rangeButtons();
    const E = rowsOf('erholung'), p = params();
    if (E) einsichtErholung(E);
    const charts = ['#chart-hrv', '#chart-ruhepuls', '#chart-quadrant', '#chart-atmung'];
    const ks = $('#korridor-strip'); if (ks) ks.replaceChildren();
    if (!E || !heute()) { if (failedAny('erholung')) charts.forEach((c) => failed($(c))); return; }
    const { rows, from, to } = windowRows(E, +p.range);
    const X = [toDay(from), toDay(to)], xf = (r) => toDay(r.date), head = (r) => WTAG[r.wtag] + ', ' + fmtDay(toDay(r.date));
    // HRV
    {
      const el = $('#chart-hrv'), v = rows.flatMap((r) => [r.hrv, r.hrv_lo, r.hrv_hi, r.hrv7]).filter((x) => x > 0);
      if (!v.length) emptyNote(el, 'Keine HRV-Messungen in diesem Zeitraum.');
      else {
        const lo = Math.min(...v) * 0.9, hi = Math.max(...v) * 1.08;
        const P = plot(el, { h: 230, y: [lo, hi], ylog: true, yticks: niceLog(lo, hi), x: X, label: 'HRV-Verlauf' });
        gapShade(P, rows.filter((r) => r.hrv).map((r) => r.date), from, to, 9);
        const rb = breaks(rows.filter((r) => r.hrv), 3);
        band(P, rb, xf, (r) => r.hrv_lo, (r) => r.hrv_hi, col('purple'), 0.14);
        areaFill(P, rb, xf, (r) => r.hrv7, col('purple'), 0.16);
        dots(P, rows, xf, (r) => r.hrv, col('purple'), 2.6, 0.4);
        line(P, rb, xf, (r) => r.hrv7, col('purple'), 2.2);
        const last = [...rows].reverse().find((r) => r.hrv); if (last) endDot(P, xf(last), last.hrv, col('purple'), last.date === to);
        const KO = new Map((rowsOf('hrv_korridor') || []).map((k) => [k.date, k]));
        hoverTime(el, P, rows.filter((r) => r.hrv), xf, head, (r) => [
          { label: 'Nacht', value: zt(r.hrv) + ' ms', color: col('purple') },
          { label: '7-Tage-Schnitt', value: r.hrv7 == null ? '–' : zt(r.hrv7) + ' ms' },
          { label: 'Normalbereich', value: r.hrv_lo == null ? 'Basis fehlt' : r.hrv_lo + '–' + r.hrv_hi + ' ms' },
          KO.get(r.date) && KO.get(r.date).klasse ? { label: 'Korridor', value: KO.get(r.date).titel, color: col(KORR[KO.get(r.date).klasse]) } : null,
        ].filter(Boolean), [{ y: (r) => r.hrv, color: col('purple') }]);
        korridorLeiste(P, KO, from, to, +p.range);
        legende(el, 'Fläche: dein Normalbereich · Punkte: einzelne Nächte · Linie: 7-Tage-Schnitt');
      }
    }
    // Ruhepuls
    {
      const el = $('#chart-ruhepuls'), v = rows.flatMap((r) => [r.rhr, r.rhr_lo, r.rhr_hi]).filter((x) => x > 0);
      if (!v.length) emptyNote(el, 'Keine Ruhepuls-Werte in diesem Zeitraum.');
      else {
        const P = plot(el, { h: 200, y: [Math.floor(Math.min(...v) - 2), Math.ceil(Math.max(...v) + 2)], x: X, label: 'Ruhepuls-Verlauf' });
        gapShade(P, rows.filter((r) => r.rhr).map((r) => r.date), from, to, 9);
        const rb = breaks(rows.filter((r) => r.rhr), 3);
        band(P, rb, xf, (r) => r.rhr_lo, (r) => r.rhr_hi, col('red'), 0.12);
        areaFill(P, rb, xf, (r) => r.rhr7, col('red'), 0.14);
        dots(P, rows, xf, (r) => r.rhr, col('red'), 2.6, 0.45);
        line(P, rb, xf, (r) => r.rhr7, col('red'), 2.2);
        const last = [...rows].reverse().find((r) => r.rhr); if (last) endDot(P, xf(last), last.rhr, col('red'), last.date === to);
        hoverTime(el, P, rows.filter((r) => r.rhr), xf, head, (r) => [
          { label: 'Ruhepuls', value: r.rhr + ' bpm', color: col('red') },
          { label: '7-Tage-Schnitt', value: r.rhr7 == null ? '–' : nf(r.rhr7, 1) + ' bpm' },
          { label: 'Normalbereich', value: r.rhr_lo == null ? 'Basis fehlt' : Math.round(r.rhr_lo) + '–' + Math.round(r.rhr_hi) + ' bpm' },
        ], [{ y: (r) => r.rhr, color: col('red') }]);
        legende(el, 'Fläche: dein Normalbereich · Punkte: einzelne Nächte · Linie: 7-Tage-Schnitt');
      }
    }
    // Quadrant
    {
      const el = $('#chart-quadrant');
      const Q = E.filter((r) => r.z_hrv7 != null && r.z_rhr7 != null && r.date <= to).slice(-28);
      const sub = $('#status-zeitraum'); sub.replaceChildren();
      if (!Q.length) { emptyNote(el, 'Noch zu wenige Nächte für eine Einordnung.'); sub.textContent = 'HRV und Ruhepuls gegen deine Norm'; }
      else {
        const a = mark(document.createElement('span'), 'erholung', 'datum', 'date=' + Q[0].date); a.textContent = Q[0].datum;
        const b = mark(document.createElement('span'), 'erholung', 'datum', 'date=' + Q[Q.length - 1].date); b.textContent = Q[Q.length - 1].datum;
        sub.append('Letzte Nächte mit Wert · ', a, '–', b);
        clear(el);
        const w = Math.max(260, el.clientWidth || 320), h = 260, pad = 8;
        const s = svg('svg', { width: '100%', height: h, viewBox: '0 0 ' + w + ' ' + h, class: 'tf-svg', role: 'img', 'aria-label': 'Autonomer Status' }, el);
        const xs = d3.scaleLinear().domain([-3, 3]).range([pad, w - pad]).clamp(true), ys = d3.scaleLinear().domain([-3, 3]).range([h - pad, pad]).clamp(true);
        const quad = [[0, 3, 'green', 'Erholt', 'end', 'top'], [-3, 3, 'purple', 'Sättigung', 'start', 'top'], [-3, 0, 'red', 'Ermüdet', 'start', 'bottom'], [0, 0, 'gray', 'Uneindeutig', 'end', 'bottom']];
        quad.forEach(([x0, y1, c, label, anchor, vpos]) => {
          svg('rect', { x: xs(x0), y: ys(y1), width: xs(x0 + 3) - xs(x0), height: ys(y1 - 3) - ys(y1), fill: col(c), opacity: 0.07 }, s);
          const t = svg('text', { class: 'tf-tick', x: anchor === 'end' ? w - pad - 8 : pad + 8, y: vpos === 'top' ? pad + 16 : h - pad - 10, 'text-anchor': anchor, 'font-weight': 500 }, s); t.textContent = label;
        });
        svg('rect', { x: xs(-0.5), y: ys(0.5), width: xs(0.5) - xs(-0.5), height: ys(-0.5) - ys(0.5), rx: 8, fill: col('fill') }, s);
        svg('line', { x1: xs(0), x2: xs(0), y1: pad, y2: h - pad, class: 'tf-axisline' }, s);
        svg('line', { x1: pad, x2: w - pad, y1: ys(0), y2: ys(0), class: 'tf-axisline' }, s);
        const pts = Q.map((r) => [xs(r.z_hrv7), ys(-r.z_rhr7)]);
        svg('path', { d: d3.line()(pts), fill: 'none', stroke: col('fg3'), 'stroke-width': 1, 'stroke-linejoin': 'round', opacity: 0.6 }, s);
        pts.forEach((p, i) => svg('circle', { cx: p[0], cy: p[1], r: i === pts.length - 1 ? 6.5 : 3.6, fill: col('indigo'), opacity: i === pts.length - 1 ? 1 : 0.25 + (0.6 * i) / pts.length, stroke: i === pts.length - 1 ? col('card') : null, 'stroke-width': 2 }, s));
        const T = tip(el), del = d3.Delaunay.from(pts);
        const qn = { erholt: 'Erholt', ermuedet: 'Ermüdet', saettigung: 'Sättigung', uneindeutig: 'Uneindeutig', normal: 'Normalbereich' };
        const mv = (ev) => { const bb = s.getBoundingClientRect(), k = w / bb.width, i = del.find((ev.clientX - bb.left) * k, (ev.clientY - bb.top) * k), r = Q[i]; T.show(pts[i][0] / k, pts[i][1] / k, WTAG[r.wtag] + ', ' + r.datum, [{ label: 'Status', value: qn[r.quadrant] || '–' }, { label: 'HRV (z)', value: nf(r.z_hrv7, 1) }, { label: 'Ruhepuls (z)', value: nf(r.z_rhr7, 1) }]); };
        s.addEventListener('pointermove', mv); s.addEventListener('pointerdown', mv); s.addEventListener('pointerleave', () => T.hide());
        const cap = document.createElement('div'); cap.className = 'tf-caption'; cap.textContent = 'Rechts: HRV über deiner Norm · oben: Ruhepuls unter deiner Norm · graues Feld: normal'; el.appendChild(cap);
      }
    }
    // Atmung
    {
      const el = $('#chart-atmung'), v = rows.flatMap((r) => [r.atem, r.atem_basis != null ? r.atem_basis + 1 : null]).filter((x) => x > 0);
      if (!v.length) emptyNote(el, 'Keine Atemfrequenz-Werte in diesem Zeitraum.');
      else {
        const P = plot(el, { h: 170, y: [Math.floor(Math.min(...v) - 1), Math.ceil(Math.max(...v) + 1)], x: X, ny: 3, label: 'Atemfrequenz-Verlauf' });
        gapShade(P, rows.filter((r) => r.atem).map((r) => r.date), from, to, 9);
        const rb = breaks(rows.filter((r) => r.atem), 3);
        line(P, rb, xf, (r) => r.atem_basis, col('teal'), 1.5);
        line(P, rb, xf, (r) => (r.atem_basis == null ? null : r.atem_basis + 1), col('fg3'), 1.5, '5 4');
        dots(P, rows, xf, (r) => r.atem, col('teal'), 2.8, 0.7);
        rows.filter((r) => r.atem_alarm).forEach((r) => svg('circle', { cx: P.xs(xf(r)), cy: P.ys(r.atem), r: 5, fill: col('red'), stroke: col('card'), 'stroke-width': 2 }, P.g));
        hoverTime(el, P, rows.filter((r) => r.atem), xf, head, (r) => [
          { label: 'Atemfrequenz', value: nf(r.atem, 1) + ' /min', color: col('teal') },
          { label: 'Basis', value: r.atem_basis == null ? '–' : nf(r.atem_basis, 1) + ' /min' },
          { label: 'Abweichung', value: r.atem_delta == null ? '–' : (r.atem_delta > 0 ? '+' : '') + nf(r.atem_delta, 1) },
        ], [{ y: (r) => r.atem, color: col('teal') }]);
      }
    }
    insights($('#erkenntnisse-erholung'), (rows) => rows.filter((r) => r.bereich === 'erholung' || r.id === 'autonom' || r.id === 'atem'));
  }

  /* ---------- SCHLAF ---------- */
  function renderSchlaf() {
    const sec = $('#schlaf'); fill(sec); rangeButtons();
    { const m = (rowsOf('schlafmuster') || []).find((x) => String(x.id) === '14'), sub = $('#kachel-effizienz .tf-tile-sub'); if (sub) sub.hidden = !(m && (m.tief_pct != null || m.rem_pct != null)); }
    const E = rowsOf('erholung'), p = params();
    if (!E || !heute()) { if (failedAny('erholung')) ['#chart-phasen', '#chart-fenster', '#chart-dauer'].forEach((c) => failed($(c))); return; }
    const N = E.filter((r) => r.schlaf_h != null).slice(-14);
    const keys = N.map((r) => r.date), byKey = new Map(N.map((r) => [r.date, r]));
    { // Version 28: Aussage über der Schlafdauer – letzte 7 Nächte gegen deinen Bedarf
      const S = N.slice(-7), bed = S.length ? S[S.length - 1].bedarf_h : null, hm = (x) => { const m = Math.round(x * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
      const avg = S.length >= 3 ? S.reduce((a, r) => a + r.schlaf_h, 0) / S.length : null, d = avg != null && bed ? avg - bed : null;
      einsichtSetzen('#einsicht-schlaf', d == null ? '' : Math.abs(d) < 0.25 ? 'Letzte ' + S.length + ' Nächte im Schnitt ' + hm(avg) + ' h – das deckt deinen Bedarf' : 'Letzte ' + S.length + ' Nächte im Schnitt ' + hm(avg) + ' h – ' + hm(Math.abs(d)) + ' h ' + (d < 0 ? 'unter' : 'über') + ' deinem Bedarf von ' + hm(bed) + ' h');
    }
    const lab = (d) => { const r = byKey.get(d); return r ? r.datum : d; };
    // Phasen
    {
      const el = $('#chart-phasen');
      if (!N.length) emptyNote(el, 'Noch keine Nächte mit Schlafdaten.');
      else if (!N.some((r) => r.tief_h != null || r.leicht_h != null || r.rem_h != null)) emptyNote(el, 'Für diese Nächte gibt es keine Schlafphasen – nicht jede Uhr misst sie. Die Dauer steht unter „Schlafdauer“.'); // Version 70.1: vorher ein leeres Diagramm
      else {
        const top = Math.max(9, ...N.map((r) => Math.max(r.bedarf_h || 0, (r.tief_h || 0) + (r.leicht_h || 0) + (r.rem_h || 0) + (r.wach_h || 0)))) + 0.5;
        const P = plot(el, { h: 220, y: [0, top], yticks: d3.range(0, top, 2), yfmt: (t) => t + ' h', xband: keys, xfmt: lab, xlabw: 48, label: 'Schlafphasen' });
        const bw = Math.min(26, P.xs.bandwidth());
        const parts = [['tief_h', 'deep'], ['leicht_h', 'core'], ['rem_h', 'rem'], ['wach_h', 'awake']];
        N.forEach((r) => {
          const x = P.xs(r.date) + (P.xs.bandwidth() - bw) / 2; let acc = 0;
          const segs = parts.filter(([f]) => r[f] > 0);
          segs.forEach(([f, c], i) => {
            const y0 = P.ys(acc), y1 = P.ys(acc + r[f]); acc += r[f];
            const hgt = Math.max(0, y0 - y1 - (i < segs.length - 1 ? 2 : 0));
            if (i === segs.length - 1) svg('path', { d: roundTop(x, y1, bw, hgt, 5), fill: col(c) }, P.g);
            else svg('rect', { x, y: y1 + 2, width: bw, height: Math.max(0, hgt), fill: col(c) }, P.g);
          });
          if (r.bedarf_h) { const y = P.ys(r.bedarf_h); svg('line', { x1: x - 3, x2: x + bw + 3, y1: y, y2: y, stroke: col('fg'), 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.75 }, P.g); }
        });
        hoverBands(el, P, keys, (d) => { const r = byKey.get(d); return WTAG[r.wtag] + ', ' + r.datum; }, (d) => { const r = byKey.get(d); return [
          { label: 'Schlaf', value: r.schlaf_hm + ' h' }, { label: 'Tief', value: hm(r.tief_h), color: col('deep') }, { label: 'Leicht', value: hm(r.leicht_h), color: col('core') },
          { label: 'REM', value: hm(r.rem_h), color: col('rem') }, { label: 'Wach', value: hm(r.wach_h), color: col('awake') }, { label: 'Bedarf', value: r.bedarf_hm + ' h' }]; });
      }
    }
    // Schlaffenster
    {
      const el = $('#chart-fenster'), S = rowsOf('schlafmuster');
      const W = N.filter((r) => r.start_h != null && r.ende_h != null);
      if (!W.length) emptyNote(el, 'Noch keine Nächte mit Schlafzeiten.');
      else {
        const lo = Math.floor(Math.min(...W.map((r) => r.start_h)) - 0.5), hi = Math.ceil(Math.max(...W.map((r) => r.ende_h)) + 0.5);
        const step = hi - lo > 10 ? 3 : 2, yt = d3.range(Math.ceil(lo / step) * step, hi + 0.01, step);
        const P = plot(el, { h: 220, y: [lo, hi], yinvert: true, yticks: yt, yfmt: (t) => clock(t), xband: W.map((r) => r.date), xfmt: lab, xlabw: 48, label: 'Schlaffenster' });
        const bw = Math.min(14, P.xs.bandwidth());
        W.forEach((r) => { const x = P.xs(r.date) + (P.xs.bandwidth() - bw) / 2, y0 = P.ys(r.start_h), y1 = P.ys(r.ende_h); svg('rect', { x, y: y0, width: bw, height: Math.max(2, y1 - y0), rx: bw / 2, fill: col('indigo') }, P.g); });
        const s14 = S && S.find((x) => x.id === '14');
        if (s14 && s14.einschlaf_h != null) { refLine(P, s14.einschlaf_h, col('fg3')); refLine(P, s14.aufwach_h, col('fg3')); }
        hoverBands(el, P, W.map((r) => r.date), (d) => { const r = byKey.get(d); return WTAG[r.wtag] + ', ' + r.datum; }, (d) => { const r = byKey.get(d); return [{ label: 'Eingeschlafen', value: r.einschlaf + ' Uhr' }, { label: 'Aufgewacht', value: r.aufwach + ' Uhr' }, { label: 'Schlaf', value: r.schlaf_hm + ' h' }]; });
        const cap = document.createElement('div'); cap.className = 'tf-caption'; cap.textContent = 'Gestrichelt: deine Durchschnittszeiten'; el.appendChild(cap);
      }
    }
    // Dauer
    {
      const el = $('#chart-dauer');
      const { rows, from, to } = windowRows(E, +p.range);
      const R = rows.filter((r) => r.schlaf_h != null);
      if (!R.length) emptyNote(el, 'Keine Schlafdaten in diesem Zeitraum.');
      else {
        const top = Math.max(10, ...R.map((r) => r.schlaf_h)) + 0.5;
        const P = plot(el, { h: 200, y: [0, top], yticks: d3.range(0, top, 2), yfmt: (t) => t + ' h', x: [toDay(from), toDay(to)], label: 'Schlafdauer' });
        gapShade(P, R.map((r) => r.date), from, to, 9);
        const dw = Math.max(1.5, Math.min(14, (P.xs(toDay(to)) - P.xs(toDay(from))) / (+p.range) - 1.5));
        R.forEach((r) => { const x = P.xs(toDay(r.date)) - dw / 2, y = P.ys(r.schlaf_h); svg('path', { d: roundTop(x, y, dw, P.ys(0) - y, Math.min(4, dw / 2)), fill: col('indigo'), opacity: 0.45 }, P.g); });
        const rb = breaks(R, 3);
        line(P, rb, (r) => toDay(r.date), (r) => r.bedarf_h, col('fg3'), 1.5, '5 4');
        line(P, rb, (r) => toDay(r.date), (r) => r.schlaf7_h, col('indigo'), 2.2);
        hoverTime(el, P, R, (r) => toDay(r.date), (r) => WTAG[r.wtag] + ', ' + r.datum, (r) => [
          { label: 'Schlaf', value: r.schlaf_hm + ' h', color: col('indigo') }, { label: '7-Tage-Schnitt', value: hm(r.schlaf7_h) + ' h' }, { label: 'Bedarf', value: r.bedarf_hm + ' h' }, { label: 'Schlafschuld (7 N.)', value: r.schuld7_hm + ' h' },
        ], [{ y: (r) => r.schlaf_h, color: col('indigo') }]);
        legende(el, 'Balken: einzelne Nächte · Linie: 7-Tage-Schnitt · gestrichelt: dein Bedarf');
      }
    }
    insights($('#erkenntnisse-schlaf'), (rows) => rows.filter((r) => r.bereich === 'schlaf' || r.id === 'schlaf_heute'));
  }

  /* ---------- BELASTUNG ---------- */
  const DISZ = [['gesamt', 'Gesamt', ''], ['swim', 'Schwimmen', 'swim_'], ['bike', 'Rad', 'bike_'], ['run', 'Laufen', 'run_'], ['kraft', 'Kraft', 'kraft_']];
  const DISZ_FARBE = { gesamt: 'blue', swim: 'blue', bike: 'orange', run: 'mint', kraft: 'purple' };
  function diszVerfuegbar(PD) { // Disziplinen mit nennenswerter Fitness im letzten Jahr
    const bis = PD.length ? PD[PD.length - 1].date : '', von = bis ? iso(toDay(bis) - 365 * DAY) : '';
    return DISZ.filter(([k, , pre]) => k === 'gesamt' || PD.some((r) => r.date >= von && r[pre + 'ctl'] >= 2));
  }
  /* Version 63: „Fitness & Form“ beginnt mit dem Fitness-Konto in Worten. Vorher standen hier fünf Kacheln mit CTL, ATL,
     TSB, Rampe und ACWR – Zahlen ohne Deutung, und Fitness minus Ermüdung ergab nicht die Form daneben (die Form ist der
     Stand vom Morgen, die Kacheln zeigten den vom Abend). Jetzt: Stand am Morgen, auf dem Bildschirm nachrechenbar,
     was das Training von heute daraus macht, dazu Aufbau und Belastungssprung in je einem Satz. Rechnung: TF_KONTO (calcs.js). */
  const KONTO_SATZ = [
    'Sehr müde: Die letzten Tage lagen weit über dem, was du gewohnt bist. Heute locker oder frei.',
    'Hart trainiert: Du trainierst gerade mehr, als du gewohnt bist – so baut man auf. Hart nur, wenn sich die Beine gut anfühlen.',
    'Ausgeglichen: Du trainierst etwa so viel, wie du gewohnt bist. Normales Training geht.',
    'Frisch: Du hast zuletzt weniger trainiert als gewohnt. Ein guter Tag für eine harte Einheit.',
    'Sehr frisch: Du hast zuletzt deutlich weniger trainiert als gewohnt – gut für ein Rennen oder einen Test. Hält das an, sinkt die Fitness.',
  ];
  const KONTO_AUFBAU = ['Deine Fitness sinkt. In Entlastungswochen und vor einem Rennen ist das gewollt.', 'Du hältst dein Niveau.', 'Du baust behutsam auf.', 'Du baust auf. 3 bis 7 Punkte pro Woche vertragen die meisten gut.', 'Sehr schneller Aufbau – mehr, als die meisten gut vertragen (3 bis 7 Punkte pro Woche).'];
  const KONTO_SPRUNG = ['Deutlich weniger als in den vier Wochen davor – Entlastung.', 'Etwa so viel wie in den vier Wochen davor – günstiger Bereich (0,8 bis 1,3).', 'Etwas mehr als gewohnt – behalte es im Auge.', 'Deutlich mehr als gewohnt – eine Belastungsspitze. Geh die nächsten Tage ruhiger an.'];
  function kontoStand(PMC, disz, dName) {
    const box = $('#konto-stand'), K = window.tfKonto, H = heute(); if (!box || !K || !H) return;
    const ges = disz === 'gesamt', S = PMC && PMC.length ? K.stand(PMC, H.date) : null, istHeute0 = H.date === localDate();
    $('#konto-stand-sub').textContent = (H.date === localDate() ? 'Stand heute Morgen' : 'Stand am Morgen des ' + fmtDay(toDay(H.date))) + (ges ? ' · alle Sportarten' : ' · nur ' + dName);
    if (!S || (S.morgen.f < 0.05 && S.danach.f < 0.05)) { box.replaceChildren(el('p', { class: 'tf-note', text: ges ? 'Noch zu wenig Training für dein Konto – nach den ersten Einheiten steht hier dein Stand.' : 'Zu wenig ' + dName + ' für ein eigenes Konto.' })); return; }
    const M = S.morgen, D = S.danach, z1 = (x) => nf(x, 1), sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + nf(Math.abs(x), 1);
    const kurzel = ((rowsOf('athlet') || [])[0] || {}).wissen !== 'einsteiger'; /* Fachkürzel für alle außer Einsteiger */
    const top = Math.max(10, M.f, M.m, D.f, D.m) * 1.08, pct = (x) => Math.max(1, Math.min(100, (x / top) * 100)).toFixed(1) + '%';
    const kopf = (name, kurz, wert, dot, chip) => el('div', { class: 'tf-kst-zk' }, el('span', { class: 'tf-kst-n' }, dot ? el('i', { style: 'background:var(--tf-' + dot + ')', 'aria-hidden': 'true' }) : null, name, kurzel ? el('small', { text: kurz }) : null, chip || null), el('b', { class: 'num', text: wert }));
    const balken = (x, farbe) => el('span', { class: 'tf-kst-b', 'aria-hidden': 'true' }, el('i', { style: 'width:' + pct(x) + ';background:var(--tf-' + farbe + ')' }));
    const fFarbe = DISZ_FARBE[disz] || 'blue';
    // Skala der Form: fünf Zonen, der Punkt ist heute Morgen, der Ring morgen früh
    let skala = null;
    if (ges) {
      const seg = el('span', { class: 'tf-kst-seg' }, ...K.ZONEN.map(([a, b], i) => el('i', { class: i === M.zone ? 'an' : null, style: 'flex-grow:' + (b - a) })));
      skala = el('div', { class: 'tf-kst-skala', role: 'img', 'aria-label': 'Form am Morgen ' + sg(M.form) + ': ' + K.ZONEN[M.zone][2] + '. Am Morgen danach ' + sg(D.form) + ': ' + K.ZONEN[D.zone][2] + '. Die Skala reicht von sehr müde bis sehr frisch.' },
        el('span', { class: 'tf-kst-spur' }, seg, el('i', { class: 'tf-kst-m morgen', style: 'left:' + (K.lage(D.form) * 100).toFixed(1) + '%' }), el('i', { class: 'tf-kst-m', style: 'left:' + (K.lage(M.form) * 100).toFixed(1) + '%' })),
        el('span', { class: 'tf-kst-leg', 'aria-hidden': 'true' }, el('span', { text: 'müde' }), el('span', { class: 'tf-kst-leg-m' }, el('i', { class: 'tf-kst-m' }), istHeute0 ? 'heute' : 'am Morgen', el('i', { class: 'tf-kst-m morgen' }), istHeute0 ? 'morgen' : 'danach'), el('span', { text: 'frisch' })));
    }
    const zeilen = el('div', { class: 'tf-kst-box' },
      el('div', { class: 'tf-kst-z', id: 'konto-stand-fitness' }, kopf('Fitness', 'CTL', z1(M.f), fFarbe), balken(M.f, fFarbe),
        el('p', { text: (ges ? 'Dein Trainingsschnitt' : 'Dein Schnitt im ' + dName) + ' der letzten sechs Wochen: ' + nf(Math.round(M.f)) + ' Belastungspunkte am Tag, rund ' + nf(S.halten >= 100 ? Math.round(S.halten / 10) * 10 : S.halten) + ' in der Woche. So viel brauchst du, um sie zu halten.' })),
      el('div', { class: 'tf-kst-z', id: 'konto-stand-muede' }, kopf('Müdigkeit', 'ATL', z1(M.m), 'purple'), balken(M.m, 'purple'),
        el('p', { text: 'Dein Schnitt der letzten sieben Tage. Sie steigt schnell und vergeht schnell.' })),
      el('div', { class: 'tf-kst-z tf-kst-form', id: 'konto-stand-form' }, kopf('Form', 'TSB', sg(M.form), null, ges ? el('span', { class: 'tf-kst-chip', text: K.ZONEN[M.zone][2] }) : null), skala,
        el('p', { text: 'Fitness minus Müdigkeit, gerechnet am Morgen vor dem Training. Im Minus trainierst du mehr als gewohnt, im Plus weniger.' })));
    const danach = 'Fitness ' + z1(D.f) + ', Müdigkeit ' + z1(D.m) + ' und Form ' + sg(D.form) + (ges ? ' – ' + K.ZONEN[D.zone][2] : '');
    const istHeute = H.date === localDate(), tagW = istHeute ? 'Heute' : 'Am ' + fmtDay(toDay(H.date)); /* ohne frische Daten gilt der letzte Tag, den die Uhr geliefert hat */
    const heuteP = el('p', { class: 'tf-kst-heute', id: 'konto-stand-heute' }, el('b', { text: S.tss > 0 ? tagW + ' trainiert: ' + nf(S.tss) + (S.tss === 1 ? ' Punkt. ' : ' Punkte. ') : istHeute ? 'Heute noch kein Training. ' : tagW + ' kein Training. ' }),
      istHeute ? (S.tss > 0 ? 'Damit startest du morgen bei ' : 'Bleibt es dabei, startest du morgen bei ') + danach + '.' : 'Am Morgen danach: ' + danach + '.');
    const frage = (id, titel, wert, stufe, farben, text) => el('div', { class: 'tf-kst-f', id }, el('dt', null, el('span', null, el('i', { class: 'tf-co-dot', style: '--c:var(--tf-' + (stufe == null ? 'gray' : farben[stufe]) + ')', 'aria-hidden': 'true' }), titel), el('b', { class: 'num', text: wert })), el('dd', { text }));
    const au = K.aufbau(S.rampe), sp = K.sprung(S.acwr);
    const fragen = el('dl', { class: 'tf-kst-fragen' },
      frage('konto-stand-aufbau', 'Aufbau in 7 Tagen', S.rampe == null ? '–' : sg(S.rampe), au, ['gray', 'gray', 'green', 'green', 'orange'], au == null ? 'Noch zu wenig Tage für einen Wert.' : KONTO_AUFBAU[au]),
      frage('konto-stand-sprung', 'Diese Woche gegen die vier davor', S.acwr == null ? '–' : nf(S.acwr, 2), sp, ['gray', 'green', 'yellow', 'orange'], sp == null ? 'Zu wenig ' + (ges ? 'Belastung' : dName) + ' für einen Wert.' : KONTO_SPRUNG[sp]));
    const w = el('button', { type: 'button', class: 'tf-gym-link tf-ei-wissen', id: 'konto-stand-wissen' }, svgIco('i-book'), ' So liest du dein Fitness-Konto');
    w.addEventListener('click', () => { if (window.tfWissen && window.tfWissen.zeige) window.tfWissen.zeige('fitness_konto'); });
    box.replaceChildren(el('p', { class: 'tf-kst-lead', id: 'konto-stand-satz', text: ges ? KONTO_SATZ[M.zone] : 'Nur ' + dName + ': was diese Disziplin zu deinem Konto beiträgt. Die Einordnung der Form gilt für alle Sportarten zusammen.' }), zeilen, heuteP, fragen, w);
  }
  function renderBelastung() {
    const sec = $('#belastung'); fill(sec); rangeButtons();
    const p = params(), PD = rowsOf('pmc_disziplin'), WO = rowsOf('wochen'), TID = rowsOf('intensitaet');
    if (!heute()) return;
    const verf = PD ? diszVerfuegbar(PD) : [DISZ[0]], disz = verf.find(([k]) => k === p.disz) ? p.disz : 'gesamt', [, dName, pre] = DISZ.find(([k]) => k === disz);
    segButtons($('#disz-seg'), verf.map(([k, l]) => [k, l]), disz, (v) => dash.setParams({ disz: v === 'gesamt' ? null : v }));
    $('#disz-seg').closest('.tf-filter').hidden = verf.length < 2;
    $('#pmc-sub').textContent = disz === 'gesamt' ? 'So hat sich dein Konto entwickelt – aus der Tagesbelastung aller Sportarten' : 'Nur ' + dName + ' – so trennst du die Müdigkeit der Disziplinen';
    const PMC = PD && PD.map((r) => ({ date: r.date, tss: r[pre + 'tss'], ctl: r[pre + 'ctl'], atl: r[pre + 'atl'], tsb: r[pre + 'tsb'], acwr: r[pre + 'acwr'], rampe: r[pre + 'rampe'] }));
    try { kontoStand(PMC || rowsOf('pmc'), disz, dName); } catch (e) { console.error(e); } // Version 63: das Konto in Worten statt fünf Kacheln
    // PMC
    {
      const el = $('#chart-pmc'), el2 = $('#chart-tsb');
      if (!PMC) { if (failedAny('pmc_disziplin')) { failed(el); failed(el2); } }
      else {
        const { rows, from, to } = windowRows(PMC, +p.range), X = [toDay(from), toDay(to)], xf = (r) => toDay(r.date);
        const top = Math.max(20, ...rows.map((r) => Math.max(r.ctl, r.atl))) * 1.1;
        const P = plot(el, { h: 230, y: [0, top], x: X, label: 'Fitness und Müdigkeit' }), cF = col(DISZ_FARBE[disz]);
        const gid = 'tf-ctl-grad'; const defs = svg('defs', null, P.s), lg = svg('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        [[0, 0.3], [0.5, 0.12], [1, 0]].forEach(([o, a]) => svg('stop', { offset: o, 'stop-color': cF, 'stop-opacity': a }, lg));
        svg('path', { d: d3.area().curve(KURVE).x((r) => P.xs(xf(r))).y0(P.ys(0)).y1((r) => P.ys(r.ctl))(rows), fill: 'url(#' + gid + ')', class: 'tf-flaeche' }, P.g);
        line(P, rows, xf, (r) => r.ctl, cF, 2.4);
        line(P, rows, xf, (r) => r.atl, col('purple'), 1.6);
        const last = rows[rows.length - 1]; endDot(P, xf(last), last.ctl, cF, true);
        hoverTime(el, P, rows, xf, (r) => fmtDay(xf(r)), (r) => [{ label: 'Fitness', value: nf(r.ctl), color: cF }, { label: 'Müdigkeit', value: nf(r.atl), color: col('purple') }, { label: 'Form', value: (r.tsb > 0 ? '+' : '') + nf(r.tsb) }, { label: 'TSS am Tag', value: nf(r.tss) }, { label: 'ACWR', value: r.acwr == null ? '–' : nf(r.acwr, 2) }], [{ y: (r) => r.ctl, color: cF }, { y: (r) => r.atl, color: col('pink') }]);
        const m = Math.max(10, ...rows.map((r) => Math.abs(r.tsb))) * 1.1;
        const Q = plot(el2, { h: 110, y: [-m, m], yticks: [-Math.round(m / 2 / 10) * 10 || -10, 0, Math.round(m / 2 / 10) * 10 || 10], x: X, mt: 6, label: 'Form' });
        const dw = Math.max(1, (Q.xs(X[1]) - Q.xs(X[0])) / (+p.range) - 0.6);
        rows.forEach((r) => { if (!r.tsb) return; const y = Q.ys(r.tsb), y0 = Q.ys(0); svg('rect', { x: Q.xs(xf(r)) - dw / 2, y: Math.min(y, y0), width: dw, height: Math.abs(y - y0), fill: col(r.tsb > 0 ? 'teal' : 'orange'), opacity: 0.85 }, Q.g); });
        hoverTime(el2, Q, rows, xf, (r) => fmtDay(xf(r)), (r) => [{ label: 'Form', value: (r.tsb > 0 ? '+' : '') + nf(r.tsb), color: col(r.tsb > 0 ? 'teal' : 'orange') }]);
      }
    }
    // Wochen
    {
      const el = $('#chart-wochen');
      if (!WO) { if (failedAny('wochen')) failed(el); }
      else {
        const h = heute(), from = iso(toDay(h.date) - (+p.range - 1) * DAY);
        const W = WO.filter((w) => w.woche >= iso(toDay(from) - 6 * DAY) && w.woche <= h.date);
        const by = new Map(W.map((w) => [w.woche, w]));
        const top = Math.max(4, ...W.map((w) => w.gesamt_h)) * 1.08;
        const P = plot(el, { h: 220, y: [0, top], yfmt: (t) => t + ' h', xband: W.map((w) => w.woche), xfmt: (k) => by.get(k).kw, xlabw: 54, pad: 0.3, label: 'Umfang pro Woche' });
        const bw = Math.min(24, P.xs.bandwidth()), parts = [['schwimmen_h', 'blue'], ['rad_h', 'orange'], ['lauf_h', 'mint'], ['sonst_h', 'gray']];
        W.forEach((w) => {
          const x = P.xs(w.woche) + (P.xs.bandwidth() - bw) / 2; let acc = 0;
          const segs = parts.filter(([f]) => w[f] > 0.05);
          segs.forEach(([f, c], i) => { const y0 = P.ys(acc), y1 = P.ys(acc + w[f]); acc += w[f]; const hg = Math.max(0, y0 - y1 - (i < segs.length - 1 ? 2 : 0)); if (i === segs.length - 1) svg('path', { d: roundTop(x, y1, bw, hg, 4), fill: col(c) }, P.g); else svg('rect', { x, y: y1 + 2, width: bw, height: hg, fill: col(c) }, P.g); });
        });
        hoverBands(el, P, W.map((w) => w.woche), (k) => by.get(k).kw + ' · ab ' + fmtDay(toDay(k)), (k) => { const w = by.get(k); return [{ label: 'Gesamt', value: nf(w.gesamt_h, 1) + ' h' }, { label: 'Schwimmen', value: hm(w.schwimmen_h), color: col('blue') }, { label: 'Rad', value: hm(w.rad_h), color: col('orange') }, { label: 'Laufen', value: hm(w.lauf_h), color: col('mint') }, { label: 'Sonstiges', value: hm(w.sonst_h), color: col('gray') }, { label: 'TSS', value: nf(w.tss) }]; });
      }
    }
    // Intensitätsverteilung
    {
      const el = $('#chart-verteilung');
      if (!TID) { if (failedAny('intensitaet')) failed(el); }
      else {
        clear(el);
        TID.forEach((r) => {
          const row = document.createElement('div'); row.className = 'tf-tid-row';
          const name = document.createElement('div'); name.className = 'tf-tid-name';
          const n1 = mark(document.createElement('span'), 'intensitaet', 'fenster', 'id=' + r.id); n1.textContent = r.fenster;
          const n2 = mark(document.createElement('small'), 'intensitaet', 'zeitraum', 'id=' + r.id); n2.textContent = r.zeitraum;
          name.append(n1, n2);
          const bar = document.createElement('div'); bar.className = 'tf-tid-bar';
          [['z1_pct', 'z1'], ['z2_pct', 'z2'], ['z3_pct', 'z3']].forEach(([f, c]) => {
            const v = r[f] || 0; if (v <= 0) return;
            const d = document.createElement('div'); d.style.flex = v + ' 1 0'; d.style.background = 'var(--tf-' + c + ')';
            if (c === 'z1' || c === 'z2') d.classList.add('tf-dark-text'); // Version 48: Weiß auf Zone 2 hatte nur 3,5 : 1
            if (v >= 12) { mark(d, 'intensitaet', f, 'id=' + r.id); d.textContent = String(v); }
            d.title = '';
            bar.appendChild(d);
          });
          const meta = document.createElement('div'); meta.className = 'tf-tid-meta';
          const m1 = document.createElement('span'); const typ = mark(document.createElement('b'), 'intensitaet', 'typ', 'id=' + r.id); typ.textContent = r.typ; m1.append(typ);
          const m2 = document.createElement('span'); const pi = mark(document.createElement('span'), 'intensitaet', 'pi_txt', 'id=' + r.id); pi.textContent = r.pi_txt; m2.append('PI ', pi, ' · ');
          const hh = mark(document.createElement('span'), 'intensitaet', 'stunden', 'id=' + r.id); hh.textContent = zt(r.stunden); m2.append(hh, '\u00a0h');
          meta.append(m1, m2);
          row.append(name, bar, meta); el.appendChild(row);
        });
        const cap = document.createElement('div'); cap.className = 'tf-caption'; cap.textContent = 'Zahlen in den Balken: Anteil in Prozent. Zeitfenster enden mit deiner letzten Einheit.'; el.appendChild(cap);
      }
    }
    // Monotonie
    {
      const el = $('#chart-monotonie');
      if (!WO) { if (failedAny('wochen')) failed(el); }
      else {
        const h = heute(), from = iso(toDay(h.date) - (+p.range - 1) * DAY);
        const W = WO.filter((w) => w.woche >= iso(toDay(from) - 6 * DAY) && w.woche <= h.date);
        const by = new Map(W.map((w) => [w.woche, w]));
        const vals = W.map((w) => w.monotonie).filter((v) => v != null);
        if (!vals.length) emptyNote(el, 'Keine vollständigen Trainingswochen in diesem Zeitraum.');
        else {
          const top = Math.max(2.6, ...vals) * 1.1;
          const P = plot(el, { h: 180, y: [0, top], yfmt: (t) => nf(t, t % 1 ? 1 : 0), xband: W.map((w) => w.woche), xfmt: (k) => by.get(k).kw, xlabw: 54, pad: 0.3, label: 'Monotonie' });
          const bw = Math.min(20, P.xs.bandwidth());
          W.forEach((w) => { if (w.monotonie == null) return; const x = P.xs(w.woche) + (P.xs.bandwidth() - bw) / 2, y = P.ys(w.monotonie); svg('path', { d: roundTop(x, y, bw, P.ys(0) - y, 4), fill: col(w.monotonie > 2 ? 'orange' : 'gray'), opacity: w.monotonie > 2 ? 1 : 0.55 }, P.g); });
          refLine(P, 2, col('red'));
          hoverBands(el, P, W.map((w) => w.woche), (k) => by.get(k).kw, (k) => { const w = by.get(k); return [{ label: 'Monotonie', value: w.monotonie == null ? '–' : nf(w.monotonie, 2) }, { label: 'Strain', value: w.strain == null ? '–' : nf(w.strain) }, { label: 'TSS', value: nf(w.tss) }]; });
        }
      }
    }
    insights($('#erkenntnisse-training'), (rows) => rows.filter((r) => ['aufbau', 'verteilung', 'monotonie', 'lastbilanz'].includes(r.id) || r.id.indexOf('acwr_') === 0));
  }

  /* ---------- EINHEITEN ---------- */
  function renderEinheiten() {
    const sec = $('#einheiten'); fill(sec);
    const B = rowsOf('belastung');
    if (B) {
      const SC = { swim: 'blue', bike: 'orange', run: 'mint', kraft: 'purple' };
      table($('#tabelle-einheiten'), 'belastung', B.filter((r) => r.sport !== 'wechsel').slice(-12).reverse(), [
        { f: 'datum' },
        { f: 'sportart', render: (td, r) => { const s = document.createElement('span'); s.className = 'tf-sport'; const i = document.createElement('i'); i.style.background = 'var(--tf-' + (SC[r.sport] || 'gray') + ')'; s.appendChild(i); s.append(r.sportart); td.appendChild(s); } },
        { f: 'dauer', cls: 'r' }, { f: 'km_txt', cls: 'r tf-hide-s' }, { f: 'tss', cls: 'r' }, { f: 'if_txt', cls: 'r tf-hide-s' }, { f: 'methode', cls: 'tf-hide-s' },
      ]);
    }
    renderFueling();
    renderDarm(); // Version 68
    renderCheck();
    insights($('#erkenntnisse-einheiten'), (rows) => rows.filter((r) => ['grauzone', 'ego', 'decoupling', 'decoupling_gut'].includes(r.id) || (r.bereich === 'ernaehrung' && r.id.indexOf('fueling') === 0)));
  }

  /* ---------- EINHEITEN-CHECK (Training) ---------- */
  const TYP = { locker: ['Locker', 'green'], spitzen: ['Locker mit Spitzen', 'teal'], qualitaet: ['Qualität', 'indigo'], renntempo: ['Renntempo', 'pink'], grauzone: ['Grauzone', 'yellow'], gemischt: ['Gemischt', 'gray'] };
  const typKey = (r) => (r.ego ? 'spitzen' : r.typ);
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const CH = { n: 8, offen: null, serien: new Map(), laden: new Set() };
  async function checkSerie(id) {
    if (CH.laden.has(id)) return;
    CH.laden.add(id);
    try { const j = await A().api('GET', '/api/data?serie=' + encodeURIComponent(id)); CH.serien.set(id, j.serie || null); }
    catch (e) { CH.serien.set(id, false); }
    finally { CH.laden.delete(id); if (CH.offen === id && tab === 'einheiten') renderCheck(); }
  }
  function renderCheck() {
    const R = rowsOf('einheiten_check'), list = $('#check-liste'), sum = $('#check-summe'), more = $('#check-mehr'), note = $('#check-hinweis');
    if (!R) { if (failedAny('einheiten_check')) failed(list); return; }
    const st = A().state.stand || {};
    note.textContent = st.analyse_offen > 0 ? 'Noch ' + st.analyse_offen + (st.analyse_offen === 1 ? ' Einheit wartet' : ' Einheiten warten') + ' auf die Auswertung – sie kommen mit den nächsten Abrufen.' : '';
    if (!R.length) { sum.replaceChildren(); more.hidden = true; emptyNote(list, 'Noch keine ausgewerteten Einheiten. Beim nächsten Abruf lädt die App die Sekundendaten deiner Rad- und Laufeinheiten ab 15 Minuten.'); return; }
    // Bilanz: 4 Wochen bis zur letzten ausgewerteten Einheit
    const bis = R[0].date, von = iso(toDay(bis) - 27 * DAY), R4 = R.filter((r) => r.date >= von), cnt = {};
    R4.forEach((r) => { const k = typKey(r); cnt[k] = (cnt[k] || 0) + 1; });
    const bar = el('div', { class: 'tf-check-bar', role: 'img', 'aria-label': 'Einheiten nach Art' }), leg = el('div', { class: 'tf-check-leg' });
    Object.keys(TYP).filter((k) => cnt[k]).forEach((k) => {
      const d = el('div', { text: String(cnt[k]) }); d.style.flex = cnt[k] + ' 1 0'; d.style.background = col(TYP[k][1]); if (k === 'grauzone') d.style.color = '#1c1c1e';
      bar.appendChild(d);
      const i = el('i'); i.style.background = col(TYP[k][1]); leg.appendChild(el('span', null, i, TYP[k][0]));
    });
    sum.replaceChildren(el('div', { class: 'tf-check-meta', text: R4.length + (R4.length === 1 ? ' Einheit' : ' Einheiten') + ' vom ' + fmtDay(toDay(von)) + ' bis ' + fmtDay(toDay(bis)) }), bar, leg);
    // Liste
    clear(list);
    R.slice(0, CH.n).forEach((r) => {
      const [, c] = TYP[typKey(r)] || ['', 'gray'], dot = el('i'); dot.style.background = col(c);
      const offen = CH.offen === r.id, w = 'id=' + r.id;
      const meta = el('div', { class: 'tf-check-meta' }, WD[toDay(r.date).getUTCDay()] + ', ' + r.datum + ' · ' + r.sportart + ' · ' + r.dauer + ' h' + (r.tss != null ? ' · ' + r.tss + ' TSS' : ''));
      const kenn = el('div', { class: 'tf-check-kenn' }, r.kenn);
      const titel = mark(el('div', { class: 'tf-check-titel', text: r.titel }), 'einheiten_check', 'titel', w);
      const text = mark(el('div', { class: 'tf-check-text', text: r.text }), 'einheiten_check', 'text', w);
      const b = el('button', { type: 'button', class: 'tf-check-row', 'aria-expanded': String(offen) }, dot, meta, kenn, titel, text);
      b.addEventListener('click', () => { CH.offen = offen ? null : r.id; if (!offen && CH.serien.get(r.id) === false) CH.serien.delete(r.id); renderCheck(); });
      list.appendChild(b);
      if (offen) { const box = el('div', { class: 'tf-check-detail' }); list.appendChild(box); checkDetail(r, box); }
    });
    more.hidden = R.length <= CH.n;
    more.textContent = 'Ältere Einheiten zeigen (' + (R.length - CH.n) + ')';
    more.onclick = () => { CH.n += 12; renderCheck(); };
  }
  function checkDetail(r, box) {
    const a = rowsOf('athlet')[0], rad = r.sport === 'rad';
    { const ga = el('button', { type: 'button', class: 'tf-btn tf-btn-klein tf-check-analyse' }, svgIco('i-wave'), ' Ganze Analyse öffnen'); ga.addEventListener('click', () => geh('heute/einheit/' + r.id)); box.appendChild(ga); } // Version 25
    const zb = el('div', { class: 'tf-tid-bar' });
    [['z1_pct', 'z1'], ['z2_pct', 'z2'], ['z3_pct', 'z3']].forEach(([f, c]) => { const v = r[f] || 0; if (v <= 0) return; const d = el('div', { text: v >= 8 ? v + ' %' : '' }); d.style.flex = v + ' 1 0'; d.style.background = 'var(--tf-' + c + ')'; if (c === 'z1' || c === 'z2') d.classList.add('tf-dark-text'); zb.appendChild(d); });
    const kvb = el('div', { class: 'tf-kv' });
    box.append(el('div', { class: 'tf-check-meta', text: 'Zeit in den drei Zonen ' + (r.zonen === 'Leistung' ? '(Leistung: unter 76 % · 76–100 % · über 100 % FTP)' : '(Puls: unter VT1 · VT1–VT2 · über VT2)') }), zb, kvb);
    const dz = r.decoupling_pct == null ? null : r.decoupling_pct < 5 ? { c: 'green', label: 'stabil' } : r.decoupling_pct < 8 ? { c: 'orange', label: 'erhöht' } : { c: 'red', label: 'hoch' };
    const dec = ['Decoupling', r.decoupling_pct == null ? '–' : nf(Math.max(0, r.decoupling_pct), 1), r.decoupling_pct == null ? '' : '%', dz];
    kv(kvb, rad && r.np
      ? [['Normalized Power', String(r.np), 'W'], ['Intensität (IF)', nf(r.if, 2), '', { c: r.if > a.rad_if_max + 0.005 || r.if < a.rad_if_min - 0.005 ? 'gray' : 'green', label: r.if > a.rad_if_max + 0.005 ? 'härter als Renntempo' : r.if < a.rad_if_min - 0.005 ? 'lockerer als Renntempo' : 'Renntempo' }], ['Variabilität (VI)', nf(r.vi, 2), '', r.vi <= 1.05 ? { c: 'green', label: 'gleichmäßig' } : r.vi <= 1.1 ? { c: 'gray', label: 'wechselnd' } : { c: 'orange', label: 'stark wechselnd' }], ['Über FTP', String(r.ueber_ftp_min || 0), 'min'], dec, ['Belastung', String(r.tss == null ? '–' : r.tss), 'TSS']]
      : [['Unter VT1', String(r.z1_pct), '% der Zeit'], [rad ? 'Puls über VT2' : 'Schneller als VT2', String(rad ? r.puls_vt2_min || 0 : r.schnell_min || 0), 'min'], [rad ? 'Zwischen VT1 und VT2' : 'Puls über VT2', String(rad ? r.z2_min || 0 : r.puls_vt2_min || 0), 'min'], dec, [rad ? 'Trittfrequenz' : 'Schrittfrequenz', r.kadenz == null ? '–' : String(r.kadenz), rad ? 'U/min' : 'spm'], ['Belastung', String(r.tss == null ? '–' : r.tss), 'TSS']]);
    const cA = el('div', { class: 'tf-chart', style: 'min-height:150px' }), cB = el('div', { class: 'tf-chart', style: 'min-height:120px' }), cap = el('div', { class: 'tf-caption' });
    box.append(cA, cB, cap);
    const S = CH.serien.get(r.id);
    if (S === undefined) { emptyNote(cA, 'Verlauf wird geladen …'); checkSerie(r.id); return; }
    if (S === false) { emptyNote(cA, 'Verlauf gerade nicht erreichbar – bist du offline? Später noch einmal antippen.'); return; }
    if (!S || !S.m || !S.m.length) { emptyNote(cA, 'Für diese Einheit ist kein Verlauf gespeichert.'); return; }
    const rows = S.m.map((m, i) => ({ m, p: S.p[i], hr: S.hr[i], pace: S.v[i] > 1.5 ? 1000 / S.v[i] : null }));
    const T = rows[rows.length - 1].m, step = T > 200 ? 60 : T > 100 ? 30 : T > 45 ? 15 : 10;
    const xo = { xlin: true, x: [0, Math.max(1, T)], xtv: d3.range(0, T + 0.01, step), xfmt: (v) => (v >= 60 ? hm(v / 60) + ' h' : Math.round(v) + ' min') };
    const head = (q) => 'nach ' + (q.m >= 60 ? hm(q.m / 60) + ' h' : Math.round(q.m) + ' min');
    const hasP = rad && rows.some((q) => q.p > 0), hasV = !rad && rows.some((q) => q.pace);
    const lines = (q) => [hasP ? { label: 'Leistung', value: q.p == null ? '–' : q.p + ' W', color: col('orange') } : hasV ? { label: 'Tempo', value: q.pace ? mmss(q.pace) + ' /km' : '–', color: col('mint') } : null, { label: 'Puls', value: q.hr ? q.hr + ' bpm' : '–', color: col('red') }].filter(Boolean);
    if (hasP) {
      const ftp = a.ftp_ref_w, ps = rows.map((q) => q.p).filter((x) => x != null).sort(d3.ascending);
      const P = plot(cA, Object.assign({ h: 150, y: [0, Math.max(ftp * 1.08, d3.quantile(ps, 0.995) || 0) * 1.05], ny: 4, yfmt: (t) => t + ' W', label: 'Leistung im Verlauf' }, xo));
      refLine(P, 0.76 * ftp, col('blue')); refLine(P, ftp, col('red'));
      line(P, rows, (q) => q.m, (q) => q.p, col('orange'), 1.7);
      hoverTime(cA, P, rows, (q) => q.m, head, lines, [{ y: (q) => q.p, color: col('orange') }]);
    } else if (hasV) {
      const pv = rows.map((q) => q.pace).filter(Boolean).sort(d3.ascending);
      const lo = Math.floor((Math.min(d3.quantile(pv, 0.02), a.vt2_pace_s_km) - 10) / 5) * 5, hi = Math.ceil((Math.max(d3.quantile(pv, 0.98), a.vt1_pace_s_km) + 15) / 5) * 5;
      const pst = hi - lo > 120 ? 60 : 30, ptk = d3.range(Math.ceil(lo / pst) * pst, hi + 0.1, pst);
      const P = plot(cA, Object.assign({ h: 150, y: [lo, hi], yinvert: true, yticks: ptk, yfmt: mmss, label: 'Tempo im Verlauf' }, xo));
      refLine(P, a.vt1_pace_s_km, col('blue')); refLine(P, a.vt2_pace_s_km, col('red'));
      const R2 = rows.map((q) => Object.assign({}, q, { pk: q.pace == null ? null : Math.max(lo, Math.min(hi, q.pace)) }));
      line(P, R2, (q) => q.m, (q) => q.pk, col('mint'), 1.8);
      hoverTime(cA, P, R2, (q) => q.m, head, lines, [{ y: (q) => q.pk, color: col('mint') }]);
    } else emptyNote(cA, rad ? 'Keine Leistungsdaten – die Einordnung kommt aus dem Puls.' : 'Keine Tempodaten.');
    const hs = rows.map((q) => q.hr).filter((x) => x);
    if (hs.length) {
      const lo = Math.floor((Math.min(...hs, a.vt1_hf) - 8) / 5) * 5, hi = Math.ceil((Math.max(...hs, a.vt2_hf) + 6) / 5) * 5;
      const P = plot(cB, Object.assign({ h: 120, y: [lo, hi], ny: 3, label: 'Puls im Verlauf' }, xo));
      const y1 = P.ys(Math.min(hi, a.vt2_hf)), y2 = P.ys(Math.max(lo, a.vt1_hf));
      svg('rect', { x: P.ml, y: P.top, width: P.w - P.mr - P.ml, height: Math.max(0, y1 - P.top), fill: col('red'), opacity: 0.06 }, P.g);
      svg('rect', { x: P.ml, y: y1, width: P.w - P.mr - P.ml, height: Math.max(0, y2 - y1), fill: col('orange'), opacity: 0.06 }, P.g);
      refLine(P, a.vt1_hf, col('blue')); refLine(P, a.vt2_hf, col('red'));
      line(P, rows, (q) => q.m, (q) => q.hr, col('red'), 1.7);
      hoverTime(cB, P, rows, (q) => q.m, head, lines, [{ y: (q) => q.hr, color: col('red') }]);
    } else emptyNote(cB, 'Keine Pulsdaten.');
    cap.textContent = (hasP ? 'Oben Leistung – gestrichelt blau 76 % FTP (Grenze locker), rot FTP ' + a.ftp_ref_w + ' W. ' : hasV ? 'Oben Tempo, oben ist schneller – gestrichelt blau VT1 ' + mmss(a.vt1_pace_s_km) + ', rot VT2 ' + mmss(a.vt2_pace_s_km) + ' /km. ' : '') + 'Unten Puls – blau VT1 ' + a.vt1_hf + ', rot VT2 ' + a.vt2_hf + ' bpm.' + (r.decoupling_pct == null ? ' Decoupling gibt es nur für gleichmäßige Einheiten ab ' + (rad ? '70' : '55') + ' min.' : '') + (r.kh_g_h != null ? ' Kohlenhydrate: ' + r.kh_g_h + ' g/h.' : '') + (r.temp != null ? ' Gerätetemperatur im Schnitt ' + r.temp + ' °C (in der Sonne und am Körper höher als die Luft).' : '');
  }

  /* ---------- LAUF-BELASTUNGSWÄCHTER (Training) ---------- */
  function renderLaufwaechter() {
    const L = rowsOf('laufwaechter'), W = rowsOf('lauf_wochen'), At = rowsOf('athlet'), el1 = $('#chart-laufwochen');
    if (!L || !W || !At) { if (failedAny('laufwaechter', 'lauf_wochen')) failed(el1); return; }
    const l = L[0], a = At[0], ramp = a.lauf_rampe_max_pct / 100;
    if (!l) return;
    $('#lw-ampel').style.background = col(AMPEL[l.ampel] || 'gray');
    const kz = l.kadenz == null ? null : l.kadenz >= l.kadenz_ziel - 5 ? { c: 'green', label: 'Ziel ' + l.kadenz_ziel } : { c: 'orange', label: 'Ziel ' + l.kadenz_ziel };
    kv($('#lw-kv'), [
      ['Diese Woche', l.woche_txt, 'km', { c: l.woche_km > l.budget_km ? 'red' : 'green', label: 'Budget ' + l.budget_km + ' km' }],
      ['Noch frei', l.ampel === 'rot' ? '0' : String(l.rest_km), 'km', { c: AMPEL[l.ampel] || 'gray', label: l.modus === 'wiedereinstieg' ? 'Wiedereinstieg' : '+' + l.ramp_pct + ' % pro Woche' }],
      l.ratio == null ? ['4-Wochen-Schnitt', l.chronic_txt, 'km'] : ['7 Tage zu 4 Wochen', l.ratio_txt, '', { c: l.ratio > 1.3 ? 'red' : l.ratio > 1 + ramp ? 'orange' : 'green', label: l.km7_txt + ' km in 7 Tagen' }],
      ['Schrittfrequenz', l.kadenz == null ? '–' : String(l.kadenz), 'spm', kz],
    ]);
    const rows = W.map((w, i) => {
      const prev = W.slice(Math.max(0, i - 4), i), chronic = prev.length === 4 ? prev.reduce((s, x) => s + x.km, 0) / 4 : null;
      return Object.assign({}, w, { limit: w.aktuell ? l.budget_km : chronic != null && chronic >= 8 ? chronic * (1 + ramp) : null });
    }).slice(-12);
    const by = new Map(rows.map((w) => [w.woche, w]));
    const top = Math.max(10, ...rows.map((w) => Math.max(w.km, w.limit || 0))) * 1.12;
    const P = plot(el1, { h: 170, y: [0, top], yfmt: (t) => t + ' km', xband: rows.map((w) => w.woche), xfmt: (k) => by.get(k).kw, xlabw: 54, pad: 0.3, label: 'Laufkilometer pro Woche' });
    const bw = Math.min(22, P.xs.bandwidth());
    rows.forEach((w) => {
      const x = P.xs(w.woche) + (P.xs.bandwidth() - bw) / 2;
      if (w.km > 0) { const y = P.ys(w.km); svg('path', { d: roundTop(x, y, bw, P.ys(0) - y, 4), fill: col(w.limit != null && w.km > w.limit ? 'orange' : 'mint'), opacity: w.aktuell ? 0.55 : 1 }, P.g); }
      if (w.limit != null) { const y = Math.round(P.ys(w.limit)) + 0.5; svg('line', { x1: x - 3, x2: x + bw + 3, y1: y, y2: y, stroke: col('fg'), 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.7 }, P.g); }
    });
    hoverBands(el1, P, rows.map((w) => w.woche), (k) => { const w = by.get(k); return w.kw + ' · ab ' + fmtDay(toDay(k)) + (w.aktuell ? ' (läuft)' : ''); }, (k) => { const w = by.get(k); return [{ label: 'Laufen', value: nf(w.km, 1) + ' km', color: col(w.limit != null && w.km > w.limit ? 'orange' : 'mint') }, { label: 'Läufe', value: String(w.laeufe) }, { label: 'Längster Lauf', value: w.laengster ? nf(w.laengster, 1) + ' km' : '–' }, { label: w.aktuell ? 'Budget' : 'Grenze', value: w.limit == null ? '–' : nf(w.limit) + ' km' }]; });
  }

  /* ---------- RAD ---------- */
  function renderRad() {
    const sec = $('#rad'); fill(sec);
    const L = rowsOf('leistung'), F = rowsOf('ftp'), LA = rowsOf('lauf'), RA = rowsOf('rad'), A = rowsOf('athlet'), H = heute();
    // Leistungskurve
    {
      const el = $('#chart-kurve');
      if (!L || !F) { if (failedAny('leistung', 'ftp')) failed(el); }
      else {
        const R = L.filter((r) => r.watt);
        const top = Math.max(...R.map((r) => r.watt)) * 1.08;
        const P = plot(el, { h: 220, y: [0, top], yfmt: (t) => nf(t), xlog: true, x: [1, 7200], xtv: [1, 5, 30, 60, 300, 1200, 3600, 7200], xfmt: (t) => (t < 60 ? t + ' s' : t < 3600 ? t / 60 + ' min' : t / 3600 + ' h'), label: 'Leistungskurve' });
        const gid = 'tf-pc-grad', defs = svg('defs', null, P.s), lg = svg('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        [[0, 0.26], [0.5, 0.1], [1, 0]].forEach(([o, a]) => svg('stop', { offset: o, 'stop-color': col('orange'), 'stop-opacity': a }, lg));
        svg('path', { d: d3.area().x((r) => P.xs(r.sek)).y0(P.ys(0)).y1((r) => P.ys(r.watt))(R), fill: 'url(#' + gid + ')' }, P.g);
        const ref = F.find((x) => x.id === 'ref'), dat = F.find((x) => x.id === 'p20');
        if (ref) refLine(P, ref.watt, col('blue'));
        if (dat && dat.watt) refLine(P, dat.watt, col('gray'));
        line(P, R, (r) => r.sek, (r) => r.watt, col('orange'), 2.2);
        dots(P, R, (r) => r.sek, (r) => r.watt, col('orange'), 3.2, 1);
        hoverTime(el, P, R, (r) => r.sek, (r) => r.dauer, (r) => [{ label: 'Bestwert', value: r.watt + ' W', color: col('orange') }, { label: 'pro kg', value: r.wkg + ' W/kg' }, { label: 'am', value: r.datum || '–' }], [{ y: (r) => r.watt, color: col('orange') }]);
      }
    }
    if (F) table($('#tabelle-ftp'), 'ftp', F, [{ f: 'methode', cls: 'tf-wrap-cell' }, { f: 'watt', cls: 'r' }, { f: 'wkg', cls: 'r' }, { f: 'hinweis', cls: 'tf-hide-s tf-wrap-cell' }]);
    if (!(window.tfRueckblick && tfRueckblick.ewChart && entwicklungZeigen('#chart-ef-rad', 'rad'))) effizienz('#chart-ef-rad', RA, 'teal', 'W/Schlag', 'rad', H); // Version 53: dieselbe Rechnung wie „Deine Entwicklung“
    const RB = rowsOf('rad_bedarf');
    if (RB && A) {
      table($('#tabelle-bedarf'), 'rad_bedarf', RB, [{ f: 'cda_txt' }, { f: 'watt', cls: 'r' }, { f: 'ref_pct', cls: 'r' }, { f: 'daten_pct', cls: 'r' }, { f: 'genannt_pct', cls: 'r tf-hide-s' }]);
      $$('#tabelle-bedarf tbody tr').forEach((tr, i) => { if (Math.abs(RB[i].cda - A[0].cda_m2) < 1e-6) tr.style.fontWeight = '600'; });
    }
    insights($('#erkenntnisse-leistung'), (rows) => rows.filter((r) => r.bereich === 'leistung' && r.id !== 'kadenz'));
  }
  function effizienz(id, rows, c, unit, src, H) {
      const el = $(id);
      if (!rows || !H) { if (failedAny(src)) failed(el); return; }
      const from = iso(toDay(H.date) - 364 * DAY), R = rows.filter((r) => r.ef && r.date >= from);
      if (!R.length) { emptyNote(el, 'Keine passenden Einheiten in den letzten 12 Monaten.'); return; }
      const v = R.map((r) => r.ef), pad = (Math.max(...v) - Math.min(...v)) * 0.12 || 0.1;
      const P = plot(el, { h: 170, y: [Math.min(...v) - pad, Math.max(...v) + pad], yfmt: (t) => nf(t, 1), ny: 3, x: [toDay(from), toDay(H.date)], label: 'Effizienz ' + src });
      gapShade(P, R.map((r) => r.date), from, H.date, 21);
      dots(P, R, (r) => toDay(r.date), (r) => r.ef, col(c), 3, 0.45);
      line(P, breaks(R, 21), (r) => toDay(r.date), (r) => r.ef_trend, col(c), 2.2);
      hoverTime(el, P, R, (r) => toDay(r.date), (r) => fmtDay(toDay(r.date)), (r) => [{ label: 'Effizienz', value: nf(r.ef, 2) + ' ' + unit, color: col(c) }, { label: 'Median (7)', value: nf(r.ef_trend, 2) }, src === 'rad' ? { label: 'NP / Puls', value: r.np + ' W / ' + r.hf } : { label: 'Tempo / Puls', value: r.tempo + ' / ' + r.hf }], [{ y: (r) => r.ef, color: col(c) }]);
      trendSatz(el, rows, H.date, src);
  }
  /* Version 53: Laufen und Rad zeigen dieselbe Entwicklung wie „Deine Entwicklung“ – Herzschläge pro Kilometer bzw. Watt bei
     gleichem Puls aus lockeren Einheiten, Monatsmedian als Linie, oben ist besser – mit einem Satz zum Vergleich und dem Weg dorthin. */
  function entwicklungZeigen(id, art) {
    const ch = $(id); if (!ch) return false;
    const ok = window.tfRueckblick.ewChart(ch, art, { vgl: 3, h: 200 });
    if (!ok) return false;
    const alt = ch.parentNode && ch.parentNode.querySelector('.tf-ef-trend'); if (alt) alt.remove();
    const z = tfRueckblick.ewZeile(art, 3), w = el('button', { type: 'button', class: 'tf-gym-link tf-ew-link' }, 'Deine Entwicklung', svgIco('i-chev'));
    w.addEventListener('click', () => geh('training/entwicklung'));
    const d = z ? [3, 6, 12].map((n) => tfRueckblick.ewDelta(art, n)).find(Boolean) : null, ton = d ? d.ton : '';
    const puls = art === 'rad' && /bei Puls (\d+)/.exec(z ? z.name : ''), wert = z ? z.wert + (puls ? ' bei Puls ' + puls[1] : '') : '';
    const satz = !z ? '' : d ? (ton === 'gut' ? 'Sparsamer geworden: ' : ton === 'schlecht' ? 'Gerade weniger sparsam: ' : 'Stabil: ') + wert + ', ' + d.text + ' ' + d.wann + '.' : (/^letzter Stand/.test(z.sub) ? 'L' + z.sub.slice(1) + ': ' : 'Stand: ') + wert + '.';
    ch.after(el('p', { class: 'tf-ef-trend ' + (ton || 'gleich') }, svgIco(!d || ton === 'gleich' ? 'i-minus' : 'i-pfeil'), el('span', { text: satz + ' ' }), w));
    return true;
  }
  // Version 9: Grundlagen-Trend in Klartext – Effizienz der letzten 6 Wochen gegen die 6 davor (Median)
  function trendSatz(ch, rows, bis, src) {
    const alt = ch.parentNode && ch.parentNode.querySelector('.tf-ef-trend'); if (alt) alt.remove();
    const t = window.tfAlltagMotor ? tfAlltagMotor.efTrend(rows, bis, src) : null;
    if (!t || !ch.parentNode) return;
    const auf = t.pct >= 1, ab = t.pct <= -1, p = nf(Math.abs(t.pct), 1);
    // Lauf: „bist du etwa 6 s pro km schneller“ · Rad: „trittst du etwa 11 W mehr“
    const was = src === 'lauf' ? (t.sek != null ? 'bist du etwa ' + Math.abs(t.sek) + ' s pro km ' + (auf ? 'schneller' : 'langsamer') : null) : (t.watt != null ? 'trittst du etwa ' + Math.abs(t.watt) + ' W ' + (auf ? 'mehr' : 'weniger') : null);
    const txt = auf ? 'Deine Grundlage wächst: Bei gleichem Puls ' + (was || 'bist du ' + p + ' % effizienter') + ' als vor 6–12 Wochen (+' + p + ' %).'
      : ab ? 'Bei gleichem Puls ' + (was || 'bist du ' + p + ' % weniger effizient') + ' als vor 6–12 Wochen (−' + p + ' %). Oft stecken Müdigkeit, Hitze oder anderes Gelände dahinter.'
        : 'Deine Effizienz ist stabil – kaum Unterschied zu vor 6–12 Wochen (' + (t.pct >= 0 ? '+' : '−') + p + ' %).';
    ch.after(el('p', { class: 'tf-ef-trend' + (auf ? ' gut' : ab ? ' schlecht' : '') }, svgIco(auf ? 'i-spark' : ab ? 'i-alert' : 'i-info'), el('span', { text: txt + ' Median aus ' + t.nA + ' und ' + t.nB + ' Einheiten.' })));
  }

  /* ---------- LAUFEN ---------- */
  function renderLaufen() {
    const sec = $('#laufen'); fill(sec);
    const LA = rowsOf('lauf'), A = rowsOf('athlet'), H = heute();
    renderLaufwaechter();
    // Kadenz
    {
      const el = $('#chart-kadenz');
      if (!LA || !A || !H) { if (failedAny('lauf', 'athlet')) failed(el); }
      else {
        const from = iso(toDay(H.date) - 364 * DAY), R = LA.filter((r) => r.kadenz && r.date >= from), goal = A[0].kadenz_ziel_spm;
        if (!R.length) emptyNote(el, 'Keine Läufe mit Schrittfrequenz in den letzten 12 Monaten.');
        else {
          const v = R.map((r) => r.kadenz).concat([goal]);
          const P = plot(el, { h: 200, y: [Math.floor(Math.min(...v) - 4), Math.ceil(Math.max(...v) + 4)], x: [toDay(from), toDay(H.date)], label: 'Schrittfrequenz' });
          gapShade(P, R.map((r) => r.date), from, H.date, 21);
          svg('rect', { x: P.ml, y: P.top, width: P.w - P.mr - P.ml, height: Math.max(0, P.ys(goal) - P.top), fill: col('green'), opacity: 0.06 }, P.g);
          refLine(P, goal, col('green'));
          dots(P, R, (r) => toDay(r.date), (r) => r.kadenz, col('mint'), 3, 0.45);
          line(P, breaks(R, 21), (r) => toDay(r.date), (r) => r.kadenz_trend, col('mint'), 2.2);
          hoverTime(el, P, R, (r) => toDay(r.date), (r) => fmtDay(toDay(r.date)) + ' · ' + nf(r.km, 1) + ' km', (r) => [{ label: 'Schrittfrequenz', value: r.kadenz + ' spm', color: col('mint') }, { label: 'Median (7 Läufe)', value: r.kadenz_trend + ' spm' }, { label: 'Tempo', value: r.tempo + ' /km' }, { label: 'Schrittlänge', value: r.schritt_m == null ? '–' : nf(r.schritt_m, 2) + ' m' }], [{ y: (r) => r.kadenz, color: col('mint') }]);
        }
      }
    }
    if (!(window.tfRueckblick && tfRueckblick.ewChart && entwicklungZeigen('#chart-ef-lauf', 'lauf'))) effizienz('#chart-ef-lauf', LA, 'mint', 'm/min/Schlag', 'lauf', H); // Version 53
    insights($('#erkenntnisse-laufen'), (rows) => rows.filter((r) => ['laufwaechter', 'kadenz', 'acwr_run', 'schmerz'].includes(r.id)));
  }

  /* ---------- Helfer für Eingaben ---------- */
  const A = () => dash.app;
  const localDate = (d) => (d || new Date()).toLocaleDateString('sv-SE');
  const pad2 = (n) => String(n).padStart(2, '0');
  const mmss = (s) => { if (s == null || !isFinite(s)) return '–'; s = Math.round(s); return Math.floor(s / 60) + ':' + pad2(s % 60); };
  const hms = (s) => { if (s == null || !isFinite(s)) return '–'; s = Math.round(s); return Math.floor(s / 3600) + ':' + pad2(Math.floor((s % 3600) / 60)) + ':' + pad2(s % 60); };
  const hmin = (s) => { if (s == null || !isFinite(s)) return '–'; const m = Math.round(s / 60); return Math.floor(m / 60) + ':' + pad2(m % 60); };
  const kurz = (s) => (s < 3600 ? mmss(s) : hms(s)); // 58:12 oder 4:45:10
  const minLab = (t) => (t >= 60 ? Math.floor(t / 60) + ':' + pad2(Math.round(t % 60)) + ' h' : Math.round(t) + ' min');
  /* Version 70.1: Zeiten eintippen. Der Zahlenblock am iPhone hat nur Ziffern, keinen Doppelpunkt – „9:40:00“ oder „4:15“ ließen sich dort
     nicht eingeben. Zeitfelder (data-zeit) setzen ihn darum selbst, von rechts: 9 · 94 · 9:40 · 94:00 · 9:40:00. Wer ihn selbst tippt, behält
     die Kontrolle; Komma und Punkt werden zum Doppelpunkt. Beim Antippen ist der alte Wert markiert, die erste Ziffer ersetzt ihn. */
  const zeitPunkte = (t) => { const v = t.replace(/[.,;]/g, ':'); return /^[\d:]*\d{3,}$/.test(v) ? v.replace(/:/g, '').slice(0, 6).replace(/\B(?=(\d\d)+$)/g, ':') : v; };
  const zeitFeld = (e) => { const f = e.target; return f && f.matches && f.matches('input[data-zeit]') ? f : null; };
  document.addEventListener('input', (e) => {
    const f = zeitFeld(e); if (!f || e.isComposing) return;
    const v = f.value, am = f.selectionStart, ende = am == null || am >= v.length, n = ende ? zeitPunkte(v) : v.replace(/[.,;]/g, ':'); if (n === v) return;
    f.value = n; const p = ende ? n.length : am; try { f.setSelectionRange(p, p); } catch (x) { /* egal */ }
  }, true);
  document.addEventListener('focusin', (e) => { const f = zeitFeld(e); if (f && f.value) setTimeout(() => { if (document.activeElement === f) try { f.select(); } catch (x) { /* egal */ } }, 0); });
  // "58:30" → Sekunden; zwei Teile sind min:s ('ms') oder h:min ('hm'), drei Teile h:min:s; eine Zahl = Minuten bzw. Stunden, ab drei Ziffern wie mit Doppelpunkt
  function parseTime(str, two) {
    const p = zeitPunkte(String(str == null ? '' : str).trim()).split(':').map((x) => x.trim());
    if (!p.length || p.some((x) => !/^\d{1,3}$/.test(x))) return null;
    const n = p.map(Number);
    if (n.length === 3) return n[1] < 60 && n[2] < 60 ? n[0] * 3600 + n[1] * 60 + n[2] : null;
    if (n.length === 2) return n[1] < 60 ? (two === 'hm' ? n[0] * 3600 + n[1] * 60 : n[0] * 60 + n[1]) : null;
    return two === 'hm' ? n[0] * 3600 : n[0] * 60;
  }
  /* Version 70.1: Zeit für eine Strecke, so gelesen, wie sie gemeint ist: „36:00“ sind auf 10 km Minuten, auf der Langdistanz Stunden, „9“
     dort 9 Stunden. sek = ungefähre Dauer; passt keine Lesart (unter 0,3- oder über 4-mal so lang), kommt null. Vorher gab es das fünfmal
     verschieden: Im Rennrechner wurden aus „39:00“ auf 10 km 39 Stunden, im Rennen-Blatt auch, aus „20“ auf 5 km 20 Stunden. */
  function zielZeit(txt, sek) {
    const m = /^(.*?)\s*(h|std|stunden|min|minuten)?\.?$/i.exec(String(txt == null ? '' : txt).trim()), nur = m[2] ? (/^m/i.test(m[2]) ? 'ms' : 'hm') : null;
    if (!(sek > 0)) return parseTime(m[1], nur || 'hm') || null;
    const weit = (s) => Math.abs(Math.log(s / sek));
    return (nur ? [nur] : ['hm', 'ms']).map((x) => parseTime(m[1], x)).filter((s) => s > 0 && s >= sek * 0.3 && s <= sek * 4).sort((a, b) => weit(a) - weit(b))[0] || null;
  }
  const zeitBsp = (sek) => { const r = sek >= 1200 ? 300 : 30; return kurz(Math.max(r, Math.round(sek / r) * r)); }; // glattes Beispiel für Platzhalter und Hinweise: 50:00 oder 10:20:00
  /* Version 70.1: Zahl und Einheit stehen immer in derselben Zeile – vorher brach „9:40 h“ oder „48 bpm“ oft dazwischen um */
  const EINHEIT = /(\d) (?=(?:min|h|km|m|W|bpm|ms|g|kg|ml|l|cm|mm|%|Uhr|hm|s|TSS|XP|kcal|kJ|spm|J|T)(?![\wäöüß]))/g;
  const fest = (s) => (typeof s === 'string' && s.length > 2 ? s.replace(EINHEIT, '$1\u00a0').replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060') : s); // auch „64–69 ms“ bleibt zusammen
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag), roh = /^(textarea|style|script|title|option)$/.test(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = roh ? v : fest(v); else e.setAttribute(k, v === true ? '' : v); }
    kids.forEach((c) => { if (c != null) e.append(roh ? c : fest(c)); });
    return e;
  }
  function segButtons(box, items, cur, onPick) {
    box.replaceChildren();
    items.forEach(([v, label, small]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(v === cur), 'data-v': v }, label);
      if (small) b.append(el('small', { text: small }));
      b.addEventListener('click', () => onPick(v));
      box.appendChild(b);
    });
  }
  function setMsg(node, text, err) { node.textContent = text || ''; node.classList.toggle('err', !!err); }
  const monday = (d) => { const t = Date.parse(d), wd = (new Date(t).getUTCDay() + 6) % 7; return iso(t - wd * DAY); };
  const kwOf = (m) => { const t = new Date(Date.parse(m) + 3 * DAY); return Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY / 7) + 1; };
  const median = (v) => { const x = v.filter((n) => n != null && isFinite(n)).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : null; };
  function kv(box, items) { // [Bezeichnung, Wert, Einheit, Zone?]
    box.replaceChildren();
    items.forEach(([l, v, u, z]) => {
      const d = el('div', null, el('small', { text: l }), el('span', { class: 'num', text: v }), u ? el('span', { class: 'tf-u', text: u }) : null);
      if (z) { const i = el('i'); i.style.background = col(z.c); d.append(el('span', { class: 'tf-zone' }, i, z.label)); }
      box.appendChild(d);
    });
  }

  /* ---------- BEFINDEN ---------- */
  const FRAGEN = [['schlaf', 'Schlafqualität', 'sehr schlecht', 'sehr gut'], ['energie', 'Energie', 'erschöpft', 'voller Energie'], ['muskeln', 'Muskeln', 'schwer, wund', 'locker'], ['stress', 'Stress', 'sehr gestresst', 'entspannt'], ['stimmung', 'Stimmung', 'mies', 'super']];
  const ORTE = [['schienbein', 'Schienbein'], ['knie', 'Knie'], ['achilles', 'Achillessehne'], ['fuss', 'Fuß'], ['huefte', 'Hüfte'], ['ruecken', 'Rücken'], ['schulter', 'Schulter'], ['sonstiges', 'Anderes']];
  const LK = ['red', 'orange', 'yellow', 'teal', 'green'];
  // Version 10: Ursachen-Tags „Was war gestern?“ – Version 67: Der Block im Check-in ist mit „Was dich beeinflusst“ entfallen
  // (nur dort wurden sie ausgewertet). Ohne #checkin-tags bleibt dieser Teil still; ältere Angaben bleiben beim Speichern erhalten.
  const ckTags = () => (window.tfAlltagMotor && tfAlltagMotor.CK_TAGS) || [];
  let ckDate = null, ck = null, ckBuilt = false;
  function ckLoad(date) {
    ckDate = date;
    const row = (A().raw('checkins') || []).find((c) => c.date === date);
    ck = row ? Object.assign({}, row) : { date, schmerz: 0, schmerz_ort: null, krank: false, notiz: '' };
    setMsg($('#checkin-msg'), '');
    ckFill();
  }
  function ckBuild() {
    const box = $('#checkin-fragen');
    FRAGEN.forEach(([k, label, lo, hi]) => {
      const opts = el('div', { class: 'tf-likert-opts' });
      for (let v = 1; v <= 5; v++) {
        const b = el('button', { type: 'button', 'data-k': k, 'data-v': v, 'aria-label': label + ': ' + v + ' von 5' }, String(v));
        b.style.setProperty('--lk', 'var(--tf-' + LK[v - 1] + ')');
        b.addEventListener('click', () => { ck[k] = v; ckFill(); });
        opts.appendChild(b);
      }
      box.appendChild(el('div', { class: 'tf-likert', role: 'group', 'aria-label': label }, el('div', { class: 'tf-likert-h', text: label }), opts, el('div', { class: 'tf-likert-ends' }, el('span', { text: lo }), el('span', { text: hi }))));
    });
    const ortBox = $('#checkin-ort');
    ORTE.forEach(([v, l]) => { const b = el('button', { type: 'button', 'data-v': v }, l); b.addEventListener('click', () => { ck.schmerz_ort = ck.schmerz_ort === v ? null : v; ckFill(); }); ortBox.appendChild(b); });
    const sl = $('#checkin-schmerz');
    sl.addEventListener('input', () => { ck.schmerz = +sl.value; if (!ck.schmerz) ck.schmerz_ort = null; ckFill(); });
    $('#checkin-krank').addEventListener('change', (e) => { ck.krank = e.target.checked; });
    const tagBox = $('#checkin-tags');
    if (tagBox) ckTags().forEach(([id, name]) => { const b = el('button', { type: 'button', 'data-v': id, 'aria-pressed': 'false' }, name); b.addEventListener('click', () => { const L = Array.isArray(ck.tags) ? ck.tags.slice() : []; const i = L.indexOf(id); if (i >= 0) L.splice(i, 1); else L.push(id); ck.tags = L; ckFill(); }); tagBox.appendChild(b); });
    // ohne Uhr: Schlafdauer in halben Stunden, Ruhepuls von Hand
    const schlafSchritt = (d) => { const v = ck.schlaf_h == null ? (d > 0 ? 7 : 7.5) : Math.round((ck.schlaf_h + d) * 2) / 2; ck.schlaf_h = Math.max(2, Math.min(14, v)); ckFill(); };
    $('#ck-schlaf-minus').addEventListener('click', () => schlafSchritt(-0.5));
    $('#ck-schlaf-plus').addEventListener('click', () => schlafSchritt(0.5));
    $('#ck-puls').addEventListener('input', (e) => { const v = Math.round(+e.target.value.replace(/\D/g, '')); ck.puls = v >= 30 && v <= 130 ? v : null; });
    $('#checkin-notiz').addEventListener('input', (e) => { ck.notiz = e.target.value; });
    $('#checkin-form').addEventListener('submit', ckSave);
    $('#checkin-loeschen').addEventListener('click', ckDelete);
    ckBuilt = true;
  }
  function ckFill() {
    const today = localDate(), yest = localDate(new Date(Date.now() - DAY));
    const items = [[today, 'Heute'], [yest, 'Gestern']];
    if (ckDate !== today && ckDate !== yest) items.push([ckDate, fmtDay(toDay(ckDate))]);
    segButtons($('#checkin-tag'), items, ckDate, (d) => ckLoad(d));
    $$('#checkin-fragen button').forEach((b) => b.setAttribute('aria-pressed', String(+ck[b.dataset.k] === +b.dataset.v)));
    const s = $('#checkin-schmerz'); if (document.activeElement !== s) s.value = ck.schmerz || 0;
    $('#checkin-schmerz-wert').textContent = ck.schmerz ? ck.schmerz + ' von 10' : 'keine';
    $('#checkin-ort').hidden = !(ck.schmerz > 0);
    $$('#checkin-ort button').forEach((b) => b.setAttribute('aria-pressed', String(ck.schmerz_ort === b.dataset.v)));
    $('#checkin-krank').checked = !!ck.krank;
    $$('#checkin-tags button').forEach((b) => b.setAttribute('aria-pressed', String(Array.isArray(ck.tags) && ck.tags.includes(b.dataset.v))));
    $('#checkin-ohne').hidden = !A().state.ohne;
    { // Version 11: laufendes Mini-Experiment – „Gestern eingehalten? Ja / Nein“ direkt im Check-in
      const ex = $('#checkin-exp'), n = ex && window.tfExperimente && tfExperimente.checkinBlock ? tfExperimente.checkinBlock(ckDate) : null;
      if (ex) { ex.replaceChildren(...(n ? [n] : [])); ex.hidden = !n; }
    }
    $('#ck-schlaf-wert').textContent = ck.schlaf_h == null ? '–' : hmin(ck.schlaf_h * 3600) + ' h';
    const pi = $('#ck-puls'); if (document.activeElement !== pi) pi.value = ck.puls ? String(ck.puls) : '';
    const n = $('#checkin-notiz'); if (document.activeElement !== n) n.value = ck.notiz || '';
    const exists = (A().raw('checkins') || []).some((c) => c.date === ckDate);
    $('#checkin-loeschen').hidden = !exists;
    $('#checkin-speichern').textContent = exists ? 'Änderungen speichern' : 'Speichern';
    const done = FRAGEN.every(([k]) => ck[k] >= 1), sum = FRAGEN.reduce((x, [k]) => x + (+ck[k] || 0), 0);
    $('#checkin-summe').textContent = done ? String(sum) : '–';
    const B = rowsOf('befinden'), row = B && B.find((r) => r.date === ckDate);
    $('#checkin-vergleich').textContent = row && row.basis != null && exists ? (row.z >= 0.5 ? 'über' : row.z <= -0.5 ? 'unter' : 'im') + ' Normal (' + nf(row.basis, 1) + ')' : done ? (exists ? 'Normal ab 8 Einträgen' : 'nicht gespeichert') : FRAGEN.filter(([k]) => !(ck[k] >= 1)).length + ' offen';
  }
  async function ckSave(ev) {
    ev.preventDefault();
    const msg = $('#checkin-msg');
    if (!FRAGEN.every(([k]) => ck[k] >= 1)) return setMsg(msg, 'Bitte alle fünf Fragen beantworten.', true);
    if (ck.schmerz > 0 && !ck.schmerz_ort) return setMsg(msg, 'Wo tut es weh? Bitte einen Ort wählen.', true);
    const btn = $('#checkin-speichern'); btn.disabled = true; setMsg(msg, 'Speichert …');
    try {
      const j = await A().api('POST', '/api/checkin', Object.assign({}, ck, A().state.ohne ? {} : { puls: null, schlaf_h: null }));
      A().patch('checkins', (A().raw('checkins') || []).filter((c) => c.date !== ck.date).concat([j.row]));
      ck = Object.assign({}, j.row); setMsg(msg, 'Gespeichert ✓');
      A().toast(ck.date === localDate() ? 'Check-in gespeichert – Tune neu berechnet' : 'Check-in gespeichert');
    } catch (e) { setMsg(msg, e.message, true); }
    finally { btn.disabled = false; }
  }
  async function ckDelete() {
    const msg = $('#checkin-msg'), d = ckDate;
    try { await A().api('DELETE', '/api/checkin?date=' + encodeURIComponent(d)); A().patch('checkins', (A().raw('checkins') || []).filter((c) => c.date !== d)); ckLoad(d); setMsg(msg, 'Eintrag gelöscht.'); }
    catch (e) { setMsg(msg, e.message, true); }
  }

  function renderBefinden() {
    const sec = $('#befinden'); fill(sec);
    if (info('checkins').status !== 'ok') return;
    if (!ckBuilt) ckBuild();
    if (!ckDate || !ck || ck.date !== ckDate) ckLoad(ckDate || localDate()); else ckFill();
    const B = rowsOf('befinden') || [];
    // Verlauf
    {
      const el1 = $('#chart-befinden');
      if (!B.length) emptyNote(el1, 'Noch keine Check-ins. Nach dem ersten Eintrag siehst du hier deinen Verlauf.');
      else {
        const to = localDate(), from = B[0].date > iso(toDay(to) - 89 * DAY) ? iso(toDay(B[0].date) - 3 * DAY) : iso(toDay(to) - 89 * DAY), R = B.filter((r) => r.date >= from);
        const P = plot(el1, { h: 200, y: [5, 25], yticks: [5, 10, 15, 20, 25], x: [toDay(from), toDay(to)], label: 'Befinden' });
        const xf = (r) => toDay(r.date);
        band(P, breaks(R.filter((r) => r.basis != null), 6), xf, (r) => r.basis - 0.5 * r.streuung, (r) => r.basis + 0.5 * r.streuung, col('green'), 0.14);
        dots(P, R, xf, (r) => r.summe, col('green'), 3.2, 0.6);
        line(P, breaks(R, 4), xf, (r) => r.schnitt7, col('green'), 2.2);
        R.filter((r) => r.schmerz >= 3).forEach((r) => svg('circle', { cx: P.xs(xf(r)), cy: P.top + 5, r: 4, fill: col('red') }, P.g));
        const last = R[R.length - 1]; endDot(P, xf(last), last.summe, col('green'));
        hoverTime(el1, P, R, xf, (r) => fmtDay(xf(r)), (r) => [
          { label: 'Summe', value: r.summe + ' / 25', color: col('green') }, { label: '7-Tage-Schnitt', value: nf(r.schnitt7, 1) },
          { label: 'Schlaf · Energie · Muskeln', value: r.schlaf + ' · ' + r.energie + ' · ' + r.muskeln }, { label: 'Stress · Stimmung', value: r.stress + ' · ' + r.stimmung },
          { label: 'Schmerz', value: r.schmerz ? r.schmerz + '/10 ' + r.ort_txt : 'keiner' },
        ], [{ y: (r) => r.summe, color: col('green') }]);
      }
    }
    // Liste
    table($('#tabelle-befinden'), 'befinden', B.slice(-14).reverse(), [
      { f: 'datum' }, { f: 'summe', cls: 'r' }, { f: 'schlaf', cls: 'r tf-hide-s' }, { f: 'energie', cls: 'r tf-hide-s' }, { f: 'muskeln', cls: 'r tf-hide-s' }, { f: 'stress', cls: 'r tf-hide-s' }, { f: 'stimmung', cls: 'r tf-hide-s' },
      { f: 'schmerz', cls: 'r', render: (td, r) => { td.textContent = r.schmerz ? r.schmerz + ' · ' + r.ort_txt : '–'; if (r.schmerz >= 3) td.style.color = col('red'); } },
    ]);
    if (!B.length) $('#tabelle-befinden').tBodies[0].appendChild(el('tr', null, el('td', { colspan: 8, class: 'tf-empty', text: 'Noch keine Einträge.' })));
    $$('#tabelle-befinden tbody tr[data-key]').forEach((tr) => tr.addEventListener('click', () => { ckLoad(tr.getAttribute('data-key')); $('#karte-checkin').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    // Gewicht
    {
      const el2 = $('#chart-gewicht'), G = rowsOf('gewicht'), At = rowsOf('athlet');
      if (!G || !At) { if (failedAny('gewicht')) failed(el2); }
      else if (!G.length) emptyNote(el2, 'Noch keine Gewichtseinträge in Garmin Connect.');
      else {
        const ref = At[0].gewicht_ref_kg, to = localDate(), from = G[0].date > iso(toDay(to) - 364 * DAY) ? iso(toDay(G[0].date) - 7 * DAY) : iso(toDay(to) - 364 * DAY);
        const R = G.filter((r) => r.date >= from), v = R.map((r) => r.kg).concat([ref]), xf = (r) => toDay(r.date);
        const P = plot(el2, { h: 180, y: [Math.floor(Math.min(...v) - 1), Math.ceil(Math.max(...v) + 1)], ny: 4, x: [toDay(from), toDay(to)], label: 'Gewicht' });
        refLine(P, ref, col('fg3'));
        dots(P, R, xf, (r) => r.kg, col('indigo'), 3, 0.55);
        line(P, breaks(R, 14), xf, (r) => r.mittel7, col('indigo'), 2.2);
        hoverTime(el2, P, R, xf, (r) => fmtDay(xf(r)), (r) => [{ label: 'Gewicht', value: nf(r.kg, 1) + ' kg', color: col('indigo') }, { label: '7-Tage-Mittel', value: nf(r.mittel7, 1) + ' kg' }, { label: 'Körperfett', value: r.fett_pct == null ? '–' : nf(r.fett_pct, 1) + ' %' }], [{ y: (r) => r.kg, color: col('indigo') }]);
      }
    }
    // Ernährung
    {
      const el3 = $('#chart-ernaehrung'), N = rowsOf('ernaehrung');
      if (!N) { if (failedAny('ernaehrung')) failed(el3); }
      else if (!N.length) emptyNote(el3, 'Noch keine Mahlzeiten in Garmin Connect. Sobald du dort unter „Ernährung“ protokollierst, erscheinen Kohlenhydrate und Eiweiß hier – je Tag gegen deinen Bedarf.');
      else {
        const R = N.slice(-21), keys = R.map((r) => r.date), by = new Map(R.map((r) => [r.date, r]));
        const top = Math.max(12, ...R.map((r) => r.kh_gkg)) * 1.08;
        const P = plot(el3, { h: 190, y: [0, top], yfmt: (t) => t + ' g/kg', xband: keys, xfmt: (d) => by.get(d).datum, xlabw: 46, label: 'Kohlenhydrate pro kg' });
        const bw = Math.min(18, P.xs.bandwidth());
        R.forEach((r) => {
          const x = P.xs(r.date) + (P.xs.bandwidth() - bw) / 2;
          svg('rect', { x: x - 3, y: P.ys(r.kh_hi), width: bw + 6, height: Math.max(0, P.ys(r.kh_lo) - P.ys(r.kh_hi)), rx: 5, fill: col('fill') }, P.g);
          const y = P.ys(r.kh_gkg); svg('path', { d: roundTop(x, y, bw, P.ys(0) - y, 4), fill: col(r.kh_lage === 'im' ? 'green' : r.kh_lage === 'unter' ? 'orange' : 'blue') }, P.g);
        });
        hoverBands(el3, P, keys, (d) => fmtDay(toDay(d)), (d) => { const r = by.get(d); return [{ label: 'Kohlenhydrate', value: r.kh_g + ' g · ' + r.kh_txt + ' g/kg' }, { label: 'Spanne für ' + nf(r.training_h, 1) + ' h Training', value: r.kh_ziel }, { label: 'Eiweiß', value: r.eiweiss_g + ' g · ' + r.eiweiss_txt + ' g/kg' }, { label: 'Energie', value: nf(r.kcal) + ' kcal' }]; });
        el3.appendChild(el('div', { class: 'tf-caption', text: 'Graue Felder: Spanne für den Trainingsumfang des Tages · grün im Bereich, orange darunter, blau darüber.' }));
      }
    }
    insights($('#erkenntnisse-befinden'), (rows) => rows.filter((r) => ['befinden', 'koerper', 'ernaehrung'].includes(r.bereich) || r.id === 'schmerz'));
  }

  /* ---------- FUELING (Training) ---------- */
  async function fuelSave(id, v) {
    const raw = A().raw('fueling_log') || [], rest = raw.filter((r) => String(r.id) !== String(id));
    try {
      if (String(v).trim() === '') { await A().api('DELETE', '/api/fueling?id=' + encodeURIComponent(id)); A().patch('fueling_log', rest); A().toast('Eintrag entfernt'); return; }
      const g = Math.round(+String(v).replace(',', '.'));
      if (!(g >= 0 && g <= 2000)) throw new Error('Bitte Gramm zwischen 0 und 2000 eintragen.');
      await A().api('POST', '/api/fueling', { id: String(id), kh_g: g });
      A().patch('fueling_log', rest.concat([{ id: String(id), kh_g: g }]));
      A().toast('Fueling gespeichert');
    } catch (e) { A().toast(e.message, 5000); }
  }
  /* ---------- Version 68: Fueling-Kurve bis zum Rennen ----------
     Kohlenhydrate pro Stunde deiner langen Radeinheiten (ab 90 min) gegen deinen Zielbereich, dazu der nächste Übungsschritt
     (alltag-motor.js → darmSchritt) und die Wochen bis zum Rennen. „Als Übungsziel setzen“ legt ihn in rechner.darm –
     lange Radeinheiten im Plan und der Check nach der Einheit zeigen ihn dann, bis du ihn änderst. */
  function renderDarm() {
    const box = $('#darm-box'); if (!box) return;
    const a = (rowsOf('athlet') || [])[0] || {}, lo = +a.kh_g_h_min || 90, hi = +a.kh_g_h_max || 120;
    const L = (rowsOf('fueling') || []).filter((f) => f.sport === 'bike' && f.g_h != null);
    const sz = (rowsOf('saison') || [])[0] || null, wochen = sz && sz.ziel_tage > 0 ? Math.floor(sz.ziel_tage / 7) : null;
    const AM = window.tfAlltagMotor, D = AM && AM.darmSchritt ? AM.darmSchritt(L, lo, hi, wochen) : null;
    const uebt = window.tfPlan && tfPlan.darmZiel ? tfPlan.darmZiel() : null, coach = !!(A().coach && A().coach.an());
    const teile = [];
    if (!L.length) teile.push(el('p', { class: 'tf-empty', text: 'Noch keine Radeinheit ab 90 Minuten mit Kohlenhydraten. Trag sie nach der nächsten langen Fahrt im Check „Wie lief’s?“ ein – dann entsteht hier deine Kurve.' }));
    else {
      const R = L.slice(0, 12).reverse(), ch = el('div', { class: 'tf-chart tf-darm-chart', id: 'chart-darm' });
      teile.push(ch);
      requestAnimationFrame(() => {
        try {
          const top = Math.max(hi + 15, ...R.map((r) => r.g_h + 10), uebt ? uebt + 10 : 0), by = new Map(R.map((r) => [String(r.id), r]));
          const P = plot(ch, { h: 190, y: [0, top], yfmt: (t) => t + ' g', xband: R.map((r) => String(r.id)), xfmt: (id) => by.get(id).datum, xlabw: 46, label: 'Kohlenhydrate pro Stunde in deinen langen Radeinheiten' });
          const x0 = P.ml, x1 = P.w - P.mr;
          svg('rect', { x: x0, y: P.ys(hi), width: Math.max(0, x1 - x0), height: Math.max(0, P.ys(lo) - P.ys(hi)), rx: 6, fill: col('green'), 'fill-opacity': 0.14 }, P.g);
          if (uebt) { const y = Math.round(P.ys(uebt)) + 0.5; svg('line', { x1: x0, x2: x1, y1: y, y2: y, stroke: col('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, P.g); }
          const cx = (r) => P.xs(String(r.id)) + P.xs.bandwidth() / 2;
          if (R.length > 1) svg('path', { d: 'M' + R.map((r) => cx(r).toFixed(1) + ',' + P.ys(r.g_h).toFixed(1)).join('L'), fill: 'none', stroke: col('fg3') || col('gray'), 'stroke-width': 1.5 }, P.g);
          R.forEach((r) => svg('circle', { cx: cx(r), cy: P.ys(r.g_h), r: 5, fill: col(r.g_h >= lo && r.g_h <= hi ? 'green' : r.g_h < lo ? 'orange' : 'blue'), stroke: col('card'), 'stroke-width': 2 }, P.g));
          hoverBands(ch, P, R.map((r) => String(r.id)), (id) => by.get(id).datum + ' · ' + by.get(id).dauer, (id) => [{ label: 'Kohlenhydrate', value: by.get(id).g_h + ' g pro Stunde' }, { label: 'Ziel', value: lo + '–' + hi + ' g' }]);
          ch.appendChild(el('div', { class: 'tf-caption', text: 'Grünes Feld: dein Ziel im Rennen (' + lo + '–' + hi + ' g pro Stunde)' + (uebt ? ' · gestrichelt: dein Übungsziel' : '') + ' · Punkte: deine langen Radeinheiten.' }));
        } catch (e) { console.error(e); }
      });
    }
    const zeile = (icon, farbe, titel, sub, wert, u) => el('div', { class: 'tf-zeile tf-reihe' },
      el('span', { class: 'tf-zeile-ico tf-sport', style: '--c:var(--tf-' + farbe + ')' }, svgIco(icon)),
      el('span', { class: 'tf-zeile-t' }, el('b', { text: titel }), sub ? el('small', { text: sub }) : null),
      el('span', { class: 'tf-reihe-w' }, wert, u ? el('span', { class: 'tf-u', text: u }) : null), el('span'));
    const Z = [];
    if (D) Z.push(zeile('i-drop', D.lage === 'unter' ? 'orange' : 'green', 'Zuletzt', 'Schnitt der letzten ' + (D.n === 1 ? 'langen Fahrt' : D.n + ' langen Fahrten'), String(D.jetzt), 'g/h'));
    Z.push(zeile('i-flag', 'pink', 'Ziel im Rennen', 'aus deinem Profil', lo + '–' + hi, 'g/h'));
    if (D && D.lage === 'unter') Z.push(zeile('i-steps', 'orange', 'Nächster Schritt', D.schritte === 1 ? 'dann bist du im Ziel' : 'noch ' + D.schritte + ' Schritte bis ' + lo + ' g', String(D.ziel), 'g/h'));
    if (wochen != null) Z.push(zeile('i-cal', D && D.knapp ? 'red' : 'blue', 'Bis zum Rennen', [sz.ziel_name || null, D && D.lage === 'unter' ? (D.knapp ? 'knapp – etwa ' + D.wochenNoetig + ' Wochen braucht es' : 'reicht für alle Schritte') : 'Zeit, die Mischung vom Renntag zu üben'].filter(Boolean).join(' · '), String(wochen), wochen === 1 ? 'Woche' : 'Wochen'));
    teile.push(el('div', { class: 'tf-links tf-darm-l', id: 'darm-zahlen' }, ...Z));
    if (!coach) {
      const akt = el('div', { class: 'tf-form-actions' });
      if (D && D.lage === 'unter' && uebt !== D.ziel) akt.appendChild(el('button', { type: 'button', class: 'tf-btn tf-btn-primary', id: 'darm-setzen' }, 'Übungsziel ' + D.ziel + ' g/h setzen'));
      if (uebt) akt.appendChild(el('button', { type: 'button', class: 'tf-btn tf-btn-plain', id: 'darm-weg' }, 'Übungsziel ' + uebt + ' g/h entfernen'));
      const setzen = async (o, text) => {
        const alt = (A().state.rechner || {}).darm || null;
        try { await window.tfAblauf.darmSetzen(o); } catch (e) { A().toast('Nicht gespeichert: ' + ((e && e.message) || 'kein Netz'), 5000); return; }
        renderDarm(); A().toast(text, 6000, { text: 'Rückgängig', fn: () => { window.tfAblauf.darmSetzen(alt).then(renderDarm).catch(() => {}); } });
      };
      akt.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => (b.id === 'darm-setzen' ? setzen({ ziel: D.ziel, ab: monday(localDate()) }, 'Übungsziel: ' + D.ziel + ' g pro Stunde') : setzen(null, 'Übungsziel entfernt'))));
      if (akt.childElementCount && window.tfAblauf && window.tfAblauf.darmSetzen) teile.push(akt);
    }
    teile.push(el('p', { class: 'tf-note', text: (uebt ? 'Dein Übungsziel: ' + uebt + ' g pro Stunde – es steht bei jeder langen Radeinheit im Plan und im Check danach. ' : '') + 'Der Darm nimmt mehr Kohlenhydrate auf, wenn er es übt: nach zwei bis vier Wochen mit viel Kohlenhydraten im Training steigt die Aufnahme, Beschwerden werden seltener. Deshalb Schritt für Schritt, etwa alle zwei Wochen einer – auf den Stufen, die du im Check nach der Einheit antippst.' }),
      el('p', { class: 'tf-w-quelle' }, svgIco('i-book'), el('span', { text: 'Cox et al., J Appl Physiol 2010 · Costa et al., Appl Physiol Nutr Metab 2017 · Jeukendrup, Sports Med 2017' })));
    box.replaceChildren(...teile);
  }
  function renderFueling() {
    const FU = rowsOf('fueling'), tb = $('#tabelle-fueling');
    if (!FU) return;
    table(tb, 'fueling', FU.slice(0, 10), [
      { f: 'datum' }, { f: 'sportart' }, { f: 'dauer', cls: 'r' },
      { f: 'kh_g', cls: 'r', render: (td, r) => {
        if (r.quelle === 'Garmin') { td.textContent = r.kh_g + ' g'; td.title = 'aus Garmin Connect'; return; }
        const inp = el('input', { class: 'tf-input tf-cell-input', inputmode: 'numeric', placeholder: 'g', 'aria-label': 'Kohlenhydrate in Gramm, ' + r.sportart + ' am ' + r.datum });
        inp.value = r.kh_g == null ? '' : r.kh_g;
        inp.addEventListener('change', () => fuelSave(r.id, inp.value));
        td.appendChild(inp);
      } },
      { f: 'g_h_txt', cls: 'r', render: (td, r) => { const i = el('i'); i.style.background = col(r.lage === 'im' ? 'green' : r.lage === 'unter' ? 'orange' : r.lage === 'über' ? 'blue' : 'fill'); td.appendChild(el('span', { class: 'tf-lage', title: 'Ziel ' + r.ziel }, i, r.g_h_txt)); } },
      { f: 'schweiss_txt', cls: 'tf-hide-s' },
    ]);
    if (!FU.length) tb.tBodies[0].appendChild(el('tr', null, el('td', { colspan: 6, class: 'tf-empty', text: 'Noch keine Radeinheit ab 90 min oder kein Lauf ab 75 min.' })));
  }

  /* ---------- SCHWIMMEN ---------- */
  let cssBuilt = false;
  function cssBuild() {
    const d = $('#css-datum'); d.value = localDate(); d.max = localDate();
    const upd = () => { const t4 = parseTime($('#css-400').value, 'ms'), t2 = parseTime($('#css-200').value, 'ms'); $('#css-ergebnis').textContent = t4 && t2 && t4 > t2 ? mmss(100 / (200 / (t4 - t2))) + ' /100 m' : '–'; };
    $('#css-400').addEventListener('input', upd); $('#css-200').addEventListener('input', upd);
    $('#css-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = $('#css-msg'), date = $('#css-datum').value, t400 = parseTime($('#css-400').value, 'ms'), t200 = parseTime($('#css-200').value, 'ms');
      if (!date || !t400 || !t200) return setMsg(msg, 'Bitte Datum und beide Zeiten als m:ss eingeben.', true);
      try {
        const j = await A().api('POST', '/api/css', { date, t400_s: t400, t200_s: t200 });
        const tests = (A().raw('css_tests') || []).filter((t) => t.date !== date).concat([{ date, t400_s: t400, t200_s: t200 }]);
        A().patch('css_tests', tests);
        const neuester = tests.map((t) => t.date).sort().pop() === date, ath = A().raw('athlet');
        if (neuester && ath && ath[0]) A().patch('athlet', [Object.assign({}, ath[0], { css_s_100m: j.css_s_100m })]);
        setMsg(msg, neuester ? 'Neue CSS: ' + mmss(j.css_s_100m) + ' /100 m' : 'Gespeichert (älterer Test – deine aktuelle CSS bleibt).');
        if (neuester) A().toast('CSS übernommen – Schwimm-TSS und Rennrechner nutzen den neuen Wert');
      } catch (e) { setMsg(msg, e.message, true); }
    });
    cssBuilt = true;
  }
  function renderSchwimmen() {
    const sec = $('#schwimmen'); fill(sec); rangeButtons();
    if (!cssBuilt) cssBuild();
    const S = rowsOf('schwimmen'), W = rowsOf('schwimm_wochen'), At = rowsOf('athlet'), C = rowsOf('css'), H = heute(), p = params();
    if (!S || !At || !H) { if (failedAny('schwimmen')) failed($('#chart-schwimm-tempo')); return; }
    const css = At[0].css_s_100m, ref = H.date, from28 = iso(toDay(ref) - 27 * DAY), S28 = S.filter((s) => s.date >= from28);
    // Kacheln
    const lastTest = C && C.length ? C[C.length - 1] : null, lastSwim = S[S.length - 1];
    $('#sk-css').textContent = mmss(css);
    $('#sk-css-sub').textContent = lastTest && lastTest.aktiv ? 'Test vom ' + lastTest.datum : 'Profilwert · Test eintragen ↓';
    const pool = S28.filter((s) => s.plausibel && !s.freiwasser), mp = median(pool.map((s) => s.pace_s));
    $('#sk-tempo').textContent = mp ? mmss(mp) : '–';
    $('#sk-tempo-sub').textContent = mp ? Math.round((100 * css) / mp) + ' % CSS · Becken, 4 Wochen' : lastSwim ? 'letzte Einheit ' + lastSwim.datum : 'noch keine Einheit';
    $('#sk-km').textContent = nf(S28.reduce((x, s) => x + s.km, 0), 1);
    $('#sk-km-sub').textContent = S28.length + (S28.length === 1 ? ' Einheit' : ' Einheiten') + ' in 4 Wochen';
    const md = median(S28.map((s) => s.dps_m)), mdAll = median(S.slice(-10).map((s) => s.dps_m));
    $('#sk-dps').textContent = md ? nf(md, 2) : mdAll ? nf(mdAll, 2) : '–';
    $('#sk-dps-sub').textContent = md ? 'Median, 4 Wochen' : mdAll ? 'Median der letzten 10' : '–';
    // Tempo
    {
      const el1 = $('#chart-schwimm-tempo'), { rows, from, to } = windowRows(S, +p.range), R = rows.filter((s) => s.plausibel);
      if (!R.length) emptyNote(el1, 'Keine Schwimmeinheiten in diesem Zeitraum.');
      else {
        const v = R.map((s) => s.pace_s).concat([css]), lo = Math.floor(Math.min(...v) / 5) * 5 - 5, hi = Math.ceil(Math.max(...v) / 5) * 5 + 5;
        const P = plot(el1, { h: 230, y: [lo, hi], yinvert: true, yfmt: mmss, ny: 5, x: [toDay(from), toDay(to)], label: 'Schwimmtempo' });
        const zb = (a1, a2, c, o) => { const y1 = P.ys(Math.max(lo, Math.min(hi, css / a1))), y2 = P.ys(Math.max(lo, Math.min(hi, css / a2))); svg('rect', { x: P.ml, y: Math.min(y1, y2), width: P.w - P.mr - P.ml, height: Math.abs(y2 - y1), fill: col(c), opacity: o }, P.g); };
        zb(0.9, 0.97, 'blue', 0.08); zb(0.97, 1.03, 'orange', 0.1);
        gapShade(P, R.map((s) => s.date), from, to, 21);
        refLine(P, css, col('red'));
        const xf = (s) => toDay(s.date);
        dots(P, R.filter((s) => !s.freiwasser), xf, (s) => s.pace_s, col('blue'), 3.6, 0.75);
        dots(P, R.filter((s) => s.freiwasser), xf, (s) => s.pace_s, col('teal'), 3.6, 0.85);
        const pr = R.filter((s) => !s.freiwasser).map((s, i, arr) => ({ date: s.date, t: median(arr.slice(Math.max(0, i - 4), i + 1).map((x) => x.pace_s)) }));
        line(P, breaks(pr, 28), (r) => toDay(r.date), (r) => r.t, col('blue'), 2.2);
        hoverTime(el1, P, R, xf, (s) => fmtDay(xf(s)) + ' · ' + s.art, (s) => [{ label: 'Tempo', value: s.pace_txt + ' /100 m', color: col(s.freiwasser ? 'teal' : 'blue') }, { label: 'Intensität', value: s.css_pct + ' % CSS · ' + s.zone }, { label: 'Strecke', value: nf(s.m) + ' m in ' + s.dauer }, { label: 'SWOLF · Züge/min', value: (s.swolf || '–') + ' · ' + (s.zuege_min || '–') }], [{ y: (s) => s.pace_s, color: col('blue') }]);
        const n = rows.length - R.length;
        if (n) el1.appendChild(el('div', { class: 'tf-caption', text: n + (n === 1 ? ' Einheit' : ' Einheiten') + ' mit unplausiblem Tempo (vermutlich Bahnzählfehler) ausgeblendet.' }));
      }
    }
    // Umfang
    if (W) {
      const el2 = $('#chart-schwimm-wochen'), from = iso(toDay(ref) - (+p.range - 1) * DAY), by = new Map(W.map((w) => [w.woche, w])), keys = [];
      for (let t = Date.parse(monday(from)); t <= Date.parse(ref); t += 7 * DAY) keys.push(iso(t));
      const top = Math.max(2, ...keys.map((k) => (by.get(k) || {}).km || 0)) * 1.1;
      const P = plot(el2, { h: 190, y: [0, top], yfmt: (t) => t + ' km', xband: keys, xfmt: (k) => 'KW ' + kwOf(k), xlabw: 54, pad: 0.3, label: 'Schwimmumfang' });
      const bw = Math.min(20, P.xs.bandwidth());
      keys.forEach((k) => { const w = by.get(k); if (!w || !w.km) return; const x = P.xs(k) + (P.xs.bandwidth() - bw) / 2, y = P.ys(w.km); svg('path', { d: roundTop(x, y, bw, P.ys(0) - y, 4), fill: col('blue') }, P.g); });
      hoverBands(el2, P, keys, (k) => 'KW ' + kwOf(k) + ' · ab ' + fmtDay(toDay(k)), (k) => { const w = by.get(k) || { km: 0, einheiten: 0, pace_txt: '–' }; return [{ label: 'Umfang', value: nf(w.km, 1) + ' km', color: col('blue') }, { label: 'Einheiten', value: String(w.einheiten) }, { label: 'Tempo (Median)', value: w.pace_txt + ' /100 m' }]; });
    }
    // Strecke pro Zug
    {
      const el3 = $('#chart-schwimm-dps'), { rows, from, to } = windowRows(S, +p.range), R = rows.filter((s) => s.dps_m && s.plausibel);
      if (!R.length) emptyNote(el3, 'Keine Einheiten mit Zugdaten in diesem Zeitraum.');
      else {
        const v = R.map((s) => s.dps_m), pad = Math.max(0.1, (Math.max(...v) - Math.min(...v)) * 0.15), xf = (s) => toDay(s.date);
        const P = plot(el3, { h: 190, y: [Math.min(...v) - pad, Math.max(...v) + pad], ny: 4, yfmt: (t) => nf(t, 1) + ' m', x: [toDay(from), toDay(to)], label: 'Strecke pro Zug' });
        gapShade(P, R.map((s) => s.date), from, to, 21);
        dots(P, R, xf, (s) => s.dps_m, col('teal'), 3.4, 0.7);
        const tr = R.map((s, i) => ({ date: s.date, t: median(R.slice(Math.max(0, i - 4), i + 1).map((x) => x.dps_m)) }));
        line(P, breaks(tr, 28), (r) => toDay(r.date), (r) => r.t, col('teal'), 2.2);
        hoverTime(el3, P, R, xf, (s) => fmtDay(xf(s)) + ' · ' + s.art, (s) => [{ label: 'Strecke pro Zug', value: s.dps_txt + ' m', color: col('teal') }, { label: 'Züge pro Minute', value: s.zuege_min == null ? '–' : String(s.zuege_min) }, { label: 'Stroke-Index', value: s.si_txt }], [{ y: (s) => s.dps_m, color: col('teal') }]);
      }
    }
    if (C) table($('#tabelle-css'), 'css', C.slice().reverse(), [{ f: 'datum' }, { f: 't400_txt', cls: 'r' }, { f: 't200_txt', cls: 'r' }, { f: 'css_txt', cls: 'r' }]);
    if (C && !C.length) $('#tabelle-css').tBodies[0].appendChild(el('tr', null, el('td', { colspan: 4, class: 'tf-empty', text: 'Noch kein Test – deine CSS kommt aus dem Profil.' })));
    table($('#tabelle-schwimmen'), 'schwimmen', S.slice(-12).reverse(), [
      { f: 'datum' }, { f: 'art', cls: 'tf-hide-s' }, { f: 'm', cls: 'r', render: (td, s) => { td.textContent = nf(s.m); } }, { f: 'pace_txt', cls: 'r' },
      { f: 'css_pct', cls: 'r', render: (td, s) => { const i = el('i'); i.style.background = col(!s.plausibel ? 'fill' : s.css_pct < 90 ? 'gray' : s.css_pct < 97 ? 'blue' : s.css_pct <= 103 ? 'orange' : 'red'); td.appendChild(el('span', { class: 'tf-lage', title: s.zone }, i, s.plausibel ? s.css_pct + ' %' : '?')); } },
      { f: 'swolf', cls: 'r tf-hide-s' },
    ]);
    insights($('#erkenntnisse-schwimmen'), (rows) => rows.filter((r) => r.bereich === 'schwimmen'));
  }

  /* ---------- RENNRECHNER ---------- */
  // Erst die Sportart, dann die Distanz – alle Distanzen mit denselben Kennzahlen (Katalog TF_DISTANZEN in calcs.js)
  const RR_SPORT = [['tri', 'Triathlon', 'i-tri', 'pink'], ['lauf', 'Laufen', 'i-run', 'mint'], ['rad', 'Rad', 'i-bike', 'orange'], ['schwimmen', 'Schwimmen', 'i-swim', 'blue'], ['mehr', 'Weitere', 'i-target', 'purple']];
  const RR = { st: null, built: null, ctrls: {}, saveT: null, raf: 0 };
  const khMitte = (a) => Math.round((a.kh_g_h_min + a.kh_g_h_max) / 10) * 5; // Mitte der eigenen Spanne, auf 5 g gerundet
  const rrKey = () => RR.st.sport + '_' + RR.st.dist[RR.st.sport];
  const rrItem = () => tfDistanz(RR.st.sport, RR.st.dist[RR.st.sport]);
  function rrLegs(item) {
    const L = item.legs, runs = L.filter((l) => l.typ === 'run');
    return { swim: L.find((l) => l.typ === 'swim') || null, bike: L.find((l) => l.typ === 'bike') || null, runs, run: runs[runs.length - 1] || null, run1: runs.length > 1 ? runs[0] : null, t1: L.find((l) => l.typ === 't1') || null, t2: L.find((l) => l.typ === 't2') || null };
  }
  const bandOf = (leg, a) => (leg.band === 'profil' ? [a.rad_if_min, a.rad_if_max] : leg.band);
  const refPace = (leg, a) => (leg.ref === 'vt1' ? a.vt1_pace_s_km : a.vt2_pace_s_km);
  const refName = (leg) => (leg.ref === 'vt1' ? 'VT1' : 'VT2');
  const mitteB = (b) => (b[0] + b[1]) / 2;
  const istPlan = (item) => item.sport === 'tri' && item.id === 'ld';
  function rrDauerGrob(item) { // erwartete Renndauer in Stunden – für Voreinstellungen der Verpflegung
    return item.legs.reduce((s, l) => s + (l.typ === 'bike' ? l.km / 32 : l.typ === 'run' ? l.km / 12 : l.typ === 'swim' ? l.km / 3.3 : 0), 0);
  }
  function rrDefaults(a, item, kind) {
    const g = rrLegs(item), H = rrDauerGrob(item);
    const s = { vorlage: 'daten', ftp_q: 'referenz', cda: a.cda_m2, hm: 0, pacing: 'gleich', fade_ab: 0, fade_s: 0, ziel_s: null, neo: false, neo_pct: 3,
      fu_kh_rad: H > 2.5 ? khMitte(a) : 60, fu_kh_lauf: H > 2.5 ? 70 : 45, fu_schweiss: 0, fu_gel_g: 25, fu_flasche_g: 60 };
    if (g.swim) { s.neo = !!g.swim.neo; const pool = a.css_s_100m / mitteB(g.swim.band); s.swim_s = Math.round((s.neo ? pool / (1 + s.neo_pct / 100) : pool) * g.swim.km * 10); }
    if (g.bike) s.watt = Math.round(a.ftp_ref_w * mitteB(bandOf(g.bike, a)));
    if (g.run) { s.run_pace = Math.round(refPace(g.run, a) / mitteB(g.run.band)); s.fade_ab = Math.round(g.run.km * 0.6); }
    if (g.run1) s.run1_pace = Math.round(refPace(g.run1, a) / mitteB(g.run1.band));
    if (g.t1) s.t1_s = g.t1.s;
    if (g.t2) s.t2_s = g.t2.s;
    if (kind === 'plan' && istPlan(item)) Object.assign(s, { vorlage: 'plan', swim_s: a.ziel_schwimmen_min * 60, t1_s: a.ziel_t1_min * 60, t2_s: a.ziel_t2_min * 60, watt: null, run_pace: Math.round((a.ziel_lauf_min * 60) / 42.195), fade_ab: 25, ziel_s: a.ziel_gesamt_min * 60 });
    return s;
  }
  const ftpOf = (q, a) => (q === 'genannt' ? a.ftp_genannt_w : q === 'daten' ? ((rowsOf('ftp') || []).find((f) => f.id === 'p20') || {}).watt || null : a.ftp_ref_w);
  const rrPhys = (a, s) => ({ cda: s.cda, crr: a.crr, m: a.gewicht_ref_kg + a.rad_kg, rho: a.luftdichte, eta: a.antrieb_eta });
  function vAt(p, g, ph) { // Tempo bei Leistung p und Steigung g: P·η = ½ρ·CdA·v³ + (Crr·m·g·cosθ + m·g·sinθ)·v
    const th = Math.atan(g), F = ph.crr * ph.m * 9.81 * Math.cos(th) + ph.m * 9.81 * Math.sin(th), k = 0.5 * ph.rho * ph.cda, P = ph.eta * p;
    let lo = 0.3, hi = 32;
    for (let i = 0; i < 46; i++) { const v = (lo + hi) / 2; if (k * v * v * v + F * v > P) hi = v; else lo = v; }
    return (lo + hi) / 2;
  }
  function rrBike(P, s, ph, D) {
    const amp = s.hm > 0 ? (Math.PI * s.hm) / (D * 1000) : 0, segs = []; // Wellen mit 10 km Länge, Summe der Anstiege = Höhenmeter
    const mult = s.pacing === 'ruhig' ? (x) => (x < 0.2 * D ? 0.95 : 1.0125) : s.pacing === 'negativ' ? (x) => (x < D / 2 ? 0.98 : 1.02) : () => 1;
    let t = 0, work = 0, p4 = 0, z = 0;
    for (let i = 0; i < Math.ceil(D); i++) {
      const len = Math.min(1, D - i), x = i + len / 2, g = amp * Math.sin((2 * Math.PI * x) / 10), p = P * mult(x), v = vAt(p, g, ph), dt = (len * 1000) / v;
      segs.push({ km: i + len, x, t0: t, t1: t + dt, p, v, g, z });
      t += dt; work += p * dt; p4 += p ** 4 * dt; z += g * len * 1000;
    }
    return { t, segs, avg: work / t, np: Math.pow(p4 / t, 0.25), kj: work / 1000 };
  }
  // Anteil der Kohlenhydrate an der Energie je nach Intensität (grob nach Romijn et al. 1993 und van Loon et al. 2001):
  // etwa 50 % bei IF 0,6, 70 % bei 0,75, 85 % bei 0,9. kJ Arbeit ≈ kcal Umsatz bei etwa 24 % Wirkungsgrad, dazu 5 % Aufschlag.
  const khAnteil = (IF) => Math.max(0.4, Math.min(0.95, 0.5 + (IF - 0.6) * 1.17));
  function rrWattFor(T, s, ph, D) { let lo = 40, hi = 800; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (rrBike(m, s, ph, D).t > T) lo = m; else hi = m; } return Math.ceil(hi); }
  function rrRun(s, D, key) { // key: Feld des Tempos (run_pace oder run1_pace); Einbruch nur im letzten Lauf
    const pace = s[key || 'run_pace'], fade = key === 'run1_pace' ? 0 : s.fade_s, ab = Math.min(s.fade_ab, D), segs = []; let t = 0;
    for (let i = 0; i < Math.ceil(D); i++) {
      const len = Math.min(1, D - i), x = i + len / 2, extra = fade && x > ab ? (fade * (x - ab)) / Math.max(0.5, D - ab) : 0, p = pace + extra;
      t += p * len; segs.push({ km: +(i + len).toFixed(3), x, p, t });
    }
    return { t, segs, avg: t / D, verlust: t - pace * D };
  }
  const zoneBand = (x, b, name) => (x > b[1] + 0.02 ? { label: 'schneller als ' + name, c: 'red' } : x > b[1] + 0.0005 ? { label: 'am oberen Rand', c: 'orange' } : x >= b[0] - 0.0005 ? { label: 'im Rennbereich', c: 'green' } : { label: 'ruhiger als ' + name, c: 'gray' });
  const zoneBike = (IF, b) => (IF > b[1] + 0.0005 ? { label: 'über dem Korridor', c: 'red' } : IF < b[0] - 0.0005 ? { label: 'unter dem Korridor', c: 'gray' } : { label: 'im Korridor', c: 'green' });
  function rrCur() {
    const k = rrKey();
    if (!RR.st.w[k]) RR.st.w[k] = rrDefaults(rowsOf('athlet')[0], rrItem(), 'daten');
    return RR.st.w[k];
  }
  /* Version 70.1: Die Zielzeit ist deine. Vorher setzte sich der Rechner ohne Eingabe selbst eine – die eigene Prognose, auf fünf Minuten
     aufgerundet – und meldete grün „Ziel erreicht“, auch wenn in der Saison eine schnellere Zeit stand. Jetzt gilt: hier eingetragen, sonst das
     Rennen in deiner Saison, sonst „Zielzeiten“, sonst (Langdistanz) das Athletenprofil. Gibt es kein Ziel, steht das da. Werte von früher
     ohne Kennzeichen zählen nur, wenn es kein anderes Ziel gibt und sie nicht genau die aufgerundete Prognose sind. */
  function rrZiel(s, item, a, total) { // → { s, von } oder null · von: woher das Ziel stammt, null = hier eingetragen
    const PZ = istPlan(item) && +a.ziel_gesamt_min > 0 && a.bestaetigt !== false && !(a.standard || []).includes('ziel_gesamt_min') ? { s: a.ziel_gesamt_min * 60, von: 'Athletenprofil' } : null;
    if (s.vorlage === 'plan' && PZ) return PZ;
    if (s.ziel_du && +s.ziel_s > 0) return { s: +s.ziel_s, von: null };
    const sz = (rowsOf('saison') || [])[0], wk = sz ? [{ sport: sz.ziel_sport, distanz: sz.ziel_distanz, ziel_s: sz.ziel_s, name: sz.ziel_name }].concat(sz.liste || []).find((w) => w.sport === item.sport && w.distanz === item.id && +w.ziel_s > 0 && !(w.in_tagen < 0)) : null;
    if (wk) return { s: +wk.ziel_s, von: wk.name || 'Saison' }; // Hauptrennen zuerst, sonst das nächste Rennen über diese Distanz
    const z = ((A().state.rechner || {}).ziele || {})[item.sport + '_' + item.id]; if (z && +z.s > 0) return { s: +z.s, von: 'Zielzeiten' };
    return PZ || (+s.ziel_s > 0 && +s.ziel_s !== Math.ceil(total / 300) * 300 ? { s: +s.ziel_s, von: null } : null);
  }
  function rrSchedule() { if (RR.raf) return; RR.raf = requestAnimationFrame(() => { RR.raf = 0; const At = rowsOf('athlet'); if (At) rrUpdate(At[0]); }); }
  function rrSave() {
    clearTimeout(RR.saveT);
    const k = rrKey(), full = Object.assign({ sport: RR.st.sport, dist: RR.st.dist }, RR.st.w);
    A().setRechner(Object.assign({}, A().state.rechner, JSON.parse(JSON.stringify(full)))); // Version 48: zusammenführen – vorher ersetzte der Rennrechner den ganzen Stand, bis zum nächsten Abruf fehlten Plan und Gym auf dem Gerät
    const snap = { sport: RR.st.sport, dist: RR.st.dist }; snap[k] = RR.st.w[k];
    RR.saveT = setTimeout(() => A().api('POST', '/api/rechner', JSON.parse(JSON.stringify(snap))).catch(() => {}), 900);
  }
  function rrSet(key, v, commit) { const s = rrCur(); s[key] = v; s.vorlage = null; if (commit) rrSave(); rrSchedule(); }
  function rrStartwahl(a) { // ohne gespeicherte Wahl: A-Rennen aus der Saison, sonst passend zu den Sportarten
    const sz = (rowsOf('saison') || [])[0];
    if (sz && sz.ziel_sport && tfDistanz(sz.ziel_sport, sz.ziel_distanz)) return [sz.ziel_sport, sz.ziel_distanz];
    const S = Array.isArray(a.sportarten) && a.sportarten.length ? a.sportarten : ['schwimmen', 'rad', 'laufen'];
    if (S.includes('schwimmen') && S.includes('rad') && S.includes('laufen')) return ['tri', 'ld'];
    if (S.includes('laufen')) return ['lauf', 'hm'];
    if (S.includes('rad')) return ['rad', 'ezf40'];
    return ['schwimmen', 's1500'];
  }
  function rrInit(a) {
    const saved = A().state.rechner || {}, w = {};
    Object.keys(saved).forEach((k) => { if (/^(tri|lauf|rad|schwimmen|mehr)_/.test(k) && saved[k] && typeof saved[k] === 'object') w[k] = Object.assign({}, saved[k]); });
    if (saved.ld && !w.tri_ld) w.tri_ld = Object.assign(rrDefaults(a, tfDistanz('tri', 'ld'), 'plan'), saved.ld); // ältere Form
    if (saved.md && !w.tri_md) w.tri_md = Object.assign(rrDefaults(a, tfDistanz('tri', 'md'), 'daten'), saved.md);
    const dist = { tri: 'ld', lauf: '10k', rad: 'ezf40', schwimmen: 's1500', mehr: 'du_std' };
    Object.keys(dist).forEach((sp) => { const v = saved.dist && saved.dist[sp]; if (v && tfDistanz(sp, v)) dist[sp] = v; });
    let sport = saved.sport && TF_DISTANZEN[saved.sport] ? saved.sport : null;
    if (!sport) { const [sp, d] = saved.strecke ? ['tri', saved.strecke === 'md' ? 'md' : 'ld'] : rrStartwahl(a); sport = sp; dist[sp] = d; }
    RR.st = { sport, dist, w };
    // gespeicherte Werte um neue Felder ergänzen
    Object.keys(w).forEach((k) => { const [sp, ...rest] = k.split('_'), it = tfDistanz(sp, rest.join('_')); if (it) w[k] = Object.assign(rrDefaults(a, it, istPlan(it) ? 'plan' : 'daten'), w[k]); else delete w[k]; });
  }
  function rrSlider(box, o) { // o: key, label, min, max, step, fmt(v, s), get?, set?, help?
    const get = o.get || ((s) => s[o.key]), put = o.set || ((s, v) => { s[o.key] = v; });
    const id = 'rr-' + o.key, b = el('b'), inp = el('input', { class: 'tf-range', id, type: 'range', min: o.min, max: o.max, step: o.step });
    const wrap = el('div', null, el('label', { for: id }, o.label, b), inp);
    if (o.help) wrap.append(el('div', { class: 'tf-ctrl-help', text: o.help }));
    const on = (commit) => { const s = rrCur(); put(s, +inp.value); if (!o.frei) s.vorlage = null; if (commit) rrSave(); rrSchedule(); };
    inp.addEventListener('input', () => on(false)); inp.addEventListener('change', () => on(true));
    box.appendChild(wrap);
    RR.ctrls['s_' + o.key] = (s) => { const v = get(s); if (document.activeElement !== inp) inp.value = v; b.textContent = o.fmt(v, s); };
    return wrap;
  }
  function rrTimeInput(box, o) { // o: id, label, get(s) → Text, set(s, sek), ph, sek (ungefähre Dauer), hint
    const inp = el('input', { class: 'tf-input', id: 'rr-' + o.id, inputmode: 'numeric', 'data-zeit': '1', autocomplete: 'off', placeholder: o.ph, 'aria-label': o.label });
    box.appendChild(el('div', null, el('label', { class: 'tf-ctrl-l', for: 'rr-' + o.id }, el('span', { text: o.label })), el('div', { class: 'tf-time' }, inp, o.hint ? el('span', { class: 'tf-ctrl-help', text: o.hint }) : null)));
    inp.addEventListener('change', () => {
      const v = zielZeit(inp.value, o.sek);
      if (!v) { A().toast(o.label + ' bitte wie ' + zeitBsp(o.sek) + ' eingeben'); inp.value = o.get(rrCur()); return; }
      const s = rrCur(); o.set(s, v); s.vorlage = null; rrSave(); rrSchedule();
    });
    RR.ctrls['t_' + o.id] = (s) => { if (document.activeElement !== inp) inp.value = o.get(s); };
  }
  function rrSeg(box, key, label, items) {
    const seg = el('div', { class: 'tf-seg', role: 'group', 'aria-label': label });
    box.appendChild(el('div', null, el('div', { class: 'tf-ctrl-l' }, el('span', { text: label })), seg));
    RR.ctrls['g_' + key] = (s) => segButtons(seg, typeof items === 'function' ? items(s) : items, s[key], (v) => rrSet(key, v, true));
  }
  function rrRef(item) { // letztes passendes Rennen aus Garmin (Multisport mit Schwimmen, Rad und Lauf)
    if (item.sport !== 'tri') return null;
    const g = rrLegs(item), nah = (x, y) => x >= y * 0.85 && x <= y * 1.15;
    return (rowsOf('rennen') || []).find((r) => nah(r.rad_km, g.bike.km) && nah(r.lauf_km, g.run.km) && r.schwimmen_s > 0 && r.rad_s > 0 && r.lauf_s > 0 && (r.rad_avg_w || r.rad_np_w)) || null;
  }
  function rrCdaFor(T, s, a, D) { // effektiver CdA, mit dem das Modell den echten Rad-Split trifft
    const ph = rrPhys(a, s); let lo = 0.12, hi = 0.6;
    for (let i = 0; i < 30; i++) { ph.cda = (lo + hi) / 2; if (rrBike(s.watt, s, ph, D).t > T) hi = ph.cda; else lo = ph.cda; }
    return Math.round(((lo + hi) / 2) * 1000) / 1000;
  }
  function rrPreset(kind, a) {
    const item = rrItem(), g = rrLegs(item), s = rrCur(), fu = Object.fromEntries(Object.entries(s).filter(([f]) => f.indexOf('fu_') === 0)), keep = { ftp_q: s.ftp_q, neo: s.neo, neo_pct: s.neo_pct, cda: s.cda, hm: s.hm };
    delete s.prog; // Version 56: jede andere Vorlage rechnet wieder mit den Schwellen von heute
    if (kind === 'prognose') { // Version 56: die Schwellen am Renntag laut Plan – Zeiten, Watt, Tempo und Zonen beziehen sich auf sie
      const PR = rrPlanWerte(item); if (!PR) return;
      const a2 = Object.assign({}, a, PR.werte), d = rrDefaults(a2, item, 'daten');
      Object.assign(s, d, keep, { ziel_s: s.ziel_s, ftp_q: 'referenz', prog: PR });
      if (g.swim) { const pool = a2.css_s_100m / mitteB(g.swim.band); s.swim_s = Math.round((s.neo ? pool / (1 + s.neo_pct / 100) : pool) * g.swim.km * 10); }
    } else if (kind === 'plan') { Object.assign(s, rrDefaults(a, item, 'plan'), { ftp_q: s.ftp_q, neo: s.neo, neo_pct: s.neo_pct }); s.watt = rrWattFor(a.ziel_rad_min * 60, s, rrPhys(a, s), g.bike.km); }
    else if (kind === 'rennen') {
      const r = rrRef(item); if (!r) return;
      Object.assign(s, { swim_s: Math.round(r.schwimmen_s), t1_s: Math.round(r.t1_s), t2_s: Math.round(r.t2_s), run_pace: r.lauf_s / g.run.km, fade_s: 0, pacing: 'gleich', watt: Math.round(r.rad_avg_w || r.rad_np_w), hm: r.rad_hm ? Math.min(3000, Math.round(r.rad_hm / 50) * 50) : 0 });
      s.cda = rrCdaFor(r.rad_s, s, a, g.bike.km);
    } else if (kind === 'daten') {
      const d = rrDefaults(a, item, 'daten'), fd = ftpOf('daten', a);
      Object.assign(s, d, keep, { ziel_s: s.ziel_s });
      if (g.swim) { const pool = a.css_s_100m / mitteB(g.swim.band); s.swim_s = Math.round((s.neo ? pool / (1 + s.neo_pct / 100) : pool) * g.swim.km * 10); }
      if (g.bike) { s.ftp_q = fd ? 'daten' : 'referenz'; s.watt = Math.round((fd || a.ftp_ref_w) * mitteB(bandOf(g.bike, a))); }
    }
    Object.assign(s, fu); s.vorlage = kind; rrSave(); rrSchedule();
  }
  function rrBuild(a) {
    RR.ctrls = {};
    const item = rrItem(), g = rrLegs(item), sp = RR.st.sport;
    // Sportart und Distanz
    const sw0 = $('#rr-sport'); sw0.replaceChildren();
    RR_SPORT.forEach(([v, l, ic, c]) => {
      const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#' + ic);
      const ico = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ico.setAttribute('class', 'tf-ico'); ico.appendChild(u);
      const b = el('button', { type: 'button', 'aria-pressed': String(v === sp) }, ico, el('span', { text: l }));
      b.style.setProperty('--c', 'var(--tf-' + c + ')');
      b.addEventListener('click', () => { if (v === RR.st.sport) return; RR.st.sport = v; rrSave(); RR.built = null; renderRennen(); });
      sw0.appendChild(b);
    });
    const ds = $('#rr-strecke'); ds.replaceChildren();
    Object.entries(TF_DISTANZEN[sp].items).forEach(([id, it]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(id === RR.st.dist[sp]), title: it.lang }, it.name);
      b.addEventListener('click', () => { if (id === RR.st.dist[sp]) return; RR.st.dist[sp] = id; rrSave(); RR.built = null; renderRennen(); });
      ds.appendChild(b);
    });
    requestAnimationFrame(() => { // gewählte Distanz ganz sichtbar machen (die Leiste scrollt am Handy seitlich)
      const on = ds.querySelector('[aria-pressed="true"]'); if (!on || ds.scrollWidth <= ds.clientWidth) return;
      const a0 = ds.getBoundingClientRect(), b0 = on.getBoundingClientRect();
      if (b0.right > a0.right) ds.scrollLeft += b0.right - a0.right + 6; else if (b0.left < a0.left) ds.scrollLeft -= a0.left - b0.left + 6;
    });
    const pre = $('#rr-presets'); pre.replaceChildren();
    const ref = rrRef(item);
    (istPlan(item) ? [['plan', 'Mein Zielplan']] : []).concat([['daten', 'Aus meinen Daten']]).concat(rrPlanWerte(item) ? [['prognose', 'Am Renntag laut Plan']] : []).concat(ref ? [['rennen', 'Wie ' + ref.ort + ' ' + ref.jahr]] : []).forEach(([v, l]) => { const b = el('button', { type: 'button', 'data-v': v }, l); b.addEventListener('click', () => rrPreset(v, a)); pre.appendChild(b); });
    RR.ctrls.presets = (s) => $$('button', pre).forEach((b) => b.setAttribute('aria-pressed', String(s.vorlage === b.dataset.v)));
    // Karten nur für vorhandene Abschnitte
    $('#karte-rr-schwimmen').hidden = !g.swim; $('#karte-rr-rad').hidden = !g.bike; $('#karte-rr-lauf').hidden = !g.run;
    // Schwimmen
    const swc = $('#rr-swim-ctrl'); swc.replaceChildren();
    if (g.swim) {
      const D = g.swim.km;
      rrTimeInput(swc, { id: 'swim', label: 'Schwimmzeit', ph: D >= 3 ? '1:15:00' : D >= 1 ? '25:00' : '6:00', sek: (D / 3.3) * 3600, hint: nf(D * 1000) + ' m', get: (s) => kurz(s.swim_s), set: (s, v) => { s.swim_s = v; } });
      rrSlider(swc, { key: 'swim_pace', label: 'Tempo', min: 60, max: 160, step: 1, get: (s) => Math.round(s.swim_s / (D * 10)), set: (s, v) => { s.swim_s = Math.round(v * D * 10); }, fmt: (v) => mmss(v) + ' /100 m' });
      if (g.swim.neo !== false) {
        const neoSw = el('label', { class: 'tf-switch' }), neoCb = el('input', { type: 'checkbox' });
        neoSw.append(neoCb, el('span', { class: 'tf-switch-ui', 'aria-hidden': 'true' }), el('span', null, 'Neoprenanzug', el('small', { text: 'rechnet dein Tempo auf Beckentempo um' })));
        neoCb.addEventListener('change', () => rrSet('neo', neoCb.checked, true));
        swc.appendChild(neoSw);
        const neoRow = rrSlider(swc, { key: 'neo_pct', label: 'Vorteil durch Neo', min: 0, max: 8, step: 0.5, fmt: (v) => nf(v, 1) + ' % schneller', help: 'Hängt von Anzug und Technik ab – Studien zeigen einige Prozent.' });
        RR.ctrls.neo = (s) => { neoCb.checked = !!s.neo; neoRow.hidden = !s.neo; };
      }
      $('#rr-swim-sub').textContent = 'Tempo und Intensität zu deiner CSS · Rennbereich ' + Math.round(100 * g.swim.band[0]) + '–' + Math.round(100 * g.swim.band[1]) + ' %';
    }
    // Rad
    const bk = $('#rr-bike-ctrl'); bk.replaceChildren();
    if (g.bike) {
      const D = g.bike.km;
      rrSeg(bk, 'ftp_q', 'FTP-Basis', (s) => [s && s.prog && s.prog.werte && s.prog.werte.ftp_ref_w ? ['referenz', 'Renntag', Math.round(s.prog.werte.ftp_ref_w) + ' W'] : ['referenz', 'Referenz', a.ftp_ref_w + ' W']].concat(ftpOf('daten', a) ? [['daten', 'Daten', ftpOf('daten', a) + ' W']] : []).concat([['genannt', 'Genannt', a.ftp_genannt_w + ' W']]));
      rrSlider(bk, { key: 'watt', label: 'Leistung', min: 100, max: 460, step: 1, fmt: (v, s) => v + ' W · ' + Math.round((100 * v) / (ftpOf(s.ftp_q, a) || a.ftp_ref_w)) + ' % FTP' });
      if (istPlan(item)) {
        const btn = el('button', { type: 'button', class: 'tf-btn tf-btn-plain', style: 'justify-self:start;padding-left:0' }, 'Watt für ' + hmin(a.ziel_rad_min * 60) + ' h berechnen');
        btn.addEventListener('click', () => { const s = rrCur(); s.watt = rrWattFor(a.ziel_rad_min * 60, s, rrPhys(a, s), D); s.vorlage = null; rrSave(); rrSchedule(); });
        bk.appendChild(btn);
      }
      rrSlider(bk, { key: 'cda', label: 'Luftwiderstand CdA', min: 0.18, max: 0.42, step: 0.005, fmt: (v) => nf(v, 3) + ' m²', help: 'Aero-Position, Helm, Anzug – meist der größte Hebel für mehr Tempo. Setups vergleichen: Rennen → Werkzeuge.' });
      rrSlider(bk, { key: 'hm', label: 'Höhenmeter', min: 0, max: D < 60 ? 1000 : D < 120 ? 1500 : 3000, step: 25, fmt: (v) => (v ? nf(v) + ' m' : 'flach') });
      rrSeg(bk, 'pacing', 'Pacing', [['gleich', 'Gleichmäßig'], ['ruhig', 'Ruhiger Start'], ['negativ', 'Negativ-Split']]);
      const b = bandOf(g.bike, a);
      $('#rr-bike-sub').textContent = 'Leistung, Aerodynamik und Strecke → Zeit (Martin et al. 1998) · Korridor IF ' + nf(b[0], 2) + '–' + nf(b[1], 2);
    }
    // Lauf (bei Duathlon zwei Läufe)
    const rn = $('#rr-run-ctrl'); rn.replaceChildren();
    if (g.run1) {
      rrTimeInput(rn, { id: 'run1', label: 'Lauf 1', ph: '40:00', sek: g.run1.km * 300, hint: nf(g.run1.km, 1) + ' km', get: (s) => kurz(s.run1_pace * g.run1.km), set: (s, v) => { s.run1_pace = Math.max(150, v / g.run1.km); } });
      rrSlider(rn, { key: 'run1_pace', label: 'Tempo Lauf 1', min: 150, max: 450, step: 1, fmt: (v) => mmss(v) + ' /km' });
    }
    if (g.run) {
      const D = g.run.km;
      rrTimeInput(rn, { id: 'run', label: g.run1 ? 'Lauf 2' : 'Laufzeit', ph: D >= 30 ? '3:50:00' : D >= 15 ? '1:45:00' : '45:00', sek: D * 300, hint: nf(D, D % 1 ? 1 : 0) + ' km', get: (s) => kurz(rrRun(s, D).t), set: (s, v) => { s.run_pace = Math.max(150, (v - rrRun(Object.assign({}, s, { run_pace: 0 }), D).t) / D); /* ungerundet: aus 3:15:00 wurden sonst 3:14:48 */ } });
      rrSlider(rn, { key: 'run_pace', label: g.run1 ? 'Tempo Lauf 2' : 'Tempo', min: 150, max: 450, step: 1, fmt: (v) => mmss(v) + ' /km' });
      if (D >= 10) {
        rrSlider(rn, { key: 'fade_ab', label: 'Einbruch ab', min: 0, max: Math.floor(D), step: 1, fmt: (v) => (v ? 'km ' + v : 'Start') });
        rrSlider(rn, { key: 'fade_s', label: 'Langsamer bis ins Ziel', min: 0, max: 90, step: 5, fmt: (v) => (v ? '+' + v + ' s/km' : 'kein Einbruch') });
      }
      $('#rr-run-sub').textContent = 'Pace, ' + (D >= 10 ? 'Abbau ' : '') + 'und Intensität zu ' + refName(g.run) + ' · Rennbereich ' + Math.round(100 * g.run.band[0]) + '–' + Math.round(100 * g.run.band[1]) + ' %';
    }
    // Verpflegung
    const fu = $('#rr-fu-ctrl'); fu.replaceChildren();
    if (g.bike) rrSlider(fu, { key: 'fu_kh_rad', frei: true, label: 'Kohlenhydrate Rad', min: 30, max: 130, step: 5, fmt: (v) => v + ' g/h', help: 'Dein Ziel: ' + a.kh_g_h_min + '–' + a.kh_g_h_max + ' g/h' });
    if (g.run) rrSlider(fu, { key: 'fu_kh_lauf', frei: true, label: 'Kohlenhydrate Lauf', min: 0, max: 100, step: 5, fmt: (v) => v + ' g/h', help: 'Beim Laufen verträgt der Magen meist weniger: bis 2,5 h 30–60 g/h, länger 60–90 g/h' });
    const swHelp = rrSlider(fu, { key: 'fu_schweiss', frei: true, label: 'Schweißrate', min: 300, max: 2000, step: 50, get: (s) => fuSchweiss(s).ml, fmt: (v) => nf(v) + ' ml/h', help: ' ' });
    RR.ctrls.fu_hilfe = (s) => { const gm = fuGarmin(), x = fuSchweiss(s), t = fuTest(); swHelp.querySelector('.tf-ctrl-help').textContent = (x.quelle === 'test' ? 'Aus deinen Schweißraten-Tests (' + t.n + '). ' : x.quelle === 'garmin' ? 'Garmin-Schätzung aus ' + gm.n + ' langen Einheiten (Median). ' : x.quelle === 'eigen' ? 'Eigener Wert' + (gm ? ' · Garmin schätzt ' + nf(gm.ml) + ' ml/h' : '') + '. ' : 'Standardwert – noch kein Test und keine Garmin-Schätzung. ') + (x.quelle === 'test' ? '' : 'Genauer: Test unter Training → Schweißrate.'); };
    rrSlider(fu, { key: 'fu_gel_g', frei: true, label: 'Gel', min: 15, max: 45, step: 1, fmt: (v) => v + ' g Kohlenhydrate' });
    if (g.bike) rrSlider(fu, { key: 'fu_flasche_g', frei: true, label: 'Flasche (750 ml)', min: 0, max: 120, step: 5, fmt: (v) => (v ? v + ' g Kohlenhydrate' : 'nur Wasser'), help: 'Getränkepulver in der Radflasche' });
    // Summe: Abschnitte in Rennfolge, Wechsel als Eingabe
    const legs = $('#rr-legs'); legs.replaceChildren();
    const FARBE = { swim: 'blue', t1: 'gray', t2: 'gray', bike: 'orange', run: 'mint' };
    const NAME = { swim: 'Schwimmen|Schw.', t1: 'Wechsel 1|T1', t2: 'Wechsel 2|T2', bike: 'Rad', run: 'Laufen|Lauf' }; // Version 48: auf dem Handy stehen die Abschnitte als Liste mit vollem Namen
    const wechsel = [];
    item.legs.forEach((l, i) => {
      const ic = el('i'); ic.style.background = 'var(--tf-' + FARBE[l.typ] + ')';
      const nm = l.typ === 'run' && g.run1 ? (l === g.run1 ? 'Lauf 1|L1' : 'Lauf 2|L2') : NAME[l.typ], [lang, kz] = nm.split('|');
      let node;
      if (l.typ === 't1' || l.typ === 't2') {
        node = el('input', { inputmode: 'numeric', 'data-zeit': '1', autocomplete: 'off', 'aria-label': (l.typ === 't1' ? 'Wechsel 1' : 'Wechsel 2') + ' (m:ss)' }); const key = l.typ + '_s';
        node.addEventListener('change', () => { const v = parseTime(node.value, 'ms'); if (v == null) { A().toast('Wechselzeit bitte als m:ss eingeben'); node.value = mmss(rrCur()[key]); return; } rrSet(key, v, true); });
        wechsel.push([node, key]);
      } else node = el('span', { class: 'num', id: 'rr-leg-' + i });
      legs.appendChild(el('div', { class: 'tf-rr-leg' + (node.tagName === 'INPUT' ? ' tf-rr-leg-w' : '') }, el('small', null, ic, el('span', { class: 'tf-lang', text: lang }), el('span', { class: 'tf-kurz', text: kz || lang })), node));
    });
    legs.style.setProperty('--rr-n', item.legs.length); // Version 48: die Spaltenzahl steht als Variable da – das Stylesheet entscheidet (auf dem Handy eine Liste)
    const zi = $('#rr-ziel');
    zi.onchange = () => {
      const s = rrCur(); if (!zi.value.trim()) { delete s.ziel_s; delete s.ziel_du; rrSave(); rrSchedule(); return; } // leer: wieder das Ziel aus Saison oder Profil
      const grob = rrDauerGrob(rrItem()) * 3600, v = zielZeit(zi.value, grob);
      if (!v) { A().toast('Zielzeit bitte wie ' + zeitBsp(grob) + ' eingeben'); zi.blur(); rrSchedule(); return; }
      s.ziel_du = 1; rrSet('ziel_s', v, true);
    };
    RR.ctrls.fix = (s) => { wechsel.forEach(([inp, key]) => { if (document.activeElement !== inp) inp.value = mmss(s[key]); }); };
    RR.built = rrKey();
  }
  function rrPlanWerte(item) { // Version 56: Schwellen am Renntag laut Plan – fürs nächste Rennen dieser Distanz in deiner Saison, sonst für den Renntag oder das Ende des Plans
    if (!window.tfPlan || !tfPlan.hat || !tfPlan.hat() || !tfPlan.schwellenAm || !item) return null;
    const h = localDate(), L = (A().raw ? A().raw('wettkaempfe') : null) || [];
    const w = L.filter((x) => x && x.sport === item.sport && x.distanz === item.id && x.datum >= h).sort((x, y) => (x.datum < y.datum ? -1 : 1))[0];
    const datum = w ? w.datum : tfPlan.prognoseDatum ? tfPlan.prognoseDatum(item.sport, item.id) : null; if (!datum) return null;
    const SW = tfPlan.schwellenAm(datum); if (!SW || !SW.real || !Object.keys(SW.real).length || !(SW.wochen > 0)) return null;
    const werte = {}; Object.entries(SW.real).forEach(([k, v]) => { werte[k] = k === 'ftp_ref_w' ? Math.round(v) : Math.round(v * 10) / 10; });
    const kraft = Object.values(SW.werte || {}).some((x) => x && x.kraft && x.kraft[0] >= 0.0005);
    return { datum, name: w ? w.name : null, werte, bis: SW.bis, wochen: SW.wochen, kraft, profi: !!SW.profi };
  }
  function rrUpdate(a0) {
    const item = rrItem(), g = rrLegs(item), s = rrCur(), a = s.prog && s.prog.werte ? Object.assign({}, a0, s.prog.werte) : a0, ph = rrPhys(a, s); // Version 56: Vorlage „Am Renntag laut Plan“
    if (s.ftp_q === 'daten' && !ftpOf('daten', a)) s.ftp_q = 'referenz';
    const ftp = ftpOf(s.ftp_q, a);
    if (g.bike && s.watt == null) s.watt = istPlan(item) ? rrWattFor(a.ziel_rad_min * 60, s, ph, g.bike.km) : Math.round(a.ftp_ref_w * mitteB(bandOf(g.bike, a)));
    Object.values(RR.ctrls).forEach((f) => f(s));
    const T = {}; // Zeit je Abschnitt
    // Schwimmen
    if (g.swim) {
      const D = g.swim.km, swPace = s.swim_s / (D * 10), neo = g.swim.neo !== false && s.neo, fNeo = neo ? 1 + s.neo_pct / 100 : 1, pool = swPace * fNeo, swPct = a.css_s_100m / pool, zs = zoneBand(swPct, g.swim.band, 'der Rennbereich');
      T.swim = s.swim_s;
      $('#rr-swim-zeit').textContent = kurz(s.swim_s); $('#rr-swim-pace').textContent = mmss(swPace) + ' /100 m';
      kv($('#rr-swim-kv'), [['Tempo', mmss(swPace), '/100 m'], ['Intensität', String(Math.round(swPct * 100)), '% CSS', zs], neo ? ['Ohne Neo etwa', mmss(pool), '/100 m'] : ['1 s pro 100 m', '± ' + Math.round(D * 10), 's']]);
      rrSwimChart(a, s, g.swim, item);
    }
    // Rad
    let bkr = null;
    if (g.bike) {
      const D = g.bike.km; bkr = rrBike(s.watt, s, ph, D);
      const IF = bkr.np / ftp, hrs = bkr.t / 3600, tss = hrs * IF * IF * 100, zb = zoneBike(IF, bandOf(g.bike, a));
      T.bike = bkr.t;
      $('#rr-bike-zeit').textContent = hms(bkr.t); $('#rr-bike-kmh').textContent = nf((D / bkr.t) * 3600, 1) + ' km/h';
      kv($('#rr-bike-kv'), [['Ø Leistung', String(Math.round(bkr.avg)), 'W'], ['Intensität', String(Math.round(IF * 100)), '% FTP', zb], ['TSS', String(Math.round(tss)), ''], ['W/kg', nf(bkr.avg / a.gewicht_ref_kg, 2), 'bei ' + a.gewicht_ref_kg + ' kg'], ['Arbeit', nf(bkr.kj), 'kJ'], hrs >= 1 ? ['KH-Verbrauch', '≈ ' + Math.round((khAnteil(IF) * bkr.kj * 1.05) / 4 / hrs / 5) * 5, 'g/h', { c: 'gray', label: Math.round(khAnteil(IF) * 100) + ' % aus Kohlenhydraten' }] : ['Normalized Power', String(Math.round(bkr.np)), 'W']]);
      rrBikeChart(a, s, g.bike, item, ph, ftp, bkr);
      rrBikeProfile(a, s, g.bike, ftp, bkr);
    }
    // Lauf
    let rnr = null, rn1 = null;
    if (g.run1) { rn1 = rrRun(s, g.run1.km, 'run1_pace'); T.run1 = rn1.t; }
    if (g.run) {
      const D = g.run.km; rnr = rrRun(s, D);
      const rp = refPace(g.run, a), pct = rp / rnr.avg, zr = zoneBand(pct, g.run.band, 'der Rennbereich');
      T.run = rnr.t;
      $('#rr-run-zeit').textContent = hms(rnr.t + (rn1 ? rn1.t : 0)); $('#rr-run-pace').textContent = rn1 ? 'L1 ' + mmss(rn1.avg) + ' · L2 ' + mmss(rnr.avg) + ' /km' : mmss(rnr.avg) + ' /km';
      const items = [['Ø Tempo', mmss(rnr.avg), '/km'], ['Intensität', String(Math.round(pct * 100)), '% ' + refName(g.run) + '-Tempo', zr]];
      if (rn1) { const p1 = refPace(g.run1, a) / rn1.avg; items.unshift(['Lauf 1', hms(rn1.t), mmss(rn1.avg) + ' /km', zoneBand(p1, g.run1.band, 'der Rennbereich')]); }
      if (D >= 10) items.push(['Einbruch kostet', rnr.verlust >= 1 ? '+' + mmss(rnr.verlust) : '0:00', 'min']);
      else items.push(['Laufzeit', hms(rnr.t), '']);
      kv($('#rr-run-kv'), items);
      rrRunChart(a, s, g.run, item, rnr);
    }
    // Summe in Rennfolge
    let total = 0; const seq = [];
    item.legs.forEach((l, i) => {
      const t = l.typ === 'swim' ? T.swim : l.typ === 'bike' ? T.bike : l.typ === 'run' ? (l === g.run1 ? T.run1 : T.run) : s[l.typ + '_s'] || 0;
      total += t || 0; seq.push([t || 0, { swim: 'blue', bike: 'orange', run: 'mint', t1: 'gray', t2: 'gray' }[l.typ]]);
      const node = $('#rr-leg-' + i); if (node) node.textContent = t >= 3600 ? hms(t) : kurz(t);
    });
    RR.total = total; const Zz = rrZiel(s, item, a, total), buf = Zz ? Zz.s - total : 0, ok = !!Zz && buf >= 0, zi = $('#rr-ziel'); // Version 70.1: nur ein echtes Ziel
    $('#rr-gesamt').textContent = total >= 3600 ? hms(total) : kurz(total);
    $('#rr-pill').hidden = !Zz; $('#rr-pill').querySelector('i').style.background = col(ok ? 'green' : 'red');
    const zh = Zz ? Zz.s / 3600 : 0;
    $('#rr-pill-t').textContent = !Zz ? '' : Number.isInteger(zh) && zh >= 2 ? (ok ? 'Sub-' + zh : 'über ' + zh + ' Stunden') : ok ? 'Ziel erreicht' : 'über dem Ziel';
    $('#rr-puffer').textContent = !Zz ? 'Noch keine Zielzeit. Trag deine ein, dann siehst du den Abstand.' : fest((ok ? 'Puffer ' : 'Es fehlen ') + kurz(Math.abs(buf)) + (Math.abs(buf) < 3600 ? ' min' : ' h') + ' zur Zielzeit' + (Zz.von ? ' (' + Zz.von + ')' : ''));
    if (zi && document.activeElement !== zi) zi.value = Zz ? hms(Zz.s) : '';
    { // Version 48: die Gesamtzeit bleibt beim Scrollen sichtbar – die Seite ist acht Bildschirme lang, und jeder Regler ändert genau diese Zahl
      const hz = $('#rr-haft-z'), hp = $('#rr-haft-p'), ht = $('#rr-haft-t');
      if (hz) { hz.textContent = $('#rr-gesamt').textContent; hp.hidden = ht.hidden = !Zz; hp.style.background = col(ok ? 'green' : 'red'); ht.textContent = $('#rr-pill-t').textContent; }
      rrHaftAn();
    }
    const pz = $('#rr-platz'); // Version 47: steht ein Rennen über diese Distanz in deiner Saison, zeigt der Rechner, wo die Zeit im Feld läge
    if (pz) { let z = null; try { z = window.tfRennen && tfRennen.platzZeile ? tfRennen.platzZeile(RR.st.sport, RR.st.dist[RR.st.sport], Math.round(total)) : null; } catch (e) { z = null; } pz.replaceChildren(); pz.hidden = !z; if (z) pz.appendChild(z); }
    const bar = $('#rr-bar'); bar.replaceChildren();
    seq.forEach(([t, c]) => { const d = el('div'); d.style.flex = t + ' 1 0'; d.style.background = 'var(--tf-' + c + ')'; bar.appendChild(d); });
    const ref = s.vorlage === 'rennen' ? rrRef(item) : null;
    const pw = s.prog && s.prog.werte, dmy = (d) => d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4);
    const ann = pw ? 'Am Renntag laut Plan' + (s.prog.name ? ' – ' + s.prog.name : '') + ', ' + dmy(s.prog.datum) + ': ' + [pw.css_s_100m && g.swim ? 'CSS ' + mmss(pw.css_s_100m) + ' /100 m' : '', pw.ftp_ref_w && g.bike ? 'FTP ' + Math.round(pw.ftp_ref_w) + ' W' : '', pw.vt2_pace_s_km && g.run ? 'Schwelle ' + mmss(pw.vt2_pace_s_km) + ' /km' : ''].filter(Boolean).join(', ') + ' – die untere Erwartung deines Plans, mit dem Umfang laut Plan' + (s.prog.profi ? ' im Profi-Modus' : '') + (s.prog.kraft ? ' und dem Kraft-Effekt' : '') + '. Intensität und Zonen beziehen sich auf diese Werte' + (s.vorlage === 'prognose' ? '. ' : '; von dir angepasst. ')
      : s.vorlage === 'daten'
      ? 'Aus deinen Daten: jeweils die Mitte des Rennbereichs für ' + (item.lang || item.name) + ' – ' + [g.swim ? 'Schwimmen ' + Math.round(50 * (g.swim.band[0] + g.swim.band[1])) + ' % CSS' : '', g.bike ? 'Rad ' + Math.round(50 * (bandOf(g.bike, a)[0] + bandOf(g.bike, a)[1])) + ' % der ' + (s.ftp_q === 'daten' ? 'Daten-FTP' : 'Referenz-FTP') : '', g.run ? 'Lauf ' + Math.round(50 * (g.run.band[0] + g.run.band[1])) + ' % des ' + refName(g.run) + '-Tempos' : ''].filter(Boolean).join(', ') + '. '
      : s.vorlage === 'plan' ? 'Zielplan aus deinem Profil; die Rad-Watt sind so gewählt, dass bei deinem CdA genau ' + hmin(a.ziel_rad_min * 60) + ' h herauskommen. '
      : ref ? 'Nachgerechnet: ' + ref.ort + ' am ' + ref.datum + ' – Schwimmen, Wechsel und Lauf wie gelaufen, Rad mit deinem Ø von ' + Math.round(ref.rad_avg_w || ref.rad_np_w) + ' W' + (ref.rad_np_w ? ' (NP ' + ref.rad_np_w + ' W)' : '') + (ref.rad_hm ? ' über ' + nf(ref.rad_hm) + ' Höhenmeter' : '') + '. Den Split trifft das Modell mit einem effektiven CdA von ' + nf(s.cda, 3) + ' m² – darin stecken auch Wind, Kurven und Stopps. ' : '';
    $('#rr-annahmen').textContent = ann + (g.bike ? 'Rad-Modell windstill, ' + (s.hm ? nf(s.hm) + ' Höhenmeter als gleichmäßige Wellen' : 'flach') + '; CdA, Rollwiderstand und Gewicht (' + nf(ph.m) + ' kg mit Rad) sind Schätzwerte.' : 'Tempo und Intensität beziehen sich auf deine Schwellen im Profil.');
    // Verpflegung ab etwa 75 min mit Rad oder Lauf
    const fuOk = total >= 75 * 60 && (g.bike || g.run);
    $('#karte-rr-fueling').hidden = !fuOk;
    if (fuOk) rrFuel(a, s, item, g, T);
  }
  function rrSwimChart(a, s, leg, item) {
    const el1 = $('#chart-rr-swim'), D = leg.km, neo = leg.neo !== false && s.neo, f = neo ? 1 + s.neo_pct / 100 : 1, cssRace = a.css_s_100m / f, cur = s.swim_s / (D * 10);
    const lo = Math.floor(Math.min(cur, cssRace) - 12), hi = Math.ceil(Math.max(cur, cssRace) + 16), pts = [];
    for (let q = lo; q <= hi; q += 1) pts.push({ p: q, t: (q * D * 10) / 60 });
    const goal = istPlan(item) ? a.ziel_schwimmen_min : null, ys = pts.map((q) => q.t).concat(goal ? [goal] : []);
    const P = plot(el1, { h: 190, y: [Math.floor(Math.min(...ys) - 1), Math.ceil(Math.max(...ys) + 1)], ny: 4, yfmt: minLab, xlin: true, x: [lo, hi], xtv: d3.range(Math.ceil(lo / 5) * 5, hi + 1, 5), xfmt: mmss, label: 'Schwimmzeit je Tempo' });
    const at = (pct) => a.css_s_100m / (pct * f);
    const zone = (p1, p2, c, o, t) => { const x1 = P.xs(Math.max(lo, Math.min(hi, p1))), x2 = P.xs(Math.max(lo, Math.min(hi, p2))); if (x2 - x1 < 1) return; svg('rect', { x: x1, y: P.top, width: x2 - x1, height: P.xb - P.top, fill: col(c), opacity: o }, P.g); if (t && x2 - x1 > 40) { const tx = svg('text', { x: (x1 + x2) / 2, y: P.top + 13, 'text-anchor': 'middle', class: 'tf-tick', 'font-weight': 500 }, P.g); tx.textContent = t; } };
    zone(at(leg.band[1]), at(leg.band[0]), 'green', 0.1, 'Rennbereich');
    if (goal) refLine(P, goal, col('green'));
    line(P, pts, (q) => q.p, (q) => q.t, col('blue'), 2.2);
    endDot(P, cur, (cur * D * 10) / 60, col('blue'));
    hoverTime(el1, P, pts, (q) => q.p, (q) => mmss(q.p) + ' /100 m', (q) => [{ label: 'Schwimmzeit', value: kurz(q.p * D * 10), color: col('blue') }, { label: 'Intensität', value: Math.round((100 * a.css_s_100m) / (q.p * f)) + ' % CSS' }], [{ y: (q) => q.t, color: col('blue') }]);
    $('#rr-swim-cap').textContent = 'Zeit je Tempo · grünes Feld: Rennbereich ' + Math.round(100 * leg.band[0]) + '–' + Math.round(100 * leg.band[1]) + ' % deiner CSS' + (neo ? ' (Neo eingerechnet)' : '') + (goal ? ' · gestrichelt: Ziel ' + minLab(goal) : '') + ' · 1 s pro 100 m = ' + Math.round(D * 10) + ' s.';
  }
  function rrBikeChart(a, s, leg, item, ph, ftp, bkr) {
    const el1 = $('#chart-rr-bike'), D = leg.km, [clo, chi] = bandOf(leg, a);
    const lo = Math.floor((Math.min(s.watt, clo * ftp) * 0.85) / 10) * 10, hi = Math.ceil((Math.max(s.watt, chi * ftp) * 1.1) / 10) * 10, pts = [];
    for (let q = lo; q <= hi; q += 5) { const r = rrBike(q, s, ph, D); pts.push({ p: q, t: r.t / 60, kmh: (D / r.t) * 3600 }); }
    const goal = istPlan(item) ? a.ziel_rad_min : null, dur = bkr.t, sek = dur > 5400 ? 7200 : dur > 2700 ? 3600 : 1200, best = ((rowsOf('leistung') || []).find((r) => r.sek === sek) || {}).watt;
    const ys = pts.map((q) => q.t).concat(goal ? [goal] : []), stp = D >= 60 ? 5 : 1;
    const P = plot(el1, { h: 190, y: [Math.floor(Math.min(...ys) / stp) * stp - stp, Math.ceil(Math.max(...ys) / stp) * stp + stp], ny: 4, yfmt: (t) => (D >= 60 ? hmin(t * 60) : Math.round(t) + ' min'), xlin: true, x: [lo, hi], xtv: d3.ticks(lo, hi, 6), xfmt: (v) => v + ' W', label: 'Rad-Split je Leistung' });
    const x1 = P.xs(Math.max(lo, clo * ftp)), x2 = P.xs(Math.min(hi, chi * ftp));
    svg('rect', { x: x1, y: P.top, width: Math.max(0, x2 - x1), height: P.xb - P.top, fill: col('green'), opacity: 0.1 }, P.g);
    if (goal) refLine(P, goal, col('green'));
    if (best && best >= lo && best <= hi) { const xb = Math.round(P.xs(best)) + 0.5; svg('line', { x1: xb, x2: xb, y1: P.top, y2: P.xb, stroke: col('fg2'), 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }, P.g); }
    line(P, pts, (q) => q.p, (q) => q.t, col('orange'), 2.2);
    endDot(P, s.watt, bkr.t / 60, col('orange'));
    hoverTime(el1, P, pts, (q) => q.p, (q) => q.p + ' W · ' + Math.round((100 * q.p) / ftp) + ' % FTP', (q) => [{ label: 'Rad-Split', value: hms(q.t * 60), color: col('orange') }, { label: 'Tempo', value: nf(q.kmh, 1) + ' km/h' }], [{ y: (q) => q.t, color: col('orange') }]);
    $('#rr-bike-cap').textContent = 'Split je Leistung · grünes Feld: Korridor ' + Math.round(100 * clo) + '–' + Math.round(100 * chi) + ' % FTP' + (goal ? ' · gestrichelt: Ziel ' + hmin(goal * 60) + ' h' : '') + (best ? ' · gepunktet: dein bestes ' + (sek === 7200 ? '2-h' : sek === 3600 ? '60-min' : '20-min') + '-Mittel (' + best + ' W)' : '') + '.';
  }
  function rrBikeProfile(a, s, leg, ftp, bkr) {
    const el1 = $('#chart-rr-bike-verlauf'), [clo, chi] = bandOf(leg, a), T = bkr.t / 3600;
    const ps = bkr.segs.map((g) => g.p), ylo = Math.floor((Math.min(...ps, clo * ftp) * 0.88) / 10) * 10, yhi = Math.ceil((Math.max(...ps, chi * ftp) * 1.06) / 10) * 10;
    const tstep = T > 3 ? 1 : T > 1.2 ? 0.5 : 0.25;
    const P = plot(el1, { h: 170, y: [ylo, yhi], ny: 3, yfmt: (v) => v + ' W', xlin: true, x: [0, T], xtv: d3.range(0, T + 0.01, tstep), xfmt: (v) => (T > 1.2 ? nf(v, v % 1 ? 1 : 0) + ' h' : Math.round(v * 60) + ' min'), label: 'Watt über die Zeit' });
    const yA = P.ys(Math.min(yhi, chi * ftp)), yB = P.ys(Math.max(ylo, clo * ftp));
    svg('rect', { x: P.ml, y: yA, width: P.w - P.mr - P.ml, height: Math.max(0, yB - yA), fill: col('green'), opacity: 0.1 }, P.g);
    if (s.hm > 0) {
      const zs = bkr.segs.map((g) => g.z), z0 = Math.min(...zs), z1 = Math.max(...zs), base = P.xb, topZ = P.xb - (P.xb - P.top) * 0.32;
      const area = d3.area().x((g) => P.xs((g.t0 + g.t1) / 7200)).y0(base).y1((g) => base - ((g.z - z0) / Math.max(1, z1 - z0)) * (base - topZ));
      svg('path', { d: area(bkr.segs), fill: col('gray'), opacity: 0.18 }, P.g);
    }
    const stp = []; bkr.segs.forEach((g) => { stp.push({ x: g.t0 / 3600, p: g.p }); stp.push({ x: g.t1 / 3600, p: g.p }); });
    line(P, stp, (q) => q.x, (q) => q.p, col('orange'), 2.2);
    hoverTime(el1, P, bkr.segs, (g) => (g.t0 + g.t1) / 7200, (g) => 'km ' + nf(Math.ceil(g.km)) + ' · nach ' + hmin(g.t1) + ' h', (g) => [{ label: 'Leistung', value: Math.round(g.p) + ' W', color: col('orange') }, { label: 'Tempo', value: nf(g.v * 3.6, 1) + ' km/h' }, { label: 'Steigung', value: nf(g.g * 100, 1) + ' %' }], [{ y: (g) => g.p, color: col('orange') }]);
    $('#rr-bike-cap2').textContent = 'Geplante Leistung über die Renndauer' + (s.pacing === 'ruhig' ? ' (erste 20 % der Strecke 5 % ruhiger)' : s.pacing === 'negativ' ? ' (erste Hälfte 2 % ruhiger, zweite 2 % stärker)' : '') + ' · grünes Band: Korridor' + (s.hm > 0 ? ' · graue Fläche: Höhenprofil' : '') + '. Normalized Power ' + Math.round(bkr.np) + ' W.';
  }
  function rrRunChart(a, s, leg, item, rnr) {
    const el1 = $('#chart-rr-run'), D = leg.km, vt1 = a.vt1_pace_s_km, vt2 = a.vt2_pace_s_km, goal = istPlan(item) ? (a.ziel_lauf_min * 60) / D : null;
    const rp = refPace(leg, a), bandLo = rp / leg.band[1], bandHi = rp / leg.band[0]; // schnelles und langsames Ende des Rennbereichs
    const ps = rnr.segs.map((g) => g.p).concat([vt1, vt2, bandLo, bandHi]).concat(goal ? [goal] : []);
    const P = plot(el1, { h: 190, y: [Math.floor(Math.min(...ps) / 5) * 5 - 5, Math.ceil(Math.max(...ps) / 5) * 5 + 5], yinvert: true, ny: 4, yfmt: mmss, xlin: true, x: [0, D], xtv: d3.range(0, D + 0.1, D > 25 ? 10 : D > 12 ? 5 : D > 6 ? 2 : 1), xfmt: (v) => v + ' km', label: 'Tempo über die Strecke' });
    svg('rect', { x: P.ml, y: P.ys(bandLo), width: P.w - P.mr - P.ml, height: Math.max(0, P.ys(bandHi) - P.ys(bandLo)), fill: col('green'), opacity: 0.08 }, P.g);
    refLine(P, vt1, col('blue')); refLine(P, vt2, col('red')); if (goal) refLine(P, goal, col('green'));
    const stp = []; let prev = 0; rnr.segs.forEach((g) => { stp.push({ x: prev, p: g.p }); stp.push({ x: g.km, p: g.p }); prev = g.km; });
    line(P, stp, (q) => q.x, (q) => q.p, col('mint'), 2.4);
    hoverTime(el1, P, rnr.segs, (g) => g.x, (g) => 'km ' + nf(Math.ceil(g.km)), (g) => [{ label: 'Tempo', value: mmss(g.p) + ' /km', color: col('mint') }, { label: 'Zeit bis hier', value: hms(g.t) }], [{ y: (g) => g.p, color: col('mint') }]);
    $('#rr-run-cap').textContent = 'Oben ist schneller · grünes Feld: Rennbereich · gestrichelt: blau VT1 ' + mmss(vt1) + ', rot VT2 ' + mmss(vt2) + (goal ? ', grün Ziel-Tempo ' + mmss(goal) : '') + ' /km.';
  }
  /* Verpflegungsplan */
  function fuGarmin() { // Garmin-Schätzung des Schweißverlusts aus langen Einheiten
    const v = (rowsOf('fueling') || []).filter((f) => f.schweiss_ml_h && f.min >= 75 && f.min <= 480).map((f) => f.schweiss_ml_h);
    return v.length ? { ml: Math.round(median(v) / 50) * 50, n: v.length } : null;
  }
  function fuTest() { // eigene Schweißraten-Tests (Training → Schweißrate): draußen zuerst, sonst alle
    const c = (A().state.rechner || {}).schweiss, M = window.tfAlltagMotor;
    if (!M || !c || !Array.isArray(c.tests)) return null;
    const p = M.schweissProfil(c.tests), drau = ['mild', 'hitze', 'kuehl'].map((b) => p.je[b]).filter(Boolean);
    const x = p.je.mild || (drau.length ? drau[0] : p.gesamt);
    return x ? { ml: Math.round((x.lh * 1000) / 50) * 50, n: x.n } : null;
  }
  function fuSchweiss(s) {
    const g = fuGarmin(), t = fuTest();
    return s.fu_schweiss > 0 ? { ml: s.fu_schweiss, quelle: 'eigen' } : t ? { ml: Math.min(2000, Math.max(300, t.ml)), quelle: 'test' } : g ? { ml: Math.min(2000, Math.max(300, g.ml)), quelle: 'garmin' } : { ml: 800, quelle: 'standard' };
  }
  function fuTraining() { // erreichte Kohlenhydrate pro Stunde in langen Radeinheiten
    const F = (rowsOf('fueling') || []).filter((f) => f.sport === 'bike' && f.g_h != null);
    return F.length ? { gh: Math.round(median(F.map((f) => f.g_h))), n: F.length } : null;
  }
  const fuClock = (min) => { const m = Math.round(min / 5) * 5; return Math.floor(m / 60) + ':' + pad2(m % 60); };
  function fuTimes(T, iv, first) { const out = []; if (!iv || !isFinite(iv)) return out; for (let t = first; t <= T - 10; t += iv) out.push(t); return out; }
  function rrFuelDaten(a, s, item, g, T) { // Verpflegung rechnen – für den Rennrechner und die Race Card
    // Abschnitte mit Verpflegung (Rad und Lauf) in Rennfolge, Zeiten ab Start des ersten davon
    const F = []; let uhr = 0, start = null;
    item.legs.forEach((l) => {
      const t = (l.typ === 'swim' ? T.swim : l.typ === 'bike' ? T.bike : l.typ === 'run' ? (l === g.run1 ? T.run1 : T.run) : s[l.typ + '_s'] || 0) / 60;
      if (l.typ === 'bike' || l.typ === 'run') { if (start == null) start = uhr; F.push({ leg: l.typ === 'bike' ? 'rad' : 'lauf', T: t, km: l.km, off: uhr - start, name: l.typ === 'bike' ? 'Rad' : g.run1 ? (l === g.run1 ? 'Lauf 1' : 'Lauf 2') : 'Laufen' }); }
      uhr += t || 0;
    });
    const lang = uhr > 150; // ab 2,5 h Renndauer verträgt und braucht man auch beim Laufen mehr (60–90 statt 30–60 g/h)
    const sw = fuSchweiss(s), H = F.reduce((x, f) => x + f.T, 0) / 60, gel = s.fu_gel_g, kb = s.fu_kh_rad, kr = s.fu_kh_lauf;
    const trinken = Math.round(Math.min(1000, Math.max(0, sw.ml - (20 * a.gewicht_ref_kg) / H)) / 10) * 10; // höchstens 2 % Körpermasse verlieren
    const flH = g.bike ? trinken / 750 : 0, flKh = flH * s.fu_flasche_g; // Flaschen und Gramm pro Stunde (nur auf dem Rad)
    let khR = 0, khL = 0, nR = 0, nL = 0, ivR = null, ivL = null;
    const B = [];
    F.forEach((f) => {
      const rad = f.leg === 'rad', rate = rad ? flKh : 0, iv = rad ? (kb - flKh > 2 ? (60 * gel) / (kb - flKh) : null) : kr > 0 ? (60 * gel) / kr : null;
      f.gels = fuTimes(f.T, iv, rad ? Math.max(15, Math.min(45, (iv || 0) / 2)) : Math.max(10, Math.min(30, (iv || 0) / 2)));
      f.kh = Math.round((rate * f.T) / 60 + f.gels.length * gel); f.iv = iv;
      if (rad) { khR += f.kh; nR += f.gels.length; ivR = iv; } else { khL += f.kh; nL += f.gels.length; ivL = iv; }
      const own = [];
      for (let h = 0; h * 60 < f.T - 0.5; h++) { const t0 = h * 60, t1 = Math.min(f.T, (h + 1) * 60); if (t1 - t0 < 20 && own.length) own[own.length - 1].t1 = t1; else own.push({ leg: f.leg, t0, t1, off: f.off, name: f.name }); }
      own.forEach((b) => { const d = (b.t1 - b.t0) / 60; b.gels = f.gels.filter((t) => t >= b.t0 && t < b.t1).length; b.flasche = rate * d; b.gh = (b.flasche + b.gels * gel) / d; b.ml = trinken * d; B.push(b); });
    });
    const tb = F.filter((f) => f.leg === 'rad').reduce((x, f) => x + f.T, 0), tr = F.filter((f) => f.leg === 'lauf').reduce((x, f) => x + f.T, 0);
    return { F, B, uhr, lang, sw, H, gel, kb, kr, trinken, flH, flKh, khR, khL, nR, nL, ivR, ivL, tb, tr };
  }
  function rrFuel(a, s, item, g, T) {
    const { F, B, lang, sw, H, gel, kb, kr, trinken, flH, flKh, khR, khL, nR, nL, tb, tr } = rrFuelDaten(a, s, item, g, T);
    $('#rr-fu-kh').textContent = nf(khR + khL);
    $('#rr-fu-kh-sub').textContent = [g.bike ? 'Rad ' + nf(khR) + ' g' : '', g.run ? 'Lauf ' + nf(khL) + ' g' : ''].filter(Boolean).join(' · ');
    const loss = (Math.max(0, sw.ml - trinken) * H) / 1000, pct = (100 * loss) / a.gewicht_ref_kg, ghR = tb ? khR / (tb / 60) : 0, ghL = tr ? khL / (tr / 60) : 0;
    kv($('#rr-fu-kv'), [
      g.bike ? ['Rad', String(Math.round(ghR)), 'g/h', { c: ghR >= a.kh_g_h_min - 2 && ghR <= a.kh_g_h_max + 2 ? 'green' : 'orange', label: ghR < a.kh_g_h_min - 2 ? 'unter deinem Ziel' : ghR > a.kh_g_h_max + 2 ? 'über deinem Ziel' : 'Ziel ' + a.kh_g_h_min + '–' + a.kh_g_h_max }] : null,
      g.run ? ['Lauf', String(Math.round(ghL)), 'g/h', lang ? { c: ghL >= 58 && ghL <= 92 ? 'green' : 'orange', label: ghL < 58 ? 'eher wenig' : ghL > 92 ? 'sehr viel' : 'Bereich 60–90' } : { c: ghL >= 28 && ghL <= 62 ? 'green' : 'orange', label: 'bis 2,5 h: 30–60' }] : null,
      ['Trinken', trinken < 150 ? 'nach Durst' : nf(trinken), trinken < 150 ? '' : 'ml/h', { c: 'gray', label: 'bei ' + nf(sw.ml) + ' ml/h Schweiß' }],
      g.bike ? ['Flaschen Rad', nf((flH * tb) / 60, 1), '× 750 ml'] : null,
      ['Gels', String(nR + nL), 'Stück', { c: 'gray', label: [g.bike ? nR + ' Rad' : '', g.run ? nL + ' Lauf' : ''].filter(Boolean).join(' · ') }],
      ['Gewichtsverlust', nf(loss, 1), 'kg', { c: pct <= 2.05 ? 'green' : pct <= 3 ? 'orange' : 'red', label: nf(pct, 1) + ' % Körpermasse' }],
    ].filter(Boolean));
    // Diagramm: Kohlenhydrate je Rennstunde
    const el1 = $('#chart-rr-fu'), last = F[F.length - 1], X = (last.off + last.T) / 60, top = Math.max(130, ...B.map((b) => b.gh)) * 1.08;
    const P = plot(el1, { h: 190, y: [0, top], ny: 4, yfmt: (t) => t + ' g/h', xlin: true, x: [0, X], xtv: d3.range(0, X + 0.01, X > 3 ? 1 : 0.5), xfmt: (v) => nf(v, v % 1 ? 1 : 0) + ' h', label: 'Kohlenhydrate je Rennstunde' });
    const zone = (x0, x1, lo, hi) => { const a0 = P.xs(x0), a1 = P.xs(x1), y0 = P.ys(Math.min(hi, top)), y1 = P.ys(lo); svg('rect', { x: a0, y: y0, width: Math.max(0, a1 - a0), height: Math.max(0, y1 - y0), fill: col('green'), opacity: 0.1 }, P.g); };
    F.forEach((f) => zone(f.off / 60, (f.off + f.T) / 60, f.leg === 'rad' ? a.kh_g_h_min : lang ? 60 : 30, f.leg === 'rad' ? a.kh_g_h_max : lang ? 90 : 60));
    B.forEach((b) => { const x0 = P.xs((b.off + b.t0) / 60) + 2, x1 = P.xs((b.off + b.t1) / 60) - 2, y = P.ys(b.gh); svg('path', { d: roundTop(x0, y, Math.max(2, x1 - x0), P.ys(0) - y, 5), fill: col(b.leg === 'rad' ? 'orange' : 'mint') }, P.g); });
    hoverTime(el1, P, B, (b) => (b.off + (b.t0 + b.t1) / 2) / 60, (b) => b.name + ' ' + fuClock(b.t0) + '–' + fuClock(b.t1) + ' h', (b) => [
      { label: 'Kohlenhydrate', value: Math.round(b.gh) + ' g/h', color: col(b.leg === 'rad' ? 'orange' : 'mint') },
      b.leg === 'rad' ? { label: 'aus der Flasche', value: Math.round(b.flasche) + ' g' } : null,
      { label: 'Gels', value: b.gels + ' × ' + gel + ' g' }, { label: 'Trinken', value: nf(b.ml) + ' ml' },
    ].filter(Boolean));
    $('#rr-fu-cap').textContent = 'Balken: geplante Kohlenhydrate je Stunde · grüne Felder: ' + [g.bike ? 'Rad dein Ziel ' + a.kh_g_h_min + '–' + a.kh_g_h_max + ' g/h' : '', g.run ? 'Laufen ' + (lang ? '60–90' : '30–60') + ' g/h' : ''].filter(Boolean).join(', ') + '. Einzelne Stunden schwanken, weil Gels nur ganz gehen.';
    // Ablauf
    const plan = $('#rr-fu-plan'); plan.replaceChildren();
    const legBox = (name, c, dauer, items) => {
      const i = el('i'); i.style.background = col(c); const ul = el('ul');
      items.filter(Boolean).forEach((x) => ul.appendChild(x instanceof Node ? x : el('li', null, ...[].concat(x))));
      plan.appendChild(el('div', { class: 'tf-fu-leg' }, el('h3', null, i, name, el('span', { text: dauer })), ul));
    };
    const zeiten = (arr) => el('span', { class: 'tf-fu-times', text: arr.map(fuClock).join(' · ') });
    F.forEach((f) => {
      if (f.leg === 'rad') legBox(f.name, 'orange', hms(f.T * 60) + ' h', [
        ['Trinken: alle 15 min etwa ', el('b', { text: Math.round(trinken / 40) * 10 + ' ml' }), ' – zusammen ' + nf(trinken) + ' ml pro Stunde.'],
        s.fu_flasche_g ? 'Flaschen mit ' + s.fu_flasche_g + ' g Kohlenhydraten pro 750 ml liefern ' + Math.round(flKh) + ' g/h.' : 'In den Flaschen nur Wasser.',
        f.gels.length ? ['Gel (' + gel + ' g) bei ', zeiten(f.gels), ' – etwa alle ' + Math.round(f.iv) + ' min.'] : flKh >= kb - 2 ? 'Keine Gels nötig – die Flaschen decken ' + kb + ' g/h.' : null,
        flKh > kb + 5 ? el('li', { class: 'tf-warn-t', text: 'Die Flaschen allein liefern schon ' + Math.round(flKh) + ' g/h – mehr als dein Ziel von ' + kb + ' g/h. Dünner mischen.' }) : null,
        'Gesamt: ' + nf((flH * f.T) / 60, 1) + ' Flaschen und ' + f.gels.length + ' Gels = ' + nf(f.kh) + ' g Kohlenhydrate.',
      ]);
      else legBox(f.name, 'mint', hms(f.T * 60) + ' h', [
        f.gels.length ? ['Gel (' + gel + ' g) bei ', zeiten(f.gels), ' – etwa alle ' + Math.round(f.iv) + ' min.'] : 'Keine Gels geplant' + (f.T < 60 ? ' – für unter eine Stunde reichen die Speicher.' : '.'),
        trinken < 150 ? 'Trinken nach Durst an den Verpflegungsstellen.' : ['Trinken: an jeder Verpflegungsstelle etwa ', el('b', { text: Math.round((trinken * (2 * f.T) / Math.max(1, f.km) / 60) / 10) * 10 + ' ml' }), ' (Annahme: Stellen etwa alle 2 km).'],
        'Gesamt: ' + f.gels.length + ' Gels = ' + nf(f.kh) + ' g Kohlenhydrate.',
      ]);
    });
    const tr2 = fuTraining(), kmax = Math.max(g.bike ? kb : 0, g.run ? kr : 0);
    $('#rr-fu-note').textContent = fest((kmax > 60 ? 'Mehr als etwa 60 g Glukose pro Stunde kann der Darm nicht aufnehmen – darüber hilft nur eine Mischung aus Glukose und Fruktose, die einen zweiten Weg ins Blut nutzt. Für ' + kmax + ' g/h also Produkte mit beiden Zuckern wählen. ' : 'Bis etwa 60 g/h reicht Glukose allein. ')
      + (g.bike ? (tr2 ? 'Im Training zuletzt ' + tr2.gh + ' g/h auf dem Rad (Median aus ' + tr2.n + (tr2.n === 1 ? ' langen Fahrt' : ' langen Fahrten') + ')' + (tr2.gh < kb - 15 ? ' – die Rennmenge also erst in langen Einheiten schrittweise üben.' : ' – das passt zur Rennmenge.') : 'Aus dem Training fehlen noch Angaben – trag die Kohlenhydrate langer Einheiten unter Training → Einheiten ein und übe die Rennmenge vorher.') : 'Die Rennmenge vorher in langen Läufen üben.')
      + ' Beim Trinken gilt: höchstens 2 % Körpermasse verlieren und nie mehr trinken, als du schwitzt.');
  }
  let rrHaftFertig = false;
  function rrHaftAn() { // blendet die haftende Gesamtzeit ein, sobald die Karte „Gesamtzeit“ nach oben aus dem Bild ist
    if (rrHaftFertig) return; const haft = $('#rr-haft'), karte = $('#karte-rr-gesamt'), knopf = $('#rr-haft-k');
    if (!haft || !karte || !knopf || !('IntersectionObserver' in window)) return; rrHaftFertig = true;
    new IntersectionObserver((E) => { const e = E[E.length - 1]; haft.classList.toggle('an', !e.isIntersecting && e.boundingClientRect.bottom < 80); }, { rootMargin: '-72px 0px 0px 0px' }).observe(karte);
    knopf.addEventListener('click', () => { const ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; window.scrollTo({ top: Math.max(0, karte.getBoundingClientRect().top + window.scrollY - 88), behavior: ruhig ? 'auto' : 'smooth' }); });
  }
  function renderRennen() {
    const sec = $('#rennen'); fill(sec);
    const At = rowsOf('athlet'); if (!At) return;
    const a = At[0];
    if (!RR.st) rrInit(a);
    if (RR.built !== rrKey()) rrBuild(a);
    { // Version 56: Die Vorlage „Am Renntag laut Plan“ folgt dem Plan – ändert er sich (etwa der Profi-Modus), rechnet sie mit den neuen Werten
      const s = rrCur();
      if (s.prog) { const PR = rrPlanWerte(rrItem()); if (!PR) { delete s.prog; if (s.vorlage === 'prognose') s.vorlage = null; } else if (JSON.stringify(PR.werte) !== JSON.stringify(s.prog.werte) || !!PR.profi !== !!s.prog.profi) { if (s.vorlage === 'prognose') rrPreset('prognose', a); else s.prog = PR; } }
    }
    rrUpdate(a);
    const RN = rowsOf('rennen');
    if (RN) table($('#tabelle-rennen'), 'rennen', RN, [{ f: 'datum' }, { f: 'name', cls: 'tf-wrap-cell' }, { f: 'gesamt', cls: 'r' }, { f: 'schwimmen', cls: 'r tf-hide-s' }, { f: 'rad', cls: 'r tf-hide-s' }, { f: 'lauf', cls: 'r tf-hide-s' }]);
  }

  /* ---------- PROFIL ---------- */
  const PF = [
    ['Körper', [['gewicht_ref_kg', 'Referenzgewicht', 'kg', 'Basis aller W/kg'], ['groesse_cm', 'Körpergröße', 'cm', 'optional', null, true], ['schlafbedarf_min', 'Schlafbedarf', 'min', 'falls Garmin keinen liefert']]],
    ['Rad', [['ftp_ref_w', 'FTP Referenz', 'W', 'Arbeitswert'], ['ftp_genannt_w', 'FTP genannt', 'W'], ['rad_if_min', 'Korridor von', '% FTP', null, 'pct'], ['rad_if_max', 'Korridor bis', '% FTP', null, 'pct'], ['cda_m2', 'CdA', 'm²', 'Schätzwert'], ['crr', 'Rollwiderstand', 'Crr'], ['rad_kg', 'Rad + Ausrüstung', 'kg']]],
    ['Laufen & Puls', [['vt1_pace_s_km', 'VT1-Tempo', 'min/km', null, 'pace'], ['vt2_pace_s_km', 'VT2-Tempo', 'min/km', null, 'pace'], ['vt1_hf', 'VT1-Puls', 'bpm'], ['vt2_hf', 'VT2-Puls', 'bpm'], ['hf_max', 'Maximalpuls', 'bpm'], ['lthr_lauf', 'Schwellenpuls Lauf', 'bpm'], ['lthr_rad', 'Schwellenpuls Rad', 'bpm'], ['kadenz_ziel_spm', 'Schrittfrequenz-Ziel', 'Schritte/min'], ['lauf_rampe_max_pct', 'Lauf-Steigerung höchstens', '% pro Woche', 'für den Belastungswächter']]],
    ['Schwimmen', [['css_s_100m', 'CSS', 'min/100 m', 'oder per Test unter Schwimmen', 'pace']]],
    ['Verpflegung Rad', [['kh_g_h_min', 'Kohlenhydrate von', 'g pro Stunde'], ['kh_g_h_max', 'Kohlenhydrate bis', 'g pro Stunde', 'langsam steigern – der Darm muss es lernen']]],
    ['Rennziele Langdistanz', [['ziel_schwimmen_min', 'Schwimmen', 'h:mm', null, 'dauer'], ['ziel_t1_min', 'Wechsel 1', 'min'], ['ziel_rad_min', 'Rad', 'h:mm', null, 'dauer'], ['ziel_t2_min', 'Wechsel 2', 'min'], ['ziel_lauf_min', 'Laufen', 'h:mm', null, 'dauer'], ['ziel_gesamt_min', 'Gesamt', 'h:mm', null, 'dauer']]],
  ];
  let pfBuilt = false;
  const pfShow = (v, f) => (v == null ? '' : f === 'pct' ? nf(v * 100, v * 100 % 1 ? 1 : 0) : f === 'pace' ? mmss(v) : f === 'dauer' ? hmin(v * 60) : String(v).replace('.', ','));
  const pfParse = (str, f, key) => {
    const t = String(str).trim(); if (!t) return null;
    if (f === 'pace') return parseTime(t, 'ms');
    if (f === 'dauer') { const s = zielZeit(t, { ziel_schwimmen_min: 4100, ziel_rad_min: 20200, ziel_lauf_min: 12600 }[key] || 37000); return s == null ? null : s / 60; } // „58“ und „0:58“ sind beim Schwimmen 58 Minuten
    const n = Number(t.replace(',', '.')); if (!isFinite(n)) return null;
    return f === 'pct' ? n / 100 : n;
  };
  function pfFill(force) {
    const a = (rowsOf('athlet') || [])[0]; if (!a) return;
    const G = new Set(a.aus_garmin || []), S = new Set(a.standard || []);
    $$('#profil-felder input').forEach((i) => {
      if (force || document.activeElement !== i) i.value = pfShow(a[i.dataset.key], i.dataset.f);
      const t = $('.tf-pf-tag', i.closest('label')), k = i.dataset.key;
      t.hidden = !(G.has(k) || (S.has(k) && a[k] != null)); t.textContent = G.has(k) ? 'aus Garmin' : 'Standard'; t.classList.toggle('garmin', G.has(k));
    });
    // Version 13: ab wann neue Schwellen gelten – und der Verlauf
    const ab = $('#profil-ab');
    if (ab) { ab.max = localDate(); ab.min = iso(toDay(localDate()) - 365 * DAY); if (force || document.activeElement !== ab) ab.value = localDate(); }
    pfSchwellen(a);
    const offen = a.bestaetigt === false;
    $('#profil-hinweis').hidden = !offen;
    if (offen) $('#profil-hinweis-text').textContent = 'Werte mit „aus Garmin“ sind aus deinen Daten geschätzt, „Standard“ sind allgemeine Startwerte. Trag ein, was du genauer weißt – etwa deine FTP aus einem Test – und tippe auf Speichern. Auch ohne Änderung bestätigt Speichern dein Profil.';
  }
  const SCHW = { ftp_ref_w: ['FTP', (v) => Math.round(v) + ' W'], css_s_100m: ['CSS', (v) => mmss(v) + '/100 m'], lthr_lauf: ['Schwellenpuls Lauf', (v) => Math.round(v)], lthr_rad: ['Schwellenpuls Rad', (v) => Math.round(v)], hf_max: ['Maximalpuls', (v) => Math.round(v)], vt1_hf: ['VT1-Puls', (v) => Math.round(v)], vt2_hf: ['VT2-Puls', (v) => Math.round(v)], vt1_pace_s_km: ['VT1-Tempo', (v) => mmss(v) + '/km'], vt2_pace_s_km: ['VT2-Tempo', (v) => mmss(v) + '/km'] };
  function pfSchwellen(a) { // Version 13: Verlauf deiner Schwellen – neuester Eintrag oben
    const box = $('#profil-schwellen'); if (!box) return;
    const L = (a.schwellen || []).slice().sort((x, y) => (x.ab < y.ab ? -1 : 1));
    if (L.length < 2) { box.replaceChildren(); return; }
    const zeilen = [];
    for (let i = L.length - 1; i >= 1; i--) {
      const x = L[i], v = L[i - 1], diff = Object.keys(SCHW).filter((k) => x.w[k] != null && v.w[k] != null && +x.w[k] !== +v.w[k]);
      const weg = el('button', { type: 'button', class: 'tf-gym-link', 'aria-label': 'Eintrag vom ' + fmtDay(toDay(x.ab)) + ' entfernen' }, 'Entfernen');
      weg.addEventListener('click', async () => {
        try { const j = await A().api('POST', '/api/profil', { schwelle_weg: x.ab }); A().patch('athlet', [j.profil]); RR.st = null; RR.built = null; A().toast('Eintrag entfernt – alte Einheiten rechnen neu'); }
        catch (e) { A().toast(e.message); }
      });
      zeilen.push(el('li', null, el('b', { class: 'num', text: 'ab ' + fmtDay(toDay(x.ab)) + (x.ab.slice(0, 4) !== localDate().slice(0, 4) ? x.ab.slice(0, 4) : '') }),
        el('span', { text: diff.length ? diff.map((k) => SCHW[k][0] + ' ' + SCHW[k][1](v.w[k]) + ' → ' + SCHW[k][1](x.w[k])).join(' · ') : 'unverändert' }), weg));
    }
    box.replaceChildren(el('h3', { text: 'Verlauf deiner Schwellen' }), el('ul', { class: 'tf-pf-sv-l' }, ...zeilen),
      el('p', { class: 'tf-note', text: 'Jede Einheit rechnet mit den Werten, die an ihrem Tag galten – eine neue FTP verändert also nicht rückwirkend die Belastung alter Fahrten. Entfernst du einen Eintrag, gelten die Werte davor bis zum nächsten.' }));
  }
  async function pfSave(ev) {
    ev.preventDefault();
    const a = rowsOf('athlet')[0], body = {}, msg = $('#profil-msg');
    for (const i of $$('#profil-felder input')) {
      const v = pfParse(i.value, i.dataset.f, i.dataset.key);
      if (v == null && i.dataset.opt && a[i.dataset.key] == null) continue; // freiwilliges Feld leer gelassen
      if (v == null) return setMsg(msg, 'Bitte prüfen: „' + i.getAttribute('aria-label') + '“.', true);
      if (a[i.dataset.key] == null || Math.abs(v - a[i.dataset.key]) > 1e-9) body[i.dataset.key] = v;
    }
    if (!Object.keys(body).length) {
      if (a.bestaetigt !== false) return setMsg(msg, 'Keine Änderungen.');
      body.bestaetigt = true;
    }
    const abW = $('#profil-ab') && $('#profil-ab').value; // Version 13: ab wann neue Schwellen gelten
    if (Object.keys(body).some((k) => SCHW[k]) && /^\d{4}-\d\d-\d\d$/.test(abW || '') && abW < localDate()) body.gueltig_ab = abW;
    try {
      const j = await A().api('POST', '/api/profil', body);
      A().patch('athlet', [j.profil]); RR.st = null; RR.built = null;
      setMsg(msg, 'Gespeichert ✓ – alle Seiten rechnen mit den neuen Werten.'); A().toast('Profil gespeichert');
    } catch (e) { setMsg(msg, e.message, true); }
  }
  function pfBuild() {
    const box = $('#profil-felder');
    PF.forEach(([title, fields]) => {
      const fs = el('div', { class: 'tf-fieldset' }, el('h3', { text: title }));
      fields.forEach(([key, label, unit, help, f, opt]) => {
        const inp = el('input', { class: 'tf-input', id: 'pf-' + key, 'data-key': key, 'data-f': f || '', inputmode: f === 'pace' || f === 'dauer' ? 'numeric' : 'decimal', 'data-zeit': f === 'pace' || f === 'dauer' ? '1' : null, 'aria-label': label, autocomplete: 'off' });
        if (opt) inp.dataset.opt = '1';
        const tag = el('span', { class: 'tf-pf-tag' }); tag.hidden = true;
        fs.appendChild(el('label', { class: 'tf-pf', for: 'pf-' + key }, el('span', null, label, tag, el('small', { text: unit + (help ? ' · ' + help : '') })), inp));
      });
      box.appendChild(fs);
    });
    $('#profil-form').addEventListener('submit', pfSave);
    $('#profil-reset').addEventListener('click', async () => {
      try { const j = await A().api('POST', '/api/profil', { zuruecksetzen: true }); A().patch('athlet', [j.profil]); RR.st = null; RR.built = null; pfFill(true); setMsg($('#profil-msg'), 'Zurückgesetzt: Standardwerte plus Vorschläge aus deinen Garmin-Daten.'); }
      catch (e) { setMsg($('#profil-msg'), e.message, true); }
    });
    $('#daten-jetzt').addEventListener('click', () => (A().state.ohne && !A().konto().garmin ? A().showGarmin() : A().refresh()));
    $('#daten-voll').addEventListener('click', () => A().refresh({ voll: true }));
    $('#abmelden').addEventListener('click', () => A().logout());
    kontoBuild();
    pfBuilt = true;
  }

  /* Konto */
  function kontoForm(id, fn) {
    const f = $('#' + id), m = $('.tf-form-msg', f);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const btn = $('button[type="submit"]', f); btn.disabled = true; setMsg(m, 'Einen Moment …');
      try { await fn(f, m); } catch (e) { setMsg(m, e.message, true); } finally { btn.disabled = false; }
    });
    return m;
  }
  function kontoBuild() {
    kontoForm('konto-f-garmin', async (f, m) => {
      const k = $('#konto-garmin-key').value.trim();
      if (!k) return setMsg(m, 'Bitte den neuen Schlüssel einfügen.', true);
      setMsg(m, 'Frage bei Garmin nach, ob der Schlüssel passt …');
      const j = await A().api('POST', '/api/konto', { aktion: 'garmin', schluessel: k });
      $('#konto-garmin-key').value = '';
      A().setKonto({ garmin: true, garmin_seit: j.garmin_seit || new Date().toISOString() });
      setMsg(m, j.ungeprueft ? 'Gespeichert – Garmin antwortet gerade nicht. Dreiklang prüft den Schlüssel beim nächsten Abruf.' : 'Gespeichert ✓ – neue Daten werden geholt.'); // Version 66.2: Garmin streikt – gespeichert, aber noch nicht geprüft
      A().refresh({ leise: true });
    });
    const weg = $('#konto-garmin-weg');
    weg.addEventListener('click', async () => { // Version 68: Rückfrage wie auf dem iPhone statt „noch einmal tippen“
      const m = $('.tf-form-msg', $('#konto-f-garmin'));
      if (!(await frage({ titel: 'Garmin-Schlüssel entfernen?', text: 'Ohne Schlüssel holt Dreiklang keine neuen Daten. Deine bisherigen bleiben.', ja: 'Entfernen', gefahr: true }))) return;
      try { await A().api('POST', '/api/konto', { aktion: 'garmin', schluessel: '' }); A().setKonto({ garmin: false, garmin_seit: null }); setMsg(m, 'Entfernt. Ohne Schlüssel holt Dreiklang keine neuen Daten – deine bisherigen bleiben.'); }
      catch (e) { setMsg(m, e.message, true); }
    });
    kontoForm('konto-f-passwort', async (f, m) => {
      const alt = $('#konto-pw-alt').value, neu = $('#konto-pw-neu').value, neu2 = $('#konto-pw-neu2').value;
      if (!alt) return setMsg(m, 'Bitte dein aktuelles Passwort eingeben.', true);
      if (neu.length < 10) return setMsg(m, 'Das neue Passwort braucht mindestens 10 Zeichen.', true);
      if (neu !== neu2) return setMsg(m, 'Die beiden neuen Passwörter sind nicht gleich.', true);
      await A().api('POST', '/api/konto', { aktion: 'passwort', alt, neu });
      ['#konto-pw-alt', '#konto-pw-neu', '#konto-pw-neu2'].forEach((x) => { $(x).value = ''; });
      setMsg(m, 'Geändert ✓ – auf anderen Geräten musst du dich neu anmelden.');
    });
    kontoForm('konto-f-notfall', async (f, m) => {
      const pw = $('#konto-notfall-pw').value;
      if (!pw) return setMsg(m, 'Bitte dein Passwort eingeben.', true);
      const j = await A().api('POST', '/api/konto', { aktion: 'notfallcode', passwort: pw });
      $('#konto-notfall-pw').value = ''; setMsg(m, 'Neuer Code erstellt – der alte gilt nicht mehr.');
      A().zeigeNotfall(j.notfallcode);
    });
    kontoForm('konto-f-loeschen', async (f, m) => {
      const pw = $('#konto-loeschen-pw').value;
      if (!pw) return setMsg(m, 'Bitte zur Bestätigung dein Passwort eingeben.', true);
      await A().api('POST', '/api/konto', { aktion: 'loeschen', passwort: pw });
      $('#konto-loeschen-pw').value = ''; setMsg(m, '');
      $$('#karte-konto details').forEach((d) => { d.open = false; });
      await A().geloescht();
    });
    // Version 67: Daten aus entfernten Funktionen löschen – Version 68: mit Rückfrage wie auf dem iPhone
    const altWeg = $('#konto-alt-weg');
    altWeg.addEventListener('click', async () => {
      const m = $('#konto-alt-msg'), A0 = altDaten();
      if (!A0.teile.length) return;
      if (!(await frage({ titel: 'Diese Daten löschen?', text: A0.teile.join(', ') + ' – das lässt sich nicht rückgängig machen.', ja: 'Löschen', gefahr: true }))) return;
      altWeg.disabled = true; setMsg(m, 'Einen Moment …');
      try {
        await A().api('POST', '/api/rechner', A0.weg);
        A().setRechner(Object.assign({}, A().state.rechner || {}, A0.weg));
        setMsg(m, ''); A().toast('Gelöscht'); kontoRender(); // die Zeile verschwindet – die Bestätigung kommt als Hinweis
      } catch (e) { setMsg(m, e.message, true); } finally { altWeg.disabled = false; }
    });
    const an = $('#teilen-anleitung'); an.href = A().anleitung;
    $('#teilen-kopieren').addEventListener('click', () => {
      const link = (A().status() || {}).registrierung === 'offen' ? location.origin + '/' : A().anleitung, ok = () => A().toast('Link kopiert');
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(link).then(ok, () => A().toast(link, 8000));
      else A().toast(link, 8000);
    });
  }
  /* Version 67: Laborwerte, Material und Mini-Experimente haben keine Seite mehr. Was davon noch im Konto liegt, steht unter
     „Daten aus entfernten Funktionen“ – mit einem Knopf zum Löschen. Die Merkliste im Wissen bleibt dabei unberührt. */
  function altDaten() {
    const R = A().state.rechner || {}, W = R.wissen && typeof R.wissen === 'object' ? R.wissen : null, teile = [], weg = {};
    const lab = R.labor && Array.isArray(R.labor.werte) ? R.labor.werte.length : 0;
    const mat = R.material && Array.isArray(R.material.items) ? R.material.items.length : 0;
    const exp = W ? (W.exp ? 1 : 0) + (Array.isArray(W.expAlt) ? W.expAlt.length : 0) : 0;
    if (R.labor) { weg.labor = null; if (lab) teile.push('Laborwerte (' + lab + (lab === 1 ? ' Eintrag)' : ' Einträge)')); }
    if (R.material) { weg.material = null; if (mat) teile.push('Material (' + mat + (mat === 1 ? ' Rad oder Schuh)' : ' Räder und Schuhe)')); }
    if (exp) { const w = Object.assign({}, W); delete w.exp; delete w.expAlt; weg.wissen = w; teile.push('Mini-Experimente (' + exp + ')'); }
    return { teile, weg };
  }
  function kontoRender() {
    const k = A().konto();
    { const D = altDaten(), d = $('#konto-d-alt'); d.hidden = !D.teile.length; if (D.teile.length) $('#konto-alt-text').textContent = 'Noch in deinem Konto, aus Funktionen, die es seit Version 67 nicht mehr gibt: ' + D.teile.join(', ') + '. Sie stecken auch in „Meine Daten herunterladen“. Brauchst du sie nicht mehr, lösch sie hier.'; }
    $('#konto-mail').textContent = k.email || '–';
    $('#konto-garmin').textContent = k.garmin ? 'verbunden' + (k.garmin_seit ? ' seit ' + new Date(k.garmin_seit).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' }) : '') : 'nicht verbunden';
    $('#konto-garmin').style.color = k.garmin ? '' : col('orange');
    const st = A().status() || {}, offen = st.registrierung === 'offen', ts = $('#teilen-status');
    $('#teilen-text').innerHTML = offen
      ? 'Auf dieser Seite kann sich <b>jeder ein eigenes Konto</b> anlegen und seinen eigenen Garmin-Schlüssel eintragen – ohne deine Freigabe. Jedes Konto sieht nur seine eigenen Daten.'
      : 'Jeder kann sich eine <b>eigene Kopie</b> einrichten – kostenlos, mit eigenem Garmin-Schlüssel, in etwa 10 Minuten. So bleiben die Daten bei der Person, der sie gehören. Garmins persönliche Schlüssel sind genau dafür gedacht: eigene Daten, eigene App.';
    $('#teilen-anleitung').hidden = offen;
    $('#teilen-kopieren').textContent = offen ? 'Link zur App kopieren' : 'Link kopieren';
    if (ts) ts.textContent = offen ? 'Anmeldung auf dieser Seite: offen.'
      : st.registrierung === 'code' ? 'Anmeldung auf dieser Seite: nur mit Einladungscode.'
      : st.registrierung_hinweis === 'betreiber' ? 'Anmeldung auf dieser Seite: noch zu – in Vercel fehlen BETREIBER_NAME und BETREIBER_KONTAKT für die Datenschutzerklärung.'
      : 'Anmeldung auf dieser Seite: geschlossen – für alle öffnen mit REGISTRIERUNG = offen (dazu BETREIBER_NAME und BETREIBER_KONTAKT) in Vercel.';
  }
  /* Morgen-Push */
  const PU = { built: false, abo: undefined, server: null, gemeldet: false };
  const puIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const puApp = () => navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const puGeht = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const puBytes = (b64) => { const t = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
  const puGeraet = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows-PC' : 'Browser'; };
  const puReg = () => (puGeht() ? Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 5000))]) : Promise.resolve(null));
  async function puLaden() {
    const reg = await puReg().catch(() => null);
    PU.abo = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
    try { PU.server = await A().api('GET', '/api/push'); } catch (e) { PU.server = null; }
    // Gerät beim Server auffrischen (z. B. nach einem Wechsel der Datenbank)
    if (PU.abo && PU.server && !PU.gemeldet && A().pushKonto()) { PU.gemeldet = true; A().api('POST', '/api/push', { aktion: 'abo', abo: PU.abo.toJSON(), geraet: puGeraet() }).catch(() => {}); }
    puRender();
  }
  function puRender() {
    const dot = $('#push-punkt'), an = $('#push-an'), test = $('#push-test'), aus = $('#push-aus');
    const set = (c, titel, text) => { dot.style.background = col(c); $('#push-status').textContent = titel; $('#push-text').textContent = text; };
    an.hidden = test.hidden = aus.hidden = true;
    const n = PU.server ? PU.server.geraete.length : 0;
    if (puIOS() && !puApp()) return set('orange', 'Erst als App installieren', 'Auf dem iPhone kommen Mitteilungen nur bei Apps vom Home-Bildschirm: In Safari auf „Teilen“ tippen → „Zum Home-Bildschirm“. Dann Dreiklang von dort öffnen und hier den Push aktivieren.');
    if (!puGeht()) return set('gray', 'Nicht verfügbar', 'Dieser Browser kann keine Push-Mitteilungen empfangen.');
    if (Notification.permission === 'denied') return set('red', 'Mitteilungen blockiert', 'Dreiklang darf auf diesem Gerät keine Mitteilungen zeigen. Erlauben kannst du das in den Einstellungen (iPhone: Einstellungen → Mitteilungen → Dreiklang).');
    if (PU.abo === undefined) return set('gray', 'Wird geprüft …', '');
    if (PU.abo) { set('green', 'Aktiv auf diesem Gerät', 'Kommt jeden Morgen nach dem automatischen Garmin-Abruf – sobald deine Nacht da ist, sonst gegen 9–10 Uhr. Mit einem Plan nennt sie deine Einheit des Tages.' + (n > 1 ? ' Angemeldet sind ' + n + ' Geräte.' : '')); test.hidden = aus.hidden = false; return; }
    set('gray', 'Aus', 'Jeden Morgen nach dem Garmin-Abruf: Tune, deine Einheit des Tages und – falls noch offen – die Erinnerung an den Check-in. Nach dem Training fragt Dreiklang, wie es lief.' + (n ? ' Schon aktiv auf ' + n + (n === 1 ? ' anderem Gerät.' : ' anderen Geräten.') : ''));
    an.hidden = false;
  }
  async function puAn() {
    const msg = $('#push-msg');
    try {
      const erlaubnis = await Notification.requestPermission(); // muss direkt aus dem Tippen kommen (iPhone)
      if (erlaubnis !== 'granted') { setMsg(msg, 'Ohne deine Erlaubnis kann Dreiklang keine Mitteilungen zeigen.', true); return puRender(); }
      setMsg(msg, 'Wird eingerichtet …');
      const reg = await puReg();
      if (!reg) throw new Error('Der Hintergrunddienst ist noch nicht bereit – lade die Seite neu.');
      if (!PU.server) PU.server = await A().api('GET', '/api/push');
      const alt = await reg.pushManager.getSubscription();
      if (alt) await alt.unsubscribe();
      const abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: puBytes(PU.server.publicKey) });
      await A().api('POST', '/api/push', { aktion: 'abo', abo: abo.toJSON(), geraet: puGeraet() });
      PU.abo = abo; PU.gemeldet = true; A().pushKonto(true);
      PU.server = await A().api('GET', '/api/push').catch(() => PU.server);
      setMsg(msg, 'Aktiviert ✓ – mit „Test senden“ kannst du es gleich ausprobieren.');
    } catch (e) { setMsg(msg, 'Hat nicht geklappt: ' + e.message, true); }
    puRender();
  }
  async function puTest() {
    const msg = $('#push-msg');
    try {
      setMsg(msg, 'Sendet …');
      const j = await A().api('POST', '/api/push', { aktion: 'test', endpoint: PU.abo.endpoint });
      if (j.ok) setMsg(msg, 'Gesendet – die Mitteilung kommt in ein paar Sekunden.');
      else if (j.status === 404 || j.status === 410) { setMsg(msg, 'Diese Anmeldung ist abgelaufen – bitte Push neu aktivieren.', true); await PU.abo.unsubscribe().catch(() => {}); PU.abo = null; puRender(); }
      else setMsg(msg, 'Der Push-Dienst hat abgelehnt (HTTP ' + j.status + ')' + (j.text ? ': ' + j.text : '.'), true);
    } catch (e) { setMsg(msg, e.message, true); if (e.status === 404) { PU.gemeldet = false; puLaden(); } }
  }
  async function puAus() {
    const msg = $('#push-msg');
    try {
      const ep = PU.abo.endpoint;
      await PU.abo.unsubscribe();
      await A().api('POST', '/api/push', { aktion: 'ab', endpoint: ep });
      PU.abo = null; setMsg(msg, 'Ausgeschaltet.');
      PU.server = await A().api('GET', '/api/push').catch(() => PU.server);
    } catch (e) { setMsg(msg, e.message, true); }
    puRender();
  }

  // Version 68: die Vorschau rechnet wie der Server – mit Plan nennt die Mitteilung die Einheit des Tages (alltag-motor.js → morgenTraining)
  function pushVorschau() {
    const p = document.querySelector('#karte-push [data-source="morgen_push"][data-field="text"]'), m = (rowsOf('morgen_push') || [])[0];
    if (!p) return;
    try {
      if (!m || !window.tfPlan || !tfPlan.morgenVorschau || !window.tfAlltagMotor || !tfAlltagMotor.morgenTraining) return;
      const r = A().state.rechner || {}, heute = localDate();
      if (r.pause && r.pause.seit && tfAlltagMotor.rueckkehr) { const R = tfAlltagMotor.rueckkehr(r.pause, heute); if (R && R.phase !== 'fertig') return; } // im Pause-Modus bleibt es beim Tune
      const M = tfPlan.morgenVorschau(), e = M && M.tage ? M.tage[heute] : null, satz = e ? tfAlltagMotor.morgenTraining(e, { ampel: m.ampel, score: m.score, aktuell: !!m.aktuell }) : null;
      if (satz) p.textContent = satz + ' ' + (m.werte || '').trim() + (m.rest || ''); // wie der Server: zuerst die Einheit
    } catch (e) { console.error(e); } finally {
      p.textContent = (p.textContent || '').replace(/(\d) (ms|h|min|km|bpm|g)(?=[\s.,;:·–)]|$)/g, '$1\u00a0$2'); // Zahl und Einheit bleiben in der Vorschau zusammen
    }
  }
  function renderProfil() {
    if (!pfBuilt) pfBuild();
    pfFill(false);
    fill($('#karte-push'));
    if (!PU.built) {
      PU.built = true; $('#push-an').addEventListener('click', puAn); $('#push-test').addEventListener('click', puTest); $('#push-aus').addEventListener('click', puAus); puRender(); puLaden();
      $('#push-abend').addEventListener('change', () => { // Version 24: Abend-Erinnerung an den Körper-Check (rechner.push_abend)
        const an = $('#push-abend').checked, r = Object.assign({}, A().state.rechner || {}); if (an) r.push_abend = true; else delete r.push_abend; A().setRechner(r);
        A().api('POST', '/api/rechner', { push_abend: an }).then(() => A().toast(an ? 'Abend-Erinnerung an' : 'Abend-Erinnerung aus')).catch((e) => A().toast('Nicht gespeichert: ' + e.message));
      });
      $('#push-nachher').addEventListener('change', () => { // Version 68: „Wie lief’s?“ nach einer Einheit (rechner.push_nachher – ohne Eintrag an)
        const an = $('#push-nachher').checked, r = Object.assign({}, A().state.rechner || {}); if (an) delete r.push_nachher; else r.push_nachher = false; A().setRechner(r);
        A().api('POST', '/api/rechner', { push_nachher: an }).then(() => A().toast(an ? '„Wie lief’s?“ an' : '„Wie lief’s?“ aus')).catch((e) => A().toast('Nicht gespeichert: ' + e.message));
      });
    }
    $('#push-abend').checked = !!(A().state.rechner || {}).push_abend;
    $('#push-nachher').checked = (A().state.rechner || {}).push_nachher !== false;
    pushVorschau();
    const sw = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
    $('#daten-offline').textContent = sw ? 'Offline-Modus aktiv: Die App startet auch ohne Netz mit dem letzten Stand.' : '';
    segButtons($('#theme-seg'), [['auto', 'Wie dein Gerät'], ['light', 'Hell'], ['dark', 'Dunkel']], A().theme(), (t) => { A().setTheme(t); }); // Version 67: „Wie dein Gerät“ ist der Standard
    kontoRender();
    const sta = A().status();
    $('#daten-auto').textContent = sta && sta.cron_secret === false
      ? 'Automatische Abrufe sind aus: In Vercel fehlt die Variable CRON_SECRET. Bis dahin holt die App neue Daten nur, solange du sie offen hast – beim Öffnen und danach alle zehn Minuten.'
      : 'Automatisch: zehnmal am Tag vom Server, vom frühen Morgen bis zum späten Abend. Die App fragt außerdem bei Garmin nach, wenn du sie öffnest und alle zehn Minuten, solange sie offen ist – nach einem Workout in der App 20 Minuten lang alle zwei Minuten. Ohne Netz zeigt sie den zuletzt geladenen Stand.';
    const st = A().state.stand, f = A().state.fehler;
    $('#daten-stand').textContent = st ? 'Zuletzt geholt ' + A().relTime(st.at) + ' · Daten bis ' + (st.bis ? fmtDay(toDay(st.bis)) : '–') + ' · ' + st.tage + ' Tage, ' + st.einheiten + ' Einheiten' : 'Noch kein Abruf';
    const dsFehler = f && datenstand().stufe === 'fehler'; // Version 28: steht dann schon oben im Datenstand – nicht doppelt
    setMsg($('#daten-msg'), f && !dsFehler ? 'Letzter Abruf fehlgeschlagen (' + A().relTime(f.at) + '): ' + f.text : '', !!f && !dsFehler);
    const ohneG = A().state.ohne && !A().konto().garmin; // noch ohne Garmin: verbinden statt aktualisieren
    $('#daten-jetzt').textContent = ohneG ? 'Garmin verbinden' : 'Jetzt aktualisieren';
    $('#daten-jetzt').classList.toggle('tf-btn-primary', ohneG);
    $('#daten-voll').hidden = ohneG;
    if (ohneG) { $('#daten-stand').textContent = 'Nicht verbunden'; $('#daten-auto').textContent = 'Verbinde deinen persönlichen Garmin-Schlüssel – dann holt Dreiklang HRV, Schlaf, Ruhepuls und deine Einheiten jeden Morgen automatisch.'; }
    datenQualitaet();
  }
  /* Version 28: Datenstand und Datenqualität – was von der letzten Nacht da ist, welche Nächte fehlen, was bei den Abrufen passiert ist */
  function datenQualitaet() {
    const box = $('#daten-qualitaet'), logBox = $('#daten-protokoll'); if (!box) return;
    const DS = datenstand();
    if (DS.stufe === 'ohne') { box.replaceChildren(); if (logBox) logBox.hidden = true; return; }
    const teile = [el('div', { class: 'tf-ds-k' }, el('i', { class: 'tf-ds-p', 'aria-hidden': 'true' }), el('b', { text: DS.titel })), el('p', { class: 'tf-dq-t', text: DS.text })];
    if (DS.datum) {
      // Version 29: Datenqualität je Messwert – letzte Nacht, Abdeckung, Basis, Auffälliges, mit Gesamturteil
      const Q = qualitaet(DS.datum);
      const zelle = (z) => el('tr', { class: z.auff ? 'auff' : '' }, el('th', { scope: 'row', text: z.name }),
        el('td', { class: z.auff ? 'auff' : z.da ? 'da' : 'fehlt' }, svgIco(z.da && !z.auff ? 'i-check' : 'i-x'), el('span', { class: 'tf-dq-w', text: z.wert || (z.da ? 'da' : 'fehlt') })),
        el('td', { class: 'num', text: z.n14 + '/14' }), el('td', { class: 'num', text: z.optional ? (z.basis >= 7 ? 'ok' : z.basis + '/7') : Math.min(z.basis, 60) + (z.basis >= 28 ? '' : z.basis >= 14 ? ' (kurz)' : ' (zu kurz)') }));
      teile.push(el('div', { class: 'tf-dq-note ' + Q.note, id: 'daten-note' }, el('small', { text: 'Datenqualität der Nacht auf ' + DS.datumLang }), el('b', { text: { gut: 'Gut', eingeschränkt: 'Eingeschränkt', schwach: 'Schwach' }[Q.note] })));
      teile.push(el('table', { class: 'tf-dq-tab', id: 'daten-tabelle' },
        el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Wert' }), el('th', { scope: 'col', text: 'Letzte Nacht' }), el('th', { scope: 'col', text: '14 Tage' }), el('th', { scope: 'col', text: 'Basis' }))),
        el('tbody', null, ...Q.zeilen.map(zelle))));
      if (Q.gruende.length) teile.push(el('ul', { class: 'tf-dq-gr' }, ...Q.gruende.map((g) => el('li', { text: g.charAt(0).toUpperCase() + g.slice(1) }))));
      teile.push(el('p', { class: 'tf-dq-t', text: '14 Tage: in wie vielen der letzten 14 Nächte der Wert da war. Basis: aus wie vielen Nächten dein Normalbereich stammt – ab 14 entsteht Tune, ab 28 ist er belastbar. Werte weit außerhalb deines Normals oder unplausible Nächte werden markiert.' }));
      teile.push(el('div', { class: 'tf-dq-z' }, el('small', { text: 'Fehlende Nächte in den 14 Tagen davor' }),
        DS.luecken.length ? el('div', { class: 'tf-tw-qs' }, ...DS.luecken.slice().reverse().map((d) => el('span', { class: 'tf-tw-qc', text: DS.wtag(d) }))) : el('span', { class: 'tf-dq-ok', text: 'Keine – jede Nacht ist da' })));
      if (DS.luecken.length) teile.push(el('p', { class: 'tf-dq-t', text: 'Eine Nacht fehlt, wenn die Uhr nicht getragen wurde oder nicht synchronisiert hat. „Jetzt aktualisieren“ holt die letzten 4 Wochen neu. Tune rechnet ohne die fehlenden Nächte weiter.' }));
    }
    box.replaceChildren(el('div', { class: 'tf-dq ' + DS.stufe, id: 'daten-status', role: 'status' }, ...teile));
    if (!logBox) return;
    const L = (A().state.protokoll || []).filter((p) => p && p.at); // neuester zuerst
    logBox.hidden = !L.length;
    if (!L.length) { logBox.replaceChildren(); return; }
    const offen = logBox.querySelector('details') ? logBox.querySelector('details').open : false;
    const zeile = (p) => el('li', { class: 'tf-dq-l' + (p.ok ? '' : ' fehler') },
      el('span', { class: 'tf-dq-lz', text: A().relTime(p.at) }),
      el('span', { class: 'tf-dq-lt' }, el('b', { text: (p.quelle === 'auto' ? 'Automatisch' : 'In der App') + (p.voll ? ' · 12 Monate' : p.kurz ? ' · kurz' + (p.neu ? ' · ' + p.neu + (p.neu === 1 ? ' neue Einheit' : ' neue Einheiten') : '') : '') + (p.ok ? '' : ' · fehlgeschlagen') }), // Version 47: kurzer Abruf
        el('small', { text: p.ok ? 'Geklappt in ' + (p.s || 0) + ' s' + (p.bis ? ' · Daten bis ' + fmtDay(toDay(p.bis)) : '') + (p.offen ? ' · ' + p.offen + (p.offen === 1 ? ' Einheit folgt' : ' Einheiten folgen') + ' beim nächsten Abruf' : '') + (p.wiederholt ? ' · ' + p.wiederholt + (p.wiederholt === 1 ? ' Anfrage' : ' Anfragen') + ' wiederholt' : '') : String(p.fehler || 'Unbekannter Fehler') })));
    const fehl = L.slice(0, 10).filter((p) => !p.ok).length;
    const det = el('details', { open: offen || null }, el('summary', null, el('span', null, 'Letzte Abrufe', el('small', { class: 'tf-dq-n', text: fehl ? ' · ' + fehl + ' von ' + Math.min(10, L.length) + ' fehlgeschlagen' : ' · alle geklappt' }))),
      el('div', { class: 'tf-akk-f' }, el('ul', { class: 'tf-dq-log' }, ...L.slice(0, 10).map(zeile)),
        el('p', { class: 'tf-note', text: 'Automatisch: zehnmal am Tag vom Server. In der App: beim Öffnen und alle zehn Minuten, solange sie offen ist (kurzer Abruf – steht hier nur, wenn er etwas Neues gebracht hat), oder über „Jetzt aktualisieren“.' })));
    logBox.replaceChildren(det);
  }

  /* ---------- METHODIK ---------- */
  let methodikBereich = 'alle'; // Version 21: Bereiche als Chips – die Seite ist sonst sehr lang
  function renderMethodik() {
    const box = $('#methoden-liste'), M = rowsOf('methoden');
    if (!M) { if (failedAny('methoden')) failed(box); return; }
    box.replaceChildren();
    const bereiche = [...new Set(M.map((r) => r.bereich))];
    const chips = el('div', { class: 'tf-chipset tf-methodik-chips', role: 'group', 'aria-label': 'Bereich' });
    [['alle', 'Alle'], ...bereiche.map((b) => [b, b])].forEach(([id, name]) => { const b = el('button', { type: 'button', 'aria-pressed': String(methodikBereich === id) }, name + (id === 'alle' ? ' ' + M.length : '')); b.addEventListener('click', () => { methodikBereich = id; renderMethodik(); }); chips.appendChild(b); });
    box.appendChild(chips);
    M.filter((r) => methodikBereich === 'alle' || r.bereich === methodikBereich).forEach((r) => {
      const a = document.createElement('details'); a.className = 'tf-method'; a.id = 'methode-' + r.id; // Version 48: aufklappbar – die Liste ist sonst 41 Bildschirme lang
      const w = 'id=' + encodeURIComponent(r.id);
      const e = mark(document.createElement('div'), 'methoden', 'bereich', w); e.className = 'tf-eyebrow2'; e.textContent = r.bereich;
      const h = mark(document.createElement('h3'), 'methoden', 'kennzahl', w); h.textContent = r.kennzahl;
      const f = mark(document.createElement('p'), 'methoden', 'formel', w); f.className = 'tf-formel'; f.textContent = fest(r.formel);
      const d = mark(document.createElement('p'), 'methoden', 'deutung', w); d.textContent = r.deutung;
      const q = mark(document.createElement('p'), 'methoden', 'quelle', w); q.className = 'tf-quelle'; q.textContent = r.quelle;
      const kopf = document.createElement('summary'); kopf.className = 'tf-method-k'; kopf.append(el('span', { class: 'tf-method-kt' }, e, h), svgIco('i-chev'));
      a.append(kopf, f, d, q); box.appendChild(a);
    });
  }

  /* ---------- Steuerung: Bereich → Thema → Detail ----------
     Fünf Bereiche (unten am Handy, oben am Laptop). Jede Route zeigt eine Seite (section); data-thema blendet
     auf geteilten Seiten nur die Karten des Themas ein. Zurück folgt dem Verlauf, sonst geht es zur Übersicht. */
  const PAGES = { heute: renderHome, tagesform: renderTagesform, befinden: renderBefinden, erholung: renderErholung, schlaf: renderSchlaf, belastung: renderBelastung, einheiten: renderEinheiten, schwimmen: renderSchwimmen, rad: renderRad, laufen: renderLaufen, rennen: renderRennen, profil: renderProfil, methodik: renderMethodik, 'ohne-daten': () => {} };
  const ZUSATZ = {}; // Erweiterungen aus anderen Dateien: { seite: [fn] }
  const BEREICHE = ['coach', 'heute', 'training', 'rennen', 'gesundheit', 'wissen', 'tipps', 'profil']; // Version 20: Rennen als eigener Bereich · Version 59: Überblick und Tipps des Coaches
  const ROUTEN = {
    heute: { seite: 'heute', titel: 'Heute' },
    'heute/tagesform': { seite: 'tagesform', titel: 'Tune', sub: 'Wie bereit dein Körper heute ist', daten: true },
    'heute/woche': { seite: 'woche', titel: 'Wochenrückblick', sub: 'Was letzte Woche war – und was sich jetzt ändert' }, // Version 67: aus dem Bericht wird der Wochenrückblick (ablauf.js)
    training: { seite: 'training-hub', titel: 'Training', sub: 'Planen, trainieren, auswerten' },
    'training/plan': { seite: 'plan', titel: 'Trainingsplan', sub: 'Dein Weg zum Ziel – Woche für Woche' },
    'training/gym': { seite: 'gym', titel: 'Gym', sub: 'Programme, Muskeln oder dein eigenes Workout' }, // Version 27
    'training/flow': { seite: 'flow', titel: 'Pilates & Yoga', sub: 'Rumpf, Beweglichkeit und Entspannung' },
    'training/regeneration': { seite: 'regeneration', titel: 'Regeneration', sub: 'Gutes Training braucht gute Erholung' }, // Version 23
    'training/regeneration/routine': { seite: 'regeneration', titel: 'Relief-Routine', sub: 'Schritt für Schritt mit Timer', eltern: 'training/regeneration' },
    'training/schwimmen': { seite: 'schwimmen', titel: 'Schwimmen', sub: 'Tempo, Umfang, Technik und CSS', daten: true },
    'training/rad': { seite: 'rad', titel: 'Rad', sub: 'Leistungskurve, FTP und Effizienz', daten: true },
    'training/laufen': { seite: 'laufen', titel: 'Laufen', sub: 'Belastung, Schrittfrequenz und Effizienz', daten: true },
    'training/form': { seite: 'belastung', titel: 'Fitness & Form', sub: 'Dein Fitness-Konto, Belastungssprünge, Umfang und Intensität', daten: true }, // Version 67: eine Seite statt drei (Streichliste)
    'training/einheiten': { seite: 'einheiten', thema: 'check', titel: 'Einheiten-Check', sub: 'Hat jede Einheit ihren Zweck getroffen?', daten: true, eltern: 'training/buch' }, // Version 67: liegt im Trainingsbuch
    'training/fueling': { seite: 'einheiten', thema: 'fueling', titel: 'Fueling', sub: 'Kohlenhydrate pro Stunde in langen Einheiten', daten: true },
    'training/werkzeuge': { seite: 'werkzeuge', titel: 'Rechner', sub: 'Watt pro Kilo, Aerodynamik und TSS', reiter: 'profil', eltern: 'profil' }, // Version 67: Werkzeuge stehen im Profil
    'training/bibliothek': { seite: 'bibliothek', titel: 'Trainingskatalog', sub: 'Einheiten nach Ziel, Dauer und Stufe' }, // Version 20 · Version 70: aus der Bibliothek wird der Katalog
    'training/editor': { seite: 'editor', titel: 'Einheit bearbeiten', sub: '', eltern: 'training/plan' }, // Version 70 (bibliothek.js)
    'training/buch': { seite: 'buch', titel: 'Trainingsbuch', sub: 'Alle Einheiten mit Analyse', daten: true }, // Version 26
    'training/entwicklung': { seite: 'trends', titel: 'Deine Entwicklung', sub: 'Wie sich dein Körper anpasst' }, // Version 53: aus „Deine Trends“ (gesundheit/trends)
    // Version 20: alles rund ums Rennen im Bereich „Rennen“ (alte Links unter training/… zeigen per Alias hierher)
    rennen: { seite: 'rennen-hub', titel: 'Rennen', sub: 'Dein nächstes Ziel, deine Liga und jede Strecke' }, // Version 27: Karte unter rennen/finden
    'rennen/saison': { seite: 'saison', titel: 'Saison & Rennen', sub: 'Deine Rennen, Phasen und der Countdown' },
    'rennen/rechner': { seite: 'rennen', titel: 'Rennrechner', sub: 'Splits, Pacing und Verpflegung' },
    'rennen/ziele': { seite: 'ziele', titel: 'Zielzeiten', sub: 'Was du schaffen willst – und was dafür fehlt' }, // Version 62
    'rennen/renntag': { seite: 'renntag', titel: 'Renntag', sub: 'Race Card zum Ausdrucken und Packliste' },
    'rennen/schweiss': { seite: 'schweiss', titel: 'Schweißrate', sub: 'Wie viel du schwitzt – für Trinken und Verpflegung' },
    'rennen/plan': { seite: 'rennplan', titel: 'Rennplan', sub: 'Alle Rennen mit Phasen, diese Woche und deine Zonen' }, // Version 69 (jahr.js)
    gesundheit: { seite: 'gesundheit-hub', titel: 'Gesundheit', sub: 'Erholung, Schlaf und Körper' },
    'gesundheit/checkin': { seite: 'befinden', thema: 'checkin', titel: 'Check-in', sub: 'Fünf Fragen am Morgen – 20 Sekunden' },
    'gesundheit/hrv': { seite: 'erholung', thema: 'hrv', titel: 'HRV', sub: 'Herzfrequenzvariabilität und dein Normalbereich', daten: true },
    'gesundheit/puls': { seite: 'erholung', thema: 'puls', titel: 'Ruhepuls & Atmung', sub: 'Nachtwerte gegen deine Basis', daten: true },
    'gesundheit/schlaf': { seite: 'schlaf', titel: 'Schlaf', sub: 'Dauer, Phasen und Rhythmus', daten: true },
    'gesundheit/fitness': { seite: 'fitness', titel: 'Fitness-Alter', sub: 'Wie alt dein Herz-Kreislauf-System ist', daten: true },
    'gesundheit/koerper': { seite: 'befinden', thema: 'koerper', titel: 'Körper & Energie', sub: 'Gewicht, W/kg und Ernährung', daten: true },
    'gesundheit/aktivitaet': { seite: 'aktivitaet', titel: 'Schritte & Bewegung', sub: 'Alltagsbewegung und aktive Minuten', daten: true },
    'gesundheit/stress': { seite: 'stress', titel: 'Stress & Body Battery', sub: 'Anspannung und Energie über den Tag', daten: true },
    'gesundheit/zyklus': { seite: 'zyklus', titel: 'Zyklus', sub: 'Wo du stehst – und was das für Tune und Training heißt' }, // Version 63
    'gesundheit/protokoll': { seite: 'protokoll', titel: 'Heute notiert', sub: 'Trinken, Eiweiß, Koffein und dein Stack' },
    'gesundheit/ernaehrung': { seite: 'ernaehrung', titel: 'Ernährung', sub: 'Heute gegen deine Ziele, eintragen, Eiweiß der Woche' }, // Version 69 (jahr.js)
    wissen: { seite: 'wissen', titel: 'Wissen', sub: 'Begriffe und Fragen – einfach erklärt' },
    'wissen/methodik': { seite: 'methodik', titel: 'So rechnet Dreiklang', sub: 'Jede Kennzahl mit Formel und Studie' },
    'wissen/tutorial': { seite: 'tutorial', titel: 'Tutorial', sub: 'Jede Funktion erklärt – nach Anspruch sortiert' }, // Version 12
    'wissen/neu': { seite: 'neues', titel: 'Was ist neu', sub: 'Jede Version – und was sie dir bringt' }, // Version 64
    'wissen/quellen': { seite: 'quellen', titel: 'Quellenregister', sub: 'Alles, worauf sich Dreiklang beruft' }, // Version 22
    profil: { seite: 'profil-hub', titel: 'Profil', sub: 'Du, deine Werte und dein Konto' },
    'profil/ich': { seite: 'profil', thema: 'ich', titel: 'Über dich', sub: 'Fokus der App, Alter, Sportarten und Wissenslevel' },
    'profil/athlet': { seite: 'profil', thema: 'athlet', titel: 'Athletenprofil', sub: 'Gewicht, FTP, Zonen und Ziele' },
    'profil/garmin': { seite: 'profil', thema: 'garmin', titel: 'Garmin & Daten', sub: 'Abruf und Aktualisierung' },
    'profil/push': { seite: 'profil', thema: 'push', titel: 'Mitteilungen', sub: 'Morgens deine Einheit, nach dem Training „Wie lief’s?“' }, // Version 68: aus „Morgen-Push“ werden Mitteilungen
    'profil/darstellung': { seite: 'profil', thema: 'darstellung', titel: 'Darstellung', sub: 'Hell, dunkel oder wie dein Gerät' },
    'profil/bedienung': { seite: 'profil', thema: 'bedienung', titel: 'Bedienungshilfen', sub: 'Schriftgröße und weniger Text' }, // Version 19
    'profil/abend': { seite: 'profil', thema: 'abend', titel: 'Schlaf & Abend', sub: 'Bettgehzeit, Schlafenszeit, Tagesabschluss und wichtige Termine' }, // Version 19 · Termine: Version 67
    'profil/konto': { seite: 'profil', thema: 'konto', titel: 'Konto & Datenschutz', sub: 'Passwort, Garmin-Schlüssel, Daten' },
    'profil/teilen': { seite: 'profil', thema: 'teilen', titel: 'Dreiklang teilen', sub: 'Für Freunde und Trainingspartner' },
    'profil/quests': { seite: 'spiel-quests', titel: 'Quests', sub: 'Täglich und wöchentlich XP sammeln' },
    'profil/road': { seite: 'spiel-road', titel: 'Level & Trophäen', sub: 'Trophy Road, Stufen und besondere Leistungen' }, // Version 67: eine Seite statt zwei
    'profil/avatar': { seite: 'spiel-avatar', titel: 'Name & Foto', sub: 'So erscheinst du in Dreiklang' }, // Version 67: ohne Banner-, Rahmen- und Titelwahl
    // Version 59: Coach – „Coach“ im Profil des Athleten, dazu Überblick, Athleten und Tipps in der Coach-Ansicht
    'profil/coach': { seite: 'coach-teilen', titel: 'Coach', sub: 'Einladen, Freigaben und Tipps von deinem Coach' },
    'profil/partner': { seite: 'partner', titel: 'Partner', sub: 'Zeigt euch, wie es euch geht – du bestimmst, was' }, // Version 63
    'profil/jahr': { seite: 'jahr', titel: 'Dein Jahr 2027', sub: 'Erst deine Daten, dann 12 Fragen' }, // Version 69: Jahresgespräch (jahr.js)
    'profil/gedaechtnis': { seite: 'gedaechtnis', titel: 'Was Dreiklang über dich weiß', sub: 'Ziele, Regeln und Werte – mit Herkunft' },
    'profil/daten': { seite: 'daten', titel: 'Datenquellen', sub: 'Was Dreiklang von dir hat – und wie frisch es ist' },
    coach: { seite: 'coach', titel: 'Überblick', sub: 'Coach-Ansicht' },
    'coach/athleten': { seite: 'coach-athleten', titel: 'Deine Athleten', sub: 'Wechseln, hinzufügen, Betreuung beenden' },
    tipps: { seite: 'coach-tipps', titel: 'Tipps', sub: 'Was du schickst, sieht dein Athlet auf seiner Startseite' },
  };
  // alte Seiten-Namen und Links (Push, Lesezeichen) → neue Routen
  const ALIAS = { katalog: 'training/bibliothek', trainingskatalog: 'training/bibliothek', trainingsbibliothek: 'training/bibliothek', vorlagen: 'training/bibliothek', editor: 'training/editor', // Version 70
    jahr: 'profil/jahr', interview: 'profil/jahr', gedaechtnis: 'profil/gedaechtnis', datenquellen: 'profil/daten', ernaehrung: 'gesundheit/ernaehrung', makros: 'gesundheit/ernaehrung', rennplan: 'rennen/plan', // Version 69
    'heute/tag': 'heute', 'training/last': 'training/form', 'training/umfang': 'training/form', 'training/material': 'training', 'gesundheit/labor': 'gesundheit', 'gesundheit/einfluss': 'gesundheit', 'profil/trophaeen': 'profil/road', // Version 67: Streichliste – alte Links landen sinnvoll
    trainer: 'profil/coach', coaching: 'profil/coach', athleten: 'coach/athleten', cockpit: 'coach', 'gesundheit/trends': 'training/entwicklung', trends: 'training/entwicklung', entwicklung: 'training/entwicklung', buch: 'training/buch', trainingsbuch: 'training/buch', 'training/saison': 'rennen/saison', 'training/rechner': 'rennen/rechner', 'training/renntag': 'rennen/renntag', 'training/schweiss': 'rennen/schweiss', strecken: 'rennen', karte: 'rennen/finden', finden: 'rennen/finden', liga: 'rennen', programme: 'training/gym', eigen: 'training/gym/eigen', tutorial: 'wissen/tutorial', hilfe: 'wissen/tutorial', tour: 'wissen/tutorial', neu: 'wissen/neu', neues: 'wissen/neu', neuigkeiten: 'wissen/neu', whatsnew: 'wissen/neu', changelog: 'wissen/neu', rueckblick: 'heute/woche', befinden: 'gesundheit/checkin', erholung: 'gesundheit/hrv', schlaf: 'gesundheit/schlaf', fitness: 'gesundheit/fitness', belastung: 'training/form', einheiten: 'training/einheiten', schwimmen: 'training/schwimmen', rad: 'training/rad', leistung: 'training/rad', laufen: 'training/laufen', gym: 'training/gym', saison: 'rennen/saison', rennen: 'rennen', werkzeuge: 'training/werkzeuge', methodik: 'wissen/methodik', quellen: 'wissen/quellen', quellenregister: 'wissen/quellen', regeneration: 'training/regeneration', recovery: 'training/regeneration', tagesform: 'heute/tagesform', plan: 'training/plan', flow: 'training/flow', pilates: 'training/flow', yoga: 'training/flow', rennrechner: 'rennen/rechner', quests: 'profil/quests', xp: 'profil/quests', road: 'profil/road', trophyroad: 'profil/road', level: 'profil/road', trophaeen: 'profil/road', avatar: 'profil/avatar', profilbild: 'profil/avatar', schritte: 'gesundheit/aktivitaet', aktivitaet: 'gesundheit/aktivitaet', stress: 'gesundheit/stress', bodybattery: 'gesundheit/stress', tag: 'heute', woche: 'heute/woche', wochenrueckblick: 'heute/woche', bericht: 'heute/woche', berichte: 'heute/woche', monatsbericht: 'heute/woche', wochenbericht: 'heute/woche', protokoll: 'gesundheit/protokoll', notiert: 'gesundheit/protokoll', wasser: 'gesundheit/protokoll', labor: 'gesundheit', laborwerte: 'gesundheit', schweiss: 'rennen/schweiss', schweissrate: 'rennen/schweiss', material: 'training', kette: 'training', schuhe: 'training', renntag: 'rennen/renntag', racecard: 'rennen/renntag', packliste: 'rennen/renntag', routinen: 'training/flow', einfluss: 'gesundheit', muster: 'gesundheit', korrelation: 'gesundheit', bedienungshilfen: 'profil/bedienung', bedienung: 'profil/bedienung', schrift: 'profil/bedienung', schriftgroesse: 'profil/bedienung', abend: 'profil/abend', bettzeit: 'profil/abend', schlafenszeit: 'profil/abend', tagesabschluss: 'heute' };
  const ZUSATZ_ROUTEN = {}; // dynamische Routen aus Modulen: Präfix → fn(rest) → Routen-Info
  function routeInfo(r) {
    if (!r) return null;
    let R = ROUTEN[r];
    if (!R) { const i = r.lastIndexOf('/'), pre = i > 0 ? r.slice(0, i) : null; if (pre && ZUSATZ_ROUTEN[pre]) R = ZUSATZ_ROUTEN[pre](r.slice(i + 1)); }
    if (!R) return null;
    const bereich = r.split('/')[0], ober = OBER[bereich];
    // Version 66: drei Reiter – Heute, Training, Gesundheit. „Rennen“ liegt unter Training, „Wissen“ im Profil: beide sind
    // keine oberste Ebene mehr, „Zurück“ führt von dort zu ihrem Reiter. reiter = welcher Knopf unten markiert ist.
    return Object.assign({ id: r, bereich, reiter: ober || bereich, oben: r === bereich && !ober, eltern: r === bereich && ober ? ober : bereich }, R);
  }
  const OBER = { rennen: 'training', wissen: 'profil' };
  /* Version 59: Coach-Ansicht – der Coach sieht Überblick und Tipps, dazu Training, Rennen, Gesundheit und Wissen seines Athleten
     (nur ansehen); von Heute die Tune-Seite und den Bericht, vom Profil nur sein eigenes Konto, Darstellung und Bedienung.
     Der Athlet sieht die Seiten des Coaches nicht. */
  const COACH_SEITEN = new Set(['heute/tagesform', 'heute/woche', 'profil', 'profil/konto', 'profil/darstellung', 'profil/bedienung']);
  const coachAn = () => !!(A().coach && A().coach.an());
  function rolleErlaubt(r) {
    const b = String(r || '').split('/')[0];
    if (coachAn()) return ['coach', 'tipps', 'training', 'rennen', 'gesundheit', 'wissen'].includes(b) || COACH_SEITEN.has(r);
    return b !== 'coach' && b !== 'tipps';
  }
  const rolleZiel = (r) => (rolleErlaubt(r) ? r : coachAn() ? 'coach' : 'heute');
  const normal = (r) => { r = String(r || '').replace(/^#/, ''); if (!r) r = 'heute'; r = ALIAS[r] || r; return rolleZiel(routeInfo(r) ? r : 'heute'); };
  const SPORT_STANDARD = ['schwimmen', 'rad', 'laufen', 'gym'];
  function sportarten() { const a = (rowsOf('athlet') || [])[0]; return a && Array.isArray(a.sportarten) && a.sportarten.length ? a.sportarten : SPORT_STANDARD; }
  const START = location.hash; // Startlink merken: Module melden ihre Routen erst später an
  let route = normal(START), navigiert = false;
  const sichtbar = (R) => (R.daten && A().state.ohne ? 'ohne-daten' : R.seite);
  let tab = routeInfo(route).seite; // die gerade sichtbare Seite (section)
  const scrollMerk = new Map();
  let kontoUid;
  function kontoWechsel() {
    const uid = A().konto().uid || null;
    if (uid === kontoUid) return;
    if (kontoUid) woVerlauf = []; // Version 47: „Zuletzt“ in der Suche gehört zum Konto
    kontoUid = uid;
    RR.st = null; RR.built = null;
    CH.offen = null; CH.serien.clear(); CH.laden.clear();
    ckDate = null; ck = null;
    PU.abo = undefined; PU.server = null; PU.gemeldet = false;
    if (PU.built && uid) { puRender(); puLaden(); }
    ringAnimated = false;
  }
  function render() {
    kontoWechsel();
    const ziel = rolleZiel(route); // Version 59: Ansicht gewechselt (Athlet ↔ Coach) – auf eine Seite, die es dort gibt
    if (ziel !== route) { route = ziel; try { history.replaceState({ tf: 1, r: ziel, t: 0, von: null }, '', '#' + ziel); } catch (err) { /* egal */ } mark_nav(); window.scrollTo(0, 0); }
    applyTheme();
    const R = routeInfo(route), neu = sichtbar(R);
    if (neu !== tab) { tab = neu; mark_nav(); }
    const halt = stelleMerken(); // Version 70: Die Seite springt beim Neuzeichnen nicht mehr
    fill($('#kopf'));
    try { if (PAGES[tab]) PAGES[tab](); } catch (err) { setTimeout(() => { throw err; }); }
    (ZUSATZ[tab] || []).forEach((f) => { try { f(); } catch (err) { setTimeout(() => { throw err; }); } });
    (ZUSATZ['*'] || []).forEach((f) => { try { f(tab); } catch (err) { setTimeout(() => { throw err; }); } }); // für alle Seiten, z. B. Begriffe erklären
    if (halt) halt();
    gezeichnet = A().state.status;
    titelBald(); // Version 67: Titel kann sich geändert haben
  }
  /* ---------- Version 70: Neuzeichnen, ohne dir etwas unter dem Finger wegzuziehen ----------
     Viele Karten bauen sich bei neuen Daten komplett neu auf. Drei Dinge gingen dabei schief: Die Seite sprang (beim
     Leeren wird sie kurz kürzer, der Browser schiebt sie nach oben), ein Klick ging verloren, wenn der Knopf zwischen
     Drücken und Loslassen ersetzt wurde, und ein halb ausgefülltes Feld war leer.
     · stelleMerken(): Während des Zeichnens behält die Seite ihre Höhe. Danach steht die Karte, die oben im Bild war,
       wieder an derselben Stelle.
     · zeichnenRuhig(): Neue Daten aus dem Hintergrund warten, bis kein Finger mehr auf dem Bildschirm liegt, das
       Scrollen steht und kein Feld halb ausgefüllt ist (höchstens 3 Sekunden, beim Ausfüllen 60).
     · Klick-Rettung (unten): Wurde das gedrückte Element ersetzt, bekommt sein Nachfolger den Klick. */
  let gezeichnet = null;
  const finger = { unten: false, seit: 0, los: 0, scroll: 0, getippt: null, ab: 0, t: null };
  const uhrMs = () => performance.now();
  window.addEventListener('pointerdown', () => { finger.unten = true; finger.seit = uhrMs(); }, { capture: true, passive: true });
  ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { finger.unten = false; finger.los = uhrMs(); }, { capture: true, passive: true }));
  window.addEventListener('scroll', () => { finger.scroll = uhrMs(); }, { capture: true, passive: true });
  document.addEventListener('input', (e) => { finger.getippt = e.target; }, true);
  document.addEventListener('focusout', () => { finger.getippt = null; }, true);
  function stelleMerken() {
    const sec = document.getElementById(tab), y = window.scrollY;
    if (!sec || sec.hidden || y < 4) return null;
    const h = sec.offsetHeight; if (!h) return null;
    const karte = $$('.tf-card[id]', sec).find((c) => { const r = c.getBoundingClientRect(); return r.height > 0 && r.bottom > 80; }), oben = karte ? karte.getBoundingClientRect().top : null, von = route;
    sec.style.minHeight = h + 'px';
    const setzen = () => {
      if (route !== von) return;
      const jetzt = karte ? document.getElementById(karte.id) : null, r = jetzt && jetzt.getClientRects().length ? jetzt.getBoundingClientRect() : null;
      const ziel = r && oben != null && oben > -r.height ? window.scrollY + (r.top - oben) : y;
      if (Math.abs(window.scrollY - ziel) > 1) window.scrollTo(0, ziel);
    };
    return () => {
      sec.style.minHeight = ''; setzen();
      // Version 70.1: Einige Diagramme entstehen erst im nächsten Bild (sie brauchen die Breite ihrer Karte) und schoben dann alles darunter um bis zu 250 px weiter
      const nach = () => { if (!finger.unten) setzen(); };
      requestAnimationFrame(() => { nach(); requestAnimationFrame(nach); });
    };
  }
  function zeichnenRuhig(hintergrund) {
    const j = uhrMs(), feld = finger.getippt, offen = !!(hintergrund && feld && feld.isConnected && feld === document.activeElement && /^(INPUT|TEXTAREA)$/.test(feld.tagName) && !/^(checkbox|radio|range|button)$/.test(feld.type || ''));
    const stoert = gezeichnet === 'ok' && A().state.status === 'ok' && ((finger.unten && j - finger.seit < 2500) || j - finger.los < 80 || j - finger.scroll < 140 || offen);
    clearTimeout(finger.t);
    if (stoert) {
      if (!finger.ab) finger.ab = j;
      if (j - finger.ab < (offen ? 60000 : 3000)) { finger.t = setTimeout(() => zeichnenRuhig(hintergrund), 90); return; }
    }
    finger.ab = 0; render();
  }
  // Version 70.1: Diagramme sind so breit gezeichnet wie ihre Karte. Drehst du das Handy oder ziehst am Laptop das Fenster, zeichnet
  // Dreiklang sie neu – vorher blieb ihre Schrift bis zum nächsten Seitenwechsel halb (5 px) oder doppelt so groß
  { let breite = window.innerWidth, t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (Math.abs(window.innerWidth - breite) < 24) return; breite = window.innerWidth; if (gezeichnet) zeichnenRuhig(true); }, 250); }, { passive: true }); }
  // Klick-Rettung: Verlässt du ein geändertes Feld, indem du auf einen Knopf tippst, zeichnet das Feld seine Karte neu – mitten
  // im Klick. Der Browser verwirft ihn dann, weil das gedrückte Element nicht mehr da ist. Sein Nachfolger bekommt ihn nun.
  (function klickRettung() {
    const WAS = 'button, a[href], summary, label, select, input, textarea, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="option"]';
    const zeichen = (e) => [e.tagName, e.id, e.getAttribute('aria-label') || '', e.getAttribute('name') || '', e.getAttribute('type') || '', (e.textContent || '').trim().slice(0, 80)].join('|');
    let d = null;
    window.addEventListener('mousedown', (ev) => {
      const e = ev.button === 0 && ev.target && ev.target.closest ? ev.target.closest(WAS) : null;
      d = e ? { e, x: ev.clientX, y: ev.clientY, z: zeichen(e), k: String(e.className), klick: false } : null;
    }, true);
    window.addEventListener('click', () => { if (d) d.klick = true; }, true);
    window.addEventListener('mouseup', (ev) => {
      const a = d; if (!a || a.e.isConnected || Math.hypot(ev.clientX - a.x, ev.clientY - a.y) > 12) return;
      setTimeout(() => { if (!a.klick) { const n = nachfolger(a); if (n) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName) && !/^(checkbox|radio|button|submit)$/.test(n.type || '')) n.focus(); else n.click(); } } }, 0);
    }, true);
    function nachfolger(a) {
      if (a.e.id) { const n = document.getElementById(a.e.id); if (n && !n.disabled) return n; }
      const nah = (n) => { const r = n.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - a.x, r.top + r.height / 2 - a.y); };
      const L = Array.from(document.querySelectorAll(a.e.tagName)).filter((n) => !n.disabled && n.getClientRects().length && zeichen(n) === a.z).sort((x, y) => nah(x) - nah(y));
      if (L.length && (L.length === 1 || nah(L[0]) < 160)) return L[0];
      const p = document.elementFromPoint(a.x, a.y), q = p && p.closest(WAS); // gleiche Stelle, gleiche Art – nur die Beschriftung hat sich geändert
      return q && q.tagName === a.e.tagName && String(q.className) === a.k ? q : null;
    }
  })();
  /* Version 70: „Zurück“ (Geste oder Taste) schließt zuerst, was über der Seite liegt – Blatt, Suche, Frage, Übungsansicht.
     Vorher wechselte die Seite darunter, die Schicht blieb liegen und hielt das Scrollen fest. */
  let hier = null; // Eintrag der sichtbaren Seite im Verlauf
  function schichtOffen() {
    const sh = document.getElementById('sheet');
    return document.querySelector('.tf-frage:not(.tf-frage-zu), .tf-wo, .tf-fp, .tf-tour, .tf-feier:not(.weg)') || (sh && !sh.hidden ? sh : null);
  }
  function schichtZu() {
    const s = schichtOffen(); if (!s) return false;
    if (frageOffen) frageOffen(false);
    else if (woZu) woZu();
    else if (s.id === 'sheet' && window.tfWissen) window.tfWissen.schliessen();
    else (s.querySelector('button') || s).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return true;
  }
  function mark_nav() {
    const R = routeInfo(route);
    if (history.state && history.state.tf && history.state.r === route) hier = history.state; // Version 70
    tab = sichtbar(R);
    root.dataset.route = R.id; root.dataset.bereich = R.bereich; root.dataset.ebene = R.id === 'heute' ? 'start' : R.oben ? 'bereich' : 'detail';
    root.dataset.group = R.bereich; // ältere Stilregeln
    $$('.tf-page').forEach((pg) => { pg.hidden = pg.id !== tab; });
    const sec = document.getElementById(tab);
    if (sec) $$('[data-thema]', sec).forEach((e) => e.classList.toggle('tf-aus', !!R.thema && !e.dataset.thema.split(' ').includes(R.thema)));
    $$('#bottom-nav button, #gruppen button').forEach((b) => { if (b.dataset.group === R.reiter) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const ich = $('#ich-knopf'); if (ich) { if (R.reiter === 'profil') ich.setAttribute('aria-current', 'page'); else ich.removeAttribute('aria-current'); } // Version 12: Profil als Bild oben rechts
    const start = R.id === 'heute';
    $('#navkopf').hidden = start;
    const z = $('#zurueck'); z.hidden = R.oben;
    { const ot = $('#oben-titel'); if (ot) ot.textContent = R.titel; } // Version 67: auch „Heute“ – der kleine Titel erscheint, sobald der große in die Leiste wandert
    if (!R.oben) { // Version 42 (aus V40): Screenreader hören, wohin es zurückgeht
      const st = history.state, von = st && st.tf && st.t > 0 && st.von ? routeInfo(st.von) : null, ziel = von || routeInfo(R.eltern);
      $('#zurueck-text').textContent = ziel.id === 'heute' ? 'Heute' : ziel.titel;
      z.setAttribute('aria-label', 'Zurück zu ' + ziel.titel);
    }
    if (!start) {
      $('#nav-titel').textContent = R.titel;
      $('#nav-sub').textContent = R.sub || '';
      { const q = $('#nav-quelle'), t = q && window.tfJahr && window.tfJahr.quelleSeite ? window.tfJahr.quelleSeite(R) : ''; if (q) { q.textContent = t || ''; q.hidden = !t; } } // Version 69: „Garmin [Gerät]“
      $('#nav-aktion').replaceChildren();
    }
    document.title = start ? 'Dreiklang' : R.titel + ' · Dreiklang';
  }
  function zeigeRoute(ziel, art) { // art: vor · zurueck · tab · start
    ziel = rolleZiel(ziel); // Version 59: „Zurück“ führt in der Coach-Ansicht nicht nach Heute
    const R = routeInfo(ziel); if (!R) return false;
    navigiert = true;
    if (route !== ziel) scrollMerk.set(route, window.scrollY);
    route = ziel; woMerken(ziel);
    mark_nav();
    render();
    if (art === 'zurueck') window.scrollTo(0, scrollMerk.get(ziel) || 0); else if (art !== 'start') window.scrollTo(0, 0);
    const pg = document.getElementById(tab);
    if (pg && art !== 'start') { pg.classList.remove('tf-rein', 'tf-raus', 'tf-page-in'); void pg.offsetWidth; pg.classList.add(art === 'vor' ? 'tf-rein' : art === 'zurueck' ? 'tf-raus' : 'tf-page-in'); }
    const nk = $('#navkopf'); if (nk && !nk.hidden && art !== 'start') { nk.classList.remove('tf-page-in'); void nk.offsetWidth; nk.classList.add('tf-page-in'); }
    huelle.klein = false; huelle.y = window.scrollY; { const nav = document.getElementById('bottom-nav'); if (nav) nav.classList.remove('tf-klein'); } // Version 67: neue Seite – Reiter ganz da
    titelBald();
    return true;
  }
  function geh(ziel, opt) {
    opt = opt || {};
    ziel = normal(ziel);
    const R = routeInfo(ziel);
    if (ziel === route) { if (!opt.still) window.scrollTo({ top: 0, behavior: 'smooth' }); render(); return; }
    const st = history.state && history.state.tf ? history.state : { t: 0 };
    const t = opt.tab || R.oben ? 0 : (st.t || 0) + 1;
    const e = { tf: 1, r: ziel, t, von: opt.tab ? null : route };
    try { if (opt.ersetzen) history.replaceState(e, '', '#' + ziel); else history.pushState(e, '', '#' + ziel); } catch (err) { /* z. B. in Vorschauen */ }
    zeigeRoute(ziel, opt.tab ? 'tab' : 'vor');
  }
  function zurueck() {
    const st = history.state;
    if (st && st.tf && st.t > 0 && st.von) { history.back(); return; }
    const R = routeInfo(route), ziel = R.eltern;
    try { history.replaceState({ tf: 1, r: ziel, t: 0, von: null }, '', '#' + ziel); } catch (err) { /* egal */ }
    zeigeRoute(ziel, 'zurueck');
  }
  function vonAussen() { // Zurück/Vor im Browser, Links mit #…, Mitteilungen
    const st = history.state, ziel = normal(st && st.tf ? st.r : location.hash);
    if (ziel === route) return;
    if (st && st.tf && schichtZu()) { try { history.pushState(hier || { tf: 1, r: route, t: 0, von: null }, '', '#' + route); } catch (err) { /* egal */ } return; } // Version 70
    if (st && st.tf) { zeigeRoute(ziel, 'zurueck'); return; }
    try { history.replaceState({ tf: 1, r: ziel, t: routeInfo(ziel).oben ? 0 : 1, von: route }, '', '#' + ziel); } catch (err) { /* egal */ }
    zeigeRoute(ziel, 'vor');
  }
  window.addEventListener('popstate', vonAussen);
  // Wischen vom linken Rand: eine Ebene zurück – nur in der installierten App, im Browser übernimmt das der Browser selbst
  const alsApp = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (alsApp) {
    let sx = null, sy = 0, st = 0;
    window.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t && t.clientX < 24 && !routeInfo(route).oben && !document.body.classList.contains('tf-sheet-offen')) { sx = t.clientX; sy = t.clientY; st = Date.now(); } else sx = null; }, { passive: true });
    window.addEventListener('touchend', (e) => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy); sx = null; if (dx > 70 && dy < 60 && Date.now() - st < 800) zurueck(); }, { passive: true });
  }
  window.addEventListener('hashchange', vonAussen);
  // Version 42: „Zum Inhalt springen“ ohne Hash – sonst hält der Router #hauptinhalt für eine Seite und springt nach Heute
  const sprung = document.querySelector('.tf-sprung');
  if (sprung) sprung.addEventListener('click', (e) => { e.preventDefault(); const m = document.getElementById('hauptinhalt'); if (m) m.focus(); });
  $('#zurueck').addEventListener('click', zurueck);
  { const ich = $('#ich-knopf'); if (ich) ich.addEventListener('click', () => { if (route === 'profil') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } geh('profil', { tab: true }); }); }
  $$('#bottom-nav button, #gruppen button').forEach((b) => b.addEventListener('click', () => {
    const g = b.dataset.group;
    if (route === g) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    geh(g, { tab: true }); // Version 66: ein Reiter führt immer zu seiner Übersicht – nicht zur zuletzt offenen Seite
  }));
  // Schnittstelle für die Seitenmodule (seiten.js, hubs.js, plan.js, gym.js, flow.js, wissen.js)
  /* ---------- Version 68: Rückfrage wie auf dem iPhone ----------
     Statt „Noch einmal tippen“ ein Aktionsblatt: auf dem Telefon unten (Frage, Aktion, darunter „Abbrechen“), ab 700 px als
     Hinweisfenster in der Mitte. Destruktives in Rot, „Abbrechen“ hat dann den Fokus. Escape, Tippen auf den Hintergrund und
     „Abbrechen“ heißen nein. → Promise<true | false> */
  let frageOffen = null;
  function frage(o) {
    o = o || {};
    if (frageOffen) frageOffen(false);
    return new Promise((fertig) => {
      const vorher = document.activeElement, id = 'tf-frage-' + Date.now().toString(36);
      const ja = el('button', { type: 'button', class: 'tf-frage-b tf-frage-ja' + (o.gefahr ? ' tf-frage-rot' : ''), 'data-antwort': 'ja' }, o.ja || 'OK');
      const nein = el('button', { type: 'button', class: 'tf-frage-b tf-frage-nein', 'data-antwort': 'nein' }, o.nein || 'Abbrechen');
      const box = el('div', { class: 'tf-frage-box', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': id + '-t', 'aria-describedby': o.text ? id + '-x' : null },
        el('div', { class: 'tf-frage-gruppe' }, el('div', { class: 'tf-frage-kopf' }, el('b', { id: id + '-t', text: o.titel || 'Sicher?' }), o.text ? el('p', { id: id + '-x', text: o.text }) : null), ja), nein);
      const hg = el('div', { class: 'tf-frage-bg' }), w = el('div', { class: 'tf-frage', id: 'tf-frage' }, hg, box);
      let zu = false;
      const ende = (antwort) => {
        if (zu) return; zu = true; frageOffen = null;
        document.removeEventListener('keydown', taste, true);
        w.classList.add('tf-frage-zu');
        setTimeout(() => w.remove(), window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
        if (vorher && vorher.focus && vorher.isConnected) vorher.focus({ preventScroll: true });
        fertig(antwort);
      };
      const taste = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ende(false); return; }
        if (e.key === 'Tab') { const B = [ja, nein], i = B.indexOf(document.activeElement); e.preventDefault(); B[(i + (e.shiftKey ? B.length - 1 : 1)) % B.length].focus(); }
      };
      ja.addEventListener('click', () => ende(true)); nein.addEventListener('click', () => ende(false)); hg.addEventListener('click', () => ende(false));
      document.addEventListener('keydown', taste, true);
      frageOffen = ende;
      (document.getElementById('tf') || document.body).appendChild(w); // im App-Rahmen: Farben und Schrift wie überall
      (o.gefahr ? nein : ja).focus({ preventScroll: true });
    });
  }

  window.tfApp = {
    ui: { $, $$, el, svg, nf, zt, iso, toDay, fmtDay, hm, hms, hmin, mmss, kurz, minLab, parseTime, zielZeit, zeitBsp, col, clear, failed, emptyNote, tip, plot, line, band, dots, endDot, refLine, roundTop, hoverTime, hoverBands, gapShade, breaks, table, fill, mark, kv, segButtons, setMsg, insights, info, rowsOf, failedAny, params, heute, windowRows, rangeButtons, median, localDate, monday, kwOf, DAY, AMPEL, WTAG, MON, ring, skala, skalaMini, zeile, svgIco, formText, wischen, warum, frage },
    seite(id, fn) { PAGES[id] = fn; if (tab === id && dash.data && info('athlet').status === 'ok') render(); },
    zusatz(id, fn) { (ZUSATZ[id] = ZUSATZ[id] || []).push(fn); },
    routen(prefix, fn) {
      ZUSATZ_ROUTEN[prefix] = fn;
      const r = normal(START);
      if (!navigiert && r !== route) { route = r; try { history.replaceState({ tf: 1, r, t: 0, von: null }, '', '#' + r); } catch (err) { /* egal */ } mark_nav(); }
    },
    zeige: (t, opt) => geh(t, opt),
    checkinFuer: (d) => { ckDate = d; ck = null; geh('gesundheit/checkin'); }, // Version 11: „Für gestern nachtragen“
    tuneLage, qualitaet, tuneSicherheit, // Version 29: für Empfehlung und Bericht
    geh: (t, opt) => geh(t, opt),
    zurueck,
    route: () => route,
    routeInfo, rolleErlaubt, // Version 59
    kopf(o) { if (o.titel != null) { $('#nav-titel').textContent = o.titel; const ot = $('#oben-titel'); if (ot) ot.textContent = o.titel; titelBald(); } if (o.sub != null) $('#nav-sub').textContent = o.sub; if (o.aktion !== undefined) $('#nav-aktion').replaceChildren(...(o.aktion ? [o.aktion] : [])); },
    tab: () => tab,
    neu: () => render(),
    sportarten,
    ohne: () => !!A().state.ohne,
    rr: () => ({ vAt, rrBike, rrRun }),
    wohin: () => woOeffnen(), woSuchen: (q) => woSuchen(q), // Version 47: Suche über alle Seiten
    farben: { korridor: KORR, korridorKurz: KORR_KURZ, disziplin: DISZ_FARBE },
    // Rennrechner auf eine Distanz stellen und öffnen (aus der Saison)
    rrWahl(sport, dist, ziel) {
      const a = (rowsOf('athlet') || [])[0]; if (!a || !tfDistanz(sport, dist)) return;
      if (!RR.st) rrInit(a);
      RR.st.sport = sport; RR.st.dist[sport] = dist; RR.built = null;
      if (ziel) { const s = rrCur(); delete s.ziel_s; delete s.ziel_du; const Z = rrZiel(s, rrItem(), a, 0); if (!Z || Z.s !== ziel) Object.assign(s, { ziel_s: ziel, ziel_du: 1 }); } // gilt sie schon aus der Saison, bleibt es dabei – dann zieht eine spätere Änderung mit
      rrSave(); geh('rennen/rechner');
    },
    // Für die Race Card: die aktuelle Auswahl im Rennrechner mit Splits, Rad-Leistung, Lauftempo und Verpflegung
    rrKarte() {
      const a = (rowsOf('athlet') || [])[0]; if (!a) return null;
      if (!RR.st) rrInit(a);
      const item = rrItem(), g = rrLegs(item), s = Object.assign({}, rrCur()), ph = rrPhys(a, s), ftp = ftpOf(s.ftp_q, a) || a.ftp_ref_w;
      if (g.bike && s.watt == null) s.watt = istPlan(item) ? rrWattFor(a.ziel_rad_min * 60, s, ph, g.bike.km) : Math.round(a.ftp_ref_w * mitteB(bandOf(g.bike, a)));
      const T = {}; let bkr = null, rnr = null, rn1 = null;
      if (g.swim) T.swim = s.swim_s;
      if (g.bike) { bkr = rrBike(s.watt, s, ph, g.bike.km); T.bike = bkr.t; }
      if (g.run1) { rn1 = rrRun(s, g.run1.km, 'run1_pace'); T.run1 = rn1.t; }
      if (g.run) { rnr = rrRun(s, g.run.km); T.run = rnr.t; }
      const legs = item.legs.map((l) => ({ typ: l.typ, km: l.km, run1: l === g.run1, t: l.typ === 'swim' ? T.swim : l.typ === 'bike' ? T.bike : l.typ === 'run' ? (l === g.run1 ? T.run1 : T.run) : s[l.typ + '_s'] || 0 }));
      const total = legs.reduce((x, l) => x + (l.t || 0), 0);
      const Zz = rrZiel(s, item, a, total); s.ziel_s = Zz ? Zz.s : null; // Version 70.1: Die Race Card zeigte das Ziel erst, wenn der Rennrechner schon offen war
      const fuel = total >= 75 * 60 && (g.bike || g.run) ? rrFuelDaten(a, s, item, g, T) : null;
      return { item, s, a, g, legs, total, ftp, bkr, rnr, rn1, fuel, sw: fuSchweiss(s), bikeBand: g.bike ? bandOf(g.bike, a) : null, runRef: g.run ? refPace(g.run, a) : null, runRefName: g.run ? refName(g.run) : null };
    },
    // Zeiten und Intensitäten je Abschnitt mit den Einstellungen aus dem Rennrechner (für den TSS-Planer)
    rrSplits(sport, dist) {
      const a = (rowsOf('athlet') || [])[0], item = tfDistanz(sport, dist); if (!a || !item) return null;
      if (!RR.st) rrInit(a);
      const k = sport + '_' + dist, eigen = !!RR.st.w[k], s = Object.assign({}, RR.st.w[k] || rrDefaults(a, item, 'daten')), g = rrLegs(item), ph = rrPhys(a, s);
      if (g.bike && s.watt == null) s.watt = istPlan(item) ? rrWattFor(a.ziel_rad_min * 60, s, ph, g.bike.km) : Math.round(a.ftp_ref_w * mitteB(bandOf(g.bike, a)));
      const legs = item.legs.map((l) => {
        if (l.typ === 'swim') return { typ: 'swim', km: l.km, t: s.swim_s, pace: s.swim_s / (l.km * 10) };
        if (l.typ === 'bike') { const r = rrBike(s.watt, s, ph, l.km); return { typ: 'bike', km: l.km, t: r.t, np: r.np, avg: r.avg }; }
        if (l.typ === 'run') { const r = l === g.run1 ? rrRun(s, l.km, 'run1_pace') : rrRun(s, l.km); return { typ: 'run', km: l.km, t: r.t, pace: r.avg, ref: l.ref }; }
        return { typ: l.typ, t: s[l.typ + '_s'] || 0 };
      });
      return { legs, ftp: ftpOf(s.ftp_q, a) || a.ftp_ref_w, eigen };
    },
    // Version 16: Rennzeit, die zu bestimmten Leistungswerten passt (Leistungsprognose im Plan). Strecke, CdA, Höhenmeter,
    // Wechsel und Einbruch wie im Rennrechner; Watt, Schwimm- und Lauftempo aus den Werten – Mitte des Intensitätsbands
    // der Distanz, wie die Vorlage „Aus deinen Daten“.
    rrPrognose(sport, dist, werte, mitTeilen) { // Version 56: mitTeilen → { gesamt, teile: [{ id, s }] }
      const a0 = (rowsOf('athlet') || [])[0], item = tfDistanz(sport, dist); if (!a0 || !item) return null;
      if (!RR.st) rrInit(a0);
      const a = Object.assign({}, a0, werte || {}), g = rrLegs(item), k = sport + '_' + dist;
      const s = Object.assign({}, RR.st.w[k] || rrDefaults(a0, item, 'daten')), d = rrDefaults(a, item, 'daten'), ph = rrPhys(a, s);
      ['swim_s', 'watt', 'run_pace', 'run1_pace'].forEach((f) => { if (d[f] != null) s[f] = d[f]; });
      const teile = item.legs.map((l) => ({ id: l.typ === 'run' && l === g.run1 ? 'run1' : l.typ, s: l.typ === 'swim' ? +s.swim_s || 0 : l.typ === 'bike' ? rrBike(s.watt, s, ph, l.km).t : l.typ === 'run' ? rrRun(s, l.km, l === g.run1 ? 'run1_pace' : undefined).t : +s[l.typ + '_s'] || 0 }));
      const t = teile.reduce((x, l) => x + l.s, 0);
      if (!(isFinite(t) && t > 0)) return null;
      return mitTeilen ? { gesamt: Math.round(t), teile } : Math.round(t);
    },
  };
  /* =====================================================================
     Version 47: „Wohin?“ – ein Feld für alles. Jede Seite, jeder Begriff aus dem Wissen, deine Rennen und die Strecken.
     Ohne Eingabe steht die ganze App als Karte da (wo du bist, zuletzt besucht, alle Bereiche) – damit sich niemand verliert.
     Öffnen: Lupe oben rechts, Taste „/“ oder Strg/⌘ + K. Pfeiltasten wählen, Enter öffnet, Esc schließt.
     ===================================================================== */
  const WO_NAME = { heute: 'Heute', training: 'Training', rennen: 'Rennen', gesundheit: 'Gesundheit', wissen: 'Wissen', profil: 'Profil', coach: 'Überblick', tipps: 'Tipps' };
  const WO_ICON = { heute: 'i-ring', training: 'i-bolt', rennen: 'i-flag', gesundheit: 'i-heart', wissen: 'i-book', profil: 'i-user' };
  const WO_EXTRA = ['rennen/finden', 'training/gym/workout', 'training/gym/uebungen', 'training/gym/eigen', 'training/flow/uebungen'];
  const WO_WORT = { 'heute/tagesform': 'readiness bereitschaft erholt', 'heute/woche': 'rueckblick wochenrueckblick bericht woche aenderungen montag', 'training/plan': 'woche einheiten periodisierung bearbeiten warum info regler anpassen haerter laenger leichter auslassen ausgleich', 'training/gym': 'kraft krafttraining workout saetze gewichte hanteln studio', 'training/gym/workout': 'saetze wiederholungen abschliessen', 'training/flow': 'dehnen stretching mobility atmen atmung beweglichkeit', 'training/regeneration': 'muskelkater verspannt relief',
    'training/form': 'ctl atl tsb pmc acwr belastungsspruenge umfang intensitaet monotonie verteilung', 'training/einheiten': 'analyse aufzeichnung zweck', 'training/werkzeuge': 'cda aero rechner', 'training/buch': 'historie verlauf kilometer intervalle splits abschnitte steigung erkenntnisse fitness konto', 'training/laufen': 'lauftechnik schrittfrequenz kadenz bodenkontakt technik schwerpunkt laufstil', 'rennen/ziele': 'zielzeit bestzeit 5k 10k halbmarathon marathon ironman sprint luecke hebel sub', 'training/entwicklung': 'trends fortschritt anpassung herzschlaege laufoekonomie effizienz ruhepuls vergleich', rennen: 'wettkampf wettkaempfe ziel liga', 'rennen/saison': 'wettkampf kalender eintragen', 'rennen/rechner': 'pacing splits zielzeit prognose', 'rennen/renntag': 'checkliste drucken', 'rennen/finden': 'karte strecken ironman challenge marathon',
    'gesundheit/schlaf': 'tiefschlaf rem einschlafen', 'gesundheit/hrv': 'herzfrequenzvariabilitaet', 'gesundheit/koerper': 'gewicht ernaehrung kalorien', 'gesundheit/checkin': 'stimmung muskelkater morgen', 'profil/garmin': 'sync abruf aktualisieren uhr schluessel', 'profil/darstellung': 'dunkel hell dark farben stil glass calm editorial night kinetic hintergrund foto', 'profil/konto': 'passwort abmelden loeschen export', 'profil/athlet': 'ftp css schwellen zonen', 'profil/push': 'mitteilung benachrichtigung morgen push wie lief nach dem training', 'wissen/tutorial': 'hilfe anleitung tour',
    coach: 'trainer cockpit athlet auswertung', 'coach/athleten': 'trainer athlet wechseln betreuung', tipps: 'nachricht rat feedback trainer', 'profil/coach': 'trainer einladen freigabe teilen',
    'gesundheit/zyklus': 'periode menstruation regel tage pms eisprung pille verhuetung zyklustag', 'profil/partner': 'freund freundin partnerin teilen like kommentar verbinden einladen sozial',
    'wissen/neu': 'neuerungen neuigkeiten update updates version changelog aenderungen whats new neue funktionen',
    'profil/jahr': 'interview jahresgespraech gespraech ziele 2027 fragen checkliste stil look', 'profil/gedaechtnis': 'gedaechtnis memory regeln was weiss dreiklang notizen', 'profil/daten': 'datenquellen geraete garmin quellen verbunden aktuell',
    'gesundheit/ernaehrung': 'makros eiweiss protein kohlenhydrate fett kalorien kcal mahlzeit essen', 'rennen/plan': 'rennplan saison phasen zonen woche zeitstrahl',
    'profil/abend': 'bettzeit schlafenszeit wecker termin klausur pruefung praesentation wichtiger tag', 'profil/road': 'trophaeen abzeichen auszeichnungen level stufe', 'profil/avatar': 'profilbild foto bild banner rahmen titel name', // Version 67
    'training/bibliothek': 'einheiten erklaert wozu bibliothek vorlagen intervalle dauerlauf long run schwelle cruise vo2max fahrtspiel sweet spot over under kadenz css technik pyramide drucken eigene einheit', 'training/editor': 'einheit bauen aendern bloecke pausen wiederholungen', 'rennen/schweiss': 'schwitzen trinken wiegen schweissrate', 'training/fueling': 'kohlenhydrate gel riegel verpflegung g/h' }; // Version 60: Suche in der Coach-Ansicht
  const woNorm = (t) => String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
  let woVerlauf = [], woZu = null;
  try { woVerlauf = (JSON.parse(localStorage.getItem('tf:verlauf')) || []).filter((r) => typeof r === 'string').slice(0, 6); } catch (e) { woVerlauf = []; }
  function woMerken(r) { if (!r || r === 'heute') return; woVerlauf = [r].concat(woVerlauf.filter((x) => x !== r)).slice(0, 6); try { localStorage.setItem('tf:verlauf', JSON.stringify(woVerlauf)); } catch (e) { /* egal */ } }
  function woPfad(id) { const K = []; let x = routeInfo(id); for (let n = 0; x && n < 5; n++) { K.unshift(x.oben ? WO_NAME[x.bereich] || x.titel : x.titel); if (x.oben) break; x = routeInfo(x.eltern); } return K; }
  function woSeiten() {
    const ohne = !!A().state.ohne, L = [];
    const dazu = (id) => { const R = routeInfo(id); if (!R || (R.daten && ohne) || !rolleErlaubt(id)) return; /* Version 59: nur Seiten der eigenen Ansicht */ const P = woPfad(id); L.push({ art: 'seite', id, titel: R.titel, sub: R.sub || '', bereich: R.bereich, oben: R.oben, pfad: P.slice(0, -1).join(' › '), w: woNorm(WO_WORT[id] || '') }); };
    Object.keys(ROUTEN).forEach(dazu); WO_EXTRA.forEach(dazu);
    Object.entries(ALIAS).forEach(([k, r]) => { const e = L.find((x) => x.id === r); if (e) e.w += ' ' + woNorm(k); });
    return L;
  }
  function woPunkte(T, titel, w, sub) { // alle Wörter der Eingabe müssen treffen; Titelanfang zählt am meisten
    const t = woNorm(titel), ww = ' ' + (w || ''), s = woNorm(sub); let sum = 0;
    for (const k of T) { const p = t.startsWith(k) ? 100 : (' ' + t.replace(/[^a-z0-9]+/g, ' ')).includes(' ' + k) ? 80 : t.includes(k) ? 60 : ww.includes(' ' + k) ? 50 : s.includes(k) ? 30 : 0; if (!p) return 0; sum += p; }
    return sum / T.length;
  }
  function woSuchen(q) {
    const T = woNorm(q).split(/[^a-z0-9]+/).filter(Boolean); if (!T.length) return null;
    const rang = (L) => { const R = L.filter((x) => x.p > 0).sort((x, y) => y.p - x.p || x.titel.localeCompare(y.titel, 'de')), stark = R.filter((x) => x.p >= 50); return stark.length >= 4 ? stark : R; }; // genug Treffer im Namen: was nur in der Beschreibung steht, bleibt weg
    const S = rang(woSeiten().map((e) => Object.assign(e, { p: woPunkte(T, e.titel, e.w, e.sub) + (e.oben ? 4 : 0) * (woPunkte(T, e.titel, '', '') > 0 ? 1 : 0) }))).slice(0, 8);
    let R = [], K = [], B = [];
    try { R = rang(((window.tfRennen && tfRennen.meine && tfRennen.meine()) || []).map((r) => ({ art: 'rennen', id: r.id, titel: r.name, sub: 'Dein Rennen am ' + r.datum.slice(8, 10) + '.' + r.datum.slice(5, 7) + '.' + r.datum.slice(0, 4) + ' · Prognose und Platz', p: woPunkte(T, r.name, '', '') }))).slice(0, 3); } catch (e) { R = []; }
    try { if (woNorm(q).length >= 3) K = rang(((window.tfRennen && tfRennen.R) || []).map((r) => ({ art: 'strecke', id: r.id, titel: r.name, sub: 'Strecke' + (r.ort ? ' · ' + r.ort : ''), p: woPunkte(T, r.name, woNorm(r.ort || ''), '') }))).slice(0, 4); } catch (e) { K = []; }
    try { B = ((window.tfWissen && tfWissen.suche && tfWissen.suche(q, 5)) || []).map((b) => ({ art: 'begriff', id: b.id, titel: b.name, sub: b.kurz || 'Begriff aus dem Wissen' })); } catch (e) { B = []; }
    return { S, R, K, B };
  }
  function woOeffnen() {
    if (woZu || !A().konto().uid || A().state.status !== 'ok') return;
    const vorher = document.activeElement, hierR = routeInfo(route);
    const inp = el('input', { class: 'tf-wo-in', id: 'wo-feld', type: 'search', placeholder: 'Wohin?', 'aria-label': 'Seite, Begriff oder Rennen suchen', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'wo-liste', 'aria-autocomplete': 'list' });
    const zu = el('button', { type: 'button', class: 'tf-wo-zu' }, 'Schließen');
    const liste = el('div', { class: 'tf-wo-liste', id: 'wo-liste', role: 'listbox', 'aria-label': 'Ziele' });
    const box = el('div', { class: 'tf-wo', id: 'wo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wohin?' }, el('div', { class: 'tf-wo-f' }, el('div', { class: 'tf-wo-k' }, svgIco('i-search'), inp, zu), liste));
    let Z = [], akt = -1;
    const ende = () => {
      if (!woZu) return; woZu = null;
      document.removeEventListener('keydown', taste, true); if (window.visualViewport) { visualViewport.removeEventListener('resize', passe); visualViewport.removeEventListener('scroll', passe); }
      box.remove(); document.body.classList.remove('tf-sheet-offen');
    };
    const waehle = (e) => {
      ende();
      if (e.art === 'seite') geh(e.id);
      else if (e.art === 'begriff') { if (window.tfWissen) tfWissen.zeige(e.id); }
      else if (e.art === 'strecke') geh('rennen/strecke/' + e.id);
      else if (e.art === 'rennen') { if (route !== 'rennen') geh('rennen'); setTimeout(() => { if (window.tfRennen && tfRennen.blattFuer) tfRennen.blattFuer(e.id); }, 60); }
    };
    const markiere = (i, rollen) => { akt = Z.length ? (i + Z.length) % Z.length : -1; Z.forEach((z, k) => z.b.setAttribute('aria-selected', String(k === akt))); if (akt >= 0) { inp.setAttribute('aria-activedescendant', Z[akt].b.id); if (rollen) Z[akt].b.scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant'); };
    const zeile = (e) => {
      const hier = e.art === 'seite' && e.id === route;
      const b = el('button', { type: 'button', class: 'tf-wo-z', role: 'option', id: 'wo-z' + Z.length, 'aria-selected': 'false', 'data-art': e.art, 'data-id': e.id, 'aria-current': hier ? 'page' : null },
        el('span', { class: 'tf-wo-zi' }, svgIco(e.art === 'begriff' ? 'i-book' : e.art === 'seite' ? WO_ICON[e.bereich] || 'i-chev' : 'i-flag')),
        el('span', { class: 'tf-wo-zt' }, el('b', { text: e.titel }), e.sub ? el('small', { text: e.sub }) : null),
        hier || (e.art === 'seite' && e.pfad) ? el('small', { class: 'tf-wo-zr', text: hier ? 'hier' : e.pfad }) : null); // rechts nur der Weg zu einer Seite – Begriffe, Rennen und Strecken stehen schon unter ihrer Überschrift
      b.addEventListener('click', () => waehle(e));
      Z.push({ b, e }); return b;
    };
    const gruppe = (name, L, ohnePfad) => { if (!L.length) return; liste.append(el('p', { class: 'tf-wo-g', text: name }), ...L.map((e) => zeile(ohnePfad && e.pfad === name ? Object.assign({}, e, { pfad: '' }) : e))); };
    function zeigen() {
      Z = []; liste.replaceChildren(); liste.scrollTop = 0;
      const F = woSuchen(inp.value);
      if (F) {
        gruppe('Seiten', F.S); gruppe('Deine Rennen', F.R); gruppe('Strecken', F.K); gruppe('Wissen', F.B);
        if (!Z.length) liste.appendChild(el('p', { class: 'tf-wo-leer', text: 'Dazu gibt es nichts. Versuch ein anderes Wort – oder lösch die Eingabe, dann steht hier die ganze App.' }));
        markiere(Z.length ? 0 : -1);
      } else { // ohne Eingabe: die App als Karte
        const S = woSeiten(), von = (id) => S.find((x) => x.id === id);
        if (hierR) liste.appendChild(el('p', { class: 'tf-wo-hier' }, 'Du bist hier: ', el('b', { text: woPfad(route).join(' › ') })));
        gruppe('Zuletzt', woVerlauf.filter((r) => r !== route).map(von).filter(Boolean).slice(0, 4));
        BEREICHE.forEach((g) => gruppe(WO_NAME[g], S.filter((x) => x.bereich === g).sort((x, y) => (y.oben ? 1 : 0) - (x.oben ? 1 : 0)), true)); // unter der Bereichs-Überschrift steht der Bereich nicht noch einmal rechts
        markiere(-1);
      }
    }
    function taste(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ende(); if (vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); markiere(akt + 1, true); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); markiere(akt < 0 ? Z.length - 1 : akt - 1, true); }
      else if (ev.key === 'Enter' && document.activeElement === inp) { ev.preventDefault(); if (Z[akt >= 0 ? akt : 0] && (akt >= 0 || inp.value.trim())) waehle(Z[akt >= 0 ? akt : 0].e); }
      else if (ev.key === 'Tab') { const f = [inp, zu].concat(Z.map((z) => z.b)), i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); inp.focus(); } }
    }
    function passe() { const v = window.visualViewport; if (!v) return; box.style.height = Math.round(v.height) + 'px'; box.style.top = Math.round(v.offsetTop) + 'px'; } // Bildschirmtastatur: die Liste endet über ihr
    inp.addEventListener('input', zeigen);
    zu.addEventListener('click', () => { ende(); if (vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); });
    box.addEventListener('pointerdown', (ev) => { if (ev.target === box) ende(); });
    root.appendChild(box); document.body.classList.add('tf-sheet-offen'); woZu = ende;
    document.addEventListener('keydown', taste, true);
    if (window.visualViewport) { visualViewport.addEventListener('resize', passe); visualViewport.addEventListener('scroll', passe); passe(); }
    zeigen(); inp.focus();
  }
  { const sk = $('#such-knopf'); if (sk) sk.addEventListener('click', woOeffnen); }
  document.addEventListener('keydown', (ev) => {
    if (woZu || ev.defaultPrevented || ev.altKey) return;
    const t = ev.target, tippt = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
    if ((ev.key === 'k' && (ev.metaKey || ev.ctrlKey)) || (ev.key === '/' && !ev.metaKey && !ev.ctrlKey && !tippt && !document.body.classList.contains('tf-sheet-offen'))) { ev.preventDefault(); woOeffnen(); }
  });
  $('#checkin-banner').addEventListener('click', () => { geh('gesundheit/checkin'); if (ckBuilt) ckLoad(localDate()); });
  $('#profil-banner').addEventListener('click', () => geh('profil/athlet'));
  { // Version 67: die Tune-Karte hat eigene Knöpfe – oben die Zahl, unten „Warum“; die Messwerte öffnen ein Blatt (ablauf.js)
    const zumTune = () => { if (A().state.ohne) { geh('gesundheit/checkin'); if (ckBuilt) ckLoad(localDate()); } else geh('heute/tagesform'); };
    $('#home-hero-tune').addEventListener('click', zumTune);
    $('#home-warum').addEventListener('click', zumTune);
  }
  $('#kachel-laufbudget').addEventListener('click', () => geh('training/laufen'));
  $('#kachel-form').addEventListener('click', () => geh('training/form'));
  $('#kachel-schuld').addEventListener('click', () => geh('gesundheit/schlaf'));
  $('#ohne-verbinden').addEventListener('click', () => A().showGarmin());
  $$('.tf-chart').forEach((c) => c.classList.add('dash-skeleton'));
  try { history.replaceState({ tf: 1, r: route, t: 0, von: null }, '', '#' + route); hier = history.state; } catch (err) { /* egal */ }
  mark_nav();
  applyTheme();
  const mo = new MutationObserver(() => { if (applyTheme()) render(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (applyTheme()) render(); });
  dash.onData(zeichnenRuhig); // Version 70: wartet, solange du tippst oder scrollst
})();
